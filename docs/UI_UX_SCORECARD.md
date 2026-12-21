# MoldGuard — UI/UX scorecard

Scored after cycle 2 on `refine/ui-ux-cycle`. A 10 means "no known material defect
within the tested scope", not "an agent likes its own work". Every score names its
evidence and what is still missing.

**Round-5 addendum (2026-12-20, commits `3cf8486`..`267fac8`, pushed and verified live):** the table below is the cycle-2 baseline. Updated with round-5 evidence: **Performance 7.5 -> 8** (the 370-449 ms cold long task was a sync WebGL context probe inside first render; moved to the idle mount callback, long task is 52-63 ms and the hero image is preloaded on `/` only; LCP 888-992 -> 776-792 ms at 1440 and 520-572 ms at 390 under headless SwiftShader; CLS 0; still missing: ~1 MB DeviceScene chunk, first-load bytes of condensation.webp + pod-meet.webp, physical-GPU LCP). **Responsive 8.5 -> 9** (mobile hero puts the product card in the first screen: frame top 811 -> 588 at 320x700 and 737 -> 562 at 390x844; caption no longer clipped on phones; specs single column until xl; Meet toolbar fits at 320; reduced-motion ticker is a focusable snap scroller; still: 320x568-class screens show no product above the fold). **Accessibility 9** (axe 0/10 re-run; caption now visible; reduced-motion strip is a labelled focusable region; still untested with a real screen reader). **Website functionality 9** (client 404 drops og:url and the FAQPage schema type; template metadata synced with prerender guards). Other rows unchanged; full detail and limits in `QA-LOG.md` Round 5.

**Round-6 addendum (2026-12-20, commit `0490f93`, pushed and verified live):** build hygiene only, no score change. Tailwind's automatic source scan was compiling words from `QA-LOG.md` / `docs/` into production CSS (`.snap-mandatory`); scanning is now scoped to `src/` + `index.html`, `@theme static` keeps `--color-surface` and `--shadow-e1/2/3` emitted, and `scripts/prerender.mjs` fails the build on either regression. CSS 89,464 -> 88,005 B; old-CSS vs new-CSS A/B at 1440 (home, features) 0 changed pixels; live CSS byte-identical to the local build. Details in `QA-LOG.md` Round 6.

| Category | Score | Evidence | Still missing |
|---|---|---|---|
| Overall art direction | 9 | Palette and band rhythm trace to the PDF (`DESIGN.md`); no invented one-off colours (band vocabulary is exactly white/pale/dark) | — |
| Typography | 8.5 | One display face, one body face, one mono for readouts; heading audit: 1 `h1` + no duplicate `h2` per route | Scale is still utility-class per section rather than a single token set |
| Section hierarchy / composition | 8.5 | Band map matches the PDF page order; the stranded half-row is closed (spanning row, continuous rules) | No progressive disclosure on `/features` |
| Backgrounds / contrast | 9 | Every band is a token; focus ring has a white halo for navy surfaces (cobalt alone is 1.78:1 there) | — |
| Spacing / alignment | 8.5 | Section rhythm 108px desktop / 64px mobile was measured, not guessed; card gutters now continuous | — |
| Component consistency | 8.5 | One gauge vocabulary (Safe/Watch/Act) across all three gauges; one reveal vocabulary | — |
| 3D appearance | 7.5 | Honest open-cutaway assembly; hero stage spread 60 → 176; shadow blob grounds it | White-on-pale is still the hardest case; striping on the ghosted front panel is design, not a bug |
| 3D functionality | 9 | Drag/zoom/reset/tour/exploded all exercised by the suite; per-viewer clone prevents the hero going blank when Meet mounts; WebGL/model failure degrades without killing the page | — |
| Website functionality | 9 | 202/202 interaction checks; no self-links left on `/features`; download claim now matches the absence of any package | Header CTA still links to `/download` while on `/download` (deliberate: it is the only nav CTA at phone width) |
| Responsive design | 8.5 | No horizontal overflow at 360/390/430/768/1024/1440/1920; how-it-works visuals now render at 390 with nothing cropped or overlapping | Mobile `/contact` puts contact details above the form (approved order) |
| Accessibility | 9 | axe: 0 violations across 5 routes × 2 viewports; skip link first; focus ring visible on pale and navy; form labels + `aria-invalid` + polite status wired | — |
| Performance | 7.5 | 3D lazy-mounts on intersection via `requestIdleCallback`; the device chunk is split (1.03 MB raw / 276 kB gzip) | The device scene chunk still warns above the 900 kB threshold |
| Code maintainability | 8.5 | Single content source (`content.ts`), single token file, viewer safeguards documented in place | 16 pre-existing oxlint warnings in the 3D code |

**Weighted read:** the site is in good shape where it was weakest (truthfulness of
claims, one consistent risk vocabulary, content that actually renders when scrolled
or printed). The remaining ceiling is the 3D presentation on a pale ground and the
device chunk size, not the layout or the copy.

## What was NOT verified

- Real-device GPU rendering. All captures use SwiftShader; the hero's contrast was
  measured on that path. A hardware GPU may render the PBR materials differently.
- Real screen readers. Accessibility is axe + semantic review, not NVDA/VoiceOver.
- Actual print output on paper. The print rule was verified through print-media
  rendering, not a physical printer.

## Honest summary of this round

