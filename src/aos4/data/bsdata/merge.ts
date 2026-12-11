import { createHash } from 'node:crypto'
import { artifactId, sourceRecordId, type SourceRecordId } from '../../domain'
import type {
  GamesWorkshopBattleProfileFact,
  GamesWorkshopRegimentOfRenownFact,
  GamesWorkshopRosterOptionFact,
  GamesWorkshopUnitProfileFact,
} from '../gamesWorkshop'
import { GAMES_WORKSHOP_ARTICLE_ADAPTER_VERSION } from '../gamesWorkshop/article'
import type { ArtifactManifestEntry } from '../manifest'
import type {
  WahapediaDataset,
  WahapediaRecordMeta,
  WahapediaWarscrollAbilityRecord,
  WahapediaWarscrollRecord,
  WahapediaWarscrollWeaponRecord,
} from '../wahapedia'
import type { WahapediaHtmlReconciliation } from '../wahapediaHtml'
import type {
  BsDataAbilityFact,
  BsDataFactionOptionFact,
  BsDataFactionOptionType,
  BsDataRegimentOfRenownFact,
  BsDataWarscrollFact,
} from './records'

/**
 * Merge reviewed BSData warscroll facts into the current dataset.
 *
 * Policy note (owner decision 2026-08-18, issue #1757): BSData is now a peer secondary alongside
 * Wahapedia and its edits are accepted as fact. The conditions described below are the superseded
 * three-tier policy, which this module still enforces until the review schema's `policyTier` /
 * `status` vocabulary is flattened; they are legacy gates, not a live source-authority claim.
 *
 * BSData was the community fallback tier: it may only supply rules text Wahapedia does not
 * currently provide — for units whose existence, points, unit sizes, bases, and roster notes are
 * already established by accepted official battle-profile facts. Every overlapping field is taken
 * from the official fact, and any disagreement is preserved as a reconciliation discrepancy
 * resolved official-side.
 *
 * "Does not currently provide" has two reviewed shapes (owner ruling extended for issue #1850):
 * a unit Wahapedia has never carried (the Ogor supplement units), and a unit whose accepted
 * Wahapedia text an official publication has since superseded — a battletome rewrite Wahapedia
 * demonstrably has not caught up with. The second requires a reviewed `replacesSourceRecordId`
 * pin naming the stale current-standard datasheet: the community record adopts that datasheet's
 * identity, the stale rows are dispositioned superseded, the intake stays provisional with a
 * watch sentinel, and the pin fails closed on any mismatch. BSData still never overrides an
 * official fact, and never replaces Wahapedia text the official sources have not superseded.
 *
 * Issue #1880 extends the replacement shape twice (owner ruling 2026-08-03): a reviewed
 * `renamesFrom` lets a pin replace a datasheet whose name the official publication changed
 * ("Ogor Gluttons" → "Gluttons"), and a reviewed terrain anchor lets faction-terrain sheets
 * replace on the strength of an effective official roster-option fact of type `Faction Terrain`
 * — terrain has no battle-profile unit row, so the roster-option fact is the official
 * publication that establishes the content.
 */

export interface BsDataCommunitySourceInput {
  artifact: ArtifactManifestEntry
  /** Repository slug (e.g. BSData/age-of-sigmar-4th) used for commit-stable identity aliases. */
  repository: string
  facts: BsDataWarscrollFact[]
  /** Official page source records that establish this content (policy condition (a)). */
  officialSourceRecordIds: SourceRecordId[]
  /**
   * Accepted Wahapedia datasheet records the reviewed units replace, by catalogue section
   * (issue #1850): the community record adopts the replaced record's identity and the replaced
   * datasheet's records are dispositioned superseded. See
   * `CorpusCommunityWarscrollUnit.replacesSourceRecordId`.
   */
  replacesBySection?: Record<string, SourceRecordId>
  /**
   * Stale names of replaced datasheets whose official name changed, by catalogue section
   * (issue #1880). Each entry must pair with a `replacesBySection` pin; the merge fails closed
   * unless the replaced record is named exactly this.
   */
  renamesBySection?: Record<string, string>
  /**
   * Catalogue sections anchored on an effective official `Faction Terrain` roster-option fact
   * instead of a unit fact (issue #1880). Terrain has no battle-profile unit row; the
   * roster-option fact supplies name, faction, points, and notes.
   */
  terrainAnchorSections?: string[]
  /**
   * Reviewed faction whose official facts anchor this source (#1757). Required where official
   * rows of the same name exist for several factions, as when Khazalite Holds re-publishes
   * Fyreslayers units: the anchor is then chosen by faction, never by whichever row comes first.
   */
  faction?: string
  /**
   * Catalogue sections anchored on an official General's Handbook 2026-27 (`seasonal`) unit fact
   * and offered in the seasonal context only, keyed to the official unit name the catalogue
   * spells differently (BSData "Vulkyn Flameseekers (Scourge of Aqshy)", #1757).
   */
  seasonalOfficialNamesBySection?: Record<string, string>
  /**
   * Catalogue sections anchored on an official Warhammer Legends unit fact and offered in the
   * Legends context only (the October 2026 Battle Profiles White Dwarf page, #1757). The official
   * row's faction is `Warhammer Legends`, so the reviewed `faction` names the offering army.
   */
  legendsSections?: string[]
}

export interface BsDataMergeResult {
  dataset: WahapediaDataset
  reconciliation: WahapediaHtmlReconciliation
}

/**
 * The official fields a community warscroll merges against, regardless of whether the official
 * anchor is a battle-profile unit fact or a `Faction Terrain` roster-option fact (issue #1880).
 */
interface OfficialAnchor {
  name: string
  faction: string
  points: number
  notes: string[]
  unitSize: number
  baseSizes: string[]
  regimentOptions: string[]
  sourceRecordId: SourceRecordId
  factChecksum: string
}

const canonical = (value: string): string =>
  value
    .normalize('NFKD')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/gi, '')
    .toLowerCase()

const checksum = (value: unknown): string =>
  createHash('sha256').update(JSON.stringify(value), 'utf8').digest('hex')

const normalizedList = (values: string[]): string =>
  [...values]
    .map(value => value.trim().toLowerCase())
    .filter(Boolean)
    .sort()
    .join('|')

const abilityCondition = (ability: BsDataAbilityFact): string =>
  ability.kind === 'passive' ? 'Passive' : ability.timing

const abilityDescription = (ability: BsDataAbilityFact): string =>
  ability.declare ? `Declare: ${ability.declare}\nEffect: ${ability.effect}` : `Effect: ${ability.effect}`

const abilityPoints = (ability: BsDataAbilityFact): { pointsType: string; points: string } => {
  if (ability.costValue === undefined) return { pointsType: '', points: '' }
  if (ability.kind === 'spell') return { pointsType: 'Spell', points: String(ability.costValue) }
  if (ability.kind === 'prayer') return { pointsType: 'Prayer', points: String(ability.costValue) }
  if (ability.kind === 'command') return { pointsType: 'Command', points: String(ability.costValue) }
  return { pointsType: '', points: '' }
}

const abilityTypeLabel: Record<BsDataAbilityFact['kind'], string> = {
  activated: 'Ability (Activated)',
  passive: 'Ability (Passive)',
  spell: 'Ability (Spell)',
  prayer: 'Ability (Prayer)',
  command: 'Ability (Command)',
}

