import { RISK_SCENARIOS, type Band } from '../content'

export type DehumidifierState = 'Standby' | 'Monitoring' | 'Active drying'

export type RiskSimulation = {
  index: number
  band: Band
  dewPointC: number
  dewMargin: number
  dehumidifier: DehumidifierState
  basicSwitchOn: boolean
  falseTriggerPrevented: boolean
  estTankDays: string
  note: string
}

export type CurvePoint = {
  hr: number
  sc: number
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
  rh: number
  temp: number
  hours: number
  canonical?: boolean
  caption: string
}

export const SHOWER_SPIKE_PRESET: LabPreset = {
  id: 'shower-spike',
  label: 'Shower spike',
  rh: 82,
  temp: 29,
  hours: 1,
  caption: 'Brief steam after a hot shower — high humidity, short exposure.',
}

export const LAB_PRESETS: LabPreset[] = [
  ...RISK_SCENARIOS.map((s) => ({
    id: s.label.toLowerCase(),
    label: s.label,
    rh: s.rh,
    temp: s.temp,
    hours: s.hours,
    canonical: true,
    caption: s.note,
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

/** Time-weighted Mold Risk Index (6–99) combining RH, temperature window, and damp duration. */
export function scoreAt(rh: number, temp: number, hours: number): number {
  const safeHours = Math.max(0.5, hours)
  const rhScore = Math.max(0, (rh - 38) * 1.15)
  const tempFactor = temp >= 20 && temp <= 32 ? 1.05 : temp < 16 ? 0.65 : 0.85
  const durationBoost = Math.min(34, Math.pow(safeHours, 0.72) * 2.4)
  return Math.round(Math.min(99, Math.max(6, rhScore * tempFactor + durationBoost + 11)))
}

/** Band classification matching MoldGuard's canonical Safe / Watch / Act vocabulary. */
export function bandForScore(index: number): Band {
  if (index >= 75) return 'Act'
  if (index >= 50) return 'Watch'
  return 'Safe'
}

/** Estimate days before the 1-litre removable reservoir needs emptying under active drying. */
export function estimateTankRuntime(rh: number, temp: number, band: Band): string {
  if (band !== 'Act') return 'Standby'
  const moistureLoad = Math.max(0.25, ((rh - 55) / 40) * (0.7 + Math.max(0, temp - 16) / 28))
  const litersPerDay = Math.min(0.45, Math.max(0.14, moistureLoad * 0.34))
  const days = 1 / litersPerDay
  if (days < 2.6) return '~2–3 days / 1 L'
  if (days < 4.5) return '~3–4 days / 1 L'
  return '~5–7 days / 1 L'
}

/** Full risk simulation, preserving exact canonical readings for RISK_SCENARIOS presets. */
export function simulateRoomRisk(
  rh: number,
  temp: number,
  hours: number,
  presetLabel?: string | null,
): RiskSimulation {
  const matched = presetLabel
    ? RISK_SCENARIOS.find(
        (s) => s.label === presetLabel && s.rh === rh && s.temp === temp && s.hours === hours,
      )
    : undefined

  const dewPointC = calcDewPoint(temp, rh)
  const basicSwitchOn = rh >= 65

  if (matched) {
    const band = matched.band as Band
    const dehumidifier: DehumidifierState =
      band === 'Act' ? 'Active drying' : band === 'Watch' ? 'Monitoring' : 'Standby'
    return {
      index: matched.index,
      band,
      dewPointC,
      dewMargin: matched.dew,
      dehumidifier,
      basicSwitchOn,
      falseTriggerPrevented: basicSwitchOn && band !== 'Act',
      estTankDays: estimateTankRuntime(rh, temp, band),
      note: matched.note,
    }
  }

  const index = scoreAt(rh, temp, hours)
  const band = bandForScore(index)
  const dewMargin = Number((temp - dewPointC - 4.2).toFixed(1))
  const dehumidifier: DehumidifierState =
    band === 'Act' ? 'Active drying' : band === 'Watch' ? 'Monitoring' : 'Standby'

  const note =
    band === 'Act'
      ? 'Sustained damp crossed the action threshold. The thermoelectric stack runs automatically until conditions settle back into range.'
      : band === 'Watch'
        ? hours <= 4
          ? 'Humidity is high, but exposure has been brief. Time-weighted scoring prevents reacting to a short shower spike.'
          : 'Elevated dampness is lingering. If this trend holds, MoldGuard activates automatic dehumidification.'
        : 'Conditions sit outside the sustained mold window. Quiet monitoring continues with the stack at rest.'

  return {
    index,
    band,
    dewPointC,
    dewMargin,
    dehumidifier,
    basicSwitchOn,
    falseTriggerPrevented: basicSwitchOn && band !== 'Act',
    estTankDays: estimateTankRuntime(rh, temp, band),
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
    title: 'Strong fit for one MoldGuard',
    body: 'Small enclosed rooms where damp lingers are exactly what MoldGuard watches and dries automatically.',
  }
}
