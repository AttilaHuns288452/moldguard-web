import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AlertCircle, ArrowRight, Check, CheckCircle2, HelpCircle, X } from 'lucide-react'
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
  remediate: { color: '#b91c1c', Icon: AlertCircle },
  outside: { color: '#92400e', Icon: HelpCircle },
  fit: { color: '#0f766e', Icon: CheckCircle2 },
} as const

export default function ClosedLoopAndFit({ onSendFitToFeedback, onJumpFeedback }: Props) {
  const [roomType, setRoomType] = useState<RoomType>('bathroom')
  const [roomSize, setRoomSize] = useState<RoomSize>('small')
  const [visibleMold, setVisibleMold] = useState<VisibleMold>('no')

  const evaluated = evaluateRoomFit(roomType, roomSize, visibleMold)
  const meta = VERDICT_META[evaluated.key]
  const verdict = { ...evaluated, ...meta }
  const VerdictIcon = verdict.Icon
  const roomLabel = ROOM_OPTIONS.find((r) => r.id === roomType)?.label ?? 'Room'

  const sendProfile = () => {
    const text = `Room fit check: ${roomLabel} (${roomSize === 'small' ? 'small enclosed' : 'larger / open'}), visible mold: ${visibleMold}. Verdict: ${verdict.title}.\n\nMy question or feedback: `
    onSendFitToFeedback(text)
  }

  return (
    <>
      {/* Band A: Gallery White Honest Comparison + Architectural Room Fit Check */}
      <section
        id="v2-compare"
        className="border-b border-[#111419]/12 bg-white py-16 text-[#111419] lg:py-22"
      >
        <div className="v2-shell">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.48, ease: EASE }}
            className="flex flex-wrap items-end justify-between gap-6"
          >
            <div>
              <p className="font-mono text-[12px] tracking-[0.12em] uppercase text-[#4b5260]">
                05 / Honest comparison &amp; room fit
              </p>
              <h2 className="mt-3 max-w-[560px] text-[clamp(2rem,3.5vw,3rem)] leading-[1.04] font-bold text-[#111419]">
                {COMPARISON.title}
              </h2>
            </div>
            <p className="max-w-[44ch] text-[15px] leading-relaxed text-[#4b5260]">
              {COMPARISON.lede}
            </p>
          </motion.div>

          <p className="mt-8 font-mono text-[12px] text-[#4b5260] md:hidden">
            Swipe horizontally to compare all columns →
          </p>
          <div
            tabIndex={0}
            role="region"
            aria-label="MoldGuard comparison table"
            className="mt-3 overflow-x-auto rounded-[4px] border border-[#111419]/16 bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] md:mt-10"
          >
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#111419]/14 bg-[#f5f4f0]">
                  {COMPARISON.columns.map((col) => (
                    <th
                      key={col}
                      scope="col"
                      className="px-6 py-4 font-mono text-[12px] font-medium tracking-[0.06em] uppercase text-[#4b5260]"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111419]/10">
                {COMPARISON.rows.map((row) => (
                  <tr
                    key={row.option}
                    className={row.ours ? 'bg-[#f5f4f0]/70' : 'bg-white'}
                  >
                    <td className="px-6 py-5 align-top text-[15.5px] font-medium text-[#111419]">
                      {row.option}
                      {row.ours && (
                        <span className="v2-tabular mt-1 block font-mono text-[12px] font-medium text-[#1d4ed8]">
                          {OFFER.price} one-time · no subscription
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-5 align-top text-[14.5px] leading-relaxed text-[#4b5260]">
                      {row.does}
                    </td>
                    <td className="px-6 py-5 align-top text-[14.5px] leading-relaxed text-[#4b5260]">
                      {row.cost}
                    </td>
                    <td className="px-6 py-5 align-top text-[14.5px] leading-relaxed text-[#4b5260]">
                      {row.drawbacks}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Architectural horizontal Room Fit Check */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="mt-8 rounded-[4px] border border-[#111419]/16 bg-[#f5f4f0] p-6 lg:p-7"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#111419]/12 pb-4">
              <h3 className="text-[20px] leading-tight font-bold text-[#111419]">
                Quick room fit check
              </h3>
              <p className="text-[13px] text-[#4b5260]">
                Pick your room details to update the fit check live.
              </p>
            </div>

            <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,0.75fr)] lg:items-center lg:gap-8">
              {/* Left: machined selector rows */}
              <div className="space-y-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <span className="font-mono text-[12px] uppercase tracking-[0.06em] text-[#4b5260] sm:w-[116px] sm:shrink-0">
                    Room type
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {ROOM_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={roomType === opt.id}
                        onClick={() => setRoomType(opt.id)}
                        className={`min-h-[44px] rounded-[4px] border px-3 py-2 text-[13px] font-medium whitespace-nowrap transition-colors ${
                          roomType === opt.id
                            ? 'border-[#111419] bg-[#111419] text-[#f4f3ef]'
                            : 'border-[#111419]/16 bg-white text-[#4b5260] hover:border-[#111419] hover:text-[#111419]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:gap-7">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <span className="font-mono text-[12px] uppercase tracking-[0.06em] text-[#4b5260] sm:w-[116px] sm:shrink-0">
                      Enclosure
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {[
                        { id: 'small' as const, label: 'Small enclosed' },
                        { id: 'large' as const, label: 'Large / open' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={roomSize === opt.id}
                          onClick={() => setRoomSize(opt.id)}
                          className={`min-h-[44px] rounded-[4px] border px-3 py-2 text-[13px] font-medium whitespace-nowrap transition-colors ${
                            roomSize === opt.id
                              ? 'border-[#111419] bg-[#111419] text-[#f4f3ef]'
                              : 'border-[#111419]/16 bg-white text-[#4b5260] hover:border-[#111419] hover:text-[#111419]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <span className="font-mono text-[12px] uppercase tracking-[0.06em] text-[#4b5260] sm:w-[116px] sm:shrink-0 xl:w-auto xl:mr-1">
                      Visible mold
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {[
                        { id: 'no' as const, label: 'No' },
                        { id: 'unsure' as const, label: 'Unsure' },
                        { id: 'yes' as const, label: 'Yes' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={visibleMold === opt.id}
                          onClick={() => setVisibleMold(opt.id)}
                          className={`min-h-[44px] min-w-[48px] rounded-[4px] border px-3 py-2 text-[13px] font-medium whitespace-nowrap transition-colors ${
                            visibleMold === opt.id
                              ? 'border-[#111419] bg-[#111419] text-[#f4f3ef]'
                              : 'border-[#111419]/16 bg-white text-[#4b5260] hover:border-[#111419] hover:text-[#111419]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: instant verdict panel + action */}
              <div className="flex flex-col gap-4 rounded-[4px] border border-[#111419]/14 bg-white p-5">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={verdict.key}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: EASE }}
                    className="flex items-start gap-2.5"
                  >
                    <VerdictIcon
                      className="mt-0.5 size-4.5 shrink-0"
                      style={{ color: verdict.color }}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-[14.5px] font-medium" style={{ color: verdict.color }}>
                        {verdict.title}
                      </p>
                      <p className="mt-1 text-[13px] leading-snug text-[#4b5260]">
                        {verdict.body}
                      </p>
                    </div>
                  </motion.div>
                </AnimatePresence>

                <button
                  type="button"
                  onClick={sendProfile}
                  className="inline-flex min-h-[44px] w-fit items-center gap-2 rounded-[4px] bg-[#1d4ed8] px-4 py-2 text-[13.5px] font-medium text-white whitespace-nowrap transition-colors hover:bg-[#111419]"
                >
                  Send room profile
                  <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Band B: Matte Anodized Obsidian Ownership & Scope Manifesto (OWN) */}
      <section id="v2-own" className="v2-dark bg-[#0b0e13] py-16 text-[#f4f3ef] lg:py-22">
        <div className="v2-shell">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-start lg:gap-16">
            {/* Left column: price + narrative + terms + action */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.48, ease: EASE }}
            >
              <p className="font-mono text-[12px] tracking-[0.12em] uppercase text-[#a6adbb]">
                06 / Ownership &amp; scope
              </p>
              <h2 className="mt-3 max-w-[16ch] text-[clamp(2rem,3.5vw,3rem)] leading-[1.04] font-bold text-[#f4f3ef]">
                {OWN.title}
              </h2>
              <p className="mt-4 max-w-[46ch] text-[15.5px] leading-[1.64] text-[#b4bac6]">
                {OWN.lede}
              </p>

              <div className="mt-8 border-t border-[#f4f3ef]/14 pt-6">
                <p className="font-mono text-[12px] tracking-[0.08em] uppercase text-[#a6adbb]">
                  {OWN.price.label}
                </p>
                <p className="v2-tabular mt-2 font-display text-[clamp(2.9rem,4.8vw,4rem)] leading-none font-bold text-[#f4f3ef]">
                  {OWN.price.figure}
                </p>
                <p className="mt-3 max-w-[44ch] text-[14.5px] leading-relaxed text-[#f4f3ef]">
                  {OWN.price.note}
                </p>
                <p className="mt-2 font-mono text-[12px] text-[#a6adbb]">
                  {OWN.price.terms}
                </p>
              </div>

              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.985 }}
                type="button"
                onClick={onJumpFeedback}
                className="mt-8 inline-flex min-h-[48px] items-center gap-2 rounded-[4px] bg-[#f4f3ef] px-6 py-3 text-[14.5px] font-medium text-[#0b0e13] whitespace-nowrap transition-colors hover:bg-white"
              >
                {OFFER.cta.label}
                <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
              </motion.button>
            </motion.div>

            {/* Right column: What it consists of + Good fit / Not built for */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.48, delay: 0.06, ease: EASE }}
              className="space-y-9"
            >
              <div>
                <h3 className="font-mono text-[12px] tracking-[0.1em] uppercase text-[#a6adbb]">
                  {OWN.includesTitle}
                </h3>
                <ul className="mt-3 divide-y divide-[#f4f3ef]/12 border-t border-b border-[#f4f3ef]/12">
                  {OWN.includes.map((inc) => (
                    <li key={inc.title} className="flex gap-3 py-4">
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-[#34d399]"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-[14.5px] font-medium text-[#f4f3ef]">{inc.title}</p>
                        <p className="mt-0.5 text-[13.5px] leading-relaxed text-[#b4bac6]">
                          {inc.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <p className="font-mono text-[12px] tracking-[0.08em] uppercase text-[#34d399]">
                    {OWN.fitYesTitle}
                  </p>
                  <ul className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed text-[#f4f3ef]">
                    {OWN.fitYes.map((line) => (
                      <li key={line} className="flex gap-2">
                        <Check
                          className="mt-0.5 size-3.5 shrink-0 text-[#34d399]"
                          strokeWidth={2.4}
                          aria-hidden="true"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-mono text-[12px] tracking-[0.08em] uppercase text-[#a6adbb]">
                    {OWN.fitNoTitle}
                  </p>
                  <ul className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed text-[#b4bac6]">
                    {OWN.fitNo.map((line) => (
                      <li key={line} className="flex gap-2">
                        <X
                          className="mt-0.5 size-3.5 shrink-0 text-[#a6adbb]"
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
