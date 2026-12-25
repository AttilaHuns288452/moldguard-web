import { useState } from 'react'
import { motion } from 'motion/react'
import {
  ArrowRight,
  Layers,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Wind,
} from 'lucide-react'
import { HERO, OFFER, type Band } from '../content'
import { MODEL_SIZE } from '../components/parts'
import { prefersReducedMotion } from '../lib/motion'
import V2DeviceViewer from './V2DeviceViewer'
import type { V2Backdrop, V2Finish, V2ViewerMode } from './V2DeviceScene'
import type { V2Theme } from './V2App'

type Props = {
  theme: V2Theme
  riskBand: Band
  riskIndex: number
  onJumpFeedback: () => void
  onOpenFilm: () => void
  onJumpSection: (id: string) => void
}

const MODE_OPTIONS: { id: V2ViewerMode; label: string }[] = [
  { id: 'tour', label: 'Assembled' },
  { id: 'cutaway', label: 'Cutaway' },
  { id: 'explode', label: 'Exploded' },
]

const FINISH_SWATCHES: { id: V2Finish; label: string; swatch: string }[] = [
  { id: 'arctic', label: 'Arctic finish', swatch: '#d8e3f0' },
  { id: 'slate', label: 'Slate finish', swatch: '#2d4766' },
  { id: 'glacier', label: 'Glacier finish', swatch: '#9ec4ea' },
]

const EASE = [0.16, 1, 0.3, 1] as const
const clampZoom = (v: number) => Math.max(0.75, Math.min(2.1, v))
const mm = (n: number) => Math.round(n * 1000)

