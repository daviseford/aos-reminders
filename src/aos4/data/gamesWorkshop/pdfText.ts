import { createHash } from 'node:crypto'
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { artifactId, sourceRecordId, type RulesContextId, type SourceRecord } from '../../domain'
import type {
  GamesWorkshopDiagnostic,
  GamesWorkshopPdfDocument,
  GamesWorkshopPdfExtractionResult,
  GamesWorkshopPdfInput,
  GamesWorkshopPdfPage,
} from './records'

export interface PdfTextItem {
  str: string
  hasEOL?: boolean
  /** The next item continues this item's word, so no space belongs between them. */
  joinsNext?: boolean
  x?: number
  y?: number
  width?: number
  height?: number
}

/**
 * A stroked, perfectly horizontal line segment in page space. Games Workshop marks removed text
 * (a struck battle-profile note, a `DELETED` row or erratum) with a thin rule drawn through the
 * text's midline; pdf.js reports it as a path, never as a text-content attribute, so the text
 * alone reads struck words as live.
 */
export interface PdfHorizontalRule {
  x1: number
  x2: number
  y: number
  lineWidth: number
}

export interface PdfPageHandle {
  getTextItems(): Promise<PdfTextItem[]>
  /** Stroked horizontal segments, for strikethrough detection. A loader may omit it (no rules). */
  getHorizontalRules?(): Promise<PdfHorizontalRule[]>
}

export interface PdfDocumentHandle {
  numPages: number
  getPage(page: number): Promise<PdfPageHandle>
  destroy(): Promise<void>
}

export interface PdfDocumentLoader {
  load(bytes: Uint8Array): Promise<PdfDocumentHandle>
}

interface PdfJsTextContent {
  items: Array<{
    str?: unknown
    hasEOL?: unknown
    transform?: unknown
    width?: unknown
    height?: unknown
    fontName?: unknown
  }>
}

interface PdfJsPage {
  getTextContent(options: { normalizeWhitespace: boolean }): Promise<PdfJsTextContent>
  getOperatorList(): Promise<{ fnArray: number[]; argsArray: unknown[] }>
  commonObjs: { get(name: string): { differences?: Record<number, string> } }
}

interface PdfJsDocument {
  numPages: number
  getPage(page: number): Promise<PdfJsPage>
}

interface PdfJsLoadingTask {
  promise: Promise<PdfJsDocument>
  destroy(): Promise<void>
}

type Matrix = [number, number, number, number, number, number]

const multiply = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[1] * n[2],
  m[0] * n[1] + m[1] * n[3],
  m[2] * n[0] + m[3] * n[2],
  m[2] * n[1] + m[3] * n[3],
  m[4] * n[0] + m[5] * n[2] + n[4],
  m[4] * n[1] + m[5] * n[3] + n[5],
]

const isMatrix = (value: unknown): value is Matrix =>
  (Array.isArray(value) || ArrayBuffer.isView(value)) &&
  (value as ArrayLike<unknown>).length === 6 &&
  Array.from(value as ArrayLike<unknown>).every(entry => typeof entry === 'number')

/**
 * Collects every stroked single-segment horizontal path on a page, tracking the transformation
 * matrix through `save`/`restore`, `transform`, and form XObjects. pdf.js 6 batches a path into
 * one `constructPath` operation whose arguments are the painting operator and a flat draw-op
 * array (`0 x y` moveTo, `1 x y` lineTo); a strikethrough is exactly one moveTo and one lineTo.
 */
