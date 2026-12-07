# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Primary: Warhammer: Age of Sigmar fourth-edition players**, in two distinct situations that the
application models explicitly as Edit and Play mode.

- **Preparing, at home, on a desktop or tablet — Edit mode.** The player selects a faction and
  builds or imports an army, then curates the resulting reminders: hiding rules they already know,
  adding notes, reordering within a phase, and exporting a PDF. Time is not scarce. The job is to
  arrive at the table with a sheet that says only what they need.
- **Playing, at the table, on a phone — Play mode.** Mid-game, one hand on the phone, dice in the
  other, an opponent waiting on them. Play mode strips the builder and toolbar and filters out
  hidden reminders. The job is to find what fires in the current phase, immediately, without
  reading past anything they already decided was noise.

**Secondary: subscribers.** The paying tier. They reach the same screens plus cloud armies,
sharing, and dark theme, and they are the audience for whom incorrect claims on `/subscribe` are a
refund-and-trust problem rather than a copy defect.

**Secondary: players using assistive technology or with motor impairments.** The reminders screen
renders roughly 39 reminders and 24 collapsible cards on the default army, so every repeated
control multiplies any interaction defect by that factor.

## Product Purpose

AoS Reminders turns an Age of Sigmar army configuration into phase-ordered reminders, so a player
never forgets an ability they own during the turn it applies.

The product resolves a specific army's selections against a canonical rules corpus, projects the
abilities those selections grant into discrete reminder occurrences, and orders them by the window
in which they fire — deployment, each of the seven turn phases, round boundaries, reactions, and
phase-independent effects.

**Version 6.0.0 is the AoS 4 launch release**, live since 2026-07-31. The data and domain work is
complete and machine-verified, and printing, importing, cloud armies, and sharing are delivered.
Package modernization continues. `docs/release.md` records the release gates.

## Positioning

**Phase-ordered projection from your own list.**

Neighbouring products in this space are rules databases (Wahapedia, the official Warhammer app) or
list builders (Listbot, New Recruit). Both answer "what does this rule say?" and require the player
to already know which rule to look for.

AoS Reminders answers a different question: *what fires now, for the army I actually brought?* It
computes the set of abilities a specific configuration grants and orders them by when they happen
in a turn. That makes it usable during play rather than as a lookup between turns — and it is a
mechanism a rules database cannot truthfully copy without also modelling army composition, and a
list builder cannot copy without also modelling rules timing.

Roster imports reinforce rather than dilute this: rosters from other tools are *inputs*, never
rules authorities.

## Operating Context

- **A physical tabletop game.** The usage scene is a table with terrain, models, and dice, an
  opponent, and often a tournament round clock. Attention is contested and interruptions are
  constant.
- **The turn structure is the organising principle**, not the product's own information
  architecture. Reminders are grouped by the game's windows because that is the order the player
  encounters them.
- **The roster is usually built elsewhere.** Players commonly arrive with a list already made in
  the official Warhammer app, Listbot 4.0, or New Recruit, and import it rather than rebuilding it.
- **Paper is a real output.** Many players print the reminders or export a PDF and use that at the
  table instead of a screen — phones die, and some venues discourage them. Print is a supported
  output path with its own layout engine, not a browser afterthought.
- **Connectivity is unreliable.** Game venues and tournament halls have poor signal. The
  application is a PWA with a service worker, keeps the army document in `localStorage`, and never
  fetches rules data at runtime — the corpus is checked in and shipped with the bundle.

## Capabilities and Constraints

### Confirmed capabilities

- Faction selection across the 27 armies a player can field — the 28th decoded faction row,
  `Endless Spells`, is a source container for universal manifestations rather than a force — and a
  builder covering warscrolls and content groups (battle formations, artefacts of power,
  spell/prayer/manifestation lores, regiments of renown).
- Reminder projection grouped by timing window, with per-reminder hide/show, free-text notes, and
  drag reordering within a group.
- Source attribution per reminder, badged `Official` for Games Workshop records and linked where a
  source URL exists.
- Browser print and jsPDF export with standard and compact presets, A4 and Letter.
- Roster import from official Warhammer app text, Listbot 4.0 text or file upload, and New Recruit
  `.ros`/`.rosz`/`.json`.
- Auth0 authentication; cloud armies and army sharing against an Auth0-authorized API.
- Subscription via Stripe and PayPal, gift subscriptions, and redemption.
- Light and dark theme, persisted per account.
- An opt-in Legends overlay (`allowsLegends`) applied on top of the document's rules context.

