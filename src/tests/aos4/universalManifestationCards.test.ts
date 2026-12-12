import { describe, expect, it } from 'vitest'
import { mergeOfficialUniversalCards } from '../../aos4/data/gamesWorkshop/universalCardsMerge'
import {
  parseUniversalCards,
  type UniversalCardsReview,
} from '../../aos4/data/gamesWorkshop/universalManifestations'
import type { Item } from '../../aos4/data/gamesWorkshop/spearhead'
import type { WahapediaDataset } from '../../aos4/data/wahapedia'

// Card geometry of the December 2026 Endless Spells Update (#1757): 14pt titles, 8pt stat values and
// casting values, 7.5pt timing banners, 7pt rules text, 6pt weapon headers and 8.5pt weapon values.
const at = (str: string, x: number, y: number, height: number): Item => ({
  str,
  x,
  y,
  width: str.length * 3,
  height,
})
const body = (str: string, x: number, y: number) => at(str, x, y, 7)

const LORE = [
  at('MANIFESTATION LORE', 127, 182, 8),
  at('KRONDSPINE INCARNATE', 81, 170, 14),
  at('Your Hero Phase', 21, 151, 7.5),
  at('7', 158, 150, 8),
  body('SUMMON KRONDSPINE', 13, 140),
  body('INCARNATE OF GHUR', 13, 132),
  body('Declare: Pick a friendly Wizard to cast this spell,', 13, 125),
  body('then make a casting roll of 2D6.', 13, 117),
  body('Effect: Set up a Krondspine Incarnate of Ghur.', 13, 107),
  body('Keywords Spell, Summon', 16, 96),
]
const FRONT = [
  at('• UNIVERSAL WARSCROLL •', 122, 180, 7),
  at('10"', 28, 174, 8),
  at('6+', 62, 164, 8),
  at('KRONDSPINE INCARNATE', 81, 164, 14),
  at('12', 19, 163, 8),
  at('6+', 41, 163, 8),
  at('8+', 29, 152, 8),
  at('OF GHUR', 139, 152, 14),
  at('MELEE WEAPONS', 63, 130, 6),
  body('Amberbone Claws and Fangs', 47, 122),
  ...['6', '4+', '2+', '2', '3'].map((value, index) => at(value, 205 + index * 28, 118, 8.5)),
  body('Anti-Manifestation (+1 Rend)', 42, 114),
  at('Your Movement Phase', 21, 99, 7.5),
  at('Passive', 187, 99, 7.5),
  body('SIPHON POWER', 13, 90),
  body('WILD FORM', 178, 90),
  body('SUMMONING REFERENCE', 13, 72),
  body('•', 13, 65),
  body('Casting value 7', 18, 65),
  body('•', 13, 57),
  body('Wholly within 12" of and visible', 18, 57),
  body('to caster', 22, 50),
  at('KEYWORDS', 13, 10, 6),
  body('Manifestation, Endless Spell, Incarnate, Fly, Ward (6+)', 97, 10),
]
// The content stream runs column by column, as the printed pages do.
const BACK = [
  at('Your Movement Phase', 21, 182, 7.5),
  body('SIPHON POWER', 13, 171),
  body('Effect: If this Manifestation is within 3" of a', 13, 164),
  body('Place of Power, pick 1 of the effects below:', 13, 156),
  body('Bones of Ghur: This Manifestation has Ward (5+).', 13, 146),
  at('Passive', 188, 182, 7.5),
  body('WILD FORM', 180, 171),
  body('Effect: Allocate 6 damage points to it.', 180, 164),
]
const ARTEFACTS = [
  at('UNIVERSAL ARTEFACTS OF POWER', 50, 174, 14),
  at('SPARKS OF AQSHY', 117, 153, 8),
  body('(Hero only)', 165, 153),
  body('These enhancements cannot be given to units in Regiments of Renown.', 69, 146),
  at('Your Shooting Phase', 21, 129, 7.5),
  body('TINDERBOX CHARGE', 13, 119),
  body('Declare: Pick a visible Place of Power.', 13, 111),
  body('Effect: Inflict D3 mortal damage.', 13, 101),
]
const REVIEW: UniversalCardsReview = {
  lores: [{ name: 'Krondspine Incarnate', pages: [2] }],
  manifestations: [
    { name: 'Krondspine Incarnate of Ghur', printedTitle: 'Krondspine Incarnate of Ghur', pages: [3, 4] },
  ],
  artefactGroups: [{ name: 'Sparks of Aqshy (Hero only)', pages: [1] }],
}
const pages = () =>
  new Map<number, Item[]>([
    [1, ARTEFACTS],
    [2, LORE],
    [3, FRONT],
    [4, BACK],
  ])

