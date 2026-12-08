import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { ACCEPTED_REVIEW_PATH } from '../../aos4/data/acceptedRevision'
import type { Ability, CanonicalId, ContentGroup, Faction, Warscroll } from '../../aos4/domain'
import { AOS4_CATALOG, AOS4_DEFAULT_RULES_CONTEXT_ID, loadAos4SourceData } from '../../aos4/generated'
import { createAos4ArmyDocument } from '../../aos4/state'
import {
  createAos4BuilderViewModel,
  createAos4ReminderSourceLinkResolver,
  createAos4ReminderViewModel,
} from '../../aos4/view'
import { AOS4_FULL_CATALOG } from '../support/aos4FullCatalog'

/** Corpus 2026-12-08b (#2126): Battletome: Seraphon from one approved, pinned community catalogue. */
const review = JSON.parse(readFileSync(path.join(process.cwd(), ACCEPTED_REVIEW_PATH), 'utf8'))
const current = AOS4_CATALOG.rulesContexts.find(
  context => context.mode === 'standard' && context.status === 'current'
)!.id
const historical = AOS4_CATALOG.rulesContexts.find(context => context.status === 'historical')!.id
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
const OLD_SPEED_OF_HUANCHI = 'SPEED OF HUANCHI'

describe('Battletome: Seraphon from the pinned community catalogue (#2126)', () => {
  it('accepts exactly one community repository, commit and faction', () => {
    const sources = review.communityWarscrollSources as Array<Record<string, string>>
    expect(new Set(sources.map(source => `${source.repository}@${source.commit}:${source.faction}`))).toEqual(
      new Set(['opengameproject/aos-data@3a8843cce23540eb79f9323b93c46b870e9ee84a:Seraphon'])
    )
    expect(sources).toHaveLength(3)
  })

  it('ships all three prayers, with Bite of Chotec still official', async () => {
    const prayers = includes(PRAYERS) as Ability[]
    expect(prayers.map(prayer => [prayer.name, prayer.cost, prayer.keywords]).sort()).toEqual([
      ['Bite of Chotec', { kind: 'prayer', value: 4 }, ['PRAYER', 'UNLIMITED']],
      ['Speed of Huanchi', { kind: 'prayer', value: 4 }, ['PRAYER']],
      ['Teachings of Tepok', { kind: 'prayer', value: 3 }, ['PRAYER']],
    ])
    const text = (name: string) => JSON.stringify(prayers.find(prayer => prayer.name === name)!.text)
    expect(text('Speed of Huanchi')).toContain('visible friendly SKINK unit')
    expect(text('Speed of Huanchi')).toContain('If the chanting roll was 7+, the target can move 8')
    expect(text('Teachings of Tepok')).toContain('ignore the effect of Charge (+1 Damage)')

    const links = createAos4ReminderSourceLinkResolver(await loadAos4SourceData())
    const reminders = createAos4ReminderViewModel(AOS4_CATALOG, army(PRAYERS))
    const official = (name: string) =>
      links(reminders.find(reminder => reminder.name === name)!).some(link =>
        link.href?.includes('/articles/kdqixspm/')
      )
    expect(official('Bite of Chotec')).toBe(true)
    expect(official('Speed of Huanchi')).toBe(false)
  })

  it('never reuses the old Speed of Huanchi spell for the new prayer', () => {
    const old = AOS4_CATALOG.entities.find(
      (entity): entity is Ability => entity.kind === 'ability' && entity.name === OLD_SPEED_OF_HUANCHI
    )!
    expect(old.rulesContextIds).toEqual([historical])
    expect(old.keywords).toContain('SPELL')
    expect(includes(PRAYERS).map(entity => entity.id)).not.toContain(old.id)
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
      expect.arrayContaining(['Will of the Old Ones', 'Heed the Stars', 'Coils of Sotek', 'Eye of Tepok'])
    )
    expect(names).not.toContain('THE GREAT PLAN')
    expect(names).not.toContain('FURTHER THE GREAT PLAN')
  })

  it('keeps official option names and withholds the trait no official list names', () => {
    const offered = AOS4_CATALOG.relationships
      .filter(
        relationship =>
          relationship.kind === 'offers' &&
          relationship.from === seraphon.id &&
          relationship.rulesContextIds?.includes(current)
      )
      .map(relationship => byId.get(relationship.to)!.name)
    const formations = offered.filter(name => /(Warhost|Starhost)$/.test(name)).sort()
    expect(formations).toEqual([
      'Brightfang Warhost',
      'Shadowstrike Starhost',
      'Swiftfeather Warhost',
      'Thunderquake Starhost',
    ])
    expect(offered.filter(name => name === 'Celestial Disciplines')).toHaveLength(1)
    const traits = AOS4_CATALOG.entities.find(
      (entity): entity is ContentGroup =>
        entity.kind === 'content-group' && entity.name === 'Celestial Disciplines'
    )!
    expect(
      includes(traits.id)
        .map(entity => entity.name.toUpperCase())
        .sort()
    ).toEqual(['ARCANE RECEPTIVITY', 'BEASTMASTER', 'BEING OF THE STARS', 'REPTILIAN CUNNING'])
  })

  it('keeps saved picks: same-named options follow the new rules, dropped ones stay readable', () => {
    const shadowstrike = 'content-group:8e7b7de7-ef5a-5d5c-8c65-b5440af9a8f4' as CanonicalId
    expect(reminderNames(shadowstrike)).toContain('Stealthy Stalkers')
    expect(reminderNames(shadowstrike)).not.toContain('NIMBLE AND QUICK')
    const eternal = AOS4_CATALOG.entities.find(
      entity => entity.kind === 'content-group' && entity.name === 'Eternal Starhost'
    )!
    expect(eternal.rulesContextIds).toEqual([historical])
    // Ids a saved army may hold from the previous corpus.
    expect(unit('Lord Kroak').id).toBe('warscroll:c80edd91-a5d8-5a8c-a88f-dd36fe17d16a')
    expect(unit('Hunters of Huanchi').id).toBe('warscroll:c25199ad-54c5-5778-8a87-431746d1d725')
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

  it('leaves seasonal, Spearhead and Legends Seraphon content on its own sources', () => {
    const communityBacked = AOS4_FULL_CATALOG.entities.filter(
      entity =>
        entity.kind !== 'publication' &&
        entity.sourceRefs.some(reference => reference.sourceRecordId.startsWith('source-record:bsdata:'))
    )
    expect(communityBacked.length).toBeGreaterThan(0)
    communityBacked.forEach(entity => expect(entity.rulesContextIds).toContain(current))
  })

  it('tells players what is provisional and what is missing', () => {
    const notice = createAos4BuilderViewModel(AOS4_CATALOG, army()).rulesNotice!.affected.join('\n')
    expect(notice).toContain('community transcription')
    expect(notice).toContain('Armies of Renown')
    expect(notice).toContain('Chosen Hunter')
    expect(notice).not.toContain('only Bite of Chotec')
  })
})
