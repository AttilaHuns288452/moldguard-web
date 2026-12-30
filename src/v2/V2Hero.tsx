import { useState } from 'react'
import { ArrowRight, Minus, Pause, Play, Plus, RotateCcw, Wind } from 'lucide-react'
import { HERO, OFFER, type Band } from '../content'
import { MODEL_SIZE } from '../components/parts'
import { useReducedMotion } from '../lib/motion'
import V2DeviceViewer, { isSoftwareWebGl } from './V2DeviceViewer'
import type { V2Backdrop, V2ViewerMode } from './V2DeviceScene'
import { ZOOM_MAX, ZOOM_MIN, clampZoom, mm } from './v2ViewerConfig'
import type { V2Theme } from './V2App'

type Props = {
  theme: V2Theme
  riskBand: Band
  riskIndex: number
  synced?: boolean
  onWatchFilm: () => void
  onJumpSection?: (id: string) => void
}

const HERO_MODES: { id: V2ViewerMode; label: string }[] = [
  { id: 'tour', label: 'Assembled' },
  { id: 'cutaway', label: 'Cutaway' },
]

export default function V2Hero({
  theme,
  riskBand,
  riskIndex,
  synced = false,
  onWatchFilm,
  onJumpSection,
}: Props) {
  const reducedMotion = useReducedMotion()
  const [heroMode, setHeroMode] = useState<V2ViewerMode>('tour')
  const [showFlow, setShowFlow] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [heroSpin, setHeroSpin] = useState(() => !reducedMotion)
  const [resetKey, setResetKey] = useState(0)
  const [fallback, setFallback] = useState(false)
  const [isSoftwareGl, setIsSoftwareGl] = useState(() => isSoftwareWebGl())
  const [userInteracted3D, setUserInteracted3D] = useState(false)

  const backdrop: V2Backdrop = theme === 'dark' ? 'studio' : 'daylight'
  const bandColor =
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
      index: '01',
      label: 'Mold risk index',
      value: `${riskIndex} / 100 · ${riskBand}`,
      sub: synced ? 'Synced with Risk Lab' : 'Bedroom sample · test rooms in Risk Lab',
      target: 'v2-simulator',
      dot: bandColor,
    },
    {
      index: '02',
      label: 'Built-in dehumidifier',
      value: '1 L removable tank',
      sub: 'Thermoelectric stack · fill alert',
      target: 'v2-hardware',
    },
    {
      index: '03',
      label: 'Unit size',
      value: `Approx. ${mm(MODEL_SIZE[0])} × ${mm(MODEL_SIZE[1])} × ${mm(MODEL_SIZE[2])} mm`,
      sub: 'Tabletop or wall-mounted',
      target: 'v2-hardware',
    },
    {
      index: '04',
      label: 'Room scope',
      value: 'One small enclosed room',
      sub: 'Companion app included',
      target: 'v2-own',
    },
  ]

  return (
    <section
      id="v2-top"
      className="v2-hero-grid pt-5 pb-7 text-[var(--v2-ink)] transition-colors duration-200 sm:pt-7 lg:pt-8 lg:pb-8"
    >
      <div className="v2-shell">
        {/* Asymmetric Interactive 3D Hero:
            Mobile: Headline -> Draggable 3D Chamber -> CTAs
            Desktop: Monumental Typography & Actions Left (5 cols) / Interactive 3D Chamber Right (7 cols) */}
        <div className="grid items-center gap-4 sm:gap-5 lg:grid-cols-12 lg:grid-rows-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-x-10 lg:gap-y-5">
          {/* Block A: Monumental Display Headline & Lede (immediate first paint, zero opacity-0 flash) */}
          <div className="lg:col-span-5 lg:col-start-1 lg:row-start-1 lg:self-end">
            <p className="font-mono text-[12px] font-medium tracking-[0.14em] text-[var(--v2-accent)] uppercase">
              MoldGuard · Single-room hardware
            </p>
            <h1 className="mt-2.5 text-[clamp(2.15rem,4.5vw,4.25rem)] leading-[0.95] font-bold tracking-[-0.038em] text-[var(--v2-ink)]">
              Keep one damp room under control.
            </h1>
            <p className="mt-3 max-w-[44ch] text-[15.5px] leading-[1.56] text-[var(--v2-ink-2)] lg:mt-4 lg:text-[16px]">
              {HERO.lede}
            </p>
          </div>

          {/* Block B: Machined Double-Bezel Interactive 3D Chamber + Compact Control Dock */}
          <div className="min-w-0 lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:row-span-2 lg:self-center">
            <div className="v2-surface-stage overflow-hidden rounded-[22px] p-1.5 sm:p-2">
              <div className="overflow-hidden rounded-[16px] border border-[var(--v2-line)]/80 bg-[var(--v2-card)]">
              <div
                className={`relative w-full overflow-hidden ${
                  backdrop === 'daylight' ? 'v2-studio-daylight' : 'v2-studio-stage'
                } ${
                  fallback
                    ? 'aspect-[4/3] max-h-[260px] sm:max-h-none'
                    : 'h-[244px] sm:h-[340px] lg:h-[364px] xl:h-[392px]'
                }`}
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
                    setUserInteracted3D(true)
                    if (m === 'tour') {
                      setHeroMode('tour')
                      setShowFlow(false)
                      return
                    }
                    setHeroMode('cutaway')
                    if (m === 'explode') setHeroSpin(false)
                  }}
                  onToggleFlow={() => {
                    setUserInteracted3D(true)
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
                  eager={true}
                  forceMount={userInteracted3D}
                  loadButtonLabel="Open interactive 3D"
                  viewerLabel="Hero interactive 3D model of MoldGuard"
                  onSoftwareGlChange={setIsSoftwareGl}
                  onFallback={() => setFallback(true)}
                />
              </div>

              {!fallback && (
                <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-[var(--v2-line)] bg-[var(--v2-card)] px-2 py-2 sm:flex-nowrap sm:gap-2 sm:px-3.5 sm:py-2.5">
                  <div className="flex min-w-0 flex-wrap items-center gap-1 sm:flex-nowrap sm:gap-2">
                    <div
                      role="group"
                      aria-label="Hero 3D view mode"
                      className="inline-flex shrink-0 rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-surface)] p-0.5"
                    >
                      {HERO_MODES.map(({ id, label }) => {
                        const active = heroMode === id
                        return (
                          <button
                            key={id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setUserInteracted3D(true)
                              setHeroMode(id)
                              if (id === 'tour') setShowFlow(false)
                            }}
                            className={`min-h-[44px] rounded-[8px] px-2 text-[12px] font-medium whitespace-nowrap transition-colors sm:px-3 sm:text-[13px] ${
                              active
                                ? 'bg-[var(--v2-pill-active-bg)] text-[var(--v2-pill-active-ink)]'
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
                      onClick={() => {
                        setUserInteracted3D(true)
                        setShowFlow((v) => {
                          const next = !v
                          if (next && heroMode === 'tour') setHeroMode('cutaway')
                          return next
                        })
                      }}
                      className={`inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-[10px] border px-2 text-[12px] font-medium whitespace-nowrap transition-colors sm:gap-1.5 sm:px-3 sm:text-[13px] ${
                        showFlow
                          ? 'border-[var(--v2-accent-btn)] bg-[var(--v2-accent-btn)] text-white'
                          : 'border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink)] hover:border-[var(--v2-ink)]'
                      }`}
                    >
                      <Wind className="size-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>Airflow</span>
                    </button>

                    {!reducedMotion && !isSoftwareGl && (
                      <button
                        type="button"
                        aria-pressed={heroSpin}
                        aria-label={heroSpin ? 'Pause 3D rotation' : 'Resume 3D rotation'}
                        onClick={() => {
                          setUserInteracted3D(true)
                          setHeroSpin((v) => !v)
                        }}
                        className={`hidden min-[400px]:inline-flex min-h-[44px] w-11 shrink-0 items-center justify-center gap-1.5 rounded-[10px] border text-[13px] font-medium whitespace-nowrap transition-colors sm:w-auto sm:px-3 ${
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
                        <span className="hidden sm:inline">{heroSpin ? 'Pause' : 'Rotate'}</span>
                      </button>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <div
                      role="group"
                      aria-label="Hero 3D zoom"
                      className="hidden items-center rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-surface)] sm:inline-flex"
                    >
                      <button
                        type="button"
                        aria-label="Zoom out"
                        disabled={zoom <= ZOOM_MIN + 0.01}
                        onClick={() => {
                          setUserInteracted3D(true)
                          setZoom((z) => clampZoom(Number((z - 0.2).toFixed(2))))
                        }}
                        className="grid size-11 place-items-center text-[var(--v2-ink)] transition-colors hover:bg-[var(--v2-card)] disabled:opacity-40"
                      >
                        <Minus className="size-4" strokeWidth={2} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label="Zoom in"
                        disabled={zoom >= ZOOM_MAX - 0.01}
                        onClick={() => {
                          setUserInteracted3D(true)
                          setZoom((z) => clampZoom(Number((z + 0.2).toFixed(2))))
                        }}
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

          {/* Block C: Canonical Feedback CTA + Crisp Film Trigger + Anchored Price Line */}
          <div className="lg:col-span-5 lg:col-start-1 lg:row-start-2 lg:self-start">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <button
                type="button"
                onClick={() => onJumpSection?.('v2-feedback-form')}
                className="v2-btn-primary group inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] px-6 py-3 text-[15px] font-medium whitespace-nowrap sm:w-auto"
              >
                <span>Ask about a unit</span>
                <ArrowRight
                  className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={onWatchFilm}
                className="v2-btn-secondary inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] px-5 py-3 text-[15px] font-medium whitespace-nowrap sm:w-auto"
              >
                <Play className="size-3.5 fill-current text-[var(--v2-accent)]" aria-hidden="true" />
                <span>Watch 20s film</span>
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-[var(--v2-line)] pt-3.5">
              <span className="v2-tabular font-display text-[32px] leading-none font-bold tracking-[-0.025em] text-[var(--v2-ink)]">
                {OFFER.price}
              </span>
              <span className="v2-tabular text-[14.5px] font-semibold text-[var(--v2-ink)]">one-time</span>
              <span className="text-[14.5px] leading-relaxed text-[var(--v2-ink-2)]">
                no subscription · companion app included
              </span>
            </div>
          </div>
        </div>

        {/* Unboxed Architectural Hairline Specification Ledger (consistent 01-04 indices, interactive top-rule sweep) */}
        <div className="mt-6 grid grid-cols-2 border-t border-[var(--v2-line)] lg:mt-7 lg:grid-cols-4">
          {specs.map((item, idx) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onJumpSection?.(item.target)}
              className={`group relative flex min-h-[44px] flex-col justify-between py-3.5 text-left transition-colors duration-200 hover:bg-[var(--v2-card)]/85 lg:py-4 ${
                idx % 2 === 1 ? 'border-l border-[var(--v2-line)] pl-4' : 'pr-4'
              } ${
                idx >= 2 ? 'border-t border-[var(--v2-line)] lg:border-t-0' : ''
              } ${
                idx > 0 ? 'lg:border-l lg:border-[var(--v2-line)] lg:pl-5' : 'lg:pl-0'
              } lg:pr-5`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[-1px] h-[2px] origin-left scale-x-0 bg-[var(--v2-accent)] transition-transform duration-200 ease-out group-hover:scale-x-100"
              />
              <span className="flex w-full items-baseline justify-between gap-2 text-[13px] font-medium text-[var(--v2-ink-3)]">
                <span className="flex items-baseline gap-1.5">
                  <span className="font-mono text-[12px] font-semibold text-[var(--v2-accent)] v2-tabular">{item.index}</span>
                  <span>{item.label}</span>
                </span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-3.5 shrink-0 self-center text-[var(--v2-accent)] opacity-35 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100"
                />
              </span>
              <span className="v2-tabular mt-1.5 flex items-center gap-2 font-display text-[16px] leading-tight font-bold text-[var(--v2-ink)] transition-colors group-hover:text-[var(--v2-accent)] lg:text-[17.5px]">
                {item.dot && (
                  <span
                    aria-hidden="true"
                    className="size-2.5 shrink-0 rounded-full ring-2 ring-current/15"
                    style={{ backgroundColor: item.dot, color: item.dot }}
                  />
                )}
                <span>{item.value}</span>
              </span>
              <span className="mt-1 block text-[13.5px] leading-snug text-[var(--v2-ink-2)]">
                {item.sub}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
