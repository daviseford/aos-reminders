# Rules Radar alarm runbook

What to do when the AoS 4 Rules Radar reports a material change: an email with the subject prefix
`🚨 AoS Rules Radar`, or a new delta comment on the managed issue
([#1757](https://github.com/daviseford/aos-reminders/issues/1757)). How the sentinel itself works is
described in [`aos4-maintenance.md`](./aos4-maintenance.md) (Rules Radar section); the accuracy
gate it feeds is in [`aos4-accuracy-review.md`](./aos4-accuracy-review.md).

## What the alarm means

- **It is evidence, not acceptance.** A source the corpus watches changed. Nothing in the runtime
  moved, and nothing moves until a reviewed candidate is accepted, generated, and certified.
- **It fires at most once per material state.** The decision keys on the material fingerprint (the
  material events only). A re-run that sees the same state, operational churn beneath an unchanged
  event, or a lane resolving without new events does not re-alarm. If an alarm is lost the next run
  will not resend it; the managed issue body is the durable record.
- **Every material event has an owner action.** Either the shipped rules text is wrong until it is
  reconciled, or the event is stale-baseline noise and the config that produced it needs fixing.
  There is no "acknowledge and wait" state.

The alarm body and the managed issue list each event with its lane (`Games Workshop`, `Wahapedia`,
`BSData`), the baseline and observed identifiers, and a compare or download URL. Start from the
workflow run's curated artifacts (`report.json`, per-lane JSON, `alarm.json`) when the body is not
enough.

## Triage every event

### 1. Rule out a stale baseline

The Games Workshop lane diffs the live downloads catalog against the manifest and classification
file named in `data/aos4/radar/config.json`. If those pointers lag the accepted revision, the lane
reports publications the corpus already pins as "new" and their predecessors as "removed" (the
2026-08-04 batch reported fourteen such events; only the BSData event was real). Check:

- `acceptedManifestPath` names the newest `data/aos4/manifests/accepted-*.json`;
- `sourceClassificationsPath` names the newest reviewed
  `data/aos4/reviews/source-observation-classifications-*.json`;
- `bsData.baselineSha` is the commit the last BSData review actually ended on.

A stale pointer is fixed by a config PR (see #1928), after which the radar needs one manual
`source: all` run to clear the lane. Nothing else is owed for those events.

### 2. Games Workshop events

A genuinely new or replaced official publication is the primary source moving. Under the
official-first intake gate (#1820) reviewed intake starts immediately: acquire the document through
`yarn data:aos4:candidate --official-urls-file ...`, extract or classify it, and either accept it
through the normal candidate cycle or record an explicit non-material disposition in a new dated
`source-observation-classifications-*.json`. An official document that introduces content is never
merely reference evidence.

### 3. Wahapedia events

A changed sentinel (`Last_update.csv`, the data-export navigation, or a watched faction page)
expands to the bounded full observation the workflow already runs. The run's
`candidate-evidence.json` lists every Wahapedia artifact it saw with its checksum; compare those
against the accepted manifest first — the count of changed artifacts tells you whether this is a
page tweak or a site-wide refresh (2026-08-25: 51 of 85 moved, all 10 CSV exports included).
Wahapedia is a co-equal secondary: an official document wins any conflict, and a Wahapedia change
never overrides a reviewed official fact.

**Accepted rules pages.** Wahapedia can change a `/aos4/the-rules/<page>/` page without moving
`Last_update.csv` (2026-11-03: all 17 accepted rules pages had new bytes). So the sentinel also
fetches every rules page the accepted manifest pins and compares its bytes with the pinned
checksum. Matching bytes raise nothing; other bytes raise a material `navigation-changed` event
with both checksums and expand the lane. A failed fetch fails the lane closed. The check is raw
bytes, not semantic: a markup-only change alarms too and needs the same review as any other.
Clear it by re-pinning reviewed bytes through the candidate cycle. Pages are fetched one at a time
under the Wahapedia request budget (`requestBudgets.wahapedia`, 32: about 6 sentinel requests plus
one per pinned rules page). Raise the budget if a new pinned rules page would exceed it. Faction
pages are still fingerprinted by URL only. A faction page Wahapedia stops linking from both its
navigation and `Factions.csv` while still serving it (Fyreslayers, 2026-11-22) is a delisting, not a
rules removal: add it to the reviewed `WAHAPEDIA_RETAINED_FACTION_PAGES` list in
`src/aos4/review/wahapediaObservation.ts`, which both observers fetch (a page no longer served fails
the lane closed), instead of deleting its accepted rules.

Reduce a rules-page event before the re-pin, and before reading any text diff. You do not need
the pinned bytes for this step. Fetch the observed pages into a task-owned candidate
(`--wahapedia-pages-file` with the pinned rules-page URLs) and check that their checksums equal the
event's observed values. Then run `parseWahapediaRulesHtml` over each page and compare every
emitted `meta.recordChecksum` by `sourceRecordId` with the `sourceRecords` that
`data/aos4/catalog/catalog.json` holds for the pinned artifact. The checksum covers each card's raw
description, condition and keyword HTML, so matching checksums mean every card the corpus consumes
is unchanged. They say nothing about what the parser skips: FAQ/Errata notes, glossary tooltips
(including the per-keyword warscroll lists) and prose. Before re-pinning, diff that skipped text
against the pinned bytes (restore them with `cache:pull` when no local cache holds them) and
disposition every difference. A matching consumed set never clears the event by itself.

**The Glossary page.** From 2026-10-26 Wahapedia lists `/aos4/the-rules/glossary/`, which is not
a pinned artifact. It is non-material only at one reviewed fingerprint, currently `1c535cc7…d2ff`
(2026-12-22; first `d3afb7b4…07bb`, #2087). Both the source inventory and the radar check that:
since 2026-10-27 the sentinel fetches the page and fingerprints its bytes (before, it hashed the
URL, so the page alarmed on every full run). At the reviewed bytes it raises nothing; other bytes
raise a material `new-rules-page` event carrying the new fingerprint and certification blocks. Then
reconcile its FAQ/Errata against the accepted FAQs, core-rules, General's Handbook pages and
official PDFs, sentence by sentence as for 2026-10-26, and check every rules difference in its
definition summaries against official text and the runtime, before re-reviewing the fingerprint in
`src/aos4/review/wahapediaObservation.ts`. The reviewed bytes are not committed, so keep a copy
with the review evidence outside the repository: the next reviewer can then diff instead of
re-dispositioning the whole page.

Reduce a site-wide refresh before reading it:

1. **Acquire the candidate** with the accepted manifest's 72 page URLs as the pages file and a
   big heap — the default ~4 GB V8 limit dies decoding 85 documents with a native stack trace:
   `node --max-old-space-size=16384 --expose-gc node_modules/vite-node/dist/cli.mjs --script src/aos4/data/candidateCommand.ts --wahapedia-pages-file <pages.json> --output .cache/aos4/candidates/wahapedia-<date>`.
   Read `candidate-diagnostics.json` errors first and check each against the review's
   `decoderDiagnosticPolicies` before treating it as new (2026-08-25: the two `missing-faction`
   rows for the `LCA` Regiment of Renown association were already dispositioned by file and row).
2. **Diff the decoded exports, not the CSV bytes.** Decode the accepted and candidate manifests
   with `decodeWahapediaExports` and compare each table keyed by its natural id
   (`warscrolls.id`, `warscrollId|name` for abilities and weapons, `factionId|typeId|subtypeId|name`
   for faction abilities) with `meta` stripped. Then split changed `descriptionHtml` rows into
   markup-only and text-changed by comparing tag-stripped, whitespace-collapsed text: Wahapedia
   renumbers its tooltip anchors on every publish, so most "changed" rows are markup churn
   (2026-08-25: 1,224 markup-only against 203 real text changes).
3. **Check the official side before treating anything as new.** Every `Source.csv` row the
   candidate adds names a publication; look each up in the live downloads catalog
   (`yarn data:aos4:discover-official`) and the accepted manifest. When the document is already
   pinned, Wahapedia is catching up to official facts the corpus carries — the review is about
   secondary text filling profile-only gaps and reconciling against the pinned PDF, not about
   intake. When it is not pinned, the official-first gate (#1820) applies first.
4. **Let the strict gate enumerate the rest.** Copy the accepted manifest and review to a dated
   `b` revision with the Wahapedia artifacts swapped and the review `revision` bumped, then run
   `data:aos4:generate --candidate --write` with every output flag pointed at a scratch directory
   (`--identities --audit-catalog --official-battle-profiles --runtime --defaults --report
   --reconciliation`). The gate fails one layer at a time (reconciliation expectations, identities,
   diagnostics, dispositions); record each decision in the review and rerun until it passes, and
   read the scratch reconciliation report for the matched/unmatched official facts behind the
   numbers. Nothing under `data/` or `src/aos4/generated/` changes until the review is accepted.
   Two gate behaviours to know: an unmatched official Legends fact whose Wahapedia CSV row lost
   its Legends `source_id` (while the unit page still badges it Legends) is a
   `legendsWarscrollOverrides` review entry, not a profile-only deviation; and a batch of
   `identity-not-found` errors makes later checks in the same run fire spuriously (records without
   a canonical id never reach the Army of Renown match), so extend the identity registry with the
   new aliases (`createCorpusIdentityRegistry` over the candidate dataset, keep every existing
   entry, append only unknown alias keys) before believing any `invalid-review` error that follows.
   Then diff the old and new runtime entity ids before accepting: identical added and removed
   counts per kind mean the source re-numbered rows and the extension minted new canonical ids;
   pair each removed/added entity by kind, name, context, and owner relationship and move the new
   alias onto the existing entry instead (2026-08-25b: 786 rows, 0 ambiguous). That pairing cannot
   see a positional slot whose alias already existed, so also list ids present in both runtimes
   whose name changed: reminder preferences are keyed by ability id, so a slot now printing a
   different rule must move to that rule's identity (2026-09-25: six such slots, fixed in review).
   Two more
   fail-closed checks live outside generation: `review:prepare` rejects an `ignoredSourceRecords`
   entry whose record no longer exists, and `catalogIntegrity.test.ts` pins the summary's record
   and diagnostic counts literally.

### 4. BSData events

**The lane is disabled since corpus 2026-11-17 (#1757).** Games Workshop's DMCA notice of
2026-11-12 took `BSData/age-of-sigmar-4th` (and every BSData repository) down. The lane had reported
it as an operational "rate limited, branch lookup returned HTTP 403" event: a takedown looks like
throttling, so check `https://api.github.com/repos/BSData/age-of-sigmar-4th` and `github/dmca` before
retrying. `data/aos4/radar/config.json` now sets `bsData.status: "disabled"` with the reason and
date; a disabled lane makes no request and reports no events. The steps below apply only after a
reviewed decision re-enables the lane (and re-reviews its baseline); nothing re-enables it
automatically, even if the repository returns.

The lane reports `baseline → observed` on `BSData/age-of-sigmar-4th` with the changed paths. Most
of a signalled range is usually content the corpus does not carry, so reduce it before reading:

1. List the corpus's own pins: every `communityWarscrollSources` entry in the accepted review
   (commit + file) and every `bsdata-cat/1` artifact in the accepted manifest. Files pinned at a
   commit outside the signalled range are unaffected regardless of what the range touches.
2. For each pinned file inside the range, fetch the blob at its pin and at the observed head and
   diff them with CRLF and `&apos;`/`'` churn normalized (`diff -w` after stripping `\r`).
   Identical normalized blobs mean no accepted byte moved.
3. Classify what remains. Roster-builder plumbing — `entryLink`, `modifier`, `condition`,
   `categoryLink` wiring, new custom-hero or Army of Renown packages the corpus does not ship —
   is not a rules change. A changed `characteristic` (ability text, timing, weapon line, keyword)
   on a unit, lore, or faction option the corpus ships is.
4. Confirm at the extractor level, not just the XML: run `extractBsDataWarscrolls` over both blobs
   for the reviewed unit names and diff the facts with `sourceRecordId`/`factChecksum` stripped.
   This is the check that catches attribute-level changes hidden in a large diff (the
   `NON-GUTBUSTERS` constraint categories in #1976 surfaced here, not in the XML skim).
5. Corrections to factions the corpus does not source from BSData are never adopted from the
   signal; they can only prompt a normal candidate against Wahapedia or an official document.

Record the outcome — what moved, what was excluded and why — in the review paragraph the
maintenance runbook keeps per BSData review, so the next reviewer can start from the reduction.

## Decide the outcome

| Finding | Action | Precedent |
| --- | --- | --- |
| Every event is stale-baseline noise | Config PR re-pointing the radar; one manual `source: all` run | #1928 |
| BSData moved, no shipped record changed | Advance `bsData.baselineSha` + `baselineReviewedAt` in `data/aos4/radar/config.json`, the SHA literal in `src/tests/aos4/rulesRadarCompare.test.ts`, and add the review paragraph to the maintenance runbook | #1931 (`0d3eb56f` → `f6363c26`) |
| BSData moved and a shipped record changed | Full re-pin (checklist below) | #1968 (`c8e1b1c9` → `301477a3`), #1976 (`301477a3` → `d7377e94`) |
| Wahapedia site-wide export refresh | Reduce per the Wahapedia lane above, then a full candidate → review → accept → generate → certify cycle on a dated `b` revision | corpus 2026-08-25b (`Last_update.csv` 2026-08-25 14:30) |
| Official or Wahapedia record the corpus ships changed | Normal candidate → review → accept → generate → certify cycle | `aos4-maintenance.md`, Review and acceptance |

Never advance a baseline for a range you have not reduced, and never hand-edit generated products
to apply a correction; the correction enters through the pin and regeneration.

## Re-pin checklist

PR #1976 (2026-08-25, `301477a3` → `d7377e94`) is the worked example; the steps below are the order
that its fail-closed gates enforce. Five of them are easy to miss because the generator reports
them one at a time, each only after the previous one is satisfied.

1. **Review the diff first** (see the Rules Radar section): locate the corpus's own pins inside the
   signalled range, normalize CRLF and `&apos;` churn, and name every record inside the shipped
   scope that actually changed. The re-pin is a corpus review decision; do not start it to find out
   what moved.
2. **Acquire the file at the reviewed commit** into the immutable cache:
   `yarn data:aos4:candidate:bsdata --ref <40-char sha> --path "<file>.cat" --output .cache/aos4/bsdata-candidates/<sha8>`.
   The candidate manifest it writes carries the artifact record (checksum, byte length, etag, URLs).
3. **Create the dated accepted manifest and review file** by copying the current ones
   (`accepted-<date>.json`, `corpus-<date>.json`) and swapping the artifact record in both, plus
   `commit` on the review entry. Append the reason for the re-pin to the entry's `reason`. Set the
   review's top-level `revision` to `aos4-corpus-<date>` — if it keeps the old value, packet
   preparation stamps the workspace with the old revision and `certify:prepare` later rejects the
   inventory with "Review index, source inventory, protocol, rubric, or revision do not match".
4. **Recompute every unit `recordChecksum`** on the entry with `extractBsDataWarscrolls` from
   `src/aos4/data/bsdata/library.ts`. All of them move, even for units whose text did not change,
   because each nested record's `sourceRecordId` embeds the artifact checksum. Diff the extracted
   facts with those ids stripped to confirm the content delta matches step 1 — that comparison is
   what caught the `NON-*` roster-constraint category links in #1976.
5. **Re-point the constants and config**: `src/aos4/data/acceptedRevision.ts`, `bsData.baselineSha`
   and `baselineReviewedAt` plus `acceptedManifestPath` in `data/aos4/radar/config.json`, the SHA
   literal in `src/tests/aos4/rulesRadarCompare.test.ts`, and the dated report/manifest paths in
   `src/tests/aos4/catalogIntegrity.test.ts` and `src/tests/aos4/ogorSupplementProvisional.test.ts`.
6. **Run `yarn data:aos4:generate:write`** and satisfy its gates in turn: it will first report the
   reconciliation checksum in `currentWahapediaHtml.reconciliation` (copy the new value into the
   review when only `checksum` moved and the page/fact/discrepancy counts held), then
   `identity-not-found publication:other:community:<checksum>` — add a
   `{"externalId": "community:<checksum>", "publisher": "other"}` alias to the catalogue's existing
   publication entry in `data/aos4/identities/corpus.json`, keeping the aliases sorted. Then
   `yarn data:aos4:generate:candidate` to prove the products replay deterministically, and diff the
   old and new `runtime.json` entities with the artifact checksum masked: the delta must be exactly
   the reviewed records.
7. **Certify**: live `inventory:observe-official` (from a fresh `discover-official` snapshot),
   `inventory:observe-wahapedia`, and `inventory:observe-bsdata` for every pinned commit; bind them
   with `data:aos4:inventory --revision aos4-corpus-<date> --accepted-manifest <new manifest>`;
   `review:prepare --workspace .cache/aos4/review/workspace-aos4-corpus-<date>`;
   `review:adversarial --reuse-certification <current certification>` (expect zero reuse — the
   re-key invalidates every pair on the re-pinned artifact); `certify:prepare` into
   `data/aos4/certifications/aos4-corpus-<date>-machine-r1`; point `beta.json` at it;
   `yarn data:aos4:verify:beta`; `yarn data:aos4:certify:prune`. The pruner keeps the previous
   directory when the new overlay names it as the reuse offer; that is expected.
8. **Update the prose**: the snapshot table and Ogor pin history in this document, the current
   campaign in [`aos4-accuracy-review.md`](./aos4-accuracy-review.md), the revision name in
   `AGENTS.md`, `README.md`, and `PRODUCT.md`, and the certification directory in
   `src/tests/aos4/certificationReuse.test.ts`. Then lint, typecheck, build, and the full test run.
9. **After merge**, dispatch `AoS 4 Rules Radar` once with `source: all` so it observes the new
   baseline and clears the BSData lane on the managed issue.

## Close out

- Tell users what changed. Every radar-driven data change that reaches production updates the
  in-app banner (`src/components/info/banners/app_banner.tsx`, a new `NotificationBanner` name
  per update so it shows once) so players can see the app is actively maintained. Two or three
  sentences at most, broad strokes: the month, what game content updated, an invitation to
  report mistakes. Say what the update *is* for a player (new units, updated warscrolls, new
  army options) — never which sources were reconciled or how; users don't care about our data
  sources (owner ruling 2026-08-29). No per-unit detail, no em-dashes, hobbyist plain language.
  Draft the copy in the PR and run it past the owner before changing the banner.
- The PR title, commit, and description reference the managed issue (`#1757`); do not close the
  issue by hand — the radar closes it when the final active lane clears.
- After merge, dispatch `AoS 4 Rules Radar` with `source: all` (not report-only). Confirm the
  run's `report.json` has no events for the lane, the managed issue body says "No active events"
  for it, and the radar closed the issue itself once every lane cleared (it updates the body and
  closes without a clearing comment). For a BSData review, confirm the new baseline in the run
  artifact's `observation/bsdata-observation.json` (`baselineSha`, `comparisonStatus`). The issue
  body stores only active events and fingerprints, so a baseline never appears there.
- Do not edit the managed issue body: it embeds the fingerprint state the alarm decision reads.
  The only reason to touch it is the issue-recovery path when an alarm was provably lost.
- Reproduce locally with `yarn data:aos4:radar:observe` / `observe-bsdata` / `radar --report-only`
  / `radar:notify` (mutation-free without `--notify-github`) when a run's artifacts are not enough.

## Worked reviews

| Date | Range | Outcome |
| --- | --- | --- |
| 2026-08-04 | `0d3eb56f` → `f6363c26` | Pinned files byte-identical at head; baseline advanced only (#1931) |
| 2026-08-18 | `f6363c26` → `301477a3` | Thundertusk Beastriders' Chilling Onslaught corrected; re-pinned, BSData raised to peer secondary (#1968) |
| 2026-08-25 | `301477a3` → `d7377e94` | Mawpit Hungry Sinkhole Declare corrected; `NON-*` constraint categories filtered; re-pinned (#1976) |
| 2026-08-25 | Wahapedia export 14:30 publish (51/85 artifacts) | Bulk export caught up to reviewed pages and July official publications; 33 ability + 15 weapon corrections, 12 renamed abilities; three Legends identity overrides; 786 re-numbered rows aliased onto existing identities (corpus 2026-08-25b) |
| 2026-08-27 | Games Workshop lane, 11 events (5 new, 6 removed publications) | GW re-published five pinned documents with 2026-08-26 errata (August Rules Updates cycle, Fyreslayers pack, three Scourge of Aqshy packs) and delisted the battletome-superseded Hedonites pack; re-pinned with identity continuity, 16 drifted Wahapedia pages re-pinned, Damned Vessel override retired, seasonal-supersede rule replaced per the official per-pick reading (#1979); corpus 2026-08-28 |
| 2026-08-28 | Provisional watch, all three Ogor watches (issues #1812/#1828/#1850) | Wahapedia published the battletome-current Ogor pages; the two Ogor pages re-pinned, the faction-scale provisional-to-verified swap completed, the three BSData catalogues and their community source entries retired, three battletome Ogor Armies of Renown classified, two stale Roving Maw ability-text overrides retired (caught by the machine campaign), all three watches retired; corpus 2026-08-28b |
| 2026-08-29 | BSData lane, 1 event (`d7377e94` → `a3b951c6`) | No pinned file in range (no BSData pins remain since 2026-08-28b); four normalized changed lines, all revision bumps and roster-builder plumbing, no rules text; baseline advanced only |
| 2026-09-10 | Games Workshop lane, 5 events (4 new, 1 removed publication) | September 2026 Battletome: Sons of Behemat cycle: the faction battle-profile supplement accepted (points corrections applied to the nine carried-over units, July main-document rows superseded including, by name, the four re-published regiment-of-renown rows; four new units profile-only with reviewed deviations, issue #1999), the Armies of Renown pack re-pinned to its September 2026 publication with the King Brodd's Stomp rewrite recorded but not applied (it references the battletome Big/Little and Destructive Impulse keywords no accepted text source carries), the SoB Regiments of Renown and Stone Lobbas Spearhead packs classified as reference, and two provisional watches registered on the Wahapedia SoB pages; corpus 2026-09-10 |
| 2026-09-10 | BSData lane, 1 event (`a3b951c6` → `a01c6610`, 7 commits, 7 catalogues) | No pinned file in range (no BSData pins remain since 2026-08-28b) and no `communityWarscrollSources`, so no shipped record can move; the commits are BSData-side corrections to Wahapedia-sourced factions — Splinters of Sorcery UNLIMITED, Artycle 25 Point 6 passive, Zephyrspites MOVE, and Graceful Elusion Any Combat Phase were all already correct in the accepted runtime, the Thundershock fix repairs a BSData-only typo, and the Radiant Wings (Anvil of Apotheosis) and Ironsunz restriction changes target Legends content the corpus does not ship from BSData; per policy none are adoptable from the signal; baseline advanced only |
| 2026-09-12 | Games Workshop lane, 2 events (1 new, 1 removed publication) | GW re-published the September 2026 Sons of Behemat battle-profile supplement with corrected 90mm base sizes for Boss-stompers and Rock-hurlers (previously 80mm); re-pinned with publication identity continuity — the ledger delta was exactly those two facts plus the artifact re-key, and no count or disposition moved; corpus 2026-09-12 |
| 2026-09-15 | Wahapedia lane, 45 events (28 factions + 17 rules pages, all `removed-*`) | Phantom removals: Wahapedia moved its site navigation out of every page into the JS-loaded `/aos4/nav.html` fragment (announced by `#siteNav[data-nav-src]`), so the sentinel parsed zero navigation links and reported every pinned page as removed while `Last_update.csv` still matched; no shipped record moved. The observer and the source-inventory command now discover and fetch the fragment, and the navigation parse fails closed (operational `source-contract-changed`) when it finds zero faction or rules pages; lane cleared by a manual `source: all` run |
| 2026-09-22 | BSData lane, `gargants` branch pin (`2b7df92f`, issue #1999) | Sons of Behemat September 2026 battletome intake: four new units, six coherent legacy datasheet rewrites, the current faction package (4 battle formations, 6 heroic traits, 6 artefacts of power, Prayers of the World Titan), and the regular army-wide battle traits shipped provisionally from the pinned branch commit; Realm-shaking Rampage, Lore of Behemat, King Brodd's Stomp's own battle traits, Krong the Club, and the Stone Lobbas Spearhead stayed deferred (no canonical type record, no BSData Regiment-of-Renown intake path for Krong, whose rules text BSData does carry, or no secondary at all for Stone Lobbas). Watches corrected: Krong moved to an inclusion-faction page (`blades-of-khorne`), a Stone Lobbas needle added, and four raw `gargants`/`main` BSData file watches added to catch the eventual merge. Independently found and fixed while observing: Wahapedia dropped the `.datasheetsCollated` link block from every faction root page, silently breaking `discoverWahapediaWarscrollCollection`'s ability to find any of the 27 accepted warscroll collections; it now derives the conventional `<faction root>warscrolls.html` path instead, restoring source-inventory completeness; corpus 2026-09-22 |
| 2026-09-22 | BSData lane, 1 event (`a01c6610` → `d989a15e`, 4 commits, 133 catalogues) | Whole-repo editor reformat (CRLF→LF, attribute/section reorder, mixed-content reorder); after canonical normalization 129 paths unchanged, 3 Wahapedia-sourced catalogues carry corrections the runtime already ships (Cities allied Auric Hearthguard/Vulkyn Flameseekers, Lord of Change summon range 12", Auric Runesmiter Emergence plural), 1 Regiments of Renown roster condition; the three gargants-pinned files are formatting-only on main and the 2b7df92f pin already sits on the reformat (merge base f26d7215); baseline advanced only |
| 2026-09-23 | Provisional watch, all four `bsdata-main-*` watches (issue #1999); range `d989a15e` → `8836d9f9` (1 squash commit, BSData PR #1359, 33 files) | BSData merged and deleted `gargants`. Accepted pins held: `Sons of Behemat - Library.cat` byte-identical at pin and `main`, `Sons of Behemat.cat` and `Lores.cat` differ only outside the consumed scopes. But the squash also carried BSData's implementation of the Games Workshop September 2026 update published the same day (Rules Updates, core Battle Profiles, six Scourge of Aqshy packs, a Cities of Sigmar supplement), and the runtime still ships the superseded wording in at least ten Wahapedia-sourced factions, including the seasonal Sons of Behemat content. Four Sons of Behemat regiments also ship text older than the already-pinned official Regiments of Renown pack. **Baseline held** at `d989a15e` until the official September 2026 intake reconciles those records; the four fired watches retired and the two Wahapedia watch reasons corrected |
| 2026-09-23 | Games Workshop lane, 20 events (10 new, 10 removed publications; lane fingerprint `71ba4e2b`), re-frozen unchanged at 21:58Z | The 2026-09-23 Games Workshop update: September 2026 Rules Updates, core Battle Profiles, six Scourge of Aqshy packs, the re-published Cities of Sigmar supplement, and the Bubonic Cell Spearhead replaced their pinned predecessors with publication identity continuity (107 citations re-keyed). Wahapedia had republished none of the affected pages, so 17 ability-text and 4 timing overrides cite the September page records; 11 further errata the machine review cannot verify (deletion-only, composed, or outside the minimized excerpt) and every change outside the override vocabulary (renames, keyword additions, characteristic and weapon-set changes, a command-point cost removal) stay recorded on #1999. The core Battle Profiles re-flowed its pages, so the extractor now reads each page's section from its printed title; it re-publishes every supplement row the runtime used, so it became the single battle-profile source and Krong the Club keeps one official anchor. The BSData baseline stays at `d989a15e` because material deltas remain unresolved; corpus 2026-09-23 |
| 2026-09-24 | Krong the Club intake (issue #1999), no radar event; BSData `Regiments of Renown.cat` pinned at `main` `8836d9f9` (blob `c4379f8b` unchanged at the later `main` head `d1f97bc9`, re-checked 2026-09-24) | First Regiment of Renown shipped from BSData, rebuilt on corpus 2026-09-23 after the official September intake: a bounded extract takes only Krong's two abilities from the catalogue (both match the official Regiments of Renown - Sons of Behemat pack, page 5, word for word), and the one effective official row, the September 2026 core Battle Profiles page 59, supplies its 140 points, 24 inclusion factions, and the single Mancrusher Gargant member; the BSData member link is a fail-closed cross-check and the game-system force-entry conditions are not read. The Wahapedia Krong watch became a duplicate-source sentinel. Certified against fresh same-day observations of all three publishers. `bsData.baselineSha` stays held at `d989a15e` (no approved disposition for the `d989a15e` → `d1f97bc9` range); corpus 2026-09-24 |
| 2026-09-24 | BSData lane, 1 event (`d989a15e` → `d1f97bc9`, 2 commits, 33 files; aggregate `87941e25`) | Owner-approved disposition of the held range. `8836d9f9` was reduced on 2026-09-23; the one new commit, `d1f97bc9`, changes a Pyregheists category link (`CHAMPION (1/8)` → `CHAMPION`) on a Wahapedia-sourced warscroll the runtime already ships with `CHAMPION`. All four pinned files are unchanged at the observed head. Baseline advanced only; this does not certify shipped rules correctness, and the unresolved official September 2026 discrepancies stay open on #1999 for an official-first candidate cycle |
| 2026-09-25 | Provisional watch, both Wahapedia watches (issue #1999); all 72 accepted Wahapedia pages had drifted in bytes with `Last_update.csv` and the exports unchanged, so the radar lane stayed quiet | Wahapedia republished the Sons of Behemat faction and warscroll collection pages with the September 2026 battletome (the faction-package watch reported `Destructive Impulse` absent only because the page prints it in capitals). Only those two pages re-pinned; the battletome now ships from them, the three BSData `gargants` catalogues, their community entries, eleven index-era `contextOverrides` that would have mis-applied to the battletome records at the same ids, and the Always On Guard override retired; eight new `contextOverrides` keep the Scourge of Ghyran formations and heroic traits historical and five new add-only `abilityKeywordOverrides` restore the RAMPAGE keyword official Armies of Renown pages 23-24 print on the King Brodd’s Stomp Destructive Impulse traits; Lore of Behemat, the six Realm-shaking Rampages, the King Brodd’s Stomp rewrite, the Stone Lobbas Spearhead, Matriarch’s Mob and Stomper Tribe (`secondary-provisional`), and Okar’s Torrbad ship; 88 re-sourced entities kept their canonical ids, 0 ambiguous, and after review the reused positional page slots were rebound so no shipped id names a different rule (certification `machine-r2`). Krong the Club, now on all 24 inclusion-faction pages, matches official page 5 except an extra Legion of the First Prince inclusion entry, so it stays on BSData and no inclusion page was re-pinned. The certification inventory also caught a same-day Games Workshop re-upload of the September core Battle Profiles (Khainite Shadowstalkers 100 to 130 points), re-pinned with publication identity continuity. Both watches retired; corpus 2026-09-25 |
| 2026-09-29 | BSData lane, 1 event (`d1f97bc9` → `17bcc13a`, 2 commits, 93 files; material `34348f11`) | BSData's September 2026 core Battle Profiles implementation (points, reinforcement, regiment roles, paid enhancements) plus two typo fixes. The `Regiments of Renown.cat` pin changed only in two Wahapedia-sourced regiment timings the runtime already ships; Krong's extracted facts are identical after masking. Every characteristic change is an erratum the runtime ships, content it does not carry, or the recorded Gatebreaker gap, and BSData's Khainite Shadowstalkers 100 contradicts the official 130. Cross-checking found that the official Battle Profiles strikethrough is invisible to extraction: 33 struck reinforcement notes, a struck Favoured Spawning note and the `DELETED` Stumblefoot Gargant Regiment of Renown row ship as live. Seasonal Frenzied Surge keeps a `RAMPAGE` keyword the official rewrite dropped. **Baseline held** at `d1f97bc9`; the owner chose the official-first cycle, and corpus 2026-09-29 corrects all four (strike-aware battle-profile extraction, Stumblefoot historical, remove-only ability keyword override); advancing the baseline stays a separate owner decision |
| 2026-09-29 | BSData lane, same event after corpus 2026-09-29 (`d1f97bc9` → `17bcc13a`, 2 commits, 93 files; material `34348f11`) | Owner-approved disposition once PR #2025 merged. BSData `main` still `17bcc13a` and a live report-only run showed no Games Workshop or Wahapedia events. The one pin, `Regiments of Renown.cat`, is still read at `8836d9f9` (blob `c4379f8b`). Every changed characteristic in the range is already in the shipped runtime or is content it does not carry (a custom-hero package, Path to Glory). The recorded Gatebreaker gap was out of date: corpus 2026-09-25 already ships the Scourge of Aqshy rewrite. BSData's Shadowstalkers 100 points and its Crimson Keep Summon Unholy Reliquary copy are not adopted. Baseline advanced only; the remaining Sons of Behemat regiment rewrites, Summon Unholy Reliquary, and the other September items stay open on #1999 |
| 2026-10-06 | BSData lane, 1 event (`17bcc13a` → `fe6b6bbf`, 1 commit, `Lores.cat` only; material `3bbd799e`) | XML-parsed comparison: 2 of 18,093 records changed. One is the catalogue revision (84 → 85). The other adds `INFANTRY` to the Maggotkin of Nurgle Cycle of Corruption spell Rank and Vile ("friendly non-HERO CYCLE OF CORRUPTION INFANTRY unit"). The shipped runtime already prints that wording from the pinned Wahapedia Maggotkin page, which agrees with the live page. The corpus pins no BSData file (no `bsdata-cat/1` artifact, no `communityWarscrollSources`), so no accepted byte moved. Authority limit: Cycle of Corruption is a battletome Army of Renown classified `secondary-provisional`; none of the pinned official PDFs prints Rank and Vile, and the paid battletome was not checked. The agreement is two secondaries plus the shipped runtime, not official corroboration. Baseline advanced only. The newer `fe6b6bbf` → `b462cea0` commit (Cities of Sigmar allies, Daughters of Khaine library) is not reviewed and stays visible to the radar |
| 2026-10-06 | BSData lane, 1 event (`fe6b6bbf` → `b462cea0`, 1 commit, 2 files; material `ca18633f`) | Two semantic changes. `Cities of Sigmar - Allies of the Free Cities.cat` drops a shared Manifestation Lores group (`Manifestation Lore: Draconith Skywing`) that sat among the Path to Glory groups and that no catalogue at `fe6b6bbf` referenced (all 135 scanned), so no reachable roster option changed; the runtime offers Draconith Skywing only as the Stormcast Eternals Army of Renown, and Cities of Sigmar offers no Skywing lore. `Daughters of Khaine - Library.cat` moves the Shrine of Dark Tribute base size from 100mm to 130mm, which the runtime already ships from the pinned Wahapedia Daughters of Khaine warscroll page (the live page agrees). Both catalogue revisions also bumped. The corpus pins no BSData file, so no accepted byte moved. Authority limit: the September 2026 Battle Profiles lists the Shrine as Faction Terrain without a base size, and the paid battletome was not checked, so the 130mm agreement is two secondaries plus the shipped runtime. A same-day local observation showed no Games Workshop or Wahapedia events. Baseline advanced only |
| 2026-10-14 | Games Workshop lane: 1 alarmed event (`removed-publication`, Legends compendium; material `67c9da04`), plus 5 more Games Workshop changes found by the certification inventory the same day (4 new: *Battle Profiles - Khazalite Holds*, *Regiments of Renown* re-published, *Regiments of Renown - Khazalite Holds*, *Spearhead: Khazalite Holds - Drakkblud's Clanguard*; 1 removed: the September 2025 *Regiments of Renown*) | Owner-approved official intake as corpus 2026-10-14: the delisted compendium unpinned; Regiments of Renown re-pinned with publication identity continuity; Gotrek Gurnisson's Fyreslayers offer kept only in the 2025-26 past season (October 2026 Khazalite Holds battle profiles page 3, newer-set precedence) with saved armies untouched; the new Khazalite Holds faction ships only its two complete official Spearhead armies, read from the PDF by a reviewed positional reader; matched-play Khazalite Holds and its two regiments stay blocked on Battletome: Khazalite Holds (reference evidence, provisional Wahapedia watch), and Fyreslayers are not migrated or re-priced. The Wahapedia certification observation also needed the bounded timeout/retry fix (`--timeout-ms`, `--retries`) after seven attempts failed on a slow site |
| 2026-10-20 | BSData lane, 1 event (`b462cea0` → `28ca9405`, 1 commit, `Sons of Behemat - Library.cat` and `Sons of Behemat.cat`) | Pure insertion apart from the two catalogue revision bumps: the Sons of Behemat Path to Glory content (the hidden *Anvil of Apotheosis: Sons of Behemat Hero* custom-hero entry, a new shared `Paths` group with the Path of the Footslogger and Path of the Heel, and the links to them). No pre-existing element changed, the corpus pins no BSData file, and the runtime carries no Path to Glory faction content. `main` was still `28ca9405` when reviewed. Baseline advanced only. A separate unmerged `khazalite-holds` branch (head `5e52e2a5`) carries Khazalite Holds; it is not on `main`, so the lane does not watch it, and its intake (with the Fyreslayers transition) is held for an owner decision |
| 2026-10-20 | Wahapedia lane, 1 event (`Last_update.csv` `d3200be0` → `b82f1c68`, 2026-10-19 04:58:53; 84 of 85 artifacts moved) | Site-wide refresh: Wahapedia caught up with the September 2026 official update. Full candidate → review → accept → generate → certify cycle as corpus 2026-10-20 (`aos4-maintenance.md` lists every disposition): pages now carry September errata the runtime still showed in their earlier form; three official-precedence overrides added, eight retired (the page prints the errata), six Stormcast heroes held in Legends, Legions of Nagash added on the `secondary-provisional` tier, The Evergreen Hunt traits added (official Armies of Renown pp7-8). Four adapter fixes: supplement Path to Glory sections, a Legends Army of Renown marker, fragment links in the export, and encoded keyword markup. A fifth review-driven fix (`memberAnchors`) keeps Stumblefoot Gargant's member. Identities rebound per the re-numbering learning: 432 records kept their ids, 0 ambiguous; 68 rules the source no longer prints keep their registry entries with a `retired` marker the generator refuses to resolve. Certified as `aos4-corpus-2026-10-20-machine-r2` against fresh observations (Games Workshop 13:12:10Z, Wahapedia 13:12:16Z) |
| 2026-10-27 | Wahapedia lane, 2 events (`Last_update.csv` `b82f1c68` → `cc6be68c`, 2026-10-22 18:12:05; new rules page Glossary; material `de4bcb54`) | 84 of 85 artifacts moved; full candidate → review → accept → generate → certify cycle as corpus 2026-10-27. At page level the change is additive: three Spearheads (Epicurean Revellers, Warglutt Marauders, Mawseeker Mob), two historical Scourge of Ghyran Daughters of Khaine warscrolls, The Emberwatch (the last profile-only fact) and the 2024-25 handbook's Unbind; Akhelian Tide Guard's Biovoltaic Blast now matches its official Spearhead PDF, Summon Heart of Fury reads as a spell (secondary only), Callis and Toll's base agrees with official. The pages now embed FAQ/Errata notes that re-render cards without timing bars; the parser skips them. Of 2,230 note entries, 974 are FAQ answers and 1,256 are errata (541 unique): 435 already in the runtime, 102 core-rules or battlepack passages, 1 confirmed historical mismatch (Stumblefoot Gargant's Projectile Vomit, corrected from the official card) and 3 the matrix could not decide (Ossiarch Bonereapers battle traits, since shown reflected per #2037; Dirty Tricks, recorded on #2060, and Temptations of Slaanesh, a prose battle trait the parser does not import, #2095). A per-passage check of those 102 passages, the 188 distinct FAQ answers and the 36 tooltip copies not verbatim in the reviewed Glossary (the other 50 are) found 10 already reflected, 115 amending prose no runtime record carries (four of them the reserve conditions below), 103 FAQ answers on carried records with no text change, 97 on uncarried prose, and one more correction: four Spearhead reserve abilities lacked the reserve condition their official pages print, now applied as reviewed overrides. The Sunblooded Prowlers membership finding from the same pass is the anchor regression below. The page also newly anchors some Spearhead datasheets, which cost 15 of them their army; the parser now keeps an anchored Spearhead datasheet in the army heading above it. The Glossary event was the sentinel hashing the page URL; its bytes still matched the reviewed fingerprint, and the sentinel now fingerprints the page content. 130 new identities, 33 re-anchored records rebound, no shared id renamed. Spearhead battle traits printed as prose (seven rules, eleven reserve conditions, #2095) followed in the same revision. Certified as `aos4-corpus-2026-10-27-machine-r3` |
| 2026-10-27 | BSData lane, 1 event (`28ca9405` → `6909c140`, 1 commit, 4 library catalogues) | No pinned file in range. Chainghasts loses CHAMPION, The Twistweald's CHAMPION (1/8) becomes CHAMPION and Darkoath Marauders' Glorious Death gains its wholly-within-12" Darkoath Heroes condition, all of which the runtime already ships; the Hedonites change is a Path to Glory custom-hero modifier the runtime does not carry. The official Battle Profiles print none of these characteristics, so the agreement is two secondaries plus the runtime, not official corroboration. Baseline advanced only |
| 2026-10-29 | Games Workshop lane, 29 events (12 new, 17 removed publications; material `d7bd72fd`, aggregate `16cf0c03`) | The 28 October 2026 Games Workshop update: Rules Updates, core Battle Profiles, Armies of Renown, Legends Warscrolls, two Scourge of Aqshy packs, the Nighthaunt and Skaven Eshin supplements and four Spearheads replaced their pinned predecessors with publication identity continuity (citations re-keyed page by page; the alarm's "Observed" values are locator hashes, not byte checksums); five delisted documents with no successor (Ogor Mawtribes and Sons of Behemat Battle Profiles supplements and February 2025 faction packs, Heroes of the Jade Abbey) unpinned. The October Battle Profiles' changed-row badge, a wrapped-name baseline lift, a footnote and a new White Dwarf page broke name extraction silently; the extractor was fixed. Applied: Verminlord Corruptor 260, the October errata in the override vocabulary (Spearhead Once Per Turn timings, Champion (1/n), Beastclaw, Bomb Rats, Eat 'Em Alive, Feed the Maw, Rhythmic Hammering's Reaction label, Crit (Auto-wound) on three Nighthaunt weapons via a new weapon-ability override), the Khazalite-only Scourge of Aqshy rewording, unannounced Legends keyword removals, and 15 White Dwarf Legends units moved to or added in the Legends context (Grombrindal adopted from Wahapedia, four from BSData Legends catalogues at `main` `6909c140`). The Fyreslayers-to-Khazalite Holds re-targeting ships additively: Khazalite Holds gains 24 Regiments of Renown and its own Lofnir Drothkeepers, The Duardin Ascendant and The Chosen Axes (reviewed faction variants) while the Fyreslayers originals keep their ids; battle-profile precedence now follows publication recency; corpus 2026-10-29. Certified as `aos4-corpus-2026-10-29-machine-r3` against fresh observations (Wahapedia 14:14:49Z) after four rejected campaigns, each resolved by reading a new official-evidence form exactly; independent review then bound every official instruction to its card and refused negated ones (`machine-r1`, `machine-r2` superseded) |
| 2026-11-03 | Wahapedia lane, 1 event (new rules page Glossary, `d3afb7b4` → `02891977`; `Last_update.csv` unchanged at `cc6be68c`) | The Glossary now groups its definitions by publication and adds a 2026-27 section. The old bytes are not recoverable (never stored, no archive), so the new page was dispositioned whole: all 211 distinct FAQ/Errata sentences repeat the 156 accepted official PDFs (184) or accepted Wahapedia pages (10), or are section headings, extraction-only differences and the known "No, not unless" rewording (17). The 2026-27 definition changes (Cover "charged this turn", Obscuring excluding War Machines, Covering Fire, Regimented Forces) are October 2026 Rules Updates changes that the runtime already ships (Covering Fire) or does not carry as records, and the battlepack summaries (seize the initiative, Place of Power) are prose the runtime does not carry. No shipped record contradicted. Fingerprint re-reviewed at the exact new bytes; the old bytes alarm again. The same run's operational "Candidate preparation failed — Cache is missing artifact `c395a1a7`" (`Source.csv`) came from the Glossary expanding the Wahapedia lane, not from a rules change. All 17 accepted Wahapedia rules pages have also drifted in bytes since their 2026-10-27 pins with `Last_update.csv` unchanged; that is outside the radar's watched surface and left for the next Wahapedia cycle |
| 2026-11-03 | BSData lane, 1 event (`6909c140` → `d2334be5`, 1 commit, 4 catalogues; material `ecd0a512`) | No pinned file in range: the two Cities of Sigmar Legends pins are blob-identical at `d2334be5`, and `Lores.cat` is read at the `khazalite-holds` pin `5e52e2a5`. Six characteristic changes, all already in the runtime from the pinned Wahapedia pages: Freeguild Command Corps Auxiliaries Control 1 → 2; the Decadent Host typo "Petulant Weath" → "Petulant Wrath"; Right Gitz in da Right Place "chant this prayer" → "cast this spell" (it is a spell; the October 2026 Rules Updates prints its "wholly within 18\"" erratum, which the runtime carries); Ashen Smog casting value 6 → 7 and Hateful Fractures 7 → 6 (swapped back); Disgustingly Devoted colour Black → Yellow (display only; the official Scourge of Aqshy Maggotkin pack prints Your Hero Phase, as shipped). Only the Disgustingly Devoted timing and the Right Gitz/Ashen Smog declare steps are official-corroborated; the rest is two secondaries plus the runtime. `main` was still `d2334be5` when reviewed. Baseline advanced only |
| 2026-11-03 | Wahapedia lane, 17 events (`navigation-changed`, one per accepted rules page; material `bf4b440e`, aggregate `be2346cd`; run 41678960492, the first after #2099) | All 17 pages had new bytes (1.3 to 7.3 KB larger each); `Last_update.csv` and all 13 exports were unchanged. The live pages matched every observed checksum. The parser's 858 records from these pages (852 cited by the runtime) all kept their checksums, so no shipped rule moved. The 2026-10-27 bytes came back from the private artifact store (`cache:pull` of `accepted-2026-10-29.json`, 249 of 249 blobs re-hashed). A text diff of each whole page, old against new, found no change in bunker, First Blood, Red Gobbo Battleplan and Siege of Lethis (markup only). On the other 13 it found one changed rule and three new FAQ answers, all printed in the already-pinned October 2026 Rules Updates: Regiments of Renown may use an allied faction's rules when they have a keyword matching its name (page 8); enhancements gained during a battle cost no points (page 12); miscast mortal damage is not mortal damage from a SPELL ability (page 11); a HERO joining another HERO's regiment takes a non-HERO slot (page 12). The rest was an "October 2026" label, a section number and FAQ toggle labels, plus content that moved within the page. No runtime record carries that text, and the app has no rule logic for it. Re-pinned as corpus 2026-11-03: generation changed only the 17 artifact ids (catalog and runtime identical once those ids are masked), certified as `aos4-corpus-2026-11-03-machine-r1` against fresh observations |
| 2026-11-10 | BSData lane, 1 event (`d2334be5` → `487e2d9f`, 22 commits, 44 catalogues; material `40800800`, aggregate `374a098a`) | BSData merged its `khazalite-holds` branch into `main` (Battletome: Khazalite Holds, Fyreslayers folded into Khazalite Holds, October 2026 battle profiles and rules updates). All 44 paths parsed into records (none unverifiable). Of the eight BSData pins, four are byte-identical at `487e2d9f` (Fyrd of Fyrepeak, Throngankor Alliance, both Cities Legends catalogues). The other four (Khazalite Holds Library and faction catalogue, `Lores.cat`, `Regiments of Renown.cat`) changed in six extracted facts. Five are already shipped from the October 2026 Rules Updates (Rhythmic Hammering's Reaction label, the Scourge of Aqshy Runeson without MAGMADROTH, Aureate Hide and three Vulkyn Gifts on Khazalite Holds). The sixth is new: High Kyng Valankrom's Karak War Council's Armoury drops Companion. Every change outside the pins is already in the runtime word for word, punctuation or case only, BSData points the runtime takes from the official Battle Profiles (matching official, e.g. Khainite Shadowstalkers 130), roster or Path to Glory wiring, or content not adopted: the Fyreslayers fold and Gotrek's Fyreslayers inclusion (#2087 additive decision), and Throng of Valankrom and the Fyrd of Fyrepeak lore (translated, source-blocked). A same-day report-only run showed no Games Workshop or Wahapedia events. **Full re-pin** of all six Khazalite Holds pins to `main` as corpus 2026-11-10. The runtime delta is exactly the Valankrom weapon plus provenance; two overrides now printed by the source were retired and the `bsdata-khazalite-holds-main` watch retired. Certified as `aos4-corpus-2026-11-10-machine-r1`; baseline advanced to `487e2d9f` |
| 2026-11-17 | Wahapedia lane, 1 event (`navigation-changed`, Ravaged Coast `7236d195` → `7a228920`; material `54d20188`, aggregate `8699e7e0`, run 44033646184), plus a BSData operational "HTTP 403" | The live page matched the observed bytes (+9 B). Of its 205 cards, 203 kept their checksums; two Path of the Duellist cards had repeated their neighbours' names and now print their own (DEADLY RIPOSTE → SWIFT AS THE WILL, PRECISE THRUST → ASTOUNDING TECHNIQUE), with identical rules text; the whole-page text diff was exactly those two names. The BSData "403" was the Games Workshop DMCA takedown of 2026-11-12, and four of the eight pinned BSData blobs were missing from the private archive, so no revision could be generated or certified. Owner-approved disposition, corpus 2026-11-17: every BSData input removed; 38 Khazalite Holds and White Dwarf Legends units profile-only with their canonical ids and official points; the Khazalite Holds battletome rules and two Armies of Renown retired with an in-app notice; the two Khazalite Holds Regiments of Renown, the seasonal Vulkyn Gifts and Marks of Vulcatrix, and the two seasonal Khazalite Holds warscrolls sourced from their official packs; Ravaged Coast re-pinned; the BSData lane disabled. Certified as `aos4-corpus-2026-11-17-machine-r2` |
| 2026-11-19 | Games Workshop lane, 5 events (3 new, 2 removed publications; material `850dbc7c`, aggregate `5d66fc46`, run 44464502624), plus a same-day Wahapedia change the certification inventory found (Khazalite Holds faction root and warscroll collection published, Fyreslayers dropped from the navigation; `Last_update.csv` unchanged) | Games Workshop's 18 November 2026 Battle Profiles and Rules Updates replaced the 28 October editions with publication identity continuity (241 citations re-keyed; restructured regiment pages resolved by content), and Battletome Supplement: Khazalite Holds is pinned. The November Battle Profiles drops the Fyreslayers section and prints Khazalite Holds in the core document; Fyreslayers stays selectable under the owner's additive contract with Wahapedia battle profiles (same points). Lance of Ossia errata (Rules Updates page 65) applied as four overrides. With owner approval the Wahapedia Khazalite Holds pages were ingested in the same revision: bound to `GW-KHZ` ahead of the CSV exports, Khazalite Holds stopgaps retired (official Spearhead reader, official warscroll/option pages, 27 profile-only rows, Lofnir variant, unavailable-rules notice), four Armies of Renown classified, three official-precedence overrides, 372 provenance-bound identities (173 un-retired) and 61 new ones; both observers now also read faction pages from the live `Factions.csv` so the delisted Fyreslayers pages stay observed. The extractor also stopped silently dropping enhancement tables printed beside unit tables. Corpus 2026-11-19 |
| 2026-11-24 | Wahapedia lane, 2 events (`Last_update.csv` `cc6be68c` → `d1ae5208`, 2026-11-22 21:15:57; removed faction Fyreslayers; material `7c595dee`, aggregate `e97ec12a`, run 45342988518) | Site-wide refresh: 68 of 87 pinned artifacts moved (all 13 exports, every faction root and collection except Fyreslayers). `Factions.csv` now lists Khazalite Holds (`KH`) and drops Fyreslayers. The "removed faction" was a delisting: both Fyreslayers pages are still served byte-identical to their 2026-11-19 pins, so both observers now keep them through a reviewed retained-pages list (fail closed once a page stops being served) and the faction binds as an export-less page under its former id `FY`. Full candidate → review → accept → generate → certify as corpus 2026-11-24 (`aos4-maintenance.md` lists every disposition): eight keyword/weapon and nine text overrides the pages now print retire; Fjori's Vengeance and Thengin's Grudgesettlers move from the official-pack stopgap to the Wahapedia copies (the official Grudgesettlers wording kept by override); the native Khazalite Holds Duardin Ascendant and Chosen Axes replace their reviewed variants (Duardin Ascendant kept Legends); 24 regiments keep their Fyreslayers offer and Gotrek his past-season one through reviewed `retainedInclusions`; the Scourge of Aqshy Screaming Bell spell is PEALING PORTAL as the pinned pack prints. 640 identities rebound by provenance, 6 publications minted, no id renamed. A first fresh campaign raised 10 findings (no-op overrides and one wrong name override), all resolved before certification |
| 2026-11-25 | Games Workshop lane, 3 events (3 new publications: Battle Profiles - Seraphon, Regiments of Renown - Seraphon, Spearhead: Seraphon - Claws of Tepok; material `2de9f4a2`, aggregate `eb97769e`, run 45760992069) | The new Battletome: Seraphon. The alarm's observed values (`c87f868f`, `1ccba89e`, `8c23c344`) are locator hashes; the byte checksums are `c813ecc4`, `42724908` and `7935a184`. Reconciled together with the 2026-12-07 alarm below as corpus 2026-12-07; this reconciliation never shipped on its own (`aos4-maintenance.md` lists every disposition): the Battle Profiles - Seraphon supplement replaces the 55 core Seraphon rows (29 runtime point and option changes; 42 new discrepancies all resolve to it); three new units ship profile-only; the two new Regiments of Renown are read from their pack and offered to exactly their printed factions; Claws of Tepok joins the existing Seraphon faction. Owner decisions of 2026-11-26: the previous battletome's options stay with a reviewed Seraphon unavailable-rules notice, the three units the supplement drops stay on Wahapedia fallback values, and a new banner names the update. 45 identities appended, none changed; no id removed or renamed. The three PDFs are in the private artifact store (create-only, read back by checksum) |
| 2026-12-07 | Games Workshop lane, 4 events (1 new publication, Endless Spells Update, plus the three still-unreconciled Seraphon publications of 2026-11-25; run 47755916582) | The Seraphon bytes (`c813ecc4`, `42724908`, `7935a184`) and their ETags were unchanged since 24 November; the observed values are locator hashes. The Endless Spells Update (`5022e3b9`, 42 pages, published 6 December 2026) reprints every universal manifestation card with changes, and adds three Sparks of Aqshy universal artefacts. The pinned Wahapedia Endless Spells page still prints the April cards. A new reviewed reader replaces the Endless Spells container records from the official cards wherever current standard rules apply (20 same, 37 changed, 11 added, 8 removed against April). The artefacts are offered to every army in General's Handbook 2026-27 games only, with the printed Regiments of Renown exclusion shown as rules text (owner decisions of 2026-12-07). One PR and one certification campaign for all four sources, as corpus 2026-12-07, with a new banner. 14 identities appended, none changed; 8 Endless Spells abilities the cards no longer print leave the runtime, and one spell is renamed with the same id. The Endless Spells PDF is in the private artifact store (create-only, read back by checksum) |
| 2026-12-11 | Games Workshop lane, 1 event (1 new publication, Battle Tactics Card: Scorched Earth; material `d01a343d`, aggregate `3b1f6d5d`, run 48720542867) | The observed value (`0946a1fd`) is a locator hash; the PDF is `887ba01e`. The card prints a timed ability, so it was taken in rather than pinned as reference evidence: Set Ablaze ships as an optional 2026-27 pick for every army, and the three scored tactics are left out as scoring conditions, which the catalog does not carry. Four entities and 29 relationships were added; nothing was removed or changed. A byte comparison during intake also found a Wahapedia publish of 2026-12-09 that the weekly lane had not alarmed yet; it is left to its own intake; corpus 2026-12-11 |
| 2026-12-11 | Wahapedia lane (`Last_update.csv` `d1ae5208` → `5e0dfdfb`, the 2026-12-09 publish; General's Handbook 2026-27 page `73e580cd` → `86d95417`; material `3fc9e376`, aggregate `c7832af1`, run 48833377147) | 67 of 87 pinned Wahapedia files moved. Each changed source was reduced to its records and compared by id and relationship, not only by name and count. The Seraphon pages now print the November 2026 battletome, so the pinned community catalogues retire. The page reprints of Set Ablaze and the Sparks of Aqshy cards defer to their official cards. Two Armies of Renown are added, the official names Starhost are kept as discrepancies, Reptilian Cunning and Beastmaster keep their shipped rules from the current export, and the older units no current source prints are retired (owner decisions). At certification all 87 pins matched the live bytes, and 162 of 163 official files matched by ETag; the Warhammer Community article's bytes changed but its cards did not; corpus 2026-12-11b |
| 2026-12-17 | Games Workshop and Wahapedia lanes, 17 events (material `1125b1b3`, aggregate `301911de`, run 49982878949) | The 16 December 2026 update: Battle Profiles, Rules Updates and five faction packs re-published, the Endless Spells Update renamed with the same bytes, and the Wahapedia pages that print it. 3 events were already covered and 14 applied; none is blocked. Observed values for new publications are locator hashes, so every document was read from its own bytes. The Glossary page was compared sentence by sentence, definitions included, before its fingerprint moved to `d19f000a`. Comparing matched counts alone would have hidden a second Legends unit that shares a name with one we ship; reconcile by row; corpus 2026-12-17 |
| 2026-12-22 | Wahapedia lane, 18 events (`Last_update.csv`, 16 rules pages and the Glossary; material `6c94c533`, aggregate `6e395c02`, run 50993406903) | The 2026-12-20 export is a site-wide proofreading publish. The alarm labels the rules pages "Navigation changed", but that label only means the bytes moved: 10 of the 16 print a changed rule record, and 66 pinned files outside the alarm's rows moved too, some with new timings and costs. Re-pinning alone would have shipped the old rules under new checksums, so it was a full intake. Renumbered Seraphon page slots would have moved saved ids onto other rules without failing any gate; compare names per id, not only counts. The Glossary fingerprint moved to `1c535cc7` after a sentence-by-sentence read; corpus 2026-12-22 |
