import { readFileSync } from 'node:fs'
import path from 'node:path'
import { canonicalOfficialProfileName } from '../../aos4/generate'
import { AOS4_RUNTIME_PROJECTION } from '../../aos4/generated'
import { canonicalNameKey, foldUnicodeName, normalizedNameText } from '../../aos4/normalize'
import {
  DEFAULT_OFFICIAL_NAMING_DISCREPANCIES_PATH,
  parseOfficialNamingDiscrepancyLedger,
  sweepOfficialRosterOptions,
  type OfficialNamingDiscrepancy,
  type OfficialProfileSweepRecord,
} from '../../aos4/review/officialProfileSweep'
import { parseOfficialProfileSweepArguments } from '../../aos4/review/officialProfileSweepCommand'

interface OfficialBattleProfileLedger {
  records: Array<
    OfficialProfileSweepRecord & {
      fact: { kind: 'unit' | 'roster-option' | 'regiment-of-renown'; name: string }
    }
  >
}

const ledger = JSON.parse(
  readFileSync(path.join(process.cwd(), 'data', 'aos4', 'catalog', 'official-battle-profiles.json'), 'utf8')
) as OfficialBattleProfileLedger

const reviewedDiscrepancies = parseOfficialNamingDiscrepancyLedger(
  JSON.parse(
    readFileSync(path.join(process.cwd(), DEFAULT_OFFICIAL_NAMING_DISCREPANCIES_PATH), 'utf8')
  ) as unknown
).discrepancies

const allRealNames = [
  ...ledger.records.map(record => record.fact.name),
  ...AOS4_RUNTIME_PROJECTION.entities.map(entity => entity.name),
]

const necrisDiscrepancy: OfficialNamingDiscrepancy = {
  faction: 'Ossiarch Bonereapers',
  context: 'standard',
  officialName: 'Shard of the Necris',
  runtimeName: 'SHARD OF NECRIS',
  reason: 'GW-vs-Wahapedia wording difference preserved per issue #1851.',
  recordedAt: '2026-08-02',
}

const rosterOption = (
  name: string,
  overrides: Partial<OfficialProfileSweepRecord['fact']> = {},
  status: OfficialProfileSweepRecord['status'] = 'effective'
): OfficialProfileSweepRecord => ({
  status,
  fact: {
    kind: 'roster-option',
    name,
    faction: 'Stormcast Eternals',
    context: 'standard',
    optionType: 'Artefact of Power',
    page: 1,
    row: 1,
    ...overrides,
  },
})