export interface BsDataFactionOptionSourceInput {
  artifact: ArtifactManifestEntry
  /** Repository slug (e.g. BSData/age-of-sigmar-4th) used for commit-stable identity aliases. */
  repository: string
  facts: BsDataFactionOptionFact[]
  /** Official page source records that establish this content (policy condition (a)). */
  officialSourceRecordIds: SourceRecordId[]
  /** Reviewed faction whose official roster options anchor this source; see `BsDataCommunitySourceInput`. */
  faction?: string
  /**
   * Catalogue sections whose option group has no faction-page ability-type record because the
   * faction has no secondary faction page at all (Khazalite Holds, #1757). The merge creates that
   * group once per faction, anchored on the official roster-option fact (or, for battle traits, the
   * source's official records), and fails closed if a faction-page record exists after all.
   */
  createsTypeSections?: string[]
  /**
   * Catalogue sections anchored on an official General's Handbook 2026-27 (`seasonal`) roster
   * option and offered in the seasonal context only (#1757).
   */
  seasonalSections?: string[]
  /**
   * The Army of Renown this catalogue transcribes, when the faction has no secondary faction page
   * to carry it (Khazalite Holds, #1757). The merge creates the army's root group, marked as an
   * Army of Renown the way the Wahapedia decoder marks a faction-page section, and files each
   * option under a root subgroup named for its kind (`Battle Traits`, `Heroic Traits`,
   * `Artefacts of Power`), like a Wahapedia Army of Renown. The reviewed `armiesOfRenown` entry
   * still classifies the root; no official roster-option row names these options, so they cite
   * the source's official records.
   */
  armyOfRenown?: string
  /**
   * Lore sections of a shared catalogue (`Lores.cat`) that belong to an Army of Renown another
   * catalogue transcribes, keyed by section (#2087). Each lore joins that army's existing root
   * under the application's neutral kind heading (`Spell Lore`, `Prayer Lore`), never the
   * catalogue's own lore title, and the merge fails closed if the army's root does not exist yet.
   */
  armyOfRenownSections?: Record<string, string>
  /** Official roster-option names the catalogue spells differently, keyed by section (#2126). */
  officialNamesBySection?: Record<string, string>
  /** Groups a higher-tier source already supplies, which these sections join (#2126). */
  joinsBySection?: Record<string, SourceRecordId>
  /** Publisher of the rules text (#1757): an official faction pack reuses this merge. */
  publisher?: 'bsdata' | 'games-workshop'
}

const OPTION_TYPE_LABELS: Record<
  BsDataFactionOptionType,
  { officialOptionType: string; typeGroupName: string }
> = {
  'battle-formation': { officialOptionType: 'Battle Formation', typeGroupName: 'Battle Formations' },
  'heroic-trait': { officialOptionType: 'Heroic Trait', typeGroupName: 'Heroic Traits' },
  'artefact-of-power': { officialOptionType: 'Artefact of Power', typeGroupName: 'Artefacts of Power' },
  'spell-lore': { officialOptionType: 'Spell Lore', typeGroupName: 'Spell Lore' },
  'prayer-lore': { officialOptionType: 'Prayer Lore', typeGroupName: 'Prayer Lore' },
  'realm-shaking-rampage': {
    officialOptionType: 'Realm-shaking Rampage',
    typeGroupName: 'Realm-shaking Rampages',
  },
  'mark-of-vulcatrix': { officialOptionType: 'Mark of Vulcatrix', typeGroupName: 'Marks of Vulcatrix' },
  // Army-wide battle traits have no battle-profile row: the empty official option type routes the
  // merge to the source-level official anchor instead of a per-option roster-option match.
  'battle-trait': { officialOptionType: '', typeGroupName: 'Battle Traits' },
  'battle-tactics-card': { officialOptionType: '', typeGroupName: 'Battle Tactics Cards' },
}

/** Options that are their own subtype card set: per-ability names and records are preserved. */
const OWN_SUBTYPE_OPTION_TYPES = new Set<BsDataFactionOptionType>([
  'battle-formation',
  'spell-lore',
  'prayer-lore',
  'battle-tactics-card',
])

const bsDataGeneratedId = (seed: string): string =>
  `bsdata-${createHash('sha256').update(seed).digest('hex').slice(0, 16)}`

/**
 * Merge reviewed BSData faction roster-option facts (battle formations, heroic traits, artefacts)
 * into the current dataset.
 *
 * Like the warscroll merge, this is the community fallback tier: every option must be established
 * by an effective official roster-option fact, the official spelling wins the displayed name, and
 * disagreements are preserved as reconciliation discrepancies resolved official-side. Battle
 * formations become their own faction-ability subtype; heroic traits and artefacts join one new
 * subtype per BSData group so they present like their Wahapedia-sourced counterparts.
 */
