import { useRef, useState, type KeyboardEvent } from 'react'
import { motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Bluetooth, QrCode, Smartphone } from 'lucide-react'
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
    headline: 'Outdoor weather and room status in one calm glance.',
    summary:
      'Open the companion app to see outdoor humidity beside your room pod, its current mode, and live Mold Risk without parsing raw sensor tables.',
    points: [
      'Local weather context paired with indoor RH and dew spread',
      'Direct power switch on the room pod card',
      'Single-room layout matched cleanly to one MoldGuard unit',
    ],
  },
  {
    id: 'detail',
    code: '02',
    label: 'Pod control',
    headline: 'Dual vertical gauges and tactile power control.',
    summary:
      'Check tank fill level beside the live Mold Risk gauge, confirm Wi-Fi signal status, and jump straight into alerts or power control.',
    points: [
      'Side-by-side Water Level and Mold Risk vertical pill gauges',
      'Quick-access Wi-Fi status and alert preferences bell',
      'Slide-to-toggle power control overlaid on the pod view',
    ],
  },
  {
    id: 'analytics',
    code: '03',
    label: 'Analytics',
    headline: '24-hour trends across risk, runtime, and water level.',
    summary:
      'Switch between Mold Risk, Dehumidifier, Water Tank, and Power Saved to understand how sustained humidity shapes each day.',
    points: [
      'Four-band Mold Risk Grade bar with live pointer',
      'Hourly mold risk bars, highest reading, and dew spread',
      'Active drying timeline, 1 L tank meter, and standby duty cycle',
    ],
  },
  {
    id: 'alerts',
    code: '04',
    label: 'Alerts & setup',
    headline: 'Custom alert preferences and a clear room feed.',
    summary:
      'Toggle the pod buzzer, tune your high-risk humidity alert threshold, and review room notifications when dampness lingers.',
    points: [
      'Configurable Pod Buzzer and Water Tank Full switches',
      'Adjustable high-risk alert threshold (% RH stepper)',
      'Room status notification feed with direct pod links',
    ],
  },
]

/** Compact line-art pod emblem adapted from moldguard-main foundPodArt.js */
function FoundPodLineArt() {
  return (
    <svg
      viewBox="0 0 120 132"
      className="h-[68px] w-[62px] shrink-0 text-[var(--v2-ink)]"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M28 28C28 20 38 14 60 14C82 14 92 20 92 28V98C92 108 79 116 60 116C41 116 28 108 28 98V28Z"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <ellipse cx="60" cy="28" rx="28" ry="10" stroke="currentColor" strokeWidth="2.5" />
      <path d="M28 68C38 75 82 75 92 68" stroke="currentColor" strokeWidth="2.5" />
      <path d="M28 76C38 83 82 83 92 76" stroke="currentColor" strokeWidth="1.8" strokeOpacity="0.65" />
      <circle cx="80" cy="48" r="5" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="52" cy="27" r="1.8" fill="currentColor" />
      <circle cx="60" cy="26" r="1.8" fill="currentColor" />
      <circle cx="68" cy="27" r="1.8" fill="currentColor" />
      <circle cx="56" cy="31" r="1.6" fill="currentColor" />
      <circle cx="64" cy="31" r="1.6" fill="currentColor" />
    </svg>
  )
}

