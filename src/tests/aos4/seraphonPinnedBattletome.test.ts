import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { ACCEPTED_MANIFEST_PATH, ACCEPTED_REVIEW_PATH } from '../../aos4/data/acceptedRevision'
import type { Ability, CanonicalId, ContentGroup, Faction, Warscroll } from '../../aos4/domain'
import { AOS4_CATALOG, AOS4_DEFAULT_RULES_CONTEXT_ID } from '../../aos4/generated'
import { createAos4ArmyDocument } from '../../aos4/state'
import { createAos4BuilderViewModel, createAos4ReminderViewModel } from '../../aos4/view'
import { resolveSelection } from '../../aos4/select'
import { AOS4_FULL_CATALOG } from '../support/aos4FullCatalog'

/**
 * Corpus 2026-12-08b (#2126) shipped Battletome: Seraphon from one approved, pinned community
 * catalogue. Corpus 2026-12-11b (#1757) meets that source's verification condition: the 2026-12-09
 * Wahapedia Seraphon pages print the battletome, so they replace it, and every id a saved army holds
 * for a rule the pages still print stays the same.
 */
const review = JSON.parse(readFileSync(path.join(process.cwd(), ACCEPTED_REVIEW_PATH), 'utf8'))
const manifest = JSON.parse(readFileSync(path.join(process.cwd(), ACCEPTED_MANIFEST_PATH), 'utf8'))
const current = AOS4_CATALOG.rulesContexts.find(
  context => context.mode === 'standard' && context.status === 'current'
)!.id
const byId = new Map(AOS4_CATALOG.entities.map(entity => [entity.id, entity]))
const seraphon = AOS4_CATALOG.entities.find(
  (entity): entity is Faction => entity.kind === 'faction' && entity.name === 'Seraphon'
)!
const includes = (id: CanonicalId) =>
  AOS4_CATALOG.relationships
    .filter(relationship => relationship.kind === 'includes' && relationship.from === id)
    .map(relationship => byId.get(relationship.to)!)
const unit = (name: string) =>
  AOS4_CATALOG.entities.find(
    (entity): entity is Warscroll =>
      entity.kind === 'warscroll' &&
      entity.name === name &&
      entity.factionIds.includes(seraphon.id) &&
      entity.rulesContextIds.includes(current)
  )!
const army = (...ids: CanonicalId[]) =>
  createAos4ArmyDocument({
    id: 'army:test-seraphon-battletome',
    name: 'Seraphon Battletome Test',
    rulesContextId: AOS4_DEFAULT_RULES_CONTEXT_ID,
    explicitSelectionIds: [seraphon.id, ...ids],
  })
const reminderNames = (...ids: CanonicalId[]) =>
  createAos4ReminderViewModel(AOS4_CATALOG, army(...ids)).map(reminder => reminder.name)

const PRAYERS = 'content-group:7cbffff8-314f-548e-a17f-ebb4bb506de6' as CanonicalId
/** The previous battletome's Speed of Huanchi spell, historical until this corpus. */
const OLD_SPEED_OF_HUANCHI = 'ability:0078df14-c3f5-53c5-a93f-3fc40aa84392' as CanonicalId
const SERAPHON_PAGES =
  /^source-record:wahapedia:html%3Ahttps%3A%2F%2Fwahapedia\.ru%2Faos4%2Ffactions%2Fseraphon%2F/

