import { RISK_SCENARIOS, type Band } from '../content'

export type DehumidifierState = 'Standby' | 'Monitoring' | 'Active drying'
export type TankStatus = 'Standby' | 'Monitoring' | 'Active collection'

export type RiskSimulation = {
  index: number
  band: Band
  dewPointC: number
  dewSpreadC: number
  dehumidifier: DehumidifierState
  tankStatus: TankStatus
  basicSwitchOn: boolean
  falseTriggerPrevented: boolean
  note: string
}

export type CurvePoint = {
  hr: number
  sc: number
}

export type TrendDaySample = {
  day: number
  rh: number
  hours: number
  risk: number
  band: Band
}

export type RoomType = 'bathroom' | 'closet' | 'bedroom' | 'basement' | 'open-plan'
export type RoomSize = 'small' | 'large'
export type VisibleMold = 'no' | 'unsure' | 'yes'

export type RoomFitVerdict = {
  key: 'fit' | 'outside' | 'remediate'
  color: string
  title: string
  body: string
}

export type LabPreset = {
  id: string
  label: string
  roomName: string
  rh: number
  temp: number
  hours: number
  caption: string
}

const PRESET_CAPTIONS: Record<string, string> = {
  Bedroom:
    'Conditions sit safely below the sustained damp range. The cooling stack stays in standby while sensing continues.',
  Closet:
    'Warm, damp air held for 26 hours keeps the risk pattern in Act. MoldGuard runs the built-in dehumidifier automatically.',
  Bathroom:
    'Moisture is elevated after bathing, but exposure has not stayed high long enough to require active drying yet.',
  Basement:
    'Prolonged high humidity brings room air close to its dew point, where cool walls and tile can condense water. Automatic drying is active.',
}

export const SHOWER_SPIKE_PRESET: LabPreset = {
  id: 'shower-spike',
  label: 'Shower spike',
  roomName: 'Bathroom',
  rh: 82,
  temp: 29,
  hours: 1,
  caption: 'Brief steam after a hot shower: high humidity, short exposure.',
}

export const LAB_PRESETS: LabPreset[] = [
  ...RISK_SCENARIOS.map((s) => ({
    id: s.label.toLowerCase(),
    label: s.label,
    roomName: s.room,
    rh: s.rh,
    temp: s.temp,
    hours: s.hours,
    caption: PRESET_CAPTIONS[s.label] ?? s.note,
  })),
  SHOWER_SPIKE_PRESET,
]

/** Magnus-Tetens approximation for indoor air dew point (°C). */
export function calcDewPoint(tempC: number, rh: number): number {
  const clampedRh = Math.min(100, Math.max(1, rh))
  const a = 17.625
  const b = 243.04
  const alpha = Math.log(clampedRh / 100) + (a * tempC) / (b + tempC)
  return Number(((b * alpha) / (a - alpha)).toFixed(1))
}

/** Air-to-dew-point spread (T - Td, °C). Strictly decreases as relative humidity rises. */
export function calcDewSpread(tempC: number, rh: number): number {
  return Number((tempC - calcDewPoint(tempC, rh)).toFixed(1))
}

/**
 * Smooth, strictly monotonic illustrative Mold Risk Index (8-99).
 * Uses one continuous model for all presets and custom slider values with zero
 * override discontinuities and no step cliffs across temperature.
 * Final device activation thresholds are calibrated during hardware testing.
 */
export function scoreAt(rh: number, temp: number, hours: number): number {
  const baseRh =
    rh <= 55
      ? 14 + Math.max(0, rh - 35) * 1.12
      : 36.4 + (rh - 55) * 0.38
  const safeHours = Math.max(0.5, hours)
  const excess = Math.max(0, rh - 52)
  const damp = Math.pow(excess / 43, 1.05)
  const tempSuit =
    temp <= 28
      ? 0.78 + 0.22 * Math.exp(-Math.pow((28 - temp) / 9.5, 2))
      : 0.88 + 0.12 * Math.exp(-Math.pow((temp - 28) / 8.0, 2))
  const timeFactor = 0.18 + 0.82 * (1 - Math.exp(-safeHours / 12))
  return Math.round(Math.min(99, Math.max(8, baseRh + damp * 62 * tempSuit * timeFactor)))
}

