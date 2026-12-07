import { createHash } from 'node:crypto'
import { createPdfJsDocumentLoader, type PdfDocumentLoader } from './pdfText'
import { segmentsOf, toItems, type GamesWorkshopSpearheadWeapon, type Item, type Segment } from './spearhead'

/**
 * The official universal manifestation cards (#1757): the December 2026 Endless Spells Update prints
 * each manifestation lore's summoning spells, and each manifestation's `• UNIVERSAL WARSCROLL •` on a
 * front card (stat badge, weapons, summoning reference, keywords) with its rules either below or,
 * when they do not fit, on the next card. The same document prints universal artefacts. The review
 * names every page, the reader checks each card prints what the review says it is, every extracted
 * string must reappear on its page, and the review pins the extraction's checksum, so a re-upload or
 * layout change fails closed.
 */

export interface UniversalCardAbility {
  name: string
  timing: string
  declare?: string
  effect: string
  keywords: string[]
  page: number
  section: string
  /** Casting value printed beside a spell's timing banner. */
  castingValue?: number
}

export interface UniversalManifestationWarscroll {
  name: string
  section: string
  pages: number[]
  move: string
  health: string
  save: string
  banishment: string
  ward: string
  keywords: string[]
  summoningReference: string[]
  weapons: GamesWorkshopSpearheadWeapon[]
  abilities: UniversalCardAbility[]
}

export interface UniversalManifestationLore {
  name: string
  section: string
  pages: number[]
  spells: UniversalCardAbility[]
}

export interface UniversalArtefactGroup {
  name: string
  /** The group's printed restriction line (`These enhancements cannot be given to …`). */
  restriction: string
  section: string
  pages: number[]
  artefacts: UniversalCardAbility[]
}

export interface UniversalCardsReview {
  lores: Array<{ name: string; pages: number[] }>
  manifestations: Array<{ name: string; printedTitle: string; pages: number[] }>
  artefactGroups: Array<{ name: string; pages: number[] }>
}

export interface UniversalCardsExtraction {
  lores: UniversalManifestationLore[]
  manifestations: UniversalManifestationWarscroll[]
  artefactGroups: UniversalArtefactGroup[]
  checksum: string
}

const BODY = 7
const BANNER = 7.5
const STAT = 8
const WEAPON_VALUE = 8.5
const TITLE = 14
const COLUMN_SPLIT = 170
// Body lines step ~7.5pt; a paragraph break leaves ~10pt.
const PARAGRAPH_GAP = 8.8
const FOOTER_Y = 14

