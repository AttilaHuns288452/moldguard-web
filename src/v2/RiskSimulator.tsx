import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { motion, useSpring, useTransform } from 'motion/react'
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Droplets, Flame } from 'lucide-react'
import { PROBLEM, RISK_SCENARIOS, type Band } from '../content'
import { useReducedMotion } from '../lib/motion'
import {
  LAB_PRESETS,
  SHOWER_SPIKE_PRESET,
  TREND_DAYS_SAMPLE,
  bandForScore,
  build48HourCurve,
  simulateRoomRisk,
} from './riskModel'
import type { V2LiveTelemetry, V2Theme } from './V2App'

type Props = {
  theme: V2Theme
  onTelemetryChange?: (telemetry: V2LiveTelemetry) => void
}

const BAND_COLORS: Record<V2Theme, Record<Band, string>> = {
  light: {
    Safe: '#0f635c',
    Watch: '#854d00',
    Act: '#b32422',
  },
  dark: {
    Safe: '#5eead4',
    Watch: '#fbbf24',
    Act: '#fca5a5',
  },
}

const BAND_ICONS: Record<Band, typeof CheckCircle2> = {
  Safe: CheckCircle2,
  Watch: AlertTriangle,
  Act: Flame,
}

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

const FULL_GAUGE_ARC = describeArc(120, 114, 88, -112, 112)

function AnimatedScore({ value, reduced }: { value: number; reduced: boolean }) {
  const spring = useSpring(value, { stiffness: 180, damping: 24, mass: 0.7 })
  const rounded = useTransform(spring, (latest) => Math.round(latest))

  useEffect(() => {
    if (reduced) spring.jump(value)
    else spring.set(value)
  }, [spring, value, reduced])

  if (reduced) return <span aria-hidden="true">{value}</span>
  return <motion.span aria-hidden="true">{rounded}</motion.span>
}

