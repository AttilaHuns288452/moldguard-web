import { useState } from 'react'
import { motion } from 'motion/react'
import { AlertCircle, ArrowRight, Check, CheckCircle2, ChevronDown, HelpCircle, X } from 'lucide-react'
import { COMPARISON, OFFER, OWN } from '../content'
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
    const text = `Room fit check: ${roomLabel} (${roomSize === 'small' ? 'small enclosed' : 'larger / open'}), visible mold: ${visibleMold}. Verdict: ${verdict.title}.\n\nMy question or feedback: `
    onSendFitToFeedback(text)
  }

  return (
    <>
      <section
        id="v2-compare"
        className="v2-section bg-[var(--v2-bg)] text-[var(--v2-ink)] transition-colors duration-200"
      >
        <div className="v2-shell">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="flex flex-wrap items-end justify-between gap-6"
          >
            <h2 className="v2-h2 max-w-[540px] text-[var(--v2-ink)]">
              {COMPARISON.title}
            </h2>
            <p className="max-w-[44ch] text-[15px] leading-relaxed text-[var(--v2-ink-2)]">
              {COMPARISON.lede}
            </p>
          </motion.div>

          {/* Mobile comparison: MoldGuard always expanded, 3 alternatives compact accordions */}
          <div role="group" className="mt-7 space-y-2.5 md:hidden" aria-label="MoldGuard comparison cards">
            {COMPARISON.rows.map((row) => {
              const isOpen = row.ours || openAlt === row.option
              return (
                <article
                  key={row.option}
                  className={`rounded-[16px] border ${
                    row.ours
                      ? 'border-[var(--v2-accent)]/50 bg-[var(--v2-accent-soft)] p-5'
                      : 'border-[var(--v2-line)] bg-[var(--v2-card)]'
                  }`}
                >
                  {row.ours ? (
                    <>
                      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--v2-line)] pb-3">
                        <h3 className="text-[16px] font-bold text-[var(--v2-ink)]">{row.option}</h3>
                        <span className="v2-tabular text-[13px] font-semibold text-[var(--v2-accent)]">
                          {OFFER.price} once
                        </span>
                      </div>
                      <dl className="mt-3 space-y-3 text-[14px]">
                        <div>
                          <dt className="text-[13px] font-medium text-[var(--v2-ink-3)]">{COMPARISON.columns[1]}</dt>
                          <dd className="mt-0.5 leading-relaxed text-[var(--v2-ink-2)]">{row.does}</dd>
                        </div>
                        <div>
                          <dt className="text-[13px] font-medium text-[var(--v2-ink-3)]">{COMPARISON.columns[2]}</dt>
                          <dd className="mt-0.5 leading-relaxed text-[var(--v2-ink-2)]">{row.cost}</dd>
                        </div>
                        <div>
                          <dt className="text-[13px] font-medium text-[var(--v2-ink-3)]">{COMPARISON.columns[3]}</dt>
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
                          className="flex min-h-[54px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
                        >
                          <span className="min-w-0">
                            <span className="block text-[15px] font-semibold text-[var(--v2-ink)]">
                              {row.option}
                            </span>
                            <span className="block truncate text-[13px] text-[var(--v2-ink-3)]">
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
                        <dl className="space-y-3 border-t border-[var(--v2-line)] px-4 pt-3 pb-4 text-[14px]">
                          <div>
                            <dt className="text-[13px] font-medium text-[var(--v2-ink-3)]">{COMPARISON.columns[1]}</dt>
                            <dd className="mt-0.5 leading-relaxed text-[var(--v2-ink-2)]">{row.does}</dd>
                          </div>
                          <div>
                            <dt className="text-[13px] font-medium text-[var(--v2-ink-3)]">{COMPARISON.columns[2]}</dt>
                            <dd className="mt-0.5 leading-relaxed text-[var(--v2-ink-2)]">{row.cost}</dd>
                          </div>
                          <div>
                            <dt className="text-[13px] font-medium text-[var(--v2-ink-3)]">{COMPARISON.columns[3]}</dt>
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

          {/* Desktop comparison table */}
          <div
            tabIndex={0}
            role="region"
            aria-label="MoldGuard comparison table"
            className="v2-surface-card mt-10 hidden overflow-x-auto rounded-[16px] focus-visible:outline-2 focus-visible:outline-[var(--v2-accent)] focus-visible:outline-offset-2 md:block"
          >
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--v2-line)] bg-[var(--v2-surface)]">
                  {COMPARISON.columns.map((col, i) => (
                    <th
                      key={col}
                      scope="col"
                      className={`px-6 py-4 text-[13px] font-medium text-[var(--v2-ink-2)] ${
                        i === 0 ? 'min-w-[220px]' : ''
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
                    className={row.ours ? 'bg-[var(--v2-accent-soft)]' : 'bg-[var(--v2-card)]'}
                  >
                    <th
                      scope="row"
                      className="px-6 py-5 align-top text-[15.5px] font-medium text-[var(--v2-ink)]"
                    >
                      {row.option}
                      {row.ours && (
                        <span className="v2-tabular mt-1 block text-[13px] font-medium text-[var(--v2-accent)]">
                          {OFFER.price} one-time · no subscription
                        </span>
                      )}
                    </th>
                    <td className="px-6 py-5 align-top text-[14.5px] leading-relaxed text-[var(--v2-ink-2)]">
                      {row.does}
                    </td>
                    <td className="px-6 py-5 align-top text-[14.5px] leading-relaxed text-[var(--v2-ink-2)]">
                      {row.cost}
                    </td>
                    <td className="px-6 py-5 align-top text-[14.5px] leading-relaxed text-[var(--v2-ink-2)]">
                      {row.drawbacks}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Room Fit Check */}
          <motion.div
            id="v2-fit-check"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="v2-surface-card mt-10 scroll-mt-[84px] overflow-hidden rounded-[20px]"
          >
            <div className="grid divide-y divide-[var(--v2-line)] lg:grid-cols-[minmax(0,1.42fr)_minmax(0,0.78fr)] lg:divide-x lg:divide-y-0">
              <div className="bg-[var(--v2-card)] p-6 lg:p-8">
                <div className="pb-5">
                  <h3 className="text-[20px] leading-tight font-bold text-[var(--v2-ink)]">
                    Room fit check
                  </h3>
                  <p className="mt-1 text-[13.5px] text-[var(--v2-ink-2)]">
                    Select your room details to see if a single pod fits.
                  </p>
                </div>

                <div className="space-y-4 border-t border-[var(--v2-line)] pt-5">
                  <fieldset className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <legend className="mb-1 text-[13px] font-medium text-[var(--v2-ink-2)] sm:mb-0 sm:w-[116px] sm:shrink-0">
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
                            onClick={() => setRoomType(opt.id)}
                            className={`relative min-h-[44px] rounded-[10px] border px-3.5 py-2 text-[13.5px] font-medium whitespace-nowrap transition-colors ${
                              active
                                ? 'border-[var(--v2-inv-bg)] text-[var(--v2-inv-ink)]'
                                : 'border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink-2)] hover:border-[var(--v2-ink)] hover:text-[var(--v2-ink)]'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="v2-fit-room"
                                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                                className="absolute inset-0 rounded-[9px] bg-[var(--v2-inv-bg)]"
                              />
                            )}
                            <span className="relative z-10">{opt.label}</span>
                          </button>
                        )
                      })}
                    </div>
                  </fieldset>

                  <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:gap-7">
                    <fieldset className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <legend className="mb-1 text-[13px] font-medium text-[var(--v2-ink-2)] sm:mb-0 sm:w-[116px] sm:shrink-0">
                        Enclosure
                      </legend>
                      <div className="flex flex-wrap items-center gap-2">
                        {[
                          { id: 'small' as const, label: 'Small enclosed' },
                          { id: 'large' as const, label: 'Large / open' },
                        ].map((opt) => {
                          const active = roomSize === opt.id
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setRoomSize(opt.id)}
                              className={`relative min-h-[44px] rounded-[10px] border px-3.5 py-2 text-[13.5px] font-medium whitespace-nowrap transition-colors ${
                                active
                                  ? 'border-[var(--v2-inv-bg)] text-[var(--v2-inv-ink)]'
                                  : 'border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink-2)] hover:border-[var(--v2-ink)] hover:text-[var(--v2-ink)]'
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="v2-fit-size"
                                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                                  className="absolute inset-0 rounded-[9px] bg-[var(--v2-inv-bg)]"
                                />
                              )}
                              <span className="relative z-10">{opt.label}</span>
                            </button>
                          )
                        })}
                      </div>
                    </fieldset>

                    <fieldset className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <legend className="mb-1 text-[13px] font-medium text-[var(--v2-ink-2)] sm:mb-0 sm:w-[116px] sm:shrink-0 xl:mr-2 xl:w-auto">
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
                              className={`relative min-h-[44px] min-w-[48px] rounded-[10px] border px-3.5 py-2 text-[13.5px] font-medium whitespace-nowrap transition-colors ${
                                active
                                  ? 'border-[var(--v2-inv-bg)] text-[var(--v2-inv-ink)]'
                                  : 'border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink-2)] hover:border-[var(--v2-ink)] hover:text-[var(--v2-ink)]'
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="v2-fit-mold"
                                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                                  className="absolute inset-0 rounded-[9px] bg-[var(--v2-inv-bg)]"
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

              <div className="flex flex-col justify-between gap-6 bg-[var(--v2-surface)] p-6 lg:p-8">
                <div>
                  <p className="text-[13px] font-medium text-[var(--v2-ink-3)]">Room fit verdict</p>
                  <div
                    role="status"
                    aria-live="polite"
                    aria-atomic="true"
                    className="mt-3 flex items-start gap-2.5"
                  >
                    <VerdictIcon
                      className="mt-0.5 size-5 shrink-0"
                      style={{ color: verdict.color }}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-[15.5px] leading-snug font-semibold" style={{ color: verdict.color }}>
                        {verdict.title}
                      </p>
                      {dualDisqualifier ? (
                        <ul className="mt-2 space-y-1.5 text-[13.5px] leading-relaxed text-[var(--v2-ink-2)]">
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
                        <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--v2-ink-2)]">
                          {verdict.body}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.975 }}
                  onClick={sendProfile}
                  className="group inline-flex min-h-[44px] w-fit items-center gap-2 rounded-[10px] bg-[var(--v2-accent-btn)] px-5 py-2.5 text-[13.5px] font-medium text-white whitespace-nowrap transition-colors hover:bg-[var(--v2-accent-btn-hover)]"
                >
                  Send room profile
                  <ArrowRight
                    className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </motion.button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Deep Navy Ownership & Scope Band */}
      <section
        id="v2-own"
        className="v2-dark v2-section border-y border-[var(--v2-anchor-line)] bg-[var(--v2-anchor-bg)] text-[var(--v2-anchor-ink)]"
      >
        <div className="v2-shell">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-start lg:gap-16">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45, ease: EASE }}
            >
              <h2 className="v2-h2 max-w-[16ch] text-white">
                {OWN.title}
              </h2>
              <p className="mt-4 max-w-[46ch] text-[15.5px] leading-[1.64] text-[var(--v2-anchor-ink-2)]">
                {OWN.lede}
              </p>

              <div className="mt-8 border-t border-[var(--v2-anchor-line)] pt-6">
                <p className="text-[13px] font-medium text-[var(--v2-anchor-ink-3)]">
                  {OWN.price.label}
                </p>
                <p className="v2-tabular mt-2 font-display text-[clamp(2.8rem,4.6vw,3.9rem)] leading-none font-bold text-white">
                  {OWN.price.figure}
                </p>
                <p className="mt-3 max-w-[44ch] text-[14.5px] leading-relaxed text-[var(--v2-anchor-ink)]">
                  {OWN.price.note}
                </p>
                <p className="mt-2 text-[13px] text-[var(--v2-anchor-ink-3)]">
                  {OWN.price.terms}
                </p>
              </div>

              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.985 }}
                type="button"
                onClick={onJumpFeedback}
                className="mt-8 inline-flex min-h-[48px] items-center gap-2 rounded-[10px] bg-white px-6 py-3 text-[14.5px] font-medium text-[#123052] whitespace-nowrap transition-colors hover:bg-[#eaf2fc]"
              >
                {OFFER.cta.label}
                <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
              </motion.button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45, delay: 0.06, ease: EASE }}
              className="space-y-7"
            >
              <div>
                <h3 className="text-[14px] font-medium text-[var(--v2-anchor-ink-3)]">
                  {OWN.includesTitle}
                </h3>
                <ul className="mt-3 divide-y divide-[var(--v2-anchor-line)] border-t border-b border-[var(--v2-anchor-line)]">
                  {OWN.includes.map((inc) => (
                    <li key={inc.title} className="flex gap-3 py-4">
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-[var(--v2-anchor-check)]"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-[14.5px] font-medium text-white">{inc.title}</p>
                        <p className="mt-0.5 text-[13.5px] leading-relaxed text-[var(--v2-anchor-ink-2)]">
                          {inc.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <p className="text-[13.5px] font-medium text-[var(--v2-anchor-check)]">
                    {OWN.fitYesTitle}
                  </p>
                  <ul className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed text-[var(--v2-anchor-ink)]">
                    {OWN.fitYes.map((line) => (
                      <li key={line} className="flex gap-2">
                        <Check
                          className="mt-0.5 size-3.5 shrink-0 text-[var(--v2-anchor-check)]"
                          strokeWidth={2.4}
                          aria-hidden="true"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-[13.5px] font-medium text-[var(--v2-anchor-ink-3)]">
                    {OWN.fitNoTitle}
                  </p>
                  <ul className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed text-[var(--v2-anchor-ink-2)]">
                    {OWN.fitNo.map((line) => (
                      <li key={line} className="flex gap-2">
                        <X
                          className="mt-0.5 size-3.5 shrink-0 text-[var(--v2-anchor-ink-3)]"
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
