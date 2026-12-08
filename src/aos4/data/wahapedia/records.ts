import type { AbilityActor, ArtifactId, SourceRecordId } from '../../domain'
import type { ArtifactManifestEntry } from '../manifest'
import type { WahapediaExportFileName } from './exportCatalog'

export type WahapediaSourceFileName =
  | WahapediaExportFileName
  | 'WahapediaRules.html'
  | 'BSDataLibrary.cat'
  | 'BSDataCatalogue.cat'
  | 'GamesWorkshopSpearhead.pdf'
  | 'GamesWorkshopBattleProfiles.pdf'
  | 'GamesWorkshopRules.pdf'
  | 'GamesWorkshopArticle.html'

export interface WahapediaExportInput {
  bytes: Uint8Array
  artifact: ArtifactManifestEntry
}

export type WahapediaExportInputs = Partial<Record<WahapediaExportFileName, WahapediaExportInput>>

export interface WahapediaRecordMeta {
  file: WahapediaSourceFileName
  row: number
  artifactId: ArtifactId
  sourceRecordId: SourceRecordId
  recordChecksum: string
  section?: string
  rulesContextKind?: 'standard' | 'seasonal' | 'spearhead' | 'legends' | 'historical'
  rulesContextKinds?: Array<'standard' | 'seasonal' | 'spearhead' | 'legends' | 'historical'>
  identitySourceRecordId?: SourceRecordId
  officialSourceRecordIds?: SourceRecordId[]
  /**
   * Set on a reviewed faction variant (#1757): a copy of this record another faction offers with
   * its own identity, so overrides scoped to that faction never touch the original record.
   */
  variantFactionId?: string
}

export interface WahapediaFactionRecord {
  id: string
  name: string
  link: string
  meta: WahapediaRecordMeta
}

export interface WahapediaSourceRecord {
  id: string
  name: string
  type: string
  edition: string
  version: string
  errataDate: string
  errataLink: string
  meta: WahapediaRecordMeta
}

export interface WahapediaWarscrollRecord {
  id: string
  parentWarscrollId?: string
  /**
   * The source datasheet classifies this record as a Regiment of Renown (issue #1858). Set by the
   * current-HTML merge from the datasheet's `•REGIMENT OF RENOWN•` marker; generation fails
   * closed until a reviewed `regimentsOfRenown` classification covers the record.
   */
  regimentOfRenown?: true
  /** Merged dataset ids of the member warscrolls the regiment's ORGANISATION block links. */
  regimentOfRenownMemberIds?: string[]
  /** ORGANISATION members whose linked datasheet is absent from the accepted current pages. */
  regimentOfRenownUnresolvedMembers?: string[]
  /**
   * The datasheet is fielded only through a Regiment of Renown's ORGANISATION block, so no faction
   * offers it directly (the Outlaw Cogfort datasheets, #2030). Set by the current-HTML merge from
   * a reviewed `adoptedWarscrolls` entry with `availability: 'regiment-of-renown'`.
   */
  regimentOfRenownOnly?: true
  /**
   * Reviewed profile-only unit (#1757): selectable from its official battle-profile row alone; no
   * accepted source carries its rules, so it has no abilities, weapons or characteristics.
   */
  profileOnly?: true
  name: string
  factionId: string
  sourceId: string
  legendHtml: string
  regimentOptions: string
  notesHtml: string
  descriptionHtml: string
  role: string
  virtual: boolean | null
  noReinforced: boolean | null
  link: string
  move: string
  save: string
  control: string
  health: string
  ward: string
  unitSize: string
  cost: string
  meta: WahapediaRecordMeta
}

export interface WahapediaAbilityFields {
  line: string
  name: string
  descriptionHtml: string
  legendHtml: string
  abilityType: string
  isReaction: boolean | null
  conditionHtml: string
  keywordsHtml: string
  abilityPhase: string
  pointsType: string
  points: string
  /** A rule the current HTML prints as prose with no timing bar (#2095). */
  prose?: true
}

export interface WahapediaWarscrollAbilityRecord extends WahapediaAbilityFields {
  warscrollId: string
  meta: WahapediaRecordMeta
}

export interface WahapediaFactionAbilityRecord extends WahapediaAbilityFields {
  factionId: string
  typeId: string
  typeName: string
  subtypeId: string
  subtypeName: string
  meta: WahapediaRecordMeta
}

export interface WahapediaWarscrollWeaponRecord {
  warscrollId: string
  line: string
  name: string
  range: string
  attacks: string
  hit: string
  wound: string
  rend: string
  damage: string
  weaponType: string
  abilitiesHtml: string
  hasBattleDamage: boolean | null
  meta: WahapediaRecordMeta
}

