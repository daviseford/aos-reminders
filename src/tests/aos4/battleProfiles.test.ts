import {
  extractGamesWorkshopBattleProfiles,
  extractGamesWorkshopBattleProfileSupplement,
  type PdfDocumentLoader,
  type PdfHorizontalRule,
  type PdfTextItem,
} from '../../aos4/data'

const item = (str: string, x: number, y: number): PdfTextItem => ({ str, x, y })

const unitPage = (name: string, unitSize: number, points: number, baseSizes = '40mm'): PdfTextItem[] => [
  item('UNIT SIZE', 155, 760),
  item('UNITS', 40, 750),
  item(name, 40, 700),
  item(String(unitSize), 160, 700),
  item(String(points), 210, 700),
  item('Warrior', 260, 700),
  item(baseSizes, 520, 700),
]

const lordTerminosPage = (): PdfTextItem[] => [
  item('UNIT SIZE', 155, 760),
  item('HEROES', 40, 750),
  item('Lord-Terminos', 40, 700),
  item('1', 160, 700),
  item('140', 210, 700),
  item('0-1 Stormcast Exemplar', 260, 700),
  item('40mm [1],', 505, 700),
  item('2', 525, 700),
  item('5', 530, 700),
  item('m', 535, 700),
  item('m [1]', 540, 700),
]

const validMultiBasePage = (): PdfTextItem[] => [
  item('UNIT SIZE', 155, 760),
  item('UNITS', 40, 750),
  item('Mixed-base unit', 40, 700),
  item('4', 160, 700),
  item('180', 210, 700),
  item('Warrior', 260, 700),
  item('.', 505, 712),
  item('28.5mm [3]', 505, 704),
  item('or', 525, 700),
  item('40mm [1]', 505, 696),
]

const championBasePage = (): PdfTextItem[] => [
  item('UNIT SIZE', 155, 760),
  item('UNITS', 40, 750),
  item('Champion-base unit', 40, 700),
  item('3', 160, 700),
  item('170', 210, 700),
  item('Warrior', 260, 700),
  item('60 × 35mm.', 505, 708),
  item('Champion is', 505, 700),
  item('40mm.', 505, 692),
]

const continuedMultiBasePage = (): PdfTextItem[] => [
  ...unitPage('Upper unit', 10, 150, '32mm').map(value => ({
    ...value,
    y: value.y === 700 ? 722 : value.y,
  })),
  item('Claws of Karanak', 40, 700),
  item('8', 160, 700),
  item('100', 210, 700),
  item('Bloodbound', 260, 700),
  item('60 × 35mm', 515, 712),
  item('[1], 40mm [1],', 510, 704),
  item('32mm [2],', 515, 696),
  item('28.5mm [4]', 515, 688),
  ...unitPage('Lower unit', 5, 120, '60mm').map(value => ({
    ...value,
    y: value.y === 700 ? 678 : value.y,
  })),
]

const rosterPage = (): PdfTextItem[] => [
  item('Heroic Trait', 40, 700),
  item('Shock and Awe', 180, 700),
  item('20', 280, 700),
  item('Scourge of Aqshy only', 320, 700),
]

const manifestationPage = (): PdfTextItem[] => [
  item('NAME', 40, 760),
  item('Primal Energy', 40, 700),
  item('20', 280, 700),
  item('One manifestation lore', 320, 700),
]

const regimentPage = (): PdfTextItem[] => [
  item('MERCENARY CH AOS Saviours of Cinderfall', 40, 700),
  item('UNIT SUMMARY Callis, Toll and companions', 130, 700),
  item('310', 250, 700),
  item('NOTES Order armies only', 320, 700),
]

const legendsHeroPage = (): PdfTextItem[] => [
  item('LEGENDS HEROES', 40, 750),
  item('UNIT SIZE', 155, 750),
  item('S K A V E N', 300, 770),
  item('R EGIMENT OPTIONS', 260, 750),
  item('Tomb Banshee', 40, 700),
  item('1', 160, 700),
  item('130', 210, 700),
  item('0-1 Black Coach, Any Infantry', 260, 700),
  item('This Hero can join an eligible regiment as a Cursed Soul.', 405, 700),
  item('32mm', 520, 700),
]

const verticallyCenteredNotesPage = (): PdfTextItem[] => [
  item('HEROES', 40, 750),
  item('UNIT SIZE', 155, 750),
  item('Upper Hero', 40, 700),
  item('1', 160, 700),
  item('100', 210, 700),
  item('Any Upper', 260, 700),
  item('Upper note.', 405, 700),
  item('32mm', 520, 700),
  item('Lower Hero', 40, 665),
  item('1', 160, 665),
  item('120', 210, 665),
  item('Any Lower', 260, 665),
  item('This long lower note', 405, 685),
  item('begins above its numeric row', 405, 677),
  item('and continues over several', 405, 669),
  item('vertically centred lines', 405, 661),
  item('without belonging to', 405, 653),
  item('the upper profile.', 405, 645),
  item('40mm', 520, 665),
]

const rightEdgeNotesPage = (): PdfTextItem[] => [
  item('HEROES', 40, 750),
  item('UNIT SIZE', 155, 750),
  item('Black Ark Fleetmaster', 40, 700),
  item('1', 160, 700),
  item('90', 210, 700),
  item('Any Aelf', 260, 700),
  item('This Hero can join a Sorceress on Black Dragon', 401, 700),
  item('’s regiment.', 501, 700),
  item('25mm', 525, 700),
]

