# AGENTS.md

This file applies to the entire repository.

AoS Reminders turns an Age of Sigmar fourth-edition army configuration into phase-ordered
reminders. The browser runtime runs on the canonical AoS 4 model under `src/aos4/`, backed by
checked-in artifacts generated from the accepted corpus (currently `aos4-corpus-2026-12-22`,
covering 28 playable armies plus the `Endless Spells` universal manifestations container, current
standard, General's Handbook 2026-27 `Scourge of Aqshy`, the 2025-26 `Scourge of Ghyran` past
season, Spearhead, Legends overlay, and historical contexts).

Do not confuse version numbers: `package.json` holds the app version (`6.0.1`), "AoS 4" is the
2024 Games Workshop game edition, and army-document/catalog schema versions are independent
internal contracts.

## Key reference docs

- [CONCEPTS.md](./CONCEPTS.md): shared domain vocabulary and faction / Army of Renown / battle-formation hierarchy
- [DESIGN.md](./DESIGN.md) and [PRODUCT.md](./PRODUCT.md): design system ("The Parity Pin Rule") and product scope
- [docs/data/aos4-architecture.md](./docs/data/aos4-architecture.md): source-of-truth policy, Wahapedia/GW/import contracts, domain invariants, and acquisition/generation pipeline
- [docs/data/aos4-maintenance.md](./docs/data/aos4-maintenance.md): accepted snapshot manifest, counts, and corpus revision history
- [docs/data/aos4-accuracy-review.md](./docs/data/aos4-accuracy-review.md): fail-closed machine review and beta certification gate
- [docs/data/aos4-rules-radar-alarm.md](./docs/data/aos4-rules-radar-alarm.md): handling Rules Radar alarms
- [docs/data/aos4-past-season-2025-26.md](./docs/data/aos4-past-season-2025-26.md): past-season context rules
- [docs/auth.md](./docs/auth.md): Auth0 custom domain, callbacks, social providers, and read-only probe
- [docs/printing.md](./docs/printing.md): print and PDF export path (`src/aos4/print/`)
- [docs/pwa.md](./docs/pwa.md): service worker, install, and offline behavior (`vite-plugin-pwa`)
- [docs/deployment.md](./docs/deployment.md): S3/CloudFront header contract, asset retention, and rollback
- [docs/payments-local-testing.md](./docs/payments-local-testing.md): testing checkout locally against a non-production subscription API
- `docs/solutions/`: documented past bug fixes, architecture patterns, and workflow learnings (YAML frontmatter: `module`, `tags`, `problem_type`)

## Non-negotiable constraints

- **Domain boundary**: `src/aos4/` may depend only on its own modules, Node built-ins, and
  third-party packages; application code depends inward on `src/aos4/`. Enforced by
  `src/tests/aos4/architectureBoundaries.test.ts`.
- **No React-side scraping or runtime source fetches**: keep source acquisition and reconciliation
  out of React components. The browser loads checked-in generated artifacts only.
- **Stable identity**: treat names as display text, never durable identity.
- **Never hand-edit generated products**: never edit `data/aos4/catalog/catalog.json`,
  `data/aos4/catalog/official-battle-profiles.json`, `data/aos4/identities/corpus.json`, or
  `src/aos4/generated/corpus/*.json` directly; always run the candidate-review-accept-generate
  workflow.
- **Fail-closed data gate**: `data/aos4/certifications/beta.json` binds the accepted corpus to
  complete machine evidence. Never accept a snapshot merely because downloads decoded; run
  `yarn data:aos4:verify:beta` and keep dependency churn separate from rules/data corrections.
- **Source precedence**: Games Workshop official publications > Wahapedia AoS 4 exports/pages.
  BSData adapters remain dormant after the 2026-11-12 DMCA takedown. No secondary or community
  source may silently override official material. See `docs/data/aos4-architecture.md`.
