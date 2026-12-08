import { createHash } from 'node:crypto'
import { parse } from 'parse5'
import type { DefaultTreeAdapterMap } from 'parse5'

/**
 * Warhammer Community articles as official evidence. An article previews individual rules cards: an
 * image plus the publisher's own "Read Text" transcript of it. Only that transcript is read, and only
 * for a card the review names by its image asset; article prose and the image pixels never become rules.
 */
export const GAMES_WORKSHOP_ARTICLE_ADAPTER_VERSION = 'games-workshop-article/1'
export const GAMES_WORKSHOP_ARTICLE_HOST = 'www.warhammer-community.com'

type Node = DefaultTreeAdapterMap['node']
type Element = DefaultTreeAdapterMap['element']

export interface GamesWorkshopArticleCard {
  /** `card:<image asset file name>`, the publisher's own name for the card. */
  section: string
  text: string
  recordChecksum: string
}

export interface GamesWorkshopArticle {
  title: string
  canonicalUrl: string
  cards: GamesWorkshopArticleCard[]
}

export const gamesWorkshopArticleUrl = (value: string): string => {
  const url = new URL(value)
  if (
    url.protocol !== 'https:' ||
    url.host !== GAMES_WORKSHOP_ARTICLE_HOST ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !/^\/en-gb\/articles\/[a-z0-9]+\/[a-z0-9-]+\/$/.test(url.pathname)
  ) {
    throw new Error(`Not a Warhammer Community article URL: ${value}`)
  }
  return url.toString()
}

const attribute = (element: Element, name: string): string =>
  element.attrs.find(item => item.name === name)?.value ?? ''

const hasClass = (element: Element, name: string): boolean =>
  attribute(element, 'class').split(/\s+/).includes(name)

const elements = (node: Node): Element[] => [
  ...('tagName' in node ? [node] : []),
  ...('childNodes' in node ? node.childNodes.flatMap(elements) : []),
]

const textContent = (node: Node): string => {
  if (node.nodeName === '#text' && 'value' in node) return node.value
  return 'childNodes' in node ? node.childNodes.map(textContent).join('') : ''
}

const cardSection = (image: Element): string | undefined => {
  const source = attribute(image, 'src')
  if (!URL.canParse(source)) return undefined
  const url = new URL(source)
  if (url.protocol !== 'https:' || url.host !== 'assets.warhammer-community.com') return undefined
  return `card:${url.pathname.split('/').at(-1)}`
}

export const parseGamesWorkshopArticle = (bytes: Uint8Array): GamesWorkshopArticle => {
  const all = elements(parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)))
  const canonical = all.filter(item => item.tagName === 'link' && attribute(item, 'rel') === 'canonical')
  const title = all.find(item => item.tagName === 'meta' && attribute(item, 'property') === 'og:title')
  if (canonical.length !== 1 || !title || !attribute(title, 'content').trim()) {
    throw new Error('Warhammer Community article has no single canonical URL and title')
  }
  const cards = all
    .filter(item => hasClass(item, 'article-boxOut'))
    .flatMap(elements)
    .filter(item => hasClass(item, 'column'))
    .flatMap(column => {
      const parts = elements(column)
      const images = parts.filter(item => item.tagName === 'img')
      const transcripts = parts.filter(item => hasClass(item, 'wysiwyg'))
      // Pairing an image with a transcript is only safe while the column holds exactly one of each.
      const section = images.length === 1 ? cardSection(images[0]) : undefined
      if (!section || transcripts.length !== 1) return []
      const text = transcripts[0].childNodes
        .map(node => textContent(node).replace(/\s+/g, ' ').trim())
        .filter(Boolean)
        .join('\n')
      if (!text) return []
      return [{ section, text, recordChecksum: createHash('sha256').update(text, 'utf8').digest('hex') }]
    })
  if (new Set(cards.map(card => card.section)).size !== cards.length) {
    throw new Error('Warhammer Community article repeats a rules card')
  }
  return {
    title: attribute(title, 'content').trim(),
    canonicalUrl: gamesWorkshopArticleUrl(attribute(canonical[0], 'href')),
    cards,
  }
}

/** Parse an acquired article, failing closed when the bytes are some other page. */
export const readGamesWorkshopArticle = (bytes: Uint8Array, url: string): GamesWorkshopArticle => {
  const article = parseGamesWorkshopArticle(bytes)
  if (article.canonicalUrl !== gamesWorkshopArticleUrl(url)) {
    throw new Error(`Warhammer Community returned ${article.canonicalUrl} for ${url}`)
  }
  return article
}