export const mergeBsDataFactionOptions = (
  dataset: WahapediaDataset,
  reconciliation: WahapediaHtmlReconciliation,
  sources: BsDataFactionOptionSourceInput[],
  officialFacts: GamesWorkshopBattleProfileFact[]
): BsDataMergeResult => {
  if (!sources.length) return { dataset, reconciliation }
  const officialOptions = officialFacts.filter(
    (fact): fact is GamesWorkshopRosterOptionFact => fact.kind === 'roster-option'
  )
  const factionIdByName = new Map(dataset.factions.map(faction => [canonical(faction.name), faction.id]))
  const discrepancies = [...reconciliation.discrepancies]
  const newSubtypes: WahapediaDataset['factionAbilitySubtypes'] = []
  /** Option groups created for factions with no faction page, keyed per faction+group name. */
  const newTypes = new Map<string, WahapediaDataset['factionAbilityTypes'][number]>()
  const newAbilities: WahapediaDataset['factionAbilities'] = []
  const deferredArmyOfRenownLores: Array<() => void> = []

  sources.forEach(source => {
    const sourceArtifactId = artifactId(source.artifact.checksum)
    const publisher = source.publisher ?? 'bsdata'
    const identityFor = (recordSourceId: SourceRecordId): SourceRecordId => {
      // Identity aliases must survive BSData refreshes: strip the artifact checksum and key the
      // alias on the repository and catalogue section instead.
      const suffix = decodeURIComponent(String(recordSourceId)).slice(
        `source-record:${publisher}:${source.artifact.checksum}:`.length
      )
      return sourceRecordId(publisher, `${source.repository}:${suffix}`)
    }
    const meta = (
      recordSourceId: SourceRecordId,
      recordChecksum: string,
      section: string,
      officialSourceRecordIds?: SourceRecordId[],
      rulesContextKinds: NonNullable<WahapediaRecordMeta['rulesContextKinds']> = ['standard']
    ): WahapediaRecordMeta => ({
      file:
        source.artifact.adapterVersion === GAMES_WORKSHOP_ARTICLE_ADAPTER_VERSION
          ? 'GamesWorkshopArticle.html'
          : publisher === 'games-workshop'
            ? 'GamesWorkshopRules.pdf'
            : 'BSDataCatalogue.cat',
      row: 0,
      artifactId: sourceArtifactId,
      sourceRecordId: recordSourceId,
      identitySourceRecordId: identityFor(recordSourceId),
      recordChecksum,
      section,
      rulesContextKinds,
      ...(officialSourceRecordIds?.length ? { officialSourceRecordIds } : {}),
    })
    /** Shared subtypes for grouped options (heroic traits, artefacts), keyed per faction+group. */
    const sharedSubtypes = new Map<string, { id: string; name: string; lines: number }>()

    const mergeArmyOfRenownOption = (
      fact: BsDataFactionOptionFact,
      kindName: string,
      armyName: string
    ): void => {
      const factionId = source.faction ? factionIdByName.get(canonical(source.faction)) : undefined
      if (!factionId) {
        throw new Error(`BSData Army of Renown ${armyName} needs a reviewed, known source faction`)
      }
      const isLore = fact.optionType === 'spell-lore' || fact.optionType === 'prayer-lore'
      if (!isLore && !['battle-trait', 'heroic-trait', 'artefact-of-power'].includes(fact.optionType)) {
        throw new Error(
          `BSData Army of Renown ${armyName} option ${fact.name} is an unsupported ${fact.optionType}`
        )
      }
      if (fact.optionType !== 'battle-trait' && !isLore && fact.abilities.length !== 1) {
        throw new Error(
          `BSData Army of Renown ${armyName} option ${fact.name} is not exactly one ability card`
        )
      }
      const rootSection = `army-of-renown:${canonical(armyName)}`
      const rootKey = `${factionId}:${rootSection}`
      let root = newTypes.get(rootKey)
      if (!root && isLore) {
        throw new Error(
          `BSData Army of Renown ${armyName} lore ${fact.name} has no army root; its own catalogue must create it first`
        )
      }
      if (!root) {
        if (
          dataset.factionAbilityTypes.some(
            type => type.factionId === factionId && canonical(type.name) === canonical(armyName)
          )
        ) {
          throw new Error(`BSData Army of Renown ${armyName} already has a faction-page record`)
        }
        const value = { factionId, name: armyName, armyOfRenown: true }
        root = {
          factionId,
          id: bsDataGeneratedId(`${source.artifact.checksum}:${rootSection}`),
          name: armyName,
          descriptionHtml: '',
          armyOfRenown: true,
          meta: meta(
            sourceRecordId(publisher, `${source.artifact.checksum}:${rootSection}`),
            checksum(value),
            rootSection,
            source.officialSourceRecordIds
          ),
        }
        newTypes.set(rootKey, root)
      }
      const groupSection = `${rootSection}:${canonical(kindName)}`
      const groupSourceRecordId = sourceRecordId(publisher, `${source.artifact.checksum}:${groupSection}`)
      let shared = sharedSubtypes.get(groupSection)
      if (!shared) {
        shared = { id: bsDataGeneratedId(groupSourceRecordId), name: kindName, lines: 0 }
        sharedSubtypes.set(groupSection, shared)
        newSubtypes.push({
          factionId,
          id: shared.id,
          name: kindName,
          typeId: root.id,
          descriptionHtml: '',
          legendHtml: '',
          meta: meta(
            groupSourceRecordId,
            checksum({ factionId, army: armyName, group: kindName }),
            groupSection,
            source.officialSourceRecordIds
          ),
        })
      }
      const lineOffset = shared.lines
      shared.lines += fact.abilities.length
      // Battle traits and lores are containers of several cards; the rest are one card each.
      const singleCard = fact.optionType !== 'battle-trait' && !isLore
      fact.abilities.forEach(ability => {
        const points = abilityPoints(ability)
        newAbilities.push({
          factionId,
          typeId: root!.id,
          typeName: root!.name,
          subtypeId: shared!.id,
          subtypeName: shared!.name,
          line: String(lineOffset + ability.line),
          name: singleCard ? fact.name : ability.name,
          descriptionHtml: abilityDescription(ability),
          legendHtml: '',
          abilityType: abilityTypeLabel[ability.kind],
          isReaction: /\breaction\s*:/i.test(ability.timing),
          conditionHtml: abilityCondition(ability),
          keywordsHtml: ability.keywords.join(', '),
          abilityPhase: '',
          pointsType: points.pointsType,
          points: points.points,
          meta: singleCard
            ? meta(fact.sourceRecordId, fact.factChecksum, fact.section, source.officialSourceRecordIds)
            : meta(
                ability.sourceRecordId,
                ability.recordChecksum,
                fact.section,
                source.officialSourceRecordIds
              ),
        })
      })
    }

    ;[...source.facts]
      .sort((left, right) => left.section.localeCompare(right.section))
      .forEach(fact => {
        const labels = OPTION_TYPE_LABELS[fact.optionType]
        if (source.armyOfRenown) {
          mergeArmyOfRenownOption(fact, labels.typeGroupName, source.armyOfRenown)
          return
        }
        const loreArmyName = source.armyOfRenownSections?.[fact.section]
        if (loreArmyName) {
          // Runs after every source, so the army's own catalogue has created its root whatever
          // the reviewed source order.
          deferredArmyOfRenownLores.push(() =>
            mergeArmyOfRenownOption(fact, labels.typeGroupName, loreArmyName)
          )
          return
        }
        const seasonal = source.seasonalSections?.includes(fact.section) ?? false
        const kinds: NonNullable<WahapediaRecordMeta['rulesContextKinds']> = seasonal
          ? ['seasonal']
          : ['standard']
        let official: GamesWorkshopRosterOptionFact | undefined
        let factionId: string | undefined
        if (fact.optionType === 'battle-trait') {
          if (seasonal) throw new Error(`BSData battle traits ${fact.name} cannot be seasonal-only`)
          // No battle-profile row names army-wide battle traits: the reviewed entry supplies the
          // faction and the source-level official evidence carries the fallback-tier anchor.
          if (!fact.faction) {
            throw new Error(
              `BSData battle traits ${fact.name} name no faction; the reviewed option must ` +
                'supply one because no official roster-option fact establishes battle traits'
            )
          }
          factionId = factionIdByName.get(canonical(fact.faction))
          if (!factionId) {
            throw new Error(`BSData battle traits ${fact.name} name an unknown faction ${fact.faction}`)
          }
        } else if (fact.optionType === 'battle-tactics-card') {
          // Battle Profiles list no battle tactics cards, so the official card itself is the anchor.
          factionId = source.faction ? factionIdByName.get(canonical(source.faction)) : undefined
          if (publisher !== 'games-workshop' || !seasonal || !factionId) {
            throw new Error(
              `Battle tactics card ${fact.name} must be official, seasonal, and name a known faction`
            )
          }
        } else {
          const matches = officialOptions.filter(
            candidate =>
              candidate.context === (seasonal ? 'seasonal' : 'standard') &&
              canonical(candidate.optionType) === canonical(labels.officialOptionType) &&
              canonical(candidate.name) ===
                canonical(source.officialNamesBySection?.[fact.section] ?? fact.name) &&
              (!source.faction || canonical(candidate.faction) === canonical(source.faction))
          )
          if (matches.length !== 1) {
            // Legacy three-tier gate (superseded 2026-08-18, #1757); wording flattens with the schema.
            throw new Error(
              `BSData faction option ${fact.name} matches ${matches.length} effective official ` +
                `roster-option facts; the community fallback tier requires exactly one official ` +
                'publication establishing the content'
            )
          }
          official = matches[0]
          factionId = factionIdByName.get(canonical(official.faction))
          if (!factionId) {
            throw new Error(`BSData faction option ${fact.name} names an unknown faction ${official.faction}`)
          }
        }
        const optionFactionId = factionId
        const typeCandidates = dataset.factionAbilityTypes.filter(
          candidate =>
            candidate.factionId === optionFactionId &&
            canonical(candidate.name) === canonical(labels.typeGroupName) &&
            (!fact.typeSourceRecordId || candidate.meta.sourceRecordId === fact.typeSourceRecordId)
        )
        const typeKey = `${optionFactionId}:${canonical(labels.typeGroupName)}`
        let type: WahapediaDataset['factionAbilityTypes'][number]
        if (source.createsTypeSections?.includes(fact.section)) {
          if (typeCandidates.length) {
            throw new Error(
              `BSData faction option ${fact.name} creates its ${labels.typeGroupName} group, but the ` +
                'faction already has a faction-page record for it; pin that record instead'
            )
          }
          let created = newTypes.get(typeKey)
          if (!created) {
            const typeSection = `type:${canonical(optionFactionId)}:${canonical(labels.typeGroupName)}`
            const typeSourceRecordId = sourceRecordId(publisher, `${source.artifact.checksum}:${typeSection}`)
            const value = { factionId: optionFactionId, name: labels.typeGroupName }
            created = {
              ...value,
              id: bsDataGeneratedId(typeSection),
              descriptionHtml: '',
              meta: meta(
                typeSourceRecordId,
                checksum(value),
                typeSection,
                official ? [official.sourceRecordId] : source.officialSourceRecordIds,
                kinds
              ),
            }
            newTypes.set(typeKey, created)
          } else if (!seasonal && created.meta.rulesContextKinds?.includes('standard') !== true) {
            // A group first created for seasonal options also carries a standard one: widen it.
            created = { ...created, meta: { ...created.meta, rulesContextKinds: ['standard'] } }
            newTypes.set(typeKey, created)
          }
          type = created
        } else {
          if (typeCandidates.length !== 1) {
            throw new Error(
              `BSData faction option ${fact.name} matches ${typeCandidates.length} ` +
                `${labels.typeGroupName} groups for its faction; pin the reviewed ` +
                'typeSourceRecordId to exactly one faction-page ability-type record'
            )
          }
          type = typeCandidates[0]
        }
        const sourceUrl = `${source.artifact.finalUrl}#${fact.section}`
        if (official && fact.name !== official.name) {
          discrepancies.push({
            url: sourceUrl,
            field: 'name',
            secondary: fact.name,
            official: official.name,
            officialSourceRecordId: official.sourceRecordId,
          })
        }
        if (
          (fact.optionType === 'heroic-trait' ||
            fact.optionType === 'artefact-of-power' ||
            fact.optionType === 'realm-shaking-rampage' ||
            fact.optionType === 'mark-of-vulcatrix') &&
          fact.abilities.length !== 1
        ) {
          throw new Error(
            `BSData faction option ${fact.name} carries ${fact.abilities.length} abilities; a ` +
              'heroic trait, artefact, or realm-shaking rampage is exactly one ability card'
          )
        }
        let subtypeId: string
        let subtypeName: string
        let lineOffset = 0
        let abilities = fact.abilities
        const joinPin = source.joinsBySection?.[fact.section]
        if (joinPin) {
          const joined = [...dataset.factionAbilitySubtypes, ...newSubtypes].find(
            subtype => subtype.meta.sourceRecordId === joinPin && subtype.typeId === type.id
          )
          if (!joined) {
            throw new Error(
              `BSData faction option ${fact.name} joins ${joinPin}, which its group does not carry`
            )
          }
          subtypeId = joined.id
          subtypeName = joined.name
          const carried = [...dataset.factionAbilities, ...newAbilities].filter(
            ability => ability.subtypeId === joined.id && ability.typeId === type.id
          )
          lineOffset = Math.max(0, ...carried.map(ability => Number(ability.line)))
          abilities = fact.abilities.filter(ability => {
            const existing = carried.find(record => canonical(record.name) === canonical(ability.name))
            if (!existing) return true
            const points = abilityPoints(ability)
            const printed = [
              existing.conditionHtml,
              existing.descriptionHtml,
              existing.keywordsHtml,
              existing.pointsType,
              existing.points,
            ]
            const transcribed = [
              abilityCondition(ability),
              abilityDescription(ability),
              ability.keywords.join(', '),
              points.pointsType,
              points.points,
            ]
            if (
              printed.some(
                (value, index) => canonical(String(value)) !== canonical(String(transcribed[index]))
              )
            ) {
              throw new Error(
                `BSData ability ${ability.name} differs from the higher-tier copy in ${joined.name}; review the conflict`
              )
            }
            return false
          })
        } else if (OWN_SUBTYPE_OPTION_TYPES.has(fact.optionType)) {
          const displayName = official?.name ?? fact.name
          subtypeId = bsDataGeneratedId(fact.sourceRecordId)
          subtypeName = displayName
          newSubtypes.push({
            factionId: optionFactionId,
            id: subtypeId,
            name: displayName,
            typeId: type.id,
            descriptionHtml: '',
            legendHtml: '',
            meta: meta(
              fact.sourceRecordId,
              fact.factChecksum,
              fact.section,
              official ? [official.sourceRecordId] : source.officialSourceRecordIds,
              kinds
            ),
          })
        } else if (fact.optionType === 'battle-trait') {
          // Army-wide battle traits sit directly on the faction's mandatory Battle Traits type,
          // exactly like their secondary-sourced predecessors: no subtype wrapper.
          subtypeId = ''
          subtypeName = ''
        } else {
          const key = `${optionFactionId}:${fact.optionType}:${canonical(fact.groupName)}:${kinds[0]}`
          let shared = sharedSubtypes.get(key)
          if (!shared) {
            const groupSection = `option-group:${fact.groupName
              .normalize('NFKD')
              .replace(/[’']/g, '')
              .replace(/[^A-Za-z0-9]+/g, '-')
              .replace(/^-+|-+$/g, '')
              .toLowerCase()}`
            const groupSourceRecordId = sourceRecordId(
              publisher,
              `${source.artifact.checksum}:${groupSection}`
            )
            shared = { id: bsDataGeneratedId(groupSourceRecordId), name: fact.groupName, lines: 0 }
            sharedSubtypes.set(key, shared)
            newSubtypes.push({
              factionId: optionFactionId,
              id: shared.id,
              name: fact.groupName,
              typeId: type.id,
              descriptionHtml: '',
              legendHtml: '',
              meta: meta(
                groupSourceRecordId,
                checksum({ factionId: optionFactionId, group: fact.groupName, optionType: fact.optionType }),
                groupSection,
                source.officialSourceRecordIds,
                kinds
              ),
            })
          }
          subtypeId = shared.id
          subtypeName = shared.name
          lineOffset = shared.lines
          shared.lines += fact.abilities.length
        }
        // A single-card roster option (trait, artefact) IS its one ability card: it displays
        // under its official name and carries the option-level record identity so the audit
        // trail consumes the reviewed option record. A formation, lore, or battle-trait set keeps
        // the transcribed names and per-ability records of the abilities it grants.
        const singleCard =
          fact.optionType === 'heroic-trait' ||
          fact.optionType === 'artefact-of-power' ||
          fact.optionType === 'realm-shaking-rampage' ||
          fact.optionType === 'mark-of-vulcatrix'
        const abilityOfficialIds = official ? [official.sourceRecordId] : source.officialSourceRecordIds
        abilities.forEach(ability => {
          const points = abilityPoints(ability)
          newAbilities.push({
            factionId: optionFactionId,
            typeId: type.id,
            typeName: type.name,
            subtypeId,
            subtypeName,
            line: String(lineOffset + ability.line),
            name: singleCard && official ? official.name : ability.name,
            descriptionHtml: abilityDescription(ability),
            legendHtml: '',
            abilityType: abilityTypeLabel[ability.kind],
            isReaction: /\breaction\s*:/i.test(ability.timing),
            conditionHtml: abilityCondition(ability),
            keywordsHtml: ability.keywords.join(', '),
            abilityPhase: '',
            pointsType: points.pointsType,
            points: points.points,
            meta: singleCard
              ? meta(fact.sourceRecordId, fact.factChecksum, fact.section, abilityOfficialIds, kinds)
              : meta(ability.sourceRecordId, ability.recordChecksum, fact.section, abilityOfficialIds, kinds),
          })
        })
      })
  })
  deferredArmyOfRenownLores.forEach(merge => merge())

  return {
    dataset: {
      ...dataset,
      factionAbilityTypes: [...dataset.factionAbilityTypes, ...Array.from(newTypes.values())],
      factionAbilitySubtypes: [...dataset.factionAbilitySubtypes, ...newSubtypes],
      factionAbilities: [...dataset.factionAbilities, ...newAbilities],
    },
    reconciliation: {
      ...reconciliation,
      discrepancies: discrepancies.sort(
        (left, right) => left.url.localeCompare(right.url) || left.field.localeCompare(right.field)
      ),
    },
  }
}

