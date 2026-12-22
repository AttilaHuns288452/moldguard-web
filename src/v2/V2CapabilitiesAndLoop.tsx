import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BellRing,
  Gauge,
  RotateCcw,
  Thermometer,
  Wind,
} from 'lucide-react'
import {
  ALERTS,
  AUTOMATIONS,
  BAND_INK,
  CAPABILITIES,
  FEATURES,
  LOOP,
  SAMPLE,
  WHAT_IT_DOES,
} from '../content'

const EASE = [0.22, 1, 0.36, 1] as const

const STAGE_EVIDENCE = [
  {
    Icon: Thermometer,
    label: 'Live input (sample)',
    value: `${SAMPLE.rh}% RH · ${SAMPLE.temp}°C`,
    sub: `Dew-point margin +${SAMPLE.dew}°C`,
  },
  {
    Icon: Gauge,
    label: 'Mold Risk Index (sample)',
    value: `${SAMPLE.index}/100 · ${SAMPLE.band}`,
    sub: `${SAMPLE.hours} hrs held · ${SAMPLE.room}`,
    color: BAND_INK[SAMPLE.band],
  },
  {
    Icon: Wind,
    label: 'Dehumidifier state',
    value: 'Standby',
    sub: 'Runs on auto when risk stays high',
  },
  {
    Icon: BellRing,
    label: 'App & history',
    value: 'Online sync',
    sub: 'Alerts, logs & manual override',
  },
]

// 30-day illustrative Bedroom trend (clearly labeled as sample data)
const TREND_30D = [
  { day: 1, rh: 53, risk: 34 },
  { day: 3, rh: 55, risk: 38 },
  { day: 5, rh: 59, risk: 44 },
  { day: 7, rh: 66, risk: 54 },
  { day: 9, rh: 72, risk: 63 },
  { day: 11, rh: 75, risk: 70 },
  { day: 13, rh: 68, risk: 58 },
  { day: 15, rh: 61, risk: 46 },
  { day: 17, rh: 56, risk: 39 },
  { day: 19, rh: 54, risk: 36 },
  { day: 21, rh: 63, risk: 49 },
  { day: 23, rh: 70, risk: 59 },
  { day: 25, rh: 64, risk: 50 },
  { day: 27, rh: 58, risk: 41 },
  { day: 30, rh: 55, risk: 38 },
]

