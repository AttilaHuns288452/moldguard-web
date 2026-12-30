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
  Power,
  ShieldCheck,
  Sun,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react'
import type { V2LiveTelemetry, V2Theme } from './V2App'

export type PhoneScreenId = 'home' | 'detail' | 'analytics' | 'alerts'

type AnalyticsTab = 'Mold Risk' | 'Dehumidifier' | 'Water Tank' | 'Duty Cycle'
type AlertsView = 'sheet' | 'feed'
type AlertBand = 'watch-and-act' | 'act-only'

type Props = {
  screen: PhoneScreenId
  onSelectScreen: (s: PhoneScreenId) => void
  telemetry: V2LiveTelemetry
  theme: V2Theme
}

const ANALYTICS_TABS: AnalyticsTab[] = ['Mold Risk', 'Dehumidifier', 'Water Tank', 'Duty Cycle']

const HOURS_LABELS = ['12a', '4a', '8a', '12p', '4p', '8p']

const SAMPLE_DAYS = [
  { id: 'd-2', label: '2 days ago · Sample', peakScale: 0.78, tankDelta: -10, runtimeDelta: -0.6 },
  { id: 'd-1', label: 'Yesterday · Sample', peakScale: 0.9, tankDelta: -5, runtimeDelta: -0.2 },
  { id: 'd-0', label: 'Today · Sample', peakScale: 1, tankDelta: 0, runtimeDelta: 0 },
] as const

const NAV_TABS: { id: PhoneScreenId; label: string; Icon: typeof Home }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'detail', label: 'Pod', Icon: Box },
  { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
  { id: 'alerts', label: 'Alerts', Icon: Bell },
]

/** Horizontal drag-to-slide power control (supports drag, tap, keyboard, and screen readers). */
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
  const latestXRef = useRef(restX)
  const movedRef = useRef(false)
  const handledByPointerRef = useRef(false)

  const currentX = dragX ?? restX
  const progress = powerOn ? 1 - currentX / MAX_TRAVEL : currentX / MAX_TRAVEL
  const isDragging = dragX !== null

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    draggingRef.current = true
    movedRef.current = false
    handledByPointerRef.current = false
    startClientXRef.current = e.clientX
    startOffsetRef.current = restX
    latestXRef.current = restX
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDragX(restX)
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current) return
    const delta = e.clientX - startClientXRef.current
    if (Math.abs(delta) >= 6) movedRef.current = true
    const next = Math.max(0, Math.min(MAX_TRAVEL, startOffsetRef.current + delta))
    latestXRef.current = next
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
    if (cancelled) {
      setDragX(null)
      return
    }
    handledByPointerRef.current = true
    const finalX = latestXRef.current
    const wasTap = !movedRef.current
    setDragX(null)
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

  const onClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    // Never suppress keyboard / assistive-tech activation (detail === 0)
    if (e.detail !== 0 && handledByPointerRef.current) {
      handledByPointerRef.current = false
      return
    }
    handledByPointerRef.current = false
    onToggle()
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
      aria-label="Pod power"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => finishPointer(e, false)}
      onPointerCancel={(e) => finishPointer(e, true)}
      onClick={onClick}
      className="relative z-10 flex h-[44px] w-[196px] shrink-0 cursor-grab items-center overflow-hidden rounded-full active:cursor-grabbing"
      style={{
        backgroundColor: dark ? 'rgba(17, 29, 42, 0.92)' : 'rgba(255, 255, 255, 0.94)',
        border: `1px solid ${border}`,
        touchAction: 'none',
      }}
    >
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

      <span
        aria-hidden="true"
        className={`pointer-events-none relative z-10 w-full text-[12px] font-bold tracking-[0.06em] ${
          powerOn ? 'pr-[42px] pl-3 text-center' : 'pr-3 pl-[42px] text-center'
        }`}
        style={{
          color: ink,
          opacity: isDragging ? Math.max(0.16, 1 - progress * 1.15) : 0.92,
          transition: isDragging ? 'none' : 'opacity 180ms ease',
        }}
      >
        {powerOn ? '‹ SLIDE OFF' : 'SLIDE ON ›'}
      </span>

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

/** Inline SVG silhouette of the MoldGuard pod (matches moldguard.glb). */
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
        isStage ? 'h-[144px] w-[134px]' : 'h-[92px] w-[86px]'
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

      <ellipse cx="68" cy="131" rx="44" ry="7" fill={dark ? 'rgba(2, 8, 18, 0.55)' : 'rgba(18, 48, 82, 0.16)'} />
      <rect x="11" y="34" width="14" height="28" rx="3" fill={dark ? '#6E88A3' : '#BACCE0'} />
      <rect x="11" y="74" width="14" height="30" rx="3" fill={dark ? '#5C7692' : '#A9BDD1'} />
      <path
        d="M22 22L40 16V124L22 118C19.5 117.1 18 114.8 18 112V28C18 25.1 19.6 22.8 22 22Z"
        fill={`url(#${idPrefix}-side)`}
      />
      <path
        d="M22 22L40 16H104C108.4 16 112 19.6 112 24L96 28H34L22 22Z"
        fill={`url(#${idPrefix}-top)`}
      />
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
      <line
        x1="39"
        y1="86"
        x2="111"
        y2="86"
        stroke={dark ? 'rgba(18,48,82,0.32)' : 'rgba(18,48,82,0.18)'}
        strokeWidth="1.2"
      />
      <rect
        x="63"
        y="91"
        width="24"
        height="3.5"
        rx="1.75"
        fill={dark ? 'rgba(18,48,82,0.25)' : 'rgba(18,48,82,0.14)'}
      />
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
      <circle cx="99" cy="33" r="2.2" fill={ledColor} />
      <circle cx="104.5" cy="33" r="1.6" fill={powerOn ? '#3B82F6' : '#64748B'} opacity="0.85" />
      <circle cx="99" cy="39" r="1.6" fill={powerOn ? '#F59E0B' : '#64748B'} opacity="0.7" />
      <rect x="52" y="54" width="46" height="2" rx="1" fill={dark ? '#7E98B3' : '#B7CAE0'} opacity="0.55" />
      <rect x="52" y="59" width="46" height="2" rx="1" fill={dark ? '#7E98B3' : '#B7CAE0'} opacity="0.4" />
    </svg>
  )
}

