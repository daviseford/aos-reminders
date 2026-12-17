import type { CorpusFactionVariant, CorpusVariantAbility } from './factionVariants'
import type { CorpusProfileOnlyWarscroll } from '../data/gamesWorkshop/profileOnlyMerge'
import type { CorpusOfficialWarscrollPage } from '../data/gamesWorkshop/officialWarscrollMerge'
import type { CorpusOfficialUniversalCardSource } from '../data/gamesWorkshop/universalCardsMerge'
import { createHash } from 'node:crypto'
import type { ArtifactManifestEntry, WahapediaRulesPageReview } from '../data'
import {
  normalizeWahapediaAbility,
  normalizeWahapediaWeapon,
  WAHAPEDIA_ATTRIBUTION,
  type WahapediaDataset,
  type WahapediaDecodeResult,
  type WahapediaDiagnostic,
  type WahapediaFactionAbilityRecord,
  type WahapediaGeneralRuleAbilityRecord,
  type WahapediaGeneralRuleGroupRecord,
  type WahapediaRecordMeta,
  type WahapediaSourceRecord,
  type WahapediaWarscrollAbilityRecord,
  type WahapediaWarscrollRecord,
} from '../data/wahapedia'
import {
  AOS4_CATALOG_SCHEMA_VERSION,
  artifactId,
  sourceRecordId as domainSourceRecordId,
  type Ability,
  type AbilityCost,
  type AbilityKind,
  type AbilityTiming,
  type Aos4Catalog,
  type BattleProfile,
  type CanonicalId,
  type ContentEntity,
  type ContentGroup,
  type ContentRelationship,
  type EntityKind,
  type Faction,
  type Publication,
  type RulesContext,
  type RulesContextId,
  type SourceArtifact,
  type SourceRecord,
  type SourceRecordId,
  type SourceReference,
  type Warscroll,
  type Weapon,
  type WeaponKeyword,
} from '../domain'
import { normalizeSourceText } from '../normalize'
import type { IdentityAlias, IdentityRegistry, IdentityRegistryEntry } from './identityRegistry'
import type { SourceDisposition } from './integrity'

export const AOS4_CORPUS_REVIEW_SCHEMA_VERSION = 1 as const

/** Override key: a reviewed faction variant's overrides apply to that variant's records only. */
export const overrideKey = (sourceRecordId: SourceRecordId, variantFactionId?: string): string =>
  variantFactionId ? `${sourceRecordId}|variant:${variantFactionId}` : sourceRecordId

export interface CorpusDiagnosticPolicy {
  code: string
  reason: string
  file?: string
  row?: number
  sourceRecordId?: SourceRecordId
  officialSourceRecordIds?: SourceRecordId[]
}

export interface CorpusIgnoredSourceRecord {
  sourceRecordId: SourceRecordId
  reason: string
}

export interface CorpusTimingOverride {
  /** A reviewed faction variant this override is scoped to (`factionVariants`); absent = the original record. */
  variantFactionId?: string
  sourceRecordId: SourceRecordId
  abilityKind: AbilityKind
  timings: AbilityTiming[]
  reason: string
  officialSourceRecordIds: SourceRecordId[]
}

/**
 * A reviewed official correction to an ability the secondary source still prints in its earlier
 * form. `text` replaces the declare/effect wording, `name` replaces the display name (identity is
 * unaffected: names are display text), and `cost` replaces the casting, chanting, or
 * command-point cost — `null` removes it, as an erratum that strikes a command-point cost does.
 * At least one of the three must be present.
 */
export interface CorpusAbilityTextOverride {
  /** A reviewed faction variant this override is scoped to (`factionVariants`); absent = the original record. */
  variantFactionId?: string
  sourceRecordId: SourceRecordId
  text?: Ability['text']
  name?: string
  cost?: AbilityCost | null
  reason: string
  officialSourceRecordIds: SourceRecordId[]
}

export interface CorpusOfficialSourceRecord {
  id: SourceRecordId
  /** The PDF page; absent on a Warhammer Community article card, which `section` locates instead. */
  page?: number
  recordChecksum: string
  section?: string
}

export interface CorpusOfficialDocument {
  artifact: ArtifactManifestEntry
  title: string
  documentKind?: 'reference' | 'battle-profiles' | 'battle-profile-supplement'
  /**
   * The PDF sets keywords in small-caps glyphs pdf.js cannot map to characters, so its page text is
   * read with those glyphs recovered by name (December 2026). Per document, because the reviewed page
   * checksums of earlier PDFs record the unrecovered text.
   */
  resolveNamedGlyphs?: boolean
  rulesContextIds: RulesContextId[]
  faction?: string
  version?: string
  publicationDate?: string
  effectiveDate?: string
  sourceRecords: CorpusOfficialSourceRecord[]
}

/**
 * A reviewed boundary for a `past-season` rules context (#2042). The Wahapedia decoder files every
 * lapsed-season record under one `historical` kind — the General's Handbook 2024-25 page beside
 * that of 2025-26 and the Scourge of Ghyran faction content — so the season a record belongs to
 * is not in the record itself. This names it by source: a historical-kind Wahapedia record joins
 * the past season only when its artifact URL starts with one of these reviewed prefixes. Every
 * such record keeps the historical context too; the past season is added, never moved, so saved
 * armies that resolve the content through the historical overlay keep resolving it.
 */
export interface CorpusPastSeasonContext {
  rulesContextId: RulesContextId
  historicalSourceUrlPrefixes: string[]
  reason: string
}

export interface CorpusContextOverride {
  sourceRecordId: SourceRecordId
  rulesContextIds: RulesContextId[]
  reason: string
  officialSourceRecordIds?: SourceRecordId[]
}

/**
 * A reviewed Legends identity for a Wahapedia export warscroll whose CSV row no longer carries the
 * Legends source or note that identifies it, while the newest official Battle Profiles still
 * lists the unit under Warhammer Legends. Official precedence keeps the unit in the Legends
 * context and lets its faction-page datasheet match the official Legends fact.
 */
export interface CorpusLegendsWarscrollOverride {
  /** Wahapedia `Warscrolls.csv` id of the export record. */
  warscrollId: string
  /** Exact export name, so a reused id fails closed instead of silently retargeting. */
  name: string
  reason: string
  officialSourceRecordIds: SourceRecordId[]
}

export interface CorpusWeaponProfileOverride {
  sourceRecordId: SourceRecordId
  profile: Partial<Pick<Weapon['profile'], 'rangeInches' | 'attacks' | 'hit' | 'wound' | 'rend' | 'damage'>>
  /**
   * Weapon abilities an erratum adds that the secondary source does not print yet, exactly as the
   * official page prints them (e.g. `Crit (Auto-wound)`). A source that catches up fails closed.
   */
  addAbilityLabels?: string[]
  reason: string
  officialSourceRecordIds: SourceRecordId[]
}

/**
 * A reviewed warscroll keyword correction. `remove` drops a keyword an erratum deletes; `add`
 * restores one an erratum adds that the secondary source does not print yet. Either way a
 * republished source that catches up fails closed, and the entry retires.
 */
export interface CorpusWarscrollKeywordOverride {
  /** A reviewed faction variant this override is scoped to (`factionVariants`); absent = the original record. */
  variantFactionId?: string
  sourceRecordId: SourceRecordId
  remove?: string[]
  add?: string[]
  reason: string
  officialSourceRecordIds: SourceRecordId[]
}

/**
 * A reviewed ability keyword correction where the secondary source and the cited official record
 * disagree. `add` restores a keyword the official record prints and the source omits, such as a
 * `KEYWORDS` strip the page shortened; each must be absent from the normalized source keywords.
 * `remove` drops a keyword the official record no longer prints, such as one an erratum's rewrite
 * of the whole ability leaves out; each must be present in the normalized source keywords. Either
 * way a republished page that catches up fails closed, and the entry retires.
 */
export interface CorpusAbilityKeywordOverride {
  sourceRecordId: SourceRecordId
  add?: string[]
  remove?: string[]
  reason: string
  officialSourceRecordIds: SourceRecordId[]
}

export interface CorpusCommunityWarscrollUnit {
  /** The official unit name; it must match exactly one effective official unit fact. */
  name: string
  /** The catalogue section the extractor derives, e.g. `unit:tyrant-on-glutthorn`. */
  section: string
  /** The pinned checksum of the extracted warscroll fact. */
  recordChecksum: string
  /**
   * The accepted Wahapedia datasheet record this community warscroll replaces (issue #1850).
   *
   * A battletome rewrite covers a unit Wahapedia already carries with the previous book's text.
   * The community record then adopts the replaced datasheet's identity — so the canonical
   * warscroll and battle-profile IDs that saved armies and share links reference are unchanged —
   * and the replaced datasheet's records (warscroll, abilities, weapons, keywords, bases) are
   * dispositioned superseded rather than left to serve last-book rules beside the rewrite. The
   * merge fails closed when the pin no longer matches an accepted datasheet of the same official
   * name — unless the review explicitly records a rename through `renamesFrom`.
   */
  replacesSourceRecordId?: SourceRecordId
  /**
   * The stale name of the pinned Wahapedia datasheet when an official publication renamed the
   * unit (issue #1880: the July 2026 battletome renamed "Ogor Gluttons" to "Gluttons"). The merge
   * still fails closed unless this matches the replaced datasheet's name exactly; the merged
   * warscroll keeps the official name and adopts the replaced record's identity.
   */
  renamesFrom?: string
  /**
   * Anchor on an effective official roster-option fact of type `Faction Terrain` instead of a
   * unit fact (issue #1880). Faction terrain has no battle-profile unit row: the official Battle
   * Profiles document establishes the terrain as a roster option, which is the official
   * publication the fallback tier requires. The roster-option fact supplies name, faction,
   * points, and notes; the community transcription supplies everything else.
   */
  anchor?: 'faction-terrain'
  /**
   * `seasonal` anchors the warscroll on an official General's Handbook 2026-27 unit fact and
   * offers it in the seasonal context only, like the Wahapedia Scourge of Aqshy datasheets (#1757).
   * `legends` anchors it on an official Warhammer Legends unit fact (faction `Warhammer Legends`)
   * and offers it in the Legends context only, by the source's reviewed `faction` (#1757).
   */
  context?: 'seasonal' | 'legends'
  /**
   * The official unit name when the catalogue spells the unit differently (BSData's "Vulkyn
   * Flameseekers (Scourge of Aqshy)" is the official "Scourge of Aqshy Vulkyn Flameseekers"). On a
   * standard unit it names a second official row the same catalogue entry covers, such as `Terradon
   * Riders (2 models)` (#2126).
   */
  officialName?: string
}

export interface CorpusCommunityFactionOption {
  /** The option name exactly as the BSData catalogue spells it; the official spelling wins. */
  name: string
  optionType:
    | 'battle-formation'
    | 'heroic-trait'
    | 'artefact-of-power'
    | 'spell-lore'
    | 'prayer-lore'
    | 'realm-shaking-rampage'
    | 'mark-of-vulcatrix'
    | 'battle-trait'
  /** The BSData selection-entry group (or, for lores and battle traits, the container) name. */
  groupName: string
  /** The catalogue section the extractor derives, e.g. `option:hunger-filled-tribe`. */
  section: string
  /** The pinned checksum of the extracted faction-option fact. */
  recordChecksum: string
  /**
   * The faction the option belongs to. Required for `battle-trait`, which no official
   * roster-option fact establishes; every other kind derives its faction from the official fact.
   */
  faction?: string
  /**
   * The exact faction-page ability-type record the merged abilities attach to. Required whenever
   * the faction carries several same-named types (e.g. the faction's `Battle Traits` beside an
   * Army of Renown's); the merge fails closed on an ambiguous name either way.
   */
  typeSourceRecordId?: SourceRecordId
  /**
   * The option's group has no faction-page ability-type record because its faction has no
   * secondary faction page (#1757); the merge creates the group, anchored on the official facts.
   */
  createsType?: true
  /** The one BSData group id to read when the catalogue repeats the group name (#1757). */
  groupId?: string
  /**
   * `seasonal` anchors the option on an official General's Handbook 2026-27 roster-option fact and
   * offers it in the seasonal context only, like the Wahapedia Scourge of Aqshy sections (#1757).
   */
  context?: 'seasonal'
  /**
   * A shared-catalogue lore that belongs to this Army of Renown, transcribed by another reviewed
   * source of the same faction (#2087). The lore joins that army under the neutral application
   * heading for its kind; the catalogue's own lore title only locates the container.
   */
  armyOfRenown?: string
  /** The official roster-option name when the catalogue names the option differently (#2126). */
  officialName?: string
  /**
   * The group a higher-tier source already supplies, which this option joins (#2126). An ability the
   * group already carries keeps the higher-tier record; a lore whose copy prints different rules fails.
   */
  joinsSourceRecordId?: SourceRecordId
}

/**
 * A Regiment of Renown whose rules text a community catalogue supplies (issue #1999: Krong the
 * Club, from BSData's `Regiments of Renown.cat`). The official battle-profile row of the same name
 * supplies its name, points, inclusion factions, and members; the merged record still needs its
 * own reviewed `regimentsOfRenown` classification entry, exactly like a Wahapedia datasheet.
 */
export interface CorpusCommunityRegimentOfRenown {
  /** The regiment name without BSData's `Regiment of Renown: ` entry prefix. */
  name: string
  /** The catalogue section the extractor derives, e.g. `regiment:krong-the-club`. */
  section: string
  /** The pinned checksum of the extracted regiment fact (abilities and member links). */
  recordChecksum: string
}

/**
 * A reviewed community warscroll source.
 *
 * The source hierarchy is: official Games Workshop publications (authoritative), then Wahapedia
 * and BSData as co-equal preferred secondaries whose rules text is accepted as fact (owner
 * decision 2026-08-18, issue #1757). Neither secondary overrides an official fact or supplies
 * battle-profile values officialdom already provides; where the two disagree and no official
 * publication settles it, the reviewer records the decision and preserves the competing fact.
 *
 * The `policyTier` / `status` literals below are the superseded three-tier vocabulary, still
 * required by the validation in this module so accepted review inputs keep verifying. Flattening
 * them is follow-up work; the wording no longer describes a live verification obligation.
 */
export interface CorpusCommunityWarscrollSource {
  artifact: ArtifactManifestEntry
  title: string
  repository: string
  branch: string
  commit: string
  policyTier: 'community-fallback'
  status: 'provisional-pending-official-verification'
  authorizedBy: string
  authorizedAt: string
  reason: string
  verificationCondition: string
  /** Official page source records establishing the content (fallback condition (a)). */
  officialSourceRecordIds: SourceRecordId[]
  units: CorpusCommunityWarscrollUnit[]
  /**
   * The faction whose official facts anchor this source, where same-name official rows exist for
   * several factions (Khazalite Holds re-publishes Fyreslayers units, #1757).
   */
  faction?: string
  /**
   * The Army of Renown this catalogue transcribes for a faction with no secondary faction page
   * (#1757); its options become the army's root subgroups. A reviewed `armiesOfRenown` entry must
   * still classify the created root.
   */
  armyOfRenown?: string
  /** Faction roster options (battle formations, traits, artefacts) supplied by this source. */
  factionOptions?: CorpusCommunityFactionOption[]
  /** Regiments of Renown whose rules text this source supplies (issue #1999). */
  regimentsOfRenown?: CorpusCommunityRegimentOfRenown[]
}

/**
 * Wahapedia files some content behind a faction row that is not an army. Manifestations are the
 * live case: `Endless Spells` is a container for lores and warscrolls any army may take. Reviewing
 * such a container as universal offers its content groups and warscrolls to every approved faction
 * instead of to the container alone.
 */
export interface CorpusUniversalFactionContent {
  factionId: string
  reason: string
}

/**
 * Content one faction's page carries that an official publication also gives another faction
 * unchanged (#1757). For a reviewed Regiment of Renown it adds an inclusion faction: Battle Profiles - Khazalite Holds lists the Fyreslayers `Magmic Invocations`
 * manifestation lore, and BSData links both factions to the same lore. The named record (a lore
 * group or a warscroll datasheet) keeps its single identity and gains an offer from `factionId`;
 * nothing is copied, so the owner faction's armies are unchanged.
 */
export interface CorpusSharedFactionContent {
  sourceRecordId: SourceRecordId
  /** Dataset id of the additional offering faction. */
  factionId: string
  officialSourceRecordIds: SourceRecordId[]
  reason: string
}

/**
 * A reviewed Army of Renown classification.
 *
 * The official Armies of Renown document defines the semantic: picking one replaces the faction's
 * rules ("use the faction rules on these pages instead of the [faction] rules"). Each entry names
 * the faction-page ability-type group that is the army's root; generation types that root
 * `army-of-renown`, rewires its subgroups behind it, and emits `excludes` edges applying the
 * replacement to the faction's regular content groups.
 *
 * Every entry must target a group the source page itself classifies as an Army of Renown (the
 * decoded record's `armyOfRenown` marker), and every source-classified group must have a reviewed
 * entry — generation fails closed in both directions, so a new Army of Renown appearing on a
 * faction page can never silently decode as a generic content group again (issue #1844).
 */
export interface CorpusArmyOfRenown {
  /** Source record of the faction-page ability-type group that is the Army of Renown root. */
  sourceRecordId: SourceRecordId
  reason: string
  officialSourceRecordIds: SourceRecordId[]
  /**
   * Evidence basis for the classification. `official` (the default) requires at least one cited
   * official source record naming the army. `secondary-provisional` classifies on the accepted
   * secondary transcription's own explicit marking under the three-tier source policy
   * (owner ruling 2026-08-01, daviseford/aos-reminders#1812, extended for #1844): battletome and
   * White Dwarf Armies of Renown whose official naming is not in any free accepted document.
   * Cited official records remain corroborating evidence; the entry is verified or upgraded when
   * an official document naming the army is accepted.
   */
  evidenceTier?: 'official' | 'secondary-provisional'
  /**
   * Source records of another faction's warscrolls the army's roster admits (Throngankor Alliance
   * fields Kharadron Overlords units, #2087). Selecting the root offers each one; a pin no
   * generated warscroll carries fails closed.
   */
  offersWarscrolls?: SourceRecordId[]
}

