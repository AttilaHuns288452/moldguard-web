import type { V2ViewerMode } from './V2DeviceScene'

/** Shared zoom limits for pinch, wheel, and +/- buttons across Hero and Hardware Explorer. */
export const ZOOM_MIN = 0.75
export const ZOOM_MAX = 2.4

export function clampZoom(v: number): number {
  return Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, v))
}

export function mm(meters: number): number {
  return Math.round(meters * 1000)
}

export const MODE_OPTIONS: { id: V2ViewerMode; label: string }[] = [
  { id: 'tour', label: 'Assembled' },
  { id: 'cutaway', label: 'Cutaway' },
  { id: 'explode', label: 'Exploded' },
]
