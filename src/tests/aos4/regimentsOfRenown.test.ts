import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { Ability, CanonicalId, ContentGroup, Faction, Warscroll } from '../../aos4/domain'
import { AOS4_CATALOG, AOS4_DEFAULT_RULES_CONTEXT_ID } from '../../aos4/generated'
import { AOS4_FULL_CATALOG } from '../support/aos4FullCatalog'
import { resolveParsedRoster } from '../../aos4/import'
import { projectReminders } from '../../aos4/reminders'
import { createDefaultAos4ArmyDocument } from '../../aos4/runtime'
import { resolveSelection } from '../../aos4/select'
import {
  createAos4ArmyDocument,
  deserializeAos4ArmyDocument,
  serializeAos4ArmyDocument,
} from '../../aos4/state'
import { createAos4PrintDocument } from '../../aos4/print/document'
import {
  type Aos4ReminderViewModel,
  createAos4BuilderViewModel,
  createAos4ReminderViewModel,
  createPrintableAos4Reminders,
} from '../../aos4/view'
import { decodeAos4TextRoster } from '../../importers'

/**
 * Regiments of Renown are purchasable bundles: an army from any faction a regiment's INCLUSION
 * block names may buy the whole regiment, gaining its member units and its regiment abilities
 * (issue #1858: a Skaven list with Lord Skaldior's Chosen never saw the IRONCLAD DESPOILERS
 * passive, because the native-faction filter dropped every regiment datasheet and the corpus had
 * no Regiment of Renown content at all). The reviewed classification types each kept datasheet
 * `regiment-of-renown`, offers it from exactly its inclusion factions, includes its abilities and
 * member warscrolls, and dispositions the official regiment-of-renown battle-profile rows as
 * applied to runtime.
 */

const REVIEW_PATH = path.join(process.cwd(), 'data', 'aos4', 'reviews', 'corpus-2026-10-20.json')

const seasonal = AOS4_CATALOG.rulesContexts.find(context => context.status === 'seasonal')!
const factionByName = (name: string): Faction =>
  AOS4_CATALOG.entities.find(
    (entity): entity is Faction => entity.kind === 'faction' && entity.name === name
  )!
const regimentRoots = AOS4_CATALOG.entities.filter(
  (entity): entity is ContentGroup =>
    entity.kind === 'content-group' && entity.groupType === 'regiment-of-renown'
)
const regimentByName = (name: string): ContentGroup => regimentRoots.find(root => root.name === name)!
const offeringFactionNames = (groupId: string): string[] => {
  const factionNameById = new Map(
    AOS4_CATALOG.entities.flatMap(entity => (entity.kind === 'faction' ? [[entity.id, entity.name]] : []))
  )
  return AOS4_CATALOG.relationships
    .filter(relationship => relationship.kind === 'offers' && relationship.to === groupId)
    .flatMap(relationship => {
      const name = factionNameById.get(relationship.from as never)
      return name ? [name] : []
    })
    .sort()
}