describe('shared Unicode-hardened name key', () => {
  // The #1851 exemplars, spelled exactly as the official Battle Profiles ledger and the runtime
  // carry them. The left/right pairs differ by U+2011 non-breaking hyphens, U+2018/U+2019 curly
  // quotes, and case - the variants the ad hoc sweep's lowercase matcher failed to fold.
  const exemplars: Array<[official: string, runtime: string]> = [
    ['Heat-seeking Auto-endrin', 'HEAT-SEEKING AUTO‑ENDRIN'], // runtime hyphen is U+2011
    ['Dawner’s Triumph', 'Dawners Triumph'],
    ['‘Fire, You Worms!’', '’FIRE, YOU WORMS!’'],
    ['Hegsson Solutions ‘Old Reliable’ Hullplates', 'HEGSSON SOLUTIONS ’OLD RELIABLE’ HULLPLATES'],
  ]

  it('folds the #1851 exemplar variants onto one key', () => {
    exemplars.forEach(([official, runtime]) => {
      expect(canonicalNameKey(official)).toBe(canonicalNameKey(runtime))
    })
  })

  it('folds the variants the naive lowercase comparison missed', () => {
    // The regression class: lowercase+trim comparison misses every exemplar pair the hardened
    // key matches, because it never folds U+2011 hyphens or curly quotes.
    exemplars.forEach(([official, runtime]) => {
      expect(official.trim().toLowerCase()).not.toBe(runtime.trim().toLowerCase())
    })
  })

  it('folds dash variants, quote variants, and combining marks explicitly', () => {
    expect(foldUnicodeName('AUTO‑ENDRIN')).toBe('auto-endrin') // U+2011 non-breaking hyphen
    expect(foldUnicodeName('AUTO–ENDRIN')).toBe('auto-endrin') // U+2013 en dash
    expect(foldUnicodeName('AUTO—ENDRIN')).toBe('auto-endrin') // U+2014 em dash
    expect(foldUnicodeName('Dawner’s')).toBe("dawner's") // U+2019 right single quote
    expect(foldUnicodeName('‘quoted’')).toBe("'quoted'")
    expect(foldUnicodeName('“quoted”')).toBe('"quoted"')
    expect(foldUnicodeName('Café')).toBe('cafe') // composed e-acute, decomposed by NFKD
    expect(foldUnicodeName('Café')).toBe('cafe') // pre-decomposed combining acute
  })

  it('keeps parenthetical wording variants distinct beyond their punctuation', () => {
    // Parentheses fold away, but the word they wrap does not: the official "Shard of the Necris"
    // stays distinct from the runtime "SHARD OF NECRIS", which is a genuine GW-vs-Wahapedia
    // naming discrepancy (#1851), never a matcher artifact.
    expect(canonicalNameKey('Shard of (the) Necris')).toBe(canonicalNameKey('Shard of the Necris'))
    expect(canonicalNameKey('Shard of the Necris')).not.toBe(canonicalNameKey('SHARD OF NECRIS'))
  })

  it('preserves word boundaries in the reconciliation comparison form', () => {
    expect(normalizedNameText('Dawner’s Triumph')).toBe('dawner s triumph')
    expect(normalizedNameText('HEAT-SEEKING AUTO‑ENDRIN')).toBe('heat seeking auto endrin')
  })

  it('produces the exact key the historical canonicalOfficialProfileName produced', () => {
    // The reviewed regiment-of-renown dispositions in the checked-in ledger were generated by the
    // pre-#1875 inline implementation. The shared key must reproduce it byte-for-byte across
    // every real official name and runtime entity name, or dispositions could shift without a
    // corpus review.
    const historical = (value: string): string =>
      value
        .normalize('NFKD')
        .replace(/[‘’']/g, '')
        .replace(/[^a-z0-9]+/gi, '')
        .toLowerCase()
    expect(allRealNames.length).toBeGreaterThan(1000)
    allRealNames.forEach(name => {
      expect(canonicalOfficialProfileName(name)).toBe(historical(name))
      expect(canonicalNameKey(name)).toBe(historical(name))
    })
  })

  it('produces the exact text the historical reconciliation normalizeName produced', () => {
    // The reconciliation linker's normalizeName now delegates to normalizedNameText. The linker
    // decides which candidate facts join which entities, so its comparison form must reproduce
    // the pre-#1875 inline implementation byte-for-byte across every real name, or
    // reconciliation matching - and therefore the generated corpus - could shift without a
    // corpus review.
    const combiningMarks = new RegExp(`[${String.fromCharCode(0x0300)}-${String.fromCharCode(0x036f)}]`, 'g')
    const historical = (value: string): string =>
      value
        .normalize('NFKD')
        .replace(combiningMarks, '')
        .replace(/[’‘]/g, "'")
        .replace(/[^a-z0-9]+/gi, ' ')
        .trim()
        .toLocaleLowerCase('en')
    expect(allRealNames.length).toBeGreaterThan(1000)
    allRealNames.forEach(name => {
      expect(normalizedNameText(name)).toBe(historical(name))
    })
  })
})

describe('official naming-discrepancy ledger', () => {
  it('carries the reviewed Shard of the Necris ruling with full traceability', () => {
    expect(reviewedDiscrepancies).toEqual([
      expect.objectContaining({
        faction: 'Ossiarch Bonereapers',
        context: 'standard',
        officialName: 'Shard of the Necris',
        runtimeName: 'SHARD OF NECRIS',
        reason: expect.stringContaining('#1851'),
        recordedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      }),
      // corpus 2026-11-19 (#1757): rows first extracted from enhancement tables beside unit tables.
      ...[
        ['Disciples of Tzeentch', 'Argent Shards', 'Argent Shard'],
        ['Gloomspite Gitz', 'Loonshrine', 'Bad Moon Loonshrine'],
        ['Blades of Khorne', 'Blood Blessings of Khorne', 'Blood Blesssings of Khorne'],
      ].map(([faction, officialName, runtimeName]) =>
        expect.objectContaining({
          faction,
          context: 'standard',
          officialName,
          runtimeName,
          reason: expect.stringContaining('#1851'),
          recordedAt: '2026-11-19',
        })
      ),
      // corpus 2026-12-11b (#1757): the Wahapedia battletome page prints two formations as "Warhost".
      ...['Shadowstrike', 'Thunderquake'].map(formation =>
        expect.objectContaining({
          faction: 'Seraphon',
          context: 'standard',
          officialName: `${formation} Starhost`,
          runtimeName: `${formation} Warhost`,
          reason: expect.stringContaining('#1851'),
          recordedAt: '2026-12-11',
        })
      ),
    ])
  })

  it('rejects a malformed ledger', () => {
    expect(() => parseOfficialNamingDiscrepancyLedger({ schemaVersion: 2, discrepancies: [] })).toThrow(
      /incompatible schema/
    )
    expect(() =>
      parseOfficialNamingDiscrepancyLedger({
        schemaVersion: 1,
        discrepancies: [{ ...necrisDiscrepancy, recordedAt: 'yesterday' }],
      })
    ).toThrow(/malformed/)
    expect(() =>
      parseOfficialNamingDiscrepancyLedger({
        schemaVersion: 1,
        discrepancies: [{ ...necrisDiscrepancy, faction: ' ' }],
      })
    ).toThrow(/malformed/)
  })
})

describe('official-profile sweep', () => {
  const runtime = [{ name: 'HEAT-SEEKING AUTO‑ENDRIN' }, { name: 'SHARD OF NECRIS' }]

  it('matches Unicode spelling variants instead of reporting them absent', () => {
    const result = sweepOfficialRosterOptions([rosterOption('Heat-seeking Auto-endrin')], runtime, [])
    expect(result).toMatchObject({
      rosterOptionRecords: 1,
      comparedRosterOptions: 1,
      matchedByName: 1,
      matchedByReviewedDiscrepancy: 0,
      findings: [],
    })
  })

  it('reports a genuinely absent roster option', () => {
    const result = sweepOfficialRosterOptions([rosterOption('Utterly Missing Option')], runtime, [])
    expect(result.findings).toEqual([
      expect.objectContaining({ code: 'unmatched-roster-option', name: 'Utterly Missing Option' }),
    ])
  })

  it('never requires a superseded row in runtime', () => {
    const result = sweepOfficialRosterOptions([rosterOption('Retired Option', {}, 'superseded')], runtime, [])
    expect(result).toMatchObject({ rosterOptionRecords: 1, comparedRosterOptions: 0, findings: [] })
  })

  it('accepts a reviewed naming discrepancy without hiding its distinct names', () => {
    const result = sweepOfficialRosterOptions(
      [rosterOption('Shard of the Necris', { faction: 'Ossiarch Bonereapers' })],
      runtime,
      [necrisDiscrepancy]
    )
    expect(result).toMatchObject({ matchedByName: 0, matchedByReviewedDiscrepancy: 1, findings: [] })
  })

  it('scopes a naming discrepancy to its own faction and context', () => {
    // A future same-named option in another faction or context must never be silently absorbed
    // by an unrelated reviewed entry.
    const otherFaction = sweepOfficialRosterOptions(
      [rosterOption('Shard of the Necris', { faction: 'Stormcast Eternals' })],
      runtime,
      [necrisDiscrepancy]
    )
    expect(otherFaction.findings).toEqual([
      expect.objectContaining({ code: 'unmatched-roster-option', name: 'Shard of the Necris' }),
    ])
    const otherContext = sweepOfficialRosterOptions(
      [rosterOption('Shard of the Necris', { faction: 'Ossiarch Bonereapers', context: 'seasonal' })],
      runtime,
      [necrisDiscrepancy]
    )
    expect(otherContext.findings).toEqual([
      expect.objectContaining({ code: 'unmatched-roster-option', context: 'seasonal' }),
    ])
  })

  it('reports a stale naming discrepancy whose runtime name vanished', () => {
    const result = sweepOfficialRosterOptions([], [{ name: 'HEAT-SEEKING AUTO‑ENDRIN' }], [necrisDiscrepancy])
    expect(result.findings).toEqual([
      expect.objectContaining({ code: 'stale-naming-discrepancy', officialName: 'Shard of the Necris' }),
    ])
  })

  it('reports a resolved naming discrepancy once the official name matches directly', () => {
    const result = sweepOfficialRosterOptions(
      [],
      [{ name: 'Shard of the Necris' }, ...runtime],
      [necrisDiscrepancy]
    )
    expect(result.findings).toEqual([
      expect.objectContaining({
        code: 'stale-naming-discrepancy',
        message: expect.stringContaining('now matches the runtime directly'),
      }),
    ])
  })

  it('guards against two distinct official options collapsing onto one key', () => {
    const result = sweepOfficialRosterOptions(
      [rosterOption('Droth-helm'), rosterOption('Droth’helm')],
      [{ name: 'DROTH-HELM' }],
      []
    )
    expect(result.findings).toEqual([
      expect.objectContaining({
        code: 'conflated-official-options',
        names: ['Droth-helm', 'Droth’helm'],
      }),
    ])
  })

  it('matches every officially established roster option across the checked-in ledger and runtime', () => {
    // The re-run of #1851's option sweep with the hardened matcher: every effective
    // officially-established roster option matches the runtime, with exactly one reviewed naming
    // discrepancy (Shard of the Necris) and no collisions. The Sons of Behemat battletome picks the
    // BSData cycle had to defer (the six Realm-shaking Rampages and Lore of Behemat) ship from the
    // re-pinned Wahapedia faction page since corpus 2026-09-25 (issue #1999), so nothing is left
    // unmatched. From corpus 2026-09-23 (#1757) the September 2026 Battle Profiles is the single
    // battle-profile source: its page 58 carries these picks, nothing is superseded, and the twenty
    // July 2026 Ogor Mawtribes supplement enhancement rows it does not re-publish left the ledger
    // with that supplement. Corpus 2026-10-26 (#2087) adds the 19 Battle Profiles - Khazalite Holds
    // (October 2026) roster options, all matched by name.
    const result = sweepOfficialRosterOptions(
      ledger.records,
      AOS4_RUNTIME_PROJECTION.entities,
      reviewedDiscrepancies
    )
    // Corpus 2026-10-29 (#1757) extracts the Legends pages' roster-option tables: 27 Legends picks
    // the runtime carries, and the 12 White Dwarf Custom Rig and Ironweld Innovation rows (page 75)
    // whose rules only White Dwarf issue 528 prints - no pinned Wahapedia page and no BSData
    // catalogue carries them. Exactly those 12 stay unmatched; anything else fails closed. Corpus
    // 2026-11-17 (#1757) adds the 13 Khazalite Holds battletome picks (Battle Profiles - Khazalite
    // Holds page 2) whose rules only BSData carried: retired after the takedown, named by the faction's
    // unavailable-rules notice.
    // corpus 2026-11-19 (#1757): the November 2026 Battle Profiles replaces the October edition and
    // the extractor reads enhancement tables printed beside unit tables (562 rows, 543 effective);
    // the Wahapedia Khazalite Holds page now carries the 13 battletome picks; three new reviewed
    // naming discrepancies, and Blade-limbs matches through its reviewed name override.
    // corpus 2026-11-25 (#1757): Battle Profiles - Seraphon supersedes the core Seraphon rows and
    // prints 19 roster options; the new battletome picks no accepted source prints stay unmatched,
    // named by the Seraphon unavailable-rules notice (owner decision 2026-11-26).
    // corpus 2026-12-08b (#2126): the pinned community catalogue prints all five of those picks.
    // corpus 2026-12-11b (#1757): the Wahapedia battletome page replaces it. The page prints neither
    // Reptilian Cunning nor Beastmaster; both keep their shipped rules from the current export (owner
    // decision 2026-12-11), and the two "Warhost" formation names match through reviewed discrepancies.
    // corpus 2026-12-12: owner-directed print precedence. Printed Battletome: Seraphon page 66 does not
    // list Reptilian Cunning or Beastmaster, so both leave the runtime and stay unmatched here, named by
    // the Seraphon unavailable-rules notice.
    expect(result).toMatchObject({
      rosterOptionRecords: 581,
      comparedRosterOptions: 543,
      matchedByName: 523,
      matchedByReviewedDiscrepancy: 6,
    })
    const byName = (left: { name?: string }, right: { name?: string }) =>
      (left.name ?? '').localeCompare(right.name ?? '')
    expect(
      result.findings
        .map(finding => ({
          code: finding.code,
          name: 'name' in finding ? finding.name : undefined,
          context: 'context' in finding ? finding.context : undefined,
          page: 'page' in finding ? finding.page : undefined,
        }))
        .sort(byName)
    ).toEqual(
      [
        'Black Comet of Lethis',
        'Bladefort',
        'Chamonite-imbued Ammunition',
        'Custom Flame-hurlers',
        'Hyshian Lighthouse',
        'Osseous Fortification',
        'Razor-net Launchers',
        'Siege Bolas',
        'Siege Master',
        'Stone King',
        'The Fire Devil of Greywater',
        'War Shrine',
      ]
        // corpus 2026-11-19 (#1757): the 13 Khazalite Holds battletome picks now match the Wahapedia page.
        .map(name => ({ code: 'unmatched-roster-option', name, context: 'legends', page: 75 }))
        // corpus 2026-12-12: options the printed Seraphon battletome omits
        // (Battle Profiles - Seraphon page 2; from corpus 2026-12-17, December core page 19).
        .concat(
          ['Beastmaster', 'Reptilian Cunning'].map(name => ({
            code: 'unmatched-roster-option',
            name,
            context: 'standard',
            page: 19,
          }))
        )
        .sort(byName)
    )
  })

  it('keeps the printed White Dwarf issue on every page 75 Custom Rig and Ironweld row (#1757 review C2)', () => {
    const rows = ledger.records.filter(
      record =>
        record.fact.kind === 'roster-option' &&
        (record.fact as { page?: number }).page === 75 &&
        (record.fact as { context?: string }).context === 'legends'
    )
    expect(rows).toHaveLength(12)
    rows.forEach(row => expect((row.fact as { notes?: string[] }).notes).toContain('Issue 528'))
  })

  it('still matches every #1851 false-negative name in the real data', () => {
    const findingsFor = (name: string) => {
      const rows = ledger.records.filter(
        record => record.fact.kind === 'roster-option' && record.fact.name === name
      )
      expect(rows.length).toBeGreaterThan(0)
      return sweepOfficialRosterOptions(rows, AOS4_RUNTIME_PROJECTION.entities, reviewedDiscrepancies)
        .findings
    }
    expect(findingsFor('Heat-seeking Auto-endrin')).toEqual([])
    expect(findingsFor('Dawner’s Triumph')).toEqual([])
    expect(findingsFor('‘Fire, You Worms!’')).toEqual([])
    expect(findingsFor('Hegsson Solutions ‘Old Reliable’ Hullplates')).toEqual([])
    expect(findingsFor('Shard of the Necris')).toEqual([])
  })
})

describe('official-profile sweep command', () => {
  it('parses defaults and overrides', () => {
    expect(parseOfficialProfileSweepArguments([])).toEqual({
      officialProfilesPath: path.join('data', 'aos4', 'catalog', 'official-battle-profiles.json'),
      runtimePath: path.join('src', 'aos4', 'generated', 'corpus', 'runtime.json'),
      discrepanciesPath: DEFAULT_OFFICIAL_NAMING_DISCREPANCIES_PATH,
    })
    expect(
      parseOfficialProfileSweepArguments([
        '--official-battle-profiles',
        'ledger.json',
        '--runtime',
        'runtime.json',
        '--naming-discrepancies',
        'discrepancies.json',
      ])
    ).toEqual({
      officialProfilesPath: 'ledger.json',
      runtimePath: 'runtime.json',
      discrepanciesPath: 'discrepancies.json',
    })
    expect(() => parseOfficialProfileSweepArguments(['--runtime'])).toThrow(/requires a value/)
    expect(() => parseOfficialProfileSweepArguments(['--bogus'])).toThrow(/Unknown argument/)
  })
})