export const horizontalRulesFromOperatorList = (operatorList: {
  fnArray: ArrayLike<number>
  argsArray: ArrayLike<unknown>
}): PdfHorizontalRule[] => {
  const rules: PdfHorizontalRule[] = []
  let state = { matrix: [1, 0, 0, 1, 0, 0] as Matrix, lineWidth: 1 }
  const stack: (typeof state)[] = []
  for (let index = 0; index < operatorList.fnArray.length; index += 1) {
    const operator = operatorList.fnArray[index]
    const args = operatorList.argsArray[index] as unknown[] | null
    if (operator === OPS.save) {
      stack.push(state)
    } else if (operator === OPS.restore || operator === OPS.paintFormXObjectEnd) {
      state = stack.pop() ?? state
    } else if (operator === OPS.paintFormXObjectBegin) {
      stack.push(state)
      if (args && isMatrix(args[0]))
        state = { ...state, matrix: multiply(Array.from(args[0]) as Matrix, state.matrix) }
    } else if (operator === OPS.transform && args && args.length === 6 && isMatrix(args)) {
      state = { ...state, matrix: multiply(Array.from(args) as Matrix, state.matrix) }
    } else if (operator === OPS.setLineWidth && args && typeof args[0] === 'number') {
      state = { ...state, lineWidth: args[0] }
    } else if (operator === OPS.constructPath && args && args[0] === OPS.stroke) {
      const data = Array.isArray(args[1]) ? (args[1][0] as ArrayLike<number> | null | undefined) : undefined
      if (!data || data.length !== 6 || data[0] !== 0 || data[3] !== 1) continue
      const [a, b, c, d, e, f] = state.matrix
      const start = { x: a * data[1] + c * data[2] + e, y: b * data[1] + d * data[2] + f }
      const end = { x: a * data[4] + c * data[5] + e, y: b * data[4] + d * data[5] + f }
      if (Math.abs(start.y - end.y) > 0.01 || Math.abs(start.x - end.x) < 1) continue
      rules.push({
        x1: Math.min(start.x, end.x),
        x2: Math.max(start.x, end.x),
        y: start.y,
        lineWidth: state.lineWidth * Math.sqrt(Math.abs(a * d - b * c)),
      })
    }
  }
  return rules
}

/**
 * The text items a strikethrough rule crosses. A rule strikes an item when it runs through the
 * item's midline band (20-60% of the glyph height above the baseline) and covers at least 90% of
 * its width; the rule itself must be thin and no longer than the items it strikes, which keeps
 * table borders and decorative bars (thicker, or spanning whole cells) from reading as strikes.
 */
export const struckTextItems = <TItem extends PdfTextItem>(
  items: TItem[],
  rules: PdfHorizontalRule[]
): Set<TItem> => {
  const struck = new Set<TItem>()
  rules
    .filter(rule => rule.lineWidth <= 1)
    .forEach(rule => {
      const hits = items.filter(item => {
        if (
          typeof item.x !== 'number' ||
          typeof item.y !== 'number' ||
          !item.width ||
          !item.height ||
          !item.str.trim()
        ) {
          return false
        }
        const covered = Math.min(rule.x2, item.x + item.width) - Math.max(rule.x1, item.x)
        return (
          rule.y > item.y + item.height * 0.2 &&
          rule.y < item.y + item.height * 0.6 &&
          covered >= item.width * 0.9
        )
      })
      if (!hits.length) return
      const left = Math.min(...hits.map(item => item.x!))
      const right = Math.max(...hits.map(item => item.x! + item.width!))
      if (right - left < (rule.x2 - rule.x1) * 0.9) return
      hits.forEach(item => struck.add(item))
    })
  return struck
}

const GLYPH_CHARACTERS: Record<string, string> = {
  zero: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  exclam: '!',
}

/**
 * The text a PDF glyph name spells (`e.sc` → `e`, `six.taboldstyle` → `6`, `R_A` → `RA`,
 * `u002D.j` → `-`), or undefined for a name outside that convention.
 */
export const glyphNameText = (name: string): string | undefined => {
  const parts = name
    .split('.')[0]
    .split('_')
    .map(part => {
      if (/^[A-Za-z]$/.test(part)) return part
      const codePoint = part.match(/^(?:uni|u)([0-9A-F]{4})$/)?.[1]
      return codePoint ? String.fromCodePoint(parseInt(codePoint, 16)) : GLYPH_CHARACTERS[part]
    })
  return parts.every(part => part !== undefined) ? parts.join('') : undefined
}

