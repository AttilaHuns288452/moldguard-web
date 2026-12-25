import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Box,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Home,
  Minus,
  Plus,
  Power,
  ShieldCheck,
  Star,
  Sun,
  Wifi,
  Zap,
} from 'lucide-react'
import type { V2LiveTelemetry, V2Theme } from './V2App'

export type PhoneScreenId = 'home' | 'detail' | 'analytics' | 'alerts'

type AnalyticsTab = 'Mold Risk' | 'Dehumidifier' | 'Water Tank' | 'Power Saved'
type AlertsView = 'sheet' | 'feed'

type Props = {
  screen: PhoneScreenId
  onSelectScreen: (s: PhoneScreenId) => void
  telemetry: V2LiveTelemetry
  theme: V2Theme
}

const ANALYTICS_TABS: AnalyticsTab[] = ['Mold Risk', 'Dehumidifier', 'Water Tank', 'Power Saved']

const HOURS_LABELS = ['12 AM', '4 AM', '8 AM', '12 PM', '4 PM', '8 PM']

const NAV_TABS: { id: PhoneScreenId; label: string; Icon: typeof Home }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'detail', label: 'Pod', Icon: Box },
  { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
  { id: 'alerts', label: 'Alerts', Icon: Bell },
]

/** True horizontal drag-to-slide power control (supports drag, tap, and keyboard). */
function SlidePowerControl({
  powerOn,
  onToggle,
  dark,
  ink,
  border,
}: {
  powerOn: boolean
  onToggle: () => void
  dark: boolean
  ink: string
  border: string
}) {
  const TRACK_W = 196
  const PAD = 4
  const KNOB = 36
  const MAX_TRAVEL = TRACK_W - PAD * 2 - KNOB

  const restX = powerOn ? MAX_TRAVEL : 0
  const [dragX, setDragX] = useState<number | null>(null)
  const draggingRef = useRef(false)
  const startClientXRef = useRef(0)
  const startOffsetRef = useRef(0)
  const movedRef = useRef(false)

  const currentX = dragX ?? restX
  const progress = powerOn ? 1 - currentX / MAX_TRAVEL : currentX / MAX_TRAVEL
  const isDragging = dragX !== null

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    draggingRef.current = true
    movedRef.current = false
    startClientXRef.current = e.clientX
    startOffsetRef.current = restX
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDragX(restX)
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current) return
    const delta = e.clientX - startClientXRef.current
    if (Math.abs(delta) >= 6) movedRef.current = true
    const next = Math.max(0, Math.min(MAX_TRAVEL, startOffsetRef.current + delta))
    setDragX(next)
  }

  const finishPointer = (e: ReactPointerEvent<HTMLButtonElement>, cancelled = false) => {
    if (!draggingRef.current) return
    draggingRef.current = false
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId)
    } catch {
      // pointer already released
    }
    const finalX = dragX ?? restX
    const wasTap = !movedRef.current
    setDragX(null)
    if (cancelled) return
    if (wasTap) {
      onToggle()
      return
    }
    if (powerOn && finalX < MAX_TRAVEL * 0.45) {
      onToggle()
    } else if (!powerOn && finalX > MAX_TRAVEL * 0.55) {
      onToggle()
    }
  }

  const sweepBg = powerOn
    ? dark
      ? 'rgba(248, 113, 113, 0.24)'
      : 'rgba(185, 41, 39, 0.14)'
    : dark
      ? 'rgba(94, 234, 212, 0.22)'
      : 'rgba(21, 106, 99, 0.16)'

  return (
    <button
      type="button"
      role="switch"
      aria-checked={powerOn}
      aria-label={powerOn ? 'Turn off pod' : 'Turn on pod'}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => finishPointer(e, false)}
      onPointerCancel={(e) => finishPointer(e, true)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onToggle()
        }
      }}
      className="relative z-10 flex h-[44px] w-[196px] shrink-0 cursor-grab items-center overflow-hidden rounded-full backdrop-blur-md active:cursor-grabbing"
      style={{
        backgroundColor: dark ? 'rgba(17, 29, 42, 0.84)' : 'rgba(255, 255, 255, 0.88)',
        border: `1px solid ${border}`,
        touchAction: 'none',
      }}
    >
      {/* Progressive sweep fill behind knob while sliding */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 transition-opacity duration-150"
        style={{
          left: powerOn ? `${currentX + PAD}px` : '0px',
          right: powerOn ? '0px' : `${TRACK_W - currentX - KNOB - PAD}px`,
          backgroundColor: sweepBg,
          opacity: isDragging ? Math.max(0.25, progress) : 0,
        }}
      />

      {/* Directional prompt text */}
      <span
        aria-hidden="true"
        className={`pointer-events-none relative z-10 w-full text-[11px] font-bold tracking-[0.06em] ${
          powerOn ? 'pr-[42px] pl-3 text-center' : 'pr-3 pl-[42px] text-center'
        }`}
        style={{
          color: ink,
          opacity: isDragging ? Math.max(0.16, 1 - progress * 1.15) : 0.9,
          transition: isDragging ? 'none' : 'opacity 180ms ease',
        }}
      >
        {powerOn ? '‹ ‹ ‹ SLIDE OFF' : 'SLIDE ON › › ›'}
      </span>

      {/* Draggable power knob */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[3px] left-[4px] z-20 grid size-[36px] place-items-center rounded-full shadow-md"
        style={{
          backgroundColor: powerOn ? '#FFFFFF' : '#156A63',
          color: powerOn ? '#1D2E40' : '#FFFFFF',
          transform: `translateX(${currentX}px) scale(${isDragging ? 1.05 : 1})`,
          transition: isDragging
            ? 'none'
            : 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms ease',
        }}
      >
        <Power className="size-4" strokeWidth={2.2} />
      </span>
    </button>
  )
}

function roomDisplayName(presetLabel: string): string {
  const clean = presetLabel.trim()
  if (!clean || clean.toLowerCase() === 'custom room') return 'Bedroom'
  return clean
}