export const mergeBsDataWarscrolls = (
  dataset: WahapediaDataset,
  reconciliation: WahapediaHtmlReconciliation,
  sources: BsDataCommunitySourceInput[],
  officialFacts: GamesWorkshopBattleProfileFact[]
): BsDataMergeResult => {
  if (!sources.length) return { dataset, reconciliation }
  const officialUnits = officialFacts.filter(
    (fact): fact is GamesWorkshopUnitProfileFact => fact.kind === 'unit'
  )
  const officialTerrainOptions = officialFacts.filter(
    (fact): fact is GamesWorkshopRosterOptionFact =>
      fact.kind === 'roster-option' && fact.optionType === 'Faction Terrain'
  )
  const factionIdByName = new Map(dataset.factions.map(faction => [canonical(faction.name), faction.id]))
  const matchedChecksums = new Set<string>()
  const discrepancies = [...reconciliation.discrepancies]
  const newWarscrolls: WahapediaWarscrollRecord[] = []
  const newAbilities: WahapediaWarscrollAbilityRecord[] = []
  const newWeapons: WahapediaWarscrollWeaponRecord[] = []
  const newKeywords: WahapediaDataset['warscrollKeywords'] = []
  const newBases: WahapediaDataset['warscrollBases'] = []
  /**
   * Dataset ids of the replaced Wahapedia warscroll records (issue #1850), each mapped to the
   * dataset id of the community record that replaces it.
   */
  const replacedWarscrollIds = new Map<string, string>()

  sources.forEach(source => {
    const sourceArtifactId = artifactId(source.artifact.checksum)
    ;[...source.facts]
      .sort((left, right) => left.section.localeCompare(right.section))
      .forEach(fact => {
        const terrainAnchor = source.terrainAnchorSections?.includes(fact.section) ?? false
        let official: OfficialAnchor
        if (terrainAnchor) {
          /**
           * Faction terrain has no battle-profile unit row: the effective official roster-option
           * fact is the official publication that establishes it (issue #1880). That fact carries
           * no unit size, bases, or regiment options — terrain is a single model with no regiment
           * options, and the transcription supplies the bases no official field covers.
           */
          const matches = officialTerrainOptions.filter(
            candidate =>
              candidate.context === 'standard' &&
              canonical(candidate.name) === canonical(fact.name) &&
              (!source.faction || canonical(candidate.faction) === canonical(source.faction))
          )
          if (matches.length !== 1) {
            // Legacy three-tier gate (superseded 2026-08-18, #1757); wording flattens with the schema.
            throw new Error(
              `BSData terrain ${fact.name} matches ${matches.length} effective official Faction Terrain ` +
                'roster-option facts; the community fallback tier requires exactly one official ' +
                'publication establishing the content'
            )
          }
          const [option] = matches
          official = {
            name: option.name,
            faction: option.faction,
            points: option.points,
            notes: option.notes,
            unitSize: 1,
            baseSizes: fact.baseSizes,
            regimentOptions: [],
            sourceRecordId: option.sourceRecordId,
            factChecksum: option.factChecksum,
          }
        } else {
          const seasonalName = source.seasonalOfficialNamesBySection?.[fact.section]
          const legends = source.legendsSections?.includes(fact.section) ?? false
          if (legends && (seasonalName || !source.faction)) {
            throw new Error(`BSData Legends warscroll ${fact.name} needs a reviewed offering faction`)
          }
          const units = officialUnits.filter(
            candidate =>
              candidate.context === (legends ? 'legends' : seasonalName ? 'seasonal' : 'standard') &&
              canonical(candidate.name) === canonical(seasonalName ?? fact.name) &&
              (legends || !source.faction || canonical(candidate.faction) === canonical(source.faction))
          )
          if (!units.length) {
            // Legacy three-tier gate (superseded 2026-08-18, #1757); wording flattens with the schema.
            throw new Error(
              `BSData warscroll ${fact.name} has no matching effective official unit fact; ` +
                'the community fallback tier requires an official publication establishing the content'
            )
          }
          if (units.length > 1) {
            throw new Error(
              `BSData warscroll ${fact.name} matches ${units.length} effective official unit facts; ` +
                'name the reviewed source faction'
            )
          }
          official = units[0]
        }
        /**
         * A rewrite replaces an accepted Wahapedia datasheet (issue #1850): the community record
         * adopts the replaced record's identity so canonical IDs are unchanged, and the replaced
         * record's own rows leave the live dataset as superseded. The official fact was already
         * matched by the page being replaced, so it is not counted a second time.
         */
        const warscrollId = `bsdata-${createHash('sha256').update(fact.sourceRecordId).digest('hex').slice(0, 16)}`
        const replacePin = source.replacesBySection?.[fact.section]
        const replaced = replacePin
          ? dataset.warscrolls.find(record => record.meta.sourceRecordId === replacePin)
          : undefined
        if (replacePin) {
          if (!replaced) {
            throw new Error(
              `BSData warscroll ${fact.name} replaces ${replacePin}, which is not an accepted dataset record`
            )
          }
          if (replacedWarscrollIds.has(replaced.id)) {
            throw new Error(
              `BSData warscroll ${fact.name} replaces ${replacePin}, which another reviewed unit already replaces`
            )
          }
          if (!(replaced.meta.rulesContextKinds ?? []).includes('standard')) {
            throw new Error(
              `BSData warscroll ${fact.name} replaces ${replacePin}, but that record is not current-standard ` +
                '(a battletome rewrite replaces the current text, never a Spearhead or overlay record)'
            )
          }
          if (canonical(replaced.name) !== canonical(official.name)) {
            // A battletome rename (issue #1880) passes only when the review pins the stale name.
            const renamedFrom = source.renamesBySection?.[fact.section]
            if (!renamedFrom || canonical(replaced.name) !== canonical(renamedFrom)) {
              throw new Error(
                `BSData warscroll ${fact.name} replaces ${replacePin}, but that record is named ${replaced.name}`
              )
            }
          }
          replacedWarscrollIds.set(replaced.id, warscrollId)
        }
        if ((!replacePin || source.renamesBySection?.[fact.section]) && !terrainAnchor) {
          // An unpinned community warscroll is the match for its official unit fact. A rename pin
          // links an official fact the replaced page could never have matched (the page carries
          // the stale name), so the community record is that match too and must be counted
          // (issue #1880). Roster-option anchors are never official unit facts: do not count them.
          matchedChecksums.add(official.factChecksum)
        }
        const legendsSection = source.legendsSections?.includes(fact.section) ?? false
        const offeringFaction = legendsSection ? source.faction! : official.faction
        const factionId = factionIdByName.get(canonical(offeringFaction))
        if (!factionId) {
          throw new Error(`BSData warscroll ${fact.name} names an unknown faction ${offeringFaction}`)
        }
        const sourceUrl = `${source.artifact.finalUrl}#${fact.section}`
        if (fact.name !== official.name) {
          discrepancies.push({
            url: sourceUrl,
            field: 'name',
            secondary: fact.name,
            official: official.name,
            officialSourceRecordId: official.sourceRecordId,
          })
        }
        if (fact.baseSizes.length && normalizedList(fact.baseSizes) !== normalizedList(official.baseSizes)) {
          discrepancies.push({
            url: sourceUrl,
            field: 'baseSizes',
            secondary: normalizedList(fact.baseSizes),
            official: normalizedList(official.baseSizes),
            officialSourceRecordId: official.sourceRecordId,
          })
        }
        const contextKinds: NonNullable<WahapediaRecordMeta['rulesContextKinds']> = legendsSection
          ? ['legends']
          : source.seasonalOfficialNamesBySection?.[fact.section]
            ? ['seasonal']
            : ['standard']
        const identityFor = (recordSourceId: SourceRecordId): SourceRecordId => {
          // Identity aliases must survive BSData refreshes: strip the artifact checksum and key the
          // alias on the repository and catalogue section instead.
          const suffix = decodeURIComponent(String(recordSourceId)).slice(
            `source-record:bsdata:${source.artifact.checksum}:`.length
          )
          return sourceRecordId('bsdata', `${source.repository}:${suffix}`)
        }
        const meta = (
          recordSourceId: SourceRecordId,
          recordChecksum: string,
          file: WahapediaRecordMeta['file'],
          officialSourceRecordIds?: SourceRecordId[]
        ): WahapediaRecordMeta => ({
          file,
          row: 0,
          artifactId: sourceArtifactId,
          sourceRecordId: recordSourceId,
          identitySourceRecordId: identityFor(recordSourceId),
          recordChecksum,
          section: fact.section,
          rulesContextKinds: contextKinds,
          ...(officialSourceRecordIds?.length ? { officialSourceRecordIds } : {}),
        })
        const warscrollMeta = meta(fact.sourceRecordId, fact.factChecksum, 'BSDataLibrary.cat', [
          official.sourceRecordId,
        ])
        newWarscrolls.push({
          id: warscrollId,
          name: official.name,
          factionId,
          sourceId: '',
          legendHtml: '',
          regimentOptions: official.regimentOptions.join(', '),
          notesHtml: official.notes.join('; '),
          descriptionHtml: '',
          role: '',
          virtual: false,
          // The catalogue has no such field; a rewrite keeps the replaced datasheet's flag (#2126).
          noReinforced: replaced?.noReinforced ?? null,
          link: sourceUrl,
          move: fact.characteristics.move,
          save: fact.characteristics.save,
          control: fact.characteristics.control,
          health: fact.characteristics.health,
          ward: fact.keywords.map(keyword => /^WARD \((\d\+)\)$/.exec(keyword)?.[1]).find(Boolean) ?? '',
          unitSize: String(official.unitSize),
          cost: String(official.points),
          // Identity continuity: the rewrite keeps the replaced datasheet's canonical identity.
          meta: replaced
            ? {
                ...warscrollMeta,
                // Adopt the replaced record's own identity alias: an HTML datasheet that itself
                // adopted a CSV-era identity keys its canonical ID on that alias, not on its URL.
                identitySourceRecordId: replaced.meta.identitySourceRecordId ?? replaced.meta.sourceRecordId,
              }
            : warscrollMeta,
        })
        fact.abilities.forEach(ability => {
          const points = abilityPoints(ability)
          newAbilities.push({
            warscrollId,
            line: String(ability.line),
            name: ability.name,
            descriptionHtml: abilityDescription(ability),
            legendHtml: '',
            abilityType: abilityTypeLabel[ability.kind],
            isReaction: /\breaction\s*:/i.test(ability.timing),
            conditionHtml: abilityCondition(ability),
            keywordsHtml: ability.keywords.join(', '),
            abilityPhase: '',
            pointsType: points.pointsType,
            points: points.points,
            meta: meta(ability.sourceRecordId, ability.recordChecksum, 'BSDataLibrary.cat'),
          })
        })
        fact.weapons.forEach(weapon => {
          newWeapons.push({
            warscrollId,
            line: String(weapon.line),
            name: weapon.name,
            range: weapon.range ?? '',
            attacks: weapon.attacks,
            hit: weapon.hit,
            wound: weapon.wound,
            rend: weapon.rend,
            damage: weapon.damage,
            weaponType: weapon.weaponType === 'melee' ? 'MELEE' : 'RANGED',
            abilitiesHtml: weapon.abilityLabels.join(', '),
            hasBattleDamage: null,
            meta: meta(weapon.sourceRecordId, weapon.recordChecksum, 'BSDataLibrary.cat'),
          })
        })
        fact.keywords.forEach((keyword, index) => {
          const value = { warscrollId, keyword, index: index + 1 }
          newKeywords.push({
            warscrollId,
            keyword,
            isFactionKeyword: null,
            parameter: '',
            meta: meta(
              sourceRecordId('bsdata', `${source.artifact.checksum}:${fact.section}:keyword:${index + 1}`),
              checksum(value),
              'BSDataLibrary.cat'
            ),
          })
        })
        official.baseSizes.forEach((base, index) => {
          const value = { warscrollId, base, index: index + 1 }
          newBases.push({
            warscrollId,
            line: String(index + 1),
            model: '',
            base,
            meta: meta(
              sourceRecordId('bsdata', `${source.artifact.checksum}:${fact.section}:base:${index + 1}`),
              checksum(value),
              'BSDataLibrary.cat'
            ),
          })
        })
      })
  })

  /**
   * A replaced datasheet's rows leave the live dataset and become superseded dispositions,
   * exactly like the bulk CSV rows the current HTML replaced: retained for audit, unable to
   * enter the current runtime beside the rewrite that carries their identity forward.
   */
  const keepRecord = (record: { warscrollId: string }): boolean =>
    !replacedWarscrollIds.has(record.warscrollId)
  const supersededMetas = [
    ...(dataset.supersededMetas ?? []),
    ...dataset.warscrolls.filter(record => replacedWarscrollIds.has(record.id)).map(record => record.meta),
    ...dataset.warscrollAbilities.filter(record => !keepRecord(record)).map(record => record.meta),
    ...dataset.warscrollWeapons.filter(record => !keepRecord(record)).map(record => record.meta),
    ...dataset.warscrollKeywords.filter(record => !keepRecord(record)).map(record => record.meta),
    ...dataset.warscrollBases.filter(record => !keepRecord(record)).map(record => record.meta),
    ...(dataset.warscrollOrganisation ?? []).filter(record => !keepRecord(record)).map(record => record.meta),
    ...(dataset.regimentOfRenownFactions ?? [])
      .filter(record => !keepRecord(record))
      .map(record => record.meta),
  ]
  /**
   * A retained Regiment of Renown still lists its members by the dataset ids the current-HTML
   * merge resolved. A member this merge replaced must follow its replacement, which carries the
   * member's canonical identity forward; left on the removed id, the membership edge would vanish
   * and buying the regiment would no longer bring the unit (issue #2015).
   */
  const withReplacedMembers = (record: WahapediaWarscrollRecord): WahapediaWarscrollRecord =>
    record.regimentOfRenownMemberIds?.some(id => replacedWarscrollIds.has(id))
      ? {
          ...record,
          regimentOfRenownMemberIds: Array.from(
            new Set(record.regimentOfRenownMemberIds.map(id => replacedWarscrollIds.get(id) ?? id))
          ),
        }
      : record

  return {
    dataset: {
      ...dataset,
      supersededMetas: Array.from(new Map(supersededMetas.map(meta => [meta.sourceRecordId, meta])).values()),
      warscrolls: [
        ...dataset.warscrolls.filter(record => !replacedWarscrollIds.has(record.id)).map(withReplacedMembers),
        ...newWarscrolls,
      ],
      warscrollAbilities: [...dataset.warscrollAbilities.filter(keepRecord), ...newAbilities],
      warscrollWeapons: [...dataset.warscrollWeapons.filter(keepRecord), ...newWeapons],
      warscrollKeywords: [...dataset.warscrollKeywords.filter(keepRecord), ...newKeywords],
      warscrollBases: [...dataset.warscrollBases.filter(keepRecord), ...newBases],
      warscrollOrganisation: (dataset.warscrollOrganisation ?? []).filter(keepRecord),
      regimentOfRenownFactions: (dataset.regimentOfRenownFactions ?? []).filter(keepRecord),
    },
    reconciliation: {
      ...reconciliation,
      matchedOfficialUnitFacts: reconciliation.matchedOfficialUnitFacts + matchedChecksums.size,
      unmatchedOfficialUnitFacts: reconciliation.unmatchedOfficialUnitFacts.filter(
        fact => !matchedChecksums.has(fact.factChecksum)
      ),
      discrepancies: discrepancies.sort(
        (left, right) => left.url.localeCompare(right.url) || left.field.localeCompare(right.field)
      ),
    },
  }
}