export interface WahapediaWarscrollKeywordRecord {
  warscrollId: string
  keyword: string
  isFactionKeyword: boolean | null
  parameter: string
  meta: WahapediaRecordMeta
}

export interface WahapediaWarscrollBaseRecord {
  warscrollId: string
  line: string
  model: string
  base: string
  meta: WahapediaRecordMeta
}

export interface WahapediaWarscrollOrganisationRecord {
  warscrollId: string
  line: string
  unit: string
  size: string
  meta: WahapediaRecordMeta
}

export interface WahapediaRegimentOfRenownFactionRecord {
  warscrollId: string
  factionId: string
  meta: WahapediaRecordMeta
}

export interface WahapediaFactionAbilityTypeRecord {
  factionId: string
  id: string
  name: string
  descriptionHtml: string
  /**
   * Carried from the decoded faction-page section when the source itself classifies the group as
   * an Army of Renown (see WahapediaHtmlFactionGroupRecord.armyOfRenown). Absent on export-derived
   * records. Generation cross-checks the reviewed `armiesOfRenown` classification against it.
   */
  armyOfRenown?: true
  meta: WahapediaRecordMeta
}

export interface WahapediaFactionAbilitySubtypeRecord {
  factionId: string
  id: string
  name: string
  typeId: string
  descriptionHtml: string
  legendHtml: string
  meta: WahapediaRecordMeta
}

export type WahapediaGeneralRulesApplication = 'universal' | 'optional' | 'reference'

export interface WahapediaGeneralRulesPageRecord {
  id: string
  title: string
  application: WahapediaGeneralRulesApplication
  reason: string
  meta: WahapediaRecordMeta
}

export interface WahapediaGeneralRuleGroupRecord {
  id: string
  pageId: string
  name: string
  parentId?: string
  application: WahapediaGeneralRulesApplication
  reason: string
  meta: WahapediaRecordMeta
}

export interface WahapediaGeneralRuleAbilityRecord extends WahapediaAbilityFields {
  groupId: string
  actor: AbilityActor
  meta: WahapediaRecordMeta
}

export interface WahapediaLastUpdateRecord {
  raw: string
  instant: string | null
  meta: WahapediaRecordMeta
}

export interface WahapediaDataset {
  artifacts: Partial<Record<WahapediaExportFileName, ArtifactManifestEntry>>
  htmlArtifacts?: ArtifactManifestEntry[]
  supersededMetas?: WahapediaRecordMeta[]
  factions: WahapediaFactionRecord[]
  sources: WahapediaSourceRecord[]
  warscrolls: WahapediaWarscrollRecord[]
  warscrollAbilities: WahapediaWarscrollAbilityRecord[]
  warscrollWeapons: WahapediaWarscrollWeaponRecord[]
  warscrollKeywords: WahapediaWarscrollKeywordRecord[]
  warscrollBases: WahapediaWarscrollBaseRecord[]
  warscrollOrganisation: WahapediaWarscrollOrganisationRecord[]
  regimentOfRenownFactions: WahapediaRegimentOfRenownFactionRecord[]
  factionAbilityTypes: WahapediaFactionAbilityTypeRecord[]
  factionAbilitySubtypes: WahapediaFactionAbilitySubtypeRecord[]
  factionAbilities: WahapediaFactionAbilityRecord[]
  generalRulesPages?: WahapediaGeneralRulesPageRecord[]
  generalRuleGroups?: WahapediaGeneralRuleGroupRecord[]
  generalRuleAbilities?: WahapediaGeneralRuleAbilityRecord[]
  lastUpdate?: WahapediaLastUpdateRecord
}

export type WahapediaDiagnosticCode =
  | 'missing-export-file'
  | 'invalid-utf8'
  | 'header-drift'
  | 'row-column-count'
  | 'unterminated-quoted-field'
  | 'unexpected-character-after-quote'
  | 'missing-required-field'
  | 'invalid-boolean'
  | 'invalid-last-update'
  | 'invalid-source-date'
  | 'duplicate-record-key'
  | 'duplicate-identical-record'
  | 'empty-association-record'
  | 'missing-faction'
  | 'missing-source'
  | 'missing-warscroll'
  | 'missing-ability-type'
  | 'missing-ability-subtype'
  | 'denormalized-name-mismatch'
  | 'unknown-vocabulary'
  | 'polluted-marker'
  | 'source-newer-than-export-marker'

export interface WahapediaDiagnostic {
  code: WahapediaDiagnosticCode
  severity: 'warning' | 'error'
  file: WahapediaSourceFileName
  message: string
  row?: number
  field?: string
  value?: string
}

export interface WahapediaDecodeResult {
  dataset: WahapediaDataset
  diagnostics: WahapediaDiagnostic[]
}
