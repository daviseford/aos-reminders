import { describe, expect, it } from 'vitest'
import type { CanonicalId, Faction } from '../../aos4/domain'
import { AOS4_CATALOG, AOS4_DEFAULT_RULES_CONTEXT_ID, loadAos4SourceData } from '../../aos4/generated'
import { createAos4ArmyDocument } from '../../aos4/state'
import {
  createAos4BuilderViewModel,
  createAos4ReminderSourceLinkResolver,
  createAos4ReminderViewModel,
} from '../../aos4/view'

/** Corpus 2026-12-08 (#2123): the one Prayers to the Old Ones prayer an official article prints. */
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
  it('is selectable for Seraphon only, with a notice that it is incomplete', () => {
    const builder = createAos4BuilderViewModel(AOS4_CATALOG, army('Seraphon'))
    expect(builder.options.map(option => option.id)).toContain(LORE)
    expect(builder.rulesNotice?.affected.join()).toContain('only Bite of Chotec is included')
    const other = createAos4BuilderViewModel(AOS4_CATALOG, army('Stormcast Eternals'))
    expect(other.options.map(option => option.id)).not.toContain(LORE)
  })

  it('contains exactly the printed prayer', () => {
    const included = AOS4_CATALOG.relationships.filter(
      relationship => relationship.kind === 'includes' && relationship.from === LORE
    )
    expect(included.map(relationship => relationship.to)).toEqual([PRAYER])
    expect(AOS4_CATALOG.entities.find(entity => entity.id === PRAYER)).toMatchObject({
      name: 'Bite of Chotec',
      cost: { kind: 'prayer', value: 4 },
      keywords: ['PRAYER', 'UNLIMITED'],
      timings: [{ perspective: 'your', window: { kind: 'turn-phase', phase: 'hero' } }],
    })
  })

  it('adds one reminder, only when picked, that links the official article', async () => {
    const prayers = (...ids: CanonicalId[]) =>
      createAos4ReminderViewModel(AOS4_CATALOG, army('Seraphon', ...ids)).filter(reminder =>
        JSON.stringify(reminder).includes('Bite of Chotec')
      )
    expect(prayers()).toEqual([])
    const [prayer, ...rest] = prayers(LORE)
    expect(rest).toEqual([])
    expect(createAos4ReminderSourceLinkResolver(await loadAos4SourceData())(prayer)).toEqual([
      expect.objectContaining({
        official: true,
        href: 'https://www.warhammer-community.com/en-gb/articles/kdqixspm/enact-the-great-plan-with-new-seraphon-army-rules/',
      }),
    ])
  })
})
