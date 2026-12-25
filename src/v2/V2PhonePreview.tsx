import { useState } from 'react'
import {
  Activity,
  BarChart3,
  Droplets,
  Home,
  Power,
  SlidersHorizontal,
  Thermometer,
} from 'lucide-react'
import type { Band } from '../content'
import { bandForScore } from './riskModel'
import type { V2LiveTelemetry } from './V2App'

export type PhoneScreenId = 'home' | 'detail' | 'control' | 'analytics'

type Props = {
  screen: PhoneScreenId
  telemetry: V2LiveTelemetry
  onNavigateScreen: (screen: PhoneScreenId) => void
}

function bandColor(band: Band): string {
  if (band === 'Act') return 'var(--v2-act)'
  if (band === 'Watch') return 'var(--v2-watch)'
  return 'var(--v2-safe)'
}

function bandHeadline(band: Band): string {
  if (band === 'Act') return 'Action needed'
  if (band === 'Watch') return 'Watch conditions'
  return 'Conditions steady'
}

function bandSummary(band: Band): string {
  if (band === 'Act') return 'Sustained dampness. Drying active.'
  if (band === 'Watch') return 'Risk climbing. Monitoring closely.'
  return 'Room sits in the safe range.'
}

function RingGauge({
  value,
  band,
  size = 104,
  stroke = 9,
}: {
  value: number
  band: Band
  size?: number
  stroke?: number
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const clamped = Math.max(0, Math.min(100, value))
  const offset = c * (1 - clamped / 100)
  const color = bandColor(band)

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--v2-surface-strong)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 280ms cubic-bezier(0.22,1,0.36,1), stroke 220ms ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="v2-tabular font-display text-[22px] leading-none font-bold text-[var(--v2-ink)]">
          {clamped}
        </span>
        <span className="mt-0.5 text-[12px] font-semibold" style={{ color }}>
          {band}
        </span>
      </div>
    </div>
  )
}

const NAV_ITEMS: { id: PhoneScreenId; label: string; Icon: typeof Home }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'detail', label: 'Detail', Icon: Activity },
  { id: 'control', label: 'Control', Icon: SlidersHorizontal },
  { id: 'analytics', label: 'History', Icon: BarChart3 },
]

// Frozen 6-day historical illustrative sample; only Day 7 ("Now") follows the Risk Simulator
const HIST_RH = [52, 55, 62, 68, 63, 58]
const HIST_RISK = [33, 38, 46, 56, 48, 41]