### The free and paid boundary is a durable product fact

Preserve it; do not change it as a side effect of other work.

- **Free**: faction selection, the builder, reminders, hide/show, notes, reordering, roster import,
  browser print, and PDF export.
- **Requires an active subscription** (`useSubscriberAction` routes an unauthenticated user to
  login, then a non-subscriber to `/subscribe`): cloud armies (`My Armies`), army sharing, and dark
  theme.

### Durable constraints

- **The live application at `https://aosreminders.com/` is the interaction baseline.** The
  community trusts that experience, and data or dependency work does not authorize a redesign. Treat
  any interface change the user did not explicitly ask for as a code smell. Data-driven changes —
  phase names, content-group cards, reminder text — are the expected exception.
- **Source precedence**: Games Workshop publications are authoritative; Wahapedia exports and
  bounded faction pages are the preferred secondary discovery source; other community sources may
  identify gaps but never silently override official material. Preserve discrepancies rather than
  resolving them silently.
- **The runtime never fetches rules source data.** It loads checked-in generated artifacts only.
  Acquisition and reconciliation stay out of React components.
- **Generated data is never hand-edited.** Corrections go through the candidate → review → accept →
  generate pipeline, including corrections prompted by beta feedback.
- **Names are display text, never durable identity.** Everything resolves through stable canonical
  IDs.
- **A push to `master` deploys production.** Ordinary work targets `master` unless a new
  integration branch is explicitly established. Merging or pushing `master` requires explicit
  authorization.

### Launch gates (both cleared in the 2026-07-31 release window)

**Subscription-API authorization is resolved.** The subscription service verifies the caller's
Auth0 bearer token, derives account ownership server-side, and verifies Stripe and PayPal callbacks
against provider signatures; the shared browser key, caller-supplied account identifiers, and the
legacy public routes were removed. `src/api/subscriptionApi.ts` sends `Authorization: Bearer` on
every account call and fails closed without a token, as `src/api/armyApi.ts` already did. The work
landed and was deployed to production on 2026-07-31 from the private
`aos-reminders-subscription-api` repository; keep authorization and billing detail there rather than
restating it here.

**Cloud armies and sharing are configured and live.** `.github/workflows/deploy.yml` supplies
`VITE_ARMY_API_URL` and `VITE_SUBSCRIPTION_API_URL` from the `PRODUCTION_ARMY_API_URL` and
`PRODUCTION_SUBSCRIPTION_API_URL` repository variables, `scripts/deploymentConfig.ts` fails the
build closed when either is missing or malformed, and the production smoke matrix recorded in #1805
exercised create/list/update/load/delete plus opaque sharing against the live service. #1804 closed
2026-08-02.

Standing residue rather than launch gates: the operator-gated verification items (a second Auth0
account for two-account negative matrices, a PayPal sandbox app for the valid-signature dev path,
and live-money checkout observations) are follow-up coverage, not blockers on shipping or on paid
messaging.

### Terminology

Warscroll, battle profile, content group, ability, rules context, window, phase, reminder
occurrence, Legends, Spearhead, General's Handbook 2026-27 (`Scourge of Aqshy`). "AoS 4" is the
2024 game edition and is unrelated to the application version in `package.json`.

## Brand Commitments

- **Name**: AoS Reminders. Authored by Davis E. Ford (`daviseford.com`), credited in the masthead.
- **Unofficial and fan-made.** The Games Workshop disclaimer appears on every page and must stay:
  the tool is in no way endorsed or sanctioned by Games Workshop, and takes no credit for Games
  Workshop content. The product must never adopt an official Games Workshop voice or identity.
- **"Powered by Wahapedia" attribution** is required for published features derived from the
  Wahapedia exports.
- **Voice**: plain, direct, second person. Controls are named as verbs and nouns (`Clear Army`,
  `Download PDF`, `Show Hidden`). No marketing cadence in the product surface.
- **Provenance is a product commitment, not a footnote.** Reminders carry their source and mark
  official records as such.
- **Community**: Discord, and GitHub Issues on `daviseford/aos-reminders` as the sole issue
  tracker.

## Evidence on Hand

- **The accepted corpus** `aos4-corpus-2026-12-07`: 29 decoded source factions (28 playable armies,
  Khazalite Holds with its battletome rules from the Wahapedia Khazalite Holds pages, plus the
  Endless Spells container), 1,381 warscrolls (7 of them profile-only: four White Dwarf Legends units and three new
  November 2026 Seraphon units, selectable with official points, no rules text), 1,062 battle
  profiles, 5,540 abilities, 2,377 weapons, 1,644 content groups, and 21,493 live source records. Checked in under
  `src/aos4/generated/corpus/`.