const collapse = (value: string): string => value.replace(/\s+/g, ' ').trim()
const squash = (value: string): string => value.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
const near = (left: number, right: number, tolerance: number) => Math.abs(left - right) <= tolerance
const slug = (value: string): string =>
  value
    .normalize('NFKD')
    .replace(/[’']/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
const checksum = (value: unknown): string =>
  createHash('sha256').update(JSON.stringify(value), 'utf8').digest('hex')
const fail = (page: number, message: string): never => {
  throw new Error(`Universal card page ${page}: ${message}`)
}
const isName = (segment: Segment) =>
  near(segment.height, BODY, 0.3) &&
  /^[A-Z][A-Z0-9’'!&,\- ]+$/.test(segment.text) &&
  /[A-Z]{4}/.test(segment.text)
const isBanner = (segment: Segment) => near(segment.height, BANNER, 0.3)

/**
 * Reads the abilities of one card column, top to bottom: a timing banner, a capitals name (a long
 * name wraps onto a second capitals line), `Declare:` and `Effect:` paragraphs, and an optional
 * closing `Keywords …` line. With `namesOnly` (a front card whose rules print overleaf) an ability is
 * its banner and name alone.
 */
const parseCardColumn = (
  segments: Segment[],
  page: number,
  section: string,
  namesOnly: boolean
): UniversalCardAbility[] => {
  const lines = [...segments].sort((left, right) => right.y - left.y || left.x - right.x)
  const abilities: UniversalCardAbility[] = []
  let current:
    | {
        ability: UniversalCardAbility
        part: 'declare' | 'effect' | undefined
        lastY: number
        text: Record<'declare' | 'effect', string>
      }
    | undefined
  let banner: string[] = []
  const flush = () => {
    if (!current) return
    const { ability, text } = current
    if (text.declare.trim()) ability.declare = text.declare.trim()
    ability.effect = text.effect.trim()
    if (!namesOnly && !ability.effect) fail(page, `ability ${ability.name} has no effect`)
    abilities.push(ability)
    current = undefined
  }
  lines.forEach(line => {
    if (isBanner(line)) {
      if (current && (current.part || namesOnly)) flush()
      banner.push(line.text)
      return
    }
    if (isName(line) && (banner.length || (current && !current.part && !namesOnly))) {
      if (current && !current.part && !banner.length) {
        // The name wrapped onto a second capitals line.
        current.ability.name = `${current.ability.name} ${line.text}`
        current.lastY = line.y
        return
      }
      flush()
      const name = line.text
      current = {
        ability: {
          name,
          timing: collapse(banner.join(' ')),
          effect: '',
          keywords: [],
          page,
          section: `${section}/ability:${slug(name)}`,
        },
        part: undefined,
        lastY: line.y,
        text: { declare: '', effect: '' },
      }
      banner = []
      return
    }
    if (!current) fail(page, `text before any ability: ${line.text}`)
    if (namesOnly) fail(page, `rules text on a names-only card: ${line.text}`)
    const state = current!
    let text = line.text
    const keywords = /^Keywords (.+)$/.exec(text)
    if (keywords) {
      state.ability.keywords = keywords[1].split(',').map(keyword => collapse(keyword))
      state.lastY = line.y
      return
    }
    const paragraph = state.lastY - line.y > PARAGRAPH_GAP
    if (/^Declare:/.test(text)) {
      state.part = 'declare'
      text = text.replace(/^Declare:\s*/, '')
    } else if (/^Effect:/.test(text)) {
      state.part = 'effect'
      text = text.replace(/^Effect:\s*/, '')
    } else if (!state.part) {
      fail(page, `ability ${state.ability.name} text before Declare/Effect: ${text}`)
    } else if (paragraph || /^•/.test(text)) {
      state.text[state.part] += '\n'
    } else {
      state.text[state.part] += ' '
    }
    state.text[state.part!] += text.replace(/^•\s*/, '')
    state.lastY = line.y
  })
  flush()
  if (banner.length) fail(page, `timing banner with no ability: ${banner.join(' ')}`)
  return abilities
}

/** Two card columns only when a banner or name starts in the right half (a full-width card has one). */
const columnsOf = (segments: Segment[]) =>
  segments.some(segment => segment.x >= COLUMN_SPLIT && (isBanner(segment) || isName(segment)))
    ? [
        segments.filter(segment => segment.x < COLUMN_SPLIT),
        segments.filter(segment => segment.x >= COLUMN_SPLIT),
      ]
    : [segments, []]

const pageText = (items: Item[]) => squash(items.map(item => item.str).join(' '))
const assertPrinted = (items: Item[], page: number, values: string[], what: string) => {
  const text = pageText(items)
  values.forEach(value => {
    if (value && !text.includes(squash(value))) fail(page, `${what} "${value}" is not printed on the page`)
  })
}
const abilityStrings = (ability: UniversalCardAbility) => [
  ability.name,
  ability.timing,
  ...(ability.declare ?? '').split('\n'),
  ...ability.effect.split('\n'),
  ...ability.keywords,
]

/** The large heading, possibly over two lines, must spell the reviewed title. */
const assertTitle = (items: Item[], page: number, title: string) => {
  const heading = items
    .filter(item => near(item.height, TITLE, 0.6))
    .sort((left, right) => right.y - left.y || left.x - right.x)
    .map(item => item.str)
    .join(' ')
  if (squash(heading) !== squash(title)) fail(page, `heading reads ${heading}, not ${title}`)
}

const parseLorePage = (items: Item[], page: number, lore: string, section: string) => {
  assertTitle(items, page, lore)
  if (!items.some(item => squash(item.str) === 'MANIFESTATIONLORE')) fail(page, 'no MANIFESTATION LORE label')
  const body = items.filter(
    item => (near(item.height, BODY, 0.3) || near(item.height, BANNER, 0.3)) && item.y > FOOTER_Y
  )
  const values = items.filter(item => near(item.height, STAT, 0.3) && /^\d+$/.test(item.str.trim()))
  // Each spell's casting value prints at the right end of its timing banner, in its own column.
  const spells = columnsOf(segmentsOf(body)).flatMap((column, columnIndex) => {
    const parsed = parseCardColumn(column, page, section, false)
    const columnValues = values
      .filter(value => value.x >= COLUMN_SPLIT + 100 === (columnIndex === 1))
      .sort((left, right) => right.y - left.y)
    if (columnValues.length !== parsed.length) {
      fail(
        page,
        `column ${columnIndex + 1} prints ${parsed.length} spells and ${columnValues.length} casting values`
      )
    }
    parsed.forEach((spell, index) => {
      if (!/^SUMMON /.test(spell.name)) fail(page, `spell ${spell.name} is not a summoning spell`)
      spell.castingValue = Number(columnValues[index].str.trim())
    })
    return parsed
  })
  spells.forEach(spell => assertPrinted(items, page, abilityStrings(spell), `spell ${spell.name}`))
  return spells
}

const parseFrontCard = (items: Item[], page: number, printedTitle: string, section: string) => {
  if (!items.some(item => squash(item.str) === 'UNIVERSALWARSCROLL'))
    fail(page, 'no universal warscroll banner')
  assertTitle(items, page, printedTitle)

  // Stat badge (left of the title): Move on top, Health / Save / ward shield across, Banishment below.
  const stats = items.filter(item => near(item.height, STAT, 0.3) && item.x < 75 && item.y > 140)
  const byY = [...stats].sort((left, right) => right.y - left.y)
  const move = byY[0]
  const banishment = byY[byY.length - 1]
  const middle = stats
    .filter(item => item !== move && item !== banishment)
    .sort((left, right) => left.x - right.x)
  if (stats.length !== 5 || middle.length !== 3) fail(page, `stat badge has ${stats.length} values`)
  const [health, save, wardShield] = middle

  const label = items.find(item => squash(item.str) === 'KEYWORDS' && item.y <= FOOTER_Y)
  if (!label) fail(page, 'no KEYWORDS footer')
  const keywords = items
    .filter(item => item !== label && near(item.y, label!.y, 3))
    .map(item => item.str)
    .join(' ')
    .split(',')
    .map(keyword => collapse(keyword).toUpperCase())
    .filter(Boolean)
  const ward = /WARD \((\d\+)\)/.exec(keywords.join(' '))?.[1] ?? ''
  if (wardShield.str.trim() !== ward) fail(page, 'ward shield disagrees with the keywords')

  // Weapons: 6pt headers, 8.5pt values; the name prints just above its row, abilities just below.
  const headers = items
    .filter(item => /^(MELEE|RANGED) WEAPONS$/.test(item.str.trim()))
    .sort((left, right) => right.y - left.y)
  const cells = items.filter(item => near(item.height, WEAPON_VALUE, 0.3))
  const rowYs = Array.from(new Set(cells.map(cell => Math.round(cell.y)))).sort((left, right) => right - left)
  const used = new Set<Item>(cells)
  const weapons = rowYs.map((rowY, index): GamesWorkshopSpearheadWeapon => {
    const header = headers.filter(candidate => candidate.y > rowY).sort((l, r) => l.y - r.y)[0]
    if (!header) fail(page, `weapon row at y ${rowY} has no header`)
    const ranged = header.str.trim().startsWith('RANGED')
    const row = cells.filter(cell => Math.round(cell.y) === rowY).sort((left, right) => left.x - right.x)
    if (row.length !== (ranged ? 6 : 5)) fail(page, `weapon row at y ${rowY} has ${row.length} values`)
    const text = (above: boolean) => {
      const list = items.filter(
        item =>
          !used.has(item) &&
          near(item.height, BODY, 0.3) &&
          item.x < row[0].x - 2 &&
          (above ? item.y > rowY && item.y <= rowY + 7 : item.y < rowY && item.y >= rowY - 6)
      )
      list.forEach(item => used.add(item))
      return collapse(
        segmentsOf(list)
          .sort((left, right) => right.y - left.y || left.x - right.x)
          .map(segment => segment.text)
          .join(' ')
      )
    }
    const value = (offset: number) => row[offset].str.trim()
    const name = text(true)
    if (!name) fail(page, `weapon row at y ${rowY} has no name`)
    return {
      section: `${section}/weapon:${index + 1}`,
      line: index + 1,
      name,
      weaponType: ranged ? 'RANGED' : 'MELEE',
      range: ranged ? value(0) : '',
      attacks: value(ranged ? 1 : 0),
      hit: value(ranged ? 2 : 1),
      wound: value(ranged ? 3 : 2),
      rend: value(ranged ? 4 : 3),
      damage: value(ranged ? 5 : 4),
      abilities: text(false),
    }
  })

  // Summoning reference: the bulleted lines under its heading, in that heading's column.
  const heading = items.find(item => item.str.trim() === 'SUMMONING REFERENCE')
  if (!heading) fail(page, 'no SUMMONING REFERENCE')
  const sameColumn = (item: Item) => item.x >= COLUMN_SPLIT === heading!.x >= COLUMN_SPLIT
  // A bullet line, its indented wrap, or another item on an accepted line; the block ends at a gap.
  const reference: Item[] = []
  let lastY = heading!.y
  for (const item of items
    .filter(item => item !== heading && sameColumn(item) && item.y < heading!.y && item.y > FOOTER_Y)
    .sort((left, right) => right.y - left.y || left.x - right.x)) {
    if (lastY - item.y > 9.5) break
    const onLine = reference.some(candidate => near(candidate.y, item.y, 1.5))
    if (!onLine && !item.str.trim().startsWith('•') && item.x < heading!.x + 3) break
    reference.push(item)
    lastY = Math.min(lastY, item.y)
  }
  // A line that does not open with a bullet wraps the previous bullet.
  const summoningReference = segmentsOf(reference)
    .sort((left, right) => right.y - left.y)
    .reduce<string[]>((lines, segment) => {
      if (segment.text.startsWith('•') || !lines.length)
        return [...lines, collapse(segment.text.replace(/^•\s*/, ''))]
      return [...lines.slice(0, -1), `${lines[lines.length - 1]} ${segment.text}`]
    }, [])
  if (!summoningReference.some(line => /^Casting value \d+$/.test(line))) fail(page, 'no casting value')

  const weaponFloor = rowYs.length ? Math.min(...rowYs) - 7 : Infinity
  const body = items.filter(
    item =>
      !used.has(item) &&
      !reference.includes(item) &&
      item !== heading &&
      (near(item.height, BODY, 0.3) || near(item.height, BANNER, 0.3)) &&
      item.y < Math.min(weaponFloor, 140) &&
      item.y > FOOTER_Y &&
      !/^•/.test(item.str.trim())
  )
  return {
    printed: {
      move: move.str.trim(),
      health: health.str.trim(),
      save: save.str.trim(),
      banishment: banishment.str.trim(),
      ward,
      keywords,
      summoningReference,
      weapons,
    },
    body,
  }
}

export const parseUniversalCards = (
  pages: ReadonlyMap<number, Item[]>,
  review: UniversalCardsReview
): UniversalCardsExtraction => {
  const itemsOf = (page: number) => {
    const items = pages.get(page)
    if (!items) throw new Error(`Universal card page ${page} does not exist`)
    return items.filter(item => item.str.trim())
  }
  const claimed = new Set<number>()
  const claim = (page: number) => {
    if (claimed.has(page)) fail(page, 'is reviewed twice')
    claimed.add(page)
    return itemsOf(page)
  }

  const lores = review.lores.map(({ name, pages: lorePages }) => {
    const section = `universal-manifestation-lore:${slug(name)}`
    return {
      name,
      section,
      pages: lorePages,
      spells: lorePages.flatMap(page => parseLorePage(claim(page), page, name, section)),
    }
  })

  const manifestations = review.manifestations.map(({ name, printedTitle, pages: cardPages }) => {
    const section = `universal-manifestation:${slug(name)}`
    const [frontPage, backPage] = cardPages
    if (cardPages.length < 1 || cardPages.length > 2) fail(frontPage ?? 0, `${name} needs one or two cards`)
    const frontItems = claim(frontPage)
    const front = parseFrontCard(frontItems, frontPage, printedTitle, section)
    const frontAbilities = columnsOf(segmentsOf(front.body)).flatMap(column =>
      parseCardColumn(column, frontPage, section, backPage !== undefined)
    )
    let abilities = frontAbilities
    if (backPage !== undefined) {
      const backItems = claim(backPage)
      const body = backItems.filter(
        item => (near(item.height, BODY, 0.3) || near(item.height, BANNER, 0.3)) && item.y > FOOTER_Y
      )
      abilities = columnsOf(segmentsOf(body)).flatMap(column =>
        parseCardColumn(column, backPage, section, false)
      )
      const names = (list: UniversalCardAbility[]) =>
        list
          .map(ability => `${ability.name}|${ability.timing}`)
          .sort()
          .join(',')
      if (names(abilities) !== names(frontAbilities)) {
        fail(backPage, `${name} rules overleaf do not match the front card (${names(frontAbilities)})`)
      }
      abilities.forEach(ability =>
        assertPrinted(backItems, backPage, abilityStrings(ability), `ability ${ability.name}`)
      )
    } else {
      abilities.forEach(ability =>
        assertPrinted(frontItems, frontPage, abilityStrings(ability), `ability ${ability.name}`)
      )
    }
    if (!abilities.length) fail(frontPage, `${name} has no abilities`)
    front.printed.weapons.forEach(weapon =>
      assertPrinted(frontItems, frontPage, [weapon.name, weapon.abilities], `weapon ${weapon.name}`)
    )
    assertPrinted(frontItems, frontPage, front.printed.summoningReference, 'summoning reference')
    return { name, section, pages: cardPages, ...front.printed, abilities }
  })

  const artefactGroups = review.artefactGroups.map(({ name, pages: groupPages }) => {
    const section = `universal-artefacts:${slug(name)}`
    let restriction = ''
    const artefacts = groupPages.flatMap((page, index) => {
      const items = claim(page)
      // The group heading and its restriction line print above the first page's cards only.
      const header =
        index === 0
          ? items.filter(
              item => item.y > 140 && (near(item.height, STAT, 0.3) || near(item.height, BODY, 0.3))
            )
          : []
      if (index === 0) {
        if (!items.some(item => squash(item.str) === 'UNIVERSALARTEFACTSOFPOWER'))
          fail(page, 'no UNIVERSAL ARTEFACTS OF POWER heading')
        const lines = segmentsOf(header).sort((left, right) => right.y - left.y)
        if (squash(lines[0]?.text ?? '') !== squash(name)) fail(page, `artefact group heading is not ${name}`)
        restriction = lines
          .slice(1)
          .map(line => line.text)
          .join(' ')
        if (!/cannot be given/.test(restriction)) fail(page, 'no artefact restriction line')
      }
      const body = items.filter(
        item =>
          !header.includes(item) &&
          (near(item.height, BODY, 0.3) || near(item.height, BANNER, 0.3)) &&
          item.y > FOOTER_Y
      )
      const parsed = columnsOf(segmentsOf(body)).flatMap(column =>
        parseCardColumn(column, page, section, false)
      )
      parsed.forEach(ability =>
        assertPrinted(items, page, abilityStrings(ability), `artefact ${ability.name}`)
      )
      return parsed
    })
    return { name, restriction, section, pages: groupPages, artefacts }
  })

  const unread = Array.from(pages.keys()).filter(page => !claimed.has(page))
  if (unread.length) throw new Error(`Universal cards leave pages ${unread.join(', ')} unreviewed`)
  const extraction = { lores, manifestations, artefactGroups }
  return { ...extraction, checksum: checksum(extraction) }
}

export const extractUniversalCards = async (
  bytes: Uint8Array,
  review: UniversalCardsReview,
  loader: PdfDocumentLoader = createPdfJsDocumentLoader()
): Promise<UniversalCardsExtraction> => {
  const document = await loader.load(bytes)
  try {
    const pages = new Map<number, Item[]>()
    for (let page = 1; page <= document.numPages; page += 1) {
      pages.set(page, toItems(await (await document.getPage(page)).getTextItems()))
    }
    return parseUniversalCards(pages, review)
  } finally {
    await document.destroy()
  }
}