describe('Regiments of Renown in the corpus (issue #1858)', () => {
  it('classifies every source-classified Regiment of Renown with reviewed evidence', () => {
    // Corpus 2026-10-26 (#2087) adds Khazalite Holds' Fjori’s Vengeance and Thengin’s Grudgesettlers.
    // corpus 2026-11-25 (#1757) adds The Horns of Quetzl and The Beacon of Zhanuax.
    expect(regimentRoots).toHaveLength(82)
    const review = JSON.parse(readFileSync(REVIEW_PATH, 'utf8')) as {
      regimentsOfRenown: Array<{
        officialSourceRecordIds: string[]
        reason: string
        evidenceTier?: string
      }>
    }
    expect(review.regimentsOfRenown).toHaveLength(78)
    review.regimentsOfRenown.forEach(entry => {
      expect(entry.reason).toMatch(/Regiment of Renown/)
      if (entry.evidenceTier === undefined) {
        // The official tier must cite official naming evidence.
        expect(entry.officialSourceRecordIds.length).toBeGreaterThan(0)
      } else {
        expect(entry.evidenceTier).toBe('secondary-provisional')
        expect(entry.reason).toMatch(/three-tier source policy/)
      }
    })
    // Heroes of The Jade Abbey is the one Legends regiment with no official profile row.
    expect(review.regimentsOfRenown.filter(entry => entry.evidenceTier === undefined)).toHaveLength(77)
  })

  it('offers Urrgar’s Maulerguts to exactly its fourteen official inclusion factions (#2037)', () => {
    // First published by the Ossiarch Bonereapers collection page re-pinned in corpus 2026-09-30.
    // Regiments of Renown - Ogor Mawtribes page 2 prints the same inclusion list, members, and two
    // abilities; the September 2026 core Battle Profiles omits it, like Okar’s Torrbad.
    // corpus 2026-11-24 (#1757): the Wahapedia inclusion list and the November 2026 Battle Profiles
    // add Khazalite Holds; Fyreslayers keeps its offer.
    const regiment = regimentByName('Urrgar’s Maulerguts')
    expect(regiment.rulesContextIds).toEqual(
      expect.arrayContaining([seasonal.id, AOS4_CATALOG.rulesContexts.find(c => c.status === 'current')!.id])
    )
    expect(offeringFactionNames(regiment.id)).toEqual([
      'Cities of Sigmar',
      'Flesh-eater Courts',
      'Fyreslayers',
      'Gloomspite Gitz',
      'Helsmiths of Hashut',
      'Ironjawz',
      'Kharadron Overlords',
      'Khazalite Holds',
      'Kruleboyz',
      'Ossiarch Bonereapers',
      'Skaven',
      'Slaves to Darkness',
      'Soulblight Gravelords',
      'Stormcast Eternals',
    ])
    const included = AOS4_CATALOG.relationships
      .filter(relationship => relationship.kind === 'includes' && relationship.from === regiment.id)
      .map(relationship => AOS4_CATALOG.entities.find(entity => entity.id === relationship.to)!)
    expect(included.map(entity => `${entity.kind}:${entity.name}`).sort()).toEqual([
      'ability:THE HORNS HIT HOME',
      'ability:WE’LL BE THERE - IF THE PAY’S RIGHT',
      'warscroll:Maulbeast Cavalry',
      'warscroll:Tyrant on Glutthorn',
    ])
    const horns = included.find((entity): entity is Ability => entity.name === 'THE HORNS HIT HOME')!
    expect(horns.timings).toEqual([
      expect.objectContaining({
        raw: 'Once Per Battle (Army), Your Movement Phase',
        window: { kind: 'turn-phase', phase: 'movement' },
      }),
    ])
  })

  it('offers Okar’s Torrbad to exactly its four inclusion factions, never Ogor Mawtribes (#1999)', () => {
    // First published by the Sons of Behemat collection page re-pinned in corpus 2026-09-25. Its
    // official evidence is the August 2026 Ogor Mawtribes battle-profile supplement and regiments
    // pack; the September 2026 core Battle Profiles omits it, so it carries no applied ledger row.
    const regiment = regimentByName('Okar’s Torrbad')
    expect(offeringFactionNames(regiment.id)).toEqual([
      'Gloomspite Gitz',
      'Ironjawz',
      'Kruleboyz',
      'Sons of Behemat',
    ])
    const included = AOS4_CATALOG.relationships
      .filter(relationship => relationship.kind === 'includes' && relationship.from === regiment.id)
      .map(relationship => AOS4_CATALOG.entities.find(entity => entity.id === relationship.to)!)
    expect(included.map(entity => `${entity.kind}:${entity.name}`).sort()).toEqual([
      'ability:ALONG THE ICEPATHS',
      'ability:CLING ON TIGHT',
      'warscroll:Huskard on Stonehorn',
      'warscroll:Thundertusk Beastriders',
    ])
  })

  it('offers Lord Skaldior’s Chosen to exactly its six inclusion factions, never its home faction', () => {
    const regiment = regimentByName('Lord Skaldior’s Chosen')
    expect(offeringFactionNames(regiment.id)).toEqual([
      'Blades of Khorne',
      'Disciples of Tzeentch',
      'Hedonites of Slaanesh',
      'Helsmiths of Hashut',
      'Maggotkin of Nurgle',
      'Skaven',
    ])
  })

  it('surfaces IRONCLAD DESPOILERS in a Skaven army’s reminders when the regiment is selected', () => {
    const skaven = factionByName('Skaven')
    const regiment = regimentByName('Lord Skaldior’s Chosen')

    const without = resolveSelection(AOS4_CATALOG, {
      explicitIds: [skaven.id],
      rulesContextId: seasonal.id,
    })
    expect(without.diagnostics).toEqual([])
    expect(without.availableIds).toContain(regiment.id)
    expect(projectReminders(AOS4_CATALOG, without).map(reminder => reminder.name)).not.toContain(
      'IRONCLAD DESPOILERS'
    )

    const selection = resolveSelection(AOS4_CATALOG, {
      explicitIds: [skaven.id, regiment.id],
      rulesContextId: seasonal.id,
    })
    expect(selection.diagnostics).toEqual([])
    const reminders = projectReminders(AOS4_CATALOG, selection)
    const ironclad = reminders.find(reminder => reminder.name === 'IRONCLAD DESPOILERS')
    expect(ironclad).toBeDefined()

    // Buying the regiment brings its member units.
    const selectedWarscrollNames = AOS4_CATALOG.entities
      .filter(
        (entity): entity is Warscroll =>
          entity.kind === 'warscroll' && selection.selectedIds.includes(entity.id)
      )
      .map(entity => entity.name)
    ;['Chaos Lord on Daemonic Mount', 'Chaos Knights', 'Chaos Warriors'].forEach(member =>
      expect(selectedWarscrollNames).toContain(member)
    )
  })

  /**
   * The September 2026 Sons of Behemat intake (#2013) replaced these gargants' Wahapedia
   * datasheets with BSData rewrites that keep the canonical identity, but the regiments still
   * listed the removed dataset ids as members, so every membership edge was silently dropped and
   * buying the regiment no longer brought its gargant (issue #2015). The expected ids are the
   * canonical members the regiments carried before that intake.
   */
  it.each([
    ['Big Drogg Fort-Kicka', 'Gatebreaker Mega-Gargant', 'warscroll:c50102f8-30ae-554e-bfdf-bb69b5309cfa'],
    ['Bundo Whalebiter', 'Kraken-eater Mega-Gargant', 'warscroll:016bb11c-2513-5e75-a59a-77d04a656975'],
    ['One-eyed Grunnock', 'Warstomper Mega-Gargant', 'warscroll:c1ca7743-2b84-5477-a00c-df3e47641b92'],
    ['Odo Godswallow', 'Beast-smasher Mega-Gargant', 'warscroll:93fa0797-5c2b-5160-ab13-868f82e36017'],
  ])(
    'brings %s’s member %s when an Ironjawz army buys it (issue #2015)',
    (regimentName, memberName, memberId) => {
      const ironjawz = factionByName('Ironjawz')
      const regiment = regimentByName(regimentName)
      const without = resolveSelection(AOS4_CATALOG, {
        explicitIds: [ironjawz.id],
        rulesContextId: seasonal.id,
      })
      expect(without.availableIds).toContain(regiment.id)
      expect(without.selectedIds).not.toContain(memberId)

      const selection = resolveSelection(AOS4_CATALOG, {
        explicitIds: [ironjawz.id, regiment.id],
        rulesContextId: seasonal.id,
      })
      expect(selection.diagnostics).toEqual([])
      const selectedWarscrolls = AOS4_CATALOG.entities.filter(
        (entity): entity is Warscroll =>
          entity.kind === 'warscroll' && selection.selectedIds.includes(entity.id)
      )
      expect(selectedWarscrolls.map(entity => [entity.id, entity.name])).toEqual([[memberId, memberName]])
    }
  )

  /**
   * The September 2026 Battle Profiles prints the Stumblefoot Gargant row DELETED and struck
   * through (page 59), and the Rules Updates deletes its erratum (page 31), so a reviewed context
   * override retired it to the historical context (#1757). No current or seasonal army can buy
   * it; an army that opts into the historical overlay still can, and still gets its gargant.
   */
  it('retires Stumblefoot Gargant to the historical context and keeps its member there (#1757, #2015)', () => {
    const ironjawz = factionByName('Ironjawz')
    const regiment = regimentByName('Stumblefoot Gargant')
    const historical = AOS4_CATALOG.rulesContexts.find(context => context.status === 'historical')!
    expect(regiment.rulesContextIds).toEqual([historical.id])
    ;[seasonal.id, AOS4_CATALOG.rulesContexts.find(context => context.status === 'current')!.id].forEach(
      rulesContextId =>
        expect(
          resolveSelection(AOS4_CATALOG, { explicitIds: [ironjawz.id], rulesContextId }).availableIds
        ).not.toContain(regiment.id)
    )
    const overlay = { rulesContextId: seasonal.id, allowsHistorical: true }
    expect(resolveSelection(AOS4_CATALOG, { explicitIds: [ironjawz.id], ...overlay }).availableIds).toContain(
      regiment.id
    )
    const selection = resolveSelection(AOS4_CATALOG, { explicitIds: [ironjawz.id, regiment.id], ...overlay })
    expect(selection.diagnostics).toEqual([])
    expect(
      AOS4_CATALOG.entities
        .filter(entity => entity.kind === 'warscroll' && selection.selectedIds.includes(entity.id))
        .map(entity => [entity.id, entity.name])
    ).toEqual([['warscroll:06a69891-28af-5713-862f-ac3fb4dafe8a', 'Mancrusher Gargant']])
  })

  /**
   * Retiring the regiment must not change who may buy it. Beasts of Chaos and Daughters of Khaine
   * have no historical content of their own, so their faction entities carry no historical context,
   * and intersecting that with the regiment's dropped both offers while the other 23 inclusion
   * factions kept theirs.
   */
  it('keeps every Stumblefoot Gargant inclusion faction offering it in the historical overlay (#1757)', () => {
    const regiment = regimentByName('Stumblefoot Gargant')
    expect(offeringFactionNames(regiment.id)).toEqual([
      'Beasts of Chaos',
      'Blades of Khorne',
      'Cities of Sigmar',
      'Daughters of Khaine',
      'Disciples of Tzeentch',
      'Flesh-eater Courts',
      'Fyreslayers',
      'Gloomspite Gitz',
      'Hedonites of Slaanesh',
      'Helsmiths of Hashut',
      'Idoneth Deepkin',
      'Ironjawz',
      'Kharadron Overlords',
      'Kruleboyz',
      'Lumineth Realm-lords',
      'Maggotkin of Nurgle',
      'Nighthaunt',
      'Ogor Mawtribes',
      'Ossiarch Bonereapers',
      'Seraphon',
      'Skaven',
      'Slaves to Darkness',
      'Soulblight Gravelords',
      'Stormcast Eternals',
      'Sylvaneth',
    ])
    ;['Beasts of Chaos', 'Daughters of Khaine'].forEach(name => {
      const faction = factionByName(name)
      expect(
        resolveSelection(AOS4_CATALOG, { explicitIds: [faction.id], rulesContextId: seasonal.id })
          .availableIds,
        name
      ).not.toContain(regiment.id)
      const overlay = { rulesContextId: seasonal.id, allowsHistorical: true }
      expect(
        resolveSelection(AOS4_CATALOG, { explicitIds: [faction.id], ...overlay }).availableIds,
        name
      ).toContain(regiment.id)
      const selection = resolveSelection(AOS4_CATALOG, { explicitIds: [faction.id, regiment.id], ...overlay })
      expect(selection.diagnostics, name).toEqual([])
      expect(selection.selectedIds, name).toContain('warscroll:06a69891-28af-5713-862f-ac3fb4dafe8a')
    })
  })

  /**
   * The builder offers historical content to every army by owner decision (#1812), so a current
   * army still sees Stumblefoot Gargant, but only under the "Scourge of Ghyran (2025-26)" header
   * the historical overlay renders, never among current regiments.
   */
  it('offers Stumblefoot Gargant to a current army only as historical content (#1757, #1812)', () => {
    const ironjawz = factionByName('Ironjawz')
    const regiment = regimentByName('Stumblefoot Gargant')
    const builder = createAos4BuilderViewModel(
      AOS4_CATALOG,
      createAos4ArmyDocument({
        ...createDefaultAos4ArmyDocument(),
        rulesContextId: seasonal.id,
        explicitSelectionIds: [ironjawz.id],
      })
    )
    expect(builder.options.find(option => option.id === regiment.id)).toEqual(
      expect.objectContaining({ available: true, selected: false, overlay: 'historical' })
    )
    expect(builder.options.find(option => option.id === regiment.id)?.seasonal).toBeUndefined()
  })

  /**
   * Imported rosters reach the member two ways. The official app lists it on its own line inside
   * the bundle, which resolves across factions even without the regiment's edge; Listbot writes
   * only the regiment's unit line, so the member arrives solely through the `includes` edge that
   * issue #2015 lost.
   */
  describe('importing an Ironjawz roster that buys Bundo Whalebiter (issue #2015)', () => {
    const krakenEaterId = 'warscroll:016bb11c-2513-5e75-a59a-77d04a656975'
    const importPreview = (text: string) => {
      const { parsedRoster, diagnostics } = decodeAos4TextRoster(text)
      expect(diagnostics).toEqual([])
      return resolveParsedRoster(AOS4_CATALOG, parsedRoster!, {
        defaultRulesContextId: AOS4_DEFAULT_RULES_CONTEXT_ID,
        createDocumentId: () => 'army:ror-member-import',
      })
    }
    const importedWarscrollIds = (text: string) => {
      const preview = importPreview(text)
      expect(preview.diagnostics).toEqual([])
      const document = preview.proposedDocument!
      const selection = resolveSelection(AOS4_CATALOG, {
        explicitIds: document.explicitSelectionIds,
        rulesContextId: document.rulesContextId,
      })
      expect(selection.diagnostics).toEqual([])
      return AOS4_CATALOG.entities
        .filter(entity => entity.kind === 'warscroll' && selection.selectedIds.includes(entity.id))
        .map(entity => entity.id)
    }

    it('brings the member from a Listbot regiment unit line', () => {
      const listbot = [
        'Ironjawz',
        'Ironfist',
        '',
        "General's Handbook 2026-27",
        '',
        '- 1 x Bundo Whalebiter (360)',
        '',
        '360/2000pts',
        '1 drop',
        '',
        'Generated by Listbot 4.0',
        '',
      ].join('\n')
      expect(importedWarscrollIds(listbot)).toEqual([krakenEaterId])
    })

    it('brings the current member from an official app bundle with its member line', () => {
      const officialApp = [
        'Member import 360/2000 pts',
        '-----',
        'Orruk Warclans | Ironjawz | Ironfist',
        "General's Handbook 2026-27",
        '-----',
        'Regiments of Renown',
        'Bundo Whalebiter (360)',
        'Kraken-eater Mega-Gargant',
        '-----',
        'Created with Warhammer Age of Sigmar: The App',
        'App: v1.36.0 (1) | Data: v466',
        '',
      ].join('\n')
      expect(importedWarscrollIds(officialApp)).toEqual([krakenEaterId])
    })

    it('reports a Stumblefoot Gargant line instead of importing the retired regiment (#1757)', () => {
      const preview = importPreview(
        [
          'Ironjawz',
          'Ironfist',
          '',
          "General's Handbook 2026-27",
          '',
          '- 1 x Stumblefoot Gargant (140)',
          '',
          '140/2000pts',
          '1 drop',
          '',
          'Generated by Listbot 4.0',
          '',
        ].join('\n')
      )
      expect(preview.diagnostics).toEqual([
        expect.objectContaining({
          code: 'unknown-selection',
          message: expect.stringContaining('Stumblefoot Gargant'),
        }),
      ])
      expect(preview.proposedDocument!.explicitSelectionIds).not.toContain(
        regimentByName('Stumblefoot Gargant').id
      )
    })
  })

  it('shows the regiment as a selectable builder option in its own card group', () => {
    const skaven = factionByName('Skaven')
    const builder = createAos4BuilderViewModel(AOS4_CATALOG, {
      id: 'test',
      name: 'test',
      rulesContextId: seasonal.id,
      explicitSelectionIds: [skaven.id],
      reminderPreferences: {},
    } as never)
    const options = builder.options.filter(option => option.groupType === 'regiment-of-renown')
    expect(options.map(option => option.name)).toContain('Lord Skaldior’s Chosen')
  })

  it('keeps the Legends regiment out of the current contexts', () => {
    const jadeAbbey = regimentByName('Heroes of The Jade Abbey')
    const legends = AOS4_CATALOG.rulesContexts.find(context => context.status === 'legends')!
    expect(jadeAbbey.rulesContextIds).toEqual([legends.id])
  })

  it('dispositions the official regiment-of-renown profile rows honestly', () => {
    const catalog = JSON.parse(
      readFileSync(
        path.join(process.cwd(), 'data', 'aos4', 'catalog', 'official-battle-profiles.json'),
        'utf8'
      )
    ) as {
      records: Array<{ disposition: string; fact: { kind: string; name: string } }>
    }
    const rows = catalog.records.filter(record => record.fact.kind === 'regiment-of-renown')
    // From corpus 2026-09-29 (#1757) the page 59 Stumblefoot Gargant row, printed DELETED and
    // struck through, is no longer extracted as a fact.
    // From corpus 2026-10-26 (#2087) Battle Profiles - Khazalite Holds (October 2026) page 3 adds
    // four rows and, as the newer document, supersedes the September core rows for the two it reprints.
    // corpus 2026-11-19 (#1757): the 18 November core Battle Profiles prints all four Khazalite Holds
    // regiments, superseding every Battle Profiles - Khazalite Holds page 3 row: 76 core rows + 4 superseded.
    // corpus 2026-11-25 (#1757): Battle Profiles - Seraphon page 3 adds the two new Seraphon regiments.
    // corpus 2026-12-17 (#1757): the December core document prints both, superseding the supplement's rows.
    expect(rows).toHaveLength(84)
    expect(rows.map(record => record.fact.name)).not.toContain('Stumblefoot Gargant')
    const applied = rows.filter(record => record.disposition === 'applied-to-runtime')
    expect(applied).toHaveLength(78)
    // From corpus 2026-09-23 (#1757) the September 2026 core Battle Profiles is the single
    // battle-profile source: it re-publishes the four Sons of Behemat regiment rows and Krong the
    // Club, so nothing is superseded, and the July 2026 Ogor Mawtribes supplement's two regiments
    // (Okar’s Torrbad, Urrgar’s Maulerguts), which it does not re-publish, left the ledger with
    // that supplement. From corpus 2026-09-24 (#1999) Krong the Club's row applies too, since its
    // rules text ships from the pinned BSData Regiments of Renown catalogue, so no regiment row
    // remains a structured reference.
    expect(
      rows
        .filter(record => record.disposition === 'superseded')
        .map(record => record.fact.name)
        .sort()
    ).toEqual([
      'Fjori’s Flamebearers',
      'Fjori’s Vengeance',
      'Gotrek Gurnisson',
      'The Beacon of Zhanuax',
      'The Horns of Quetzl',
      'Thengin’s Grudgesettlers',
    ])
    expect(
      rows
        .filter(record => record.disposition === 'structured-reference')
        .map(record => record.fact.name)
        .sort()
    ).toEqual([])
  })
})

