import { applyFactionVariants } from './factionVariants'
import { createHash } from 'node:crypto'
import { mergeOfficialProfileOnlyWarscrolls } from '../data/gamesWorkshop/profileOnlyMerge'
import { mergeOfficialWarscrollPages } from '../data/gamesWorkshop/officialWarscrollMerge'
import { extractOfficialWarscrollPage } from '../data/gamesWorkshop/scourgeWarscroll'
import { mergeOfficialUniversalCards } from '../data/gamesWorkshop/universalCardsMerge'
import { extractUniversalCards } from '../data/gamesWorkshop/universalManifestations'
import { extractOfficialRegimentOfRenownPage } from '../data/gamesWorkshop/rulesOfRenown'
import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  BSDATA_ADAPTER_VERSION,
  createArtifactCache,
  artifactChecksum,
  assertArtifactChecksum,
  createArtifactManifest,
  extractBsDataFactionOptions,
  extractBsDataRegimentsOfRenown,
  bsDataOfficialVariant,
  extractBsDataWarscrolls,
  extractGamesWorkshopBattleProfileSupplement,
  extractGamesWorkshopBattleProfiles,
  createPdfJsDocumentLoader,
  extractGamesWorkshopPdfText,
  GAMES_WORKSHOP_ARTICLE_ADAPTER_VERSION,
  readGamesWorkshopArticle,
  extractGamesWorkshopSpearheads,
  mergeOfficialSpearheads,
  type OfficialSpearheadSourceInput,
  mergeBsDataFactionOptions,
  mergeBsDataRegimentsOfRenown,
  mergeBsDataWarscrolls,
  type BsDataCommunitySourceInput,
  type BsDataFactionOptionSourceInput,
  type BsDataRegimentOfRenownSourceInput,
  dedupeWahapediaRegimentOfRenownPages,
  factionRootWarscrollScope,
  filterNativeWahapediaFactionWarscrolls,
  mergeCurrentWahapediaWarscrollPages,
  parseWahapediaFactionHtml,
  parseWahapediaFactionRootWarscrollsHtml,
  parseWahapediaRulesHtml,
  parseWahapediaWarscrollCollectionHtml,
  parseWahapediaWarscrollHtml,
  type ArtifactManifest,
  type ArtifactManifestEntry,
  type ArtifactCache,
  type GamesWorkshopBattleProfileFact,
  type WahapediaHtmlFactionPageRecord,
  type WahapediaHtmlReconciliation,
  type WahapediaHtmlRulesPageRecord,
  type WahapediaHtmlWarscrollRecord,
} from '../data'
import {
  WAHAPEDIA_EXPORT_FILES,
  decodeWahapediaExports,
  type WahapediaDecodeResult,
  type WahapediaExportInputs,
} from '../data/wahapedia'
import {
  armyFactions,
  sourceRecordId,
  validateCatalog,
  type Aos4Catalog,
  type CanonicalId,
  type Faction,
  type RulesContextId,
  type SourceRecordId,
} from '../domain'
import type { Aos4FactionIndex } from '../generated/corpus/factionIndex'
import { runCertificationCheck } from '../review/certificationCommand'
import { resolveSelection } from '../select'
import {
  buildAos4Corpus,
  createCorpusIdentityRegistry,
  type CorpusReview,
  legendsWarscrollOverrideIds,
} from './corpus'
import { validateIdentityRegistry, type IdentityRegistry } from './identityRegistry'
import { validateGenerationIntegrity } from './integrity'
import { loadProfileOnlyDeviationLedger, profileOnlyGateIssues } from './profileOnlyGate'
import {
  canonicalOfficialProfileName,
  createOfficialBattleProfileCatalog,
  type ReviewedOfficialBattleProfileFact,
} from './officialBattleProfiles'
import { createRuntimeProjection, serializeRuntimeProjection } from './runtimeProjection'
import { serializeAuditCatalog, stableCompactJson, stableJson } from './serialization'
import {
  ACCEPTED_MANIFEST_PATH,
  ACCEPTED_RECONCILIATION_REPORT_PATH,
  ACCEPTED_REVIEW_PATH,
  ACCEPTED_SUMMARY_REPORT_PATH,
} from '../data/acceptedRevision'

const DEFAULT_ACCEPTED_MANIFEST = ACCEPTED_MANIFEST_PATH
const DEFAULT_REVIEW = ACCEPTED_REVIEW_PATH
const DEFAULT_IDENTITIES = path.join('data', 'aos4', 'identities', 'corpus.json')
const DEFAULT_AUDIT_CATALOG = path.join('data', 'aos4', 'catalog', 'catalog.json')
const DEFAULT_OFFICIAL_BATTLE_PROFILES = path.join('data', 'aos4', 'catalog', 'official-battle-profiles.json')
const DEFAULT_RUNTIME = path.join('src', 'aos4', 'generated', 'corpus', 'runtime.json')
/**
 * The runtime projection also ships split in two, plus a faction index, so the app can render its
 * army selector and parse only the half it renders from. These are derived from the same
 * projection `runtime.json` serializes, and are additive: `runtime.json` keeps its path and bytes
 * because accepted certification evidence pins it by both.
 */
const DEFAULT_RUNTIME_CORE = path.join('src', 'aos4', 'generated', 'corpus', 'runtime.core.json')
const DEFAULT_RUNTIME_SOURCES = path.join('src', 'aos4', 'generated', 'corpus', 'runtime.sources.json')
const DEFAULT_FACTION_INDEX = path.join('src', 'aos4', 'generated', 'corpus', 'faction-index.json')
const DEFAULT_DEFAULTS = path.join('src', 'aos4', 'generated', 'corpus', 'defaults.json')
const DEFAULT_REPORT = ACCEPTED_SUMMARY_REPORT_PATH
const DEFAULT_RECONCILIATION = ACCEPTED_RECONCILIATION_REPORT_PATH
const DEFAULT_CACHE = path.join('.cache', 'aos4', 'artifacts')
const DEFAULT_BETA_READINESS = path.join('data', 'aos4', 'certifications', 'beta.json')
const DEFAULT_PROFILE_ONLY_DEVIATIONS = path.join('data', 'aos4', 'reviews', 'profile-only-deviations.json')

interface CorpusCommandArguments {
  acceptedManifestPath: string
  reviewPath: string
  identitiesPath: string
  auditCatalogPath: string
  officialBattleProfilesPath: string
  runtimePath: string
  runtimeCorePath: string
  runtimeSourcesPath: string
  factionIndexPath: string
  defaultsPath: string
  reportPath: string
  reconciliationPath: string
  profileOnlyDeviationsPath: string
  cacheDirectory: string
  initializeIdentities: boolean
  candidate: boolean
  write: boolean
}

interface CorpusBetaReadinessResult {
  ok: boolean
  status: 'pass' | 'blocked' | 'stale'
}

export const assertCorpusWriteWorkflow = (
  arguments_: Pick<CorpusCommandArguments, 'candidate' | 'write'>
): void => {
  if (arguments_.write && !arguments_.candidate) {
    throw new Error('Writing corpus outputs requires the explicit --candidate workflow')
  }
}

export const assertAcceptedCorpusBetaReadiness = async (
  hasBetaReadiness: boolean,
  candidate: boolean,
  check: () => Promise<CorpusBetaReadinessResult>
): Promise<void> => {
  if (candidate) return
  if (!hasBetaReadiness) {
    throw new Error(
      'Accepted corpus beta readiness is missing; use the explicit --candidate workflow until automated verification passes'
    )
  }
  const readiness = await check()
  if (!readiness.ok || readiness.status !== 'pass') {
    throw new Error(`Accepted corpus beta readiness is ${readiness.status}`)
  }
}

interface GeneratedProduct {
  path: string
  bytes: string
}

export interface AcceptedCorpusSourceArguments {
  acceptedManifestPath: string
  reviewPath: string
  cacheDirectory: string
}

export interface AcceptedCorpusSourceData {
  manifest: ArtifactManifest
  review: CorpusReview
  acceptedDecoded: WahapediaDecodeResult
  decoded: WahapediaDecodeResult
  officialBattleProfiles: {
    effective: GamesWorkshopBattleProfileFact[]
    reviewed: ReviewedOfficialBattleProfileFact[]
  }
  reconciliation: WahapediaHtmlReconciliation
  officialPageTextBySourceRecordId: Map<string, string>
}

