import { describe, expect, it } from 'vitest'
import type { CanonicalId, Faction } from '../../aos4/domain'
import { AOS4_CATALOG, AOS4_DEFAULT_RULES_CONTEXT_ID, loadAos4SourceData } from '../../aos4/generated'
import { createAos4ArmyDocument } from '../../aos4/state'
import {
  createAos4BuilderViewModel,
  createAos4ReminderSourceLinkResolver,
  createAos4ReminderViewModel,
} from '../../aos4/view'

/**
 * Corpus 2026-12-08 (#2123): the one Prayers to the Old Ones prayer an official article prints.
 * corpus 2026-12-11b (#1757): the 2026-12-09 Wahapedia Seraphon page prints the whole lore with the
 * same Bite of Chotec text, so the page record is now the source (same ids); the article stays pinned
 * as evidence.
 */
const LORE = 'content-group:7cbffff8-314f-548e-a17f-ebb4bb506de6' as CanonicalId
const PRAYER = 'ability:9d43c931-b32c-574d-a56a-5466733b96a9' as CanonicalId
const faction = (name: string) =>
  AOS4_CATALOG.entities.find(
    (entity): entity is Faction => entity.kind === 'faction' && entity.name === name
  )!
const army = (name: string, ...ids: CanonicalId[]) =>
  createAos4ArmyDocument({
    id: 'army:test-seraphon-prayer',
    name: 'Seraphon Prayer Test',
    rulesContextId: AOS4_DEFAULT_RULES_CONTEXT_ID,
    explicitSelectionIds: [faction(name).id, ...ids],
  })

describe('Seraphon Prayers to the Old Ones (#2123)', () => {
  it('is selectable for Seraphon only', () => {
    const builder = createAos4BuilderViewModel(AOS4_CATALOG, army('Seraphon'))
    expect(builder.options.map(option => option.id)).toContain(LORE)
    const other = createAos4BuilderViewModel(AOS4_CATALOG, army('Stormcast Eternals'))
    expect(other.options.map(option => option.id)).not.toContain(LORE)
  })

  it('contains the printed prayer', () => {
    const included = AOS4_CATALOG.relationships.filter(
      relationship => relationship.kind === 'includes' && relationship.from === LORE
    )
    expect(included.map(relationship => relationship.to)).toContain(PRAYER)
    expect(AOS4_CATALOG.entities.find(entity => entity.id === PRAYER)).toMatchObject({
      name: 'BITE OF CHOTEC',
      cost: { kind: 'prayer', value: 4 },
      keywords: ['PRAYER', 'UNLIMITED'],
      timings: [{ perspective: 'your', window: { kind: 'turn-phase', phase: 'hero' } }],
    })
  })

  it('adds one reminder, only when picked, that links its source page', async () => {
    const prayers = (...ids: CanonicalId[]) =>
      createAos4ReminderViewModel(AOS4_CATALOG, army('Seraphon', ...ids)).filter(reminder =>
        JSON.stringify(reminder).includes('BITE OF CHOTEC')
      )
    expect(prayers()).toEqual([])
    const [prayer, ...rest] = prayers(LORE)
    expect(rest).toEqual([])
    expect(createAos4ReminderSourceLinkResolver(await loadAos4SourceData())(prayer)).toEqual([
      expect.objectContaining({
        official: false,
        href: 'https://wahapedia.ru/aos4/factions/seraphon/',
      }),
    ])
  })
})
