import { useRef, useState, type KeyboardEvent } from 'react'
import { motion } from 'motion/react'
import V2PhonePreview, { type PhoneScreenId } from './V2PhonePreview'
import { PLACEMENT, SETUP } from '../content'
import { useReducedMotion } from '../lib/motion'
import type { V2LiveTelemetry, V2Theme } from './V2App'

type ScreenId = PhoneScreenId

type Props = {
  telemetry: V2LiveTelemetry
  theme: V2Theme
}

const EASE = [0.22, 1, 0.36, 1] as const

const SCREENS: {
  id: ScreenId
  code: string
  label: string
  headline: string
  summary: string
  points: string[]
}[] = [
  {
    id: 'home',
    code: '01',
    label: 'Home',
    headline: 'Room humidity and pod status on one screen.',
    summary:
      'See sample outdoor context beside your indoor RH, dew spread, Safe / Watch / Act risk band, and a direct power switch.',
    points: [
      'Indoor RH, dew spread, and Safe / Watch / Act risk band',
      'Direct pod power toggle on the room card',
      'Notification bell count synced to alert preferences',
    ],
  },
  {
    id: 'detail',
    code: '02',
    label: 'Pod',
    headline: 'Tank level, risk gauge, and slide power control.',
    summary:
      'Compare water level beside the illustrative 0 to 100 risk index, check Wi-Fi status, and slide or tap to toggle power.',
    points: [
      'Side-by-side Water Level and Mold Risk vertical gauges',
      'Simulated Wi-Fi status and quick jump to alert preferences',
      'Drag, tap, or keyboard-accessible power control',
    ],
  },
  {
    id: 'analytics',
    code: '03',
    label: 'Analytics',
    headline: '24-hour trends across risk, runtime, and water level.',
    summary:
      'Page across sample days and switch between Mold Risk, Dehumidifier, Water Tank, and Duty Cycle views.',
    points: [
      'Safe / Watch / Act Risk Grade bar',
      '4-hour risk index bars, peak reading, and dew spread',
      'Drying timeline, tank reset control, and standby duty state',
    ],
  },
  {
    id: 'alerts',
    code: '04',
    label: 'Alerts',
    headline: 'Configurable alert bands and room feed.',
    summary:
      'Toggle the buzzer and tank alert, choose Watch & Act or Act only, and review active notifications.',
    points: [
      'Pod Buzzer and Water Tank Full switches',
      'Risk Alert Band selector wired to the live feed',
      'Consistent off-state status when the pod is powered down',
    ],
  },
]

