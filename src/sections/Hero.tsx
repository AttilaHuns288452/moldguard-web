import { ArrowRight } from 'lucide-react'
import { HERO, OFFER, SAMPLE } from '../content'
import { LineReveal, MagButton } from '../components/ui'

/**
 * Hero: the product photo (`pod-hero.webp`) with the risk readout card overlaid.
 * The live 3D viewer lives in the Meet explorer further down the page, not here.
 *
 * Sales layout: the price sits next to the CTA, and the three bullets under it
 * are the customer's outcome, not a spec list. Everything routes to /contact —
 * there is no checkout on this site. On phones the copy wrapper unwraps so the
 * product visual lands between the CTAs and the supporting specs, inside the
 * first screen.
 *
 * Background is the PDF's flat #f7fbff hero band (sampled 105..750pt of page 1).
 * The single static .hero-ambient radial wash behind the frame is a deliberate
 * motion-brief override of DIRECTION's no-gradient guardrail (see QA-LOG).
 */
export default function Hero() {
  return (
    <section id="top" className="relative overflow-hidden bg-[#f7fbff]">
      {/* Balanced columns: 0.95fr / 1fr with a 6% gutter. The old 19% gutter at
          1352px+ pushed the copy into a narrow ribbon and split the headline onto
          four lines; the pitch now has room to read as a paragraph. */}
      <div className="shell relative flex flex-col gap-5 pt-6 pb-8 lg:grid lg:items-center lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)] lg:gap-[6%] lg:pt-10 lg:pb-8 min-[1352px]:pt-[64px] min-[1352px]:pb-8">
        {/* Desktop: one copy column (headline, lede, price, CTAs, specs, note,
            link) centred against the visual. Phones: the wrapper unwraps
            (display: contents) so the two halves order around the product -
            headline/price/CTAs, then the visual, then specs/note/link - which
            puts the product itself inside the first screen. */}
        <div className="contents lg:relative lg:z-10 lg:block">
        <div className="relative z-10 order-1">
          {HERO.cat && <p className="mb-4 text-[13px] text-ink-3">{HERO.cat}</p>}
          <LineReveal
            as="h1"
            className="max-w-[20ch] text-[clamp(2.4rem,4.2vw,3.85rem)] leading-[1.03] font-bold tracking-[-0.032em] text-deep"
            lines={HERO.titleLines}
          />
          <p className="lede mt-4 max-w-[36ch]">{HERO.lede}</p>

          {/* price + CTA together: the number a buyer asks for, beside the action */}
          <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-4 sm:mt-6">
            <div>
              <p className="text-[1.9rem] leading-none font-semibold tabular-nums text-deep">{OFFER.price}</p>
              <p className="mt-1 text-[13px] text-ink-2">one-time, nothing renews</p>
            </div>
            {/* On phones both CTAs fill the column at one width so the stack reads
                as a pair; sm+ returns to natural widths side by side. min-h keeps
                the solid (no border) and ghost (1px border) buttons the same height. */}
            <div className="grid w-full gap-3 sm:flex sm:w-auto sm:flex-wrap">
              <MagButton href={HERO.primary.href} className="min-h-[56px] w-full justify-center sm:w-auto sm:justify-start" icon={<ArrowRight className="size-3.5" strokeWidth={2} />}>
                {HERO.primary.label}
              </MagButton>
              <MagButton href={HERO.secondary.href} variant="ghost" className="min-h-[56px] w-full justify-center sm:w-auto sm:justify-start" icon={<ArrowRight className="size-3.5" strokeWidth={2} />}>
                {HERO.secondary.label}
              </MagButton>
            </div>
          </div>
        </div>

        {/* First qualifying questions a buyer asks, answered where the price is.
            Below lg this sits after the visual. */}
        <div className="relative z-10 order-3">
          <ul className="grid gap-1.5 text-[13px] text-ink-2 xl:flex xl:flex-wrap xl:gap-x-5 xl:gap-y-1.5 lg:mt-4">
            {OFFER.specs.map((sp) => (
              <li key={sp} className="flex items-center gap-1.5">
                <span className="size-1 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                {sp}
              </li>
            ))}
          </ul>

          {/* One buyer proof line. Specs and fit questions continue below the product stage. */}
          <p className="mt-4 max-w-[52ch] border-l-2 border-accent pl-3 text-[13px] leading-relaxed text-ink-2">
            {HERO.compare}
          </p>

          {/* the hero is tall enough that the fold can read as the end of the page;
              one quiet cue down to the next section fixes that */}
          <a
            href="#problem"
            className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-[13px] text-ink-3 transition-colors hover:text-ink"
          >
            See why the room needs more than a meter
            <span aria-hidden="true">&darr;</span>
          </a>
        </div>
        </div>

        {/* the artboard's hero visual: bento-style product card + readout overlay.
            The wrapper carries the frame's capped width so the overlay's -right-4
            overlap is measured from the photo edge, not the wider grid column. */}
        <div className="hero-visual order-2 lg:order-none">
          {/* Static low-alpha radial wash behind the frame (GPU layer, no motion). */}
          <div aria-hidden="true" className="hero-ambient" />
          <div
            className="hero-frame relative overflow-hidden rounded-shell border border-line bg-white p-2 shadow-e2"
            // Square, per the PDF frame, capped by width on wide viewports and by
            // viewport height on short laptops (see .hero-visual in app.css).
            style={{ aspectRatio: '1 / 1.01' }}
          >
            {/* Stage tone sampled from the artboard's hero product card: the device
                sits on a WARM, LIGHT surface (beige/cream studio), not a cool blue
                field. That contrast direction is what makes a white product read as
                a product: warm light ground, cool white object. */}
            <img
              src="/pod-hero.webp"
              alt="MoldGuard unit on a wooden shelf in a softly lit room"
              className="h-full w-full object-cover"
              width={1024}
              height={1024}
              fetchPriority="high"
              decoding="async"
            />
          </div>

          {/* Caption sits outside the clipped frame on phones (it was 100% cut
              off below sm) and overlays the frame edge from sm up. */}
          <p className="hero-caption mt-2 px-1 text-center text-[12px] leading-snug text-ink-3 sm:pointer-events-none sm:absolute sm:bottom-4 sm:left-4 sm:right-[188px] sm:mt-0 sm:rounded-tight sm:bg-card sm:px-3 sm:py-2 sm:text-ink sm:backdrop-blur-sm">
            Closed device · built for one small room
          </p>

          {/* app card: navy panel, exactly the artboard's readout. Right edge
              sits flush with the frame's outer edge (sm:right-0), covering the
              frame padding the way the PDF overlay does, never past the frame. */}
          <div className="hero-readout mt-3 rounded-soft border border-[#2b5c8f]/70 bg-deep/95 p-3 shadow-e3 backdrop-blur-sm sm:absolute sm:right-0 sm:bottom-3 sm:mt-0 sm:w-[156px] sm:rounded-shell sm:p-3 min-[1352px]:w-[164px]">
            <p className="fx-tag w-fit border-[#eaf2fc44] bg-[#eaf2fc12] text-on-dark-2">Sample data</p>
            <p className="mt-2.5 text-[12px] tracking-[0.08em] text-on-dark-2 uppercase">Mold Risk Index</p>
            <p className="measure mt-0.5 text-[30px] leading-none font-semibold text-white">
              {SAMPLE.index}<span className="text-[13px] text-on-dark-2">/100</span>
            </p>
            <p className="mt-1 flex items-center justify-between gap-2 whitespace-nowrap text-[12px] text-on-dark-2">
              <span>Conditions steady</span>
            </p>
            {/* ONE room: one device is scoped to one small room. The band names are
                the site's one vocabulary (Safe / Watch / Act). */}
            <ul className="mt-3 divide-y divide-[#eaf2fc24] border-t border-[#eaf2fc24]">
              {[[SAMPLE.room, SAMPLE.band], ['Dehumidifier', 'Standby']].map(([n, st]) => (
                <li key={n} className="flex items-center justify-between gap-2 py-2">
                  <span className="text-[12px] text-on-dark-2">{n}</span>
                  <span className="text-[12px] font-[650] text-on-dark">{st}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
