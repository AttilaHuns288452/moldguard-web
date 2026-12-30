import { ArrowDownRight, ArrowRight, Play } from 'lucide-react'
import { HERO, OFFER, type Band } from '../content'
import { MODEL_SIZE } from '../components/parts'
import { mm } from './v2ViewerConfig'

type Props = {
  riskBand: Band
  riskIndex: number
  onWatchFilm: () => void
  onJumpSection?: (id: string) => void
}

export default function V2Hero({
  riskBand,
  riskIndex,
  onWatchFilm,
  onJumpSection,
}: Props) {
  const bandColor =
    riskBand === 'Act'
      ? 'var(--v2-act)'
      : riskBand === 'Watch'
        ? 'var(--v2-watch)'
        : 'var(--v2-safe)'

  const specs = [
    {
      index: '01',
      label: 'Illustrative risk index',
      value: `${riskIndex} / 100 · ${riskBand}`,
      sub: 'Synced live with Risk Lab',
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
      label: 'Source-model size',
      value: `Approx. ${mm(MODEL_SIZE[0])} × ${mm(MODEL_SIZE[1])} × ${mm(MODEL_SIZE[2])} mm`,
      sub: 'Measured from source 3D assembly',
      target: 'v2-hardware',
    },
    {
      index: '04',
      label: 'Room scope',
      value: 'One small enclosed room',
      sub: 'Tabletop or wall-mounted · app included',
      target: 'v2-own',
    },
  ]

  return (
    <section
      id="v2-top"
      className="v2-hero-grid pt-5 pb-7 text-[var(--v2-ink)] transition-colors duration-200 sm:pt-8 lg:pt-9 lg:pb-9"
    >
      <div className="v2-shell">
        {/* Asymmetric Hardware Poster Composition:
            Mobile: Headline -> Borderless Hardware -> CTAs
            Desktop: Monumental Typography & Actions Left (6 cols) / Borderless Hardware Sculpture Right (6 cols) */}
        <div className="grid items-center gap-4 sm:gap-5 lg:grid-cols-12 lg:gap-x-10 lg:gap-y-5">
          {/* Block A: Monumental Display Headline & Lede (immediate first paint, zero opacity-0 flash) */}
          <div className="lg:col-span-6 lg:col-start-1 lg:row-start-1 lg:self-end">
            <p className="font-mono text-[12px] font-medium tracking-[0.14em] text-[var(--v2-accent)] uppercase">
              MoldGuard · Single-room hardware
            </p>
            <h1 className="mt-2.5 text-[clamp(2.15rem,4.9vw,4.5rem)] leading-[0.95] font-bold tracking-[-0.038em] text-[var(--v2-ink)]">
              Keep one damp room under control.
            </h1>
            <p className="mt-3.5 max-w-[46ch] text-[15.5px] leading-[1.58] text-[var(--v2-ink-2)] lg:mt-4 lg:text-[16.5px]">
              {HERO.lede}
            </p>
          </div>

          {/* Block B: Borderless Sculptural Hardware Poster (Zero CAD box, Zero WebGL context) */}
          <figure className="relative flex flex-col items-center lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:row-span-2">
            <div className="relative flex w-full items-center justify-center py-0.5 sm:py-2 lg:py-0">
              <img
                src="/v2-hero-poster.webp"
                alt="MoldGuard hardware assembly showing the front status display, enclosed housing, and rear cooling exhaust"
                width={648}
                height={448}
                fetchPriority="high"
                decoding="sync"
                className="v2-hero-poster-img h-auto max-h-[195px] w-auto max-w-full object-contain select-none sm:max-h-[320px] lg:max-h-[400px] xl:max-h-[430px]"
              />
            </div>

            {/* Quiet architectural specimen caption directly below silhouette (zero duplicate dimensions) */}
            <figcaption className="mt-1 flex w-full max-w-[460px] flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-[var(--v2-line)] pt-2 font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
              <span>3D assembly · 12 parts</span>
              <button
                type="button"
                onClick={() => onJumpSection?.('v2-hardware')}
                className="inline-flex min-h-[44px] items-center gap-1 font-sans text-[13px] font-medium text-[var(--v2-ink)] transition-colors hover:text-[var(--v2-accent)]"
              >
                <span>Inspect 3D cutaway</span>
                <ArrowDownRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </button>
            </figcaption>
          </figure>

          {/* Block C: Canonical Feedback CTA + Crisp Film Trigger + Plain Offer Line */}
          <div className="lg:col-span-6 lg:col-start-1 lg:row-start-2 lg:self-start">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <button
                type="button"
                onClick={() => onJumpSection?.('v2-feedback-form')}
                className="group inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[6px] bg-[var(--v2-accent-btn)] px-6 py-3 text-[15px] font-medium text-white whitespace-nowrap transition-colors hover:bg-[var(--v2-accent-btn-hover)] sm:w-auto"
              >
                <span>{OFFER.cta.label}</span>
                <ArrowRight
                  className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={onWatchFilm}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[6px] border border-[var(--v2-line-hi)] bg-transparent px-5 py-3 text-[15px] font-medium text-[var(--v2-ink)] whitespace-nowrap transition-colors hover:border-[var(--v2-ink)] hover:text-[var(--v2-accent)] sm:w-auto"
              >
                <Play className="size-3.5 fill-current" aria-hidden="true" />
                <span>Watch 20s film</span>
              </button>
            </div>

            <p className="v2-tabular mt-3 text-[13.5px] leading-relaxed text-[var(--v2-ink-2)]">
              <span className="font-semibold text-[var(--v2-ink)]">{OFFER.price} one-time</span>
              {' · no subscription · companion app included'}
            </p>
          </div>
        </div>

        {/* Unboxed Architectural Hairline Specification Ledger (consistent 01-04 indices, zero cards) */}
        <div className="mt-6 grid grid-cols-2 border-t border-[var(--v2-line)] lg:mt-8 lg:grid-cols-4">
          {specs.map((item, idx) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onJumpSection?.(item.target)}
              className={`group flex min-h-[44px] flex-col justify-between py-3.5 text-left transition-colors hover:bg-[var(--v2-surface)]/70 lg:py-4 ${
                idx % 2 === 1 ? 'border-l border-[var(--v2-line)] pl-4' : 'pr-4'
              } ${
                idx >= 2 ? 'border-t border-[var(--v2-line)] lg:border-t-0' : ''
              } ${
                idx > 0 ? 'lg:border-l lg:border-[var(--v2-line)] lg:pl-5' : 'lg:pl-0'
              } lg:pr-5`}
            >
              <span className="flex w-full items-baseline justify-between gap-2 text-[12.5px] font-medium text-[var(--v2-ink-3)]">
                <span className="flex items-baseline gap-1.5">
                  <span className="font-mono text-[12px] text-[var(--v2-accent)] v2-tabular">{item.index}</span>
                  <span>{item.label}</span>
                </span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-3.5 shrink-0 self-center text-[var(--v2-accent)] opacity-0 transition-opacity group-hover:opacity-100"
                />
              </span>
              <span className="v2-tabular mt-1.5 flex items-center gap-2 font-display text-[16px] leading-tight font-bold text-[var(--v2-ink)] transition-colors group-hover:text-[var(--v2-accent)] lg:text-[17px]">
                {item.dot && (
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: item.dot }}
                  />
                )}
                <span>{item.value}</span>
              </span>
              <span className="mt-1 block text-[12.5px] leading-snug text-[var(--v2-ink-2)]">
                {item.sub}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
