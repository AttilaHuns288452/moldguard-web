import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { MODEL_SIZE, type PartId } from '../components/parts'
import type { Band } from '../content'
import type {
  V2Backdrop,
  V2CameraPreset,
  V2Finish,
  V2OrbitNudge,
  V2StoryPose,
  V2ViewerMode,
} from './V2DeviceScene'

const StudioScene = lazy(() => import('./V2DeviceScene'))

// Module-level single-owner WebGL coordinator: guarantees at most one active
// <Canvas> exists across Hero and Hardware Explorer at any moment.
let activeWebGlOwner: string | null = null
const ownerListeners = new Set<(owner: string | null) => void>()

function notifyWebGlOwner() {
  for (const listener of ownerListeners) listener(activeWebGlOwner)
}

function claimWebGlOwner(id: string) {
  if (activeWebGlOwner === id) return
  activeWebGlOwner = id
  notifyWebGlOwner()
}

function releaseWebGlOwner(id: string) {
  if (activeWebGlOwner !== id) return
  activeWebGlOwner = null
  notifyWebGlOwner()
}

class SceneBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

let cachedGlState: { available: boolean; isSoftware: boolean } | null = null
function probeWebGl(): { available: boolean; isSoftware: boolean } {
  if (cachedGlState !== null) return cachedGlState
  if (typeof document === 'undefined') return { available: true, isSoftware: false }
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') ?? c.getContext('webgl')) as WebGLRenderingContext | null
    if (!gl) {
      cachedGlState = { available: false, isSoftware: false }
      return cachedGlState
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER
    const gpu = String(gl.getParameter(param) ?? '')
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    cachedGlState = {
      available: true,
      isSoftware: /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu),
    }
    return cachedGlState
  } catch {
    cachedGlState = { available: false, isSoftware: false }
    return cachedGlState
  }
}

export function isSoftwareWebGl(): boolean {
  return probeWebGl().isSoftware
}

const mm = (m: number) => Math.round(m * 1000)

type Props = {
  active: PartId | null
  onSelect: (id: PartId | null) => void
  mode: V2ViewerMode
  cameraPreset?: V2CameraPreset
  storyPose?: V2StoryPose | null
  finish?: V2Finish
  backdrop?: V2Backdrop
  showFlow?: boolean
  autoSpin: boolean
  zoom?: number
  explodeAmount?: number
  riskBand?: Band
  onZoomChange?: (next: number) => void
  onModeShortcut?: (mode: V2ViewerMode) => void
  onToggleFlow?: () => void
  onToggleDock?: () => void
  onRequestReset?: () => void
  resetKey?: number
  hotspots?: boolean
  visibleHotspots?: PartId[]
  // Guided mode: keep the selected part's label hidden until hover/focus so the
  // pill never sits on top of the model while a chapter is narrating it.
  quietPinnedTips?: boolean
  eager?: boolean
  forceMount?: boolean
  loadButtonLabel?: string
  viewerLabel?: string
  onSoftwareGlChange?: (isSoftware: boolean) => void
  onFallback?: () => void
}

import { clampZoom } from './v2ViewerConfig'

