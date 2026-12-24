import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Layers,
  Minus,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  ScanEye,
  Sun,
  Wind,
} from 'lucide-react'
import V2DeviceViewer from './V2DeviceViewer'
import type { V2Backdrop, V2Finish, V2StoryPose, V2ViewerMode } from './V2DeviceScene'
import { MODEL_SIZE, PARTS, PART_BY_ID, PART_NO, type PartId } from '../components/parts'
import { PARTS_TRUST, type Band } from '../content'
import { prefersReducedMotion } from '../lib/motion'

type Category = 'all' | 'sensing' | 'cooling' | 'control' | 'enclosure'
type PanelMode = 'story' | 'explore'

const EASE = [0.22, 1, 0.36, 1] as const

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

const MODE_OPTIONS: { id: V2ViewerMode; label: string; Icon: typeof Eye }[] = [
  { id: 'tour', label: 'Assembled', Icon: Eye },
  { id: 'cutaway', label: 'Cutaway', Icon: ScanEye },
  { id: 'explode', label: 'Exploded', Icon: Layers },
]

const FINISH_SWATCHES: { id: V2Finish; label: string; swatch: string }[] = [
  { id: 'arctic', label: 'Arctic finish', swatch: '#d5e0ec' },
  { id: 'slate', label: 'Slate finish', swatch: '#2d3f56' },
  { id: 'glacier', label: 'Glacier finish', swatch: '#8abae9' },
]

type StoryStep = {
  id: string
  n: string
  kicker: string
  title: string
  body: string
  mode: V2ViewerMode
  active: PartId | null
  parts: PartId[]
  flow: boolean
  pose: V2StoryPose
}

const STORY_STEPS: StoryStep[] = [
  {
    id: 'enclosure',
    n: '01',
    kicker: 'Enclosure & readout',
    title: 'One compact unit built for a single damp room.',
    body: 'Tabletop or wall-mounted, the sealed body keeps the 16×2 LCD status readout and alert LEDs visible right on the front face—no phone required just to check the room.',
    mode: 'tour',
    active: null,
    parts: ['enclosure', 'display'],
    flow: false,
    pose: { yaw: -0.58, pitch: 0.16, keepContext: true },
  },
  {
    id: 'sensing',
    n: '02',
    kicker: 'Continuous sensing',
    title: 'Watches humidity, temperature, and damp duration.',
    body: 'Cut through the shell and the room sensors sit right behind the intake bay. They sample around the clock so brief steam spikes are separated from lasting dampness.',
    mode: 'cutaway',
    active: 'sensor',
    parts: ['sensor', 'buzzer'],
    flow: false,
    pose: { yaw: -0.14, pitch: 0.1, keepContext: true },
  },
  {
    id: 'brain',
    n: '03',
    kicker: 'Logic & switching',
    title: 'Turns readings into a decision, then closes the relay.',
    body: 'The ESP32-S3 computes the Mold Risk Index locally on the board. Once risk stays high past the threshold, the relay module powers the cooling stack automatically.',
    mode: 'cutaway',
    active: 'controller',
    parts: ['controller', 'relay', 'usb'],
    flow: false,
    pose: { yaw: 0.42, pitch: 0.14, keepContext: true },
  },
  {
    id: 'cooling',
    n: '04',
    kicker: 'Cooling stack & airflow',
    title: 'Dual fans drive moist air across chilled fins.',
    body: 'Two 80 mm axial fans pull room air over extruded aluminium heatsinks bonded to thermoelectric Peltier modules—condensing excess moisture right inside the chassis.',
    mode: 'cutaway',
    active: 'heatsink',
    parts: ['fan', 'heatsink', 'peltier'],
    flow: true,
    pose: { yaw: -0.68, pitch: 0.18, keepContext: true },
  },
  {
    id: 'tank',
    n: '05',
    kicker: 'Exploded assembly',
    title: 'Condensed water drains straight into the 1 L tank.',
    body: 'Every module fans apart cleanly above the base: twin funnels guide droplets down into the removable 1-litre reservoir at the bottom so emptying takes seconds.',
    mode: 'explode',
    active: null,
    parts: ['misc', 'enclosure'],
    flow: true,
    pose: { yaw: -0.52, pitch: 0.22, keepContext: true },
  },
]

