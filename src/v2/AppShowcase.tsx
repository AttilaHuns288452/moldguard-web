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
      className="border-b border-[#111419]/12 bg-[#f5f4f0] py-16 text-[#111419] lg:py-22"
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
            <p className="font-mono text-[12px] tracking-[0.12em] uppercase text-[#4b5260]">
              04 / Companion app &amp; setup
            </p>

            <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
              <h2 className="max-w-[16ch] text-[clamp(2rem,3.5vw,3rem)] leading-[1.04] font-bold text-[#111419]">
                Quiet control from anywhere.
              </h2>

              <button
                type="button"
                onClick={() => setShowQr((v) => !v)}
                aria-expanded={showQr}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border border-[#111419]/18 bg-white px-3.5 text-[13px] font-medium text-[#111419] transition-colors hover:border-[#111419]"
              >
                {showQr ? (
                  <>
                    <Smartphone className="size-4" strokeWidth={1.8} aria-hidden="true" />
                    Inspect screens
                  </>
                ) : (
                  <>
                    <QrCode className="size-4" strokeWidth={1.8} aria-hidden="true" />
                    Mobile QR preview
                  </>
                )}
              </button>
            </div>

            <div
              role="tablist"
              aria-label="Companion app screens"
              onKeyDown={onTabKey}
              className="mt-8 flex flex-wrap gap-6 border-b border-[#111419]/14"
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
                      selected ? 'text-[#111419]' : 'text-[#4b5260] hover:text-[#111419]'
                    }`}
                  >
                    <span className="v2-tabular mr-1.5 font-mono text-[12px] text-[#4b5260]">
                      {screen.code}
                    </span>
                    {screen.label}
                    {selected && (
                      <motion.span
                        layoutId="v2-app-tab-underline"
                        transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                        className="absolute inset-x-0 -bottom-px h-[2px] bg-[#111419]"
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
                    <h3 className="text-[24px] leading-[1.2] font-bold text-[#111419]">
                      Open this preview on your phone.
                    </h3>
                    <p className="mt-3 text-[15.5px] leading-[1.65] text-[#4b5260]">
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
                    <p className="font-mono text-[12px] tracking-[0.06em] uppercase text-[#4b5260]">
                      {current.label} · Illustrative screen
                    </p>
                    <h3 className="mt-2 text-[26px] leading-[1.16] font-bold text-[#111419]">
                      {current.headline}
                    </h3>
                    <p className="mt-3 text-[15.5px] leading-[1.65] text-[#4b5260]">
                      {current.summary}
                    </p>

                    <ul className="mt-7 divide-y divide-[#111419]/12 border-t border-b border-[#111419]/12">
                      {current.points.map((pt, i) => (
                        <motion.li
                          key={pt}
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.24, delay: i * 0.04, ease: EASE }}
                          className="flex items-baseline gap-4 py-3.5"
                        >
                          <span className="v2-tabular font-mono text-[12px] text-[#1d4ed8]">
                            0{i + 1}
                          </span>
                          <span className="text-[14.5px] leading-snug text-[#111419]">{pt}</span>
                        </motion.li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <p className="mt-6 text-[13.5px] leading-relaxed text-[#4b5260]">
              <span className="font-medium text-[#111419]">Included with MoldGuard</span>
              <span className="mx-2 text-[#8d94a0]" aria-hidden="true">·</span>
              <span>Runs alongside the unit while online</span>
              <span className="mx-2 text-[#8d94a0]" aria-hidden="true">·</span>
              <span>No separate subscription</span>
            </p>
          </motion.div>

          {/* Right studio phone pedestal */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.52, delay: 0.06, ease: EASE }}
            className="relative flex justify-center py-4 lg:px-6"
          >
            <div className="relative z-10">
              <AnimatePresence mode="wait">
                {showQr ? (
                  <motion.div
                    key="qr-card"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.22, ease: EASE }}
                    className="flex w-[292px] flex-col items-center rounded-[4px] border border-[#111419]/16 bg-white p-8 text-center"
                  >
                    {qrBroken ? (
                      <div className="grid aspect-square w-[224px] place-items-center rounded-[4px] border border-[#111419]/14 bg-[#f5f4f0] p-4 text-[13px] text-[#4b5260]">
                        QR unavailable in preview
                      </div>
                    ) : (
                      <img
                        src="/download-qr.svg"
                        alt="QR code opening the MoldGuard preview page"
                        referrerPolicy="no-referrer"
                        width={224}
                        height={224}
                        onError={() => setQrBroken(true)}
                        className="aspect-square w-[224px] rounded-[4px]"
                      />
                    )}
                    <p className="mt-5 text-[14px] font-medium text-[#111419]">
                      Scan to open preview
                    </p>
                    <p className="mt-1 text-[12.5px] text-[#4b5260]">
                      Companion app included with unit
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

                    <div className="mt-5 flex items-center gap-3">
                      <button
                        type="button"
                        aria-label="Previous app screen"
                        onClick={() => stepScreen(-1)}
                        className="grid size-11 place-items-center rounded-[4px] border border-[#111419]/16 bg-white text-[#111419] transition-colors hover:border-[#111419]"
                      >
                        <ArrowLeft className="size-4" strokeWidth={2} aria-hidden="true" />
                      </button>
                      <span className="v2-tabular min-w-[56px] text-center font-mono text-[12.5px] text-[#4b5260]">
                        0{currentIdx + 1} / 0{SCREENS.length}
                      </span>
                      <button
                        type="button"
                        aria-label="Next app screen"
                        onClick={() => stepScreen(1)}
                        className="grid size-11 place-items-center rounded-[4px] border border-[#111419]/16 bg-white text-[#111419] transition-colors hover:border-[#111419]"
                      >
                        <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>

        {/* Setup & Placement band from original SETUP and PLACEMENT content */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.48, ease: EASE }}
          className="mt-16 grid gap-10 border-t border-[#111419]/14 pt-12 lg:mt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-16"
        >
          <div>
            <h3 className="text-[clamp(1.6rem,2.6vw,2.25rem)] leading-[1.08] font-bold text-[#111419]">
              {PLACEMENT.title}
            </h3>
            <p className="mt-3 max-w-[48ch] text-[15px] leading-[1.62] text-[#4b5260]">
              {PLACEMENT.lede}
            </p>

            <ol className="relative mt-7 space-y-5">
              {SETUP.steps.map((step, i) => (
                <li key={step.n} className="relative flex gap-4">
                  <div className="flex flex-col items-center">
                    <span className="v2-tabular grid size-7 shrink-0 place-items-center rounded-[4px] border border-[#111419]/20 bg-white font-mono text-[12px] font-medium text-[#111419]">
                      {step.n}
                    </span>
                    {i < SETUP.steps.length - 1 && (
                      <span aria-hidden="true" className="mt-1.5 w-px flex-1 bg-[#111419]/15" />
                    )}
                  </div>
                  <div className={i < SETUP.steps.length - 1 ? 'pb-3' : ''}>
                    <p className="text-[15px] font-medium text-[#111419]">{step.title}</p>
                    <p className="mt-0.5 text-[13.5px] leading-relaxed text-[#4b5260]">
                      {step.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <figure>
            <div className="overflow-hidden rounded-[4px] border border-[#111419]/14 bg-[#eceae4]">
              {photoBroken ? (
                <div className="grid aspect-[16/10] w-full place-items-center bg-[#eceae4] p-6 text-center text-[14px] font-medium text-[#111419]">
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
            <figcaption className="mt-3 font-mono text-[12px] text-[#4b5260]">
              {PLACEMENT.photoCaption} · {SETUP.caption}
            </figcaption>
          </figure>
        </motion.div>
      </div>
    </section>
  )
}