// eslint-disable-next-line no-control-regex
const CONTROL_CHARACTER = /^[\u0000-\u001f\u007f-\u009f]$/

/** One painted glyph: what pdf.js reads it as, and the text its name spells when that is a control code. */
export interface PdfGlyph {
  raw: string
  named?: string
  fontName: string
  run: number
}

/**
 * Restores named glyphs in pdf.js text items. pdf.js keeps some control codes in the text and turns
 * others (tab, line feed, carriage return) into a space or nothing, so the items alone cannot tell a
 * lost letter from a real space. The painted glyphs, in the same order, can. pdf.js leaves out runs
 * painted off the page, so whole runs may be skipped between items; an item that matches no run in
 * its own font throws, because a guessed keyword must never reach the review. `joined` marks an item
 * that continues the previous item's word, which pdf.js split at the lost letter.
 */
export const restoreNamedGlyphs = (
  items: Array<{ str: string; fontName: string }>,
  glyphs: PdfGlyph[]
): Array<{ str: string; joined: boolean }> => {
  const isSpace = (glyph?: PdfGlyph) => glyph !== undefined && !glyph.named && !glyph.raw.trim()
  const isLost = (glyph?: PdfGlyph) => glyph?.named !== undefined && !glyph.raw.trim()

  const restoreAt = (item: { str: string; fontName: string }, start: number) => {
    let next = start
    let text = ''
    // Lost letters up to the next readable glyph, with the real spaces that follow them.
    const takeLost = () => {
      let taken = ''
      while (isSpace(glyphs[next]) || isLost(glyphs[next])) taken += glyphs[next++].named ?? (taken && ' ')
      text += taken
    }
    for (let index = 0; index < item.str.length;) {
      if (!item.str[index].trim()) {
        if (isLost(glyphs[next])) takeLost()
        else text += item.str[index]
        index += 1
        continue
      }
      takeLost()
      const glyph = glyphs[next]
      const raw = [glyph?.raw, glyph?.raw.normalize('NFKC')].find(
        read => read && item.str.startsWith(read, index)
      )
      if (!raw || glyph.fontName !== item.fontName) return undefined
      text += glyph.named ?? raw
      index += raw.length
      next += 1
    }
    return { text, next }
  }

  let next = 0
  const restoredItems: Array<{ str: string; joined: boolean }> = []
  // A lost letter that ends its run belongs to the item before it.
  const takeTrailing = () => {
    let end = next
    while (end > 0 && isLost(glyphs[end]) && glyphs[end].run === glyphs[end - 1].run) end += 1
    if (end > next && glyphs[end]?.run !== glyphs[end - 1].run && restoredItems.length) {
      while (next < end) restoredItems[restoredItems.length - 1].str += glyphs[next++].named
    }
  }
  items.forEach(item => {
    takeTrailing()
    for (let start = next; start <= glyphs.length;) {
      const restored = restoreAt(item, start)
      if (restored) {
        const joined =
          start > 0 &&
          restored.next > start &&
          [glyphs[start - 1], glyphs[start]].every(glyph => !isSpace(glyph)) &&
          glyphs[start - 1].run === glyphs[start].run
        next = restored.next
        restoredItems.push({ str: restored.text, joined })
        return
      }
      const run = glyphs[start]?.run
      do start += 1
      while (glyphs[start] && glyphs[start].run === run)
    }
    throw new Error(`PDF glyphs do not match the page text "${item.str.slice(0, 40)}"`)
  })
  takeTrailing()
  return restoredItems
}

const pageGlyphs = async (page: PdfJsPage): Promise<PdfGlyph[]> => {
  const { fnArray, argsArray } = await page.getOperatorList()
  let fontName = ''
  const saved: string[] = []
  return fnArray.flatMap((operator, run) => {
    const args = argsArray[run] as unknown[]
    if (operator === OPS.save) saved.push(fontName)
    if (operator === OPS.restore) fontName = saved.pop() ?? fontName
    if (operator === OPS.setFont) fontName = String(args[0])
    if (operator !== OPS.showText) return []
    const { differences } = page.commonObjs.get(fontName)
    return (args[0] as Array<number | { unicode: string; originalCharCode: number }>).flatMap(glyph => {
      if (typeof glyph === 'number') return []
      const name = CONTROL_CHARACTER.test(glyph.unicode) ? differences?.[glyph.originalCharCode] : undefined
      return [{ raw: glyph.unicode, named: name && glyphNameText(name), fontName, run }]
    })
  })
}