/**
 * Krong the Club (issue #1999) shipped from the commit-pinned BSData `Regiments of Renown.cat` from
 * corpus 2026-09-24 because no pinned Wahapedia page carried it. The corpus 2026-09-30 re-pin of the
 * Ossiarch Bonereapers collection (issue #2037) brings Wahapedia's copy, and a regiment ships from
 * exactly one source, so its rules text now comes from that page and the BSData catalogue retired.
 * Corpus 2026-10-02 re-pins the Ironjawz collection, which prints an identical copy; the dedupe keeps
 * the smallest source URL of the winning variant, so the kept record moves there (issue #1999).
 * Corpus 2026-10-20 pins the Blades of Khorne collection's new copy, so the kept record moves again (#1757).
 * Its inclusion list, member, and points still agree with the one effective official battle-profile
 * row (the September 2026 core Battle Profiles, page 59 row 7), and official *Regiments of Renown –
 * Sons of Behemat* page 5 prints the same two abilities. The canonical ids of the regiment and both
 * abilities carried over, so saved armies, notes, and hidden reminders keep pointing at them.
 */
describe('Krong the Club from the re-pinned Wahapedia collections (issues #1999, #2037)', () => {
  const KRONG_ID = 'content-group:6ef77802-38e1-5bc6-97a8-1f247df260d4' as CanonicalId<'content-group'>
  const DEVASTATING_COLLAPSE_ID = 'ability:cf27d9e4-24d1-5230-be44-a4874a6bfaa2' as CanonicalId<'ability'>
  const JUMP_UP_AND_DOWN_ID = 'ability:3dffc6c3-4c25-56e0-bb48-194ec3559c8e' as CanonicalId<'ability'>
  const MANCRUSHER_ID = 'warscroll:06a69891-28af-5713-862f-ac3fb4dafe8a'
  const SPEARHEAD_MANCRUSHER_ID = 'warscroll:b5b33938-2697-5d81-92c3-69d9731d4abf'
  const WAHAPEDIA_RECORD =
    'source-record:wahapedia:html:https://wahapedia.ru/aos4/factions/blades-of-khorne/warscrolls.html#datasheet:Krong-The-Club/warscroll'
  const BATTLE_PROFILES_PAGE =
    'source-record:games-workshop:9813c46e3760ffdcaa88c931da1c8aa71ff8c36c245ed9b1e7b96e1795311c5a%3Apage%3A59'
  const REGIMENTS_PACK_PAGE =
    'source-record:games-workshop:a5030c646f10ed0e49a7667657bf8c08feb94badc4bbfbedfa49fd25905784d4%3Apage%3A5'
  const OFFICIAL_INCLUSION = [
    'Blades of Khorne',
    'Cities of Sigmar',
    'Daughters of Khaine',
    'Disciples of Tzeentch',
    'Flesh-eater Courts',
    'Fyreslayers',
    'Gloomspite Gitz',
    'Hedonites of Slaanesh',
    'Helsmiths of Hashut',
    'Idoneth Deepkin',
    'Ironjawz',
    'Kharadron Overlords',
    // October 2026 core Battle Profiles names Khazalite Holds; Fyreslayers stays (owner's additive decision, #1757).
    'Khazalite Holds',
    'Kruleboyz',
    'Lumineth Realm-lords',
    'Maggotkin of Nurgle',
    'Nighthaunt',
    'Ogor Mawtribes',
    'Ossiarch Bonereapers',
    'Seraphon',
    'Skaven',
    'Slaves to Darkness',
    'Soulblight Gravelords',
    'Stormcast Eternals',
    'Sylvaneth',
  ]
  const current = AOS4_CATALOG.rulesContexts.find(context => context.status === 'current')!
  const krong = () => regimentRoots.find(root => root.id === KRONG_ID)!
  const includedIds = (groupId: string, prefix: string): string[] =>
    AOS4_CATALOG.relationships
      .filter(relationship => relationship.kind === 'includes' && relationship.from === groupId)
      .map(relationship => String(relationship.to))
      .filter(id => id.startsWith(prefix))
  const abilityById = (id: string): Ability =>
    AOS4_CATALOG.entities.find((entity): entity is Ability => entity.kind === 'ability' && entity.id === id)!

  it('ships from the Wahapedia page alone, with no BSData regiment source left in the review', () => {
    const review = JSON.parse(readFileSync(REVIEW_PATH, 'utf8')) as {
      regimentsOfRenown: Array<{ sourceRecordId: string }>
      communityWarscrollSources: unknown[]
    }
    const sourceIds = review.regimentsOfRenown.map(entry => decodeURIComponent(entry.sourceRecordId))
    expect(sourceIds.filter(id => id.startsWith('source-record:bsdata:'))).toEqual([])
    expect(sourceIds).toContain(WAHAPEDIA_RECORD)
    expect(review.communityWarscrollSources).toEqual([])
  })

  it('keeps the canonical ids it shipped with from BSData', () => {
    expect(regimentRoots.filter(root => /^krong the club$/i.test(root.name)).map(root => root.id)).toEqual([
      KRONG_ID,
    ])
    expect(includedIds(KRONG_ID, 'ability:').sort()).toEqual(
      [DEVASTATING_COLLAPSE_ID, JUMP_UP_AND_DOWN_ID].sort()
    )
  })

  it('is one classified regiment offered by exactly the 25 official inclusion factions', () => {
    expect(offeringFactionNames(KRONG_ID)).toEqual(OFFICIAL_INCLUSION)
    expect(offeringFactionNames(KRONG_ID)).not.toContain('Sons of Behemat')
  })

  it('is legal in the current, the 2026-27 seasonal, and the 2025-26 past-season contexts', () => {
    // Standard content in every standard season: a past season uses current regiments (#2042).
    const pastSeason = AOS4_CATALOG.rulesContexts.find(context => context.status === 'past-season')!
    expect([...krong().rulesContextIds].sort()).toEqual([current.id, pastSeason.id, seasonal.id].sort())
  })

  it('includes exactly one member: the current Mancrusher Gargant, never its Spearhead twin', () => {
    expect(includedIds(KRONG_ID, 'warscroll:')).toEqual([MANCRUSHER_ID])
  })

  it('carries exactly its two abilities with their printed timing and keywords', () => {
    const jump = abilityById(JUMP_UP_AND_DOWN_ID)
    expect(jump.keywords).toEqual(['RAMPAGE'])
    expect(jump.timings).toEqual([
      expect.objectContaining({
        kind: 'active',
        raw: 'Once Per Turn (Army), Any Combat Phase',
        window: { kind: 'turn-phase', phase: 'combat' },
        usage: { limit: 1, period: 'turn', scope: 'army' },
      }),
    ])
    expect(jump.text.declare).toBe(
      'If the unit in this Regiment of Renown charged this turn, pick an enemy unit in combat with it to be the target.'
    )
    const collapse = abilityById(DEVASTATING_COLLAPSE_ID)
    expect(collapse.abilityKind).toBe('passive')
    expect(collapse.keywords).toEqual([])
    expect(collapse.text.effect).toBe(
      'When the unit in this Regiment of Renown is destroyed, before removing it from play, you and your opponent must roll off. If you roll higher, inflict 3 mortal damage on each unit (friendly and enemy) within its combat range.'
    )
  })

  it('cites the re-pinned Wahapedia record and both official records', () => {
    // The render catalog defers provenance to a side table; the full catalog carries it.
    const refs = AOS4_FULL_CATALOG.entities
      .find(entity => entity.id === KRONG_ID)!
      .sourceRefs.map(reference => decodeURIComponent(reference.sourceRecordId))
    expect(refs).toContain(decodeURIComponent(BATTLE_PROFILES_PAGE))
    expect(refs).toContain(decodeURIComponent(REGIMENTS_PACK_PAGE))
    expect(refs).toContain(WAHAPEDIA_RECORD)
    expect(refs.some(ref => ref.startsWith('source-record:bsdata:'))).toBe(false)
  })

  it('brings its gargant and both reminders when an Ironjawz army buys it', () => {
    const ironjawz = factionByName('Ironjawz')
    const without = resolveSelection(AOS4_CATALOG, {
      explicitIds: [ironjawz.id],
      rulesContextId: seasonal.id,
    })
    expect(without.availableIds).toContain(KRONG_ID)
    const withoutIds = projectReminders(AOS4_CATALOG, without).flatMap(reminder => reminder.abilityIds)
    expect(withoutIds).not.toContain(JUMP_UP_AND_DOWN_ID)
    expect(withoutIds).not.toContain(DEVASTATING_COLLAPSE_ID)

    const selection = resolveSelection(AOS4_CATALOG, {
      explicitIds: [ironjawz.id, KRONG_ID],
      rulesContextId: seasonal.id,
    })
    expect(selection.diagnostics).toEqual([])
    expect(selection.selectedIds).toContain(MANCRUSHER_ID)
    expect(selection.selectedIds).not.toContain(SPEARHEAD_MANCRUSHER_ID)
    const reminders = projectReminders(AOS4_CATALOG, selection)
    const jump = reminders.find(reminder => reminder.abilityIds.includes(JUMP_UP_AND_DOWN_ID))!
    expect(jump.timing.window).toEqual({ kind: 'turn-phase', phase: 'combat' })
    expect(reminders.some(reminder => reminder.abilityIds.includes(DEVASTATING_COLLAPSE_ID))).toBe(true)
  })

  it('is not offered to Sons of Behemat, which the official inclusion list omits', () => {
    const selection = resolveSelection(AOS4_CATALOG, {
      explicitIds: [factionByName('Sons of Behemat').id],
      rulesContextId: seasonal.id,
    })
    expect(selection.availableIds).not.toContain(KRONG_ID)
  })

  it('dispositions its official row as applied at 140 points', () => {
    const catalog = JSON.parse(
      readFileSync(
        path.join(process.cwd(), 'data', 'aos4', 'catalog', 'official-battle-profiles.json'),
        'utf8'
      )
    ) as {
      records: Array<{ disposition: string; fact: { kind: string; name: string; points: number } }>
    }
    const rows = catalog.records.filter(
      record => record.fact.kind === 'regiment-of-renown' && record.fact.name === 'Krong the Club'
    )
    expect(rows.map(record => [record.disposition, record.fact.points])).toEqual([
      ['applied-to-runtime', 140],
    ])
  })

  describe('importing a roster that buys Krong the Club', () => {
    const importedSelection = (text: string) => {
      const { parsedRoster, diagnostics } = decodeAos4TextRoster(text)
      expect(diagnostics).toEqual([])
      const preview = resolveParsedRoster(AOS4_CATALOG, parsedRoster!, {
        defaultRulesContextId: AOS4_DEFAULT_RULES_CONTEXT_ID,
        createDocumentId: () => 'army:krong-import',
      })
      expect(preview.diagnostics).toEqual([])
      const document = preview.proposedDocument!
      expect(document.explicitSelectionIds).toContain(KRONG_ID)
      const selection = resolveSelection(AOS4_CATALOG, {
        explicitIds: document.explicitSelectionIds,
        rulesContextId: document.rulesContextId,
      })
      expect(selection.diagnostics).toEqual([])
      return selection.selectedIds
    }

    it('resolves the official app bundle and its member line', () => {
      const officialApp = [
        'Krong import 140/2000 pts',
        '-----',
        'Orruk Warclans | Ironjawz | Ironfist',
        "General's Handbook 2026-27",
        '-----',
        'Regiments of Renown',
        'Krong the Club (140)',
        'Mancrusher Gargant',
        '-----',
        'Created with Warhammer Age of Sigmar: The App',
        'App: v1.36.0 (1) | Data: v466',
        '',
      ].join('\n')
      const selected = importedSelection(officialApp)
      expect(selected).toContain(MANCRUSHER_ID)
      expect(selected).not.toContain(SPEARHEAD_MANCRUSHER_ID)
    })

    it('resolves a Listbot regiment unit line and brings the member through the regiment', () => {
      const listbot = [
        'Ironjawz',
        'Ironfist',
        '',
        "General's Handbook 2026-27",
        '',
        '- 1 x Krong the Club (140)',
        '',
        '140/2000pts',
        '1 drop',
        '',
        'Generated by Listbot 4.0',
        '',
      ].join('\n')
      expect(importedSelection(listbot)).toContain(MANCRUSHER_ID)
    })
  })
})