export default function V2CapabilitiesAndLoop() {
  const [activeStage, setActiveStage] = useState(0)
  const [selectedPoint, setSelectedPoint] = useState(TREND_30D.length - 1)
  const stageRefs = useRef<(HTMLButtonElement | null)[]>([])

  const onStageKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const count = LOOP.rail.length
    let next: number | null = null
    if (e.key === 'ArrowRight') next = (activeStage + 1) % count
    else if (e.key === 'ArrowLeft') next = (activeStage - 1 + count) % count
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = count - 1
    if (next === null) return
    e.preventDefault()
    setActiveStage(next)
    stageRefs.current[next]?.focus()
  }

  const trend = useMemo(() => {
    const w = 420
    const h = 112
    const padX = 10
    const padY = 14
    const uw = w - padX * 2
    const uh = h - padY * 2
    const pts = TREND_30D.map((d, idx) => ({
      ...d,
      idx,
      x: padX + ((d.day - 1) / 29) * uw,
      y: padY + (1 - (d.risk - 20) / 65) * uh,
    }))
    const line = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ')
    const area = `${line} L ${(padX + uw).toFixed(1)} ${(h - padY).toFixed(1)} L ${padX.toFixed(1)} ${(h - padY).toFixed(1)} Z`
    const watchY = padY + (1 - (50 - 20) / 65) * uh
    return { w, h, padX, pts, line, area, watchY }
  }, [])

  const stage = LOOP.stages[activeStage]
  const evidence = STAGE_EVIDENCE[activeStage]
  const StageIcon = evidence.Icon
  const activeTrend = trend.pts[selectedPoint] ?? trend.pts[trend.pts.length - 1]
  const activeTrendBand = activeTrend.risk >= 75 ? 'Act' : activeTrend.risk >= 50 ? 'Watch' : 'Safe'

  return (
    <section id="v2-features" className="border-b border-[#d5e2f0] bg-[#eaf2fc] py-20 lg:py-28">
      <div className="v2-shell">
        {/* Section header drawing from CAPABILITIES */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.48, ease: EASE }}
          className="flex flex-wrap items-end justify-between gap-6"
        >
          <div className="max-w-[600px]">
            <h2 className="text-[clamp(1.9rem,3.4vw,2.85rem)] leading-[1.06] font-bold text-[#15385e]">
              {CAPABILITIES.title}
            </h2>
            <p className="mt-3 text-[16px] leading-[1.6] text-[#425a75]">
              {CAPABILITIES.lede}
            </p>
          </div>
          <p className="max-w-[38ch] text-[14px] leading-relaxed text-[#364e68]">
            {LOOP.lede}
          </p>
        </motion.div>

        {/* Interactive 4-stage Closed Loop */}
        <div className="mt-10 overflow-hidden rounded-[22px] border border-[#d5e2f0] bg-white shadow-[0_20px_46px_-32px_rgba(21,56,94,0.26)]">
          <div aria-hidden="true" className="h-[3px] w-full bg-[#15385e]" />

          <div
            role="tablist"
            aria-label={LOOP.label}
            onKeyDown={onStageKey}
            className="grid grid-cols-2 md:grid-cols-4"
          >
            {LOOP.rail.map((item, i) => {
              const selected = activeStage === i
              const cellBorder =
                i === 0
                  ? 'border-b border-[#e3ecf7] md:border-b-0'
                  : i === 1
                    ? 'border-b border-l border-[#e3ecf7] md:border-b-0'
                    : i === 2
                      ? 'md:border-l md:border-[#e3ecf7]'
                      : 'border-l border-[#e3ecf7]'
              return (
                <button
                  key={item.n}
                  ref={(el) => {
                    stageRefs.current[i] = el
                  }}
                  type="button"
                  role="tab"
                  tabIndex={selected ? 0 : -1}
                  aria-selected={selected}
                  onClick={() => setActiveStage(i)}
                  className={`relative flex flex-col gap-1 px-5 py-4.5 text-left transition-colors ${cellBorder} ${
                    selected ? 'bg-[#f7fbff]' : 'bg-white hover:bg-[#f7fbff]/60'
                  }`}
                >
                  <span className="v2-tabular font-mono text-[12px] font-medium text-[#1d4ed8]">
                    {item.n}
                  </span>
                  <span className="text-[15.5px] font-medium text-[#15385e]">
                    {item.name.charAt(0) + item.name.slice(1).toLowerCase()}
                  </span>
                  <span className="text-[12.5px] leading-snug text-[#425a75]">{item.meta}</span>
                  {selected && (
                    <motion.span
                      layoutId="v2-loop-active"
                      transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                      className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[#1d4ed8]"
                    />
                  )}
                </button>
              )
            })}
          </div>

          <div className="border-t border-[#e3ecf7] bg-[#f7fbff]/80 px-6 py-7 lg:px-10 lg:py-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={stage.n}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: EASE }}
                className="grid gap-7 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-center"
              >
                <div>
                  <p className="v2-tabular font-mono text-[12px] font-medium text-[#1d4ed8]">
                    Stage {stage.n} · {stage.meta}
                  </p>
                  <h3 className="mt-1.5 text-[23px] leading-[1.18] text-[#15385e]">
                    {stage.head}
                  </h3>
                  <p className="mt-2.5 max-w-[62ch] text-[15px] leading-[1.62] text-[#425a75]">
                    {stage.body}
                  </p>
                </div>

                <div className="border-t border-[#d5e2f0] pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-[9px] bg-[#15385e] text-white">
                        <StageIcon className="size-4" strokeWidth={2} aria-hidden="true" />
                      </span>
                      <span className="text-[12.5px] font-medium text-[#425a75]">
                        {evidence.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Previous loop stage"
                        onClick={() =>
                          setActiveStage((s) => (s - 1 + LOOP.rail.length) % LOOP.rail.length)
                        }
                        className="grid size-8 place-items-center rounded-[7px] border border-[#d5e2f0] bg-white text-[#15385e] transition-colors hover:border-[#1d4ed8] hover:text-[#1d4ed8]"
                      >
                        <ArrowLeft className="size-3.5" strokeWidth={2} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next loop stage"
                        onClick={() => setActiveStage((s) => (s + 1) % LOOP.rail.length)}
                        className="grid size-8 place-items-center rounded-[7px] border border-[#d5e2f0] bg-white text-[#15385e] transition-colors hover:border-[#1d4ed8] hover:text-[#1d4ed8]"
                      >
                        <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <p
                    className="mt-3 v2-tabular font-mono text-[23px] leading-tight font-medium"
                    style={{ color: evidence.color ?? '#15385e' }}
                  >
                    {evidence.value}
                  </p>
                  <p className="mt-1 text-[13px] text-[#425a75]">{evidence.sub}</p>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="relative mt-7 flex items-center justify-center pt-1">
              <svg
                aria-hidden="true"
                viewBox="0 0 1000 20"
                preserveAspectRatio="none"
                fill="none"
                className="absolute inset-x-0 top-1/2 h-5 w-full -translate-y-1/2"
              >
                <path
                  d="M990 10H18"
                  stroke="#9fb8d4"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  className="v2-loop-dash"
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  d="M25 5L14 10L25 15"
                  stroke="#1d4ed8"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <span className="relative inline-flex items-center gap-1.5 bg-[#f7fbff] px-3 text-[12px] font-medium text-[#364e68]">
                <RotateCcw className="size-3.5 text-[#1d4ed8]" strokeWidth={2} aria-hidden="true" />
                Continuous monitoring returns to Sense even while on standby
              </span>
            </div>
          </div>
        </div>

        {/* Modern Asymmetric Bento Grid bringing in WHAT_IT_DOES, ALERTS, AUTOMATIONS & FEATURES */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.22fr)_minmax(0,0.78fr)]">
          {/* Tile 1: Automatic Dehumidification + visible automation rule */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="flex flex-col justify-between rounded-[22px] border border-[#d5e2f0] bg-white p-6 lg:p-8"
          >
            <div>
              <p className="text-[12.5px] font-medium text-[#364e68]">{WHAT_IT_DOES.auto.eyebrow}</p>
              <h3 className="mt-1.5 text-[24px] leading-[1.16] text-[#15385e]">
                {WHAT_IT_DOES.auto.title}
              </h3>
              <p className="mt-2.5 max-w-[54ch] text-[15px] leading-[1.6] text-[#425a75]">
                {WHAT_IT_DOES.auto.body}
              </p>

              {/* Horizontal 3-step visual decision flow */}
              <div className="mt-7 grid gap-3 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-center">
                {WHAT_IT_DOES.auto.diagram.map((step, i) => (
                  <div key={step.a} className="contents">
                    <div className="border-t border-[#d5e2f0] pt-3 sm:border-t-2 sm:border-[#15385e]/18">
                      <p className="text-[13.5px] font-medium text-[#15385e]">{step.a}</p>
                      <p
                        className={`mt-0.5 text-[12px] font-medium ${
                          i === 0 ? 'text-[#9c6200]' : i === 2 ? 'text-[#177069]' : 'text-[#1d4ed8]'
                        }`}
                      >
                        {step.b}
                      </p>
                    </div>
                    {i < WHAT_IT_DOES.auto.diagram.length - 1 && (
                      <ArrowRight
                        className="hidden size-4 shrink-0 text-[#8ca3be] sm:block"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Visible threshold bar + rule from original AUTOMATIONS */}
            <div className="mt-7 border-t border-[#e3ecf7] pt-5">
              <div aria-hidden="true" className="mb-3 flex h-[6px] w-full overflow-hidden rounded-full">
                <div className="w-[50%] bg-[#177069]/35" />
                <div className="w-[25%] bg-[#9c6200]/45" />
                <div className="w-[25%] bg-[#bf2d2a]/70" />
              </div>
              <div className="mb-4 flex justify-between text-[11.5px] font-medium v2-tabular">
                <span className="text-[#177069]">Safe 0–49 · Standby</span>
                <span className="text-[#9c6200]">Watch 50–74</span>
                <span className="text-[#bf2d2a]">Act 75–100 · Auto dry</span>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <p className="text-[12px] font-medium text-[#425a75]">{AUTOMATIONS.title}</p>
                  <p className="mt-1 font-mono text-[13px] font-medium text-[#15385e]">
                    {AUTOMATIONS.rule}
                  </p>
                </div>
                <p className="text-[12.5px] text-[#425a75]">{AUTOMATIONS.note}</p>
              </div>
            </div>
          </motion.div>

          {/* Tile 2: Alerts & Environmental Sensors */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: 0.05, ease: EASE }}
            className="flex flex-col justify-between rounded-[22px] bg-[#15385e] p-6 text-[#eaf2fc] lg:p-8 v2-dark"
          >
            <div>
              <p className="text-[12.5px] font-medium text-[#93c5fd]">{ALERTS.eyebrow}</p>
              <h3 className="mt-1.5 text-[23px] leading-[1.16] text-white">
                {ALERTS.title}
              </h3>
              <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[#c3d3e7]">
                {ALERTS.body}
              </p>

              {/* Calm realistic push notification mockup */}
              <div className="mt-6 flex items-start gap-3 rounded-[14px] bg-[#0f2747] p-4 border border-[#eaf2fc]/14">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-[9px] bg-[#1d4ed8] text-white">
                  <Bell className="size-4" strokeWidth={2} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[13px] font-medium text-white">MoldGuard · Closet</p>
                    <span className="text-[11.5px] text-[#a8bcd4]">Sample</span>
                  </div>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-[#c3d3e7]">
                    Risk stayed high (87/100 Act). Dehumidifier started automatically.
                  </p>
                </div>
              </div>
            </div>

            {/* Live inputs from WHAT_IT_DOES.sensors */}
            <div className="mt-7 grid grid-cols-2 gap-4 border-t border-[#eaf2fc]/14 pt-5">
              {WHAT_IT_DOES.sensors.readings.map((r) => (
                <div key={r.k}>
                  <p className="text-[12px] text-[#a8bcd4]">{r.k}</p>
                  <p className="mt-0.5 v2-tabular font-mono text-[19px] font-medium text-white">
                    {r.v}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Row 2 Bento: 30-day interactive Bedroom trend + all 6 FEATURES outcomes */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)]">
          {/* Interactive 30-day Analytics & History sparkline */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="flex flex-col justify-between rounded-[22px] border border-[#d5e2f0] bg-white p-6 lg:p-8"
          >
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-[12.5px] font-medium text-[#364e68]">
                  {WHAT_IT_DOES.analytics.eyebrow}
                </p>
                <span className="text-[12px] text-[#425a75]">
                  {WHAT_IT_DOES.analytics.sample} · {WHAT_IT_DOES.analytics.rangeNote}
                </span>
              </div>
              <h3 className="mt-1.5 text-[23px] leading-[1.16] text-[#15385e]">
                {WHAT_IT_DOES.analytics.title}
              </h3>
              <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[#425a75]">
                {WHAT_IT_DOES.analytics.body}
              </p>
            </div>

            <div className="mt-6">
              <div className="flex items-baseline justify-between gap-3 border-t border-[#e3ecf7] pt-4 text-[13px] v2-tabular">
                <span className="font-medium text-[#15385e]">
                  Day {activeTrend.day} · {activeTrend.rh}% RH
                </span>
                <span
                  className="font-mono font-medium"
                  style={{ color: BAND_INK[activeTrendBand] }}
                >
                  {activeTrend.risk}/100 {activeTrendBand}
                </span>
              </div>

              <svg
                viewBox={`0 0 ${trend.w} ${trend.h}`}
                className="mt-2 h-[118px] w-full overflow-visible"
                role="img"
                aria-label="Illustrative 30-day Bedroom mold risk trend. Hover, tap, or focus points to inspect daily readings."
              >
                {/* Active vertical crosshair guide */}
                <line
                  x1={activeTrend.x}
                  y1={12}
                  x2={activeTrend.x}
                  y2={trend.h - 12}
                  stroke="#15385e"
                  strokeOpacity="0.2"
                  strokeDasharray="3 3"
                />
                <line
                  x1={trend.padX}
                  y1={trend.watchY}
                  x2={trend.w - trend.padX}
                  y2={trend.watchY}
                  stroke="#9c6200"
                  strokeOpacity="0.34"
                  strokeDasharray="4 4"
                />
                <text
                  x={trend.w - trend.padX}
                  y={trend.watchY - 4}
                  textAnchor="end"
                  fill="#9c6200"
                  fontSize="10.5"
                  fontFamily="var(--font-mono)"
                >
                  Watch 50
                </text>
                <path d={trend.area} fill="#1d4ed8" fillOpacity="0.09" />
                <path
                  d={trend.line}
                  fill="none"
                  stroke="#1d4ed8"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {trend.pts.map((p) => {
                  const active = p.idx === selectedPoint
                  const band = p.risk >= 75 ? 'Act' : p.risk >= 50 ? 'Watch' : 'Safe'
                  return (
                    <g key={p.day}>
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={active ? 6 : 3.5}
                        fill={active ? BAND_INK[band] : '#ffffff'}
                        stroke={active ? '#ffffff' : '#1d4ed8'}
                        strokeWidth={active ? 2.5 : 1.75}
                        className="pointer-events-none"
                      />
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={14}
                        fill="transparent"
                        role="button"
                        tabIndex={0}
                        aria-label={`Day ${p.day}: ${p.rh}% RH, risk ${p.risk}/100 ${band}`}
                        className="cursor-pointer outline-none focus-visible:stroke-[#1d4ed8] focus-visible:stroke-[1.5]"
                        onMouseEnter={() => setSelectedPoint(p.idx)}
                        onFocus={() => setSelectedPoint(p.idx)}
                        onClick={() => setSelectedPoint(p.idx)}
                        onKeyDown={(e) => {
                          if (e.key === 'ArrowRight') {
                            e.preventDefault()
                            setSelectedPoint((idx) => Math.min(trend.pts.length - 1, idx + 1))
                          } else if (e.key === 'ArrowLeft') {
                            e.preventDefault()
                            setSelectedPoint((idx) => Math.max(0, idx - 1))
                          }
                        }}
                      />
                    </g>
                  )
                })}
              </svg>
              <div className="flex justify-between text-[11.5px] text-[#425a75] v2-tabular">
                <span>Day 1</span>
                <span>Day 10</span>
                <span>Day 20</span>
                <span>Day 30</span>
              </div>
            </div>
          </motion.div>

          {/* All 6 concrete buyer outcomes from FEATURES.items */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: 0.05, ease: EASE }}
            className="rounded-[22px] border border-[#d5e2f0] bg-white p-6 lg:p-8"
          >
            <h3 className="text-[23px] leading-[1.16] text-[#15385e]">{FEATURES.title}</h3>
            <div className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2">
              {FEATURES.items.map((item) => (
                <div key={item.n} className="border-t border-[#e3ecf7] pt-4">
                  <span className="v2-tabular font-mono text-[12px] font-medium text-[#1d4ed8]">
                    0{item.n}
                  </span>
                  <h4 className="mt-1.5 text-[15.5px] leading-snug text-[#15385e]">{item.title}</h4>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-[#425a75]">{item.body}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