- **A beta certification** binding that corpus to a complete machine review — 90,328 results across
  45,164 source/generated pairs, zero live findings, zero `cannot-verify` outcomes. Verifiable
  offline via `yarn data:aos4:verify:beta`.
- **An official battle-profile ledger** dispositioning all 1,424 extracted Games Workshop facts; 37
  unit rows are reviewed profile-only gaps (`data/aos4/reviews/profile-only-deviations.json`).
- **A byte-pinned New Recruit import fixture corpus**
  (`src/tests/fixtures/aos4/import/new-recruit/`), captured from opted-in accounts and
  self-checking across all three formats.
- **A mobile and accessibility audit**, `docs/design/2026-07-30-mobile-accessibility-audit.md`
  (score 14/20), superseding the 2026-07-28 pass (11/20), which is retained as history. It closed
  17 of the prior 23 findings including the sole P0, and left two P1s. Re-measured against the
  compiled bundle on 2026-08-16, both have moved and neither is closed:
  - **Target sizes below the 24px WCAG 2.5.8 floor.** The 85 timing tags and the navbar are
    fixed — the tags carry a 24px `::after` hit box that leaves the 20px chip's density intact,
    and the navbar takes `.TapTarget`/`.TapTargetOverlay` to 44px. **The Edit/Play switch is
    still 20px tall** (`react-switch`, `height={20} width={80}`), which is the whole of what
    remains of this P1 — and it is the product's one mode control, on the one-handed screen.
  - **The initial chunk.** Now 0.99MB gzipped (`aos4-catalog-data`, 6.4MB raw), down from
    1.42MB. Two changes since the audit: the corpus finally ships as `JSON.parse` rather than a
    JavaScript object literal, which is what #1843 intended and did not get, and the source
    records — 53% of it, read only by the source menu on a reminder card — moved to a second
    chunk fetched the first time a player opens one. **It is still a static dependency of the
    lazily-loaded `Home` route**, so every player still waits for it before the reminders
    surface renders. That last part is what remains of this P1.

  Neither is a data or rules defect.

**Absences that future work must not fabricate**: there are no testimonials, no case studies, no
press, no usage or subscriber metrics, and no benchmark data. Nothing in this repository supports a
claim about how many people use the product or how well it performs against alternatives.

## Product Principles

1. **The table is the hard case.** Design and scope for a phone, one-handed, mid-turn, with an
   opponent waiting — before designing for the desktop builder. Anything that costs time or
   attention at the table is a real cost; anything that only reads well in a screenshot is not a
   real benefit.

2. **Continuity outranks improvement.** The live site is the baseline the community trusts. Fix
   defects, preserve the experience, and let the user ask for change rather than inferring it.
   When a correctness fix has a visible consequence, choose the variant that preserves current
   behavior, state the delta, and let the user accept it.

3. **Say only what is true, and show where it came from.** Every user-facing claim must match what
   the application ships today, and every rule must be traceable to an accepted source. Stale copy
   on a paid surface is a blocking defect. Never invent a fact to fill a gap — record the gap.

4. **Correctness flows through the pipeline, never around it.** Rules mistakes are fixed by
   acquiring, reviewing, and accepting a new candidate, not by patching generated data or
   hard-coding an exception in the interface.

5. **Reminders belong to the game's structure, not the product's.** Grouping, ordering, and naming
   follow Age of Sigmar's phases and timing windows, because that is the order the player meets
   them. The product does not impose an information architecture of its own.

## Accessibility & Inclusion

- **Target: WCAG 2.2 AA**, treated as a correctness requirement rather than an enhancement.
- **Target size (2.5.8) is a first-class concern.** The primary usage scene is a phone held in one
  hand while the other holds dice, so controls are sized by the finger, never by the icon.
- **Defects multiply.** The reminders screen repeats its controls dozens of times per army, so a
  single per-reminder interaction defect is dozens of failures for a keyboard or screen-reader
  user.
- **Prefer the native element** — a real `<button>`, `<fieldset>`/`<legend>`, `<main>` — over ARIA
  applied to a `div`. The native fix is usually the one that also renders identically, which is
  what the continuity constraint requires.
- **Motion is minimal by design** and should stay that way; the product has no motion-heavy
  surfaces to reduce.
