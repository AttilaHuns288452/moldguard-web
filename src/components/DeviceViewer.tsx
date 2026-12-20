import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { RotateCcw, RefreshCw, Maximize2, ZoomIn, ZoomOut } from 'lucide-react'
import type { PartId } from './parts'

const Scene = lazy(() => import('./DeviceScene'))

/**
 * Without this, a rejected GLB fetch (offline demo, CDN blip, 404, blocked Draco
 * decoder) propagates through Suspense and React unmounts the WHOLE page — the
 * hero, the copy, every section. Verified: blocking /moldguard.glb left
 * document.body with zero text. One boundary turns a dead site into a missing
 * 3D stage.
 */
class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onError() }
  render() { return this.state.failed ? null : this.props.children }
}

type Props = {
  /** hero mode hides the viewer chrome so the product is the only thing on show */
  chrome?: boolean
  /** show the interactive component dots (explorer) - off in the hero */
  hotspots?: boolean
  active: PartId | null
  onSelect: (id: PartId | null) => void
  autoSpin: boolean
  mode: 'tour' | 'explode'
  /** shift the framed centre in model units so the hero clears its readout card */
  nudgeX?: number
  /** tells the owning section that the interactive stage is unavailable */
  onFallback?: () => void
}

let webglProbe: boolean | null = null
/**
 * Cached WebGL probe. DeviceViewer calls it from its idle mount callback (never
 * during first render or in a scroll handler) and caches the result for the
 * session. */
function webglAvailable(): boolean {
  if (webglProbe !== null) return webglProbe
  if (typeof document === 'undefined') return true
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') ?? c.getContext('webgl')) as WebGLRenderingContext | null
    // Release the probe context straight away (browsers cap live contexts).
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    webglProbe = Boolean(gl)
  } catch { webglProbe = false }
  return webglProbe
}