const verticallyCenteredRegimentNotesPage = (): PdfTextItem[] => [
  item('Upper Regiment', 40, 700),
  item('1 Upper Unit', 130, 700),
  item('200', 250, 700),
  item('Upper note.', 320, 700),
  item('Lower Regiment', 40, 665),
  item('1 Lower Unit', 130, 665),
  item('300', 250, 665),
  item('This Regiment of Renown can be included in the following factions:', 320, 685),
  item('Lower faction one, Lower faction two.', 320, 674),
  item('The note continues over several', 320, 666),
  item('vertically centred lines', 320, 658),
  item('without belonging to', 320, 650),
  item('the upper regiment.', 320, 642),
]

const fragmentedAndBleedingTextPage = (): PdfTextItem[] => [
  item('UNIT SIZE', 155, 760),
  item('UNITS', 40, 750),
  item('Wa r Hyd ra', 40, 700),
  item('1', 160, 700),
  item('170', 210, 700),
  item(
    'R E L E V A N T K E Y WOR DS Da e m o n, C ava l r y NOTES This unit cannot be reinforced.',
    260,
    700
  ),
  item('120 × 92mm', 520, 700),
]

const wrappedKeywordBelowNotePage = (): PdfTextItem[] => [
  item('LEGENDS UNITS', 40, 750),
  item('UNIT SIZE', 155, 750),
  item('Khagra’s Ravagers', 40, 700),
  item('4', 160, 700),
  item('170', 210, 700),
  item('Unique, Warriors of Chaos,', 260, 704),
  item('This unit cannot be reinforced.', 399, 700),
  item('Infantry', 260, 696),
  item('32mm', 520, 700),
]

const fragmentedOfficialRosterNamesPage = (): PdfTextItem[] =>
  [
    'Bu l l fat her’s Scor n',
    'G od sw rat h Wa rba nd',
    'Fool ’s C ap',
    'Trophy Sku l ls',
    'Wa rbeat s',
    'Wei rd fi st',
  ].flatMap((name, index) => {
    const y = 700 - index * 20
    return [
      item('Artefact of Power', 40, y),
      item(name, 180, y),
      item('10', 280, y),
      item('Scourge of Aqshy', 320, y),
    ]
  })

const fragmentedOfficialUnitNamesPage = (): PdfTextItem[] => [
  item('UNIT SIZE', 155, 760),
  item('HEROES', 40, 750),
  ...[
    'Tree-Revena nts',
    'Tzaa ngors',
    'Wa r Despot',
    'A rch-Wa rlock',
    'Mor tek Tria xes',
    'Wa rcha nter',
    'K a ma ndora’s Blades',
    'K a i na n’s Reapers',
    'Z a rbag’s Git z',
  ].flatMap((name, index) => {
    const y = 720 - index * 22
    return [
      item(name, 40, y),
      item('1', 160, y),
      item('100', 210, y),
      item('Any S k av e n, Any Ogor M aw t r i be s', 260, y),
      item(
        index === 0
          ? 'This Hero can join a Sorceress ’ or Trugg ’s regiment.'
          : 'This Hero can join Trugg ’s regiment.',
        405,
        y
      ),
      item(index === 0 ? '40mm [1], . 28.5mm [1]' : '40mm', 520, y),
    ]
  }),
]

const fragmentedOfficialRegimentNamesPage = (): PdfTextItem[] =>
  ['Nu rg le’s Gi ft', 'K r it tok ’s Claw pack', 'Phu lgot h ’s Shudderhood'].flatMap((name, index) => {
    const y = 700 - index * 30
    return [
      item(name, 40, y),
      item('1 Unit', 130, y),
      item('300', 250, y),
      item('Order armies only.', 320, y),
    ]
  })

/** A printed section title, as pdf.js reports the ~19pt faction and section headings. */
const title = (str: string, y = 790): PdfTextItem => ({ str, x: 208, y, height: 19 })

// The July 2026 main document's section order, which the fake main documents below follow.
const JULY_2026_FACTION_PAGES: Array<[string, number[]]> = [
  ['CITIES OF SIGMAR', [3, 4, 5, 6]],
  ['DAUGHTERS OF KHAINE', [7, 8]],
  ['FYRESLAYERS', [9, 10]],
  ['IDONETH DEEPKIN', [11, 12]],
  ['KHARADRON OVERLORDS', [13, 14]],
  ['LUMINETH REALM-LORDS', [15, 16]],
  ['SERAPHON', [17, 18]],
  ['STORMCAST ETERNALS', [19, 20, 21, 22]],
  ['SYLVANETH', [23, 24]],
  ['BLADES OF KHORNE', [25, 26]],
  ['DISCIPLES OF TZEENTCH', [27, 28]],
  ['HEDONITES OF SLAANESH', [29, 30]],
  ['HELSMITHS OF HASHUT', [31, 32]],
  ['MAGGOTKIN OF NURGLE', [33, 34]],
  ['SKAVEN', [35, 36]],
  ['SLAVES TO DARKNESS', [37, 38, 39]],
  ['FLESH-EATER COURTS', [40, 41]],
  ['NIGHTHAUNT', [42, 43]],
  ['OSSIARCH BONEREAPERS', [44, 45]],
  ['SOULBLIGHT GRAVELORDS', [46, 47]],
  ['GLOOMSPITE GITZ', [48, 49]],
  ['IRONJAWZ', [50, 51]],
  ['KRULEBOYZ', [52, 53]],
  ['OGOR MAWTRIBES', [54, 55]],
  ['SONS OF BEHEMAT', [56]],
]