/**
 * A reviewed Regiment of Renown classification (issue #1858).
 *
 * A Regiment of Renown is a purchasable bundle: an army from any faction its INCLUSION block
 * names may buy the whole regiment, gaining its member units and its regiment abilities. Each
 * entry names the kept collection datasheet record that is the regiment's source; generation
 * types that record `regiment-of-renown`, offers it from exactly its inclusion factions, and
 * links its member warscrolls.
 *
 * Every entry must target a datasheet the source pages themselves classify as a Regiment of
 * Renown (the decoded record's `regimentOfRenown` marker), and every source-classified datasheet
 * must have a reviewed entry — generation fails closed in both directions, so a new regiment
 * appearing on the collection pages can never silently decode as a generic content group.
 */
export interface CorpusRegimentOfRenown {
  /** Source record of the kept collection datasheet that is the regiment's source. */
  sourceRecordId: SourceRecordId
  reason: string
  officialSourceRecordIds: SourceRecordId[]
  /**
   * Evidence basis for the classification, with the same semantics as
   * {@link CorpusArmyOfRenown.evidenceTier}: `official` (the default) requires at least one cited
   * official source record naming the regiment; `secondary-provisional` classifies on the
   * accepted secondary transcription's own explicit marking (the one live case is Heroes of The
   * Jade Abbey, a Legends regiment absent from the current official Battle Profiles).
   */
  evidenceTier?: 'official' | 'secondary-provisional'
  /**
   * The name the official battle-profile row uses when it differs from the datasheet's name
   * (Wahapedia's `Big Drogg Fort-Kicka` is the official `Big Drogg Fort-kicker`; `Scions of the
   * Necropolis` is officially `The Scions of the Necropolis`). Used to disposition the official
   * regiment-of-renown profile rows as applied to runtime.
   */
  officialProfileName?: string
  /**
   * Why this copy is kept over the majority of the regiment's republished collection copies.
   * Present only when the pinned copies disagree and the majority is stale against the cited
   * official text (Big Drogg Fort-Kicka and three other Sons of Behemat regiments, whose September
   * 2026 rewrite only the newer pinned pages carry, #1999). Requires the official tier; the dedupe
   * fails closed once the choice names the majority variant or no conflicting copy remains.
   */
  variantReason?: string
  /**
   * Reviewed bindings for ORGANISATION members the kept copy prints as plain text, to the member
   * datasheet's collection anchor (Stumblefoot Gargant's Mancrusher Gargant after Wahapedia
   * unlinked the DELETED regiment, #1757). Generation fails closed when the anchor is not a kept
   * datasheet or the member is no longer plain text.
   */
  memberAnchors?: Array<{ name: string; url: string }>
  /**
   * Inclusion factions the kept copy no longer prints that the corpus keeps offering (Gotrek
   * Gurnisson's Fyreslayers offer, confined by a reviewed context override to the 2025-26 past
   * season, after Wahapedia dropped Fyreslayers in the 2026-11-22 export, #1757). Generation fails
   * closed once the copy prints the name again or the regiment no longer exists.
   */
  retainedInclusions?: Array<{ name: string; reason: string }>
}

/**
 * A reviewed official Spearhead pack (an `officialDocuments` artifact) whose armies generation reads
 * from the PDF itself. Each army's extracted content is pinned by checksum and every unplaced text
 * fragment needs a reviewed disposition, so a re-upload or reader change fails closed until review.
 */
export interface CorpusOfficialSpearheadSource {
  artifactChecksum: string
  title: string
  faction: { id: string; name: string }
  reason: string
  armies: Array<{ printedName: string; name: string; checksum: string }>
  unplacedFragments: Array<{ page: number; text: string; reason: string }>
}

export interface CorpusFactionRulesAvailability {
  /** Dataset id of the faction (e.g. `GW-KHZ`). */
  factionId: string
  /** Short player-facing labels of the unavailable rules, in display order. */
  unavailableRules: string[]
  reason: string
}

/**
 * Faction options an official pack prints whose only previous source was a community catalogue
 * (#1757). The review transcribes each card; generation requires every field to appear in the cited
 * page's extracted text, then merges them exactly like a community option source.
 */
export interface CorpusOfficialFactionOptionSource {
  artifactChecksum: string
  /** The cited PDF page, or the `card:` section of a Warhammer Community article. */
  page: number | string
  faction: string
  /** Official roster-option or faction records that establish the options (the battle-profile row). */
  officialSourceRecordIds: SourceRecordId[]
  options: Array<{
    name: string
    optionType:
      | 'prayer-lore'
      | 'spell-lore'
      | 'mark-of-vulcatrix'
      | 'heroic-trait'
      | 'artefact-of-power'
      | 'battle-tactics-card'
    groupName: string
    section: string
    createsType?: boolean
    context?: 'seasonal'
    abilities: Array<{
      name: string
      timing: string
      declare?: string
      effect: string
      keywords: string[]
      costValue?: number
    }>
  }>
  reason: string
}

export interface CorpusOfficialRegimentOfRenownSource {
  /** The official Rules of Renown document, by artifact checksum. */
  artifactChecksum: string
  /** Faction whose warscrolls the members are. */
  faction: string
  /** Printed regiment name to its 1-based page. */
  pages: Record<string, number>
  reason: string
}

export interface CorpusReview {
  schemaVersion: typeof AOS4_CORPUS_REVIEW_SCHEMA_VERSION
  revision: string
  generatedAt: string
  rulesContext: {
    id: RulesContext['id']
    name: string
    mode: RulesContext['mode']
    status: RulesContext['status']
    battlepack?: string
    season?: string
    validFrom?: string
    validTo?: string
  }
  additionalRulesContexts?: Array<{
    id: RulesContext['id']
    name: string
    mode: RulesContext['mode']
    status: RulesContext['status']
    battlepack?: string
    season?: string
    validFrom?: string
    validTo?: string
  }>
  approvedFactionIds: string[]
  universalFactionContent?: CorpusUniversalFactionContent[]
  sharedFactionContent?: CorpusSharedFactionContent[]
  /** Reviewed faction variants and the official-only rules they add (#1757); see factionVariants.ts. */
  factionVariants?: CorpusFactionVariant[]
  variantAbilities?: CorpusVariantAbility[]
  armiesOfRenown?: CorpusArmyOfRenown[]
  regimentsOfRenown?: CorpusRegimentOfRenown[]
  decoderDiagnosticPolicies: CorpusDiagnosticPolicy[]
  normalizationDiagnosticPolicies: CorpusDiagnosticPolicy[]
  ignoredSourceRecords: CorpusIgnoredSourceRecord[]
  timingOverrides: CorpusTimingOverride[]
  officialDocuments: CorpusOfficialDocument[]
  /** Official Spearhead packs read directly into Spearhead content (no secondary carries them). */
  officialSpearheadSources?: CorpusOfficialSpearheadSource[]
  currentWahapediaHtml?: {
    expectedArtifacts: number
    expectedFactionArtifacts?: number
    expectedCollectionArtifacts?: number
    expectedWarscrolls?: number
    expectedFactionRootWarscrolls?: number
    expectedFactionGroups?: number
    expectedFactionAbilities?: number
    expectedRulesArtifacts?: number
    expectedRulesGroups?: number
    expectedRulesAbilities?: number
    expectedWarnings?: number
    /**
     * Reviewed cross-faction adoptions: datasheets a collection page carries whose keyword line
     * names another faction, but whose roster home an official publication establishes (e.g.
     * Lorai, Child of the Abyss on the Stormcast Eternals collection). Each entry must match
     * exactly one non-native datasheet on its page; a stale entry fails generation.
     */
    adoptedWarscrolls?: Array<{
      url: string
      name: string
      reason: string
      officialSourceRecordIds: SourceRecordId[]
      /**
       * `regiment-of-renown`: the datasheet is fielded only through a Regiment of Renown's
       * ORGANISATION block, so no faction offers it directly (the Outlaw Cogfort datasheets the
       * inclusion-faction collections carry, #2030). Unset entries keep normal direct
       * availability.
       */
      availability?: 'regiment-of-renown'
    }>
    rulesPages?: WahapediaRulesPageReview[]
    /**
     * Faction pages Wahapedia publishes before its CSV exports list the faction (Khazalite Holds,
     * 2026-11-19, #1757): each binds to the reviewed dataset faction id the corpus already uses.
     */
    factionsWithoutExport?: Array<{ name: string; factionId: string; reason: string }>
    /**
     * Current-export faction-ability rows kept although their faction page replaces the export: the
     * page no longer prints them but the official Battle Profiles still list them (Seraphon Reptilian
     * Cunning and Beastmaster, owner decision 2026-12-11, #1757). Each joins one group of the page.
     */
    retainedExportFactionAbilities?: Array<{
      sourceRecordId: string
      pageUrl: string
      groupExternalId: string
      officialSourceRecordIds: string[]
      reason: string
    }>
    reconciliation?: {
      checksum: string
      expectedPages: number
      expectedMatchedOfficialUnitFacts: number
      expectedUnmatchedOfficialUnitFacts: number
      expectedDiscrepancies: number
    }
    reviewedAt: string
  }
  supersededSourceRecords?: {
    expectedCount: number
    checksum: string
    reason: string
  }
  defaultRulesContextId?: RulesContextId
  communityWarscrollSources?: CorpusCommunityWarscrollSource[]
  /** Reviewed official units shipped from their battle-profile row alone (#1757); see profileOnlyMerge.ts. */
  profileOnlyWarscrolls?: CorpusProfileOnlyWarscroll[]
  /** Official full-page warscrolls read from a reviewed pack page (#1757); see officialWarscrollMerge.ts. */
  officialWarscrollPages?: CorpusOfficialWarscrollPage[]
  /** Official universal manifestation cards and artefacts that replace the universal container's records (#1757); see universalCardsMerge.ts. */
  officialUniversalCardSources?: CorpusOfficialUniversalCardSource[]
  /** Official Rules of Renown pages that supply Regiment of Renown rules (#1757). */
  officialRegimentOfRenownSources?: CorpusOfficialRegimentOfRenownSource[]
  /** Official faction packs transcribed by review and verified against the page text (#1757). */
  officialFactionOptionSources?: CorpusOfficialFactionOptionSource[]
  /** Reviewed notice of faction rules no accepted source carries (#1757), shown to players. */
  factionRulesAvailability?: CorpusFactionRulesAvailability[]
  abilityTextOverrides?: CorpusAbilityTextOverride[]
  contextOverrides?: CorpusContextOverride[]
  pastSeasonContexts?: CorpusPastSeasonContext[]
  legendsWarscrollOverrides?: CorpusLegendsWarscrollOverride[]
  weaponProfileOverrides?: CorpusWeaponProfileOverride[]
  warscrollKeywordOverrides?: CorpusWarscrollKeywordOverride[]
  abilityKeywordOverrides?: CorpusAbilityKeywordOverride[]
}

export type CorpusGenerationDiagnosticCode =
  | 'faction-approval-mismatch'
  | 'identity-not-found'
  | 'identity-retired'
  | 'invalid-review'
  | 'missing-official-source-record'
  | 'regiment-of-renown-member-dangling'
  | 'regiment-of-renown-member-missing'
  | 'unclassified-army-of-renown'
  | 'unclassified-regiment-of-renown'
  | 'unreviewed-normalization-diagnostic'
  | 'unreviewed-source-diagnostic'

export interface CorpusGenerationDiagnostic {
  code: CorpusGenerationDiagnosticCode
  severity: 'warning' | 'error'
  subject: string
  message: string
}

export interface CorpusGenerationSummary {
  schemaVersion: 1
  status: 'strict-pass' | 'blocked'
  revision: string
  attribution: typeof WAHAPEDIA_ATTRIBUTION
  factions: number
  publications: number
  warscrolls: number
  battleProfiles: number
  abilities: number
  weapons: number
  contentGroups: number
  relationships: number
  sourceArtifacts: number
  sourceRecords: number
  ignoredSourceRecords: number
}

export interface CorpusGenerationResult {
  catalog: Aos4Catalog
  diagnostics: CorpusGenerationDiagnostic[]
  dispositions: SourceDisposition[]
  supersededSourceRecords: {
    count: number
    checksum: string
    reason: string
  }
  summary: CorpusGenerationSummary
}

type AbilityRecord =
  WahapediaWarscrollAbilityRecord | WahapediaFactionAbilityRecord | WahapediaGeneralRuleAbilityRecord

interface IdentityDefinition {
  kind: EntityKind
  name: string
  alias: IdentityAlias
}

const compare = (left: string, right: string): number => left.localeCompare(right)
const uniqueSorted = <T extends string>(values: Iterable<T>): T[] => Array.from(new Set(values)).sort(compare)

