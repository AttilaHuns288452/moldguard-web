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

export type HardwareExternalFocus = {
  stepIndex: number
  partId?: PartId | null
  seq: number
}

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
  { id: 'arctic', label: 'Arctic finish', swatch: '#d8dee8' },
  { id: 'slate', label: 'Slate finish', swatch: '#4a5568' },
  { id: 'glacier', label: 'Glacier finish', swatch: '#9ec4ea' },
]

type StoryStep = {
  id: string
  n: string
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
    kicker: 'Compact chassis',
    title: 'One sealed unit built for one small enclosed room.',
    body: 'At 318 × 255 × 159 mm, MoldGuard sits quietly on a shelf or low table with intake on one face, exhaust on the rear, and a clean 16×2 status readout up front.',
    mode: 'tour',
    active: null,
    flow: false,
    pose: { yaw: -0.62, pitch: 0.16, keepContext: true },
    related: ['enclosure', 'display'],
  },
  {
    id: 'sensing',
    n: '02',
    kicker: 'Continuous sensing',
    title: 'Humidity, temperature, and tank level — read around the clock.',
    body: 'Ambient sensors sit right behind the grille to sample room air continuously, while a time-of-flight laser watches the 1 L reservoir so you are alerted before it fills.',
    mode: 'cutaway',
    active: 'sensor',
    flow: false,
    pose: { yaw: -0.18, pitch: 0.14, keepContext: true },
    related: ['sensor', 'buzzer'],
  },
  {
    id: 'brain',
    n: '03',
    kicker: 'Logic & switching',
    title: 'Turns readings into a decision, then closes the relay.',
    body: 'The ESP32-S3 computes the Mold Risk Index locally on the board. Once risk stays high past the threshold, the relay module powers the cooling stack automatically.',
    mode: 'cutaway',
    active: 'controller',
    flow: false,
    pose: { yaw: 0.42, pitch: 0.18, keepContext: true },
    related: ['controller', 'relay', 'usb'],
  },
  {
    id: 'cooling',
    n: '04',
    kicker: 'Cooling stack & airflow',
    title: 'Dual fans drive moist air across chilled fins.',
    body: 'Two 80 mm axial fans pull room air over extruded aluminium heatsinks bonded to thermoelectric Peltier modules—condensing excess moisture right inside the chassis.',
    mode: 'cutaway',
    active: 'fan',
    flow: true,
    pose: { yaw: -1.35, pitch: 0.14, keepContext: true },
    related: ['fan', 'heatsink', 'peltier'],
  },
  {
    id: 'exploded',
    n: '05',
    kicker: 'Exploded assembly',
    title: '12 off-the-shelf modules. Zero proprietary black boxes.',
    body: 'Every board, sensor, fan, and panel is modular and plain-English documented—serviceable without custom glue or locked subscriptions.',
    mode: 'explode',
    active: null,
    flow: true,
    pose: { yaw: -0.66, pitch: 0.24, keepContext: true },
    related: ['misc', 'enclosure', 'audio'],
  },
]

const mm = (n: number) => Math.round(n * 1000)
const clampZoom = (v: number) => Math.max(0.75, Math.min(2.1, v))

type Props = {
  riskBand?: Band
  externalFocus?: HardwareExternalFocus | null
}

