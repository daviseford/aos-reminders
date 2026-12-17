import type { Ability, Faction } from '../../aos4/domain'
import { projectReminders } from '../../aos4/reminders'
import { resolveSelection } from '../../aos4/select'
import { AOS4_FULL_CATALOG } from '../support/aos4FullCatalog'

/**
 * The 16 December 2026 Rules Updates and Battle Profiles (corpus 2026-12-17, #1757). Each case pins
 * the printed rule, so a refresh that brings back the November wording fails here.
 */
const CURRENT = AOS4_FULL_CATALOG.rulesContexts.find(
  context => context.mode === 'standard' && context.status === 'current'
)!.id
const SEASON = AOS4_FULL_CATALOG.rulesContexts.find(context => context.status === 'seasonal')!.id

const abilities = (name: string, contextId = CURRENT): Ability[] =>
  AOS4_FULL_CATALOG.entities.filter(
    (entity): entity is Ability =>
      entity.kind === 'ability' && entity.name === name && entity.rulesContextIds.includes(contextId)
  )

describe('the December 2026 rules updates (#1757)', () => {
  it.each<[string, string, RegExp, RegExp]>([
    ['ELONGATED TIBIAS', SEASON, /re-roll charge rolls/, /Add 1 to charge rolls/],
    ['UTTERLY UNQUESTIONING', SEASON, /first time each battle round/, /On a 5\+/],
    ['DARKFLAME PENDANT', SEASON, /Subtract 1 from the Damage/, /maximum Damage/],
    ['ROCK BOTTOM', SEASON, /WARD \(5\+\)/, /WARD \(6\+\)/],
    ['IMMORTAL EGO', SEASON, /^Each turn/, /^Each phase/],
    ['GLAMOURWEAVE', SEASON, /^Each turn/, /^Each phase/],
    ['COUNTLESS SERVANTS', CURRENT, /return up to 3 slain models/, /Roll a dice/],
    ['HORROR UNENDING', CURRENT, /return D3 slain models/, /1 additional target/],
    ['VECTORS OF CONTAGION', CURRENT, /maximum control score of 1/, /Add 5 to the control scores/],
    ['THE BIG ONE', CURRENT, /add the current battle round number/, /^Roll a dice\. If/],
  ])('ships the printed text of %s', (name, contextId, printed, old) => {
    const found = abilities(name, contextId as typeof CURRENT)
    expect(found).not.toHaveLength(0)
    found.forEach(ability => {
      expect(ability.text.effect).toMatch(printed)
      expect(ability.text.effect).not.toMatch(old)
    })
  })

  it('keeps the 2025-26 wording for a past-season army', () => {
    const pastSeason = AOS4_FULL_CATALOG.rulesContexts.find(context => context.status === 'past-season')!.id
    abilities('GLAMOURWEAVE', pastSeason).forEach(ability =>
      expect(ability.text.effect).toMatch(/^Each phase/)
    )
    expect(abilities('GLAMOURWEAVE', pastSeason)).toHaveLength(1)
  })

  it('reminds an Idoneth Deepkin army of Twin Tides in both the shooting and combat phases', () => {
    const idoneth = AOS4_FULL_CATALOG.entities.find(
      (entity): entity is Faction => entity.kind === 'faction' && entity.name === 'Idoneth Deepkin'
    )!
    const selection = resolveSelection(AOS4_FULL_CATALOG, {
      explicitIds: [idoneth.id],
      rulesContextId: CURRENT,
    })
    const [twinTides] = abilities('TWIN TIDES')
    const reminders = projectReminders(AOS4_FULL_CATALOG, selection).filter(reminder =>
      reminder.abilityIds.includes(twinTides.id)
    )
    expect(
      reminders.map(({ timing }) => timing.window.kind === 'turn-phase' && timing.window.phase).sort()
    ).toEqual(['combat', 'shooting'])
  })
})
