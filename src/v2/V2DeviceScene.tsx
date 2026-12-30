import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import HtmlOverlay from '../components/HtmlOverlay'
import { PARTS, PART_NO, type PartId } from '../components/parts'
import { V2_PARTS_META } from './v2Parts'
import type { Band } from '../content'
import { prefersReducedMotion } from '../lib/motion'

const extendLoader = (loader: { setMeshoptDecoder?: (d: unknown) => void }) => {
  loader.setMeshoptDecoder?.(MeshoptDecoder)
}

export type V2ViewerMode = 'tour' | 'cutaway' | 'explode'
export type V2CameraPreset = 'hero' | 'front' | 'top'
export type V2Finish = 'arctic' | 'slate' | 'glacier'
export type V2Backdrop = 'studio' | 'daylight'

export type V2OrbitNudge = {
  id: number
  dYaw: number
  dPitch: number
}

export type V2StoryPose = {
  yaw: number
  pitch: number
  keepContext?: boolean
}

const PRESET_ANGLES: Record<V2CameraPreset, { yaw: number; pitch: number; spinAmp: number }> = {
  hero: { yaw: -0.62, pitch: 0.16, spinAmp: 0.22 },
  front: { yaw: -0.06, pitch: 0.06, spinAmp: 0.08 },
  top: { yaw: -0.44, pitch: 0.5, spinAmp: 0.1 },
}

const FINISH_PALETTE: Record<
  V2Finish,
  { shell: string; metalness: number; roughness: number; edgeDark: string; edgeLight: string }
> = {
  arctic: {
    shell: '#cdd8e6',
    metalness: 0.06,
    roughness: 0.48,
    edgeDark: '#7ea6d6',
    edgeLight: '#516d8e',
  },
  slate: {
    shell: '#2d3f56',
    metalness: 0.24,
    roughness: 0.4,
    edgeDark: '#93c5fd',
    edgeLight: '#152942',
  },
  glacier: {
    shell: '#9ec4ea',
    metalness: 0.09,
    roughness: 0.36,
    edgeDark: '#dbeafe',
    edgeLight: '#4973a1',
  },
}

const PART_NODE_MATCHERS: Partial<Record<PartId, RegExp>> = {
  sensor: /dht11|vl53l0x|sht41|sensor/i,
  controller: /esp32/i,
  relay: /relay_module/i,
  peltier: /peltier_thermoelectric_cooler/i,
  heatsink: /aluminium_extruded_heatsink/i,
  fan: /generic_80mm_computer_fan/i,
  display: /display/i,
  buzzer: /buzzer/i,
  audio: /adafruit_tpa2016d2/i,
  usb: /usb_micro_port/i,
  enclosure: /^mesh_\d+_root_layer0_/i,
}

const HIGHLIGHT = new THREE.Color('#60a5fa')
const EXPLODE_WORLD = 0.048

const LCD_BAND_COLORS: Record<Band, { albedo: string; emissive: string; intensity: number }> = {
  Safe: { albedo: '#1f7d64', emissive: '#1aa37e', intensity: 0.6 },
  Watch: { albedo: '#8c5a12', emissive: '#d97706', intensity: 0.68 },
  Act: { albedo: '#8c2224', emissive: '#dc2626', intensity: 0.78 },
}

// Pre-allocated scratch helpers (zero per-frame GC)
const _goal = new THREE.Vector3()
const _dir = new THREE.Vector3()
const _liveBox = new THREE.Box3()
const _scratchBox = new THREE.Box3()
const _liveCtr = new THREE.Vector3()
const _liveSize = new THREE.Vector3()
const _worldTmp = new THREE.Vector3()
const _partBox = new THREE.Box3()
const _lcdColor = new THREE.Color()

/** Deterministic tileable micro-grain texture for tactile bead-blasted polymer & anodized finishes. */
function makeMicroMatteTexture(): THREE.CanvasTexture {
  const s = 128
  const c = document.createElement('canvas')
  c.width = c.height = s
  const g = c.getContext('2d')!
  const img = g.createImageData(s, s)
  let seed = 1337
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647
    const v = 118 + (seed % 28)
    img.data[i] = v
    img.data[i + 1] = v
    img.data[i + 2] = v
    img.data[i + 3] = 255
  }
  g.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(6, 6)
  return tex
}

function matsOf(mesh: THREE.Mesh): THREE.MeshStandardMaterial[] {
  const m = mesh.material
  return (Array.isArray(m) ? m : [m]).filter(Boolean) as THREE.MeshStandardMaterial[]
}

/** Multi-stop contact shadow texture built procedurally on an offscreen 2D canvas. */
function makeShadowTexture(daylight: boolean): THREE.CanvasTexture {
  const s = 256
  const c = document.createElement('canvas')
  c.width = c.height = s
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(s / 2, s / 2, s * 0.05, s / 2, s / 2, s * 0.5)
  if (daylight) {
    grad.addColorStop(0, 'rgba(17, 20, 25, 0.34)')
    grad.addColorStop(0.38, 'rgba(17, 20, 25, 0.16)')
    grad.addColorStop(0.72, 'rgba(17, 20, 25, 0.04)')
    grad.addColorStop(1, 'rgba(17, 20, 25, 0)')
  } else {
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.88)')
    grad.addColorStop(0.36, 'rgba(4, 6, 10, 0.52)')
    grad.addColorStop(0.72, 'rgba(8, 10, 14, 0.14)')
    grad.addColorStop(1, 'rgba(8, 10, 14, 0)')
  }
  g.fillStyle = grad
  g.fillRect(0, 0, s, s)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Minimal architectural measurement hairline reticle (replaces clunky cylinder slab). */