/** 3D stage: lazy WebGL, real zoom, selection, graceful fallback. */
export default function DeviceViewer({ active, onSelect, autoSpin, mode, chrome = true, hotspots = true, nudgeX, onFallback }: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)
  const [visible, setVisible] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Start unknown, not failed: webglAvailable() creates a real GL context, and
  // doing that synchronously during the first render cost ~330-410 ms cold and
  // held back the hero image request. The IntersectionObserver below probes only
  // when the stage is within 200px of the viewport, so the fallback is still
  // resolved before it is ever on screen.
  const [failed, setFailed] = useState(false)
  const fallbackRef = useRef(onFallback)
  useEffect(() => { fallbackRef.current = onFallback })
  const [resetKey, setResetKey] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [hovering, setHovering] = useState(false)
  const [armed, setArmed] = useState(false)
  const alive = useRef(true)
  const idleMount = useRef<number | null>(null)
  const timedMount = useRef<number | null>(null)
  // DeviceScene's setup effect depends on these, so an inline arrow re-ran the
  // whole GLB import + material build on every zoom step and hover. Stable
  // identities keep setup to once per model.
  const handleLoaded = useCallback(() => { if (alive.current) setLoaded(true) }, [])
  const handleError = useCallback(() => { if (alive.current) setFailed(true) }, [])
  const handleHover = useCallback(() => { if (alive.current) setHovering(true) }, [])

  // Mount lazily (first time it comes near the viewport) but keep tracking
  // visibility afterwards: this stage and the hero stage are both real WebGL
  // contexts, and leaving both rendering off-screen halved the frame rate for
  // whichever one the user was actually looking at. Cancel the deferred mount
  // on route teardown so a stale callback cannot create a Canvas after its host
  // has gone away.
  useEffect(() => {
    const el = hostRef.current
    if (!el) return
    let disposed = false
    let scheduled = false
    const win = window as unknown as {
      requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    const mount = () => {
      idleMount.current = null
      timedMount.current = null
      if (disposed) return
      // Probe WebGL only here, off the first-render AND scroll critical paths:
      // a cold GL context cost 327-412 ms and held the hero image request back
      // until ~430 ms (LCP ~920 ms). The stage is still off screen when this
      // resolves, so the fallback is right before it is seen.
      if (!webglAvailable()) { setFailed(true); return }
      setMounted(true)
    }
    const scheduleMount = () => {
      if (disposed || scheduled) return
      scheduled = true
      if (win.requestIdleCallback) {
        idleMount.current = win.requestIdleCallback(mount, { timeout: 1200 })
      } else {
        timedMount.current = window.setTimeout(mount, 300)
      }
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (disposed) return
        const shown = entries.some((e) => e.isIntersecting)
        setVisible(shown)
        if (shown) scheduleMount()
      },
      // a little slack so the model is ready before it is centred on screen
      { rootMargin: '200px' },
    )
    io.observe(el)
    return () => {
      disposed = true
      alive.current = false
      io.disconnect()
      if (idleMount.current !== null) {
        win.cancelIdleCallback?.(idleMount.current)
        idleMount.current = null
      }
      if (timedMount.current !== null) {
        window.clearTimeout(timedMount.current)
        timedMount.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (failed) fallbackRef.current?.()
  }, [failed])

  useEffect(() => {
    if (!hovering) return
    const t = setTimeout(() => setHovering(false), 1400)
    return () => clearTimeout(t)
  }, [hovering])

  // Zoom. Clicking the stage "arms" it first so the page scroll is never
  // hijacked: before activation the wheel is ignored entirely and a two-finger
  // gesture does not swallow vertical panning. Escape or a click outside disarms.
  useEffect(() => {
    const el = hostRef.current
    if (!el) return
    const clamp = (z: number) => Math.min(2.4, Math.max(0.55, z))
    const onWheel = (e: WheelEvent) => {
      if (!armed) return
      if (!e.ctrlKey && Math.abs(e.deltaY) < 2) return
      e.preventDefault()
      setZoom((z) => clamp(z - e.deltaY * 0.0016))
    }
    let pinchStart: number | null = null
    const onTouchStart = (e: TouchEvent) => {
      if (!armed || e.touches.length !== 2) return
      pinchStart = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY)
    }
    const onTouchMove = (e: TouchEvent) => {
      if (!armed || e.touches.length !== 2 || pinchStart === null) return
      const d = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY)
      setZoom((z) => clamp(z * (d / pinchStart!)))
      pinchStart = d
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setArmed(false) }
    const onDocDown = (e: PointerEvent) => {
      if (armed && !el.contains(e.target as Node)) setArmed(false)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('touchstart', onTouchStart, { passive: true })
    el.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDocDown)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDocDown)
    }
  }, [])

  return (
    <div className="relative h-full w-full">
      {/* Print only (see @media print in app.css): a WebGL canvas never composites
          into a printed page, so both stages printed as empty gradient blocks. This
          still shows the product in its place; on screen it is `hidden`. */}
      <img
        src="/pod-meet.webp"
        alt="MoldGuard shown as a still product photo"
        decoding="async"
        data-print-still
        // Also the real fallback on devices without WebGL: a product photo beats
        // an empty stage, and the parts list beside it still explains the unit.
        className={failed ? 'pointer-events-none absolute inset-0 h-full w-full select-none object-contain' : 'hidden h-full w-full object-contain'}
      />
      <div
        ref={hostRef}
        data-model-loaded={loaded ? 'true' : 'false'}
        className={`relative h-full w-full ${armed ? 'touch-none' : 'touch-pan-y'}`}
        onClick={() => { if (!armed) setArmed(true) }}
        role={failed ? undefined : 'application'}
        aria-label={failed ? undefined : 'Interactive 3D model of the MoldGuard assembly. Drag to orbit, scroll to zoom, and select a component to read about it.'}
      >
        {mounted && !failed ? (
          <SceneBoundary onError={handleError}>
          <Suspense fallback={null}>
            <Scene
              active={active}
              onSelect={onSelect}
              mode={mode}
              autoSpin={autoSpin && !hovering}
              resetKey={resetKey}
              zoom={zoom}
              onLoaded={handleLoaded}
              onHoverHotspot={handleHover}
              hotspots={hotspots}
              nudgeX={nudgeX}
              portal={hostRef as RefObject<HTMLElement>}
              visible={visible}
            />
          </Suspense>
          </SceneBoundary>
        ) : null}

        {!loaded && !failed && visible && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
            <div className="device-silhouette h-[56%] w-[20%] min-h-[180px] min-w-[56px] rounded-soft border border-line-hi/70 bg-gradient-to-b from-white to-[#efece7]" />
            <span className="text-[0.75rem] font-semibold tracking-[0.14em] text-ink-2 uppercase">Preparing the 3D view</span>
          </div>
        )}

      </div>

      {/* No separate "select to explore" pill: the control bar below already
          carries that instruction, and in the hero (chrome={false}) the stage is
          deliberately bare. Two copies of the same hint read as a mistake. */}

      {chrome && !failed && (
        <div className="pointer-events-auto absolute inset-x-0 bottom-0 flex items-center justify-between px-2 pb-1">
          <span className="pointer-events-none text-[12px] leading-snug text-ink-3">
            {loaded ? 'Select to explore · drag to orbit' : ''}
          </span>
          <div className="flex items-center gap-0.5">
            <button type="button" onClick={() => setZoom((z) => Math.min(2.4, z + 0.18))}
              className="grid size-11 place-items-center rounded-full border border-line bg-card/80 text-ink-2 shadow-sm transition-colors hover:bg-card hover:text-ink"
              aria-label="Zoom in">
              <ZoomIn className="size-4" strokeWidth={1.9} />
            </button>
            <button type="button" onClick={() => setZoom((z) => Math.max(0.55, z - 0.18))}
              className="grid size-11 place-items-center rounded-full border border-line bg-card/80 text-ink-2 shadow-sm transition-colors hover:bg-card hover:text-ink"
              aria-label="Zoom out">
              <ZoomOut className="size-4" strokeWidth={1.9} />
            </button>
            <button type="button" onClick={() => { onSelect(null); setZoom(1); setResetKey((k) => k + 1) }}
              className="grid size-11 place-items-center rounded-full border border-line bg-card/80 text-ink-2 shadow-sm transition-colors hover:bg-card hover:text-ink"
              aria-label="Reset the view">
              <RotateCcw className="size-3.5" strokeWidth={1.9} />
            </button>
            <button type="button" onClick={() => setResetKey((k) => k + 1)}
              className="grid size-11 place-items-center rounded-full border border-line bg-card/80 text-ink-2 shadow-sm transition-colors hover:bg-card hover:text-ink md:hidden"
              aria-label="Recentre">
              <RefreshCw className="size-3.5" strokeWidth={1.9} />
            </button>
            <button type="button"
              onClick={() => hostRef.current?.parentElement?.requestFullscreen?.().catch(() => {})}
              className="hidden size-11 place-items-center rounded-full border border-line bg-card/80 text-ink-2 shadow-sm transition-colors hover:bg-card hover:text-ink md:grid"
              aria-label="View the model fullscreen">
              <Maximize2 className="size-4" strokeWidth={1.9} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
