import { useState } from 'react'
import {
  Activity,
  BarChart3,
  Droplets,
  Home,
  Power,
  SlidersHorizontal,
  Thermometer,
  Wifi,
} from 'lucide-react'
import type { Band } from '../content'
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
  if (band === 'Act') return 'Sustained dampness detected. Automatic drying engaged.'
  if (band === 'Watch') return 'Risk is climbing. Monitoring closely before acting.'
  return 'No action needed. Room stays inside the safe range.'
}

function RingGauge({
  value,
  band,
  size = 112,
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
        <span className="v2-tabular font-display text-[24px] leading-none font-bold text-[var(--v2-ink)]">
          {clamped}
        </span>
        <span className="mt-0.5 text-[10px] font-medium text-[var(--v2-ink-3)]">/ 100</span>
        <span
          className="mt-1 text-[10.5px] font-semibold tracking-wide uppercase"
          style={{ color }}
        >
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

export default function V2PhonePreview({ screen, telemetry, onNavigateScreen }: Props) {
  const [controlMode, setControlMode] = useState<'auto' | 'manual'>('auto')
  const [manualOn, setManualOn] = useState(false)

  const color = bandColor(telemetry.riskBand)
  const effectiveDehumidifier =
    controlMode === 'manual' ? (manualOn ? 'Manual drying' : 'Paused manually') : telemetry.dehumidifierState
  const isDrying =
    controlMode === 'manual' ? manualOn : telemetry.dehumidifierState === 'Active drying'

  // 7-day illustrative trend curve scaled softly to current live reading
  const lastRh = telemetry.rh
  const lastRisk = telemetry.riskIndex
  const rhPoints = [
    Math.max(38, lastRh - 6),
    Math.max(40, lastRh - 2),
    Math.min(90, lastRh + 7),
    Math.min(92, lastRh + 10),
    Math.min(90, lastRh + 5),
    Math.max(40, lastRh + 1),
    lastRh,
  ]
  const riskPoints = [
    Math.max(12, lastRisk - 9),
    Math.max(14, lastRisk - 4),
    Math.min(96, lastRisk + 12),
    Math.min(98, lastRisk + 18),
    Math.min(96, lastRisk + 10),
    Math.max(16, lastRisk + 3),
    lastRisk,
  ]
  const avgRh = Math.round(rhPoints.reduce((a, b) => a + b, 0) / rhPoints.length)
  const peakRisk = Math.max(...riskPoints)

  const toPoly = (vals: number[], min: number, max: number) =>
    vals
      .map((v, i) => {
        const x = 14 + (i / 6) * 204
        const y = 12 + (1 - (v - min) / Math.max(1, max - min)) * 84
        return `${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(' ')

  return (
    <div className="flex h-full w-full flex-col bg-[var(--v2-bg-hero)] text-[var(--v2-ink)]">
      {/* Compact iOS-style status bar with clean dynamic island notch */}
      <div className="flex h-[26px] shrink-0 items-center justify-between bg-[var(--v2-card)] px-4 text-[10px] font-semibold text-[var(--v2-ink-2)]">
        <span className="v2-tabular">9:41</span>
        <span aria-hidden="true" className="h-[11px] w-[54px] rounded-full bg-[var(--v2-ink)]/15" />
        <Wifi className="size-3 text-[var(--v2-ink-2)]" strokeWidth={2.2} aria-hidden="true" />
      </div>

      {/* App Header */}
      <div className="flex h-[44px] shrink-0 items-center justify-between border-b border-[var(--v2-line)] bg-[var(--v2-card)] px-3.5">
        <div className="min-w-0">
          <p className="truncate font-display text-[13.5px] leading-tight font-bold text-[var(--v2-ink)]">
            {telemetry.presetLabel}
          </p>
          <p className="flex items-center gap-1.5 text-[10.5px] leading-tight text-[var(--v2-ink-3)]">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full"
              style={{ backgroundColor: 'var(--v2-safe)' }}
            />
            Device online
          </p>
        </div>
        <span
          className="rounded-[7px] border border-[var(--v2-line)] bg-[var(--v2-surface)] px-2 py-0.5 font-mono text-[10.5px] font-semibold v2-tabular"
          style={{ color }}
        >
          {telemetry.riskBand}
        </span>
      </div>

      {/* Full-height balanced screen content (zero dead void, zero internal scroll clipping) */}
      <div className="flex min-h-0 flex-1 flex-col justify-between gap-2 overflow-y-auto p-2.5">
        {screen === 'home' && (
          <>
            <div className="flex items-center justify-between gap-2 rounded-[14px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2.5">
              <div className="min-w-0 space-y-1">
                <p className="text-[10px] font-medium text-[var(--v2-ink-3)]">Mold Risk Index</p>
                <p className="font-display text-[14.5px] leading-tight font-bold text-[var(--v2-ink)]">
                  {bandHeadline(telemetry.riskBand)}
                </p>
                <p className="text-[10px] leading-snug text-[var(--v2-ink-2)]">
                  {bandSummary(telemetry.riskBand)}
                </p>
              </div>
              <div className="shrink-0">
                <RingGauge value={telemetry.riskIndex} band={telemetry.riskBand} size={86} stroke={7.5} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2.5">
                <div className="flex items-center justify-between text-[var(--v2-ink-3)]">
                  <span className="text-[10px] font-medium">Humidity</span>
                  <Droplets className="size-3.5 text-[var(--v2-accent)]" strokeWidth={2} aria-hidden="true" />
                </div>
                <p className="v2-tabular mt-1 font-display text-[17px] leading-none font-bold text-[var(--v2-ink)]">
                  {telemetry.rh}%
                </p>
                <p className="mt-1 text-[9.5px] text-[var(--v2-ink-3)]">Relative humidity</p>
              </div>

              <div className="rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2.5">
                <div className="flex items-center justify-between text-[var(--v2-ink-3)]">
                  <span className="text-[10px] font-medium">Temperature</span>
                  <Thermometer className="size-3.5 text-[var(--v2-accent)]" strokeWidth={2} aria-hidden="true" />
                </div>
                <p className="v2-tabular mt-1 font-display text-[17px] leading-none font-bold text-[var(--v2-ink)]">
                  {telemetry.tempC}°C
                </p>
                <p className="mt-1 text-[9.5px] text-[var(--v2-ink-3)]">Ambient room air</p>
              </div>
            </div>

            <div className="space-y-1.5 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-semibold text-[var(--v2-ink)]">Automatic response</span>
                <span
                  className="rounded-[6px] bg-[var(--v2-surface)] px-2 py-0.5 text-[9.5px] font-semibold"
                  style={{ color }}
                >
                  {telemetry.dehumidifierState}
                </span>
              </div>
              <p className="text-[10px] leading-snug text-[var(--v2-ink-2)]">
                Watches humidity, temperature, and hours held damp before running the built-in dryer.
              </p>
              <p className="border-t border-[var(--v2-line)] pt-1.5 text-[10px] font-medium text-[var(--v2-ink-3)]">
                Window held damp: <span className="font-mono text-[var(--v2-ink)] v2-tabular">{telemetry.hours}h</span> · {telemetry.riskBand} band
              </p>
            </div>

            <div className="space-y-1.5 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2.5">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-semibold text-[var(--v2-ink)]">1 L water tank</span>
                <span className="font-mono text-[9.5px] font-medium text-[var(--v2-safe)] v2-tabular">
                  {isDrying ? '38%' : '24%'} · Ready
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--v2-surface-strong)]">
                <div
                  className="h-full rounded-full bg-[var(--v2-accent)]"
                  style={{ width: isDrying ? '38%' : '24%' }}
                />
              </div>
              <p className="text-[9.5px] text-[var(--v2-ink-3)]">Level-monitored removable reservoir</p>
            </div>
          </>
        )}

        {screen === 'detail' && (
          <>
            <div className="flex flex-col items-center rounded-[14px] border border-[var(--v2-line)] bg-[var(--v2-card)] px-3 py-4 text-center">
              <RingGauge value={telemetry.riskIndex} band={telemetry.riskBand} size={124} stroke={10} />
              <p className="mt-2.5 font-display text-[13.5px] font-bold text-[var(--v2-ink)]">
                {bandHeadline(telemetry.riskBand)}
              </p>
              <p className="mt-0.5 text-[10.5px] leading-snug text-[var(--v2-ink-2)]">
                {bandSummary(telemetry.riskBand)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-[11px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2.5">
                <p className="text-[10px] text-[var(--v2-ink-3)]">Humidity</p>
                <p className="v2-tabular mt-1 font-mono text-[15px] font-bold text-[var(--v2-ink)]">
                  {telemetry.rh}% RH
                </p>
              </div>
              <div className="rounded-[11px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2.5">
                <p className="text-[10px] text-[var(--v2-ink-3)]">Temperature</p>
                <p className="v2-tabular mt-1 font-mono text-[15px] font-bold text-[var(--v2-ink)]">
                  {telemetry.tempC}°C
                </p>
              </div>
              <div className="rounded-[11px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2.5">
                <p className="text-[10px] text-[var(--v2-ink-3)]">Dew point</p>
                <p className="v2-tabular mt-1 font-mono text-[15px] font-bold text-[var(--v2-ink)]">
                  {telemetry.dewPointC.toFixed(1)}°C
                </p>
              </div>
              <div className="rounded-[11px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2.5">
                <p className="text-[10px] text-[var(--v2-ink-3)]">Dew margin</p>
                <p className="v2-tabular mt-1 font-mono text-[15px] font-bold text-[var(--v2-ink)]">
                  {telemetry.dewMarginC >= 0 ? '+' : ''}
                  {telemetry.dewMarginC.toFixed(1)}°C
                </p>
              </div>
            </div>

            <div className="space-y-1.5 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[var(--v2-ink)]">Exposure window</span>
                <span className="font-mono text-[11px] font-semibold text-[var(--v2-accent)] v2-tabular">
                  {telemetry.hours} hrs
                </span>
              </div>
              <p className="text-[10.5px] leading-snug text-[var(--v2-ink-2)]">
                Duration separates short shower spikes from sustained dampness that encourages mold growth.
              </p>
            </div>
          </>
        )}

        {screen === 'control' && (
          <>
            <div className="grid grid-cols-2 gap-1 rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-surface)] p-1">
              <button
                type="button"
                onClick={() => setControlMode('auto')}
                className={`rounded-[7px] py-2 text-[11px] font-semibold transition-colors ${
                  controlMode === 'auto'
                    ? 'bg-[var(--v2-inv-bg)] text-[var(--v2-inv-ink)]'
                    : 'text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]'
                }`}
              >
                Automatic
              </button>
              <button
                type="button"
                onClick={() => setControlMode('manual')}
                className={`rounded-[7px] py-2 text-[11px] font-semibold transition-colors ${
                  controlMode === 'manual'
                    ? 'bg-[var(--v2-inv-bg)] text-[var(--v2-inv-ink)]'
                    : 'text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]'
                }`}
              >
                Manual
              </button>
            </div>

            <div className="space-y-3 rounded-[14px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[12px] font-semibold text-[var(--v2-ink)]">Built-in dehumidifier</p>
                  <p className="text-[10.5px] text-[var(--v2-ink-3)]">{effectiveDehumidifier}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setControlMode('manual')
                    setManualOn((v) => !v)
                  }}
                  aria-pressed={isDrying}
                  aria-label={isDrying ? 'Turn dehumidifier off' : 'Turn dehumidifier on'}
                  className={`grid size-9 shrink-0 place-items-center rounded-[9px] border transition-colors ${
                    isDrying
                      ? 'border-[var(--v2-accent-btn)] bg-[var(--v2-accent-btn)] text-white'
                      : 'border-[var(--v2-line-hi)] bg-[var(--v2-surface)] text-[var(--v2-ink-2)]'
                  }`}
                >
                  <Power className="size-4" strokeWidth={2.2} aria-hidden="true" />
                </button>
              </div>
              <div className="border-t border-[var(--v2-line)] pt-2.5 text-[10.5px] leading-snug text-[var(--v2-ink-2)]">
                {controlMode === 'auto'
                  ? 'Automatic rule active: runs when the Mold Risk Index stays elevated.'
                  : 'Manual override active inside this preview. Tap Automatic to return control.'}
              </div>
            </div>

            <div className="space-y-2 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-3.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[var(--v2-ink)]">Water tank level</span>
                <span className="rounded-[6px] bg-[var(--v2-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--v2-safe)]">
                  Ready
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--v2-surface-strong)]">
                <div className="h-full rounded-full bg-[var(--v2-accent)]" style={{ width: isDrying ? '38%' : '24%' }} />
              </div>
              <p className="text-[10px] text-[var(--v2-ink-3)]">
                1 L removable tank. You get an alert before it fills.
              </p>
            </div>

            <div className="divide-y divide-[var(--v2-line)] rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] px-3">
              <div className="flex items-center justify-between py-2.5 text-[11px]">
                <span className="text-[var(--v2-ink-2)]">Room status</span>
                <span className="font-semibold" style={{ color }}>
                  {telemetry.riskIndex}/100 · {telemetry.riskBand}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5 text-[11px]">
                <span className="text-[var(--v2-ink-2)]">Connection</span>
                <span className="font-medium text-[var(--v2-ink)]">App connected</span>
              </div>
            </div>
          </>
        )}

        {screen === 'analytics' && (
          <>
            <div className="grid grid-cols-3 gap-1.5">
              <div className="rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2 text-center">
                <p className="text-[9.5px] text-[var(--v2-ink-3)]">Current</p>
                <p className="v2-tabular mt-0.5 font-mono text-[13px] font-bold text-[var(--v2-ink)]">
                  {telemetry.rh}%
                </p>
              </div>
              <div className="rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2 text-center">
                <p className="text-[9.5px] text-[var(--v2-ink-3)]">7d avg</p>
                <p className="v2-tabular mt-0.5 font-mono text-[13px] font-bold text-[var(--v2-ink)]">
                  {avgRh}%
                </p>
              </div>
              <div className="rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-2 text-center">
                <p className="text-[9.5px] text-[var(--v2-ink-3)]">Peak risk</p>
                <p className="v2-tabular mt-0.5 font-mono text-[13px] font-bold" style={{ color }}>
                  {peakRisk}
                </p>
              </div>
            </div>

            <div className="space-y-2 rounded-[14px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-[var(--v2-ink)]">7-day trend</p>
                <div className="flex items-center gap-2 text-[9.5px] text-[var(--v2-ink-3)]">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-[2px] w-2.5 bg-[var(--v2-ink)]" />
                    RH
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-[2px] w-2.5 border-t border-dashed border-[var(--v2-accent)]" />
                    Risk
                  </span>
                </div>
              </div>

              <svg viewBox="0 0 232 108" className="h-[138px] w-full" aria-label="7-day humidity and risk trend">
                {[18, 44, 70, 96].map((y) => (
                  <line key={y} x1={12} x2={220} y1={y} y2={y} stroke="var(--v2-line)" strokeWidth="1" />
                ))}
                <polyline
                  points={toPoly(riskPoints, 0, 100)}
                  fill="none"
                  stroke="var(--v2-accent)"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={toPoly(rhPoints, 30, 98)}
                  fill="none"
                  stroke="var(--v2-ink)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle
                  cx="218"
                  cy={12 + (1 - (lastRh - 30) / 68) * 84}
                  r="3.2"
                  fill="var(--v2-ink)"
                />
              </svg>

              <div className="flex justify-between px-1 font-mono text-[9.5px] text-[var(--v2-ink-3)]">
                <span>Mon</span>
                <span>Wed</span>
                <span>Fri</span>
                <span>Today</span>
              </div>
            </div>

            <div className="space-y-1.5 rounded-[12px] border border-[var(--v2-line)] bg-[var(--v2-card)] p-3">
              <p className="text-[11px] font-semibold text-[var(--v2-ink)]">Weekly summary</p>
              <p className="text-[10.5px] leading-snug text-[var(--v2-ink-2)]">
                Single-room history shows when humidity lingers instead of reacting to short spikes.
              </p>
            </div>
          </>
        )}
      </div>

      {/* Interactive 4-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Preview app navigation"
        className="grid h-[54px] shrink-0 grid-cols-4 border-t border-[var(--v2-line)] bg-[var(--v2-card)] px-1"
      >
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = screen === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigateScreen(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-[8px] text-[10px] font-medium transition-colors ${
                active ? 'text-[var(--v2-accent)]' : 'text-[var(--v2-ink-3)] hover:text-[var(--v2-ink)]'
              }`}
            >
              <Icon className="size-4" strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
              <span>{label}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