export default function HardwareExplorer({ riskBand = 'Safe', externalFocus = null }: Props) {
  const [panelMode, setPanelMode] = useState<PanelMode>('story')
  const [storyIndex, setStoryIndex] = useState(0)
  const [active, setActive] = useState<PartId | null>(null)
  const [category, setCategory] = useState<Category>('all')
  const [mode, setMode] = useState<V2ViewerMode>('cutaway')
  const [explodePct, setExplodePct] = useState(0)
  const [finish, setFinish] = useState<V2Finish>('arctic')
  const [backdrop, setBackdrop] = useState<V2Backdrop>('daylight')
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

  const effectiveActive = panelMode === 'story' ? currentStep.active : active
  const effectiveMode = panelMode === 'story' ? currentStep.mode : mode
  const effectiveFlow = panelMode === 'story' ? currentStep.flow : showFlow
  const effectiveSpin = panelMode === 'story' ? false : autoSpin
  const effectivePose = panelMode === 'story' ? currentStep.pose : null
  const effectiveExplodeAmount =
    panelMode === 'story' ? (currentStep.mode === 'explode' ? 1 : 0) : explodePct / 100

  // Respond to 1-click "Inspect in 3D" handoffs from ProductFilm
  useEffect(() => {
    if (!externalFocus) return
    const clampedIdx = Math.max(0, Math.min(STORY_STEPS.length - 1, externalFocus.stepIndex))
    setStoryIndex(clampedIdx)
    setZoom(1)
    setDockOpen(true)

    if (externalFocus.partId) {
      setPanelMode('explore')
      setCategory('all')
      setActive(externalFocus.partId)
      setMode('cutaway')
      setExplodePct(0)
      setShowFlow(clampedIdx === 3)
      setAutoSpin(false)
    } else {
      setPanelMode('story')
      setActive(null)
    }
  }, [externalFocus])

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
      className="scroll-mt-16 border-b border-[#d5e2f0] bg-white py-16 text-[#15385e] lg:py-22"
    >
      <div className="v2-shell">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="flex flex-wrap items-end justify-between gap-6"
        >
          <div className="max-w-[600px]">
            <p className="font-mono text-[12px] text-[#425a75]">
              <span>03</span>
              <span className="mx-2 text-[#8ba4c0]" aria-hidden="true">/</span>
              <span>Hardware dissection · 12 modular assemblies</span>
            </p>
            <h2 className="mt-3 text-[clamp(2.1rem,3.6vw,3.2rem)] leading-[1.04] font-bold text-[#15385e]">
              Engineered as one closed unit.
            </h2>
            <p className="mt-3 text-[16px] leading-[1.6] text-[#425a75]">
              Scroll through the guided breakdown to watch each internal layer come into focus, or switch to free explore to orbit, scrub explosion depth, and inspect all 12 parts.
            </p>
          </div>

          <div
            role="group"
            aria-label="Hardware viewer mode"
            className="inline-flex rounded-[4px] border border-[#d5e2f0] bg-[#eaf2fc] p-1"
          >
            <button
              type="button"
              aria-pressed={panelMode === 'story'}
              onClick={() => setPanelMode('story')}
              className={`relative inline-flex min-h-[44px] items-center gap-1.5 rounded-[3px] px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                panelMode === 'story' ? 'bg-[#15385e] text-white' : 'text-[#425a75] hover:text-[#15385e]'
              }`}
            >
              <BookOpen className="size-3.5" strokeWidth={2} aria-hidden="true" />
              <span>Guided breakdown</span>
            </button>

            <button
              type="button"
              aria-pressed={panelMode === 'explore'}
              onClick={() => enterExploreWith(effectiveActive)}
              className={`relative inline-flex min-h-[44px] items-center gap-1.5 rounded-[3px] px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                panelMode === 'explore' ? 'bg-[#15385e] text-white' : 'text-[#425a75] hover:text-[#15385e]'
              }`}
            >
              <Compass className="size-3.5" strokeWidth={2} aria-hidden="true" />
              <span>Explore 12 parts</span>
            </button>
          </div>
        </motion.div>

        {/* Main Gallery Split: Sticky 3D Daylight Dissection Stage + Guided Chapters / 12-Part Index */}
        <div className="mt-10 grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left 7 cols: Sticky Ice-White Daylight 3D Stage + Explode Scrubber Dock */}
          <div
            ref={stageRef}
            className="overflow-hidden border border-[#d5e2f0] bg-[#f7fbff] lg:sticky lg:top-[84px] lg:col-span-7"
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
                  className={`absolute right-3 bottom-3 z-20 inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border px-3 text-[12px] font-medium whitespace-nowrap transition-colors ${
                    backdrop === 'daylight'
                      ? 'border-[#b5cae2] bg-white/95 text-[#15385e] hover:border-[#15385e]'
                      : 'border-[#eaf2fc]/22 bg-[#0f2747]/92 text-[#c3d3e7] hover:border-[#eaf2fc]/55 hover:text-white'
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
              <div className="relative z-20 border-t border-[#d5e2f0] bg-[#f7fbff] px-3 py-2.5 sm:px-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-[4px] border border-[#d5e2f0] bg-[#eaf2fc] p-0.5">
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
                          className={`relative inline-flex min-h-[44px] items-center gap-1 rounded-[3px] px-2.5 text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                            isOn ? 'bg-[#15385e] text-white' : 'text-[#425a75] hover:text-[#15385e]'
                          }`}
                        >
                          <Icon className="size-3.5" strokeWidth={2} aria-hidden="true" />
                          <span>{label}</span>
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
                            className="grid size-[44px] place-items-center transition-transform hover:scale-105"
                          >
                            <span
                              className={`size-5 rounded-[3px] border ${
                                isOn
                                  ? 'border-[#15385e] ring-2 ring-[#1d4ed8]'
                                  : 'border-[#15385e]/30'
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
                      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-[4px] border px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors ${
                        effectiveFlow
                          ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white'
                          : 'border-[#b5cae2] bg-white text-[#15385e] hover:border-[#15385e]'
                      }`}
                    >
                      <Wind className="size-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>Flow</span>
                    </button>

                    <div className="inline-flex items-center overflow-hidden rounded-[4px] border border-[#b5cae2] bg-white">
                      <button
                        type="button"
                        onClick={() => setZoom((z) => clampZoom(z - 0.18))}
                        aria-label="Zoom out"
                        className="grid size-[44px] place-items-center text-[#15385e] transition-colors hover:bg-[#eaf2fc]"
                      >
                        <Minus className="size-4" strokeWidth={2} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setZoom((z) => clampZoom(z + 0.18))}
                        aria-label="Zoom in"
                        className="grid size-[44px] place-items-center border-l border-[#d5e2f0] text-[#15385e] transition-colors hover:bg-[#eaf2fc]"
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
                      title={backdrop === 'studio' ? 'Daylight backdrop' : 'Deep Marine backdrop'}
                      className="grid size-[44px] place-items-center rounded-[4px] border border-[#b5cae2] bg-white text-[#15385e] transition-colors hover:border-[#15385e]"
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
                      className={`grid size-[44px] place-items-center rounded-[4px] border transition-colors ${
                        effectiveSpin
                          ? 'border-[#15385e] bg-[#15385e] text-white'
                          : 'border-[#b5cae2] bg-white text-[#15385e] hover:border-[#15385e]'
                      }`}
                    >
                      <RefreshCw className="size-4" strokeWidth={2} aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={handleReset}
                      aria-label="Reset camera view"
                      title="Reset camera view"
                      className="grid size-[44px] place-items-center rounded-[4px] border border-[#b5cae2] bg-white text-[#15385e] transition-colors hover:border-[#15385e]"
                    >
                      <RotateCcw className="size-4" strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Continuous 0–100% Explode Layers Fader */}
                <div className="mt-2.5 flex items-center gap-3 border-t border-[#d5e2f0] pt-2.5">
                  <label
                    htmlFor="v2-hw-explode-scrub"
                    className="shrink-0 font-mono text-[12px] font-medium text-[#15385e]"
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
                        '--v2-accent': '#1d4ed8',
                      } as CSSProperties
                    }
                  />
                  <span className="w-[42px] shrink-0 text-right font-mono text-[12px] font-semibold text-[#15385e] v2-tabular">
                    {Math.round(effectiveExplodeAmount * 100)}%
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right 5 cols: Guided Dissection Chapters OR Free 12-Part Technical Index */}
          {panelMode === 'story' ? (
            <div className="flex min-w-0 flex-col lg:col-span-5">
              {/* Mobile step tabs */}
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
                      className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[4px] border px-3 text-[12px] font-medium whitespace-nowrap transition-colors ${
                        isOn
                          ? 'border-[#15385e] bg-[#15385e] text-white'
                          : 'border-[#d5e2f0] bg-[#f7fbff] text-[#15385e]'
                      }`}
                    >
                      <span className={`font-mono text-[12px] ${isOn ? 'text-[#93c5fd]' : 'text-[#425a75]'}`}>
                        {s.n}
                      </span>
                      <span>{s.kicker}</span>
                    </button>
                  )
                })}
              </div>

              {/* Desktop chapter indicator */}
              <div className="mb-4 hidden items-center justify-between border-b border-[#d5e2f0] pb-2 lg:flex">
                <span className="font-mono text-[12px] text-[#425a75] v2-tabular">
                  Chapter {currentStep.n} / 0{STORY_STEPS.length}
                </span>
                <div className="flex items-center" role="navigation" aria-label="Story chapters">
                  {STORY_STEPS.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => selectStoryStep(idx, true)}
                      aria-label={`Jump to chapter ${s.n}: ${s.kicker}`}
                      aria-current={idx === storyIndex ? 'step' : undefined}
                      className="grid size-11 place-items-center"
                    >
                      <span
                        className={`block h-[3px] transition-all ${
                          idx === storyIndex ? 'w-6 bg-[#1d4ed8]' : 'w-2 bg-[#15385e]/25 hover:bg-[#15385e]/60'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Mobile single active chapter */}
              <div className="border-t border-[#d5e2f0] pt-5 lg:hidden">
                <p className="font-mono text-[12px] text-[#1d4ed8] v2-tabular">
                  {currentStep.n} · {currentStep.kicker}
                </p>
                <h3 className="mt-2 font-display text-[22px] leading-[1.18] font-[650] text-[#15385e]">
                  {currentStep.title}
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-[#425a75]">
                  {currentStep.body}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {currentStep.related.map((pid) => {
                    const p = PART_BY_ID[pid]
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => enterExploreWith(pid, 'cutaway')}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border border-[#d5e2f0] bg-[#f7fbff] px-3 text-[12.5px] font-medium text-[#15385e] hover:border-[#15385e]"
                      >
                        <span className="font-mono text-[12px] text-[#1d4ed8]">{PART_NO[pid]}</span>
                        <span>{p.name}</span>
                      </button>
                    )
                  })}
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-[#d5e2f0] pt-4">
                  <button
                    type="button"
                    disabled={storyIndex === 0}
                    onClick={() => selectStoryStep(Math.max(0, storyIndex - 1))}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border border-[#b5cae2] px-3.5 text-[13px] font-medium text-[#15385e] disabled:opacity-40"
                  >
                    <ArrowLeft className="size-3.5" strokeWidth={2} />
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      storyIndex < STORY_STEPS.length - 1
                        ? selectStoryStep(storyIndex + 1)
                        : enterExploreWith(null, 'explode')
                    }
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] bg-[#15385e] px-4 text-[13px] font-medium text-white"
                  >
                    {storyIndex < STORY_STEPS.length - 1 ? 'Next layer' : 'Explore all 12'}
                    <ArrowRight className="size-3.5" strokeWidth={2} />
                  </button>
                </div>
              </div>

              {/* Desktop scroll-linked chapters */}
              <div className="hidden divide-y divide-[#d5e2f0] lg:block">
                {STORY_STEPS.map((s, idx) => {
                  const isActive = idx === storyIndex
                  return (
                    <article
                      key={s.id}
                      ref={(el) => {
                        chapterRefs.current[idx] = el
                      }}
                      data-step-idx={idx}
                      onClick={() => setStoryIndex(idx)}
                      className={`cursor-pointer py-8 transition-opacity duration-200 ${
                        isActive ? 'opacity-100' : 'opacity-65 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-mono text-[12px] text-[#1d4ed8] v2-tabular">
                          {s.n} · {s.kicker}
                        </p>
                        {s.flow && (
                          <span className="font-mono text-[12px] text-[#177069]">
                            Airflow active
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 font-display text-[23px] leading-[1.16] font-[650] text-[#15385e]">
                        {s.title}
                      </h3>
                      <p className="mt-2.5 text-[14.5px] leading-[1.65] text-[#425a75]">
                        {s.body}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {s.related.map((pid) => {
                          const p = PART_BY_ID[pid]
                          return (
                            <button
                              key={pid}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                enterExploreWith(pid, 'cutaway')
                              }}
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border border-[#d5e2f0] bg-[#f7fbff] px-3 text-[12.5px] font-medium text-[#15385e] transition-colors hover:border-[#15385e] hover:bg-[#eaf2fc]"
                            >
                              <span className="font-mono text-[12px] text-[#1d4ed8]">
                                {PART_NO[pid]}
                              </span>
                              <span>{p.name}</span>
                            </button>
                          )
                        })}
                      </div>
                    </article>
                  )
                })}
              </div>
            </div>
          ) : (
            /* Free 12-Part Technical Index */
            <div className="flex min-w-0 flex-col lg:col-span-5">
              <div className="border-b border-[#d5e2f0] pb-5">
                <AnimatePresence mode="wait">
                  {selected ? (
                    <motion.div
                      key={selected.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.16, ease: EASE }}
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="font-mono text-[12px] text-[#1d4ed8]">
                          Selected · {CATEGORIES.find((c) => c.id === CATEGORY_MAP[selected.id])?.label}
                        </p>
                        <p className="font-mono text-[12px] text-[#425a75] v2-tabular">
                          {mm(selected.size[0])}×{mm(selected.size[1])}×{mm(selected.size[2])} mm
                        </p>
                      </div>
                      <h3 className="mt-2 font-display text-[24px] leading-tight font-[650] text-[#15385e]">
                        {selected.name}
                      </h3>
                      <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#425a75]">
                        {selected.what}
                      </p>
                      <p className="mt-2.5 text-[14.5px] leading-relaxed font-medium text-[#15385e]">
                        {selected.role}
                      </p>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="overview"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.16, ease: EASE }}
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="font-mono text-[12px] text-[#1d4ed8]">Complete assembly</p>
                        <p className="font-mono text-[12px] text-[#425a75] v2-tabular">
                          {mm(MODEL_SIZE[0])}×{mm(MODEL_SIZE[1])}×{mm(MODEL_SIZE[2])} mm
                        </p>
                      </div>
                      <h3 className="mt-2 font-display text-[24px] leading-tight font-[650] text-[#15385e]">
                        12 serviceable assemblies
                      </h3>
                      <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#425a75]">
                        Drag the Explode layers fader or select any numbered component below to isolate and inspect it on the 3D stage.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="mt-4 flex items-center justify-between border-t border-[#d5e2f0] pt-4">
                  <span className="font-mono text-[12.5px] text-[#425a75] v2-tabular">
                    {active ? `${PART_NO[active]} / 12` : `${filteredParts.length} components`}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => step(-1)}
                      aria-label="Previous component"
                      className="grid size-[44px] place-items-center rounded-[4px] border border-[#b5cae2] text-[#15385e] hover:border-[#15385e]"
                    >
                      <ArrowLeft className="size-4" strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      onClick={() => step(1)}
                      aria-label="Next component"
                      className="grid size-[44px] place-items-center rounded-[4px] border border-[#b5cae2] text-[#15385e] hover:border-[#15385e]"
                    >
                      <ArrowRight className="size-4" strokeWidth={2} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Category Tabs */}
              <div
                role="tablist"
                aria-label="Hardware part categories"
                className="mt-3 flex flex-wrap gap-1 border-b border-[#d5e2f0]"
              >
                {CATEGORIES.map((c) => {
                  const on = category === c.id
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="tab"
                      aria-selected={on}
                      onClick={() => {
                        setCategory(c.id)
                        if (active && c.id !== 'all' && CATEGORY_MAP[active] !== c.id) {
                          setActive(null)
                        }
                      }}
                      className={`relative min-h-[44px] px-3 text-[13px] font-medium whitespace-nowrap transition-colors ${
                        on ? 'text-[#15385e]' : 'text-[#425a75] hover:text-[#15385e]'
                      }`}
                    >
                      {c.label}
                      {on && (
                        <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#1d4ed8]" />
                      )}
                    </button>
                  )
                })}
              </div>

              {/* 2-Column Technical Part List */}
              <div className="mt-2 grid grid-cols-1 divide-y divide-[#d5e2f0] sm:grid-cols-2 sm:gap-x-4">
                {filteredParts.map((part) => {
                  const isOn = active === part.id
                  return (
                    <button
                      key={part.id}
                      type="button"
                      onClick={() => pick(part.id)}
                      aria-pressed={isOn}
                      className={`flex min-h-[46px] items-center gap-2.5 px-2 text-left text-[13.5px] transition-colors ${
                        isOn
                          ? 'bg-[#15385e] font-medium text-white'
                          : 'text-[#15385e] hover:bg-[#f7fbff]'
                      }`}
                    >
                      <span
                        className={`font-mono text-[12px] v2-tabular ${
                          isOn ? 'text-[#93c5fd]' : 'text-[#425a75]'
                        }`}
                      >
                        {PART_NO[part.id]}
                      </span>
                      <span className="truncate">{part.name}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* 6-Row Swiss Technical Specification Sheet */}
        <div className="mt-16 border-t border-[#d5e2f0] pt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h3 className="text-[clamp(1.6rem,2.6vw,2.2rem)] leading-[1.1] font-bold text-[#15385e]">
              {PARTS_TRUST.title}
            </h3>
            <p className="max-w-[44ch] text-[14px] leading-relaxed text-[#425a75]">
              Open, off-the-shelf components. Expand any subsystem for the plain-language hardware specification.
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 border-t border-[#d5e2f0] md:grid-cols-2 md:gap-x-10">
            {PARTS_TRUST.rows.map((item) => {
              const open = openSpec === item.title
              return (
                <div key={item.title} className="border-b border-[#d5e2f0]">
                  <button
                    type="button"
                    onClick={() => setOpenSpec(open ? null : item.title)}
                    aria-expanded={open}
                    className="flex min-h-[54px] w-full items-center justify-between gap-4 py-3 text-left transition-colors hover:text-[#1d4ed8]"
                  >
                    <span className="flex items-center gap-3 text-[15px] font-medium text-[#15385e]">
                      <span className="font-mono text-[12px] text-[#1d4ed8] v2-tabular">
                        {item.n}
                      </span>
                      <span>{item.title}</span>
                    </span>
                    <ChevronDown
                      className={`size-4 shrink-0 text-[#425a75] transition-transform duration-200 ${
                        open ? 'rotate-180 text-[#15385e]' : ''
                      }`}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: EASE }}
                        className="overflow-hidden"
                      >
                        <p className="pb-4 pl-7 text-[14px] leading-relaxed text-[#425a75]">
                          {item.body}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
