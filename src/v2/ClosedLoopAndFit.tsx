import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AlertCircle, ArrowRight, Check, CheckCircle2, HelpCircle, X } from 'lucide-react'
import { COMPARISON, OFFER, OWN } from '../content'

type RoomType = 'bathroom' | 'closet' | 'bedroom' | 'basement' | 'open-plan'
type RoomSize = 'small' | 'large'
type VisibleMold = 'no' | 'unsure' | 'yes'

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

export default function ClosedLoopAndFit({ onSendFitToFeedback, onJumpFeedback }: Props) {
  const [roomType, setRoomType] = useState<RoomType>('bathroom')
  const [roomSize, setRoomSize] = useState<RoomSize>('small')
  const [visibleMold, setVisibleMold] = useState<VisibleMold>('no')

  const getVerdict = () => {
    if (visibleMold === 'yes') {
      return {
        key: 'remediate',
        color: '#bf2d2a',
        Icon: AlertCircle,
        title: 'Remediate existing mold first',
        body: 'MoldGuard monitors conditions and dries enclosed air; it is not a diagnostic tool or mold removal service.',
      }
    }
    if (roomType === 'open-plan' || roomSize === 'large') {
      return {
        key: 'outside',
        color: '#9c6200',
        Icon: HelpCircle,
        title: 'Outside single-unit coverage',
        body: 'One MoldGuard covers one small enclosed room. Larger or open-plan spaces need higher-capacity equipment.',
      }
    }
    return {
      key: 'fit',
      color: '#177069',
      Icon: CheckCircle2,
      title: 'Strong fit for one MoldGuard',
      body: 'Small enclosed rooms where damp lingers are exactly what MoldGuard watches and dries automatically.',
    }
  }

  const verdict = getVerdict()
  const VerdictIcon = verdict.Icon
  const roomLabel = ROOM_OPTIONS.find((r) => r.id === roomType)?.label ?? 'Room'

  const sendProfile = () => {
    const text = `Room fit check: ${roomLabel} (${roomSize === 'small' ? 'small enclosed' : 'larger / open'}), visible mold: ${visibleMold}. Verdict: ${verdict.title}.\n\nMy question or feedback: `
    onSendFitToFeedback(text)
  }

  return (
    <>
      {/* Band A: Honest Comparison + Compact Horizontal Room Fit Check (ZERO wasted whitespace) */}
      <section id="v2-compare" className="border-b border-[#d5e2f0] bg-[#eaf2fc] py-20 lg:py-24">
        <div className="v2-shell">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.48, ease: EASE }}
            className="flex flex-wrap items-end justify-between gap-6"
          >
            <h2 className="max-w-[560px] text-[clamp(1.9rem,3.4vw,2.85rem)] leading-[1.06] font-bold text-[#15385e]">
              {COMPARISON.title}
            </h2>
            <p className="max-w-[44ch] text-[15px] leading-relaxed text-[#425a75]">
              {COMPARISON.lede}
            </p>
          </motion.div>

          <p className="mt-8 text-[12.5px] font-medium text-[#425a75] md:hidden">
            Swipe horizontally to compare all columns →
          </p>
          <div className="mt-3 overflow-x-auto rounded-[20px] border border-[#d5e2f0] bg-white shadow-[0_18px_40px_-30px_rgba(21,56,94,0.24)] md:mt-9">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#e3ecf7] bg-[#f7fbff]">
                  {COMPARISON.columns.map((col) => (
                    <th
                      key={col}
                      scope="col"
                      className="px-6 py-4 text-[12.5px] font-medium text-[#364e68]"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaf2fc]">
                {COMPARISON.rows.map((row) => (
                  <tr key={row.option} className={row.ours ? 'bg-[#1d4ed8]/[0.045]' : 'bg-white'}>
                    <td className="px-6 py-5 align-top text-[15.5px] font-medium text-[#15385e]">
                      {row.option}
                      {row.ours && (
                        <span className="mt-1 block text-[12.5px] font-medium text-[#1d4ed8] v2-tabular">
                          {OFFER.price} one-time · no subscription
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-5 align-top text-[14.5px] leading-relaxed text-[#425a75]">
                      {row.does}
                    </td>
                    <td className="px-6 py-5 align-top text-[14.5px] leading-relaxed text-[#425a75]">
                      {row.cost}
                    </td>
                    <td className="px-6 py-5 align-top text-[14.5px] leading-relaxed text-[#425a75]">
                      {row.drawbacks}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Compact horizontal Room Fit Check — tight natural height, zero empty void */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="mt-8 rounded-[20px] border border-[#d5e2f0] bg-white p-6 shadow-[0_16px_38px_-30px_rgba(21,56,94,0.22)] lg:p-7"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#e3ecf7] pb-4">
              <h3 className="text-[20px] leading-tight text-[#15385e]">
                Quick room fit check
              </h3>
              <p className="text-[13px] text-[#425a75]">
                Three taps to see whether one MoldGuard fits your space.
              </p>
            </div>

            <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-center lg:gap-10">
              {/* Left: compact responsive controls */}
              <div className="space-y-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <span className="text-[13px] font-medium text-[#15385e] sm:w-[116px] sm:shrink-0">
                    Room type
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {ROOM_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={roomType === opt.id}
                        onClick={() => setRoomType(opt.id)}
                        className={`min-h-[38px] rounded-[8px] border px-3 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                          roomType === opt.id
                            ? 'border-[#15385e] bg-[#15385e] text-white'
                            : 'border-[#d5e2f0] bg-[#f7fbff] text-[#425a75] hover:border-[#b5cae2] hover:text-[#15385e]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:gap-8">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <span className="text-[13px] font-medium text-[#15385e] sm:w-[116px] sm:shrink-0">
                      Enclosure size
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
                          className={`min-h-[38px] rounded-[8px] border px-3 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                            roomSize === opt.id
                              ? 'border-[#15385e] bg-[#15385e] text-white'
                              : 'border-[#d5e2f0] bg-[#f7fbff] text-[#425a75] hover:border-[#b5cae2] hover:text-[#15385e]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <span className="text-[13px] font-medium text-[#15385e] sm:w-[116px] sm:shrink-0 xl:w-auto xl:mr-1">
                      Visible mold?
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
                          className={`min-h-[38px] rounded-[8px] border px-3 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                            visibleMold === opt.id
                              ? 'border-[#15385e] bg-[#15385e] text-white'
                              : 'border-[#d5e2f0] bg-[#f7fbff] text-[#425a75] hover:border-[#b5cae2] hover:text-[#15385e]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: instant verdict on soft tinted surface + compact CTA */}
              <div className="flex flex-col gap-3.5 rounded-[14px] p-4 transition-colors duration-200 lg:p-5" style={{ backgroundColor: `${verdict.color}10` }}>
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
                      <p className="mt-0.5 text-[13px] leading-snug text-[#364e68]">
                        {verdict.body}
                      </p>
                    </div>
                  </motion.div>
                </AnimatePresence>

                <button
                  type="button"
                  onClick={sendProfile}
                  className="inline-flex min-h-[42px] w-fit items-center gap-2 rounded-[9px] bg-[#1d4ed8] px-4 py-2 text-[13.5px] font-medium text-white whitespace-nowrap transition-colors hover:bg-[#15385e]"
                >
                  Send room profile
                  <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Band B: Full-Width Balanced Deep Navy Ownership & Scope Band (OWN) */}
      <section id="v2-own" className="v2-dark bg-[#15385e] py-20 text-[#eaf2fc] lg:py-24">
        <div className="v2-shell">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-start lg:gap-16">
            {/* Left column: price + narrative + terms + action */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.48, ease: EASE }}
            >
              <h2 className="max-w-[16ch] text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.05] font-bold text-white">
                {OWN.title}
              </h2>
              <p className="mt-4 max-w-[46ch] text-[15.5px] leading-[1.62] text-[#c3d3e7]">
                {OWN.lede}
              </p>

              <div className="mt-8 border-t border-[#eaf2fc]/16 pt-6">
                <p className="text-[12.5px] font-medium text-[#93c5fd]">{OWN.price.label}</p>
                <p className="mt-1 v2-tabular font-display text-[clamp(2.8rem,4.6vw,3.8rem)] leading-none font-bold text-white">
                  {OWN.price.figure}
                </p>
                <p className="mt-2.5 max-w-[44ch] text-[14.5px] leading-relaxed text-[#eaf2fc]">
                  {OWN.price.note}
                </p>
                <p className="mt-2 text-[12.5px] text-[#a8bcd4]">
                  {OWN.price.terms} · {OWN.price.source}
                </p>
              </div>

              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.985 }}
                type="button"
                onClick={onJumpFeedback}
                className="mt-7 inline-flex min-h-[48px] items-center gap-2 rounded-[10px] bg-white px-6 py-3 text-[14.5px] font-medium text-[#15385e] whitespace-nowrap transition-colors hover:bg-[#eaf2fc]"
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
              className="space-y-8"
            >
              <div>
                <h3 className="text-[16px] font-medium text-white">{OWN.includesTitle}</h3>
                <ul className="mt-3 divide-y divide-[#eaf2fc]/14 border-t border-b border-[#eaf2fc]/14">
                  {OWN.includes.map((inc) => (
                    <li key={inc.title} className="flex gap-3 py-3.5">
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-[#8ee3dc]"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-[14.5px] font-medium text-white">{inc.title}</p>
                        <p className="mt-0.5 text-[13px] leading-relaxed text-[#c3d3e7]">
                          {inc.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <p className="text-[13px] font-medium text-[#8ee3dc]">{OWN.fitYesTitle}</p>
                  <ul className="mt-2.5 space-y-2 text-[13px] leading-relaxed text-[#eaf2fc]">
                    {OWN.fitYes.map((line) => (
                      <li key={line} className="flex gap-2">
                        <Check
                          className="mt-0.5 size-3.5 shrink-0 text-[#8ee3dc]"
                          strokeWidth={2.4}
                          aria-hidden="true"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-[13px] font-medium text-[#a8bcd4]">{OWN.fitNoTitle}</p>
                  <ul className="mt-2.5 space-y-2 text-[13px] leading-relaxed text-[#c3d3e7]">
                    {OWN.fitNo.map((line) => (
                      <li key={line} className="flex gap-2">
                        <X
                          className="mt-0.5 size-3.5 shrink-0 text-[#a8bcd4]"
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
