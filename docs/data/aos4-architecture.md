# AoS 4 architecture and data pipeline reference

Deep reference for the AoS 4 domain model, source adapters, roster import pipeline, and data
acquisition/certification workflow. See [AGENTS.md](../../AGENTS.md) for top-level constraints
and verification commands, [CONCEPTS.md](../../CONCEPTS.md) for domain vocabulary, and
[aos4-maintenance.md](./aos4-maintenance.md) for the current accepted snapshot and corpus history.

## Source-of-truth policy and provenance

Source precedence:

1. Games Workshop publications and official Warhammer Community downloads are authoritative.
2. Wahapedia AoS 4 exports and bounded faction pages are the preferred secondary source. BSData
   catalogues were a co-equal peer secondary until the Games Workshop DMCA notice of 2026-11-12
   took `BSData/age-of-sigmar-4th` down; the corpus pins no BSData files and the radar's BSData
   lane is disabled by reviewed config. BSData adapters stay dormant; re-enabling them requires
   an explicit, reviewed decision. No secondary overrides official material.
3. Other community sources may identify gaps but may not silently override official material. Any
   temporary community transcription requires an explicit owner decision for a specific commit,
   faction, and scope.

When sources disagree, preserve the discrepancy and resolve it in favor of the newest applicable
official publication, or leave it unresolved for review.

Every accepted fact must be traceable to:

- publisher and authority classification
- publication/edition/version/language
- publication and effective dates when known
- retrieval timestamp and source URL
- immutable content checksum
- source-record locator and checksum
- transformation or manual-override rationale
- applicable rules context

Acquisition bytes, normalized facts, accepted domain entities, and reminder projections are
separate layers. Never let a PDF, HTML, or CSV provider shape the application's permanent model.

### Games Workshop

Start official discovery at:

`https://www.warhammer-community.com/en-gb/downloads/warhammer-age-of-sigmar/`

The downloads UI and private JSON endpoints may change. Keep endpoint knowledge inside the
adapter, test its contract, and retain official-page/PDF fallback discovery. Versioned PDFs on
`assets.warhammer-community.com` are accepted by the acquisition allowlist. Official documents
supersede earlier material; preserve version and effective-date history rather than mutating
provenance.

### Wahapedia

Start with the published export:

`https://wahapedia.ru/aos4/the-rules/data-export/`

`src/aos4/data/wahapedia/exportCatalog.ts` enumerates the 13 current export files; treat it as
the source of truth rather than duplicating the list in docs.

Files are UTF-8, pipe-delimited, and use string IDs and textual booleans. Descriptive fields may
contain HTML; normalize to safe text and never pass downloaded HTML directly to React.

Exports can lag public faction pages. The accepted corpus keeps the 13 exports for stable
faction/publication identities and audit provenance, while superseding bulk warscroll and
faction-rule rows with reviewed HTML from 28 faction warscroll collections, 29 faction roots, and
17 rules pages. Use only the bounded `wahapedia-html/1` adapter and explicit
`--wahapedia-page`/`--wahapedia-pages-file` inputs; never add ad hoc React-side scraping.

There are 29 roots and 28 collections because Wahapedia publishes no `warscrolls.html` for
`Endless Spells`; that root carries its universal manifestation warscrolls directly. A faction
root therefore contributes only its Spearhead warscrolls when a collection accompanies it and
every datasheet when none does — never a page-name special case.

Preserve "Powered by Wahapedia" attribution for published features derived from the exports.
Re-check `robots.txt`, rate-limit requests, cache immutable bytes, and prefer offline replay
during development.

### Content boundary

The accepted runtime commits normalized structured rule facts, profiles, points, weapon
characteristics, and compact provenance needed by the reminder product. The audit catalog retains
the corresponding structured facts and full review provenance. Never commit bulk PDFs, raw
exports, extracted page text, or other raw source bodies. Test fixtures and unknown-authority
artifacts must never supply player-facing runtime content; generation integrity rejects them.

## Roster import sources and fixtures

Importing accepts official Warhammer app text, Listbot 4.0 text or file upload, Sigdex text, and
New Recruit `.ros`/`.rosz`/`.json` rosters. Provider parsers live outside the domain in
`src/importers/`, and label resolution lives in `src/aos4/import/` (`labelAliases.ts`). These are
roster inputs, never rules authorities: they resolve against accepted stable IDs and must not
create or override canonical rule facts.

Roster bracket suffixes such as New Recruit's `[LEGENDS]` are provenance, not identity; the
per-selection `Legends` category drives context handling.

- New Recruit fixture corpus (`src/tests/fixtures/aos4/import/new-recruit/`): byte-pinned,
  captured from opted-in accounts, and self-checking (all three formats must decode identically,
  and import fails closed on malformed files, never on illegal armies). Never hand-edit captured
  roster bytes; capture per `src/tests/fixtures/aos4/import/new-recruit/CAPTURE.md`, ingest with
  `yarn fixtures:new-recruit:ingest`, and regenerate the manifest with `yarn fixtures:new-recruit`.
- Tournament fixture corpus (`src/tests/fixtures/aos4/import/tournament/`): 357 rosters captured
  verbatim from public 2025-2026 event coverage, byte-pinned by manifest checksum with no
  per-list goldens. Read its `README.md` before adding to it.
- Generated source-derived import corpora belong under the gitignored `data/aos4/import-corpus/`
  tree (`yarn corpus:listbot`), not in Git.

## Canonical domain and application layers

### Domain (`src/aos4/domain/`)

Defines:

- stable branded canonical IDs
- seven ordered turn phases plus army-rule/battle/deployment/round/phase-independent/
  triggered-reaction/always/unknown windows (round boundaries may carry a positive battle-round
  number)
