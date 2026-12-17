import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { Ability, BattleProfile, ContentEntity } from '../../aos4/domain'
import { AOS4_FULL_CATALOG } from '../support/aos4FullCatalog'

/**
 * The September 2026 core Battle Profiles marks removed text with a strikethrough rule, which
 * pdf.js reports as a path rather than a text attribute, so until corpus 2026-09-29 the extractor
 * read struck text as live (#1757). The page renders and the drawing operators agree on 47 struck
 * lines: 33 "This unit cannot be reinforced." notes, the three-line Favoured Spawning note on the
 * Scourge of Aqshy Saurus Scar-Veteran on Aggradon, and every cell of the page 59 Stumblefoot
 * Gargant Regiment of Renown row, printed DELETED. The same review found the Scourge of Aqshy
 * Vengorian Lord's Frenzied Surge still carrying RAMPAGE after the official rewrite dropped it.
 */

interface LedgerRecord {
  disposition: string
  fact: {
    kind: string
    name: string
    context: string
    notes: string[]
    struckNotes?: string[]
    sourceRecordId: string
  }
}

const ledger = JSON.parse(
  readFileSync(path.join(process.cwd(), 'data', 'aos4', 'catalog', 'official-battle-profiles.json'), 'utf8')
) as { records: LedgerRecord[] }

const REINFORCEMENT = 'This unit cannot be reinforced.'
const struckFacts = ledger.records.map(record => record.fact).filter(fact => fact.struckNotes?.length)
const battleProfiles = AOS4_FULL_CATALOG.entities.filter(
  (entity): entity is BattleProfile => entity.kind === 'battle-profile'
)
describe('struck text in the September 2026 Battle Profiles (#1757)', () => {
  // The October 2026 re-publication (corpus 2026-10-29) drops the 34 struck notes outright rather
  // than striking them, so no accepted fact carries struck text and the notes stay out of runtime.
  const formerlyStruck = [
    'Khainite Shadowstalkers',
    'Scourge of Aqshy Khainite Shadowstalkers',
    'Pyregheists',
    'Gutter Runners',
    'Corvus Cabal',
  ]
  const profilesNamed = (name: string): BattleProfile[] =>
    battleProfiles.filter(profile => profile.name === `${name} battle profile`)

  it('records only the note the December 2026 Battle Profiles strike (corpus 2026-12-17)', () => {
    expect(struckFacts.map(fact => [fact.name, fact.struckNotes])).toEqual([
      ['Allies of the Free Cities Vulkyn Flameseekers', [REINFORCEMENT]],
    ])
    const [profile] = profilesNamed('Allies of the Free Cities Vulkyn Flameseekers')
    expect(profile.notes).toEqual([
      'This unit can only be taken in an Allies of the Free Cities Army of Renown.',
    ])
  })

  it('no longer ships a reinforcement restriction the official row struck', () => {
    formerlyStruck.forEach(name => {
      const profiles = profilesNamed(name)
      expect(profiles, name).not.toHaveLength(0)
      profiles.forEach(profile => expect(profile.notes, name).not.toContain(REINFORCEMENT))
    })
  })

  it('no longer ships the struck Favoured Spawning note', () => {
    const profiles = profilesNamed('Scourge of Aqshy Saurus Scar-Veteran on Aggradon')
    expect(profiles).toHaveLength(1)
    // corpus 2026-11-25 (#1757): Battle Profiles - Seraphon (November 2026) page 1 supersedes the core
    // row and prints a new, unstruck Favoured Spawning note (rendered page checked), and no General's
    // Handbook note.
    expect(profiles[0].notes).toEqual([
      'This Hero can join an eligible regiment as a Favoured Spawning.',
      'This unit cannot be reinforced.',
    ])
  })

  it('extracts no fact from the DELETED Stumblefoot Gargant row', () => {
    expect(ledger.records.map(record => record.fact.name)).not.toContain('Stumblefoot Gargant')
  })
})

describe('the September 2026 Frenzied Surge rewrite (#1757)', () => {
  it('drops the RAMPAGE keyword the official rewrite no longer prints', () => {
    const entity: ContentEntity | undefined = AOS4_FULL_CATALOG.entities.find(
      candidate => String(candidate.id) === 'ability:2077bff2-10e1-53ab-b46c-85d5226d7ce4'
    )
    expect(entity?.kind).toBe('ability')
    const frenziedSurge = entity as Ability
    expect(frenziedSurge.name).toBe('FRENZIED SURGE')
    expect(frenziedSurge.keywords).toEqual([])
    expect(frenziedSurge.timings.map(timing => timing.raw)).toEqual([
      'Once Per Turn (Army), Any Charge Phase',
    ])
  })
})
