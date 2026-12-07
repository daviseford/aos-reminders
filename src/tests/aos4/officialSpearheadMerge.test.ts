import type { ArtifactManifestEntry } from '../../aos4/data/manifest'
import type { GamesWorkshopSpearheadArmy } from '../../aos4/data/gamesWorkshop/spearhead'
import { mergeOfficialSpearheads } from '../../aos4/data/gamesWorkshop/spearheadMerge'
import type { WahapediaDataset } from '../../aos4/data/wahapedia'
import { describe, expect, it } from 'vitest'

const artifact = {
  checksum: 'a'.repeat(64),
  finalUrl: 'https://example.test/pack.pdf',
} as ArtifactManifestEntry
const army: GamesWorkshopSpearheadArmy = {
  faction: 'SERAPHON',
  name: 'CLAWS OF TEPOK',
  section: 'seraphon:claws-of-tepok',
  pages: [1, 2],
  general: 'Skink Starseer',
  units: [{ name: 'Skink Starseer' }],
  battleTraits: [],
  regimentAbilities: [],
  enhancements: [],
  warscrolls: [],
  checksum: 'b'.repeat(64),
}
const dataset = (name: string) =>
  ({
    factions: [{ id: 'SN', name, link: '' }],
    warscrolls: [],
    warscrollAbilities: [],
    warscrollWeapons: [],
    warscrollKeywords: [],
    factionAbilityTypes: [],
    factionAbilitySubtypes: [],
    factionAbilities: [],
  }) as unknown as WahapediaDataset
const source = {
  artifact,
  factionId: 'SN',
  factionName: 'Seraphon',
  armyNames: { 'CLAWS OF TEPOK': 'Claws of Tepok' },
  armies: [army],
}

describe('mergeOfficialSpearheads', () => {
  it('adds a pack to the existing faction of the same name without a second faction record', () => {
    const merged = mergeOfficialSpearheads(dataset('Seraphon'), [source])
    expect(merged.factions).toHaveLength(1)
    expect(merged.warscrolls.map(warscroll => [warscroll.id, warscroll.factionId, warscroll.name])).toEqual([
      ['SN:seraphon:claws-of-tepok', 'SN', 'Claws of Tepok'],
    ])
  })

  it('refuses an id that already names a different faction', () => {
    expect(() => mergeOfficialSpearheads(dataset('Sylvaneth'), [source])).toThrow(
      /already in the dataset as Sylvaneth/
    )
  })
})