export default function V2PhonePreview({ screen, onSelectScreen, telemetry, theme }: Props) {
  const [podPowerOn, setPodPowerOn] = useState(true)
  const [analyticsTab, setAnalyticsTab] = useState<AnalyticsTab>('Mold Risk')
  const [sampleDayIdx, setSampleDayIdx] = useState<0 | 1 | 2>(2)
  const [alertsView, setAlertsView] = useState<AlertsView>('sheet')
  const [buzzerOn, setBuzzerOn] = useState(true)
  const [tankAlertOn, setTankAlertOn] = useState(true)
  const [alertBand, setAlertBand] = useState<AlertBand>('watch-and-act')
  const [tankEmptied, setTankEmptied] = useState(false)

  const dark = theme === 'dark'

  const p = dark
    ? {
        canvas: 'linear-gradient(180deg, #162536 0%, #111D2A 54%, #111D2A 100%)',
        surface: '#1B2A39',
        raised: '#223548',
        tint: '#2A4257',
        border: '#40576B',
        ink: '#F1F6FA',
        muted: '#B8C9D8',
        accentPill: '#1F54D6',
        accentPillText: '#FFFFFF',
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
        safeBg: '#183C36',
        watch: '#FBBF24',
        watchBg: '#473522',
        act: '#FF7A7A',
        actBg: '#4A1F24',
        drying: '#60A5FA',
        waterText: '#38BDF8',
        shield: '#60A5FA',
      }
    : {
        canvas: 'linear-gradient(180deg, #D8E7F3 0%, #EDF4F9 48%, #F8FBFD 100%)',
        surface: '#FFFFFF',
        raised: '#F2F7FB',
        tint: '#E2EBF1',
        border: '#C8D8E6',
        ink: '#1D2E40',
        muted: '#42596D',
        accentPill: '#1D334A',
        accentPillText: '#FFFFFF',
        weatherBg: 'linear-gradient(180deg, #EDF3F7 0%, #DCE7EE 100%)',
        navBg: '#FCFDFE',
        navBorder: '#D5E2EB',
        navActiveBg: '#E2EBF1',
        navInactive: '#42596D',
        podCardBg: podPowerOn
          ? 'linear-gradient(180deg, #EBF3F9 0%, #D9E8F3 100%)'
          : 'linear-gradient(180deg, #E5E7E9 0%, #D8DBDE 100%)',
        trackBg: '#EDF2F5',
        switchOff: '#94A9BC',
        switchOn: '#1D334A',
        safe: '#0F5E57',
        safeBg: '#E6F5F2',
        watch: '#9C5300',
        watchBg: '#FEF3C7',
        act: '#991B1B',
        actBg: '#FEE2E2',
        drying: '#1D4ED8',
        waterText: '#0369A1',
        shield: '#1D4ED8',
      }

  const roomName = telemetry.roomName.trim() || 'Your room'
  const podTitle = roomName === 'Your room' ? 'MoldGuard Pod' : `${roomName} Pod`
  const sampleDay = SAMPLE_DAYS[sampleDayIdx]

  const baseTankPct = telemetry.riskBand === 'Act' ? 68 : telemetry.riskBand === 'Watch' ? 54 : 42
  const tankLevelPct = tankEmptied ? 0 : Math.max(12, Math.min(95, baseTankPct + sampleDay.tankDelta))

  const riskColor =
    telemetry.riskBand === 'Act' ? p.act : telemetry.riskBand === 'Watch' ? p.watch : p.safe
  const riskBadgeBg =
    telemetry.riskBand === 'Act' ? p.actBg : telemetry.riskBand === 'Watch' ? p.watchBg : p.safeBg

  const spreadColor = !podPowerOn
    ? p.muted
    : telemetry.dewSpreadC <= 2
      ? p.act
      : telemetry.dewSpreadC <= 4
        ? p.watch
        : p.safe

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
      ? 'linear-gradient(180deg, #F87171 0%, #B91C1C 100%)'
      : telemetry.riskBand === 'Watch'
        ? 'linear-gradient(180deg, #FDE047 0%, #F59E0B 100%)'
        : 'linear-gradient(180deg, #2DD4BF 0%, #0F5E57 100%)'

  const riskGaugeTextColor = !podPowerOn
    ? dark
      ? '#F1F6FA'
      : '#102438'
    : telemetry.riskBand === 'Watch'
      ? '#102438'
      : '#FFFFFF'

  const peak = Math.max(12, Math.round(telemetry.riskIndex * sampleDay.peakScale))
  const hourFactor = Math.min(1, Math.max(0.35, telemetry.hours / 24))
  const hourlyBars = [
    Math.round(peak * (0.42 + 0.14 * hourFactor)),
    Math.round(peak * (0.5 + 0.16 * hourFactor)),
    Math.round(peak * (0.64 + 0.12 * hourFactor)),
    peak,
    Math.round(peak * (0.82 - 0.08 * (1 - hourFactor))),
    Math.round(peak * (0.66 - 0.1 * (1 - hourFactor))),
  ].map((v) => Math.max(8, Math.min(100, v)))
  const highestHourlyRisk = Math.max(...hourlyBars)

  const pointerPct = Math.max(4, Math.min(96, telemetry.riskIndex))

  // Alerts derived consistently from power state, risk band, alertBand, and tank state
  const riskAlertTriggered =
    podPowerOn &&
    (alertBand === 'watch-and-act' ? telemetry.riskBand !== 'Safe' : telemetry.riskBand === 'Act')
  const tankAlertTriggered = podPowerOn && tankAlertOn && tankLevelPct >= 65
  const activeAlertCount = (riskAlertTriggered ? 1 : 0) + (tankAlertTriggered ? 1 : 0)

  const isActDrying = podPowerOn && telemetry.riskBand === 'Act'
  const runtimeH = isActDrying ? Math.max(0.4, 4.2 + sampleDay.runtimeDelta) : 0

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
      <div className="flex-1 overflow-y-auto px-3.5 pt-3.5 pb-2.5">
        {screen === 'home' && (
          <div className="space-y-3">
            {/* App Top Bar */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-bold text-white"
                  style={{ backgroundColor: dark ? '#1F54D6' : '#1D334A' }}
                >
                  M
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[14.5px] leading-tight font-bold tracking-[-0.02em]" style={{ color: p.ink }}>
                    MoldGuard
                  </p>
                  <p className="truncate text-[12px] font-medium" style={{ color: p.muted }}>
                    Single room
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label={
                  activeAlertCount > 0
                    ? `Open notifications (${activeAlertCount} active)`
                    : 'Open notifications'
                }
                onClick={() => {
                  setAlertsView('feed')
                  onSelectScreen('alerts')
                }}
                className="relative grid size-11 shrink-0 place-items-center rounded-full transition-opacity hover:opacity-80"
                style={{ color: p.ink }}
              >
                <Bell className="size-[19px]" strokeWidth={2} aria-hidden="true" />
                {activeAlertCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="v2-tabular absolute top-1 right-1 grid min-w-[16px] place-items-center rounded-full px-1 text-[12px] leading-[16px] font-bold text-white"
                    style={{ backgroundColor: '#B91C1C' }}
                  >
                    {activeAlertCount}
                  </span>
                )}
              </button>
            </div>

            {/* Weather Context Card */}
            <div
              className="rounded-[18px] p-3.5"
              style={{
                background: p.weatherBg,
                border: `1px solid ${p.border}`,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[12px] font-medium" style={{ color: p.muted }}>
                    Outdoor context · Sample
                  </p>
                  <div className="mt-0.5 flex items-baseline gap-0.5 leading-none">
                    <span className="v2-tabular text-[34px] font-bold tracking-[-0.04em]" style={{ color: p.ink }}>
                      28°
                    </span>
                    <span className="text-[16px] font-semibold" style={{ color: p.ink }}>
                      C
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] font-medium" style={{ color: p.muted }}>
                    Partly Sunny
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <Sun className="size-8 text-[#D97706]" strokeWidth={1.8} aria-hidden="true" />
                  <span className="text-[12px] font-medium" style={{ color: p.muted }}>
                    Feels like 31°
                  </span>
                  <div className="flex items-center gap-1">
                    <span
                      className="v2-tabular rounded-full px-2 py-0.5 text-[12px] font-semibold text-white"
                      style={{ backgroundColor: dark ? '#284564' : '#1D334A' }}
                    >
                      32°
                    </span>
                    <span
                      className="v2-tabular rounded-full px-2 py-0.5 text-[12px] font-semibold text-white"
                      style={{ backgroundColor: dark ? '#1F3955' : '#2C4661' }}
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
                      backgroundColor: dark ? 'rgba(17, 29, 42, 0.58)' : 'rgba(255, 255, 255, 0.78)',
                    }}
                  >
                    <p className="text-[12px] font-medium" style={{ color: p.muted }}>
                      {stat.label}
                    </p>
                    <p className="v2-tabular mt-0.5 text-[12px] font-bold" style={{ color: p.ink }}>
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Room status line */}
            <div className="flex items-center justify-between px-0.5 pt-0.5">
              <span className="text-[13px] font-bold" style={{ color: p.ink }}>
                {roomName}
              </span>
              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold"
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

            {/* Single-Room Device Card */}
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
                    className="group min-h-[44px] text-left focus-visible:underline"
                  >
                    <span className="block truncate text-[14.5px] font-bold" style={{ color: p.ink }}>
                      {podTitle}
                    </span>
                    <span className="mt-0.5 block text-[12px] font-medium" style={{ color: p.muted }}>
                      {podPowerOn ? modeLabel : 'Powered off'}
                    </span>
                  </button>

                  <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={podPowerOn}
                    aria-label={`Power ${podTitle}`}
                    onClick={() => setPodPowerOn((v) => !v)}
                    className="relative flex min-h-[44px] w-[56px] items-center rounded-full px-1"
                  >
                    <span
                      aria-hidden="true"
                      className="flex h-[30px] w-[52px] items-center rounded-full px-1 transition-colors"
                      style={{ backgroundColor: podPowerOn ? p.switchOn : p.switchOff }}
                    >
                      <span
                        className="size-[22px] rounded-full bg-white shadow-sm transition-transform"
                        style={{ transform: podPowerOn ? 'translateX(22px)' : 'translateX(0px)' }}
                      />
                    </span>
                  </button>
                    <span className="text-[12px] font-semibold" style={{ color: p.muted }}>
                      {podPowerOn ? 'On' : 'Off'}
                    </span>
                  </div>
                </div>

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

              <p className="mt-2.5 text-[12px] font-medium" style={{ color: p.ink }}>
                Mode:{' '}
                <span className="font-bold" style={{ color: modeColor }}>
                  {modeLabel}
                </span>
                {podPowerOn && (
                  <span className="v2-tabular" style={{ color: p.muted }}>
                    {' '}· {telemetry.tempC.toFixed(1)}°C
                  </span>
                )}
              </p>

              {/* 3 Compact Metric Tiles */}
              <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                <div
                  className="rounded-[10px] px-1.5 py-2"
                  style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[12px] font-medium" style={{ color: p.muted }}>
                      RH
                    </span>
                    <Droplets className="size-3 shrink-0" style={{ color: p.muted }} aria-hidden="true" />
                  </div>
                  <p className="v2-tabular mt-1 text-[12.5px] font-bold" style={{ color: p.ink }}>
                    {podPowerOn ? `${telemetry.rh}%` : 'Off'}
                  </p>
                </div>

                <div
                  className="rounded-[10px] px-1.5 py-2"
                  style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[12px] font-medium" style={{ color: p.muted }}>
                      Spread
                    </span>
                    <span
                      aria-hidden="true"
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: spreadColor }}
                    />
                  </div>
                  <p className="v2-tabular mt-1 text-[12.5px] font-bold" style={{ color: p.ink }}>
                    {podPowerOn ? `${telemetry.dewSpreadC.toFixed(1)}°C` : 'Off'}
                  </p>
                </div>

                <div
                  className="rounded-[10px] px-1.5 py-2"
                  style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[12px] font-medium" style={{ color: p.muted }}>
                      Risk
                    </span>
                    <AlertTriangle
                      className="size-3 shrink-0"
                      style={{ color: podPowerOn ? riskColor : p.muted }}
                      aria-hidden="true"
                    />
                  </div>
                  <p
                    className="mt-1 text-[12.5px] font-bold"
                    style={{ color: podPowerOn ? riskColor : p.muted }}
                  >
                    {podPowerOn ? telemetry.riskBand : 'Off'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {screen === 'detail' && (
          <div className="flex h-full flex-col justify-between gap-2">
            {/* Header */}
            <div className="relative text-center">
              <button
                type="button"
                aria-label="Back to Home screen"
                onClick={() => onSelectScreen('home')}
                className="absolute top-0 left-0 grid size-11 place-items-center rounded-full transition-opacity hover:opacity-75"
                style={{ color: p.ink }}
              >
                <ChevronLeft className="size-5" strokeWidth={2.2} aria-hidden="true" />
              </button>
              <p className="text-[15px] font-bold" style={{ color: p.ink }}>
                {podTitle}
              </p>
              <p className="text-[12px] font-medium" style={{ color: p.muted }}>
                {roomName} · {podPowerOn ? modeLabel : 'Powered off'}
              </p>

              {/* Quiet Wi-Fi status pill + alert preferences bell */}
              <div className="mt-2.5 flex items-center justify-center gap-2">
                <span
                  className="inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold"
                  style={{
                    backgroundColor: p.surface,
                    border: `1px solid ${p.border}`,
                    color: podPowerOn ? p.safe : p.muted,
                  }}
                >
                  {podPowerOn ? (
                    <Wifi className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <WifiOff className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  )}
                  {podPowerOn ? 'Sample Wi-Fi' : 'Standby'}
                </span>
                <button
                  type="button"
                  aria-label="Alert preferences"
                  onClick={openAlertSheet}
                  className="grid size-11 place-items-center rounded-full transition-opacity hover:opacity-80"
                  style={{ backgroundColor: p.surface, border: `1px solid ${p.border}`, color: p.ink }}
                >
                  <Bell className="size-4" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Dual Vertical Pill Gauges */}
            <div className="my-1 flex items-end justify-between px-3">
              {/* Water Level Gauge */}
              <div className="flex flex-col items-center gap-1">
                <div
                  className="relative flex h-[132px] w-[46px] items-end overflow-hidden rounded-[23px]"
                  style={{ backgroundColor: p.trackBg, border: `1px solid ${p.border}` }}
                >
                  <div
                    className="flex w-full items-end justify-center rounded-[23px] pb-1.5 transition-all duration-300"
                    style={{
                      height: podPowerOn ? `${Math.max(24, tankLevelPct)}%` : '22%',
                      background: podPowerOn
                        ? 'linear-gradient(180deg, #7DD3FC 0%, #0E7490 100%)'
                        : dark
                          ? '#33485C'
                          : '#CBD6DF',
                    }}
                  >
                    <span
                      className="v2-tabular text-[12px] font-bold"
                      style={{ color: podPowerOn ? '#FFFFFF' : dark ? '#F1F6FA' : '#102438' }}
                    >
                      {podPowerOn ? `${tankLevelPct}%` : 'Off'}
                    </span>
                  </div>
                </div>
                <span className="text-[12px] font-semibold" style={{ color: p.ink }}>
                  Water Level
                </span>
              </div>

              {/* Center Live Telemetry */}
              <div className="pb-5 text-center">
                <p className="v2-tabular text-[21px] leading-none font-bold" style={{ color: p.ink }}>
                  {podPowerOn ? `${telemetry.tempC.toFixed(1)}°C` : 'Off'}
                </p>
                <p className="v2-tabular mt-1 text-[12px] font-semibold" style={{ color: p.muted }}>
                  {podPowerOn ? `${telemetry.rh}% RH` : 'Pod powered off'}
                </p>
                <p className="mt-0.5 text-[12px] font-medium" style={{ color: p.muted }}>
                  {podPowerOn ? `${tankLevelPct}% tank` : 'Paused'}
                </p>
                <p
                  className="mt-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-bold"
                  style={{ color: modeColor, backgroundColor: p.tint }}
                >
                  {modeLabel}
                </p>
              </div>

              {/* Mold Risk Gauge */}
              <div className="flex flex-col items-center gap-1">
                <div
                  className="relative flex h-[132px] w-[46px] items-end overflow-hidden rounded-[23px]"
                  style={{ backgroundColor: p.trackBg, border: `1px solid ${p.border}` }}
                >
                  <div
                    className="flex w-full items-end justify-center rounded-[23px] pb-1.5 transition-all duration-300"
                    style={{
                      height: podPowerOn ? `${Math.max(24, telemetry.riskIndex)}%` : '22%',
                      background: podPowerOn
                        ? riskGaugeGradient
                        : dark
                          ? '#33485C'
                          : '#CBD6DF',
                    }}
                  >
                    <span className="v2-tabular text-[12px] font-bold" style={{ color: riskGaugeTextColor }}>
                      {podPowerOn ? `${telemetry.riskIndex}` : 'Off'}
                    </span>
                  </div>
                </div>
                <span className="text-[12px] font-semibold" style={{ color: p.ink }}>
                  Mold Risk
                </span>
              </div>
            </div>

            {/* Pod Stage + Slide-to-Power Control */}
            <div
              className="relative flex h-[182px] flex-col items-center justify-end overflow-hidden rounded-[18px] p-3"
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
            </div>
          </div>
        )}

        {screen === 'analytics' && (
          <div className="space-y-2.5">
            <div className="text-center">
              <p className="text-[15px] font-bold" style={{ color: p.ink }}>
                Analytics
              </p>
              <p className="text-[12px] font-medium" style={{ color: p.muted }}>
                {podTitle} · Six 4-hour blocks
              </p>
            </div>

            {/* Interactive Day Pager */}
            <div
              className="flex w-full items-center justify-between rounded-[10px] px-0.5 text-[12px] font-semibold"
              style={{ backgroundColor: p.surface, border: `1px solid ${p.border}`, color: p.ink }}
            >
              <button
                type="button"
                aria-label="Previous day"
                disabled={sampleDayIdx === 0}
                onClick={() => setSampleDayIdx((d) => Math.max(0, d - 1) as 0 | 1 | 2)}
                className="grid size-11 place-items-center rounded-[8px] transition-opacity hover:opacity-80 disabled:opacity-30"
                style={{ color: p.ink }}
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </button>
              <span aria-live="polite" className="text-center">
                {sampleDay.label}
              </span>
              <button
                type="button"
                aria-label="Next day"
                disabled={sampleDayIdx === 2}
                onClick={() => setSampleDayIdx((d) => Math.min(2, d + 1) as 0 | 1 | 2)}
                className="grid size-11 place-items-center rounded-[8px] transition-opacity hover:opacity-80 disabled:opacity-30"
                style={{ color: p.ink }}
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </div>

            {/* 4 Category Pills */}
            <div className="grid grid-cols-2 gap-1.5">
              {ANALYTICS_TABS.map((tab) => {
                const active = analyticsTab === tab
                return (
                  <button
                    key={tab}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setAnalyticsTab(tab)}
                    className="min-h-[44px] rounded-[8px] px-2 text-[12px] font-bold transition-colors"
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
                {/* Proportional 3-band Mold Risk Grade bar (0-49 Safe, 50-74 Watch, 75-100 Act) */}
                <div
                  className="rounded-[13px] p-2.5"
                  style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-bold" style={{ color: p.ink }}>
                      Mold Risk Grade
                    </span>
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-bold"
                      style={{
                        backgroundColor: podPowerOn ? riskBadgeBg : p.tint,
                        color: podPowerOn ? riskColor : p.muted,
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full"
                        style={{ backgroundColor: podPowerOn ? riskColor : p.muted }}
                      />
                      {podPowerOn ? telemetry.riskBand : 'Off'}
                    </span>
                  </div>

                  <div
                    className="mt-2 grid gap-1 text-center text-[12px] font-semibold"
                    style={{ gridTemplateColumns: '50fr 25fr 25fr' }}
                  >
                    <span style={{ color: telemetry.riskBand === 'Safe' && podPowerOn ? p.safe : p.muted }}>
                      Safe
                    </span>
                    <span style={{ color: telemetry.riskBand === 'Watch' && podPowerOn ? p.watch : p.muted }}>
                      Watch
                    </span>
                    <span style={{ color: telemetry.riskBand === 'Act' && podPowerOn ? p.act : p.muted }}>
                      Act
                    </span>
                  </div>

                  <div
                    className="relative mt-1 grid h-3 gap-0.5 overflow-hidden rounded-[5px]"
                    style={{ gridTemplateColumns: '50fr 25fr 25fr' }}
                  >
                    <div style={{ backgroundColor: '#156A63' }} />
                    <div style={{ backgroundColor: '#D97706' }} />
                    <div style={{ backgroundColor: '#B91C1C' }} />
                  </div>
                  <div className="relative h-2">
                    {podPowerOn && (
                      <span
                        aria-hidden="true"
                        className="absolute top-0.5 -translate-x-1/2 border-x-[4px] border-b-[5px] border-x-transparent"
                        style={{ left: `${pointerPct}%`, borderBottomColor: p.ink }}
                      />
                    )}
                  </div>
                  <p className="mt-0.5 text-[12px]" style={{ color: p.muted }}>
                    {podPowerOn ? (
                      <>
                        Current index: <strong style={{ color: p.ink }}>{telemetry.riskIndex}/100</strong> for {roomName === 'Your room' ? 'your room' : roomName}.
                      </>
                    ) : (
                      'Pod powered off. Monitoring paused.'
                    )}
                  </p>
                </div>

                {/* Hourly Mold Risk Bar Chart */}
                <div
                  className="rounded-[13px] p-2.5"
                  style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                >
                  <p className="text-[12px] font-bold" style={{ color: p.ink }}>
                    4-hour risk index (0 to 100)
                  </p>
                  <div className="mt-2 flex h-[72px] items-end justify-between gap-2 px-1">
                    {hourlyBars.map((val, idx) => (
                      <div key={HOURS_LABELS[idx]} className="flex flex-1 flex-col items-center gap-1">
                        <div className="flex h-[52px] w-full items-end justify-center">
                          <div
                            className="w-full max-w-[20px] rounded-t-[4px] transition-all duration-300"
                            style={{
                              height: podPowerOn ? `${Math.max(12, val)}%` : '10%',
                              backgroundColor: !podPowerOn
                                ? p.border
                                : idx === 3
                                  ? '#1D4ED8'
                                  : dark
                                    ? '#3B6E8C'
                                    : '#7FB4D8',
                            }}
                          />
                        </div>
                        <span className="text-[12px] font-medium whitespace-nowrap" style={{ color: p.muted }}>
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
                    <p className="text-[12px] font-medium" style={{ color: p.muted }}>
                      Highest risk
                    </p>
                    <p className="v2-tabular mt-0.5 text-[15px] font-bold" style={{ color: p.ink }}>
                      {podPowerOn ? `${highestHourlyRisk}/100` : 'Off'}
                    </p>
                  </div>
                  <div
                    className="rounded-[11px] p-2.5"
                    style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                  >
                    <p className="text-[12px] font-medium" style={{ color: p.muted }}>
                      Dew spread
                    </p>
                    <p className="v2-tabular mt-0.5 text-[15px] font-bold" style={{ color: p.ink }}>
                      {podPowerOn ? `${telemetry.dewSpreadC.toFixed(1)}°C` : 'Off'}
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
                  {isActDrying && (
                    <>
                      <div className="absolute top-0 bottom-0 left-[18%] w-[16%] rounded-[3px] bg-[#1D4ED8]" />
                      <div className="absolute top-0 bottom-0 left-[54%] w-[34%] rounded-[3px] bg-[#1D4ED8]" />
                    </>
                  )}
                </div>
                {!isActDrying && (
                  <p className="text-[12px]" style={{ color: p.muted }}>
                    {podPowerOn ? 'No active drying while in Standby or Watch.' : 'Pod powered off.'}
                  </p>
                )}
                <div className="flex justify-between text-[12px]" style={{ color: p.muted }}>
                  <span>12a</span>
                  <span>12p</span>
                  <span>11p</span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="rounded-[10px] p-2.5" style={{ backgroundColor: p.raised }}>
                    <p className="text-[12px]" style={{ color: p.muted }}>Auto runtime</p>
                    <p className="v2-tabular mt-0.5 text-[16px] font-bold" style={{ color: p.ink }}>
                      {podPowerOn ? `${runtimeH.toFixed(1)} h` : '0.0 h'}
                    </p>
                  </div>
                  <div className="rounded-[10px] p-2.5" style={{ backgroundColor: p.raised }}>
                    <p className="text-[12px]" style={{ color: p.muted }}>Current state</p>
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
                    Removable tank
                  </p>
                  <span className="v2-tabular text-[13px] font-bold" style={{ color: p.waterText }}>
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
                      background: 'linear-gradient(90deg, #0E7490 0%, #38BDF8 100%)',
                    }}
                  />
                </div>
                <p className="text-[12px] leading-relaxed" style={{ color: p.muted }}>
                  {tankEmptied
                    ? 'Tank marked emptied. Collection resumes when drying runs.'
                    : 'Level sensor alerts you before the removable bottom reservoir fills.'}
                </p>
                <button
                  type="button"
                  onClick={() => setTankEmptied((v) => !v)}
                  className="min-h-[44px] w-full rounded-[10px] text-[12px] font-bold transition-colors"
                  style={{ backgroundColor: p.accentPill, color: p.accentPillText }}
                >
                  {tankEmptied ? 'Restore sample level' : 'Mark tank emptied'}
                </button>
              </div>
            )}

            {analyticsTab === 'Duty Cycle' && (
              <div
                className="space-y-3 rounded-[15px] p-3.5"
                style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="grid size-8 place-items-center rounded-[9px]"
                    style={{ backgroundColor: p.safeBg, color: p.safe }}
                  >
                    <Zap className="size-4" strokeWidth={2.2} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[13px] font-bold" style={{ color: p.ink }}>
                      Standby duty cycle
                    </p>
                    <p className="text-[12px]" style={{ color: p.muted }}>
                      Runs only when dampness persists
                    </p>
                  </div>
                </div>
                <p className="text-[12px] leading-relaxed" style={{ color: p.muted }}>
                  {podPowerOn
                    ? 'Instead of running on brief humidity spikes, MoldGuard stays in monitoring mode until sustained risk warrants drying.'
                    : 'Pod is powered off. No monitoring or drying is active.'}
                </p>
                <div className="rounded-[10px] p-2.5" style={{ backgroundColor: p.raised }}>
                  <p className="text-[12px] font-medium" style={{ color: p.muted }}>
                    Current state
                  </p>
                  <p className="mt-0.5 text-[14px] font-bold" style={{ color: modeColor }}>
                    {podPowerOn ? telemetry.dehumidifierState : 'Pod powered off'}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {screen === 'alerts' && (
          <div className="space-y-3">
            {/* Segmented Toggle */}
            <div
              className="grid grid-cols-2 gap-1 rounded-[12px] p-1"
              style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
            >
              {[
                { id: 'sheet' as const, label: 'Alert Settings' },
                { id: 'feed' as const, label: activeAlertCount > 0 ? `Feed (${activeAlertCount})` : 'Feed' },
              ].map((opt) => {
                const active = alertsView === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setAlertsView(opt.id)}
                    className="min-h-[44px] rounded-[9px] text-[12px] font-bold transition-colors"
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
                <svg width="42" height="44" viewBox="0 0 72 76" aria-hidden="true">
                  <path
                    d="M34 13a18 18 0 0 0-17 18v23h-7v7h56v-7h-7V32h-7v22H24V31a11 11 0 0 1 14-11V10a5 5 0 1 0-4 3zM31 65a7 7 0 0 0 14 0z"
                    fill={p.ink}
                  />
                  <circle cx="55" cy="16" r="11" fill={p.ink} />
                </svg>
                <p className="mt-2 text-[15.5px] font-bold" style={{ color: p.ink }}>
                  Mold Risk Alerts
                </p>
                <p className="mt-0.5 text-[12px]" style={{ color: p.muted }}>
                  Preferences for {podTitle}
                </p>

                <div
                  className="mt-3.5 w-full divide-y rounded-[16px] px-3 py-1 text-left"
                  style={{ backgroundColor: p.raised, borderColor: p.border }}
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
                      className="relative flex min-h-[44px] w-[50px] shrink-0 items-center rounded-full px-0.5"
                    >
                      <span
                        aria-hidden="true"
                        className="flex h-[28px] w-[48px] items-center rounded-full px-1 transition-colors"
                        style={{ backgroundColor: buzzerOn ? p.switchOn : p.switchOff }}
                      >
                        <span
                          className="size-[20px] rounded-full bg-white shadow-sm transition-transform"
                          style={{ transform: buzzerOn ? 'translateX(20px)' : 'translateX(0px)' }}
                        />
                      </span>
                    </button>
                  </div>

                  {/* Risk Alert Band Selector */}
                  <div className="py-2.5" style={{ borderColor: p.border }}>
                    <span className="block text-[12px] font-semibold" style={{ color: p.ink }}>
                      Risk Alert Band
                    </span>
                    <div
                      className="mt-2 grid grid-cols-2 gap-1 rounded-[9px] p-0.5"
                      style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                    >
                      {[
                        { id: 'watch-and-act' as const, label: 'Watch & Act' },
                        { id: 'act-only' as const, label: 'Act only' },
                      ].map((opt) => {
                        const isOn = alertBand === opt.id
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={isOn}
                            onClick={() => setAlertBand(opt.id)}
                            className="min-h-[44px] rounded-[7px] text-[12px] font-bold transition-colors"
                            style={{
                              backgroundColor: isOn ? p.accentPill : 'transparent',
                              color: isOn ? p.accentPillText : p.muted,
                            }}
                          >
                            {opt.label}
                          </button>
                        )
                      })}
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
                      className="relative flex min-h-[44px] w-[50px] shrink-0 items-center rounded-full px-0.5"
                    >
                      <span
                        aria-hidden="true"
                        className="flex h-[28px] w-[48px] items-center rounded-full px-1 transition-colors"
                        style={{ backgroundColor: tankAlertOn ? p.switchOn : p.switchOff }}
                      >
                        <span
                          className="size-[20px] rounded-full bg-white shadow-sm transition-transform"
                          style={{ transform: tankAlertOn ? 'translateX(20px)' : 'translateX(0px)' }}
                        />
                      </span>
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-[12px] leading-snug" aria-live="polite" style={{ color: p.muted }}>
                  {activeAlertCount > 0
                    ? `${activeAlertCount} active ${activeAlertCount === 1 ? 'alert' : 'alerts'} with these settings.`
                    : 'No alerts triggered under current settings.'}{' '}
                  Buzzer {buzzerOn ? 'on' : 'muted'}.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {/* Summary Shield Card */}
                <div
                  className="flex items-center gap-3 rounded-[16px] p-3"
                  style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                >
                  <ShieldCheck
                    className="size-7 shrink-0"
                    style={{ color: podPowerOn ? p.shield : p.muted }}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-[12px] font-medium" style={{ color: p.muted }}>
                      {podTitle}
                    </p>
                    <p className="text-[13px] font-bold" style={{ color: p.ink }}>
                      {!podPowerOn
                        ? 'Pod powered off'
                        : activeAlertCount > 0
                          ? `${activeAlertCount} ${activeAlertCount === 1 ? 'alert' : 'alerts'} active`
                          : 'All readings in range'}
                    </p>
                  </div>
                </div>

                {riskAlertTriggered && (
                  <div
                    className="rounded-[16px] p-3"
                    style={{
                      backgroundColor: telemetry.riskBand === 'Act' ? p.actBg : p.watchBg,
                      border: `1px solid ${telemetry.riskBand === 'Act' ? p.act : p.watch}`,
                    }}
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle
                        className="mt-0.5 size-4 shrink-0"
                        style={{ color: telemetry.riskBand === 'Act' ? p.act : p.watch }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-bold" style={{ color: p.ink }}>
                          {telemetry.riskBand === 'Act' ? 'Act: sustained damp risk' : 'Watch: elevated humidity'}
                        </p>
                        <p className="mt-0.5 text-[12px] leading-snug" style={{ color: p.muted }}>
                          {telemetry.riskIndex}/100 ({telemetry.rh}% RH, {telemetry.tempC.toFixed(1)}°C). Buzzer {buzzerOn ? 'enabled' : 'muted'}.
                        </p>
                        <button
                          type="button"
                          onClick={() => onSelectScreen('detail')}
                          className="mt-2 inline-flex min-h-[44px] items-center rounded-[9px] px-3.5 text-[12px] font-bold transition-opacity hover:opacity-90"
                          style={{
                            backgroundColor: dark ? '#FDE68A' : '#123052',
                            color: dark ? '#1D2E40' : '#FFFFFF',
                          }}
                        >
                          View pod
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {tankAlertTriggered && (
                  <div
                    className="flex items-start gap-2.5 rounded-[16px] p-3"
                    style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                  >
                    <Droplets className="mt-0.5 size-4 shrink-0" style={{ color: p.waterText }} aria-hidden="true" />
                    <div>
                      <p className="text-[12.5px] font-bold" style={{ color: p.ink }}>
                        Tank at {tankLevelPct}%
                      </p>
                      <p className="mt-0.5 text-[12px]" style={{ color: p.muted }}>
                        Empty the bottom reservoir soon.
                      </p>
                    </div>
                  </div>
                )}

                <div
                  className="flex items-start gap-2.5 rounded-[16px] p-3"
                  style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                >
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0"
                    style={{ color: podPowerOn ? p.safe : p.muted }}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-[12.5px] font-bold" style={{ color: p.ink }}>
                      {podPowerOn ? 'Readings updated' : 'Monitoring paused'}
                    </p>
                    <p className="mt-0.5 text-[12px]" style={{ color: p.muted }}>
                      {podPowerOn
                        ? `${telemetry.tempC.toFixed(1)}°C · ${telemetry.rh}% RH · ${telemetry.riskIndex}/100 ${telemetry.riskBand}.`
                        : 'Turn the pod on from Home or Pod to resume readings.'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Persistent 4-Tab Bottom Navigation Bar */}
      <nav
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
              type="button"
              aria-current={selected ? 'page' : undefined}
              onClick={() => onSelectScreen(id)}
              className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-[12px] transition-colors"
              style={{
                backgroundColor: selected ? p.navActiveBg : 'transparent',
                color: selected ? p.ink : p.navInactive,
              }}
            >
              <Icon className="size-[19px]" strokeWidth={selected ? 2.2 : 1.8} aria-hidden="true" />
              <span className={`text-[12px] leading-none ${selected ? 'font-bold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