export default function RiskSimulator({ theme, onTelemetryChange }: Props) {
  const reducedMotion = useReducedMotion()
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
    () => simulateRoomRisk(rh, temp, hours, matchedPreset?.label ?? null),
    [rh, temp, hours, matchedPreset],
  )
  const curve = useMemo(() => build48HourCurve(rh, temp), [rh, temp])
  const moldGuardOn = result.dehumidifier === 'Active drying'

  useEffect(() => {
    onTelemetryChange?.({
      rh,
      tempC: temp,
      hours,
      riskIndex: result.index,
      riskBand: result.band,
      dewPointC: result.dewPointC,
      dewSpreadC: result.dewSpreadC,
      dehumidifierState: result.dehumidifier,
      tankStatus: result.tankStatus,
      presetLabel: matchedPreset?.label ?? 'Custom room',
      roomName: matchedPreset?.roomName ?? 'Your room',
    })
  }, [rh, temp, hours, result, matchedPreset, onTelemetryChange])

  const palette = BAND_COLORS[theme]
  const activeColor = palette[result.band]
  const BandIcon = BAND_ICONS[result.band]
  const isDark = theme === 'dark'

  const applyPreset = (label: string) => {
    const p = LAB_PRESETS.find((s) => s.label === label)
    if (!p) return
    setRh(p.rh)
    setTemp(p.temp)
    setHours(p.hours)
  }

  // 48-hour trajectory plot geometry (no SVG text; real 12px HTML band labels sit in right column)
  const W = 480
  const H = 116
  const padX = 12
  const padY = 10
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

  // 30-day illustrative Bedroom trend plot geometry
  const TW = 420
  const TH = 112
  const tPadX = 14
  const txFor = (day: number) => tPadX + ((day - 1) / 29) * (TW - tPadX * 2)
  const tyFor = (risk: number) => 12 + (1 - risk / 100) * (TH - 24)
  const trendPath = TREND_DAYS_SAMPLE.map(
    (p, i) => `${i === 0 ? 'M' : 'L'} ${txFor(p.day).toFixed(1)} ${tyFor(p.risk).toFixed(1)}`,
  ).join(' ')
  const trendArea = `${trendPath} L ${txFor(30).toFixed(1)} ${(TH - 12).toFixed(1)} L ${txFor(1).toFixed(1)} ${(TH - 12).toFixed(1)} Z`
  const activeTrend = TREND_DAYS_SAMPLE[selectedDayIdx]
  const activeTrendBand = bandForScore(activeTrend.risk)

  return (
    <>
      <section
        id="v2-simulator"
        className="border-t border-[var(--v2-line)] bg-[var(--v2-bg)] pt-9 pb-11 text-[var(--v2-ink)] transition-colors duration-200 lg:pt-10 lg:pb-12"
      >
      <div className="v2-shell">
        {/* Clean editorial intro (redundant header buttons removed) */}
        <div className="max-w-[60ch]">
          <h2 className="v2-h2">Score the pattern, not a single spike.</h2>
          <p className="mt-3 text-[15.5px] leading-[1.6] text-[var(--v2-ink-2)]">
            Brief spikes fade. Mold needs hours of damp air. Pick a preset or move the sliders to see how the index responds.
          </p>
        </div>

        {/* Instrument Deck (overflow-x-clip keeps mobile sticky readout working!) */}
        <div className="v2-surface-stage mt-6 rounded-[20px] overflow-x-clip">
          {/* Top rail: Room presets (APG group + aria-pressed) + basic switch toggle */}
          <div className="flex flex-col gap-3 rounded-t-[20px] border-b border-[var(--v2-line)] bg-[var(--v2-surface)] px-4 py-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div
              role="group"
              aria-label="Sample room presets"
              className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center"
            >
              {LAB_PRESETS.map((s) => {
                const active = matchedPreset?.label === s.label
                const isSpike = s.id === SHOWER_SPIKE_PRESET.id
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => applyPreset(s.label)}
                    className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] px-3.5 py-2 text-[13.5px] font-medium whitespace-nowrap transition-colors ${
                      isSpike ? 'col-span-2 sm:col-span-1' : ''
                    } ${
                      active
                        ? 'bg-[var(--v2-inv-bg)] text-[var(--v2-inv-ink)]'
                        : 'text-[var(--v2-ink-2)] hover:bg-[var(--v2-card)] hover:text-[var(--v2-ink)]'
                    }`}
                  >
                    {isSpike && (
                      <Droplets
                        className={`size-3.5 ${active ? 'text-[var(--v2-inv-muted)]' : 'text-[var(--v2-accent)]'}`}
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    )}
                    <span>{s.label}</span>
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              aria-pressed={showCompare}
              onClick={() => setShowCompare((v) => !v)}
              className={`inline-flex min-h-[44px] w-fit items-center border-b-2 px-1 text-[13.5px] font-medium whitespace-nowrap transition-colors ${
                showCompare
                  ? 'border-[var(--v2-accent)] text-[var(--v2-accent)]'
                  : 'border-transparent text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]'
              }`}
            >
              {showCompare ? 'Comparing 65% switch' : 'Compare 65% switch'}
            </button>
          </div>

          {/* Sticky mobile live readout so dragging bottom sliders always shows instant feedback */}
          <div className="sticky top-[67px] z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--v2-line)] bg-[var(--v2-card)] px-4 py-2.5 lg:hidden">
            <div className="flex items-center gap-2.5">
              <span className="v2-tabular font-mono text-[20px] font-bold text-[var(--v2-ink)]">
                {result.index}
                <span className="ml-0.5 text-[12px] font-normal text-[var(--v2-ink-3)]">/100</span>
              </span>
              <span
                className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--v2-line)] bg-[var(--v2-surface)] px-2.5 py-1 text-[12px] font-semibold"
                style={{ color: activeColor }}
              >
                <BandIcon className="size-3.5" strokeWidth={2.2} aria-hidden="true" />
                {result.band}
              </span>
            </div>
            <div className="text-right text-[12.5px] leading-tight">
              <p className="font-semibold" style={{ color: activeColor }}>
                {result.dehumidifier}
              </p>
              <p className="v2-tabular font-mono text-[var(--v2-ink-3)]">
                Spread {result.dewSpreadC.toFixed(1)}°C
              </p>
            </div>
          </div>

          {/* Main Split: Left Faders / Right Crisp Readout & 48h Trajectory */}
          <div className="grid lg:grid-cols-12">
            {/* Left 6 cols: Sliders + Comparison Verdict + Index Method */}
            <div className="flex flex-col gap-5 bg-[var(--v2-card)] p-5 sm:p-6 lg:col-span-6 lg:border-r lg:border-[var(--v2-line)] lg:p-7">
              <div className="space-y-4 sm:space-y-5">
                {/* Relative Humidity */}
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <label htmlFor="v2-rh" className="text-[14.5px] font-medium text-[var(--v2-ink)]">
                      Relative humidity
                    </label>
                    <output
                      htmlFor="v2-rh"
                      className="v2-tabular font-mono text-[22px] leading-none font-semibold text-[var(--v2-ink)]"
                    >
                      {rh}%
                      <span className="ml-1.5 text-[12px] font-normal text-[var(--v2-ink-3)]">RH</span>
                    </output>
                  </div>
                  <div className="relative mt-2 flex min-h-[44px] items-center">
                    {showCompare && (
                      <span
                        aria-hidden="true"
                        style={{ left: `${((65 - 35) / 60) * 100}%` }}
                        className="pointer-events-none absolute top-1/2 h-4 w-[1.5px] -translate-y-1/2 bg-[var(--v2-ink-3)]"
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
                  <div className="mt-1 flex justify-between gap-2 font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
                    <span>35% dry</span>
                    <span className="text-center">
                      <span className="hidden sm:inline">65% basic switch</span>
                      <span className="sm:hidden">65% switch</span>
                    </span>
                    <span className="text-right">95% wet</span>
                  </div>
                </div>

                {/* Room Temperature */}
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <label htmlFor="v2-temp" className="text-[14.5px] font-medium text-[var(--v2-ink)]">
                      Room temperature
                    </label>
                    <output
                      htmlFor="v2-temp"
                      className="v2-tabular font-mono text-[22px] leading-none font-semibold text-[var(--v2-ink)]"
                    >
                      {temp}°C
                    </output>
                  </div>
                  <div className="mt-2 flex min-h-[44px] items-center">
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
                  <div className="mt-1 flex justify-between font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
                    <span>16°C cool</span>
                    <span>26°C mild</span>
                    <span>38°C warm</span>
                  </div>
                </div>

                {/* Duration Held Damp */}
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <label htmlFor="v2-hours" className="text-[14.5px] font-medium text-[var(--v2-ink)]">
                      Duration held damp
                    </label>
                    <output
                      htmlFor="v2-hours"
                      className="v2-tabular font-mono text-[22px] leading-none font-semibold text-[var(--v2-ink)]"
                    >
                      {hours}
                      <span className="ml-1.5 text-[12px] font-normal text-[var(--v2-ink-3)]">
                        {hours === 1 ? 'hr' : 'hrs'}
                      </span>
                    </output>
                  </div>
                  <div className="mt-2 flex min-h-[44px] items-center">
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
                  <div className="mt-1 flex justify-between font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
                    <span>1 hr spike</span>
                    <span>24 hrs</span>
                    <span>48 hrs</span>
                  </div>
                </div>
              </div>

              {/* Clean comparison verdict (stacks cleanly below 400px) */}
              {showCompare && (
                <div className="border-t border-[var(--v2-line)] pt-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
                    <div>
                      <p className="text-[13px] font-medium text-[var(--v2-ink-3)]">Basic 65% switch</p>
                      <p
                        className="mt-1 text-[15px] font-semibold"
                        style={{ color: result.basicSwitchOn ? palette.Act : 'var(--v2-ink-2)' }}
                      >
                        {result.basicSwitchOn ? 'Switches on immediately' : 'Stays off'}
                      </p>
                      <p className="mt-1 text-[13px] leading-snug text-[var(--v2-ink-2)]">
                        Ignores duration and temperature
                      </p>
                    </div>
                    <div className="border-t border-[var(--v2-line)] pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
                      <p className="text-[13px] font-medium text-[var(--v2-accent)]">MoldGuard logic</p>
                      <p className="mt-1 text-[15px] font-semibold" style={{ color: activeColor }}>
                        {result.dehumidifier}
                      </p>
                      <p className="mt-1 text-[13px] leading-snug text-[var(--v2-ink-2)]">
                        Weighs humidity, warmth, and hours
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-[13.5px] leading-relaxed text-[var(--v2-ink)]">
                    <span className="font-semibold">Verdict: </span>
                    {result.basicSwitchOn && !moldGuardOn
                      ? 'A basic 65% switch triggers on brief moisture; MoldGuard waits until dampness persists.'
                      : moldGuardOn
                        ? 'Sustained warm dampness crosses the risk band, so MoldGuard runs the dehumidifier automatically.'
                        : 'Both remain in standby while room air sits outside the mold window.'}
                  </p>
                </div>
              )}

              <details className="group border-t border-[var(--v2-line)] pt-2">
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 text-[13px] font-medium text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]">
                  <span>How this illustrative index works</span>
                  <ChevronDown
                    className="size-4 shrink-0 transition-transform duration-150 group-open:rotate-180"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </summary>
                <p className="pb-1 text-[13px] leading-relaxed text-[var(--v2-ink-2)]">
                  Dew point uses the Magnus-Tetens approximation (a = 17.625, b = 243.04°C) to compute air-to-dew-point spread (T - Td). The index blends humidity, temperature suitability, and exposure duration continuously to illustrate why brief spikes differ from lingering dampness. Final hardware activation thresholds are set during calibration.
                </p>
              </details>
            </div>

            {/* Right 6 cols: Theme-Aware Instrument Readout Panel */}
            <div className="flex flex-col justify-between rounded-b-[20px] border-t border-[var(--v2-line)] bg-[var(--v2-surface)] p-5 sm:p-6 lg:col-span-6 lg:rounded-bl-none lg:border-t-0 lg:p-7">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-[var(--v2-ink-2)]">
                    {matchedPreset ? `${matchedPreset.label} · Sample preset` : 'Custom room reading'}
                  </span>
                  <span
                    className="inline-flex items-center gap-1.5 text-[14px] font-semibold"
                    style={{ color: activeColor }}
                  >
                    <BandIcon className="size-4" strokeWidth={2.2} aria-hidden="true" />
                    <span>{result.band}</span>
                  </span>
                </div>

                {/* Announce band transitions rather than chattering on every slider step */}
                <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
                  Risk band {result.band}, dehumidifier {result.dehumidifier}.
                </span>

                <div className="mt-3 flex flex-col items-center">
                  <svg
                    viewBox="0 0 240 136"
                    className="h-auto w-[198px] max-w-full"
                    aria-hidden="true"
                  >
                    <path
                      d={FULL_GAUGE_ARC}
                      fill="none"
                      stroke={isDark ? 'rgba(216, 232, 249, 0.16)' : '#c5d7ec'}
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                    <motion.path
                      d={FULL_GAUGE_ARC}
                      fill="none"
                      stroke={activeColor}
                      strokeWidth="12"
                      strokeLinecap="round"
                      initial={false}
                      animate={{ pathLength: Math.max(0.02, result.index / 100) }}
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 170, damping: 24, mass: 0.7 }
                      }
                    />
                  </svg>
                  <div className="-mt-[54px] text-center">
                    <div className="v2-tabular font-display text-[44px] leading-none font-bold text-[var(--v2-ink)]">
                      <AnimatedScore value={result.index} reduced={reducedMotion} />
                    </div>
                    <div className="mt-2 text-[13px] font-medium text-[var(--v2-ink-3)]">
                      Illustrative index · out of 100
                    </div>
                  </div>
                </div>

                {/* 48-Hour Trajectory */}
                <div className="mt-5 border-t border-[var(--v2-line)] pt-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <span className="font-medium text-[var(--v2-ink)]">
                      48-hour illustrative trajectory
                      <span className="ml-2 font-mono text-[12.5px] font-normal text-[var(--v2-accent)] v2-tabular">
                        At {hours}h · {result.index}/100
                      </span>
                    </span>
                    <div className="flex items-center gap-4 text-[var(--v2-ink-2)]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-[2px] w-3.5" style={{ backgroundColor: activeColor }} />
                        MoldGuard
                      </span>
                      {showCompare && (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-0 w-3.5 border-t-[1.5px] border-dashed border-[var(--v2-ink-3)]" />
                          65% switch
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-stretch gap-2">
                    <div className="min-w-0 flex-1">
                      <svg
                        viewBox={`0 0 ${W} ${H}`}
                        className="h-[116px] w-full cursor-pointer"
                        role="img"
                        aria-label={`48-hour illustrative risk curve at ${rh}% humidity and ${temp} degrees Celsius, currently ${result.index} out of 100 (${result.band}) at ${hours} hours. Click anywhere along the curve to jump duration.`}
                        onClick={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect()
                          if (rect.width <= 0) return
                          const svgX = ((e.clientX - rect.left) / rect.width) * W
                          const ratio = Math.max(0, Math.min(1, (svgX - padX) / plotW))
                          setHours(Math.round(1 + ratio * 47))
                        }}
                      >
                        <rect
                          x={padX}
                          y={padY}
                          width={plotW}
                          height={yForS(75) - padY}
                          fill={isDark ? 'rgba(252, 165, 165, 0.1)' : 'rgba(179, 36, 34, 0.06)'}
                        />
                        <rect
                          x={padX}
                          y={yForS(75)}
                          width={plotW}
                          height={yForS(50) - yForS(75)}
                          fill={isDark ? 'rgba(251, 191, 36, 0.09)' : 'rgba(133, 77, 0, 0.06)'}
                        />
                        <line
                          x1={padX}
                          x2={padX + plotW}
                          y1={yForS(75)}
                          y2={yForS(75)}
                          stroke={isDark ? 'rgba(252, 165, 165, 0.42)' : 'rgba(179, 36, 34, 0.36)'}
                          strokeDasharray="3 4"
                        />
                        <line
                          x1={padX}
                          x2={padX + plotW}
                          y1={yForS(50)}
                          y2={yForS(50)}
                          stroke={isDark ? 'rgba(251, 191, 36, 0.42)' : 'rgba(133, 77, 0, 0.36)'}
                          strokeDasharray="3 4"
                        />

                        {showCompare && (
                          <line
                            x1={padX}
                            x2={padX + plotW}
                            y1={basicY}
                            y2={basicY}
                            stroke={isDark ? '#a6c0db' : '#395270'}
                            strokeWidth="1.5"
                            strokeDasharray="5 4"
                          />
                        )}

                        <path d={areaPath} fill={activeColor} fillOpacity={isDark ? '0.18' : '0.12'} />
                        <path
                          d={linePath}
                          fill="none"
                          stroke={activeColor}
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />

                        <motion.line
                          initial={false}
                          animate={{ x1: curX, x2: curX }}
                          transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 280, damping: 28 }}
                          y1={padY}
                          y2={padY + plotH}
                          stroke={isDark ? 'rgba(241, 246, 253, 0.34)' : 'rgba(15, 39, 68, 0.28)'}
                          strokeDasharray="2 3"
                        />
                        <motion.circle
                          initial={false}
                          animate={{ cx: curX, cy: curY }}
                          transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 280, damping: 28 }}
                          r="5.5"
                          fill={activeColor}
                          stroke={isDark ? '#1b3860' : '#ffffff'}
                          strokeWidth="2.2"
                        />
                      </svg>
                      <div className="mt-1 flex justify-between px-[2.5%] font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
                        <span>1h</span>
                        <span>12h</span>
                        <span>24h</span>
                        <span>36h</span>
                        <span>48h</span>
                      </div>
                    </div>

                    {/* Crisp 12px HTML band gutter */}
                    <div
                      aria-hidden="true"
                      className="flex h-[116px] w-[46px] shrink-0 flex-col justify-between py-2 font-mono text-[12px] font-medium"
                    >
                      <span style={{ color: palette.Act }}>Act</span>
                      <span style={{ color: palette.Watch }}>Watch</span>
                      <span style={{ color: palette.Safe }}>Safe</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3-metric psychrometric strip */}
              <div className="mt-4 grid grid-cols-2 gap-4 border-t border-[var(--v2-line)] pt-3.5 sm:grid-cols-3">
                <div>
                  <p className="text-[13px] text-[var(--v2-ink-3)]">Dew point</p>
                  <p className="mt-1 v2-tabular font-mono text-[15px] font-semibold text-[var(--v2-ink)]">
                    {result.dewPointC.toFixed(1)}°C
                  </p>
                </div>
                <div className="border-l border-[var(--v2-line)] pl-3">
                  <p className="text-[13px] text-[var(--v2-ink-3)]">Dew spread</p>
                  <p className="mt-1 v2-tabular font-mono text-[15px] font-semibold text-[var(--v2-ink)]">
                    {result.dewSpreadC.toFixed(1)}°C
                  </p>
                  <p className="mt-0.5 text-[13px] text-[var(--v2-ink-3)]">
                    {result.dewSpreadC < 2
                      ? 'Near condensation'
                      : result.dewSpreadC < 5
                        ? 'Near cold-wall dew point'
                        : 'Well above dew point'}
                  </p>
                </div>
                <div className="col-span-2 border-t border-[var(--v2-line)] pt-3 sm:col-span-1 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-3">
                  <p className="text-[13px] text-[var(--v2-ink-3)]">1 L tank status</p>
                  <p className="mt-1 text-[14px] font-semibold text-[var(--v2-ink)]">
                    {result.tankStatus}
                  </p>
                </div>
              </div>

              <p className="mt-3.5 border-t border-[var(--v2-line)] pt-3 text-[13.5px] leading-relaxed text-[var(--v2-ink-2)]">
                {result.note}
              </p>
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* Grounded Problem Context + Collapsible 30-Day Illustrative Log */}
      <section
        id="v2-why"
        className="v2-section bg-[var(--v2-bg-alt)] text-[var(--v2-ink)] transition-colors duration-200"
      >
        <div className="v2-shell">
          <h2 className="font-display text-[clamp(1.65rem,2.7vw,2.35rem)] leading-[1.08] font-bold tracking-[-0.03em] text-[var(--v2-ink)]">
            Why single-point humidity checks miss damp rooms.
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {PROBLEM.items.map((item, idx) => (
              <div
                key={item.title}
                className="v2-surface-card rounded-[16px] p-5 shadow-[var(--v2-elev-soft)]"
              >
                <p className="border-b border-[var(--v2-line)] pb-2.5 font-mono text-[12px] font-semibold text-[var(--v2-accent)]">
                  0{idx + 1}
                </p>
                <h3 className="mt-3 text-[15.5px] leading-snug font-[650] text-[var(--v2-ink)]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--v2-ink-2)]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>

          <details className="v2-surface-card group mt-7 rounded-[16px]">
            <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-[14px] font-medium text-[var(--v2-ink)] hover:text-[var(--v2-accent)] sm:px-5">
              <span>Inspect 30-day illustrative Bedroom log</span>
              <ChevronDown
                className="size-4 shrink-0 text-[var(--v2-ink-3)] transition-transform duration-150 group-open:rotate-180 group-open:text-[var(--v2-accent)]"
                strokeWidth={2}
                aria-hidden="true"
              />
            </summary>
            <div className="border-t border-[var(--v2-line)] p-4 sm:p-5">
              <p className="text-[13px] font-medium text-[var(--v2-ink-3)]">
                30-day illustrative log · Bedroom: a single damp week builds risk slowly.
              </p>
              <div className="mt-3 flex items-stretch gap-2">
                <div className="min-w-0 flex-1">
                  <svg
                    viewBox={`0 0 ${TW} ${TH}`}
                    className="h-[112px] w-full"
                    role="img"
                    aria-label={`Illustrative 30-day Bedroom mold risk trend. Selected day ${activeTrend.day}: ${activeTrend.rh}% RH, risk ${activeTrend.risk} out of 100 (${activeTrendBand}).`}
                  >
                    <line
                      x1={tPadX}
                      x2={TW - tPadX}
                      y1={tyFor(75)}
                      y2={tyFor(75)}
                      stroke={isDark ? 'rgba(252, 165, 165, 0.35)' : 'rgba(185, 41, 39, 0.3)'}
                      strokeDasharray="3 4"
                    />
                    <line
                      x1={tPadX}
                      x2={TW - tPadX}
                      y1={tyFor(50)}
                      y2={tyFor(50)}
                      stroke={isDark ? 'rgba(251, 191, 36, 0.35)' : 'rgba(140, 84, 0, 0.3)'}
                      strokeDasharray="3 4"
                    />
                    <path d={trendArea} fill={isDark ? '#75b8ff' : '#1d4ed8'} fillOpacity="0.1" />
                    <path
                      d={trendPath}
                      fill="none"
                      stroke={isDark ? '#f1f6fd' : '#123052'}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {TREND_DAYS_SAMPLE.map((p, i) => {
                      const cx = txFor(p.day)
                      const cy = tyFor(p.risk)
                      const on = i === selectedDayIdx
                      const b = bandForScore(p.risk)
                      const col = palette[b]
                      return (
                        <circle
                          key={p.day}
                          cx={cx}
                          cy={cy}
                          r={on ? 6 : 4.5}
                          fill={on ? col : isDark ? '#0c1a2e' : '#ffffff'}
                          stroke={col}
                          strokeWidth={on ? 2.4 : 1.8}
                          className="cursor-pointer"
                          onClick={() => setSelectedDayIdx(i)}
                        />
                      )
                    })}
                  </svg>
                  <div className="mt-1 flex justify-between px-[3%] font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
                    <span>Day 1</span>
                    <span>Day 15</span>
                    <span>Day 30</span>
                  </div>
                </div>
                <div
                  aria-hidden="true"
                  className="flex h-[112px] w-[44px] shrink-0 flex-col justify-between py-2 font-mono text-[12px] font-medium"
                >
                  <span style={{ color: palette.Act }}>Act</span>
                  <span style={{ color: palette.Watch }}>Watch</span>
                  <span style={{ color: palette.Safe }}>Safe</span>
                </div>
              </div>

              {/* Single accessible 44px day stepper + live readout */}
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--v2-line)] pt-3">
                <button
                  type="button"
                  aria-label="Previous sample day"
                  disabled={selectedDayIdx <= 0}
                  onClick={() => setSelectedDayIdx((i) => Math.max(0, i - 1))}
                  className="grid size-11 shrink-0 place-items-center rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink)] hover:border-[var(--v2-ink)] disabled:opacity-40"
                >
                  <ChevronLeft className="size-4" strokeWidth={2} aria-hidden="true" />
                </button>
                <p
                  role="status"
                  aria-live="polite"
                  className="v2-tabular text-center font-mono text-[13px] font-medium text-[var(--v2-ink)]"
                >
                  Day {activeTrend.day} · {activeTrend.rh}% RH ·{' '}
                  <span style={{ color: palette[activeTrendBand] }}>
                    {activeTrend.risk}/100 {activeTrendBand}
                  </span>
                </p>
                <button
                  type="button"
                  aria-label="Next sample day"
                  disabled={selectedDayIdx >= TREND_DAYS_SAMPLE.length - 1}
                  onClick={() =>
                    setSelectedDayIdx((i) => Math.min(TREND_DAYS_SAMPLE.length - 1, i + 1))
                  }
                  className="grid size-11 shrink-0 place-items-center rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink)] hover:border-[var(--v2-ink)] disabled:opacity-40"
                >
                  <ChevronRight className="size-4" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </div>
          </details>
        </div>
      </section>
    </>
  )
}