const uuidFromIdentity = (kind: EntityKind, alias: IdentityAlias): string => {
  const bytes = createHash('sha256')
    .update(`aos-reminders:aos4:corpus:v1:${kind}:${alias.publisher}:${alias.externalId}`, 'utf8')
    .digest()
    .subarray(0, 16)
  bytes[6] = (bytes[6] & 0x0f) | 0x50
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = bytes.toString('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

const canonicalIdForDefinition = (definition: IdentityDefinition): CanonicalId =>
  `${definition.kind}:${uuidFromIdentity(definition.kind, definition.alias)}` as CanonicalId

const RECORD_ALIAS_PREFIXES: Array<{ prefix: string; publisher: IdentityAlias['publisher'] }> = [
  { prefix: 'source-record:wahapedia:', publisher: 'wahapedia' },
  // BSData community records use the generic `other` publisher: the alias namespace is the
  // record ID itself, which already carries the bsdata provider and artifact checksum.
  { prefix: 'source-record:bsdata:', publisher: 'other' },
  // Official Spearhead records alias on the pack section, without the artifact checksum.
  { prefix: 'source-record:games-workshop:', publisher: 'games-workshop' },
]

const recordAliasEntry = (
  meta: WahapediaRecordMeta
): { prefix: string; publisher: IdentityAlias['publisher'] } => {
  const identitySourceRecordId = meta.identitySourceRecordId ?? meta.sourceRecordId
  const entry = RECORD_ALIAS_PREFIXES.find(candidate => identitySourceRecordId.startsWith(candidate.prefix))
  if (!entry) {
    throw new Error(`Unexpected source record ID for identity aliasing: ${identitySourceRecordId}`)
  }
  return entry
}

const recordAlias = (meta: WahapediaRecordMeta): string => {
  const identitySourceRecordId = meta.identitySourceRecordId ?? meta.sourceRecordId
  const entry = recordAliasEntry(meta)
  return decodeURIComponent(identitySourceRecordId.slice(entry.prefix.length))
}

const recordPublisher = (meta: WahapediaRecordMeta): IdentityAlias['publisher'] =>
  recordAliasEntry(meta).publisher

/**
 * A page ability or weapon borrows its export row's identity by name, but Wahapedia re-numbers the
 * lines inside a row (corpus 2026-10-20: Gatebreaker `:4` became `:2`), so the borrowed line alias
 * can be one a retired rule still owns. A retired entry keeps its export alias so its canonical ID
 * stays registered (2026-09-25 precedent) and never lends it: the page record keeps its own alias.
 */
const withoutRetiredIdentityBorrows = (
  dataset: WahapediaDataset,
  registry: IdentityRegistry
): WahapediaDataset => {
  const retired = new Set(
    registry.entries
      .filter(entry => entry.retired)
      .flatMap(entry => entry.aliases.map(alias => `${entry.kind}:${alias.publisher}:${alias.externalId}`))
  )
  const own = <TRecord extends { meta: WahapediaRecordMeta }>(
    kind: EntityKind,
    records: TRecord[]
  ): TRecord[] =>
    records.map(record => {
      if (!record.meta.identitySourceRecordId) return record
      if (!retired.has(`${kind}:${recordPublisher(record.meta)}:${recordAlias(record.meta)}`)) return record
      const meta = { ...record.meta }
      delete meta.identitySourceRecordId
      return { ...record, meta }
    })
  return {
    ...dataset,
    warscrollAbilities: own('ability', dataset.warscrollAbilities),
    warscrollWeapons: own('weapon', dataset.warscrollWeapons),
  }
}

const battleProfileAlias = (record: WahapediaWarscrollRecord): string =>
  `${recordAlias(record.meta)}:battle-profile`

const choiceGroupAlias = (record: AbilityRecord): string => `choice:${recordAlias(record.meta)}`

const hasWarscrollCharacteristics = (record: WahapediaWarscrollRecord): boolean =>
  [record.move, record.save, record.control, record.health].every(value => value.trim())

const integerValue = (value: string): number | undefined => {
  const normalized = value.replace(/\s+/g, '')
  if (!/^\d+$/.test(normalized)) return undefined
  const parsed = Number.parseInt(normalized, 10)
  return Number.isSafeInteger(parsed) ? parsed : undefined
}

const isSpearheadWarscroll = (record: WahapediaWarscrollRecord): boolean =>
  record.meta.rulesContextKinds?.includes('spearhead') === true || /\bspearhead\s*:/i.test(record.notesHtml)

const contextLabel = (value: string): string =>
  value
    .normalize('NFKD')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/gi, ' ')
    .trim()
    .toLowerCase()

/**
 * Export warscroll ids the review pins to the Legends context. Every override must name a live
 * export record by id and name (ignoring case): a stale or mistyped entry fails generation rather than
 * silently guarding nothing.
 */
export const legendsWarscrollOverrideIds = (
  review: Pick<CorpusReview, 'legendsWarscrollOverrides'>,
  warscrolls: Pick<WahapediaWarscrollRecord, 'id' | 'name'>[]
): Set<string> => {
  const byId = new Map(warscrolls.map(record => [record.id, record.name]))
  const ids = new Set<string>()
  ;(review.legendsWarscrollOverrides ?? []).forEach(override => {
    const name = byId.get(override.warscrollId)
    // Case-insensitive: official naming normalization recases a name between pipeline stages
    // (`Grombrindal, The White Dwarf` / `the`), which is not a retarget.
    if (name === undefined || name.toLowerCase() !== override.name.toLowerCase()) {
      throw new Error(
        `Legends warscroll override ${override.warscrollId} (${override.name}) does not match a ` +
          `Wahapedia export warscroll${name === undefined ? '' : ` (export name: ${name})`}`
      )
    }
    if (ids.has(override.warscrollId)) {
      throw new Error(`Legends warscroll override ${override.warscrollId} is recorded more than once`)
    }
    ids.add(override.warscrollId)
  })
  return ids
}

const isLegendsWarscroll = (
  record: WahapediaWarscrollRecord,
  sourceById: Map<string, WahapediaSourceRecord>,
  generatedAt: string,
  overrideIds: ReadonlySet<string>
): boolean => {
  if (overrideIds.has(record.id)) return true
  if (record.meta.rulesContextKinds?.includes('legends')) return true
  const source = sourceById.get(record.sourceId)
  if (source && /\blegends?\b/i.test(source.name)) return true
  if (/\blegends?\s+warscroll\b/i.test(record.notesHtml)) return true
  const moveDate = record.notesHtml
    .replace(/<[^>]*>/g, ' ')
    .replace(/\u00a0/g, ' ')
    .match(/\bmove to Warhammer Legends on\s+([^.<]+)/i)?.[1]
  if (!moveDate) return false
  const effectiveAt = Date.parse(`${moveDate.trim()} UTC`)
  const snapshotAt = Date.parse(generatedAt)
  return !Number.isNaN(effectiveAt) && !Number.isNaN(snapshotAt) && effectiveAt <= snapshotAt
}

const isWarscrollRecord = (record: WahapediaWarscrollRecord): boolean =>
  // A reviewed profile-only unit (#1757) has an official battle profile but no characteristics.
  (hasWarscrollCharacteristics(record) || record.profileOnly === true) &&
  (!record.virtual || integerValue(record.unitSize) !== undefined)

const hasBattleProfile = (record: WahapediaWarscrollRecord): boolean => {
  const unitSize = integerValue(record.unitSize)
  const points = integerValue(record.cost)
  return (
    isWarscrollRecord(record) &&
    unitSize !== undefined &&
    unitSize > 0 &&
    (points !== undefined || isSpearheadWarscroll(record))
  )
}

const groupType = (value: string): string => {
  const normalized = value
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
  const aliases: Record<string, string> = {
    'artefacts-of-power': 'artefact-of-power',
    'battle-formations': 'battle-formation',
    'battle-traits': 'battle-trait',
    'heroic-traits': 'heroic-trait',
    'manifestation-lore': 'manifestation-lore',
    'prayer-lore': 'prayer-lore',
    'spell-lore': 'spell-lore',
    'realm-shaking-rampages': 'realm-shaking-rampage',
  }
  return aliases[normalized] ?? (normalized || 'other')
}

const isMandatoryType = (name: string): boolean => /^battle traits$/i.test(name.trim())

/**
 * The regular faction content an Army of Renown replaces. The official rule is total ("use the
 * faction rules on these pages instead of the [faction] rules"), so every regular rules-choice
 * group of the faction is excluded while an Army of Renown root is selected; universal
 * manifestation lores and general rules modules are army-agnostic and remain.
 */
const ARMY_OF_RENOWN_REPLACED_GROUP_TYPES = new Set([
  'battle-trait',
  'battle-formation',
  'heroic-trait',
  'artefact-of-power',
  'spell-lore',
  'prayer-lore',
  'monstrous-traits',
  'big-names',
  'realm-shaking-rampage',
])

const abilitiesByType = (
  dataset: WahapediaDataset,
  factionId: string,
  typeId: string
): WahapediaFactionAbilityRecord[] =>
  dataset.factionAbilities.filter(ability => ability.factionId === factionId && ability.typeId === typeId)

const identityDefinitions = (dataset: WahapediaDataset, review: CorpusReview): IdentityDefinition[] => {
  const definitions: IdentityDefinition[] = []
  const add = (kind: EntityKind, name: string, externalId: string, publisher: IdentityAlias['publisher']) =>
    definitions.push({ kind, name: name.trim(), alias: { publisher, externalId } })

  dataset.sources.forEach(record => add('publication', record.name, recordAlias(record.meta), 'wahapedia'))
  if (dataset.lastUpdate) {
    add(
      'publication',
      `Wahapedia AoS 4 export ${dataset.lastUpdate.raw}`,
      recordAlias(dataset.lastUpdate.meta),
      'wahapedia'
    )
  }
  review.officialDocuments.forEach(document =>
    add('publication', document.title, `official:${document.artifact.checksum}`, 'games-workshop')
  )
  ;(review.communityWarscrollSources ?? []).forEach(source =>
    add('publication', source.title, `community:${source.artifact.checksum}`, 'other')
  )
  dataset.factions.forEach(record =>
    add('faction', record.name, recordAlias(record.meta), recordPublisher(record.meta))
  )
  dataset.warscrolls.forEach(record => {
    add(
      isWarscrollRecord(record) ? 'warscroll' : 'content-group',
      record.name,
      recordAlias(record.meta),
      recordPublisher(record.meta)
    )
    if (hasBattleProfile(record)) {
      add(
        'battle-profile',
        `${record.name} battle profile`,
        battleProfileAlias(record),
        recordPublisher(record.meta)
      )
    }
  })
  dataset.warscrollAbilities.forEach(record =>
    add('ability', record.name, recordAlias(record.meta), recordPublisher(record.meta))
  )
  dataset.factionAbilities.forEach(record =>
    add('ability', record.name, recordAlias(record.meta), recordPublisher(record.meta))
  )
  ;(dataset.generalRulesPages ?? []).forEach(record =>
    add('content-group', record.title, recordAlias(record.meta), 'wahapedia')
  )
  ;(dataset.generalRuleGroups ?? []).forEach(record =>
    add('content-group', record.name, recordAlias(record.meta), 'wahapedia')
  )
  ;(dataset.generalRuleAbilities ?? []).forEach(record =>
    add('ability', record.name, recordAlias(record.meta), 'wahapedia')
  )
  dataset.warscrollWeapons.forEach(record =>
    add('weapon', record.name, recordAlias(record.meta), recordPublisher(record.meta))
  )
  dataset.factionAbilityTypes.forEach(record =>
    add('content-group', record.name, recordAlias(record.meta), recordPublisher(record.meta))
  )
  dataset.factionAbilitySubtypes.forEach(record =>
    add('content-group', record.name, recordAlias(record.meta), recordPublisher(record.meta))
  )
  dataset.factionAbilityTypes.forEach(type => {
    if (isMandatoryType(type.name)) return
    const subtypes = dataset.factionAbilitySubtypes.filter(
      subtype => subtype.factionId === type.factionId && subtype.typeId === type.id
    )
    const subtypeIds = new Set(subtypes.map(subtype => subtype.id))
    abilitiesByType(dataset, type.factionId, type.id)
      .filter(ability => !ability.subtypeId || !subtypeIds.has(ability.subtypeId))
      .forEach(ability => add('content-group', ability.name, choiceGroupAlias(ability), 'wahapedia'))
  })

  return Array.from(
    new Map(
      definitions.map(definition => [
        `${definition.kind}:${definition.alias.publisher}:${definition.alias.externalId}`,
        definition,
      ])
    ).values()
  ).sort(
    (left, right) =>
      left.kind.localeCompare(right.kind) ||
      left.alias.publisher.localeCompare(right.alias.publisher) ||
      left.alias.externalId.localeCompare(right.alias.externalId)
  )
}

export const createCorpusIdentityRegistry = (
  dataset: WahapediaDataset,
  review: CorpusReview
): IdentityRegistry => ({
  schemaVersion: 1,
  entries: identityDefinitions(dataset, review).map(definition => ({
    kind: definition.kind,
    canonicalId: canonicalIdForDefinition(definition),
    name: definition.name,
    aliases: [definition.alias],
  })),
})

const identityLookup = (
  registry: IdentityRegistry,
  diagnostics: CorpusGenerationDiagnostic[]
): ((
  kind: EntityKind,
  publisher: IdentityAlias['publisher'],
  externalId: string
) => CanonicalId | undefined) => {
  const byAlias = new Map<string, IdentityRegistryEntry>()
  registry.entries.forEach(entry =>
    entry.aliases.forEach(alias => byAlias.set(`${entry.kind}:${alias.publisher}:${alias.externalId}`, entry))
  )
  return (kind, publisher, externalId) => {
    const entry = byAlias.get(`${kind}:${publisher}:${externalId}`)
    if (entry?.retired) {
      diagnostics.push({
        code: 'identity-retired',
        severity: 'error',
        subject: `${kind}:${publisher}:${externalId}`,
        message: `The source alias belongs to retired ${entry.canonicalId} (${entry.name}), which never names current content`,
      })
      return undefined
    }
    if (!entry) {
      diagnostics.push({
        code: 'identity-not-found',
        severity: 'error',
        subject: `${kind}:${publisher}:${externalId}`,
        message: 'The reviewed identity registry does not contain this source alias',
      })
    }
    return entry?.canonicalId
  }
}

const allWahapediaMetas = (dataset: WahapediaDataset): WahapediaRecordMeta[] => [
  ...dataset.factions.map(record => record.meta),
  ...dataset.sources.map(record => record.meta),
  ...dataset.warscrolls.map(record => record.meta),
  ...dataset.warscrollAbilities.map(record => record.meta),
  ...dataset.warscrollWeapons.map(record => record.meta),
  ...dataset.warscrollKeywords.map(record => record.meta),
  ...dataset.warscrollBases.map(record => record.meta),
  ...dataset.warscrollOrganisation.map(record => record.meta),
  ...dataset.regimentOfRenownFactions.map(record => record.meta),
  ...dataset.factionAbilityTypes.map(record => record.meta),
  ...dataset.factionAbilitySubtypes.map(record => record.meta),
  ...dataset.factionAbilities.map(record => record.meta),
  ...(dataset.generalRulesPages ?? []).map(record => record.meta),
  ...(dataset.generalRuleGroups ?? []).map(record => record.meta),
  ...(dataset.generalRuleAbilities ?? []).map(record => record.meta),
  ...(dataset.lastUpdate ? [dataset.lastUpdate.meta] : []),
]

const reviewRulesContexts = (review: CorpusReview): CorpusReview['rulesContext'][] => [
  review.rulesContext,
  ...(review.additionalRulesContexts ?? []),
]

const sourceRulesContextIds = (
  dataset: WahapediaDataset,
  review: CorpusReview
): Map<SourceRecordId, RulesContextId[]> => {
  const contexts = reviewRulesContexts(review)
  const allContextIds = contexts.map(context => context.id)
  const spearheadContextId = contexts.find(context => context.mode === 'spearhead')?.id
  const seasonalContextId = contexts.find(context => context.status === 'seasonal')?.id
  const legendsContextId = contexts.find(context => context.status === 'legends')?.id
  const pastSeasonContextIds = contexts
    .filter(context => context.status === 'past-season')
    .map(context => context.id)
  // Standard content is today's standard content in every standard season, sitting or past: a
  // past season pairs its own battlepack with the current warscrolls, battletomes, and points
  // (#2042), because no accepted source records them as they stood during that season.
  const currentContextIds = uniqueSorted([
    review.rulesContext.id,
    ...(seasonalContextId ? [seasonalContextId] : []),
    ...pastSeasonContextIds,
  ])
  const historicalContextId = contexts.find(context => context.status === 'historical')?.id
  const htmlArtifactUrlById = new Map(
    (dataset.htmlArtifacts ?? []).map(entry => [artifactId(entry.checksum), entry.finalUrl])
  )
  const pastSeasonIdsForHistoricalRecord = (meta: WahapediaRecordMeta): RulesContextId[] => {
    const url = htmlArtifactUrlById.get(meta.artifactId)
    if (!url) return []
    return (review.pastSeasonContexts ?? [])
      .filter(season => season.historicalSourceUrlPrefixes.some(prefix => url.startsWith(prefix)))
      .map(season => season.rulesContextId)
  }
  const contextIdsForMeta = (meta: WahapediaRecordMeta): RulesContextId[] | undefined => {
    const kinds = meta.rulesContextKinds ?? (meta.rulesContextKind ? [meta.rulesContextKind] : [])
    if (!kinds.length) return undefined
    return uniqueSorted(
      kinds.flatMap(kind => {
        if (kind === 'standard') return currentContextIds
        if (kind === 'seasonal') {
          if (!seasonalContextId) {
            throw new Error(`Seasonal record ${meta.sourceRecordId} requires a seasonal context`)
          }
          return [seasonalContextId]
        }
        if (kind === 'spearhead') {
          if (!spearheadContextId) {
            throw new Error(`Spearhead record ${meta.sourceRecordId} requires a Spearhead context`)
          }
          return [spearheadContextId]
        }
        if (kind === 'legends') {
          if (!legendsContextId) {
            throw new Error(`Legends record ${meta.sourceRecordId} requires a Legends context`)
          }
          return [legendsContextId]
        }
        if (!historicalContextId) {
          throw new Error(`Historical record ${meta.sourceRecordId} requires a historical context`)
        }
        return [historicalContextId, ...pastSeasonIdsForHistoricalRecord(meta)]
      })
    )
  }
  const sourceById = new Map(dataset.sources.map(source => [source.id, source]))
  const legendsOverrideIds = legendsWarscrollOverrideIds(review, dataset.warscrolls)
  const legendsWarscrollSourceRecordIds = new Set(
    dataset.warscrolls
      .filter(record => isLegendsWarscroll(record, sourceById, review.generatedAt, legendsOverrideIds))
      .map(record => record.meta.sourceRecordId)
  )
  const eligibleWarscrollCountsByFaction = new Map<string, { all: number; legends: number }>()
  dataset.warscrolls.forEach(record => {
    if (record.virtual === true || !hasWarscrollCharacteristics(record)) return
    const counts = eligibleWarscrollCountsByFaction.get(record.factionId) ?? { all: 0, legends: 0 }
    counts.all += 1
    if (legendsWarscrollSourceRecordIds.has(record.meta.sourceRecordId)) counts.legends += 1
    eligibleWarscrollCountsByFaction.set(record.factionId, counts)
  })
  const legendsFactionIds = new Set(
    Array.from(eligibleWarscrollCountsByFaction)
      .filter(([, counts]) => counts.all > 0 && counts.legends > counts.all / 2)
      .map(([factionId]) => factionId)
  )
  const overrideBySourceRecordId = new Map(
    (review.contextOverrides ?? []).map(override => [override.sourceRecordId, override.rulesContextIds])
  )
  const contextIdsForWarscroll = (record: WahapediaWarscrollRecord): RulesContextId[] => {
    // A reviewed context override outranks the context the secondary source implies: it exists to
    // apply official precedence (e.g. a battletome superseding index-era options).
    const overridden = overrideBySourceRecordId.get(record.meta.sourceRecordId)
    if (overridden) return overridden
    const explicit = contextIdsForMeta(record.meta)
    if (explicit) return explicit
    if (isSpearheadWarscroll(record)) {
      if (!spearheadContextId) {
        throw new Error(`Spearhead record ${record.meta.sourceRecordId} requires a Spearhead context`)
      }
      return [spearheadContextId]
    }
    if (
      legendsFactionIds.has(record.factionId) ||
      legendsWarscrollSourceRecordIds.has(record.meta.sourceRecordId)
    ) {
      if (!legendsContextId) {
        throw new Error(`Legends record ${record.meta.sourceRecordId} requires a Legends context`)
      }
      return [legendsContextId]
    }
    return currentContextIds
  }
  const warscrollContexts = new Map(
    dataset.warscrolls.map(record => [record.id, contextIdsForWarscroll(record)])
  )
  /**
   * A Regiment of Renown record's `factionId` is only the collection page that carried its kept
   * copy — the regiment is offered by its inclusion factions, not owned by the carrier — so it
   * must never pull the carrier faction into a rules context (a Legends faction's page carrying a
   * current regiment does not make the faction current).
   */
  const factionsWithCurrentWarscrolls = new Set(
    dataset.warscrolls
      .filter(
        record =>
          !record.regimentOfRenown && warscrollContexts.get(record.id)?.includes(review.rulesContext.id)
      )
      .map(record => record.factionId)
  )
  const spearheadGroupNames = new Set(
    dataset.warscrolls.flatMap(record => {
      const name = record.notesHtml.match(/\bspearhead\s*:\s*([^<\r\n]+)/i)?.[1]
      return name ? [contextLabel(name)] : []
    })
  )
  const sourceContexts = new Map<string, RulesContextId[]>()
  dataset.warscrolls.forEach(record => {
    if (!record.sourceId) return
    sourceContexts.set(
      record.sourceId,
      uniqueSorted([
        ...(sourceContexts.get(record.sourceId) ?? []),
        ...(warscrollContexts.get(record.id) ?? currentContextIds),
      ])
    )
  })
  const typeContexts = new Map(
    dataset.factionAbilityTypes.map(record => [
      `${record.factionId}:${record.id}`,
      /\bspearhead\b/i.test(record.name) || spearheadGroupNames.has(contextLabel(record.name))
        ? spearheadContextId
          ? [spearheadContextId]
          : currentContextIds
        : factionsWithCurrentWarscrolls.has(record.factionId)
          ? currentContextIds
          : legendsContextId
            ? [legendsContextId]
            : currentContextIds,
    ])
  )
  const subtypeContexts = new Map(
    dataset.factionAbilitySubtypes.map(record => [
      `${record.factionId}:${record.id}`,
      typeContexts.get(`${record.factionId}:${record.typeId}`) ?? currentContextIds,
    ])
  )
  /**
   * A seasonal enhancement table is an additional option beside the same-named battletome table,
   * not a replacement for it. "Using the Scourge of Aqshy Rules" (eng_30-06): picking from a
   * seasonal artefacts or heroic-traits table means you pick "from that table instead of other
   * such tables available to your faction, not in addition to" — an exclusivity applied at the
   * pick, while every table stays legal in a General's Handbook 2026-27 army. Both same-named
   * groups therefore keep the seasonal context (the 2026-08-16 structural supersede dropped the
   * battletome table and made its enhancements unimportable, #1979); the builder disambiguates
   * them by grouping season-exclusive options under the season's own header.
   */
  const bySourceRecordId = new Map<SourceRecordId, RulesContextId[]>()
  const assign = (meta: WahapediaRecordMeta, contextIds: RulesContextId[]) =>
    bySourceRecordId.set(
      meta.sourceRecordId,
      uniqueSorted(overrideBySourceRecordId.get(meta.sourceRecordId) ?? contextIdsForMeta(meta) ?? contextIds)
    )

  const factionContexts = new Map<string, RulesContextId[]>()
  dataset.warscrolls.forEach(record => {
    if (record.regimentOfRenown) return
    factionContexts.set(
      record.factionId,
      uniqueSorted([
        ...(factionContexts.get(record.factionId) ?? []),
        ...(warscrollContexts.get(record.id) ?? currentContextIds),
      ])
    )
  })
  dataset.factionAbilityTypes.forEach(record =>
    factionContexts.set(
      record.factionId,
      uniqueSorted([
        ...(factionContexts.get(record.factionId) ?? []),
        ...(typeContexts.get(`${record.factionId}:${record.id}`) ?? []),
      ])
    )
  )
  dataset.factions.forEach(record => assign(record.meta, factionContexts.get(record.id) ?? currentContextIds))
  dataset.sources.forEach(record => {
    if (/\bspearhead\b/i.test(record.name)) {
      assign(record.meta, spearheadContextId ? [spearheadContextId] : currentContextIds)
      return
    }
    if (/\blegends?\b/i.test(record.name)) {
      assign(record.meta, legendsContextId ? [legendsContextId] : currentContextIds)
      return
    }
    if (/\bgeneral.s handbook\b/i.test(record.name)) {
      assign(record.meta, seasonalContextId ? [seasonalContextId] : currentContextIds)
      return
    }
    assign(record.meta, sourceContexts.get(record.id) ?? currentContextIds)
  })
  if (dataset.lastUpdate) assign(dataset.lastUpdate.meta, allContextIds)
  dataset.warscrolls.forEach(record =>
    assign(record.meta, warscrollContexts.get(record.id) ?? currentContextIds)
  )
  dataset.warscrollAbilities.forEach(record =>
    assign(record.meta, warscrollContexts.get(record.warscrollId) ?? currentContextIds)
  )
  dataset.warscrollWeapons.forEach(record =>
    assign(record.meta, warscrollContexts.get(record.warscrollId) ?? currentContextIds)
  )
  dataset.warscrollKeywords.forEach(record =>
    assign(record.meta, warscrollContexts.get(record.warscrollId) ?? currentContextIds)
  )
  dataset.warscrollBases.forEach(record =>
    assign(record.meta, warscrollContexts.get(record.warscrollId) ?? currentContextIds)
  )
  dataset.warscrollOrganisation.forEach(record =>
    assign(record.meta, warscrollContexts.get(record.warscrollId) ?? currentContextIds)
  )
  dataset.regimentOfRenownFactions.forEach(record =>
    assign(record.meta, warscrollContexts.get(record.warscrollId) ?? currentContextIds)
  )
  dataset.factionAbilityTypes.forEach(record =>
    assign(record.meta, typeContexts.get(`${record.factionId}:${record.id}`) ?? currentContextIds)
  )
  dataset.factionAbilitySubtypes.forEach(record =>
    assign(record.meta, subtypeContexts.get(`${record.factionId}:${record.id}`) ?? currentContextIds)
  )
  dataset.factionAbilities.forEach(record =>
    assign(
      record.meta,
      subtypeContexts.get(`${record.factionId}:${record.subtypeId}`) ??
        typeContexts.get(`${record.factionId}:${record.typeId}`) ??
        currentContextIds
    )
  )
  ;[
    ...(dataset.generalRulesPages ?? []),
    ...(dataset.generalRuleGroups ?? []),
    ...(dataset.generalRuleAbilities ?? []),
  ].forEach(record => assign(record.meta, currentContextIds))
  return bySourceRecordId
}

const sourceReference = (sourceRecordId: SourceRecordId, transformation?: string): SourceReference => ({
  sourceRecordId,
  ...(transformation ? { transformation } : {}),
})

const entityRevision = (meta: WahapediaRecordMeta): string => {
  const officialSourceRecordIds = uniqueSorted(meta.officialSourceRecordIds ?? [])
  if (!officialSourceRecordIds.length) return meta.recordChecksum
  return createHash('sha256')
    .update([meta.recordChecksum, ...officialSourceRecordIds].join('\n'), 'utf8')
    .digest('hex')
}

const sortedSourceReferences = (references: SourceReference[]): SourceReference[] =>
  Array.from(
    new Map(
      references.map(reference => [
        `${reference.sourceRecordId}:${reference.field ?? ''}:${reference.transformation ?? ''}`,
        reference,
      ])
    ).values()
  ).sort(
    (left, right) =>
      left.sourceRecordId.localeCompare(right.sourceRecordId) ||
      (left.field ?? '').localeCompare(right.field ?? '') ||
      (left.transformation ?? '').localeCompare(right.transformation ?? '')
  )

const sourceArtifacts = (dataset: WahapediaDataset, review: CorpusReview): SourceArtifact[] => {
  const wahapedia = Object.entries(dataset.artifacts).flatMap(([file, entry]) =>
    entry
      ? [
          {
            id: artifactId(entry.checksum),
            publisher: 'wahapedia' as const,
            authority: { kind: 'secondary' as const },
            title: `Wahapedia AoS 4 ${file}`,
            edition: '4',
            language: 'en',
            retrievedAt: entry.retrievedAt,
            sourceUrl: entry.finalUrl,
            checksum: entry.checksum,
            mediaType: entry.mediaType,
            ...(dataset.lastUpdate?.raw ? { version: dataset.lastUpdate.raw } : {}),
          },
        ]
      : []
  )
  const official = review.officialDocuments.map(document => ({
    id: artifactId(document.artifact.checksum),
    publisher: 'games-workshop' as const,
    authority: { kind: 'official' as const },
    title: document.title,
    edition: '4',
    language: 'en',
    retrievedAt: document.artifact.retrievedAt,
    sourceUrl: document.artifact.finalUrl,
    checksum: document.artifact.checksum,
    mediaType: document.artifact.mediaType,
    ...(document.version ? { version: document.version } : {}),
    ...(document.publicationDate ? { publicationDate: document.publicationDate } : {}),
    ...(document.effectiveDate ? { effectiveDate: document.effectiveDate } : {}),
  }))
  const community = (review.communityWarscrollSources ?? []).map(source => ({
    id: artifactId(source.artifact.checksum),
    publisher: 'other' as const,
    authority: { kind: 'community' as const },
    title: source.title,
    edition: '4',
    language: 'en',
    retrievedAt: source.artifact.retrievedAt,
    sourceUrl: source.artifact.finalUrl,
    checksum: source.artifact.checksum,
    mediaType: source.artifact.mediaType,
    version: source.commit,
  }))
  const html = (dataset.htmlArtifacts ?? []).map(entry => {
    const sourcePath = new URL(entry.finalUrl).pathname
    const isRulesPage = /^\/aos4\/the-rules\//i.test(sourcePath)
    return {
      id: artifactId(entry.checksum),
      publisher: 'wahapedia' as const,
      authority: { kind: 'secondary' as const },
      title: `Wahapedia AoS 4 ${isRulesPage ? 'rules' : 'warscroll'}: ${decodeURIComponent(
        sourcePath.split('/').filter(Boolean).at(-1) ?? (isRulesPage ? 'rules' : 'warscroll')
      ).replaceAll('-', ' ')}`,
      edition: '4',
      language: 'en',
      retrievedAt: entry.retrievedAt,
      sourceUrl: entry.finalUrl,
      checksum: entry.checksum,
      mediaType: entry.mediaType,
    }
  })
  return [...wahapedia, ...html, ...official, ...community].sort((left, right) =>
    left.id.localeCompare(right.id)
  )
}

const sourceRecords = (
  dataset: WahapediaDataset,
  review: CorpusReview,
  rulesContextIdsBySourceRecord: Map<SourceRecordId, RulesContextId[]>,
  officialRulesContextIdsBySourceRecord: ReadonlyMap<SourceRecordId, RulesContextId[]>
): SourceRecord[] => {
  const wahapedia = allWahapediaMetas(dataset).map(meta => ({
    id: meta.sourceRecordId,
    artifactId: meta.artifactId,
    locator: meta.section
      ? { kind: 'section' as const, section: meta.section }
      : { kind: 'row' as const, row: meta.row },
    recordChecksum: meta.recordChecksum,
    rulesContextIds: rulesContextIdsBySourceRecord.get(meta.sourceRecordId) ?? [review.rulesContext.id],
  }))
  const official = review.officialDocuments.flatMap(document =>
    document.sourceRecords.map(record => ({
      id: record.id,
      artifactId: artifactId(document.artifact.checksum),
      locator:
        record.page === undefined
          ? { kind: 'section' as const, section: record.section ?? '' }
          : {
              kind: 'page' as const,
              page: record.page,
              ...(record.section ? { section: record.section } : {}),
            },
      recordChecksum: record.recordChecksum,
      rulesContextIds: officialRulesContextIdsBySourceRecord.get(record.id) ?? document.rulesContextIds,
    }))
  )
  return Array.from(new Map([...wahapedia, ...official].map(record => [record.id, record])).values()).sort(
    (left, right) => left.id.localeCompare(right.id)
  )
}

const decoderPolicyMatches = (diagnostic: WahapediaDiagnostic, policy: CorpusDiagnosticPolicy): boolean =>
  diagnostic.code === policy.code &&
  (policy.file === undefined || diagnostic.file === policy.file) &&
  (policy.row === undefined || diagnostic.row === policy.row)

const reviewDiagnostics = (
  decoded: WahapediaDecodeResult,
  review: CorpusReview
): CorpusGenerationDiagnostic[] => {
  const diagnostics: CorpusGenerationDiagnostic[] = []
  decoded.diagnostics.forEach(diagnostic => {
    const policy = review.decoderDiagnosticPolicies.find(candidate =>
      decoderPolicyMatches(diagnostic, candidate)
    )
    if (!policy?.reason.trim()) {
      diagnostics.push({
        code: 'unreviewed-source-diagnostic',
        severity: 'error',
        subject: `${diagnostic.file}:${diagnostic.row ?? 0}:${diagnostic.code}`,
        message: diagnostic.message,
      })
    }
  })

  const approved = uniqueSorted(review.approvedFactionIds)
  const present = uniqueSorted(decoded.dataset.factions.map(faction => faction.id))
  if (approved.join('|') !== present.join('|')) {
    diagnostics.push({
      code: 'faction-approval-mismatch',
      severity: 'error',
      subject: approved.join(','),
      message: `Approved factions do not match decoded factions (${present.join(', ')})`,
    })
  }
  ;(review.universalFactionContent ?? []).forEach(entry => {
    if (approved.includes(entry.factionId) && entry.reason.trim()) return
    diagnostics.push({
      code: 'invalid-review',
      severity: 'error',
      subject: entry.factionId || '(missing faction)',
      message: 'Universal faction content requires an approved faction ID and a reason',
    })
  })
  if (!review.revision.trim() || Number.isNaN(new Date(review.generatedAt).valueOf())) {
    diagnostics.push({
      code: 'invalid-review',
      severity: 'error',
      subject: review.revision || '(missing revision)',
      message: 'Corpus review requires a revision and valid generatedAt timestamp',
    })
  }
  const supersededIds = uniqueSorted((decoded.dataset.supersededMetas ?? []).map(meta => meta.sourceRecordId))
  const supersededChecksum = createHash('sha256').update(supersededIds.join('\n'), 'utf8').digest('hex')
  const supersededReview = review.supersededSourceRecords
  if (
    supersededIds.length !== (supersededReview?.expectedCount ?? 0) ||
    (supersededIds.length > 0 &&
      (supersededReview?.checksum !== supersededChecksum || !supersededReview.reason.trim()))
  ) {
    diagnostics.push({
      code: 'invalid-review',
      severity: 'error',
      subject: 'superseded-source-records',
      message:
        `Superseded source review does not match ${supersededIds.length} records ` +
        `(${supersededChecksum})`,
    })
  }
  if (
    review.defaultRulesContextId &&
    !reviewRulesContexts(review).some(context => context.id === review.defaultRulesContextId)
  ) {
    diagnostics.push({
      code: 'invalid-review',
      severity: 'error',
      subject: review.defaultRulesContextId,
      message: 'The default rules context is not present in the reviewed contexts',
    })
  }
  const weaponRecordsById = new Map(
    decoded.dataset.warscrollWeapons.map(record => [record.meta.sourceRecordId, record])
  )
  const seenWeaponOverrides = new Set<SourceRecordId>()
  ;(review.weaponProfileOverrides ?? []).forEach(override => {
    const profileEntries = Object.entries(override.profile)
    const addedLabels = override.addAbilityLabels ?? []
    const record = weaponRecordsById.get(override.sourceRecordId)
    const printedLabels = record
      ? new Set(normalizeWahapediaWeapon(record).abilityLabels.map(label => label.toLowerCase()))
      : new Set<string>()
    const invalidProfile =
      (profileEntries.length === 0 && addedLabels.length === 0) ||
      profileEntries.some(([field, value]) =>
        field === 'rangeInches'
          ? !Number.isSafeInteger(value) || (value as number) <= 0
          : typeof value !== 'string' || !value.trim()
      ) ||
      new Set(addedLabels.map(label => label.toLowerCase())).size !== addedLabels.length ||
      addedLabels.some(
        label =>
          !label.trim() ||
          printedLabels.has(label.toLowerCase()) ||
          weaponKeywords([label])[0].kind === 'other'
      )
    if (
      seenWeaponOverrides.has(override.sourceRecordId) ||
      !record ||
      invalidProfile ||
      !override.reason.trim() ||
      override.officialSourceRecordIds.length === 0
    ) {
      diagnostics.push({
        code: 'invalid-review',
        severity: 'error',
        subject: override.sourceRecordId,
        message:
          'Weapon profile override must uniquely target an accepted weapon, change a non-empty profile field or add a recognised weapon ability the source does not print, and cite official evidence',
      })
    }
    seenWeaponOverrides.add(override.sourceRecordId)
  })
  const abilitySourceIds = new Set(
    [
      ...decoded.dataset.warscrollAbilities,
      ...decoded.dataset.factionAbilities,
      ...(decoded.dataset.generalRuleAbilities ?? []),
    ]
      .map(record => record.meta.sourceRecordId)
      .filter(
        sourceRecordId =>
          !review.ignoredSourceRecords.some(ignored => ignored.sourceRecordId === sourceRecordId)
      )
  )
  const seenAbilityTextOverrides = new Set<string>()
  ;(review.abilityTextOverrides ?? []).forEach(override => {
    const textValid =
      override.text === undefined ||
      (Boolean(override.text.effect?.trim()) &&
        [override.text.declare, override.text.reactionTrigger].every(
          value => value === undefined || Boolean(value.trim())
        ))
    const nameValid =
      override.name === undefined || (Boolean(override.name.trim()) && override.name === override.name.trim())
    const costValid =
      override.cost === undefined ||
      override.cost === null ||
      (['spell', 'prayer', 'command-points'].includes(override.cost.kind) &&
        Number.isSafeInteger(override.cost.value) &&
        override.cost.value > 0)
    if (
      seenAbilityTextOverrides.has(overrideKey(override.sourceRecordId, override.variantFactionId)) ||
      !abilitySourceIds.has(override.sourceRecordId) ||
      (override.text === undefined && override.name === undefined && override.cost === undefined) ||
      !textValid ||
      !nameValid ||
      !costValid ||
      !override.reason.trim() ||
      override.officialSourceRecordIds.length === 0
    ) {
      diagnostics.push({
        code: 'invalid-review',
        severity: 'error',
        subject: override.sourceRecordId,
        message:
          'Ability text override must uniquely target an accepted ability, change valid text, name, or cost, and cite official evidence',
      })
    }
    seenAbilityTextOverrides.add(overrideKey(override.sourceRecordId, override.variantFactionId))
  })
  // A context override that names no decoded record changes nothing, so a mistyped or stale
  // target would silently leave the record in the context the override exists to move it out of.
  const decodedSourceRecordIds = new Set(
    Object.values(decoded.dataset).flatMap(value =>
      Array.isArray(value)
        ? value.flatMap((record: { meta?: { sourceRecordId?: SourceRecordId } }) =>
            record?.meta?.sourceRecordId ? [record.meta.sourceRecordId] : []
          )
        : []
    )
  )
  const seenContextOverrides = new Set<SourceRecordId>()
  ;(review.contextOverrides ?? []).forEach(override => {
    if (
      seenContextOverrides.has(override.sourceRecordId) ||
      !decodedSourceRecordIds.has(override.sourceRecordId) ||
      !override.rulesContextIds.length ||
      !override.reason.trim()
    ) {
      diagnostics.push({
        code: 'invalid-review',
        severity: 'error',
        subject: override.sourceRecordId,
        message:
          'Context override must uniquely target an accepted source record, name contexts, and give a reason',
      })
    }
    seenContextOverrides.add(override.sourceRecordId)
  })
  // A past-season context without a reviewed boundary would silently hold only today's standard
  // content — the season in name only — and a boundary naming a context of any other status would
  // leak historical records into it.
  const reviewContextById = new Map(
    [review.rulesContext, ...(review.additionalRulesContexts ?? [])].map(context => [context.id, context])
  )
  const pastSeasonBoundaries = review.pastSeasonContexts ?? []
  const pastSeasonContextIds = Array.from(reviewContextById.values())
    .filter(context => context.status === 'past-season')
    .map(context => context.id)
  pastSeasonBoundaries.forEach(boundary => {
    if (
      reviewContextById.get(boundary.rulesContextId)?.status !== 'past-season' ||
      pastSeasonBoundaries.filter(other => other.rulesContextId === boundary.rulesContextId).length !== 1 ||
      !boundary.historicalSourceUrlPrefixes.length ||
      boundary.historicalSourceUrlPrefixes.some(prefix => !/^https:\/\/[^/]+\/.+\/$/.test(prefix)) ||
      !boundary.reason.trim()
    ) {
      diagnostics.push({
        code: 'invalid-review',
        severity: 'error',
        subject: boundary.rulesContextId,
        message:
          'A past-season boundary must uniquely target a past-season context, name HTTPS directory ' +
          'URL prefixes, and give a reason',
      })
    }
  })
  pastSeasonContextIds
    .filter(contextId => !pastSeasonBoundaries.some(boundary => boundary.rulesContextId === contextId))
    .forEach(contextId =>
      diagnostics.push({
        code: 'invalid-review',
        severity: 'error',
        subject: contextId,
        message: 'A past-season context needs a reviewed boundary naming the historical sources it spans',
      })
    )
  const seenAbilityKeywordOverrides = new Set<SourceRecordId>()
  ;(review.abilityKeywordOverrides ?? []).forEach(override => {
    const added = override.add ?? []
    const removed = override.remove ?? []
    if (
      seenAbilityKeywordOverrides.has(override.sourceRecordId) ||
      !abilitySourceIds.has(override.sourceRecordId) ||
      !(added.length + removed.length) ||
      [...added, ...removed].some(value => !value.trim() || value !== value.trim().toUpperCase()) ||
      added.some(value => removed.includes(value)) ||
      !override.reason.trim() ||
      override.officialSourceRecordIds.length === 0
    ) {
      diagnostics.push({
        code: 'invalid-review',
        severity: 'error',
        subject: override.sourceRecordId,
        message:
          'Ability keyword override must uniquely target an accepted ability, add or remove distinct upper-case keywords, and cite official evidence',
      })
    }
    seenAbilityKeywordOverrides.add(override.sourceRecordId)
  })
  const communityChecksums = new Set<string>()
  ;(review.communityWarscrollSources ?? []).forEach(source => {
    const factionOptions = source.factionOptions ?? []
    const unitsValid =
      source.units.every(
        unit => unit.name.trim() && unit.section.trim() && /^[0-9a-f]{64}$/.test(unit.recordChecksum)
      ) && new Set(source.units.map(unit => unit.section)).size === source.units.length
    const factionOptionsValid =
      factionOptions.every(
        option =>
          option.name.trim() &&
          option.groupName.trim() &&
          option.section.trim() &&
          /^[0-9a-f]{64}$/.test(option.recordChecksum) &&
          [
            'battle-formation',
            'heroic-trait',
            'artefact-of-power',
            'spell-lore',
            'prayer-lore',
            'realm-shaking-rampage',
            'mark-of-vulcatrix',
            'battle-trait',
          ].includes(option.optionType) &&
          (option.optionType !== 'battle-trait' || Boolean(option.faction?.trim())) &&
          (option.armyOfRenown === undefined ||
            (Boolean(option.armyOfRenown.trim()) &&
              !source.armyOfRenown &&
              Boolean(source.faction?.trim()) &&
              ['spell-lore', 'prayer-lore'].includes(option.optionType)))
      ) && new Set(factionOptions.map(option => option.section)).size === factionOptions.length
    const regiments = source.regimentsOfRenown ?? []
    const regimentsValid =
      regiments.every(
        regiment =>
          regiment.name.trim() &&
          /^regiment:[a-z0-9-]+$/.test(regiment.section) &&
          /^[0-9a-f]{64}$/.test(regiment.recordChecksum)
      ) && new Set(regiments.map(regiment => regiment.section)).size === regiments.length
    const scopeValid =
      source.units.length + factionOptions.length + regiments.length > 0 &&
      unitsValid &&
      factionOptionsValid &&
      regimentsValid
    // Legacy three-tier gate (superseded 2026-08-18, #1757): the policyTier/status/provisional
    // wording and the official-record requirement below stay enforced until the review schema is
    // flattened. See the Migration status note in docs/data/aos4-maintenance.md.
    if (
      communityChecksums.has(source.artifact.checksum) ||
      source.policyTier !== 'community-fallback' ||
      source.status !== 'provisional-pending-official-verification' ||
      !source.title.trim() ||
      !/provisional/i.test(source.title) ||
      !source.repository.trim() ||
      !source.branch.trim() ||
      !/^[0-9a-f]{40}$/.test(source.commit) ||
      !source.artifact.finalUrl.includes(`/${source.commit}/`) ||
      !source.reason.trim() ||
      !source.verificationCondition.trim() ||
      !source.authorizedBy.trim() ||
      Number.isNaN(new Date(source.authorizedAt).valueOf()) ||
      source.officialSourceRecordIds.length === 0 ||
      !scopeValid
    ) {
      diagnostics.push({
        code: 'invalid-review',
        severity: 'error',
        subject: source.artifact.checksum || '(missing artifact)',
        message:
          'Community warscroll source must be commit-pinned, marked provisional in its title, scoped to ' +
          'named units or faction options with pinned checksums, and cite official evidence establishing ' +
          'the content',
      })
    }
    communityChecksums.add(source.artifact.checksum)
  })
  const warscrollBySourceRecordId = new Map(
    decoded.dataset.warscrolls.filter(isWarscrollRecord).map(record => [record.meta.sourceRecordId, record])
  )
  const keywordsByWarscrollId = new Map<string, Set<string>>()
  decoded.dataset.warscrollKeywords.forEach(record => {
    const keyword = [record.keyword, record.parameter].filter(Boolean).join(' ').trim().toUpperCase()
    if (!keyword) return
    const keywords = keywordsByWarscrollId.get(record.warscrollId) ?? new Set<string>()
    keywords.add(keyword)
    keywordsByWarscrollId.set(record.warscrollId, keywords)
  })
  const seenWarscrollKeywordOverrides = new Set<string>()
  ;(review.warscrollKeywordOverrides ?? []).forEach(override => {
    const warscroll = warscrollBySourceRecordId.get(override.sourceRecordId)
    const removed = override.remove ?? []
    const added = override.add ?? []
    const sourceKeywords = warscroll
      ? (keywordsByWarscrollId.get(warscroll.id) ?? new Set<string>())
      : new Set<string>()
    if (
      seenWarscrollKeywordOverrides.has(overrideKey(override.sourceRecordId, override.variantFactionId)) ||
      !warscroll ||
      !(removed.length + added.length) ||
      [...removed, ...added].some(value => !value.trim() || value !== value.trim().toUpperCase()) ||
      removed.some(value => !sourceKeywords.has(value) || added.includes(value)) ||
      // An added keyword the source already prints means the page caught up: retire the entry.
      added.some(value => sourceKeywords.has(value)) ||
      !override.reason.trim() ||
      override.officialSourceRecordIds.length === 0
    ) {
      diagnostics.push({
        code: 'invalid-review',
        severity: 'error',
        subject: override.sourceRecordId,
        message:
          'Warscroll keyword override must uniquely target an accepted warscroll, change keywords, and cite official evidence',
      })
    }
    seenWarscrollKeywordOverrides.add(overrideKey(override.sourceRecordId, override.variantFactionId))
  })
  return diagnostics
}

const supersededSourceRecordDisposition = (
  dataset: WahapediaDataset,
  review: CorpusReview
): CorpusGenerationResult['supersededSourceRecords'] => {
  const ids = uniqueSorted((dataset.supersededMetas ?? []).map(meta => meta.sourceRecordId))
  return {
    count: ids.length,
    checksum: createHash('sha256').update(ids.join('\n'), 'utf8').digest('hex'),
    reason:
      review.supersededSourceRecords?.reason ??
      'No superseded source records were accepted for the current corpus.',
  }
}

const normalizePlainText = (value: string): string =>
  normalizeSourceText(value)
    .text.replace(/%\d{6,}/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()

const splitValues = (value: string): string[] =>
  uniqueSorted(
    normalizePlainText(value)
      .split(/\s*[,;]\s*/)
      .map(item => item.trim())
      .filter(Boolean)
  )

const splitNotes = (value: string): string[] =>
  uniqueSorted(
    normalizePlainText(value)
      .split(/\s*;\s*/)
      .map(item => item.trim())
      .filter(Boolean)
  )

const officialEvidenceFor = (sourceRecordId: SourceRecordId, review: CorpusReview): SourceRecordId[] =>
  uniqueSorted([
    ...review.normalizationDiagnosticPolicies
      .filter(policy => policy.sourceRecordId === sourceRecordId)
      .flatMap(policy => policy.officialSourceRecordIds ?? []),
    ...review.timingOverrides
      .filter(override => override.sourceRecordId === sourceRecordId)
      .flatMap(override => override.officialSourceRecordIds),
    ...(review.abilityTextOverrides ?? [])
      .filter(override => override.sourceRecordId === sourceRecordId)
      .flatMap(override => override.officialSourceRecordIds),
    ...(review.contextOverrides ?? [])
      .filter(override => override.sourceRecordId === sourceRecordId)
      .flatMap(override => override.officialSourceRecordIds ?? []),
    ...(review.weaponProfileOverrides ?? [])
      .filter(override => override.sourceRecordId === sourceRecordId)
      .flatMap(override => override.officialSourceRecordIds),
    ...(review.warscrollKeywordOverrides ?? [])
      .filter(override => override.sourceRecordId === sourceRecordId)
      .flatMap(override => override.officialSourceRecordIds),
    ...(review.abilityKeywordOverrides ?? [])
      .filter(override => override.sourceRecordId === sourceRecordId)
      .flatMap(override => override.officialSourceRecordIds),
  ])

/** Compares costs by kind and value, so a reviewed cost written with its keys reordered still matches. */
const sameAbilityCost = (left: AbilityCost | undefined, right: AbilityCost | undefined): boolean =>
  left === undefined || right === undefined
    ? left === right
    : left.kind === right.kind &&
      left.value === right.value &&
      (left.kind !== 'faction-resource' ||
        (right.kind === 'faction-resource' && left.resource === right.resource))

const abilityCost = (record: AbilityRecord): AbilityCost | undefined => {
  const value = integerValue(record.points)
  if (value === undefined) return undefined
  const type = record.pointsType.trim().toLowerCase()
  if (type.includes('spell')) return { kind: 'spell', value }
  if (type.includes('prayer')) return { kind: 'prayer', value }
  if (type.includes('command')) return { kind: 'command-points', value }
  return undefined
}

const weaponKeywords = (values: string[]): WeaponKeyword[] =>
  values.map(raw => {
    const normalized = raw.toLowerCase()
    if (/^anti\b/.test(normalized)) return { kind: 'anti', raw }
    if (/^charge\b/.test(normalized)) return { kind: 'charge', raw }
    if (normalized === 'companion') return { kind: 'companion', raw }
    if (/crit.*2 hits/.test(normalized)) return { kind: 'crit-two-hits', raw }
    if (/crit.*auto.?wound/.test(normalized)) return { kind: 'crit-auto-wound', raw }
    if (/crit.*mortal/.test(normalized)) return { kind: 'crit-mortal', raw }
    if (/shoot in combat/.test(normalized)) return { kind: 'shoot-in-combat', raw }
    return { kind: 'other', raw }
  })

const relationshipId = (
  kind: ContentRelationship['kind'],
  from: CanonicalId,
  to: CanonicalId
): `relationship:${string}` =>
  `relationship:${createHash('sha256').update(`${kind}:${from}:${to}`, 'utf8').digest('hex').slice(0, 32)}`

export const buildAos4Corpus = (
  decoded: WahapediaDecodeResult,
  identities: IdentityRegistry,
  review: CorpusReview,
  officialRulesContextIdsBySourceRecord: ReadonlyMap<SourceRecordId, RulesContextId[]> = new Map()
): CorpusGenerationResult => {
  const diagnostics = reviewDiagnostics(decoded, review)
  const lookup = identityLookup(identities, diagnostics)
  const dataset = withoutRetiredIdentityBorrows(decoded.dataset, identities)
  const contextId = review.rulesContext.id
  const reviewedRulesContexts = reviewRulesContexts(review)
  const allContextIds = reviewedRulesContexts.map(context => context.id)
  const rulesContextIdsBySourceRecord = sourceRulesContextIds(dataset, review)
  const contextsFor = (meta: WahapediaRecordMeta): RulesContextId[] =>
    rulesContextIdsBySourceRecord.get(meta.sourceRecordId) ?? [contextId]
  const ignoredSourceRecordIds = new Set(review.ignoredSourceRecords.map(record => record.sourceRecordId))
  const availabilityContextOverrides = new Map(
    (review.contextOverrides ?? []).map(override => [override.sourceRecordId, override.rulesContextIds])
  )
  const entities: ContentEntity[] = []
  const relationships: ContentRelationship[] = []
  const relationKeys = new Set<string>()
  const addRelationship = (
    kind: ContentRelationship['kind'],
    from: CanonicalId | undefined,
    to: CanonicalId | undefined,
    /** Narrows the edge below the contexts its endpoints share; the contextual pass intersects. */
    rulesContextIds?: RulesContextId[]
  ) => {
    if (!from || !to) return
    const key = `${kind}:${from}:${to}`
    if (relationKeys.has(key)) return
    relationKeys.add(key)
    relationships.push({
      id: relationshipId(kind, from, to),
      kind,
      from,
      to,
      ...(rulesContextIds ? { rulesContextIds } : {}),
    })
  }

  const officialSourceIds = new Set(
    review.officialDocuments.flatMap(document => document.sourceRecords.map(record => record.id))
  )
  review.normalizationDiagnosticPolicies
    .flatMap(policy => policy.officialSourceRecordIds ?? [])
    .concat(review.timingOverrides.flatMap(override => override.officialSourceRecordIds))
    .concat((review.abilityTextOverrides ?? []).flatMap(override => override.officialSourceRecordIds))
    .concat((review.contextOverrides ?? []).flatMap(override => override.officialSourceRecordIds ?? []))
    .concat((review.legendsWarscrollOverrides ?? []).flatMap(override => override.officialSourceRecordIds))
    .concat((review.weaponProfileOverrides ?? []).flatMap(override => override.officialSourceRecordIds))
    .concat((review.warscrollKeywordOverrides ?? []).flatMap(override => override.officialSourceRecordIds))
    .concat((review.abilityKeywordOverrides ?? []).flatMap(override => override.officialSourceRecordIds))
    .concat((review.communityWarscrollSources ?? []).flatMap(source => source.officialSourceRecordIds))
    .concat(
      (review.currentWahapediaHtml?.adoptedWarscrolls ?? []).flatMap(
        adoption => adoption.officialSourceRecordIds
      )
    )
    .concat((review.armiesOfRenown ?? []).flatMap(entry => entry.officialSourceRecordIds))
    .concat((review.regimentsOfRenown ?? []).flatMap(entry => entry.officialSourceRecordIds))
    .forEach(id => {
      if (!officialSourceIds.has(id)) {
        diagnostics.push({
          code: 'missing-official-source-record',
          severity: 'error',
          subject: id,
          message: 'Reviewed official evidence is not present in an accepted official document',
        })
      }
    })

  dataset.sources.forEach(record => {
    const id = lookup('publication', 'wahapedia', recordAlias(record.meta)) as
      CanonicalId<'publication'> | undefined
    if (!id) return
    entities.push({
      id,
      kind: 'publication',
      revision: record.meta.recordChecksum,
      name: record.name.trim(),
      publisher: 'wahapedia',
      rulesContextIds: contextsFor(record.meta),
      sourceRefs: [sourceReference(record.meta.sourceRecordId)],
    } satisfies Publication)
  })
  if (dataset.lastUpdate) {
    const id = lookup('publication', 'wahapedia', recordAlias(dataset.lastUpdate.meta)) as
      CanonicalId<'publication'> | undefined
    if (id) {
      entities.push({
        id,
        kind: 'publication',
        revision: dataset.lastUpdate.meta.recordChecksum,
        name: `Wahapedia AoS 4 export ${dataset.lastUpdate.raw}`,
        publisher: 'wahapedia',
        rulesContextIds: allContextIds,
        sourceRefs: [sourceReference(dataset.lastUpdate.meta.sourceRecordId)],
      } satisfies Publication)
    }
  }
  review.officialDocuments.forEach(document => {
    const id = lookup('publication', 'games-workshop', `official:${document.artifact.checksum}`) as
      CanonicalId<'publication'> | undefined
    if (!id) return
    entities.push({
      id,
      kind: 'publication',
      revision: document.artifact.checksum,
      name: document.title,
      publisher: 'games-workshop',
      rulesContextIds: document.rulesContextIds,
      sourceRefs: document.sourceRecords.map(record => sourceReference(record.id)),
    } satisfies Publication)
  })
  const seasonalReviewContextId = reviewedRulesContexts.find(context => context.status === 'seasonal')?.id
  const currentReviewContextIds = uniqueSorted([
    contextId,
    ...(seasonalReviewContextId ? [seasonalReviewContextId] : []),
    ...reviewedRulesContexts.filter(context => context.status === 'past-season').map(context => context.id),
  ])
  ;(review.communityWarscrollSources ?? []).forEach(source => {
    const id = lookup('publication', 'other', `community:${source.artifact.checksum}`) as
      CanonicalId<'publication'> | undefined
    if (!id) return
    entities.push({
      id,
      kind: 'publication',
      revision: source.artifact.checksum,
      name: source.title,
      publisher: 'other',
      rulesContextIds: currentReviewContextIds,
      sourceRefs: [
        ...[
          ...source.units.map(unit => unit.section),
          ...(source.factionOptions ?? [])
            .filter(
              option =>
                option.optionType !== 'battle-trait' && !option.armyOfRenown && !option.joinsSourceRecordId
            )
            .map(option => option.section),
          ...(source.regimentsOfRenown ?? []).map(regiment => regiment.section),
        ].map(section =>
          sourceReference(
            domainSourceRecordId('bsdata', `${source.artifact.checksum}:${section}`),
            'provisional community transcription'
          )
        ),
        // A battle-trait option (or an Army of Renown lore, or an option joining a group) has no subtype or single-card wrapper
        // carrying its fact-level record, so the publication cites the per-ability records the
        // dataset actually holds — never one the review ignores, which generation does not consume.
        ...(source.factionOptions ?? [])
          .filter(
            option =>
              option.optionType === 'battle-trait' || option.armyOfRenown || option.joinsSourceRecordId
          )
          .flatMap(option =>
            dataset.factionAbilities
              .filter(
                record =>
                  record.meta.section === option.section &&
                  record.meta.artifactId === artifactId(source.artifact.checksum) &&
                  !ignoredSourceRecordIds.has(record.meta.sourceRecordId)
              )
              .map(record =>
                sourceReference(record.meta.sourceRecordId, 'provisional community transcription')
              )
          ),
      ],
    } satisfies Publication)
  })

  const factionByExternalId = new Map<string, CanonicalId<'faction'>>()
  dataset.factions.forEach(record => {
    const id = lookup('faction', recordPublisher(record.meta), recordAlias(record.meta)) as
      CanonicalId<'faction'> | undefined
    if (!id) return
    factionByExternalId.set(record.id, id)
    const unavailableRules = (review.factionRulesAvailability ?? []).find(
      entry => entry.factionId === record.id
    )?.unavailableRules
    entities.push({
      id,
      kind: 'faction',
      revision: record.meta.recordChecksum,
      name: record.name.trim(),
      ...(unavailableRules?.length ? { unavailableRules: [...unavailableRules] } : {}),
      rulesContextIds: contextsFor(record.meta),
      sourceRefs: [sourceReference(record.meta.sourceRecordId)],
    } satisfies Faction)
  })

  const validRegimentRecords = dataset.regimentOfRenownFactions.filter(record =>
    factionByExternalId.has(record.factionId)
  )
  const regimentRecordsByWarscroll = new Map<string, typeof validRegimentRecords>()
  validRegimentRecords.forEach(record =>
    regimentRecordsByWarscroll.set(record.warscrollId, [
      ...(regimentRecordsByWarscroll.get(record.warscrollId) ?? []),
      record,
    ])
  )
  const keywordsByWarscroll = new Map<string, typeof dataset.warscrollKeywords>()
  dataset.warscrollKeywords.forEach(record =>
    keywordsByWarscroll.set(record.warscrollId, [
      ...(keywordsByWarscroll.get(record.warscrollId) ?? []),
      record,
    ])
  )
  const basesByWarscroll = new Map<string, typeof dataset.warscrollBases>()
  dataset.warscrollBases.forEach(record =>
    basesByWarscroll.set(record.warscrollId, [...(basesByWarscroll.get(record.warscrollId) ?? []), record])
  )
  const organisationByWarscroll = new Map<string, typeof dataset.warscrollOrganisation>()
  dataset.warscrollOrganisation.forEach(record =>
    organisationByWarscroll.set(record.warscrollId, [
      ...(organisationByWarscroll.get(record.warscrollId) ?? []),
      record,
    ])
  )

  const parentByWarscrollExternalId = new Map<string, CanonicalId>()
  const warscrollIdBySourceRecordId = new Map<SourceRecordId, CanonicalId>()
  const warscrollKeywordOverrides = new Map(
    (review.warscrollKeywordOverrides ?? []).map(override => [
      overrideKey(override.sourceRecordId, override.variantFactionId),
      override,
    ])
  )
  const universalFactionIds = new Set((review.universalFactionContent ?? []).map(entry => entry.factionId))
  // A faction known only from an official Spearhead pack fields no universal matched-play content.
  const spearheadOnly = (faction: (typeof dataset.factions)[number]) =>
    faction.meta.rulesContextKinds?.length === 1 && faction.meta.rulesContextKinds[0] === 'spearhead'
  const everyArmyFactionId = uniqueSorted(
    dataset.factions.flatMap(faction => {
      const id = factionByExternalId.get(faction.id)
      return id && !universalFactionIds.has(faction.id) && !spearheadOnly(faction) ? [id] : []
    })
  )
  /**
   * Who offers the content a faction row owns.
   *
   * A reviewed universal container is not an army — it exists so that content every army may take
   * has a row to hang on — so its content is offered by all the real armies and by nothing else.
   * Leaving the container offering its own warscrolls would put it back in the army selector
   * (#1796), which is what `armyFactions` reads the relationship graph to decide.
   */
  const offeringFactionIds = (ownerExternalFactionId: string): CanonicalId<'faction'>[] =>
    universalFactionIds.has(ownerExternalFactionId)
      ? everyArmyFactionId
      : [factionByExternalId.get(ownerExternalFactionId)].flatMap(id => (id ? [id] : []))
  const sharedFactionIdsBySourceRecordId = new Map<SourceRecordId, CanonicalId<'faction'>[]>()
  ;(review.sharedFactionContent ?? []).forEach(entry => {
    const factionId = factionByExternalId.get(entry.factionId)
    if (factionId) {
      sharedFactionIdsBySourceRecordId.set(entry.sourceRecordId, [
        ...(sharedFactionIdsBySourceRecordId.get(entry.sourceRecordId) ?? []),
        factionId,
      ])
    }
  })
  const sharedSourceRecordIdsUsed = new Set<SourceRecordId>()
  /** The owner's offering factions plus any reviewed `sharedFactionContent` faction. */
  const offeringFactionIdsFor = (ownerExternalFactionId: string, meta: WahapediaRecordMeta) => {
    const shared = sharedFactionIdsBySourceRecordId.get(meta.sourceRecordId)
    if (shared) sharedSourceRecordIdsUsed.add(meta.sourceRecordId)
    return uniqueSorted([...offeringFactionIds(ownerExternalFactionId), ...(shared ?? [])])
  }
  /** Reviewed `sharedFactionContent` factions alone, for a regiment offered by its inclusion list. */
  const sharedFactionIdsFor = (meta: WahapediaRecordMeta): CanonicalId<'faction'>[] => {
    const shared = sharedFactionIdsBySourceRecordId.get(meta.sourceRecordId)
    if (shared) sharedSourceRecordIdsUsed.add(meta.sourceRecordId)
    return shared ?? []
  }
  // Reviewed Regiment of Renown classification: the kept collection datasheets become
  // `regiment-of-renown` content groups offered by their inclusion factions (see
  // CorpusRegimentOfRenown).
  const regimentsOfRenownBySourceRecordId = new Map(
    (review.regimentsOfRenown ?? []).map(entry => [entry.sourceRecordId, entry])
  )
  const matchedRegimentOfRenownSourceRecordIds = new Set<SourceRecordId>()
  const sourceMarkedRegimentOfRenownRecordIds = new Set(
    dataset.warscrolls.filter(record => record.regimentOfRenown).map(record => record.meta.sourceRecordId)
  )
  dataset.warscrolls.forEach(record => {
    const parentKind: EntityKind = isWarscrollRecord(record) ? 'warscroll' : 'content-group'
    const id = lookup(parentKind, recordPublisher(record.meta), recordAlias(record.meta))
    if (!id) return
    parentByWarscrollExternalId.set(record.id, id)
    // A faction variant copy shares its original's source record; the original keeps the entry.
    if (parentKind === 'warscroll' && !record.meta.variantFactionId) {
      warscrollIdBySourceRecordId.set(record.meta.sourceRecordId, id)
    }
    const keywordRecords = keywordsByWarscroll.get(record.id) ?? []
    const regimentRecords = regimentRecordsByWarscroll.get(record.id) ?? []
    const baseRecords = basesByWarscroll.get(record.id) ?? []
    const organisationRecords = organisationByWarscroll.get(record.id) ?? []
    const profileExists = hasBattleProfile(record)
    const keywordOverride = warscrollKeywordOverrides.get(
      overrideKey(record.meta.sourceRecordId, record.meta.variantFactionId)
    )
    const removedKeywords = new Set((keywordOverride?.remove ?? []).map(value => value.trim().toUpperCase()))
    const keywords = uniqueSorted([
      ...keywordRecords
        .map(item => [item.keyword, item.parameter].filter(Boolean).join(' ').trim().toUpperCase())
        .filter(keyword => keyword && !removedKeywords.has(keyword)),
      ...(keywordOverride?.add ?? []),
    ])
    const parentRefs = sortedSourceReferences([
      sourceReference(record.meta.sourceRecordId),
      ...keywordRecords.map(item => sourceReference(item.meta.sourceRecordId, 'normalized keyword')),
      ...regimentRecords.map(item =>
        sourceReference(item.meta.sourceRecordId, 'normalized faction availability')
      ),
      ...(!profileExists
        ? [...baseRecords, ...organisationRecords].map(item =>
            sourceReference(item.meta.sourceRecordId, 'retained on profile-less content')
          )
        : []),
      ...officialEvidenceFor(record.meta.sourceRecordId, review).map(sourceRecordId =>
        sourceReference(sourceRecordId, 'reviewed official reconciliation evidence')
      ),
      ...(record.meta.officialSourceRecordIds ?? []).map(sourceRecordId =>
        sourceReference(sourceRecordId, 'authoritative battle-profile reconciliation')
      ),
    ])
    const regimentOfRenown = record.regimentOfRenown
      ? regimentsOfRenownBySourceRecordId.get(record.meta.sourceRecordId)
      : undefined
    if (record.regimentOfRenown && !regimentOfRenown) {
      // The source datasheet classifies this record as a Regiment of Renown. Without a reviewed
      // entry it would decode as a generic supplemental content group with no availability —
      // the #1858 bug class — so generation stops until the classification is reviewed.
      diagnostics.push({
        code: 'unclassified-regiment-of-renown',
        severity: 'error',
        subject: record.meta.sourceRecordId,
        message: `Source-classified Regiment of Renown "${record.name.trim()}" has no reviewed regimentsOfRenown entry`,
      })
    }
    if (regimentOfRenown) matchedRegimentOfRenownSourceRecordIds.add(regimentOfRenown.sourceRecordId)
    /**
     * A Regiment of Renown is offered by exactly its inclusion factions (the merged availability
     * records), never by the faction whose collection page carried the kept copy: a regiment's
     * home faction is often not allowed to include it. A `regimentOfRenownOnly` datasheet (a
     * reviewed regiment-member adoption such as the Outlaw Cogforts, #2030) is fielded only
     * through its regiment's ORGANISATION block, so no faction offers it directly either.
     */
    const factionIds = uniqueSorted([
      ...(record.regimentOfRenown || record.regimentOfRenownOnly
        ? []
        : offeringFactionIdsFor(record.factionId, record.meta)),
      // An official re-publication can add an inclusion faction no secondary page carries yet
      // (October 2026: Khazalite Holds alongside the existing list, #1757).
      ...(regimentOfRenown ? sharedFactionIdsFor(record.meta) : []),
      ...regimentRecords.flatMap(item => {
        const factionId = factionByExternalId.get(item.factionId)
        return factionId ? [factionId] : []
      }),
    ])

    if (parentKind === 'warscroll') {
      entities.push({
        id: id as CanonicalId<'warscroll'>,
        kind: 'warscroll',
        revision: keywordOverride
          ? createHash('sha256')
              .update(
                [
                  entityRevision(record.meta),
                  ...keywords,
                  ...officialEvidenceFor(record.meta.sourceRecordId, review),
                ].join('\n'),
                'utf8'
              )
              .digest('hex')
          : entityRevision(record.meta),
        name: record.name.trim(),
        factionIds,
        keywords,
        characteristics: {
          move: record.move.trim(),
          save: record.save.trim(),
          control: record.control.trim(),
          health: record.health.trim(),
          ...(record.ward.trim() ? { ward: record.ward.trim() } : {}),
        },
        ...(record.profileOnly ? { rulesAvailability: 'profile-only' as const } : {}),
        rulesContextIds: contextsFor(record.meta),
        sourceRefs: parentRefs,
      } satisfies Warscroll)
    } else {
      entities.push({
        id: id as CanonicalId<'content-group'>,
        kind: 'content-group',
        revision: entityRevision(record.meta),
        name: record.name.trim(),
        groupType: regimentOfRenown ? 'regiment-of-renown' : groupType(record.role || 'supplemental-content'),
        rulesContextIds: contextsFor(record.meta),
        sourceRefs: regimentOfRenown
          ? sortedSourceReferences([
              ...parentRefs,
              ...regimentOfRenown.officialSourceRecordIds.map(officialId =>
                sourceReference(officialId, 'reviewed Regiment of Renown classification')
              ),
            ])
          : parentRefs,
      } satisfies ContentGroup)
    }
    if (!record.parentWarscrollId) {
      // A reviewed context override on one inclusion faction's availability record narrows only
      // that faction's offer (Gotrek Gurnisson leaves Fyreslayers in October 2026 but stays in its
      // 2025-26 past season); every other offer keeps the contexts its endpoints share.
      const narrowedOfferContexts = new Map(
        regimentRecords.flatMap(item => {
          const factionId = factionByExternalId.get(item.factionId)
          const overridden = availabilityContextOverrides.get(item.meta.sourceRecordId)
          return factionId && overridden ? [[factionId, overridden] as const] : []
        })
      )
      factionIds.forEach(factionId =>
        addRelationship('offers', factionId, id, narrowedOfferContexts.get(factionId))
      )
    }

    if (profileExists && parentKind === 'warscroll') {
      const profileId = lookup('battle-profile', recordPublisher(record.meta), battleProfileAlias(record)) as
        CanonicalId<'battle-profile'> | undefined
      if (profileId) {
        const points = integerValue(record.cost)
        entities.push({
          id: profileId,
          kind: 'battle-profile',
          revision: entityRevision(record.meta),
          name: `${record.name.trim()} battle profile`,
          warscrollId: id as CanonicalId<'warscroll'>,
          unitSize: integerValue(record.unitSize)!,
          ...(points === undefined ? { pointsStatus: 'not-applicable' as const } : { points }),
          baseSizes: uniqueSorted(baseRecords.map(item => normalizePlainText(item.base)).filter(Boolean)),
          regimentOptions: splitValues(record.regimentOptions),
          notes: uniqueSorted([
            ...splitNotes(record.notesHtml),
            ...(record.noReinforced ? ['This unit cannot be reinforced.'] : []),
            ...organisationRecords
              .map(item => normalizePlainText([item.unit, item.size].filter(Boolean).join(' ')))
              .filter(Boolean),
          ]),
          rulesContextIds: contextsFor(record.meta),
          sourceRefs: sortedSourceReferences([
            sourceReference(record.meta.sourceRecordId, 'normalized battle profile'),
            ...(record.meta.officialSourceRecordIds ?? []).map(sourceRecordId =>
              sourceReference(sourceRecordId, 'authoritative battle-profile fact')
            ),
            ...baseRecords.map(item => sourceReference(item.meta.sourceRecordId, 'normalized base size')),
            ...organisationRecords.map(item =>
              sourceReference(item.meta.sourceRecordId, 'normalized unit organization')
            ),
          ]),
        } satisfies BattleProfile)
        addRelationship('includes', id, profileId)
      }
    }
  })
  dataset.warscrolls.forEach(record => {
    if (!record.parentWarscrollId) return
    addRelationship(
      'includes',
      parentByWarscrollExternalId.get(record.parentWarscrollId),
      parentByWarscrollExternalId.get(record.id)
    )
  })
  dataset.warscrolls.forEach(record => {
    if (!record.regimentOfRenown) return
    const groupId = parentByWarscrollExternalId.get(record.id)
    // Buying the regiment brings its member units, so the group includes their warscrolls. A
    // regiment that generates no group has no membership to lose.
    ;(groupId ? (record.regimentOfRenownMemberIds ?? []) : []).forEach(memberId => {
      const memberWarscrollId = parentByWarscrollExternalId.get(memberId)
      if (!memberWarscrollId) {
        // A member the source merge resolved must still be a generated entity. Dropping the edge
        // silently is how the Sons of Behemat regiments lost their gargants (issue #2015).
        diagnostics.push({
          code: 'regiment-of-renown-member-dangling',
          severity: 'error',
          subject: record.meta.sourceRecordId,
          message:
            `Regiment of Renown "${record.name.trim()}" lists member dataset id "${memberId}", which no ` +
            'generated warscroll carries, so its membership edge cannot be emitted',
        })
        return
      }
      addRelationship('includes', groupId, memberWarscrollId)
    })
    ;(record.regimentOfRenownUnresolvedMembers ?? []).forEach(memberName =>
      diagnostics.push({
        code: 'regiment-of-renown-member-missing',
        severity: 'warning',
        subject: record.meta.sourceRecordId,
        message:
          `Regiment of Renown "${record.name.trim()}" member "${memberName}" has no accepted ` +
          'current warscroll datasheet, so its membership edge is omitted until one is accepted',
      })
    )
  })
  ;(review.regimentsOfRenown ?? []).forEach(entry => {
    const requiresOfficialEvidence = (entry.evidenceTier ?? 'official') === 'official'
    if (
      !matchedRegimentOfRenownSourceRecordIds.has(entry.sourceRecordId) ||
      !entry.reason.trim() ||
      (requiresOfficialEvidence && entry.officialSourceRecordIds.length === 0) ||
      (entry.variantReason !== undefined && (!requiresOfficialEvidence || !entry.variantReason.trim()))
    ) {
      diagnostics.push({
        code: 'invalid-review',
        severity: 'error',
        subject: entry.sourceRecordId,
        message:
          'Regiment of Renown classification must target an existing kept collection datasheet and cite official evidence (or declare the secondary-provisional tier); a variant choice needs a reason and the official tier',
      })
    }
    if (!sourceMarkedRegimentOfRenownRecordIds.has(entry.sourceRecordId)) {
      // Both tiers require the source datasheet's own classification: an entry targeting an
      // unmarked record is a typo or a stale pin, never a valid classification.
      diagnostics.push({
        code: 'invalid-review',
        severity: 'error',
        subject: entry.sourceRecordId,
        message:
          'Regiment of Renown classification targets a record the source pages do not classify as a Regiment of Renown',
      })
    }
  })

  const typeGroupByKey = new Map<string, CanonicalId<'content-group'>>()
  const factionAbilityTypeByKey = new Map(
    dataset.factionAbilityTypes.map(record => [`${record.factionId}:${record.id}`, record])
  )
  // Reviewed Army of Renown classification: the named faction-page ability-type groups become
  // `army-of-renown` roots that replace the faction's regular rules (see CorpusArmyOfRenown).
  const armiesOfRenownBySourceRecordId = new Map(
    (review.armiesOfRenown ?? []).map(entry => [entry.sourceRecordId, entry])
  )
  const matchedArmyOfRenownSourceRecordIds = new Set<SourceRecordId>()
  const armyOfRenownRootByTypeKey = new Map<string, CanonicalId<'content-group'>>()
  const replaceableGroupsByExternalFactionId = new Map<string, CanonicalId<'content-group'>[]>()
  const armyOfRenownRootsByExternalFactionId = new Map<string, CanonicalId<'content-group'>[]>()
  const trackReplaceable = (
    externalFactionId: string,
    id: CanonicalId<'content-group'>,
    resolvedGroupType: string
  ): void => {
    if (!ARMY_OF_RENOWN_REPLACED_GROUP_TYPES.has(resolvedGroupType)) return
    replaceableGroupsByExternalFactionId.set(externalFactionId, [
      ...(replaceableGroupsByExternalFactionId.get(externalFactionId) ?? []),
      id,
    ])
  }
  const sourceMarkedArmyOfRenownRecordIds = new Set(
    dataset.factionAbilityTypes
      .filter(record => record.armyOfRenown)
      .map(record => record.meta.sourceRecordId)
  )
  dataset.factionAbilityTypes.forEach(record => {
    const id = lookup('content-group', recordPublisher(record.meta), recordAlias(record.meta)) as
      CanonicalId<'content-group'> | undefined
    if (!id) return
    typeGroupByKey.set(`${record.factionId}:${record.id}`, id)
    const armyOfRenown = armiesOfRenownBySourceRecordId.get(record.meta.sourceRecordId)
    if (record.armyOfRenown && !armyOfRenown) {
      // The source page classifies this group as an Army of Renown. Without a reviewed entry it
      // would decode as a generic content group offering its replacement rules piecemeal — the
      // #1844 bug class — so generation stops until the classification is reviewed.
      diagnostics.push({
        code: 'unclassified-army-of-renown',
        severity: 'error',
        subject: record.meta.sourceRecordId,
        message: `Source-classified Army of Renown "${record.name.trim()}" has no reviewed armiesOfRenown entry`,
      })
    }
    if (armyOfRenown) matchedArmyOfRenownSourceRecordIds.add(armyOfRenown.sourceRecordId)
    const resolvedGroupType = armyOfRenown ? 'army-of-renown' : groupType(record.name)
    entities.push({
      id,
      kind: 'content-group',
      revision: record.meta.recordChecksum,
      name: record.name.trim(),
      groupType: resolvedGroupType,
      rulesContextIds: contextsFor(record.meta),
      sourceRefs: [
        sourceReference(record.meta.sourceRecordId),
        ...(armyOfRenown
          ? armyOfRenown.officialSourceRecordIds.map(officialId =>
              sourceReference(officialId, 'reviewed Army of Renown classification')
            )
          : []),
      ],
    } satisfies ContentGroup)
    const factionId = factionByExternalId.get(record.factionId)
    if (isMandatoryType(record.name)) addRelationship('includes', factionId, id)
    if (armyOfRenown) {
      // The root itself is the top-level choice: offered by its faction, never auto-included.
      armyOfRenownRootByTypeKey.set(`${record.factionId}:${record.id}`, id)
      armyOfRenownRootsByExternalFactionId.set(record.factionId, [
        ...(armyOfRenownRootsByExternalFactionId.get(record.factionId) ?? []),
        id,
      ])
      offeringFactionIds(record.factionId).forEach(offeringId => addRelationship('offers', offeringId, id))
      ;(armyOfRenown.offersWarscrolls ?? []).forEach(warscrollSourceRecordId => {
        const warscrollId = warscrollIdBySourceRecordId.get(warscrollSourceRecordId)
        if (!warscrollId) {
          diagnostics.push({
            code: 'invalid-review',
            severity: 'error',
            subject: armyOfRenown.sourceRecordId,
            message: `Army of Renown "${record.name.trim()}" offers ${warscrollSourceRecordId}, which no generated warscroll carries`,
          })
          return
        }
        addRelationship('offers', id, warscrollId)
      })
    }
    trackReplaceable(record.factionId, id, resolvedGroupType)
  })
  ;(review.armiesOfRenown ?? []).forEach(entry => {
    const requiresOfficialEvidence = (entry.evidenceTier ?? 'official') === 'official'
    if (
      !matchedArmyOfRenownSourceRecordIds.has(entry.sourceRecordId) ||
      !entry.reason.trim() ||
      (requiresOfficialEvidence && entry.officialSourceRecordIds.length === 0)
    ) {
      diagnostics.push({
        code: 'invalid-review',
        severity: 'error',
        subject: entry.sourceRecordId,
        message:
          'Army of Renown classification must target an existing faction ability-type group and cite official evidence (or declare the secondary-provisional tier)',
      })
    }
    if (!sourceMarkedArmyOfRenownRecordIds.has(entry.sourceRecordId)) {
      // Both tiers require the source page's own classification: an entry targeting an unmarked
      // group is a typo or a stale pin, never a valid classification.
      diagnostics.push({
        code: 'invalid-review',
        severity: 'error',
        subject: entry.sourceRecordId,
        message:
          'Army of Renown classification targets a group the source page does not classify as an Army of Renown',
      })
    }
  })
  const subtypeGroupByKey = new Map<string, CanonicalId<'content-group'>>()
  dataset.factionAbilitySubtypes.forEach(record => {
    const id = lookup('content-group', recordPublisher(record.meta), recordAlias(record.meta)) as
      CanonicalId<'content-group'> | undefined
    if (!id) return
    subtypeGroupByKey.set(`${record.factionId}:${record.id}`, id)
    const type = factionAbilityTypeByKey.get(`${record.factionId}:${record.typeId}`)
    const armyOfRenownRootId = armyOfRenownRootByTypeKey.get(`${record.factionId}:${record.typeId}`)
    // An Army of Renown subgroup keeps its real rules category (`spell-lore`, `heroic-trait`, …)
    // rather than the army-slug type, so its granted content presents inside the standard
    // category cards instead of clustering under an army card. The name stays exactly the
    // source's heading; the army context is carried by the relationship graph.
    const resolvedGroupType = armyOfRenownRootId
      ? groupType(record.name)
      : groupType(type?.name || record.name)
    entities.push({
      id,
      kind: 'content-group',
      revision: record.meta.recordChecksum,
      name: record.name.trim(),
      groupType: resolvedGroupType,
      rulesContextIds: contextsFor(record.meta),
      sourceRefs: [sourceReference(record.meta.sourceRecordId)],
    } satisfies ContentGroup)
    if (armyOfRenownRootId) {
      // An Army of Renown grants its whole rules set: every subgroup auto-applies with the root.
      addRelationship('includes', armyOfRenownRootId, id)
      return
    }
    addRelationship('includes', typeGroupByKey.get(`${record.factionId}:${record.typeId}`), id)
    if (!type || !isMandatoryType(type.name)) {
      offeringFactionIdsFor(record.factionId, record.meta).forEach(factionId =>
        addRelationship('offers', factionId, id)
      )
    }
    trackReplaceable(record.factionId, id, resolvedGroupType)
  })
  ;(review.sharedFactionContent ?? []).forEach(entry => {
    if (
      !sharedSourceRecordIdsUsed.has(entry.sourceRecordId) ||
      !factionByExternalId.has(entry.factionId) ||
      !entry.reason.trim() ||
      entry.officialSourceRecordIds.length === 0
    ) {
      diagnostics.push({
        code: 'invalid-review',
        severity: 'error',
        subject: entry.sourceRecordId,
        message:
          'Shared faction content must name an offered lore group or warscroll record, a known faction, a reason, and official evidence',
      })
    }
  })

  const generalRulesPageByExternalId = new Map(
    (dataset.generalRulesPages ?? []).map(record => [record.id, record])
  )
  const generalRuleGroupByExternalId = new Map(
    (dataset.generalRuleGroups ?? []).map(record => [record.id, record])
  )
  const generalRulesPageIdByExternalId = new Map(
    (dataset.generalRulesPages ?? []).flatMap(record => {
      const id = lookup('content-group', 'wahapedia', recordAlias(record.meta)) as
        CanonicalId<'content-group'> | undefined
      return id ? [[record.id, id] as const] : []
    })
  )
  const generalRuleGroupIdByExternalId = new Map(
    (dataset.generalRuleGroups ?? []).flatMap(record => {
      const id = lookup('content-group', 'wahapedia', recordAlias(record.meta)) as
        CanonicalId<'content-group'> | undefined
      return id ? [[record.id, id] as const] : []
    })
  )
  ;(dataset.generalRulesPages ?? []).forEach(record => {
    const id = generalRulesPageIdByExternalId.get(record.id)
    if (!id) return
    entities.push({
      id,
      kind: 'content-group',
      revision: record.meta.recordChecksum,
      name: record.title.trim(),
      groupType: 'rules-module',
      rulesContextIds: contextsFor(record.meta),
      sourceRefs: [sourceReference(record.meta.sourceRecordId, record.reason)],
    } satisfies ContentGroup)
    if (record.application === 'reference') return
    const relationshipKind = record.application === 'universal' ? 'includes' : 'offers'
    dataset.factions.forEach(faction =>
      addRelationship(relationshipKind, factionByExternalId.get(faction.id), id)
    )
  })
  ;(dataset.generalRuleGroups ?? []).forEach(record => {
    const id = generalRuleGroupIdByExternalId.get(record.id)
    if (!id) return
    entities.push({
      id,
      kind: 'content-group',
      revision: record.meta.recordChecksum,
      name: record.name.trim(),
      groupType: 'general-rules',
      rulesContextIds: contextsFor(record.meta),
      sourceRefs: [sourceReference(record.meta.sourceRecordId, record.reason)],
    } satisfies ContentGroup)
    const page = generalRulesPageByExternalId.get(record.pageId)
    const parent = record.parentId ? generalRuleGroupByExternalId.get(record.parentId) : undefined
    const containerApplication = parent?.application ?? page?.application
    const containerId = record.parentId
      ? generalRuleGroupIdByExternalId.get(record.parentId)
      : generalRulesPageIdByExternalId.get(record.pageId)
    if (record.application === containerApplication && record.application !== 'reference') {
      addRelationship('includes', containerId, id)
    } else if (record.application !== 'reference') {
      const relationshipKind = record.application === 'universal' ? 'includes' : 'offers'
      dataset.factions.forEach(faction =>
        addRelationship(relationshipKind, factionByExternalId.get(faction.id), id)
      )
    }
    if (!page) {
      diagnostics.push({
        code: 'invalid-review',
        severity: 'error',
        subject: record.meta.sourceRecordId,
        message: `General-rules group ${record.name} has no reviewed page`,
      })
    }
  })

  /**
   * Wahapedia prints the core rules' advanced sections (commands, champions, musicians, standard
   * bearers, spells, prayers, manifestations, terrain) in the sitting season's edition ("Commands
   * 2026-27" and so on), so those groups are seasonal and a past season never reaches them through
   * the core rules: a 2025-26 army lost RALLY, COUNTER-CHARGE, and the rest (#2042). Each past
   * season's own handbook page reprints the same sections as they stood that season, under the
   * same headings. Those copies are that season's core rules, so the core rules' edges to the
   * sitting season's sections are mirrored onto them, scoped to the past season alone: the
   * aggregate historical overlay on a sitting-season army must never gain a second RALLY.
   */
  const sittingSeasonContextId = reviewedRulesContexts.find(context => context.status === 'seasonal')?.id
  const htmlUrlByArtifactId = new Map(
    (dataset.htmlArtifacts ?? []).map(entry => [artifactId(entry.checksum), entry.finalUrl])
  )
  const sittingSeasonCoreRuleGroups = (dataset.generalRuleGroups ?? []).filter(record => {
    const contextIds = contextsFor(record.meta)
    return (
      generalRulesPageByExternalId.get(record.pageId)?.application === 'universal' &&
      sittingSeasonContextId !== undefined &&
      contextIds.includes(sittingSeasonContextId) &&
      !contextIds.includes(contextId)
    )
  })
  ;(review.pastSeasonContexts ?? []).forEach(season => {
    if (!sittingSeasonCoreRuleGroups.length) return
    const seasonCopiesBySection = new Map<string, WahapediaGeneralRuleGroupRecord[]>()
    ;(dataset.generalRuleGroups ?? []).forEach(record => {
      const page = generalRulesPageByExternalId.get(record.pageId)
      const url = page ? htmlUrlByArtifactId.get(page.meta.artifactId) : undefined
      if (!url || !season.historicalSourceUrlPrefixes.some(prefix => url.startsWith(prefix))) return
      const section = record.meta.section
      if (!section || !contextsFor(record.meta).includes(season.rulesContextId)) return
      seasonCopiesBySection.set(section, [...(seasonCopiesBySection.get(section) ?? []), record])
    })
    const seasonCopyOf = (record: WahapediaGeneralRuleGroupRecord) => {
      const copies = (record.meta.section && seasonCopiesBySection.get(record.meta.section)) || []
      return copies.length === 1 ? copies[0] : undefined
    }
    sittingSeasonCoreRuleGroups.forEach(record => {
      const copy = seasonCopyOf(record)
      if (!copy) {
        diagnostics.push({
          code: 'invalid-review',
          severity: 'error',
          subject: record.meta.sourceRecordId,
          message: `Past season ${season.rulesContextId} needs exactly one copy of core-rules section ${record.name}`,
        })
        return
      }
      const page = generalRulesPageByExternalId.get(record.pageId)
      const parent = record.parentId ? generalRuleGroupByExternalId.get(record.parentId) : undefined
      const containerApplication = parent?.application ?? page?.application
      // A nested section hangs off the season's copy of its parent; the parent reports a missing copy.
      const parentIsSeasonal = parent !== undefined && sittingSeasonCoreRuleGroups.includes(parent)
      const containerRecord = parentIsSeasonal ? seasonCopyOf(parent) : parent
      if (parentIsSeasonal && !containerRecord) return
      const containerId = containerRecord
        ? generalRuleGroupIdByExternalId.get(containerRecord.id)
        : generalRulesPageIdByExternalId.get(record.pageId)
      const copyId = generalRuleGroupIdByExternalId.get(copy.id)
      if (record.application === containerApplication && record.application !== 'reference') {
        addRelationship('includes', containerId, copyId, [season.rulesContextId])
      } else if (record.application !== 'reference') {
        const relationshipKind = record.application === 'universal' ? 'includes' : 'offers'
        dataset.factions.forEach(faction =>
          addRelationship(relationshipKind, factionByExternalId.get(faction.id), copyId, [
            season.rulesContextId,
          ])
        )
      }
    })
  })

  const normalizationPolicies = new Map(
    review.normalizationDiagnosticPolicies
      .filter(policy => policy.sourceRecordId)
      .map(policy => [`${policy.sourceRecordId}:${policy.code}`, policy])
  )
  const normalizationPoliciesByCode = new Map(
    review.normalizationDiagnosticPolicies
      .filter(policy => !policy.sourceRecordId)
      .map(policy => [policy.code, policy])
  )
  const timingOverrides = new Map(
    review.timingOverrides.map(override => [
      overrideKey(override.sourceRecordId, override.variantFactionId),
      override,
    ])
  )
  const abilityTextOverrides = new Map(
    (review.abilityTextOverrides ?? []).map(override => [
      overrideKey(override.sourceRecordId, override.variantFactionId),
      override,
    ])
  )
  const abilityKeywordOverrides = new Map(
    (review.abilityKeywordOverrides ?? []).map(override => [override.sourceRecordId, override])
  )
  // Keyed like overrides: a faction variant's copy shares its original's source record (#1757).
  const abilityIdBySource = new Map<string, CanonicalId<'ability'>>()
  const addAbility = (record: AbilityRecord, actor: Ability['actor']) => {
    if (ignoredSourceRecordIds.has(record.meta.sourceRecordId)) return
    const id = lookup('ability', recordPublisher(record.meta), recordAlias(record.meta)) as
      CanonicalId<'ability'> | undefined
    if (!id) return
    abilityIdBySource.set(overrideKey(record.meta.sourceRecordId, record.meta.variantFactionId), id)
    const normalized = normalizeWahapediaAbility(record, actor)
    normalized.diagnostics.forEach(diagnostic => {
      const policy =
        normalizationPolicies.get(`${record.meta.sourceRecordId}:${diagnostic.code}`) ??
        normalizationPoliciesByCode.get(diagnostic.code)
      if (!policy?.reason.trim()) {
        diagnostics.push({
          code: 'unreviewed-normalization-diagnostic',
          severity: 'error',
          subject: `${record.meta.sourceRecordId}:${diagnostic.code}`,
          message: diagnostic.message,
        })
      }
    })
    const recordOverrideKey = overrideKey(record.meta.sourceRecordId, record.meta.variantFactionId)
    const timingOverride = timingOverrides.get(recordOverrideKey)
    const textOverride = abilityTextOverrides.get(recordOverrideKey)
    const abilityKind = timingOverride?.abilityKind ?? normalized.abilityKind
    const sourceCost = abilityCost(record)
    const cost =
      textOverride && textOverride.cost !== undefined ? (textOverride.cost ?? undefined) : sourceCost
    const name = textOverride?.name ?? normalized.name
    if (
      textOverride &&
      ((textOverride.name !== undefined && textOverride.name === normalized.name) ||
        (textOverride.cost !== undefined && sameAbilityCost(textOverride.cost ?? undefined, sourceCost)))
    ) {
      // The source now prints the official name or cost itself: the override has done its job.
      diagnostics.push({
        code: 'invalid-review',
        severity: 'error',
        subject: record.meta.sourceRecordId,
        message: 'Ability override sets a name or cost the source already prints',
      })
    }
    const officialEvidence = officialEvidenceFor(record.meta.sourceRecordId, review)
    const nonReactionText = {
      ...(normalized.text.declare ? { declare: normalized.text.declare } : {}),
      effect: normalized.text.effect,
    }
    // A reviewed reaction override on a source that prints its trigger clause without the
    // "Reaction:" label keeps that clause, only when the override quotes the source condition
    // exactly; no other timing text ever becomes a trigger (#2087).
    const sourceCondition = record.conditionHtml.trim()
    const reviewedTrigger =
      timingOverride?.abilityKind === 'reaction' &&
      !normalized.text.reactionTrigger &&
      sourceCondition &&
      timingOverride.timings.some(
        timing =>
          timing.kind === 'reaction' &&
          // Or the condition behind an official `Reaction:` label the erratum adds (#1757).
          (timing.raw.trim() === sourceCondition || timing.raw.trim() === `Reaction: ${sourceCondition}`)
      )
        ? normalizeSourceText(sourceCondition).text || undefined
        : undefined
    const sourceText = reviewedTrigger
      ? { ...normalized.text, reactionTrigger: reviewedTrigger }
      : normalized.text
    const reactionText =
      !sourceText.effect && sourceText.declare
        ? {
            effect: sourceText.declare,
            ...(sourceText.reactionTrigger ? { reactionTrigger: sourceText.reactionTrigger } : {}),
          }
        : sourceText
    const text = textOverride?.text ?? (abilityKind === 'reaction' ? reactionText : nonReactionText)
    const keywordOverride = abilityKeywordOverrides.get(record.meta.sourceRecordId)
    const addedKeywords = keywordOverride?.add ?? []
    const removedKeywords = keywordOverride?.remove ?? []
    if (addedKeywords.some(keyword => normalized.keywords.includes(keyword))) {
      diagnostics.push({
        code: 'invalid-review',
        severity: 'error',
        subject: record.meta.sourceRecordId,
        message: 'Ability keyword override adds a keyword the source already prints',
      })
    }
    if (removedKeywords.some(keyword => !normalized.keywords.includes(keyword))) {
      diagnostics.push({
        code: 'invalid-review',
        severity: 'error',
        subject: record.meta.sourceRecordId,
        message: 'Ability keyword override removes a keyword the source does not print',
      })
    }
    const keywords = keywordOverride
      ? [...normalized.keywords.filter(keyword => !removedKeywords.includes(keyword)), ...addedKeywords]
      : normalized.keywords
    entities.push({
      id,
      kind: 'ability',
      revision:
        timingOverride || textOverride || keywordOverride
          ? createHash('sha256')
              .update(
                [
                  entityRevision(record.meta),
                  abilityKind,
                  JSON.stringify(timingOverride?.timings ?? normalized.timings),
                  JSON.stringify(text),
                  ...(keywordOverride ? [JSON.stringify(keywords)] : []),
                  ...(textOverride?.name !== undefined ? [`name:${name}`] : []),
                  ...(textOverride?.cost !== undefined ? [`cost:${JSON.stringify(cost ?? null)}`] : []),
                  ...officialEvidence,
                ].join('\n'),
                'utf8'
              )
              .digest('hex')
          : record.meta.recordChecksum,
      name,
      abilityKind,
      actor: normalized.actor,
      text,
      timings: timingOverride?.timings ?? normalized.timings,
      keywords,
      ...(cost ? { cost } : {}),
      rulesContextIds: contextsFor(record.meta),
      sourceRefs: sortedSourceReferences([
        sourceReference(record.meta.sourceRecordId, 'normalized reminder ability'),
        ...officialEvidence.map(sourceRecordId =>
          sourceReference(sourceRecordId, 'reviewed official reconciliation evidence')
        ),
      ]),
    } satisfies Ability)
  }
  dataset.warscrollAbilities.forEach(record => addAbility(record, 'unit'))
  dataset.factionAbilities.forEach(record => addAbility(record, 'army'))
  ;(dataset.generalRuleAbilities ?? []).forEach(record => addAbility(record, record.actor))

  dataset.warscrollAbilities.forEach(record =>
    addRelationship(
      'includes',
      parentByWarscrollExternalId.get(record.warscrollId),
      abilityIdBySource.get(overrideKey(record.meta.sourceRecordId, record.meta.variantFactionId))
    )
  )
  dataset.factionAbilities.forEach(record => {
    const abilityId = abilityIdBySource.get(
      overrideKey(record.meta.sourceRecordId, record.meta.variantFactionId)
    )
    const type = factionAbilityTypeByKey.get(`${record.factionId}:${record.typeId}`)
    const subtypeId = subtypeGroupByKey.get(`${record.factionId}:${record.subtypeId}`)
    if (subtypeId) {
      addRelationship('includes', subtypeId, abilityId)
      return
    }
    const typeId = typeGroupByKey.get(`${record.factionId}:${record.typeId}`)
    if (type && isMandatoryType(type.name)) {
      addRelationship('includes', typeId, abilityId)
      return
    }
    // An ability sitting directly on an Army of Renown root (no subgroup) applies whenever the
    // army is chosen; it must never become a faction-offered selection wrapper.
    const armyOfRenownRootId = armyOfRenownRootByTypeKey.get(`${record.factionId}:${record.typeId}`)
    if (armyOfRenownRootId) {
      addRelationship('includes', armyOfRenownRootId, abilityId)
      return
    }
    const choiceId = lookup('content-group', 'wahapedia', choiceGroupAlias(record)) as
      CanonicalId<'content-group'> | undefined
    if (!choiceId) return
    const wrapperGroupType = groupType(type?.name || record.typeName || 'other')
    entities.push({
      id: choiceId,
      kind: 'content-group',
      revision: record.meta.recordChecksum,
      // A reviewed name override renames the card players pick, not only the ability (#1757).
      name: (
        abilityTextOverrides.get(overrideKey(record.meta.sourceRecordId, record.meta.variantFactionId))
          ?.name ?? record.name
      ).trim(),
      groupType: wrapperGroupType,
      rulesContextIds: contextsFor(record.meta),
      sourceRefs: [sourceReference(record.meta.sourceRecordId, 'selection wrapper')],
    } satisfies ContentGroup)
    offeringFactionIds(record.factionId).forEach(factionId => addRelationship('offers', factionId, choiceId))
    addRelationship('includes', choiceId, abilityId)
    trackReplaceable(record.factionId, choiceId, wrapperGroupType)
  })
  // Apply the Army of Renown replacement: while a classified root is selected, every regular
  // rules-choice group of its faction is excluded (official rule: "use the faction rules on
  // these pages instead of the [faction] rules").
  armyOfRenownRootsByExternalFactionId.forEach((rootIds, externalFactionId) => {
    const replaced = replaceableGroupsByExternalFactionId.get(externalFactionId) ?? []
    rootIds.forEach(rootId => replaced.forEach(replacedId => addRelationship('excludes', rootId, replacedId)))
  })
  ;(dataset.generalRuleAbilities ?? []).forEach(record =>
    addRelationship(
      'includes',
      generalRuleGroupIdByExternalId.get(record.groupId),
      abilityIdBySource.get(overrideKey(record.meta.sourceRecordId, record.meta.variantFactionId))
    )
  )

  const weaponProfileOverrides = new Map(
    (review.weaponProfileOverrides ?? []).map(override => [override.sourceRecordId, override])
  )
  dataset.warscrollWeapons.forEach(record => {
    if (ignoredSourceRecordIds.has(record.meta.sourceRecordId)) return
    const id = lookup('weapon', recordPublisher(record.meta), recordAlias(record.meta)) as
      CanonicalId<'weapon'> | undefined
    if (!id) return
    const normalized = normalizeWahapediaWeapon(record)
    normalized.diagnostics.forEach(diagnostic => {
      const policy =
        normalizationPolicies.get(`${record.meta.sourceRecordId}:${diagnostic.code}`) ??
        normalizationPoliciesByCode.get(diagnostic.code)
      if (!policy?.reason.trim()) {
        diagnostics.push({
          code: 'unreviewed-normalization-diagnostic',
          severity: 'error',
          subject: `${record.meta.sourceRecordId}:${diagnostic.code}`,
          message: diagnostic.message,
        })
      }
    })
    if (normalized.weaponType === 'unknown') {
      diagnostics.push({
        code: 'unreviewed-normalization-diagnostic',
        severity: 'error',
        subject: `${record.meta.sourceRecordId}:unknown-weapon-type`,
        message: `Unknown weapon type ${record.weaponType}`,
      })
      return
    }
    const range = normalized.profile.range.match(/\d+/)?.[0]
    const profileOverride = weaponProfileOverrides.get(record.meta.sourceRecordId)
    const profile: Weapon['profile'] = {
      ...(range ? { rangeInches: Number.parseInt(range, 10) } : {}),
      attacks: normalized.profile.attacks.trim(),
      hit: normalized.profile.hit.trim(),
      wound: normalized.profile.wound.trim(),
      rend: normalized.profile.rend.trim(),
      damage: normalized.profile.damage.trim(),
      ...profileOverride?.profile,
    }
    const sourceIncompleteCharacteristics = Object.entries(profile)
      .filter(
        ([name, value]) =>
          name !== 'rangeInches' &&
          name !== 'sourceIncompleteCharacteristics' &&
          typeof value === 'string' &&
          !value.trim()
      )
      .map(([name]) => name) as Array<'attacks' | 'hit' | 'wound' | 'rend' | 'damage'>
    if (sourceIncompleteCharacteristics.length) {
      profile.sourceIncompleteCharacteristics = sourceIncompleteCharacteristics
    }
    const officialEvidence = officialEvidenceFor(record.meta.sourceRecordId, review)
    entities.push({
      id,
      kind: 'weapon',
      revision: profileOverride
        ? createHash('sha256')
            .update(
              [
                record.meta.recordChecksum,
                profile.rangeInches ?? '',
                profile.attacks,
                profile.hit,
                profile.wound,
                profile.rend,
                profile.damage,
                ...(profileOverride.addAbilityLabels ?? []),
                ...officialEvidence,
              ].join('\n'),
              'utf8'
            )
            .digest('hex')
        : record.meta.recordChecksum,
      name: normalized.name,
      weaponType: normalized.weaponType,
      profile,
      keywords: weaponKeywords([...normalized.abilityLabels, ...(profileOverride?.addAbilityLabels ?? [])]),
      rulesContextIds: contextsFor(record.meta),
      sourceRefs: sortedSourceReferences([
        sourceReference(record.meta.sourceRecordId, 'normalized weapon profile'),
        ...officialEvidence.map(sourceRecordId =>
          sourceReference(sourceRecordId, 'reviewed official weapon profile evidence')
        ),
      ]),
    } satisfies Weapon)
    addRelationship('includes', parentByWarscrollExternalId.get(record.warscrollId), id)
  })

  const entityById = new Map(entities.map(entity => [entity.id, entity]))
  const rulesContexts: RulesContext[] = reviewedRulesContexts.map(context => ({
    ...context,
    publicationIds: uniqueSorted(
      entities
        .filter(
          (entity): entity is Publication =>
            entity.kind === 'publication' && entity.rulesContextIds.includes(context.id)
        )
        .map(entity => entity.id)
    ),
  }))
  const contextIdsWithStatus = (status: RulesContext['status']) =>
    new Set(rulesContexts.filter(context => context.status === status).map(context => context.id))
  const currentContextIdSet = contextIdsWithStatus('current')
  const historicalContextIdSet = contextIdsWithStatus('historical')
  const contextualRelationships = relationships.flatMap(relationship => {
    const from = entityById.get(relationship.from)
    const to = entityById.get(relationship.to)
    if (!from || !to) return [relationship]
    if (relationship.kind === 'excludes') {
      // A replacement crosses contexts: the builder's Legends/historical overlays let a
      // current-context army see other contexts' content, so an Army of Renown's exclusion stays
      // applicable wherever either endpoint exists — an intersection would silently drop the
      // exclusion of exactly the overlay content it must suppress.
      return [
        {
          ...relationship,
          rulesContextIds: uniqueSorted([...from.rulesContextIds, ...to.rulesContextIds]),
        },
      ]
    }
    if (
      relationship.kind === 'includes' &&
      from.kind === 'content-group' &&
      from.groupType === 'regiment-of-renown' &&
      to.kind === 'warscroll'
    ) {
      // Buying a regiment brings its members wherever the regiment is offered. A regiment the
      // official profiles retired to the historical context still brings its member, whose own
      // warscroll stays current; an intersection would drop the edge (the #2015 bug class).
      return [{ ...relationship, rulesContextIds: uniqueSorted(from.rulesContextIds) }]
    }
    if (
      relationship.kind === 'offers' &&
      from.kind === 'faction' &&
      to.kind === 'content-group' &&
      to.groupType === 'regiment-of-renown'
    ) {
      // The official inclusion list decides which factions a regiment serves; a faction's own
      // contexts only record where its own content lives. Historical content is an overlay on a
      // current army, so an inclusion faction fielded in current play still offers a regiment the
      // official profiles retired to the historical context even when it has no historical content
      // of its own (Stumblefoot Gargant for Beasts of Chaos and Daughters of Khaine, #1757).
      // Every other context still intersects, as does a reviewed narrowing of this one offer.
      const fromContextIds = new Set(from.rulesContextIds)
      const fieldedInCurrentPlay = from.rulesContextIds.some(id => currentContextIdSet.has(id))
      const offeredContextIds = to.rulesContextIds.filter(
        id =>
          (fromContextIds.has(id) || (fieldedInCurrentPlay && historicalContextIdSet.has(id))) &&
          (!relationship.rulesContextIds || relationship.rulesContextIds.includes(id))
      )
      return offeredContextIds.length
        ? [{ ...relationship, rulesContextIds: uniqueSorted(offeredContextIds) }]
        : []
    }
    const toContextIds = new Set(to.rulesContextIds)
    const sharedContextIds = from.rulesContextIds.filter(
      id =>
        toContextIds.has(id) && (!relationship.rulesContextIds || relationship.rulesContextIds.includes(id))
    )
    return sharedContextIds.length
      ? [{ ...relationship, rulesContextIds: uniqueSorted(sharedContextIds) }]
      : []
  })
  const meaningfulKinds = new Set<ContentEntity['kind']>(['ability', 'battle-profile', 'warscroll', 'weapon'])
  const outgoingByEntityId = new Map<CanonicalId, ContentRelationship[]>()
  contextualRelationships.forEach(relationship =>
    outgoingByEntityId.set(relationship.from, [
      ...(outgoingByEntityId.get(relationship.from) ?? []),
      relationship,
    ])
  )
  const hasMeaningfulContent = (entityId: CanonicalId, visited = new Set<CanonicalId>()): boolean => {
    if (visited.has(entityId)) return false
    const entity = entityById.get(entityId)
    if (!entity) return false
    if (meaningfulKinds.has(entity.kind)) return true
    visited.add(entityId)
    return (outgoingByEntityId.get(entityId) ?? [])
      .filter(relationship => relationship.kind === 'includes' || relationship.kind === 'requires')
      .some(relationship => hasMeaningfulContent(relationship.to, new Set(visited)))
  }
  const selectableRelationships = contextualRelationships.filter(relationship => {
    if (relationship.kind !== 'offers') return true
    const target = entityById.get(relationship.to)
    return target?.kind !== 'content-group' || hasMeaningfulContent(target.id)
  })
  const catalog: Aos4Catalog = {
    schemaVersion: AOS4_CATALOG_SCHEMA_VERSION,
    generatedAt: review.generatedAt,
    rulesContexts,
    sourceArtifacts: sourceArtifacts(dataset, review),
    sourceRecords: sourceRecords(
      dataset,
      review,
      rulesContextIdsBySourceRecord,
      officialRulesContextIdsBySourceRecord
    ),
    entities: entities.sort(
      (left, right) => left.kind.localeCompare(right.kind) || left.id.localeCompare(right.id)
    ),
    relationships: selectableRelationships.sort((left, right) => left.id.localeCompare(right.id)),
  }
  const currentSourceRecordIds = new Set(catalog.sourceRecords.map(record => record.id))
  const dispositions: SourceDisposition[] = review.ignoredSourceRecords
    .filter(disposition => currentSourceRecordIds.has(disposition.sourceRecordId))
    .map(disposition => ({
      sourceRecordId: disposition.sourceRecordId,
      status: 'ignored' as const,
      reason: disposition.reason,
    }))
    .sort((left, right) => left.sourceRecordId.localeCompare(right.sourceRecordId))
  const supersededSourceRecords = supersededSourceRecordDisposition(dataset, review)
  const status = diagnostics.some(diagnostic => diagnostic.severity === 'error') ? 'blocked' : 'strict-pass'
  const countKind = (kind: ContentEntity['kind']): number =>
    catalog.entities.filter(entity => entity.kind === kind).length

  return {
    catalog,
    diagnostics: diagnostics.sort(
      (left, right) =>
        left.code.localeCompare(right.code) ||
        left.subject.localeCompare(right.subject) ||
        left.message.localeCompare(right.message)
    ),
    dispositions,
    supersededSourceRecords,
    summary: {
      schemaVersion: 1,
      status,
      revision: review.revision,
      attribution: WAHAPEDIA_ATTRIBUTION,
      factions: countKind('faction'),
      publications: countKind('publication'),
      warscrolls: countKind('warscroll'),
      battleProfiles: countKind('battle-profile'),
      abilities: countKind('ability'),
      weapons: countKind('weapon'),
      contentGroups: countKind('content-group'),
      relationships: catalog.relationships.length,
      sourceArtifacts: catalog.sourceArtifacts.length,
      sourceRecords: catalog.sourceRecords.length,
      ignoredSourceRecords: dispositions.length + supersededSourceRecords.count,
    },
  }
}