/** Qualitative band classification for the illustrative simulator. */
export function bandForScore(index: number): Band {
  if (index >= 75) return 'Act'
  if (index >= 50) return 'Watch'
  return 'Safe'
}

/** Unified room risk simulation for every preset and custom slider value. */
export function simulateRoomRisk(
  rh: number,
  temp: number,
  hours: number,
  presetLabel?: string | null,
): RiskSimulation {
  const dewPointC = calcDewPoint(temp, rh)
  const dewSpreadC = calcDewSpread(temp, rh)
  const basicSwitchOn = rh >= 65
  const index = scoreAt(rh, temp, hours)
  const band = bandForScore(index)
  const dehumidifier: DehumidifierState =
    band === 'Act' ? 'Active drying' : band === 'Watch' ? 'Monitoring' : 'Standby'
  const tankStatus: TankStatus =
    band === 'Act' ? 'Active collection' : band === 'Watch' ? 'Monitoring' : 'Standby'

  const matchedPreset = presetLabel
    ? LAB_PRESETS.find(
        (p) => p.label === presetLabel && p.rh === rh && p.temp === temp && p.hours === hours,
      )
    : undefined

  const note =
    matchedPreset?.caption ??
    (band === 'Act'
      ? 'Sustained dampness keeps the risk pattern in Act. The built-in dehumidifier runs automatically until conditions return to range.'
      : band === 'Watch'
        ? hours <= 4
          ? 'Humidity is high, but exposure has been brief. Time-weighted scoring holds the unit in monitoring instead of starting on a short spike.'
          : 'Elevated dampness is lingering. If this trend holds, MoldGuard switches into active drying automatically.'
        : 'Conditions sit safely below the sustained damp range. The cooling stack stays in standby while sensing continues.')

  return {
    index,
    band,
    dewPointC,
    dewSpreadC,
    dehumidifier,
    tankStatus,
    basicSwitchOn,
    falseTriggerPrevented: basicSwitchOn && band !== 'Act',
    note,
  }
}

/** Generate 48-hour risk progression curve for a given RH and temperature. */
export function build48HourCurve(rh: number, temp: number): CurvePoint[] {
  return Array.from({ length: 25 }, (_, i) => {
    const hr = Math.max(1, i * 2)
    return { hr, sc: scoreAt(rh, temp, hr) }
  })
}

const TREND_SEED: { day: number; rh: number; hours: number }[] = [
  { day: 1, rh: 52, hours: 2 },
  { day: 4, rh: 55, hours: 3 },
  { day: 8, rh: 58, hours: 4 },
  { day: 12, rh: 69, hours: 10 },
  { day: 16, rh: 78, hours: 24 },
  { day: 19, rh: 70, hours: 12 },
  { day: 23, rh: 60, hours: 5 },
  { day: 27, rh: 56, hours: 3 },
  { day: 30, rh: 54, hours: 2 },
]

/** 30-day illustrative Bedroom trend calculated directly through scoreAt(rh, 27, hours). */
export const TREND_DAYS_SAMPLE: TrendDaySample[] = TREND_SEED.map((d) => {
  const risk = scoreAt(d.rh, 27, d.hours)
  return {
    day: d.day,
    rh: d.rh,
    hours: d.hours,
    risk,
    band: bandForScore(risk),
  }
})

/** Honest scope evaluator for the Quick Room Fit Check. */
export function evaluateRoomFit(
  roomType: RoomType,
  roomSize: RoomSize,
  visibleMold: VisibleMold,
): RoomFitVerdict {
  if (visibleMold === 'yes') {
    return {
      key: 'remediate',
      color: '#bf2d2a',
      title: 'Remediate existing mold first',
      body: 'MoldGuard monitors conditions and dries enclosed air; it is not a diagnostic tool or mold removal service.',
    }
  }
  if (roomType === 'open-plan' || roomSize === 'large') {
    return {
      key: 'outside',
      color: '#9c6200',
      title: 'Outside single-unit coverage',
      body: 'One MoldGuard covers one small enclosed room. Larger or open-plan spaces need higher-capacity equipment.',
    }
  }
  return {
    key: 'fit',
    color: '#177069',
    title: 'Fits single-room scope',
    body: 'Small enclosed rooms where damp lingers are the exact scope MoldGuard monitors and dries automatically. Share feedback to confirm your setup.',
  }
}
