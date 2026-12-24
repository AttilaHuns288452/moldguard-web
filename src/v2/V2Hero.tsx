import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Eye,
  Layers,
  Minus,
  Moon,
  Play,
  Plus,
  RotateCcw,
  ScanEye,
  Sun,
  Wind,
} from 'lucide-react'
import V2DeviceViewer from './V2DeviceViewer'
import type { V2Backdrop, V2Finish, V2ViewerMode } from './V2DeviceScene'
import { prefersReducedMotion } from '../lib/motion'
import { HERO, OFFER, SAMPLE, type Band } from '../content'

type Props = {
  onJump: (sectionId: string) => void
  riskBand: Band
}

const EASE = [0.22, 1, 0.36, 1] as const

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

const HERO_SPECS = [
  {
    n: '01',
    value: `${SAMPLE.index} / 100 ${SAMPLE.band}`,
    label: 'Sample Bedroom Risk Index · time-weighted scoring',
  },
  {
    n: '02',
    value: '1 L reservoir',
    label: 'Removable bottom tank · fill-level monitored',
  },
  {
    n: '03',
    value: '318 × 255 × 159 mm',
    label: 'One small enclosed room · 12 modular assemblies',
  },
  {
    n: '04',
    value: `${OFFER.price} once`,
    label: 'Hardware & companion app · zero subscription fees',
  },
]

const clampZoom = (z: number) => Math.min(2.8, Math.max(0.68, z))

