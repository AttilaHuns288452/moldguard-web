import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Box,
  ChevronDown,
  Compass,
  Eye,
  Film,
  Gauge,
  Layers,
  MapPin,
  Maximize2,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  ScanEye,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react'
import V2DeviceViewer from './V2DeviceViewer'
import type { V2StoryPose, V2ViewerMode } from './V2DeviceScene'
import { MODEL_SIZE, PARTS, PART_NO, type PartId } from '../components/parts'
import { V2_PARTS_META } from './v2Parts'
import { PARTS_TRUST } from '../content'
import { useReducedMotion } from '../lib/motion'

export type StudioView = '3d' | 'film'
type Category = 'all' | 'sensing' | 'cooling' | 'control' | 'enclosure'
type PanelMode = 'story' | 'explore'

export type HardwareExternalFocus = {
  stepIndex: number
  partId?: PartId | null
  openExplore?: boolean
  seq: number
}

const EASE = [0.22, 1, 0.36, 1] as const
const mm = (n: number) => Math.round(n * 1000)
const clampZoom = (v: number) => Math.max(0.75, Math.min(2.1, v))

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

type StoryStep = {
  id: string
  n: string
  short: string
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
    short: 'Housing & display',
    title: 'One compact housing for one small enclosed room.',
    body: 'Source 3D model measures approx. 318 × 255 × 159 mm (final production dimensions may vary). Designed for tabletop or wall-mounted placement, with intake and exhaust vents and a front status readout.',
    mode: 'tour',
    active: null,
    flow: false,
    pose: { yaw: -0.62, pitch: 0.16, keepContext: true },
    related: ['enclosure', 'display'],
  },
  {
    id: 'sensing',
    n: '02',
    short: 'Sensors & tank',
    title: 'Humidity, temperature, and tank level monitored continuously.',
    body: 'Room sensors sample ambient humidity and temperature behind the intake grille, while a level sensor monitors the 1 L tank so you are warned before it fills.',
    mode: 'cutaway',
    active: 'sensor',
    flow: false,
    pose: { yaw: -0.18, pitch: 0.14, keepContext: true },
    related: ['sensor', 'buzzer'],
  },
  {
    id: 'brain',
    n: '03',
    short: 'Controller & relay',
    title: 'Scores sustained risk locally, then switches the cooling stack.',
    body: 'The controller board computes the Mold Risk Index on the device. When the risk pattern stays high, the relay module powers the cooling stack automatically.',
    mode: 'cutaway',
    active: 'controller',
    flow: false,
    pose: { yaw: 0.42, pitch: 0.18, keepContext: true },
    related: ['controller', 'relay', 'usb'],
  },
  {
    id: 'cooling',
    n: '04',
    short: 'Cooling & airflow',
    title: 'Airflow moves damp room air across chilled fins.',
    body: 'An axial circulation fan pulls enclosed room air over extruded aluminum heatsink fins bonded to the thermoelectric cooling stack, condensing moisture into the tank.',
    mode: 'cutaway',
    active: 'fan',
    flow: true,
    pose: { yaw: -1.35, pitch: 0.14, keepContext: true },
    related: ['fan', 'heatsink', 'peltier'],
  },
  {
    id: 'exploded',
    n: '05',
    short: '12 modeled parts',
    title: '12 labeled assembly groups from the 3D model.',
    body: 'The 3D model organizes the housing, sensors, cooling stack, controller, and mounting hardware so you can see how the prototype fits together. Final component selections are confirmed in the product documentation.',
    mode: 'explode',
    active: null,
    flow: true,
    pose: { yaw: -0.66, pitch: 0.24, keepContext: true },
    related: ['misc', 'enclosure', 'audio'],
  },
]

type Chapter = {
  id: string
  time: number
  end: number
  stamp: string
  label: string
  detail: string
  specTag: string
  hardwareStep: number
  hardwarePart: PartId | null
  inspectLabel: string
}

const CHAPTERS: Chapter[] = [
  {
    id: 'risk',
    time: 0.0,
    end: 6.0,
    stamp: '0:02',
    label: 'Risk Index',
    detail: 'Front display shows the sample Mold Risk Index and Safe/Watch/Act band directly on the unit.',
    specTag: 'Front display · Local readout',
    hardwareStep: 0,
    hardwarePart: 'display',
    inspectLabel: 'Inspect display in 3D',
  },
  {
    id: 'cooling',
    time: 6.0,
    end: 10.0,
    stamp: '0:06',
    label: 'Cooling stack',
    detail: 'Exploded assembly shows the axial fan, extruded aluminum heatsink, and thermoelectric cooling stack.',
    specTag: '12 modeled parts · Cooling stack',
    hardwareStep: 3,
    hardwarePart: 'fan',
    inspectLabel: 'Inspect cooling stack in 3D',
  },
  {
    id: 'tank',
    time: 10.0,
    end: 14.0,
    stamp: '0:10',
    label: '1 L tank',
    detail: 'Condensed moisture drains into the removable 1 L tank at the base, monitored for fill level.',
    specTag: '1 L removable tank · Fill-level sensor',
    hardwareStep: 1,
    hardwarePart: 'sensor',
    inspectLabel: 'Inspect sensing & tank in 3D',
  },
  {
    id: 'cycle',
    time: 14.0,
    end: 18.0,
    stamp: '0:14',
    label: 'Automatic cycle',
    detail: 'The controller scores sustained room conditions locally, switches the relay to dry, and returns to standby.',
    specTag: 'Controller · Relay switching',
    hardwareStep: 2,
    hardwarePart: 'controller',
    inspectLabel: 'Inspect controller in 3D',
  },
  {
    id: 'summary',
    time: 18.0,
    end: 20.0,
    stamp: '0:18',
    label: 'Summary',
    detail: 'One compact housing for one small enclosed room, sold once at ₱9,994 with the companion app included.',
    specTag: 'Approx. 318 × 255 × 159 mm · ₱9,994 once',
    hardwareStep: 4,
    hardwarePart: null,
    inspectLabel: 'Explore exploded view',
  },
]