/**
 * `resolveNamedGlyphs` recovers text the PDF gives no Unicode mapping for. The December 2026
 * downloads set keywords in small capitals that pdf.js reports as raw control codes, so `Hero`
 * reads as `H` and `Ward (6+)` as `W (+)`. It is opt-in per document because older accepted PDFs
 * carry the same codes and their reviewed page checksums cover them.
 */
export const createPdfJsDocumentLoader = ({
  resolveNamedGlyphs = false,
}: { resolveNamedGlyphs?: boolean } = {}): PdfDocumentLoader => ({
  async load(bytes) {
    // pdfjs-dist 6 runs the worker inline in Node (fake worker); `disableWorker` no longer exists,
    // and `destroy()` moved from the document to the loading task. It also rejects Node Buffers
    // outright, and the artifact cache hands out `readFile` Buffers, so copy into a plain
    // Uint8Array here — the copy also keeps pdf.js from ever touching cached bytes.
    const loadingTask = (
      getDocument as unknown as (options: {
        data: Uint8Array
        isEvalSupported: boolean
        fontExtraProperties: boolean
      }) => PdfJsLoadingTask
    )({
      data: new Uint8Array(bytes),
      isEvalSupported: false,
      fontExtraProperties: resolveNamedGlyphs,
    })
    const document = await loadingTask.promise

    return {
      numPages: document.numPages,
      async getPage(pageNumber) {
        const page = await document.getPage(pageNumber)
        return {
          async getTextItems() {
            const content = await page.getTextContent({ normalizeWhitespace: true })
            const texts = content.items.map(item => ({
              str: typeof item.str === 'string' ? item.str : '',
              fontName: String(item.fontName),
            }))
            const readable = resolveNamedGlyphs
              ? restoreNamedGlyphs(texts, await pageGlyphs(page))
              : texts.map(({ str }) => ({ str, joined: false }))
            return content.items.flatMap((item, index) => {
              if (typeof item.str !== 'string') return []
              const transform =
                Array.isArray(item.transform) &&
                item.transform.length >= 6 &&
                item.transform.every(value => typeof value === 'number')
                  ? item.transform
                  : undefined
              return [
                {
                  str: readable[index].str,
                  ...(readable[index + 1]?.joined ? { joinsNext: true } : {}),
                  hasEOL: item.hasEOL === true,
                  ...(transform ? { x: transform[4], y: transform[5] } : {}),
                  ...(typeof item.width === 'number' ? { width: item.width } : {}),
                  ...(typeof item.height === 'number' ? { height: item.height } : {}),
                },
              ]
            })
          },
          async getHorizontalRules() {
            return horizontalRulesFromOperatorList(await page.getOperatorList())
          },
        }
      },
      destroy: () => loadingTask.destroy(),
    }
  },
})

export interface PdfTextExtractionOptions {
  maxPages?: number
  maxTextBytes?: number
  timeoutMs?: number
  rulesContextIds?: RulesContextId[]
  loader?: PdfDocumentLoader
}

const normalizedPageText = (items: PdfTextItem[]): string =>
  items
    .map(item => `${item.str}${item.joinsNext ? '' : item.hasEOL ? '\n' : ' '}`)
    .join('')
    .replace(/\u00a0/g, ' ')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

const textChecksum = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex')

