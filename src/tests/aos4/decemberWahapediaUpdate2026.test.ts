import type { Ability, Weapon } from '../../aos4/domain'
import { AOS4_FULL_CATALOG } from '../support/aos4FullCatalog'

/**
 * The 20 December 2026 Wahapedia export (corpus 2026-12-22, #1757). Each case is a rule that export
 * changed, so a refresh that brings back the earlier reading fails here.
 */
const entityById = new Map(AOS4_FULL_CATALOG.entities.map(entity => [String(entity.id), entity]))
const ability = (id: string) => entityById.get(id) as Ability
const weapon = (id: string) => entityById.get(id) as Weapon

describe('the 20 December 2026 Wahapedia export (#1757)', () => {
  it.each([
    // Official documents print these five as well.
    ['PACK HUNTERS', 'ability:337e3e91-9e09-5a1d-8107-78f0851728ab', 'Any Combat Phase'],
    ['ACORN OF THE AGES', 'ability:aa4e8e8a-18ce-5b79-b58a-0b2c7d24d633', 'Passive'],
    [
      'ABYSSAL HOWL',
      'ability:ad82fad3-bd2a-500a-a14e-08c05262ade0',
      'Once Per Turn (Army), End of Your Turn',
    ],
    [
      'SHOCK AND GORE',
      'ability:daa6c284-81b4-583d-a230-0894d6980149',
      'Once Per Turn (Army), Your Combat Phase',
    ],
    [
      'TRANSPORT SKYFARERS',
      'ability:eb7d687d-fd7b-5dc4-9e7e-7cd9f86eeba7',
      'Your Movement Phase, Reaction: You declared a non-CHARGE MOVE ability for a friendly SKYVESSEL',
    ],
    // Only Wahapedia prints these four in a source we can read.
    [
      'BLIGHTED WATERS',
      'ability:f92f6340-6684-552d-ba5c-8934e9f7238b',
      'Once Per Turn (Army), Start of Your Turn',
    ],
    ['A GHOST IN THE TREES', 'ability:516b15f5-6b96-5e21-8b7c-65e0e7b05d4c', 'Your Movement Phase'],
    ['HUNTER OF SOULS', 'ability:50315170-5a82-5a31-b68c-56c10757d9ad', 'Deployment Phase'],
    [
      'GET ORF ME LAND!',
      'ability:18712486-811f-5b92-8e85-5a5984fef660',
      'Once Per Battle (Army), Deployment Phase',
    ],
  ])('times %s as printed', (name, id, timing) => {
    expect(ability(id).name).toBe(name)
    expect(ability(id).timings.map(entry => entry.raw)).toEqual([timing])
  })

  it('no longer charges a command point for Vision of Defiant Supremacy', () => {
    const vision = ability('ability:7a4cde09-4d62-5f5d-ad3e-9d39cd183e31')
    expect(vision.name).toBe('VISION OF DEFIANT SUPREMACY')
    expect(vision.cost).toBeUndefined()
  })

  it('gives the Blade of Blood Crit (2 Hits)', () => {
    expect(weapon('weapon:709018ed-9b1e-5b3e-8969-c67ce33e1bbf').keywords.map(({ raw }) => raw)).toContain(
      'Crit (2 Hits)'
    )
  })
})
