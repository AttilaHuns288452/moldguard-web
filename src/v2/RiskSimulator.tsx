import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { motion, useSpring, useTransform } from 'motion/react'
import { AlertTriangle, ArrowLeftRight, CheckCircle2, ChevronDown, Droplets, Flame, RotateCcw } from 'lucide-react'
import { PROBLEM, RISK_SCENARIOS, type Band } from '../content'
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

const EASE = [0.22, 1, 0.36, 1] as const

const BAND_COLORS: Record<V2Theme, Record<Band, string>> = {
  light: {
    Safe: '#156a63',
    Watch: '#965c00',
    Act: '#b92927',
  },
  dark: {
    Safe: '#5eead4',
    Watch: '#fbbf24',
    Act: '#f87171',
  },
}

const BAND_ICONS: Record<Band, typeof CheckCircle2> = {
  Safe: CheckCircle2,
  Watch: AlertTriangle,
  Act: Flame,
}

const TREND_DAYS = TREND_DAYS_SAMPLE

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

function AnimatedScore({ value }: { value: number }) {
  const spring = useSpring(value, { stiffness: 180, damping: 24, mass: 0.7 })
  const rounded = useTransform(spring, (latest) => Math.round(latest))

  useEffect(() => {
    spring.set(value)
  }, [spring, value])

  return <motion.span>{rounded}</motion.span>
}