const diagnosticForPdfError = (error: unknown, url: string): GamesWorkshopDiagnostic => {
  const name =
    typeof error === 'object' && error !== null && 'name' in error
      ? String((error as { name: unknown }).name)
      : ''
  const message = error instanceof Error ? error.message : String(error)
  if (name === 'PasswordException' || /password|encrypted/i.test(message)) {
    return {
      code: 'pdf-encrypted',
      severity: 'error',
      message: 'Games Workshop PDF is encrypted and cannot be inspected',
      url,
    }
  }
  return {
    code: 'pdf-extraction-error',
    severity: 'error',
    message: `Games Workshop PDF extraction failed: ${message}`,
    url,
  }
}

const extract = async (
  input: GamesWorkshopPdfInput,
  options: Required<Pick<PdfTextExtractionOptions, 'maxPages' | 'maxTextBytes' | 'rulesContextIds'>> & {
    loader: PdfDocumentLoader
  }
): Promise<GamesWorkshopPdfExtractionResult> => {
  let document: PdfDocumentHandle | undefined
  try {
    document = await options.loader.load(input.bytes)
    if (document.numPages > options.maxPages) {
      return {
        diagnostics: [
          {
            code: 'pdf-page-limit',
            severity: 'error',
            message: `Games Workshop PDF has ${document.numPages} pages; limit is ${options.maxPages}`,
            url: input.download.url,
          },
        ],
      }
    }

    const pages: GamesWorkshopPdfPage[] = []
    let textBytes = 0
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber)
      const text = normalizedPageText(await page.getTextItems())
      textBytes += new TextEncoder().encode(text).byteLength
      if (textBytes > options.maxTextBytes) {
        return {
          diagnostics: [
            {
              code: 'pdf-text-byte-limit',
              severity: 'error',
              message: `Games Workshop PDF text exceeded the ${options.maxTextBytes}-byte limit`,
              url: input.download.url,
              page: pageNumber,
            },
          ],
        }
      }
      pages.push({ page: pageNumber, text })
    }

    if (!pages.some(page => page.text)) {
      return {
        diagnostics: [
          {
            code: 'pdf-image-only',
            severity: 'error',
            message: 'Games Workshop PDF contains no extractable text',
            url: input.download.url,
          },
        ],
      }
    }

    const id = artifactId(input.artifact.checksum)
    const sourceRecords: SourceRecord[] = pages.map(page => ({
      id: sourceRecordId('games-workshop', `${input.artifact.checksum}:page:${page.page}`),
      artifactId: id,
      locator: { kind: 'page', page: page.page },
      recordChecksum: textChecksum(page.text),
      rulesContextIds: [...options.rulesContextIds],
    }))
    const result: GamesWorkshopPdfDocument = {
      artifactId: id,
      download: input.download,
      pages,
      sourceRecords,
    }
    return { document: result, diagnostics: [] }
  } catch (error) {
    return {
      diagnostics: [diagnosticForPdfError(error, input.download.url)],
    }
  } finally {
    if (document) {
      try {
        await document.destroy()
      } catch {
        // Extraction output and its primary diagnostic remain more useful than a
        // cleanup failure from the PDF runtime.
      }
    }
  }
}

export const extractGamesWorkshopPdfText = async (
  input: GamesWorkshopPdfInput,
  options: PdfTextExtractionOptions = {}
): Promise<GamesWorkshopPdfExtractionResult> => {
  const timeoutMs = options.timeoutMs ?? 20_000
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<GamesWorkshopPdfExtractionResult>(resolve => {
    timer = setTimeout(
      () =>
        resolve({
          diagnostics: [
            {
              code: 'pdf-timeout',
              severity: 'error',
              message: `Games Workshop PDF extraction exceeded ${timeoutMs}ms`,
              url: input.download.url,
            },
          ],
        }),
      timeoutMs
    )
  })

  try {
    return await Promise.race([
      extract(input, {
        loader: options.loader ?? createPdfJsDocumentLoader(),
        maxPages: options.maxPages ?? 200,
        maxTextBytes: options.maxTextBytes ?? 8 * 1024 * 1024,
        rulesContextIds: options.rulesContextIds ?? [],
      }),
      timeout,
    ])
  } finally {
    if (timer) clearTimeout(timer)
  }
}