export interface BsDataRegimentOfRenownSourceInput {
  artifact: ArtifactManifestEntry
  /** Repository slug (e.g. BSData/age-of-sigmar-4th) used for commit-stable identity aliases. */
  repository: string
  facts: BsDataRegimentOfRenownFact[]
  /** Official page source records that establish this content (the printed regiment rules). */
  officialSourceRecordIds: SourceRecordId[]
  /**
   * Reviewed faction whose warscrolls the members are (#1757): Khazalite Holds re-publishes
   * Fyreslayers units under the same names, so members resolve within this faction only.
   */
  faction?: string
  /**
   * Publisher of the rules text (#1757): an official Rules of Renown page replaces a community
   * catalogue with the same merge, keyed on its own checksum-free identity alias.
   */
  publisher?: 'bsdata' | 'games-workshop'
}

const INCLUSION_NOTE = /^This Regiment of Renown can be included in the following factions: (.+)\.$/

/** `• 1 Mancrusher Gargant` → `{ name: 'Mancrusher Gargant', count: 1 }`. */
const officialMembers = (fact: GamesWorkshopRegimentOfRenownFact): Array<{ name: string; count: number }> =>
  fact.unitSummary.flatMap(line => {
    // October 2026 rows print every member on one wrapped line, sized as units:
    // "• 1 Runewright • 1 Clanshields unit with 10 models" (#1757).
    const members = line.split('•').map(part => part.trim())
    if (members.shift() !== '' || !members.length) {
      throw new Error(
        `Official regiment ${fact.name} lists an unreadable member line ${JSON.stringify(line)}`
      )
    }
    return members.map(member => {
      const match = member.match(/^(\d+)\s+(.+?)(?:\s+unit(?:\s+(with\s+.+?))?\s+with\s+\d+\s+models)?$/)
      if (!match) {
        throw new Error(`Official regiment ${fact.name} lists an unreadable member ${JSON.stringify(member)}`)
      }
      // Without "unit with M models" the number is the model count of one unit: the November 2026
      // core rows print "• 5 Hearthguard Berzerkers" and list a second unit as its own bullet (#1757).
      const sizedAsUnits = /\bwith\s+\d+\s+models$/.test(member)
      return {
        name: [match[2], match[3]].filter(Boolean).join(' ').trim(),
        count: sizedAsUnits ? Number.parseInt(match[1], 10) : 1,
      }
    })
  })

