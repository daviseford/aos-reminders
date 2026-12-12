import fs from 'node:fs'

import { AOS4_CATALOG, AOS4_DEFAULT_RULES_CONTEXT_ID, AOS4_RUNTIME_PROJECTION } from '../../aos4/generated'
import { buildArmyOfRenownIndex, resolveParsedRoster } from '../../aos4/import'
import { projectReminders } from '../../aos4/reminders'
import { resolveSelection } from '../../aos4/select'
import { decodeAos4TextRoster } from '../../importers'
import {
  decodeOfficialAppFixture,
  officialAppExpectedPath,
  officialAppFixtureIds,
  officialAppGolden,
  readOfficialAppExpected,
  readOfficialAppFixture,
} from '../support/officialAppFixtures'

const ids = officialAppFixtureIds()

const factionNames = new Set(
  AOS4_RUNTIME_PROJECTION.entities.filter(entity => entity.kind === 'faction').map(entity => entity.name)
)

/**
 * Lines the app emits that are bookkeeping rather than roster content. A selection label matching
 * any of these means the parser mistook scaffolding for a unit — the failure mode that let a
 * `-----` separator become a faction name.
 */
const scaffoldingPattern =
  /^(?:[-–—]{2,}|Regiment \d+|Auxiliary Units|Auxiliaries|Faction Terrain|Regiments? of Renown|Drops?:|App:|Army of Renown|Battle Tactics? Cards?:|Legends|General|Reinforced)$/i

describe('official app list fixtures', () => {
  it('has at least one fixture and a golden for each', () => {
    expect(ids.length).toBeGreaterThan(0)
    const missing = ids.filter(id => !fs.existsSync(officialAppExpectedPath(id)))
    expect(missing).toEqual([])
  })

  it.each(ids)('%s matches its recorded golden', id => {
    expect(officialAppGolden(id)).toEqual(readOfficialAppExpected(id))
  })

  it.each(ids)('%s imports cleanly and declares a faction the catalog knows', id => {
    const { parsedRoster, diagnostics } = decodeOfficialAppFixture(id)

    // Illegal armies are a tournament organiser's problem, not the importer's. These fixtures are
    // deliberately over points; they must still decode without complaint.
    expect(diagnostics).toEqual([])
    expect(parsedRoster).toBeDefined()
    expect(factionNames).toContain(parsedRoster?.declaredFaction)
  })

  it.each(ids)('%s produces no selection built from scaffolding', id => {
    const { parsedRoster } = decodeOfficialAppFixture(id)
    const sourceLines = readOfficialAppFixture(id).split(/\r\n?|\n/)

    for (const selection of parsedRoster?.selections ?? []) {
      expect(selection.label.trim()).not.toBe('')
      expect(selection.label).not.toMatch(scaffoldingPattern)
      // A points cost is roster metadata; it must never survive into a label we try to resolve.
      expect(selection.label).not.toMatch(/\(\s*\+?\d+\s*(?:pts?|points?)?\s*\)$/i)
      // Every selection must be traceable to a real, non-empty line of the source roster.
      expect(sourceLines[selection.line - 1]?.trim()).not.toBe('')
    }
  })

  it.each(ids)('%s decodes deterministically and survives CRLF', id => {
    const text = readOfficialAppFixture(id)
    expect(decodeOfficialAppFixture(id)).toEqual(decodeOfficialAppFixture(id))
    expect(decodeAos4TextRoster(text.replace(/\n/g, '\r\n'))).toEqual(decodeAos4TextRoster(text))
  })
})

/**
 * What these rosters actually resolve to against the accepted corpus (issue #1783).
 *
 * The tests above stop at decoding, which is where the parser's job ends. Everything below is
 * about the far larger loss that came after it: real lists resolving against real data and quietly
 * dropping content the catalog was holding all along. Named labels rather than totals, because a
 * count that drifts down by one tells you nothing about which player lost what.
 */
