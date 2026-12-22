import { useMemo, useState, type CSSProperties } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AlertTriangle, CheckCircle2, Droplets, RotateCcw } from 'lucide-react'
import { BAND_INK, RISK_SCENARIOS, type Band } from '../content'

type Props = {
  initialPreset?: string
}

type SimResult = {
  index: number
  band: Band
  dewMargin: number
  dehumidifier: 'Standby' | 'Monitoring' | 'Active drying'
  note: string
}

const EASE = [0.22, 1, 0.36, 1] as const

const BAND_META: Record<Band, { label: string; Icon: typeof CheckCircle2 }> = {
  Safe: { label: 'Safe', Icon: CheckCircle2 },
  Watch: { label: 'Watch', Icon: AlertTriangle },
  Act: { label: 'Act', Icon: Droplets },
}

function calcDewPoint(tempC: number, rh: number): number {
  const a = 17.625
  const b = 243.04
  const alpha = Math.log(Math.max(1, rh) / 100) + (a * tempC) / (b + tempC)
  return (b * alpha) / (a - alpha)
}

function scoreAt(rh: number, temp: number, hours: number): number {
  const rhScore = Math.max(0, (rh - 38) * 1.15)
  const tempFactor = temp >= 20 && temp <= 32 ? 1.05 : temp < 16 ? 0.65 : 0.85
  const durationBoost = Math.min(34, Math.pow(hours, 0.72) * 2.4)
  return Math.round(Math.min(99, Math.max(6, rhScore * tempFactor + durationBoost + 11)))
}

function simulate(rh: number, temp: number, hours: number): SimResult {
  const index = scoreAt(rh, temp, hours)
  const dewMargin = Number((temp - calcDewPoint(temp, rh) - 4.2).toFixed(1))

  if (index >= 75) {
    return {
      index,
      band: 'Act',
      dewMargin,
      dehumidifier: 'Active drying',
      note: 'Sustained damp crossed the action threshold. The thermoelectric stack runs automatically until conditions settle back into range.',
    }
  }
  if (index >= 50) {
    return {
      index,
      band: 'Watch',
      dewMargin,
      dehumidifier: 'Monitoring',
      note:
        hours <= 4
          ? 'Humidity is high, but exposure has been brief. Time-weighted scoring prevents reacting to a short shower spike.'
          : 'Elevated dampness is lingering. If this trend holds, MoldGuard activates automatic dehumidification.',
    }
  }
  return {
    index,
    band: 'Safe',
    dewMargin,
    dehumidifier: 'Standby',
    note: 'Conditions sit outside the sustained mold window. Quiet monitoring continues with the stack at rest.',
  }
}

const pctStyle = (val: number, min: number, max: number): CSSProperties =>
  ({ '--v2-pct': `${Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100))}%` }) as CSSProperties