const julyTitle = (page: number): PdfTextItem => {
  if (page === 57) return title('UNIVERSAL MANIFESTATION LORES')
  if (page >= 58 && page <= 63) return title('REGIMENTS OF RENOWN')
  if (page >= 64) return title('WARHAMMER LEGENDS – ORDER')
  return title(JULY_2026_FACTION_PAGES.find(([, pages]) => pages.includes(page))?.[0] ?? '')
}

const withTitle = (page: number, items: PdfTextItem[]): PdfTextItem[] =>
  items.some(value => (value.height ?? 0) >= 17) ? items : [julyTitle(page), ...items]

const fakeLoader = (
  pageCount: number,
  pages: Record<number, PdfTextItem[]>,
  onDestroy: () => void = () => undefined,
  rules: Record<number, PdfHorizontalRule[]> = {}
): PdfDocumentLoader => ({
  async load() {
    return {
      numPages: pageCount,
      async getPage(page) {
        return {
          async getTextItems() {
            // A main document (57+ pages) prints a section title on every page; supplements do not.
            const titled = (items: PdfTextItem[]) => (pageCount >= 57 ? withTitle(page, items) : items)
            if (pages[page]) return titled(pages[page])
            if (pageCount >= 57 && page === 57) return titled(manifestationPage())
            if (pageCount >= 57 && page >= 58 && page <= 63) return titled(regimentPage())
            if (pageCount >= 57 && page >= 64) return titled(unitPage(`Legend unit ${page}`, 1, 100))
            if (pageCount >= 57 && page >= 3) return titled(rosterPage())
            return [item(`Page ${page}`, 1, 1)]
          },
          async getHorizontalRules() {
            return rules[page] ?? []
          },
        }
      },
      async destroy() {
        onDestroy()
      },
    }
  },
})

