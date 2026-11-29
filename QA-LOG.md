# MoldGuard QA log

## Baseline, 2026-11-29

- Canonical repo: `/home/attila/Documents/Projects/moldguard-web`, branch `master`.
- Live target: `https://moldguard-web.vercel.app/`.
- Legacy static repo: `/home/attila/Documents/Projects/moldguard-promo-site`, GitHub Pages only. It is not the canonical deployment.
- Existing baseline evidence: `docs/UI_UX_SCORECARD.md`, `docs/UI_UX_ITERATION_LOG.md`, `scripts/qa.mjs`, `scripts/axe.cjs`, `scripts/model_check.mjs`, `scripts/check_flicker.mjs`.

## Confirmed audit findings

- The React repo is the source of the live Vercel site. The GitHub Pages site is stale and still exposes old CTA and product claims.
- Current local React source still had inconsistent 28 × 28 × 40 cm versus measured GLB 318 × 255 × 159 mm.
- The app mock screens still showed two pods, Add New Pod, Home Average, 42%, HiveMQ, TLS, SSR, VL53L0X, and firmware labels despite a one-room base offer.
- The React source had 16 FAQ items and rendered FAQ on home, how-it-works, and contact.
- CTA wording varied between Ask about MoldGuard, Ask us anything, and request a quote.
- Numeric threshold 70 appeared in the consumer UI and was not approved by the current product register.
- The supplied product brief confirms a built-in thermoelectric dehumidifier, one small enclosed room, PHP 9,994, no subscription, and quote-first flow.

## Implementation round

The canonical React worker is applying the confirmed consistency pass only. The static legacy repo remains untouched in this round because the supplied target brief says not to edit it.

Acceptance gates:

- One CTA label and one quote-first route.
- One-room consumer app story using one score format and plain labels.
- One FAQ route with roughly eight distinct questions.
- No public numeric threshold.
- Dimensions either match the measured GLB or are labelled as source-model measurement.
- Existing 3D source and flicker fix remain intact.

## Verification contract

Run on the exact final tree:

- `npm run build`
- `npm run lint` with no new errors
- `node scripts/model_check.mjs` against a local dev server
- `node scripts/check_flicker.mjs` with the 3D stage visible
- `node scripts/qa.mjs`
- `node scripts/axe.cjs`
- Playwright route/viewport screenshots and content consistency scans
- No real form submission. Google Forms is verified by intercepted payload only.

## Remaining caps

Real GPU rendering, final product photography, final production dimensions, threshold approval, final app package/store links, and warranty/fulfilment terms require owner or hardware-team confirmation.
