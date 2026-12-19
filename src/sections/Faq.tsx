import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { FAQ } from '../content'
import { Reveal, LineReveal } from '../components/ui'
import { splitTitle } from '../lib/motion'

/**
 * Objection handling. The FAQ copy already existed in content.ts but was never
 * rendered, so the page shipped with no answers to the obvious buyer questions.
 * Answers stay inside what the deck establishes; unknowns say so.
 */
export default function Faq() {
  const [open, setOpen] = useState<number | null>(0)
  const items = FAQ.items

  return (
    <section id="faq" className="section band-pale">
      <div className="shell">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.62fr)_minmax(0,1fr)] lg:items-start lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <LineReveal
              lines={splitTitle(FAQ.title)}
              className="max-w-[24ch] text-[clamp(1.55rem,3.2vw,2.9rem)] leading-[1.1] font-[650] text-deep"
            />
            <Reveal delay={80}>
              <p className="mt-3 max-w-[40ch] text-[15px] leading-relaxed text-ink-2">
                The buying questions first: what changes in the room, what comes with the device, and what happens after you ask.
              </p>
            </Reveal>
          </div>

          <div>
            <ul className="border-t-2 border-deep">
              {items.map((item, i) => {
                const isOpen = open === i
                return (
                  <Reveal as="li" key={item.q} delay={Math.min(i, 6) * 40} className="border-b border-line">
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : i)}
                      aria-expanded={isOpen}
                      aria-controls={`faq-${i}`}
                      className="group flex w-full items-start justify-between gap-5 py-5 text-left"
                    >
                      <span className={`text-[15.5px] leading-snug transition-colors ${
                        isOpen ? 'font-[650] text-deep' : 'text-ink-2 group-hover:text-deep'
                      }`}>
                        {item.q}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`state mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border ${
                          isOpen
                            ? 'border-accent-ink bg-accent-ink text-white'
                            : 'border-[#b9cde4] text-ink-2 group-hover:border-ink-3 group-hover:text-ink'
                        }`}
                      >
                        {isOpen
                          ? <X className="size-4" strokeWidth={2} />
                          : <Plus className="size-4" strokeWidth={2} />}
                      </span>
                    </button>
                    <div
                      id={`faq-${i}`}
                      hidden={!isOpen}
                      className="faq-answer pb-6 pr-10 text-[14.5px] leading-relaxed text-ink-2"
                    >
                      <p className="max-w-[62ch]">{item.a}</p>
                    </div>
                  </Reveal>
                )
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
