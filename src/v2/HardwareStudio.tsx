import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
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
  Wind,
} from 'lucide-react'
import V2DeviceViewer from './V2DeviceViewer'
import type { V2Finish, V2StoryPose, V2ViewerMode } from './V2DeviceScene'
import { MODEL_SIZE, PARTS, PART_BY_ID, PART_NO, type PartId } from '../components/parts'
import { LOOP, PARTS_TRUST, type Band } from '../content'
import { prefersReducedMotion } from '../lib/motion'

export type StudioView = '3d' | 'film'
type Category = 'all' | 'sensing' | 'cooling' | 'control' | 'enclosure'
type PanelMode = 'story' | 'explore'

export type HardwareExternalFocus = {
  stepIndex: number
  partId?: PartId | null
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

const FINISH_SWATCHES: { id: V2Finish; label: string; swatch: string }[] = [
  { id: 'arctic', label: 'Arctic finish', swatch: '#d8e3f0' },
  { id: 'slate', label: 'Slate finish', swatch: '#3e5673' },
  { id: 'glacier', label: 'Glacier finish', swatch: '#9ec4ea' },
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
    short: 'Chassis & LCD',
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
    short: 'Sensors & tank',
    title: 'Humidity, temperature, and tank level, read around the clock.',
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
    short: 'ESP32-S3 & relay',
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
    short: 'Fans & Peltier',
    title: 'Dual fans drive moist air across chilled fins.',
    body: 'Two 80 mm axial fans pull room air over extruded aluminium heatsinks bonded to thermoelectric Peltier modules, condensing excess moisture right inside the chassis.',
    mode: 'cutaway',
    active: 'fan',
    flow: true,
    pose: { yaw: -1.35, pitch: 0.14, keepContext: true },
    related: ['fan', 'heatsink', 'peltier'],
  },
  {
    id: 'exploded',
    n: '05',
    short: '12 modules',
    title: '12 off-the-shelf modules. Zero proprietary black boxes.',
    body: 'Every board, sensor, fan, and panel is modular and plain-English documented, serviceable without custom glue or locked subscriptions.',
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
    detail: 'Front 16×2 LCD reports the live Mold Risk Index and Safe/Watch/Act band right on the unit.',
    specTag: '16×2 LCD · Local readout',
    hardwareStep: 0,
    hardwarePart: 'display',
    inspectLabel: 'Inspect display in 3D',
  },
  {
    id: 'cooling',
    time: 6.0,
    end: 10.0,
    stamp: '0:06',
    label: 'Dual fans & heatsink',
    detail: 'Exploded 12-module stack reveals the twin 80 mm axial fans, extruded aluminium fins, and Peltier coolers.',
    specTag: '12 modular assemblies · Dual 80 mm fans',
    hardwareStep: 3,
    hardwarePart: 'fan',
    inspectLabel: 'Inspect cooling stack in 3D',
  },
  {
    id: 'tank',
    time: 10.0,
    end: 14.0,
    stamp: '0:10',
    label: '1 L reservoir',
    detail: 'Extracted condensate drains cleanly down twin funnels into the removable bottom 1-litre tank.',
    specTag: '1 L removable tank · Fill-level sensor',
    hardwareStep: 1,
    hardwarePart: 'sensor',
    inspectLabel: 'Inspect sensing & tank in 3D',
  },
  {
    id: 'loop',
    time: 14.0,
    end: 18.0,
    stamp: '0:14',
    label: 'Closed loop',
    detail: 'ESP32-S3 computes sustained risk locally, closes the relay to dry, and returns quietly to standby.',
    specTag: 'ESP32-S3 · 4-channel relay',
    hardwareStep: 2,
    hardwarePart: 'controller',
    inspectLabel: 'Inspect logic board in 3D',
  },
  {
    id: 'summary',
    time: 18.0,
    end: 20.0,
    stamp: '0:18',
    label: 'Summary',
    detail: 'One compact enclosure built for one small enclosed room, owned outright with no subscription.',
    specTag: 'Approx. 318 × 255 × 159 mm · ₱9,994 once',
    hardwareStep: 4,
    hardwarePart: null,
    inspectLabel: 'Explore exploded view',
  },
]