function makeReticleTexture(daylight: boolean): THREE.CanvasTexture {
  const s = 512
  const c = document.createElement('canvas')
  c.width = c.height = s
  const g = c.getContext('2d')!
  const cx = s / 2
  const cy = s / 2

  const glow = g.createRadialGradient(cx, cy, s * 0.04, cx, cy, s * 0.48)
  if (daylight) {
    glow.addColorStop(0, 'rgba(17, 20, 25, 0.04)')
    glow.addColorStop(0.55, 'rgba(17, 20, 25, 0.015)')
    glow.addColorStop(1, 'rgba(17, 20, 25, 0)')
  } else {
    glow.addColorStop(0, 'rgba(244, 243, 239, 0.08)')
    glow.addColorStop(0.5, 'rgba(244, 243, 239, 0.02)')
    glow.addColorStop(1, 'rgba(244, 243, 239, 0)')
  }
  g.fillStyle = glow
  g.beginPath()
  g.arc(cx, cy, s * 0.48, 0, Math.PI * 2)
  g.fill()

  const lineHi = daylight ? 'rgba(17, 20, 25, 0.26)' : 'rgba(244, 243, 239, 0.3)'
  const lineLo = daylight ? 'rgba(17, 20, 25, 0.15)' : 'rgba(244, 243, 239, 0.17)'
  const tickCol = daylight ? 'rgba(17, 20, 25, 0.34)' : 'rgba(244, 243, 239, 0.36)'

  g.strokeStyle = lineHi
  g.lineWidth = 1.25
  g.beginPath()
  g.arc(cx, cy, s * 0.44, 0, Math.PI * 2)
  g.stroke()

  g.strokeStyle = lineLo
  g.lineWidth = 1
  g.beginPath()
  g.arc(cx, cy, s * 0.34, 0, Math.PI * 2)
  g.stroke()

  // Cardinal hairline cross-ticks
  g.strokeStyle = tickCol
  for (let i = 0; i < 64; i++) {
    const ang = (i / 64) * Math.PI * 2
    const cardinal = i % 16 === 0
    const major = i % 8 === 0
    const r0 = s * (cardinal ? 0.395 : major ? 0.415 : 0.428)
    const r1 = s * 0.448
    g.lineWidth = cardinal ? 1.8 : major ? 1.3 : 0.85
    g.beginPath()
    g.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0)
    g.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1)
    g.stroke()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Procedural studio RoomEnvironment IBL tuned per backdrop for metals, fins, and LCD glass. */
function StudioEnvironment({ backdrop }: { backdrop: V2Backdrop }) {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    pmrem.compileEquirectangularShader()
    const env = new RoomEnvironment()
    const rt = pmrem.fromScene(env, 0.04)
    env.dispose()
    const prevEnv = scene.environment
    const prevIntensity = scene.environmentIntensity
    scene.environment = rt.texture
    scene.environmentIntensity = backdrop === 'daylight' ? 0.6 : 0.48
    return () => {
      scene.environment = prevEnv
      scene.environmentIntensity = prevIntensity
      rt.dispose()
      pmrem.dispose()
    }
  }, [gl, scene, backdrop])
  return null
}

/** Subtle animated airflow & condensation paths through the fans, heatsinks, and tank. */
function AirflowOverlay({
  active,
  backdrop,
  fanCenter,
  tankCenter,
}: {
  active: boolean
  backdrop: V2Backdrop
  fanCenter: THREE.Vector3 | null
  tankCenter: THREE.Vector3 | null
}) {
  const airDotRefs = useRef<(THREE.Mesh | null)[]>([])
  const dropDotRefs = useRef<(THREE.Mesh | null)[]>([])
  const reduced = useMemo(() => prefersReducedMotion(), [])

  const paths = useMemo(() => {
    if (!fanCenter || !tankCenter) return null
    const fy = fanCenter.y
    const fz = fanCenter.z
    const fx = fanCenter.x

    // Two cool air intake -> heatsink streams tucked snugly into the twin fan/heatsink bays
    const airCurves = [-0.036, 0.036].map(
      (zOff) =>
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(fx - 0.052, fy + 0.012, fz + zOff),
          new THREE.Vector3(fx - 0.012, fy + 0.005, fz + zOff),
          new THREE.Vector3(fx + 0.026, fy - 0.002, fz + zOff),
          new THREE.Vector3(fx + 0.064, fy + 0.008, fz + zOff * 0.78),
        ]),
    )

    // Two condensate droplet paths from heatsink bottoms down the funnels into the 1L tank
    const dropCurves = [-0.028, 0.028].map(
      (zOff) =>
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(fx + 0.006, fy - 0.026, fz + zOff),
          new THREE.Vector3((fx + tankCenter.x) * 0.52, (fy + tankCenter.y) * 0.5, fz + zOff * 0.52),
          new THREE.Vector3(tankCenter.x, tankCenter.y + 0.02, tankCenter.z + zOff * 0.28),
        ]),
    )

    return {
      airCurves,
      dropCurves,
      airGeos: airCurves.map((c) => new THREE.TubeGeometry(c, 28, 0.0014, 8, false)),
      dropGeos: dropCurves.map((c) => new THREE.TubeGeometry(c, 20, 0.0011, 8, false)),
    }
  }, [fanCenter, tankCenter])

  useEffect(() => {
    return () => {
      if (!paths) return
      paths.airGeos.forEach((g) => g.dispose())
      paths.dropGeos.forEach((g) => g.dispose())
    }
  }, [paths])

  useFrame(({ clock }) => {
    if (!active || !paths) return
    const t = reduced ? 0.35 : clock.getElapsedTime()

    paths.airCurves.forEach((curve, ci) => {
      for (let i = 0; i < 3; i++) {
        const mesh = airDotRefs.current[ci * 3 + i]
        if (!mesh) continue
        const u = (t * 0.52 + i / 3 + ci * 0.16) % 1
        curve.getPointAt(u, mesh.position)
      }
    })

    paths.dropCurves.forEach((curve, ci) => {
      for (let i = 0; i < 2; i++) {
        const mesh = dropDotRefs.current[ci * 2 + i]
        if (!mesh) continue
        const u = (t * 0.38 + i * 0.5 + ci * 0.22) % 1
        curve.getPointAt(u, mesh.position)
      }
    })
  })

  if (!active || !paths) return null

  const airColor = backdrop === 'daylight' ? '#1d4ed8' : '#60a5fa'
  const dropColor = backdrop === 'daylight' ? '#0e7490' : '#67e8f9'

  return (
    <group>
      {paths.airGeos.map((geo, i) => (
        <mesh key={`air-tube-${i}`} geometry={geo}>
          <meshBasicMaterial color={airColor} transparent opacity={0.42} depthWrite={false} />
        </mesh>
      ))}
      {paths.dropGeos.map((geo, i) => (
        <mesh key={`drop-tube-${i}`} geometry={geo}>
          <meshBasicMaterial color={dropColor} transparent opacity={0.44} depthWrite={false} />
        </mesh>
      ))}
      {[0, 1, 2, 3, 4, 5].map((idx) => (
        <mesh
          key={`air-dot-${idx}`}
          ref={(el) => {
            airDotRefs.current[idx] = el
          }}
        >
          <sphereGeometry args={[0.0042, 12, 12]} />
          <meshBasicMaterial color={airColor} />
        </mesh>
      ))}
      {[0, 1, 2, 3].map((idx) => (
        <mesh
          key={`drop-dot-${idx}`}
          ref={(el) => {
            dropDotRefs.current[idx] = el
          }}
        >
          <sphereGeometry args={[0.0038, 12, 12]} />
          <meshBasicMaterial color={dropColor} />
        </mesh>
      ))}
    </group>
  )
}