/**
 * The two Cogfort Regiments of Renown (issue #2030) are the ones whose single member is an Outlaw
 * Cogfort datasheet that Wahapedia publishes only on the inclusion factions' collections — the
 * ORGANISATION links point at a Cities of Sigmar anchor that collection never carries, and the
 * native-faction filter dropped the datasheets, so the classified regiments generated no member
 * edge and the content-free-group prune silently dropped every offer. Reviewed adoptions now keep
 * the Blades of Khorne collection copies (official evidence: Regiments of Renown - Cities of
 * Sigmar pages 1-2 print both regiments with their full Outlaw warscrolls), member resolution
 * falls back to a unique kept-datasheet name match, and the regiment-only warscrolls are never
 * offered directly.
 */
describe('Cogfort Regiments of Renown (issue #2030)', () => {
  const COGFORT_INCLUSION_FACTIONS = [
    'Blades of Khorne',
    'Daughters of Khaine',
    'Disciples of Tzeentch',
    'Flesh-eater Courts',
    'Fyreslayers',
    'Gloomspite Gitz',
    'Hedonites of Slaanesh',
    'Helsmiths of Hashut',
    'Idoneth Deepkin',
    'Ironjawz',
    'Kharadron Overlords',
    // October 2026 core Battle Profiles names Khazalite Holds; Fyreslayers stays (owner's additive decision, #1757).
    'Khazalite Holds',
    'Kruleboyz',
    'Lumineth Realm-lords',
    'Maggotkin of Nurgle',
    'Nighthaunt',
    'Ogor Mawtribes',
    'Ossiarch Bonereapers',
    'Seraphon',
    'Skaven',
    'Slaves to Darkness',
    'Sons of Behemat',
    'Soulblight Gravelords',
    'Stormcast Eternals',
    'Sylvaneth',
  ]
  const includedEntityNames = (groupId: string): string[] =>
    AOS4_CATALOG.relationships
      .filter(relationship => relationship.kind === 'includes' && relationship.from === groupId)
      .map(relationship => AOS4_CATALOG.entities.find(entity => entity.id === relationship.to)!.name)
      .sort()
  const warscrollByName = (name: string): Warscroll =>
    AOS4_CATALOG.entities.find(
      (entity): entity is Warscroll => entity.kind === 'warscroll' && entity.name === name
    )!

  it.each(['Cogfort Raiders', 'Rogue Engine'])(
    'offers %s to exactly its 24 official inclusion factions, never Cities of Sigmar',
    name => {
      expect(offeringFactionNames(regimentByName(name).id)).toEqual(COGFORT_INCLUSION_FACTIONS)
    }
  )

  it('links each regiment to exactly its official Outlaw member warscroll', () => {
    expect(includedEntityNames(regimentByName('Cogfort Raiders').id)).toEqual(['Outlaw Conqueror Cogfort'])
    expect(includedEntityNames(regimentByName('Rogue Engine').id)).toEqual(['Outlaw Cannonade Cogfort'])
  })

  it('carries the printed Outlaw warscroll abilities, distinct from the Cities of Sigmar versions', () => {
    expect(includedEntityNames(warscrollByName('Outlaw Conqueror Cogfort').id)).toEqual([
      'BATTLE DAMAGED',
      'Crew’s Leadshotters',
      'Crushing Iron Feet',
      'EVERYONE ABOARD!',
      'Realmscorcher Flame Cannon',
      'THIS IS YOUR STOP, MAGGOTS!',
    ])
    expect(includedEntityNames(warscrollByName('Outlaw Cannonade Cogfort').id)).toEqual([
      'BATTLE DAMAGED',
      'Breacher Cannon',
      'Crew’s Leadshotters',
      'Crushing Iron Feet',
      'Godbreaker Cannon',
      'MERCENARY ATTITUDES',
    ])
  })

  it('never offers the Outlaw warscrolls directly: they are fielded only through their regiments', () => {
    const directOffers = AOS4_CATALOG.relationships.filter(
      relationship =>
        relationship.kind === 'offers' &&
        ['Outlaw Conqueror Cogfort', 'Outlaw Cannonade Cogfort'].includes(
          AOS4_CATALOG.entities.find(entity => entity.id === relationship.to)?.name ?? ''
        )
    )
    expect(directOffers).toEqual([])
  })

  it('shows both regiments as builder options for an inclusion faction', () => {
    const builder = createAos4BuilderViewModel(AOS4_CATALOG, {
      id: 'test',
      name: 'test',
      rulesContextId: seasonal.id,
      explicitSelectionIds: [factionByName('Blades of Khorne').id],
      reminderPreferences: {},
    } as never)
    const options = builder.options.filter(option => option.groupType === 'regiment-of-renown')
    expect(options.map(option => option.name)).toEqual(
      expect.arrayContaining(['Cogfort Raiders', 'Rogue Engine'])
    )
    expect(builder.options.map(option => option.name)).not.toContain('Outlaw Conqueror Cogfort')
    expect(builder.options.map(option => option.name)).not.toContain('Outlaw Cannonade Cogfort')
  })

  it('surfaces the Outlaw warscroll reminders when a Blades of Khorne army buys Cogfort Raiders', () => {
    const selection = resolveSelection(AOS4_CATALOG, {
      explicitIds: [factionByName('Blades of Khorne').id, regimentByName('Cogfort Raiders').id],
      rulesContextId: seasonal.id,
    })
    expect(selection.diagnostics).toEqual([])
    const reminderNames = projectReminders(AOS4_CATALOG, selection).map(reminder => reminder.name)
    expect(reminderNames).toEqual(
      expect.arrayContaining(['EVERYONE ABOARD!', 'THIS IS YOUR STOP, MAGGOTS!', 'BATTLE DAMAGED'])
    )
  })

  it('surfaces MERCENARY ATTITUDES when a Skaven army buys Rogue Engine', () => {
    const selection = resolveSelection(AOS4_CATALOG, {
      explicitIds: [factionByName('Skaven').id, regimentByName('Rogue Engine').id],
      rulesContextId: seasonal.id,
    })
    expect(selection.diagnostics).toEqual([])
    expect(projectReminders(AOS4_CATALOG, selection).map(reminder => reminder.name)).toContain(
      'MERCENARY ATTITUDES'
    )
  })
})

