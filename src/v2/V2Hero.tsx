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
  { id: 'arctic', label: 'Arctic finish', swatch: '#d8e3f0' },
  { id: 'slate', label: 'Slate finish', swatch: '#2d4766' },
  { id: 'glacier', label: 'Glacier finish', swatch: '#9ec4ea' },
]

const BAND_DOT_COLOR: Record<Band, string> = {
  Safe: '#6ee7b7',
  Watch: '#fbbf24',
  Act: '#fca5a5',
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
      kicker: 'Compact footprint',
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
      className="v2-dark relative border-b border-[#eaf2fc]/14 bg-[#0f2747] text-[#eaf2fc]"
    >
      <div className="v2-shell pt-8 pb-0 lg:pt-12">
        {/* Asymmetric 12-Column Studio Split: 5-col Editorial Manifesto / 7-col 3D Hardware Plinth */}
        <div className="grid gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-8">
          {/* Left 5 columns: Outcome-driven display + Von Restorff CTA + loss-aversion reassurance */}
          <div className="flex flex-col justify-between pb-4 lg:col-span-5 lg:py-4">
            <div>
              <p className="font-mono text-[12px] tracking-[0.02em] text-[#a8bcd4]">
                <span>Fig. 01</span>
                <span className="mx-2 text-[#5c7ea3]" aria-hidden="true">/</span>
                <span>One small enclosed room</span>
                <span className="mx-2 text-[#5c7ea3]" aria-hidden="true">/</span>
                <span>Autonomous dehumidification</span>
              </p>

              <h1 className="mt-5 font-display text-[clamp(2.9rem,5.4vw,4.85rem)] leading-[0.98] font-bold tracking-[-0.04em] text-white">
                {HERO.titleLines[0]}
                <br />
                {HERO.titleLines[1]}
              </h1>

              <p className="mt-6 max-w-[40ch] text-[16.5px] leading-[1.6] text-[#c3d3e7]">
                {HERO.lede}
              </p>

              {/* Single high-conviction Signal Cobalt CTA + calm film trigger */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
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
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-[4px] border border-[#eaf2fc]/26 bg-[#15385e]/60 px-4 py-3 text-[14px] font-medium text-[#eaf2fc] whitespace-nowrap shrink-0 transition-colors hover:border-[#eaf2fc]/60 hover:bg-[#15385e]"
                >
                  <Play className="size-3.5 fill-current" strokeWidth={2} aria-hidden="true" />
                  <span>Watch 20s film</span>
                </button>
              </div>

              {/* Risk-reversal micro-cue reducing upfront loss aversion */}
              <p className="mt-3.5 font-mono text-[12px] text-[#a8bcd4]">
                {OFFER.price} one-time · No subscription · No payment taken on this site
              </p>
            </div>

            {/* Quiet mental-model anchor & direct interactive routes */}
            <div className="mt-9 border-t border-[#eaf2fc]/14 pt-5">
              <p className="max-w-[44ch] text-[13.5px] leading-relaxed text-[#c3d3e7]">
                A basic dehumidifier dries only when you remember to switch it on. MoldGuard scores humidity, temperature, and hours held damp—then acts automatically.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1 text-[13px] font-medium">
                <button
                  type="button"
                  onClick={onJumpLab}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-white underline-offset-4 hover:text-[#93c5fd] hover:underline"
                >
                  <span>Test the Risk Lab</span>
                  <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onJumpHardware}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[#c3d3e7] underline-offset-4 hover:text-white hover:underline"
                >
                  <span>Dissect all 12 modules</span>
                  <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Right 7 columns: Deep Marine 3D Hardware Studio Plinth + Machined Instrument Rail */}
          <div className="flex flex-col overflow-hidden rounded-[4px] border border-[#eaf2fc]/16 bg-[#0d223f] lg:col-span-7">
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
                      ? 'border-[#b5cae2] bg-[#f7fbff] text-[#15385e] hover:border-[#15385e]'
                      : 'border-[#eaf2fc]/22 bg-[#0f2747]/92 text-[#eaf2fc] hover:border-[#eaf2fc]/55 hover:text-white'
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

            {/* Machined Instrument Control Rail */}
            <AnimatePresence initial={false}>
              {dockOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="v2-dark relative z-20 flex flex-wrap items-center justify-between gap-2 border-t border-[#eaf2fc]/14 bg-[#15385e] px-3 py-2 sm:px-4"
                >
                  {!fallback ? (
                    <>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <div
                          role="group"
                          aria-label="Hero model view mode"
                          className="inline-flex rounded-[4px] border border-[#eaf2fc]/18 bg-[#0f2747] p-0.5"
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
                                  active ? 'text-[#0f2747]' : 'text-[#c3d3e7] hover:text-white'
                                }`}
                              >
                                {active && (
                                  <motion.span
                                    layoutId="v2-hero-mode-pill"
                                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                                    className="absolute inset-0 rounded-[3px] bg-white"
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
                              ? 'border-[#93c5fd] bg-[#1d4ed8] text-white'
                              : 'border-[#eaf2fc]/22 bg-[#0f2747]/50 text-[#eaf2fc] hover:border-[#eaf2fc]/50 hover:text-white'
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
                                  className={`block size-5 rounded-[3px] border transition-shadow ${
                                    isOn
                                      ? 'border-white ring-2 ring-[#93c5fd]'
                                      : 'border-[#eaf2fc]/40'
                                  }`}
                                  style={{ backgroundColor: sw.swatch }}
                                />
                              </button>
                            )
                          })}
                        </div>

                        <div
                          role="group"
                          aria-label="Hero model zoom"
                          className="inline-flex items-center rounded-[4px] border border-[#eaf2fc]/20 bg-[#0f2747]/50"
                        >
                          <button
                            type="button"
                            onClick={() => setZoom((z) => clampZoom(z - 0.18))}
                            disabled={zoom <= 0.78}
                            aria-label="Zoom out"
                            className="grid size-[44px] place-items-center text-[#eaf2fc] transition-colors hover:bg-white/[0.08] disabled:opacity-35"
                          >
                            <Minus className="size-3.5" strokeWidth={2} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setZoom((z) => clampZoom(z + 0.18))}
                            disabled={zoom >= 2.05}
                            aria-label="Zoom in"
                            className="grid size-[44px] place-items-center border-l border-[#eaf2fc]/20 text-[#eaf2fc] transition-colors hover:bg-white/[0.08] disabled:opacity-35"
                          >
                            <Plus className="size-3.5" strokeWidth={2} />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setBackdrop((b) => (b === 'studio' ? 'daylight' : 'studio'))}
                          aria-label={backdrop === 'studio' ? 'Switch to daylight lighting' : 'Switch to studio lighting'}
                          title={backdrop === 'studio' ? 'Daylight studio' : 'Navy studio'}
                          className="grid size-[44px] place-items-center rounded-[4px] border border-[#eaf2fc]/20 bg-[#0f2747]/50 text-[#eaf2fc] transition-colors hover:border-[#eaf2fc]/50 hover:text-white"
                        >
                          {backdrop === 'studio' ? (
                            <Sun className="size-4" strokeWidth={1.9} />
                          ) : (
                            <Moon className="size-4" strokeWidth={1.9} />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={handleReset}
                          aria-label="Reset 3D view"
                          title="Reset view"
                          className="grid size-[44px] place-items-center rounded-[4px] border border-[#eaf2fc]/20 bg-[#0f2747]/50 text-[#eaf2fc] transition-colors hover:border-[#eaf2fc]/50 hover:text-white"
                        >
                          <RotateCcw className="size-4" strokeWidth={1.9} />
                        </button>
                      </div>
                    </>
                  ) : (
                    <span className="font-mono text-[12px] text-[#c3d3e7]">
                      Static hardware preview · WebGL unavailable on this browser
                    </span>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* 4-Cell Swiss Hairline Specification Strip (anchored at bottom of hero) */}
        <dl className="mt-10 grid grid-cols-2 border-t border-[#eaf2fc]/14 sm:grid-cols-4">
          {specs.map((item, idx) => (
            <div
              key={item.n}
              className={`py-5 ${idx > 0 ? 'sm:border-l sm:border-[#eaf2fc]/14 sm:pl-6' : ''} ${
                idx % 2 === 1 ? 'border-l border-[#eaf2fc]/14 pl-5 sm:pl-6' : 'pr-4'
              } ${idx >= 2 ? 'border-t border-[#eaf2fc]/14 sm:border-t-0' : ''}`}
            >
              <dt className="flex items-center gap-2 font-mono text-[12px] text-[#a8bcd4]">
                <span className="text-[#93c5fd]">{item.n}</span>
                <span>{item.kicker}</span>
              </dt>
              <dd className="mt-1.5 flex items-center gap-2 font-display text-[17px] leading-tight font-[650] text-white v2-tabular">
                {idx === 0 && (
                  <span
                    aria-hidden="true"
                    className="inline-block size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: BAND_DOT_COLOR[riskBand] }}
                  />
                )}
                <span>{item.value}</span>
              </dd>
              <dd className="mt-1 text-[12.5px] leading-snug text-[#c3d3e7]">{item.sub}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