Fixed and verified: 13 defects. Rejected after measurement: 7 claims that would have
caused regressions if "fixed" (including a hero 3D rewrite that was not needed, and a
striping change that measurement shows never existed).

The single most valuable outcome is not any one fix: it is that the capture harness
now fails loudly when content is invisible, and the reveal system no longer depends
on a scroll event that a saturated main thread can drop.

## Round-7 addendum (2026-12-20, commit `4ab25a1`, LIVE since ~20:48)

No score change: this round closed one concrete defect in one component on `/features`,
not the whole page set. The Mold Risk Index card now splits gauge/list at 480px instead
of 380px: measured list track is viewport − 286, the widest metric row needs 150px, so
420/430 (track 134/144) wrapped a label and shifted the card 46/27px per scenario tap,
while 480 (track 194) keeps every label one line with a constant 346px card height.
While stacked the gauge is centred above the list. The `risk-labels` gate now covers
320-1440, asserts one-line labels, gauge placement and card-height stability, and has a
negative test on record. Deployed as `index-a2pvXxLP.css` / `index-C0WQeJe6.js`; live
battery green (axe 0/10, ui_elevation `ISSUES: none`, qa 191/191, model/focus/flicker/
team_download/headings/carousel PASS) and vision clean on the live 390 shot versus the
before shot. Details in `QA-LOG.md` Round 7. Still open for round 8: the ~1 MB
`DeviceScene` chunk, below-fold image weight, the 12 tracked zero-importer
`scripts/.<probe>.mjs` files, the research-profile vision model (discontinued
`deepseek/deepseek-v4.1-flash-free`), a fresh tile capture from the current bundle,
production timing measurement, a real-GPU and screen-reader run, and the owner-gated
content list.

## Round-8 addendum (2026-12-20, commit `3aa5167`, LIVE from ~22:52)

No score change. A pasted Gemini audit was triaged against measurements; batch 1 closed
five concrete items and recorded the rest as either owner decisions or non-defects.
Closed: fit checklist split into labelled `Good fit` (3 checks) and `Not built for`
(2 X marks); duplicate `One-time payment. No subscription.` line removed from the price
card (one "no subscription" remains); phone hero CTAs now one width and one height
(276x56 at 320, 346x56 at 390; natural widths again from sm up) with a new `hero-mobile`
parity assertion; the Response step in the capabilities flow uses `Wind` instead of a
second sliders icon; the duplicated "Sensor pod" caption is gone and the loop return-row
icon is hidden below 640. Live verified: CSS byte-identical (sha256 `f8e9e55c…`),
normalized JS equal to local at 365,624 / 1,028,366 chars, live battery `live_exit=0`
(axe 0/10, ui_elevation `ISSUES: none`, qa 191/191, model 54.72%, focus 12/12, flicker 6,
team_download 32, headings clean, carousel PASS), live DOM probe `ISSUES: none`, vision
clean on live 390 fold and ownership. Measured and rejected as non-defects: sticky header
smear, FAQ-to-closing gap (standard 108px padding, section gap 0), /download 5x inclusion
copy (actual 2 exact), mockup clipped pill / orphan card, THREE.Clock (upstream
@react-three/fiber, no Clock in src). Not changed on purpose: hardware spec numbers, CTA
strategy, nav label, hero photo asset, contact details, copy tone, /features pills. Open
for batch 2: #meet 3D framing (canvas-only shot clipped top/bottom and left-biased by
~200px), visible pin numbers 01 to 12 and hover names, PhoneFrames tank label vs 24% fill
and missing chart Y-axis units, /download ticker controls, loop SENSE panel spacing at
1440 (457px from copy end to a 132px pod), delete 12 probe scripts, research-profile
vision model and fresh tile capture. Details in `QA-LOG.md` Round 8 batch 1.

## Round-8b / 8c addendum (2026-12-21, commits `6004158` + `7ee0957`, LIVE)

The teardown teaser (20 s, 1280x720, 1.6 MB) is now the default `#meet` showcase with the
interactive 3D viewer behind an `Explore interactive 3D` switch: on load, at 320, 390 and
1440, there is no canvas and zero `DeviceScene`/GLB requests until the tab is pressed, and
the WebGL chunk + GLB only mount after it (teaser_check PASS, local and live). The video is
muted, in-view autoplay only, never under reduced motion (`play()` calls 0), with 44x44
play/mute controls inside the frame at bottom-right. The switcher's two card columns now
share one height at 1024/1440/1920 (532/542/676 video; 785/762/762 3D). Same batch: nav
`Get the app` -> `Companion app`, scrolled header fully opaque white + shadow (no blur), a
`Hardware, stated plainly` specs block on /features carrying only documented facts plus an
explicit "not measured" note, relaxed copy tone, the app-mockup tank label and chart axis
fixes, and 12 probe scripts deleted (lint 18 -> 15 warnings). Measured and kept out of the
specs block: removal rate, room coverage, noise, running power (feasibility-study.md says
they have not been measured); sensor part numbers (study says SHT41/SGP40, teaser says
DHT11). Notes: the teaser bakes a `MoldGuard · avisala.exe` credit and a `by avisala.exe`
end-card line; its audio track was not transcribed. Both bundles live: CSS byte-identical to
local (`8066285b…` / `4c2320ae…`), normalized main diff equal, every gate script green on
the pre-deploy build. Details and open items in `QA-LOG.md` Rounds 8b and 8c.
