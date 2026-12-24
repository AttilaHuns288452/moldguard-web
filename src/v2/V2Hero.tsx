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
import { HERO, OFFER, type Band } from '../content'
import { MODEL_SIZE } from '../components/parts'
import { prefersReducedMotion } from '../lib/motion'
import V2DeviceViewer from './V2DeviceViewer'
import type { V2Backdrop, V2Finish, V2ViewerMode } from './V2DeviceScene'

type Props = {
  riskBand: Band
  riskIndex: number
  onJumpFeedback: () => void
  onJumpLab: () => void
  onJumpHardware: () => void
  onJumpFilm: () => void
}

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

const BAND_DOT_COLOR: Record<Band, string> = {
  Safe: '#34d399',
  Watch: '#f59e0b',
  Act: '#f87171',
}

const clampZoom = (v: number) => Math.max(0.75, Math.min(2.1, v))
const mm = (n: number) => Math.round(n * 1000)

export default function V2Hero({
  riskBand,
  riskIndex,
  onJumpFeedback,
  onJumpLab,
  onJumpHardware,
  onJumpFilm,
}: Props) {
  const [heroMode, setHeroMode] = useState<V2ViewerMode>('tour')
  const [finish, setFinish] = useState<V2Finish>('arctic')
  const [backdrop, setBackdrop] = useState<V2Backdrop>('studio')
  const [showFlow, setShowFlow] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [heroSpin, setHeroSpin] = useState(() => !prefersReducedMotion())
  const [dockOpen, setDockOpen] = useState(true)
  const [resetKey, setResetKey] = useState(0)
  const [fallback, setFallback] = useState(false)

  const handleReset = () => {
    setHeroMode('tour')
    setShowFlow(false)
    setZoom(1)
    setResetKey((k) => k + 1)
  }

  const specs = [
    {
      n: '01',
      kicker: 'Time-weighted index',
      value: `${riskIndex} / 100 · ${riskBand}`,
      sub: 'Live Risk Lab LCD state',
    },
    {
      n: '02',
      kicker: 'Extraction reservoir',
      value: '1 L removable tank',
      sub: 'Fill-level monitored bottom tray',
    },
    {
      n: '03',
      kicker: 'Machined footprint',
      value: `${mm(MODEL_SIZE[0])} × ${mm(MODEL_SIZE[1])} × ${mm(MODEL_SIZE[2])} mm`,
      sub: '12 modular serviceable assemblies',
    },
    {
      n: '04',
      kicker: 'Outright ownership',
      value: `${OFFER.price} once`,
      sub: 'Hardware & app · zero subscription',
    },
  ]

  return (
    <section
      id="v2-top"
      className="v2-dark relative border-b border-[#f4f3ef]/10 bg-[#0b0e13] text-[#f4f3ef]"
    >
      <div className="v2-shell pt-8 pb-0 lg:pt-12">
        {/* Asymmetric 12-Column Swiss Studio Split: 5-col Editorial Manifesto / 7-col Frameless 3D Hardware Plinth */}
        <div className="grid gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-8">
          {/* Left 5 columns: Monumental editorial display + crisp single primary CTA */}
          <div className="flex flex-col justify-between pb-4 lg:col-span-5 lg:py-4">
            <div>
              <p className="font-mono text-[12px] tracking-[0.02em] text-[#9ea6b5]">
                <span>Fig. 01</span>
                <span className="mx-2 text-[#4c5362]" aria-hidden="true">/</span>
                <span>One small enclosed room</span>
                <span className="mx-2 text-[#4c5362]" aria-hidden="true">/</span>
                <span>Autonomous dehumidification</span>
              </p>

              <h1 className="mt-5 font-display text-[clamp(2.9rem,5.4vw,4.85rem)] leading-[0.98] font-bold tracking-[-0.042em] text-[#f4f3ef]">
                {HERO.titleLines[0]}
                <br />
                {HERO.titleLines[1]}
              </h1>

              <p className="mt-6 max-w-[40ch] text-[16.5px] leading-[1.6] text-[#b4bac6]">
                {HERO.lede}
              </p>

              {/* Single high-conviction primary CTA + quiet film trigger */}
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onJumpFeedback}
                  className="inline-flex min-h-[48px] items-center gap-2.5 rounded-[4px] bg-[#1d4ed8] px-6 py-3 text-[14.5px] font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#2563eb]"
                >
                  {HERO.primary.label}
                  <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onJumpFilm}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-[4px] border border-[#f4f3ef]/20 px-4 py-3 text-[14px] font-medium text-[#f4f3ef] whitespace-nowrap shrink-0 transition-colors hover:border-[#f4f3ef]/50 hover:bg-white/[0.04]"
                >
                  <Play className="size-3.5 fill-current" strokeWidth={2} aria-hidden="true" />
                  <span>Watch 20s film</span>
                </button>
              </div>
            </div>

            {/* Quiet architectural note & direct interactive routes */}
            <div className="mt-10 border-t border-[#f4f3ef]/12 pt-5">
              <p className="max-w-[44ch] text-[13.5px] leading-relaxed text-[#9ea6b5]">
                A basic dehumidifier dries only when you remember to switch it on. MoldGuard scores humidity, temperature, and hours held damp—then acts automatically.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1 text-[13px] font-medium">
                <button
                  type="button"
                  onClick={onJumpLab}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[#f4f3ef] underline-offset-4 hover:text-[#60a5fa] hover:underline"
                >
                  <span>Test the Risk Lab</span>
                  <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onJumpHardware}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[#b4bac6] underline-offset-4 hover:text-white hover:underline"
                >
                  <span>Dissect all 12 modules</span>
                  <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Right 7 columns: Frameless Obsidian Hardware Studio Plinth + Machined Instrument Rail */}
          <div className="flex flex-col overflow-hidden border border-[#f4f3ef]/12 bg-[#0b0e13] lg:col-span-7">
            <div
              className={
                fallback
                  ? `${backdrop === 'daylight' ? 'v2-studio-daylight' : 'v2-studio-stage'} relative aspect-[16/11] w-full flex-1 overflow-hidden`
                  : `${backdrop === 'daylight' ? 'v2-studio-daylight' : 'v2-studio-stage'} relative min-h-[360px] w-full flex-1 overflow-hidden sm:min-h-[450px] lg:min-h-[520px]`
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

              {/* Subtle Zen toggle for unobstructed 3D inspection */}
              {!fallback && (
                <button
                  type="button"
                  onClick={() => setDockOpen((v) => !v)}
                  aria-expanded={dockOpen}
                  className={`absolute right-3 bottom-3 z-20 inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border px-3 text-[12px] font-medium whitespace-nowrap transition-colors ${
                    backdrop === 'daylight'
                      ? 'border-[#111419]/24 bg-[#f5f4f0]/95 text-[#111419] hover:border-[#111419]'
                      : 'border-[#f4f3ef]/20 bg-[#0b0e13]/92 text-[#d2d6de] hover:border-[#f4f3ef]/50 hover:text-white'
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

            {/* Machined Swiss Instrument Control Rail */}
            <AnimatePresence initial={false}>
              {dockOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="v2-dark relative z-20 flex flex-wrap items-center justify-between gap-2 border-t border-[#f4f3ef]/12 bg-[#12161e] px-3 py-2 sm:px-4"
                >
                  {!fallback ? (
                    <>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <div
                          role="group"
                          aria-label="Hero model view mode"
                          className="inline-flex rounded-[4px] border border-[#f4f3ef]/14 bg-[#0b0e13] p-0.5"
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
                                className={`relative inline-flex min-h-[44px] items-center gap-1.5 rounded-[3px] px-3 text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                                  active ? 'text-[#0b0e13]' : 'text-[#c4cad4] hover:text-white'
                                }`}
                              >
                                {active && (
                                  <motion.span
                                    layoutId="v2-hero-mode-pill"
                                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                                    className="absolute inset-0 rounded-[3px] bg-[#f4f3ef]"
                                  />
                                )}
                                <Icon className="relative z-10 size-3.5" strokeWidth={2} aria-hidden="true" />
                                <span className="relative z-10">{label}</span>
                              </button>
                            )
                          })}
                        </div>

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
                          className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-[4px] border px-3 text-[12px] font-medium whitespace-nowrap transition-colors ${
                            showFlow
                              ? 'border-[#60a5fa] bg-[#1d4ed8]/30 text-white'
                              : 'border-[#f4f3ef]/18 text-[#c4cad4] hover:border-[#f4f3ef]/45 hover:text-white'
                          }`}
                        >
                          <Wind className="size-3.5" strokeWidth={2} aria-hidden="true" />
                          <span>Flow</span>
                        </button>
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
                                      ? 'border-white ring-2 ring-[#60a5fa]'
                                      : 'border-white/30'
                                  }`}
                                  style={{ backgroundColor: sw.swatch }}
                                />
                              </button>
                            )
                          })}
                        </div>

                        <div className="inline-flex items-center overflow-hidden rounded-[4px] border border-[#f4f3ef]/18">
                          <button
                            type="button"
                            onClick={() => setZoom((z) => clampZoom(z - 0.18))}
                            aria-label="Zoom out"
                            className="grid size-[44px] place-items-center text-[#c4cad4] transition-colors hover:bg-white/10 hover:text-white"
                          >
                            <Minus className="size-4" strokeWidth={2} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setZoom((z) => clampZoom(z + 0.18))}
                            aria-label="Zoom in"
                            className="grid size-[44px] place-items-center border-l border-[#f4f3ef]/14 text-[#c4cad4] transition-colors hover:bg-white/10 hover:text-white"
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
                          title={backdrop === 'studio' ? 'Daylight backdrop' : 'Obsidian backdrop'}
                          className="grid size-[44px] place-items-center rounded-[4px] border border-[#f4f3ef]/18 text-[#c4cad4] transition-colors hover:border-[#f4f3ef]/45 hover:text-white"
                        >
                          {backdrop === 'studio' ? (
                            <Sun className="size-4" strokeWidth={2} aria-hidden="true" />
                          ) : (
                            <Moon className="size-4" strokeWidth={2} aria-hidden="true" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={handleReset}
                          aria-label="Reset camera view"
                          title="Reset camera view"
                          className="grid size-[44px] place-items-center rounded-[4px] border border-[#f4f3ef]/18 text-[#c4cad4] transition-colors hover:border-[#f4f3ef]/45 hover:text-white"
                        >
                          <RotateCcw className="size-4" strokeWidth={2} aria-hidden="true" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <span className="py-2 text-[12.5px] text-[#c4cad4]">
                      MoldGuard hardware assembly
                    </span>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Full-Width 4-Cell Swiss Hairline Specification Strip (strict <dl> -> <div> -> <dt>/<dd>) */}
        <dl className="mt-10 grid grid-cols-1 border-t border-[#f4f3ef]/14 sm:grid-cols-2 lg:grid-cols-4">
          {specs.map((spec, i) => (
            <div
              key={spec.n}
              className={`py-6 ${
                i > 0 ? 'border-t border-[#f4f3ef]/12 sm:border-t-0' : ''
              } ${
                i === 0
                  ? 'lg:pr-7'
                  : i === specs.length - 1
                    ? 'lg:border-l lg:border-[#f4f3ef]/12 lg:pl-7'
                    : 'lg:border-l lg:border-[#f4f3ef]/12 lg:px-7'
              }`}
            >
              <dt className="flex items-center gap-2 font-mono text-[12px] text-[#9ea6b5] v2-tabular">
                <span className="font-medium text-[#60a5fa]">{spec.n}</span>
                <span>{spec.kicker}</span>
              </dt>
              <dd className="mt-2 flex items-center gap-2 font-display text-[19px] leading-snug font-[650] text-[#f4f3ef] v2-tabular">
                {i === 0 && (
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: BAND_DOT_COLOR[riskBand] }}
                  />
                )}
                <span>{spec.value}</span>
              </dd>
              <dd className="mt-1 text-[13px] leading-snug text-[#9ea6b5]">
                {spec.sub}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