export default function RiskSimulator({ theme, onTelemetryChange }: Props) {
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

  const isShowerSpike = matchedPreset?.id === SHOWER_SPIKE_PRESET.id
  const toggleSpikeVsDamp = () => {
    if (isShowerSpike) applyPreset('Closet')
    else applyPreset(SHOWER_SPIKE_PRESET.label)
  }

  const isDefaultBedroom =
    rh === RISK_SCENARIOS[0].rh &&
    temp === RISK_SCENARIOS[0].temp &&
    hours === RISK_SCENARIOS[0].hours

  // 48-hour oscilloscope trajectory geometry (right gutter keeps band labels clear of the curve)
  const W = 560
  const H = 136
  const padLeft = 14
  const padRight = 56
  const padY = 14
  const plotW = W - padLeft - padRight
  const plotH = H - padY * 2
  const xForH = (h: number) => padLeft + ((h - 1) / 47) * plotW
  const yForS = (s: number) => padY + (1 - s / 100) * plotH

  const linePath = curve
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xForH(p.hr).toFixed(1)} ${yForS(p.sc).toFixed(1)}`)
    .join(' ')
  const areaPath = `${linePath} L ${xForH(48).toFixed(1)} ${(padY + plotH).toFixed(1)} L ${xForH(1).toFixed(1)} ${(padY + plotH).toFixed(1)} Z`

  const basicY = yForS(result.basicSwitchOn ? 92 : 6)
  const curX = xForH(hours)
  const curY = yForS(result.index)

  // 30-day illustrative Bedroom trend geometry (right gutter for band labels)
  const TW = 480
  const TH = 114
  const tPadLeft = 16
  const tPadRight = 54
  const txFor = (day: number) => tPadLeft + ((day - 1) / 29) * (TW - tPadLeft - tPadRight)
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
      className="bg-[var(--v2-bg)] py-14 text-[var(--v2-ink)] transition-colors duration-200 lg:py-20"
    >
      <div className="v2-shell">
        {/* Editorial Intro (zero eyebrow kicker) */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="grid gap-6 lg:grid-cols-12 lg:items-end"
        >
          <div className="lg:col-span-7">
            <h2 className="text-[clamp(2.15rem,4vw,3.45rem)] leading-[1.02] font-bold tracking-[-0.034em] text-[var(--v2-ink)]">
              Score the pattern, not a single spike.
            </h2>
            <p className="mt-3.5 max-w-[56ch] text-[15.5px] leading-[1.6] text-[var(--v2-ink-2)]">
              A hot shower pushes humidity past 80% for minutes. Mold needs sustained hours. Compare a brief shower spike against lingering dampness below.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 lg:col-span-5 lg:justify-end">
            <button
              type="button"
              onClick={toggleSpikeVsDamp}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[var(--v2-accent)]/40 bg-[var(--v2-accent-soft)] px-4 text-[13.5px] font-medium text-[var(--v2-ink)] whitespace-nowrap shrink-0 transition-colors hover:border-[var(--v2-accent)]"
            >
              <ArrowLeftRight className="size-3.5 text-[var(--v2-accent)]" strokeWidth={2} aria-hidden="true" />
              <span>{isShowerSpike ? 'Compare: 26h lingering damp' : 'Compare: 1h shower spike'}</span>
            </button>

            <button
              type="button"
              disabled={isDefaultBedroom}
              onClick={() => applyPreset(RISK_SCENARIOS[0].label)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] px-3.5 text-[13.5px] font-medium text-[var(--v2-ink)] whitespace-nowrap shrink-0 transition-colors hover:border-[var(--v2-ink)] disabled:cursor-default disabled:opacity-45"
            >
              <RotateCcw className="size-3.5" strokeWidth={2} aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </motion.div>

        {/* Clean Architectural Instrument Deck */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.46, ease: EASE }}
          className="mt-8 overflow-hidden rounded-[20px] border border-[var(--v2-line)] bg-[var(--v2-card)]"
        >
          {/* Instrument top rail: 5 room presets + 65% switch comparison toggle */}
          <div className="flex flex-col gap-3 border-b border-[var(--v2-line)] bg-[var(--v2-surface)] px-5 py-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between lg:px-8">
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
                    className={`relative inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] px-3.5 py-2 text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      isSpike ? 'col-span-2 sm:col-span-1' : ''
                    } ${
                      active
                        ? 'text-[var(--v2-inv-ink)]'
                        : 'text-[var(--v2-ink-2)] hover:bg-[var(--v2-card)] hover:text-[var(--v2-ink)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="v2-risk-preset-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        className="absolute inset-0 rounded-[10px] bg-[var(--v2-inv-bg)]"
                      />
                    )}
                    {isSpike && (
                      <Droplets
                        className={`relative z-10 size-3.5 ${active ? 'text-[var(--v2-inv-muted)]' : 'text-[var(--v2-accent)]'}`}
                        strokeWidth={2}
                        aria-hidden="true"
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
              className={`min-h-[44px] w-fit border-b-2 px-1 py-1 text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                showCompare
                  ? 'border-[var(--v2-accent)] text-[var(--v2-accent)]'
                  : 'border-transparent text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]'
              }`}
            >
              {showCompare ? 'Comparing 65% switch' : 'Compare 65% switch'}
            </button>
          </div>

          {/* Mobile live readout strip so sliders react visibly without scrolling */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--v2-line)] bg-[var(--v2-surface)] px-5 py-3 lg:hidden">
            <div className="flex items-center gap-2.5">
              <span className="v2-tabular font-mono text-[20px] font-bold text-[var(--v2-ink)]">
                {result.index}
                <span className="ml-0.5 text-[12px] font-normal text-[var(--v2-ink-3)]">/100</span>
              </span>
              <span
                className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--v2-line)] bg-[var(--v2-card)] px-2.5 py-1 text-[12px] font-semibold"
                style={{ color: activeColor }}
              >
                <BandIcon className="size-3.5" strokeWidth={2.2} aria-hidden="true" />
                {result.band}
              </span>
            </div>
            <div className="text-right text-[12px] leading-tight">
              <p className="font-semibold" style={{ color: activeColor }}>
                {result.dehumidifier}
              </p>
              <p className="v2-tabular font-mono text-[var(--v2-ink-3)]">
                Spread {result.dewSpreadC.toFixed(1)}°C
              </p>
            </div>
          </div>

          {/* Main Split: Left Faders / Right Live Readout & 48h Trajectory */}
          <div className="grid lg:grid-cols-12">
            {/* Left 6 cols: Tactile Faders + Side-by-Side Logic Verdict */}
            <div className="flex flex-col justify-between bg-[var(--v2-card)] p-6 lg:col-span-6 lg:border-r lg:border-[var(--v2-line)] lg:p-8">
              <div className="space-y-8">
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
                  <div className="mt-1 flex justify-between font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
                    <span>35% dry</span>
                    <span>65% basic switch</span>
                    <span>95% saturated</span>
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
                    <span>48 hrs sustained</span>
                  </div>
                </div>
              </div>

              {/* Clean Hairline Comparison Verdict */}
              {showCompare && (
                <div className="mt-9 border-t border-[var(--v2-line)] pt-5">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-[12.5px] font-medium text-[var(--v2-ink-3)]">Basic 65% switch</p>
                      <p
                        className="mt-1 text-[15px] font-semibold"
                        style={{ color: result.basicSwitchOn ? palette.Act : 'var(--v2-ink-2)' }}
                      >
                        {result.basicSwitchOn ? 'Fires ON immediately' : 'Stays OFF'}
                      </p>
                      <p className="mt-1 text-[13px] leading-snug text-[var(--v2-ink-2)]">
                        Ignores duration &amp; temperature
                      </p>
                    </div>
                    <div className="border-l border-[var(--v2-line)] pl-5">
                      <p className="text-[12.5px] font-medium text-[var(--v2-accent)]">MoldGuard logic</p>
                      <p className="mt-1 text-[15px] font-semibold" style={{ color: activeColor }}>
                        {result.dehumidifier}
                      </p>
                      <p className="mt-1 text-[13px] leading-snug text-[var(--v2-ink-2)]">
                        Weights RH, warmth &amp; hours
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 text-[13.5px] leading-relaxed text-[var(--v2-ink)]">
                    <span className="font-semibold">Verdict: </span>
                    {result.basicSwitchOn && !moldGuardOn
                      ? 'a basic 65% switch triggers on brief moisture; MoldGuard waits until dampness persists.'
                      : moldGuardOn
                        ? 'sustained warm dampness crosses the risk band, so MoldGuard runs the dehumidifier automatically.'
                        : 'both remain in standby while room air sits outside the mold window.'}
                  </p>
                </div>
              )}
            </div>

            {/* Right 6 cols: Live Risk Dial + 48h Trajectory + 4-Metric Telemetry Strip */}
            <div className="relative flex flex-col justify-between overflow-hidden border-t border-[var(--v2-line)] bg-[var(--v2-surface)] p-6 lg:col-span-6 lg:border-t-0 lg:p-8">
              {/* Reactive damp-vs-dry atmosphere glow tied to live risk band */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-all duration-500"
                style={{
                  background:
                    result.band === 'Act'
                      ? isDark
                        ? 'radial-gradient(68% 48% at 50% 18%, rgba(248, 113, 113, 0.11) 0%, transparent 72%)'
                        : 'radial-gradient(68% 48% at 50% 18%, rgba(185, 41, 39, 0.08) 0%, transparent 72%)'
                      : result.band === 'Watch'
                        ? isDark
                          ? 'radial-gradient(68% 48% at 50% 18%, rgba(251, 191, 36, 0.09) 0%, transparent 72%)'
                          : 'radial-gradient(68% 48% at 50% 18%, rgba(217, 119, 6, 0.07) 0%, transparent 72%)'
                        : isDark
                          ? 'radial-gradient(68% 48% at 50% 18%, rgba(94, 234, 212, 0.07) 0%, transparent 72%)'
                          : 'radial-gradient(68% 48% at 50% 18%, rgba(21, 106, 99, 0.06) 0%, transparent 72%)',
                }}
              />
              <div className="relative z-10">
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

                {/* Precision Radial Index Readout with Spring-Physics Arc & Rolling Counter */}
                <div className="relative mt-4 flex flex-col items-center">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-1/2 h-[140px] w-[220px] -translate-x-1/2 rounded-full blur-2xl transition-colors duration-500"
                    style={{
                      backgroundColor: activeColor,
                      opacity: isDark ? 0.16 : 0.11,
                    }}
                  />
                  <svg
                    viewBox="0 0 240 136"
                    className="relative z-10 h-auto w-[228px] max-w-full"
                    aria-hidden="true"
                  >
                    <path
                      d={FULL_GAUGE_ARC}
                      fill="none"
                      stroke={isDark ? 'rgba(216, 232, 249, 0.16)' : '#d5e2f0'}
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
                      transition={{ type: 'spring', stiffness: 170, damping: 24, mass: 0.7 }}
                      className="transition-[stroke] duration-200"
                    />
                  </svg>
                  <div className="-mt-[62px] text-center" aria-live="polite" aria-atomic="true">
                    <span className="sr-only">
                      Mold Risk Index {result.index} out of 100, {result.band} band, dehumidifier {result.dehumidifier}.
                    </span>
                    <div className="v2-tabular font-display text-[50px] leading-none font-bold text-[var(--v2-ink)]">
                      <AnimatedScore value={result.index} />
                    </div>
                    <div className="mt-3 text-[12.5px] font-medium text-[var(--v2-ink-3)]">
                      Risk index · out of 100
                    </div>
                  </div>
                </div>

                {/* 48-Hour Trajectory */}
                <div className="mt-7 border-t border-[var(--v2-line)] pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                    <span className="font-medium text-[var(--v2-ink)]">48-hour risk trajectory</span>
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

                  <svg
                    viewBox={`0 0 ${W} ${H}`}
                    className="mt-2.5 h-[136px] w-full overflow-visible"
                    role="img"
                    aria-label={`48-hour risk curve at ${rh}% humidity and ${temp} degrees Celsius, currently ${result.index} out of 100 (${result.band}) at ${hours} hours`}
                  >
                    <rect
                      x={padLeft}
                      y={padY}
                      width={plotW}
                      height={yForS(75) - padY}
                      fill={isDark ? 'rgba(248, 113, 113, 0.08)' : 'rgba(185, 41, 39, 0.05)'}
                    />
                    <rect
                      x={padLeft}
                      y={yForS(75)}
                      width={plotW}
                      height={yForS(50) - yForS(75)}
                      fill={isDark ? 'rgba(251, 191, 36, 0.07)' : 'rgba(150, 92, 0, 0.05)'}
                    />
                    <line
                      x1={padLeft}
                      x2={padLeft + plotW}
                      y1={yForS(75)}
                      y2={yForS(75)}
                      stroke={isDark ? 'rgba(248, 113, 113, 0.42)' : 'rgba(185, 41, 39, 0.35)'}
                      strokeDasharray="3 4"
                    />
                    <line
                      x1={padLeft}
                      x2={padLeft + plotW}
                      y1={yForS(50)}
                      y2={yForS(50)}
                      stroke={isDark ? 'rgba(251, 191, 36, 0.42)' : 'rgba(150, 92, 0, 0.35)'}
                      strokeDasharray="3 4"
                    />
                    <text
                      x={padLeft + plotW + 8}
                      y={padY + (yForS(75) - padY) / 2 + 4}
                      textAnchor="start"
                      fill={palette.Act}
                      fontSize="11.5"
                      fontFamily="var(--font-mono)"
                    >
                      Act
                    </text>
                    <text
                      x={padLeft + plotW + 8}
                      y={yForS(75) + (yForS(50) - yForS(75)) / 2 + 4}
                      textAnchor="start"
                      fill={palette.Watch}
                      fontSize="11.5"
                      fontFamily="var(--font-mono)"
                    >
                      Watch
                    </text>
                    <text
                      x={padLeft + plotW + 8}
                      y={yForS(50) + (padY + plotH - yForS(50)) / 2 + 4}
                      textAnchor="start"
                      fill={palette.Safe}
                      fontSize="11.5"
                      fontFamily="var(--font-mono)"
                    >
                      Safe
                    </text>

                    {showCompare && (
                      <line
                        x1={padLeft}
                        x2={padLeft + plotW}
                        y1={basicY}
                        y2={basicY}
                        stroke={isDark ? '#93aecb' : '#435c78'}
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
                      transition={{ type: 'spring', stiffness: 280, damping: 28 }}
                      y1={padY}
                      y2={padY + plotH}
                      stroke={isDark ? 'rgba(241, 246, 253, 0.25)' : 'rgba(18, 48, 82, 0.25)'}
                      strokeDasharray="2 3"
                    />
                    <motion.circle
                      initial={false}
                      animate={{ cx: curX, cy: curY }}
                      transition={{ type: 'spring', stiffness: 280, damping: 28 }}
                      r="5.5"
                      fill={activeColor}
                      stroke={isDark ? '#0c1a2e' : '#ffffff'}
                      strokeWidth="2.2"
                    />
                  </svg>

                  <div className="flex justify-between pr-12 pl-3 font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
                    <span>1h</span>
                    <span>12h</span>
                    <span>24h</span>
                    <span>36h</span>
                    <span>48h</span>
                  </div>
                </div>
              </div>

              {/* 4-Metric Psychrometric Telemetry Bar */}
              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[var(--v2-line)] pt-4 sm:grid-cols-4">
                <div>
                  <p className="text-[12px] text-[var(--v2-ink-3)]">Dew point</p>
                  <p className="mt-1 v2-tabular font-mono text-[15px] font-semibold text-[var(--v2-ink)]">
                    {result.dewPointC.toFixed(1)}°C
                  </p>
                </div>
                <div className="border-l border-[var(--v2-line)] pl-3">
                  <p className="text-[12px] text-[var(--v2-ink-3)]">Dew spread</p>
                  <p className="mt-1 v2-tabular font-mono text-[15px] font-semibold text-[var(--v2-ink)]">
                    {result.dewSpreadC.toFixed(1)}°C
                  </p>
                  <p className="mt-0.5 text-[12px] text-[var(--v2-ink-3)]">
                    {result.dewSpreadC < 2
                      ? 'Near condensation'
                      : result.dewSpreadC < 5
                        ? 'Cool walls watch'
                        : 'Well above dew'}
                  </p>
                </div>
                <div className="sm:border-l sm:border-[var(--v2-line)] sm:pl-3">
                  <p className="text-[12px] text-[var(--v2-ink-3)]">Dehumidifier</p>
                  <p className="mt-1 text-[14.5px] font-semibold" style={{ color: activeColor }}>
                    {result.dehumidifier}
                  </p>
                </div>
                <div className="border-l border-[var(--v2-line)] pl-3">
                  <p className="text-[12px] text-[var(--v2-ink-3)]">1 L tank status</p>
                  <p className="mt-1 text-[13.5px] font-semibold text-[var(--v2-ink)]">
                    {result.tankStatus}
                  </p>
                </div>
              </div>

              <p className="mt-4 border-t border-[var(--v2-line)] pt-3.5 text-[13.5px] leading-relaxed text-[var(--v2-ink-2)]">
                {result.note}
              </p>

              <details className="group mt-3 border-t border-[var(--v2-line)] pt-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[12.5px] font-medium text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]">
                  <span>How this illustrative index works</span>
                  <ChevronDown
                    className="size-4 shrink-0 transition-transform duration-150 group-open:rotate-180"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--v2-ink-3)]">
                  Dew point uses the Magnus-Tetens approximation (a = 17.625, b = 243.04°C) to compute air-to-dew-point spread (T - Td). The Risk Index blends relative humidity, temperature suitability, and exposure duration continuously to illustrate why brief spikes differ from lingering dampness. Final hardware activation thresholds are set during calibration.
                </p>
              </details>
            </div>
          </div>
        </motion.div>

        {/* Grounded Proof Band: 30-Day Bedroom Log + 4 Unboxed Problem Truths */}
        <div className="mt-16 grid gap-10 border-t border-[var(--v2-line)] pt-14 lg:mt-20 lg:grid-cols-12 lg:items-start lg:gap-12 lg:pt-16">
          {/* Left 5 cols: Interactive 30-Day Illustrative Bedroom Log */}
          <div className="lg:col-span-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[12.5px] font-medium text-[var(--v2-ink-3)]">
                30-day illustrative log · Bedroom
              </p>
              <span
                className="font-mono text-[12.5px] font-semibold whitespace-nowrap v2-tabular"
                style={{ color: palette[activeTrendBand] }}
              >
                Day {activeTrend.day} · {activeTrend.risk} {activeTrendBand}
              </span>
            </div>
            <h3 className="mt-2 text-[21px] leading-[1.2] font-[650] text-[var(--v2-ink)]">
              A single damp week builds risk slowly.
            </h3>

            <div className="mt-5 rounded-[16px] border border-[var(--v2-line)] bg-[var(--v2-surface)] p-5">
              <svg
                viewBox={`0 0 ${TW} ${TH}`}
                className="h-[132px] w-full overflow-visible"
                role="group"
                aria-label="Illustrative 30-day Bedroom mold risk trend. Hover, tap, or focus points to inspect daily readings."
              >
                <line
                  x1={tPadLeft}
                  x2={TW - tPadRight}
                  y1={tyFor(75)}
                  y2={tyFor(75)}
                  stroke={isDark ? 'rgba(248, 113, 113, 0.35)' : 'rgba(185, 41, 39, 0.3)'}
                  strokeDasharray="3 4"
                />
                <text
                  x={TW - tPadRight + 8}
                  y={tyFor(75) + 4}
                  textAnchor="start"
                  fill={palette.Act}
                  fontSize="11"
                  fontFamily="var(--font-mono)"
                >
                  Act
                </text>
                <line
                  x1={tPadLeft}
                  x2={TW - tPadRight}
                  y1={tyFor(50)}
                  y2={tyFor(50)}
                  stroke={isDark ? 'rgba(251, 191, 36, 0.35)' : 'rgba(150, 92, 0, 0.3)'}
                  strokeDasharray="3 4"
                />
                <text
                  x={TW - tPadRight + 8}
                  y={tyFor(50) + 4}
                  textAnchor="start"
                  fill={palette.Watch}
                  fontSize="11"
                  fontFamily="var(--font-mono)"
                >
                  Watch
                </text>
                <path d={trendArea} fill={isDark ? '#60a5fa' : '#1d4ed8'} fillOpacity="0.1" />
                <path
                  d={trendPath}
                  fill="none"
                  stroke={isDark ? '#f1f6fd' : '#123052'}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {TREND_DAYS.map((p, i) => {
                  const cx = txFor(p.day)
                  const cy = tyFor(p.risk)
                  const on = i === selectedDayIdx
                  const b = bandForScore(p.risk)
                  const col = palette[b]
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
                        fill={on ? col : isDark ? '#0c1a2e' : '#ffffff'}
                        stroke={col}
                        strokeWidth={on ? 2.2 : 1.8}
                        className="pointer-events-none"
                      />
                    </g>
                  )
                })}
              </svg>
              <div className="mt-2 flex items-center justify-between font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
                <span>Day 1</span>
                <span>Day 10</span>
                <span>Day 20</span>
                <span>Day 30</span>
              </div>
              <p className="mt-1.5 text-center font-mono text-[12px] text-[var(--v2-ink-2)] v2-tabular">
                Selected: Day {activeTrend.day} · {activeTrend.rh}% RH · {activeTrend.risk}/100 {activeTrendBand}
              </p>
            </div>
          </div>

          {/* Right 7 cols: 2×2 Unboxed Problem Truths */}
          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:col-span-7">
            {PROBLEM.items.map((item, idx) => (
              <div key={item.title} className="border-t border-[var(--v2-line)] pt-4">
                <p className="font-mono text-[12px] text-[var(--v2-accent)]">0{idx + 1}</p>
                <h3 className="mt-1.5 text-[16.5px] leading-snug font-[650] text-[var(--v2-ink)]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--v2-ink-2)]">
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
