import { describe, expect, it } from 'vitest'
import {
  acquireGamesWorkshopArticle,
  parseArticleArguments,
} from '../../aos4/data/gamesWorkshop/articleCommand'
import { gamesWorkshopArticleUrl, parseGamesWorkshopArticle } from '../../aos4/data/gamesWorkshop/article'
import { artifactChecksum, MemoryArtifactCache, type HttpResponse } from '../../aos4/data'
import { sourceRecordId } from '../../aos4/domain'
import {
  extractOfficialFactionOptionSources,
  officialArticleCardText,
  validateOfficialDocuments,
} from '../../aos4/generate/corpusCommand'
import type { CorpusReview } from '../../aos4/generate/corpus'

const URL_ = 'https://www.warhammer-community.com/en-gb/articles/abc123/new-rules/'
const IMAGE =
  'https://assets.warhammer-community.com/img/articles/x/prayer-card.jpg?width=2560&amp;format=webp'
const TRANSCRIPT =
  '<p><strong>FIXTURE PRAYERS</strong></p><p><strong>Your Hero Phase</strong></p>' +
  '<p><strong>FIXTURE BITE (4)</strong></p><p><em>Flavour.</em></p>' +
  '<p><strong>Declare</strong>: Pick a friendly <strong>PRIEST </strong>within 12&quot;.</p>' +
  '<p><strong>Effect:</strong> If the roll was 8+, pick <strong>another</strong> unit.</p>' +
  '<p><strong>KEYWORDS: PRAYER, UNLIMITED</strong></p>'
const card = (image = IMAGE, transcript = `<div class="p-10 wysiwyg">${TRANSCRIPT}</div>`) =>
  `<div class="article-boxOut w-full"><div class="column"><img src="${image}"/>${transcript}</div></div>`
const page = (body = card(), canonical = URL_) =>
  new TextEncoder().encode(
    `<html><head><link rel="canonical" href="${canonical}"/><meta property="og:title" content="New rules"/></head>` +
      `<body><div class="column wysiwyg"><p>FIXTURE BITE (9)</p></div>${body}</body></html>`
  )
const SECTION = 'card:prayer-card.jpg'

const response = (
  body: Uint8Array,
  contentType = 'text/html; charset=utf-8',
  status = 200
): HttpResponse => ({
  status,
  headers: { 'content-type': contentType, location: 'https://www.warhammer-community.com/en-gb/' },
  body: (async function* () {
    yield body
  })(),
})
const acquire = (reply: HttpResponse, address = '203.0.113.10') =>
  acquireGamesWorkshopArticle(URL_, {
    transport: { request: async () => reply },
    cache: new MemoryArtifactCache(),
    now: () => '2026-12-08T00:00:00.000Z',
    resolveAddresses: async () => [address],
  })

describe('Warhammer Community article acquisition', () => {
  it('accepts only an exact article URL', () => {
    expect(parseArticleArguments(['--url', URL_, '--output', 'out']).url).toBe(URL_)
    ;[
      URL_.replace('https', 'http'),
      URL_.replace('www.', 'evil.'),
      URL_.replace('www.', 'user@www.'),
      URL_.replace('.com/', '.com:8443/'),
      `${URL_}?preview=1`,
      'https://www.warhammer-community.com/en-gb/downloads/age-of-sigmar/',
    ].forEach(url => expect(() => gamesWorkshopArticleUrl(url)).toThrow(/Not a Warhammer Community article/))
  })

  it('keeps the media, redirect, and address guards, and rejects another article', async () => {
    const { entry, article } = await acquire(response(page()))
    expect(entry).toMatchObject({ adapterVersion: 'games-workshop-article/1', mediaType: 'text/html' })
    expect(article.cards.map(value => value.section)).toEqual([SECTION])
    await expect(acquire(response(page(), 'application/pdf'))).rejects.toThrow()
    await expect(acquire(response(page(), undefined, 302))).rejects.toThrow(/redirects/)
    await expect(acquire(response(page()), '127.0.0.1')).rejects.toThrow()
    await expect(acquire(response(page(card(), URL_.replace('abc123', 'zzz999'))))).rejects.toThrow(
      /returned .*zzz999/
    )
  })
})