export default function AppShowcase({ telemetry, theme }: Props) {
  const [active, setActive] = useState<ScreenId>('home')
  const [showQr, setShowQr] = useState(false)
  const [photoBroken, setPhotoBroken] = useState(false)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const index = SCREENS.findIndex((s) => s.id === active)
  const current = SCREENS[index] ?? SCREENS[0]

  const step = (dir: 1 | -1) => {
    const next = (index + dir + SCREENS.length) % SCREENS.length
    setActive(SCREENS[next].id)
  }

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next = (index + (e.key === 'ArrowRight' ? 1 : -1) + SCREENS.length) % SCREENS.length
    setActive(SCREENS[next].id)
    tabRefs.current[next]?.focus()
  }

  return (
    <section
      id="v2-app"
      className="bg-[var(--v2-bg-hero)] py-14 text-[var(--v2-ink)] transition-colors duration-200 lg:py-20"
    >
      <div className="v2-shell">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-center lg:gap-16">
          {/* Left column: editorial narrative + screen tabs + QR preview + pairing card */}
          <div>
            <div>
              <h2 className="max-w-[560px] text-[clamp(2.15rem,3.9vw,3.35rem)] leading-[1.02] font-bold tracking-[-0.034em] text-[var(--v2-ink)]">
                The companion app, built around the real pod.
              </h2>
              <p className="mt-4 max-w-[48ch] text-[15.5px] leading-[1.6] text-[var(--v2-ink-2)]">
                Synced directly to your Risk Lab controls above. Tap inside the phone to switch screens, toggle pod power, explore analytics, or adjust alert thresholds.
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
                    ref={(el) => {
                      tabRefs.current[i] = el
                    }}
                    role="tab"
                    type="button"
                    aria-selected={selected}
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

            {/* Active screen editorial copy (instant swap, zero blank-panel stall) */}
            <div key={current.id} className="mt-7 min-h-[172px]">
              <h3 className="text-[22px] leading-[1.2] font-[650] text-[var(--v2-ink)] sm:text-[24px]">
                {current.headline}
              </h3>
              <p className="mt-2.5 max-w-[50ch] text-[15px] leading-[1.65] text-[var(--v2-ink-2)]">
                {current.summary}
              </p>
              <ul className="mt-5 space-y-2.5">
                {current.points.map((pt) => (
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

            {/* Guided Pairing Mini-Card (grounded in moldguard-main pairing flow) */}
            <div className="v2-surface-card mt-7 flex items-center gap-4 rounded-[16px] p-4">
              <FoundPodLineArt />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-[6px] bg-[var(--v2-accent-soft)] px-2 py-0.5 text-[11.5px] font-semibold text-[var(--v2-accent)]">
                    <Bluetooth className="size-3" strokeWidth={2.2} aria-hidden="true" />
                    Guided pairing
                  </span>
                  <span className="text-[12px] font-medium text-[var(--v2-ink-3)]">
                    3 quick steps
                  </span>
                </div>
                <p className="mt-1.5 text-[13.5px] leading-snug text-[var(--v2-ink-2)]">
                  Power on your pod, pair over Bluetooth, and hand off to room Wi-Fi directly inside the app.
                </p>
              </div>
            </div>

            {/* Controls + optional QR preview drawer */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                aria-label="Previous app screen"
                onClick={() => step(-1)}
                className="grid size-11 place-items-center rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink)] transition-colors hover:border-[var(--v2-ink)]"
              >
                <ArrowLeft className="size-4" strokeWidth={2} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next app screen"
                onClick={() => step(1)}
                className="grid size-11 place-items-center rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink)] transition-colors hover:border-[var(--v2-ink)]"
              >
                <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
              </button>
              <span className="v2-tabular ml-1 font-mono text-[12.5px] text-[var(--v2-ink-3)]">
                0{index + 1} / 0{SCREENS.length}
              </span>

              <button
                type="button"
                onClick={() => setShowQr((v) => !v)}
                aria-expanded={showQr}
                className="ml-auto inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] px-4 py-2 text-[13.5px] font-medium text-[var(--v2-ink)] whitespace-nowrap transition-colors hover:border-[var(--v2-ink)]"
              >
                {showQr ? (
                  <Smartphone className="size-4 text-[var(--v2-accent)]" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <QrCode className="size-4 text-[var(--v2-accent)]" strokeWidth={2} aria-hidden="true" />
                )}
                {showQr ? 'Show live app' : 'Request preview app'}
              </button>
            </div>
          </div>

          {/* Right column: Pedestal Phone with Soft Luminous Studio Glow Aura (instant swap) */}
          <div className="relative flex flex-col items-center justify-center py-4">
            <div
              aria-hidden="true"
              className="v2-phone-aura pointer-events-none absolute -inset-6 rounded-full"
            />
            {showQr ? (
              <div
                key="qr-card"
                className="v2-surface-card relative z-10 w-full max-w-[336px] rounded-[24px] p-7 text-center"
              >
                <p className="text-[12.5px] font-medium text-[var(--v2-accent)]">
                  Preview access by request
                </p>
                <div className="mx-auto mt-4 grid size-[168px] place-items-center rounded-[16px] border border-[#d7e4f2] bg-white p-3">
                  <img
                    src="/download-qr.svg"
                    alt="QR code to request MoldGuard companion app preview"
                    className="size-full object-contain"
                  />
                </div>
                <p className="mt-4 text-[14px] leading-relaxed text-[var(--v2-ink-2)]">
                  No store listing is live yet. Scan or share feedback below to request access to the companion app build.
                </p>
                <button
                  type="button"
                  onClick={() => setShowQr(false)}
                  className="mt-5 inline-flex min-h-[44px] items-center rounded-[10px] bg-[var(--v2-inv-bg)] px-5 py-2.5 text-[13.5px] font-medium text-[var(--v2-inv-ink)] hover:bg-[var(--v2-accent-btn)] hover:text-white"
                >
                  Back to live app
                </button>
              </div>
            ) : (
              <div key="phone" className="relative z-10 flex flex-col items-center">
                <div className="v2-phone-stage">
                  {/* Decorative machined side hardware buttons + top earpiece slit */}
                  <span aria-hidden="true" className="v2-phone-earpiece" />
                  <span
                    aria-hidden="true"
                    className="v2-phone-bezel-btn -left-[3px] top-[98px] h-[26px] rounded-l-[2px]"
                  />
                  <span
                    aria-hidden="true"
                    className="v2-phone-bezel-btn -left-[3px] top-[140px] h-[46px] rounded-l-[2px]"
                  />
                  <span
                    aria-hidden="true"
                    className="v2-phone-bezel-btn -left-[3px] top-[196px] h-[46px] rounded-l-[2px]"
                  />
                  <span
                    aria-hidden="true"
                    className="v2-phone-bezel-btn -right-[3px] top-[156px] h-[64px] rounded-r-[2px]"
                  />
                  <div className="v2-phone-screen">
                    <V2PhonePreview
                      screen={active}
                      onSelectScreen={setActive}
                      telemetry={telemetry}
                      theme={theme}
                    />
                  </div>
                </div>
                <p className="mt-4 text-center text-[12.5px] text-[var(--v2-ink-3)]">
                  {roomDisplayCaption(telemetry)} · synced with Risk Lab
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Setup & Placement band from original SETUP and PLACEMENT content */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.48, ease: EASE }}
          className="mt-14 grid gap-10 border-t border-[var(--v2-line)] pt-12 lg:mt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-16 lg:pt-16"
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

function roomDisplayCaption(telemetry: V2LiveTelemetry): string {
  return `${telemetry.rh}% RH · ${telemetry.tempC}°C · ${telemetry.riskIndex}/100 ${telemetry.riskBand}`
}
