import type { PartId } from '../components/parts'

export type V2PartMeta = {
  name: string
  what: string
  role: string
}

/**
 * Truthful, defense-ready metadata for the 12 labeled assembly groups in /v2.
 * Kept isolated under src/v2/ so the original site (/) and src/components/parts.ts
 * stay untouched. Avoids unverified BOM specifics (relay channel count, exact
 * controller revision, audio IC, or uncalibrated acoustic claims).
 */
export const V2_PARTS_META: Record<PartId, V2PartMeta> = {
  sensor: {
    name: 'Room & tank sensors',
    what: 'Monitors ambient humidity and temperature (tank fill-level alert is a documented hardware feature).',
    role: 'Feeds the core inputs to the Mold Risk Index; fill-level monitoring warns you before the 1 L tank fills.',
  },
  controller: {
    name: 'Controller board',
    what: 'Runs the Mold Risk Index logic locally on the unit and updates the companion app while online.',
    role: 'Final controller revision is confirmed in the product documentation.',
  },
  relay: {
    name: 'Relay switching module',
    what: 'Switches power to the built-in thermoelectric cooling stack when the risk pattern stays high.',
    role: 'Turns the cooling stack back off once room conditions return to range.',
  },
  peltier: {
    name: 'Thermoelectric cooling stack',
    what: 'Peltier cooling assembly sandwiched between the heat exchangers.',
    role: 'Condenses excess moisture from enclosed room air into the removable 1 L tank.',
  },
  heatsink: {
    name: 'Extruded aluminum heatsink',
    what: 'Aluminum fins bonded to the thermoelectric cooling stack.',
    role: 'Transfers heat away from the stack so condensation stays consistent during drying.',
  },
  fan: {
    name: 'Axial circulation fan',
    what: 'Draws enclosed room air across the cooling stack and out the rear exhaust.',
    role: 'Circulates room air across the fins rather than sampling only stagnant air at the intake.',
  },
  display: {
    name: 'Front status display',
    what: 'Compact character display mounted on the front panel.',
    role: 'Shows local room status and risk band directly on the unit without opening the app.',
  },
  buzzer: {
    name: 'Local alert buzzer',
    what: 'Small piezo buzzer mounted inside the housing.',
    role: 'Provides an audible on-device alert when risk rises or the water tank needs emptying.',
  },
  audio: {
    name: 'Audio driver module',
    what: 'Modeled audio output stage present in the source 3D assembly.',
    role: 'Final audio hardware is confirmed during hardware sign-off.',
  },
  usb: {
    name: 'USB service port',
    what: 'Service connector modeled on the controller assembly.',
    role: 'Provides bench flashing and diagnostic access during testing and maintenance.',
  },
  misc: {
    name: 'Mounting & internal structure',
    what: 'Brackets, standoffs, and fasteners modeled inside the housing.',
    role: 'Seats the electronics, airflow ducting, and cooling stack securely.',
  },
  enclosure: {
    name: 'Enclosure panels',
    what: 'Front and rear housing panels with intake and exhaust vents plus mounting points.',
    role: 'Holds the unit together for tabletop or wall-mounted placement in one small enclosed room.',
  },
}
