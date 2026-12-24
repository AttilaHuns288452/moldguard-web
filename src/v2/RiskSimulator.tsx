import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AlertTriangle, CheckCircle2, Droplets, RotateCcw } from 'lucide-react'
import { BAND_INK, PROBLEM, RISK_SCENARIOS, WHAT_IT_DOES, type Band } from '../content'
import {
  LAB_PRESETS,
  SHOWER_SPIKE_PRESET,
  build48HourCurve,
  simulateRoomRisk,
} from './riskModel'

type Props = {
  initialPreset?: string
  onBandChange?: (band: Band) => void
}

const EASE = [0.22, 1, 0.36, 1] as const

const BAND_META: Record<Band, { label: string; Icon: typeof CheckCircle2 }> = {
  Safe: { label: 'Safe', Icon: CheckCircle2 },
  Watch: { label: 'Watch', Icon: AlertTriangle },
  Act: { label: 'Act', Icon: Droplets },
}

const TREND_SERIES = [
  { day: 1, risk: 31, rh: 52 },
  { day: 4, risk: 36, rh: 55 },
  { day: 8, risk: 41, rh: 58 },
  { day: 12, risk: 58, rh: 68 },
  { day: 16, risk: 74, rh: 75 },
  { day: 19, risk: 63, rh: 70 },
  { day: 23, risk: 45, rh: 60 },
  { day: 27, risk: 39, rh: 56 },
  { day: 30, risk: 38, rh: 55 },
]

const pctStyle = (val: number, min: number, max: number): CSSProperties =>
  ({ '--v2-pct': `${Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100))}%` }) as CSSProperties

