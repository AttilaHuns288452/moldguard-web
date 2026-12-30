import { useState } from 'react'
import { motion } from 'motion/react'
import { AlertCircle, ArrowRight, Check, CheckCircle2, ChevronDown, HelpCircle, X } from 'lucide-react'
import { COMPARISON, OFFER, OWN } from '../content'
import { useReducedMotion } from '../lib/motion'
import {
  evaluateRoomFit,
  type RoomSize,
  type RoomType,
  type VisibleMold,
} from './riskModel'

type Props = {
  onSendFitToFeedback: (summary: string) => void
  onJumpFeedback: () => void
}

const EASE = [0.22, 1, 0.36, 1] as const

const ROOM_OPTIONS: { id: RoomType; label: string }[] = [
  { id: 'bathroom', label: 'Bathroom' },
  { id: 'closet', label: 'Closet' },
  { id: 'bedroom', label: 'Small bedroom' },
  { id: 'basement', label: 'Basement corner' },
  { id: 'open-plan', label: 'Open-plan' },
]

const VERDICT_META = {
  remediate: { color: 'var(--v2-act)', Icon: AlertCircle },
  outside: { color: 'var(--v2-watch)', Icon: HelpCircle },
  fit: { color: 'var(--v2-safe)', Icon: CheckCircle2 },
} as const

