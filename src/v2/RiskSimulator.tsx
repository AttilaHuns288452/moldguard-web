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

  // 48-hour trajectory plot geometry (qualitative Safe / Watch / Act HTML gutter; zero numeric cutoff labels)
  const W = 520
  const H = 132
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
  const TW = 460
  const TH = 116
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
      {/* Precision Scientific Instrument Band — Unboxed directly on the primary canvas */}
      <section
        id="v2-simulator"
        className="v2-section bg-[var(--v2-bg)] text-[var(--v2-ink)] transition-colors duration-200"
      >
        <div className="v2-shell">
          <div className="max-w-[680px]">
            <p className="font-mono text-[12px] font-medium tracking-[0.12em] text-[var(--v2-accent)] uppercase">
              01 · Psychrometric Risk Lab
            </p>
            <h2 className="v2-h2 mt-2">Score the pattern, not a single spike.</h2>
            <p className="mt-3 max-w-[58ch] text-[15.5px] leading-[1.6] text-[var(--v2-ink-2)]">
              Brief humidity spikes fade on their own. Mold needs sustained damp air. Pick an illustrative preset or move the faders to see how the qualitative index responds.
            </p>
          </div>

          {/* Unboxed Architectural Instrument Surface (overflow-x-clip keeps mobile sticky readout working) */}
          <div className="mt-6 overflow-x-clip border-t border-b border-[var(--v2-line)]">
            {/* Top Instrument Rail: Sample Presets + Illustrative Basic-Switch Toggle */}
            <div className="flex flex-col gap-3 border-b border-[var(--v2-line)] py-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div
                role="group"
                aria-label="Sample room presets"
                className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-1"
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
                      className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[6px] px-3.5 py-2 text-[13.5px] font-medium whitespace-nowrap transition-colors ${
                        isSpike ? 'col-span-2 sm:col-span-1' : ''
                      } ${
                        active
                          ? 'bg-[var(--v2-inv-bg)] text-[var(--v2-inv-ink)]'
                          : 'text-[var(--v2-ink-2)] hover:bg-[var(--v2-surface)] hover:text-[var(--v2-ink)]'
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
                {showCompare ? 'Comparing basic 65% switch' : 'Compare basic 65% switch'}
              </button>
            </div>

            {/* Sticky mobile live readout so dragging lower sliders always shows instant feedback */}
            <div className="sticky top-[67px] z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--v2-line)] bg-[var(--v2-bg)] py-2.5 lg:hidden">
              <div className="flex items-center gap-3">
                <span className="v2-tabular font-mono text-[22px] font-bold text-[var(--v2-ink)]">
                  {result.index}
                  <span className="ml-0.5 text-[12px] font-normal text-[var(--v2-ink-3)]">/100</span>
                </span>
                <span
                  className="inline-flex items-center gap-1 font-mono text-[12.5px] font-semibold uppercase"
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

            {/* Asymmetric 5/7 Architectural Instrument Split */}
            <div className="grid lg:grid-cols-12">
              {/* Left 5 cols: Precision Faders + Basic-Switch Contrast */}
              <div className="flex flex-col justify-between gap-3 py-4 lg:col-span-5 lg:gap-4 lg:border-r lg:border-[var(--v2-line)] lg:py-5 lg:pr-8">
                <div className="space-y-2 lg:space-y-3">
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
                    <div className="relative mt-0.5 flex min-h-[44px] items-center lg:mt-1.5">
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
                    <div className="mt-0.5 flex justify-between gap-2 font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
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
                    <div className="mt-0.5 flex min-h-[44px] items-center lg:mt-1.5">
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
                    <div className="mt-0.5 flex justify-between font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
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
                    <div className="mt-0.5 flex min-h-[44px] items-center lg:mt-1.5">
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
                    <div className="mt-0.5 flex justify-between font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
                      <span>1 hr spike</span>
                      <span>24 hrs</span>
                      <span>48 hrs</span>
                    </div>
                  </div>
                </div>

                {/* Hairline Contrast: Illustrative Basic 65% Switch vs MoldGuard */}
                <div className="space-y-3 lg:space-y-4">
                  {showCompare && (
                    <div className="border-t border-[var(--v2-line)] pt-3.5 lg:pt-5">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6">
                        <div>
                          <p className="font-mono text-[12px] text-[var(--v2-ink-3)]">
                            Basic 65% switch (illustrative)
                          </p>
                          <p
                            className="mt-1 text-[15px] font-semibold"
                            style={{ color: result.basicSwitchOn ? palette.Act : 'var(--v2-ink-2)' }}
                          >
                            {result.basicSwitchOn ? 'Switches on immediately' : 'Stays off'}
                          </p>
                          <p className="mt-1 text-[13px] leading-snug text-[var(--v2-ink-2)]">
                            Reacts to one humidity level; ignores duration
                          </p>
                        </div>
                        <div className="border-t border-[var(--v2-line)] pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
                          <p className="font-mono text-[12px] text-[var(--v2-accent)]">
                            MoldGuard qualitative logic
                          </p>
                          <p className="mt-1 text-[15px] font-semibold" style={{ color: activeColor }}>
                            {result.dehumidifier}
                          </p>
                          <p className="mt-1 text-[13px] leading-snug text-[var(--v2-ink-2)]">
                            Weighs humidity, temperature, and hours
                          </p>
                        </div>
                      </div>
                      <p className="mt-2.5 text-[13.5px] leading-relaxed text-[var(--v2-ink)] lg:mt-3.5">
                        <span className="font-semibold">Contrast: </span>
                        {result.basicSwitchOn && !moldGuardOn
                          ? 'An illustrative basic 65% humidity switch triggers on brief moisture; MoldGuard stays in Watch until dampness persists.'
                          : moldGuardOn
                            ? 'Sustained warm dampness places the room in Act, so MoldGuard runs its built-in dehumidifier automatically.'
                            : 'Both remain in standby while room air sits outside the sustained damp window.'}
                      </p>
                    </div>
                  )}

                  <details className="group border-t border-[var(--v2-line)] pt-2">
                    <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 text-[13px] font-medium text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]">
                      <span>How this illustrative model works</span>
                      <ChevronDown
                        className="size-4 shrink-0 transition-transform duration-150 group-open:rotate-180"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    </summary>
                    <p className="pb-1 text-[13px] leading-relaxed text-[var(--v2-ink-2)]">
                      Dew point uses the Magnus-Tetens approximation (a = 17.625, b = 243.04°C) to compute air-to-dew-point spread (T - Td). The score blends humidity, temperature suitability, and exposure duration continuously to illustrate why brief spikes differ from lingering dampness. Exact hardware activation thresholds are calibrated on the device and are not published here.
                    </p>
                  </details>
                </div>
              </div>

              {/* Right 7 cols: Precision Readout + 48h Trajectory + Psychrometric Strip */}
              <div className="flex flex-col gap-4 border-t border-[var(--v2-line)] py-4 lg:col-span-7 lg:gap-5 lg:border-t-0 lg:py-5 lg:pl-8">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[12px] text-[var(--v2-ink-3)] uppercase">
                      {matchedPreset ? `${matchedPreset.label} · Illustrative sample` : 'Custom illustrative reading'}
                    </span>
                    <span
                      className="inline-flex items-center gap-1.5 text-[14px] font-semibold"
                      style={{ color: activeColor }}
                    >
                      <BandIcon className="size-4" strokeWidth={2.2} aria-hidden="true" />
                      <span>{result.band}</span>
                    </span>
                  </div>

                  {/* Polite screen-reader band announcement */}
                  <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
                    Risk band {result.band}, dehumidifier {result.dehumidifier}.
                  </span>

                  {/* Asymmetric Instrument Dial + State Readout */}
                  <div className="mt-3 grid items-center gap-4 sm:mt-5 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-6">
                    <div className="flex flex-col items-center">
                      <svg
                        viewBox="0 0 240 136"
                        className="h-auto w-[196px] max-w-full"
                        aria-hidden="true"
                      >
                        <path
                          d={FULL_GAUGE_ARC}
                          fill="none"
                          stroke={isDark ? 'rgba(216, 232, 249, 0.16)' : '#d2dfee'}
                          strokeWidth="10"
                          strokeLinecap="round"
                        />
                        <motion.path
                          d={FULL_GAUGE_ARC}
                          fill="none"
                          stroke={activeColor}
                          strokeWidth="10"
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
                      <div className="-mt-[56px] text-center">
                        <div className="v2-tabular font-display text-[48px] leading-none font-bold text-[var(--v2-ink)]">
                          <AnimatedScore value={result.index} reduced={reducedMotion} />
                        </div>
                        <div className="mt-2 font-mono text-[12px] text-[var(--v2-ink-3)]">
                          Illustrative / 100
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-[var(--v2-line)] pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
                      <p className="font-mono text-[12px] text-[var(--v2-ink-3)] uppercase">
                        Built-in response
                      </p>
                      <p
                        className="mt-1 font-display text-[24px] leading-tight font-bold"
                        style={{ color: activeColor }}
                      >
                        {result.dehumidifier}
                      </p>
                      <p className="mt-2 text-[14.5px] leading-[1.6] text-[var(--v2-ink-2)]">
                        {result.note}
                      </p>
                    </div>
                  </div>

                  {/* 48-Hour Illustrative Trajectory */}
                  <div className="mt-4 border-t border-[var(--v2-line)] pt-4 lg:mt-7 lg:pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                      <span className="font-medium text-[var(--v2-ink)]">
                        48-hour illustrative trajectory
                        <span className="ml-2 font-mono text-[12.5px] font-normal text-[var(--v2-accent)] v2-tabular">
                          At {hours}h · {result.index}/100 ({result.band})
                        </span>
                      </span>
                      <div className="flex items-center gap-4 text-[12.5px] text-[var(--v2-ink-2)]">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-[2px] w-3.5" style={{ backgroundColor: activeColor }} />
                          MoldGuard
                        </span>
                        {showCompare && (
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-0 w-3.5 border-t-[1.5px] border-dashed border-[var(--v2-ink-3)]" />
                            Basic 65% switch
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-3">
                      <div className="flex items-stretch gap-2.5">
                        <div className="min-w-0 flex-1">
                          <svg
                            viewBox={`0 0 ${W} ${H}`}
                            className="block aspect-[520/132] h-auto w-full cursor-pointer"
                            role="img"
                            aria-label={`48-hour illustrative risk curve at ${rh}% humidity and ${temp} degrees Celsius, currently ${result.index} out of 100 (${result.band}) at ${hours} hours. Click anywhere along the curve to set duration.`}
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
                              fill={isDark ? 'rgba(252, 165, 165, 0.08)' : 'rgba(179, 36, 34, 0.05)'}
                            />
                            <rect
                              x={padX}
                              y={yForS(75)}
                              width={plotW}
                              height={yForS(50) - yForS(75)}
                              fill={isDark ? 'rgba(251, 191, 36, 0.07)' : 'rgba(133, 77, 0, 0.05)'}
                            />
                            <line
                              x1={padX}
                              x2={padX + plotW}
                              y1={yForS(75)}
                              y2={yForS(75)}
                              stroke={isDark ? 'rgba(252, 165, 165, 0.36)' : 'rgba(179, 36, 34, 0.3)'}
                              strokeDasharray="3 4"
                            />
                            <line
                              x1={padX}
                              x2={padX + plotW}
                              y1={yForS(50)}
                              y2={yForS(50)}
                              stroke={isDark ? 'rgba(251, 191, 36, 0.36)' : 'rgba(133, 77, 0, 0.3)'}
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

                            <path d={areaPath} fill={activeColor} fillOpacity={isDark ? '0.16' : '0.1'} />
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
                              stroke={isDark ? '#081322' : '#ffffff'}
                              strokeWidth="2.2"
                            />
                          </svg>
                        </div>

                        {/* Exact height-relative band gutter aligned dead-center to Act (75-100), Watch (50-75), Safe (0-50) */}
                        <div
                          aria-hidden="true"
                          className="relative w-[46px] shrink-0 font-mono text-[12px] font-medium"
                        >
                          <span
                            className="absolute left-0 -translate-y-1/2"
                            style={{ top: '18.2%', color: palette.Act }}
                          >
                            Act
                          </span>
                          <span
                            className="absolute left-0 -translate-y-1/2"
                            style={{ top: '39.4%', color: palette.Watch }}
                          >
                            Watch
                          </span>
                          <span
                            className="absolute left-0 -translate-y-1/2"
                            style={{ top: '71.2%', color: palette.Safe }}
                          >
                            Safe
                          </span>
                        </div>
                      </div>
                      <div className="mt-1.5 flex justify-between pr-[56px] pl-[2%] font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
                        <span>1h</span>
                        <span>12h</span>
                        <span>24h</span>
                        <span>36h</span>
                        <span>48h</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3-Column Hairline Psychrometric Telemetry Ledger */}
                <div className="grid grid-cols-2 gap-3 border-t border-[var(--v2-line)] pt-3 sm:grid-cols-3 sm:gap-4 lg:pt-4">
                  <div>
                    <p className="text-[12.5px] text-[var(--v2-ink-3)]">Dew point</p>
                    <p className="mt-1 v2-tabular font-mono text-[16px] font-semibold text-[var(--v2-ink)]">
                      {result.dewPointC.toFixed(1)}°C
                    </p>
                  </div>
                  <div className="border-l border-[var(--v2-line)] pl-4">
                    <p className="text-[12.5px] text-[var(--v2-ink-3)]">Dew spread</p>
                    <p className="mt-1 v2-tabular font-mono text-[16px] font-semibold text-[var(--v2-ink)]">
                      {result.dewSpreadC.toFixed(1)}°C
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[var(--v2-ink-3)]">
                      {result.dewSpreadC < 2
                        ? 'Near condensation'
                        : result.dewSpreadC < 5
                          ? 'Near cold-wall dew point'
                          : 'Well above dew point'}
                    </p>
                  </div>
                  <div className="col-span-2 border-t border-[var(--v2-line)] pt-3 sm:col-span-1 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
                    <p className="text-[12.5px] text-[var(--v2-ink-3)]">1 L tank status</p>
                    <p className="mt-1 text-[14.5px] font-semibold text-[var(--v2-ink)]">
                      {result.tankStatus}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Asymmetric 4/8 Editorial Damp-Room Context + Collapsible 30-Day Illustrative Log */}
      <section
        id="v2-why"
        className="v2-section bg-[var(--v2-bg-alt)] text-[var(--v2-ink)] transition-colors duration-200"
      >
        <div className="v2-shell">
          <div className="grid gap-5 lg:grid-cols-12 lg:items-start lg:gap-12">
            {/* Left 4 cols: Editorial Anchor & Collapsible 30-Day Log */}
            <div className="lg:col-span-4">
              <h2 className="font-display text-[clamp(1.7rem,2.7vw,2.35rem)] leading-[1.06] font-bold tracking-[-0.03em] text-[var(--v2-ink)]">
                Why single-point humidity checks miss damp rooms.
              </h2>
              <p className="mt-3 text-[15px] leading-[1.62] text-[var(--v2-ink-2)] lg:mt-3.5">
                {PROBLEM.bridge}
              </p>
            </div>

            {/* Right 8 cols: 2x2 Unboxed Hairline Editorial Ledger (distinct from full-width 4-col bands) */}
            <div className="lg:col-span-8">
              <div className="grid border-t border-[var(--v2-line)] sm:grid-cols-2">
                {PROBLEM.items.map((item, idx) => (
                  <div
                    key={item.title}
                    className={`py-3 lg:py-5 ${
                      idx > 0 ? 'border-t border-[var(--v2-line)]' : ''
                    } ${
                      idx === 1 ? 'sm:border-t-0' : ''
                    } ${
                      idx % 2 === 1 ? 'sm:border-l sm:border-[var(--v2-line)] sm:pl-6' : 'sm:pr-6'
                    }`}
                  >
                    <p className="font-mono text-[12px] font-semibold text-[var(--v2-accent)] v2-tabular">
                      0{idx + 1}
                    </p>
                    <h3 className="mt-2 text-[16px] leading-snug font-[650] text-[var(--v2-ink)]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-[14.5px] leading-[1.58] text-[var(--v2-ink-2)]">
                      {item.body}
                    </p>
                  </div>
                ))}
              </div>

              {/* Unboxed Hairline 30-Day Illustrative Log Disclosure */}
              <details className="group border-t border-b border-[var(--v2-line)]">
                <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 py-2.5 text-[14.5px] font-medium text-[var(--v2-ink)] hover:text-[var(--v2-accent)]">
                  <span>Inspect 30-day illustrative Bedroom log</span>
                  <ChevronDown
                    className="size-4 shrink-0 text-[var(--v2-ink-3)] transition-transform duration-150 group-open:rotate-180 group-open:text-[var(--v2-accent)]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </summary>
                <div className="border-t border-[var(--v2-line)] py-5">
                  <p className="font-mono text-[12px] text-[var(--v2-ink-3)] uppercase">
                    30-day illustrative log · Bedroom: a single damp week builds risk slowly
                  </p>
                  <div className="mt-3.5">
                    <div className="flex items-stretch gap-2.5">
                      <div className="min-w-0 flex-1">
                        <svg
                          viewBox={`0 0 ${TW} ${TH}`}
                          className="block aspect-[460/116] h-auto w-full"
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
                          <path d={trendArea} fill={isDark ? '#75b8ff' : '#1745c2'} fillOpacity="0.1" />
                          <path
                            d={trendPath}
                            fill="none"
                            stroke={isDark ? '#f2f7fe' : '#0f2744'}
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
                                fill={on ? col : isDark ? '#122642' : '#e1e8f1'}
                                stroke={col}
                                strokeWidth={on ? 2.4 : 1.8}
                                className="cursor-pointer"
                                onClick={() => setSelectedDayIdx(i)}
                              />
                            )
                          })}
                        </svg>
                      </div>
                      <div
                        aria-hidden="true"
                        className="relative w-[44px] shrink-0 font-mono text-[12px] font-medium"
                      >
                        <span
                          className="absolute left-0 -translate-y-1/2"
                          style={{ top: '20.3%', color: palette.Act }}
                        >
                          Act
                        </span>
                        <span
                          className="absolute left-0 -translate-y-1/2"
                          style={{ top: '40.1%', color: palette.Watch }}
                        >
                          Watch
                        </span>
                        <span
                          className="absolute left-0 -translate-y-1/2"
                          style={{ top: '69.8%', color: palette.Safe }}
                        >
                          Safe
                        </span>
                      </div>
                    </div>
                    <div className="mt-1.5 flex justify-between pr-[54px] pl-[3%] font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
                      <span>Day 1</span>
                      <span>Day 15</span>
                      <span>Day 30</span>
                    </div>
                  </div>

                  {/* Accessible 44px day stepper + live readout */}
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--v2-line)] pt-3.5">
                    <button
                      type="button"
                      aria-label="Previous sample day"
                      disabled={selectedDayIdx <= 0}
                      onClick={() => setSelectedDayIdx((i) => Math.max(0, i - 1))}
                      className="grid size-11 shrink-0 place-items-center rounded-[6px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink)] hover:border-[var(--v2-ink)] disabled:opacity-40"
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
                      className="grid size-11 shrink-0 place-items-center rounded-[6px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink)] hover:border-[var(--v2-ink)] disabled:opacity-40"
                    >
                      <ChevronRight className="size-4" strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </details>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