describe('Games Workshop Battle Profiles extraction', () => {
  it('extracts units, roster options, manifestations, regiments, and Legends with provenance', async () => {
    const loader = fakeLoader(64, {
      3: rosterPage(),
      20: unitPage('Liberators', 5, 90),
      57: manifestationPage(),
      58: regimentPage(),
      64: unitPage('Celestant-Prime (Legends)', 1, 330),
    })

    const first = await extractGamesWorkshopBattleProfiles(new Uint8Array([1]), 'a'.repeat(64), loader)
    const second = await extractGamesWorkshopBattleProfiles(new Uint8Array([1]), 'a'.repeat(64), loader)

    expect(first).toEqual(second)
    expect(first.diagnostics).toEqual([])
    expect(first.facts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'roster-option',
          faction: 'Cities of Sigmar',
          context: 'seasonal',
          optionType: 'Heroic Trait',
          name: 'Shock and Awe',
          points: 20,
          page: 3,
        }),
        expect.objectContaining({
          kind: 'unit',
          faction: 'Stormcast Eternals',
          context: 'standard',
          name: 'Liberators',
          unitSize: 5,
          points: 90,
          baseSizes: ['40mm'],
          page: 20,
        }),
        expect.objectContaining({
          kind: 'roster-option',
          faction: 'Universal Manifestation Lores',
          optionType: 'Manifestation Lore',
          name: 'Primal Energy',
          page: 57,
        }),
        expect.objectContaining({
          kind: 'regiment-of-renown',
          name: 'Saviours of Cinderfall',
          unitSummary: ['Callis, Toll and companions'],
          notes: ['Order armies only'],
          points: 310,
          page: 58,
        }),
        expect.objectContaining({
          kind: 'unit',
          faction: 'Warhammer Legends',
          context: 'legends',
          name: 'Celestant-Prime (Legends)',
          page: 64,
        }),
      ])
    )
    expect(
      first.facts.every(
        fact =>
          fact.factChecksum.length === 64 &&
          String(fact.sourceRecordId).includes(`${'a'.repeat(64)}%3Apage%3A`)
      )
    ).toBe(true)
  })

  it('recognizes Legends hero headers before assigning regiment options', async () => {
    const result = await extractGamesWorkshopBattleProfiles(
      new Uint8Array([1]),
      'e'.repeat(64),
      fakeLoader(70, { 70: legendsHeroPage() })
    )

    expect(result.diagnostics).toEqual([])
    expect(result.facts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'unit',
          name: 'Tomb Banshee',
          context: 'legends',
          regimentOptions: ['0-1 Black Coach', 'Any Infantry'],
          relevantKeywords: [],
        }),
      ])
    )
  })

  it('keeps the last row of a table when the next table header prints close below it (December 2026 page 24)', async () => {
    const page = [
      item('UNIT SIZE', 155, 760),
      item('HEROES', 40, 760),
      item('REGIMENT OPTIONS', 260, 760),
      item('Warsong Revenant', 46, 537.55),
      item('1', 174, 538.06),
      item('210 (+20)', 215, 538.06),
      item('Any Sylvaneth', 260, 538.06),
      item('105 × 70mm', 515, 538.06),
      item('HEROES', 36, 520.95),
      item('UNIT SIZE', 155, 520.95),
      item('REGIMENT OPTIONS', 260, 520.95),
    ]
    const result = await extractGamesWorkshopBattleProfiles(
      new Uint8Array([1]),
      'f'.repeat(64),
      fakeLoader(70, { 24: page })
    )

    expect(result.facts).toContainEqual(
      expect.objectContaining({ name: 'Warsong Revenant', points: 210, regimentOptions: ['Any Sylvaneth'] })
    )
  })

  it('assigns a vertically centred wrapped cell to one profile row', async () => {
    const result = await extractGamesWorkshopBattleProfiles(
      new Uint8Array([1]),
      'f'.repeat(64),
      fakeLoader(57, { 20: verticallyCenteredNotesPage() })
    )

    expect(result.diagnostics).toEqual([])
    expect(result.facts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'Upper Hero', notes: ['Upper note.'] }),
        expect.objectContaining({
          name: 'Lower Hero',
          notes: [
            'This long lower note begins above its numeric row and continues over several vertically centred lines without belonging to the upper profile.',
          ],
        }),
      ])
    )
  })

  it('retains note text that extends to the base-size column boundary', async () => {
    const result = await extractGamesWorkshopBattleProfiles(
      new Uint8Array([1]),
      '0'.repeat(64),
      fakeLoader(57, { 20: rightEdgeNotesPage() })
    )

    expect(result.diagnostics).toEqual([])
    expect(result.facts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'Black Ark Fleetmaster',
          notes: ['This Hero can join a Sorceress on Black Dragon’s regiment.'],
          baseSizes: ['25mm'],
        }),
      ])
    )
  })

  it('assigns vertically centred regiment notes to one regiment row', async () => {
    const result = await extractGamesWorkshopBattleProfiles(
      new Uint8Array([1]),
      '2'.repeat(64),
      fakeLoader(58, { 58: verticallyCenteredRegimentNotesPage() })
    )

    expect(result.diagnostics).toEqual([])
    expect(result.facts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'Upper Regiment', notes: ['Upper note.'] }),
        expect.objectContaining({
          name: 'Lower Regiment',
          notes: [
            'This Regiment of Renown can be included in the following factions: Lower faction one, Lower faction two. The note continues over several vertically centred lines without belonging to the upper regiment.',
          ],
        }),
      ])
    )
  })

  it('repairs fragmented official terms and separates a note that bled into the keyword column', async () => {
    const result = await extractGamesWorkshopBattleProfiles(
      new Uint8Array([1]),
      '1'.repeat(64),
      fakeLoader(57, { 20: fragmentedAndBleedingTextPage() })
    )

    expect(result.diagnostics).toEqual([])
    expect(result.facts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'War Hydra',
          relevantKeywords: ['Daemon', 'Cavalry'],
          notes: ['This unit cannot be reinforced.'],
        }),
      ])
    )
  })

  it('keeps a wrapped keyword below an adjacent note in the keyword column', async () => {
    const result = await extractGamesWorkshopBattleProfiles(
      new Uint8Array([1]),
      '4'.repeat(64),
      fakeLoader(69, { 69: wrappedKeywordBelowNotePage() })
    )

    expect(result.diagnostics).toEqual([])
    expect(result.facts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'Khagra’s Ravagers',
          relevantKeywords: ['Unique', 'Warriors of Chaos', 'Infantry'],
          notes: ['This unit cannot be reinforced.'],
        }),
      ])
    )
  })

  it('repairs confirmed PDF font-fragmentation defects without changing source meaning', async () => {
    const result = await extractGamesWorkshopBattleProfiles(
      new Uint8Array([1]),
      '3'.repeat(64),
      fakeLoader(58, {
        3: fragmentedOfficialRosterNamesPage(),
        20: fragmentedOfficialUnitNamesPage(),
        58: fragmentedOfficialRegimentNamesPage(),
      })
    )

    expect(result.diagnostics).toEqual([])
    expect(result.facts.map(fact => fact.name)).toEqual(
      expect.arrayContaining([
        'Bullfather’s Scorn',
        'Godswrath Warband',
        'Fool’s Cap',
        'Trophy Skulls',
        'Warbeats',
        'Weirdfist',
        'Tree-Revenants',
        'Tzaangors',
        'War Despot',
        'Arch-Warlock',
        'Mortek Triaxes',
        'Warchanter',
        'Kamandora’s Blades',
        'Kainan’s Reapers',
        'Zarbag’s Gitz',
        'Nurgle’s Gift',
        'Krittok’s Clawpack',
        'Phulgoth’s Shudderhood',
      ])
    )
    expect(result.facts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'Tree-Revenants',
          regimentOptions: ['Any Skaven', 'Any Ogor Mawtribes'],
          notes: ['This Hero can join a Sorceress’ or Trugg’s regiment.'],
          baseSizes: ['40mm [1]', '28.5mm [1]'],
        }),
      ])
    )
  })

  it('extracts a three-page faction supplement without assuming main-document page numbers', async () => {
    const result = await extractGamesWorkshopBattleProfileSupplement(
      new Uint8Array([1]),
      'b'.repeat(64),
      'Helsmiths of Hashut',
      fakeLoader(3, {
        1: unitPage('Infernal Cohort', 10, 140),
        2: [item('Supplement page two', 1, 1)],
        3: regimentPage(),
      })
    )

    expect(result.diagnostics).toEqual([])
    expect(result.facts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'unit',
          faction: 'Helsmiths of Hashut',
          name: 'Infernal Cohort',
        }),
        expect.objectContaining({
          kind: 'regiment-of-renown',
          name: 'Saviours of Cinderfall',
        }),
      ])
    )
  })

  it('strips a faithful grand-alliance band header glued to a supplement regiment name', async () => {
    // The September 2026 Sons of Behemat supplement's page 3 DESTRUCTION band attached to the
    // Odo Godswallow row; pdf.js 6 extracts the band faithfully rather than letterspaced.
    const result = await extractGamesWorkshopBattleProfileSupplement(
      new Uint8Array([1]),
      'e'.repeat(64),
      'Sons of Behemat',
      fakeLoader(3, {
        1: unitPage('Mancrusher Gargant', 1, 140),
        2: [item('Supplement page two', 1, 1)],
        3: [
          item('DESTRUCTION Odo Godswallow', 40, 700),
          item('UNIT SUMMARY 1 Beast-smasher Mega-Gargant', 130, 700),
          item('420', 250, 700),
          item('NOTES Destruction armies only', 320, 700),
        ],
      })
    )

    expect(result.diagnostics).toEqual([])
    expect(result.facts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'regiment-of-renown',
          name: 'Odo Godswallow',
          points: 420,
        }),
      ])
    )
  })

  it('repairs split official base-size measurement tokens without collapsing multi-base entries', async () => {
    const result = await extractGamesWorkshopBattleProfiles(
      new Uint8Array([1]),
      'd'.repeat(64),
      fakeLoader(57, {
        20: lordTerminosPage(),
        21: validMultiBasePage(),
        22: championBasePage(),
        26: continuedMultiBasePage(),
        27: unitPage('Leading-bullet unit', 1, 100, '. 28.5mm [1]'),
      })
    )

    expect(result.diagnostics).toEqual([])
    expect(result.facts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'Lord-Terminos',
          baseSizes: ['40mm [1]', '25mm [1]'],
        }),
        expect.objectContaining({
          name: 'Mixed-base unit',
          baseSizes: ['28.5mm [3] or 40mm [1]'],
        }),
        expect.objectContaining({
          name: 'Leading-bullet unit',
          baseSizes: ['28.5mm [1]'],
        }),
        expect.objectContaining({
          name: 'Champion-base unit',
          baseSizes: ['60 × 35mm. Champion is 40mm.'],
        }),
        expect.objectContaining({
          name: 'Claws of Karanak',
          baseSizes: ['60 × 35mm [1]', '40mm [1]', '32mm [2]', '28.5mm [4]'],
        }),
      ])
    )
  })

  it('reads a note line once when its words report baselines a fraction of a point apart', async () => {
    // September 2026 page 22: a leading ✹ marker shifts part of the Stormdrake Guard (1 model)
    // row, so the words of one printed note line sit 0.04pt apart.
    const result = await extractGamesWorkshopBattleProfiles(
      new Uint8Array([1]),
      'a'.repeat(64),
      fakeLoader(57, {
        22: [
          item('UNIT SIZE', 155, 760),
          item('UNITS', 40, 750),
          item('Stormdrake Guard (1 model)', 45, 700.2),
          item('1', 174, 700.7),
          item('150', 216, 700.7),
          item('Extremis Chamber, Monster', 260, 700.7),
          item('You can include 1 unit of this', 401.5, 708.7),
          item('type for each', 401.5, 700.7),
          item('Knight', 445.8, 700.66),
          item('‑', 469.9, 700.66),
          item('Draconis', 472.7, 700.66),
          item('in your army.', 431.7, 692.7),
          item('105 × 70mm', 515, 700.7),
        ],
      })
    )

    expect(result.diagnostics).toEqual([])
    expect(result.facts.find(fact => fact.page === 22)).toMatchObject({
      name: 'Stormdrake Guard (1 model)',
      notes: ['You can include 1 unit of this type for each Knight-Draconis in your army.'],
    })
  })

  it('reads October 2026 unit names without badge glyphs, footnotes, or the White Dwarf issue column', async () => {
    // October 2026 page 14 lifts `-Magnate` a hair above `Brokk Grungsson, Lord`, page 48 prints a
    // full-width footnote just under its last row, and page 75 adds an `Issue NNN` column (#1757).
    const result = await extractGamesWorkshopBattleProfiles(
      new Uint8Array([1]),
      'a'.repeat(64),
      fakeLoader(64, {
        14: [
          item('UNIT SIZE', 155, 760),
          item('HEROES', 40, 750),
          item('\u0007', 35.26, 700),
          item('Brokk Grungsson, Lord', 35.26, 700),
          item('-', 113.17, 700.0001),
          item('Magnate', 115.98, 700.0001),
          item('1', 173.66, 696),
          item('260', 223.51, 696),
          item('Any', 259.19, 692),
          item('of Barak-Nar', 35.26, 692),
        ],
        22: [
          item('UNIT SIZE', 155, 760),
          item('UNITS', 40, 750),
          item('Scourge of Aqshy', 35.95, 700),
          item('1', 174.34, 696),
          item('290', 224.24, 696),
          item('Monster', 259.88, 696),
          item('160mm', 523.11, 696),
          item('Revenant Draconith', 35.95, 692),
          {
            str: 'The following units no longer have current warscrolls: Grave Guard; Black Knights.',
            x: 34.02,
            y: 666.2,
            width: 520,
          },
        ],
        64: [
          item('UNIT SIZE', 155, 760),
          item('LEGENDS HEROES', 35.83, 750),
          item('Hamilcar Bear-Eater', 35.8, 700),
          item('Issue 503', 112.69, 700),
          item('1', 173.84, 700),
          item('230', 223.76, 700),
          item('Any Astral Templars', 259.39, 700),
          item('40mm', 524.39, 700),
        ],
      })
    )

    expect(result.diagnostics).toEqual([])
    expect(result.facts.filter(fact => [14, 22, 64].includes(fact.page)).map(fact => fact.name)).toEqual([
      'Brokk Grungsson, Lord-Magnate of Barak-Nar',
      'Scourge of Aqshy Revenant Draconith',
      'Hamilcar Bear-Eater',
    ])
  })

  it('reads a Legends page roster-option table below its units (October 2026 White Dwarf page)', async () => {
    // Page 75 prints Custom Rig and Ironweld Innovation rows under the White Dwarf Legends units,
    // with an `Issue NNN` cell in the type column and names starting at x 151.6 (#1757).
    const result = await extractGamesWorkshopBattleProfiles(
      new Uint8Array([1]),
      'a'.repeat(64),
      fakeLoader(64, {
        64: [
          item('UNIT SIZE', 155, 760),
          item('LEGENDS HEROES', 35.83, 750),
          item('Hamilcar Bear-Eater', 35.8, 700),
          item('1', 173.84, 700),
          item('230', 223.76, 700),
          item('Any Astral Templars', 259.39, 700),
          item('TYPE', 35.83, 600),
          item('NAME', 151.69, 600),
          item('POINTS', 279.04, 600),
          item('NOTES', 324.61, 600),
          item('Custom Rig', 35.8, 588),
          item('Issue 528', 112.68, 588),
          item('The Fire Devil of Greywater', 151.66, 588),
          item('20', 290.89, 588),
          item('Conqueror Cogfort', 324.57, 588),
          item('only', 392.64, 588),
          item('Ironweld Innovation', 35.77, 577),
          item('Issue 528', 112.66, 577),
          item('Custom Flame-hurlers', 151.64, 577),
          item('10', 291.05, 577),
          item('Conqueror Cogfort or Cannonade Cogfort only', 324.55, 577),
        ],
      })
    )

    expect(result.diagnostics).toEqual([])
    const page = result.facts.filter(fact => fact.page === 64)
    expect(page.filter(fact => fact.kind === 'unit').map(fact => fact.name)).toEqual(['Hamilcar Bear-Eater'])
    expect(page.filter(fact => fact.kind === 'roster-option')).toEqual([
      expect.objectContaining({
        context: 'legends',
        faction: 'Warhammer Legends',
        optionType: 'Custom Rig',
        name: 'The Fire Devil of Greywater',
        points: 20,
        notes: ['Conqueror Cogfort only', 'Issue 528'],
      }),
      expect.objectContaining({
        context: 'legends',
        optionType: 'Ironweld Innovation',
        name: 'Custom Flame-hurlers',
        points: 10,
        notes: ['Conqueror Cogfort or Cannonade Cogfort only', 'Issue 528'],
      }),
    ])
  })

  it('reads a faction page whose enhancement table sits above its unit table (November 2026 Khazalite Holds)', async () => {
    // Page 15 prints the Khazalite Holds TYPE table above its UNITS table; a page with a unit-size
    // header used to be read as units only, silently dropping every enhancement row (#1757).
    const result = await extractGamesWorkshopBattleProfiles(
      new Uint8Array([1]),
      'a'.repeat(64),
      fakeLoader(64, {
        15: [
          { str: 'KHAZALITE HOLDS', x: 35, y: 800, height: 19 },
          item('TYPE', 35.83, 760),
          item('NAME', 151.69, 760),
          item('POINTS', 279.04, 760),
          item('NOTES', 324.61, 760),
          item('Faction Terrain', 35.8, 740),
          item('Magmic Battleforge', 151.66, 740),
          item('0', 290.89, 740),
          item('Battletome Supplement: Khazalite Holds.', 324.57, 740),
          item('UNIT SIZE', 155, 700),
          item('UNITS', 35.83, 690),
          item('Hearthguard Berzerkers', 35.8, 660),
          item('5', 173.84, 660),
          item('110', 223.76, 660),
          item('Grimmdron, Infantry', 259.39, 660),
        ],
      })
    )

    expect(result.diagnostics).toEqual([])
    const page = result.facts.filter(fact => fact.page === 15)
    expect(page.filter(fact => fact.kind === 'unit')).toEqual([
      expect.objectContaining({ faction: 'Khazalite Holds', name: 'Hearthguard Berzerkers', points: 110 }),
    ])
    expect(page.filter(fact => fact.kind === 'roster-option')).toEqual([
      expect.objectContaining({
        faction: 'Khazalite Holds',
        optionType: 'Faction Terrain',
        name: 'Magmic Battleforge',
        points: 0,
        notes: ['Battletome Supplement: Khazalite Holds.'],
      }),
    ])
  })

  it('reads each page section from its printed title rather than its page number', async () => {
    // The September 2026 edition gave Cities of Sigmar a fifth page, moving every later section
    // down one page: page 7 is still Cities of Sigmar, page 57 is Sons of Behemat, and the
    // regiments of renown run through page 64.
    const result = await extractGamesWorkshopBattleProfiles(
      new Uint8Array([1]),
      'a'.repeat(64),
      fakeLoader(65, {
        7: [title('CITIES OF SIGMAR'), ...rosterPage()],
        8: [title('DAUGHTERS OF KHAINE'), ...unitPage('Witch Aelves', 10, 100)],
        57: [title('SONS OF BEHEMAT'), ...unitPage('Mancrusher Gargant', 1, 140)],
        58: [title('UNIVERSAL MANIFESTATION LORES'), ...manifestationPage()],
        64: [title('REGIMENTS OF RENOWN'), ...regimentPage()],
        65: [title('WARHAMMER LEGENDS – ORDER'), ...unitPage('Celestant-Prime (Legends)', 1, 330)],
      })
    )

    expect(result.diagnostics).toEqual([])
    const byPage = (page: number) => result.facts.filter(fact => fact.page === page)
    expect(byPage(7)).toEqual([
      expect.objectContaining({ kind: 'roster-option', faction: 'Cities of Sigmar' }),
    ])
    expect(byPage(8)).toEqual([
      expect.objectContaining({ kind: 'unit', faction: 'Daughters of Khaine', name: 'Witch Aelves' }),
    ])
    expect(byPage(57)).toEqual([
      expect.objectContaining({ kind: 'unit', faction: 'Sons of Behemat', context: 'standard', points: 140 }),
    ])
    expect(byPage(58)).toEqual([
      expect.objectContaining({ kind: 'roster-option', faction: 'Universal Manifestation Lores' }),
    ])
    expect(byPage(64)).toEqual([expect.objectContaining({ kind: 'regiment-of-renown', points: 310 })])
    expect(byPage(65)).toEqual([
      expect.objectContaining({ kind: 'unit', faction: 'Warhammer Legends', context: 'legends' }),
    ])
  })

  it('splits a page shared by two sections at the lower section title', async () => {
    // September 2026 page 58: the Sons of Behemat enhancements above the universal manifestation
    // lores.
    const result = await extractGamesWorkshopBattleProfiles(
      new Uint8Array([1]),
      'a'.repeat(64),
      fakeLoader(64, {
        58: [
          title('SONS OF BEHEMAT', 692),
          item('Artefact of Power', 40, 660),
          item('Glowy Lantern', 180, 660),
          item('20', 280, 660),
          item('Battletome: Sons of Behemat', 320, 660),
          title('UNIVERSAL MANIFESTATION LORES', 300),
          item('NAME', 40, 280),
          item('Primal Energy', 40, 260),
          item('10', 280, 260),
        ],
      })
    )

    expect(result.diagnostics).toEqual([])
    expect(result.facts.filter(fact => fact.page === 58)).toEqual([
      expect.objectContaining({
        kind: 'roster-option',
        faction: 'Sons of Behemat',
        optionType: 'Artefact of Power',
        name: 'Glowy Lantern',
        points: 20,
      }),
      expect.objectContaining({
        kind: 'roster-option',
        faction: 'Universal Manifestation Lores',
        name: 'Primal Energy',
        points: 10,
      }),
    ])
  })

  it('fails closed on a page with an unrecognised or missing section title', async () => {
    const titled = fakeLoader(57, { 20: [title('BEASTS OF CHAOS'), ...unitPage('Bestigors', 10, 150)] })
    const loader: PdfDocumentLoader = {
      async load(bytes) {
        const document = await titled.load(bytes)
        return {
          ...document,
          async getPage(page) {
            return page === 21
              ? {
                  async getTextItems() {
                    return unitPage('Untitled unit', 1, 100)
                  },
                }
              : document.getPage(page)
          },
        }
      },
    }
    const result = await extractGamesWorkshopBattleProfiles(new Uint8Array([1]), 'a'.repeat(64), loader)

    expect(result.diagnostics).toEqual([
      expect.objectContaining({
        code: 'ambiguous-layout',
        severity: 'error',
        message: 'Battle Profiles page 20 has an unrecognised section title "BEASTS OF CHAOS"',
        page: 20,
      }),
      expect.objectContaining({
        code: 'ambiguous-layout',
        severity: 'error',
        message: 'Battle Profiles page 21 has no section title',
        page: 21,
      }),
    ])
    expect(result.facts.some(fact => fact.page === 20 || fact.page === 21)).toBe(false)
  })

  describe('strikethrough (September 2026 notation for removed text, #1757)', () => {
    const sized = (str: string, x: number, y: number, width: number): PdfTextItem => ({
      str,
      x,
      y,
      width,
      height: 8,
    })
    // The rule a struck 8pt line carries: 0.4pt, through the midline, exactly the text's width.
    const strike = (x: number, y: number, width: number): PdfHorizontalRule => ({
      x1: x,
      x2: x + width,
      y: y + 2.6,
      lineWidth: 0.4,
    })

    it('drops a struck note from the live notes and records it as removed', async () => {
      const page = [
        ...unitPage('Khainite Shadowstalkers', 9, 130),
        sized('This unit cannot be reinforced.', 405, 700, 101.5),
        ...unitPage('Witch Aelves', 10, 120).map(value => ({ ...value, y: value.y === 700 ? 660 : value.y })),
        sized('This unit cannot be reinforced.', 405, 660, 101.5),
      ]
      const result = await extractGamesWorkshopBattleProfiles(
        new Uint8Array([1]),
        '3'.repeat(64),
        fakeLoader(57, { 20: page }, undefined, { 20: [strike(405, 700, 101.5)] })
      )

      expect(result.diagnostics).toEqual([])
      const facts = result.facts.filter(fact => fact.page === 20)
      expect(facts).toEqual([
        expect.objectContaining({
          name: 'Khainite Shadowstalkers',
          notes: [],
          struckNotes: ['This unit cannot be reinforced.'],
        }),
        expect.objectContaining({ name: 'Witch Aelves', notes: ['This unit cannot be reinforced.'] }),
      ])
      // A row without struck text keeps the fact shape, and so the checksum, it always had.
      expect(facts[1]).not.toHaveProperty('struckNotes')
    })

    it('reads a struck note printed left of the notes column (Legends page 70)', async () => {
      const page = [
        ...unitPage('Corvus Cabal', 9, 100),
        sized('This unit cannot be reinforced.', 398.8, 700, 101.5),
      ]
      const result = await extractGamesWorkshopBattleProfiles(
        new Uint8Array([1]),
        '4'.repeat(64),
        fakeLoader(64, { 64: page }, undefined, { 64: [strike(398.8, 700, 101.5)] })
      )

      expect(result.diagnostics).toEqual([])
      expect(result.facts.filter(fact => fact.page === 64)).toEqual([
        expect.objectContaining({
          name: 'Corvus Cabal',
          context: 'legends',
          relevantKeywords: ['Warrior'],
          notes: [],
          struckNotes: ['This unit cannot be reinforced.'],
        }),
      ])
    })

    it('ignores thick bars, table borders, and underlines that cross a line of text', async () => {
      const page = [
        ...unitPage('Liberators', 5, 90),
        sized('This unit cannot be reinforced.', 405, 700, 101.5),
      ]
      const result = await extractGamesWorkshopBattleProfiles(
        new Uint8Array([1]),
        '5'.repeat(64),
        fakeLoader(57, { 20: page }, undefined, {
          20: [
            { ...strike(405, 700, 101.5), lineWidth: 11 },
            { x1: 34, x2: 561, y: 702.6, lineWidth: 0.5 },
            { x1: 405, x2: 506.5, y: 699.5, lineWidth: 0.4 },
          ],
        })
      )

      expect(result.diagnostics).toEqual([])
      expect(result.facts.filter(fact => fact.page === 20)).toEqual([
        expect.objectContaining({ name: 'Liberators', notes: ['This unit cannot be reinforced.'] }),
      ])
    })

    const deletedRegimentPage = (marker: boolean): PdfTextItem[] => [
      item('Live Regiment', 40, 760),
      item('UNIT SUMMARY Live companions', 130, 760),
      item('310', 250, 760),
      item('NOTES Order armies only', 320, 760),
      ...(marker ? [sized('DELETED', 44.9, 721, 30)] : []),
      sized('Stumblefoot Gargant', 45.1, 710, 69.2),
      sized('1 Mancrusher Gargant', 125.3, 715, 74.9),
      sized('140', 260.8, 715, 11.4),
      sized('This Regiment of Renown can be included in the following factions: Sylvaneth.', 290.6, 713, 260),
    ]
    const deletedRegimentRules = [
      strike(45.1, 710, 69.2),
      strike(125.3, 715, 74.9),
      strike(260.8, 715, 11.4),
      strike(290.6, 713, 260),
    ]

    it('drops a regiment row printed DELETED and struck through', async () => {
      const result = await extractGamesWorkshopBattleProfiles(
        new Uint8Array([1]),
        '6'.repeat(64),
        fakeLoader(58, { 58: deletedRegimentPage(true) }, undefined, { 58: deletedRegimentRules })
      )

      expect(result.diagnostics).toEqual([])
      expect(result.facts.filter(fact => fact.page === 58)).toEqual([
        expect.objectContaining({ kind: 'regiment-of-renown', name: 'Live Regiment', points: 310 }),
      ])
    })

    it('fails closed on a struck row without a DELETED marker, or a marker without struck text', async () => {
      const unmarked = await extractGamesWorkshopBattleProfiles(
        new Uint8Array([1]),
        '7'.repeat(64),
        fakeLoader(58, { 58: deletedRegimentPage(false) }, undefined, { 58: deletedRegimentRules })
      )
      expect(unmarked.diagnostics).toContainEqual(
        expect.objectContaining({
          code: 'ambiguous-layout',
          page: 58,
          message: expect.stringContaining('without a DELETED marker'),
        })
      )

      const unstruck = await extractGamesWorkshopBattleProfiles(
        new Uint8Array([1]),
        '8'.repeat(64),
        fakeLoader(58, { 58: deletedRegimentPage(true) })
      )
      expect(unstruck.diagnostics).toContainEqual(
        expect.objectContaining({
          code: 'ambiguous-layout',
          page: 58,
          message: expect.stringContaining('DELETED marker beside no struck text'),
        })
      )
    })
  })

  it('fails closed on an incompatible layout and still destroys the PDF handle', async () => {
    let destroyed = false
    const result = await extractGamesWorkshopBattleProfiles(
      new Uint8Array([1]),
      'c'.repeat(64),
      fakeLoader(56, {}, () => {
        destroyed = true
      })
    )

    expect(result.facts).toEqual([])
    expect(result.diagnostics).toContainEqual(
      expect.objectContaining({ code: 'ambiguous-layout', severity: 'error' })
    )
    expect(destroyed).toBe(true)
  })

  it('reports loader failures instead of producing partial facts', async () => {
    const loader: PdfDocumentLoader = {
      async load() {
        throw new Error('synthetic PDF failure')
      },
    }

    const result = await extractGamesWorkshopBattleProfiles(new Uint8Array([1]), 'd'.repeat(64), loader)

    expect(result.facts).toEqual([])
    expect(result.diagnostics).toContainEqual(
      expect.objectContaining({
        code: 'pdf-extraction-error',
        severity: 'error',
        message: expect.stringContaining('synthetic PDF failure'),
      })
    )
  })
})