export const officialSourceRecordContexts = (
  review: CorpusReview,
  records: ReviewedOfficialBattleProfileFact[]
): Map<SourceRecordId, RulesContextId[]> => {
  const contexts = [review.rulesContext, ...(review.additionalRulesContexts ?? [])]
  const contextById = new Map(contexts.map(context => [context.id, context]))
  const documentBySourceRecordId = new Map(
    review.officialDocuments.flatMap(document =>
      document.sourceRecords.map(record => [record.id, document] as const)
    )
  )
  const result = new Map<SourceRecordId, Set<RulesContextId>>()
  records.forEach(record => {
    const document = documentBySourceRecordId.get(record.fact.sourceRecordId)
    if (!document) {
      throw new Error(`Official fact references an unknown source record: ${record.fact.sourceRecordId}`)
    }
    const applicable = document.rulesContextIds.filter(contextId => {
      const context = contextById.get(contextId)
      if (!context) return false
      if (record.fact.context === 'legends') return context.status === 'legends'
      if (record.fact.context === 'seasonal') return context.status === 'seasonal'
      return (
        context.mode === 'standard' &&
        (context.status === 'current' ||
          context.status === 'seasonal' ||
          context.status === 'past-season' ||
          context.status === 'historical')
      )
    })
    if (!applicable.length) {
      throw new Error(
        `Official fact ${record.fact.factChecksum} has no applicable rules context in its document`
      )
    }
    const current = result.get(record.fact.sourceRecordId) ?? new Set()
    applicable.forEach(contextId => current.add(contextId))
    result.set(record.fact.sourceRecordId, current)
  })
  return new Map(
    Array.from(result, ([sourceRecordId, contextIds]) => [sourceRecordId, Array.from(contextIds).sort()])
  )
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

const readJson = async (filePath: string): Promise<unknown> =>
  JSON.parse(await readFile(filePath, 'utf8')) as unknown

const collectGarbage = (): void => {
  const runtime = globalThis as typeof globalThis & { gc?: () => void }
  runtime.gc?.()
}

const loadManifest = async (filePath: string): Promise<ArtifactManifest> => {
  const value = await readJson(filePath)
  if (!isRecord(value) || value.schemaVersion !== 1 || !Array.isArray(value.artifacts)) {
    throw new Error(`Accepted manifest ${filePath} has an incompatible schema`)
  }
  const artifacts = value.artifacts.map((artifact, index) => {
    if (
      !isRecord(artifact) ||
      typeof artifact.requestUrl !== 'string' ||
      typeof artifact.finalUrl !== 'string' ||
      !Array.isArray(artifact.redirectChain) ||
      artifact.redirectChain.some(item => typeof item !== 'string') ||
      typeof artifact.retrievedAt !== 'string' ||
      typeof artifact.adapterVersion !== 'string' ||
      typeof artifact.mediaType !== 'string' ||
      typeof artifact.byteLength !== 'number' ||
      typeof artifact.checksum !== 'string'
    ) {
      throw new Error(`Accepted manifest artifact ${index + 1} is invalid`)
    }
    return artifact as unknown as ArtifactManifestEntry
  })
  return createArtifactManifest(artifacts)
}

const loadReview = async (filePath: string): Promise<CorpusReview> => {
  const value = await readJson(filePath)
  if (
    !isRecord(value) ||
    value.schemaVersion !== 1 ||
    typeof value.revision !== 'string' ||
    typeof value.generatedAt !== 'string' ||
    !isRecord(value.rulesContext) ||
    !Array.isArray(value.approvedFactionIds) ||
    !Array.isArray(value.decoderDiagnosticPolicies) ||
    !Array.isArray(value.normalizationDiagnosticPolicies) ||
    !Array.isArray(value.ignoredSourceRecords) ||
    !Array.isArray(value.timingOverrides) ||
    !Array.isArray(value.officialDocuments) ||
    (value.universalFactionContent !== undefined && !Array.isArray(value.universalFactionContent))
  ) {
    throw new Error(`Corpus review ${filePath} has an incompatible schema`)
  }
  return value as unknown as CorpusReview
}

const loadIdentities = async (filePath: string): Promise<IdentityRegistry> => {
  const value = await readJson(filePath)
  if (!isRecord(value) || value.schemaVersion !== 1 || !Array.isArray(value.entries)) {
    throw new Error(`Identity registry ${filePath} has an incompatible schema`)
  }
  return value as unknown as IdentityRegistry
}

const artifactForWahapediaFile = (
  manifest: ArtifactManifest,
  file: (typeof WAHAPEDIA_EXPORT_FILES)[number]
): ArtifactManifestEntry => {
  const matching = manifest.artifacts.filter(
    artifact =>
      artifact.adapterVersion === 'wahapedia-export/1' &&
      new URL(artifact.requestUrl).pathname.endsWith(`/${file}`)
  )
  if (matching.length !== 1) {
    throw new Error(`Accepted manifest must contain exactly one Wahapedia artifact for ${file}`)
  }
  return matching[0]
}

const loadWahapediaInputs = async (
  manifest: ArtifactManifest,
  cache: ArtifactCache
): Promise<WahapediaExportInputs> => {
  const entries = await Promise.all(
    WAHAPEDIA_EXPORT_FILES.map(async file => {
      const artifact = artifactForWahapediaFile(manifest, file)
      const bytes = await cache.get(artifact.checksum)
      if (!bytes) {
        throw new Error(`Accepted artifact ${artifact.checksum} is missing from the local cache`)
      }
      assertArtifactChecksum(bytes, artifact.checksum, 'cache-corrupt')
      if (bytes.byteLength !== artifact.byteLength) {
        throw new Error(`Accepted artifact ${artifact.checksum} has an unexpected byte length`)
      }
      return [file, { bytes, artifact }] as const
    })
  )
  return Object.fromEntries(entries) as WahapediaExportInputs
}

const verifyAcceptedArtifacts = async (manifest: ArtifactManifest, cache: ArtifactCache): Promise<void> => {
  for (const artifact of manifest.artifacts) {
    const bytes = await cache.get(artifact.checksum)
    if (!bytes) {
      throw new Error(`Accepted artifact ${artifact.checksum} is missing from the local cache`)
    }
    assertArtifactChecksum(bytes, artifact.checksum, 'cache-corrupt')
    if (bytes.byteLength !== artifact.byteLength) {
      throw new Error(`Accepted artifact ${artifact.checksum} has an unexpected byte length`)
    }
  }
}

const OFFICIAL_MEDIA_TYPE_BY_ADAPTER: Record<string, string> = {
  'games-workshop-pdf/1': 'application/pdf',
  [GAMES_WORKSHOP_ARTICLE_ADAPTER_VERSION]: 'text/html',
}

const isArticle = (document: CorpusReview['officialDocuments'][number]): boolean =>
  document.artifact.adapterVersion === GAMES_WORKSHOP_ARTICLE_ADAPTER_VERSION

export const validateOfficialDocuments = (manifest: ArtifactManifest, review: CorpusReview): void => {
  const acceptedByChecksum = new Map(manifest.artifacts.map(artifact => [artifact.checksum, artifact]))
  const acceptedRulesContextIds = new Set([
    review.rulesContext.id,
    ...(review.additionalRulesContexts ?? []).map(context => context.id),
  ])
  review.officialDocuments.forEach(document => {
    const accepted = acceptedByChecksum.get(document.artifact.checksum)
    const reviewed = document.artifact
    if (
      !accepted ||
      accepted.requestUrl !== reviewed.requestUrl ||
      accepted.finalUrl !== reviewed.finalUrl ||
      accepted.redirectChain.join('|') !== reviewed.redirectChain.join('|') ||
      accepted.retrievedAt !== reviewed.retrievedAt ||
      !Object.hasOwn(OFFICIAL_MEDIA_TYPE_BY_ADAPTER, accepted.adapterVersion) ||
      accepted.adapterVersion !== reviewed.adapterVersion ||
      accepted.mediaType !== OFFICIAL_MEDIA_TYPE_BY_ADAPTER[accepted.adapterVersion] ||
      accepted.mediaType !== reviewed.mediaType ||
      accepted.byteLength !== reviewed.byteLength ||
      accepted.checksum !== reviewed.checksum ||
      accepted.etag !== reviewed.etag ||
      accepted.lastModified !== reviewed.lastModified
    ) {
      throw new Error(`Official document ${document.title} is not pinned in the accepted manifest`)
    }
    // An article previews single cards: it is never a points document or a page-read PDF.
    if (
      isArticle(document)
        ? document.documentKind !== 'reference' ||
          document.sourceRecords.some(record => record.page !== undefined || !record.section)
        : document.sourceRecords.some(record => record.page === undefined)
    ) {
      throw new Error(`Official document ${document.title} has source records of the wrong kind`)
    }
    if (
      !Array.isArray(document.rulesContextIds) ||
      !document.rulesContextIds.length ||
      new Set(document.rulesContextIds).size !== document.rulesContextIds.length ||
      document.rulesContextIds.some(contextId => !acceptedRulesContextIds.has(contextId))
    ) {
      throw new Error(`Official document ${document.title} has invalid reviewed rules contexts`)
    }
  })
  const reviewedChecksums = new Set(review.officialDocuments.map(document => document.artifact.checksum))
  const unreviewed = manifest.artifacts.filter(
    artifact =>
      Object.hasOwn(OFFICIAL_MEDIA_TYPE_BY_ADAPTER, artifact.adapterVersion) &&
      !reviewedChecksums.has(artifact.checksum)
  )
  if (unreviewed.length) {
    throw new Error(
      `Accepted official artifacts are missing review metadata: ${unreviewed
        .map(artifact => artifact.checksum)
        .join(', ')}`
    )
  }
}

const validateCommunityWarscrollSources = (manifest: ArtifactManifest, review: CorpusReview): void => {
  const acceptedByChecksum = new Map(manifest.artifacts.map(artifact => [artifact.checksum, artifact]))
  const sources = review.communityWarscrollSources ?? []
  sources.forEach(source => {
    const accepted = acceptedByChecksum.get(source.artifact.checksum)
    const reviewed = source.artifact
    if (
      !accepted ||
      accepted.requestUrl !== reviewed.requestUrl ||
      accepted.finalUrl !== reviewed.finalUrl ||
      accepted.redirectChain.join('|') !== reviewed.redirectChain.join('|') ||
      accepted.retrievedAt !== reviewed.retrievedAt ||
      accepted.adapterVersion !== BSDATA_ADAPTER_VERSION ||
      accepted.mediaType !== reviewed.mediaType ||
      accepted.byteLength !== reviewed.byteLength ||
      accepted.checksum !== reviewed.checksum
    ) {
      throw new Error(`Community warscroll source ${source.title} is not pinned in the accepted manifest`)
    }
  })
  const reviewedChecksums = new Set(sources.map(source => source.artifact.checksum))
  const unreviewed = manifest.artifacts.filter(
    artifact =>
      artifact.adapterVersion === BSDATA_ADAPTER_VERSION && !reviewedChecksums.has(artifact.checksum)
  )
  if (unreviewed.length) {
    throw new Error(
      `Accepted community artifacts are missing review metadata: ${unreviewed
        .map(artifact => artifact.checksum)
        .join(', ')}`
    )
  }
}

const extractCommunityWarscrollFacts = async (
  review: CorpusReview,
  cache: ArtifactCache
): Promise<BsDataCommunitySourceInput[]> => {
  const inputs: BsDataCommunitySourceInput[] = []
  for (const source of review.communityWarscrollSources ?? []) {
    const bytes = await cache.get(source.artifact.checksum)
    if (!bytes) throw new Error(`Community artifact ${source.artifact.checksum} is missing`)
    const extracted = extractBsDataWarscrolls(
      bytes,
      source.artifact.checksum,
      Array.from(new Set(source.units.map(unit => unit.name)))
    )
    const errors = extracted.diagnostics.filter(diagnostic => diagnostic.severity === 'error')
    if (errors.length) {
      throw new Error(
        `Community warscroll extraction failed for ${source.title}:\n${errors
          .map(diagnostic => `- ${diagnostic.code}: ${diagnostic.message}`)
          .join('\n')}`
      )
    }
    // A community fact enters generation only when its reviewed section and checksum both pin the
    // extracted content exactly; a drifted transcription must fail closed, never silently update.
    const facts = source.units.map(unit => {
      const entry = extracted.facts.find(candidate => candidate.name === unit.name)
      const fact =
        entry && unit.officialName && !unit.context
          ? bsDataOfficialVariant(entry, source.artifact.checksum, unit.officialName)
          : entry
      if (!fact || fact.section !== unit.section || fact.factChecksum !== unit.recordChecksum) {
        throw new Error(
          `Community warscroll ${unit.name} no longer matches its reviewed section or checksum ` +
            `(${fact ? `${fact.section} ${fact.factChecksum}` : 'not extracted'})`
        )
      }
      if (unit.renamesFrom && !unit.replacesSourceRecordId) {
        throw new Error(
          `Community warscroll ${unit.name} records a rename without a replacesSourceRecordId pin; ` +
            'a rename is only meaningful on a reviewed datasheet replacement'
        )
      }
      return fact
    })
    const replacesBySection = Object.fromEntries(
      source.units.flatMap(unit =>
        unit.replacesSourceRecordId ? [[unit.section, unit.replacesSourceRecordId] as const] : []
      )
    )
    const renamesBySection = Object.fromEntries(
      source.units.flatMap(unit => (unit.renamesFrom ? [[unit.section, unit.renamesFrom] as const] : []))
    )
    const terrainAnchorSections = source.units
      .filter(unit => unit.anchor === 'faction-terrain')
      .map(unit => unit.section)
    const seasonalOfficialNamesBySection = Object.fromEntries(
      source.units.flatMap(unit =>
        unit.context === 'seasonal' ? [[unit.section, unit.officialName ?? unit.name] as const] : []
      )
    )
    const legendsSections = source.units.filter(unit => unit.context === 'legends').map(unit => unit.section)
    inputs.push({
      artifact: source.artifact,
      repository: source.repository,
      facts,
      officialSourceRecordIds: source.officialSourceRecordIds,
      ...(Object.keys(replacesBySection).length ? { replacesBySection } : {}),
      ...(Object.keys(renamesBySection).length ? { renamesBySection } : {}),
      ...(terrainAnchorSections.length ? { terrainAnchorSections } : {}),
      ...(source.faction ? { faction: source.faction } : {}),
      ...(Object.keys(seasonalOfficialNamesBySection).length ? { seasonalOfficialNamesBySection } : {}),
      ...(legendsSections.length ? { legendsSections } : {}),
    })
  }
  return inputs
}

const extractCommunityFactionOptionFacts = async (
  review: CorpusReview,
  cache: ArtifactCache
): Promise<BsDataFactionOptionSourceInput[]> => {
  const inputs: BsDataFactionOptionSourceInput[] = []
  for (const source of review.communityWarscrollSources ?? []) {
    const options = source.factionOptions ?? []
    if (!options.length) continue
    const bytes = await cache.get(source.artifact.checksum)
    if (!bytes) throw new Error(`Community artifact ${source.artifact.checksum} is missing`)
    const extracted = extractBsDataFactionOptions(
      bytes,
      source.artifact.checksum,
      options.map(option => ({
        name: option.name,
        optionType: option.optionType,
        groupName: option.groupName,
        ...(option.faction ? { faction: option.faction } : {}),
        ...(option.typeSourceRecordId ? { typeSourceRecordId: option.typeSourceRecordId } : {}),
        ...(option.groupId ? { groupId: option.groupId } : {}),
      }))
    )
    const errors = extracted.diagnostics.filter(diagnostic => diagnostic.severity === 'error')
    if (errors.length) {
      throw new Error(
        `Community faction-option extraction failed for ${source.title}:\n${errors
          .map(diagnostic => `- ${diagnostic.code}: ${diagnostic.message}`)
          .join('\n')}`
      )
    }
    // A community fact enters generation only when its reviewed section and checksum both pin the
    // extracted content exactly; a drifted transcription must fail closed, never silently update.
    options.forEach(option => {
      const fact = extracted.facts.find(candidate => candidate.name === option.name)
      if (!fact || fact.section !== option.section || fact.factChecksum !== option.recordChecksum) {
        throw new Error(
          `Community faction option ${option.name} no longer matches its reviewed section or checksum ` +
            `(${fact ? `${fact.section} ${fact.factChecksum}` : 'not extracted'})`
        )
      }
    })
    const createsTypeSections = options.filter(option => option.createsType).map(option => option.section)
    const seasonalSections = options
      .filter(option => option.context === 'seasonal')
      .map(option => option.section)
    const armyOfRenownSections = Object.fromEntries(
      options.flatMap(option => (option.armyOfRenown ? [[option.section, option.armyOfRenown]] : []))
    )
    const officialNamesBySection = Object.fromEntries(
      options.flatMap(option => (option.officialName ? [[option.section, option.officialName]] : []))
    )
    const joinsBySection = Object.fromEntries(
      options.flatMap(option =>
        option.joinsSourceRecordId ? [[option.section, option.joinsSourceRecordId] as const] : []
      )
    )
    inputs.push({
      artifact: source.artifact,
      repository: source.repository,
      facts: extracted.facts,
      officialSourceRecordIds: source.officialSourceRecordIds,
      ...(source.faction ? { faction: source.faction } : {}),
      ...(createsTypeSections.length ? { createsTypeSections } : {}),
      ...(seasonalSections.length ? { seasonalSections } : {}),
      ...(source.armyOfRenown ? { armyOfRenown: source.armyOfRenown } : {}),
      ...(Object.keys(armyOfRenownSections).length ? { armyOfRenownSections } : {}),
      officialNamesBySection,
      joinsBySection,
    })
  }
  return inputs
}

const extractCommunityRegimentOfRenownFacts = async (
  review: CorpusReview,
  cache: ArtifactCache
): Promise<BsDataRegimentOfRenownSourceInput[]> => {
  const inputs: BsDataRegimentOfRenownSourceInput[] = []
  for (const source of review.communityWarscrollSources ?? []) {
    const regiments = source.regimentsOfRenown ?? []
    if (!regiments.length) continue
    const bytes = await cache.get(source.artifact.checksum)
    if (!bytes) throw new Error(`Community artifact ${source.artifact.checksum} is missing`)
    const extracted = extractBsDataRegimentsOfRenown(
      bytes,
      source.artifact.checksum,
      regiments.map(regiment => ({ name: regiment.name }))
    )
    const errors = extracted.diagnostics.filter(diagnostic => diagnostic.severity === 'error')
    if (errors.length) {
      throw new Error(
        `Community Regiment of Renown extraction failed for ${source.title}:\n${errors
          .map(diagnostic => `- ${diagnostic.code}: ${diagnostic.message}`)
          .join('\n')}`
      )
    }
    // A community fact enters generation only when its reviewed section and checksum both pin the
    // extracted content exactly; a drifted transcription must fail closed, never silently update.
    regiments.forEach(regiment => {
      const fact = extracted.facts.find(candidate => candidate.name === regiment.name)
      if (!fact || fact.section !== regiment.section || fact.factChecksum !== regiment.recordChecksum) {
        throw new Error(
          `Community Regiment of Renown ${regiment.name} no longer matches its reviewed section or checksum ` +
            `(${fact ? `${fact.section} ${fact.factChecksum}` : 'not extracted'})`
        )
      }
    })
    inputs.push({
      artifact: source.artifact,
      repository: source.repository,
      facts: extracted.facts,
      officialSourceRecordIds: source.officialSourceRecordIds,
      ...(source.faction ? { faction: source.faction } : {}),
    })
  }
  return inputs
}

const loadWahapediaHtmlPages = async (
  manifest: ArtifactManifest,
  review: CorpusReview,
  cache: ArtifactCache
): Promise<{
  warscrolls: WahapediaHtmlWarscrollRecord[]
  factions: WahapediaHtmlFactionPageRecord[]
  rules: WahapediaHtmlRulesPageRecord[]
}> => {
  const artifacts = manifest.artifacts.filter(artifact => artifact.adapterVersion === 'wahapedia-html/1')
  const expected = review.currentWahapediaHtml?.expectedArtifacts ?? 0
  if (artifacts.length !== expected) {
    throw new Error(
      `Accepted Wahapedia HTML artifact count ${artifacts.length} does not match reviewed count ${expected}`
    )
  }
  const factionArtifacts = artifacts.filter(artifact =>
    /^\/aos4\/factions\/[^/]+\/$/i.test(new URL(artifact.finalUrl).pathname)
  )
  const expectedFactionArtifacts = review.currentWahapediaHtml?.expectedFactionArtifacts ?? 0
  if (factionArtifacts.length !== expectedFactionArtifacts) {
    throw new Error(
      `Accepted Wahapedia faction artifact count ${factionArtifacts.length} does not match reviewed count ${expectedFactionArtifacts}`
    )
  }
  const collectionArtifacts = artifacts.filter(artifact =>
    new URL(artifact.finalUrl).pathname.endsWith('/warscrolls.html')
  )
  const expectedCollectionArtifacts = review.currentWahapediaHtml?.expectedCollectionArtifacts ?? 0
  if (collectionArtifacts.length !== expectedCollectionArtifacts) {
    throw new Error(
      `Accepted Wahapedia collection artifact count ${collectionArtifacts.length} does not match reviewed count ${expectedCollectionArtifacts}`
    )
  }
  const rulesArtifacts = artifacts.filter(artifact =>
    /^\/aos4\/the-rules\/[^/]+\/$/i.test(new URL(artifact.finalUrl).pathname)
  )
  const expectedRulesArtifacts = review.currentWahapediaHtml?.expectedRulesArtifacts ?? 0
  if (rulesArtifacts.length !== expectedRulesArtifacts) {
    throw new Error(
      `Accepted Wahapedia rules artifact count ${rulesArtifacts.length} does not match reviewed count ${expectedRulesArtifacts}`
    )
  }
  const pages: WahapediaHtmlWarscrollRecord[] = []
  const factions: WahapediaHtmlFactionPageRecord[] = []
  const rules: WahapediaHtmlRulesPageRecord[] = []
  let factionRootWarscrolls = 0
  let warningCount = 0
  const wahapediaPageUrls = artifacts.map(artifact => artifact.finalUrl)
  const adoptionsByUrl = new Map<
    string,
    Array<{ name: string; reason: string; availability?: 'regiment-of-renown' }>
  >()
  ;(review.currentWahapediaHtml?.adoptedWarscrolls ?? []).forEach(adoption => {
    if (
      !adoption.name.trim() ||
      !adoption.reason.trim() ||
      !adoption.officialSourceRecordIds.length ||
      (adoption.availability !== undefined && adoption.availability !== 'regiment-of-renown')
    ) {
      throw new Error(`Adopted warscroll review entry for ${adoption.url} is malformed`)
    }
    adoptionsByUrl.set(adoption.url, [
      ...(adoptionsByUrl.get(adoption.url) ?? []),
      { name: adoption.name, reason: adoption.reason, availability: adoption.availability },
    ])
  })
  for (const artifact of artifacts) {
    const bytes = await cache.get(artifact.checksum)
    if (!bytes) throw new Error(`Wahapedia HTML artifact ${artifact.checksum} is missing`)
    const isFactionPage = /^\/aos4\/factions\/[^/]+\/$/i.test(new URL(artifact.finalUrl).pathname)
    const isCollectionPage = new URL(artifact.finalUrl).pathname.endsWith('/warscrolls.html')
    const isRulesPage = /^\/aos4\/the-rules\/[^/]+\/$/i.test(new URL(artifact.finalUrl).pathname)
    const factionPage = isFactionPage ? parseWahapediaFactionHtml({ bytes, artifact }) : undefined
    const rulesPage = isRulesPage ? parseWahapediaRulesHtml({ bytes, artifact }) : undefined
    const collectionPage = isCollectionPage
      ? parseWahapediaWarscrollCollectionHtml({ bytes, artifact })
      : undefined
    const warscrollPage =
      !isFactionPage && !isCollectionPage && !isRulesPage
        ? parseWahapediaWarscrollHtml({ bytes, artifact })
        : undefined
    const factionRoot = isFactionPage
      ? parseWahapediaFactionRootWarscrollsHtml(
          { bytes, artifact },
          factionRootWarscrollScope(artifact.finalUrl, wahapediaPageUrls)
        )
      : undefined
    const diagnostics = [
      ...(factionPage?.diagnostics ?? []),
      ...(rulesPage?.diagnostics ?? []),
      ...(collectionPage?.diagnostics ?? []),
      ...(warscrollPage?.diagnostics ?? []),
      ...(factionRoot?.diagnostics ?? []),
    ]
    warningCount += diagnostics.filter(diagnostic => diagnostic.severity === 'warning').length
    const adoptions = isCollectionPage ? (adoptionsByUrl.get(artifact.finalUrl) ?? []) : []
    const parsedPages = collectionPage
      ? filterNativeWahapediaFactionWarscrolls(
          collectionPage.pages,
          new Set(adoptions.map(adoption => adoption.name))
        )
      : []
    // An adoption must keep matching exactly one datasheet the native filter would otherwise drop;
    // a stale entry (renamed, removed, or now keyed native) fails closed for review.
    adoptions.forEach(adoption => {
      const withoutAdoptions = collectionPage
        ? filterNativeWahapediaFactionWarscrolls(collectionPage.pages)
        : []
      const adopted = parsedPages.filter(
        page => page.recordKind === 'warscroll' && page.name === adoption.name
      )
      if (
        adopted.length !== 1 ||
        withoutAdoptions.some(page => page.recordKind === 'warscroll' && page.name === adoption.name)
      ) {
        throw new Error(
          `Adopted warscroll ${adoption.name} no longer matches exactly one non-native datasheet on ${artifact.finalUrl}`
        )
      }
      if (adoption.availability === 'regiment-of-renown') {
        // Fielded only through a Regiment of Renown's ORGANISATION block: generation must not
        // offer the datasheet directly (the Outlaw Cogfort datasheets, #2030).
        adopted[0].regimentOfRenownOnly = true
      }
    })
    if (
      (isFactionPage && !factionPage?.page) ||
      (isRulesPage && !rulesPage?.page) ||
      (!isFactionPage && !isCollectionPage && !isRulesPage && !warscrollPage?.page) ||
      (isCollectionPage && !parsedPages.length) ||
      diagnostics.some(diagnostic => diagnostic.severity === 'error')
    ) {
      throw new Error(
        `Wahapedia HTML parsing failed for ${artifact.finalUrl}: ${diagnostics
          .map(diagnostic => `${diagnostic.code}: ${diagnostic.message}`)
          .join('; ')}`
      )
    }
    if (isFactionPage) {
      factions.push(factionPage!.page!)
      pages.push(...(factionRoot?.pages ?? []))
      factionRootWarscrolls += factionRoot?.pages.filter(page => page.recordKind === 'warscroll').length ?? 0
    } else if (isRulesPage) {
      rules.push(rulesPage!.page!)
    } else if (isCollectionPage) {
      pages.push(...parsedPages)
    } else {
      pages.push(warscrollPage!.page!)
    }
    collectGarbage()
  }
  // Every collection republishes each Regiment of Renown its faction may include; collapse the
  // copies to one record per regiment before merging, and count any cross-copy rules drift the
  // dedupe surfaced against the reviewed warning gate. A reviewed variant choice keeps the copy
  // that matches the official text over a stale majority.
  const dedupedRegiments = dedupeWahapediaRegimentOfRenownPages(
    pages,
    new Set(
      (review.regimentsOfRenown ?? [])
        .filter(entry => entry.variantReason !== undefined)
        .map(entry => entry.sourceRecordId)
    )
  )
  const dedupeErrors = dedupedRegiments.diagnostics.filter(diagnostic => diagnostic.severity === 'error')
  if (dedupeErrors.length) {
    throw new Error(
      `Regiment of Renown dedupe failed: ${dedupeErrors
        .map(diagnostic => `${diagnostic.code}: ${diagnostic.message}`)
        .join('; ')}`
    )
  }
  pages.length = 0
  pages.push(...dedupedRegiments.pages)
  warningCount += dedupedRegiments.diagnostics.filter(diagnostic => diagnostic.severity === 'warning').length

  const reviewedHtml = review.currentWahapediaHtml
  const warscrolls = pages.filter(page => page.recordKind === 'warscroll').length
  const checks = [
    ['warscrolls', warscrolls, reviewedHtml?.expectedWarscrolls],
    ['faction-root warscrolls', factionRootWarscrolls, reviewedHtml?.expectedFactionRootWarscrolls],
    [
      'faction groups',
      factions.reduce((sum, page) => sum + page.groups.length, 0),
      reviewedHtml?.expectedFactionGroups,
    ],
    [
      'faction abilities',
      factions.reduce((sum, page) => sum + page.abilities.length, 0),
      reviewedHtml?.expectedFactionAbilities,
    ],
    [
      'rules groups',
      rules.reduce((sum, page) => sum + page.groups.length, 0),
      reviewedHtml?.expectedRulesGroups,
    ],
    [
      'rules abilities',
      rules.reduce((sum, page) => sum + page.abilities.length, 0),
      reviewedHtml?.expectedRulesAbilities,
    ],
    ['warnings', warningCount, reviewedHtml?.expectedWarnings],
  ] as const
  checks.forEach(([label, actual, expectedCount]) => {
    if (expectedCount !== undefined && actual !== expectedCount) {
      throw new Error(
        `Accepted Wahapedia ${label} count ${actual} does not match reviewed count ${expectedCount}`
      )
    }
  })
  return { warscrolls: pages, factions, rules }
}

/**
 * The newer official publication wins (source-of-truth policy): a supplement's rows supersede the
 * main document's rows for the same regiment (or the same faction's units) only when the
 * supplement is newer, and a newer main document supersedes an older supplement's rows (the
 * 28 October 2026 core Battle Profiles over the 14 October Khazalite Holds supplement, #1757).
 * Documents are ordered by their reviewed official publicationDate; a document without one fails.
 */
export const resolveBattleProfilePrecedence = (
  extractedByDocument: Array<{
    document: Pick<
      CorpusReview['officialDocuments'][number],
      'artifact' | 'documentKind' | 'title' | 'publicationDate'
    >
    facts: GamesWorkshopBattleProfileFact[]
  }>,
  supplementFactions: ReadonlySet<string>
): { effective: GamesWorkshopBattleProfileFact[]; reviewed: ReviewedOfficialBattleProfileFact[] } => {
  // Ordered by the reviewed official publication date (the downloads catalog's date for the
  // re-publication), never by network metadata: a document without one, or two documents printing
  // the same row on the same date, cannot be ordered and fail closed.
  const publishedAt = (
    document: Pick<CorpusReview['officialDocuments'][number], 'publicationDate' | 'title'>
  ): number => {
    const value = /^\d{4}-\d{2}-\d{2}$/.test(document.publicationDate ?? '')
      ? Date.parse(`${document.publicationDate}T00:00:00Z`)
      : Number.NaN
    if (Number.isNaN(value)) {
      throw new Error(
        `Battle-profile document ${document.title} has no reviewed publicationDate to order it by`
      )
    }
    return value
  }
  const rowKey = (fact: GamesWorkshopBattleProfileFact): string =>
    fact.kind === 'regiment-of-renown'
      ? `regiment:${canonicalOfficialProfileName(fact.name)}`
      : `faction:${fact.faction}`
  const newestByKind = (kind: 'battle-profiles' | 'battle-profile-supplement') => {
    const newest = new Map<string, number>()
    extractedByDocument
      .filter(entry => entry.document.documentKind === kind)
      .forEach(({ document, facts }) =>
        facts.forEach(fact => {
          const key = rowKey(fact)
          newest.set(key, Math.max(newest.get(key) ?? 0, publishedAt(document)))
        })
      )
    return newest
  }
  const newestSupplement = newestByKind('battle-profile-supplement')
  const newestMain = newestByKind('battle-profiles')
  const effective: GamesWorkshopBattleProfileFact[] = []
  const reviewed: ReviewedOfficialBattleProfileFact[] = []
  for (const { document, facts } of extractedByDocument) {
    facts.forEach(fact => {
      const key = rowKey(fact)
      const covered = fact.kind === 'regiment-of-renown' || supplementFactions.has(fact.faction)
      const rival = (document.documentKind === 'battle-profiles' ? newestSupplement : newestMain).get(key)
      if (covered && rival === publishedAt(document)) {
        throw new Error(
          `Battle-profile row ${fact.name} is printed by a main document and a supplement on the same date`
        )
      }
      const superseded = covered && (rival ?? 0) > publishedAt(document)
      reviewed.push({
        artifactChecksum: document.artifact.checksum,
        documentTitle: document.title,
        status: superseded ? 'superseded' : 'effective',
        fact,
      })
      if (!superseded) effective.push(fact)
    })
  }
  return { effective, reviewed }
}

const extractOfficialBattleProfileFacts = async (
  review: CorpusReview,
  cache: ArtifactCache
): Promise<{
  effective: GamesWorkshopBattleProfileFact[]
  reviewed: ReviewedOfficialBattleProfileFact[]
}> => {
  const supplementFactions = new Set(
    review.officialDocuments
      .filter(document => document.documentKind === 'battle-profile-supplement')
      .map(document => document.faction)
      .filter((faction): faction is string => Boolean(faction))
  )
  const extractedByDocument: Array<{
    document: CorpusReview['officialDocuments'][number]
    facts: GamesWorkshopBattleProfileFact[]
  }> = []
  for (const document of review.officialDocuments) {
    if (
      document.documentKind !== 'battle-profiles' &&
      document.documentKind !== 'battle-profile-supplement'
    ) {
      continue
    }
    const bytes = await cache.get(document.artifact.checksum)
    if (!bytes) throw new Error(`Official artifact ${document.artifact.checksum} is missing`)
    const extracted =
      document.documentKind === 'battle-profiles'
        ? await extractGamesWorkshopBattleProfiles(bytes, document.artifact.checksum)
        : await extractGamesWorkshopBattleProfileSupplement(
            bytes,
            document.artifact.checksum,
            document.faction ?? ''
          )
    if (extracted.diagnostics.some(diagnostic => diagnostic.severity === 'error')) {
      throw new Error(`Battle-profile extraction failed for ${document.title}`)
    }
    extractedByDocument.push({ document, facts: extracted.facts })
  }
  const { effective, reviewed } = resolveBattleProfilePrecedence(extractedByDocument, supplementFactions)
  return { effective, reviewed }
}

/**
 * Reads each reviewed official Spearhead pack and fails closed unless the extracted armies match
 * their pinned checksums and every unplaced fragment has a reviewed disposition.
 */
/**
 * Official Rules of Renown pages read into the Regiment of Renown merge (#1757): the page prints the
 * rules text the community catalogue used to supply, and the official battle-profile row still
 * establishes the name, points, inclusion and members.
 */
const extractOfficialRegimentOfRenownSources = (
  review: CorpusReview,
  pageTextBySourceRecordId: ReadonlyMap<string, string>
): BsDataRegimentOfRenownSourceInput[] =>
  (review.officialRegimentOfRenownSources ?? []).map(source => {
    const document = review.officialDocuments.find(
      candidate => candidate.artifact.checksum === source.artifactChecksum
    )
    if (!document) {
      throw new Error(
        `Official Rules of Renown ${source.artifactChecksum} is not a reviewed official document`
      )
    }
    const entries = Object.entries(source.pages)
    if (!entries.length) throw new Error(`Official Rules of Renown ${document.title} names no regiments`)
    const officialSourceRecordIds: SourceRecordId[] = []
    const facts = entries.map(([name, page]) => {
      const record = document.sourceRecords.find(candidate => candidate.page === page)
      const text = record ? pageTextBySourceRecordId.get(record.id) : undefined
      if (!record || text === undefined) {
        throw new Error(`Official Rules of Renown ${document.title} page ${page} is not reviewed evidence`)
      }
      officialSourceRecordIds.push(record.id)
      const fact = extractOfficialRegimentOfRenownPage(
        { page, text, pageSourceRecordId: record.id },
        source.artifactChecksum
      )
      if (
        fact.name.replace(/[^a-z0-9]/gi, '').toLowerCase() !== name.replace(/[^a-z0-9]/gi, '').toLowerCase()
      ) {
        throw new Error(`Official Rules of Renown page ${page} prints ${fact.name}, not the reviewed ${name}`)
      }
      return fact
    })
    return {
      artifact: document.artifact,
      repository: 'games-workshop-rules-of-renown',
      facts,
      officialSourceRecordIds,
      faction: source.faction,
      publisher: 'games-workshop' as const,
    }
  })

const squashText = (value: string): string => value.replace(/[^A-Za-z0-9]/g, '').toUpperCase()

/**
 * Official faction-pack options transcribed by review (#1757). Every transcribed field must appear in
 * the cited page's extracted text, so a transcription can only restate what the page prints.
 */
export const extractOfficialFactionOptionSources = (
  review: CorpusReview,
  pageTextBySourceRecordId: ReadonlyMap<string, string>
): BsDataFactionOptionSourceInput[] =>
  (review.officialFactionOptionSources ?? []).map(source => {
    const document = review.officialDocuments.find(
      candidate => candidate.artifact.checksum === source.artifactChecksum
    )
    const record = document?.sourceRecords.find(
      candidate => (candidate.page ?? candidate.section) === source.page
    )
    const text = record ? pageTextBySourceRecordId.get(record.id) : undefined
    if (!document || !record || text === undefined) {
      throw new Error(
        `Official faction options ${source.artifactChecksum} page ${source.page} are not reviewed evidence`
      )
    }
    const page = squashText(text)
    const checksumOf = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
    const facts = source.options.map(option => {
      const abilities = option.abilities.map((ability, index) => {
        // An article card must be exactly the reviewed ability, line for line and in order. The only other
        // line allowed is one flavour sentence under the title: a label, title or timing there is rejected.
        if (isArticle(document)) {
          const cost = ability.costValue === undefined ? '' : ` (${ability.costValue})`
          const lines = text
            .split('\n')
            .filter((line, position) => position !== 3 || !/^[^:]+[.!?]$/.test(line))
          const expected = [
            option.name.toUpperCase(),
            ability.timing,
            `${ability.name.toUpperCase()}${cost}`,
            ...(ability.declare ? [`Declare: ${ability.declare}`] : []),
            `Effect: ${ability.effect}`,
            ...(ability.keywords.length ? [`KEYWORDS: ${ability.keywords.join(', ').toUpperCase()}`] : []),
          ]
          const mismatch = Array.from({ length: Math.max(lines.length, expected.length) }).findIndex(
            (_, position) => lines[position] !== expected[position]
          )
          if (mismatch >= 0) {
            throw new Error(
              `Official option ${option.name} ability ${ability.name} does not match its ${document.title} card: ` +
                `expected ${expected[mismatch] ?? 'no more lines'}, printed ${lines[mismatch] ?? 'no more lines'}`
            )
          }
        }
        ;[ability.name, ability.timing, ability.declare, ability.effect, ...ability.keywords].forEach(
          value => {
            if (value && !page.includes(squashText(value))) {
              throw new Error(
                `Official option ${option.name} ability ${ability.name} is not printed on ${document.title} page ${source.page}`
              )
            }
          }
        )
        const kind: 'passive' | 'prayer' | 'spell' | 'activated' =
          ability.timing === 'Passive'
            ? 'passive'
            : ability.keywords.includes('Prayer')
              ? 'prayer'
              : ability.keywords.includes('Spell')
                ? 'spell'
                : 'activated'
        return {
          line: index + 1,
          name: ability.name,
          kind,
          timing: ability.timing,
          ...(ability.declare ? { declare: ability.declare } : {}),
          effect: ability.effect,
          keywords: ability.keywords,
          ...(ability.costValue !== undefined ? { costValue: ability.costValue } : {}),
          sourceRecordId: sourceRecordId(
            'games-workshop',
            `${source.artifactChecksum}:${option.section}:ability:${index + 1}`
          ),
          recordChecksum: checksumOf(ability),
        }
      })
      return {
        kind: 'faction-option' as const,
        optionType: option.optionType,
        name: option.name,
        section: option.section,
        groupName: option.groupName,
        abilities,
        sourceRecordId: sourceRecordId('games-workshop', `${source.artifactChecksum}:${option.section}`),
        factChecksum: checksumOf({ name: option.name, abilities: option.abilities }),
      }
    })
    return {
      artifact: document.artifact,
      repository: 'games-workshop-faction-pack',
      facts,
      officialSourceRecordIds: [record.id, ...source.officialSourceRecordIds],
      faction: source.faction,
      createsTypeSections: source.options.filter(option => option.createsType).map(option => option.section),
      seasonalSections: source.options
        .filter(option => option.context === 'seasonal')
        .map(option => option.section),
      publisher: 'games-workshop' as const,
    }
  })

/**
 * A reviewed faction page the CSV exports do not list yet joins the decoded factions under its
 * reviewed id (#1757). Fails closed unless exactly one decoded faction page carries the name, no
 * export faction has it, and the id is unused.
 */
const withFactionsWithoutExport = (
  dataset: WahapediaDecodeResult['dataset'],
  review: CorpusReview,
  factionPages: Array<{ factionName: string; sourceUrl: string }>,
  manifest: { artifacts: Array<{ finalUrl: string; checksum: string }> }
): WahapediaDecodeResult['dataset'] => {
  const entries = review.currentWahapediaHtml?.factionsWithoutExport ?? []
  if (!entries.length) return dataset
  const canonicalName = (value: string) => value.replace(/[^a-z0-9]/gi, '').toLowerCase()
  const factions = [...dataset.factions]
  entries.forEach(entry => {
    const pages = factionPages.filter(page => canonicalName(page.factionName) === canonicalName(entry.name))
    if (pages.length !== 1) {
      throw new Error(`Reviewed export-less faction ${entry.name} matches ${pages.length} faction pages`)
    }
    if (factions.some(faction => canonicalName(faction.name) === canonicalName(entry.name))) {
      throw new Error(`Reviewed export-less faction ${entry.name} is already an export faction`)
    }
    if (factions.some(faction => faction.id === entry.factionId)) {
      throw new Error(`Reviewed export-less faction id ${entry.factionId} is already in use`)
    }
    const url = pages[0].sourceUrl
    const artifact = manifest.artifacts.find(candidate => candidate.finalUrl === url)
    if (!artifact) throw new Error(`Reviewed export-less faction ${entry.name} page ${url} is not pinned`)
    const value = { id: entry.factionId, name: entry.name, link: url }
    const recordId = sourceRecordId('wahapedia', `html:${url}#faction`)
    factions.push({
      ...value,
      meta: {
        file: 'WahapediaRules.html',
        row: 0,
        artifactId: `artifact:sha256:${artifact.checksum}`,
        sourceRecordId: recordId,
        identitySourceRecordId: recordId,
        recordChecksum: createHash('sha256').update(JSON.stringify(value), 'utf8').digest('hex'),
        section: 'faction',
      },
    } as unknown as (typeof factions)[number])
  })
  return { ...dataset, factions }
}

/** Reviewed official warscroll pages (#1757), each read from its pinned artifact. */
const extractOfficialWarscrollSources = async (review: CorpusReview, cache: ArtifactCache) => {
  const sources: Parameters<typeof mergeOfficialWarscrollPages>[2] = []
  for (const entry of review.officialWarscrollPages ?? []) {
    const document = review.officialDocuments.find(
      candidate => candidate.artifact.checksum === entry.artifactChecksum
    )
    if (!document?.sourceRecords.some(record => record.page === entry.page)) {
      throw new Error(`Official warscroll ${entry.name} cites an unreviewed page ${entry.page}`)
    }
    const bytes = await cache.get(entry.artifactChecksum)
    if (!bytes) throw new Error(`Official artifact ${entry.artifactChecksum} is missing`)
    const section = `official-warscroll:${entry.faction}:${entry.context}:${entry.printedTitle}`
      .normalize('NFKD')
      .replace(/[’']/g, '')
      .replace(/[^A-Za-z0-9:]+/g, '-')
      .toLowerCase()
    sources.push({
      entry,
      warscroll: await extractOfficialWarscrollPage(bytes, entry.page, entry.printedTitle, section),
    })
  }
  return sources
}

/** Reviewed official universal cards (#1757), each read whole from its pinned artifact. */
const extractOfficialUniversalCardSources = async (review: CorpusReview, cache: ArtifactCache) => {
  const sources: Parameters<typeof mergeOfficialUniversalCards>[1] = []
  for (const entry of review.officialUniversalCardSources ?? []) {
    const document = review.officialDocuments.find(
      candidate => candidate.artifact.checksum === entry.artifactChecksum
    )
    const pages = [...entry.lores, ...entry.manifestations, ...entry.artefactGroups].flatMap(
      card => card.pages
    )
    if (!document || pages.some(page => !document.sourceRecords.some(record => record.page === page))) {
      throw new Error(
        `Official universal cards ${entry.artifactChecksum} cite an unreviewed document or page`
      )
    }
    if (!(review.universalFactionContent ?? []).some(content => content.factionId === entry.factionId)) {
      throw new Error(
        `Official universal cards ${entry.artifactChecksum} name ${entry.factionId}, not a universal container`
      )
    }
    const bytes = await cache.get(entry.artifactChecksum)
    if (!bytes) throw new Error(`Official artifact ${entry.artifactChecksum} is missing`)
    sources.push({ entry, extraction: await extractUniversalCards(bytes, entry) })
  }
  return sources
}

const extractOfficialSpearheadSources = async (
  review: CorpusReview,
  cache: ArtifactCache
): Promise<OfficialSpearheadSourceInput[]> => {
  const inputs: OfficialSpearheadSourceInput[] = []
  for (const source of review.officialSpearheadSources ?? []) {
    const document = review.officialDocuments.find(
      candidate => candidate.artifact.checksum === source.artifactChecksum
    )
    if (!document) throw new Error(`Official Spearhead ${source.title} is not a reviewed official document`)
    if (!review.approvedFactionIds.includes(source.faction.id)) {
      throw new Error(`Official Spearhead faction ${source.faction.id} is not an approved faction`)
    }
    const bytes = await cache.get(source.artifactChecksum)
    if (!bytes) throw new Error(`Official artifact ${source.artifactChecksum} is missing`)
    const extracted = await extractGamesWorkshopSpearheads(bytes, source.artifactChecksum)
    if (extracted.diagnostics.length) {
      throw new Error(
        `Official Spearhead extraction failed for ${source.title}:\n${extracted.diagnostics
          .map(diagnostic => `- ${diagnostic.code} (page ${diagnostic.page ?? '?'}): ${diagnostic.message}`)
          .join('\n')}`
      )
    }
    const key = (values: string[]) => [...values].sort().join('|')
    const extractedArmies = key(extracted.armies.map(army => `${army.name}:${army.checksum}`))
    if (extractedArmies !== key(source.armies.map(army => `${army.printedName}:${army.checksum}`))) {
      throw new Error(
        `Official Spearhead ${source.title} no longer matches its reviewed armies: ${extractedArmies}`
      )
    }
    const extractedFragments = key(extracted.fragments.map(fragment => `${fragment.page}:${fragment.text}`))
    if (
      extractedFragments !==
      key(source.unplacedFragments.map(fragment => `${fragment.page}:${fragment.text}`))
    ) {
      throw new Error(
        `Official Spearhead ${source.title} unplaced text needs a reviewed disposition: ${extractedFragments}`
      )
    }
    const reviewedPages = new Set(document.sourceRecords.map(record => record.page))
    const unreviewed = extracted.armies.flatMap(army => army.pages).filter(page => !reviewedPages.has(page))
    if (unreviewed.length) {
      throw new Error(`Official Spearhead ${source.title} cites unreviewed pages ${unreviewed.join(', ')}`)
    }
    inputs.push({
      artifact: document.artifact,
      factionId: source.faction.id,
      factionName: source.faction.name,
      armyNames: Object.fromEntries(source.armies.map(army => [army.printedName, army.name])),
      armies: extracted.armies,
    })
  }
  return inputs
}

/** The reviewed cards of an accepted article, each still exactly the transcript the review pinned. */
export const officialArticleCardText = (
  document: CorpusReview['officialDocuments'][number],
  bytes: Uint8Array
): Map<string, string> => {
  const article = readGamesWorkshopArticle(bytes, document.artifact.finalUrl)
  return new Map(
    document.sourceRecords.map(record => {
      const card = article.cards.find(candidate => candidate.section === record.section)
      if (
        !card ||
        card.recordChecksum !== record.recordChecksum ||
        record.id !== sourceRecordId('games-workshop', `${document.artifact.checksum}:${card.section}`)
      ) {
        throw new Error(`Official evidence record ${record.id} no longer matches ${document.title}`)
      }
      return [record.id, card.text]
    })
  )
}

const validateOfficialEvidence = async (
  review: CorpusReview,
  cache: ArtifactCache
): Promise<Map<string, string>> => {
  const pageTextBySourceRecordId = new Map<string, string>()
  for (const document of review.officialDocuments) {
    const bytes = await cache.get(document.artifact.checksum)
    if (!bytes) {
      throw new Error(`Official artifact ${document.artifact.checksum} is missing from the cache`)
    }
    if (isArticle(document)) {
      officialArticleCardText(document, bytes).forEach((text, id) => pageTextBySourceRecordId.set(id, text))
      continue
    }
    const extraction = await extractGamesWorkshopPdfText(
      {
        bytes,
        artifact: document.artifact,
        download: {
          externalId: `sha256:${document.artifact.checksum}`,
          title: document.title,
          url: document.artifact.finalUrl,
          categories: [],
          gameSystems: ['warhammer-age-of-sigmar'],
          topics: [],
          discoveryMethod: 'page-link',
        },
      },
      {
        maxPages: 400,
        maxTextBytes: 32 * 1024 * 1024,
        timeoutMs: 120_000,
        loader: createPdfJsDocumentLoader({ resolveNamedGlyphs: document.resolveNamedGlyphs }),
      }
    )
    if (!extraction.document || extraction.diagnostics.some(diagnostic => diagnostic.severity === 'error')) {
      throw new Error(`Official evidence extraction failed for ${document.title}`)
    }
    const extractedById = new Map(extraction.document.sourceRecords.map(record => [record.id, record]))
    const pageTextByPage = new Map(extraction.document.pages.map(page => [page.page, page.text]))
    document.sourceRecords.forEach(reviewedRecord => {
      const extracted = extractedById.get(reviewedRecord.id)
      if (
        !extracted ||
        extracted.recordChecksum !== reviewedRecord.recordChecksum ||
        extracted.locator.kind !== 'page' ||
        extracted.locator.page !== reviewedRecord.page
      ) {
        throw new Error(`Official evidence record ${reviewedRecord.id} no longer matches ${document.title}`)
      }
      pageTextBySourceRecordId.set(reviewedRecord.id, pageTextByPage.get(reviewedRecord.page) ?? '')
    })
  }
  return pageTextBySourceRecordId
}

const checksum = (value: string): string => artifactChecksum(new TextEncoder().encode(value))

const validateReviewedReconciliation = (
  review: CorpusReview,
  reconciliation: WahapediaHtmlReconciliation
): void => {
  const expected = review.currentWahapediaHtml?.reconciliation
  if (!expected) {
    throw new Error('Current Wahapedia HTML requires a reviewed reconciliation gate')
  }
  const actual = {
    checksum: checksum(stableJson(reconciliation)),
    expectedPages: reconciliation.pages,
    expectedMatchedOfficialUnitFacts: reconciliation.matchedOfficialUnitFacts,
    expectedUnmatchedOfficialUnitFacts: reconciliation.unmatchedOfficialUnitFacts.length,
    expectedDiscrepancies: reconciliation.discrepancies.length,
  }
  const mismatches = Object.entries(actual).filter(
    ([key, value]) => expected[key as keyof typeof expected] !== value
  )
  if (mismatches.length) {
    throw new Error(
      `Wahapedia/official reconciliation has changed: ${mismatches
        .map(([key, value]) => `${key}=${value} (reviewed ${expected[key as keyof typeof expected]})`)
        .join(', ')}`
    )
  }
}

const ensureNoErrors = (
  label: string,
  issues: Array<{ severity?: string; code: string; subject: string; message: string }>
): void => {
  const errors = issues.filter(issue => issue.severity === undefined || issue.severity === 'error')
  if (!errors.length) return
  throw new Error(
    `${label} failed:\n${errors
      .map(issue => `- ${issue.code} ${issue.subject}: ${issue.message}`)
      .join('\n')}`
  )
}

/**
 * The faction rows the app renders before the corpus arrives: every decoded faction, whether a
 * player can field it, and — per rules context — whether it offers Armies of Renown.
 *
 * All of it needs the relationship graph, which is exactly what a catalog-free caller does not
 * have, so it is decided here. The Army of Renown answer is resolved through `resolveSelection`
 * under the same overlays `createAos4BuilderViewModel` uses, so the index and the list the header
 * eventually shows are derived from one rule rather than two that can drift apart.
 *
 * It is resolved once per context rather than once per faction, because the answer genuinely
 * differs by context: a battletome faction that offers four Armies of Renown in matched play offers
 * none in Spearhead or Legends (#1845). The shell's reserved-slot consumer is gone — the splash
 * covers the masthead until the real list arrives — so nothing in the runtime reads
 * `armiesOfRenownContextIndexes` anymore; it stays in the artifact because the audit tests hold it
 * to the builder and removing a field is a generation decision, not a UI one.
 *
 * Contexts are carried as indexes into one top-level `rulesContextIds` array rather than as UUIDs
 * per row. Each id is 47 bytes and most rows repeat most of them; spelling them out twice per row
 * would roughly triple an artifact whose whole point is to arrive before the corpus does, and
 * `src/tests/aos4/corpusArtifacts.test.ts` holds a byte ceiling on it.
 */
const createFactionIndex = (catalog: Aos4Catalog): Aos4FactionIndex => {
  const playableIds = new Set(armyFactions(catalog).map(faction => faction.id))
  const armyOfRenownIds = new Set<CanonicalId>(
    catalog.entities.flatMap(entity =>
      entity.kind === 'content-group' && entity.groupType === 'army-of-renown' ? [entity.id] : []
    )
  )
  const rulesContextIds = catalog.rulesContexts
    .map(context => context.id)
    .sort((left, right) => left.localeCompare(right))
  const contextIndexById = new Map(rulesContextIds.map((id, index) => [id, index] as const))
  const contextIndexes = (ids: readonly RulesContextId[]): number[] =>
    ids
      .flatMap(id => {
        const index = contextIndexById.get(id)
        return index === undefined ? [] : [index]
      })
      .sort((left, right) => left - right)
  return {
    schemaVersion: 1,
    rulesContextIds,
    factions: catalog.entities
      .filter((entity): entity is Faction => entity.kind === 'faction')
      .sort((left, right) => left.id.localeCompare(right.id))
      .map(faction => ({
        id: faction.id,
        name: faction.name,
        rulesContextIndexes: contextIndexes(faction.rulesContextIds),
        playable: playableIds.has(faction.id),
        /*
         * Asked of every context, not only the ones the faction declares itself applicable in: the
         * builder answers for whatever context the stored document names, so the index has to be
         * able to answer for the same set or the two can disagree on exactly the rows nobody looks
         * at until they shift.
         */
        armiesOfRenownContextIndexes: rulesContextIds.flatMap((rulesContextId, index) =>
          resolveSelection(catalog, {
            explicitIds: [faction.id],
            rulesContextId,
            allowsLegends: true,
            allowsHistorical: true,
          }).availableIds.some(id => armyOfRenownIds.has(id))
            ? [index]
            : []
        ),
      })),
  }
}

const writeProduct = async (product: GeneratedProduct): Promise<void> => {
  await mkdir(path.dirname(product.path), { recursive: true })
  await writeFile(product.path, product.bytes, 'utf8')
}

const verifyProduct = async (product: GeneratedProduct): Promise<void> => {
  let current: string
  try {
    current = await readFile(product.path, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Error(`Generated product is missing: ${product.path}`)
    }
    throw error
  }
  // Git's text checkout may materialize committed LF JSON as CRLF on Windows.
  // Product checksums and semantic generation remain LF-normalized.
  if (current.replaceAll('\r\n', '\n') !== product.bytes) {
    throw new Error(`Generated product has drifted: ${product.path}`)
  }
}

const nextValue = (arguments_: string[], index: number, flag: string): string => {
  const value = arguments_[index + 1]
  if (!value || value.startsWith('--')) throw new Error(`${flag} requires a value`)
  return value
}

export const parseCorpusCommandArguments = (arguments_: string[]): CorpusCommandArguments => {
  const parsed: CorpusCommandArguments = {
    acceptedManifestPath: DEFAULT_ACCEPTED_MANIFEST,
    reviewPath: DEFAULT_REVIEW,
    identitiesPath: DEFAULT_IDENTITIES,
    auditCatalogPath: DEFAULT_AUDIT_CATALOG,
    officialBattleProfilesPath: DEFAULT_OFFICIAL_BATTLE_PROFILES,
    runtimePath: DEFAULT_RUNTIME,
    runtimeCorePath: DEFAULT_RUNTIME_CORE,
    runtimeSourcesPath: DEFAULT_RUNTIME_SOURCES,
    factionIndexPath: DEFAULT_FACTION_INDEX,
    defaultsPath: DEFAULT_DEFAULTS,
    reportPath: DEFAULT_REPORT,
    reconciliationPath: DEFAULT_RECONCILIATION,
    profileOnlyDeviationsPath: DEFAULT_PROFILE_ONLY_DEVIATIONS,
    cacheDirectory: DEFAULT_CACHE,
    initializeIdentities: false,
    candidate: false,
    write: false,
  }
  const valueFlags: Record<string, keyof CorpusCommandArguments> = {
    '--accepted-manifest': 'acceptedManifestPath',
    '--review': 'reviewPath',
    '--identities': 'identitiesPath',
    '--audit-catalog': 'auditCatalogPath',
    '--official-battle-profiles': 'officialBattleProfilesPath',
    '--runtime': 'runtimePath',
    '--runtime-core': 'runtimeCorePath',
    '--runtime-sources': 'runtimeSourcesPath',
    '--faction-index': 'factionIndexPath',
    '--defaults': 'defaultsPath',
    '--report': 'reportPath',
    '--reconciliation': 'reconciliationPath',
    '--profile-only-deviations': 'profileOnlyDeviationsPath',
    '--cache': 'cacheDirectory',
  }
  for (let index = 0; index < arguments_.length; index += 1) {
    const argument = arguments_[index]
    if (argument === '--initialize-identities') {
      parsed.initializeIdentities = true
    } else if (argument === '--candidate') {
      parsed.candidate = true
    } else if (argument === '--write') {
      parsed.write = true
    } else if (valueFlags[argument]) {
      const key = valueFlags[argument]
      parsed[key] = nextValue(arguments_, index, argument) as never
      index += 1
    } else {
      throw new Error(`Unknown argument: ${argument}`)
    }
  }
  return parsed
}

export const generateCorpusProducts = async (
  arguments_: CorpusCommandArguments
): Promise<GeneratedProduct[]> => {
  const { review, decoded, officialBattleProfiles, reconciliation } =
    await loadAcceptedCorpusSourceData(arguments_)
  // The official-first intake gate (#1820): every profile-only official unit fact needs a
  // reviewed deviation with a rationale and target date, or generation fails closed.
  const profileOnlyLedger = await loadProfileOnlyDeviationLedger(arguments_.profileOnlyDeviationsPath)
  ensureNoErrors(
    'Official-first intake gate',
    profileOnlyGateIssues(
      reconciliation.unmatchedOfficialUnitFacts,
      profileOnlyLedger,
      review.officialDocuments
    )
  )
  const identities = arguments_.initializeIdentities
    ? createCorpusIdentityRegistry(decoded.dataset, review)
    : await loadIdentities(arguments_.identitiesPath)
  ensureNoErrors(
    'Identity registry validation',
    validateIdentityRegistry(identities).map(issue => ({ ...issue }))
  )
  const generated = buildAos4Corpus(
    decoded,
    identities,
    review,
    officialSourceRecordContexts(review, officialBattleProfiles.reviewed)
  )
  ensureNoErrors('Corpus review', generated.diagnostics)
  const entityById = new Map(generated.catalog.entities.map(entity => [entity.id, entity]))
  ensureNoErrors(
    'Catalog validation',
    validateCatalog(generated.catalog).map(issue => {
      const entity = entityById.get(issue.subject as never)
      return {
        ...issue,
        message: entity
          ? `${issue.message} (${entity.name}; ${entity.sourceRefs
              .map(reference => reference.sourceRecordId)
              .join(', ')})`
          : issue.message,
      }
    })
  )
  const integrity = validateGenerationIntegrity(generated.catalog, generated.dispositions)
  ensureNoErrors(
    'Generation integrity',
    integrity.issues.map(issue => {
      const entity = entityById.get(issue.subject as never)
      return {
        ...issue,
        message: entity
          ? `${issue.message} (${entity.name}; ${entity.sourceRefs
              .map(reference => reference.sourceRecordId)
              .join(', ')})`
          : issue.message,
      }
    })
  )
  const auditCatalog = serializeAuditCatalog(generated.catalog)
  /**
   * The official regiment-of-renown profile rows whose runtime content now exists: every
   * classified regiment group's name, plus the reviewed official spellings for the rows whose
   * name differs from the datasheet's (issue #1858).
   */
  const appliedRegimentOfRenownNames = new Set([
    ...generated.catalog.entities
      .filter(entity => entity.kind === 'content-group' && entity.groupType === 'regiment-of-renown')
      .map(entity => canonicalOfficialProfileName(entity.name)),
    ...(review.regimentsOfRenown ?? []).flatMap(entry =>
      entry.officialProfileName ? [canonicalOfficialProfileName(entry.officialProfileName)] : []
    ),
  ])
  const officialBattleProfileCatalog = stableJson(
    createOfficialBattleProfileCatalog(
      officialBattleProfiles.reviewed,
      reconciliation,
      review.generatedAt,
      appliedRegimentOfRenownNames
    )
  )
  const projection = createRuntimeProjection(generated.catalog, generated.summary.attribution)
  const runtime = serializeRuntimeProjection(projection)
  // The split is a partition of the same projection, so `{ ...core, ...sources }` reconstructs it
  // exactly; `src/tests/aos4/corpusArtifacts.test.ts` holds that.
  const { sourceArtifacts, sourceRecords, ...projectionCore } = projection
  const runtimeCore = stableCompactJson(projectionCore)
  const runtimeSources = stableCompactJson({ sourceArtifacts, sourceRecords })
  const defaultFaction = generated.catalog.entities.find(
    entity => entity.kind === 'faction' && entity.name === 'Stormcast Eternals'
  )
  if (!defaultFaction) throw new Error('Stormcast Eternals is missing from the accepted corpus')
  const defaultRulesContextId = review.defaultRulesContextId ?? review.rulesContext.id
  const defaults = stableJson({
    schemaVersion: 1,
    rulesContextId: defaultRulesContextId,
    defaultFactionId: defaultFaction.id,
  })
  const factionIndex = stableCompactJson(createFactionIndex(generated.catalog))
  const reportWithoutProducts = {
    schemaVersion: 1,
    status: generated.summary.status,
    generatedAt: review.generatedAt,
    acceptedManifest: arguments_.acceptedManifestPath.replaceAll('\\', '/'),
    review: arguments_.reviewPath.replaceAll('\\', '/'),
    identities: arguments_.identitiesPath.replaceAll('\\', '/'),
    summary: generated.summary,
    sourceDiagnostics: {
      reviewed: decoded.diagnostics.length,
      byCode: Object.fromEntries(
        Array.from(
          decoded.diagnostics.reduce((counts, diagnostic) => {
            counts.set(diagnostic.code, (counts.get(diagnostic.code) ?? 0) + 1)
            return counts
          }, new Map<string, number>())
        ).sort(([left], [right]) => left.localeCompare(right))
      ),
    },
    integrity: {
      consumedSourceRecords: integrity.consumedSourceRecordIds.length,
      dispositions: generated.dispositions,
      supersededSourceRecords: generated.supersededSourceRecords,
      issues: integrity.issues,
    },
  }
  const products = [
    {
      path: arguments_.identitiesPath,
      bytes: stableJson(identities),
    },
    { path: arguments_.auditCatalogPath, bytes: auditCatalog },
    {
      path: arguments_.officialBattleProfilesPath,
      bytes: officialBattleProfileCatalog,
    },
    { path: arguments_.runtimePath, bytes: runtime },
    { path: arguments_.runtimeCorePath, bytes: runtimeCore },
    { path: arguments_.runtimeSourcesPath, bytes: runtimeSources },
    { path: arguments_.factionIndexPath, bytes: factionIndex },
    { path: arguments_.defaultsPath, bytes: defaults },
    {
      path: arguments_.reconciliationPath,
      bytes: stableJson(reconciliation),
    },
  ]
  const report = stableJson({
    ...reportWithoutProducts,
    products: Object.fromEntries(
      products.map(product => [
        product.path.replaceAll('\\', '/'),
        { checksum: checksum(product.bytes), byteLength: new TextEncoder().encode(product.bytes).byteLength },
      ])
    ),
  })
  return [...products, { path: arguments_.reportPath, bytes: report }]
}

export const loadAcceptedCorpusSourceData = async (
  arguments_: AcceptedCorpusSourceArguments
): Promise<AcceptedCorpusSourceData> => {
  const [manifest, review] = await Promise.all([
    loadManifest(arguments_.acceptedManifestPath),
    loadReview(arguments_.reviewPath),
  ])
  validateOfficialDocuments(manifest, review)
  validateCommunityWarscrollSources(manifest, review)
  const cache = createArtifactCache(arguments_.cacheDirectory)
  await verifyAcceptedArtifacts(manifest, cache)
  const officialPageTextBySourceRecordId = await validateOfficialEvidence(review, cache)
  const decoded = decodeWahapediaExports(await loadWahapediaInputs(manifest, cache))
  const officialBattleProfiles = await extractOfficialBattleProfileFacts(review, cache)
  const communitySources = await extractCommunityWarscrollFacts(review, cache)
  const communityOptionSources = await extractCommunityFactionOptionFacts(review, cache)
  const communityRegimentSources = await extractCommunityRegimentOfRenownFacts(review, cache)
  const officialSpearheadSources = await extractOfficialSpearheadSources(review, cache)
  const officialWarscrollSources = await extractOfficialWarscrollSources(review, cache)
  const officialUniversalCardSources = await extractOfficialUniversalCardSources(review, cache)
  collectGarbage()
  const wahapediaHtml = await loadWahapediaHtmlPages(manifest, review, cache)
  collectGarbage()
  const merged = mergeCurrentWahapediaWarscrollPages(
    withFactionsWithoutExport(decoded.dataset, review, wahapediaHtml.factions, manifest),
    wahapediaHtml.warscrolls,
    officialBattleProfiles.effective,
    wahapediaHtml.factions,
    wahapediaHtml.rules,
    review.currentWahapediaHtml?.rulesPages ?? [],
    legendsWarscrollOverrideIds(review, decoded.dataset.warscrolls),
    new Map(
      (review.regimentsOfRenown ?? [])
        .filter(entry => entry.memberAnchors?.length)
        .map(entry => [
          entry.sourceRecordId,
          new Map(entry.memberAnchors!.map(anchor => [anchor.name, anchor.url])),
        ])
    ),
    new Map(
      (review.regimentsOfRenown ?? [])
        .filter(entry => entry.retainedInclusions?.length)
        .map(entry => {
          if (entry.retainedInclusions!.some(value => !value.name.trim() || !value.reason.trim())) {
            throw new Error(`Retained inclusion review entry for ${entry.sourceRecordId} is malformed`)
          }
          return [entry.sourceRecordId, entry.retainedInclusions!.map(value => value.name)]
        })
    ),
    (review.currentWahapediaHtml?.retainedExportFactionAbilities ?? []).map(entry => {
      const official = new Set<string>(
        review.officialDocuments.flatMap(document => document.sourceRecords.map(record => record.id))
      )
      if (
        !entry.reason.trim() ||
        !entry.officialSourceRecordIds.length ||
        entry.officialSourceRecordIds.some(id => !official.has(id))
      ) {
        throw new Error(
          `Retained export faction ability ${entry.sourceRecordId} needs a reason and official evidence`
        )
      }
      return entry
    })
  )
  // A faction known first from its official Spearhead pack must exist before community sources
  // that supply its matched-play rules can resolve it (#1757).
  const matchedPlayFactionNames = new Set(
    review.officialDocuments.flatMap(document =>
      document.documentKind === 'battle-profile-supplement' && document.faction ? [document.faction] : []
    )
  )
  const spearheadsMerged = mergeOfficialSpearheads(
    merged.dataset,
    officialSpearheadSources,
    matchedPlayFactionNames
  )
  const communityMerged = mergeBsDataWarscrolls(
    spearheadsMerged,
    merged.reconciliation,
    communitySources,
    officialBattleProfiles.effective
  )
  // Reviewed official units no rules source carries stay selectable from their official row
  // alone (#1757); regiments below resolve their members to these records.
  const officialWarscrollsMerged = mergeOfficialWarscrollPages(
    communityMerged.dataset,
    communityMerged.reconciliation,
    officialWarscrollSources,
    officialBattleProfiles.reviewed
  )
  // The official universal cards replace the universal container's records wholesale (#1757).
  const universalCardsMerged = mergeOfficialUniversalCards(
    officialWarscrollsMerged.dataset,
    officialUniversalCardSources
  )
  const profileOnlyDataset = mergeOfficialProfileOnlyWarscrolls(
    universalCardsMerged,
    officialWarscrollsMerged.reconciliation,
    review.profileOnlyWarscrolls ?? [],
    officialBattleProfiles.reviewed
  )
  const communityOptionsMerged = mergeBsDataFactionOptions(
    profileOnlyDataset,
    officialWarscrollsMerged.reconciliation,
    // Official options come first, so a community lore can join the one they establish (#2126).
    [
      ...extractOfficialFactionOptionSources(review, officialPageTextBySourceRecordId),
      ...communityOptionSources,
    ],
    officialBattleProfiles.effective
  )
  // Regiments run last: a member must resolve to the live warscroll ids the rewrites above left.
  const communityRegimentsMerged = mergeBsDataRegimentsOfRenown(
    communityOptionsMerged.dataset,
    communityOptionsMerged.reconciliation,
    communityRegimentSources,
    officialBattleProfiles.effective
  )
  const officialRegimentsMerged = mergeBsDataRegimentsOfRenown(
    communityRegimentsMerged.dataset,
    communityRegimentsMerged.reconciliation,
    extractOfficialRegimentOfRenownSources(review, officialPageTextBySourceRecordId),
    officialBattleProfiles.effective
  )
  validateReviewedReconciliation(review, officialRegimentsMerged.reconciliation)
  const knownFactionIds = new Set(officialRegimentsMerged.dataset.factions.map(faction => faction.id))
  ;(review.factionRulesAvailability ?? []).forEach(entry => {
    if (!knownFactionIds.has(entry.factionId) || !entry.unavailableRules.length) {
      throw new Error(`Faction rules availability names unknown or empty faction ${entry.factionId}`)
    }
  })
  return {
    manifest,
    review,
    acceptedDecoded: decoded,
    decoded: {
      ...decoded,
      // Reviewed faction variants copy secondary records onto another faction after every merge, so a
      // copy carries the merged record exactly (#1757).
      dataset: applyFactionVariants(
        officialRegimentsMerged.dataset,
        review.factionVariants,
        review.variantAbilities
      ),
    },
    officialBattleProfiles,
    reconciliation: officialRegimentsMerged.reconciliation,
    officialPageTextBySourceRecordId,
  }
}

const run = async (): Promise<void> => {
  const arguments_ = parseCorpusCommandArguments(process.argv.slice(2))
  const hasBetaReadiness = await access(DEFAULT_BETA_READINESS)
    .then(() => true)
    .catch(() => false)
  assertCorpusWriteWorkflow(arguments_)
  const products = await generateCorpusProducts(arguments_)
  if (arguments_.write) {
    await Promise.all(products.map(writeProduct))
    products.forEach(product => console.log(`Wrote ${product.path} (${checksum(product.bytes)})`))
  } else {
    await Promise.all(products.map(verifyProduct))
    products.forEach(product => console.log(`Verified ${product.path} (${checksum(product.bytes)})`))
  }
  await assertAcceptedCorpusBetaReadiness(hasBetaReadiness, arguments_.candidate, () =>
    runCertificationCheck({
      currentPath: DEFAULT_BETA_READINESS,
      full: false,
      writeSummary: false,
    })
  )
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run().catch(error => {
    console.error(error)
    process.exitCode = 1
  })
}