type Props = {
  active: PartId | null
  onSelect: (id: PartId | null) => void
  mode: V2ViewerMode
  cameraPreset: V2CameraPreset
  finish: V2Finish
  backdrop: V2Backdrop
  showFlow: boolean
  autoSpin: boolean
  resetKey: number
  orbitNudge?: V2OrbitNudge | null
  storyPose?: V2StoryPose | null
  onDoubleClickReset?: () => void
  onLoaded: () => void
  onHoverHotspot: () => void
  zoom: number
  explodeAmount?: number
  riskBand?: Band
  hotspots?: boolean
  visibleHotspots?: PartId[]
  visible?: boolean
  portal?: RefObject<HTMLElement>
  isSoftwareGl?: boolean
  onContextLost?: () => void
}

function StudioRig({
  active,
  mode,
  cameraPreset,
  finish,
  backdrop,
  showFlow,
  autoSpin,
  resetKey,
  orbitNudge,
  storyPose,
  onLoaded,
  zoom,
  explodeAmount,
  riskBand = 'Safe',
  onSelect,
  hotspots,
}: Props) {
  const { camera, scene, gl } = useThree()
  const { scene: cached } = useGLTF('/moldguard.glb', true, true, extendLoader) as unknown as {
    scene: THREE.Group
  }

  const model = useMemo(() => {
    const c = cached.clone(true)
    c.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh || !m.material) return
      m.material = Array.isArray(m.material)
        ? m.material.map((x) => x.clone())
        : m.material.clone()
    })
    return c
  }, [cached])

  // Grounding studio reticle & contact shadow anchored dynamically at measured model base
  const plinthRef = useRef<THREE.Group>(null)
  const shadowMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const reticleMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const shellEdgesRef = useRef<THREE.LineSegments[]>([])
  const waterBoxRef = useRef<THREE.Mesh>(null)

  const flowAnchors = useMemo(() => {
    model.updateWorldMatrix(true, true)
    const overallBb = new THREE.Box3().setFromObject(model)
    const overallSz = overallBb.getSize(new THREE.Vector3())
    const fanBox = new THREE.Box3()
    const tankBox = new THREE.Box3()
    const box = new THREE.Box3()
    model.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const name = m.name || ''
      const isShell = /^mesh_\d+_ROOT_Layer0/i.test(name)
      const isFan = /generic_80mm_computer_fan/i.test(name)
      const isMetal = /aluminium_extruded_heatsink|usb_micro_port/i.test(name)
      box.setFromObject(m)
      const partHeight = box.max.y - box.min.y
      const nearFloor = box.min.y < overallBb.min.y + 0.032 && box.max.y < overallBb.min.y + overallSz.y * 0.44
      if (isFan) fanBox.union(box)
      if (!isShell && !isFan && !isMetal && nearFloor && partHeight > 0.015) tankBox.union(box)
    })
    if (fanBox.isEmpty() || tankBox.isEmpty()) return null
    return {
      fan: fanBox.getCenter(new THREE.Vector3()),
      tank: tankBox.getCenter(new THREE.Vector3()),
    }
  }, [model])

  const shadowTex = useMemo(() => makeShadowTexture(backdrop === 'daylight'), [backdrop])
  const reticleTex = useMemo(() => makeReticleTexture(backdrop === 'daylight'), [backdrop])
  const microMatteTex = useMemo(() => makeMicroMatteTexture(), [])
  const lcdMatsRef = useRef<THREE.MeshStandardMaterial[]>([])

  useEffect(() => {
    return () => {
      shadowTex.dispose()
      reticleTex.dispose()
      microMatteTex.dispose()
    }
  }, [shadowTex, reticleTex, microMatteTex])

  // Update exposure smoothly whenever backdrop switches
  useEffect(() => {
    gl.toneMappingExposure = backdrop === 'daylight' ? 0.92 : 0.94
  }, [gl, backdrop])

  useEffect(
    () => () => {
      scene.remove(model)
      for (const edge of shellEdgesRef.current) {
        edge.geometry.dispose()
        ;(edge.material as THREE.Material).dispose()
      }
      shellEdgesRef.current = []
      model.traverse((o) => {
        const m = o as THREE.Mesh
        if (!m.isMesh || !m.material) return
        for (const mat of Array.isArray(m.material) ? m.material : [m.material]) mat.dispose()
      })
    },
    [model, scene],
  )

  const ready = useRef(false)
  const settle = useRef(0)
  const aim = useRef(new THREE.Vector3(0, 0.12, 0))
  const aimR = useRef(1.1)
  const smoothZoom = useRef(1)
  const spin = useRef(0.28)
  const drag = useRef({
    down: false,
    x: 0,
    y: 0,
    lastT: 0,
    yaw: PRESET_ANGLES.hero.yaw,
    pitch: PRESET_ANGLES.hero.pitch,
    targetYaw: PRESET_ANGLES.hero.yaw,
    targetPitch: PRESET_ANGLES.hero.pitch,
    velYaw: 0,
    velPitch: 0,
    glide: false,
  })
  const fitR = useRef(1.0)
  const floorWorldY = useRef(0)
  const halfExtent = useRef(new THREE.Vector3(0.16, 0.13, 0.08))
  const target = useRef(new THREE.Vector3(0, 0.12, 0))
  const modelCtr = useRef(new THREE.Vector3())
  const partCentersRef = useRef<Map<PartId, THREE.Vector3>>(new Map())
  const partSizesRef = useRef<Map<PartId, THREE.Vector3>>(new Map())
  const partMeshesRef = useRef<Map<PartId, THREE.Mesh[]>>(new Map())
  const shellMeshesRef = useRef<THREE.Mesh[]>([])
  const meshList = useRef<THREE.Mesh[]>([])
  const meshPart = useRef<Map<THREE.Mesh, PartId>>(new Map())
  const worldPerLocalRef = useRef(1)
  const clickPick = useRef(false)
  const raycaster = useRef(new THREE.Raycaster())
  const pointer = useRef(new THREE.Vector2())
  const liveKey = useRef('')
  const settleBox = useRef(0)
  const selectRef = useRef(onSelect)
  const hotspotsRef = useRef(hotspots)

  useEffect(() => {
    selectRef.current = onSelect
    hotspotsRef.current = hotspots
  })

  // One-time assembly setup + rich industrial PBR material differentiation + CAD crease edges
  useEffect(() => {
    model.updateWorldMatrix(true, true)
    const overallBb = new THREE.Box3().setFromObject(model)
    const overallSz = overallBb.getSize(new THREE.Vector3())
    const overallCtr = overallBb.getCenter(new THREE.Vector3())
    floorWorldY.current = overallBb.min.y

    const shells: THREE.Mesh[] = []
    const createdEdges: THREE.LineSegments[] = []
    const tankBox = new THREE.Box3()

    model.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.castShadow = false
      m.receiveShadow = false
      const name = m.name || ''
      const mats = matsOf(m)
      m.userData.mats = mats
      m.userData.basePos = m.position.clone()

      _partBox.setFromObject(m)
      const partHeight = _partBox.max.y - _partBox.min.y
      const nearFloor = _partBox.min.y < overallBb.min.y + 0.032 && _partBox.max.y < overallBb.min.y + overallSz.y * 0.44

      const isShell = /^mesh_\d+_ROOT_Layer0/i.test(name)
      // ONLY mesh_6, mesh_8, mesh_9, mesh_10 are the tiny 3 mm LED indicators!
      // mesh_7 is the giant front outer enclosure wall — it MUST be classified as shell!
      const isFrontIndicator = /^mesh_(6|8|9|10)_ROOT_Layer0_/i.test(name)
      const isMetal = /aluminium_extruded_heatsink|usb_micro_port/i.test(name)
      const isFan = /generic_80mm_computer_fan/i.test(name)
      const isPeltier = /peltier_thermoelectric_cooler/i.test(name)
      const isDisplay = /display/i.test(name)
      const isRelay = /relay_module/i.test(name)
      const isEsp = /esp32/i.test(name)
      const isSensor = /dht11|vl53l0x|sht41|sensor/i.test(name)
      const isAudio = /adafruit_tpa2016d2|buzzer/i.test(name)
      const isInternalBacking = /Component_1470684/i.test(name)
      const isLikelyTank = !isShell && !isFan && !isMetal && !isInternalBacking && nearFloor && partHeight > 0.015

      if (isLikelyTank) tankBox.union(_partBox)

      for (const mat of mats) {
        // Mixed SketchUp winding requires DoubleSide
        mat.side = THREE.DoubleSide
        mat.shadowSide = THREE.DoubleSide

        if (isFrontIndicator) {
          // Preserve vivid indicator LED colors on front face
          mat.metalness = 0.08
          mat.roughness = 0.34
          m.userData.isShell = false
          m.userData.isIndicator = true
        } else if (isShell) {
          mat.color.set(FINISH_PALETTE.arctic.shell)
          mat.metalness = FINISH_PALETTE.arctic.metalness
          mat.roughness = FINISH_PALETTE.arctic.roughness
          mat.bumpMap = microMatteTex
          mat.bumpScale = 0.00055
          mat.transparent = false
          mat.depthWrite = true
          m.userData.isShell = true
        } else if (isMetal) {
          // Gleaming brushed anodized aluminium heatsink fins & USB shell
          mat.color.set('#a8bdd4')
          mat.metalness = 0.88
          mat.roughness = 0.24
        } else if (isFan) {
          // Industrial matte charcoal 80 mm cooling fans for high contrast inside Cutaway
          mat.color.set('#263547')
          mat.metalness = 0.14
          mat.roughness = 0.56
        } else if (isPeltier) {
          // Distinct ceramic + warm copper-gold thermoelectric module
          const isDark = mat.color.r + mat.color.g + mat.color.b < 1.2
          if (isDark) {
            mat.color.set('#b47a44')
            mat.metalness = 0.82
            mat.roughness = 0.28
          } else {
            mat.color.set('#d8e2ec')
            mat.metalness = 0.15
            mat.roughness = 0.35
          }
        } else if (isDisplay) {
          // High-contrast backlit 16x2 LCD glass synced to room risk band
          mat.metalness = 0.1
          mat.roughness = 0.14
          if (mat.color && mat.color.g > mat.color.r * 1.12) {
            mat.color.set(LCD_BAND_COLORS.Safe.albedo)
            if (mat.emissive) {
              mat.emissive.set(LCD_BAND_COLORS.Safe.emissive)
              mat.emissiveIntensity = LCD_BAND_COLORS.Safe.intensity
            }
            lcdMatsRef.current.push(mat)
          } else if (mat.color && mat.color.r + mat.color.g + mat.color.b > 2.4) {
            // Frame bezel darkened slightly for crisp readability
            mat.color.set('#273548')
            mat.roughness = 0.42
          }
        } else if (isEsp || isSensor || isAudio) {
          // Rich emerald/cobalt PCB solder mask & contrasting pins
          if (mat.color && mat.color.r + mat.color.g + mat.color.b > 2.55) {
            mat.color.set('#1d4b7a')
          }
          mat.metalness = 0.28
          mat.roughness = 0.42
        } else if (isRelay) {
          // Contrast pale relay backing to crisp slate-blue industrial housing
          if (mat.color && mat.color.r + mat.color.g + mat.color.b > 2.65) {
            mat.color.set('#2f5b8a')
          }
          mat.metalness = 0.24
          mat.roughness = 0.44
        } else if (isInternalBacking) {
          // Subtle recessed internal electronics plate for crisp PCB legibility
          mat.color.set('#38506e')
          mat.metalness = 0.28
          mat.roughness = 0.56
          m.userData.isBacking = true
        } else if (isLikelyTank) {
          // Frosted translucent aqua polycarbonate 1L water tank & funnels
          mat.color.set('#7fb9ee')
          mat.metalness = 0.08
          mat.roughness = 0.22
          mat.opacity = 0.84
          mat.transparent = true
          mat.depthWrite = true
          m.userData.isTank = true
        } else {
          // Interior brackets / funnels / structure — subtle cool slate-silver
          if (mat.color && mat.color.r + mat.color.g + mat.color.b > 2.7) {
            mat.color.set('#96adc7')
          }
          mat.metalness = Math.min(mat.metalness ?? 0.14, 0.34)
          mat.roughness = Math.min(Math.max(mat.roughness ?? 0.52, 0.36), 0.72)
        }
      }

      if (isShell && !isFrontIndicator) {
        shells.push(m)
        // Subtle CAD crease outline lines for razor-sharp bevel definition
        const edgesGeo = new THREE.EdgesGeometry(m.geometry, 26)
        const edgesMat = new THREE.LineBasicMaterial({
          color: FINISH_PALETTE.arctic.edgeDark,
          transparent: true,
          opacity: 0.18,
          depthWrite: false,
        })
        const lines = new THREE.LineSegments(edgesGeo, edgesMat)
        lines.raycast = () => {}
        m.add(lines)
        createdEdges.push(lines)
      }

      // Stabilize coplanar front indicator overlays against Z-fighting
      const frontOverlay =
        isFrontIndicator ||
        /^mesh_(196|197|198|199|200|201|202)_ROOT__Display__/i.test(name) ||
        /^mesh_(57|58|59|60|61|62|63|64|65|66|67|68|69|70|71|72)_ROOT__1_Channel_-_Relay_Module__/i.test(
          name,
        )
      if (frontOverlay) {
        for (const mat of mats) {
          mat.polygonOffset = true
          mat.polygonOffsetFactor = -1
          mat.polygonOffsetUnits = -1
        }
      }

      // Snapshot baseline emissive/opacity properties once for smooth useFrame lerping
      for (const mat of mats) {
        if (mat.emissive) {
          mat.userData.baseEmissive = mat.emissive.clone()
          mat.userData.baseEmissiveI = mat.emissiveIntensity ?? 0
        }
        mat.userData.baseOpacity = mat.opacity
        mat.userData.baseTransparent = mat.transparent
        mat.userData.baseDepthWrite = mat.depthWrite
      }
    })

    shellMeshesRef.current = shells
    shellEdgesRef.current = createdEdges

    model.updateWorldMatrix(true, true)
    scene.add(model)

    const list: THREE.Mesh[] = []
    model.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.isMesh) list.push(m)
    })
    meshList.current = list

    const parentScale = list[0]?.parent?.getWorldScale(new THREE.Vector3()).x ?? 1
    worldPerLocalRef.current = parentScale ? 1 / parentScale : 1

    halfExtent.current.set(overallSz.x / 2, overallSz.y / 2, overallSz.z / 2)
    target.current.set(overallCtr.x, overallBb.min.y + overallSz.y * 0.5, overallCtr.z)
    modelCtr.current.copy(overallCtr)
    aim.current.copy(target.current)

    // Anchor subtle water level meniscus inside the tank cavity (visible in Cutaway/Exploded)
    if (waterBoxRef.current && !tankBox.isEmpty()) {
      const tSize = tankBox.getSize(new THREE.Vector3())
      const tCtr = tankBox.getCenter(new THREE.Vector3())
      waterBoxRef.current.position.set(tCtr.x, tankBox.min.y + tSize.y * 0.34, tCtr.z)
      waterBoxRef.current.scale.set(
        Math.max(tSize.x * 0.78, 0.04),
        Math.max(tSize.y * 0.48, 0.015),
        Math.max(tSize.z * 0.78, 0.04),
      )
    }

    // Anchor floor reticle & contact shadow tightly beneath measured bounding box
    if (plinthRef.current) {
      plinthRef.current.position.set(overallCtr.x, overallBb.min.y - 0.001, overallCtr.z)
    }

    const partMeshes = new Map<PartId, THREE.Mesh[]>()
    const owner = new Map<THREE.Mesh, PartId>()
    for (const part of PARTS) {
      if (part.id === 'misc') continue
      const rx = PART_NODE_MATCHERS[part.id]
      if (!rx) {
        partMeshes.set(part.id, [])
        continue
      }
      const group = list.filter((m) => !owner.has(m) && rx.test(m.name))
      partMeshes.set(part.id, group)
      for (const m of group) if (!owner.has(m)) owner.set(m, part.id)
    }
    const leftovers = list.filter((m) => !owner.has(m))
    partMeshes.set('misc', leftovers)
    for (const m of leftovers) owner.set(m, 'misc')

    for (const [id, hits] of partMeshes) {
      const bounds = new THREE.Box3()
      for (const mesh of hits) bounds.union(new THREE.Box3().setFromObject(mesh))
      if (bounds.isEmpty()) continue
      const c = bounds.getCenter(new THREE.Vector3())
      partCentersRef.current.set(id, c)
      partSizesRef.current.set(id, bounds.getSize(new THREE.Vector3()))
      for (const mesh of hits) mesh.userData.partCentre = c
    }

    // Save each mesh's world-space minimum Y for strict floor-safe Exploded clamping
    for (const m of list) {
      _partBox.setFromObject(m)
      m.userData.worldMinY = _partBox.min.y
    }

    partMeshesRef.current = partMeshes
    meshPart.current = owner
    ready.current = true
    onLoaded()
  }, [model, scene, onLoaded, microMatteTex])

  // Sync live backlit 16x2 LCD screen tint with active Risk Lab band
  useEffect(() => {
    const palette = LCD_BAND_COLORS[riskBand]
    for (const mat of lcdMatsRef.current) {
      mat.color.set(palette.albedo)
      if (mat.emissive) {
        _lcdColor.set(palette.emissive)
        mat.userData.baseEmissive = _lcdColor.clone()
        mat.userData.baseEmissiveI = palette.intensity
      }
    }
  }, [riskBand])

  // Apply finish swatch live to enclosure shell + CAD crease lines
  useEffect(() => {
    const pal = FINISH_PALETTE[finish]
    const edgeColor = backdrop === 'daylight' ? pal.edgeLight : pal.edgeDark
    for (const m of shellMeshesRef.current) {
      const mats = m.userData.mats as THREE.MeshStandardMaterial[] | undefined
      if (!mats) continue
      for (const mat of mats) {
        mat.color.set(pal.shell)
        mat.metalness = pal.metalness
        mat.roughness = pal.roughness
        mat.needsUpdate = false
      }
    }
    for (const edge of shellEdgesRef.current) {
      const mat = edge.material as THREE.LineBasicMaterial
      mat.color.set(edgeColor)
    }
  }, [finish, backdrop])

  // Smooth camera preset transitions & reset
  useEffect(() => {
    if (!ready.current || storyPose) return
    const p = PRESET_ANGLES[cameraPreset]
    drag.current.targetYaw = p.yaw
    drag.current.targetPitch = p.pitch
    drag.current.velYaw = 0
    drag.current.velPitch = 0
    drag.current.glide = true
    spin.current = 0.25
  }, [cameraPreset, resetKey, storyPose])

  // Smooth scroll-story camera choreography
  const storyYaw = storyPose?.yaw
  const storyPitch = storyPose?.pitch
  useEffect(() => {
    if (!ready.current || storyYaw === undefined || storyPitch === undefined) return
    drag.current.targetYaw = storyYaw
    drag.current.targetPitch = storyPitch
    drag.current.velYaw = 0
    drag.current.velPitch = 0
    drag.current.glide = true
    // resetKey lets the dock Reset button (and hero reset) re-frame the guided
    // pose even though the active layer's yaw/pitch did not change.
  }, [storyYaw, storyPitch, resetKey])

  // Keyboard orbit nudge support
  useEffect(() => {
    if (!orbitNudge || !ready.current) return
    drag.current.glide = false
    drag.current.velYaw = orbitNudge.dYaw * 2.2
    drag.current.velPitch = orbitNudge.dPitch * 1.8
    drag.current.yaw += orbitNudge.dYaw
    drag.current.pitch = THREE.MathUtils.clamp(drag.current.pitch + orbitNudge.dPitch, -0.24, 0.78)
  }, [orbitNudge])

  // Pointer drag with inertia/momentum + component click picking (multi-touch safe for mobile pinch!)
  useEffect(() => {
    const dom = gl.domElement
    if (!dom) return
    const activePointers = new Map<number, { x: number; y: number }>()
    let wasMultiTouch = false

    const down = (e: PointerEvent) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (activePointers.size >= 2) {
        wasMultiTouch = true
        drag.current.down = false
        drag.current.velYaw = 0
        drag.current.velPitch = 0
        clickPick.current = false
        return
      }
      wasMultiTouch = false
      drag.current.down = true
      drag.current.glide = false
      drag.current.x = e.clientX
      drag.current.y = e.clientY
      drag.current.lastT = performance.now()
      drag.current.velYaw = 0
      drag.current.velPitch = 0
      clickPick.current = true
    }
    const move = (e: PointerEvent) => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      }
      if (activePointers.size >= 2) {
        wasMultiTouch = true
        drag.current.down = false
        clickPick.current = false
        return
      }
      if (!drag.current.down) return
      const dx = e.clientX - drag.current.x
      const dy = e.clientY - drag.current.y
      if (Math.abs(dx) + Math.abs(dy) > 3) clickPick.current = false
      const now = performance.now()
      const dtMs = Math.max(now - drag.current.lastT, 8)
      const dYaw = dx * 0.0072
      const dPitch = dy * 0.0048
      drag.current.yaw += dYaw
      drag.current.pitch = THREE.MathUtils.clamp(drag.current.pitch + dPitch, -0.24, 0.78)
      drag.current.velYaw = (dYaw / dtMs) * 16.67
      drag.current.velPitch = (dPitch / dtMs) * 16.67
      drag.current.x = e.clientX
      drag.current.y = e.clientY
      drag.current.lastT = now
    }
    const up = (e: PointerEvent) => {
      activePointers.delete(e.pointerId)
      if (activePointers.size > 0) {
        drag.current.down = false
        clickPick.current = false
        return
      }
      const skipPick = wasMultiTouch
      wasMultiTouch = false
      if (!drag.current.down) return
      drag.current.down = false
      // Gentle cap on release momentum
      drag.current.velYaw = THREE.MathUtils.clamp(drag.current.velYaw, -0.055, 0.055)
      drag.current.velPitch = THREE.MathUtils.clamp(drag.current.velPitch, -0.032, 0.032)
      if (skipPick || !hotspotsRef.current || !clickPick.current) return
      clickPick.current = false
      const r = dom.getBoundingClientRect()
      pointer.current.set(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -((e.clientY - r.top) / r.height) * 2 + 1,
      )
      raycaster.current.setFromCamera(pointer.current, camera)
      const hit = raycaster.current.intersectObjects(meshList.current, false)[0]
      selectRef.current((hit && meshPart.current.get(hit.object as THREE.Mesh)) ?? null)
    }
    dom.addEventListener('pointerdown', down)
    dom.addEventListener('pointermove', move)
    dom.addEventListener('pointerup', up)
    dom.addEventListener('pointercancel', up)
    dom.addEventListener('pointerleave', up)
    return () => {
      dom.removeEventListener('pointerdown', down)
      dom.removeEventListener('pointermove', move)
      dom.removeEventListener('pointerup', up)
      dom.removeEventListener('pointercancel', up)
      dom.removeEventListener('pointerleave', up)
    }
  }, [gl, camera])

  // Animation loop: floor-safe explode + cutaway + edge highlights + inertia + damped zoom
  useFrame((_, rawDt) => {
    if (!ready.current) return
    const dt = Math.min(rawDt, 0.05)
    const k = 1 - Math.exp(-dt * 6.5)
    const explode = mode === 'explode'
    const cutaway = mode === 'cutaway'
    const group = active ? partMeshesRef.current.get(active) : null
    const keep = group && group.length ? new Set(group) : null
    const worldPerLocal = worldPerLocalRef.current

    // Gently fade floor reticle & shadow when exploding so parts never look trapped
    if (shadowMatRef.current) {
      const targetShadowOp = explode ? 0.34 : 1
      shadowMatRef.current.opacity += (targetShadowOp - shadowMatRef.current.opacity) * k
    }
    if (reticleMatRef.current) {
      const targetRetOp = explode ? 0.45 : backdrop === 'daylight' ? 0.86 : 0.92
      reticleMatRef.current.opacity += (targetRetOp - reticleMatRef.current.opacity) * k
    }

    // Subtle water volume inside the 1L tank visible when cutaway or exploded
    const explodeFactor =
      typeof explodeAmount === 'number'
        ? Math.min(1, Math.max(0, explodeAmount))
        : explode
          ? 1
          : 0
    const isExploding = explodeFactor > 0.01

    if (waterBoxRef.current) {
      const wMat = waterBoxRef.current.material as THREE.MeshStandardMaterial
      const wantWater = cutaway ? 0.46 : isExploding ? 0.34 : 0
      wMat.opacity += (wantWater - wMat.opacity) * k
      waterBoxRef.current.visible = wMat.opacity > 0.015
    }

    // Adjust CAD shell crease line opacity for razor-sharp readability
    for (const edge of shellEdgesRef.current) {
      const em = edge.material as THREE.LineBasicMaterial
      const wantEdge = active
        ? 0.08
        : cutaway
          ? 0.32
          : isExploding
            ? 0.22
            : finish === 'slate'
              ? 0.28
              : 0.2
      em.opacity += (wantEdge - em.opacity) * k
    }

    for (const m of meshList.current) {
      const mats = m.userData.mats as THREE.MeshStandardMaterial[]
      const picked = keep ? keep.has(m) : false
      const dimmed = Boolean(keep) && !picked

      // Highlight selected part
      for (const mat of mats) {
        if (!mat.emissive) continue
        const baseI = mat.userData.baseEmissiveI as number
        const wantI = picked ? baseI + 0.68 : baseI
        mat.emissiveIntensity += (wantI - mat.emissiveIntensity) * k
        mat.emissive.lerp(picked ? HIGHLIGHT : (mat.userData.baseEmissive as THREE.Color), k)
      }

      // Floor-safe radial exploded displacement (supports continuous 0..1 scrubbing!)
      const base = m.userData.basePos as THREE.Vector3 | undefined
      if (base) {
        _goal.copy(base)
        if (isExploding && m.userData.partCentre) {
          const c = m.userData.partCentre as THREE.Vector3
          _dir.set(
            c.x - modelCtr.current.x,
            c.y - modelCtr.current.y,
            c.z - modelCtr.current.z,
          )
          if (_dir.y < 0) _dir.y *= 0.14
          if (_dir.lengthSq() > 1e-8) {
            _dir.normalize()
            const span = EXPLODE_WORLD * explodeFactor
            const liftWorld = 0.022 * explodeFactor
            const dxW = _dir.x * span
            let dyW = _dir.y * span + liftWorld
            const dzW = _dir.z * span
            const minWorldY = (m.userData.worldMinY as number) ?? floorWorldY.current
            if (minWorldY + dyW < floorWorldY.current + 0.004) {
              dyW = floorWorldY.current + 0.004 - minWorldY
            }
            _worldTmp.set(dxW, dyW, dzW)
            _goal.addScaledVector(_worldTmp, worldPerLocal)
          }
        }
        m.position.lerp(_goal, k)
      }

      // Smooth shell fade for Cutaway / Exploded / Selected states
      for (const mat of mats) {
        const u = mat.userData
        const baseOpacity = u.baseOpacity as number
        const want = picked
          ? 1
          : m.userData.isShell
            ? active
              ? storyPose?.keepContext && mode === 'tour'
                ? baseOpacity
                : storyPose?.keepContext
                  ? 0.12
                  : 0.07
              : cutaway
                ? 0.11
                : isExploding
                  ? THREE.MathUtils.lerp(baseOpacity, 0.14, Math.min(1, explodeFactor * 1.4))
                  : baseOpacity
            : dimmed
              ? storyPose?.keepContext
                ? 0.34
                : 0.14
              : m.userData.isTank && (cutaway || isExploding)
                ? 0.58
                : m.userData.isBacking && (cutaway || isExploding)
                  ? 0.35
                  : baseOpacity

        mat.opacity += (want - mat.opacity) * k
        if (Math.abs(want - mat.opacity) < 0.004) mat.opacity = want
        const solidSelection = picked && mat.opacity > 0.999
        const restored = !picked && Math.abs(mat.opacity - baseOpacity) < 0.001
        if (solidSelection) mat.opacity = 1
        mat.transparent = solidSelection ? false : restored ? (u.baseTransparent as boolean) : true
        mat.depthWrite = solidSelection ? true : restored ? (u.baseDepthWrite as boolean) : false
      }
    }

    // Track live bounds when inspecting an individual part
    if (keep) {
      const key = `${active}|${mode}`
      if (liveKey.current !== key) {
        liveKey.current = key
        settleBox.current = 1
        const seedCtr = partCentersRef.current.get(active!)
        const seedSize = partSizesRef.current.get(active!)
        if (seedCtr) _liveCtr.copy(seedCtr)
        if (seedSize) _liveSize.copy(seedSize)
      }
      settleBox.current = Math.max(0, settleBox.current - dt)
      if (settleBox.current > 0) {
        _liveBox.makeEmpty()
        for (const m of keep) _liveBox.union(_scratchBox.setFromObject(m))
        if (!_liveBox.isEmpty()) {
          _liveBox.getCenter(_liveCtr)
          _liveBox.getSize(_liveSize)
        }
      }
    } else {
      liveKey.current = ''
    }

    // Camera preset glide + drag inertia momentum + beauty breathing swing
    if (settle.current < 1) settle.current = Math.min(1, settle.current + dt * 0.95)
    const ease = 1 - Math.pow(1 - settle.current, 3)

    if (drag.current.glide) {
      const gk = 1 - Math.exp(-dt * 5.2)
      drag.current.yaw += (drag.current.targetYaw - drag.current.yaw) * gk
      drag.current.pitch += (drag.current.targetPitch - drag.current.pitch) * gk
      if (
        Math.abs(drag.current.targetYaw - drag.current.yaw) < 0.002 &&
        Math.abs(drag.current.targetPitch - drag.current.pitch) < 0.002
      ) {
        drag.current.glide = false
      }
    } else if (!drag.current.down) {
      // Smooth inertia decay after pointer flick
      const decay = Math.exp(-dt * 5.5)
      if (Math.abs(drag.current.velYaw) > 0.0001 || Math.abs(drag.current.velPitch) > 0.0001) {
        drag.current.yaw += drag.current.velYaw * (dt * 60)
        drag.current.pitch = THREE.MathUtils.clamp(
          drag.current.pitch + drag.current.velPitch * (dt * 60),
          -0.24,
          0.78,
        )
        drag.current.velYaw *= decay
        drag.current.velPitch *= decay
      }
    }

    if (autoSpin && !drag.current.down) {
      spin.current += dt * 0.26
    }

    const presetAmp = PRESET_ANGLES[cameraPreset].spinAmp
    const swing = autoSpin ? Math.sin(spin.current) * presetAmp : 0
    const yaw = drag.current.yaw + swing
    const pitch = drag.current.pitch

    const cam = camera as THREE.PerspectiveCamera
    const halfFov = THREE.MathUtils.degToRad(cam.fov / 2)
    const hx = halfExtent.current.x
    const hy = halfExtent.current.y
    // Slightly more generous breathing room so full unit + floor shadow sit cleanly inside frame
    fitR.current = Math.max(
      hy / Math.tan(halfFov) / 0.65,
      hx / (Math.tan(halfFov) * cam.aspect) / 0.62,
    )

    const modePad = 1.0 + explodeFactor * 0.32
    const keepContext = Boolean(storyPose?.keepContext)
    const isNarrow = cam.aspect < 0.95
    const wantAim = active
      ? keepContext
        ? _goal.copy(target.current).lerp(_liveCtr, isNarrow ? 0.12 : 0.28)
        : _liveCtr
      : target.current
    const wantR = active
      ? keepContext
        ? fitR.current * (isExploding ? 1.18 : isNarrow ? 1.04 : 0.9)
        : Math.max(
            Math.max(_liveSize.x, _liveSize.y, _liveSize.z) / (2 * 0.56 * Math.tan(halfFov)),
            fitR.current * 0.34,
          )
      : fitR.current * modePad

    const ck = 1 - Math.exp(-dt * 5.0)
    aim.current.lerp(wantAim, ck)
    aimR.current += (wantR - aimR.current) * ck
    smoothZoom.current += (zoom - smoothZoom.current) * (1 - Math.exp(-dt * 9))

    const r = (aimR.current / smoothZoom.current) * (1 + (1 - ease) * 0.12)
    camera.position.set(
      aim.current.x + r * Math.sin(yaw) * Math.cos(pitch),
      aim.current.y + r * Math.sin(pitch),
      aim.current.z + r * Math.cos(yaw) * Math.cos(pitch),
    )
    camera.lookAt(aim.current)
  })

  return (
    <>
      <group ref={plinthRef}>
        {/* Tight studio contact shadow anchored beneath unit */}
        <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.48, 0.36]} />
          <meshBasicMaterial ref={shadowMatRef} transparent depthWrite={false} map={shadowTex} />
        </mesh>
        {/* Ultra-thin precision measurement hairline reticle (no clunky cylinder slab!) */}
        <mesh position={[0, 0.0006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.56, 0.56]} />
          <meshBasicMaterial
            ref={reticleMatRef}
            transparent
            depthWrite={false}
            opacity={backdrop === 'daylight' ? 0.86 : 0.92}
            map={reticleTex}
          />
        </mesh>
      </group>

      {/* Subtle aqua water fill meniscus inside the 1L tank in Cutaway & Exploded views */}
      <mesh ref={waterBoxRef} visible={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0284c7"
          emissiveIntensity={backdrop === 'daylight' ? 0.12 : 0.25}
          roughness={0.18}
          metalness={0.05}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>

      <AirflowOverlay
        active={showFlow}
        backdrop={backdrop}
        fanCenter={flowAnchors?.fan ?? null}
        tankCenter={flowAnchors?.tank ?? null}
      />
    </>
  )
}