export default function V2Hero({
  theme,
  riskBand,
  riskIndex,
  onJumpFeedback,
  onOpenFilm,
  onJumpSection,
}: Props) {
  const [heroMode, setHeroMode] = useState<V2ViewerMode>('tour')
  const [finish, setFinish] = useState<V2Finish>('arctic')
  const [showFlow, setShowFlow] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [heroSpin, setHeroSpin] = useState(() => !prefersReducedMotion())
  const [resetKey, setResetKey] = useState(0)
  const [fallback, setFallback] = useState(false)

  const backdrop: V2Backdrop = theme === 'dark' ? 'studio' : 'daylight'
  const activeFinish = FINISH_SWATCHES.find((s) => s.id === finish) ?? FINISH_SWATCHES[0]
  const bandDotColor =
    riskBand === 'Act'
      ? 'var(--v2-act)'
      : riskBand === 'Watch'
        ? 'var(--v2-watch)'
        : 'var(--v2-safe)'

  const handleReset = () => {
    setHeroMode('tour')
    setShowFlow(false)
    setZoom(1)
    setResetKey((k) => k + 1)
  }

  const specs = [
    {
      label: 'Live risk index',
      value: `${riskIndex} / 100 · ${riskBand}`,
      sub: 'Synced with Risk Lab below',
      target: 'v2-simulator',
      dot: bandDotColor,
    },
    {
      label: 'Extraction reservoir',
      value: '1 L removable tank',
      sub: 'Level-monitored bottom tray',
      target: 'v2-hardware',
    },
    {
      label: 'Approx. footprint',
      value: `${mm(MODEL_SIZE[0])} × ${mm(MODEL_SIZE[1])} × ${mm(MODEL_SIZE[2])} mm`,
      sub: '12 modular serviceable parts',
      target: 'v2-hardware',
    },
    {
      label: 'Outright ownership',
      value: `${OFFER.price} once`,
      sub: 'Hardware & app · no subscription',
      target: 'v2-own',
    },
  ]

  return (
    <section
      id="v2-top"
      className="relative bg-[var(--v2-bg-hero)] text-[var(--v2-ink)] transition-colors duration-200"
    >
      <div className="v2-shell pt-6 pb-5 lg:pt-8 lg:pb-6">
        {/* Asymmetric Monumental Editorial Header (zero eyebrow kicker) */}
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-10">
          <div className="lg:col-span-7">
            <h1 className="font-display text-[clamp(2.85rem,5.5vw,5rem)] leading-[0.95] font-bold tracking-[-0.036em] text-[var(--v2-ink)]">
              <span className="block overflow-hidden pb-1">
                <motion.span
                  initial={{ y: '100%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{ duration: 0.52, ease: EASE }}
                  className="block"
                >
                  {HERO.titleLines[0]}
                </motion.span>
              </span>
              <span className="block overflow-hidden pb-1">
                <motion.span
                  initial={{ y: '100%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{ duration: 0.54, delay: 0.08, ease: EASE }}
                  className="block"
                >
                  {HERO.titleLines[1]}
                </motion.span>
              </span>
            </h1>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.46, delay: 0.14, ease: EASE }}
            className="lg:col-span-5 lg:pb-1"
          >
            <p className="max-w-[44ch] text-[16px] leading-[1.58] text-[var(--v2-ink-2)] lg:text-[16.5px]">
              {HERO.lede}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onJumpFeedback}
                className="group inline-flex min-h-[46px] items-center gap-2 rounded-[10px] bg-[var(--v2-accent-btn)] px-5 py-2.5 text-[14.5px] font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[var(--v2-accent-btn-hover)]"
              >
                {HERO.primary.label}
                <ArrowRight
                  className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={onOpenFilm}
                className="group inline-flex min-h-[46px] items-center gap-2 rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] px-4 py-2.5 text-[14px] font-medium text-[var(--v2-ink)] whitespace-nowrap shrink-0 transition-colors hover:border-[var(--v2-ink)]"
              >
                <Play className="size-3.5 fill-current" strokeWidth={2} aria-hidden="true" />
                <span>Watch 20s film</span>
              </button>
            </div>

            <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-[var(--v2-ink-3)]">
              <span>{OFFER.price} one-time · App included · No subscription</span>
              <button
                type="button"
                onClick={() => onJumpSection('v2-fit-check')}
                className="inline-flex min-h-[32px] items-center gap-1 font-medium text-[var(--v2-accent)] underline-offset-4 hover:underline"
              >
                Check room fit
                <ArrowRight className="size-3" strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        </div>

        {/* Full-Width Monumental Architectural 3D Hardware Stage */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.56, delay: 0.16, ease: EASE }}
          className="mt-5 overflow-hidden rounded-[20px] border border-[var(--v2-line)] bg-[var(--v2-card)] shadow-[var(--v2-elev)] lg:mt-6"
        >
          <div
            className={`v2-corner-mark relative w-full overflow-hidden ${
              backdrop === 'daylight'
                ? 'v2-studio-daylight text-[#123052]'
                : 'v2-studio-stage text-[#d8e8ff]'
            } ${
              fallback
                ? 'aspect-[16/9]'
                : 'h-[340px] sm:h-[400px] lg:h-[416px]'
            }`}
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
              onRequestReset={handleReset}
              autoSpin={heroSpin}
              resetKey={resetKey}
              hotspots={false}
              onFallback={() => setFallback(true)}
            />

            {/* Subtle top-edge ambient glow synced to live Risk Lab band */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-all duration-500"
              style={{
                background:
                  riskBand === 'Act'
                    ? 'radial-gradient(60% 34% at 50% 0%, rgba(239, 68, 68, 0.12) 0%, transparent 72%)'
                    : riskBand === 'Watch'
                      ? 'radial-gradient(60% 34% at 50% 0%, rgba(245, 158, 11, 0.1) 0%, transparent 72%)'
                      : 'radial-gradient(60% 34% at 50% 0%, rgba(45, 212, 191, 0.06) 0%, transparent 72%)',
              }}
            />

            {!fallback && !showFlow && (
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute top-4 right-4 z-10 rounded-[8px] px-2.5 py-1 font-mono text-[12px] font-medium ${
                  backdrop === 'daylight'
                    ? 'bg-white/80 text-[#123052]'
                    : 'bg-[#0f2747]/75 text-[#d8e8ff]'
                }`}
              >
                {activeFinish.label}
              </div>
            )}

            {!fallback && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (heroMode === 'tour') {
                      setHeroMode('cutaway')
                      setShowFlow(true)
                    } else {
                      setHeroMode('tour')
                      setShowFlow(false)
                    }
                  }}
                  className={`absolute bottom-4 left-4 z-20 inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border px-3.5 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                    backdrop === 'daylight'
                      ? 'border-[#b4cae2] bg-white/95 text-[#123052] hover:border-[#123052]'
                      : 'border-[#eaf2fc]/24 bg-[#0f2747]/92 text-[#eaf2fc] hover:border-white hover:text-white'
                  }`}
                >
                  <Layers className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  <span>{heroMode === 'tour' ? 'Peek inside' : 'Assembled view'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onJumpSection('v2-hardware')}
                  className={`absolute right-4 bottom-4 z-20 inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border px-3.5 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                    backdrop === 'daylight'
                      ? 'border-[#b4cae2] bg-white/95 text-[#123052] hover:border-[#123052]'
                      : 'border-[#eaf2fc]/24 bg-[#0f2747]/92 text-[#eaf2fc] hover:border-white hover:text-white'
                  }`}
                >
                  <span>Inspect all 12 parts</span>
                  <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          {/* Single-Row Full-Width Architectural Control Dock */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--v2-line)] bg-[var(--v2-surface)] px-3.5 py-2.5 sm:px-5">
            {!fallback ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <div
                    role="group"
                    aria-label="Hero model view mode"
                    className="inline-flex rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-surface-strong)] p-0.5"
                  >
                    {MODE_OPTIONS.map(({ id, label }) => {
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
                          className={`relative inline-flex min-h-[44px] items-center rounded-[8px] px-3 text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                            active
                              ? 'text-[var(--v2-inv-ink)]'
                              : 'text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="v2-hero-mode-pill"
                              transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                              className="absolute inset-0 rounded-[8px] bg-[var(--v2-inv-bg)]"
                            />
                          )}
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
                    className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                      showFlow
                        ? 'border-[var(--v2-accent-btn)] bg-[var(--v2-accent-btn)] text-white'
                        : 'border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink)] hover:border-[var(--v2-ink)]'
                    }`}
                  >
                    <Wind className="size-3.5" strokeWidth={2} aria-hidden="true" />
                    <span>Airflow</span>
                  </button>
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
                            className={`block size-5 rounded-[6px] border ${
                              isOn
                                ? 'border-[var(--v2-ink)] ring-2 ring-[var(--v2-accent)]'
                                : 'border-[var(--v2-line-hi)]'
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
                    className="inline-flex items-center overflow-hidden rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)]"
                  >
                    <button
                      type="button"
                      onClick={() => setZoom((z) => clampZoom(z - 0.18))}
                      disabled={zoom <= 0.78}
                      aria-label="Zoom out"
                      className="grid size-[44px] place-items-center text-[var(--v2-ink)] hover:bg-[var(--v2-surface-strong)] disabled:opacity-35"
                    >
                      <Minus className="size-3.5" strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => clampZoom(z + 0.18))}
                      disabled={zoom >= 2.05}
                      aria-label="Zoom in"
                      className="grid size-[44px] place-items-center border-l border-[var(--v2-line)] text-[var(--v2-ink)] hover:bg-[var(--v2-surface-strong)] disabled:opacity-35"
                    >
                      <Plus className="size-3.5" strokeWidth={2} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Reset 3D view"
                    title="Reset view"
                    className="grid size-[44px] place-items-center rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink)] hover:border-[var(--v2-ink)]"
                  >
                    <RotateCcw className="size-4" strokeWidth={1.9} />
                  </button>
                </div>
              </>
            ) : (
              <span className="text-[12.5px] text-[var(--v2-ink-2)]">
                Static hardware preview · WebGL unavailable on this browser
              </span>
            )}
          </div>
        </motion.div>

        {/* Interactive 4-Column Architectural Spec Ledger */}
        <div className="mt-6 grid grid-cols-2 border-t border-[var(--v2-line)] sm:grid-cols-4 lg:mt-8">
          {specs.map((item, idx) => (
            <div
              key={item.label}
              className={`${idx > 0 ? 'sm:border-l sm:border-[var(--v2-line)] sm:pl-6' : ''} ${
                idx % 2 === 1 ? 'border-l border-[var(--v2-line)] pl-4 sm:pl-6' : 'pr-4'
              } ${idx >= 2 ? 'border-t border-[var(--v2-line)] sm:border-t-0' : ''}`}
            >
              <button
                type="button"
                onClick={() => onJumpSection(item.target)}
                className="group w-full py-4 text-left transition-colors hover:text-[var(--v2-accent)]"
              >
                <span className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--v2-ink-3)]">
                  {item.dot && (
                    <span
                      aria-hidden="true"
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: item.dot }}
                    />
                  )}
                  <span>{item.label}</span>
                </span>
                <span className="mt-1 block font-display text-[17px] leading-tight font-[650] text-[var(--v2-ink)] transition-colors group-hover:text-[var(--v2-accent)] v2-tabular">
                  {item.value}
                </span>
                <span className="mt-0.5 block text-[12.5px] leading-snug text-[var(--v2-ink-2)]">{item.sub}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
