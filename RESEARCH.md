# MoldGuard canonical-site research

Research date: 2026-11-29. Target: `moldguard-web` and `https://moldguard-web.vercel.app/`. The older GitHub Pages static site is a legacy surface and is not the source of truth.

## Top findings and decisions

1. **Outcome first, mechanism second.** Airthings, Awair, ecobee, Nest, Molekule, Oura and Aqara all make the outcome legible before exposing implementation details. MoldGuard should lead with control of one damp room, then explain sensing, scoring and automatic response.
2. **A score must drive an action.** Keep one illustrative `38/100` reading and the Safe / Watch / Act vocabulary. Do not publish a numeric threshold until the team approves it.
3. **Pre-launch trust comes from transparency.** Specs, compatibility, setup, limitations, support, service terms, and clearly labelled demo data are stronger than invented testimonials or performance numbers.
4. **The canonical product model is one small enclosed room and a built-in thermoelectric dehumidifier.** Consumer copy and mocks must not imply external-dehumidifier ownership, multi-room support, or multiple pods in the base offer.
5. **The conversion action is a feedback conversation.** Use `Tell us what you think` consistently. The companion app is included with the hardware and should be shown as part of the finished product experience.
6. **Philippine context supports moisture relevance, not an algorithm threshold.** PAGASA reports high Philippine relative humidity by climate region and season. CDC/EPA moisture guidance is general maintenance guidance, not MoldGuard validation.
7. **Google Forms is appropriate for the static contact transport.** A no-cors browser POST has an opaque response, so the UI must say the request was sent by the browser, not claim confirmed receipt.
8. **WCAG 2.2 AA is the floor.** Normal text needs 4.5:1 contrast, focus must remain visible, reflow must work at narrow widths, and important controls target 44px for usability.
9. **Performance needs a real browser measurement.** Good Core Web Vitals targets are LCP <=2.5s, INP <=200ms, CLS <=0.1 at the 75th percentile. The WebGL chunk must remain lazy and have a static fallback.
10. **Distinctiveness should come from the real open technical assembly and the Mold Risk Index motif.** Do not add gradients, fake telemetry, developer jargon, or generic icon-card grids.

## Deliberately not copied

- No red/yellow/green risk-lamp system or unvalidated thresholds.
- No clinical, energy-savings, accuracy, uptime, coverage, or customer-count claims.
- No third-party ecosystem compatibility unless implemented and sourced.
- No fake reviews, certifications, logos, or store listings.
- No developer dashboard labels in consumer app mockups.

## Owner-held decisions

- Final production dimensions versus the measured GLB source dimensions.
- Whether the current internal threshold of 70 may ever be public.
- Final warranty, delivery, service and payment terms.
- Real app experience: included with the device and shown on `/download`; no separate app-access request is part of the funnel.
- Final product photography remains owner-held.