export default function ClosedLoopAndFit({ onSendFitToFeedback, onJumpFeedback }: Props) {
  const reducedMotion = useReducedMotion()
  const [roomType, setRoomType] = useState<RoomType>('bathroom')
  const [roomSize, setRoomSize] = useState<RoomSize>('small')
  const [visibleMold, setVisibleMold] = useState<VisibleMold>('no')
  const [openAlt, setOpenAlt] = useState<string | null>(null)

  const evaluated = evaluateRoomFit(roomType, roomSize, visibleMold)
  const meta = VERDICT_META[evaluated.key]
  const verdict = { ...evaluated, ...meta }
  const VerdictIcon = verdict.Icon
  const roomLabel = ROOM_OPTIONS.find((r) => r.id === roomType)?.label ?? 'Room'
  const dualDisqualifier =
    visibleMold === 'yes' && (roomType === 'open-plan' || roomSize === 'large')

  const sendProfile = () => {
    const scopeSummary =
      roomType === 'open-plan'
        ? 'Open-plan space'
        : `${roomLabel} (${roomSize === 'small' ? 'small enclosed' : 'larger / open'})`
    const text = `Room fit check: ${scopeSummary}, visible mold: ${visibleMold}. Verdict: ${verdict.title}.\n\nMy question or feedback: `
    onSendFitToFeedback(text)
  }

  return (
    <>
      <section
        id="v2-compare"
        className="v2-section bg-[var(--v2-bg-alt)] text-[var(--v2-ink)] transition-colors duration-200"
      >
        <div className="v2-shell">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="max-w-[680px]"
          >
            <p className="font-mono text-[12px] font-medium tracking-[0.12em] text-[var(--v2-accent)] uppercase">
              06 · Comparison & Scope
            </p>
            <h2 className="v2-h2 mt-2 text-[var(--v2-ink)]">
              {COMPARISON.title}
            </h2>
            <p className="mt-3 max-w-[58ch] text-[15.5px] leading-[1.6] text-[var(--v2-ink-2)]">
              {COMPARISON.lede}
            </p>
          </motion.div>

          {/* Mobile comparison: Unboxed hairline ledger (MoldGuard always expanded, alternatives collapsible) */}
          <div
            role="group"
            className="mt-5 divide-y divide-[var(--v2-line)] border-t-2 border-b border-t-[var(--v2-ink)] border-b-[var(--v2-line)] md:hidden"
            aria-label="MoldGuard comparison list"
          >
            {COMPARISON.rows.map((row) => {
              const isOpen = row.ours || openAlt === row.option
              return (
                <article
                  key={row.option}
                  className={
                    row.ours
                      ? 'border-l-[3px] border-l-[var(--v2-accent)] bg-[var(--v2-card)] px-4 py-4'
                      : ''
                  }
                >
                  {row.ours ? (
                    <>
                      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--v2-line)] pb-2.5">
                        <h3 className="text-[16.5px] font-bold text-[var(--v2-ink)]">{row.option}</h3>
                        <span className="v2-tabular font-mono text-[12.5px] font-semibold text-[var(--v2-accent)]">
                          {OFFER.price} once
                        </span>
                      </div>
                      <dl className="mt-2.5 space-y-2 text-[15px]">
                        <div>
                          <dt className="font-mono text-[12px] text-[var(--v2-ink-3)] uppercase">{COMPARISON.columns[1]}</dt>
                          <dd className="mt-0.5 leading-relaxed text-[var(--v2-ink)]">{row.does}</dd>
                        </div>
                        <div>
                          <dt className="font-mono text-[12px] text-[var(--v2-ink-3)] uppercase">{COMPARISON.columns[2]}</dt>
                          <dd className="mt-0.5 leading-relaxed text-[var(--v2-ink)]">{row.cost}</dd>
                        </div>
                        <div>
                          <dt className="font-mono text-[12px] text-[var(--v2-ink-3)] uppercase">{COMPARISON.columns[3]}</dt>
                          <dd className="mt-0.5 leading-relaxed text-[var(--v2-ink-2)]">{row.drawbacks}</dd>
                        </div>
                      </dl>
                    </>
                  ) : (
                    <>
                      <h3>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenAlt(isOpen ? null : row.option)}
                          className="flex min-h-[48px] w-full items-center justify-between gap-3 py-2.5 text-left"
                        >
                          <span className="min-w-0">
                            <span className="block text-[15.5px] font-semibold text-[var(--v2-ink)]">
                              {row.option}
                            </span>
                            <span className="block truncate text-[13.5px] text-[var(--v2-ink-3)]">
                              {row.cost}
                            </span>
                          </span>
                          <ChevronDown
                            className={`size-4 shrink-0 text-[var(--v2-ink-3)] transition-transform duration-150 ${
                              isOpen ? 'rotate-180 text-[var(--v2-accent)]' : ''
                            }`}
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        </button>
                      </h3>
                      {isOpen && (
                        <dl className="space-y-3 border-t border-[var(--v2-line)] pt-3 pb-4 text-[15px]">
                          <div>
                            <dt className="font-mono text-[12px] text-[var(--v2-ink-3)] uppercase">{COMPARISON.columns[1]}</dt>
                            <dd className="mt-0.5 leading-relaxed text-[var(--v2-ink-2)]">{row.does}</dd>
                          </div>
                          <div>
                            <dt className="font-mono text-[12px] text-[var(--v2-ink-3)] uppercase">{COMPARISON.columns[2]}</dt>
                            <dd className="mt-0.5 leading-relaxed text-[var(--v2-ink-2)]">{row.cost}</dd>
                          </div>
                          <div>
                            <dt className="font-mono text-[12px] text-[var(--v2-ink-3)] uppercase">{COMPARISON.columns[3]}</dt>
                            <dd className="mt-0.5 leading-relaxed text-[var(--v2-ink-2)]">{row.drawbacks}</dd>
                          </div>
                        </dl>
                      )}
                    </>
                  )}
                </article>
              )
            })}
          </div>

          {/* Desktop architectural Swiss hairline comparison table */}
          <div
            role="region"
            aria-label="MoldGuard comparison table"
            className="v2-surface-card mt-7 hidden overflow-hidden rounded-[16px] shadow-[var(--v2-elev-soft)] md:block"
          >
            <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--v2-line-hi)] bg-[var(--v2-surface)]">
                  {COMPARISON.columns.map((col, i) => (
                    <th
                      key={col}
                      scope="col"
                      className={`py-3.5 font-mono text-[12px] font-medium tracking-[0.06em] text-[var(--v2-ink-3)] uppercase ${
                        i === 0 ? 'w-[26%] min-w-[240px] pr-6 pl-5' : 'w-[24.6%] px-5'
                      }`}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--v2-line)]">
                {COMPARISON.rows.map((row) => (
                  <tr
                    key={row.option}
                    className={
                      row.ours
                        ? 'bg-[var(--v2-accent-soft)]'
                        : 'bg-[var(--v2-card)]'
                    }
                  >
                    <th
                      scope="row"
                      className={`py-4 pr-6 pl-5 align-top text-[16px] leading-snug text-[var(--v2-ink)] ${
                        row.ours
                          ? 'font-bold shadow-[inset_3px_0_0_var(--v2-accent)]'
                          : 'font-medium'
                      }`}
                    >
                      {row.option}
                      {row.ours && (
                        <>
                          <span className="v2-tabular mt-1.5 flex items-baseline gap-1.5">
                            <span className="font-display text-[21px] leading-none font-bold tracking-[-0.02em] text-[var(--v2-ink)]">
                              {OFFER.price}
                            </span>
                            <span className="text-[13px] font-medium text-[var(--v2-ink-2)]">one-time</span>
                          </span>
                          <span className="mt-1 block text-[13px] font-normal text-[var(--v2-ink-2)]">
                            no subscription · companion app included
                          </span>
                        </>
                      )}
                    </th>
                    <td
                      className={`px-5 py-4 align-top text-[15px] leading-[1.6] ${
                        row.ours ? 'font-medium text-[var(--v2-ink)]' : 'text-[var(--v2-ink-2)]'
                      }`}
                    >
                      {row.does}
                    </td>
                    <td
                      className={`px-5 py-4 align-top text-[15px] leading-[1.6] ${
                        row.ours ? 'font-medium text-[var(--v2-ink)]' : 'text-[var(--v2-ink-2)]'
                      }`}
                    >
                      {row.cost}
                    </td>
                    <td className="px-5 py-4 align-top text-[15px] leading-[1.6] text-[var(--v2-ink-2)]">
                      {row.drawbacks}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>

          {/* Seamless Architectural Split: Quick Room Fit Check (zero outer card, zero nested boxes) */}
          <motion.div
            id="v2-fit-check"
            initial={reducedMotion ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="mt-5 border-t border-[var(--v2-line)] pt-5 lg:mt-8 lg:pt-7"
          >
            <div className="grid gap-5 lg:grid-cols-12 lg:gap-0">
              {/* Left 7 cols: Selector Controls */}
              <div className="lg:col-span-7 lg:border-r lg:border-[var(--v2-line)] lg:pr-10">
                <p className="font-mono text-[12px] font-medium tracking-[0.12em] text-[var(--v2-accent)] uppercase">
                  Quick room fit check
                </p>
                <h3 className="mt-1.5 font-display text-[22px] leading-tight font-bold text-[var(--v2-ink)] sm:text-[24px]">
                  Check if a single unit matches your room.
                </h3>

                <div className="mt-4 space-y-3.5 border-t border-[var(--v2-line)] pt-4 lg:mt-6 lg:space-y-5 lg:pt-5">
                  <fieldset>
                    <legend className="mb-2.5 font-mono text-[12px] font-medium text-[var(--v2-ink-3)] uppercase">
                      Room type
                    </legend>
                    <div className="flex flex-wrap items-center gap-2">
                      {ROOM_OPTIONS.map((opt) => {
                        const active = roomType === opt.id
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              if (opt.id === 'open-plan') setRoomSize('large')
                              else if (roomType === 'open-plan') setRoomSize('small')
                              setRoomType(opt.id)
                            }}
                            className={`relative min-h-[44px] rounded-[10px] border px-3.5 py-2 text-[13.5px] font-medium whitespace-nowrap transition-colors ${
                              active
                                ? 'border-[var(--v2-pill-active-border)] text-[var(--v2-pill-active-ink)]'
                                : 'border-[var(--v2-line)] bg-[var(--v2-card)] text-[var(--v2-ink)] hover:border-[var(--v2-ink-2)] hover:bg-[var(--v2-surface)]'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="v2-fit-room"
                                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                                className="absolute inset-0 rounded-[9px] bg-[var(--v2-pill-active-bg)]"
                              />
                            )}
                            <span className="relative z-10">{opt.label}</span>
                          </button>
                        )
                      })}
                    </div>
                  </fieldset>

                  <div className="grid gap-3.5 border-t border-[var(--v2-line)] pt-3.5 sm:grid-cols-2 lg:gap-8 lg:pt-5">
                    <fieldset>
                      <legend className="mb-2.5 font-mono text-[12px] font-medium text-[var(--v2-ink-3)] uppercase">
                        Enclosure
                      </legend>
                      <div className="flex flex-wrap items-center gap-2">
                        {[
                          { id: 'small' as const, label: 'Small enclosed' },
                          { id: 'large' as const, label: 'Large / open' },
                        ].map((opt) => {
                          const active = roomSize === opt.id
                          const lockedOpen = roomType === 'open-plan'
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={lockedOpen}
                              aria-pressed={active}
                              onClick={() => setRoomSize(opt.id)}
                              className={`relative min-h-[44px] rounded-[10px] border px-3.5 py-2 text-[13.5px] font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                                active
                                  ? 'border-[var(--v2-pill-active-border)] text-[var(--v2-pill-active-ink)]'
                                  : 'border-[var(--v2-line)] bg-[var(--v2-card)] text-[var(--v2-ink)] hover:border-[var(--v2-ink-2)] hover:bg-[var(--v2-surface)]'
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="v2-fit-size"
                                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                                  className="absolute inset-0 rounded-[9px] bg-[var(--v2-pill-active-bg)]"
                                />
                              )}
                              <span className="relative z-10">{opt.label}</span>
                            </button>
                          )
                        })}
                      </div>
                    </fieldset>

                    <fieldset>
                      <legend className="mb-2.5 font-mono text-[12px] font-medium text-[var(--v2-ink-3)] uppercase">
                        Visible mold
                      </legend>
                      <div className="flex flex-wrap items-center gap-2">
                        {[
                          { id: 'no' as const, label: 'No' },
                          { id: 'unsure' as const, label: 'Unsure' },
                          { id: 'yes' as const, label: 'Yes' },
                        ].map((opt) => {
                          const active = visibleMold === opt.id
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setVisibleMold(opt.id)}
                              className={`relative min-h-[44px] min-w-[52px] rounded-[10px] border px-3.5 py-2 text-[13.5px] font-medium whitespace-nowrap transition-colors ${
                                active
                                  ? 'border-[var(--v2-pill-active-border)] text-[var(--v2-pill-active-ink)]'
                                  : 'border-[var(--v2-line)] bg-[var(--v2-card)] text-[var(--v2-ink)] hover:border-[var(--v2-ink-2)] hover:bg-[var(--v2-surface)]'
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="v2-fit-mold"
                                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                                  className="absolute inset-0 rounded-[9px] bg-[var(--v2-pill-active-bg)]"
                                />
                              )}
                              <span className="relative z-10">{opt.label}</span>
                            </button>
                          )
                        })}
                      </div>
                    </fieldset>
                  </div>
                </div>
              </div>

              {/* Right 5 cols: Anchored Live Scope Verdict Panel */}
              <div className="flex flex-col justify-between gap-4 border-t border-[var(--v2-line)] pt-4 lg:col-span-5 lg:border-t-0 lg:pt-0 lg:pl-10">
                <div className="v2-surface-card relative flex h-full flex-col justify-between gap-5 overflow-hidden rounded-[14px] p-5 pl-6 shadow-[var(--v2-elev-soft)]">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-[3px]"
                    style={{ backgroundColor: verdict.color }}
                  />
                  <div>
                    <p className="font-mono text-[12px] font-medium text-[var(--v2-ink-3)] uppercase">
                      Live fit verdict
                    </p>
                    <div
                      role="status"
                      aria-live="polite"
                      aria-atomic="true"
                      className="mt-3.5 flex items-start gap-3"
                    >
                      <VerdictIcon
                        className="mt-0.5 size-5 shrink-0"
                        style={{ color: verdict.color }}
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-display text-[20px] leading-snug font-bold" style={{ color: verdict.color }}>
                          {verdict.title}
                        </p>
                        {dualDisqualifier ? (
                          <ul className="mt-2.5 space-y-2 text-[15px] leading-relaxed text-[var(--v2-ink-2)]">
                            <li className="flex gap-2">
                              <span className="font-mono text-[12px] font-semibold" style={{ color: 'var(--v2-act)' }}>1.</span>
                              <span>Remediate existing visible mold first before relying on prevention.</span>
                            </li>
                            <li className="flex gap-2">
                              <span className="font-mono text-[12px] font-semibold" style={{ color: 'var(--v2-watch)' }}>2.</span>
                              <span>Space exceeds single-unit scope. MoldGuard is built for one small enclosed room.</span>
                            </li>
                          </ul>
                        ) : (
                          <p className="mt-2 text-[15px] leading-[1.62] text-[var(--v2-ink-2)]">
                            {verdict.body}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[var(--v2-line)] pt-4">
                    <button
                      type="button"
                      onClick={sendProfile}
                      className="v2-btn-primary group inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[10px] px-5 py-2.5 text-[14.5px] font-medium whitespace-nowrap sm:w-fit"
                    >
                      <span>Send this room profile</span>
                      <ArrowRight
                        className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* High-Contrast Deep Marine Ownership Climax (unboxed monumental hairline ledger) */}
      <section
        id="v2-own"
        className="v2-dark v2-section border-y border-[var(--v2-anchor-line)] bg-[var(--v2-anchor-bg)] py-8 text-[var(--v2-anchor-ink)] lg:py-16"
      >
        <div className="v2-shell">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-14">
            {/* Left 5 cols: Monumental Price Climax & Primary CTA */}
            <motion.div
              initial={reducedMotion ? false : { opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="lg:col-span-5"
            >
              <p className="font-mono text-[12px] font-medium tracking-[0.12em] text-[var(--v2-anchor-accent)] uppercase">
                07 · Ownership
              </p>
              <h2 className="v2-h2 mt-2 max-w-[15ch] text-white">
                {OWN.title}
              </h2>
              <p className="mt-3 max-w-[44ch] text-[15.5px] leading-[1.64] text-[var(--v2-anchor-ink-2)] lg:mt-4">
                {OWN.lede}
              </p>

              <div className="mt-5 border-t border-[var(--v2-anchor-line)] pt-5 lg:mt-8 lg:pt-7">
                <p className="font-mono text-[12px] font-medium tracking-[0.08em] text-[var(--v2-anchor-ink-3)] uppercase">
                  {OWN.price.label}
                </p>
                <p className="v2-tabular mt-2 font-display text-[clamp(3.4rem,5.8vw,5rem)] leading-[0.95] font-bold tracking-[-0.04em] text-white">
                  {OWN.price.figure}
                </p>
                <p className="mt-3 max-w-[42ch] text-[15px] leading-relaxed text-[var(--v2-anchor-ink)] lg:mt-4">
                  {OWN.price.note}
                </p>
                <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[12px] font-medium text-[var(--v2-anchor-accent)] lg:mt-3.5">
                  {OFFER.specs.map((spec, idx) => (
                    <span key={spec} className="inline-flex items-center gap-2 whitespace-nowrap">
                      <span>{spec}</span>
                      {idx < OFFER.specs.length - 1 && (
                        <span aria-hidden="true" className="opacity-50">·</span>
                      )}
                    </span>
                  ))}
                </p>
                <p className="mt-2.5 text-[14px] leading-relaxed text-[var(--v2-anchor-ink-3)]">
                  {OWN.price.terms}
                </p>
              </div>

              <button
                type="button"
                onClick={onJumpFeedback}
                className="group mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-white px-6 py-3 text-[15px] font-semibold text-[#0f2744] whitespace-nowrap shadow-[0_2px_10px_rgba(2,8,18,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#eaf0f6] active:scale-[0.985] sm:w-auto lg:mt-7"
              >
                <span>Ask about a unit</span>
                <ArrowRight
                  className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </button>
            </motion.div>

            {/* Right 7 cols: Pure Unboxed Hairline Spec & Scope Ledgers */}
            <motion.div
              initial={reducedMotion ? false : { opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="lg:col-span-7 lg:border-l lg:border-[var(--v2-anchor-line)] lg:pl-12"
            >
              <div>
                <h3 className="font-mono text-[12px] font-medium tracking-[0.1em] text-[var(--v2-anchor-ink-3)] uppercase">
                  {OWN.includesTitle}
                </h3>
                <ul className="mt-3 divide-y divide-[var(--v2-anchor-line)] border-t border-b border-[var(--v2-anchor-line)] lg:mt-4">
                  {OWN.includes.map((inc, idx) => (
                    <li key={inc.title} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3 py-3 lg:py-4">
                      <span className="font-mono text-[12px] font-semibold text-[var(--v2-anchor-accent)] v2-tabular">
                        0{idx + 1}
                      </span>
                      <div>
                        <p className="text-[16px] font-semibold text-white">{inc.title}</p>
                        <p className="mt-1 text-[15px] leading-[1.6] text-[var(--v2-anchor-ink-2)]">
                          {inc.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2 sm:gap-0 lg:mt-8">
                <div className="sm:pr-7">
                  <p className="font-mono text-[12px] font-semibold tracking-[0.08em] text-[var(--v2-anchor-check)] uppercase">
                    {OWN.fitYesTitle}
                  </p>
                  <ul className="mt-2.5 space-y-2 text-[15px] leading-[1.6] text-[var(--v2-anchor-ink)] lg:mt-3.5 lg:space-y-3">
                    {OWN.fitYes.map((line) => (
                      <li key={line} className="flex gap-2.5">
                        <Check
                          className="mt-1 size-4 shrink-0 text-[var(--v2-anchor-check)]"
                          strokeWidth={2.4}
                          aria-hidden="true"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="border-t border-[var(--v2-anchor-line)] pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-7">
                  <p className="font-mono text-[12px] font-semibold tracking-[0.08em] text-[var(--v2-anchor-ink-3)] uppercase">
                    {OWN.fitNoTitle}
                  </p>
                  <ul className="mt-2.5 space-y-2 text-[15px] leading-[1.6] text-[var(--v2-anchor-ink-2)] lg:mt-3.5 lg:space-y-3">
                    {OWN.fitNo.map((line) => (
                      <li key={line} className="flex gap-2.5">
                        <X
                          className="mt-1 size-4 shrink-0 text-[var(--v2-anchor-ink-3)]"
                          strokeWidth={2.4}
                          aria-hidden="true"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </>
  )
}