describe('official universal manifestation cards (#1757)', () => {
  const extraction = parseUniversalCards(pages(), REVIEW)

  it('reads the lore, the warscroll card with its rules overleaf, and the artefacts', () => {
    expect(extraction.lores[0].spells).toEqual([
      expect.objectContaining({
        name: 'SUMMON KRONDSPINE INCARNATE OF GHUR',
        timing: 'Your Hero Phase',
        castingValue: 7,
        declare: 'Pick a friendly Wizard to cast this spell, then make a casting roll of 2D6.',
        keywords: ['Spell', 'Summon'],
      }),
    ])
    const [card] = extraction.manifestations
    expect(card).toMatchObject({
      move: '10"',
      health: '12',
      save: '6+',
      banishment: '8+',
      ward: '6+',
      keywords: ['MANIFESTATION', 'ENDLESS SPELL', 'INCARNATE', 'FLY', 'WARD (6+)'],
      summoningReference: ['Casting value 7', 'Wholly within 12" of and visible to caster'],
      weapons: [
        expect.objectContaining({
          name: 'Amberbone Claws and Fangs',
          attacks: '6',
          rend: '2',
          abilities: 'Anti-Manifestation (+1 Rend)',
        }),
      ],
    })
    expect(card.abilities.map(ability => [ability.name, ability.timing, ability.effect])).toEqual([
      [
        'SIPHON POWER',
        'Your Movement Phase',
        'If this Manifestation is within 3" of a Place of Power, pick 1 of the effects below:\nBones of Ghur: This Manifestation has Ward (5+).',
      ],
      ['WILD FORM', 'Passive', 'Allocate 6 damage points to it.'],
    ])
    expect(extraction.artefactGroups[0]).toMatchObject({
      restriction: 'These enhancements cannot be given to units in Regiments of Renown.',
      artefacts: [expect.objectContaining({ name: 'TINDERBOX CHARGE', timing: 'Your Shooting Phase' })],
    })
  })

  it('fails closed when a page is unreviewed, mistitled, or overleaf rules disagree with the front card', () => {
    expect(() => parseUniversalCards(pages().set(5, ARTEFACTS), REVIEW)).toThrow(/pages 5 unreviewed/)
    expect(() =>
      parseUniversalCards(pages(), {
        ...REVIEW,
        manifestations: [{ ...REVIEW.manifestations[0], printedTitle: 'Krondspine' }],
      })
    ).toThrow(/heading reads/)
    const back = new Map(pages())
    back.set(
      4,
      BACK.filter(item => item.x < 170)
    )
    expect(() => parseUniversalCards(back, REVIEW)).toThrow(/do not match the front card/)
  })

  const meta = (id: string, kinds: Array<'standard' | 'seasonal'> = ['standard']) => ({
    file: 'Warscrolls.csv' as const,
    row: 0,
    artifactId: 'artifact:sha256:x',
    sourceRecordId: `source-record:wahapedia:${id}`,
    identitySourceRecordId: `source-record:wahapedia:identity-${id}`,
    recordChecksum: id,
    rulesContextKinds: kinds,
  })
  const dataset = {
    factions: [{ id: 'EnS', name: 'Endless Spells', meta: meta('faction') }],
    warscrolls: [
      {
        id: 'W1',
        name: 'Krondspine Incarnate of Ghur',
        factionId: 'EnS',
        move: '10"',
        save: '6+',
        control: '8+',
        health: '12',
        ward: '6+',
        descriptionHtml: '',
        meta: meta('warscroll'),
      },
    ],
    warscrollAbilities: [
      {
        warscrollId: 'W1',
        line: '1',
        name: 'WILD FORM',
        descriptionHtml: 'old',
        abilityType: '#3d5b26',
        meta: meta('wild-form'),
      },
      {
        warscrollId: 'W1',
        line: '2',
        name: 'DEVOURER OF MAGICS',
        descriptionHtml: 'old',
        meta: meta('devourer'),
      },
    ],
    warscrollWeapons: [
      { warscrollId: 'W1', line: '1', name: 'Amberbone Claws and Fangs', attacks: '6', meta: meta('claws') },
    ],
    warscrollKeywords: [{ warscrollId: 'W1', keyword: 'MANIFESTATION', meta: meta('kw') }],
    factionAbilityTypes: [],
    factionAbilitySubtypes: [],
    factionAbilities: [
      {
        factionId: 'EnS',
        subtypeName: 'Krondspine Incarnate',
        name: 'SUMMON KRONDSPINE INCARNATE OF GHUR',
        points: '8',
        pointsType: 'Spell',
        meta: meta('summon'),
      },
    ],
  } as unknown as WahapediaDataset
  const entry = {
    artifactChecksum: 'e'.repeat(64),
    factionId: 'EnS',
    checksum: extraction.checksum,
    reason: 'test',
    ...REVIEW,
  }

  it('replaces the container records in place, keeping the identity of every surviving record', () => {
    const merged = mergeOfficialUniversalCards(dataset, [{ entry, extraction }])
    const abilities = merged.warscrollAbilities.filter(row => row.warscrollId === 'W1')
    expect(abilities.map(row => [row.name, row.meta.identitySourceRecordId])).toEqual([
      [
        'SIPHON POWER',
        'source-record:games-workshop:universal-cards%3Auniversal-manifestation%3Akrondspine-incarnate-of-ghur%2Fability%3Asiphon-power',
      ],
      ['WILD FORM', 'source-record:wahapedia:identity-wild-form'],
    ])
    expect(
      abilities.every(row =>
        String(row.meta.sourceRecordId).startsWith(`source-record:games-workshop:${'e'.repeat(64)}`)
      )
    ).toBe(true)
    expect(merged.warscrolls[0].meta.identitySourceRecordId).toBe(
      'source-record:wahapedia:identity-warscroll'
    )
    expect(merged.warscrollWeapons[0].meta.identitySourceRecordId).toBe(
      'source-record:wahapedia:identity-claws'
    )
    expect(merged.factionAbilities[0]).toMatchObject({
      points: '7',
      meta: { identitySourceRecordId: 'source-record:wahapedia:identity-summon' },
    })
    const artefacts = merged.factionAbilities.filter(row => row.subtypeName === 'Sparks of Aqshy (Hero only)')
    expect(artefacts).toHaveLength(1)
    expect(artefacts[0].meta.rulesContextKinds).toEqual(['seasonal'])
    expect(artefacts[0].descriptionHtml).toMatch(
      /\nThese enhancements cannot be given to units in Regiments of Renown\.$/
    )
  })

  it('supersedes a faction page reprint of the universal artefacts, and fails closed when its cards differ', () => {
    const reprint = (cardName: string) =>
      ({
        ...dataset,
        factions: [...dataset.factions, { id: 'SE', name: 'Seraphon', meta: meta('seraphon') }],
        factionAbilitySubtypes: [
          { id: 'S1', factionId: 'SE', typeId: 'T1', name: 'Sparks of Aqshy', meta: meta('sparks') },
        ],
        factionAbilities: [
          ...dataset.factionAbilities,
          { factionId: 'SE', subtypeId: 'S1', name: cardName, meta: meta('tinderbox') },
        ],
      }) as unknown as WahapediaDataset
    const merged = mergeOfficialUniversalCards(reprint('TINDERBOX CHARGE'), [{ entry, extraction }])
    expect(merged.factionAbilitySubtypes.map(row => row.factionId)).toEqual(['EnS'])
    expect(merged.factionAbilities.filter(row => row.factionId === 'SE')).toEqual([])
    expect(merged.supersededMetas?.map(value => value.sourceRecordId)).toEqual([
      'source-record:wahapedia:sparks',
      'source-record:wahapedia:tinderbox',
    ])
    expect(() => mergeOfficialUniversalCards(reprint('RAGE RUNES'), [{ entry, extraction }])).toThrow(
      /SE reprints Sparks of Aqshy \(Hero only\) with cards that differ/
    )
  })

  it('fails closed on a changed extraction', () => {
    expect(() =>
      mergeOfficialUniversalCards(dataset, [{ entry: { ...entry, checksum: '0'.repeat(64) }, extraction }])
    ).toThrow(/no longer match their reviewed extraction/)
  })
})