const HOTSPOT_OFFSETS: Partial<Record<PartId, THREE.Vector3Tuple>> = {
  peltier: [-0.044, 0.042, -0.022],
  heatsink: [0.008, -0.016, 0.02],
  buzzer: [0.026, -0.018, 0.016],
  audio: [0.022, 0.006, 0.022],
  usb: [-0.018, 0.014, 0.018],
  misc: [0.024, -0.036, 0.014],
  enclosure: [0.072, -0.012, 0.018],
}

function StudioHotspot({
  part,
  open,
  backdrop,
  onSelect,
  onHover,
  portal,
}: {
  part: (typeof PARTS)[number]
  open: boolean
  backdrop: V2Backdrop
  onSelect: () => void
  onHover: (v: boolean) => void
  portal?: RefObject<HTMLElement>
}) {
  const pin = part.pin ?? part.at
  const offset = HOTSPOT_OFFSETS[part.id]
  const label = V2_PARTS_META[part.id].name
  const ox = offset?.[0] ?? 0
  const oy = offset?.[1] ?? 0
  const oz = offset?.[2] ?? 0
  const linePositions = useMemo(() => new Float32Array([0, 0, 0, ox, oy, oz]), [ox, oy, oz])
  return (
    <group position={pin as unknown as THREE.Vector3Tuple}>
      {offset && (
        <line>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[linePositions, 3]}
              count={2}
              array={linePositions}
              itemSize={3}
            />
          </bufferGeometry>
          <lineBasicMaterial
            color={backdrop === 'daylight' ? '#15385e' : '#93c5fd'}
            transparent
            opacity={0.55}
          />
        </line>
      )}
      <group position={offset ?? [0, 0, 0]}>
        <HtmlOverlay
          center
          portal={portal}
          zIndexRange={[20, 0]}
          style={{ pointerEvents: 'auto' }}
          position={[0, 0, 0]}
        >
          <button
            type="button"
            onClick={onSelect}
            onPointerEnter={() => onHover(true)}
            onPointerLeave={() => onHover(false)}
            onFocus={() => onHover(true)}
            onBlur={() => onHover(false)}
            aria-pressed={open}
            className="v2-hotspot-btn"
          >
            <span
              className="v2-hotspot-pin"
              data-backdrop={backdrop}
              data-open={open ? 'true' : 'false'}
            >
              {PART_NO[part.id]}
            </span>
            <span className="sr-only"> {label}</span>
            <span className="v2-hotspot-tip" data-backdrop={backdrop} aria-hidden="true">
              {label}
            </span>
          </button>
        </HtmlOverlay>
      </group>
    </group>
  )
}