describe('Warhammer Community card transcripts', () => {
  it('reads only a transcript paired with one publisher image', () => {
    expect(parseGamesWorkshopArticle(page()).cards[0].text.split('\n')).toEqual([
      'FIXTURE PRAYERS',
      'Your Hero Phase',
      'FIXTURE BITE (4)',
      'Flavour.',
      'Declare: Pick a friendly PRIEST within 12".',
      'Effect: If the roll was 8+, pick another unit.',
      'KEYWORDS: PRAYER, UNLIMITED',
    ])
    // An image with no transcript, or someone else's image, is never evidence.
    expect(parseGamesWorkshopArticle(page(card(IMAGE, ''))).cards).toEqual([])
    expect(parseGamesWorkshopArticle(page(card('https://example.com/prayer-card.jpg'))).cards).toEqual([])
    expect(() => parseGamesWorkshopArticle(page(card() + card()))).toThrow(/repeats a rules card/)
  })
})

describe('reviewed article evidence', () => {
  const bytes = page()
  const checksum = artifactChecksum(bytes)
  const [parsed] = parseGamesWorkshopArticle(bytes).cards
  const recordId = sourceRecordId('games-workshop', `${checksum}:${SECTION}`)
  const artifact = {
    requestUrl: URL_,
    finalUrl: URL_,
    redirectChain: [],
    retrievedAt: '2026-12-08T00:00:00.000Z',
    adapterVersion: 'games-workshop-article/1',
    mediaType: 'text/html',
    byteLength: bytes.byteLength,
    checksum,
  }
  const ability = {
    name: 'Fixture Bite',
    timing: 'Your Hero Phase',
    declare: 'Pick a friendly PRIEST within 12".',
    effect: 'If the roll was 8+, pick another unit.',
    keywords: ['Prayer', 'Unlimited'],
    costValue: 4,
  }
  const review = (changes: { ability?: object; option?: object; document?: object; page?: string } = {}) =>
    ({
      rulesContext: { id: 'rules-context:fixture' },
      officialDocuments: [
        {
          title: 'New rules',
          documentKind: 'reference',
          rulesContextIds: ['rules-context:fixture'],
          artifact,
          sourceRecords: [{ id: recordId, section: SECTION, recordChecksum: parsed.recordChecksum }],
          ...changes.document,
        },
      ],
      officialFactionOptionSources: [
        {
          artifactChecksum: checksum,
          page: changes.page ?? SECTION,
          faction: 'Seraphon',
          officialSourceRecordIds: [],
          options: [
            {
              name: 'Fixture Prayers',
              optionType: 'prayer-lore',
              groupName: 'Prayer Lore',
              section: 'option:fixture-prayers',
              createsType: true,
              abilities: [{ ...ability, ...changes.ability }],
              ...changes.option,
            },
          ],
          reason: 'test',
        },
      ],
    }) as unknown as CorpusReview
  const extract = (value: CorpusReview) =>
    extractOfficialFactionOptionSources(value, officialArticleCardText(value.officialDocuments[0], bytes))

  it('turns the exact card into a prayer with its chanting value', () => {
    expect(extract(review())[0].facts[0].abilities).toEqual([
      expect.objectContaining({ ...ability, kind: 'prayer' }),
    ])
  })

  it.each([
    ['another chanting value', { ability: { costValue: 5 } }],
    ['no chanting value', { ability: { costValue: undefined } }],
    ['punctuation that changes the rule', { ability: { effect: 'If the roll was 8, pick another unit.' } }],
    ['partial effect text', { ability: { effect: 'If the roll was 8+' } }],
    ['a dropped keyword', { ability: { keywords: ['Prayer'] } }],
    ['a dropped declare step', { ability: { declare: undefined } }],
    ['another lore', { option: { name: 'Other Prayers' } }],
    ['an unreviewed card', { page: 'card:other.jpg' }],
  ])('rejects %s', (_label, changes) => {
    expect(() => extract(review(changes))).toThrow(/does not match|omits|not reviewed evidence/)
  })

  // Each variant is parsed from its own page and correctly pinned, so only the card match can reject it.
  const extractFrom = (transcript: string) => {
    const changed = page(card(IMAGE, `<div class="wysiwyg">${transcript}</div>`))
    const changedChecksum = artifactChecksum(changed)
    const [changedCard] = parseGamesWorkshopArticle(changed).cards
    const value = review({
      document: {
        artifact: { ...artifact, checksum: changedChecksum, byteLength: changed.byteLength },
        sourceRecords: [
          {
            id: sourceRecordId('games-workshop', `${changedChecksum}:${SECTION}`),
            section: SECTION,
            recordChecksum: changedCard.recordChecksum,
          },
        ],
      },
    })
    value.officialFactionOptionSources![0].artifactChecksum = changedChecksum
    return extractOfficialFactionOptionSources(
      value,
      officialArticleCardText(value.officialDocuments[0], changed)
    )
  }
  const EFFECT = '<p><strong>Effect:</strong> If the roll was 8+, pick <strong>another</strong> unit.</p>'
  const FLAVOUR = '<p><em>Flavour.</em></p>'

  it('accepts a card with or without its one flavour sentence', () => {
    expect(extractFrom(TRANSCRIPT)).toHaveLength(1)
    expect(extractFrom(TRANSCRIPT.replace(FLAVOUR, ''))).toHaveLength(1)
  })

  it.each([
    ['a second effect', EFFECT, `${EFFECT}<p>Effect: Heal (3) that unit.</p>`],
    ['a repeated effect', EFFECT, EFFECT + EFFECT],
    ['an unlabelled paragraph after the effect', EFFECT, `${EFFECT}<p>Heal (3) that unit.</p>`],
    ['another labelled rule', FLAVOUR, '<p>Reaction: You declared a Fight ability.</p>'],
    ['a second flavour line', FLAVOUR, FLAVOUR + FLAVOUR],
    ['a second declare step', EFFECT, `<p>Declare: Pick a unit.</p>${EFFECT}`],
    ['a repeated timing', FLAVOUR, '<p>Your Hero Phase</p>'],
    ['a second ability title', FLAVOUR, '<p>OTHER BITE (5)</p>'],
    ['a repeated lore title', FLAVOUR, '<p>FIXTURE PRAYERS</p>'],
    ['text after the keywords', /$/, '<p>Designer’s note.</p>'],
    ['repeated keywords', /$/, '<p>KEYWORDS: PRAYER, UNLIMITED</p>'],
  ])('rejects a card that also prints %s', (_label, from, to) => {
    expect(() => extractFrom(TRANSCRIPT.replace(from, to))).toThrow(/does not match its New rules card/)
  })

  it('rejects a changed transcript or a record that names another card', () => {
    const record = { id: recordId, section: SECTION, recordChecksum: parsed.recordChecksum }
    ;[
      { ...record, recordChecksum: 'f'.repeat(64) },
      { ...record, section: 'card:other.jpg' },
      { ...record, id: sourceRecordId('games-workshop', `${checksum}:card:other.jpg`) },
    ].forEach(value =>
      expect(() => extract(review({ document: { sourceRecords: [value] } }))).toThrow(/no longer matches/)
    )
  })

  it('pins the article, and never lets it stand in for a PDF or a points document', () => {
    const manifest = { schemaVersion: 1 as const, artifacts: [artifact] }
    expect(() => validateOfficialDocuments(manifest, review())).not.toThrow()
    expect(() => validateOfficialDocuments(manifest, { ...review(), officialDocuments: [] })).toThrow(
      /missing review metadata/
    )
    expect(() =>
      validateOfficialDocuments(manifest, review({ document: { documentKind: 'battle-profiles' } }))
    ).toThrow(/wrong kind/)
    expect(() =>
      validateOfficialDocuments(
        { schemaVersion: 1, artifacts: [{ ...artifact, adapterVersion: 'games-workshop-pdf/1' }] },
        review()
      )
    ).toThrow(/not pinned/)
    const html = { ...artifact, adapterVersion: 'games-workshop-pdf/1' }
    expect(() =>
      validateOfficialDocuments(
        { schemaVersion: 1, artifacts: [html] },
        review({ document: { artifact: html } })
      )
    ).toThrow(/not pinned/)
  })
})