export default function V2DeviceViewer({
  active,
  onSelect,
  mode,
  cameraPreset = 'hero',
  storyPose = null,
  finish = 'arctic',
  backdrop = 'studio',
  showFlow = false,
  autoSpin,
  zoom: controlledZoom,
  explodeAmount,
  riskBand = 'Safe',
  onZoomChange,
  onModeShortcut,
  onToggleFlow,
  onToggleDock,
  onRequestReset,
  resetKey = 0,
  hotspots = false,
  visibleHotspots,
  quietPinnedTips = false,
  eager = false,
  forceMount = false,
  loadButtonLabel = 'Load interactive 3D',
  viewerLabel = 'Interactive 3D model of MoldGuard',
  onSoftwareGlChange,
  onFallback,
}: Props) {
  const viewerId = useId()
  const hostRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)
  const [visible, setVisible] = useState(false)
  const [ownsGl, setOwnsGl] = useState(false)
  const mountedRef = useRef(false)
  const ownsGlRef = useRef(false)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const [isSoftwareGl, setIsSoftwareGl] = useState(() => probeWebGl().isSoftware)
  const [softwareDeferred, setSoftwareDeferred] = useState(false)
  const [userRequested3D, setUserRequested3D] = useState(false)
  const userRequested3DRef = useRef(false)
  const forceMountRef = useRef(forceMount)
  const visibleRef = useRef(false)
  const [internalZoom, setInternalZoom] = useState(1)
  const [hovering, setHovering] = useState(false)
  const [armed, setArmed] = useState(false)
  const [pinching, setPinching] = useState(false)
  const [orbitNudge, setOrbitNudge] = useState<V2OrbitNudge | null>(null)
  const [prevResetKey, setPrevResetKey] = useState(resetKey)
  const alive = useRef(true)
  const fallbackRef = useRef(onFallback)
  const softwareGlCbRef = useRef(onSoftwareGlChange)
  const nudgeSeq = useRef(0)
  const lastTouchAtRef = useRef(0)

  const zoom = controlledZoom ?? internalZoom
  const zoomRef = useRef(zoom)
  const armedRef = useRef(armed)
  const controlledZoomRef = useRef(controlledZoom)
  const onZoomChangeRef = useRef(onZoomChange)

  useEffect(() => {
    zoomRef.current = zoom
    armedRef.current = armed
    controlledZoomRef.current = controlledZoom
    onZoomChangeRef.current = onZoomChange
    userRequested3DRef.current = userRequested3D
    forceMountRef.current = forceMount
  })

  const applyZoom = useCallback((nextRaw: number) => {
    const clamped = clampZoom(nextRaw)
    zoomRef.current = clamped
    if (controlledZoomRef.current !== undefined && onZoomChangeRef.current) {
      onZoomChangeRef.current(clamped)
    } else {
      setInternalZoom(clamped)
    }
  }, [])

  const setZoom = useCallback(
    (updater: number | ((z: number) => number)) => {
      const next = typeof updater === 'function' ? updater(zoomRef.current) : updater
      applyZoom(next)
    },
    [applyZoom],
  )

  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey)
    if (controlledZoom === undefined) setInternalZoom(1)
    setArmed(false)
    setPinching(false)
  }

  useEffect(() => {
    fallbackRef.current = onFallback
    softwareGlCbRef.current = onSoftwareGlChange
  })

  useEffect(() => {
    softwareGlCbRef.current?.(isSoftwareGl)
  }, [isSoftwareGl])

  const handleLoaded = useCallback(() => {
    if (alive.current) setLoaded(true)
  }, [])
  const handleError = useCallback(() => {
    if (alive.current) setFailed(true)
  }, [])
  const handleContextLost = useCallback(() => {
    // Ignore expected context losses emitted by R3F's gl.forceContextLoss()
    // when this viewer intentionally unmounts offscreen or hands off WebGL.
    if (!alive.current || !mountedRef.current || !ownsGlRef.current) return
    setFailed(true)
  }, [])
  const handleHover = useCallback(() => {
    if (alive.current) setHovering(true)
  }, [])

  const handleReset = useCallback(() => {
    setZoom(1)
    setArmed(false)
    onRequestReset?.()
  }, [onRequestReset, setZoom])

  useEffect(() => {
    const onOwner = (owner: string | null) => {
      const isOwner = owner === viewerId
      ownsGlRef.current = isOwner
      setOwnsGl(isOwner)
      if (!isOwner) {
        mountedRef.current = false
        setMounted(false)
        setLoaded(false)
      }
    }
    ownerListeners.add(onOwner)
    return () => {
      ownerListeners.delete(onOwner)
      mountedRef.current = false
      ownsGlRef.current = false
      releaseWebGlOwner(viewerId)
    }
  }, [viewerId])

  useEffect(() => {
    alive.current = true
    const el = hostRef.current
    if (!el) return
    let disposed = false
    let scheduled = false
    let rafId: number | null = null
    let idleId: number | null = null
    let timerId: number | null = null
    let unmountTimerId: number | null = null

    const win = window as unknown as {
      requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }

    const cancelPendingMount = () => {
      scheduled = false
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
        rafId = null
      }
      if (idleId !== null) {
        win.cancelIdleCallback?.(idleId)
        idleId = null
      }
      if (timerId !== null) {
        window.clearTimeout(timerId)
        timerId = null
      }
    }

    const mount = () => {
      rafId = null
      idleId = null
      timerId = null
      if (disposed || !visibleRef.current) {
        scheduled = false
        return
      }
      const probe = probeWebGl()
      if (!probe.available) {
        setFailed(true)
        return
      }
      setIsSoftwareGl(probe.isSoftware)
      if (probe.isSoftware && !userRequested3DRef.current && !forceMountRef.current) {
        setSoftwareDeferred(true)
        return
      }
      setSoftwareDeferred(false)
      claimWebGlOwner(viewerId)
      ownsGlRef.current = true
      mountedRef.current = true
      setOwnsGl(true)
      setMounted(true)
    }

    const scheduleMount = () => {
      if (disposed || scheduled) return
      scheduled = true
      if (eager) {
        rafId = window.requestAnimationFrame(() => {
          timerId = window.setTimeout(mount, 40)
        })
      } else if (win.requestIdleCallback) {
        idleId = win.requestIdleCallback(mount, { timeout: 220 })
      } else {
        timerId = window.setTimeout(mount, 120)
      }
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (disposed) return
        const shown = entries.some((e) => e.isIntersecting)
        visibleRef.current = shown
        setVisible(shown)
        if (shown) {
          if (unmountTimerId !== null) {
            window.clearTimeout(unmountTimerId)
            unmountTimerId = null
          }
          scheduleMount()
        } else {
          cancelPendingMount()
          if (unmountTimerId === null) {
            unmountTimerId = window.setTimeout(() => {
              unmountTimerId = null
              if (disposed || visibleRef.current) return
              mountedRef.current = false
              ownsGlRef.current = false
              setMounted(false)
              setLoaded(false)
              setOwnsGl(false)
              releaseWebGlOwner(viewerId)
            }, 140)
          }
        }
      },
      { rootMargin: '180px' },
    )
    io.observe(el)

    return () => {
      disposed = true
      alive.current = false
      mountedRef.current = false
      ownsGlRef.current = false
      io.disconnect()
      cancelPendingMount()
      if (unmountTimerId !== null) window.clearTimeout(unmountTimerId)
      releaseWebGlOwner(viewerId)
    }
  }, [eager, viewerId])

  useEffect(() => {
    if (forceMount && visibleRef.current && !mounted && !failed) {
      const probe = probeWebGl()
      if (!probe.available) {
        setFailed(true)
        return
      }
      setIsSoftwareGl(probe.isSoftware)
      userRequested3DRef.current = true
      setUserRequested3D(true)
      setSoftwareDeferred(false)
      claimWebGlOwner(viewerId)
      ownsGlRef.current = true
      mountedRef.current = true
      setOwnsGl(true)
      setMounted(true)
    }
  }, [forceMount, softwareDeferred, mounted, failed, viewerId])

  const handleLoadInteractive3D = useCallback(() => {
    const probe = probeWebGl()
    if (!probe.available) {
      setFailed(true)
      return
    }
    setIsSoftwareGl(probe.isSoftware)
    userRequested3DRef.current = true
    setUserRequested3D(true)
    setSoftwareDeferred(false)
    claimWebGlOwner(viewerId)
    ownsGlRef.current = true
    mountedRef.current = true
    setOwnsGl(true)
    setMounted(true)
  }, [viewerId])

  useEffect(() => {
    if (failed) fallbackRef.current?.()
  }, [failed])

  useEffect(() => {
    if (!hovering) return
    const t = window.setTimeout(() => setHovering(false), 1400)
    return () => window.clearTimeout(t)
  }, [hovering])

  // Attach gesture listeners ONCE via refs so controlled zoom updates never tear down an active pinch!
  useEffect(() => {
    const el = hostRef.current
    if (!el) return

    const onWheel = (e: WheelEvent) => {
      if (!armedRef.current && !e.ctrlKey && !e.metaKey) return
      if (Math.abs(e.deltaY) < 2) return
      e.preventDefault()
      applyZoom(zoomRef.current - e.deltaY * 0.0018)
    }

    let pinchStartDist: number | null = null
    let pinchStartZoom = 1
    let lastTapTime = 0
    let lastTapX = 0
    let lastTapY = 0
    let tapStartX = 0
    let tapStartY = 0
    let tapMoved = false
    let multiTouchActive = false

    const touchDist = (touches: TouchList) =>
      Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY)

    const onTouchStart = (e: TouchEvent) => {
      lastTouchAtRef.current = Date.now()
      if (e.touches.length >= 2) {
        multiTouchActive = true
        tapMoved = true
        if (e.cancelable) e.preventDefault()
        pinchStartDist = Math.max(touchDist(e.touches), 1)
        pinchStartZoom = zoomRef.current
        setPinching(true)
        return
      }
      if (e.touches.length === 1) {
        multiTouchActive = false
        tapMoved = false
        tapStartX = e.touches[0].clientX
        tapStartY = e.touches[0].clientY
      }
    }

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        if (e.cancelable) e.preventDefault()
        const d = Math.max(touchDist(e.touches), 1)
        if (pinchStartDist === null) {
          pinchStartDist = d
          pinchStartZoom = zoomRef.current
          setPinching(true)
          return
        }
        applyZoom(pinchStartZoom * (d / pinchStartDist))
        return
      }
      if (e.touches.length === 1 && !multiTouchActive) {
        if (
          Math.abs(e.touches[0].clientX - tapStartX) > 10 ||
          Math.abs(e.touches[0].clientY - tapStartY) > 10
        ) {
          tapMoved = true
        }
      }
    }

    const onTouchEnd = (e: TouchEvent) => {
      lastTouchAtRef.current = Date.now()
      if (e.touches.length < 2 && pinchStartDist !== null) {
        pinchStartDist = null
        setPinching(false)
      }
      // Double-tap on touch screens toggles 1.0x <-> 1.8x zoom cleanly for one-handed phone use
      if (e.touches.length === 0 && !multiTouchActive && !tapMoved) {
        const target = e.target as HTMLElement | null
        if (!target?.closest('button')) {
          const now = Date.now()
          const dist = Math.hypot(tapStartX - lastTapX, tapStartY - lastTapY)
          if (now - lastTapTime < 300 && dist < 36) {
            applyZoom(zoomRef.current > 1.25 ? 1 : 1.8)
            lastTapTime = 0
          } else {
            lastTapTime = now
            lastTapX = tapStartX
            lastTapY = tapStartY
          }
        }
      }
      if (e.touches.length === 0) multiTouchActive = false
    }

    // Safari iOS WebKit gesture events prevent native whole-page zoom while pinching on the 3D stage
    let gestureStartZoom = 1
    const onGestureStart = (e: Event) => {
      e.preventDefault()
      gestureStartZoom = zoomRef.current
      setPinching(true)
    }
    const onGestureChange = (e: Event) => {
      e.preventDefault()
      const scale = (e as unknown as { scale?: number }).scale
      if (typeof scale === 'number' && scale > 0) {
        applyZoom(gestureStartZoom * scale)
      }
    }
    const onGestureEnd = () => {
      setPinching(false)
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setArmed(false)
    }
    const onDocDown = (e: PointerEvent) => {
      if (armedRef.current && !el.contains(e.target as Node)) setArmed(false)
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('touchstart', onTouchStart, { passive: false })
    el.addEventListener('touchmove', onTouchMove, { passive: false })
    el.addEventListener('touchend', onTouchEnd, { passive: true })
    el.addEventListener('touchcancel', onTouchEnd, { passive: true })
    el.addEventListener('gesturestart', onGestureStart, { passive: false })
    el.addEventListener('gesturechange', onGestureChange, { passive: false })
    el.addEventListener('gestureend', onGestureEnd)
    window.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDocDown)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchmove', onTouchMove)
      el.removeEventListener('touchend', onTouchEnd)
      el.removeEventListener('touchcancel', onTouchEnd)
      el.removeEventListener('gesturestart', onGestureStart)
      el.removeEventListener('gesturechange', onGestureChange)
      el.removeEventListener('gestureend', onGestureEnd)
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDocDown)
    }
  }, [applyZoom])

  // Keyboard navigation when viewport has focus (arrows orbit, +/- zoom, R reset, 1/2/3 modes, F airflow)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return
    const step = 0.22
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      setOrbitNudge({ id: ++nudgeSeq.current, dYaw: -step, dPitch: 0 })
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      setOrbitNudge({ id: ++nudgeSeq.current, dYaw: step, dPitch: 0 })
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setOrbitNudge({ id: ++nudgeSeq.current, dYaw: 0, dPitch: 0.14 })
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOrbitNudge({ id: ++nudgeSeq.current, dYaw: 0, dPitch: -0.14 })
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault()
      setZoom((z) => z + 0.18)
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault()
      setZoom((z) => z - 0.18)
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault()
      handleReset()
    } else if (e.key === '1') {
      onModeShortcut?.('tour')
    } else if (e.key === '2') {
      onModeShortcut?.('cutaway')
    } else if (e.key === '3') {
      onModeShortcut?.('explode')
    } else if (e.key === 'f' || e.key === 'F') {
      onToggleFlow?.()
    } else if (e.key === 'h' || e.key === 'H') {
      onToggleDock?.()
    }
  }

  const isDaylight = backdrop === 'daylight'
  const isLive3D = mounted && ownsGl && !failed
  const posterIsCutaway = mode === 'cutaway' || mode === 'explode'

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      onPointerDown={(e) => {
        if (softwareDeferred && !mounted && !failed && e.pointerType === 'mouse' && e.button === 0) {
          handleLoadInteractive3D()
        }
      }}
    >
      <img
        src={posterIsCutaway ? '/v2-hero-cutaway.webp' : '/v2-hero-poster.webp'}
        alt={posterIsCutaway ? 'MoldGuard hardware cutaway view' : 'MoldGuard hardware unit'}
        referrerPolicy="no-referrer"
        fetchPriority={eager ? 'high' : 'auto'}
        decoding={eager ? 'sync' : 'async'}
        data-print-still
        className={`v2-hero-poster-img select-none object-contain ${
          failed
            ? 'pointer-events-none absolute inset-0 h-full w-full px-3 pt-4 pb-11 sm:px-6 sm:pt-4 sm:pb-12'
            : loaded
              ? 'pointer-events-none hidden'
              : 'pointer-events-none absolute inset-0 h-full w-full px-2 pt-9 pb-12 opacity-100 sm:pb-14'
        }`}
      />

      <div
        ref={hostRef}
        tabIndex={isLive3D ? 0 : undefined}
        onKeyDown={handleKeyDown}
        data-model-loaded={loaded ? 'true' : 'false'}
        data-quiet-tips={quietPinnedTips ? 'true' : undefined}
        data-zoom={Math.round(zoom * 100)}
        className={`relative h-full w-full overflow-hidden cursor-grab select-none transition-opacity duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--v2-accent)] active:cursor-grabbing ${
          loaded || failed ? 'opacity-100' : 'opacity-0'
        } ${pinching ? 'touch-none' : 'touch-pan-y'}`}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && !armed) setArmed(true)
        }}
        role={isLive3D ? 'region' : undefined}
        aria-roledescription={isLive3D ? '3D hardware viewer' : undefined}
        aria-label={
          isLive3D
            ? `${viewerLabel}. Drag or use arrow keys to orbit, pinch or double-tap to zoom, double-click or press R to reset.`
            : undefined
        }
      >
        {mounted && ownsGl && !failed ? (
          <SceneBoundary onError={handleError}>
            <Suspense fallback={null}>
              <StudioScene
                active={active}
                onSelect={onSelect}
                mode={mode}
                cameraPreset={cameraPreset}
                storyPose={storyPose}
                finish={finish}
                backdrop={backdrop}
                showFlow={showFlow}
                autoSpin={autoSpin && !hovering && !isSoftwareGl}
                resetKey={resetKey}
                orbitNudge={orbitNudge}
                onDoubleClickReset={() => {
                  if (Date.now() - lastTouchAtRef.current < 600) return
                  handleReset()
                }}
                zoom={zoom}
                explodeAmount={explodeAmount}
                riskBand={riskBand}
                onLoaded={handleLoaded}
                onHoverHotspot={handleHover}
                onContextLost={handleContextLost}
                hotspots={hotspots}
                visibleHotspots={visibleHotspots}
                portal={hostRef as RefObject<HTMLElement>}
                visible={visible}
                isSoftwareGl={isSoftwareGl}
              />
            </Suspense>
          </SceneBoundary>
        ) : null}

        {/* Single stacked top-right group so Airflow legend and Zoom % never collide */}
        {!failed && (showFlow || (loaded && Math.abs(zoom - 1) > 0.04)) && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-3.5 right-4 z-10 flex flex-col items-end gap-1 text-[12px] font-medium ${
              isDaylight ? 'text-[#0f2744]' : 'text-[#eaf2fc]'
            }`}
          >
            {showFlow && (
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: isDaylight ? '#1d4ed8' : '#60a5fa' }}
                  />
                  Airflow
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: isDaylight ? '#177069' : '#5eead4' }}
                  />
                  Condensate
                </span>
              </div>
            )}
            {loaded && Math.abs(zoom - 1) > 0.04 && (
              <span className="font-mono v2-tabular">{Math.round(zoom * 100)}%</span>
            )}
          </div>
        )}

        {loaded && !failed && !isSoftwareGl && (
          <p
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-3 left-1/2 hidden -translate-x-1/2 text-[12.5px] whitespace-nowrap transition-opacity duration-200 md:block ${
              isDaylight ? 'text-[#2c4460]' : 'text-[#c4d8ee]'
            }`}
          >
            {armed
              ? 'Scroll, pinch, or double-tap to zoom · R to reset'
              : 'Drag to orbit · Pinch or double-tap to zoom'}
          </p>
        )}
      </div>

      {/* Quiet unboxed hardware specification readout anchored top-left (always visible including poster/software-GL state) */}
      {!failed && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-3 left-3.5 z-10 flex flex-col gap-0.5 font-mono text-[12px] leading-snug v2-tabular sm:top-3.5 sm:left-4 ${
            showFlow ? 'hidden sm:flex' : 'flex'
          } ${isDaylight ? 'text-[#0f2744]' : 'text-[#eaf2fc]'}`}
        >
          <span>
            Approx. {mm(MODEL_SIZE[0])} × {mm(MODEL_SIZE[1])} × {mm(MODEL_SIZE[2])} mm
          </span>
          <span className={isDaylight ? 'text-[#2c4460]' : 'text-[#c4d8ee]'}>
            1 L removable tank
          </span>
        </div>
      )}

      {/* Sibling click-to-load button for software GL devices so page renders immediately with zero stall */}
      {softwareDeferred && !mounted && !failed && (
        <button
          type="button"
          onClick={handleLoadInteractive3D}
          className={`absolute bottom-3.5 left-3.5 z-20 inline-flex min-h-[44px] items-center rounded-[10px] border px-4 text-[13px] font-medium whitespace-nowrap shadow-sm transition-colors sm:left-4 ${
            isDaylight
              ? 'border-[#8ea7c4] bg-white text-[#0f2744] shadow-sm hover:border-[#0f2744]'
              : 'border-[#8cc4ff]/45 bg-[#0e1f36] text-[#f2f7fe] hover:border-white hover:bg-[#1f54d6]'
          }`}
        >
          {loadButtonLabel}
        </button>
      )}

      {/* Truthful static specification bar when WebGL is unavailable */}
      {failed && (
        <p
          role="status"
          className={`absolute bottom-3 left-3.5 right-3.5 z-10 text-center font-mono text-[12px] v2-tabular ${
            isDaylight ? 'text-[#2f4763]' : 'text-[#c4d5e8]'
          }`}
        >
          Static technical view · Approx. {mm(MODEL_SIZE[0])} × {mm(MODEL_SIZE[1])} × {mm(MODEL_SIZE[2])} mm · Select parts from the index
        </p>
      )}

      {/* Sibling loading status OUTSIDE opacity-0 hostRef so users actually see loading status */}
      {mounted && !loaded && !failed && visible && (
        <span
          role="status"
          aria-live="polite"
          className={`pointer-events-none absolute bottom-3.5 left-1/2 z-20 -translate-x-1/2 rounded-[10px] border px-3.5 py-1.5 text-[12.5px] font-medium whitespace-nowrap ${
            isDaylight
              ? 'border-[#c2cfe0] bg-white text-[#0f2744]'
              : 'border-[#eaf2fc]/22 bg-[#0c1b30] text-[#eaf2fc]'
          }`}
        >
          Loading interactive 3D...
        </span>
      )}
    </div>
  )
}
