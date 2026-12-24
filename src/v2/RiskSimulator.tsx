import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { motion } from 'motion/react'
import { AlertTriangle, ArrowLeftRight, CheckCircle2, Flame, RotateCcw } from 'lucide-react'
import { PROBLEM, RISK_SCENARIOS, type Band } from '../content'
import {
  LAB_PRESETS,
  SHOWER_SPIKE_PRESET,
  bandForScore,
  build48HourCurve,
  simulateRoomRisk,
} from './riskModel'

type Props = {
  onBandChange?: (band: Band, index: number) => void
}

const EASE = [0.22, 1, 0.36, 1] as const

const BAND_META: Record<Band, { color: string; Icon: typeof CheckCircle2; bg: string }> = {
  Safe: { color: '#177069', Icon: CheckCircle2, bg: 'rgba(23, 112, 105, 0.09)' },
  Watch: { color: '#9c6200', Icon: AlertTriangle, bg: 'rgba(156, 98, 0, 0.1)' },
  Act: { color: '#bf2d2a', Icon: Flame, bg: 'rgba(191, 45, 42, 0.09)' },
}

const TREND_DAYS = [
  { day: 1, rh: 52, risk: 31 },
  { day: 4, rh: 55, risk: 36 },
  { day: 8, rh: 58, risk: 41 },
  { day: 12, rh: 68, risk: 58 },
  { day: 16, rh: 75, risk: 74 },
  { day: 19, rh: 70, risk: 63 },
  { day: 23, rh: 60, risk: 45 },
  { day: 27, rh: 56, risk: 38 },
  { day: 30, rh: 54, risk: 35 },
]

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function describeArc(cx: number, cy: number, r: number, start: number, end: number) {
  const s = polar(cx, cy, r, start)
  const e = polar(cx, cy, r, end)
  const large = end - start > 180 ? 1 : 0
  return `M ${s.x.toFixed(1)} ${s.y.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${e.x.toFixed(1)} ${e.y.toFixed(1)}`
}

