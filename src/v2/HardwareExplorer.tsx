import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Compass,
  Minus,
  Plus,
  RotateCcw,
  Wind,
} from 'lucide-react'
import V2DeviceViewer from './V2DeviceViewer'
import type { V2StoryPose, V2ViewerMode } from './V2DeviceScene'
import { MODEL_SIZE, PARTS, PART_BY_ID, PART_NO, type PartId } from '../components/parts'
import { V2_PARTS_META } from './v2Parts'
import { MODE_OPTIONS, ZOOM_MAX, ZOOM_MIN, clampZoom, mm } from './v2ViewerConfig'
import { PARTS_TRUST, type Band } from '../content'
import { useReducedMotion } from '../lib/motion'
import type { V2Theme } from './V2App'

export type HardwareExternalFocus = {
  stepIndex: number
  partId?: PartId | null
  seq: number
}

type Props = {
  theme: V2Theme
  riskBand: Band
  externalFocus?: HardwareExternalFocus | null
}

type Category = 'all' | 'sensing' | 'cooling' | 'control' | 'enclosure'
type PanelMode = 'story' | 'explore'

const CATEGORY_MAP: Record<PartId, Exclude<Category, 'all'>> = {
  sensor: 'sensing',
  display: 'sensing',
  buzzer: 'sensing',
  peltier: 'cooling',
  heatsink: 'cooling',
  fan: 'cooling',
  controller: 'control',
  relay: 'control',
  audio: 'control',
  usb: 'control',
  misc: 'enclosure',
  enclosure: 'enclosure',
}

const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'sensing', label: 'Sensing' },
  { id: 'cooling', label: 'Cooling' },
  { id: 'control', label: 'Control' },
  { id: 'enclosure', label: 'Enclosure' },
]

type StoryStep = {
  id: string
  n: string
  short: string
  kicker: string
  title: string
  body: string
  mode: V2ViewerMode
  active: PartId | null
  flow: boolean
  pose: V2StoryPose
  related: PartId[]
}

const STORY_STEPS: StoryStep[] = [
  {
    id: 'enclosure',
    n: '01',
    short: 'Chassis',
    kicker: 'Compact chassis',
    title: 'Built for one small enclosed room.',
    body: 'At approx. 318 × 255 × 159 mm, MoldGuard sits on a shelf or tabletop with front air intake, rear exhaust, and a compact status display up front.',
    mode: 'tour',
    active: null,
    flow: false,
    pose: { yaw: -0.62, pitch: 0.16, keepContext: true },
    related: ['enclosure', 'display'],
  },
  {
    id: 'sensing',
    n: '02',
    short: 'Sensing',
    kicker: 'Continuous sensing',
    title: 'Humidity, temperature, and tank fill level.',
    body: 'Room sensors monitor ambient humidity and temperature continuously, while fill-level sensing watches the 1 L reservoir and alerts you before it fills.',
    mode: 'cutaway',
    active: 'sensor',
    flow: false,
    pose: { yaw: 0.85, pitch: 0.24, keepContext: true },
    related: ['sensor', 'buzzer'],
  },
  {
    id: 'control',
    n: '03',
    short: 'Control',
    kicker: 'Logic & switching',
    title: 'Turns readings into a decision, then switches power.',
    body: 'The controller board evaluates the Mold Risk Index locally. When sustained dampness crosses the active band, the relay switching module engages the cooling stack.',
    mode: 'cutaway',
    active: 'controller',
    flow: false,
    pose: { yaw: -1.95, pitch: 0.2, keepContext: true },
    related: ['controller', 'relay', 'usb'],
  },
  {
    id: 'cooling',
    n: '04',
    short: 'Cooling',
    kicker: 'Cooling stack & airflow',
    title: 'Circulation fan moves damp air across chilled fins.',
    body: 'The axial circulation fan draws room air across aluminum heatsink fins bonded to the thermoelectric cooling stack, condensing excess moisture into the bottom tank.',
    mode: 'cutaway',
    active: 'fan',
    flow: true,
    pose: { yaw: 2.38, pitch: 0.22, keepContext: true },
    related: ['fan', 'heatsink', 'peltier'],
  },
  {
    id: 'explode',
    n: '05',
    short: 'Exploded',
    kicker: 'Exploded assembly',
    title: '12 labeled assembly groups.',
    body: 'Every modeled sensor, cooling stack, control board, bracket, and enclosure panel separates cleanly on the 3D stage so you can inspect how the system fits together.',
    mode: 'explode',
    active: null,
    flow: true,
    pose: { yaw: -0.58, pitch: 0.28, keepContext: true },
    related: ['misc', 'enclosure', 'audio'],
  },
]