export default function RiskSimulator({ initialPreset }: Props) {
  const start = RISK_SCENARIOS.find((s) => s.label === initialPreset) ?? RISK_SCENARIOS[0]
  const [preset, setPreset] = useState<string | null>(start.label)
  const [rh, setRh] = useState(start.rh)
  const [temp, setTemp] = useState(start.temp)
  const [hours, setHours] = useState(start.hours)
  const [showCompare, setShowCompare] = useState(true)

  const matched = useMemo(
    () =>
      preset
        ? RISK_SCENARIOS.find(
            (s) => s.label === preset && s.rh === rh && s.temp === temp && s.hours === hours,
          ) ?? null
        : null,
    [preset, rh, temp, hours],
  )

  const result: SimResult = useMemo(() => {
    if (matched) {
      return {
        index: matched.index,
        band: matched.band as Band,
        dewMargin: matched.dew,
        dehumidifier:
          matched.band === 'Act'
            ? 'Active drying'
            : matched.band === 'Watch'
              ? 'Monitoring'
              : 'Standby',
        note: matched.note,
      }
    }
    return simulate(rh, temp, hours)
  }, [matched, rh, temp, hours])

  // Build 48-hour illustrative MoldGuard trajectory curve + basic 65% switch comparison line
  const chart = useMemo(() => {
    const w = 360
    const h = 114
    const padX = 8
    const padY = 12
    const usableW = w - padX * 2
    const usableH = h - padY * 2

    const pts = Array.from({ length: 25 }, (_, i) => {
      const hr = Math.max(1, i * 2)
      const sc = scoreAt(rh, temp, hr)
      const x = padX + (hr / 48) * usableW
      const y = padY + (1 - sc / 100) * usableH
      return { hr, sc, x, y }
    })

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

  const meta = BAND_META[result.band]
  const BandIcon = meta.Icon
  const accentColor = BAND_INK[result.band]
  const basicTrigger = rh >= 65
  const belowDew = result.dewMargin < 0

  const applyPreset = (label: string) => {
    const s = RISK_SCENARIOS.find((item) => item.label === label)
    if (!s) return
    setPreset(s.label)
    setRh(s.rh)
    setTemp(s.temp)
    setHours(s.hours)
  }

  const radius = 84
  const arcLen = Math.PI * radius
  const dashOffset = arcLen * (1 - result.index / 100)

  const isDefaultBedroom =
    matched?.label === RISK_SCENARIOS[0].label

  return (
    <section
      id="v2-simulator"
      className="border-b border-[#d5e2f0] bg-white py-16 lg:py-20"
    >
      <div className="v2-shell">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.48, ease: EASE }}
          className="flex flex-wrap items-end justify-between gap-6"
        >
          <div className="max-w-[600px]">
            <h2 className="text-[clamp(1.9rem,3.4vw,2.85rem)] leading-[1.06] font-bold text-[#15385e]">
              Score the pattern, not a single spike.
            </h2>
            <p className="mt-3 text-[16px] leading-[1.6] text-[#425a75]">
              A hot shower pushes humidity high for minutes. Mold needs hours. Move the sliders to watch the live 48-hour risk curve shift in real time.
            </p>
          </div>

          <button
            type="button"
            disabled={isDefaultBedroom}
            onClick={() => applyPreset(RISK_SCENARIOS[0].label)}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-[13px] font-medium text-[#364e68] whitespace-nowrap shrink-0 transition-colors hover:text-[#15385e] disabled:cursor-default disabled:opacity-40 disabled:hover:text-[#364e68]"
          >
            <RotateCcw className="size-3.5" strokeWidth={2} aria-hidden="true" />
            Reset to Bedroom
          </button>
        </motion.div>

        {/* Single unified instrument panel divided by crisp internal hairlines */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.52, ease: EASE }}
          className="mt-7 overflow-hidden rounded-[22px] border border-[#d5e2f0] bg-[#f7fbff]/55"
        >
          {/* Console top bar: preset switcher + compare toggle */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e3ecf7] bg-[#eaf2fc]/55 px-5 py-3.5 lg:px-9">
            <div
              role="tablist"
              aria-label="Room presets"
              className="flex flex-wrap items-center gap-1"
            >
              {RISK_SCENARIOS.map((s) => {
                const active = matched?.label === s.label
                return (
                  <button
                    key={s.label}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => applyPreset(s.label)}
                    className={`relative min-h-[38px] rounded-[8px] px-3.5 py-1.5 text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      active ? 'text-white' : 'text-[#425a75] hover:text-[#15385e]'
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
              className={`min-h-[36px] border-b-2 px-1 py-1 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                showCompare
                  ? 'border-[#1d4ed8] text-[#1d4ed8]'
                  : 'border-transparent text-[#425a75] hover:text-[#15385e]'
              }`}
            >
              {showCompare ? 'Comparing 65% switch' : 'Compare 65% switch'}
            </button>
          </div>

          {/* Open two-column split with single interior divider */}
          <div className="grid lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)]">
            {/* Left: tactile sliders + hairline comparison */}
            <div className="flex flex-col justify-between p-6 lg:border-r lg:border-[#e3ecf7] lg:p-8">
              <div className="space-y-6">
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <label htmlFor="v2-rh" className="text-[15px] font-medium text-[#15385e]">
                      Relative humidity
                    </label>
                    <span className="v2-tabular font-mono text-[19px] font-medium text-[#1d4ed8]">
                      {rh}% RH
                    </span>
                  </div>
                  <div className="relative mt-3.5">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-1/2 h-3.5 w-[1.5px] -translate-x-1/2 -translate-y-1/2 bg-[#15385e]/45"
                    />
                    <input
                      id="v2-rh"
                      type="range"
                      min={35}
                      max={95}
                      value={rh}
                      aria-valuetext={`${rh} percent relative humidity`}
                      style={pctStyle(rh, 35, 95)}
                      onChange={(e) => {
                        setPreset(null)
                        setRh(Number(e.target.value))
                      }}
                      className="v2-slider relative"
                    />
                  </div>
                  <div className="mt-2.5 flex justify-between text-[12px] text-[#425a75] v2-tabular">
                    <span>35% dry</span>
                    <span>65% switch point</span>
                    <span>95% saturated</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <label htmlFor="v2-temp" className="text-[15px] font-medium text-[#15385e]">
                      Room temperature
                    </label>
                    <span className="v2-tabular font-mono text-[19px] font-medium text-[#15385e]">
                      {temp}°C
                    </span>
                  </div>
                  <input
                    id="v2-temp"
                    type="range"
                    min={16}
                    max={38}
                    value={temp}
                    aria-valuetext={`${temp} degrees Celsius`}
                    style={pctStyle(temp, 16, 38)}
                    onChange={(e) => {
                      setPreset(null)
                      setTemp(Number(e.target.value))
                    }}
                    className="v2-slider mt-3.5"
                  />
                  <div className="mt-2.5 flex justify-between text-[12px] text-[#425a75] v2-tabular">
                    <span>16°C cool</span>
                    <span>26°C mild</span>
                    <span>38°C warm</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <label htmlFor="v2-hours" className="text-[15px] font-medium text-[#15385e]">
                      Duration held damp
                    </label>
                    <span className="v2-tabular font-mono text-[19px] font-medium text-[#15385e]">
                      {hours} {hours === 1 ? 'hr' : 'hrs'}
                    </span>
                  </div>
                  <input
                    id="v2-hours"
                    type="range"
                    min={1}
                    max={48}
                    value={hours}
                    aria-valuetext={`${hours} ${hours === 1 ? 'hour' : 'hours'} held damp`}
                    style={pctStyle(hours, 1, 48)}
                    onChange={(e) => {
                      setPreset(null)
                      setHours(Number(e.target.value))
                    }}
                    className="v2-slider mt-3.5"
                  />
                  <div className="mt-2.5 flex justify-between text-[12px] text-[#425a75] v2-tabular">
                    <span>1 hr spike</span>
                    <span>24 hrs</span>
                    <span>48 hrs sustained</span>
                  </div>
                </div>
              </div>

              <AnimatePresence initial={false}>
                {showCompare && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.22, ease: EASE }}
                    className="mt-7 border-t border-[#e3ecf7] pt-5"
                  >
                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <p className="text-[12px] font-medium text-[#425a75]">Basic 65% switch</p>
                        <p className="mt-1 text-[15.5px] font-medium text-[#15385e]">
                          {basicTrigger ? 'Turns ON immediately' : 'Stays OFF'}
                        </p>
                        <p className="mt-0.5 text-[12.5px] text-[#425a75]">
                          Ignores duration &amp; warmth
                        </p>
                      </div>
                      <div className="border-l border-[#e3ecf7] pl-6">
                        <p className="text-[12px] font-medium text-[#1d4ed8]">MoldGuard logic</p>
                        <p className="mt-1 text-[15.5px] font-medium text-[#15385e]">
                          {result.dehumidifier}
                        </p>
                        <p className="mt-0.5 text-[12.5px] text-[#425a75]">
                          Weights RH, temp &amp; hours
                        </p>
                      </div>
                    </div>
                    <p className="mt-4 text-[12.5px] font-medium text-[#15385e]">
                      {basicTrigger && result.band !== 'Act'
                        ? 'Difference: avoids reacting early to a brief spike before risk settles high.'
                        : result.band === 'Act'
                          ? 'Difference: confirms sustained risk before running automatic drying.'
                          : 'Difference: both stay off while room conditions remain outside the damp window.'}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right: Gauge + Live 48h Curve + dew-point readout */}
            <div className="flex flex-col justify-between border-t border-[#e3ecf7] p-6 lg:border-t-0 lg:p-8">
              <div className="flex items-center justify-between gap-4">
                <span className="text-[13px] font-medium text-[#425a75]">
                  {matched ? `${matched.room} · Sample preset` : 'Custom room · Simulation'}
                </span>
                <span
                  className="inline-flex items-center gap-1.5 text-[14px] font-medium"
                  style={{ color: accentColor }}
                >
                  <BandIcon className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  {meta.label}
                </span>
              </div>

              {/* Animated SVG Arc Gauge */}
              <div className="mt-2 flex justify-center">
                <svg
                  viewBox="0 0 220 124"
                  className="w-full max-w-[236px] overflow-visible"
                  role="img"
                  aria-label={`Mold Risk Index ${result.index} out of 100, ${result.band}`}
                >
                  <path
                    d="M 26 110 A 84 84 0 0 1 194 110"
                    fill="none"
                    stroke="#e3ecf7"
                    strokeWidth="13"
                    strokeLinecap="round"
                  />
                  <motion.path
                    d="M 26 110 A 84 84 0 0 1 194 110"
                    fill="none"
                    stroke={accentColor}
                    strokeWidth="13"
                    strokeLinecap="round"
                    strokeDasharray={arcLen}
                    initial={false}
                    animate={{ strokeDashoffset: dashOffset, stroke: accentColor }}
                    transition={{ duration: 0.45, ease: EASE }}
                  />
                  <text
                    x="110"
                    y="89"
                    textAnchor="middle"
                    className="v2-tabular"
                    fill="#15385e"
                    fontFamily="var(--font-mono)"
                    fontSize="44"
                    fontWeight="600"
                  >
                    {result.index}
                  </text>
                  <text
                    x="110"
                    y="112"
                    textAnchor="middle"
                    fill="#425a75"
                    fontFamily="var(--font-sans)"
                    fontSize="12"
                    fontWeight="500"
                  >
                    Risk index · out of 100
                  </text>
                </svg>
              </div>

              {/* Live 48-hour Exposure Curve */}
              <div className="mt-5 border-t border-[#e3ecf7] pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#425a75]">
                  <span className="font-medium text-[#15385e]">48-hour risk trajectory</span>
                  {showCompare && (
                    <span className="inline-flex items-center gap-3 text-[11.5px]">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="inline-block h-[2px] w-3 rounded-full"
                          style={{ backgroundColor: accentColor }}
                        />
                        MoldGuard
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="inline-block h-0 w-3 border-t-[1.5px] border-dashed border-[#425a75]"
                        />
                        65% switch
                      </span>
                    </span>
                  )}
                </div>

                <svg
                  viewBox={`0 0 ${chart.w} ${chart.h}`}
                  className="mt-2 aspect-[360/114] w-full overflow-visible"
                  role="img"
                  aria-label={`48-hour risk trajectory at ${rh}% humidity and ${temp}°C. At ${hours} hours the index is ${result.index} out of 100 (${result.band}).`}
                >
                  {/* Soft semantic risk-zone bands behind curve */}
                  <rect
                    x={chart.padX}
                    y={12}
                    width={chart.usableW}
                    height={Math.max(0, chart.actY - 12)}
                    fill="#bf2d2a"
                    fillOpacity="0.045"
                  />
                  <rect
                    x={chart.padX}
                    y={chart.actY}
                    width={chart.usableW}
                    height={Math.max(0, chart.watchY - chart.actY)}
                    fill="#9c6200"
                    fillOpacity="0.04"
                  />
                  <line
                    x1={chart.padX}
                    y1={chart.actY}
                    x2={chart.w - chart.padX}
                    y2={chart.actY}
                    stroke="#bf2d2a"
                    strokeOpacity="0.32"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={chart.w - chart.padX}
                    y={chart.actY - 4}
                    textAnchor="end"
                    fill="#bf2d2a"
                    fontSize="10.5"
                    fontFamily="var(--font-mono)"
                  >
                    Act 75
                  </text>

                  <line
                    x1={chart.padX}
                    y1={chart.watchY}
                    x2={chart.w - chart.padX}
                    y2={chart.watchY}
                    stroke="#9c6200"
                    strokeOpacity="0.3"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={chart.w - chart.padX}
                    y={chart.watchY - 4}
                    textAnchor="end"
                    fill="#9c6200"
                    fontSize="10.5"
                    fontFamily="var(--font-mono)"
                  >
                    Watch 50
                  </text>

                  {showCompare && (
                    <motion.line
                      initial={false}
                      animate={{ y1: chart.basicY, y2: chart.basicY }}
                      transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                      x1={chart.padX}
                      x2={chart.w - chart.padX}
                      stroke="#425a75"
                      strokeOpacity="0.65"
                      strokeWidth="1.5"
                      strokeDasharray="5 4"
                    />
                  )}

                  <path d={chart.areaPath} fill={accentColor} fillOpacity="0.09" />
                  <path
                    d={chart.linePath}
                    fill="none"
                    stroke={accentColor}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <motion.line
                    initial={false}
                    animate={{ x1: chart.markerX, x2: chart.markerX }}
                    transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                    y1="10"
                    y2={chart.h - 12}
                    stroke="#15385e"
                    strokeOpacity="0.28"
                    strokeDasharray="3 3"
                  />
                  <motion.circle
                    initial={false}
                    animate={{ cx: chart.markerX, cy: chart.markerY, fill: accentColor }}
                    transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                    r="6"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                  />
                </svg>
                <div className="flex justify-between text-[11.5px] text-[#425a75] v2-tabular">
                  <span>1h</span>
                  <span>12h</span>
                  <span>24h</span>
                  <span>36h</span>
                  <span>48h</span>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-6 border-t border-[#e3ecf7] pt-5 text-[13.5px]">
                <div>
                  <p className="text-[12px] text-[#425a75]">Dew-point margin</p>
                  <p
                    className="mt-0.5 v2-tabular font-mono text-[18px] font-medium"
                    style={{ color: belowDew ? '#bf2d2a' : '#15385e' }}
                  >
                    {result.dewMargin > 0 ? `+${result.dewMargin}` : result.dewMargin}°C
                  </p>
                  {belowDew && (
                    <p className="mt-0.5 text-[11.5px] font-medium text-[#bf2d2a]">
                      Below dew point — condensation risk
                    </p>
                  )}
                </div>
                <div className="border-l border-[#e3ecf7] pl-6">
                  <p className="text-[12px] text-[#425a75]">Dehumidifier</p>
                  <p className="mt-0.5 text-[16.5px] font-medium text-[#15385e]">
                    {result.dehumidifier}
                  </p>
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.p
                  key={`${result.band}-${result.dehumidifier}-${hours <= 4 ? 's' : 'l'}`}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: EASE }}
                  className="mt-5 border-t border-[#e3ecf7] pt-4 text-[14px] leading-[1.6] text-[#364e68]"
                >
                  {result.note}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