export default function RiskSimulator({ onBandChange }: Props) {
  const [rh, setRh] = useState(RISK_SCENARIOS[0].rh)
  const [temp, setTemp] = useState(RISK_SCENARIOS[0].temp)
  const [hours, setHours] = useState(RISK_SCENARIOS[0].hours)
  const [showCompare, setShowCompare] = useState(true)
  const [selectedDayIdx, setSelectedDayIdx] = useState(4)

  const matchedPreset = useMemo(
    () => LAB_PRESETS.find((s) => s.rh === rh && s.temp === temp && s.hours === hours) ?? null,
    [rh, temp, hours],
  )

  const result = useMemo(
    () => simulateRoomRisk(rh, temp, hours, matchedPreset?.canonical ? matchedPreset.label : null),
    [rh, temp, hours, matchedPreset],
  )
  const curve = useMemo(() => build48HourCurve(rh, temp), [rh, temp])
  const moldGuardOn = result.dehumidifier === 'Active drying'

  useEffect(() => {
    onBandChange?.(result.band, result.index)
  }, [result.band, result.index, onBandChange])

  const meta = BAND_META[result.band]
  const BandIcon = meta.Icon

  const applyPreset = (label: string) => {
    const p = LAB_PRESETS.find((s) => s.label === label)
    if (!p) return
    setRh(p.rh)
    setTemp(p.temp)
    setHours(p.hours)
  }

  const isShowerSpike = matchedPreset?.id === SHOWER_SPIKE_PRESET.id
  const toggleSpikeVsDamp = () => {
    if (isShowerSpike) {
      applyPreset('Closet')
    } else {
      applyPreset(SHOWER_SPIKE_PRESET.label)
    }
  }

  const isDefaultBedroom =
    rh === RISK_SCENARIOS[0].rh &&
    temp === RISK_SCENARIOS[0].temp &&
    hours === RISK_SCENARIOS[0].hours

  // 48-hour oscilloscope trajectory geometry
  const W = 520
  const H = 132
  const padX = 14
  const padY = 14
  const plotW = W - padX * 2
  const plotH = H - padY * 2
  const xForH = (h: number) => padX + ((h - 1) / 47) * plotW
  const yForS = (s: number) => padY + (1 - s / 100) * plotH

  const linePath = curve
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xForH(p.hr).toFixed(1)} ${yForS(p.sc).toFixed(1)}`)
    .join(' ')
  const areaPath = `${linePath} L ${xForH(48).toFixed(1)} ${(padY + plotH).toFixed(1)} L ${xForH(1).toFixed(1)} ${(padY + plotH).toFixed(1)} Z`

  const basicY = yForS(result.basicSwitchOn ? 92 : 6)
  const curX = xForH(hours)
  const curY = yForS(result.index)
  const gaugeAngle = -112 + (result.index / 100) * 224

  // 30-day illustrative Bedroom trend geometry
  const TW = 460
  const TH = 114
  const txFor = (day: number) => 18 + ((day - 1) / 29) * (TW - 36)
  const tyFor = (risk: number) => 14 + (1 - risk / 100) * (TH - 28)
  const trendPath = TREND_DAYS.map(
    (p, i) => `${i === 0 ? 'M' : 'L'} ${txFor(p.day).toFixed(1)} ${tyFor(p.risk).toFixed(1)}`,
  ).join(' ')
  const trendArea = `${trendPath} L ${txFor(30).toFixed(1)} ${(TH - 14).toFixed(1)} L ${txFor(1).toFixed(1)} ${(TH - 14).toFixed(1)} Z`
  const activeTrend = TREND_DAYS[selectedDayIdx]
  const activeTrendBand = bandForScore(activeTrend.risk)

  return (
    <section
      id="v2-simulator"
      className="border-b border-[#d5e2f0] bg-[#f7fbff] py-16 text-[#15385e] lg:py-22"
    >
      <div className="v2-shell">
        {/* Top Swiss Editorial Intro */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="grid gap-8 lg:grid-cols-12 lg:items-end"
        >
          <div className="lg:col-span-7">
            <p className="font-mono text-[12px] tracking-[0.02em] text-[#425a75]">
              <span>01</span>
              <span className="mx-2 text-[#8ba4c0]" aria-hidden="true">/</span>
              <span>Psychrometric Risk Lab</span>
            </p>
            <h2 className="mt-3 text-[clamp(2.1rem,3.8vw,3.3rem)] leading-[1.04] font-bold text-[#15385e]">
              Score the pattern, not a single spike.
            </h2>
            <p className="mt-4 max-w-[56ch] text-[16px] leading-[1.6] text-[#425a75]">
              A hot shower pushes humidity past 80% for minutes. Mold needs sustained hours. Compare a brief shower spike against lingering dampness below.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:col-span-5 lg:justify-end">
            <button
              type="button"
              onClick={toggleSpikeVsDamp}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border border-[#1d4ed8]/35 bg-[#eaf2fc] px-3.5 text-[13px] font-medium text-[#15385e] whitespace-nowrap shrink-0 transition-colors hover:border-[#1d4ed8] hover:bg-white"
            >
              <ArrowLeftRight className="size-3.5 text-[#1d4ed8]" strokeWidth={2} aria-hidden="true" />
              <span>{isShowerSpike ? 'Compare: 26h lingering damp' : 'Compare: 1h shower spike'}</span>
            </button>

            <button
              type="button"
              disabled={isDefaultBedroom}
              onClick={() => applyPreset(RISK_SCENARIOS[0].label)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border border-[#b5cae2] bg-white px-3.5 text-[13px] font-medium text-[#15385e] whitespace-nowrap shrink-0 transition-colors hover:border-[#15385e] disabled:cursor-default disabled:opacity-45"
            >
              <RotateCcw className="size-3.5" strokeWidth={2} aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </motion.div>

        {/* Machined MoldGuard Laboratory Instrument Deck */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.46, ease: EASE }}
          className="mt-9 border border-[#d5e2f0] bg-white"
        >
          {/* Instrument top rail: 5 room presets + 65% switch comparison toggle */}
          <div className="flex flex-col gap-3 border-b border-[#d5e2f0] bg-[#eaf2fc]/70 px-5 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between lg:px-8">
            <div
              role="tablist"
              aria-label="Room presets"
              className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center"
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
                    className={`relative min-h-[44px] rounded-[4px] px-3.5 py-2 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      isSpike ? 'col-span-2 sm:col-span-1' : ''
                    } ${
                      active
                        ? 'bg-[#15385e] text-white'
                        : isSpike
                          ? 'border border-[#1d4ed8]/35 bg-white text-[#1d4ed8] hover:border-[#1d4ed8]'
                          : 'text-[#425a75] hover:bg-white hover:text-[#15385e]'
                    }`}
                  >
                    <span>{s.label}</span>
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

          {/* Main Instrument Split: Left Machined Faders / Right Live Readout & 48h Oscilloscope */}
          <div className="grid lg:grid-cols-12">
            {/* Left 6 cols: Tactile Faders + Side-by-Side Logic Verdict */}
            <div className="flex flex-col justify-between p-6 lg:col-span-6 lg:border-r lg:border-[#d5e2f0] lg:p-8">
              <div className="space-y-8">
                {/* Relative Humidity */}
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <label htmlFor="v2-rh" className="text-[14px] font-medium text-[#15385e]">
                      Relative humidity
                    </label>
                    <output
                      htmlFor="v2-rh"
                      className="v2-tabular font-mono text-[22px] leading-none font-semibold text-[#15385e]"
                    >
                      {rh}%
                      <span className="ml-1.5 text-[12px] font-normal text-[#425a75]">RH</span>
                    </output>
                  </div>
                  <div className="relative mt-4 flex h-[34px] items-center">
                    {showCompare && (
                      <span
                        aria-hidden="true"
                        style={{ left: `${((65 - 35) / 60) * 100}%` }}
                        className="pointer-events-none absolute top-1/2 h-4 w-[1.5px] -translate-y-1/2 bg-[#15385e]/45"
                      />
                    )}
                    <input
                      id="v2-rh"
                      type="range"
                      min={35}
                      max={95}
                      step={1}
                      value={rh}
                      onChange={(e) => setRh(Number(e.target.value))}
                      aria-valuetext={`${rh} percent relative humidity`}
                      className="v2-slider"
                      style={{ '--v2-pct': `${((rh - 35) / 60) * 100}%` } as CSSProperties}
                    />
                  </div>
                  <div className="mt-1 flex justify-between font-mono text-[12px] text-[#425a75] v2-tabular">
                    <span>35% dry</span>
                    <span>65% basic switch</span>
                    <span>95% saturated</span>
                  </div>
                </div>

                {/* Room Temperature */}
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <label htmlFor="v2-temp" className="text-[14px] font-medium text-[#15385e]">
                      Room temperature
                    </label>
                    <output
                      htmlFor="v2-temp"
                      className="v2-tabular font-mono text-[22px] leading-none font-semibold text-[#15385e]"
                    >
                      {temp}°C
                    </output>
                  </div>
                  <div className="mt-4 flex h-[34px] items-center">
                    <input
                      id="v2-temp"
                      type="range"
                      min={16}
                      max={38}
                      step={1}
                      value={temp}
                      onChange={(e) => setTemp(Number(e.target.value))}
                      aria-valuetext={`${temp} degrees Celsius`}
                      className="v2-slider"
                      style={{ '--v2-pct': `${((temp - 16) / 22) * 100}%` } as CSSProperties}
                    />
                  </div>
                  <div className="mt-1 flex justify-between font-mono text-[12px] text-[#425a75] v2-tabular">
                    <span>16°C cool</span>
                    <span>26°C mild</span>
                    <span>38°C warm</span>
                  </div>
                </div>

                {/* Duration Held Damp */}
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <label htmlFor="v2-hours" className="text-[14px] font-medium text-[#15385e]">
                      Duration held damp
                    </label>
                    <output
                      htmlFor="v2-hours"
                      className="v2-tabular font-mono text-[22px] leading-none font-semibold text-[#15385e]"
                    >
                      {hours}
                      <span className="ml-1.5 text-[12px] font-normal text-[#425a75]">
                        {hours === 1 ? 'hr' : 'hrs'}
                      </span>
                    </output>
                  </div>
                  <div className="mt-4 flex h-[34px] items-center">
                    <input
                      id="v2-hours"
                      type="range"
                      min={1}
                      max={48}
                      step={1}
                      value={hours}
                      onChange={(e) => setHours(Number(e.target.value))}
                      aria-valuetext={`${hours} ${hours === 1 ? 'hour' : 'hours'} held damp`}
                      className="v2-slider"
                      style={{ '--v2-pct': `${((hours - 1) / 47) * 100}%` } as CSSProperties}
                    />
                  </div>
                  <div className="mt-1 flex justify-between font-mono text-[12px] text-[#425a75] v2-tabular">
                    <span>1 hr spike</span>
                    <span>24 hrs</span>
                    <span>48 hrs sustained</span>
                  </div>
                </div>
              </div>

              {/* Clean Hairline Comparison Verdict (Zero Nested Cards) */}
              {showCompare && (
                <div className="mt-9 border-t border-[#d5e2f0] pt-5">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="font-mono text-[12px] text-[#425a75]">Basic 65% switch</p>
                      <p
                        className={`mt-1.5 text-[15px] font-semibold ${
                          result.basicSwitchOn ? 'text-[#bf2d2a]' : 'text-[#425a75]'
                        }`}
                      >
                        {result.basicSwitchOn ? 'Fires ON immediately' : 'Stays OFF'}
                      </p>
                      <p className="mt-1 text-[12.5px] leading-snug text-[#425a75]">
                        Ignores duration &amp; temperature
                      </p>
                    </div>
                    <div className="border-l border-[#d5e2f0] pl-5">
                      <p className="font-mono text-[12px] text-[#1d4ed8]">MoldGuard logic</p>
                      <p className="mt-1.5 text-[15px] font-semibold" style={{ color: meta.color }}>
                        {result.dehumidifier}
                      </p>
                      <p className="mt-1 text-[12.5px] leading-snug text-[#425a75]">
                        Weights RH, warmth &amp; hours
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 text-[13px] leading-relaxed text-[#15385e]">
                    <span className="font-semibold">Verdict: </span>
                    {result.basicSwitchOn && !moldGuardOn
                      ? 'a basic 65% switch triggers on brief moisture; MoldGuard waits until dampness persists.'
                      : moldGuardOn
                        ? 'sustained warm dampness crosses the risk band — MoldGuard runs the dehumidifier automatically.'
                        : 'both remain in standby while room air sits outside the mold window.'}
                  </p>
                </div>
              )}
            </div>

            {/* Right 6 cols: Monumental Risk Index Dial + 48h Trajectory + 4-Metric Telemetry Strip */}
            <div className="flex flex-col justify-between border-t border-[#d5e2f0] bg-[#f7fbff]/75 p-6 lg:col-span-6 lg:border-t-0 lg:p-8">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[12px] text-[#425a75]">
                    {matchedPreset ? `${matchedPreset.label} · Sample preset` : 'Custom room reading'}
                  </span>
                  <span
                    className="inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-[13px] font-semibold"
                    style={{ color: meta.color, backgroundColor: meta.bg }}
                  >
                    <BandIcon className="size-4" strokeWidth={2.2} aria-hidden="true" />
                    <span>{result.band}</span>
                  </span>
                </div>

                {/* Precision Radial Index Readout */}
                <div className="mt-4 flex flex-col items-center">
                  <svg
                    viewBox="0 0 240 136"
                    className="h-auto w-[228px] max-w-full"
                    aria-hidden="true"
                  >
                    <path
                      d={describeArc(120, 114, 88, -112, 112)}
                      fill="none"
                      stroke="#d5e2f0"
                      strokeWidth="12"
                      strokeLinecap="butt"
                    />
                    <path
                      d={describeArc(120, 114, 88, -112, Math.max(-108, gaugeAngle))}
                      fill="none"
                      stroke={meta.color}
                      strokeWidth="12"
                      strokeLinecap="butt"
                      className="transition-[stroke] duration-200"
                    />
                  </svg>
                  <div className="-mt-[62px] text-center" aria-live="polite" aria-atomic="true">
                    <span className="sr-only">
                      Mold Risk Index {result.index} out of 100, {result.band} band, dehumidifier {result.dehumidifier}.
                    </span>
                    <div className="v2-tabular font-display text-[50px] leading-none font-bold text-[#15385e]">
                      {result.index}
                    </div>
                    <div className="mt-3 font-mono text-[12px] text-[#425a75]">
                      Risk index · out of 100
                    </div>
                  </div>
                </div>

                {/* 48-Hour Oscilloscope Trajectory */}
                <div className="mt-7 border-t border-[#d5e2f0] pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                    <span className="font-mono font-medium text-[#15385e]">48-hour risk trajectory</span>
                    <div className="flex items-center gap-4 text-[#425a75]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-[2px] w-3.5" style={{ backgroundColor: meta.color }} />
                        MoldGuard
                      </span>
                      {showCompare && (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-0 w-3.5 border-t-[1.5px] border-dashed border-[#425a75]" />
                          65% switch
                        </span>
                      )}
                    </div>
                  </div>

                  <svg
                    viewBox={`0 0 ${W} ${H}`}
                    className="mt-2.5 h-[132px] w-full overflow-visible"
                    role="img"
                    aria-label={`48-hour risk curve at ${rh}% humidity and ${temp} degrees Celsius, currently ${result.index} out of 100 (${result.band}) at ${hours} hours`}
                  >
                    <rect
                      x={padX}
                      y={padY}
                      width={plotW}
                      height={yForS(75) - padY}
                      fill="rgba(191, 45, 42, 0.05)"
                    />
                    <rect
                      x={padX}
                      y={yForS(75)}
                      width={plotW}
                      height={yForS(50) - yForS(75)}
                      fill="rgba(156, 98, 0, 0.05)"
                    />
                    <line
                      x1={padX}
                      x2={W - padX}
                      y1={yForS(75)}
                      y2={yForS(75)}
                      stroke="rgba(191, 45, 42, 0.35)"
                      strokeDasharray="3 4"
                    />
                    <line
                      x1={padX}
                      x2={W - padX}
                      y1={yForS(50)}
                      y2={yForS(50)}
                      stroke="rgba(156, 98, 0, 0.35)"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={W - padX - 4}
                      y={yForS(75) - 4}
                      textAnchor="end"
                      fill="#bf2d2a"
                      fontSize="12"
                      fontFamily="var(--font-mono)"
                    >
                      Act 75
                    </text>
                    <text
                      x={W - padX - 4}
                      y={yForS(50) + 12}
                      textAnchor="end"
                      fill="#9c6200"
                      fontSize="12"
                      fontFamily="var(--font-mono)"
                    >
                      Watch 50
                    </text>

                    {showCompare && (
                      <line
                        x1={padX}
                        x2={W - padX}
                        y1={basicY}
                        y2={basicY}
                        stroke="#425a75"
                        strokeWidth="1.5"
                        strokeDasharray="5 4"
                      />
                    )}

                    <path d={areaPath} fill={meta.color} fillOpacity="0.1" />
                    <path
                      d={linePath}
                      fill="none"
                      stroke={meta.color}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    <line
                      x1={curX}
                      x2={curX}
                      y1={padY}
                      y2={padY + plotH}
                      stroke="rgba(21, 56, 94, 0.25)"
                      strokeDasharray="2 3"
                    />
                    <circle cx={curX} cy={curY} r="5.5" fill={meta.color} stroke="#ffffff" strokeWidth="2.2" />
                  </svg>

                  <div className="flex justify-between px-3 font-mono text-[12px] text-[#425a75] v2-tabular">
                    <span>1h</span>
                    <span>12h</span>
                    <span>24h</span>
                    <span>36h</span>
                    <span>48h</span>
                  </div>
                </div>
              </div>

              {/* 4-Metric Psychrometric Telemetry Bar */}
              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#d5e2f0] pt-4 sm:grid-cols-4">
                <div>
                  <p className="font-mono text-[12px] text-[#425a75]">Dew point</p>
                  <p className="mt-1 v2-tabular font-mono text-[15px] font-semibold text-[#15385e]">
                    {result.dewPointC.toFixed(1)}°C
                  </p>
                </div>
                <div className="border-l border-[#d5e2f0] pl-3">
                  <p className="font-mono text-[12px] text-[#425a75]">Dew margin</p>
                  <p className="mt-1 v2-tabular font-mono text-[15px] font-semibold text-[#15385e]">
                    {result.dewMargin >= 0 ? '+' : ''}
                    {result.dewMargin.toFixed(1)}°C
                  </p>
                </div>
                <div className="sm:border-l sm:border-[#d5e2f0] sm:pl-3">
                  <p className="font-mono text-[12px] text-[#425a75]">Dehumidifier</p>
                  <p className="mt-1 text-[14.5px] font-semibold" style={{ color: meta.color }}>
                    {result.dehumidifier}
                  </p>
                </div>
                <div className="border-l border-[#d5e2f0] pl-3">
                  <p className="font-mono text-[12px] text-[#425a75]">1 L tank est.</p>
                  <p className="mt-1 v2-tabular font-mono text-[14px] font-semibold text-[#15385e]">
                    {result.estTankDays}
                  </p>
                </div>
              </div>

              <p className="mt-4 border-t border-[#d5e2f0] pt-3.5 text-[13.5px] leading-relaxed text-[#425a75]">
                {result.note}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Grounded Architectural Proof Band: 30-Day Bedroom Log + 4 Unboxed Problem Truths */}
        <div className="mt-12 grid gap-10 border-t border-[#d5e2f0] pt-10 lg:grid-cols-12 lg:gap-12">
          {/* Left 5 cols: Interactive 30-Day Illustrative Bedroom Log */}
          <div className="lg:col-span-5">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <p className="font-mono text-[12px] text-[#425a75]">30-day illustrative log · Bedroom</p>
                <h3 className="mt-1 text-[20px] font-[650] text-[#15385e]">
                  A single damp week builds risk slowly.
                </h3>
              </div>
              <span
                className="font-mono text-[12.5px] font-semibold v2-tabular"
                style={{ color: BAND_META[activeTrendBand].color }}
              >
                Day {activeTrend.day} · {activeTrend.risk} {activeTrendBand}
              </span>
            </div>

            <div className="mt-4 border border-[#d5e2f0] bg-white p-4">
              <svg
                viewBox={`0 0 ${TW} ${TH}`}
                className="h-[114px] w-full overflow-visible"
                role="group"
                aria-label="Illustrative 30-day Bedroom mold risk trend. Hover, tap, or focus points to inspect daily readings."
              >
                <line
                  x1={18}
                  x2={TW - 18}
                  y1={tyFor(75)}
                  y2={tyFor(75)}
                  stroke="rgba(191, 45, 42, 0.3)"
                  strokeDasharray="3 4"
                />
                <line
                  x1={18}
                  x2={TW - 18}
                  y1={tyFor(50)}
                  y2={tyFor(50)}
                  stroke="rgba(156, 98, 0, 0.3)"
                  strokeDasharray="3 4"
                />
                <path d={trendArea} fill="#1d4ed8" fillOpacity="0.08" />
                <path
                  d={trendPath}
                  fill="none"
                  stroke="#15385e"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {TREND_DAYS.map((p, i) => {
                  const cx = txFor(p.day)
                  const cy = tyFor(p.risk)
                  const on = i === selectedDayIdx
                  const b = bandForScore(p.risk)
                  const col = BAND_META[b].color
                  return (
                    <g key={p.day}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={16}
                        fill="transparent"
                        className="cursor-pointer"
                        role="button"
                        tabIndex={0}
                        aria-label={`Day ${p.day}: ${p.rh}% RH, risk ${p.risk}/100 ${b}`}
                        onMouseEnter={() => setSelectedDayIdx(i)}
                        onFocus={() => setSelectedDayIdx(i)}
                        onClick={() => setSelectedDayIdx(i)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            setSelectedDayIdx(i)
                          }
                        }}
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={on ? 5.5 : 3.5}
                        fill={on ? col : '#ffffff'}
                        stroke={col}
                        strokeWidth={on ? 2.2 : 1.8}
                        className="pointer-events-none"
                      />
                    </g>
                  )
                })}
              </svg>
              <div className="mt-2 flex items-center justify-between font-mono text-[12px] text-[#425a75] v2-tabular">
                <span>Day 1</span>
                <span>Day {activeTrend.day}: {activeTrend.rh}% RH</span>
                <span>Day 30</span>
              </div>
            </div>
          </div>

          {/* Right 7 cols: 2×2 Swiss Hairline Grid of Grounded Problem Truths */}
          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:col-span-7">
            {PROBLEM.items.map((item, idx) => (
              <div
                key={item.title}
                className="border-t border-[#d5e2f0] pt-4"
              >
                <p className="font-mono text-[12px] text-[#1d4ed8]">0{idx + 1}</p>
                <h3 className="mt-1.5 text-[16.5px] leading-snug font-[650] text-[#15385e]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#425a75]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