export default function V2PhonePreview({ screen, telemetry, onNavigateScreen }: Props) {
  const [controlMode, setControlMode] = useState<'auto' | 'manual'>('auto')
  const [manualOn, setManualOn] = useState(false)

  const color = bandColor(telemetry.riskBand)
  const effectiveDehumidifier =
    controlMode === 'manual'
      ? manualOn
        ? 'Manual drying'
        : 'Paused manually'
      : telemetry.dehumidifierState
  const isDrying =
    controlMode === 'manual' ? manualOn : telemetry.dehumidifierState === 'Active drying'
  const effectiveStatusColor =
    controlMode === 'manual'
      ? manualOn
        ? 'var(--v2-accent)'
        : 'var(--v2-ink-2)'
      : color
  const hourUnit = telemetry.hours === 1 ? 'hr' : 'hrs'

  const rhPoints = [...HIST_RH, telemetry.rh]
  const riskPoints = [...HIST_RISK, telemetry.riskIndex]
  const avgRh = Math.round(rhPoints.reduce((a, b) => a + b, 0) / rhPoints.length)
  const peakRisk = Math.max(...riskPoints)
  const peakBand = bandForScore(peakRisk)

  const toPoly = (vals: number[]) =>
    vals
      .map((v, i) => {
        const x = 30 + (i / 6) * 214
        const y = 12 + (1 - v / 100) * 92
        return `${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(' ')

  return (
    <div className="flex h-full w-full flex-col bg-[var(--v2-bg-hero)] text-[var(--v2-ink)]">
      {/* Clean App Header (no fake 9:41 timestamp, Dynamic Island, or Wi-Fi bars) */}
      <div className="flex h-[56px] shrink-0 items-center justify-between border-b border-[var(--v2-line)] bg-[var(--v2-card)] px-3.5">
        <div className="min-w-0">
          <p className="truncate font-display text-[15px] leading-tight font-bold text-[var(--v2-ink)]">
            {telemetry.roomName}
          </p>
          <p className="text-[12px] leading-tight text-[var(--v2-ink-3)]">
            Illustrative preview
          </p>
        </div>
        <span
          className="rounded-[7px] border border-[var(--v2-line)] bg-[var(--v2-surface)] px-2.5 py-0.5 text-[12px] font-semibold"
          style={{ color }}
        >
          {telemetry.riskBand}
        </span>
      </div>

      {/* Screen Content (12px+ readable typography, zero overflow clipping) */}
      <div className="flex min-h-0 flex-1 flex-col justify-between gap-2.5 overflow-y-auto p-3">
        {screen === 'home' && (
          <>
            <div className="flex items-center justify-between gap-2 rounded-[13px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-3">
              <div className="min-w-0 space-y-1">
                <p className="text-[12px] font-medium text-[var(--v2-ink-3)]">Mold Risk Index</p>
                <p className="font-display text-[15px] leading-tight font-bold text-[var(--v2-ink)]">
                  {bandHeadline(telemetry.riskBand)}
                </p>
                <p className="text-[12px] leading-snug text-[var(--v2-ink-2)]">
                  {bandSummary(telemetry.riskBand)}
                </p>
              </div>
              <div className="shrink-0">
                <RingGauge value={telemetry.riskIndex} band={telemetry.riskBand} size={86} stroke={8} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-3">
                <div className="flex items-center justify-between text-[var(--v2-ink-3)]">
                  <span className="text-[12px] font-medium">Humidity</span>
                  <Droplets className="size-3.5 text-[var(--v2-accent)]" strokeWidth={2} aria-hidden="true" />
                </div>
                <p className="v2-tabular mt-1.5 font-display text-[19px] leading-none font-bold text-[var(--v2-ink)]">
                  {telemetry.rh}%
                </p>
              </div>

              <div className="rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-3">
                <div className="flex items-center justify-between text-[var(--v2-ink-3)]">
                  <span className="text-[12px] font-medium">Temp</span>
                  <Thermometer className="size-3.5 text-[var(--v2-accent)]" strokeWidth={2} aria-hidden="true" />
                </div>
                <p className="v2-tabular mt-1.5 font-display text-[19px] leading-none font-bold text-[var(--v2-ink)]">
                  {telemetry.tempC}°C
                </p>
              </div>
            </div>

            <div className="space-y-1.5 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[var(--v2-ink)]">Dehumidifier</span>
                <span
                  className="rounded-[6px] bg-[var(--v2-surface)] px-2 py-0.5 text-[12px] font-semibold"
                  style={{ color: effectiveStatusColor }}
                >
                  {effectiveDehumidifier}
                </span>
              </div>
              <p className="text-[12px] leading-snug text-[var(--v2-ink-2)]">
                Duration: <span className="font-mono text-[var(--v2-ink)] v2-tabular">{telemetry.hours} {hourUnit}</span>
                {' · '}
                {controlMode === 'manual' ? 'Manual override' : 'Automatic mode'}
              </p>
            </div>

            <div className="space-y-2 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-3">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-semibold text-[var(--v2-ink)]">1 L water tank</span>
                <span className="font-medium text-[var(--v2-safe)]">Monitored</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--v2-surface-strong)]">
                <div className="h-full w-1/4 rounded-full bg-[var(--v2-accent)]" />
              </div>
              <p className="text-[12px] leading-snug text-[var(--v2-ink-3)]">
                Sample level · alerts before full
              </p>
            </div>
          </>
        )}

        {screen === 'detail' && (
          <>
            <div className="flex flex-col items-center rounded-[13px] border border-[var(--v2-line)] bg-[var(--v2-card)] px-3 py-3.5 text-center">
              <RingGauge value={telemetry.riskIndex} band={telemetry.riskBand} size={112} stroke={10} />
              <p className="mt-2 font-display text-[15px] font-bold text-[var(--v2-ink)]">
                {bandHeadline(telemetry.riskBand)}
              </p>
              <p className="mt-0.5 text-[12px] leading-snug text-[var(--v2-ink-2)]">
                {bandSummary(telemetry.riskBand)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2.5">
                <p className="text-[12px] text-[var(--v2-ink-3)]">Humidity</p>
                <p className="v2-tabular mt-1 font-mono text-[15px] font-bold text-[var(--v2-ink)]">
                  {telemetry.rh}% RH
                </p>
              </div>
              <div className="rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2.5">
                <p className="text-[12px] text-[var(--v2-ink-3)]">Temp</p>
                <p className="v2-tabular mt-1 font-mono text-[15px] font-bold text-[var(--v2-ink)]">
                  {telemetry.tempC}°C
                </p>
              </div>
              <div className="rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2.5">
                <p className="text-[12px] text-[var(--v2-ink-3)]">Dew point</p>
                <p className="v2-tabular mt-1 font-mono text-[15px] font-bold text-[var(--v2-ink)]">
                  {telemetry.dewPointC.toFixed(1)}°C
                </p>
              </div>
              <div className="rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2.5">
                <p className="text-[12px] text-[var(--v2-ink-3)]">Spread</p>
                <p className="v2-tabular mt-1 font-mono text-[15px] font-bold text-[var(--v2-ink)]">
                  +{telemetry.dewSpreadC.toFixed(1)}°C
                </p>
              </div>
            </div>

            <div className="space-y-1 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-3">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-semibold text-[var(--v2-ink)]">Exposure</span>
                <span className="font-mono font-semibold text-[var(--v2-accent)] v2-tabular">
                  {telemetry.hours} {hourUnit}
                </span>
              </div>
              <p className="text-[12px] leading-snug text-[var(--v2-ink-2)]">
                Duration separates short spikes from lingering dampness.
              </p>
            </div>
          </>
        )}

        {screen === 'control' && (
          <>
            <div
              role="group"
              aria-label="Preview control mode"
              className="grid grid-cols-2 gap-1 rounded-[11px] border border-[var(--v2-line)] bg-[var(--v2-surface)] p-1"
            >
              <button
                type="button"
                aria-pressed={controlMode === 'auto'}
                onClick={() => setControlMode('auto')}
                className={`min-h-[44px] rounded-[8px] text-[13px] font-semibold transition-colors ${
                  controlMode === 'auto'
                    ? 'bg-[var(--v2-inv-bg)] text-[var(--v2-inv-ink)]'
                    : 'text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]'
                }`}
              >
                Automatic
              </button>
              <button
                type="button"
                aria-pressed={controlMode === 'manual'}
                onClick={() => setControlMode('manual')}
                className={`min-h-[44px] rounded-[8px] text-[13px] font-semibold transition-colors ${
                  controlMode === 'manual'
                    ? 'bg-[var(--v2-inv-bg)] text-[var(--v2-inv-ink)]'
                    : 'text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]'
                }`}
              >
                Manual
              </button>
            </div>

            <div className="space-y-3 rounded-[13px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[var(--v2-ink)]">Dehumidifier</p>
                  <p className="text-[12px] font-medium" style={{ color: effectiveStatusColor }}>
                    {effectiveDehumidifier}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setControlMode('manual')
                    setManualOn((v) => !v)
                  }}
                  aria-pressed={isDrying}
                  aria-label={isDrying ? 'Turn preview dehumidifier off' : 'Turn preview dehumidifier on'}
                  className={`grid size-11 shrink-0 place-items-center rounded-[10px] border transition-colors ${
                    isDrying
                      ? 'border-[var(--v2-accent-btn)] bg-[var(--v2-accent-btn)] text-white'
                      : 'border-[var(--v2-line-hi)] bg-[var(--v2-surface)] text-[var(--v2-ink-2)]'
                  }`}
                >
                  <Power className="size-4" strokeWidth={2.2} aria-hidden="true" />
                </button>
              </div>
              <p className="border-t border-[var(--v2-line)] pt-2.5 text-[12px] leading-snug text-[var(--v2-ink-2)]">
                {controlMode === 'auto'
                  ? 'Automatic rule runs when risk stays high.'
                  : 'Manual override active in this preview only.'}
              </p>
            </div>

            <div className="space-y-2 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-3.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-semibold text-[var(--v2-ink)]">1 L water tank</span>
                <span className="rounded-[6px] bg-[var(--v2-surface)] px-2 py-0.5 font-semibold text-[var(--v2-safe)]">
                  Sample
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--v2-surface-strong)]">
                <div className="h-full w-1/4 rounded-full bg-[var(--v2-accent)]" />
              </div>
              <p className="text-[12px] leading-snug text-[var(--v2-ink-3)]">
                Alerts before the removable tank is full.
              </p>
            </div>

            <div className="flex items-center justify-between rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] px-3.5 py-3 text-[12px]">
              <span className="text-[var(--v2-ink-2)]">Room status</span>
              <span className="font-semibold v2-tabular" style={{ color }}>
                {telemetry.riskIndex}/100 · {telemetry.riskBand}
              </span>
            </div>
          </>
        )}

        {screen === 'analytics' && (
          <>
            <div className="grid grid-cols-3 gap-1.5">
              <div className="rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2 text-center">
                <p className="text-[12px] text-[var(--v2-ink-3)]">Now</p>
                <p className="v2-tabular mt-0.5 font-mono text-[14px] font-bold text-[var(--v2-ink)]">
                  {telemetry.rh}%
                </p>
              </div>
              <div className="rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2 text-center">
                <p className="text-[12px] text-[var(--v2-ink-3)]">Avg</p>
                <p className="v2-tabular mt-0.5 font-mono text-[14px] font-bold text-[var(--v2-ink)]">
                  {avgRh}%
                </p>
              </div>
              <div className="rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2 text-center">
                <p className="text-[12px] text-[var(--v2-ink-3)]">Peak</p>
                <p
                  className="v2-tabular mt-0.5 font-mono text-[14px] font-bold"
                  style={{ color: bandColor(peakBand) }}
                >
                  {peakRisk}
                </p>
              </div>
            </div>

            <div className="space-y-2 rounded-[13px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <p className="text-[12px] font-semibold text-[var(--v2-ink)]">7-day sample</p>
                <div className="flex items-center gap-2.5 text-[12px] text-[var(--v2-ink-3)]">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-[2px] w-2.5 bg-[var(--v2-ink)]" />
                    RH
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-[2px] w-2.5 border-t-2 border-dashed border-[var(--v2-accent)]" />
                    Risk
                  </span>
                </div>
              </div>

              <svg
                viewBox="0 0 256 116"
                className="h-[150px] w-full"
                role="img"
                aria-label={`Illustrative 7-day sample chart on a 0 to 100 scale. Current humidity ${telemetry.rh}%, 7-day average ${avgRh}%, peak sample risk score ${peakRisk} (${peakBand}).`}
              >
                {[
                  { y: 12, label: '100' },
                  { y: 58, label: '50' },
                  { y: 104, label: '0' },
                ].map((tick) => (
                  <g key={tick.label}>
                    <line x1={30} x2={244} y1={tick.y} y2={tick.y} stroke="var(--v2-line)" strokeWidth="1" />
                    <text
                      x={24}
                      y={tick.y + 4}
                      textAnchor="end"
                      fontSize="12"
                      fill="var(--v2-ink-3)"
                      fontFamily="var(--font-mono)"
                    >
                      {tick.label}
                    </text>
                  </g>
                ))}
                <polyline
                  points={toPoly(riskPoints)}
                  fill="none"
                  stroke="var(--v2-accent)"
                  strokeWidth="2.2"
                  strokeDasharray="4 3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={toPoly(rhPoints)}
                  fill="none"
                  stroke="var(--v2-ink)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle
                  cx={244}
                  cy={12 + (1 - telemetry.rh / 100) * 92}
                  r="3.5"
                  fill="var(--v2-ink)"
                />
              </svg>

              <div className="flex justify-between pl-6 pr-1 text-[12px] text-[var(--v2-ink-3)]">
                <span>D1</span>
                <span>D3</span>
                <span>D5</span>
                <span>Now</span>
              </div>
            </div>

            <div className="space-y-1 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-3">
              <p className="text-[12px] font-semibold text-[var(--v2-ink)]">Shared 0 to 100 scale</p>
              <p className="text-[12px] leading-snug text-[var(--v2-ink-2)]">
                Days 1 to 6 are fixed sample history; Now reflects the simulator.
              </p>
            </div>
          </>
        )}
      </div>

      {/* Bottom Tab Bar (48px tall targets, semantic aria-pressed buttons) */}
      <div
        role="group"
        aria-label="Preview app screens"
        className="grid h-[56px] shrink-0 grid-cols-4 border-t border-[var(--v2-line)] bg-[var(--v2-card)] px-1"
      >
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = screen === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigateScreen(id)}
              aria-pressed={active}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-[8px] text-[12px] font-medium transition-colors ${
                active ? 'text-[var(--v2-accent)]' : 'text-[var(--v2-ink-3)] hover:text-[var(--v2-ink)]'
              }`}
            >
              <Icon className="size-4" strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
              <span>{label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
