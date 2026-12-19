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
- Global: FAQ rows each carry their own full-width bottom rule and matched SVG icons (round 3 replaced the Plus/X swap with one Plus rotating 45deg on open); footer contact column no longer grid-stretches (`self-start content-start`), comma removed ("only what you send us to reply to you"); headings get `text-wrap: balance`, prose gets `pretty`; contractions normalised ("it is", "you are"); above-fold reveals snap visible on first paint via `useLayoutEffect` + a rendered `reveal-instant` class (removed after two frames, cancelled on unmount) so there is no opacity-0 flash.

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

Manual items still open: confirm "Mcraven Akira S. Fernandez" spelling (left unchanged); real store/APK link once a listing exists; `phoneHref` is the existing `+63 992 543 0608` derived from the displayed 0992 543 0608 (unchanged — confirm with owner); warranty/fulfilment terms confirmed before purchase; threshold approval; existing ~1 MB lazy chunk warning (`DeviceScene`); round-2 `PARTS_TRUST` lede / row 02 copy rewords are agent-authored, confirm wording; CSS `zoom`/`svh` are modern-baseline (Chromium exercised; no older-browser fallback); pushes to `master` already deployed production (42e1ef3, 1b09ef3, 790d9fe, c6a1337, 41df151, a95c6d7, plus doc-only follow-ups; cleanest undo is a Vercel instant rollback: for round 3 alone roll back to the deployment before `a95c6d7`; for the whole UI set roll back to before 42e1ef3. Git history reverts need newest-first order and must carry the round-3 surface too: public/fonts/*.woff2 + OFL texts, src/styles/fonts.css, the vercel.json headers block, index.html preload block, main.tsx import, tokens.css fallback faces, the data-scrolled/hero-ambient CSS rules). Round-3 sign-off items: hero radial wash, header glass, self-hosted fonts + headers block, `fitNo[1]` trailing period.

### Follow-up: second pasted review (2026-12-19, same session)

The pasted 07:21 review describes the pre-`42e1ef3` build. A string probe of the served bundle `/assets/index-C4rx2Lcb.js` returned 0 hits for every quoted old string (`Step 1 of 8`, `The PDF sample`, `71 %RH`, `built in house`, `Master Bedroom`, `Living Room Pod`, `MoldGuard (ours)`, `illustrative web`, `82% RH`) and hits for the replacement copy (`no public store listing yet`, `Interactive 3D is unavailable`, the Form `formResponse` endpoint); 5 routes returned 200 with their own titles; live `axe.cjs` 0 violations; live `ui_elevation_check.mjs` ISSUES none; live `model_check.mjs` PASS (55.14% ink). The reviewer's "Not verified" items were exercised in round 1: 375/390 mobile widths and menu open/Escape/focus, forced no-WebGL fallback, Google Form POST shape via intercepted request (no row sent to the live form), team-card baselines at 1440/768/390/375 (0 misaligned rows). Real-GPU WebGL was not tested; local and live model checks ran on headless SwiftShader.

Round-2 edits (follow-up commit; `src/content.ts` + this log):
- `PARTS_TRUST.lede` and row 02 body reworded to drop single-word last lines ("of each part.", "hardware-source detail."); a word-level sweep across 6 viewports x 5 routes then found 0 orphans outside table cells (7 hits, all inside narrow comparison-table cells).
- `COMPARISON` drawbacks restored to the PDF-verbatim string (`No monitoring, no data, no automation.`); the block comment no longer calls the whole table verbatim (the MoldGuard row was already adapted in round 1).
- `td, th` were tried in the `text-wrap: pretty` rule and reverted: the sweep still showed single-word last lines inside comparison-table cells (`needed.`, `automation.`, `emptying.` at 1280/1024/768/390/375), so the CSS bought nothing measurable. Table-cell orphans are accepted as narrow-column layout, not prose shaping.

Local gates on the follow-up tree: `tsc -b` 0, `npm run lint` 0 errors, `npm run build` 0, `qa.mjs --full` 191/191, `axe.cjs` 0/10, `ui_elevation_check.mjs` ISSUES none. Committed as `790d9fe` on `master` and pushed to `origin/master`; the deploy served `/assets/index-B_pafb1L.js` and the live probe passed: markers (`Expand a row for the plain-language spec of each part.`, `The exact sensor type is a hardware-source detail.`) present; superseded strings (`automation built in`, `sensor implementation`) and the old built-in drawback absent; `No monitoring, no data, no automation.` and the Form `formResponse` endpoint present; 5 routes 200 with their own titles; live `axe.cjs` 0 violations across 10 route/viewport combos; live `ui_elevation_check.mjs` `ISSUES: none`.

## Premium motion round, 2026-12-19

Brief: "Upgrade the MoldGuard website so it feels genuinely premium, tactile, and alive" (weighted easing, no above-the-fold flashes, GPU-only animation, reduced motion).

Outcome: no animation library was added (the unused `motion` package in `package.json` is still not imported anywhere). Every transition runs on the existing shared motion tokens in `src/styles/app.css`: `--ease-out cubic-bezier(.22,1,.36,1)`, `--ease-state cubic-bezier(.4,0,.2,1)`, `--dur-micro 180ms`, `--dur-reveal 460ms`, `--dur-media 700ms`, `--dur-panel 190ms`, `--dur-route 220ms`, `--dur-instrument 1100ms`, `--stagger 56ms`. No new tokens were needed. The global `prefers-reduced-motion` kill in `tokens.css` still covers every new animation/transition.

Changed:
- Header (`Header.tsx`, `app.css`): `data-scrolled` after 8px (rAF-coalesced, `useLayoutEffect` so a reload mid-page paints frosted on frame 0; `routechange`/`popstate` deferred to the next frame because the new route scrolls to top after the event). Frosted state = `rgba(255,255,255,.86)` + `backdrop-filter: blur(10px) saturate(1.35)` + hairline shadow; height and padding are unchanged (`--header-h` and anchor scroll-margin never shift). The mobile menu toggle sat flush beside the wordmark because the `ml-auto` CTA is `hidden lg:inline-flex`; `ml-auto` moved onto the toggle (`lg:hidden`, desktop untouched), guarded by `HEADER-ALIGN` at 375/768/1024/1440 (`gap: 0`).
- Hero (`Hero.tsx`, `app.css`): `.hero-ambient` static radial wash behind the frame (one compositor layer, pointer-events none, clipped by `#top` overflow-hidden); `.hero-readout .fx-tag::before` "Sample data" chip dot breathes on opacity only (4.8s); readout selector is now `.hero-readout`. Headline, CTA and image still render instantly (reveals untouched).
- Risk (`RiskShowcase.tsx`, `features-page.css`): ring stroke, score fill and meter fill tween on band change (`.risk-ring` `--dur-reveal`, `.risk-score`, `.risk-bar` `--dur-media`); meter fill moved from width to `scaleX` (origin-left). Score, ring and meter still jump to final values under reduced motion.
- Meet (`Meet.tsx`): tour progress bar `scaleX` (`transition-transform`), `active:scale-[.98]` on the three model-view controls (`transition`, so scale is in the property list).
- Components: FAQ single `Plus` rotating 45deg inside the active circle (no more Plus/X swap); Ownership offer card gains an inset top hairline highlight; `.btn-mag:active` is `translateY(1px) scale(.98)`; `.input:focus` adds a soft 3px accent halo and the input transition list uses tokens. `GetApp`'s dead legacy `motion-reduce:!animate-none` (v3 important-prefix syntax) is now `motion-reduce:animate-none`; the global reduce kill is the real gate (carousel check confirms).
- Fonts (root cause of the first CLS failure): self-hosted the six same-family Google woff2 files (latin + latin-ext; Vietnamese subsets dropped, there is no Vietnamese copy) under `public/fonts/` (196,284 bytes) plus three OFL texts; `src/styles/fonts.css` holds the 18 latin/latin-ext `@font-face` rules (imported after `tokens.css`/`app.css` in `main.tsx`); `index.html` drops the Google Fonts preconnect/preload/noscript block for five same-origin `<link rel="preload" as="font" crossorigin>` entries (Bricolage latin + latin-ext, Figtree latin + latin-ext, Spline latin; the latin-ext files cover `₱` U+20B1 in `U+20AD-20C4`); `vercel.json` adds cache headers for `/fonts/(.*\.woff2)`; URLs carry `?v=1` so a future file swap has a cache-bust path. `tokens.css` adds metric-matched `local()` fallback faces (`Bricolage Fallback`, `Figtree Fallback`, `Spline Fallback`) measured in Chromium at 100px against Liberation Sans (= Arial metrics on this host): Bricolage 650 sample 2405.47 vs 2468.16 -> size-adjust 97.46%, ascent/descent 95.42%/27.70%; 700 2422.48 -> 98.15%, 94.75%/27.51%; Figtree 400 2465.88 -> 99.91%, 95.09%/25.02%; Spline 450 2995.61 vs Liberation Mono 3000.49 -> 99.84%, 96.15%/24.04%. Caps sized in `ch` are unchanged (zero-advance ratios differ, Bricolage digits run wider), so a cold swap can still wrap copy before the face lands; the preloads normally land it before paint. Font stacks keep the brand family first and the fallback face second.

Judgment calls / deviations (owner sign-off):
- `.hero-ambient` is a radial gradient: a deliberate override of DIRECTION.md's no-gradients guardrail, requested by the motion brief. The Hero comment records it; revert = delete the one div plus the `.hero-ambient` rule.
- Header frost adds `backdrop-filter` (UI glass), another DIRECTION guardrail departure; restricted to the scrolled header, same palette. Revert = drop the `backdrop-filter` lines, tint and shadow stay.
- Font self-hosting (6 binaries + OFL texts) and the new `vercel.json` headers block are new deployment surface; the breathing dot sits on the Sample data chip (illustrative, not a reading).
- `content.ts` `fitNo[1]` gained a trailing period for consistency with the row above (one-char copy edit).

Deliberately skipped from the brief: hero entrance choreography (above-fold copy/CTA still paints immediately via `reveal-instant`, the accepted tradeoff for zero blank flash), explorer component-switch cross-fade/scale and a sliding active state in the part list (part state is asserted by `focus_check`/`ui_elevation_check`; only the tour progress bar gained a `scaleX` tween and the three mode controls `active:scale-[.98]`), Framer Motion (`layoutId` sliding pills for nav/tabs), cursor-reactive hero parallax, cursor-tracking sheen on the pricing card (inline inset highlight only), hero scroll-linked scale, springy center-phone depth on `/download` (continuous ticker kept), header padding/height tightening on scroll (would move `--header-h` and anchors), FAQ `grid-template-rows` height tween (answer keeps `hidden` + lift-in, which the QA/a11y scripts rely on), new route transitions (existing `--dur-route` fade kept). Add when a shared-element pill or parallax is explicitly wanted and can be measured against the flicker/CLS gates.

Verification on the final tree (`index-BB_jF1St.js` / `index-CggXEEpr.css`):
- `tsc -b` 0, `npm run lint` 0 errors, `npm run build` 0; dist CSS has 22 `@font-face`, six `/fonts/*.woff2?v=1` URLs, 0 `@import` leftovers, `.state`/`.shell` present; all 6 prerendered HTML files carry 5 `?v=1` preloads and 0 googleapis/gstatic strings.
- `ui_elevation_check.mjs` (local): `ISSUES: none`. New blocks: `HEADER` (frost on scroll, clears at top, clears after routechange), `MENU-SCROLLED` (frosted mobile menu fits the viewport), `HERO-MOTION` (ambient exists, radial, pointer-events none, dot `tag-breathe`, no overflow at 1440/375), `FAQ-ROTATE` (open 45deg, single svg, answer visible), `REDUCED` (ticker anim none, dot anim none, durations 1e-06s, risk jumps to 87/`#bf2d2a`, FAQ opens at 45deg), `CLS` (fresh context per route x viewport: 15/15 combos `0 0` at 1440/1280/375), `HEADER-ALIGN` (gap 0 at 375/768/1024/1440), `FONTS` (5 preloads, 0 third-party requests, Bricolage/Figtree/Spline loaded, latin-ext loaded for the peso price, `pesoFig` 1942.8 vs `pesoLib` 1945.7).
- CLS before the font fix: `0.0629` at 1440x900 and `0.116` at 375x812 on `/` (layout-shift probe showed shifts at 600-921ms; Google's `media="print" onload` CSS + font swap). After self-host, preloads and fallback faces: 0 across all 15 cold combos.
- `qa.mjs --full` 191/191; `axe.cjs` 0 violation types across 10 route-viewport combos; `model_check` PASS (meet ink 54.48%); `focus_check` PASS 12/12; `check_flicker` 6 frames; heading audit (copy pointed at 4173; source still hardcodes 5173) h1=1 and no duplicate h2 on all 5 routes.
- Also ran on the pre-`?v=1` build (`index-D0UgDu2N.js`; delta was only font URL query strings plus 1280 added to the CLS loop): `carousel_check` TICKER PASS (reduced motion off), `team_download_check` PASS 32 journeys, `desk_audit` clean, `interaction_audit` 7 advisory groups, `motion-pixels` PASS.
- Vision pass (screenshots in `.qa/final/r3-*.png`): hero ambient reads as a soft diffuse wash with no hard edge; scrolled header legible with a clean hairline shadow; FAQ open icon centred and crisp; offer-card highlight reads as an inset light edge. Vision's "mobile hamburger ~5-6px off" note is measurement noise: DOM nav padding 22/22 and button right 353 = contentRight.
- Stale out-of-scope scripts: `motion-check.cjs` fails on `dataflow-sequential` (the DataFlow component is unused) and `controls-tab-faq-header` (faq null) and then throws at line 195; it fails identically against the pre-round-3 production deploy, so pre-existing selector rot, not a regression, and it is not wired to npm. `heading-audit.mjs` hardcodes `127.0.0.1:5173`; run via a copy at 4173.
- Caveat: all motion/CLS/reduced-motion evidence is headless Chromium (SwiftShader), not a physical-GPU 60fps measurement; GPU-only is by property audit (transform/opacity/clip-path/stroke/fill/colour) plus the flicker metric.

Committed as `a95c6d7` on `master`, pushed to `origin/master`, and live-verified on the Vercel deploy: served `/assets/index-Dx105EK1.js` + `/assets/index-Bd12lGFH.css` (the local build hashes differ because the build environment differs; markers are the proof). Bundle + CSS: `site-header`, `hero-ambient`, `risk-bar`, `risk-ring`, `tag-breathe` and the three Fallback faces present; `fonts.googleapis`/`fonts.gstatic` 0 hits across HTML+JS+CSS; CSS has 22 `@font-face`, six `/fonts/*.woff2?v=1` URLs, 0 `@import` leftovers; `motion-reduce:animate-none` (one hit) is the intended Tailwind v4 utility in GetApp.tsx, not a leftover `!` prefix. Every route (/, /features, /how-it-works, /contact, /download, and 404) returned its own status/title with 5 `?v=1` font preloads and 0 Google font strings. `/fonts/bricolage-latin.woff2?v=1` and `figtree-latin-ext.woff2?v=1` answered 200 `content-type: font/woff2` with `cache-control: public, max-age=31536000, immutable`; `OFL-Figtree.txt` answered 200 `text/plain; charset=utf-8`, `cache-control: max-age=0, must-revalidate`. Live `axe.cjs` 0 violation types across 10 route/viewport combinations. Live `ui_elevation_check.mjs` `ISSUES: none`: CLS `0 0` on all 15 fresh-context route x viewport combos (1440/1280/375), `HEADER-ALIGN` gap 0 at 375/768/1024/1440, `FONTS` loaded all three families with latin-ext faces and 0 third-party requests, `REDUCED` durations 1e-06s with final risk values, header/menu/hero/FAQ checks all pass. The heavy suites (qa/focus/carousel/team/desk/model/flicker) ran against the local build of the pushed tree, not production.