describe('Battletome: Seraphon from the 2026-12-09 Wahapedia pages (#1757, #2126)', () => {
  it('retires the pinned community catalogue the pages replace', () => {
    expect(review.communityWarscrollSources).toEqual([])
    expect(
      (manifest.artifacts as Array<{ requestUrl: string }>).filter(artifact =>
        artifact.requestUrl.includes('opengameproject/aos-data')
      )
    ).toEqual([])
    expect(
      AOS4_FULL_CATALOG.entities.filter(entity =>
        entity.sourceRefs.some(reference => reference.sourceRecordId.startsWith('source-record:bsdata:'))
      )
    ).toEqual([])
  })

  it('ships all three prayers from the faction page, keeping their ids', () => {
    const prayers = includes(PRAYERS) as Ability[]
    expect(prayers.map(prayer => [prayer.id, prayer.name, prayer.cost, prayer.keywords]).sort()).toEqual([
      [
        'ability:688f08cd-8eaa-5c3b-a462-4d6d20689fdb',
        'TEACHINGS OF TEPOK',
        { kind: 'prayer', value: 3 },
        ['PRAYER'],
      ],
      [
        'ability:69456d52-47ba-59ca-a147-436983b95822',
        'SPEED OF HUANCHI',
        { kind: 'prayer', value: 4 },
        ['PRAYER'],
      ],
      [
        'ability:9d43c931-b32c-574d-a56a-5466733b96a9',
        'BITE OF CHOTEC',
        { kind: 'prayer', value: 4 },
        ['PRAYER', 'UNLIMITED'],
      ],
    ])
    const text = (name: string) => JSON.stringify(prayers.find(prayer => prayer.name === name)!.text)
    expect(text('SPEED OF HUANCHI')).toContain('visible friendly SKINK unit')
    expect(text('SPEED OF HUANCHI')).toContain('If the chanting roll was 7+, the target can move 8')
    expect(text('TEACHINGS OF TEPOK')).toContain('ignore the effect of Charge (+1 Damage)')
    prayers.forEach(prayer =>
      expect(
        AOS4_FULL_CATALOG.entities
          .find(entity => entity.id === prayer.id)!
          .sourceRefs.every(reference => SERAPHON_PAGES.test(reference.sourceRecordId))
      ).toBe(true)
    )
  })

  it('never reuses the old Speed of Huanchi spell for the new prayer', () => {
    expect(byId.has(OLD_SPEED_OF_HUANCHI as never)).toBe(false)
    expect(includes(PRAYERS).map(entity => entity.id)).not.toContain(OLD_SPEED_OF_HUANCHI)
  })

  it.each([
    ['Skink Starseer', 'PRIEST (1)'],
    ['Skink Starpriest', 'PRIEST (1)'],
    ['Skink Oracle on Troglodon', 'PRIEST (1)'],
    ['Blessed Tetaxi, Prophet of Tepok', 'PRIEST (2)'],
    ['Slann Starmaster', 'WIZARD (3)'],
    ['Lord Kroak', 'WIZARD (3)'],
  ])('gives %s the keyword %s and no other casting rank', (name, rank) => {
    expect(unit(name).keywords.filter(keyword => /^(PRIEST|WIZARD)/.test(keyword))).toEqual([rank])
  })

  it('replaces the whole asterism framework at once', () => {
    const names = reminderNames()
    expect(names).toEqual(
      expect.arrayContaining(['WILL OF THE OLD ONES', 'HEED THE STARS', 'COILS OF SOTEK', 'EYE OF TEPOK'])
    )
    expect(names).not.toContain('THE GREAT PLAN')
    expect(names).not.toContain('FURTHER THE GREAT PLAN')
  })

  it('keeps Interpret the Great Plan, read from the page prose, under its id', () => {
    const plan = byId.get('ability:ef3a437b-6013-50ab-ac67-63e1488eb0c8' as CanonicalId) as Ability
    expect(plan.name).toBe('Interpret the Great Plan')
    expect(JSON.stringify(plan.text)).toContain('Protect the Realmshaper')
    expect(JSON.stringify(plan.text)).not.toMatch(/following abilities|not an ability/)
    expect(
      AOS4_CATALOG.relationships.some(
        relationship =>
          relationship.kind === 'includes' &&
          relationship.from === ('content-group:5d3b9d48-5503-5b37-bbc4-562de65e0c84' as CanonicalId) &&
          relationship.to === plan.id
      )
    ).toBe(true)
    expect(reminderNames()).toContain('Interpret the Great Plan')
  })

  it('keeps the formation ids under the page names and offers the heroic traits the printed book lists', () => {
    const offered = AOS4_CATALOG.relationships
      .filter(
        relationship =>
          relationship.kind === 'offers' &&
          relationship.from === seraphon.id &&
          relationship.rulesContextIds?.includes(current)
      )
      .map(relationship => byId.get(relationship.to)!)
    // Battle Profiles - Seraphon names two of these "Starhost"; the naming-discrepancy ledger and the
    // import label aliases carry that difference.
    expect(
      offered
        .filter(entity => /(Warhost|Starhost)$/.test(entity.name) && entity.kind === 'content-group')
        .filter(entity => (entity as ContentGroup).groupType === 'battle-formation')
        .map(entity => [entity.name, entity.id])
        .sort()
    ).toEqual([
      ['Brightfang Warhost', 'content-group:f559f712-1dcc-5f59-9385-32aa8639ad36'],
      ['Shadowstrike Warhost', 'content-group:8e7b7de7-ef5a-5d5c-8c65-b5440af9a8f4'],
      ['Swiftfeather Warhost', 'content-group:6164477c-8d84-55f0-a7ec-ba51d6278e84'],
      ['Thunderquake Warhost', 'content-group:3fbd19bd-e04c-551f-a7f2-ca135fa89f96'],
    ])
    const traits = offered.filter(entity => entity.name === 'Celestial Disciplines')
    expect(traits).toHaveLength(1)
    expect(
      includes(traits[0].id)
        .map(entity => entity.name)
        .sort()
    ).toEqual(['ARCANE RECEPTIVITY', 'BEING OF THE STARS', 'CHOSEN HUNTER'])
    // Owner-directed print precedence (corpus 2026-12-12): printed Battletome: Seraphon page 66 lists
    // Chosen Hunter, Arcane Receptivity and Being of the Stars. Chosen Hunter keeps the id the registry
    // minted for the page record, with the page's Deployment Phase timing.
    const chosen = includes(traits[0].id).find(entity => entity.name === 'CHOSEN HUNTER') as Ability
    expect(chosen.id).toBe('ability:b5963024-69b2-5d72-be56-da16fc0ad912')
    expect(chosen.timings.map(timing => [timing.raw, timing.window.kind])).toEqual([
      ['Deployment Phase', 'deployment'],
    ])
    expect(chosen.text.effect).toContain('add 2" to the Move characteristic of friendly SERAPHON INFANTRY')
    expect(reminderNames()).not.toContain('CHOSEN HUNTER')
    expect(reminderNames(chosen.id)).toContain('CHOSEN HUNTER')
  })

  it('retires Reptilian Cunning and Beastmaster and reports a saved pick of either as missing', () => {
    const retired = [
      'ability:41e407cd-cdae-5456-b9d6-244382be9840',
      'ability:ca707a07-7e76-5ebb-8761-fc1a641e7113',
    ] as string[] as CanonicalId[]
    retired.forEach(id => expect(AOS4_FULL_CATALOG.entities.some(entity => entity.id === id)).toBe(false))
    expect(review.currentWahapediaHtml.retainedExportFactionAbilities).toBeUndefined()
    const selection = resolveSelection(AOS4_CATALOG, {
      explicitIds: [seraphon.id, ...retired],
      rulesContextId: AOS4_DEFAULT_RULES_CONTEXT_ID,
    })
    expect(selection.diagnostics.map(diagnostic => diagnostic.code)).toEqual([
      'missing-explicit-selection',
      'missing-explicit-selection',
    ])
  })

  it('keeps saved picks: same-named options follow the new rules, dropped ones report as missing', () => {
    const shadowstrike = 'content-group:8e7b7de7-ef5a-5d5c-8c65-b5440af9a8f4' as CanonicalId
    expect(reminderNames(shadowstrike)).toContain('STEALTHY STALKERS')
    expect(reminderNames(shadowstrike)).not.toContain('NIMBLE AND QUICK')
    // Ids a saved army may hold from the previous corpus.
    expect(unit('Lord Kroak').id).toBe('warscroll:c80edd91-a5d8-5a8c-a88f-dd36fe17d16a')
    expect(unit('Hunters of Huanchi').id).toBe('warscroll:c25199ad-54c5-5778-8a87-431746d1d725')
    // Saurus Oldblood and the Eternal Starhost: no accepted source prints them any more.
    const dropped = [
      'warscroll:4c4eb41c-0995-5f0c-847d-17ea9a9a75fc',
      'content-group:2ead6601-2606-5244-9f6a-cb80882d6eec',
    ] as string[] as CanonicalId[]
    const selection = resolveSelection(AOS4_CATALOG, {
      explicitIds: [seraphon.id, ...dropped],
      rulesContextId: AOS4_DEFAULT_RULES_CONTEXT_ID,
    })
    expect(selection.diagnostics.map(diagnostic => diagnostic.code)).toEqual([
      'missing-explicit-selection',
      'missing-explicit-selection',
    ])
    expect(reminderNames(...dropped).length).toBeGreaterThan(0)
  })

  it('reads both official sizes of a rider unit from the one catalogue entry', () => {
    ;['Terradon Riders', 'Ripperdactyl Riders'].forEach(name => {
      const contents = (label: string) =>
        includes(unit(label).id)
          .filter(entity => entity.kind !== 'battle-profile')
          .map(entity => entity.name)
          .sort()
      expect(contents(`${name} (2 models)`)).toEqual(contents(name))
      const points = (label: string) =>
        includes(unit(label).id).flatMap(entity => (entity.kind === 'battle-profile' ? [entity.points] : []))
      expect([points(name), points(`${name} (2 models)`)]).toEqual([[110], [70]])
    })
  })

  it('tells players what is missing and what is no longer available', () => {
    const notice = createAos4BuilderViewModel(AOS4_CATALOG, army()).rulesNotice!.affected.join('\n')
    expect(notice).toContain('Reptilian Cunning and Beastmaster are no longer available')
    expect(notice).toContain('official Battle Profiles still name the other two')
    expect(notice).not.toContain('Chosen Hunter is not included')
    expect(notice).not.toMatch(/full battletome|rest of the battletome/i)
    expect(notice).toContain('Saurus Oldblood')
    expect(notice).not.toContain('community transcription')
  })
})