- active, reaction, and passive ability timings, plus untimed army rules: prose rules printed
  without a timing bar are `army-rule`, never an invented Passive timing, and require a reviewed
  `untimed-rule` disposition citing their official page
- perspective, combat priority, and scoped usage limits
- declare/trigger/effect text, weapons, and structured keywords
- factions, content groups, warscrolls, battle profiles, publications, and relationships
- rules contexts, source artifacts, source records, field-level references, and catalog validation

Domain invariants:

- Battle profiles carry numeric points only when their rules context defines points. Spearhead
  profiles retain `pointsStatus: "not-applicable"`; never invent a zero-point value.
- Retain unknown source values explicitly for review; never coerce them into a nearby enum just
  to make generation pass.
- An active timing with a valid usage limit but no named phase uses `phase-independent`.
- Wahapedia's lossy `ability_phase` field is review evidence only and must never create a
  canonical timing. Missing or unclassifiable conditions stay blocked until formal reconciliation
  links official and secondary source records, checksums, and rules context.

### Normalization, selection, reminders, and view models

- `src/aos4/normalize/`: converts provider text/HTML and raw timing into safe canonical facts
  plus diagnostics.
- `src/aos4/select/`: resolves explicit stable-ID selections through relationship edges and
  records causes/diagnostics.
- `src/aos4/reminders/`: projects selected abilities to stable reminder occurrences ordered by
  window, priority, lane, perspective, name, and ID. Reminder IDs derive from canonical ability
  identity and semantic timing, never mutable wording.
- `src/aos4/view/`: builds builder/reminder view models with no React or browser storage.

### State, cloud armies, and runtime

- `src/aos4/state/armyDocument.ts`: schema-versioned serialization, validation, selections,
  notes, hiding, ordering preferences, and optional `allowsLegends` opt-in.
- `src/aos4/runtime/armyStorage.ts`: owns `aos-reminders:aos4:army:v1`. Loading removes legacy
  `persist:root`, `loadedArmy`, `reminderOrder`, and `savedArmies` keys without parsing them.
- Invalid or incompatible AoS 4 documents reset to a clean Stormcast Eternals document in the
  current accepted rules context. Exception: a well-formed document whose only fault is an
  unknown canonical rules context (a newer release's army) is left untouched in storage while the
  UI uses an unsaved stand-in, and cloud lists/share links flag it as needing an app update.
- `src/api/armyApi.ts` and `src/context/useArmyCollection.tsx`: cloud army and sharing client
  calling `VITE_ARMY_API_URL` with the user's Auth0 bearer token (`src/utils/authToken.ts`).
- `src/utils/shareLink.ts`: owns sessionStorage key `aos-reminders:aos4:pending-share`, captured
  in `src/main.tsx` and consumed by `src/components/routes/Home.tsx`.
- `src/components/routes/Home.tsx` renders the live game screen from generated artifacts via
  AoS 4 view models. `/faq`, `/subscribe`, `/join`, `/redeem`, and `/profile` preserve the
  non-rules account experience.
- Runtime code must never fetch rules source data; it loads checked-in generated artifacts only.

### PDF tooling confinement

- `jspdf` is confined to `src/aos4/print/pdf.ts` and `src/aos4/print/measure.ts`.
- `pdfjs-dist` is confined to Node-side official-PDF text extraction in
  `src/aos4/data/gamesWorkshop/pdfText.ts` (legacy ESM build; `destroy()` lives on the loading
  task, and pdf.js 6 rejects Node `Buffer`s so cached bytes must be copied into a plain
  `Uint8Array`).

## Acquisition, reconciliation, generation, and review pipeline

Key directories:

- `src/aos4/data/`: HTTPS-only allowlisted acquisition with DNS/public-IP checks, redirect,
  timeout, size, media-type, and content-encoding limits; SHA-256 artifact caching under
  `.cache/aos4/`.
- `src/aos4/reconcile/`: conservative fact linking, explicit reviewed overrides, and
  conflict/diagnostic recording.
- `src/aos4/generate/`: validates source consumption, identity stability, and catalog integrity,
  emitting deterministic audit (`data/aos4/catalog/`) and runtime (`src/aos4/generated/corpus/`)
  products. `src/aos4/generated/representative/` stays as the small offline contract fixture.
- `src/aos4/review/`: machine review, adversarial review, and certification pipeline.
- `data/aos4/`: identity registries, manifests, reviewed overrides, certifications, and reports
  (never raw source bodies).

Candidate acquisition (never mutates accepted runtime and refuses to overwrite `--output`):

```powershell
yarn data:aos4:candidate `
  --wahapedia-pages-file <reviewed-json-url-list> `
  --official-urls-file <reviewed-json-url-list> `
  --official-search "rules section heading" `
  --faction <Wahapedia-faction-id> `
  --output <new-directory>
```

Use `--accepted-manifest <path> --offline` for deterministic replay, and
`yarn data:aos4:inventory*` / `yarn data:aos4:discover-official` to observe without accepting. A
`blocked` cohort must never be promoted.

Accepted generation and verification:

```powershell
yarn data:aos4:generate:candidate   # replay and verify checked-in products match exactly
yarn data:aos4:generate:write       # write only after updating accepted manifest/review inputs
yarn data:aos4:review:prepare
yarn data:aos4:review:adversarial
yarn data:aos4:certify:prepare
yarn data:aos4:verify:beta
yarn data:aos4:certify:prune        # list superseded certification dirs (--apply stages git rm)
```

Accuracy review is fail-closed:

- full packets and source excerpts stay under `.cache/aos4/review/`
- machine results cannot accept or mutate data, and blind interpretations must be saved before
  generated-value comparison
- a prior certification is never inherited by a changed corpus
- beta-tester rules reports must be reconciled against official sources through a new candidate
  with regression coverage; never patch generated runtime files directly