export default function HardwareExplorer({
  theme,
  riskBand,
  externalFocus = null,
}: Props) {
  const reducedMotion = useReducedMotion()
  const [panelMode, setPanelMode] = useState<PanelMode>('story')
  const [storyIndex, setStoryIndex] = useState(0)
  const [active, setActive] = useState<PartId | null>(null)
  const [category, setCategory] = useState<Category>('all')
  const [mode, setMode] = useState<V2ViewerMode>('cutaway')
  const [explodePct, setExplodePct] = useState(0)
  const [showFlow, setShowFlow] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [resetKey, setResetKey] = useState(0)
  const [openTrust, setOpenTrust] = useState<string | null>(PARTS_TRUST.rows[0]?.n ?? null)
  const [fallback, setFallback] = useState(false)
  const [userInteracted3D, setUserInteracted3D] = useState(false)
  const [announce, setAnnounce] = useState('')
  const lastExternalSeqRef = useRef<number | null>(null)
  const storyScrollLockUntilRef = useRef(0)

  const chapterRefs = useRef<(HTMLDivElement | null)[]>([])

  // Handle 1-click "Inspect in 3D" handoffs from ProductFilm reliably inside an effect
  useEffect(() => {
    if (!externalFocus || externalFocus.seq === lastExternalSeqRef.current) return
    lastExternalSeqRef.current = externalFocus.seq
    setUserInteracted3D(true)
    const clampedIdx = Math.max(0, Math.min(STORY_STEPS.length - 1, externalFocus.stepIndex))
    if (externalFocus.partId) {
      setPanelMode('explore')
      setActive(externalFocus.partId)
      setMode('cutaway')
      setExplodePct(0)
      setShowFlow(clampedIdx === 3)
      setZoom(1)
      setAnnounce(`Inspecting ${V2_PARTS_META[externalFocus.partId].name} in 3D`)
    } else if (clampedIdx === 4) {
      setPanelMode('explore')
      setActive(null)
      setMode('explode')
      setExplodePct(100)
      setShowFlow(true)
      setZoom(1)
      setAnnounce('Opened exploded 3D assembly view')
    } else {
      setPanelMode('story')
      setStoryIndex(clampedIdx)
      setActive(null)
      setZoom(1)
      setAnnounce(`Opened layer ${STORY_STEPS[clampedIdx].n}: ${STORY_STEPS[clampedIdx].kicker}`)
    }
  }, [externalFocus])

  const currentStep = STORY_STEPS[storyIndex]
  const effectiveMode: V2ViewerMode = panelMode === 'story' ? currentStep.mode : mode
  const effectiveActive: PartId | null = panelMode === 'story' ? currentStep.active : active
  const effectiveFlow = panelMode === 'story' ? currentStep.flow : showFlow
  const effectiveExplode =
    panelMode === 'story' ? (currentStep.mode === 'explode' ? 1 : 0) : explodePct / 100
  const effectivePose = panelMode === 'story' ? currentStep.pose : null
  const stageBackdrop = theme === 'dark' ? 'studio' : 'daylight'

  // Keep desktop scroll-linked chapter switching active even under reduced motion
  // (V2DeviceScene handles reduced motion by avoiding smooth glides/inertia)
  useEffect(() => {
    if (panelMode !== 'story') return
    if (typeof window === 'undefined' || window.innerWidth < 1024) return
    const io = new IntersectionObserver(
      (entries) => {
        if (Date.now() < storyScrollLockUntilRef.current) return
        const hit = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (!hit) return
        const idx = Number((hit.target as HTMLElement).dataset.stepIdx)
        if (!Number.isNaN(idx)) setStoryIndex(idx)
      },
      { rootMargin: '-28% 0px -42% 0px', threshold: [0.15, 0.4, 0.7] },
    )

    for (const el of chapterRefs.current) {
      if (el) io.observe(el)
    }
    return () => io.disconnect()
  }, [panelMode])

  const enterExploreWith = (
    id: PartId | null,
    nextMode?: V2ViewerMode,
    nextFlow?: boolean,
  ) => {
    const wasStory = panelMode === 'story'
    const resolvedMode = nextMode ?? effectiveMode
    const resolvedFlow = nextFlow ?? effectiveFlow
    setUserInteracted3D(true)
    setPanelMode('explore')
    setActive(id)
    setMode(resolvedMode)
    setExplodePct(resolvedMode === 'explode' ? 100 : 0)
    setShowFlow(resolvedFlow)
    if (wasStory) {
      setAnnounce('Switched to Explorer mode to inspect custom hardware settings')
    }
  }

  const handleToggleFlow = () => {
    const nextFlow = !effectiveFlow
    // Preserve Exploded view when toggling airflow; only upgrade 'tour' -> 'cutaway'
    const nextMode: V2ViewerMode =
      nextFlow && effectiveMode === 'tour' ? 'cutaway' : effectiveMode
    enterExploreWith(effectiveActive, nextMode, nextFlow)
  }

  const handleReset = () => {
    if (panelMode === 'story') {
      setStoryIndex(0)
      setZoom(1)
      setResetKey((k) => k + 1)
      setAnnounce('Reset 3D camera to Layer 01')
      return
    }
    setActive(null)
    setZoom(1)
    setExplodePct(0)
    setMode('cutaway')
    setShowFlow(false)
    setResetKey((k) => k + 1)
  }

  const filteredParts = useMemo(
    () => (category === 'all' ? PARTS : PARTS.filter((p) => CATEGORY_MAP[p.id] === category)),
    [category],
  )

  const selected = active ? PART_BY_ID[active] : null

  const stepPart = (dir: 1 | -1) => {
    const pool = filteredParts.length ? filteredParts : PARTS
    if (!active) {
      setActive(pool[0].id)
      return
    }
    const i = pool.findIndex((p) => p.id === active)
    const next = pool[(i + dir + pool.length) % pool.length]
    setActive(next.id)
  }

  const selectStoryStep = (idx: number, scroll = false) => {
    setUserInteracted3D(true)
    setStoryIndex(idx)
    setZoom(1)
    storyScrollLockUntilRef.current = Date.now() + 900
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      const el = chapterRefs.current[idx]
      if (el) {
        const r = el.getBoundingClientRect()
        const outOfComfortBand = r.top < 80 || r.bottom > window.innerHeight - 60
        if (scroll || outOfComfortBand) {
          el.scrollIntoView({
            behavior: reducedMotion ? 'instant' : 'smooth',
            block: 'center',
          })
        }
      }
    }
  }

  return (
    <section
      id="v2-hardware"
      className="v2-section bg-[var(--v2-bg)] text-[var(--v2-ink)] transition-colors duration-200"
    >
      <div className="v2-shell">
        <span className="sr-only" role="status" aria-live="polite">
          {announce}
        </span>

        {/* Section Header + Mode Switcher */}
        <div className="flex flex-col gap-3.5 border-b border-[var(--v2-line)] pb-4 lg:flex-row lg:items-end lg:justify-between lg:gap-5 lg:pb-6">
          <div className="max-w-[600px]">
            <p className="font-mono text-[12px] font-medium tracking-[0.12em] text-[var(--v2-accent)] uppercase">
              03 · Interactive 3D Assembly
            </p>
            <h2 className="v2-h2 mt-2">Look inside before you trust it.</h2>
            <p className="mt-3 text-[15.5px] leading-[1.6] text-[var(--v2-ink-2)]">
              {fallback
                ? 'Read through the five layers beside the technical view, or switch to Explore 12 parts to inspect each assembly group.'
                : 'Scroll through the five layers beside the sticky 3D model, or switch to Explore 12 parts to isolate each assembly group.'}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div
              role="group"
              aria-label="Hardware explorer mode"
              className="grid w-full grid-cols-2 rounded-[6px] border border-[var(--v2-line-hi)] bg-[var(--v2-surface)] p-0.5 sm:inline-flex sm:w-auto"
            >
            <button
              type="button"
              aria-pressed={panelMode === 'story'}
              onClick={() => {
                setPanelMode('story')
                setActive(null)
              }}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[5px] px-3 text-[13px] font-medium whitespace-nowrap transition-colors sm:px-4 ${
                panelMode === 'story'
                  ? 'bg-[var(--v2-inv-bg)] text-[var(--v2-inv-ink)]'
                  : 'text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]'
              }`}
            >
              <BookOpen className="hidden size-3.5 sm:block" strokeWidth={2} aria-hidden="true" />
              <span>Guided layers</span>
            </button>
            <button
              type="button"
              aria-pressed={panelMode === 'explore'}
              onClick={() => enterExploreWith(currentStep.active, currentStep.mode, currentStep.flow)}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[5px] px-3 text-[13px] font-medium whitespace-nowrap transition-colors sm:px-4 ${
                panelMode === 'explore'
                  ? 'bg-[var(--v2-inv-bg)] text-[var(--v2-inv-ink)]'
                  : 'text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]'
              }`}
            >
              <Compass className="hidden size-3.5 sm:block" strokeWidth={2} aria-hidden="true" />
              <span>Explore 12 parts</span>
            </button>
          </div>
          </div>
        </div>

        {/* Main Blueprint Split: Sticky 3D Stage (Sole WebGL Context) + Hairline Chapters / 12-Part Index */}
        <div className="mt-4 grid items-start gap-5 lg:mt-6 lg:grid-cols-12 lg:gap-10">
          {/* Left 7 cols: Sticky Architectural 3D Stage + Precision Control Dock */}
          <div className="overflow-hidden rounded-[8px] border border-[var(--v2-line)] bg-[var(--v2-card)] lg:sticky lg:top-[84px] lg:col-span-7">
            <div
              className={`${
                stageBackdrop === 'daylight' ? 'v2-studio-daylight' : 'v2-studio-stage'
              } relative w-full overflow-hidden ${
                fallback
                  ? 'aspect-[4/3]'
                  : 'h-[280px] sm:h-[420px] lg:h-[clamp(390px,54vh,500px)]'
              }`}
            >
              <V2DeviceViewer
                active={effectiveActive}
                onSelect={(id) => {
                  if (id) enterExploreWith(id)
                  else setActive(null)
                }}
                autoSpin={false}
                mode={effectiveMode}
                storyPose={effectivePose}
                backdrop={stageBackdrop}
                showFlow={effectiveFlow}
                zoom={zoom}
                explodeAmount={effectiveExplode}
                riskBand={riskBand}
                onZoomChange={setZoom}
                onModeShortcut={(m) =>
                  enterExploreWith(
                    m === 'tour' ? null : effectiveActive,
                    m,
                    m === 'tour' ? false : effectiveFlow,
                  )
                }
                onToggleFlow={handleToggleFlow}
                onRequestReset={handleReset}
                resetKey={resetKey}
                hotspots={panelMode === 'explore' || Boolean(currentStep.related.length)}
                visibleHotspots={panelMode === 'story' ? currentStep.related : undefined}
                forceMount={userInteracted3D}
                loadButtonLabel="Open interactive 3D cutaway"
                onFallback={() => setFallback(true)}
              />
            </div>

            {!fallback && (
              <div className="space-y-2.5 border-t border-[var(--v2-line)] bg-[var(--v2-card)] px-3 py-3 sm:px-4">
                {/* Primary Row: Mode Segmented Control + Airflow + Zoom/Reset */}
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                  <div
                    role="group"
                    aria-label="3D view mode"
                    className="grid w-full grid-cols-3 rounded-[6px] border border-[var(--v2-line)] bg-[var(--v2-surface)] p-0.5 sm:inline-flex sm:w-auto"
                  >
                    {MODE_OPTIONS.map(({ id, label }) => {
                      const activeBtn = effectiveMode === id
                      return (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={activeBtn}
                          onClick={() =>
                            enterExploreWith(
                              id === 'tour' ? null : effectiveActive,
                              id,
                              id === 'tour' ? false : effectiveFlow,
                            )
                          }
                          className={`min-h-[44px] rounded-[5px] px-2.5 text-[12.5px] font-medium whitespace-nowrap transition-colors sm:px-3.5 sm:text-[13px] ${
                            activeBtn
                              ? 'bg-[var(--v2-inv-bg)] text-[var(--v2-inv-ink)]'
                              : 'text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]'
                          }`}
                        >
                          {label}
                        </button>
                      )
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                    <button
                      type="button"
                      aria-pressed={effectiveFlow}
                      onClick={handleToggleFlow}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] border px-3 text-[13px] font-medium whitespace-nowrap transition-colors ${
                        effectiveFlow
                          ? 'border-[var(--v2-accent-btn)] bg-[var(--v2-accent-btn)] text-white'
                          : 'border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink)] hover:border-[var(--v2-ink)]'
                      }`}
                    >
                      <Wind className="size-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>Airflow</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <div
                        role="group"
                        aria-label="Hardware model zoom"
                        className="inline-flex items-center rounded-[6px] border border-[var(--v2-line)] bg-[var(--v2-surface)]"
                      >
                        <button
                          type="button"
                          aria-label="Zoom out"
                          disabled={zoom <= ZOOM_MIN + 0.01}
                          onClick={() => {
                            setUserInteracted3D(true)
                            setZoom((z) => clampZoom(Number((z - 0.2).toFixed(2))))
                          }}
                          className="grid size-11 place-items-center text-[var(--v2-ink)] transition-colors hover:bg-[var(--v2-card)] disabled:opacity-40"
                        >
                          <Minus className="size-4" strokeWidth={2} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label="Zoom in"
                          disabled={zoom >= ZOOM_MAX - 0.01}
                          onClick={() => {
                            setUserInteracted3D(true)
                            setZoom((z) => clampZoom(Number((z + 0.2).toFixed(2))))
                          }}
                          className="grid size-11 place-items-center border-l border-[var(--v2-line)] text-[var(--v2-ink)] transition-colors hover:bg-[var(--v2-card)] disabled:opacity-40"
                        >
                          <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                        </button>
                      </div>
                      <button
                        type="button"
                        aria-label="Reset hardware view"
                        onClick={handleReset}
                        className="grid size-11 place-items-center rounded-[6px] border border-[var(--v2-line)] bg-[var(--v2-surface)] text-[var(--v2-ink)] transition-colors hover:border-[var(--v2-ink)]"
                      >
                        <RotateCcw className="size-4" strokeWidth={2} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Explode layers fader */}
                <div className="flex items-center gap-3 border-t border-[var(--v2-line)] pt-2">
                  <label
                    htmlFor="v2-explode"
                    className="shrink-0 text-[13px] font-medium text-[var(--v2-ink-2)]"
                  >
                    Explode layers
                  </label>
                  <input
                    id="v2-explode"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={Math.round(effectiveExplode * 100)}
                    onChange={(e) => {
                      const val = Number(e.target.value)
                      setUserInteracted3D(true)
                      setPanelMode('explore')
                      setActive(effectiveActive)
                      setShowFlow(effectiveFlow)
                      setExplodePct(val)
                      setMode(val > 4 ? 'explode' : 'cutaway')
                    }}
                    aria-valuetext={`${Math.round(effectiveExplode * 100)} percent exploded`}
                    className="v2-slider"
                    style={
                      { '--v2-pct': `${Math.round(effectiveExplode * 100)}%` } as CSSProperties
                    }
                  />
                  <span className="w-[42px] shrink-0 text-right font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
                    {Math.round(effectiveExplode * 100)}%
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right 5 cols: Guided Scroll Chapters OR 12-Part Index */}
          {panelMode === 'story' ? (
            <div className="min-w-0 lg:col-span-5">
              {/* Mobile horizontal snap-scroll chapter rail */}
              <div
                role="group"
                aria-label="Hardware breakdown layers"
                className="v2-no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto border-b border-[var(--v2-line)] pb-2 snap-x lg:hidden"
              >
                {STORY_STEPS.map((s, idx) => {
                  const isOn = idx === storyIndex
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={isOn}
                      onClick={() => selectStoryStep(idx)}
                      className={`inline-flex min-h-[44px] shrink-0 snap-start items-center gap-2 rounded-[6px] border px-3 text-[13px] font-medium whitespace-nowrap transition-colors ${
                        isOn
                          ? 'border-[var(--v2-inv-bg)] bg-[var(--v2-inv-bg)] text-[var(--v2-inv-ink)]'
                          : 'border-[var(--v2-line)] bg-[var(--v2-surface)] text-[var(--v2-ink-2)]'
                      }`}
                    >
                      <span className="font-mono text-[12px] v2-tabular">{s.n}</span>
                      <span>{s.short}</span>
                    </button>
                  )
                })}
              </div>

              {/* Desktop quiet chapter progress bar */}
              <div className="mb-1 hidden items-center justify-between border-b border-[var(--v2-line)] pb-2.5 lg:flex">
                <span className="font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
                  Layer {currentStep.n} / 0{STORY_STEPS.length}
                </span>
                <div className="flex items-center">
                  {STORY_STEPS.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Jump to layer ${s.n}: ${s.kicker}`}
                      aria-pressed={idx === storyIndex}
                      onClick={() => selectStoryStep(idx, true)}
                      className="group grid size-11 place-items-center focus-visible:outline-2 focus-visible:outline-[var(--v2-accent)] focus-visible:outline-offset-[-4px]"
                    >
                      <span
                        aria-hidden="true"
                        className={`block h-[2px] transition-all ${
                          idx === storyIndex
                            ? 'w-6 bg-[var(--v2-accent)]'
                            : 'w-2.5 bg-[var(--v2-line-hi)] group-hover:bg-[var(--v2-ink-3)]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Mobile single active chapter */}
              <div className="mt-4 lg:hidden">
                <p className="font-mono text-[12px] font-medium text-[var(--v2-accent)] v2-tabular">
                  {currentStep.n} · {currentStep.kicker}
                </p>
                <h3 className="mt-1.5 font-display text-[22px] leading-[1.15] font-[650] text-[var(--v2-ink)]">
                  {currentStep.title}
                </h3>
                <p className="mt-2.5 text-[15px] leading-[1.6] text-[var(--v2-ink-2)]">
                  {currentStep.body}
                </p>
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-[var(--v2-line)] pt-2">
                  {currentStep.related.map((pid) => (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => enterExploreWith(pid, currentStep.mode === 'explode' ? 'explode' : 'cutaway')}
                      className="inline-flex min-h-[44px] items-center gap-1.5 border-b border-transparent text-[13px] font-medium text-[var(--v2-ink)] transition-colors hover:border-[var(--v2-accent)] hover:text-[var(--v2-accent)]"
                    >
                      <span className="font-mono text-[12px] text-[var(--v2-accent)]">{PART_NO[pid]}</span>
                      <span>{V2_PARTS_META[pid].name}</span>
                    </button>
                  ))}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[var(--v2-line)] pt-3">
                  <button
                    type="button"
                    disabled={storyIndex === 0}
                    onClick={() => selectStoryStep(Math.max(0, storyIndex - 1))}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] border border-[var(--v2-line-hi)] px-3.5 text-[13px] font-medium text-[var(--v2-ink)] disabled:opacity-40"
                  >
                    <ArrowLeft className="size-3.5" strokeWidth={2} aria-hidden="true" />
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      storyIndex < STORY_STEPS.length - 1
                        ? selectStoryStep(storyIndex + 1)
                        : enterExploreWith(PARTS[0].id, 'explode')
                    }
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] bg-[var(--v2-inv-bg)] px-4 text-[13px] font-medium text-[var(--v2-inv-ink)]"
                  >
                    {storyIndex < STORY_STEPS.length - 1 ? 'Next layer' : 'Explore all 12'}
                    <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Desktop unboxed hairline chapters with architectural left accent indicator */}
              <div className="hidden divide-y divide-[var(--v2-line)] border-b border-[var(--v2-line)] lg:block">
                {STORY_STEPS.map((s, idx) => {
                  const isActive = idx === storyIndex
                  return (
                    <div
                      key={s.id}
                      ref={(el) => {
                        chapterRefs.current[idx] = el
                      }}
                      data-step-idx={idx}
                      className={`border-l-2 py-3 pr-3 pl-4 transition-colors ${
                        isActive
                          ? 'border-l-[var(--v2-accent)] bg-[var(--v2-surface)]/55'
                          : 'border-l-transparent hover:border-l-[var(--v2-line-hi)]'
                      }`}
                    >
                      <h3 className="m-0">
                        <button
                          type="button"
                          aria-current={isActive ? 'step' : undefined}
                          onClick={() => selectStoryStep(idx)}
                          className="group block min-h-[44px] w-full py-0.5 text-left focus-visible:outline-2 focus-visible:outline-[var(--v2-accent)] focus-visible:outline-offset-2"
                        >
                          <span className="flex items-center justify-between gap-3">
                            <span
                              className={`font-mono text-[12px] leading-snug v2-tabular transition-colors ${
                                isActive
                                  ? 'font-semibold text-[var(--v2-accent)]'
                                  : 'text-[var(--v2-ink-3)] group-hover:text-[var(--v2-accent)]'
                              }`}
                            >
                              {s.n} · {s.kicker}
                            </span>
                            {s.flow && (
                              <span className="font-mono text-[12px] font-medium text-[var(--v2-safe)]">
                                Airflow active
                              </span>
                            )}
                          </span>
                          <span
                            className={`mt-1.5 block font-display text-[19.5px] leading-[1.18] font-[650] tracking-[-0.02em] transition-colors ${
                              isActive
                                ? 'text-[var(--v2-ink)]'
                                : 'text-[var(--v2-ink-2)] group-hover:text-[var(--v2-ink)]'
                            }`}
                          >
                            {s.title}
                          </span>
                        </button>
                      </h3>
                      <p className="mt-1.5 text-[14px] leading-[1.56] text-[var(--v2-ink-2)]">
                        {s.body}
                      </p>

                      <div className="mt-1.5 flex flex-wrap gap-x-3.5 gap-y-0">
                        {s.related.map((pid) => (
                          <button
                            key={pid}
                            type="button"
                            onClick={() => enterExploreWith(pid, s.mode === 'explode' ? 'explode' : 'cutaway')}
                            className="inline-flex min-h-[44px] items-center gap-1 text-[12.5px] font-medium text-[var(--v2-ink)] whitespace-nowrap underline-offset-4 transition-colors hover:text-[var(--v2-accent)] hover:underline"
                          >
                            <span className="font-mono text-[12px] text-[var(--v2-accent)]">
                              {PART_NO[pid]}
                            </span>
                            <span>{V2_PARTS_META[pid].name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            /* Free 12-Part Technical Index */
            <div className="flex min-w-0 flex-col lg:col-span-5">
              <div className="border-b border-[var(--v2-line)] pb-5">
                {selected ? (
                  <div>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-[13px] font-medium text-[var(--v2-accent)]">
                        Selected · {CATEGORIES.find((c) => c.id === CATEGORY_MAP[selected.id])?.label}
                      </p>
                      <p className="font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
                        Approx. {mm(selected.size[0])}×{mm(selected.size[1])}×{mm(selected.size[2])} mm
                      </p>
                    </div>
                    <h3 className="mt-2 font-display text-[23px] leading-tight font-[650] text-[var(--v2-ink)]">
                      {V2_PARTS_META[selected.id].name}
                    </h3>
                    <p className="mt-2.5 text-[14.5px] leading-relaxed text-[var(--v2-ink-2)]">
                      {V2_PARTS_META[selected.id].what}
                    </p>
                    <p className="mt-2.5 text-[14.5px] leading-relaxed font-medium text-[var(--v2-ink)]">
                      {V2_PARTS_META[selected.id].role}
                    </p>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-[13px] font-medium text-[var(--v2-accent)]">
                        Complete assembly
                      </p>
                      <p className="font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
                        Approx. {mm(MODEL_SIZE[0])}×{mm(MODEL_SIZE[1])}×{mm(MODEL_SIZE[2])} mm
                      </p>
                    </div>
                    <h3 className="mt-2 font-display text-[23px] leading-tight font-[650] text-[var(--v2-ink)]">
                      12 labeled assembly groups
                    </h3>
                    <p className="mt-2.5 text-[14.5px] leading-relaxed text-[var(--v2-ink-2)]">
                      {fallback
                        ? 'Select any numbered component below to inspect its measured size and role in the assembly.'
                        : 'Drag the Explode layers slider or select any numbered component below to isolate and inspect it on the 3D stage.'}
                    </p>
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between border-t border-[var(--v2-line)] pt-4">
                  <span className="font-mono text-[13px] text-[var(--v2-ink-3)] v2-tabular">
                    {active ? `${PART_NO[active]} / 12` : `${filteredParts.length} components`}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Previous assembly part"
                      onClick={() => stepPart(-1)}
                      className="grid size-11 place-items-center rounded-[6px] border border-[var(--v2-line-hi)] text-[var(--v2-ink)] hover:border-[var(--v2-ink)]"
                    >
                      <ArrowLeft className="size-4" strokeWidth={2} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next assembly part"
                      onClick={() => stepPart(1)}
                      className="grid size-11 place-items-center rounded-[6px] border border-[var(--v2-line-hi)] text-[var(--v2-ink)] hover:border-[var(--v2-ink)]"
                    >
                      <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Category filter bar (APG group + aria-pressed) */}
              <div
                role="group"
                aria-label="Filter parts by subsystem"
                className="mt-4 flex flex-wrap gap-1 border-b border-[var(--v2-line)] pb-1"
              >
                {CATEGORIES.map((c) => {
                  const on = category === c.id
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        setCategory(c.id)
                        if (active && c.id !== 'all' && CATEGORY_MAP[active] !== c.id) {
                          setActive(null)
                        }
                      }}
                      className={`relative min-h-[44px] min-w-[44px] px-3 text-[13.5px] font-medium whitespace-nowrap transition-colors ${
                        on ? 'text-[var(--v2-ink)]' : 'text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]'
                      }`}
                    >
                      {c.label}
                      {on && (
                        <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--v2-accent)]" />
                      )}
                    </button>
                  )
                })}
              </div>

              {/* 2-Column Technical Part List */}
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 sm:gap-x-4">
                {filteredParts.map((part) => {
                  const isOn = active === part.id
                  return (
                    <button
                      key={part.id}
                      type="button"
                      onClick={() => {
                        setActive(part.id)
                      }}
                      aria-pressed={isOn}
                      className={`flex min-h-[44px] items-start gap-2.5 border-b border-[var(--v2-line)] px-2.5 py-2 text-left text-[13.5px] leading-snug transition-colors ${
                        isOn
                          ? 'rounded-[6px] border-b-transparent bg-[var(--v2-inv-bg)] font-medium text-[var(--v2-inv-ink)]'
                          : 'text-[var(--v2-ink)] hover:rounded-[6px] hover:bg-[var(--v2-surface)]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 shrink-0 font-mono text-[12px] v2-tabular ${
                          isOn ? 'text-[var(--v2-inv-muted)]' : 'text-[var(--v2-ink-3)]'
                        }`}
                      >
                        {PART_NO[part.id]}
                      </span>
                      <span>{V2_PARTS_META[part.id].name}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Plain-English Subsystem Notes (PARTS_TRUST) unboxed hairline disclosure */}
        <details className="group mt-5 border-t border-b border-[var(--v2-line)] lg:mt-8">
          <summary className="flex min-h-[58px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-left hover:text-[var(--v2-accent)]">
            <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-4">
              <span className="font-display text-[17px] leading-snug font-[650] text-[var(--v2-ink)] group-hover:text-[var(--v2-accent)]">
                Plain-English subsystem notes ({PARTS_TRUST.rows.length})
              </span>
              <span className="text-[13px] text-[var(--v2-ink-2)]">
                {PARTS_TRUST.title}
              </span>
            </div>
            <ChevronDown
              className="size-4 shrink-0 text-[var(--v2-ink-3)] transition-transform duration-150 group-open:rotate-180 group-open:text-[var(--v2-accent)]"
              strokeWidth={2}
              aria-hidden="true"
            />
          </summary>

          <div className="border-t border-[var(--v2-line)] pt-5 pb-3">
            <p className="max-w-[60ch] text-[14px] leading-relaxed text-[var(--v2-ink-2)]">
              {PARTS_TRUST.lede}
            </p>

            <div className="mt-5 grid gap-x-10 sm:grid-cols-2">
              {PARTS_TRUST.rows.map((row) => {
                const isOpen = openTrust === row.n
                const panelId = `v2-trust-panel-${row.n}`
                const btnId = `v2-trust-btn-${row.n}`
                return (
                  <div key={row.n} className="border-t border-[var(--v2-line)]">
                    <h3>
                      <button
                        id={btnId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpenTrust(isOpen ? null : row.n)}
                        className="flex min-h-[54px] w-full items-center justify-between gap-3 py-3.5 text-left text-[15px] font-medium text-[var(--v2-ink)] hover:text-[var(--v2-accent)]"
                      >
                        <span className="flex items-center gap-3">
                          <span className="font-mono text-[12px] text-[var(--v2-accent)] v2-tabular">
                            {row.n}
                          </span>
                          <span>{row.title}</span>
                        </span>
                        <ChevronDown
                          className={`size-4 shrink-0 text-[var(--v2-ink-3)] transition-transform ${
                            isOpen ? 'rotate-180 text-[var(--v2-accent)]' : ''
                          }`}
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </button>
                    </h3>
                    {isOpen && (
                      <p
                        id={panelId}
                        role="region"
                        aria-labelledby={btnId}
                        className="pb-4 pl-7 text-[14px] leading-relaxed text-[var(--v2-ink-2)]"
                      >
                        {row.body}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </details>
      </div>
    </section>
  )
}