export default function V2DeviceScene(props: Props) {
  const isSoftware = Boolean(props.isSoftwareGl)
  const isDaylight = props.backdrop === 'daylight'
  const unmountedRef = useRef(false)
  const onContextLostRef = useRef(props.onContextLost)
  const contextCleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    onContextLostRef.current = props.onContextLost
  }, [props.onContextLost])

  useLayoutEffect(() => {
    unmountedRef.current = false
    return () => {
      unmountedRef.current = true
      contextCleanupRef.current?.()
      contextCleanupRef.current = null
    }
  }, [])

  return (
    <Canvas
      data-device-canvas
      frameloop={props.visible === false ? 'never' : 'always'}
      dpr={isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2)}
      gl={{ antialias: !isSoftware, alpha: true, powerPreference: 'high-performance' }}
      onDoubleClick={props.onDoubleClickReset}
      onCreated={({ gl }) => {
        gl.outputColorSpace = THREE.SRGBColorSpace
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = isDaylight ? 0.92 : 0.94
        contextCleanupRef.current?.()
        const canvas = gl.domElement
        const handleLost = (e: Event) => {
          e.preventDefault()
          // Ignore intentional context loss emitted by R3F's gl.forceContextLoss()
          // when this canvas is unmounted during scroll or single-owner lease handoff.
          if (unmountedRef.current || !canvas.isConnected) return
          onContextLostRef.current?.()
        }
        canvas.addEventListener('webglcontextlost', handleLost, false)
        contextCleanupRef.current = () => {
          canvas.removeEventListener('webglcontextlost', handleLost, false)
        }
      }}
      camera={{ fov: 30, near: 0.02, far: 20, position: [-0.46, 0.24, 0.72] }}
    >
      <StudioEnvironment backdrop={props.backdrop} />

      {/* Calibrated 3-point raking light rig for crisp 3-plane shading without blown-out whites */}
      <hemisphereLight
        args={isDaylight ? ['#ffffff', '#84a3c6', 0.52] : ['#d8e8ff', '#10243d', 0.4]}
      />
      <directionalLight
        position={[1.55, 1.85, 1.1]}
        intensity={isDaylight ? 1.95 : 2.15}
        color="#fff4e6"
      />
      <directionalLight
        position={[-1.75, 1.25, -1.65]}
        intensity={isDaylight ? 1.15 : 1.95}
        color={isDaylight ? '#c9e0fa' : '#93c5fd'}
      />
      <directionalLight
        position={[-1.65, 0.65, 1.25]}
        intensity={isDaylight ? 0.45 : 0.52}
        color="#dceaff"
      />

      <StudioRig {...props} />

      {props.hotspots !== false &&
        (props.visibleHotspots
          ? PARTS.filter((p) => props.visibleHotspots!.includes(p.id))
          : PARTS
        ).map((p) => (
          <StudioHotspot
            key={p.id}
            part={p}
            open={props.active === p.id}
            backdrop={props.backdrop}
            onSelect={() => props.onSelect(p.id)}
            onHover={(v) => {
              if (v) props.onHoverHotspot()
            }}
            portal={props.portal}
          />
        ))}
    </Canvas>
  )
}