- **Private repo separation**: subscription, billing, payment-provider, and companion API work
  (`aos-reminders-subscription-api`, `aos-reminders-rest-api`) belongs to those private
  repositories and their own issue trackers. Do not open public issues, add public notes, or
  record billing/authorization detail in this repository.

## Product and interface continuity

The live site at `https://aosreminders.com/` is the visual and interaction baseline. Data,
dependency, and framework work does not authorize a redesign.

- Preserve the dark-blue masthead, typography, spacing, edit/play control, faction selector, teal
  selection cards, reminder cards, notes, hide/show behavior, responsive layout, print behavior,
  footer, and account-facing shell (`Subscribe`, `FAQ`, `Log in`, Auth0 hosted login, `Profile`,
  `Log out`, subscription status/cancellation, subscriber theme).
- Treat any unrequested UI change as a defect. Accessibility or correctness fixes should render
  identically where possible; if a fix has a visible delta, state it explicitly for approval.
  Data-driven exceptions (phases, content groups, selections, reminder text) must reuse the
  existing visual primitives via view-model adapters.
- Compare UI changes against the live site at desktop and mobile widths before accepting them.
- `src/css/theme.scss` pins the Bootstrap 4.6 defaults the interface was built against (see
  `DESIGN.md`, "The Parity Pin Rule").
- Do not add `React.StrictMode`: the app has never used it and adding it double-invokes effects.
- `src/bootstrap/router.tsx` holds the `createBrowserRouter` singleton used by the Auth0 redirect
  callback and analytics page-view tracking.

## Branching, PRs, and issue tracking

- `master` is the default branch and normal PR target. **A push to `master` triggers production
  deployment** — merging PRs, pushing `master`, deploying, or changing production services
  requires explicit user authorization.
- All issue tracking lives in GitHub Issues on `daviseford/aos-reminders` ("ticket" and "issue"
  always mean a GitHub issue here, never Linear or Jira). Open issues with `gh issue create` and
  reference `#<number>` in commits and PRs.
- For data or structural PRs, state what cohort/contract changed, sources and effective dates,
  conflict/diagnostic dispositions, whether generated files changed and from which accepted
  inputs, verification commands passed, known coverage gaps, and whether production config or
  companion-service coordination is needed.

## Development conventions

- Use Node `v22.23.2` (`.nvmrc`) and Yarn Classic with `yarn.lock` (`yarn install --frozen-lockfile`).
- TypeScript is `strict: true` with `noImplicitAny: false` still remaining to be tightened.
- Prettier: 2 spaces, no semicolons, single quotes, 110 columns, ES5 trailing commas.
- Prefer `satisfies` for static dictionaries.
- Keep network logic, Node-only modules, and raw source bytes out of the browser bundle. Never
  edit `build/` or `dist/`.
- **Clean-install gotcha**: switching across the React 17 / Bootstrap 4 boundary can leave a
  stale nested `@types/react` causing spurious `TS2786` JSX errors. Reinstall cleanly before
  trusting baseline type errors; see
  [docs/solutions/workflow-learnings/stale-nested-types-react-after-package-track.md](./docs/solutions/workflow-learnings/stale-nested-types-react-after-package-track.md).

## Verification

Build before test: `src/tests/pwaBuild.test.ts` asserts against the generated service worker and
manifest in `dist/` (matching `yarn prepush` and CI).

```powershell
yarn lint
yarn tsc --noEmit
yarn build
yarn test --run
```

Targeted and data-gate checks:

```powershell
yarn vitest run src/tests/aos4/architectureBoundaries.test.ts
yarn vitest run src/tests/aos4/representativeSlice.test.ts
yarn vitest run src/tests/aos4/importNewRecruitCorpus.test.ts
yarn data:aos4:generate:candidate
yarn data:aos4:verify:beta
```

Always run `yarn data:aos4:verify:beta` for the accepted revision. Unit tests must use small
checked-in fixtures and never depend on live network availability; after touching acquisition or
generation, replay an accepted manifest offline and verify deterministic output.
