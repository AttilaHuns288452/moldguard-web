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

## Implementation round, 2026-11-29

The canonical React source has now received the CTA, app-access, one-room, readable-text, and unverified-feature alignment. The legacy static repo is being aligned in a separate pass and will be verified before either deployment is claimed live.

Acceptance gates:

- One quote-first CTA and one quote route.
- App access is secondary and honest: no store links until real listings exist.
- One-room consumer app story using one score format and plain labels.
- No public numeric threshold or unverified offline/weather promise.
- Dimensions match the supplied GLB measurement and remain qualified.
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

## Verified alignment round, 2026-11-29

- Canonical React source now uses one quote-first CTA, removes store-badge impersonation, presents the app as included with the hardware, raises customer-facing labels to a 12px floor, and removes unverified forecast/offline claims from visible copy.
- The legacy static site is receiving the same product-model alignment in its own repo.
- The exact current production deployment remains pinned below until the final push and deployment verification.

## Final local loop, 2026-11-29

- Five routes × five viewports: 25 fresh Playwright cases at 1440, 1024, 768, 390 and 360px.
- Zero horizontal overflow, zero broken images, zero request failures, zero page/console errors, and zero customer-facing text below 12px.
- All visible controls meet the 44px target after correcting the model toolbar and component-list controls; only the visually hidden skip link is below that size in the raw DOM scan.
- `npm run build`, `npm run lint`, `node scripts/axe.cjs`, `node scripts/model_check.mjs`, and `node scripts/check_flicker.mjs` pass on the final local tree. Lint remains warning-only on pre-existing style/effect items.
- The WebGL lifecycle fix replaces the per-hotspot Drei Html root with a deferred-cleanup overlay and cancels deferred Canvas mounting on route teardown. Fresh QA records zero R3F root-unmount errors.

Real GPU rendering, final product photography, final production dimensions, threshold approval, final app package/store links, and warranty/fulfilment terms require owner or hardware-team confirmation.