export default function AppShowcase({ telemetry, theme }: Props) {
  const reducedMotion = useReducedMotion()
  const [active, setActive] = useState<ScreenId>('home')
  const [photoBroken, setPhotoBroken] = useState(false)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const index = SCREENS.findIndex((s) => s.id === active)
  const current = SCREENS[index] ?? SCREENS[0]

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const isTwoCol = typeof window !== 'undefined' && window.innerWidth < 640
    if (
      e.key !== 'ArrowRight' &&
      e.key !== 'ArrowLeft' &&
      e.key !== 'Home' &&
      e.key !== 'End' &&
      !(isTwoCol && (e.key === 'ArrowDown' || e.key === 'ArrowUp'))
    ) {
      return
    }
    e.preventDefault()
    const step =
      e.key === 'ArrowDown' ? 2 : e.key === 'ArrowUp' ? -2 : e.key === 'ArrowRight' ? 1 : -1
    const next =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? SCREENS.length - 1
          : (index + step + SCREENS.length) % SCREENS.length
    setActive(SCREENS[next].id)
    tabRefs.current[next]?.focus()
  }

  const cleanPhotoCaption = PLACEMENT.photoCaption.replace(/\.\s*$/, '')

  return (
    <>
      {/* Editorial Magazine Spread: Companion App */}
      <section
        id="v2-app"
        className="v2-section bg-[var(--v2-bg-alt)] text-[var(--v2-ink)] transition-colors duration-200"
      >
        <div className="v2-shell">
          <div className="grid gap-7 lg:grid-cols-12 lg:items-center lg:gap-14">
            <div className="lg:col-span-6">
              <p className="font-mono text-[12px] font-medium tracking-[0.12em] text-[var(--v2-accent)] uppercase">
                04 · Companion App Included
              </p>
              <h2 className="v2-h2 mt-2 max-w-[16ch] text-[var(--v2-ink)]">
                The companion app, included with the pod.
              </h2>
              <p className="mt-3 max-w-[48ch] text-[15.5px] leading-[1.62] text-[var(--v2-ink-2)] lg:mt-4">
                Mirrors your Risk Lab inputs live. Tap directly inside the phone to switch screens, toggle power, browse analytics, or adjust alert bands.
              </p>

              {/* Hairline Screen Selector Tabs */}
              <div
                role="tablist"
                aria-label="Companion app screens"
                onKeyDown={onTabKey}
                className="mt-5 grid grid-cols-2 border-t border-b border-[var(--v2-line)] sm:flex sm:flex-wrap lg:mt-8"
              >
                {SCREENS.map((s, i) => {
                  const selected = s.id === active
                  return (
                    <button
                      key={s.id}
                      id={`v2-app-tab-${s.id}`}
                      ref={(el) => {
                        tabRefs.current[i] = el
                      }}
                      role="tab"
                      type="button"
                      aria-selected={selected}
                      aria-controls={`v2-app-panel-${s.id}`}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => setActive(s.id)}
                      className={`relative inline-flex min-h-[48px] items-center justify-center gap-2 px-3.5 py-2.5 text-[14px] font-medium whitespace-nowrap transition-colors sm:justify-start sm:px-4 ${
                        i < 2 ? 'border-b border-[var(--v2-line)] sm:border-b-0' : ''
                      } ${
                        i % 2 === 1 ? 'border-l border-[var(--v2-line)] sm:border-l-0' : ''
                      } ${
                        selected
                          ? 'bg-[var(--v2-card)] text-[var(--v2-ink)] sm:bg-transparent'
                          : 'text-[var(--v2-ink-2)] hover:bg-[var(--v2-card)]/50 hover:text-[var(--v2-ink)] sm:hover:bg-transparent'
                      }`}
                    >
                      <span className="v2-tabular font-mono text-[12px] text-[var(--v2-accent)]">
                        {s.code}
                      </span>
                      <span>{s.label}</span>
                      {selected && (
                        <motion.span
                          layoutId="v2-app-tab-rule"
                          transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                          className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[var(--v2-accent)]"
                        />
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Active Screen Editorial Panel */}
              {SCREENS.map((s) => {
                const isSelected = s.id === current.id
                return (
                  <div
                    key={s.id}
                    id={`v2-app-panel-${s.id}`}
                    role="tabpanel"
                    aria-labelledby={`v2-app-tab-${s.id}`}
                    hidden={!isSelected}
                    className="mt-4 lg:mt-7 lg:min-h-[180px]"
                  >
                    <h3 className="font-display text-[22px] leading-[1.2] font-[650] text-[var(--v2-ink)] sm:text-[24px]">
                      {s.headline}
                    </h3>
                    <p className="mt-2 max-w-[50ch] text-[15px] leading-[1.65] text-[var(--v2-ink-2)] lg:mt-2.5">
                      {s.summary}
                    </p>
                    <ul className="mt-3.5 divide-y divide-[var(--v2-line)] border-t border-[var(--v2-line)] lg:mt-5">
                      {s.points.map((pt, idx) => (
                        <li
                          key={pt}
                          className="flex items-baseline gap-3 py-2 text-[15px] leading-snug text-[var(--v2-ink-2)] lg:py-2.5"
                        >
                          <span className="font-mono text-[12px] text-[var(--v2-accent)] v2-tabular">
                            0{idx + 1}
                          </span>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </div>

            {/* Right 6 cols: Unobstructed Phone Hardware Pedestal (zero background glow) */}
            <div className="flex flex-col items-center justify-center lg:col-span-6">
              <div className="v2-phone-stage">
                <div className="v2-phone-screen">
                  <V2PhonePreview
                    screen={active}
                    onSelectScreen={setActive}
                    telemetry={telemetry}
                    theme={theme}
                  />
                </div>
              </div>
              <p className="v2-tabular mt-4 max-w-[42ch] text-center font-mono text-[12px] leading-relaxed text-[var(--v2-ink-3)]">
                Illustrative app preview · synced to Risk Lab ({telemetry.rh}% RH · {telemetry.tempC}°C · {telemetry.riskIndex}/100 {telemetry.riskBand})
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Reversed Photo-First Editorial Spread: Real-Room Placement & Unboxed Setup Steps */}
      <section
        id="v2-placement"
        className="v2-section bg-[var(--v2-bg)] text-[var(--v2-ink)] transition-colors duration-200"
      >
        <div className="v2-shell">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="grid gap-6 lg:grid-cols-12 lg:items-center lg:gap-14"
          >
            {/* Left 7 cols: Machined Architectural Room Plate */}
            <figure className="lg:col-span-7">
              <div className="v2-surface-card rounded-[18px] p-1.5 shadow-[var(--v2-elev-soft)] sm:p-2">
                <div className="overflow-hidden rounded-[12px] bg-[var(--v2-surface-strong)]">
                {photoBroken ? (
                  <div className="grid aspect-[3/2] w-full place-items-center bg-[var(--v2-surface-strong)] p-6 text-center text-[14px] font-medium text-[var(--v2-ink)]">
                    {cleanPhotoCaption}
                  </div>
                ) : (
                  <img
                    src={PLACEMENT.photo}
                    alt={PLACEMENT.photoAlt}
                    width={1100}
                    height={733}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    onError={() => setPhotoBroken(true)}
                    className="aspect-[3/2] w-full object-cover"
                  />
                )}
                </div>
              </div>
              <figcaption className="mt-3 font-mono text-[13px] leading-relaxed text-[var(--v2-ink-3)]">
                {cleanPhotoCaption} · {SETUP.caption}
              </figcaption>
            </figure>

            {/* Right 5 cols: Placement Narrative + Unboxed 3-Step Hairline Setup Ledger */}
            <div className="lg:col-span-5">
              <p className="font-mono text-[12px] font-medium tracking-[0.12em] text-[var(--v2-accent)] uppercase">
                05 · Room Placement & Setup
              </p>
              <h2 className="mt-2 font-display text-[clamp(1.75rem,2.8vw,2.5rem)] leading-[1.06] font-bold tracking-[-0.03em] text-[var(--v2-ink)]">
                {PLACEMENT.title}
              </h2>
              <p className="mt-3.5 text-[15.5px] leading-[1.64] text-[var(--v2-ink-2)]">
                {PLACEMENT.lede}
              </p>

              <ol className="mt-4 divide-y divide-[var(--v2-line)] border-t border-b border-[var(--v2-line)] lg:mt-5">
                {SETUP.steps.map((step) => (
                  <li key={step.n} className="grid grid-cols-[2.25rem_minmax(0,1fr)] items-start gap-3.5 py-3 lg:py-3.5">
                    <span className="v2-tabular mt-0.5 grid size-7 place-items-center rounded-[8px] border border-[var(--v2-line)] bg-[var(--v2-surface)] font-mono text-[12px] font-semibold text-[var(--v2-accent)]">
                      0{step.n}
                    </span>
                    <div>
                      <h3 className="text-[16px] font-semibold text-[var(--v2-ink)]">{step.title}</h3>
                      <p className="mt-1 text-[15px] leading-[1.58] text-[var(--v2-ink-2)]">
                        {step.body}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </motion.div>
        </div>
      </section>
    </>
  )
}