const OPERATING_STAGES = [
  {
    n: '01',
    name: 'Sense',
    head: 'Sense the room continuously',
    body: 'Humidity and temperature are read inside one small enclosed room, along with water-tank fill level for the removable 1 L tank.',
    stepIndex: 1,
  },
  {
    n: '02',
    name: 'Analyze',
    head: 'Score sustained risk locally',
    body: 'The controller combines humidity, temperature, and duration instead of reacting to a single short reading.',
    stepIndex: 2,
  },
  {
    n: '03',
    name: 'Respond',
    head: 'Switch on automatic drying',
    body: 'When the risk pattern stays high, the relay powers the thermoelectric cooling stack and fan until conditions settle.',
    stepIndex: 3,
  },
  {
    n: '04',
    name: 'Monitor',
    head: 'Check status from your phone',
    body: 'View room status, alerts, history, and manual override in the companion app while the device is online.',
    stepIndex: 0,
  },
]

const VERIFICATION_STATUS = [
  {
    badge: 'Confirmed scope',
    dot: '#5eead4',
    label: 'Defined product scope',
    items: [
      'One small enclosed room (tabletop or wall-mounted)',
      'Built-in thermoelectric dehumidifier and 1 L removable tank',
      'Companion app included; one-time price ₱9,994 (feasibility study, Section 3.4)',
      'Feedback site only; no payment is taken here',
    ],
  },
  {
    badge: 'CAD measurement',
    dot: '#93c5fd',
    label: 'Measured from source 3D model',
    items: [
      `Approx. ${mm(MODEL_SIZE[0])} × ${mm(MODEL_SIZE[1])} × ${mm(MODEL_SIZE[2])} mm overall size`,
      '12 labeled assembly groups shown in the interactive 3D viewer',
      'Final production dimensions and enclosure materials may vary',
    ],
  },
  {
    badge: 'Pending sign-off',
    dot: '#fbbf24',
    label: 'Confirmed during testing & sign-off',
    items: [
      'Final sensor, relay, and controller hardware revision',
      'Calibrated activation thresholds for Watch and Act',
      'Bench moisture extraction rate, power draw, and acoustic dBA',
      'Retail availability, delivery, and warranty terms',
    ],
  },
]

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${r < 10 ? '0' : ''}${r}`
}

type Props = {
  studioView: StudioView
  onStudioViewChange: (view: StudioView) => void
  filmAutoplaySeq?: number
  externalFocus?: HardwareExternalFocus | null
}

export default function HardwareStudio({
  studioView,
  onStudioViewChange,
  filmAutoplaySeq = 0,
  externalFocus = null,
}: Props) {
  const reducedMotion = useReducedMotion()

  // 3D Model state
  const [panelMode, setPanelMode] = useState<PanelMode>('story')
  const [storyIndex, setStoryIndex] = useState(0)
  const [active, setActive] = useState<PartId | null>(null)
  const [category, setCategory] = useState<Category>('all')
  const [mode, setMode] = useState<V2ViewerMode>('cutaway')
  const [explodePct, setExplodePct] = useState(0)
  const [showFlow, setShowFlow] = useState(false)
  const [showPins, setShowPins] = useState(true)
  const [zoom, setZoom] = useState(1)
  const [autoSpin, setAutoSpin] = useState(true)
  const [resetKey, setResetKey] = useState(0)
  const [fallback, setFallback] = useState(false)
  const [prevFocusSeq, setPrevFocusSeq] = useState<number>(externalFocus?.seq ?? 0)

  // Video state
  const videoRef = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [slowMo, setSlowMo] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(20)
  const [videoFailed, setVideoFailed] = useState(false)

  // Footer strip state
  const [activeStage, setActiveStage] = useState(0)
  const [specsOpen, setSpecsOpen] = useState(false)
  const [openSpec, setOpenSpec] = useState<string | null>(null)

  const studioTabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const layerTabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const stageTabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const canFullscreen = typeof document !== 'undefined' && Boolean(document.fullscreenEnabled)

  if (externalFocus && externalFocus.seq !== prevFocusSeq) {
    setPrevFocusSeq(externalFocus.seq)
    const clampedIdx = Math.max(0, Math.min(STORY_STEPS.length - 1, externalFocus.stepIndex))
    setStoryIndex(clampedIdx)
    setZoom(1)
    if (externalFocus.openExplore || externalFocus.partId) {
      setPanelMode('explore')
      setCategory('all')
      setActive(externalFocus.partId ?? null)
      setMode(externalFocus.partId ? 'cutaway' : 'explode')
      setExplodePct(externalFocus.partId ? 0 : 75)
      setShowFlow(clampedIdx === 3)
      setAutoSpin(false)
    } else {
      setPanelMode('story')
      setActive(null)
    }
  }

  useEffect(() => {
    const vid = videoRef.current
    if (!vid) return
    vid.muted = true
    vid.defaultMuted = true
    const onVis = () => {
      if (document.hidden) vid.pause()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [studioView])

  useEffect(() => {
    if (studioView !== 'film' || filmAutoplaySeq === 0 || videoFailed || reducedMotion) return
    const vid = videoRef.current
    if (!vid) return
    vid.play().catch(() => {})
  }, [studioView, filmAutoplaySeq, videoFailed, reducedMotion])

  useEffect(() => {
    const vid = videoRef.current
    if (!vid) return
    vid.playbackRate = slowMo ? 0.5 : 1.0
  }, [slowMo])

  const currentStep = STORY_STEPS[storyIndex]
  const effectiveActive = panelMode === 'story' ? currentStep.active : active
  const effectiveMode = panelMode === 'story' ? currentStep.mode : mode
  const effectiveFlow = panelMode === 'story' ? currentStep.flow : showFlow
  const effectiveSpin = panelMode === 'story' ? false : autoSpin && !reducedMotion
  const effectivePose = panelMode === 'story' ? currentStep.pose : null
  const effectiveExplodeAmount =
    panelMode === 'story' ? (currentStep.mode === 'explode' ? 1 : 0) : explodePct / 100

  const filteredParts = useMemo(
    () => (category === 'all' ? PARTS : PARTS.filter((p) => CATEGORY_MAP[p.id] === category)),
    [category],
  )
  const selectedPartMeta = active ? V2_PARTS_META[active] : null

  const activeChapterIdx = useMemo(() => {
    for (let i = CHAPTERS.length - 1; i >= 0; i--) {
      if (time >= CHAPTERS[i].time - 0.1) return i
    }
    return 0
  }, [time])
  const activeChapterObj = CHAPTERS[activeChapterIdx]
  const pct = duration > 0 ? Math.min(100, (time / duration) * 100) : 0
  const currentStage = OPERATING_STAGES[activeStage]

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
      return
    }
    setActive(null)
    setZoom(1)
    setExplodePct(0)
    setMode('cutaway')
    setResetKey((k) => k + 1)
  }

  const stepPart = (dir: 1 | -1) => {
    if (!filteredParts.length) return
    const cur = active ? filteredParts.findIndex((p) => p.id === active) : -1
    const next =
      cur === -1
        ? dir === 1
          ? 0
          : filteredParts.length - 1
        : (cur + dir + filteredParts.length) % filteredParts.length
    setActive(filteredParts[next].id)
    setAutoSpin(false)
  }

  const togglePlay = () => {
    const vid = videoRef.current
    if (!vid || videoFailed) return
    if (vid.paused) vid.play().catch(() => {})
    else vid.pause()
  }

  const toggleMute = () => {
    const vid = videoRef.current
    if (!vid) return
    vid.muted = !vid.muted
    setMuted(vid.muted)
  }

  const seekTo = (t: number) => {
    const clamped = Math.max(0, Math.min(duration, t))
    setTime(clamped)
    const vid = videoRef.current
    if (!vid || videoFailed) return
    try {
      vid.currentTime = clamped
    } catch {
      // Metadata not yet loaded
    }
  }

  const jumpToChapter = (t: number) => {
    seekTo(t === 0 ? 0.2 : t + 0.15)
    const vid = videoRef.current
    if (!vid || videoFailed || reducedMotion) return
    vid.play().catch(() => {})
  }

  const inspectIn3D = (stepIndex: number, partId?: PartId | null, scrollToSection = false) => {
    const clamped = Math.max(0, Math.min(STORY_STEPS.length - 1, stepIndex))
    setStoryIndex(clamped)
    setZoom(1)
    if (partId) {
      setPanelMode('explore')
      setCategory('all')
      setActive(partId)
      setMode('cutaway')
      setExplodePct(0)
      setShowFlow(clamped === 3)
      setAutoSpin(false)
    } else {
      setPanelMode('story')
      setActive(null)
    }
    onStudioViewChange('3d')
    if (scrollToSection) {
      document.getElementById('v2-hardware')?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      })
    }
  }

  const onStudioTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const order: StudioView[] = ['film', '3d']
    const idx = order.indexOf(studioView)
    let next: number | null = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') next = idx === 0 ? 1 : 0
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = 1
    if (next === null) return
    e.preventDefault()
    onStudioViewChange(order[next])
    studioTabRefs.current[next]?.focus()
  }

  const onLayerTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (storyIndex + 1) % STORY_STEPS.length
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      next = (storyIndex - 1 + STORY_STEPS.length) % STORY_STEPS.length
    } else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = STORY_STEPS.length - 1
    if (next === null) return
    e.preventDefault()
    setStoryIndex(next)
    setZoom(1)
    layerTabRefs.current[next]?.focus()
  }

  const onStageTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null
    if (e.key === 'ArrowRight') next = (activeStage + 1) % OPERATING_STAGES.length
    else if (e.key === 'ArrowLeft') {
      next = (activeStage - 1 + OPERATING_STAGES.length) % OPERATING_STAGES.length
    } else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = OPERATING_STAGES.length - 1
    if (next === null) return
    e.preventDefault()
    setActiveStage(next)
    stageTabRefs.current[next]?.focus()
  }

  return (
    <section
      id="v2-hardware"
      className="v2-theater-band v2-dark scroll-mt-16 py-16 lg:py-20"
    >
      <div className="v2-shell">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-[640px]">
            <h2 className="text-[clamp(2.15rem,4vw,3.45rem)] leading-[1.02] font-bold tracking-[-0.034em] text-white">
              One unit with sensing and drying built in.
            </h2>
            <p className="mt-3 max-w-[56ch] text-[15.5px] leading-[1.6] text-[#b9cde3]">
              Watch the 20-second hardware video or inspect all 12 modeled assembly groups in interactive 3D.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Hardware studio mode"
            onKeyDown={onStudioTabKey}
            className="inline-flex w-fit shrink-0 rounded-[12px] border border-[#d8e8f9]/20 bg-[#0f2440] p-1"
          >
            <button
              ref={(el) => {
                studioTabRefs.current[0] = el
              }}
              id="v2-studio-tab-film"
              type="button"
              role="tab"
              tabIndex={studioView === 'film' ? 0 : -1}
              aria-selected={studioView === 'film'}
              aria-controls="v2-studio-panel-film"
              onClick={() => onStudioViewChange('film')}
              className={`relative inline-flex min-h-[44px] items-center gap-2 rounded-[9px] px-4 text-[13.5px] font-medium whitespace-nowrap transition-colors ${
                studioView === 'film' ? 'text-[#0c1a2e]' : 'text-[#c3d3e7] hover:text-white'
              }`}
            >
              {studioView === 'film' && (
                <motion.span
                  layoutId="v2-studio-mode-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  className="absolute inset-0 rounded-[9px] bg-white"
                />
              )}
              <Film className="relative z-10 size-4" strokeWidth={2} aria-hidden="true" />
              <span className="relative z-10">20-second video</span>
            </button>

            <button
              ref={(el) => {
                studioTabRefs.current[1] = el
              }}
              id="v2-studio-tab-3d"
              type="button"
              role="tab"
              tabIndex={studioView === '3d' ? 0 : -1}
              aria-selected={studioView === '3d'}
              aria-controls="v2-studio-panel-3d"
              onClick={() => onStudioViewChange('3d')}
              className={`relative inline-flex min-h-[44px] items-center gap-2 rounded-[9px] px-4 text-[13.5px] font-medium whitespace-nowrap transition-colors ${
                studioView === '3d' ? 'text-[#0c1a2e]' : 'text-[#c3d3e7] hover:text-white'
              }`}
            >
              {studioView === '3d' && (
                <motion.span
                  layoutId="v2-studio-mode-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  className="absolute inset-0 rounded-[9px] bg-white"
                />
              )}
              <Box className="relative z-10 size-4" strokeWidth={2} aria-hidden="true" />
              <span className="relative z-10">3D Model</span>
            </button>
          </div>
        </div>

        {/* Active Studio Panel */}
        <div className="mt-8">
          {studioView === '3d' ? (
            <motion.div
              key="studio-3d"
              id="v2-studio-panel-3d"
              role="tabpanel"
              aria-labelledby="v2-studio-tab-3d"
              initial={{ opacity: 0.78 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.14, ease: EASE }}
              className="grid gap-6 lg:grid-cols-12 lg:items-start"
            >
                <div className="overflow-hidden rounded-[20px] border border-[#d8e8f9]/18 bg-[#0e2038] lg:col-span-7">
                  <div className="v2-studio-stage relative h-[380px] w-full overflow-hidden text-[#d8e8ff] sm:h-[440px] lg:h-[500px]">
                    <V2DeviceViewer
                      active={effectiveActive}
                      onSelect={(id) => {
                        if (id) enterExploreWith(id)
                        else setActive(null)
                      }}
                      autoSpin={effectiveSpin}
                      mode={effectiveMode}
                      storyPose={effectivePose}
                      backdrop="studio"
                      showFlow={effectiveFlow}
                      zoom={zoom}
                      explodeAmount={effectiveExplodeAmount}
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
                      onRequestReset={handleReset}
                      resetKey={resetKey}
                      hotspots={showPins}
                      visibleHotspots={
                        showPins
                          ? panelMode === 'story'
                            ? currentStep.related
                            : undefined
                          : []
                      }
                      onFallback={() => setFallback(true)}
                    />
                  </div>

                  {fallback ? (
                    <div className="border-t border-[#d8e8f9]/14 bg-[#0f2440] px-4 py-3 text-[13px] text-[#c3d3e7]">
                      Static preview shown because 3D graphics are unavailable in this browser. Layer and part selectors still show component notes.
                    </div>
                  ) : (
                    <div className="space-y-3 border-t border-[#d8e8f9]/14 bg-[#0f2440] px-3.5 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div
                          role="group"
                          aria-label="Studio 3D view mode"
                          className="inline-flex rounded-[10px] border border-[#d8e8f9]/16 bg-[#0b1b30] p-0.5"
                        >
                          {MODE_OPTIONS.map(({ id, label, Icon }) => {
                            const isOn = effectiveMode === id
                            return (
                              <button
                                key={id}
                                type="button"
                                aria-pressed={isOn}
                                onClick={() => {
                                  setPanelMode('explore')
                                  setMode(id)
                                  setExplodePct(id === 'explode' ? 100 : 0)
                                  if (id === 'explode') setAutoSpin(false)
                                }}
                                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] px-2.5 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                                  isOn
                                    ? 'bg-white text-[#0c1a2e]'
                                    : 'text-[#c3d3e7] hover:text-white'
                                }`}
                              >
                                <Icon className="size-3.5" strokeWidth={2} aria-hidden="true" />
                                <span>{label}</span>
                              </button>
                            )
                          })}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setShowPins((v) => !v)}
                            aria-pressed={showPins}
                            title={showPins ? 'Hide part pins' : 'Show part pins'}
                            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-[10px] border px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors ${
                              showPins
                                ? 'border-white/80 bg-white text-[#0c1a2e]'
                                : 'border-[#d8e8f9]/22 text-[#eaf2fc] hover:border-white'
                            }`}
                          >
                            <MapPin className="size-3.5" strokeWidth={2} aria-hidden="true" />
                            <span className="sr-only xl:not-sr-only">Pins</span>
                          </button>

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
                            title="Toggle illustrative airflow overlay"
                            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-[10px] border px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors ${
                              effectiveFlow
                                ? 'border-[#60a5fa] bg-[#2563eb] text-white'
                                : 'border-[#d8e8f9]/22 text-[#eaf2fc] hover:border-white'
                            }`}
                          >
                            <Wind className="size-3.5" strokeWidth={2} aria-hidden="true" />
                            <span className="sr-only xl:not-sr-only">Flow</span>
                          </button>

                          <div className="inline-flex items-center overflow-hidden rounded-[10px] border border-[#d8e8f9]/22">
                            <button
                              type="button"
                              onClick={() => setZoom((z) => clampZoom(z - 0.18))}
                              disabled={zoom <= 0.78}
                              aria-label="Zoom out"
                              className="grid size-[44px] place-items-center text-[#eaf2fc] hover:bg-[#173860] disabled:opacity-35"
                            >
                              <Minus className="size-3.5" strokeWidth={2} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setZoom((z) => clampZoom(z + 0.18))}
                              disabled={zoom >= 2.05}
                              aria-label="Zoom in"
                              className="grid size-[44px] place-items-center border-l border-[#d8e8f9]/18 text-[#eaf2fc] hover:bg-[#173860] disabled:opacity-35"
                            >
                              <Plus className="size-3.5" strokeWidth={2} />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              if (panelMode === 'story') enterExploreWith(null)
                              setAutoSpin((v) => !v)
                            }}
                            aria-pressed={effectiveSpin}
                            aria-label={effectiveSpin ? 'Pause rotation' : 'Auto-spin'}
                            title={effectiveSpin ? 'Pause rotation' : 'Auto-spin'}
                            className={`grid size-[44px] place-items-center rounded-[10px] border transition-colors ${
                              effectiveSpin
                                ? 'border-white/80 bg-white text-[#0c1a2e]'
                                : 'border-[#d8e8f9]/22 text-[#eaf2fc] hover:border-white'
                            }`}
                          >
                            <RefreshCw className="size-3.5" strokeWidth={2} />
                          </button>

                          <button
                            type="button"
                            onClick={handleReset}
                            aria-label="Reset camera view"
                            title="Reset camera view"
                            className="grid size-[44px] place-items-center rounded-[10px] border border-[#d8e8f9]/22 text-[#eaf2fc] hover:border-white"
                          >
                            <RotateCcw className="size-3.5" strokeWidth={2} />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 border-t border-[#d8e8f9]/12 pt-2.5">
                        <label
                          htmlFor="v2-studio-explode"
                          className="shrink-0 text-[12px] font-medium text-[#b9cde3]"
                        >
                          Explode layers
                        </label>
                        <input
                          id="v2-studio-explode"
                          type="range"
                          min={0}
                          max={100}
                          step={1}
                          value={Math.round(effectiveExplodeAmount * 100)}
                          aria-valuetext={`${Math.round(effectiveExplodeAmount * 100)} percent exploded`}
                          onChange={(e) => {
                            const v = Number(e.target.value)
                            setPanelMode('explore')
                            setExplodePct(v)
                            setMode(v > 4 ? 'explode' : 'cutaway')
                            setAutoSpin(false)
                          }}
                          className="v2-slider flex-1"
                          style={{ '--v2-pct': `${Math.round(effectiveExplodeAmount * 100)}%` } as CSSProperties}
                        />
                        <span className="v2-tabular min-w-[38px] text-right font-mono text-[12px] text-[#93c5fd]">
                          {Math.round(effectiveExplodeAmount * 100)}%
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right 5 cols: Guided Layers & 12-Part Inspector */}
                <div className="flex flex-col overflow-hidden rounded-[20px] border border-[#d8e8f9]/18 bg-[#0f2440] lg:col-span-5">
                  <div className="flex items-center gap-1 border-b border-[#d8e8f9]/14 bg-[#0b1b30] p-2">
                    <button
                      type="button"
                      aria-pressed={panelMode === 'story'}
                      onClick={() => setPanelMode('story')}
                      className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[10px] px-3 text-[13px] font-medium whitespace-nowrap transition-colors ${
                        panelMode === 'story'
                          ? 'bg-white text-[#0c1a2e]'
                          : 'text-[#b9cde3] hover:text-white'
                      }`}
                    >
                      <BookOpen className="size-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>5 Guided layers</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={panelMode === 'explore'}
                      onClick={() => enterExploreWith(effectiveActive)}
                      className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[10px] px-3 text-[13px] font-medium whitespace-nowrap transition-colors ${
                        panelMode === 'explore'
                          ? 'bg-white text-[#0c1a2e]'
                          : 'text-[#b9cde3] hover:text-white'
                      }`}
                    >
                      <Compass className="size-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>All 12 parts</span>
                    </button>
                  </div>

                  <div className="flex-1 p-5">
                    {panelMode === 'story' ? (
                      <div className="flex flex-col justify-between gap-5">
                        <div
                          role="tablist"
                          aria-label="Guided hardware layers"
                          onKeyDown={onLayerTabKey}
                          className="divide-y divide-[#d8e8f9]/12 border-b border-[#d8e8f9]/12"
                        >
                          {STORY_STEPS.map((st, idx) => {
                            const isOn = idx === storyIndex
                            return (
                              <button
                                key={st.id}
                                ref={(el) => {
                                  layerTabRefs.current[idx] = el
                                }}
                                id={`v2-layer-tab-${st.id}`}
                                type="button"
                                role="tab"
                                tabIndex={isOn ? 0 : -1}
                                aria-selected={isOn}
                                aria-controls={`v2-layer-panel-${st.id}`}
                                onClick={() => {
                                  setStoryIndex(idx)
                                  setZoom(1)
                                }}
                                className={`flex min-h-[46px] w-full items-center justify-between gap-3 px-2 py-2.5 text-left transition-colors ${
                                  isOn ? 'text-white' : 'text-[#93aecb] hover:text-white'
                                }`}
                              >
                                <span className="flex items-center gap-3">
                                  <span
                                    className={`v2-tabular font-mono text-[12px] font-semibold ${
                                      isOn ? 'text-[#60a5fa]' : 'text-[#6c88a8]'
                                    }`}
                                  >
                                    {st.n}
                                  </span>
                                  <span className={`text-[14px] ${isOn ? 'font-semibold' : 'font-medium'}`}>
                                    {st.short}
                                  </span>
                                </span>
                                {isOn && (
                                  <span className="h-1.5 w-1.5 rounded-full bg-[#60a5fa]" aria-hidden="true" />
                                )}
                              </button>
                            )
                          })}
                        </div>

                        <motion.div
                          key={currentStep.id}
                          id={`v2-layer-panel-${currentStep.id}`}
                          role="tabpanel"
                          aria-labelledby={`v2-layer-tab-${currentStep.id}`}
                          initial={{ opacity: 0.78 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.14, ease: EASE }}
                          className="space-y-3"
                        >
                          <h3 className="font-display text-[20px] leading-[1.2] font-[650] text-white">
                            {currentStep.title}
                          </h3>
                          <p className="text-[14px] leading-[1.6] text-[#b9cde3]">
                            {currentStep.body}
                          </p>
                          <div className="flex flex-wrap gap-2 pt-1">
                            {currentStep.related.map((pid) => (
                              <button
                                key={pid}
                                type="button"
                                onClick={() => enterExploreWith(pid)}
                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] border border-[#d8e8f9]/20 bg-[#152b49] px-3 text-[12px] font-medium text-[#eaf2fc] transition-colors hover:border-[#60a5fa] hover:text-white"
                              >
                                <span className="font-mono text-[#93c5fd]">{PART_NO[pid]}</span>
                                <span>{V2_PARTS_META[pid].name}</span>
                              </button>
                            ))}
                          </div>
                        </motion.div>

                        <div className="flex items-center justify-between border-t border-[#d8e8f9]/12 pt-4">
                          <span className="v2-tabular font-mono text-[12px] text-[#93aecb]">
                            Layer 0{storyIndex + 1} / 0{STORY_STEPS.length}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-label="Previous layer"
                              disabled={storyIndex === 0}
                              onClick={() => {
                                setStoryIndex((i) => Math.max(0, i - 1))
                                setZoom(1)
                              }}
                              className="grid size-11 place-items-center rounded-[10px] border border-[#d8e8f9]/22 text-white transition-colors hover:border-white disabled:opacity-35"
                            >
                              <ArrowLeft className="size-4" strokeWidth={2} />
                            </button>
                            <button
                              type="button"
                              aria-label="Next layer"
                              onClick={() => {
                                if (storyIndex < STORY_STEPS.length - 1) {
                                  setStoryIndex((i) => i + 1)
                                  setZoom(1)
                                } else {
                                  enterExploreWith(PARTS[0].id, 'explode')
                                }
                              }}
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-[#2563eb] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#3b82f6]"
                            >
                              <span>{storyIndex < STORY_STEPS.length - 1 ? 'Next' : 'Inspect all 12'}</span>
                              <ArrowRight className="size-3.5" strokeWidth={2} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex flex-wrap gap-1.5">
                          {CATEGORIES.map((c) => {
                            const on = category === c.id
                            return (
                              <button
                                key={c.id}
                                type="button"
                                aria-pressed={on}
                                onClick={() => setCategory(c.id)}
                                className={`min-h-[44px] rounded-[8px] border px-3 text-[12px] font-medium transition-colors ${
                                  on
                                    ? 'border-white bg-white text-[#0c1a2e]'
                                    : 'border-[#d8e8f9]/18 text-[#b9cde3] hover:border-white hover:text-white'
                                }`}
                              >
                                {c.label}
                              </button>
                            )
                          })}
                        </div>

                        <div className="rounded-[12px] border border-[#d8e8f9]/16 bg-[#0b1b30] p-4">
                          {active && selectedPartMeta ? (
                            <>
                              <div className="flex flex-wrap items-baseline justify-between gap-2 text-[12px]">
                                <span className="font-medium text-[#60a5fa]">
                                  <span className="font-mono font-semibold">{PART_NO[active]}</span>
                                  {' · '}
                                  {CATEGORIES.find((c) => c.id === CATEGORY_MAP[active])?.label}
                                </span>
                                <span className="text-[#93aecb]">3D model group</span>
                              </div>
                              <h3 className="mt-1.5 font-display text-[18px] font-[650] text-white">
                                {selectedPartMeta.name}
                              </h3>
                              <p className="mt-1.5 text-[13px] leading-relaxed text-[#b9cde3]">
                                {selectedPartMeta.what} {selectedPartMeta.role}
                              </p>
                            </>
                          ) : (
                            <p className="text-[13px] leading-relaxed text-[#b9cde3]">
                              Select any assembly group below or tap a numbered pin on the 3D unit to inspect its role.
                            </p>
                          )}
                        </div>

                        <div className="grid max-h-[264px] grid-cols-2 gap-1.5 overflow-y-auto pr-0.5">
                          {filteredParts.map((part) => {
                            const on = active === part.id
                            const meta = V2_PARTS_META[part.id]
                            return (
                              <button
                                key={part.id}
                                type="button"
                                aria-pressed={on}
                                onClick={() => {
                                  setActive(part.id)
                                  setAutoSpin(false)
                                }}
                                className={`flex min-h-[44px] items-center gap-2 rounded-[9px] border px-2.5 py-2 text-left text-[12px] transition-colors ${
                                  on
                                    ? 'border-[#60a5fa] bg-[#2563eb] text-white'
                                    : 'border-[#d8e8f9]/14 bg-[#152b49] text-[#d8e8f9] hover:border-[#60a5fa]/60 hover:text-white'
                                }`}
                              >
                                <span
                                  className={`v2-tabular font-mono text-[12px] font-semibold ${
                                    on ? 'text-white' : 'text-[#93c5fd]'
                                  }`}
                                >
                                  {PART_NO[part.id]}
                                </span>
                                <span className="truncate font-medium">{meta.name}</span>
                              </button>
                            )
                          })}
                        </div>

                        <div className="flex items-center justify-between border-t border-[#d8e8f9]/12 pt-3">
                          <span className="font-mono text-[12px] text-[#93aecb] v2-tabular">
                            {filteredParts.length} assembly groups
                          </span>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              aria-label="Previous assembly group"
                              onClick={() => stepPart(-1)}
                              className="grid size-11 place-items-center rounded-[10px] border border-[#d8e8f9]/22 text-white hover:border-white"
                            >
                              <ArrowLeft className="size-4" strokeWidth={2} />
                            </button>
                            <button
                              type="button"
                              aria-label="Next assembly group"
                              onClick={() => stepPart(1)}
                              className="grid size-11 place-items-center rounded-[10px] border border-[#d8e8f9]/22 text-white hover:border-white"
                            >
                              <ArrowRight className="size-4" strokeWidth={2} />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="studio-film"
                id="v2-studio-panel-film"
                role="tabpanel"
                aria-labelledby="v2-studio-tab-film"
                initial={{ opacity: 0.78 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.14, ease: EASE }}
                className="overflow-hidden rounded-[20px] border border-[#d8e8f9]/18 bg-[#0e2038]"
              >
                <div className="relative aspect-[16/9] max-h-[560px] w-full bg-[#081425]">
                  {videoFailed ? (
                    <div className="relative h-full w-full">
                      <img
                        src="/moldguard-teaser-poster.jpg"
                        alt="MoldGuard hardware video poster showing the white enclosure and green display"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-[#081425]/92 px-5 py-3 text-center text-[13px] text-[#eaf2fc]">
                        Video preview unavailable in this browser. Switch to the 3D Model tab to explore the assembly.
                      </div>
                    </div>
                  ) : (
                    <video
                      ref={videoRef}
                      className="h-full w-full cursor-pointer object-contain bg-[#081425]"
                      src="/moldguard-teaser.mp4"
                      poster="/moldguard-teaser-poster.jpg"
                      muted={muted}
                      loop
                      playsInline
                      preload="metadata"
                      onClick={togglePlay}
                      onLoadedMetadata={(e) => {
                        const d = e.currentTarget.duration
                        if (Number.isFinite(d) && d > 0) setDuration(d)
                        e.currentTarget.playbackRate = slowMo ? 0.5 : 1.0
                      }}
                      onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
                      onPlay={() => setPlaying(true)}
                      onPause={() => setPlaying(false)}
                      onError={() => setVideoFailed(true)}
                      aria-label="20-second MoldGuard hardware video render showing sample readings, cooling stack, 1 L tank, and housing"
                    />
                  )}

                  {!videoFailed && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-3.5 left-3.5 z-10 inline-flex items-center gap-2 rounded-[8px] border border-[#eaf2fc]/22 bg-[#0b1b30]/90 px-2.5 py-1.5 text-[12px] font-medium text-[#eaf2fc]"
                    >
                      <span className="font-mono text-[#93c5fd]">
                        0{activeChapterIdx + 1} / 0{CHAPTERS.length}
                      </span>
                      <span className="h-3 w-px bg-[#eaf2fc]/25" />
                      <span>{activeChapterObj.label}</span>
                    </div>
                  )}

                  {!playing && !videoFailed && (
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label="Play 20-second MoldGuard video"
                      className="absolute inset-0 m-auto grid size-16 place-items-center rounded-2xl border border-[#eaf2fc]/35 bg-[#0f2747]/92 text-white transition-transform duration-150 hover:scale-105 hover:bg-[#1d4ed8]"
                    >
                      <Play className="size-6 translate-x-0.5" fill="currentColor" strokeWidth={1.8} />
                    </button>
                  )}
                </div>

                <div className="flex flex-col gap-3 border-t border-[#eaf2fc]/14 bg-[#0f2440] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="max-w-[64ch]">
                    <p className="text-[12px] text-[#93c5fd] v2-tabular">
                      <span className="font-mono">{activeChapterObj.stamp}</span>
                      {' · '}
                      {activeChapterObj.specTag}
                    </p>
                    <p className="mt-1 text-[14.5px] leading-snug text-[#f1f6fd]">
                      {activeChapterObj.detail}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      inspectIn3D(activeChapterObj.hardwareStep, activeChapterObj.hardwarePart)
                    }
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-[10px] border border-[#eaf2fc]/25 bg-[#152b49] px-4 text-[13px] font-medium text-white whitespace-nowrap transition-colors hover:border-white hover:bg-[#2563eb]"
                  >
                    <Box className="size-3.5" strokeWidth={2} aria-hidden="true" />
                    <span>{activeChapterObj.inspectLabel}</span>
                    <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>

                {!videoFailed && (
                  <div className="border-t border-[#eaf2fc]/12 bg-[#0f2440] px-5 pt-2.5 pb-1">
                    <div className="relative flex h-11 items-center rounded-md focus-within:ring-2 focus-within:ring-[#93c5fd] focus-within:ring-offset-2 focus-within:ring-offset-[#0f2440]">
                      <div aria-hidden="true" className="pointer-events-none relative h-[3px] w-full rounded-full bg-[#eaf2fc]/18">
                        <div className="h-full rounded-full bg-[#93c5fd]" style={{ width: `${pct}%` }} />
                        {CHAPTERS.slice(1).map((ch) => (
                          <span
                            key={ch.id}
                            style={{ left: `${Math.min(98, (ch.time / duration) * 100)}%` }}
                            className="absolute top-1/2 h-2.5 w-[2px] -translate-x-1/2 -translate-y-1/2 bg-[#eaf2fc]/80"
                          />
                        ))}
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={duration}
                        step={0.1}
                        value={time}
                        onChange={(e) => seekTo(Number(e.target.value))}
                        aria-label="Scrub 20-second hardware video timeline"
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0f2440] px-4 pb-3 sm:px-5">
                  <div role="group" aria-label="Video chapters" className="flex flex-wrap items-center gap-1">
                    {CHAPTERS.map((ch, idx) => {
                      const isOn = idx === activeChapterIdx
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          disabled={videoFailed}
                          onClick={() => jumpToChapter(ch.time)}
                          aria-pressed={isOn}
                          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors disabled:opacity-45 ${
                            isOn
                              ? 'bg-white text-[#0c1a2e]'
                              : 'text-[#c3d3e7] hover:bg-[#173860] hover:text-white'
                          }`}
                        >
                          <span className={`v2-tabular font-mono text-[12px] ${isOn ? 'text-[#1d4ed8]' : 'text-[#93c5fd]'}`}>
                            {ch.stamp}
                          </span>
                          <span>{ch.label}</span>
                        </button>
                      )
                    })}
                  </div>

                  {!videoFailed && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 font-mono text-[12px] text-[#c3d3e7] v2-tabular whitespace-nowrap">
                        {formatTime(time)} / {formatTime(duration)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSlowMo((s) => !s)}
                        aria-pressed={slowMo}
                        className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[8px] border px-3 text-[12px] font-medium whitespace-nowrap transition-colors ${
                          slowMo
                            ? 'border-[#93c5fd] bg-[#2563eb] text-white'
                            : 'border-[#eaf2fc]/22 text-[#eaf2fc] hover:border-white'
                        }`}
                      >
                        <Gauge className="size-3.5" strokeWidth={2} aria-hidden="true" />
                        <span>{slowMo ? '0.5× slow' : '1× speed'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={togglePlay}
                        aria-label={playing ? 'Pause video' : 'Play video'}
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[8px] border border-[#eaf2fc]/22 px-3 text-[12.5px] font-medium text-white whitespace-nowrap hover:border-white"
                      >
                        {playing ? <Pause className="size-3.5" strokeWidth={2} /> : <Play className="size-3.5" strokeWidth={2} />}
                        <span>{playing ? 'Pause' : 'Play'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={toggleMute}
                        aria-label={muted ? 'Unmute video' : 'Mute video'}
                        aria-pressed={!muted}
                        className="grid size-[44px] shrink-0 place-items-center rounded-[8px] border border-[#eaf2fc]/22 text-[#eaf2fc] hover:border-white"
                      >
                        {muted ? <VolumeX className="size-4" strokeWidth={2} /> : <Volume2 className="size-4" strokeWidth={2} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpToChapter(0)}
                        aria-label="Replay video from start"
                        className="grid size-[44px] shrink-0 place-items-center rounded-[8px] border border-[#eaf2fc]/22 text-[#eaf2fc] hover:border-white"
                      >
                        <RotateCcw className="size-4" strokeWidth={2} />
                      </button>
                      {canFullscreen && (
                        <button
                          type="button"
                          onClick={() => videoRef.current?.requestFullscreen?.().catch(() => {})}
                          aria-label="Fullscreen video"
                          className="grid size-[44px] shrink-0 place-items-center rounded-[8px] border border-[#eaf2fc]/22 text-[#eaf2fc] hover:border-white"
                        >
                          <Maximize2 className="size-4" strokeWidth={2} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div className="border-t border-[#eaf2fc]/10 bg-[#0b1b30] px-5 py-2 text-[12px] text-[#93aecb]">
                  20-second render · sample readings · muted by default
                </div>
              </motion.div>
            )}
        </div>

        {/* Four Operating Stages Rail */}
        <div className="mt-10 overflow-hidden rounded-[16px] border border-[#d8e8f9]/16 bg-[#0f2440]">
          <div
            role="tablist"
            aria-label="Four operating stages"
            onKeyDown={onStageTabKey}
            className="grid grid-cols-2 border-b border-[#d8e8f9]/14 sm:grid-cols-4"
          >
            {OPERATING_STAGES.map((item, i) => {
              const selected = i === activeStage
              return (
                <button
                  key={item.n}
                  ref={(el) => {
                    stageTabRefs.current[i] = el
                  }}
                  id={`v2-stage-tab-${item.n}`}
                  type="button"
                  role="tab"
                  tabIndex={selected ? 0 : -1}
                  aria-selected={selected}
                  aria-controls={`v2-stage-panel-${item.n}`}
                  onClick={() => setActiveStage(i)}
                  className={`flex min-h-[60px] items-center justify-between gap-2 px-4 py-3 text-left transition-colors ${
                    i > 0 ? 'sm:border-l sm:border-[#d8e8f9]/14' : ''
                  } ${i % 2 === 1 ? 'border-l border-[#d8e8f9]/14' : ''} ${
                    i >= 2 ? 'border-t border-[#d8e8f9]/14 sm:border-t-0' : ''
                  } ${selected ? 'bg-white text-[#0c1a2e]' : 'text-[#c3d3e7] hover:bg-[#152b49] hover:text-white'}`}
                >
                  <div>
                    <span className={`block font-mono text-[12px] font-semibold v2-tabular ${selected ? 'text-[#1d4ed8]' : 'text-[#93c5fd]'}`}>
                      {item.n}
                    </span>
                    <span className="font-display text-[15px] font-[650]">
                      {item.name}
                    </span>
                  </div>
                  {i < OPERATING_STAGES.length - 1 && (
                    <ArrowRight className={`hidden size-3.5 sm:block ${selected ? 'text-[#1d4ed8]' : 'text-[#6c88a8]'}`} strokeWidth={2} aria-hidden="true" />
                  )}
                </button>
              )
            })}
          </div>
          <div
            id={`v2-stage-panel-${currentStage.n}`}
            role="tabpanel"
            aria-labelledby={`v2-stage-tab-${currentStage.n}`}
            className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="max-w-[68ch] text-[14px] leading-relaxed text-[#d8e8f9]">
              <span className="mr-2 font-mono text-[12px] font-semibold text-[#60a5fa]">{currentStage.n}</span>
              <strong className="font-semibold text-white">{currentStage.head}:</strong>{' '}
              {currentStage.body}
            </p>
            <button
              type="button"
              onClick={() => inspectIn3D(currentStage.stepIndex, null, true)}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 text-[13px] font-medium text-[#93c5fd] underline-offset-4 hover:text-white hover:underline"
            >
              <span>View in 3D</span>
              <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Prototype Scope & Verification Status Ledger */}
        <div className="mt-10 border-t border-[#d8e8f9]/14 pt-8">
          <h3 className="font-display text-[20px] font-[650] text-white">
            Prototype scope &amp; verification status
          </h3>
          <div className="mt-5 grid gap-6 md:grid-cols-3">
            {VERIFICATION_STATUS.map((col) => (
              <div
                key={col.label}
                className="rounded-[14px] border border-[#d8e8f9]/14 bg-[#0f2440] p-5"
              >
                <span className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#d8e8f9]/14 bg-[#0b1b30] px-2.5 py-1 text-[12px] font-medium text-[#eaf2fc]">
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: col.dot }}
                  />
                  {col.badge}
                </span>
                <p className="mt-3 text-[13.5px] font-semibold text-[#93c5fd]">{col.label}</p>
                <ul className="mt-2.5 space-y-2 text-[13.5px] leading-relaxed text-[#d8e8f9]">
                  {col.items.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-[#60a5fa]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Collapsible Plain-English Subsystem Notes */}
        <div className="mt-8 border-t border-[#d8e8f9]/14 pt-4">
          <button
            id="v2-specs-toggle"
            type="button"
            aria-expanded={specsOpen}
            aria-controls="v2-specs-region"
            onClick={() => setSpecsOpen((v) => !v)}
            className="flex min-h-[48px] w-full items-center justify-between gap-4 py-2 text-left text-white transition-colors hover:text-[#93c5fd]"
          >
            <span className="font-display text-[18px] font-[650]">
              The system, in plain English.
              <span className="ml-2.5 font-sans text-[13px] font-normal text-[#93aecb]">
                {PARTS_TRUST.rows.length} plain-English subsystem notes
              </span>
            </span>
            <ChevronDown
              className={`size-5 shrink-0 transition-transform duration-200 ${specsOpen ? 'rotate-180' : ''}`}
              strokeWidth={2}
              aria-hidden="true"
            />
          </button>

          <AnimatePresence initial={false}>
            {specsOpen && (
              <motion.div
                id="v2-specs-region"
                role="region"
                aria-labelledby="v2-specs-toggle"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: EASE }}
                className="overflow-hidden"
              >
                <div className="grid gap-x-8 pt-2 pb-4 sm:grid-cols-2">
                  {PARTS_TRUST.rows.map((row) => {
                    const isRowOpen = openSpec === row.n
                    return (
                      <div key={row.n} className="border-t border-[#d8e8f9]/14">
                        <button
                          id={`v2-spec-btn-${row.n}`}
                          type="button"
                          aria-expanded={isRowOpen}
                          aria-controls={`v2-spec-panel-${row.n}`}
                          onClick={() => setOpenSpec(isRowOpen ? null : row.n)}
                          className="flex min-h-[50px] w-full items-center justify-between gap-3 py-3 text-left text-[14px] font-medium text-[#f1f6fd] hover:text-[#93c5fd]"
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="v2-tabular font-mono text-[12px] text-[#60a5fa]">
                              {row.n}
                            </span>
                            <span>{row.title}</span>
                          </span>
                          <ChevronDown
                            className={`size-4 shrink-0 text-[#93aecb] transition-transform ${isRowOpen ? 'rotate-180 text-white' : ''}`}
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        </button>
                        <AnimatePresence initial={false}>
                          {isRowOpen && (
                            <motion.p
                              id={`v2-spec-panel-${row.n}`}
                              role="region"
                              aria-labelledby={`v2-spec-btn-${row.n}`}
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.16 }}
                              className="overflow-hidden pb-3.5 pl-7 text-[13.5px] leading-relaxed text-[#b9cde3]"
                            >
                              {row.body}
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>
                    )
                  })}
                </div>
                <p className="text-[12px] text-[#93aecb]">
                  Source 3D model measurement: approx. {mm(MODEL_SIZE[0])} × {mm(MODEL_SIZE[1])} × {mm(MODEL_SIZE[2])} mm. Final production dimensions may vary.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
