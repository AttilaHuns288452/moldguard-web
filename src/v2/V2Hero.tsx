import { useState } from 'react'
import { motion } from 'motion/react'
import { ArrowRight, Minus, Play, Plus, RotateCcw, Wind } from 'lucide-react'
import { HERO, OFFER, type Band } from '../content'
import { MODEL_SIZE } from '../components/parts'
import { useReducedMotion } from '../lib/motion'
import V2DeviceViewer from './V2DeviceViewer'
import type { V2Backdrop, V2ViewerMode } from './V2DeviceScene'
import type { V2Theme } from './V2App'

type Props = {
  theme: V2Theme
  riskBand: Band
  riskIndex: number
  onJumpFeedback: () => void
  onOpenFilm: () => void
  onOpenHardware3D: () => void
  onJumpSection: (id: string) => void
}

const MODE_OPTIONS: { id: V2ViewerMode; label: string }[] = [
  { id: 'tour', label: 'Assembled' },
  { id: 'cutaway', label: 'Cutaway' },
  { id: 'explode', label: 'Exploded' },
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
  onOpenHardware3D,
  onJumpSection,
}: Props) {
  const reducedMotion = useReducedMotion()
  const [heroMode, setHeroMode] = useState<V2ViewerMode>('tour')
  const [showFlow, setShowFlow] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [heroSpin, setHeroSpin] = useState(true)
  const [resetKey, setResetKey] = useState(0)
  const [fallback, setFallback] = useState(false)

  const effectiveHeroSpin = heroSpin && !reducedMotion
  const backdrop: V2Backdrop = theme === 'dark' ? 'studio' : 'daylight'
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
      label: 'Sample risk score',
      value: `${riskIndex} / 100 · ${riskBand}`,
      sub: 'From Risk Simulator below',
      target: 'v2-simulator',
      dot: bandDotColor,
    },
    {
      label: 'Water tank',
      value: '1 L removable tank',
      sub: 'Monitored for fill level',
      target: 'v2-hardware',
    },
    {
      label: 'Approx. size',
      value: `${mm(MODEL_SIZE[0])} × ${mm(MODEL_SIZE[1])} × ${mm(MODEL_SIZE[2])} mm`,
      sub: 'Source 3D model; final may vary',
      target: 'v2-hardware',
    },
    {
      label: 'One-time price',
      value: `${OFFER.price} once`,
      sub: 'No subscription · feedback site',
      target: 'v2-own',
    },
  ]

  return (
    <section
      id="v2-top"
      className="relative bg-[var(--v2-bg-hero)] text-[var(--v2-ink)] transition-colors duration-200"
    >
      <div className="v2-shell pt-5 pb-4 lg:pt-6 lg:pb-5">
        <div className="grid gap-5 lg:grid-cols-12 lg:items-end lg:gap-10">
          <div className="lg:col-span-7">
            <h1 className="font-display text-[clamp(2.35rem,4.1vw,3.95rem)] leading-[0.98] font-bold tracking-[-0.036em] text-[var(--v2-ink)]">
              <span className="block overflow-hidden pb-1">
                <motion.span
                  initial={{ y: '100%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{ duration: 0.52, ease: EASE }}
                  className="block"
                >
                  {HERO.titleLines[0]}
                </motion.span>
              </span>{' '}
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
                <span>Watch 20-second video</span>
              </button>
            </div>

            <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-[var(--v2-ink-3)]">
              <span>{OFFER.price} one-time · App included · No payment is taken on this site.</span>
              <button
                type="button"
                onClick={() => onJumpSection('v2-fit-check')}
                className="inline-flex min-h-[44px] items-center gap-1 font-medium text-[var(--v2-accent)] underline-offset-4 hover:underline"
              >
                Check room fit
                <ArrowRight className="size-3" strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        </div>

        {/* Full-Width 3D Hardware Stage (single white prototype housing) */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.56, delay: 0.16, ease: EASE }}
          className="mt-4 overflow-hidden rounded-[20px] border border-[var(--v2-line)] bg-[var(--v2-card)] shadow-[var(--v2-elev)] lg:mt-5"
        >
          <div
            className={`relative w-full overflow-hidden ${
              backdrop === 'daylight'
                ? 'v2-studio-daylight text-[#123052]'
                : 'v2-studio-stage text-[#d8e8ff]'
            } ${fallback ? 'aspect-[16/9]' : 'h-[310px] sm:h-[340px] lg:h-[346px]'}`}
          >
            <V2DeviceViewer
              active={null}
              onSelect={() => {}}
              mode={heroMode}
              cameraPreset="hero"
              backdrop={backdrop}
              showFlow={showFlow}
              zoom={zoom}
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
              autoSpin={effectiveHeroSpin}
              resetKey={resetKey}
              hotspots={false}
              onFallback={() => setFallback(true)}
            />
          </div>

          {/* Single-Row Control Dock */}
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

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenHardware3D}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] px-3.5 text-[12.5px] font-medium text-[var(--v2-ink)] whitespace-nowrap transition-colors hover:border-[var(--v2-ink)]"
                  >
                    <span>Inspect all 12 parts</span>
                    <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  </button>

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
                Static preview shown because 3D graphics are unavailable in this browser. Dimensions and details appear below.
              </span>
            )}
          </div>
        </motion.div>

        {/* Semantic 4-Column Spec Navigation List */}
        <ul className="mt-4 grid grid-cols-2 border-t border-[var(--v2-line)] sm:grid-cols-4 lg:mt-5">
          {specs.map((item, idx) => (
            <li
              key={item.label}
              className={`${idx > 0 ? 'sm:border-l sm:border-[var(--v2-line)] sm:pl-6' : ''} ${
                idx % 2 === 1 ? 'border-l border-[var(--v2-line)] pl-4 sm:pl-6' : 'pr-4'
              } ${idx >= 2 ? 'border-t border-[var(--v2-line)] sm:border-t-0' : ''}`}
            >
              <button
                type="button"
                onClick={() => onJumpSection(item.target)}
                className="group w-full py-3.5 text-left transition-colors hover:text-[var(--v2-accent)]"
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
                <span className="mt-0.5 block text-[12.5px] leading-snug text-[var(--v2-ink-2)]">
                  {item.sub}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