describe('importing a roster that buys a Cogfort regiment (#2030)', () => {
  const OUTLAW_CONQUEROR_ID = 'warscroll:0c51c248-4465-54f8-bd79-728a539c2e61'
  const OUTLAW_CANNONADE_ID = 'warscroll:82940e83-7692-53fd-a47f-62022876675a'
  const CITIES_CONQUEROR_ID = 'warscroll:6cef718f-8527-515f-a62d-77357ebc9e28'
  const CITIES_CANNONADE_ID = 'warscroll:24cd4631-f6ed-544d-97d7-e5aa40290fdd'
  const importedSelection = (text: string) => {
    const { parsedRoster, diagnostics } = decodeAos4TextRoster(text)
    expect(diagnostics).toEqual([])
    const preview = resolveParsedRoster(AOS4_CATALOG, parsedRoster!, {
      defaultRulesContextId: AOS4_DEFAULT_RULES_CONTEXT_ID,
      createDocumentId: () => 'army:cogfort-import',
    })
    expect(preview.diagnostics).toEqual([])
    const document = preview.proposedDocument!
    const selection = resolveSelection(AOS4_CATALOG, {
      explicitIds: document.explicitSelectionIds,
      rulesContextId: document.rulesContextId,
    })
    expect(selection.diagnostics).toEqual([])
    return selection.selectedIds
  }

  it('resolves the official app bundle to the Outlaw member, never the Cities warscroll', () => {
    const officialApp = [
      'Cogfort import 410/2000 pts',
      '-----',
      'Blades of Khorne',
      "General's Handbook 2026-27",
      '-----',
      'Regiments of Renown',
      'Cogfort Raiders (410)',
      'Outlaw Conqueror Cogfort',
      '-----',
      'Created with Warhammer Age of Sigmar: The App',
      'App: v1.36.0 (1) | Data: v466',
      '',
    ].join('\n')
    const selected = importedSelection(officialApp)
    expect(selected).toContain(regimentByName('Cogfort Raiders').id)
    expect(selected).toContain(OUTLAW_CONQUEROR_ID)
    expect(selected).not.toContain(CITIES_CONQUEROR_ID)
  })

  it('resolves a Listbot regiment unit line to the Outlaw member, never the Cities warscroll', () => {
    const listbot = [
      'Skaven',
      "Thanquol's Mutated Menagerie",
      '',
      "General's Handbook 2026-27",
      '',
      '- 1 x Rogue Engine (450)',
      '',
      '450/2000pts',
      '1 drop',
      '',
      'Generated by Listbot 4.0',
      '',
    ].join('\n')
    const selected = importedSelection(listbot)
    expect(selected).toContain(regimentByName('Rogue Engine').id)
    expect(selected).toContain(OUTLAW_CANNONADE_ID)
    expect(selected).not.toContain(CITIES_CANNONADE_ID)
  })
})