/** Transparent inline SVG render of the real MoldGuard pod (matches moldguard.glb). */
function MoldGuardPodRender({
  powerOn,
  rh,
  riskBand,
  dark,
  size = 'card',
}: {
  powerOn: boolean
  rh: number
  riskBand: 'Safe' | 'Watch' | 'Act'
  dark: boolean
  size?: 'card' | 'stage'
}) {
  const isStage = size === 'stage'
  const idPrefix = isStage ? 'mg-pod-stage' : 'mg-pod-card'
  const ledColor = !powerOn
    ? '#64748B'
    : riskBand === 'Act'
      ? '#EF4444'
      : riskBand === 'Watch'
        ? '#F59E0B'
        : '#10B981'

  return (
    <svg
      viewBox="0 0 132 142"
      className={`${
        isStage ? 'h-[144px] w-[134px]' : 'h-[94px] w-[88px]'
      } transition-all duration-300 ${powerOn ? 'opacity-100' : 'opacity-50 grayscale'}`}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${idPrefix}-front`} x1="34" y1="12" x2="108" y2="128" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={dark ? '#E2ECF5' : '#FFFFFF'} />
          <stop offset="58%" stopColor={dark ? '#B8CBE0' : '#E5EEF6'} />
          <stop offset="100%" stopColor={dark ? '#8FA8C2' : '#CDDCEB'} />
        </linearGradient>
        <linearGradient id={`${idPrefix}-side`} x1="14" y1="20" x2="40" y2="126" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={dark ? '#8DA5BF' : '#C6D7E8'} />
          <stop offset="100%" stopColor={dark ? '#5D7692' : '#A1B8CE'} />
        </linearGradient>
        <linearGradient id={`${idPrefix}-top`} x1="18" y1="8" x2="106" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={dark ? '#F1F6FA' : '#FFFFFF'} />
          <stop offset="100%" stopColor={dark ? '#CBD9E8' : '#E8F1F8'} />
        </linearGradient>
      </defs>

      {/* Soft contact shadow */}
      <ellipse cx="68" cy="131" rx="44" ry="7" fill={dark ? 'rgba(2, 8, 18, 0.55)' : 'rgba(18, 48, 82, 0.16)'} />

      {/* Rear exhaust wing stubs */}
      <rect x="11" y="34" width="14" height="28" rx="3" fill={dark ? '#6E88A3' : '#BACCE0'} />
      <rect x="11" y="74" width="14" height="30" rx="3" fill={dark ? '#5C7692' : '#A9BDD1'} />

      {/* 3D Left Side Panel */}
      <path
        d="M22 22L40 16V124L22 118C19.5 117.1 18 114.8 18 112V28C18 25.1 19.6 22.8 22 22Z"
        fill={`url(#${idPrefix}-side)`}
      />
      {/* Top edge face */}
      <path
        d="M22 22L40 16H104C108.4 16 112 19.6 112 24L96 28H34L22 22Z"
        fill={`url(#${idPrefix}-top)`}
      />

      {/* Main Front Housing */}
      <rect
        x="38"
        y="16"
        width="74"
        height="108"
        rx="10"
        fill={`url(#${idPrefix}-front)`}
        stroke={dark ? 'rgba(255,255,255,0.28)' : 'rgba(18,48,82,0.14)'}
        strokeWidth="1.2"
      />

      {/* Removable 1 L Bottom Tank Seam */}
      <line
        x1="39"
        y1="86"
        x2="111"
        y2="86"
        stroke={dark ? 'rgba(18,48,82,0.32)' : 'rgba(18,48,82,0.18)'}
        strokeWidth="1.2"
      />
      {/* Tank recessed pull lip */}
      <rect
        x="63"
        y="91"
        width="24"
        height="3.5"
        rx="1.75"
        fill={dark ? 'rgba(18,48,82,0.25)' : 'rgba(18,48,82,0.14)'}
      />

      {/* 16x2 Green LCD Bezel */}
      <rect x="49" y="29" width="44" height="17" rx="3" fill="#1F2F3E" />
      <rect
        x="51.5"
        y="31.5"
        width="39"
        height="12"
        rx="1.5"
        fill={powerOn ? '#7CB342' : '#4A5B56'}
      />
      {powerOn && isStage && (
        <>
          <text
            x="53.5"
            y="36.8"
            fill="#142B10"
            fontSize="4.6"
            fontFamily="var(--font-mono)"
            fontWeight="700"
          >
            {`RH:${rh}%`}
          </text>
          <text
            x="53.5"
            y="42"
            fill="#142B10"
            fontSize="4.2"
            fontFamily="var(--font-mono)"
            fontWeight="700"
          >
            {riskBand.toUpperCase()}
          </text>
        </>
      )}
      {powerOn && !isStage && (
        <>
          <rect x="54.5" y="34.5" width="21" height="2" rx="0.8" fill="#1F4019" opacity="0.72" />
          <rect x="54.5" y="38.8" width="14" height="2" rx="0.8" fill="#1F4019" opacity="0.58" />
        </>
      )}

      {/* 3 Status LEDs */}
      <circle cx="99" cy="33" r="2.2" fill={ledColor} />
      <circle cx="104.5" cy="33" r="1.6" fill={powerOn ? '#3B82F6' : '#64748B'} opacity="0.85" />
      <circle cx="99" cy="39" r="1.6" fill={powerOn ? '#F59E0B' : '#64748B'} opacity="0.7" />

      {/* Subtle intake louver */}
      <rect x="52" y="54" width="46" height="2" rx="1" fill={dark ? '#7E98B3' : '#B7CAE0'} opacity="0.55" />
      <rect x="52" y="59" width="46" height="2" rx="1" fill={dark ? '#7E98B3' : '#B7CAE0'} opacity="0.4" />
    </svg>
  )
}

export default function V2PhonePreview({ screen, onSelectScreen, telemetry, theme }: Props) {
  const [podPowerOn, setPodPowerOn] = useState(true)
  const [analyticsTab, setAnalyticsTab] = useState<AnalyticsTab>('Mold Risk')
  const [alertsView, setAlertsView] = useState<AlertsView>('sheet')
  const [buzzerOn, setBuzzerOn] = useState(true)
  const [tankAlertOn, setTankAlertOn] = useState(true)
  const [rhAlertThreshold, setRhAlertThreshold] = useState(60)
  const [tankEmptied, setTankEmptied] = useState(false)

  const dark = theme === 'dark'

  // Exact tokens from moldguard-main/app/src/components/dashboard/theme.js
  const p = dark
    ? {
        canvas: 'linear-gradient(180deg, #162536 0%, #111D2A 54%, #111D2A 100%)',
        surface: '#1B2A39',
        raised: '#223548',
        tint: '#2A4257',
        border: '#40576B',
        ink: '#F1F6FA',
        muted: '#B8C9D8',
        accentPill: '#2A4257',
        accentPillText: '#F1F6FA',
        weatherBg: 'linear-gradient(180deg, #223548 0%, #1B2A39 100%)',
        navBg: '#152332',
        navBorder: '#40576B',
        navActiveBg: '#2A4257',
        navInactive: '#B8C9D8',
        podCardBg: podPowerOn
          ? 'linear-gradient(180deg, #223548 0%, #1B2A39 100%)'
          : 'linear-gradient(180deg, #1B2632 0%, #18222D 100%)',
        trackBg: '#223548',
        switchOff: '#40576B',
        switchOn: '#3B82F6',
        safe: '#5EEAD4',
        watch: '#FBBF24',
        act: '#F87171',
        drying: '#60A5FA',
      }
    : {
        canvas: 'linear-gradient(180deg, #D8E7F3 0%, #EDF4F9 48%, #F8FBFD 100%)',
        surface: '#FFFFFF',
        raised: '#F2F7FB',
        tint: '#E2EBF1',
        border: '#D5E2EB',
        ink: '#1D2E40',
        muted: '#4A6074',
        accentPill: '#243447',
        accentPillText: '#FFFFFF',
        weatherBg: 'linear-gradient(180deg, #EDF3F7 0%, #DCE7EE 100%)',
        navBg: '#FCFDFE',
        navBorder: '#D5E2EB',
        navActiveBg: '#E2EBF1',
        navInactive: '#4C6376',
        podCardBg: podPowerOn
          ? 'linear-gradient(180deg, #EBF3F9 0%, #D9E8F3 100%)'
          : 'linear-gradient(180deg, #E5E7E9 0%, #D8DBDE 100%)',
        trackBg: '#EDF2F5',
        switchOff: '#B8C8D6',
        switchOn: '#243447',
        safe: '#156A63',
        watch: '#965C00',
        act: '#B92927',
        drying: '#1D4ED8',
      }

  const roomName = roomDisplayName(telemetry.presetLabel)
  const podTitle = `${roomName} Pod`

  // Smooth, stable tank level mapped deterministically from band (never jumps randomly)
  const tankLevelPct = tankEmptied
    ? 0
    : telemetry.riskBand === 'Act'
      ? 68
      : telemetry.riskBand === 'Watch'
        ? 54
        : 42

  const riskWord =
    telemetry.riskBand === 'Act' ? 'High' : telemetry.riskBand === 'Watch' ? 'Medium' : 'Low'
  const riskColor =
    telemetry.riskBand === 'Act' ? p.act : telemetry.riskBand === 'Watch' ? p.watch : p.safe

  const modeLabel = !podPowerOn
    ? 'Off'
    : telemetry.riskBand === 'Act'
      ? 'Dehumidifying'
      : telemetry.riskBand === 'Watch'
        ? 'Monitoring'
        : 'Standby'

  const modeColor = !podPowerOn
    ? p.muted
    : telemetry.riskBand === 'Act'
      ? p.drying
      : telemetry.riskBand === 'Watch'
        ? p.watch
        : p.safe

  const riskGaugeGradient =
    telemetry.riskBand === 'Act'
      ? 'linear-gradient(180deg, #FCA5A5 0%, #DC2626 100%)'
      : telemetry.riskBand === 'Watch'
        ? 'linear-gradient(180deg, #FDE047 0%, #D97706 100%)'
        : 'linear-gradient(180deg, #5EEAD4 0%, #156A63 100%)'

  // Deterministic 6-slot hourly bars scaled smoothly by current telemetry
  const peak = Math.max(12, telemetry.riskIndex)
  const hourFactor = Math.min(1, Math.max(0.35, telemetry.hours / 24))
  const hourlyBars = [
    Math.round(peak * (0.42 + 0.14 * hourFactor)),
    Math.round(peak * (0.5 + 0.16 * hourFactor)),
    Math.round(peak * (0.64 + 0.12 * hourFactor)),
    peak,
    Math.round(peak * (0.82 - 0.08 * (1 - hourFactor))),
    Math.round(peak * (0.66 - 0.1 * (1 - hourFactor))),
  ].map((v) => Math.max(8, Math.min(100, v)))

  const pointerPct = Math.max(6, Math.min(94, telemetry.riskIndex))
  const zoneLabel =
    telemetry.riskBand === 'Act'
      ? 'High Risk'
      : telemetry.riskBand === 'Watch'
        ? 'Moderate'
        : 'Safe Zone'

  const openAlertSheet = () => {
    setAlertsView('sheet')
    onSelectScreen('alerts')
  }

  return (
    <div
      className="flex h-full w-full flex-col select-none"
      style={{
        background: p.canvas,
        color: p.ink,
        fontFamily: 'var(--font-sans)',
      }}
      data-phone-theme={theme}
    >
      {/* Scroll-safe Main Screen Body */}
      <div className="flex-1 overflow-y-auto px-3.5 pt-3.5 pb-2.5">
        {screen === 'home' && (
          <div className="space-y-3">
            {/* App Top Bar */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-bold text-white"
                  style={{ backgroundColor: '#243447' }}
                >
                  M
                </span>
                <span className="truncate text-[15px] font-bold tracking-[-0.02em]" style={{ color: p.ink }}>
                  Hi, MoldGuard!
                </span>
              </div>
              <button
                type="button"
                aria-label="Open alerts and notifications"
                onClick={() => {
                  setAlertsView('feed')
                  onSelectScreen('alerts')
                }}
                className="relative grid size-9 shrink-0 place-items-center rounded-full transition-opacity hover:opacity-80"
                style={{ color: p.ink }}
              >
                <Bell className="size-[19px]" strokeWidth={2} aria-hidden="true" />
                {telemetry.riskBand !== 'Safe' && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 right-1.5 size-2 rounded-full"
                    style={{ backgroundColor: riskColor }}
                  />
                )}
              </button>
            </div>

            {/* Weather Context Card (modeled on home.js LinearGradient card) */}
            <div
              className="rounded-[18px] p-3.5"
              style={{
                background: p.weatherBg,
                border: `1px solid ${p.border}`,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-medium" style={{ color: p.muted }}>
                    Outdoor context
                  </p>
                  <div className="mt-0.5 flex items-baseline gap-0.5 leading-none">
                    <span className="v2-tabular text-[34px] font-bold tracking-[-0.04em]" style={{ color: p.ink }}>
                      28°
                    </span>
                    <span className="text-[16px] font-semibold" style={{ color: p.ink }}>
                      C
                    </span>
                  </div>
                  <p className="mt-1 text-[11.5px] font-medium" style={{ color: p.muted }}>
                    Partly Sunny
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <Sun className="size-8 text-[#F59E0B]" strokeWidth={1.8} aria-hidden="true" />
                  <span className="text-[11px] font-medium" style={{ color: p.muted }}>
                    Feels like 31°
                  </span>
                  <div className="flex items-center gap-1">
                    <span
                      className="v2-tabular rounded-full px-2 py-0.5 text-[10.5px] font-semibold text-white"
                      style={{ backgroundColor: '#4A6074' }}
                    >
                      32°
                    </span>
                    <span
                      className="v2-tabular rounded-full px-2 py-0.5 text-[10.5px] font-semibold text-white"
                      style={{ backgroundColor: '#60778C' }}
                    >
                      23°
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-1.5">
                {[
                  { label: 'Humidity', value: '65%' },
                  { label: 'Rain', value: '2 mm' },
                  { label: 'Wind', value: '12 km/h' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-[12px] px-1.5 py-2 text-center"
                    style={{
                      backgroundColor: dark ? 'rgba(17, 29, 42, 0.55)' : 'rgba(255, 255, 255, 0.72)',
                    }}
                  >
                    <p className="text-[10px] font-medium" style={{ color: p.muted }}>
                      {stat.label}
                    </p>
                    <p className="v2-tabular mt-0.5 text-[12px] font-bold" style={{ color: p.ink }}>
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Single-Room Filter Row */}
            <div className="flex items-center justify-between px-0.5 pt-0.5">
              <div className="flex items-center gap-4">
                <span
                  className="border-b-2 pb-1 text-[13.5px] font-bold"
                  style={{ color: p.ink, borderColor: p.ink }}
                >
                  My Room
                </span>
                <span className="pb-1 text-[12.5px] font-medium" style={{ color: p.muted }}>
                  {roomName}
                </span>
              </div>
              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                style={{
                  backgroundColor: dark ? '#2A4257' : '#E2EBF1',
                  color: podPowerOn ? p.safe : p.muted,
                }}
              >
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full"
                  style={{ backgroundColor: podPowerOn ? p.safe : p.muted }}
                />
                {podPowerOn ? 'Online' : 'Off'}
              </span>
            </div>

            {/* Real Single-Room Device Card (modeled on deviceCard.js) */}
            <div
              className="rounded-[18px] p-3.5 transition-all"
              style={{
                background: p.podCardBg,
                border: `1px solid ${p.border}`,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onSelectScreen('detail')}
                    className="group text-left focus-visible:outline-none focus-visible:underline"
                  >
                    <div className="flex items-center gap-1">
                      <Star className="size-3.5 shrink-0 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
                      <span className="truncate text-[14.5px] font-bold" style={{ color: p.ink }}>
                        {podTitle}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] font-medium" style={{ color: p.muted }}>
                      {roomName} · Single room
                    </p>
                  </button>

                  {/* Real Power Toggle Switch */}
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={podPowerOn}
                      aria-label={`Power ${podTitle}`}
                      onClick={() => setPodPowerOn((v) => !v)}
                      className="relative flex h-[28px] w-[52px] items-center rounded-full px-1 transition-colors"
                      style={{ backgroundColor: podPowerOn ? p.switchOn : p.switchOff }}
                    >
                      <span
                        aria-hidden="true"
                        className="size-[20px] rounded-full bg-white shadow-sm transition-transform"
                        style={{ transform: podPowerOn ? 'translateX(24px)' : 'translateX(0px)' }}
                      />
                    </button>
                    <span className="text-[11px] font-semibold" style={{ color: p.muted }}>
                      {podPowerOn ? 'On' : 'Off'}
                    </span>
                  </div>
                </div>

                {/* Transparent MoldGuard Pod Render */}
                <button
                  type="button"
                  onClick={() => onSelectScreen('detail')}
                  aria-label={`Inspect ${podTitle} controls`}
                  className="shrink-0 transition-transform hover:scale-[1.03]"
                >
                  <MoldGuardPodRender
                    powerOn={podPowerOn}
                    rh={telemetry.rh}
                    riskBand={telemetry.riskBand}
                    dark={dark}
                    size="card"
                  />
                </button>
              </div>

              <p className="mt-2.5 text-[11.5px] font-medium" style={{ color: p.ink }}>
                Current Mode:{' '}
                <span className="font-bold" style={{ color: modeColor }}>
                  {modeLabel}
                </span>
                {podPowerOn && (
                  <span className="v2-tabular" style={{ color: p.muted }}>
                    {' '}· {telemetry.tempC.toFixed(1)}°C
                  </span>
                )}
              </p>

              {/* 3 Compact Metric Mini-Tiles (modeled on deviceCard.js Metric row) */}
              <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                <div
                  className="rounded-[10px] px-2 py-2"
                  style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-medium" style={{ color: p.muted }}>
                      RH
                    </span>
                    <Droplets className="size-3" style={{ color: p.muted }} aria-hidden="true" />
                  </div>
                  <p className="v2-tabular mt-1 text-[12.5px] font-bold" style={{ color: p.ink }}>
                    {podPowerOn ? `${telemetry.rh}%` : '--'}
                  </p>
                </div>

                <div
                  className="rounded-[10px] px-2 py-2"
                  style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-medium" style={{ color: p.muted }}>
                      Spread
                    </span>
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full"
                      style={{ backgroundColor: podPowerOn ? p.safe : p.muted }}
                    />
                  </div>
                  <p className="v2-tabular mt-1 text-[12.5px] font-bold" style={{ color: p.ink }}>
                    {podPowerOn ? `${telemetry.dewSpreadC.toFixed(1)}°C` : '--'}
                  </p>
                </div>

                <div
                  className="rounded-[10px] px-2 py-2"
                  style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-medium" style={{ color: p.muted }}>
                      Risk
                    </span>
                    <AlertTriangle
                      className="size-3"
                      style={{ color: podPowerOn ? riskColor : p.muted }}
                      aria-hidden="true"
                    />
                  </div>
                  <p
                    className="mt-1 text-[12.5px] font-bold"
                    style={{ color: podPowerOn ? riskColor : p.muted }}
                  >
                    {podPowerOn ? riskWord : '--'}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectScreen('detail')}
              className="flex min-h-[38px] w-full items-center justify-between rounded-[12px] px-3 text-[12px] font-semibold transition-opacity hover:opacity-85"
              style={{
                backgroundColor: p.surface,
                border: `1px solid ${p.border}`,
                color: p.ink,
              }}
            >
              <span>Open pod gauges &amp; power control</span>
              <ChevronRight className="size-4" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        )}

        {screen === 'detail' && (
          <div className="flex h-full flex-col justify-between gap-1.5">
            {/* Header */}
            <div className="relative text-center">
              <button
                type="button"
                aria-label="Back to Home screen"
                onClick={() => onSelectScreen('home')}
                className="absolute top-0 left-0 grid size-8 place-items-center rounded-full transition-opacity hover:opacity-75"
                style={{ color: p.ink }}
              >
                <ChevronLeft className="size-5" strokeWidth={2.2} aria-hidden="true" />
              </button>
              <p className="text-[15px] font-bold" style={{ color: p.ink }}>
                {podTitle}
              </p>
              <p className="text-[11px] font-medium" style={{ color: p.muted }}>
                {roomName} · {podPowerOn ? modeLabel : 'Powered off'}
              </p>

              {/* Wi-Fi + Bell Action Buttons (modeled on deviceDetails.js) */}
              <div className="mt-2 flex items-center justify-center gap-2">
                <span
                  aria-label="Wi-Fi signal strong"
                  className="grid size-9 place-items-center rounded-[10px]"
                  style={{ backgroundColor: p.surface, border: `1px solid ${p.border}`, color: p.safe }}
                >
                  <Wifi className="size-[17px]" strokeWidth={2} aria-hidden="true" />
                </span>
                <button
                  type="button"
                  aria-label="Set Mold Risk Alerts"
                  onClick={openAlertSheet}
                  className="grid size-9 place-items-center rounded-[10px] transition-opacity hover:opacity-80"
                  style={{ backgroundColor: p.surface, border: `1px solid ${p.border}`, color: p.ink }}
                >
                  <Bell className="size-[17px]" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Dual Vertical Pill Gauges (Water Level + Mold Risk) */}
            <div className="my-1 flex items-end justify-between px-3">
              {/* Water Level Gauge */}
              <div className="flex flex-col items-center gap-1">
                <div
                  className="relative flex h-[132px] w-[44px] items-end overflow-hidden rounded-[22px]"
                  style={{ backgroundColor: p.trackBg, border: `1px solid ${p.border}` }}
                >
                  <div
                    className="flex w-full items-end justify-center rounded-[22px] pb-1.5 transition-all duration-300"
                    style={{
                      height: podPowerOn ? `${Math.max(24, tankLevelPct)}%` : '14%',
                      background: podPowerOn
                        ? 'linear-gradient(180deg, #85E3FF 0%, #13B9E7 100%)'
                        : dark
                          ? '#33485C'
                          : '#CBD6DF',
                    }}
                  >
                    <span className="v2-tabular text-[10.5px] font-bold text-[#102438]">
                      {podPowerOn ? `${tankLevelPct}%` : '--'}
                    </span>
                  </div>
                </div>
                <span className="text-[11px] font-semibold" style={{ color: p.ink }}>
                  Water Level
                </span>
              </div>

              {/* Center Live Telemetry Strip */}
              <div className="pb-5 text-center">
                <p className="v2-tabular text-[21px] font-bold leading-none" style={{ color: p.ink }}>
                  {podPowerOn ? `${telemetry.tempC.toFixed(1)}°C` : '--'}
                </p>
                <p className="v2-tabular mt-1 text-[11px] font-semibold" style={{ color: p.muted }}>
                  {podPowerOn ? `${telemetry.rh}% RH` : 'Standby'}
                </p>
                <p className="mt-0.5 text-[10.5px] font-medium" style={{ color: p.muted }}>
                  {podPowerOn ? `${tankLevelPct}% tank` : 'Off'}
                </p>
                <p className="mt-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold" style={{ color: modeColor, backgroundColor: p.tint }}>
                  {modeLabel}
                </p>
              </div>

              {/* Mold Risk Gauge */}
              <div className="flex flex-col items-center gap-1">
                <div
                  className="relative flex h-[132px] w-[44px] items-end overflow-hidden rounded-[22px]"
                  style={{ backgroundColor: p.trackBg, border: `1px solid ${p.border}` }}
                >
                  <div
                    className="flex w-full items-end justify-center rounded-[22px] pb-1.5 transition-all duration-300"
                    style={{
                      height: podPowerOn ? `${Math.max(24, telemetry.riskIndex)}%` : '14%',
                      background: podPowerOn
                        ? riskGaugeGradient
                        : dark
                          ? '#33485C'
                          : '#CBD6DF',
                    }}
                  >
                    <span
                      className="v2-tabular text-[10.5px] font-bold"
                      style={{
                        color: podPowerOn && telemetry.riskBand === 'Act' ? '#FFFFFF' : '#102438',
                      }}
                    >
                      {podPowerOn ? `${telemetry.riskIndex}%` : '--'}
                    </span>
                  </div>
                </div>
                <span className="text-[11px] font-semibold" style={{ color: p.ink }}>
                  Mold Risk
                </span>
              </div>
            </div>

            {/* Pod Stage + Signature Slide-to-Power Control */}
            <div
              className="relative flex h-[182px] flex-col items-center justify-end overflow-hidden rounded-[18px] p-2.5"
              style={{
                background: dark
                  ? 'linear-gradient(180deg, #1E3247 0%, #152536 100%)'
                  : 'linear-gradient(180deg, #EBF3F9 0%, #D5E4F0 100%)',
                border: `1px solid ${p.border}`,
              }}
            >
              <div className="pointer-events-none absolute top-0">
                <MoldGuardPodRender
                  powerOn={podPowerOn}
                  rh={telemetry.rh}
                  riskBand={telemetry.riskBand}
                  dark={dark}
                  size="stage"
                />
              </div>
              <SlidePowerControl
                powerOn={podPowerOn}
                onToggle={() => setPodPowerOn((v) => !v)}
                dark={dark}
                ink={p.ink}
                border={p.border}
              />
              <span className="relative z-10 mt-1 text-[10px] font-semibold" style={{ color: p.muted }}>
                {podPowerOn ? 'Slide or tap to switch off (preview)' : 'Slide or tap to resume monitoring (preview)'}
              </span>
            </div>
          </div>
        )}

        {screen === 'analytics' && (
          <div className="space-y-2">
            <div className="text-center">
              <p className="text-[15px] font-bold" style={{ color: p.ink }}>
                Analytics and History
              </p>
              <p className="text-[10.5px] font-medium" style={{ color: p.muted }}>
                {podTitle} · {roomName}
              </p>
            </div>

            {/* 24 Hours Pill + Date Row (modeled on dailyAnalytics.js) */}
            <div className="flex flex-col items-center gap-1.5">
              <span
                className="rounded-full px-3.5 py-0.5 text-[11px] font-bold"
                style={{ backgroundColor: p.accentPill, color: p.accentPillText }}
              >
                24 Hours
              </span>
              <div
                className="flex w-full items-center justify-between rounded-[8px] px-2.5 py-1 text-[11px] font-semibold"
                style={{ backgroundColor: p.surface, border: `1px solid ${p.border}`, color: p.ink }}
              >
                <ChevronLeft className="size-3.5" style={{ color: p.muted }} aria-hidden="true" />
                <span>Today · Sample 24h</span>
                <ChevronRight className="size-3.5" style={{ color: p.muted }} aria-hidden="true" />
              </div>
            </div>

            {/* 4 Category Pills from dailyAnalytics.js */}
            <div className="grid grid-cols-2 gap-1.5">
              {ANALYTICS_TABS.map((tab) => {
                const active = analyticsTab === tab
                return (
                  <button
                    key={tab}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setAnalyticsTab(tab)}
                    className="min-h-[30px] rounded-[8px] px-2 text-[10.5px] font-bold transition-colors"
                    style={{
                      backgroundColor: active ? p.accentPill : p.surface,
                      color: active ? p.accentPillText : p.ink,
                      border: `1px solid ${active ? p.accentPill : p.border}`,
                    }}
                  >
                    {tab}
                  </button>
                )
              })}
            </div>

            {analyticsTab === 'Mold Risk' && (
              <div className="space-y-2">
                {/* 4-Band Mold Risk Grade Card (exact match to 45-analytics-report.png) */}
                <div
                  className="rounded-[13px] p-2.5"
                  style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-bold" style={{ color: p.ink }}>
                      Mold Risk Grade
                    </span>
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{
                        backgroundColor: dark ? '#213E37' : '#EBF8EE',
                        color: riskColor,
                      }}
                    >
                      <span aria-hidden="true" className="size-1.5 rounded-full" style={{ backgroundColor: riskColor }} />
                      {zoneLabel}
                    </span>
                  </div>

                  <div className="mt-2 grid grid-cols-4 gap-1 text-center text-[9.5px] font-semibold">
                    <span style={{ color: p.safe }}>Safe</span>
                    <span style={{ color: p.muted }}>Moderate</span>
                    <span style={{ color: p.muted }}>High</span>
                    <span style={{ color: p.muted }}>Risk</span>
                  </div>

                  <div className="relative mt-1 h-3 overflow-hidden rounded-[5px] grid grid-cols-4 gap-0.5">
                    <div className="bg-[#237A2A]" />
                    <div className="bg-[#EAB308]" />
                    <div className="bg-[#EA580C]" />
                    <div className="bg-[#B91C1C]" />
                  </div>
                  <div className="relative h-2">
                    <span
                      aria-hidden="true"
                      className="absolute top-0.5 -translate-x-1/2 border-x-[4px] border-b-[5px] border-x-transparent"
                      style={{ left: `${pointerPct}%`, borderBottomColor: p.ink }}
                    />
                  </div>
                  <p className="mt-0.5 text-[10px]" style={{ color: p.muted }}>
                    Current index is <strong style={{ color: p.ink }}>{telemetry.riskIndex}%</strong> for {roomName}.
                  </p>
                </div>

                {/* Hourly Mold Risk Bar Chart */}
                <div
                  className="rounded-[13px] p-2.5"
                  style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                >
                  <p className="text-[11.5px] font-bold" style={{ color: p.ink }}>
                    Hourly mold risk index
                  </p>
                  <div className="mt-2 flex h-[72px] items-end justify-between gap-2 px-1">
                    {hourlyBars.map((val, idx) => (
                      <div key={HOURS_LABELS[idx]} className="flex flex-1 flex-col items-center gap-1">
                        <div className="flex h-[54px] w-full items-end justify-center">
                          <div
                            className="w-full max-w-[20px] rounded-t-[4px] transition-all duration-300"
                            style={{
                              height: `${Math.max(12, val)}%`,
                              backgroundColor: idx === 3 ? '#248BB2' : dark ? '#3B6E8C' : '#93C5E1',
                            }}
                          />
                        </div>
                        <span className="text-[8.5px] font-medium whitespace-nowrap" style={{ color: p.muted }}>
                          {HOURS_LABELS[idx]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2 KPI Cards */}
                <div className="grid grid-cols-2 gap-2">
                  <div
                    className="rounded-[11px] p-2.5"
                    style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                  >
                    <p className="text-[10px] font-medium" style={{ color: p.muted }}>
                      Highest risk
                    </p>
                    <p className="v2-tabular mt-0.5 text-[16px] font-bold" style={{ color: p.ink }}>
                      {Math.max(telemetry.riskIndex, 42)}%
                    </p>
                  </div>
                  <div
                    className="rounded-[11px] p-2.5"
                    style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                  >
                    <p className="text-[10px] font-medium" style={{ color: p.muted }}>
                      Dew spread
                    </p>
                    <p className="v2-tabular mt-0.5 text-[16px] font-bold" style={{ color: p.ink }}>
                      {telemetry.dewSpreadC.toFixed(1)}°C
                    </p>
                  </div>
                </div>
              </div>
            )}

            {analyticsTab === 'Dehumidifier' && (
              <div
                className="space-y-3 rounded-[15px] p-3.5"
                style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
              >
                <p className="text-[13px] font-bold" style={{ color: p.ink }}>
                  Active drying timeline
                </p>
                <div
                  className="relative h-5 w-full overflow-hidden rounded-[6px]"
                  style={{ backgroundColor: dark ? '#223548' : '#E5EFF4' }}
                >
                  <div className="absolute top-0 bottom-0 left-[18%] w-[16%] rounded-[3px] bg-[#248BB2]" />
                  <div
                    className="absolute top-0 bottom-0 left-[54%] rounded-[3px] bg-[#248BB2]"
                    style={{ width: telemetry.riskBand === 'Act' ? '34%' : '18%' }}
                  />
                </div>
                <div className="flex justify-between text-[10px]" style={{ color: p.muted }}>
                  <span>12 AM</span>
                  <span>12 PM</span>
                  <span>11 PM</span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="rounded-[10px] p-2.5" style={{ backgroundColor: p.raised }}>
                    <p className="text-[10px]" style={{ color: p.muted }}>Auto runtime</p>
                    <p className="v2-tabular mt-0.5 text-[16px] font-bold" style={{ color: p.ink }}>
                      {telemetry.riskBand === 'Act' ? '4.2 h' : telemetry.riskBand === 'Watch' ? '2.1 h' : '0.8 h'}
                    </p>
                  </div>
                  <div className="rounded-[10px] p-2.5" style={{ backgroundColor: p.raised }}>
                    <p className="text-[10px]" style={{ color: p.muted }}>Current state</p>
                    <p className="mt-0.5 text-[12.5px] font-bold" style={{ color: modeColor }}>
                      {modeLabel}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {analyticsTab === 'Water Tank' && (
              <div
                className="space-y-3 rounded-[15px] p-3.5"
                style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
              >
                <div className="flex items-center justify-between">
                  <p className="text-[13px] font-bold" style={{ color: p.ink }}>
                    1 L Removable Tank
                  </p>
                  <span className="v2-tabular text-[13px] font-bold" style={{ color: '#0284C7' }}>
                    {tankLevelPct}%
                  </span>
                </div>
                <div
                  className="h-4 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: p.trackBg }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${tankLevelPct}%`,
                      background: 'linear-gradient(90deg, #13B9E7 0%, #85E3FF 100%)',
                    }}
                  />
                </div>
                <p className="text-[11.5px] leading-relaxed" style={{ color: p.muted }}>
                  {tankEmptied
                    ? 'Tank marked emptied in this preview. Moisture collection resumes automatically while drying.'
                    : 'Level sensor alerts you before the removable bottom reservoir fills.'}
                </p>
                <button
                  type="button"
                  onClick={() => setTankEmptied((v) => !v)}
                  className="min-h-[38px] w-full rounded-[10px] text-[12px] font-bold transition-colors"
                  style={{ backgroundColor: p.accentPill, color: p.accentPillText }}
                >
                  {tankEmptied ? 'Restore sample level' : 'Preview: empty tank'}
                </button>
              </div>
            )}

            {analyticsTab === 'Power Saved' && (
              <div
                className="space-y-3 rounded-[15px] p-3.5"
                style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="grid size-8 place-items-center rounded-[9px]"
                    style={{ backgroundColor: dark ? '#213E37' : '#DFF3EA', color: p.safe }}
                  >
                    <Zap className="size-4" strokeWidth={2.2} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[13px] font-bold" style={{ color: p.ink }}>
                      Standby duty cycle
                    </p>
                    <p className="text-[11px]" style={{ color: p.muted }}>
                      Runs only when dampness persists
                    </p>
                  </div>
                </div>
                <p className="text-[11.5px] leading-relaxed" style={{ color: p.muted }}>
                  Instead of running a dehumidifier on brief humidity spikes, MoldGuard stays in low-power monitoring until sustained risk warrants drying.
                </p>
                <div className="rounded-[10px] p-2.5" style={{ backgroundColor: p.raised }}>
                  <p className="text-[10.5px] font-medium" style={{ color: p.muted }}>
                    Mode in current preset
                  </p>
                  <p className="mt-0.5 text-[14px] font-bold" style={{ color: modeColor }}>
                    {telemetry.dehumidifierState}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {screen === 'alerts' && (
          <div className="space-y-3">
            {/* Segmented Toggle: Alert Settings Sheet vs Notifications Feed */}
            <div
              className="grid grid-cols-2 gap-1 rounded-[12px] p-1"
              style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
            >
              {[
                { id: 'sheet' as const, label: 'Alert Settings' },
                { id: 'feed' as const, label: 'Notifications' },
              ].map((opt) => {
                const active = alertsView === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setAlertsView(opt.id)}
                    className="min-h-[34px] rounded-[9px] text-[11.5px] font-bold transition-colors"
                    style={{
                      backgroundColor: active ? p.accentPill : 'transparent',
                      color: active ? p.accentPillText : p.muted,
                    }}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>

            {alertsView === 'sheet' ? (
              <div
                className="flex flex-col items-center rounded-[20px] p-4 text-center"
                style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
              >
                {/* Bell Icon adapted from alertSettings.js */}
                <svg width="46" height="48" viewBox="0 0 72 76" aria-hidden="true">
                  <path
                    d="M34 13a18 18 0 0 0-17 18v23h-7v7h56v-7h-7V32h-7v22H24V31a11 11 0 0 1 14-11V10a5 5 0 1 0-4 3zM31 65a7 7 0 0 0 14 0z"
                    fill={p.ink}
                  />
                  <circle cx="55" cy="16" r="11" fill={p.ink} />
                </svg>
                <p className="mt-2.5 text-[16px] font-bold" style={{ color: p.ink }}>
                  Set Mold Risk Alerts
                </p>
                <p className="mt-0.5 text-[11.5px]" style={{ color: p.muted }}>
                  Alert preferences for {podTitle}.
                </p>

                <div
                  className="mt-4 w-full divide-y rounded-[16px] px-3 py-1 text-left"
                  style={{
                    backgroundColor: p.raised,
                    borderColor: p.border,
                  }}
                >
                  {/* Pod Buzzer Switch */}
                  <div className="flex min-h-[46px] items-center justify-between gap-2" style={{ borderColor: p.border }}>
                    <span className="text-[12px] font-semibold" style={{ color: p.ink }}>
                      Pod Buzzer
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={buzzerOn}
                      aria-label="Pod Buzzer alert"
                      onClick={() => setBuzzerOn((v) => !v)}
                      className="relative flex h-[26px] w-[46px] shrink-0 items-center rounded-full px-1 transition-colors"
                      style={{ backgroundColor: buzzerOn ? p.switchOn : p.switchOff }}
                    >
                      <span
                        aria-hidden="true"
                        className="size-[18px] rounded-full bg-white shadow-sm transition-transform"
                        style={{ transform: buzzerOn ? 'translateX(20px)' : 'translateX(0px)' }}
                      />
                    </button>
                  </div>

                  {/* High Mold Risk RH Threshold Stepper */}
                  <div className="flex min-h-[48px] items-center justify-between gap-2" style={{ borderColor: p.border }}>
                    <span className="text-[11.5px] font-semibold leading-tight" style={{ color: p.ink }}>
                      High Risk Alert
                    </span>
                    <div
                      className="flex items-center gap-1 rounded-[8px] px-1 py-0.5"
                      style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                    >
                      <button
                        type="button"
                        aria-label="Decrease humidity alert threshold"
                        onClick={() => setRhAlertThreshold((v) => Math.max(45, v - 5))}
                        className="grid size-6 place-items-center rounded-[5px] hover:opacity-75"
                        style={{ color: p.ink }}
                      >
                        <Minus className="size-3" strokeWidth={2.4} aria-hidden="true" />
                      </button>
                      <span className="v2-tabular min-w-[52px] text-center text-[11px] font-bold" style={{ color: p.ink }}>
                        &gt; {rhAlertThreshold}% RH
                      </span>
                      <button
                        type="button"
                        aria-label="Increase humidity alert threshold"
                        onClick={() => setRhAlertThreshold((v) => Math.min(85, v + 5))}
                        className="grid size-6 place-items-center rounded-[5px] hover:opacity-75"
                        style={{ color: p.ink }}
                      >
                        <Plus className="size-3" strokeWidth={2.4} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Water Tank Full Alert Switch */}
                  <div className="flex min-h-[46px] items-center justify-between gap-2" style={{ borderColor: p.border }}>
                    <span className="text-[12px] font-semibold" style={{ color: p.ink }}>
                      Water Tank Full
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={tankAlertOn}
                      aria-label="Water Tank Full alert"
                      onClick={() => setTankAlertOn((v) => !v)}
                      className="relative flex h-[26px] w-[46px] shrink-0 items-center rounded-full px-1 transition-colors"
                      style={{ backgroundColor: tankAlertOn ? p.switchOn : p.switchOff }}
                    >
                      <span
                        aria-hidden="true"
                        className="size-[18px] rounded-full bg-white shadow-sm transition-transform"
                        style={{ transform: tankAlertOn ? 'translateX(20px)' : 'translateX(0px)' }}
                      />
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-[10.5px] leading-snug" style={{ color: p.muted }}>
                  Interactive preview. Changes stay local in your browser.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {/* Summary Shield Card (modeled on 60-home-notifications.png) */}
                <div
                  className="flex items-center gap-3 rounded-[16px] p-3"
                  style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                >
                  <ShieldCheck className="size-7 shrink-0 text-[#2563EB]" strokeWidth={1.8} aria-hidden="true" />
                  <div>
                    <p className="text-[10.5px] font-medium" style={{ color: p.muted }}>
                      Your room at a glance
                    </p>
                    <p className="text-[13.5px] font-bold" style={{ color: p.ink }}>
                      {telemetry.riskBand !== 'Safe' ? '1 alert needs attention' : 'All readings in range'}
                    </p>
                  </div>
                </div>

                {telemetry.riskBand !== 'Safe' && (
                  <div
                    className="rounded-[16px] p-3"
                    style={{
                      backgroundColor: dark ? '#473522' : '#FFF8E8',
                      border: `1px solid ${dark ? '#85602B' : '#E9C27A'}`,
                    }}
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle
                        className="mt-0.5 size-4 shrink-0"
                        style={{ color: dark ? '#FDE68A' : '#965C00' }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-bold" style={{ color: dark ? '#FEF3C7' : '#1D2E40' }}>
                          {telemetry.riskBand === 'Act' ? 'Sustained damp risk' : 'Elevated humidity watch'}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug" style={{ color: dark ? '#FDE68A' : '#4A6074' }}>
                          {podTitle} reached {telemetry.rh}% RH at {telemetry.tempC.toFixed(1)}°C.
                        </p>
                        <button
                          type="button"
                          onClick={() => onSelectScreen('detail')}
                          className="mt-2 rounded-[9px] px-3 py-1.5 text-[11px] font-bold text-white"
                          style={{ backgroundColor: '#243447' }}
                        >
                          View pod
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div
                  className="flex items-start gap-2.5 rounded-[16px] p-3"
                  style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                >
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" style={{ color: p.safe }} aria-hidden="true" />
                  <div>
                    <p className="text-[12.5px] font-bold" style={{ color: p.ink }}>
                      Readings updated
                    </p>
                    <p className="mt-0.5 text-[11px]" style={{ color: p.muted }}>
                      {telemetry.tempC.toFixed(1)}°C · {telemetry.rh}% RH · risk {riskWord}.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Persistent 4-Tab Bottom Navigation Bar (modeled on BottomNavBar.js) */}
      <nav
        role="tablist"
        aria-label="Companion app navigation"
        className="grid shrink-0 grid-cols-4 px-1.5 py-1.5"
        style={{
          backgroundColor: p.navBg,
          borderTop: `1px solid ${p.navBorder}`,
        }}
      >
        {NAV_TABS.map(({ id, label, Icon }) => {
          const selected = screen === id
          return (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={selected}
              onClick={() => onSelectScreen(id)}
              className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-[12px] transition-colors"
              style={{
                backgroundColor: selected ? p.navActiveBg : 'transparent',
                color: selected ? p.ink : p.navInactive,
              }}
            >
              <Icon className="size-[19px]" strokeWidth={selected ? 2.2 : 1.8} aria-hidden="true" />
              <span className={`text-[10.5px] leading-none ${selected ? 'font-bold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
