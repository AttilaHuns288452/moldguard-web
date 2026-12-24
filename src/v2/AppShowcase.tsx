import { useRef, useState, type KeyboardEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, QrCode, Smartphone } from 'lucide-react'
import { FrameAnalytics, FrameControl, FrameDetail, FrameHome } from '../figma/PhoneFrames'
import { PLACEMENT, SETUP } from '../content'

type ScreenId = 'home' | 'detail' | 'control' | 'analytics'

const EASE = [0.22, 1, 0.36, 1] as const

const SCREENS: {
  id: ScreenId
  code: string
  label: string
  headline: string
  summary: string
  points: string[]
  Frame: () => React.JSX.Element
}[] = [
  {
    id: 'home',
    code: '01',
    label: 'Home',
    headline: 'One calm reading for the whole room.',
    summary:
      'Open the companion app and immediately see whether conditions are Safe, Watch, or Act—without parsing raw sensor tables.',
    points: [
      'Current Mold Risk Index paired with plain-language band',
      'Dehumidifier state showing Standby or Active drying',
      'Single-room layout matched directly to the hardware',
    ],
    Frame: FrameHome,
  },
  {
    id: 'detail',
    code: '02',
    label: 'Room detail',
    headline: 'Every variable driving the score.',
    summary:
      'Check humidity, temperature, and estimated dew-point margin side by side to understand what pushed risk up.',
    points: [
      'Continuous relative humidity and ambient temperature',
      'Dew-point margin for cold-surface condensation risk',
      'Duration context separating spikes from lingering damp',
    ],
    Frame: FrameDetail,
  },
  {
    id: 'control',
    code: '03',
    label: 'Control',
    headline: 'Hands-free by default. Yours on demand.',
    summary:
      'Let the visible automation rule run quietly, or override the dehumidifier directly whenever the unit is online.',
    points: [
      'Plain-English rule explaining automatic activation',
      'Direct manual override toggle from your phone',
      'Fill-level reminder before the 1 L tank is full',
    ],
    Frame: FrameControl,
  },
  {
    id: 'analytics',
    code: '04',
    label: 'Analytics',
    headline: 'Look back at which week turned damp.',
    summary:
      'Review historical humidity and risk patterns so you can verify ventilation changes instead of guessing from memory.',
    points: [
      'Multi-day trends for humidity, temperature, and risk',
      'Clear contrast between short spikes and sustained waves',
      'Grounded single-room history without account bloat',
    ],
    Frame: FrameAnalytics,
  },
]