export default function RiskSimulator({ initialPreset, onBandChange }: Props) {
  const start = LAB_PRESETS.find((p) => p.label === initialPreset) ?? LAB_PRESETS[0]
  const [preset, setPreset] = useState<string | null>(start.label)
  const [rh, setRh] = useState(start.rh)
  const [temp, setTemp] = useState(start.temp)
  const [hours, setHours] = useState(start.hours)
  const [showCompare, setShowCompare] = useState(true)
  const [selectedDayIdx, setSelectedDayIdx] = useState(4)

  const matchedPreset = useMemo(
    () =>
      preset
        ? LAB_PRESETS.find(
            (s) => s.label === preset && s.rh === rh && s.temp === temp && s.hours === hours,
          ) ?? null
        : null,
    [preset, rh, temp, hours],
  )

  const result = useMemo(
    () => simulateRoomRisk(rh, temp, hours, matchedPreset?.canonical ? matchedPreset.label : null),
    [rh, temp, hours, matchedPreset],
  )

  useEffect(() => {
    onBandChange?.(result.band)
  }, [result.band, onBandChange])

  // Build 48-hour MoldGuard trajectory curve + basic 65% switch comparison line
  const chart = useMemo(() => {
    const w = 360
    const h = 114
    const padX = 8
    const padY = 12
    const usableW = w - padX * 2
    const usableH = h - padY * 2

    const curve = build48HourCurve(rh, temp)
    const pts = curve.map((p) => ({
      ...p,
      x: padX + (p.hr / 48) * usableW,
      y: padY + (1 - p.sc / 100) * usableH,
    }))

    const linePath = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ')
    const areaPath = `${linePath} L ${(padX + usableW).toFixed(1)} ${(h - padY).toFixed(1)} L ${padX.toFixed(1)} ${(h - padY).toFixed(1)} Z`

    const markerX = padX + (hours / 48) * usableW
    const markerY = padY + (1 - result.index / 100) * usableH
    const actY = padY + (1 - 75 / 100) * usableH
    const watchY = padY + (1 - 50 / 100) * usableH
    const basicY = rh >= 65 ? padY + (1 - 88 / 100) * usableH : h - padY - 2

    return { w, h, padX, usableW, linePath, areaPath, markerX, markerY, actY, watchY, basicY }
  }, [rh, temp, hours, result.index])

  // 30-day illustrative Bedroom trend SVG geometry
  const trend = useMemo(() => {
    const w = 420
    const h = 112
    const padX = 12
    const padY = 14
    const usableW = w - padX * 2
    const usableH = h - padY * 2
    const pts = TREND_SERIES.map((d, idx) => ({
      ...d,
      idx,
      x: padX + (idx / (TREND_SERIES.length - 1)) * usableW,
      y: padY + (1 - d.risk / 100) * usableH,
    }))
    const line = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ')
    const area = `${line} L ${(padX + usableW).toFixed(1)} ${(h - padY).toFixed(1)} L ${padX.toFixed(1)} ${(h - padY).toFixed(1)} Z`
    const watchY = padY + (1 - 50 / 100) * usableH
    return { w, h, padX, pts, line, area, watchY }
  }, [])

  const meta = BAND_META[result.band]
  const BandIcon = meta.Icon
  const accentColor = BAND_INK[result.band]
  const belowDew = result.dewMargin < 0

  const applyPreset = (label: string) => {
    const s = LAB_PRESETS.find((item) => item.label === label)
    if (!s) return
    setPreset(s.label)
    setRh(s.rh)
    setTemp(s.temp)
    setHours(s.hours)
  }

  const radius = 82
  const arcLen = Math.PI * radius
  const dashOffset = arcLen * (1 - result.index / 100)
  const isDefaultBedroom = matchedPreset?.label === RISK_SCENARIOS[0].label

  const activeTrend = trend.pts[selectedDayIdx] ?? trend.pts[0]
  const activeTrendBand: Band =
    activeTrend.risk >= 75 ? 'Act' : activeTrend.risk >= 50 ? 'Watch' : 'Safe'

  return (
    <section
      id="v2-simulator"
      className="border-b border-[#d5e2f0] bg-white py-14 lg:py-18"
    >
      <div className="v2-shell">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="flex flex-wrap items-end justify-between gap-6"
        >
          <div className="max-w-[620px]">
            <p className="text-[12.5px] font-medium text-[#364e68]">
              Interactive Risk Lab
              <span className="mx-2 text-[#8ca3be]" aria-hidden="true">·</span>
              Live psychrometric model
            </p>
            <h2 className="mt-2 text-[clamp(1.9rem,3.4vw,2.8rem)] leading-[1.06] font-bold text-[#15385e]">
              Score the pattern, not a single spike.
            </h2>
            <p className="mt-3 text-[15.5px] leading-[1.6] text-[#425a75]">
              A hot shower pushes humidity high for minutes. Mold needs hours. Test a short shower spike against sustained dampness to see how MoldGuard avoids wasted cycles.
            </p>
          </div>

          <button
            type="button"
            disabled={isDefaultBedroom}
            onClick={() => applyPreset(RISK_SCENARIOS[0].label)}
            className="inline-flex min-h-[44px] items-center gap-1.5 px-1 text-[13px] font-medium text-[#364e68] whitespace-nowrap shrink-0 transition-colors hover:text-[#15385e] disabled:cursor-default disabled:opacity-50 disabled:hover:text-[#364e68]"
          >
            <RotateCcw className="size-3.5" strokeWidth={2} aria-hidden="true" />
            Reset to Bedroom
          </button>
        </motion.div>

        {/* Unified Precision Instrument Panel */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.14 }}
          transition={{ duration: 0.48, ease: EASE }}
          className="mt-7 overflow-hidden rounded-[20px] border border-[#d5e2f0] bg-[#f7fbff]/60"
        >
          {/* Console top bar: 4 room presets + 1-tap Shower Spike proof preset + 65% compare toggle */}
          <div className="flex flex-col gap-3 border-b border-[#e3ecf7] bg-[#eaf2fc]/55 px-5 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between lg:px-8">
            <div
              role="tablist"
              aria-label="Room presets"
              className="grid grid-cols-2 gap-1 sm:flex sm:flex-wrap sm:items-center"
            >
              {LAB_PRESETS.map((s) => {
                const active = matchedPreset?.label === s.label
                const isSpike = s.id === SHOWER_SPIKE_PRESET.id
                return (
                  <button
                    key={s.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => applyPreset(s.label)}
                    className={`relative min-h-[44px] rounded-[8px] px-3.5 py-2 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      isSpike ? 'col-span-2 sm:col-span-1' : ''
                    } ${
                      active
                        ? 'text-white'
                        : isSpike
                          ? 'border border-[#1d4ed8]/30 bg-white/80 text-[#1d4ed8] hover:border-[#1d4ed8] hover:text-[#15385e]'
                          : 'text-[#425a75] hover:text-[#15385e]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="v2-risk-preset-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-[8px] bg-[#15385e]"
                      />
                    )}
                    <span className="relative z-10">{s.label}</span>
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              aria-pressed={showCompare}
              onClick={() => setShowCompare((v) => !v)}
              className={`min-h-[44px] w-fit border-b-2 px-1 py-1 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                showCompare
                  ? 'border-[#1d4ed8] text-[#1d4ed8]'
                  : 'border-transparent text-[#425a75] hover:text-[#15385e]'
              }`}
            >
              {showCompare ? 'Comparing 65% switch' : 'Compare 65% switch'}
            </button>
          </div>

          {/* Open two-column split */}
          <div className="grid lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)]">
            {/* Left: tactile sliders + basic switch vs MoldGuard logic */}
            <div className="flex flex-col justify-between p-6 lg:border-r lg:border-[#e3ecf7] lg:p-8">
              <div className="space-y-6">
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <label htmlFor="v2-rh" className="text-[14.5px] font-medium text-[#15385e]">
                      Relative humidity
                    </label>
                    <output
                      htmlFor="v2-rh"
                      className="v2-tabular font-mono text-[20px] font-semibold text-[#1d4ed8]"
                    >
                      {rh}% <span className="text-[13px] font-normal text-[#425a75]">RH</span>
                    </output>
                  </div>
                  <div className="relative mt-2.5 flex min-h-[28px] items-center">
                    <span
                      aria-hidden="true"
                      style={{ left: `${((65 - 35) / (95 - 35)) * 100}%` }}
                      className="pointer-events-none absolute top-1/2 h-3.5 w-[2px] -translate-y-1/2 rounded-full bg-[#425a75]/45"
                    />
                    <input
                      id="v2-rh"
                      type="range"
                      min={35}
                      max={95}
                      value={rh}
                      style={pctStyle(rh, 35, 95)}
                      onChange={(e) => {
                        setPreset(null)
                        setRh(Number(e.target.value))
                      }}
                      className="v2-slider"
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-[12px] text-[#425a75]">
                    <span>35% dry</span>
                    <span>65% switch point</span>
                    <span>95% saturated</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <label htmlFor="v2-temp" className="text-[14.5px] font-medium text-[#15385e]">
                      Room temperature
                    </label>
                    <output
                      htmlFor="v2-temp"
                      className="v2-tabular font-mono text-[20px] font-semibold text-[#15385e]"
                    >
                      {temp}°C
                    </output>
                  </div>
                  <div className="mt-2.5 flex min-h-[28px] items-center">
                    <input
                      id="v2-temp"
                      type="range"
                      min={16}
                      max={38}
                      value={temp}
                      style={pctStyle(temp, 16, 38)}
                      onChange={(e) => {
                        setPreset(null)
                        setTemp(Number(e.target.value))
                      }}
                      className="v2-slider"
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-[12px] text-[#425a75]">
                    <span>16°C cool</span>
                    <span>26°C mild</span>
                    <span>38°C warm</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <label htmlFor="v2-hours" className="text-[14.5px] font-medium text-[#15385e]">
                      Duration held damp
                    </label>
                    <output
                      htmlFor="v2-hours"
                      className="v2-tabular font-mono text-[20px] font-semibold text-[#15385e]"
                    >
                      {hours}{' '}
                      <span className="text-[13px] font-normal text-[#425a75]">
                        {hours === 1 ? 'hr' : 'hrs'}
                      </span>
                    </output>
                  </div>
                  <div className="mt-2.5 flex min-h-[28px] items-center">
                    <input
                      id="v2-hours"
                      type="range"
                      min={1}
                      max={48}
                      value={hours}
                      style={pctStyle(hours, 1, 48)}
                      onChange={(e) => {
                        setPreset(null)
                        setHours(Number(e.target.value))
                      }}
                      className="v2-slider"
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-[12px] text-[#425a75]">
                    <span>1 hr spike</span>
                    <span>24 hrs</span>
                    <span>48 hrs sustained</span>
                  </div>
                </div>
              </div>

              {/* Clean hairline comparison between basic 65% switch and MoldGuard */}
              {showCompare && (
                <div className="mt-7 border-t border-[#e3ecf7] pt-5">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-[12px] font-medium text-[#425a75]">Basic 65% switch</p>
                      <p
                        className="mt-1 text-[16px] font-medium"
                        style={{ color: result.basicSwitchOn ? '#bf2d2a' : '#364e68' }}
                      >
                        {result.basicSwitchOn ? 'Fires ON immediately' : 'Stays OFF'}
                      </p>
                      <p className="mt-1 text-[12px] leading-snug text-[#425a75]">
                        Ignores duration &amp; temperature
                      </p>
                    </div>
                    <div className="border-l border-[#e3ecf7] pl-6">
                      <p className="text-[12px] font-medium text-[#1d4ed8]">MoldGuard logic</p>
                      <p
                        className="mt-1 text-[16px] font-medium"
                        style={{ color: accentColor }}
                      >
                        {result.dehumidifier}
                      </p>
                      <p className="mt-1 text-[12px] leading-snug text-[#425a75]">
                        Weights RH, warmth &amp; hours
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-[12.5px] leading-relaxed font-medium text-[#15385e]">
                    {result.falseTriggerPrevented
                      ? 'Difference: a basic 65% switch fires on brief humidity; MoldGuard stays calm until dampness persists.'
                      : result.band === 'Act' && !result.basicSwitchOn
                        ? 'Difference: warm sustained damp builds risk even below a fixed 65% threshold.'
                        : result.band === 'Act'
                          ? 'Difference: both act here, and MoldGuard logs the full trend and dew-point margin.'
                          : 'Difference: both stay at rest while room conditions sit outside the damp window.'}
                  </p>
                </div>
              )}
            </div>

            {/* Right: Live Risk Gauge + 48-hour Curve + 4-Metric Psychrometric Strip */}
            <div
              role="status"
              aria-live="polite"
              aria-atomic="true"
              className="flex flex-col justify-between bg-white p-6 lg:p-8"
            >
              <div className="flex items-center justify-between gap-4">
                <p className="text-[13px] font-medium text-[#364e68]">
                  {matchedPreset ? `${matchedPreset.label} · Sample preset` : 'Custom room profile'}
                </p>
                <span
                  className="inline-flex items-center gap-1.5 text-[14px] font-medium"
                  style={{ color: accentColor }}
                >
                  <BandIcon className="size-4" strokeWidth={2} aria-hidden="true" />
                  {meta.label}
                </span>
              </div>

              {/* Semicircular gauge */}
              <div className="relative mx-auto mt-3 flex w-full max-w-[232px] flex-col items-center">
                <svg viewBox="0 0 220 124" className="w-full overflow-visible" aria-hidden="true">
                  <path
                    d="M 28 112 A 82 82 0 0 1 192 112"
                    fill="none"
                    stroke="#e3ecf7"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />
                  <motion.path
                    d="M 28 112 A 82 82 0 0 1 192 112"
                    fill="none"
                    stroke={accentColor}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={arcLen}
                    animate={{ strokeDashoffset: dashOffset }}
                    transition={{ type: 'spring', stiffness: 180, damping: 26 }}
                  />
                </svg>

                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center">
                  <motion.span
                    key={result.index}
                    initial={{ opacity: 0.6, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16 }}
                    className="v2-tabular font-display text-[50px] leading-none font-bold text-[#15385e]"
                  >
                    {result.index}
                  </motion.span>
                  <span className="mt-1 text-[12px] text-[#425a75]">Risk index · out of 100</span>
                </div>
              </div>

              {/* Live 48-hour progression chart */}
              <div className="mt-5 border-t border-[#e3ecf7] pt-4">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-medium text-[#15385e]">48-hour risk trajectory</span>
                  <span className="flex items-center gap-3 text-[#425a75]">
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="inline-block h-[2px] w-3 rounded-full"
                        style={{ backgroundColor: accentColor }}
                      />
                      MoldGuard
                    </span>
                    {showCompare && (
                      <span className="inline-flex items-center gap-1">
                        <span className="inline-block w-3 border-t border-dashed border-[#425a75]" />
                        65% switch
                      </span>
                    )}
                  </span>
                </div>

                <svg
                  viewBox={`0 0 ${chart.w} ${chart.h}`}
                  className="mt-2 aspect-[360/114] w-full overflow-visible"
                  role="img"
                  aria-label={`48-hour risk curve at ${rh}% humidity and ${temp} degrees Celsius, currently ${result.index} out of 100 (${result.band}) at ${hours} hours`}
                >
                  <rect
                    x={chart.padX}
                    y={12}
                    width={chart.usableW}
                    height={chart.actY - 12}
                    fill="#bf2d2a"
                    fillOpacity="0.06"
                  />
                  <rect
                    x={chart.padX}
                    y={chart.actY}
                    width={chart.usableW}
                    height={chart.watchY - chart.actY}
                    fill="#9c6200"
                    fillOpacity="0.05"
                  />
                  <line
                    x1={chart.padX}
                    y1={chart.actY}
                    x2={chart.padX + chart.usableW}
                    y2={chart.actY}
                    stroke="#bf2d2a"
                    strokeOpacity="0.35"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1={chart.padX}
                    y1={chart.watchY}
                    x2={chart.padX + chart.usableW}
                    y2={chart.watchY}
                    stroke="#9c6200"
                    strokeOpacity="0.35"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={chart.padX + chart.usableW - 2}
                    y={chart.actY - 3}
                    textAnchor="end"
                    fill="#bf2d2a"
                    fontSize="12"
                    fontFamily="var(--font-mono)"
                  >
                    Act 75
                  </text>
                  <text
                    x={chart.padX + chart.usableW - 2}
                    y={chart.watchY - 3}
                    textAnchor="end"
                    fill="#9c6200"
                    fontSize="12"
                    fontFamily="var(--font-mono)"
                  >
                    Watch 50
                  </text>

                  {showCompare && (
                    <line
                      x1={chart.padX}
                      y1={chart.basicY}
                      x2={chart.padX + chart.usableW}
                      y2={chart.basicY}
                      stroke="#425a75"
                      strokeOpacity="0.6"
                      strokeWidth="1.4"
                      strokeDasharray="4 4"
                    />
                  )}

                  <path d={chart.areaPath} fill={accentColor} fillOpacity="0.1" />
                  <path
                    d={chart.linePath}
                    fill="none"
                    stroke={accentColor}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  <line
                    x1={chart.markerX}
                    y1={12}
                    x2={chart.markerX}
                    y2={chart.h - 12}
                    stroke="#15385e"
                    strokeOpacity="0.24"
                    strokeDasharray="2 3"
                  />
                  <circle
                    cx={chart.markerX}
                    cy={chart.markerY}
                    r="5.5"
                    fill={accentColor}
                    stroke="#ffffff"
                    strokeWidth="2.5"
                  />
                </svg>

                <div className="flex justify-between text-[12px] text-[#425a75] v2-tabular">
                  <span>1h</span>
                  <span>12h</span>
                  <span>24h</span>
                  <span>36h</span>
                  <span>48h</span>
                </div>
              </div>

              {/* Live 4-metric psychrometric readout strip */}
              <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4 border-t border-[#e3ecf7] pt-4 sm:grid-cols-4">
                <div>
                  <dt className="text-[12px] text-[#425a75]">Dew point</dt>
                  <dd className="mt-0.5 v2-tabular font-mono text-[16px] font-semibold text-[#15385e]">
                    {result.dewPointC}°C
                  </dd>
                </div>
                <div className="border-l border-[#e3ecf7] pl-4">
                  <dt className="text-[12px] text-[#425a75]">Dew margin</dt>
                  <dd
                    className="mt-0.5 v2-tabular font-mono text-[16px] font-semibold"
                    style={{ color: belowDew ? '#bf2d2a' : '#15385e' }}
                  >
                    {result.dewMargin > 0 ? `+${result.dewMargin}°C` : `${result.dewMargin}°C`}
                  </dd>
                </div>
                <div className="sm:border-l sm:border-[#e3ecf7] sm:pl-4">
                  <dt className="text-[12px] text-[#425a75]">Dehumidifier</dt>
                  <dd
                    className="mt-0.5 text-[14.5px] font-medium"
                    style={{ color: accentColor }}
                  >
                    {result.dehumidifier}
                  </dd>
                </div>
                <div className="border-l border-[#e3ecf7] pl-4">
                  <dt className="text-[12px] text-[#425a75]">1 L tank est.</dt>
                  <dd className="mt-0.5 v2-tabular font-mono text-[13.5px] font-medium text-[#15385e]">
                    {result.estTankDays}
                  </dd>
                </div>
              </dl>

              <AnimatePresence mode="wait">
                <motion.p
                  key={result.note}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="mt-4 border-t border-[#e3ecf7] pt-3.5 text-[13.5px] leading-[1.58] text-[#364e68]"
                >
                  {result.note}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
        </motion.div>

        {/* Compact Asymmetric Proof Band: Interactive 30-day Bedroom Trend + 4 Real-Room Problem Truths */}
        <div className="mt-12 grid gap-10 border-t border-[#e3ecf7] pt-11 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-14">
          {/* Interactive 30-day illustrative Bedroom trend */}
          <div>
            <p className="text-[12.5px] font-medium text-[#364e68]">
              {WHAT_IT_DOES.analytics.sample} · {WHAT_IT_DOES.analytics.rangeNote}
            </p>
            <h3 className="mt-1.5 text-[22px] leading-[1.18] text-[#15385e]">
              {WHAT_IT_DOES.analytics.title}
            </h3>
            <p className="mt-2 text-[14.5px] leading-[1.6] text-[#425a75]">
              {WHAT_IT_DOES.analytics.body}
            </p>

            <div className="mt-5 border-t border-[#e3ecf7] pt-4">
              <div className="flex items-baseline justify-between gap-3 text-[13px] v2-tabular">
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
                className="mt-2 aspect-[420/112] w-full overflow-visible"
                role="group"
                aria-label="Illustrative 30-day Bedroom mold risk trend. Hover, tap, or focus points to inspect daily readings."
              >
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
                  fontSize="12"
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
                  const active = p.idx === selectedDayIdx
                  const band: Band = p.risk >= 75 ? 'Act' : p.risk >= 50 ? 'Watch' : 'Safe'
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
                        onMouseEnter={() => setSelectedDayIdx(p.idx)}
                        onFocus={() => setSelectedDayIdx(p.idx)}
                        onClick={() => setSelectedDayIdx(p.idx)}
                        onKeyDown={(e) => {
                          if (e.key === 'ArrowRight') {
                            e.preventDefault()
                            setSelectedDayIdx((idx) => Math.min(trend.pts.length - 1, idx + 1))
                          } else if (e.key === 'ArrowLeft') {
                            e.preventDefault()
                            setSelectedDayIdx((idx) => Math.max(0, idx - 1))
                          }
                        }}
                      />
                    </g>
                  )
                })}
              </svg>

              <div className="flex justify-between text-[12px] text-[#425a75] v2-tabular">
                <span>Day 1</span>
                <span>Day 10</span>
                <span>Day 20</span>
                <span>Day 30</span>
              </div>
            </div>
          </div>

          {/* 4 grounded damp-room problem truths (clean typographic grid, zero AI stock photos) */}
          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {PROBLEM.items.map((item) => (
              <div key={item.n} className="border-t border-[#d5e2f0] pt-4">
                <span className="v2-tabular font-mono text-[12px] font-medium text-[#1d4ed8]">
                  {item.n}
                </span>
                <h3 className="mt-1.5 text-[16.5px] leading-snug text-[#15385e]">{item.title}</h3>
                <p className="mt-1 text-[13.5px] leading-relaxed text-[#425a75]">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