/** Memoized: resolving against the full catalog costs a fifth of a second, and ids repeat. */
const resolutions = new Map<string, ReturnType<typeof resolveOnce>>()

const resolveOnce = (id: string) => {
  const { parsedRoster } = decodeOfficialAppFixture(id)
  if (!parsedRoster) throw new Error(`Fixture ${id} did not decode`)
  const preview = resolveParsedRoster(AOS4_CATALOG, parsedRoster, {
    defaultRulesContextId: AOS4_DEFAULT_RULES_CONTEXT_ID,
    createDocumentId: () => `army:${id}`,
  })
  return { parsedRoster, preview, matched: new Set(preview.matches.map(match => match.label)) }
}

const resolveFixture = (id: string) => {
  const cached = resolutions.get(id) ?? resolveOnce(id)
  resolutions.set(id, cached)
  return cached
}

describe('official app list resolution', () => {
  it('recognises the corpus Armies of Renown without sweeping in enhancement tables', () => {
    const index = buildArmyOfRenownIndex(AOS4_CATALOG)
    const named = (id: string) => AOS4_CATALOG.entities.find(entity => entity.id === id)?.name.trim() ?? ''
    const containerNames = Array.from(index.containerIds, named)

    expect(containerNames).toContain('Da King’s Gitz')
    expect(containerNames).toContain('The First Phalanx of Ionrach')
    expect(containerNames).toContain('Pioneer Outpost')

    /**
     * These nest a singular variant under its own plural — the one other shape in the corpus that
     * looks like an army from a distance, and the reason a section heading has to be present.
     */
    expect(containerNames).not.toContain('Monstrous Traits')
    expect(containerNames).not.toContain('Accursed Devices')
    expect(containerNames).not.toContain('Marks of Vulcatrix')

    // Every army the corpus carries, and no more; a data refresh that moves this should be read.
    // Corpus 2026-10-14 adds the two official Khazalite Holds Spearhead armies (Drakkblud’s
    // Clanguard, Magmic Fyrd), indexed like every Wahapedia Spearhead army (Saga Axeband).
    // Corpus 2026-10-20 adds Legions of Nagash to four Death factions (#1757).
    // Corpus 2026-10-20b adds the two source-supported Khazalite Holds Armies of Renown (#2087).
    // Corpus 2026-11-17 (#1757) retired both after the BSData takedown; corpus 2026-11-19 (#1757)
    // restores them from the Wahapedia Khazalite Holds page, with Valankrom’s War Throng (never the
    // BSData "Throng of Valankrom" translation).
    expect(containerNames).toContain('Throngankor Alliance')
    expect(containerNames).toContain('Fyrd of Fyrepeak')
    expect(containerNames).toContain('Valankrom’s War Throng')
    expect(containerNames).not.toContain('Throng of Valankrom')
    // Corpus 2026-10-27 adds three Wahapedia Spearhead armies (#1757).
    expect(containerNames).toEqual(
      expect.arrayContaining(['Epicurean Revellers', 'Warglutt Marauders', 'Mawseeker Mob'])
    )
    // Corpus 2026-10-29 adds the Khazalite Holds Lofnir Drothkeepers and The Duardin Ascendant variants (#1757);
    // corpus 2026-11-17 retires Fyrd of Fyrepeak and Throngankor Alliance (#1757); corpus 2026-11-19
    // (#1757) restores both, adds Valankrom’s War Throng and the Khazalite Holds Saga Axeband Spearhead.
    // corpus 2026-11-25 (#1757) adds the official Claws of Tepok Spearhead.
    // corpus 2026-12-11b (#1757) adds the Seraphon Envoys of Tepok and Starborne Warhost.
    expect(containerNames).toEqual(expect.arrayContaining(['Envoys of Tepok', 'Starborne Warhost']))
    expect(index.containerIds.size).toBe(132)
  })

  it('resolves an Army of Renown and the lores nested under it', () => {
    const { matched, preview } = resolveFixture('gg-001-army-of-renown')

    expect(matched).toContain("Da King's Gitz")
    expect(matched).toContain("Da King's Gitz Spell Lore")
    expect(matched).toContain("Da King's Gitz Manifestation Lore")
    expect(preview.proposedDocument).toBeDefined()
  })

  it.each([
    ['idk-001-renown-army-no-lore', 'The First Phalanx of Ionrach'],
    ['ko-001-renown-army-repeats', 'Pioneer Outpost'],
  ])('%s resolves its Army of Renown (%s)', (id, army) => {
    expect(resolveFixture(id).matched).toContain(army)
  })

  it('keeps a lapsed season’s content for a roster built during it', () => {
    const { matched, preview } = resolveFixture('om-001-multi-terrain-auxiliaries')

    // A General's Handbook 2025-26 formation, and two unit variants that season introduced.
    expect(matched).toContain('Greedy Eaters')
    expect(matched).toContain('Scourge of Ghyran Ironblaster')
    expect(matched).toContain('Scourge of Ghyran Gnoblar Scraplauncher')
    // The roster declares General's Handbook 2025-26, which we carry as a past season (#2042): it
    // lands there, with no superseded-season fallback warning, and keeps the historical overlay for
    // anything retired after the season ended.
    const pastSeason = AOS4_CATALOG.rulesContexts.find(context => context.status === 'past-season')!
    expect(preview.proposedDocument?.rulesContextId).toBe(pastSeason.id)
    expect(preview.proposedDocument?.rulesContextId).not.toBe(AOS4_DEFAULT_RULES_CONTEXT_ID)
    expect(preview.proposedDocument?.allowsHistorical).toBe(true)
    expect(preview.diagnostics.map(diagnostic => diagnostic.code)).not.toContain('unsupported-context')
  })

  it('leaves a current-season roster on the current season alone', () => {
    const { preview } = resolveFixture('ser-001-current-format')

    expect(preview.proposedDocument?.allowsHistorical).toBeUndefined()
    // corpus 2026-12-08b (#2126): the list names a lore the November 2026 battletome dropped.
    expect(preview.diagnostics.map(diagnostic => diagnostic.message)).toEqual([
      `Couldn't find a spell-lore named "Lore of Primal Jungles", so it was not imported.`,
    ])
  })

  /**
   * The five universal manifestation lores belong to no army — any list may take them — so every
   * faction has to reach them. They were absent entirely until the Endless Spells page stopped
   * decoding to nothing (issue #1791).
   */
  it.each([
    ['cos-001-grudgebound-legends', 'Morbid Conjuration'],
    ['cos-001-grudgebound-legends', 'Forbidden Power'],
    ['fs-001-older-handbook', 'Aetherwrought Machineries'],
    ['gg-001-army-of-renown', 'Primal Energy'],
    ['hh-001-renown-stress', 'Twilit Sorceries'],
    ['lrl-001-multi-lore', 'Krondspine Incarnate'],
  ])('%s reaches the universal manifestation lore "%s"', (id, lore) => {
    expect(resolveFixture(id).matched).toContain(lore)
  })

  it("resolves a general's regiment and its GHB 2026-27 honours (issue #1853)", () => {
    const { matched, preview } = resolveFixture('skv-002-generals-regiment-asterisk-bullets')

    // The units that were silently dropped while `General's Regiment` was not a section header.
    expect(matched).toContain('Thanquol on Boneripper')
    expect(matched).toContain('Rat Ogors')
    // The `*`-bulleted enhancements that surfaced as unknown warscrolls before the fix.
    expect(matched).toContain('Anabolic Accelerators')
    expect(matched).toContain('Foulhide')
    expect(matched).toContain('Master of the Swarm')
    // "Anabolic Accelerators" is both a content-group and the ability inside it; the pair must
    // collapse to the offered group rather than fail as ambiguous.
    expect(preview.diagnostics).toEqual([])
  })

  /**
   * Names the corpus genuinely does not carry must keep failing closed.
   *
   * The official battle-profile ledger carries no bare `Freeguild Marshal`, only the Relic Envoy
   * and Griffon variants. Resolving either to a neighbour would produce reminders for a unit the
   * player never took.
   */
  it('sce-001-exported-version-format reports "Freeguild Marshal" rather than guessing at a near-miss', () => {
    const { matched, preview } = resolveFixture('sce-001-exported-version-format')

    expect(matched).not.toContain('Freeguild Marshal')
    expect(preview.diagnostics).toContainEqual(
      expect.objectContaining({
        code: 'unknown-selection',
        severity: 'warning',
        message: expect.stringContaining('Freeguild Marshal'),
      })
    )
  })

  /**
   * `Mask of the Deceiver` is both the regiment and its sole member warscroll, and the corpus
   * currently carries neither in a usable form: the member is an Underworlds warband warscroll
   * the collection pages lack, and with no meaningful content behind it the regiment group's
   * `offers` edges are pruned. Both lines therefore fail closed with named diagnostics — the
   * member as unknown, the container as inapplicable — rather than resolving the member to its
   * own bundle or riding the members' cross-faction bypass into the army.
   */
  it('ij-001-renown-heavy fails both Mask of the Deceiver lines closed with named diagnostics', () => {
    const { matched, preview } = resolveFixture('ij-001-renown-heavy')

    expect(matched).not.toContain('Mask of the Deceiver')
    expect(preview.diagnostics).toContainEqual(
      expect.objectContaining({
        code: 'unknown-selection',
        severity: 'warning',
        message: expect.stringContaining('Mask of the Deceiver'),
      })
    )
    expect(preview.diagnostics).toContainEqual(
      expect.objectContaining({
        code: 'inapplicable-selection',
        severity: 'warning',
        message: expect.stringContaining('Mask of the Deceiver'),
      })
    )
  })

  /**
   * The issue #1858 repro list, verbatim: importing it must surface the regiment's own passive.
   *
   * The regiment bundle line used to be discarded as unresolvable scaffolding, so the import
   * succeeded while silently losing IRONCLAD DESPOILERS. Now the bundle resolves to the
   * classified `regiment-of-renown` content group, the import's selection state matches a manual
   * builder pick, and the passive lands in the reminders alongside the members' own abilities.
   */
  it('skv-003-skaldior-regiment-ability imports the regiment and its passive lands in the reminders', () => {
    const { matched, preview } = resolveFixture('skv-003-skaldior-regiment-ability')

    expect(preview.diagnostics).toEqual([])
    expect(matched).toContain("Lord Skaldior's Chosen")
    expect(matched).toContain('Chaos Lord on Daemonic Mount')
    expect(matched).toContain('Chaos Knights')
    expect(matched).toContain('Chaos Warriors')

    const document = preview.proposedDocument
    expect(document).toBeDefined()
    const selection = resolveSelection(AOS4_CATALOG, {
      explicitIds: document!.explicitSelectionIds,
      rulesContextId: document!.rulesContextId,
    })
    expect(selection.diagnostics).toEqual([])
    const regiment = AOS4_CATALOG.entities.find(
      entity =>
        entity.kind === 'content-group' &&
        entity.groupType === 'regiment-of-renown' &&
        entity.name === 'Lord Skaldior’s Chosen'
    )!
    expect(selection.selectedIds).toContain(regiment.id)

    const reminders = projectReminders(AOS4_CATALOG, selection).map(reminder => reminder.name)
    expect(reminders).toContain('IRONCLAD DESPOILERS')
  })

  /**
   * The regiment container respects its inclusion list even though its members do not.
   *
   * Members ride the cross-faction bypass by design — the band brings units the army cannot
   * otherwise field. The container must not: its inclusion list *is* the faction's `offers`
   * edges, so a Sylvaneth roster naming Lord Skaldior's Chosen (a regiment only six Chaos
   * factions may include) has to surface inapplicable-selection instead of importing the whole
   * Chaos regiment cleanly.
   */
  it('refuses the regiment container for a faction outside its inclusion list', () => {
    const text = [
      'Test 530/2000 pts',
      '-----',
      'Grand Alliance Order | Sylvaneth | Harvestboon',
      '-----',
      'Regiments of Renown',
      "Lord Skaldior's Chosen (530)",
      'Chaos Lord on Daemonic Mount',
      'Chaos Knights',
      'Chaos Warriors',
      '-----',
      'Created with Warhammer Age of Sigmar: The App',
      'App: v1.36.0 (1) | Data: v466',
    ].join('\n')
    const { parsedRoster } = decodeAos4TextRoster(text)
    expect(parsedRoster).toBeDefined()
    const preview = resolveParsedRoster(AOS4_CATALOG, parsedRoster!, {
      defaultRulesContextId: AOS4_DEFAULT_RULES_CONTEXT_ID,
      createDocumentId: () => 'army:sylvaneth-skaldior',
    })

    const labels = preview.matches.map(match => match.label)
    expect(labels).not.toContain("Lord Skaldior's Chosen")
    expect(preview.diagnostics).toContainEqual(
      expect.objectContaining({
        code: 'inapplicable-selection',
        severity: 'warning',
        message: expect.stringContaining("Lord Skaldior's Chosen"),
      })
    )
    // The member bypass is untouched: the units the roster states still resolve cross-faction.
    expect(labels).toContain('Chaos Lord on Daemonic Mount')
    expect(labels).toContain('Chaos Knights')
    expect(labels).toContain('Chaos Warriors')
  })

  const regimentProbe = (declaredFaction: string, label: string) =>
    resolveParsedRoster(
      AOS4_CATALOG,
      {
        source: 'official-app-text',
        proposedName: 'regiment probe',
        declaredFaction,
        selections: [{ line: 3, label, kindHint: 'regiment-of-renown', isRegimentOfRenown: true }],
      },
      { defaultRulesContextId: AOS4_DEFAULT_RULES_CONTEXT_ID, createDocumentId: () => 'army:probe' }
    )

  /**
   * A regiment the corpus does not carry must fail closed as a named diagnostic, never a silent
   * drop or a guess. Urrgar's Maulerguts was the live case until the Ossiarch Bonereapers
   * collection page re-pinned in corpus 2026-09-30 (#2037) published it, as the Sons of Behemat
   * page did for Okar's Torrbad (corpus 2026-09-25, #1999); every official regiment row now has a
   * classified group, so the probe uses a label no source publishes.
   */
  it('reports an unclassified regiment instead of dropping or guessing', () => {
    const preview = regimentProbe('Ogor Mawtribes', "Grumbar's Unpublished Regiment")
    expect(preview.matches).toEqual([])
    expect(preview.diagnostics).toContainEqual(
      expect.objectContaining({
        code: 'unknown-selection',
        severity: 'warning',
        message: expect.stringContaining("Grumbar's Unpublished Regiment"),
      })
    )
  })

  it("resolves Urrgar's Maulerguts for an inclusion faction and refuses it for Ogor Mawtribes (#2037)", () => {
    expect(regimentProbe('Ironjawz', "Urrgar's Maulerguts").matches.map(match => match.label)).toEqual([
      "Urrgar's Maulerguts",
    ])
    const ogor = regimentProbe('Ogor Mawtribes', "Urrgar's Maulerguts")
    expect(ogor.matches).toEqual([])
    expect(ogor.diagnostics).toContainEqual(
      expect.objectContaining({
        code: 'inapplicable-selection',
        message: expect.stringContaining("Urrgar's Maulerguts"),
      })
    )
  })
})
