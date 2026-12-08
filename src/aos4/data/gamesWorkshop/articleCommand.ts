import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { stableJson } from '../../generate/serialization'
import type { IndependentSourceObservation } from '../../review/sourceInventory'
import { FileArtifactCache } from '../cache'
import { acquireArtifact, type AcquisitionDependencies } from '../command'
import { createPinnedHttpsTransport } from '../http'
import { createArtifactManifest, serializeArtifactManifest, type ArtifactManifestEntry } from '../manifest'
import { resolveDnsAddresses } from '../urlPolicy'
import {
  GAMES_WORKSHOP_ARTICLE_ADAPTER_VERSION,
  GAMES_WORKSHOP_ARTICLE_HOST,
  gamesWorkshopArticleUrl,
  readGamesWorkshopArticle,
  type GamesWorkshopArticle,
} from './article'

/**
 * Acquire one named Warhammer Community article into the immutable artifact cache, and record that it
 * was observed live for the source inventory. It reads only the URL the operator names; it does not
 * discover articles, and a successful download proves retrieval, not acceptance.
 */
export const parseArticleArguments = (values: string[]): { url: string; outputDirectory: string } => {
  const [urlFlag, url, outputFlag, outputDirectory] = values
  if (values.length !== 4 || urlFlag !== '--url' || outputFlag !== '--output' || !outputDirectory) {
    throw new Error('Usage: --url <article-url> --output <new-directory>')
  }
  return { url: gamesWorkshopArticleUrl(url), outputDirectory }
}

export const acquireGamesWorkshopArticle = async (
  url: string,
  dependencies: Omit<AcquisitionDependencies, 'policy'> & {
    resolveAddresses: AcquisitionDependencies['policy']['resolveAddresses']
  }
): Promise<{ entry: ArtifactManifestEntry; article: GamesWorkshopArticle }> => {
  const { resolveAddresses, ...rest } = dependencies
  const { bytes, entry } = await acquireArtifact(
    {
      url: gamesWorkshopArticleUrl(url),
      adapterVersion: GAMES_WORKSHOP_ARTICLE_ADAPTER_VERSION,
      allowedMediaTypes: ['text/html'],
      maxBytes: 4 * 1024 * 1024,
      timeoutMs: 30_000,
      maxRedirects: 0,
    },
    { ...rest, policy: { allowedHosts: [GAMES_WORKSHOP_ARTICLE_HOST], resolveAddresses } }
  )
  return { entry, article: readGamesWorkshopArticle(bytes, url) }
}

const run = async (): Promise<void> => {
  const { url, outputDirectory } = parseArticleArguments(process.argv.slice(2))
  const { entry, article } = await acquireGamesWorkshopArticle(url, {
    transport: createPinnedHttpsTransport(),
    cache: new FileArtifactCache(path.join('.cache', 'aos4', 'artifacts')),
    now: () => new Date().toISOString(),
    resolveAddresses: resolveDnsAddresses,
  })
  const observation: IndependentSourceObservation = {
    schemaVersion: 1,
    observedAt: entry.retrievedAt,
    producedBy: 'games-workshop-article/v1',
    independentFromAcceptedManifest: true,
    entries: [
      {
        publisher: 'games-workshop',
        url,
        title: article.title,
        scope: 'material',
        availability: 'accessible',
      },
    ],
  }
  await mkdir(path.dirname(path.resolve(outputDirectory)), { recursive: true })
  await mkdir(outputDirectory)
  const write = (name: string, content: string) =>
    writeFile(path.join(outputDirectory, name), content, { encoding: 'utf8', flag: 'wx' })
  await write('article-manifest.json', serializeArtifactManifest(createArtifactManifest([entry])))
  await write('article-cards.json', stableJson(article))
  await write('article-observation.json', stableJson(observation))
  console.log(
    `Acquired ${article.title}: sha256 ${entry.checksum} (${entry.byteLength} bytes, ${article.cards.length} cards)`
  )
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run().catch(error => {
    console.error(error)
    process.exitCode = 1
  })
}