export default function AppShowcase() {
  const [activeId, setActiveId] = useState<ScreenId>('home')
  const [showQr, setShowQr] = useState(false)
  const [qrBroken, setQrBroken] = useState(false)
  const [photoBroken, setPhotoBroken] = useState(false)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const currentIdx = Math.max(0, SCREENS.findIndex((s) => s.id === activeId))
  const current = SCREENS[currentIdx]
  const CurrentFrame = current.Frame

  const stepScreen = (dir: 1 | -1) => {
    setShowQr(false)
    const next = (currentIdx + dir + SCREENS.length) % SCREENS.length
    setActiveId(SCREENS[next].id)
  }

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = SCREENS.findIndex((s) => s.id === activeId)
    let next: number | null = null
    if (e.key === 'ArrowRight') next = (idx + 1) % SCREENS.length
    else if (e.key === 'ArrowLeft') next = (idx - 1 + SCREENS.length) % SCREENS.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = SCREENS.length - 1
    if (next === null) return
    e.preventDefault()
    setShowQr(false)
    setActiveId(SCREENS[next].id)
    tabRefs.current[next]?.focus()
  }

  return (
    <section
      id="v2-app"
      className="bg-[var(--v2-bg-alt)] py-24 text-[var(--v2-ink)] transition-colors duration-200 lg:py-28"
    >
      <div className="v2-shell">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-20">
          {/* Left editorial switcher */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.48, ease: EASE }}
          >
            <p className="text-[13.5px] font-medium text-[var(--v2-ink-2)]">
              Companion app &amp; setup
            </p>

            <h2 className="mt-3 max-w-[15ch] text-[clamp(2rem,3.5vw,3rem)] leading-[1.04] font-bold text-[var(--v2-ink)]">
              Quiet control from anywhere.
            </h2>

            <div
              role="tablist"
              aria-label="Companion app screens"
              onKeyDown={onTabKey}
              className="mt-8 flex flex-wrap gap-6 border-b border-[var(--v2-line)]"
            >
              {SCREENS.map((screen, idx) => {
                const selected = !showQr && screen.id === activeId
                return (
                  <button
                    key={screen.id}
                    ref={(el) => {
                      tabRefs.current[idx] = el
                    }}
                    type="button"
                    role="tab"
                    tabIndex={selected ? 0 : -1}
                    aria-selected={selected}
                    onClick={() => {
                      setShowQr(false)
                      setActiveId(screen.id)
                    }}
                    className={`relative min-h-[44px] min-w-[44px] pb-3 text-[14.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      selected
                        ? 'text-[var(--v2-ink)]'
                        : 'text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]'
                    }`}
                  >
                    <span className="v2-tabular mr-1.5 font-mono text-[12px] text-[var(--v2-ink-3)]">
                      {screen.code}
                    </span>
                    {screen.label}
                    {selected && (
                      <motion.span
                        layoutId="v2-app-tab-underline"
                        transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                        className="absolute inset-x-0 -bottom-px h-[2px] bg-[var(--v2-accent)]"
                      />
                    )}
                  </button>
                )
              })}
            </div>

            <div className="min-h-[260px]">
              <AnimatePresence mode="wait">
                {showQr ? (
                  <motion.div
                    key="qr-copy"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: EASE }}
                    className="mt-8 max-w-[500px]"
                  >
                    <h3 className="text-[24px] leading-[1.2] font-bold text-[var(--v2-ink)]">
                      Open this preview on your phone.
                    </h3>
                    <p className="mt-3 text-[15.5px] leading-[1.65] text-[var(--v2-ink-2)]">
                      Scan the code to view the MoldGuard preview directly on mobile. The companion app ships with the hardware; there is no public store listing yet.
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key={current.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: EASE }}
                    className="mt-8 max-w-[520px]"
                  >
                    <p className="text-[13px] font-medium text-[var(--v2-ink-3)]">
                      {current.label} · Illustrative screen
                    </p>
                    <h3 className="mt-2 text-[26px] leading-[1.16] font-bold text-[var(--v2-ink)]">
                      {current.headline}
                    </h3>
                    <p className="mt-3 text-[15.5px] leading-[1.65] text-[var(--v2-ink-2)]">
                      {current.summary}
                    </p>

                    <ul className="mt-7 divide-y divide-[var(--v2-line)] border-t border-b border-[var(--v2-line)]">
                      {current.points.map((pt, i) => (
                        <motion.li
                          key={pt}
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.24, delay: i * 0.04, ease: EASE }}
                          className="flex items-baseline gap-4 py-3.5"
                        >
                          <span className="v2-tabular font-mono text-[12px] font-medium text-[var(--v2-accent)]">
                            0{i + 1}
                          </span>
                          <span className="text-[14.5px] leading-snug text-[var(--v2-ink)]">
                            {pt}
                          </span>
                        </motion.li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <p className="mt-6 text-[13.5px] leading-relaxed text-[var(--v2-ink-2)]">
              <span className="font-medium text-[var(--v2-ink)]">Included with MoldGuard</span>
              <span className="mx-2 text-[var(--v2-ink-3)]" aria-hidden="true">·</span>
              <span>Runs alongside the unit while online</span>
              <span className="mx-2 text-[var(--v2-ink-3)]" aria-hidden="true">·</span>
              <span>No separate subscription</span>
            </p>
          </motion.div>

          {/* Right studio phone pedestal */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.52, delay: 0.06, ease: EASE }}
            className="relative flex flex-col items-center justify-center py-4 lg:px-6"
          >
            <div
              aria-hidden="true"
              className="v2-phone-aura pointer-events-none absolute -inset-x-10 inset-y-4 rounded-full"
            />
            <div className="relative z-10 flex flex-col items-center">
              <AnimatePresence mode="wait">
                {showQr ? (
                  <motion.div
                    key="qr-card"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.22, ease: EASE }}
                    className="v2-surface-card flex h-[606px] w-[292px] flex-col items-center justify-center rounded-[28px] p-8 text-center"
                  >
                    {qrBroken ? (
                      <div className="grid aspect-square w-[216px] place-items-center rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-surface)] p-4 text-[13px] text-[var(--v2-ink-2)]">
                        QR unavailable in preview
                      </div>
                    ) : (
                      <div className="rounded-[14px] bg-white p-2.5 shadow-sm">
                        <img
                          src="/download-qr.svg"
                          alt="QR code opening the MoldGuard preview page"
                          referrerPolicy="no-referrer"
                          width={208}
                          height={208}
                          onError={() => setQrBroken(true)}
                          className="aspect-square w-[208px] rounded-[8px]"
                        />
                      </div>
                    )}
                    <p className="mt-6 text-[15px] font-medium text-[var(--v2-ink)]">
                      Scan to open on mobile
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--v2-ink-2)]">
                      Companion app ships with the hardware unit.
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key="phone-stage"
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.22, ease: EASE }}
                    className="flex flex-col items-center"
                  >
                    <div
                      className="v2-phone-stage"
                      aria-label={`${current.label} companion app screen`}
                    >
                      <div className="v2-phone-screen">
                        <div className="v2-phone-scaler">
                          <AnimatePresence mode="wait">
                            <motion.div
                              key={current.id}
                              initial={{ opacity: 0, y: 12 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -12 }}
                              transition={{ duration: 0.22, ease: EASE }}
                              className="h-full w-full"
                            >
                              <CurrentFrame />
                            </motion.div>
                          </AnimatePresence>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Unified phone pedestal control strip */}
              <div className="mt-5 flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous app screen"
                  onClick={() => stepScreen(-1)}
                  className="grid size-11 place-items-center rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink)] transition-colors hover:border-[var(--v2-ink)]"
                >
                  <ArrowLeft className="size-4" strokeWidth={2} aria-hidden="true" />
                </button>
                <span className="v2-tabular min-w-[52px] text-center font-mono text-[12.5px] text-[var(--v2-ink-2)]">
                  0{currentIdx + 1} / 0{SCREENS.length}
                </span>
                <button
                  type="button"
                  aria-label="Next app screen"
                  onClick={() => stepScreen(1)}
                  className="grid size-11 place-items-center rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink)] transition-colors hover:border-[var(--v2-ink)]"
                >
                  <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
                </button>
                <span aria-hidden="true" className="mx-1 h-5 w-px bg-[var(--v2-line-hi)]" />
                <button
                  type="button"
                  onClick={() => setShowQr((v) => !v)}
                  aria-pressed={showQr}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                    showQr
                      ? 'border-[var(--v2-inv-bg)] bg-[var(--v2-inv-bg)] text-[var(--v2-inv-ink)]'
                      : 'border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink)] hover:border-[var(--v2-ink)]'
                  }`}
                >
                  {showQr ? (
                    <>
                      <Smartphone className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
                      <span>Screens</span>
                    </>
                  ) : (
                    <>
                      <QrCode className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
                      <span>QR code</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Setup & Placement band from original SETUP and PLACEMENT content */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.48, ease: EASE }}
          className="mt-20 grid gap-10 border-t border-[var(--v2-line)] pt-16 lg:mt-26 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-16 lg:pt-20"
        >
          <div>
            <h3 className="text-[clamp(1.6rem,2.6vw,2.25rem)] leading-[1.08] font-bold text-[var(--v2-ink)]">
              {PLACEMENT.title}
            </h3>
            <p className="mt-3 max-w-[48ch] text-[15px] leading-[1.62] text-[var(--v2-ink-2)]">
              {PLACEMENT.lede}
            </p>

            <ol className="relative mt-7 space-y-5">
              {SETUP.steps.map((step, i) => (
                <li key={step.n} className="relative flex gap-4">
                  <div className="flex flex-col items-center">
                    <span className="v2-tabular grid size-7 shrink-0 place-items-center rounded-[8px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] font-mono text-[12px] font-medium text-[var(--v2-ink)]">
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
                  {PLACEMENT.photoCaption}
                </div>
              ) : (
                <img
                  src={PLACEMENT.photo}
                  alt={PLACEMENT.photoAlt}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() => setPhotoBroken(true)}
                  className="aspect-[16/10] w-full object-cover"
                />
              )}
            </div>
            <figcaption className="mt-3 text-[12.5px] text-[var(--v2-ink-3)]">
              {PLACEMENT.photoCaption} · {SETUP.caption}
            </figcaption>
          </figure>
        </motion.div>
      </div>
    </section>
  )
}
