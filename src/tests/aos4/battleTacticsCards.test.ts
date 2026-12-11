import { describe, expect, it } from 'vitest'
import type { CanonicalId, Faction, RulesContextId } from '../../aos4/domain'
import { AOS4_CATALOG, AOS4_DEFAULT_RULES_CONTEXT_ID, loadAos4SourceData } from '../../aos4/generated'
import { createAos4ArmyDocument } from '../../aos4/state'
import {
  createAos4BuilderViewModel,
  createAos4ReminderSourceLinkResolver,
  createAos4ReminderViewModel,
} from '../../aos4/view'

/** Corpus 2026-12-11 (#1757): the optional Scorched Earth battle tactics card and its one ability. */
const CARD = 'content-group:30b5afe3-4e04-5e5f-9076-7794e9171c3c' as CanonicalId
const faction = (name: string) =>
  AOS4_CATALOG.entities.find(
    (entity): entity is Faction => entity.kind === 'faction' && entity.name === name
  )!
const army = (name: string, rulesContextId: RulesContextId, ...ids: CanonicalId[]) =>
  createAos4ArmyDocument({
    id: 'army:test-scorched-earth',
    name: 'Scorched Earth Test',
    rulesContextId,
    explicitSelectionIds: [faction(name).id, ...ids],
  })
const seasonal = (name: string, ...ids: CanonicalId[]) => army(name, AOS4_DEFAULT_RULES_CONTEXT_ID, ...ids)
const option = (document: ReturnType<typeof army>) =>
  createAos4BuilderViewModel(AOS4_CATALOG, document).options.find(({ id }) => id === CARD)
const reminders = (document: ReturnType<typeof army>) =>
  createAos4ReminderViewModel(AOS4_CATALOG, document).filter(({ name }) => name === 'SET ABLAZE')

describe('Scorched Earth battle tactics card (#1757)', () => {
  it('is an optional pick for every army that plays the 2026-27 season, and for no other rules', () => {
    ;['Stormcast Eternals', 'Sylvaneth', 'Khazalite Holds', 'Fyreslayers'].forEach(name =>
      expect(option(seasonal(name))).toMatchObject({
        name: 'Scorched Earth',
        groupType: 'battle-tactics-cards',
        seasonal: true,
        available: true,
        selected: false,
      })
    )
    AOS4_CATALOG.rulesContexts
      .filter(({ id }) => id !== AOS4_DEFAULT_RULES_CONTEXT_ID)
      .forEach(({ id }) => expect(option(army('Stormcast Eternals', id))).toBeUndefined())
  })

  it('stays available to an Army of Renown', () => {
    const stormcastId = faction('Stormcast Eternals').id
    const offered = new Set(
      AOS4_CATALOG.relationships
        .filter(({ from, kind }) => from === stormcastId && kind === 'offers')
        .map(({ to }) => to)
    )
    const root = AOS4_CATALOG.entities.find(
      entity =>
        offered.has(entity.id) &&
        entity.kind === 'content-group' &&
        entity.groupType === 'army-of-renown' &&
        entity.rulesContextIds.includes(AOS4_DEFAULT_RULES_CONTEXT_ID)
    )!
    expect(option(seasonal('Stormcast Eternals', root.id))).toMatchObject({ available: true })
    expect(reminders(seasonal('Stormcast Eternals', root.id, CARD))).toHaveLength(1)
  })

  it('adds one end-of-turn reminder, only when picked, that links the official card', async () => {
    expect(reminders(seasonal('Stormcast Eternals'))).toEqual([])
    const [reminder, ...rest] = reminders(seasonal('Stormcast Eternals', CARD))
    expect(rest).toEqual([])
    expect(AOS4_CATALOG.entities.find(({ name }) => name === 'SET ABLAZE')).toMatchObject({
      timings: [
        {
          perspective: 'your',
          usage: { limit: 1, period: 'turn', scope: 'army' },
          window: { kind: 'turn-phase', phase: 'end-of-turn' },
        },
      ],
    })
    expect(createAos4ReminderSourceLinkResolver(await loadAos4SourceData())(reminder)).toEqual([
      expect.objectContaining({
        official: true,
        href: expect.stringContaining('scorched_earth_battle_tactics_card'),
      }),
    ])
  })
})
