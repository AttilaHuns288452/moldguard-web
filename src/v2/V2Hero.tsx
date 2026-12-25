import { useState } from 'react'
import { motion } from 'motion/react'
import { ArrowRight, Minus, Pause, Play, Plus, RotateCcw, Wind } from 'lucide-react'
import { HERO, OFFER, type Band } from '../content'
import { MODEL_SIZE } from '../components/parts'
import { useReducedMotion } from '../lib/motion'
import V2DeviceViewer from './V2DeviceViewer'
import type { V2Backdrop, V2ViewerMode } from './V2DeviceScene'
import { ZOOM_MAX, ZOOM_MIN, clampZoom, mm } from './v2ViewerConfig'
import type { V2Theme } from './V2App'

type Props = {
  theme: V2Theme
  riskBand: Band
  riskIndex: number
  onJumpFeedback: () => void
  onJumpFilm: () => void
  onJumpSection?: (id: string) => void
}

const EASE = [0.16, 1, 0.3, 1] as const

const HERO_MODES: { id: V2ViewerMode; label: string }[] = [
  { id: 'tour', label: 'Assembled' },
  { id: 'cutaway', label: 'Cutaway' },
]

export default function V2Hero({
  theme,
  riskBand,
  riskIndex,
  onJumpFeedback,
  onJumpFilm,
  onJumpSection,
}: Props) {
  const reducedMotion = useReducedMotion()
  const [heroMode, setHeroMode] = useState<V2ViewerMode>('tour')
  const [showFlow, setShowFlow] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [heroSpin, setHeroSpin] = useState(() => !reducedMotion)
  const [resetKey, setResetKey] = useState(0)
  const [fallback, setFallback] = useState(false)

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
    setHeroSpin(false)
    setZoom(1)
    setResetKey((k) => k + 1)
  }

  const specs = [
    {
      label: 'Sample risk index',
      value: `${riskIndex} / 100 · ${riskBand}`,
      sub: 'Synced with Risk Lab below',
      target: 'v2-simulator',
      dot: bandDotColor,
    },
    {
      label: 'Built-in tank',
      value: '1 L removable tank',
      sub: 'Documented fill-level alert',
      target: 'v2-hardware',
    },
    {
      label: 'Approx. size',
      value: `${mm(MODEL_SIZE[0])} × ${mm(MODEL_SIZE[1])} × ${mm(MODEL_SIZE[2])} mm`,
      sub: '12 modeled assembly groups',
      target: 'v2-hardware',
    },
    {
      label: 'Ownership',
      value: `${OFFER.price} once`,
      sub: 'Hardware & app · no subscription',
      target: 'v2-own',
    },
  ]

  return (
    <section
      id="v2-top"
      className="bg-[var(--v2-bg-hero)] pt-8 pb-10 text-[var(--v2-ink)] transition-colors duration-200 lg:pt-12 lg:pb-12"
    >
      <div className="v2-shell">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
          {/* Left 5 cols: restrained architectural headline & single primary CTA */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.44, ease: EASE }}
            className="lg:col-span-5"
          >
            <p className="text-[13.5px] font-medium text-[var(--v2-ink-2)]">
              Watches one damp room and dries it when needed
            </p>
            <h1 className="mt-3 text-[clamp(2.25rem,5.2vw,4.5rem)] leading-[0.98] font-bold tracking-[-0.036em] text-[var(--v2-ink)]">
              Keep one damp room under control.
            </h1>
            <p className="mt-4 max-w-[42ch] text-[16px] leading-[1.6] text-[var(--v2-ink-2)]">
              {HERO.lede}
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                type="button"
                onClick={onJumpFeedback}
                className="group inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--v2-accent-btn)] px-6 py-3 text-[15px] font-medium text-white whitespace-nowrap transition-colors hover:bg-[var(--v2-accent-btn-hover)] sm:w-auto"
              >
                {OFFER.cta.label}
                <ArrowRight
                  className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={onJumpFilm}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] px-5 py-3 text-[15px] font-medium text-[var(--v2-ink)] whitespace-nowrap transition-colors hover:border-[var(--v2-ink)] sm:w-auto"
              >
                <Play className="size-3.5 fill-current" aria-hidden="true" />
                Watch 20s film
              </button>
            </div>

            <p className="mt-4 text-[13px] leading-relaxed text-[var(--v2-ink-3)]">
              Companion app included · No payment taken on this site
            </p>
            <button
              type="button"
              onClick={() => onJumpSection?.('v2-fit-check')}
              className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-[13.5px] font-medium text-[var(--v2-accent)] underline-offset-4 hover:underline"
            >
              Check if it fits your room
              <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
            </button>
          </motion.div>

          {/* Right 7 cols: clean unobstructed 3D hardware stage + compact 1-row dock */}
          <div className="min-w-0 lg:col-span-7">
            <div className="v2-surface-card overflow-hidden rounded-[20px]">
              <div
                className={`relative w-full overflow-hidden ${
                  backdrop === 'daylight' ? 'v2-studio-daylight' : 'v2-studio-stage'
                } ${fallback ? 'aspect-[4/3]' : 'h-[320px] sm:h-[400px] lg:h-[448px]'}`}
              >
                <V2DeviceViewer
                  active={null}
                  onSelect={() => {}}
                  mode={heroMode}
                  cameraPreset="hero"
                  backdrop={backdrop}
                  showFlow={showFlow}
                  zoom={zoom}
                  riskBand={riskBand}
                  onZoomChange={setZoom}
                  onModeShortcut={(m) => {
                    if (m === 'tour') {
                      setHeroMode('tour')
                      setShowFlow(false)
                      return
                    }
                    setHeroMode('cutaway')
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
                  autoSpin={heroSpin && !reducedMotion}
                  resetKey={resetKey}
                  hotspots={false}
                  onFallback={() => setFallback(true)}
                />
              </div>

              {/* Minimal, collision-free 1-row control dock */}
              {!fallback && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--v2-line)] bg-[var(--v2-card)] px-3 py-2.5 sm:px-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <div
                      role="group"
                      aria-label="Hero 3D view mode"
                      className="inline-flex rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-surface)] p-0.5"
                    >
                      {HERO_MODES.map(({ id, label }) => {
                        const active = heroMode === id
                        return (
                          <button
                            key={id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setHeroMode(id)
                              if (id === 'tour') setShowFlow(false)
                            }}
                            className={`min-h-[44px] rounded-[8px] px-3 text-[13px] font-medium whitespace-nowrap transition-colors ${
                              active
                                ? 'bg-[var(--v2-inv-bg)] text-[var(--v2-inv-ink)]'
                                : 'text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]'
                            }`}
                          >
                            {label}
                          </button>
                        )
                      })}
                    </div>

                    <button
                      type="button"
                      aria-pressed={showFlow}
                      onClick={() =>
                        setShowFlow((v) => {
                          const next = !v
                          if (next && heroMode === 'tour') setHeroMode('cutaway')
                          return next
                        })
                      }
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border px-3 text-[13px] font-medium whitespace-nowrap transition-colors ${
                        showFlow
                          ? 'border-[var(--v2-accent-btn)] bg-[var(--v2-accent-btn)] text-white'
                          : 'border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink)] hover:border-[var(--v2-ink)]'
                      }`}
                    >
                      <Wind className="size-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>Airflow</span>
                    </button>

                    {!reducedMotion && (
                      <button
                        type="button"
                        aria-pressed={heroSpin}
                        aria-label={heroSpin ? 'Pause 3D rotation' : 'Resume 3D rotation'}
                        onClick={() => setHeroSpin((v) => !v)}
                        className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border px-3 text-[13px] font-medium whitespace-nowrap transition-colors ${
                          heroSpin
                            ? 'border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink)] hover:border-[var(--v2-ink)]'
                            : 'border-[var(--v2-line)] bg-[var(--v2-surface)] text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]'
                        }`}
                      >
                        {heroSpin ? (
                          <Pause className="size-3.5" strokeWidth={2} aria-hidden="true" />
                        ) : (
                          <Play className="size-3.5" strokeWidth={2} aria-hidden="true" />
                        )}
                        <span>{heroSpin ? 'Pause' : 'Rotate'}</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <div
                      role="group"
                      aria-label="Hero 3D zoom"
                      className="inline-flex items-center rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-surface)]"
                    >
                      <button
                        type="button"
                        aria-label="Zoom out"
                        disabled={zoom <= ZOOM_MIN + 0.01}
                        onClick={() => setZoom((z) => clampZoom(Number((z - 0.2).toFixed(2))))}
                        className="grid size-11 place-items-center text-[var(--v2-ink)] transition-colors hover:bg-[var(--v2-card)] disabled:opacity-40"
                      >
                        <Minus className="size-4" strokeWidth={2} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label="Zoom in"
                        disabled={zoom >= ZOOM_MAX - 0.01}
                        onClick={() => setZoom((z) => clampZoom(Number((z + 0.2).toFixed(2))))}
                        className="grid size-11 place-items-center border-l border-[var(--v2-line)] text-[var(--v2-ink)] transition-colors hover:bg-[var(--v2-card)] disabled:opacity-40"
                      >
                        <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                      </button>
                    </div>
                    <button
                      type="button"
                      aria-label="Reset 3D view"
                      onClick={handleReset}
                      className="grid size-11 place-items-center rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-surface)] text-[var(--v2-ink)] transition-colors hover:border-[var(--v2-ink)]"
                    >
                      <RotateCcw className="size-4" strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Clean Interactive 4-Column Specification Strip */}
        <div className="mt-8 grid grid-cols-2 border-t border-[var(--v2-line)] sm:grid-cols-4 lg:mt-10">
          {specs.map((item, idx) => (
            <div
              key={item.label}
              className={`${idx > 0 ? 'sm:border-l sm:border-[var(--v2-line)] sm:pl-6' : ''} ${
                idx % 2 === 1 ? 'border-l border-[var(--v2-line)] pl-4 sm:pl-6' : 'pr-4'
              } ${idx >= 2 ? 'border-t border-[var(--v2-line)] sm:border-t-0' : ''}`}
            >
              <button
                type="button"
                onClick={() => onJumpSection?.(item.target)}
                className="group w-full py-5 text-left transition-colors hover:text-[var(--v2-accent)]"
              >
                <span className="flex items-center justify-between gap-2 text-[12.5px] font-medium text-[var(--v2-ink-3)]">
                  <span className="flex items-center gap-1.5">
                    {item.dot && (
                      <span
                        aria-hidden="true"
                        className="size-2 shrink-0 rounded-full"
                        style={{ backgroundColor: item.dot }}
                      />
                    )}
                    <span>{item.label}</span>
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100"
                  />
                </span>
                <span className="mt-1.5 block font-display text-[17px] leading-tight font-[650] text-[var(--v2-ink)] transition-colors group-hover:text-[var(--v2-accent)] v2-tabular">
                  {item.value}
                </span>
                <span className="mt-1 block text-[12.5px] leading-snug text-[var(--v2-ink-2)]">
                  {item.sub}
                </span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