const LOOP_SPECS = [
  'Ambient sensing behind the intake grille',
  'ESP32-S3 time-weighted Mold Risk Index',
  'Relay drives dual 80 mm fans & Peltier stack',
  '1 L tank monitored; returns to quiet standby',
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
  riskBand: Band
  externalFocus?: HardwareExternalFocus | null
}

export default function HardwareStudio({
  studioView,
  onStudioViewChange,
  filmAutoplaySeq = 0,
  riskBand,
  externalFocus = null,
}: Props) {
  // 3D Dissection state
  const [panelMode, setPanelMode] = useState<PanelMode>('story')
  const [storyIndex, setStoryIndex] = useState(0)
  const [active, setActive] = useState<PartId | null>(null)
  const [category, setCategory] = useState<Category>('all')
  const [mode, setMode] = useState<V2ViewerMode>('cutaway')
  const [explodePct, setExplodePct] = useState(0)
  const [finish, setFinish] = useState<V2Finish>('arctic')
  const [showFlow, setShowFlow] = useState(false)
  const [showPins, setShowPins] = useState(true)
  const [zoom, setZoom] = useState(1)
  const [autoSpin, setAutoSpin] = useState(() => !prefersReducedMotion())
  const [resetKey, setResetKey] = useState(0)
  const [fallback, setFallback] = useState(false)
  const [prevFocusSeq, setPrevFocusSeq] = useState<number>(externalFocus?.seq ?? 0)

  // Film state
  const videoRef = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [slowMo, setSlowMo] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(20)
  const [videoFailed, setVideoFailed] = useState(false)

  // Footer strip state
  const [activeStage, setActiveStage] = useState(0)
  const [specsOpen, setSpecsOpen] = useState(false)
  const [openSpec, setOpenSpec] = useState<string | null>(null)

  // Handle external 1-click "Inspect in 3D" focus jumps
  if (externalFocus && externalFocus.seq !== prevFocusSeq) {
    setPrevFocusSeq(externalFocus.seq)
    const clampedIdx = Math.max(0, Math.min(STORY_STEPS.length - 1, externalFocus.stepIndex))
    setStoryIndex(clampedIdx)
    setZoom(1)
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
  }

  // Trigger autoplay when user explicitly clicks "Watch 20s film" in Hero
  useEffect(() => {
    if (studioView !== 'film' || filmAutoplaySeq === 0 || videoFailed) return
    const vid = videoRef.current
    if (!vid) return
    if (prefersReducedMotion()) return
    vid.play().catch(() => {})
  }, [studioView, filmAutoplaySeq, videoFailed])

  useEffect(() => {
    const vid = videoRef.current
    if (!vid) return
    vid.playbackRate = slowMo ? 0.5 : 1.0
  }, [slowMo])

  const currentStep = STORY_STEPS[storyIndex]
  const effectiveActive = panelMode === 'story' ? currentStep.active : active
  const effectiveMode = panelMode === 'story' ? currentStep.mode : mode
  const effectiveFlow = panelMode === 'story' ? currentStep.flow : showFlow
  const effectiveSpin = panelMode === 'story' ? false : autoSpin
  const effectivePose = panelMode === 'story' ? currentStep.pose : null
  const effectiveExplodeAmount =
    panelMode === 'story' ? (currentStep.mode === 'explode' ? 1 : 0) : explodePct / 100

  const filteredParts = useMemo(
    () => (category === 'all' ? PARTS : PARTS.filter((p) => CATEGORY_MAP[p.id] === category)),
    [category],
  )
  const selectedPart = active ? PART_BY_ID[active] : null

  const activeChapterIdx = useMemo(() => {
    for (let i = CHAPTERS.length - 1; i >= 0; i--) {
      if (time >= CHAPTERS[i].time - 0.1) return i
    }
    return 0
  }, [time])
  const activeChapterObj = CHAPTERS[activeChapterIdx]
  const pct = duration > 0 ? Math.min(100, (time / duration) * 100) : 0
  const loopStage = LOOP.rail[activeStage]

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
    if (!vid || videoFailed) return
    vid.play().catch(() => {})
  }

  const inspectFromFilm = (stepIndex: number, partId?: PartId | null) => {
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
  }

  return (
    <section
      id="v2-hardware"
      className="v2-theater-band v2-dark scroll-mt-16 py-16 lg:py-20"
    >
      <div className="v2-shell">
        {/* Studio Header: zero eyebrow kicker, bold white display + Studio Mode Switcher */}
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-[640px]">
            <h2 className="text-[clamp(2.15rem,4vw,3.45rem)] leading-[1.02] font-bold tracking-[-0.034em] text-white">
              Engineered as one closed unit.
            </h2>
            <p className="mt-3 max-w-[54ch] text-[15.5px] leading-[1.6] text-[#b9cde3]">
              Inspect all 12 modular components in interactive 3D or play the 20-second hardware film.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Hardware studio mode"
            className="inline-flex w-fit shrink-0 rounded-[12px] border border-[#d8e8f9]/20 bg-[#0f2440] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={studioView === '3d'}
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
              <span className="relative z-10">3D Dissection</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={studioView === 'film'}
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
              <span className="relative z-10">20s Hardware Film</span>
            </button>
          </div>
        </div>

        {/* Active Studio Canvas: 3D Dissection OR 20s Film */}
        <div className="mt-8">
          <AnimatePresence mode="wait" initial={false}>
            {studioView === '3d' ? (
              <motion.div
                key="studio-3d"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: EASE }}
                className="grid gap-6 lg:grid-cols-12 lg:items-start"
              >
                {/* Left 7 cols: Deep Marine 3D Stage + Dock */}
                <div className="overflow-hidden rounded-[20px] border border-[#d8e8f9]/18 bg-[#0e2038] lg:col-span-7">
                  <div className="v2-studio-stage v2-corner-mark relative h-[380px] w-full overflow-hidden text-[#d8e8ff] sm:h-[440px] lg:h-[500px]">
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
                      backdrop="studio"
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

                  {/* Compact Dark Marine Control Dock + Explode Fader */}
                  {!fallback && (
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
                          <div role="group" aria-label="Enclosure finish" className="inline-flex items-center">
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
                                    className={`size-5 rounded-[6px] border ${
                                      isOn
                                        ? 'border-white ring-2 ring-[#60a5fa]'
                                        : 'border-[#d8e8f9]/30'
                                    }`}
                                    style={{ backgroundColor: sw.swatch }}
                                  />
                                </button>
                              )
                            })}
                          </div>

                          <button
                            type="button"
                            onClick={() => setShowPins((v) => !v)}
                            aria-pressed={showPins}
                            title={showPins ? 'Hide part pins' : 'Show part pins'}
                            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-[10px] border px-2.5 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                              showPins
                                ? 'border-white/80 bg-white text-[#0c1a2e]'
                                : 'border-[#d8e8f9]/22 text-[#eaf2fc] hover:border-white'
                            }`}
                          >
                            <MapPin className="size-3.5" strokeWidth={2} aria-hidden="true" />
                            <span className="hidden sm:inline">Pins</span>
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
                            title="Toggle airflow overlay"
                            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-[10px] border px-2.5 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                              effectiveFlow
                                ? 'border-[#60a5fa] bg-[#2563eb] text-white'
                                : 'border-[#d8e8f9]/22 text-[#eaf2fc] hover:border-white'
                            }`}
                          >
                            <Wind className="size-3.5" strokeWidth={2} aria-hidden="true" />
                            <span className="hidden sm:inline">Flow</span>
                          </button>

                          <div className="inline-flex items-center overflow-hidden rounded-[10px] border border-[#d8e8f9]/22">
                            <button
                              type="button"
                              onClick={() => setZoom((z) => clampZoom(z - 0.18))}
                              aria-label="Zoom out"
                              className="grid size-[44px] place-items-center text-[#eaf2fc] hover:bg-[#173860]"
                            >
                              <Minus className="size-3.5" strokeWidth={2} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setZoom((z) => clampZoom(z + 0.18))}
                              aria-label="Zoom in"
                              className="grid size-[44px] place-items-center border-l border-[#d8e8f9]/18 text-[#eaf2fc] hover:bg-[#173860]"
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

                      {/* Continuous Explode Depth Slider */}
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

                {/* Right 5 cols: Compact Inspector Workbench (no 2,000px scroll wall) */}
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
                        {/* Clickable 5-step list */}
                        <div role="tablist" aria-label="Guided hardware layers" className="divide-y divide-[#d8e8f9]/12 border-b border-[#d8e8f9]/12">
                          {STORY_STEPS.map((st, idx) => {
                            const isOn = idx === storyIndex
                            return (
                              <button
                                key={st.id}
                                type="button"
                                role="tab"
                                aria-selected={isOn}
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

                        {/* Active layer detail */}
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.div
                            key={currentStep.id}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.16, ease: EASE }}
                            className="space-y-3"
                          >
                            <h3 className="font-display text-[20px] leading-[1.2] font-[650] text-white">
                              {currentStep.title}
                            </h3>
                            <p className="text-[14px] leading-[1.6] text-[#b9cde3]">
                              {currentStep.body}
                            </p>
                            <div className="flex flex-wrap gap-2 pt-1">
                              {currentStep.related.map((pid) => {
                                const part = PART_BY_ID[pid]
                                return (
                                  <button
                                    key={pid}
                                    type="button"
                                    onClick={() => enterExploreWith(pid)}
                                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] border border-[#d8e8f9]/20 bg-[#152b49] px-3 text-[12px] font-medium text-[#eaf2fc] transition-colors hover:border-[#60a5fa] hover:text-white"
                                  >
                                    <span className="font-mono text-[#93c5fd]">{PART_NO[pid]}</span>
                                    <span>{part.name}</span>
                                  </button>
                                )
                              })}
                            </div>
                          </motion.div>
                        </AnimatePresence>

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
                        {/* Category Filter Bar */}
                        <div className="flex flex-wrap gap-1.5">
                          {CATEGORIES.map((c) => {
                            const on = category === c.id
                            return (
                              <button
                                key={c.id}
                                type="button"
                                aria-pressed={on}
                                onClick={() => setCategory(c.id)}
                                className={`min-h-[36px] rounded-[8px] border px-2.5 text-[12px] font-medium transition-colors ${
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

                        {/* Selected part readout */}
                        <div className="rounded-[12px] border border-[#d8e8f9]/16 bg-[#0b1b30] p-4">
                          {selectedPart ? (
                            <>
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <span className="font-mono text-[11.5px] font-semibold text-[#60a5fa]">
                                  {PART_NO[selectedPart.id]} · {CATEGORIES.find((c) => c.id === CATEGORY_MAP[selectedPart.id])?.label}
                                </span>
                                <span className="v2-tabular font-mono text-[11.5px] text-[#93aecb]">
                                  {mm(selectedPart.size[0])}×{mm(selectedPart.size[1])}×{mm(selectedPart.size[2])} mm
                                </span>
                              </div>
                              <h3 className="mt-1.5 font-display text-[18px] font-[650] text-white">
                                {selectedPart.name}
                              </h3>
                              <p className="mt-1.5 text-[13px] leading-relaxed text-[#b9cde3]">
                                {selectedPart.what} {selectedPart.role}
                              </p>
                            </>
                          ) : (
                            <p className="text-[13px] leading-relaxed text-[#b9cde3]">
                              Select any component below or tap a numbered pin on the 3D unit to measure and inspect it.
                            </p>
                          )}
                        </div>

                        {/* Compact 2-col 12-Part Selector Matrix */}
                        <div className="grid max-h-[264px] grid-cols-2 gap-1.5 overflow-y-auto pr-0.5">
                          {filteredParts.map((part) => {
                            const on = active === part.id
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
                                <span className={`v2-tabular font-mono text-[11.5px] font-semibold ${on ? 'text-white' : 'text-[#93c5fd]'}`}>
                                  {PART_NO[part.id]}
                                </span>
                                <span className="truncate font-medium">{part.name}</span>
                              </button>
                            )
                          })}
                        </div>

                        <div className="flex items-center justify-between border-t border-[#d8e8f9]/12 pt-3">
                          <span className="font-mono text-[12px] text-[#93aecb] v2-tabular">
                            {filteredParts.length} components
                          </span>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              aria-label="Previous part"
                              onClick={() => stepPart(-1)}
                              className="grid size-11 place-items-center rounded-[10px] border border-[#d8e8f9]/22 text-white hover:border-white"
                            >
                              <ArrowLeft className="size-4" strokeWidth={2} />
                            </button>
                            <button
                              type="button"
                              aria-label="Next part"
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
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: EASE }}
                className="overflow-hidden rounded-[20px] border border-[#d8e8f9]/18 bg-[#0e2038]"
              >
                <div className="relative aspect-[16/9] max-h-[560px] w-full bg-[#081425]">
                  {videoFailed ? (
                    <img
                      src="/moldguard-teaser-poster.jpg"
                      alt="MoldGuard hardware film poster showing the white enclosure and green LCD display"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <video
                      ref={videoRef}
                      className="h-full w-full cursor-pointer object-contain bg-[#081425]"
                      src="/moldguard-teaser.mp4"
                      poster="/moldguard-teaser-poster.jpg"
                      muted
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
                      aria-label="20 second MoldGuard hardware film"
                    />
                  )}

                  {!videoFailed && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-3.5 left-3.5 z-10 inline-flex items-center gap-2 rounded-[8px] border border-[#eaf2fc]/22 bg-[#0b1b30]/82 px-2.5 py-1.5 font-mono text-[11.5px] font-medium text-[#eaf2fc]"
                    >
                      <span className="text-[#93c5fd]">0{activeChapterIdx + 1} / 0{CHAPTERS.length}</span>
                      <span className="h-3 w-px bg-[#eaf2fc]/25" />
                      <span className="font-sans">{activeChapterObj.label}</span>
                    </div>
                  )}

                  {!playing && !videoFailed && (
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label="Play 20-second MoldGuard film"
                      className="absolute inset-0 m-auto grid size-16 place-items-center rounded-2xl border border-[#eaf2fc]/35 bg-[#0f2747]/92 text-white transition-transform duration-150 hover:scale-105 hover:bg-[#1d4ed8]"
                    >
                      <Play className="size-6 translate-x-0.5" fill="currentColor" strokeWidth={1.8} />
                    </button>
                  )}
                </div>

                {/* Chapter Narration + Direct 3D Handoff */}
                <div className="flex flex-col gap-3 border-t border-[#eaf2fc]/14 bg-[#0f2440] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="max-w-[64ch]">
                    <p className="font-mono text-[12px] text-[#93c5fd] v2-tabular">
                      {activeChapterObj.stamp} · {activeChapterObj.specTag}
                    </p>
                    <p className="mt-1 text-[14.5px] leading-snug text-[#f1f6fd]">
                      {activeChapterObj.detail}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      inspectFromFilm(activeChapterObj.hardwareStep, activeChapterObj.hardwarePart)
                    }
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-[10px] border border-[#eaf2fc]/25 bg-[#152b49] px-4 text-[13px] font-medium text-white whitespace-nowrap transition-colors hover:border-white hover:bg-[#2563eb]"
                  >
                    <Box className="size-3.5" strokeWidth={2} aria-hidden="true" />
                    <span>{activeChapterObj.inspectLabel}</span>
                    <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>

                {/* Timeline scrubber */}
                {!videoFailed && (
                  <div className="border-t border-[#eaf2fc]/12 bg-[#0f2440] px-5 pt-2.5 pb-1">
                    <div className="relative flex h-6 items-center">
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
                        aria-label="Scrub 20-second product film timeline"
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </div>
                  </div>
                )}

                {/* Chapter buttons + >=44x44px transport controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0f2440] px-4 pb-4 sm:px-5">
                  <div role="group" aria-label="Film chapters" className="flex flex-wrap items-center gap-1">
                    {CHAPTERS.map((ch, idx) => {
                      const isOn = idx === activeChapterIdx
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => jumpToChapter(ch.time)}
                          aria-pressed={isOn}
                          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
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
                        className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[8px] border px-3 font-mono text-[12px] font-medium whitespace-nowrap transition-colors ${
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
                        aria-label={playing ? 'Pause film' : 'Play film'}
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[8px] border border-[#eaf2fc]/22 px-3 text-[12.5px] font-medium text-white whitespace-nowrap hover:border-white"
                      >
                        {playing ? <Pause className="size-3.5" strokeWidth={2} /> : <Play className="size-3.5" strokeWidth={2} />}
                        <span>{playing ? 'Pause' : 'Play'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpToChapter(0)}
                        aria-label="Replay film from start"
                        className="grid size-[44px] shrink-0 place-items-center rounded-[8px] border border-[#eaf2fc]/22 text-[#eaf2fc] hover:border-white"
                      >
                        <RotateCcw className="size-4" strokeWidth={2} />
                      </button>
                      <button
                        type="button"
                        onClick={() => videoRef.current?.requestFullscreen?.().catch(() => {})}
                        aria-label="Fullscreen film"
                        className="grid size-[44px] shrink-0 place-items-center rounded-[8px] border border-[#eaf2fc]/22 text-[#eaf2fc] hover:border-white"
                      >
                        <Maximize2 className="size-4" strokeWidth={2} />
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Compact 4-Stage Closed Loop Rail */}
        <div className="mt-10 overflow-hidden rounded-[16px] border border-[#d8e8f9]/16 bg-[#0f2440]">
          <div role="tablist" aria-label="Closed-loop stages" className="grid grid-cols-2 border-b border-[#d8e8f9]/14 sm:grid-cols-4">
            {LOOP.rail.map((item, i) => {
              const selected = i === activeStage
              return (
                <button
                  key={item.n}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveStage(i)}
                  className={`flex min-h-[60px] items-center justify-between gap-2 px-4 py-3 text-left transition-colors ${
                    i > 0 ? 'sm:border-l sm:border-[#d8e8f9]/14' : ''
                  } ${i % 2 === 1 ? 'border-l border-[#d8e8f9]/14' : ''} ${
                    i >= 2 ? 'border-t border-[#d8e8f9]/14 sm:border-t-0' : ''
                  } ${selected ? 'bg-white text-[#0c1a2e]' : 'text-[#c3d3e7] hover:bg-[#152b49] hover:text-white'}`}
                >
                  <div>
                    <span className={`block font-mono text-[11.5px] font-semibold v2-tabular ${selected ? 'text-[#1d4ed8]' : 'text-[#93c5fd]'}`}>
                      {item.n}
                    </span>
                    <span className="font-display text-[15px] font-[650]">
                      {item.name.charAt(0) + item.name.slice(1).toLowerCase()}
                    </span>
                  </div>
                  {i < LOOP.rail.length - 1 && (
                    <ArrowRight className={`hidden size-3.5 sm:block ${selected ? 'text-[#1d4ed8]' : 'text-[#6c88a8]'}`} strokeWidth={2} aria-hidden="true" />
                  )}
                </button>
              )
            })}
          </div>
          <div className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-[68ch] text-[14px] leading-relaxed text-[#d8e8f9]">
              <span className="mr-2 font-mono text-[12px] font-semibold text-[#60a5fa]">{loopStage.n}</span>
              <strong className="font-semibold text-white">{LOOP.stages[activeStage]?.head ?? loopStage.meta}:</strong>{' '}
              {LOOP.stages[activeStage]?.body ?? LOOP_SPECS[activeStage]}
            </p>
            <button
              type="button"
              onClick={() => inspectFromFilm(activeStage === 0 ? 1 : activeStage === 1 ? 2 : activeStage === 2 ? 3 : 4, null)}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 text-[13px] font-medium text-[#93c5fd] underline-offset-4 hover:text-white hover:underline"
            >
              <span>View in 3D</span>
              <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Collapsible Plain-English Hardware Specs (keeps vertical scroll crisp) */}
        <div className="mt-6 border-t border-[#d8e8f9]/14 pt-4">
          <button
            type="button"
            aria-expanded={specsOpen}
            onClick={() => setSpecsOpen((v) => !v)}
            className="flex min-h-[48px] w-full items-center justify-between gap-4 py-2 text-left text-white transition-colors hover:text-[#93c5fd]"
          >
            <span className="font-display text-[18px] font-[650]">
              The system, in plain English.
              <span className="ml-2.5 font-sans text-[13px] font-normal text-[#93aecb]">
                {PARTS_TRUST.rows.length} verified subsystem notes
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
                          type="button"
                          aria-expanded={isRowOpen}
                          onClick={() => setOpenSpec(isRowOpen ? null : row.n)}
                          className="flex min-h-[50px] w-full items-center justify-between gap-3 py-3 text-left text-[14px] font-medium text-[#f1f6fd] hover:text-[#93c5fd]"
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="v2-tabular font-mono text-[11.5px] text-[#60a5fa]">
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
                  Source-model reference: approx. {mm(MODEL_SIZE[0])} × {mm(MODEL_SIZE[1])} × {mm(MODEL_SIZE[2])} mm measured from moldguard.glb. Final production dimensions may vary.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