const memberKey = (members: Array<{ name: string; count: number }>): string =>
  members
    .map(member => `${member.count}×${canonical(member.name)}`)
    .sort()
    .join('|')

/**
 * Merge reviewed BSData Regiment of Renown facts into the current dataset (issue #1999).
 *
 * BSData supplies the regiment's rules text only. The one effective official regiment-of-renown
 * battle-profile row with the same name establishes everything else: the displayed name, the
 * points, the inclusion factions (its fixed inclusion sentence, each name resolved exactly), and
 * the members (its organisation lines, which must equal the BSData member links). Each member
 * must resolve to exactly one current-standard warscroll in the merged dataset, so this runs after
 * `mergeBsDataWarscrolls` and links the live post-replacement ids. Every join fails closed, and a
 * regiment a secondary page already classifies is never given a second source.
 *
 * The output has the shape the current-HTML merge gives a Wahapedia regiment datasheet, so the
 * reviewed `regimentsOfRenown` classification and the generation gates apply unchanged.
 */
export const mergeBsDataRegimentsOfRenown = (
  dataset: WahapediaDataset,
  reconciliation: WahapediaHtmlReconciliation,
  sources: BsDataRegimentOfRenownSourceInput[],
  officialFacts: GamesWorkshopBattleProfileFact[]
): BsDataMergeResult => {
  if (!sources.length) return { dataset, reconciliation }
  const officialRegiments = officialFacts.filter(
    (fact): fact is GamesWorkshopRegimentOfRenownFact => fact.kind === 'regiment-of-renown'
  )
  const factionsByName = new Map<string, string[]>()
  dataset.factions.forEach(faction => {
    const key = canonical(faction.name)
    factionsByName.set(key, [...(factionsByName.get(key) ?? []), faction.id])
  })
  const discrepancies = [...reconciliation.discrepancies]
  const newWarscrolls: WahapediaWarscrollRecord[] = []
  const newAbilities: WahapediaWarscrollAbilityRecord[] = []
  const newAvailability: WahapediaDataset['regimentOfRenownFactions'] = []

  sources.forEach(source => {
    const sourceArtifactId = artifactId(source.artifact.checksum)
    const publisher = source.publisher ?? 'bsdata'
    const identityFor = (recordSourceId: SourceRecordId): SourceRecordId => {
      // Identity aliases must survive source refreshes: strip the artifact checksum and key the
      // alias on the repository (or official document family) and section instead.
      const suffix = decodeURIComponent(String(recordSourceId)).slice(
        `source-record:${publisher}:${source.artifact.checksum}:`.length
      )
      return sourceRecordId(publisher, `${source.repository}:${suffix}`)
    }
    ;[...source.facts]
      .sort((left, right) => left.section.localeCompare(right.section))
      .forEach(fact => {
        const anchors = officialRegiments.filter(
          candidate => candidate.context === 'standard' && canonical(candidate.name) === canonical(fact.name)
        )
        if (anchors.length !== 1) {
          throw new Error(
            `BSData regiment ${fact.name} matches ${anchors.length} effective official regiment-of-renown facts; ` +
              'a regiment ships only when exactly one official battle-profile row establishes it'
          )
        }
        const [official] = anchors
        const existing = dataset.warscrolls.filter(
          record => record.regimentOfRenown && canonical(record.name) === canonical(official.name)
        )
        if (existing.length) {
          throw new Error(
            `duplicate-regiment-of-renown-source: ${official.name} is already classified from ` +
              `${existing.map(record => record.meta.sourceRecordId).join(', ')}; a reviewer must pick one source`
          )
        }

        const inclusionNotes = official.notes.flatMap(note => {
          const match = note.trim().match(INCLUSION_NOTE)
          return match ? [match[1]] : []
        })
        if (inclusionNotes.length !== 1) {
          throw new Error(
            `Official regiment ${official.name} carries ${inclusionNotes.length} inclusion sentences; ` +
              'its availability cannot be established'
          )
        }
        const inclusionNames = inclusionNotes[0].split(/\s*,\s*/).map(name => name.trim())
        const inclusionFactionIds = inclusionNames.map(inclusionName => {
          const ids = factionsByName.get(canonical(inclusionName)) ?? []
          if (ids.length !== 1) {
            throw new Error(
              `Official regiment ${official.name} names an unknown inclusion faction: ${inclusionName}`
            )
          }
          return ids[0]
        })
        if (new Set(inclusionFactionIds).size !== inclusionFactionIds.length) {
          throw new Error(`Official regiment ${official.name} repeats an inclusion faction`)
        }

        const members = officialMembers(official)
        if (memberKey(members) !== memberKey(fact.members)) {
          throw new Error(
            `BSData regiment ${fact.name} members ${memberKey(fact.members)} disagree with the official ` +
              `organisation ${memberKey(members)}`
          )
        }
        const memberFactionIds = source.faction ? factionsByName.get(canonical(source.faction)) : undefined
        if (source.faction && memberFactionIds?.length !== 1) {
          throw new Error(`BSData regiment ${fact.name} names an unknown member faction ${source.faction}`)
        }
        const memberRecords = members.map(member => {
          const candidates = dataset.warscrolls.filter(
            record =>
              !record.regimentOfRenown &&
              canonical(record.name) === canonical(member.name) &&
              (record.meta.rulesContextKinds ?? []).includes('standard') &&
              (!memberFactionIds || record.factionId === memberFactionIds[0])
          )
          if (candidates.length !== 1) {
            throw new Error(
              `Official regiment ${official.name} member ${member.name} matches ${candidates.length} ` +
                'current-standard warscrolls; a member must resolve to exactly one current-standard warscroll'
            )
          }
          return candidates[0]
        })

        const warscrollId = bsDataGeneratedId(fact.sourceRecordId)
        const sourceUrl = `${source.artifact.finalUrl}#${fact.section}`
        if (fact.name !== official.name) {
          discrepancies.push({
            url: sourceUrl,
            field: 'name',
            secondary: fact.name,
            official: official.name,
            officialSourceRecordId: official.sourceRecordId,
          })
        }
        const contextKinds: NonNullable<WahapediaRecordMeta['rulesContextKinds']> = ['standard']
        const meta = (
          recordSourceId: SourceRecordId,
          recordChecksum: string,
          officialSourceRecordIds?: SourceRecordId[]
        ): WahapediaRecordMeta => ({
          file: publisher === 'games-workshop' ? 'GamesWorkshopRules.pdf' : 'BSDataCatalogue.cat',
          row: 0,
          artifactId: sourceArtifactId,
          sourceRecordId: recordSourceId,
          identitySourceRecordId: identityFor(recordSourceId),
          recordChecksum,
          section: fact.section,
          rulesContextKinds: contextKinds,
          ...(officialSourceRecordIds?.length ? { officialSourceRecordIds } : {}),
        })
        newWarscrolls.push({
          id: warscrollId,
          regimentOfRenown: true,
          regimentOfRenownMemberIds: Array.from(new Set(memberRecords.map(record => record.id))),
          name: official.name,
          // The carrier is the member's faction, like a Wahapedia regiment's collection page;
          // generation never lets a regiment's carrier offer it or feed its contexts.
          factionId: memberRecords[0].factionId,
          sourceId: '',
          legendHtml: '',
          regimentOptions: '',
          notesHtml: official.notes.join('; '),
          descriptionHtml: '',
          role: '',
          virtual: false,
          noReinforced: null,
          link: sourceUrl,
          move: '',
          save: '',
          control: '',
          health: '',
          ward: '',
          unitSize: '',
          cost: String(official.points),
          meta: meta(
            fact.sourceRecordId,
            fact.factChecksum,
            uniqueSortedIds([official.sourceRecordId, ...source.officialSourceRecordIds])
          ),
        })
        fact.abilities.forEach(ability => {
          const points = abilityPoints(ability)
          newAbilities.push({
            warscrollId,
            line: String(ability.line),
            name: ability.name,
            descriptionHtml: abilityDescription(ability),
            legendHtml: '',
            abilityType: abilityTypeLabel[ability.kind],
            isReaction: /\breaction\s*:/i.test(ability.timing),
            conditionHtml: abilityCondition(ability),
            keywordsHtml: ability.keywords.join(', '),
            abilityPhase: '',
            pointsType: points.pointsType,
            points: points.points,
            meta: meta(ability.sourceRecordId, ability.recordChecksum),
          })
        })
        inclusionFactionIds.forEach(factionId => {
          const value = { warscrollId, factionId, inclusion: official.factChecksum }
          newAvailability.push({
            warscrollId,
            factionId,
            meta: meta(
              sourceRecordId(
                publisher,
                `${source.artifact.checksum}:${fact.section}:availability:${factionId}`
              ),
              checksum(value),
              [official.sourceRecordId]
            ),
          })
        })
      })
  })

  return {
    dataset: {
      ...dataset,
      warscrolls: [...dataset.warscrolls, ...newWarscrolls],
      warscrollAbilities: [...dataset.warscrollAbilities, ...newAbilities],
      regimentOfRenownFactions: [...dataset.regimentOfRenownFactions, ...newAvailability],
    },
    reconciliation: {
      ...reconciliation,
      discrepancies: discrepancies.sort(
        (left, right) => left.url.localeCompare(right.url) || left.field.localeCompare(right.field)
      ),
    },
  }
}

const uniqueSortedIds = (values: SourceRecordId[]): SourceRecordId[] =>
  Array.from(new Set(values)).sort((left, right) => left.localeCompare(right))