const clampZoom = (z: number) => Math.min(2.8, Math.max(0.68, z))
const mm = (m: number) => Math.round(m * 1000)

export default function HardwareExplorer({ riskBand = 'Safe' }: { riskBand?: Band }) {
  const [panelMode, setPanelMode] = useState<PanelMode>('story')
  const [storyIndex, setStoryIndex] = useState(0)
  const [active, setActive] = useState<PartId | null>(null)
  const [category, setCategory] = useState<Category>('all')
  const [mode, setMode] = useState<V2ViewerMode>('cutaway')
  const [explodePct, setExplodePct] = useState(0)
  const [finish, setFinish] = useState<V2Finish>('arctic')
  const [backdrop, setBackdrop] = useState<V2Backdrop>('studio')
  const [showFlow, setShowFlow] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [autoSpin, setAutoSpin] = useState(() => !prefersReducedMotion())
  const [dockOpen, setDockOpen] = useState(true)
  const [resetKey, setResetKey] = useState(0)
  const [fallback, setFallback] = useState(false)
  const [openSpec, setOpenSpec] = useState<string | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const chapterRefs = useRef<(HTMLElement | null)[]>([])

  const currentStep = STORY_STEPS[storyIndex]

  // Active 3D state seamlessly derives from Scroll Story OR Free Explore mode
  const effectiveActive = panelMode === 'story' ? currentStep.active : active
  const effectiveMode = panelMode === 'story' ? currentStep.mode : mode
  const effectiveFlow = panelMode === 'story' ? currentStep.flow : showFlow
  const effectiveSpin = panelMode === 'story' ? false : autoSpin
  const effectivePose = panelMode === 'story' ? currentStep.pose : null
  const effectiveExplodeAmount =
    panelMode === 'story' ? (currentStep.mode === 'explode' ? 1 : 0) : explodePct / 100

  // Observe story chapters on desktop to drive smooth scroll-linked model breakdown
  useEffect(() => {
    if (panelMode !== 'story') return
    if (typeof window === 'undefined' || window.innerWidth < 1024) return
    if (prefersReducedMotion()) return

    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (!hit) return
        const idx = Number((hit.target as HTMLElement).dataset.stepIdx)
        if (!Number.isNaN(idx)) setStoryIndex(idx)
      },
      { rootMargin: '-34% 0px -38% 0px', threshold: [0.15, 0.4, 0.7] },
    )

    for (const el of chapterRefs.current) {
      if (el) io.observe(el)
    }
    return () => io.disconnect()
  }, [panelMode])

  const enterExploreWith = (id: PartId | null, nextMode?: V2ViewerMode) => {
    const resolvedMode = nextMode ?? (id ? 'cutaway' : effectiveMode)
    setPanelMode('explore')
    setActive(id)
    setMode(resolvedMode)
    setExplodePct(resolvedMode === 'explode' ? 100 : 0)
    setShowFlow(effectiveFlow)
    setAutoSpin(false)
  }

  const handleReset = () => {
    if (panelMode === 'story') {
      setStoryIndex(0)
      setZoom(1)
      chapterRefs.current[0]?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'center',
      })
      return
    }
    setActive(null)
    setZoom(1)
    setExplodePct(0)
    setMode('cutaway')
    setResetKey((k) => k + 1)
  }

  const filteredParts = useMemo(
    () => (category === 'all' ? PARTS : PARTS.filter((p) => CATEGORY_MAP[p.id] === category)),
    [category],
  )

  const selected = active ? PART_BY_ID[active] : null

  const revealStage = () => {
    if (typeof window === 'undefined' || window.innerWidth >= 1024) return
    const el = stageRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    if (r.top >= 64 && r.bottom <= window.innerHeight - 12) return
    el.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }

  const selectStoryStep = (idx: number, scroll = false) => {
    setStoryIndex(idx)
    setZoom(1)
    if (scroll && typeof window !== 'undefined' && window.innerWidth >= 1024) {
      chapterRefs.current[idx]?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'center',
      })
    } else {
      revealStage()
    }
  }

  const pick = (id: PartId) => {
    setActive(id)
    setAutoSpin(false)
    revealStage()
  }

  const step = (dir: 1 | -1) => {
    if (!filteredParts.length) return
    const currentIdx = active ? filteredParts.findIndex((p) => p.id === active) : -1
    const nextIdx =
      currentIdx === -1
        ? dir === 1
          ? 0
          : filteredParts.length - 1
        : (currentIdx + dir + filteredParts.length) % filteredParts.length
    setActive(filteredParts[nextIdx].id)
    setAutoSpin(false)
    revealStage()
  }

  return (
    <section
      id="v2-hardware"
      className="v2-dark scroll-mt-16 bg-[#15385e] py-14 text-[#eaf2fc] lg:py-18"
    >
      <div className="v2-shell">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.48, ease: EASE }}
          className="flex flex-wrap items-end justify-between gap-6"
        >
          <div className="max-w-[580px]">
            <h2 className="text-[clamp(1.9rem,3.4vw,2.85rem)] leading-[1.06] font-bold text-white">
              Engineered as one closed unit.
            </h2>
            <p className="mt-3 text-[16px] leading-[1.6] text-[#c3d3e7]">
              Scroll through the guided breakdown to watch each layer come into focus, or switch to free explore to orbit, zoom, and click any of the 12 parts.
            </p>
          </div>

          {/* Clean Story vs Explore segmented switch */}
          <div className="flex flex-wrap items-center gap-4">
            <div
              role="group"
              aria-label="Hardware viewer mode"
              className="inline-flex rounded-[10px] border border-[#eaf2fc]/18 bg-[#0b1c31]/70 p-0.5"
            >
              {(
                [
                  { id: 'story', label: 'Scroll story', Icon: BookOpen },
                  { id: 'explore', label: 'Explore 12 parts', Icon: Compass },
                ] as const
              ).map(({ id, label, Icon }) => {
                const isOn = panelMode === id
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={isOn}
                    onClick={() => {
                      if (id === 'explore') {
                        setPanelMode('explore')
                        setMode(currentStep.mode)
                        setExplodePct(currentStep.mode === 'explode' ? 100 : 0)
                        setShowFlow(currentStep.flow)
                      } else {
                        setPanelMode('story')
                        setZoom(1)
                      }
                    }}
                    className={`relative inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                      isOn ? 'text-[#0f2747]' : 'text-[#dbeafe] hover:text-white'
                    }`}
                  >
                    {isOn && (
                      <motion.span
                        layoutId="v2-hw-panel-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                        className="absolute inset-0 rounded-[8px] bg-white"
                      />
                    )}
                    <Icon className="relative z-10 size-3.5" strokeWidth={2} aria-hidden="true" />
                    <span className="relative z-10">{label}</span>
                  </button>
                )
              })}
            </div>

            <p className="v2-tabular hidden font-mono text-[12.5px] text-[#a8bcd4] sm:block">
              {mm(MODEL_SIZE[0])} × {mm(MODEL_SIZE[1])} × {mm(MODEL_SIZE[2])} mm
            </p>
          </div>
        </motion.div>

        {/* Single reused 3D stage (sticky on desktop during Scroll Story!) */}
        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-start lg:gap-12">
          {/* Plain un-transformed sticky wrapper around V2DeviceViewer */}
          <div
            ref={stageRef}
            className="flex min-w-0 flex-col overflow-hidden rounded-[22px] border border-[#eaf2fc]/18 bg-[#091729] lg:sticky lg:top-[84px]"
          >
            <div
              className={
                fallback
                  ? `${backdrop === 'daylight' ? 'v2-studio-daylight' : 'v2-studio-stage'} relative aspect-square w-full overflow-hidden`
                  : `${backdrop === 'daylight' ? 'v2-studio-daylight' : 'v2-studio-stage'} relative h-[400px] w-full overflow-hidden sm:h-[460px] lg:h-[clamp(480px,64vh,590px)]`
              }
            >
              <V2DeviceViewer
                active={effectiveActive}
                onSelect={(id) => {
                  if (id) enterExploreWith(id)
                  else setActive(null)
                }}
                autoSpin={effectiveSpin}
                mode={effectiveMode}
                storyPose={effectivePose}
                finish={finish}
                backdrop={backdrop}
                showFlow={effectiveFlow}
                zoom={zoom}
                explodeAmount={effectiveExplodeAmount}
                riskBand={riskBand}
                onZoomChange={setZoom}
                onModeShortcut={(m) => {
                  enterExploreWith(null, m)
                  if (m === 'explode') setAutoSpin(false)
                }}
                onToggleFlow={() => {
                  if (panelMode === 'story') enterExploreWith(currentStep.active, 'cutaway')
                  setShowFlow((v) => {
                    const next = !v
                    if (next && mode === 'tour') setMode('cutaway')
                    return next
                  })
                }}
                onToggleDock={() => setDockOpen((v) => !v)}
                onRequestReset={handleReset}
                resetKey={resetKey}
                hotspots={true}
                onFallback={() => setFallback(true)}
              />

              {!fallback && (
                <button
                  type="button"
                  onClick={() => setDockOpen((v) => !v)}
                  aria-expanded={dockOpen}
                  className={`absolute right-3 bottom-3 z-20 inline-flex min-h-[44px] items-center gap-1.5 rounded-[9px] border px-3 text-[12px] font-medium whitespace-nowrap transition-colors ${
                    backdrop === 'daylight'
                      ? 'border-[#15385e]/20 bg-white/95 text-[#15385e] hover:border-[#1d4ed8]'
                      : 'border-[#eaf2fc]/22 bg-[#091729]/92 text-[#dbeafe] hover:border-[#eaf2fc]/55 hover:text-white'
                  }`}
                >
                  {dockOpen ? (
                    <>
                      <ChevronDown className="size-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>Hide controls</span>
                    </>
                  ) : (
                    <>
                      <ChevronUp className="size-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>Show controls</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {!fallback && dockOpen && (
              <div className="relative z-20 border-t border-[#eaf2fc]/14 bg-[#091729] px-3 py-2 sm:px-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-[9px] bg-[#eaf2fc]/10 p-0.5">
                  {MODE_OPTIONS.map(({ id, label, Icon }) => {
                    const isOn = effectiveMode === id
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setPanelMode('explore')
                          setMode(id)
                          setExplodePct(id === 'explode' ? 100 : 0)
                          if (id === 'explode') setAutoSpin(false)
                          setActive(null)
                        }}
                        aria-pressed={isOn}
                        className={`relative inline-flex min-h-[44px] items-center gap-1 rounded-[7px] px-2.5 text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                          isOn ? 'text-[#0f2747]' : 'text-[#dbeafe] hover:text-white'
                        }`}
                      >
                        {isOn && (
                          <motion.span
                            layoutId="v2-hw-mode-pill"
                            transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                            className="absolute inset-0 rounded-[7px] bg-white"
                          />
                        )}
                        <Icon className="relative z-10 size-3.5" strokeWidth={2} aria-hidden="true" />
                        <span className="relative z-10">{label}</span>
                      </button>
                    )
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <div
                    role="group"
                    aria-label="Enclosure finish"
                    className="inline-flex items-center"
                  >
                    {FINISH_SWATCHES.map((sw) => {
                      const isOn = finish === sw.id
                      return (
                        <button
                          key={sw.id}
                          type="button"
                          onClick={() => setFinish(sw.id)}
                          aria-label={sw.label}
                          aria-pressed={isOn}
                          title={sw.label}
                          className="grid size-[44px] place-items-center rounded-full transition-transform hover:scale-105"
                        >
                          <span
                            className={`size-5 rounded-full border ${
                              isOn
                                ? 'border-[#93c5fd] ring-2 ring-[#60a5fa]/65'
                                : 'border-white/35'
                            }`}
                            style={{ backgroundColor: sw.swatch }}
                          />
                        </button>
                      )
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (panelMode === 'story') enterExploreWith(currentStep.active, 'cutaway')
                      setShowFlow((v) => {
                        const next = !v
                        if (next && mode === 'tour') setMode('cutaway')
                        return next
                      })
                    }}
                    aria-pressed={effectiveFlow}
                    title="Toggle airflow and condensation stream"
                    className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-[8px] border px-2.5 text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      effectiveFlow
                        ? 'border-[#67e8f9]/65 bg-[#0e7490]/40 text-white'
                        : 'border-[#eaf2fc]/24 text-[#dbeafe] hover:border-[#eaf2fc]/50 hover:text-white'
                    }`}
                  >
                    <Wind className="size-3.5" strokeWidth={2} aria-hidden="true" />
                    <span className="hidden sm:inline">Flow</span>
                  </button>

                  <div className="inline-flex items-center overflow-hidden rounded-[8px] border border-[#eaf2fc]/24">
                    <button
                      type="button"
                      onClick={() => setZoom((z) => clampZoom(z - 0.18))}
                      aria-label="Zoom out"
                      className="grid size-[44px] place-items-center text-[#dbeafe] transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <Minus className="size-4" strokeWidth={2} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => clampZoom(z + 0.18))}
                      aria-label="Zoom in"
                      className="grid size-[44px] place-items-center border-l border-[#eaf2fc]/18 text-[#dbeafe] transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setBackdrop((b) => (b === 'studio' ? 'daylight' : 'studio'))}
                    aria-label={
                      backdrop === 'studio'
                        ? 'Switch to Daylight studio backdrop'
                        : 'Switch to Dark studio backdrop'
                    }
                    title={backdrop === 'studio' ? 'Daylight backdrop' : 'Studio backdrop'}
                    className="grid size-[44px] place-items-center rounded-[8px] border border-[#eaf2fc]/24 text-[#dbeafe] transition-colors hover:border-[#eaf2fc]/50 hover:text-white"
                  >
                    {backdrop === 'studio' ? (
                      <Sun className="size-4" strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <Moon className="size-4" strokeWidth={2} aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (panelMode === 'story') enterExploreWith(null)
                      setAutoSpin((v) => !v)
                    }}
                    aria-pressed={effectiveSpin}
                    aria-label={effectiveSpin ? 'Pause rotation' : 'Auto-spin'}
                    title={effectiveSpin ? 'Pause rotation' : 'Auto-spin'}
                    className={`grid size-[44px] place-items-center rounded-[8px] border transition-colors ${
                      effectiveSpin
                        ? 'border-[#93c5fd]/65 bg-[#1d4ed8]/35 text-white'
                        : 'border-[#eaf2fc]/24 bg-transparent text-[#dbeafe] hover:border-[#eaf2fc]/50 hover:text-white'
                    }`}
                  >
                    <RefreshCw className="size-4" strokeWidth={2} aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Reset camera view"
                    title="Reset camera view"
                    className="grid size-[44px] place-items-center rounded-[8px] border border-[#eaf2fc]/24 text-[#dbeafe] transition-colors hover:border-[#eaf2fc]/50 hover:text-white"
                  >
                    <RotateCcw className="size-4" strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
                </div>

                {/* Continuous 0–100% Explode Scrubber */}
                <div className="mt-2 flex items-center gap-3 border-t border-[#eaf2fc]/12 pt-2">
                  <label
                    htmlFor="v2-hw-explode-scrub"
                    className="shrink-0 font-mono text-[12px] font-medium text-[#bfdbfe]"
                  >
                    Explode layers
                  </label>
                  <input
                    id="v2-hw-explode-scrub"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={Math.round(effectiveExplodeAmount * 100)}
                    onChange={(e) => {
                      const pct = Number(e.target.value)
                      setPanelMode('explore')
                      setExplodePct(pct)
                      setMode(pct > 0 ? 'explode' : 'cutaway')
                      setAutoSpin(false)
                    }}
                    aria-valuetext={`${Math.round(effectiveExplodeAmount * 100)} percent exploded`}
                    className="v2-slider flex-1"
                    style={
                      {
                        '--v2-pct': `${Math.round(effectiveExplodeAmount * 100)}%`,
                        '--v2-accent': '#93c5fd',
                      } as CSSProperties
                    }
                  />
                  <span className="w-[42px] shrink-0 text-right font-mono text-[12px] font-medium text-white v2-tabular">
                    {Math.round(effectiveExplodeAmount * 100)}%
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right column: Scroll Story (sticky scroll-linked chapters) OR Free 12-Part Explore */}
          {panelMode === 'story' ? (
            <div className="flex min-w-0 flex-col">
              {/* Mobile compact step rail (flex-wrap avoids scrollable-region trap, 44px targets) */}
              <div
                role="tablist"
                aria-label="Hardware breakdown steps"
                className="mb-4 flex flex-wrap items-center gap-1.5 lg:hidden"
              >
                {STORY_STEPS.map((s, idx) => {
                  const isOn = idx === storyIndex
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      aria-selected={isOn}
                      onClick={() => selectStoryStep(idx)}
                      className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[8px] border px-3 text-[12px] font-medium whitespace-nowrap transition-colors ${
                        isOn
                          ? 'border-[#93c5fd]/75 bg-[#1d4ed8]/40 text-white'
                          : 'border-[#eaf2fc]/22 text-[#dbeafe]'
                      }`}
                    >
                      <span className="font-mono text-[12px] text-[#bfdbfe]">{s.n}</span>
                      <span>{s.kicker}</span>
                    </button>
                  )
                })}
              </div>

              {/* Desktop sticky progress indicator with accessible 44px dot hit targets */}
              <div className="mb-4 hidden items-center justify-between border-b border-[#eaf2fc]/18 pb-2 lg:flex">
                <span className="font-mono text-[12px] text-[#bfdbfe] v2-tabular">
                  Chapter {currentStep.n} / 0{STORY_STEPS.length}
                </span>
                <div className="flex items-center" role="navigation" aria-label="Story chapters">
                  {STORY_STEPS.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Jump to chapter ${s.n}: ${s.kicker}`}
                      aria-current={idx === storyIndex ? 'step' : undefined}
                      onClick={() => selectStoryStep(idx, true)}
                      className="grid size-11 place-items-center rounded-full"
                    >
                      <span
                        className={`block h-2 rounded-full transition-all duration-300 ${
                          idx === storyIndex ? 'w-6 bg-[#93c5fd]' : 'w-2 bg-[#eaf2fc]/40 hover:bg-[#eaf2fc]/70'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* 5 open-canvas editorial scroll chapters (high-contrast, zero nested interactive elements) */}
              <div className="flex flex-col lg:pb-12">
                {STORY_STEPS.map((s, idx) => {
                  const isOn = idx === storyIndex
                  return (
                    <article
                      key={s.id}
                      data-step-idx={idx}
                      ref={(el) => {
                        chapterRefs.current[idx] = el
                      }}
                      className={`${
                        isOn ? 'block' : 'hidden lg:block'
                      } border-t py-6 transition-colors duration-200 first:border-t-0 first:pt-2 lg:min-h-[240px] lg:py-8 ${
                        isOn ? 'border-[#93c5fd]/75' : 'border-[#eaf2fc]/18'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => selectStoryStep(idx)}
                        aria-current={isOn ? 'step' : undefined}
                        className="group block w-full text-left focus-visible:outline-none"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className={`font-mono text-[12px] font-medium v2-tabular ${
                              isOn ? 'text-[#bfdbfe]' : 'text-[#c3d3e7]'
                            }`}
                          >
                            {s.n} · {s.kicker}
                          </span>
                          {s.flow && (
                            <span className="font-mono text-[12px] text-[#a5f3fc]">
                              Airflow active
                            </span>
                          )}
                        </div>

                        <h3
                          className={`mt-3 text-[22px] leading-[1.2] transition-colors lg:text-[24px] ${
                            isOn ? 'text-white' : 'text-[#dbeafe] group-hover:text-white'
                          }`}
                        >
                          {s.title}
                        </h3>
                        <p className="mt-3 text-[14.5px] leading-[1.62] text-[#cbd8e8]">
                          {s.body}
                        </p>
                      </button>

                      {/* Sibling component links jump directly into full 12-part Explore */}
                      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#eaf2fc]/16 pt-4">
                        {s.parts.map((pid) => (
                          <button
                            key={pid}
                            type="button"
                            onClick={() =>
                              enterExploreWith(pid, s.mode === 'tour' ? 'cutaway' : s.mode)
                            }
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[7px] border border-[#eaf2fc]/24 bg-white/[0.06] px-3 text-[12.5px] text-[#f4f8ff] transition-colors hover:border-[#93c5fd]/80 hover:bg-[#1d4ed8]/35 hover:text-white"
                          >
                            <span className="font-mono text-[12px] text-[#bfdbfe]">
                              {PART_NO[pid]}
                            </span>
                            <span>{PART_BY_ID[pid].name}</span>
                          </button>
                        ))}
                      </div>
                    </article>
                  )
                })}
              </div>

              {/* Clean bottom prompt transitioning into free 12-part exploration */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#eaf2fc]/18 pt-4">
                <span className="text-[13px] text-[#c3d3e7]">
                  Want to click every component yourself?
                </span>
                <button
                  type="button"
                  onClick={() => enterExploreWith(currentStep.active, currentStep.mode)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[13.5px] font-medium text-[#bfdbfe] underline-offset-4 hover:text-white hover:underline"
                >
                  Open full 12-part index
                  <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            /* Free 12-Part Explore Inspector */
            <div
              className="flex min-w-0 flex-col justify-between"
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') {
                  e.preventDefault()
                  step(1)
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault()
                  step(-1)
                }
              }}
            >
              <div className="border-t border-[#eaf2fc]/18 pt-6 pb-7">
                <div className="min-h-[158px]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={selected ? selected.id : 'empty'}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22, ease: EASE }}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-[12.5px] font-medium text-[#93c5fd]">
                            {selected
                              ? `Selected component · ${CATEGORIES.find((c) => c.id === CATEGORY_MAP[selected.id])?.label}`
                              : 'Component guide'}
                          </p>
                          <h3 className="mt-1.5 text-[24px] leading-tight text-white">
                            {selected ? selected.name : 'Inspect 12 internal parts'}
                          </h3>
                        </div>
                        {selected && (
                          <span className="v2-tabular mt-1 shrink-0 font-mono text-[12px] text-[#a8bcd4]">
                            {mm(selected.size[0])}×{mm(selected.size[2])}×{mm(selected.size[1])} mm
                          </span>
                        )}
                      </div>

                      {selected ? (
                        <>
                          <p className="mt-4 text-[15px] leading-relaxed text-[#d4e1f0]">
                            {selected.what}
                          </p>
                          <p className="mt-2.5 text-[14.5px] leading-relaxed font-medium text-white">
                            {selected.role}
                          </p>
                        </>
                      ) : (
                        <p className="mt-4 text-[15px] leading-relaxed text-[#c3d3e7]">
                          Select a pin on the 3D model or pick from the index below to highlight it and see its role in the closed loop.
                        </p>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#eaf2fc]/14 pt-4">
                  <span className="v2-tabular font-mono text-[12px] text-[#a8bcd4]">
                    {selected
                      ? `${String(PARTS.findIndex((p) => p.id === selected.id) + 1).padStart(2, '0')} / ${PARTS.length}`
                      : `${filteredParts.length} components`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => step(-1)}
                      aria-label="Previous component"
                      className="grid size-10 place-items-center rounded-[9px] border border-[#eaf2fc]/22 text-[#eaf2fc] transition-colors hover:border-white hover:bg-white/10"
                    >
                      <ArrowLeft className="size-4" strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      onClick={() => step(1)}
                      aria-label="Next component"
                      className="grid size-10 place-items-center rounded-[9px] border border-[#eaf2fc]/22 text-[#eaf2fc] transition-colors hover:border-white hover:bg-white/10"
                    >
                      <ArrowRight className="size-4" strokeWidth={2} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Subsystem underline tabs */}
              <div>
                <div className="flex flex-wrap gap-5 border-b border-[#eaf2fc]/18">
                  {CATEGORIES.map((cat) => {
                    const isActive = category === cat.id
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setCategory(cat.id)
                          if (cat.id !== 'all' && active && CATEGORY_MAP[active] !== cat.id) {
                            setActive(null)
                          }
                        }}
                        className={`relative pb-3 text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                          isActive ? 'text-white' : 'text-[#a8bcd4] hover:text-white'
                        }`}
                      >
                        {cat.label}
                        {isActive && (
                          <motion.span
                            layoutId="v2-hw-tab-underline"
                            transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                            className="absolute inset-x-0 -bottom-px h-[2px] bg-[#93c5fd]"
                          />
                        )}
                      </button>
                    )
                  })}
                </div>

                <div className="mt-3 grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                  {filteredParts.map((part) => {
                    const isOn = active === part.id
                    const idx = String(PARTS.findIndex((p) => p.id === part.id) + 1).padStart(2, '0')
                    return (
                      <button
                        key={part.id}
                        type="button"
                        aria-pressed={isOn}
                        onClick={() => pick(part.id)}
                        className={`-mx-2.5 flex min-h-[46px] items-center gap-3 rounded-[8px] border-b border-[#eaf2fc]/10 px-2.5 py-2.5 text-left transition-colors ${
                          isOn
                            ? 'bg-[#eaf2fc]/10 text-[#93c5fd]'
                            : 'text-[#d4e1f0] hover:bg-white/[0.04] hover:text-white'
                        }`}
                      >
                        <span
                          className={`v2-tabular font-mono text-[12px] shrink-0 ${
                            isOn ? 'text-[#bfdbfe]' : 'text-[#c3d3e7]'
                          }`}
                        >
                          {idx}
                        </span>
                        <span
                          className={`text-[13.5px] leading-snug ${isOn ? 'font-medium' : 'font-normal'}`}
                        >
                          {part.name}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Plain-English System Specs accordion */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.48, ease: EASE }}
          className="mt-16 border-t border-[#eaf2fc]/18 pt-12 lg:mt-20"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h3 className="text-[clamp(1.35rem,2.4vw,1.9rem)] text-white">
              {PARTS_TRUST.title}
            </h3>
            <p className="max-w-[46ch] text-[14px] leading-relaxed text-[#a8bcd4]">
              {PARTS_TRUST.lede}
            </p>
          </div>

          <div className="mt-7 grid gap-x-10 border-t border-[#eaf2fc]/14 md:grid-cols-2">
            {PARTS_TRUST.rows.map((row) => {
              const isOpen = openSpec === row.n
              return (
                <div key={row.n} className="border-b border-[#eaf2fc]/14">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenSpec(isOpen ? null : row.n)}
                    className="-mx-2 flex min-h-[56px] w-[calc(100%+1rem)] items-center justify-between gap-4 rounded-[8px] px-2 py-3.5 text-left transition-colors hover:bg-white/[0.03] hover:text-white"
                  >
                    <span className="flex items-baseline gap-3">
                      <span className="v2-tabular font-mono text-[12px] text-[#93c5fd]">
                        {row.n}
                      </span>
                      <span className="text-[14.5px] font-medium text-[#eaf2fc]">
                        {row.title}
                      </span>
                    </span>
                    <ChevronDown
                      className={`size-4 shrink-0 text-[#a8bcd4] transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#93c5fd]' : ''
                      }`}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.2, ease: EASE }}
                      >
                        <p className="pb-4 pl-7 text-[13.5px] leading-relaxed text-[#c3d3e7]">
                          {row.body}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