/**
 * Gotrek Gurnisson (issue #2047). The official Regiments of Renown (September 2025, page 5) prints
 * the regiment with ORGANISATION "Gotrek Gurnisson (see below)" and his warscroll, keyworded Order,
 * Duardin, Unique, Infantry, Hero, Ward (3+) with no faction keyword; Battle Profiles (September
 * 2026, page 60) lists nine inclusion factions. Wahapedia prints the organisation line as plain
 * text and the native-faction filter dropped the warscroll, so the regiment had no member and the
 * content-free-group prune removed every offer: no army could take Gotrek. The adapter now reads
 * plain-text members and a reviewed regiment-only adoption keeps the Fyreslayers collection copy.
 * corpus 2026-11-24 (#1757): Wahapedia now links the member to the Khazalite Holds collection
 * warscroll, which matches the November 2026 Battle Profiles, so that copy is the member.
 */
describe('Gotrek Gurnisson Regiment of Renown (issue #2047)', () => {
  const GOTREK_REGIMENT_ID =
    'content-group:ae141d5e-97b3-5c03-802f-abdc3800e52f' as CanonicalId<'content-group'>
  // corpus 2026-11-24 (#1757): the Khazalite Holds collection copy (was warscroll:4c80ed84-…).
  const GOTREK_WARSCROLL_ID = 'warscroll:47db169b-2fcb-5b56-9c82-08fc450369f9' as CanonicalId<'warscroll'>
  const GOTREK_INCLUSION_FACTIONS = [
    'Cities of Sigmar',
    'Daughters of Khaine',
    'Fyreslayers',
    'Idoneth Deepkin',
    'Kharadron Overlords',
    'Lumineth Realm-lords',
    'Seraphon',
    'Stormcast Eternals',
    'Sylvaneth',
  ]
  const includedEntities = (fromId: string) =>
    AOS4_CATALOG.relationships
      .filter(relationship => relationship.kind === 'includes' && relationship.from === fromId)
      .map(relationship => AOS4_CATALOG.entities.find(entity => entity.id === relationship.to)!)

  it('keeps its canonical id and is offered by exactly its nine official inclusion factions', () => {
    expect(regimentByName('Gotrek Gurnisson').id).toBe(GOTREK_REGIMENT_ID)
    expect(offeringFactionNames(GOTREK_REGIMENT_ID)).toEqual(GOTREK_INCLUSION_FACTIONS)
  })

  /**
   * October 2026 (#1757): the Khazalite Holds battle profiles (page 3) list the regiment for eight
   * factions without Fyreslayers, and a republished set takes precedence (core Battle Profiles,
   * page 1). A reviewed context override keeps the Fyreslayers offer only in the 2025-26 past
   * season it was printed under; saved Fyreslayers armies keep the pick as out-of-context content.
   */
  describe('October 2026 Fyreslayers eligibility', () => {
    const contextOf = (status: string) =>
      AOS4_CATALOG.rulesContexts.find(context => context.status === status && context.mode === 'standard')!
    const current = contextOf('current')
    const pastSeason = contextOf('past-season')
    const fyreslayers = () => factionByName('Fyreslayers')
    const offeringFactionsIn = (contextId: string) => {
      const factionNameById = new Map(
        AOS4_CATALOG.entities.flatMap(entity => (entity.kind === 'faction' ? [[entity.id, entity.name]] : []))
      )
      return AOS4_CATALOG.relationships
        .filter(
          relationship =>
            relationship.kind === 'offers' &&
            relationship.to === GOTREK_REGIMENT_ID &&
            (relationship.rulesContextIds ?? []).includes(contextId as never)
        )
        .map(relationship => factionNameById.get(relationship.from as never)!)
        .sort()
    }
    const document = (rulesContextId: string, explicitSelectionIds: string[]) =>
      createAos4ArmyDocument({
        id: 'army:fyreslayers-gotrek',
        name: 'Fyreslayers with Gotrek',
        rulesContextId: rulesContextId as never,
        explicitSelectionIds: explicitSelectionIds as never,
      })
    const gotrekOption = (rulesContextId: string, explicitSelectionIds: string[]) =>
      createAos4BuilderViewModel(AOS4_CATALOG, document(rulesContextId, explicitSelectionIds)).options.find(
        option => option.id === GOTREK_REGIMENT_ID
      )

    it('leaves Fyreslayers out of current and seasonal play and keeps them in the 2025-26 past season', () => {
      const withoutFyreslayers = GOTREK_INCLUSION_FACTIONS.filter(name => name !== 'Fyreslayers')
      expect(offeringFactionsIn(current.id)).toEqual(withoutFyreslayers)
      expect(offeringFactionsIn(seasonal.id)).toEqual(withoutFyreslayers)
      expect(offeringFactionsIn(pastSeason.id)).toEqual(GOTREK_INCLUSION_FACTIONS)
    })

    it('no longer offers the regiment to a new Fyreslayers army', () => {
      ;[current.id, seasonal.id].forEach(contextId =>
        expect(gotrekOption(contextId, [fyreslayers().id])).toBeUndefined()
      )
      expect(gotrekOption(pastSeason.id, [fyreslayers().id])).toMatchObject({
        available: true,
        selected: false,
      })
    })

    it('keeps a saved Fyreslayers pick intact and files it as out-of-context content', () => {
      const saved = document(current.id, [fyreslayers().id, GOTREK_REGIMENT_ID])
      // Local storage, cloud armies, and share links all read a document through deserialization.
      const reloaded = deserializeAos4ArmyDocument(serializeAos4ArmyDocument(saved), AOS4_CATALOG)
      expect(reloaded.document?.explicitSelectionIds).toContain(GOTREK_REGIMENT_ID)
      expect(reloaded.diagnostics).toEqual([])

      const option = createAos4BuilderViewModel(AOS4_CATALOG, reloaded.document!).options.find(
        candidate => candidate.id === GOTREK_REGIMENT_ID
      )
      // Selected but not available in current play: the builder files it with historical content
      // instead of presenting it as a current choice, and the player can still remove it.
      expect(option).toMatchObject({ selected: true, available: false, overlay: 'historical' })
      expect(
        resolveSelection(AOS4_CATALOG, {
          explicitIds: reloaded.document!.explicitSelectionIds,
          rulesContextId: current.id,
        }).selectedIds
      ).toContain(GOTREK_REGIMENT_ID)
    })

    describe('reminders and print for a kept pick', () => {
      const UNOFFERED = 'Not available to this army'
      // corpus 2026-11-24 (#1757): the Khazalite Holds warscroll's abilities.
      const gotrekReminders = (reminders: Aos4ReminderViewModel[]) =>
        reminders.filter(reminder =>
          ['INDIFFERENT AND PRAGMATIC', 'TOO STUBBORN TO DIE', 'A GLORIOUS DOOM'].includes(reminder.name)
        )
      const labels = (reminder: { tags?: Array<{ label: string }> }) =>
        (reminder.tags ?? []).map(tag => tag.label)

      it.each([
        ['current', () => current.id],
        ['seasonal', () => seasonal.id],
      ])(
        'marks his rules as not available to a Fyreslayers army in %s play, on screen and in print',
        (_label, contextId) => {
          const saved = document(contextId(), [fyreslayers().id, GOTREK_REGIMENT_ID])
          const reminders = createAos4ReminderViewModel(AOS4_CATALOG, saved)
          // The pick stays selected, so its rules still show; they no longer read as current.
          // corpus 2026-11-24 (#1757): the Khazalite Holds warscroll has three abilities (was two).
          expect(gotrekReminders(reminders)).toHaveLength(3)
          gotrekReminders(reminders).forEach(reminder => {
            expect(labels(reminder)).toContain(UNOFFERED)
            expect(reminder.accessibleLabel).toContain(UNOFFERED)
          })
          // Nothing else in the army carries the mark.
          expect(reminders.filter(reminder => labels(reminder).includes(UNOFFERED))).toHaveLength(3)

          const print = createAos4PrintDocument(createPrintableAos4Reminders(AOS4_CATALOG, saved), {
            armyName: 'Fyreslayers with Gotrek',
            factionName: 'Fyreslayers',
          })
          const printed = print.sections
            .flatMap(section => section.rules)
            .filter(rule => /INDIFFERENT AND PRAGMATIC|TOO STUBBORN TO DIE|A GLORIOUS DOOM/.test(rule.title))
          expect(printed).toHaveLength(3)
          printed.forEach(rule => expect(labels(rule)).toContain(UNOFFERED))
        }
      )

      it('leaves his rules unmarked where the regiment is offered', () => {
        const pastSeasonArmy = document(pastSeason.id, [fyreslayers().id, GOTREK_REGIMENT_ID])
        const stormcastArmy = document(seasonal.id, [
          factionByName('Stormcast Eternals').id,
          GOTREK_REGIMENT_ID,
        ])
        ;[pastSeasonArmy, stormcastArmy].forEach(army => {
          const reminders = gotrekReminders(createAos4ReminderViewModel(AOS4_CATALOG, army))
          // corpus 2026-11-24 (#1757): three abilities on the Khazalite Holds warscroll.
          expect(reminders).toHaveLength(3)
          reminders.forEach(reminder => expect(labels(reminder)).not.toContain(UNOFFERED))
        })
      })
    })

    it('warns when an official app Fyreslayers roster buys the regiment', () => {
      const { parsedRoster } = decodeAos4TextRoster(
        [
          'Gotrek import 320/2000 pts',
          '-----',
          'Fyreslayers',
          "General's Handbook 2026-27",
          '-----',
          'Regiments of Renown',
          'Gotrek Gurnisson (320)',
          'Gotrek Gurnisson',
          '-----',
          'Created with Warhammer Age of Sigmar: The App',
          'App: v1.36.0 (1) | Data: v466',
          '',
        ].join('\n')
      )
      const preview = resolveParsedRoster(AOS4_CATALOG, parsedRoster!, {
        defaultRulesContextId: AOS4_DEFAULT_RULES_CONTEXT_ID,
        createDocumentId: () => 'army:fyreslayers-gotrek-import',
      })
      expect(preview.diagnostics.map(diagnostic => diagnostic.code)).toContain('inapplicable-selection')
      expect(preview.proposedDocument?.explicitSelectionIds ?? []).not.toContain(GOTREK_REGIMENT_ID)
    })
  })

  it('brings exactly his warscroll, with the printed profile, abilities, and weapon', () => {
    expect(includedEntities(GOTREK_REGIMENT_ID).map(entity => `${entity.kind}:${entity.id}`)).toEqual([
      `warscroll:${GOTREK_WARSCROLL_ID}`,
    ])
    const warscroll = AOS4_CATALOG.entities.find(
      (entity): entity is Warscroll => entity.id === GOTREK_WARSCROLL_ID
    )!
    expect(warscroll).toMatchObject({
      name: 'Gotrek Gurnisson',
      characteristics: { move: '4"', health: '8', save: '5+', control: '2', ward: '3+' },
      // corpus 2026-11-24 (#1757): the Khazalite Holds copy carries its faction keyword.
      keywords: ['DUARDIN', 'HERO', 'INFANTRY', 'KHAZALITE HOLDS', 'ORDER', 'UNIQUE', 'WARD (3+)'],
    })
    const members = includedEntities(GOTREK_WARSCROLL_ID)
    // corpus 2026-11-24 (#1757): the Khazalite Holds warscroll's rules and its battle profile; its
    // weapon prints the official "Zangrom-Thaz" spelling the Fyreslayers copy's "Zangrom-az" lacked.
    expect(members.map(entity => `${entity.kind}:${entity.name}`).sort()).toEqual([
      'ability:A GLORIOUS DOOM',
      'ability:INDIFFERENT AND PRAGMATIC',
      'ability:TOO STUBBORN TO DIE',
      'battle-profile:Gotrek Gurnisson battle profile',
      'weapon:Zangrom-Thaz',
    ])
    const doom = members.find((entity): entity is Ability => entity.name === 'A GLORIOUS DOOM')!
    expect(doom.timings).toEqual([expect.objectContaining({ raw: 'Passive', window: { kind: 'always' } })])
  })

  // corpus 2026-11-24 (#1757): the regiment's member is now the Khazalite Holds Gotrek warscroll,
  // which the November 2026 Battle Profiles (page 14) lists as a Khazalite Holds unit; only that
  // faction offers it directly (unchanged since corpus 2026-11-19), every other army only through
  // the regiment.
  it('offers his warscroll directly only to Khazalite Holds: elsewhere he comes through the regiment', () => {
    expect(
      AOS4_CATALOG.relationships
        .filter(relationship => relationship.kind === 'offers' && relationship.to === GOTREK_WARSCROLL_ID)
        .map(relationship => relationship.from)
    ).toEqual([factionByName('Khazalite Holds').id])
  })

  it('shows the regiment as a builder option for Stormcast Eternals but not for Nighthaunt', () => {
    const builderNames = (factionName: string) =>
      createAos4BuilderViewModel(AOS4_CATALOG, {
        id: 'test',
        name: 'test',
        rulesContextId: seasonal.id,
        explicitSelectionIds: [factionByName(factionName).id],
        reminderPreferences: {},
      } as never)
        .options.filter(option => option.groupType === 'regiment-of-renown')
        .map(option => option.name)
    expect(builderNames('Stormcast Eternals')).toContain('Gotrek Gurnisson')
    expect(builderNames('Nighthaunt')).not.toContain('Gotrek Gurnisson')
  })

  it('surfaces his reminders when a Stormcast Eternals army buys the regiment', () => {
    const selection = resolveSelection(AOS4_CATALOG, {
      explicitIds: [factionByName('Stormcast Eternals').id, GOTREK_REGIMENT_ID],
      rulesContextId: seasonal.id,
    })
    expect(selection.diagnostics).toEqual([])
    expect(selection.selectedIds).toContain(GOTREK_WARSCROLL_ID)
    expect(projectReminders(AOS4_CATALOG, selection).map(reminder => reminder.name)).toEqual(
      // corpus 2026-11-24 (#1757): the Khazalite Holds warscroll's abilities.
      expect.arrayContaining(['INDIFFERENT AND PRAGMATIC', 'TOO STUBBORN TO DIE', 'A GLORIOUS DOOM'])
    )
  })

  it('resolves an official app roster that buys Gotrek to the regiment and his warscroll', () => {
    const { parsedRoster, diagnostics } = decodeAos4TextRoster(
      [
        'Gotrek import 320/2000 pts',
        '-----',
        'Stormcast Eternals',
        "General's Handbook 2026-27",
        '-----',
        'Regiments of Renown',
        'Gotrek Gurnisson (320)',
        'Gotrek Gurnisson',
        '-----',
        'Created with Warhammer Age of Sigmar: The App',
        'App: v1.36.0 (1) | Data: v466',
        '',
      ].join('\n')
    )
    expect(diagnostics).toEqual([])
    const preview = resolveParsedRoster(AOS4_CATALOG, parsedRoster!, {
      defaultRulesContextId: AOS4_DEFAULT_RULES_CONTEXT_ID,
      createDocumentId: () => 'army:gotrek-import',
    })
    expect(preview.diagnostics).toEqual([])
    const document = preview.proposedDocument!
    const selection = resolveSelection(AOS4_CATALOG, {
      explicitIds: document.explicitSelectionIds,
      rulesContextId: document.rulesContextId,
    })
    expect(selection.diagnostics).toEqual([])
    expect(selection.selectedIds).toEqual(expect.arrayContaining([GOTREK_REGIMENT_ID, GOTREK_WARSCROLL_ID]))
  })
})