export default function V2Hero({ onJump, riskBand }: Props) {
  const [heroMode, setHeroMode] = useState<V2ViewerMode>('tour')
  const [finish, setFinish] = useState<V2Finish>('arctic')
  const [backdrop, setBackdrop] = useState<V2Backdrop>('studio')
  const [showFlow, setShowFlow] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [resetKey, setResetKey] = useState(0)
  const [heroSpin, setHeroSpin] = useState(() => !prefersReducedMotion())
  const [dockOpen, setDockOpen] = useState(true)
  const [fallback, setFallback] = useState(false)

  const handleReset = () => {
    setZoom(1)
    setResetKey((k) => k + 1)
  }

  return (
    <section
      id="v2-top"
      className="border-b border-[#d5e2f0] bg-[linear-gradient(180deg,#f7fbff_0%,#eef4fc_100%)]"
    >
      <div className="v2-shell pt-7 pb-10 lg:pt-10 lg:pb-12">
        {/* Monumental asymmetric editorial split (5 cols copy / 7 cols flagship 3D Studio Stage) */}
        <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-stretch lg:gap-10">
          {/* Left editorial column */}
          <div className="flex flex-col justify-between py-1 lg:py-4">
            <div>
              <p className="text-[12.5px] font-medium text-[#364e68]">
                One small enclosed room
                <span className="mx-2 text-[#8ca3be]" aria-hidden="true">·</span>
                Autonomous dehumidification
              </p>

              <motion.h1
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE }}
                className="mt-4 max-w-[13ch] text-[clamp(2.35rem,4.1vw,3.65rem)] leading-[1.01] text-[#15385e]"
              >
                Keep one damp room under control.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, delay: 0.06, ease: EASE }}
                className="mt-5 max-w-[44ch] text-[16px] leading-[1.6] text-[#364e68]"
              >
                {HERO.lede}
              </motion.p>

              {/* Single unmistakable primary action + quiet film jump */}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.12, ease: EASE }}
                className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3"
              >
                <button
                  type="button"
                  onClick={() => onJump('v2-feedback')}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-[10px] bg-[#1d4ed8] px-6 py-2.5 text-[14.5px] font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#15385e]"
                >
                  {HERO.primary.label}
                  <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onJump('v2-film')}
                  className="inline-flex min-h-[44px] items-center gap-2 px-1 text-[14px] font-medium text-[#15385e] whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-[#1d4ed8] hover:underline"
                >
                  <Play className="size-3.5" fill="currentColor" strokeWidth={1.8} aria-hidden="true" />
                  Watch 20s film
                </button>
              </motion.div>
            </div>

            {/* Quiet grounded distinction anchored cleanly to bottom of editorial column */}
            <div className="mt-8 border-t border-[#15385e]/12 pt-5 lg:mt-10">
              <p className="text-[13.5px] leading-[1.58] text-[#364e68]">{HERO.compare}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#425a75]">
                <button
                  type="button"
                  onClick={() => onJump('v2-simulator')}
                  className="inline-flex min-h-[44px] items-center gap-1 font-medium text-[#1d4ed8] underline-offset-4 hover:underline"
                >
                  Try the live Risk Lab
                  <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </button>
                <span aria-hidden="true" className="text-[#8ca3be]">·</span>
                <button
                  type="button"
                  onClick={() => onJump('v2-hardware')}
                  className="inline-flex min-h-[44px] items-center gap-1 font-medium text-[#15385e] underline-offset-4 hover:text-[#1d4ed8] hover:underline"
                >
                  Inspect all 12 parts
                  <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Right column: Full-height interactive 3D Studio Stage + Collapsible Zen Dock */}
          <div
            className={`flex flex-col overflow-hidden rounded-[22px] border ${
              backdrop === 'daylight'
                ? 'border-[#c5d7ec] bg-[#eef4fc]'
                : 'v2-dark border-[#1d3a62]/70 bg-[#091729]'
            }`}
          >
            <div
              className={
                fallback
                  ? `${backdrop === 'daylight' ? 'v2-studio-daylight' : 'v2-studio-stage'} relative aspect-[16/11] w-full flex-1 overflow-hidden`
                  : `${backdrop === 'daylight' ? 'v2-studio-daylight' : 'v2-studio-stage'} relative min-h-[340px] w-full flex-1 overflow-hidden sm:min-h-[420px] lg:min-h-[480px]`
              }
            >
              <V2DeviceViewer
                active={null}
                onSelect={() => {}}
                mode={heroMode}
                cameraPreset="hero"
                finish={finish}
                backdrop={backdrop}
                showFlow={showFlow}
                zoom={zoom}
                riskBand={riskBand}
                onZoomChange={setZoom}
                onModeShortcut={(m) => {
                  setHeroMode(m)
                  if (m === 'explode') setHeroSpin(false)
                }}
                onToggleFlow={() => {
                  setShowFlow((v) => {
                    const next = !v
                    if (next && heroMode === 'tour') setHeroMode('cutaway')
                    return next
                  })
                }}
                onToggleDock={() => setDockOpen((v) => !v)}
                onRequestReset={handleReset}
                autoSpin={heroSpin}
                resetKey={resetKey}
                hotspots={false}
                onFallback={() => setFallback(true)}
              />

              {/* Subtle top-right Zen toggle for unobstructed 3D inspection */}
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

            {/* Collapsible uncluttered bottom studio dock */}
            <AnimatePresence initial={false}>
              {dockOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  className="v2-dark relative z-20 flex flex-wrap items-center justify-between gap-2 border-t border-[#eaf2fc]/14 bg-[#091729] px-3 py-2 sm:px-4"
                >
                  {!fallback ? (
                    <>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {/* Mode segmented control */}
                        <div
                          role="group"
                          aria-label="Hero model view mode"
                          className="inline-flex rounded-[9px] bg-[#eaf2fc]/10 p-0.5"
                        >
                          {MODE_OPTIONS.map(({ id, label, Icon }) => {
                            const active = heroMode === id
                            return (
                              <button
                                key={id}
                                type="button"
                                onClick={() => {
                                  setHeroMode(id)
                                  if (id === 'explode') setHeroSpin(false)
                                }}
                                aria-pressed={active}
                                className={`relative inline-flex min-h-[44px] items-center gap-1.5 rounded-[7px] px-3 text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                                  active ? 'text-[#0f2747]' : 'text-[#dbeafe] hover:text-white'
                                }`}
                              >
                                {active && (
                                  <motion.span
                                    layoutId="v2-hero-mode-pill"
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

                        {/* Airflow & condensation overlay */}
                        <button
                          type="button"
                          onClick={() =>
                            setShowFlow((v) => {
                              const next = !v
                              if (next && heroMode === 'tour') setHeroMode('cutaway')
                              return next
                            })
                          }
                          aria-pressed={showFlow}
                          className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-[8px] border px-3 text-[12px] font-medium whitespace-nowrap transition-colors ${
                            showFlow
                              ? 'border-[#67e8f9]/65 bg-[#0e7490]/40 text-white'
                              : 'border-[#eaf2fc]/22 text-[#dbeafe] hover:border-[#eaf2fc]/50 hover:text-white'
                          }`}
                        >
                          <Wind className="size-3.5" strokeWidth={2} aria-hidden="true" />
                          <span>Flow</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        {/* Finish swatches */}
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

                        {/* Zoom -/+ */}
                        <div className="inline-flex items-center overflow-hidden rounded-[8px] border border-[#eaf2fc]/22">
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

                        {/* Studio/Daylight backdrop */}
                        <button
                          type="button"
                          onClick={() => setBackdrop((b) => (b === 'studio' ? 'daylight' : 'studio'))}
                          aria-label={
                            backdrop === 'studio'
                              ? 'Switch to Daylight studio backdrop'
                              : 'Switch to Dark studio backdrop'
                          }
                          title={backdrop === 'studio' ? 'Daylight backdrop' : 'Studio backdrop'}
                          className="grid size-[44px] place-items-center rounded-[8px] border border-[#eaf2fc]/22 text-[#dbeafe] transition-colors hover:border-[#eaf2fc]/50 hover:text-white"
                        >
                          {backdrop === 'studio' ? (
                            <Sun className="size-4" strokeWidth={2} aria-hidden="true" />
                          ) : (
                            <Moon className="size-4" strokeWidth={2} aria-hidden="true" />
                          )}
                        </button>

                        {/* Reset */}
                        <button
                          type="button"
                          onClick={handleReset}
                          aria-label="Reset camera view"
                          title="Reset camera view"
                          className="grid size-[44px] place-items-center rounded-[8px] border border-[#eaf2fc]/22 text-[#dbeafe] transition-colors hover:border-[#eaf2fc]/50 hover:text-white"
                        >
                          <RotateCcw className="size-4" strokeWidth={2} aria-hidden="true" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <span className="py-2 text-[12.5px] text-[#dbeafe]">
                      MoldGuard hardware assembly
                    </span>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Full-width 4-column Architectural Spec & Proof Strip (replaces generic feature cards) */}
        <dl className="mt-9 grid grid-cols-1 gap-6 border-t border-[#15385e]/12 pt-7 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
          {HERO_SPECS.map((spec, i) => (
            <div
              key={spec.n}
              className={
                i === 0
                  ? 'lg:pr-7'
                  : i === HERO_SPECS.length - 1
                    ? 'lg:border-l lg:border-[#15385e]/12 lg:pl-7'
                    : 'lg:border-l lg:border-[#15385e]/12 lg:px-7'
              }
            >
              <dt className="flex items-center gap-2 font-mono text-[12px] text-[#425a75] v2-tabular">
                <span className="font-medium text-[#1d4ed8]">{spec.n}</span>
                <span>{spec.label.split(' · ')[1]}</span>
              </dt>
              <dd className="mt-1.5 font-display text-[20px] leading-snug font-[650] text-[#15385e] v2-tabular">
                {spec.value}
              </dd>
              <dd className="mt-0.5 text-[13px] leading-snug text-[#425a75]">
                {spec.label.split(' · ')[0]}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
