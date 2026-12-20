import { useEffect, useRef, useState } from 'react'
import { Reveal, LineReveal } from '../components/ui'
import { splitTitle, prefersReducedMotion } from '../lib/motion'
import { BAND_INK, RISK_SCENARIOS, type Band } from '../content'
import '../styles/features-page.css'

/**
 * The Mold Risk Index, given its own identity. A data-dense composition in the
 * existing palette: a gauge, the four inputs, and a switchable scenario so a
 * visitor can see how the score moves. Every number is labelled sample data.
 */
export default function RiskShowcase() {
  // RISK_SCENARIOS leads with the canonical SAMPLE room (38/100 Safe, Bedroom),
  // matching hero, ANALYZE dial and loop meta; other rooms are the next tabs.
  const [i, setI] = useState(0)
  const sc = RISK_SCENARIOS[i]
  const [shown, setShown] = useState(0)
  const raf = useRef(0)

  useEffect(() => {
    cancelAnimationFrame(raf.current)
    // Reduced motion: land on the final score instead of animating the dial.
    if (prefersReducedMotion()) { setShown(sc.index); return }
    const from = shown
    const start = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 700)
      setShown(from + (sc.index - from) * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [sc.index])

  const accent = BAND_INK[sc.band as Band]
  const R = 78, SWEEP = 250, C = 2 * Math.PI * R

  return (
    <section id="risk" className="section band-pale">
      <div className="shell">
        <div className="grid gap-9 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:items-center lg:gap-14">
          <div>
            <LineReveal
              lines={splitTitle('One number, built from four.')}
              className="max-w-[22ch] text-[clamp(1.55rem,3.2vw,2.9rem)] leading-[1.08] font-[650] text-deep"
            />
            <Reveal delay={70}>
              <p className="lede mt-3">
                The Mold Risk Index is not a humidity reading with a new name. It is scored from
                humidity, temperature, how long those conditions persist, and the margin to the
                dew point.
              </p>
            </Reveal>
            <Reveal delay={130}>
              <div className="mt-6 flex flex-wrap gap-1.5">
                {RISK_SCENARIOS.map((s, n) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => setI(n)}
                    aria-pressed={i === n}
                    className={`min-h-11 rounded-tight border px-3 py-1.5 text-[12.5px] transition-colors ${
                      i === n ? 'border-accent-ink bg-[#2563eb0f] font-[650] text-deep' : 'border-line text-ink-2 hover:border-line-hi'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </Reveal>
            <Reveal delay={190}>
              <p data-risk-note className="mt-5 max-w-[46ch] text-[13px] leading-relaxed text-ink-2">{sc.note}</p>
            </Reveal>
          </div>

          <Reveal delay={100}>
            <div className="rounded-shell border border-line bg-card p-6 shadow-e2">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <span className="text-[12px] font-[650] tracking-[0.12em] text-ink-2 uppercase">Mold Risk Index</span>
              </div>

              <div className="mt-4 grid items-center gap-4 min-[480px]:grid-cols-[auto_minmax(0,1fr)] min-[480px]:gap-6">
                {/* gauge */}
                {/* Fluid, not a fixed 168px. At 320px the card's p-6 + this 168px + gap-6
                    exceeded the viewport by 31px (measured, .findover2.mjs). A viewBox
                    with w-full/h-auto scales the same drawing; max-w keeps desktop
                    identical to the approved frame. */}
                <svg viewBox="0 0 168 168" aria-hidden="true" className="mx-auto h-auto w-full max-w-[168px] shrink-0 min-[480px]:mx-0">
                  <g transform="rotate(145 84 84)">
                    <circle cx={84} cy={84} r={R} fill="none" stroke="#d7e3f2" strokeWidth={9}
                      strokeDasharray={`${(SWEEP / 360) * C} ${C}`} />
                    <circle className="risk-ring" cx={84} cy={84} r={R} fill="none" stroke={accent} strokeWidth={9} strokeLinecap="round"
                      strokeDasharray={`${(SWEEP / 360) * C * (shown / 100)} ${C}`} />
                  </g>
                  <text className="risk-score" x={84} y={78} textAnchor="middle" fontSize={36} fontWeight={700} fill={accent}
                    fontFamily="Spline Sans Mono, monospace">{Math.round(shown)}</text>
                  <text x={84} y={92} textAnchor="middle" fontSize={12} fill="#5b7591">of 100</text>
                  <text x={84} y={102} textAnchor="middle" fontSize={12} fill="#5b7591"
                    letterSpacing="1.6">{sc.band.toUpperCase()}</text>

                </svg>

                {/* the four inputs */}
                <ul className="space-y-2.5">
                  {[
                    ['Humidity', sc.rh, 100, '% RH'],
                    ['Temperature', sc.temp, 40, '°C'],
                    ['Sustained exposure', sc.hours, 48, 'h'],
                    ['Dew-point margin', sc.dew, 6, '°C'],
                  ].map(([label, v, max, unit]) => {
                    const num = v as number
                    // A negative dew-point margin means surfaces are ALREADY below
                    // the dew point, i.e. condensation is forming - the worst state,
                    // not zero risk. The old expression divided straight through, so
                    // -0.4/6 produced a negative width and the bar painted full by
                    // accident, which happened to look right for the wrong reason.
                    // Now it is explicit, and the row says why.
                    const belowDew = label === 'Dew-point margin' && num < 0
                    const pct = belowDew ? 100 : Math.max(0, Math.min(100, (num / (max as number)) * 100))
                    return (
                      <li key={label as string}>
                        {/* The two-column grid starts at 480px (the side-by-side
                            track is width - 286: 104px at 390, 144px at 430,
                            194px at 480). The widest metric row needs 150px
                            ("Dew-point margin" + gap + "−0.4°C"): 390 split
                            "Temperature" mid-word; 420 and 430 (134/144)
                            wrapped a label and jumped the card 46/27px per
                            scenario tap. 480 leaves 44px headroom and a
                            constant card height. Below 480 the gauge centres
                            above the list. min-w-0 + anywhere stay as the
                            last-resort wrap. */}
                        <div className="flex min-w-0 items-baseline justify-between gap-2">
                          <span className="min-w-0 shrink text-[12px] text-ink-2 [overflow-wrap:anywhere]">{label}</span>
                          <span className={`measure shrink-0 text-[12px] font-[650] ${belowDew ? 'text-[#bf2d2a]' : 'text-deep'}`}>
                            {typeof v === 'number' ? String(v).replace('-', '−') : v}<span className="text-[12px] text-ink-2">{unit}</span>
                          </span>
                        </div>
                        <div className="mt-1 h-[3px] w-full overflow-hidden rounded-full bg-line">
                          <div className={`risk-bar h-full w-full origin-left rounded-full ${belowDew ? 'bg-[#bf2d2a]' : 'bg-accent-ink'}`}
                            style={{ transform: `scaleX(${pct / 100})` }} />
                        </div>
                        {belowDew && (
                          <p className="mt-1 text-[12px] leading-snug text-[#bf2d2a]">Below dew point, so it condenses</p>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                <span className="text-[12px] text-ink-2">{sc.room}</span>
                <span className="measure text-[12px] text-ink-2">{sc.hours}h sustained</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-ink-2">
                {['Safe', 'Watch', 'Act'].map((label) => (
                  <span key={label} className="flex items-center gap-1.5 whitespace-nowrap">
                    <span className="h-[3px] w-4 rounded-full" style={{ background: BAND_INK[label as Band] }} />
                    <span className={sc.band === label ? 'font-[650] text-deep' : undefined}>{label}</span>
                  </span>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
