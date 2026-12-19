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
- The React source had 16 FAQ items and rendered FAQ on home and contact.
- CTA wording varied between older feedback labels and the current primary action.
- Numeric threshold 70 appeared in the consumer UI and was not approved by the current product register.
- The supplied product brief confirms a built-in thermoelectric dehumidifier, one small enclosed room, PHP 9,994, no subscription, and feedback-first flow.

## Implementation round, 2026-11-29

The canonical React source has now received the CTA, app-access, one-room, readable-text, and unverified-feature alignment. The legacy static repo is being aligned in a separate pass and will be verified before either deployment is claimed live.

Acceptance gates:

- One feedback-first CTA and one contact route.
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

- Canonical React source now uses one feedback-first CTA, removes store-badge impersonation, presents the app as included with the hardware, raises customer-facing labels to a 12px floor, and removes unverified forecast/offline claims from visible copy.
- The legacy static site is receiving the same product-model alignment in its own repo.
- The exact current production deployment remains pinned below until the final push and deployment verification.

## Final local loop, 2026-11-29

- Five routes × five viewports: 25 fresh Playwright cases at 1440, 1024, 768, 390 and 360px.
- Zero horizontal overflow, zero broken images, zero request failures, zero page/console errors, and zero customer-facing text below 12px.
- All visible controls meet the 44px target after correcting the model toolbar and component-list controls; only the visually hidden skip link is below that size in the raw DOM scan.
- `npm run build`, `npm run lint`, `node scripts/axe.cjs`, `node scripts/model_check.mjs`, and `node scripts/check_flicker.mjs` pass on the final local tree. Lint remains warning-only on pre-existing style/effect items.
- The WebGL lifecycle fix replaces the per-hotspot Drei Html root with a deferred-cleanup overlay and cancels deferred Canvas mounting on route teardown. Fresh QA records zero R3F root-unmount errors.

Real GPU rendering, final product photography, final production dimensions, threshold approval, final app package/store links, and warranty/fulfilment terms require owner or hardware-team confirmation.


## UI/UX elevation round, 2026-12-19

Applied the Gemini Helium brief to the canonical React tree, committed as `42e1ef3` on `master`, pushed to `origin/master` (`7e77e7e..42e1ef3`, which triggered the Vercel deploy), and verified live on https://moldguard-web.vercel.app (served bundle `/assets/index-C4rx2Lcb.js` carries the new copy and the Google Form endpoint; all 5 routes return 200 with per-route titles). Pushing to `master` deployed production; the brief named the live site as the target.

