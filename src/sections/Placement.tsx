import { ArrowRight } from 'lucide-react'
import { PLACEMENT } from '../content'
import { Reveal, LineReveal } from '../components/ui'
import { splitTitle } from '../lib/motion'

export default function Placement() {
  return (
    <section id="placement" className="section band-white">
      <div className="shell grid items-center gap-10 md:grid-cols-2 md:gap-11">
        <Reveal>
          <div>
            <LineReveal lines={splitTitle(PLACEMENT.title)} className="max-w-[24ch] text-[clamp(1.55rem,3.2vw,2.9rem)] leading-[1.1] font-[650] text-deep" />
            <p className="lede mt-4">{PLACEMENT.lede}</p>
            <a
              href={PLACEMENT.cta.href}
              className="mt-5 inline-flex items-center gap-2.5 rounded-btn border border-line-hi bg-card px-5 py-2.5 text-[15px] font-semibold text-ink transition-colors hover:border-ink-3"
            >
              {PLACEMENT.cta.label}
              <ArrowRight className="size-3.5" strokeWidth={2} />
            </a>
          </div>
        </Reveal>
        {/* The closed product image shows the physical device in a room; the open
            technical assembly remains in the explorer below. */}
        <Reveal delay={90}>
          <figure>
            <div className="aspect-[4/3] overflow-hidden rounded-soft border border-line bg-paper-deep">
              <img
                src={PLACEMENT.photo}
                alt={PLACEMENT.photoAlt}
                className="h-full w-full object-cover"
                width={1600}
                height={1200}
              />
            </div>
            {/* Caption below the photo: over the image it sat on wood and vents
                at 12px, unreadable at every viewport. */}
            <figcaption className="mt-3 text-[13px] leading-relaxed text-ink-2">
              {PLACEMENT.photoCaption}
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  )
}
