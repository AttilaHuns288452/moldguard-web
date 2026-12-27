import { useRef, useState, type KeyboardEvent } from 'react'
import { motion } from 'motion/react'
import V2PhonePreview, { type PhoneScreenId } from './V2PhonePreview'
import { PLACEMENT, SETUP } from '../content'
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
      'See sample outdoor context beside your indoor RH, dew spread, risk band, and a direct power switch.',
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
      'Compare water level beside the 0 to 100 risk index, check Wi-Fi status, and slide or tap to toggle power.',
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
      'Page across sample days and switch between Mold Risk, Dehumidifier, Water Tank, and Power Saved.',
    points: [
      'Proportional Safe / Watch / Act Risk Grade bar',
      '4-hour risk index bars, peak reading, and dew spread',
      'Drying timeline, tank reset control, and duty cycle state',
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
  const [active, setActive] = useState<ScreenId>('home')
  const [photoBroken, setPhotoBroken] = useState(false)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const index = SCREENS.findIndex((s) => s.id === active)
  const current = SCREENS[index] ?? SCREENS[0]

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') {
      return
    }
    e.preventDefault()
    const next =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? SCREENS.length - 1
          : (index + (e.key === 'ArrowRight' ? 1 : -1) + SCREENS.length) % SCREENS.length
    setActive(SCREENS[next].id)
    tabRefs.current[next]?.focus()
  }

  const cleanPhotoCaption = PLACEMENT.photoCaption.replace(/\.\s*$/, '')

  return (
    <>
      <section
        id="v2-app"
        className="v2-section bg-[var(--v2-bg-alt)] text-[var(--v2-ink)] transition-colors duration-200"
      >
      <div className="v2-shell">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-center lg:gap-16">
          <div>
            <div>
              <h2 className="v2-h2 max-w-[540px] text-[var(--v2-ink)]">
                The companion app, included with the pod.
              </h2>
              <p className="mt-4 max-w-[48ch] text-[15.5px] leading-[1.6] text-[var(--v2-ink-2)]">
                Synced directly to your Risk Lab controls above. Tap inside the phone to switch screens, toggle power, page through analytics, or update alert bands.
              </p>
            </div>

            {/* Screen selector tabs */}
            <div
              role="tablist"
              aria-label="Companion app screens"
              onKeyDown={onTabKey}
              className="mt-8 grid grid-cols-2 border-b border-[var(--v2-line)] sm:flex sm:flex-wrap sm:gap-1"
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
                    className={`relative inline-flex min-h-[46px] items-center justify-center gap-2 px-3 py-2.5 text-[13.5px] font-medium whitespace-nowrap transition-colors sm:justify-start sm:px-4 ${
                      selected
                        ? 'text-[var(--v2-ink)]'
                        : 'text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]'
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

            {/* Active screen description panel (inactive panels remain mounted as hidden for valid aria-controls) */}
            {SCREENS.map((s) => {
              const isSelected = s.id === current.id
              return (
                <div
                  key={s.id}
                  id={`v2-app-panel-${s.id}`}
                  role="tabpanel"
                  aria-labelledby={`v2-app-tab-${s.id}`}
                  hidden={!isSelected}
                  className="mt-7 min-h-[164px]"
                >
                  <h3 className="text-[22px] leading-[1.2] font-[650] text-[var(--v2-ink)] sm:text-[24px]">
                    {s.headline}
                  </h3>
                  <p className="mt-2.5 max-w-[50ch] text-[15px] leading-[1.65] text-[var(--v2-ink-2)]">
                    {s.summary}
                  </p>
                  <ul className="mt-5 space-y-2.5">
                    {s.points.map((pt) => (
                      <li
                        key={pt}
                        className="flex items-start gap-2.5 text-[14px] leading-snug text-[var(--v2-ink-2)]"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-[7px] size-1.5 shrink-0 rounded-full bg-[var(--v2-accent)]"
                        />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>

          {/* Right column: clean restrained phone frame */}
          <div className="flex flex-col items-center justify-center py-2">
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
            <p className="v2-tabular mt-4 text-center text-[13px] text-[var(--v2-ink-3)]">
              Risk Lab readings mirrored ({telemetry.rh}% RH · {telemetry.tempC}°C · {telemetry.riskIndex}/100 {telemetry.riskBand}); history, tank, and alerts are sample data.
            </p>
          </div>
        </div>
        </div>
      </section>

      {/* Setup & Placement band */}
      <section
        id="v2-placement"
        className="v2-section bg-[var(--v2-bg)] text-[var(--v2-ink)] transition-colors duration-200"
      >
        <div className="v2-shell">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-14"
          >
            <div>
              <h2 className="font-display text-[clamp(1.7rem,2.7vw,2.4rem)] leading-[1.08] font-bold tracking-[-0.03em] text-[var(--v2-ink)]">
                {PLACEMENT.title}
              </h2>
              <p className="mt-3 max-w-[48ch] text-[15px] leading-[1.62] text-[var(--v2-ink-2)]">
                {PLACEMENT.lede}
              </p>

              <ol className="relative mt-7 space-y-5">
                {SETUP.steps.map((step, i) => (
                  <li key={step.n} className="relative flex gap-4">
                    <div className="flex flex-col items-center">
                      <span className="v2-tabular grid size-7 shrink-0 place-items-center rounded-[8px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] font-mono text-[12.5px] font-medium text-[var(--v2-ink)]">
                        {step.n}
                      </span>
                      {i < SETUP.steps.length - 1 && (
                        <span aria-hidden="true" className="mt-1.5 w-px flex-1 bg-[var(--v2-line-hi)]" />
                      )}
                    </div>
                    <div className={i < SETUP.steps.length - 1 ? 'pb-3' : ''}>
                      <p className="text-[15px] font-medium text-[var(--v2-ink)]">{step.title}</p>
                      <p className="mt-0.5 text-[13.5px] leading-relaxed text-[var(--v2-ink-2)]">
                        {step.body}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <figure>
              <div className="overflow-hidden rounded-[20px] border border-[var(--v2-line)] bg-[var(--v2-surface-strong)] shadow-[var(--v2-elev-soft)]">
                {photoBroken ? (
                  <div className="grid aspect-[16/10] w-full place-items-center bg-[var(--v2-surface-strong)] p-6 text-center text-[14px] font-medium text-[var(--v2-ink)]">
                    {cleanPhotoCaption}
                  </div>
                ) : (
                  <img
                    src={PLACEMENT.photo}
                    alt={PLACEMENT.photoAlt}
                    width={1200}
                    height={750}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    onError={() => setPhotoBroken(true)}
                    className="aspect-[16/10] w-full object-cover"
                  />
                )}
              </div>
              <figcaption className="mt-3 text-[13px] text-[var(--v2-ink-3)]">
                {cleanPhotoCaption} · {SETUP.caption}
              </figcaption>
            </figure>
          </motion.div>
        </div>
      </section>
    </>
  )
}