Fixes:
- Landing hero / explorer: WebGL probe is synchronous and cached (`webglAvailable`), so the fallback image and copy are right on first paint; fallback hides the WebGL-only mode/zoom toolbar, uses a square stage, truthful copy ("MoldGuard product image · component list", "Pick a component from the list"), `pointer-events: none` on the still image, and uniform circular backdrops on the round controls. Tour covers all 12 documented parts (`TOUR = PARTS.map`) so "Step N of 12" matches "12 documented components"; keyboard ArrowLeft/Right, a progress bar and a labelled toolbar ("Model view") replace the lopsided bar. Hero rhythm tightened; hero frame capped by viewport height via `.hero-visual` (1280x720: CTAs bottom 507, frame bottom 611 of 720; 1440x900: 559/735); readout card sits inside that capped wrapper at `right: 0` (156px below 1352, 164px at >=1352) so it hugs the frame edge and clears the device.
- Phone previews: `.app-frame` scales with CSS `zoom` (0.94 desktop, 0.85 <=430px, 0.79 <=380px, 0.68 <=340px), so the card footprint equals the rendered screen at 375/390/1440 (zero in-frame clipping or blank tail); `FrameDetail` and `FrameControl` gained `<Nav active="Room" />` so all four screens share bottom chrome.
- /how-it-works: ANALYZE dial reads the canonical `SAMPLE` record (38/100 Safe, Bedroom, 55% RH, 2h, dew margin +4.1°C); score sits below the SVG so the needle cannot cross the digits; caption is two nowrap lines (no leading separator dot); dial labels use a plain flex row (absolute arc-centre labels collided as "WATCHACT" at 212px and were reverted); the approved PDF blue / light-blue / navy arcs stay unchanged; loop step meta derives from `SAMPLE`; step 03 is phrased as the conditional rule instead of implying the unit is running on a Safe reading; the outer rail card already carried `overflow-hidden` (verified computed `overflow: hidden`).
- /features: chart viewBox widened so `28d` has a clear right margin; fake `24 hours / 7 days / 30 days` tabs replaced by a static `Sample data` caption; the "The PDF sample" draft line is gone and the Closet note matches its own 79% RH; Safe/Watch/Act legend dots, ring and numeric emphasis use three distinct AA inks (`BAND_INK`: #177069 teal / #9c6200 amber / #bf2d2a red) and follow the active band (Act red, Watch amber, Safe teal); percentages render "79% RH" with no stray gap; "MoldGuard (ours)" and "illustrative web + mobile dashboard" replaced; "Living Room Pod" / "Master Bedroom · 30 days" became "Bedroom sensor" / "Bedroom · 30 days"; the fourth scenario is the canonical `SAMPLE` room (Bedroom) rather than a second room carrying the same numbers, and RiskShowcase opens on that Bedroom tab (38/100 Safe) so the hero, ANALYZE dial, loop meta and `/features` all open on the same `SAMPLE` reading.
- /download: the self-referential QR-card "Get the app" link is replaced by honest copy (app included with device, no public store listing yet, link to `/contact`); QR instruction reworded for viewers already on a phone.
- /contact: Name/Email/Message labels marked (required) to match Phone (optional); select right padding 40px via `select.input`; team cards are column flex cards with `mt-auto` so "View profile" shares one baseline per row (0 misaligned rows across 8 cards); closing primary scrolls/focuses the form (reduced-motion aware), secondary uses `navigate('download')`; `phoneHref` verified valid (`^\+639\d{9}$`) and left unchanged from HEAD.
- Global: FAQ rows each carry their own full-width bottom rule and matched Plus/X SVG icons; footer contact column no longer grid-stretches (`self-start content-start`), comma removed ("only what you send us to reply to you"); headings get `text-wrap: balance`, prose gets `pretty`; contractions normalised ("it is", "you are"); above-fold reveals snap visible on first paint via `useLayoutEffect` + a rendered `reveal-instant` class (removed after two frames, cancelled on unmount) so there is no opacity-0 flash.

Judgment calls / deviations:
- `SAMPLE` (38/100 Safe) is the single illustrative reading per DIRECTION.md; `/features` keeps its four sample scenarios (Bedroom = SAMPLE first/default, Closet 87 Act, Bathroom 58 Watch, Basement 93 Act), each internally consistent. The ANALYZE dial's zone arcs are the approved PDF art (blue / light-blue / navy) and are illustration placement, not a published numeric threshold; DIRECTION.md untouched. The `/features` legend dots, ring and number use BAND_INK (teal/amber/red) alongside always-written band labels; that is a deliberate small departure from DIRECTION's "never coloured lamps" sentence, and the two palettes (dial vs legend) are on purpose, flagged for owner sign-off.
- Hero depth is the existing crisp framed card; no glow/gradient (DIRECTION forbids them). Problem→Solution and the Ownership offer band were left on shared tokens: Ownership already carries the price, terms, "What the system consists of" checklist and fit checklist; no new trust line or social proof was invented, no sensor/power specs added. /features hero still uses `/condensation.webp` (no alternate non-square asset).

Verification: first the local production build of the pushed tree (`vite preview` on http://127.0.0.1:4173):
- `npx tsc -b` 0; `npm run lint` 0 errors (pre-existing warnings only); `npm run build` 0 incl. FAQ schema + prerender.
- `scripts/qa.mjs --full` 191/191; `axe.cjs` 0 violations across 10 route/viewport combos; `model_check` PASS; `check_flicker` PASS; `focus_check` PASS 12/12 parts; `carousel_check` PASS; `team_download_check` PASS 32 journeys; `desk_audit` clean.
- `scripts/ui_elevation_check.mjs` (kept as the regression check; `npm run qa:ui` — needs a preview server, e.g. `npm run preview -- --port 4173`, or pass a base URL): ISSUES none — horizontal overflow on 5 routes × 1440/1280/768/375, hero fold + readout values/flush edge, gauge needle/label collision/caption, chart tick clipping, default + per-tab ring inks (Safe #177069 / Watch #9c6200 / Act #bf2d2a) and legend distinctness, phone-frame footprints + exactly one nav per frame, contact labels/baselines/CTAs, FAQ dividers, footer rows, keyboard tour, forced no-WebGL fallback, mobile menu open/Escape/focus.
- Contact Google Form POST intercepted: name/email/phone/message entry ids present, success state shown.
- Above-fold reveal sweep: re-probed 0 stuck hidden fold blocks across 5 routes at 1440×900 and 375×812 (one 300 ms snapshot caught a staggered transition mid-flight).
- Live host https://moldguard-web.vercel.app: served bundle `/assets/index-C4rx2Lcb.js` contains the new copy and the Google Form `formResponse` endpoint; 5 routes 200 with their own titles; live `axe.cjs` 0 violations across 10 route/viewport combos; live `ui_elevation_check.mjs` `ISSUES: none` (round-2 bundle `/assets/index-B_pafb1L.js` supersedes that hash; markers, not hashes, are the durable check). `qa.mjs --full` and the model/focus/carousel/team/desk/flicker suites ran against the local build of the pushed tree, not against production.

Manual items still open: confirm "Mcraven Akira S. Fernandez" spelling (left unchanged); real store/APK link once a listing exists; `phoneHref` is the existing `+63 992 543 0608` derived from the displayed 0992 543 0608 (unchanged — confirm with owner); warranty/fulfilment terms confirmed before purchase; threshold approval; existing ~1 MB lazy chunk warning (`DeviceScene`); round-2 `PARTS_TRUST` lede / row 02 copy rewords are agent-authored, confirm wording; CSS `zoom`/`svh` are modern-baseline (Chromium exercised; no older-browser fallback); pushes to `master` already deployed production (42e1ef3, 1b09ef3, 790d9fe, c6a1337; cleanest undo is a Vercel instant rollback to the deployment before 42e1ef3, or a git history revert applied newest-first because round 2 edits lines round 1 introduced).

### Follow-up: second pasted review (2026-12-19, same session)

The pasted 07:21 review describes the pre-`42e1ef3` build. A string probe of the served bundle `/assets/index-C4rx2Lcb.js` returned 0 hits for every quoted old string (`Step 1 of 8`, `The PDF sample`, `71 %RH`, `built in house`, `Master Bedroom`, `Living Room Pod`, `MoldGuard (ours)`, `illustrative web`, `82% RH`) and hits for the replacement copy (`no public store listing yet`, `Interactive 3D is unavailable`, the Form `formResponse` endpoint); 5 routes returned 200 with their own titles; live `axe.cjs` 0 violations; live `ui_elevation_check.mjs` ISSUES none; live `model_check.mjs` PASS (55.14% ink). The reviewer's "Not verified" items were exercised in round 1: 375/390 mobile widths and menu open/Escape/focus, forced no-WebGL fallback, Google Form POST shape via intercepted request (no row sent to the live form), team-card baselines at 1440/768/390/375 (0 misaligned rows). Real-GPU WebGL was not tested; local and live model checks ran on headless SwiftShader.

Round-2 edits (follow-up commit; `src/content.ts` + this log):
- `PARTS_TRUST.lede` and row 02 body reworded to drop single-word last lines ("of each part.", "hardware-source detail."); a word-level sweep across 6 viewports x 5 routes then found 0 orphans outside table cells (7 hits, all inside narrow comparison-table cells).
- `COMPARISON` drawbacks restored to the PDF-verbatim string (`No monitoring, no data, no automation.`); the block comment no longer calls the whole table verbatim (the MoldGuard row was already adapted in round 1).
- `td, th` were tried in the `text-wrap: pretty` rule and reverted: the sweep still showed single-word last lines inside comparison-table cells (`needed.`, `automation.`, `emptying.` at 1280/1024/768/390/375), so the CSS bought nothing measurable. Table-cell orphans are accepted as narrow-column layout, not prose shaping.

Local gates on the follow-up tree: `tsc -b` 0, `npm run lint` 0 errors, `npm run build` 0, `qa.mjs --full` 191/191, `axe.cjs` 0/10, `ui_elevation_check.mjs` ISSUES none. Committed as `790d9fe` on `master` and pushed to `origin/master`; the deploy served `/assets/index-B_pafb1L.js` and the live probe passed: markers (`Expand a row for the plain-language spec of each part.`, `The exact sensor type is a hardware-source detail.`) present; superseded strings (`automation built in`, `sensor implementation`) and the old built-in drawback absent; `No monitoring, no data, no automation.` and the Form `formResponse` endpoint present; 5 routes 200 with their own titles; live `axe.cjs` 0 violations across 10 route/viewport combos; live `ui_elevation_check.mjs` `ISSUES: none`.
