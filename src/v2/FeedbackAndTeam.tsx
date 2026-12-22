import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, CheckCircle2, ChevronDown, Mail, Phone, Search, X } from 'lucide-react'
import { CONTACT, CONTACT_PAGE, FAQ, OFFER, TEAM, type TeamMember } from '../content'

type Props = {
  about: string
  onAboutChange: (value: string) => void
}

const EASE = [0.22, 1, 0.36, 1] as const
const ROLES = ['Homeowner', 'Renter', 'Building manager', 'Student / researcher', 'Other']

function Portrait({ member, active }: { member: TeamMember; active: boolean }) {
  const [failed, setFailed] = useState(false)
  if (failed) {
    return (
      <div className="grid aspect-square w-full place-items-center bg-[#eaf2fc] text-[18px] font-medium text-[#15385e]">
        {member.initials}
      </div>
    )
  }
  return (
    <img
      src={member.photo}
      alt={member.name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      loading="lazy"
      className={`aspect-square w-full object-cover object-top transition duration-300 ${
        active
          ? 'grayscale-0 scale-[1.03]'
          : 'grayscale group-hover:grayscale-0 group-hover:scale-[1.03]'
      }`}
    />
  )
}

export default function FeedbackAndTeam({ about, onAboutChange }: Props) {
  const [query, setQuery] = useState('')
  const [showAllFaqs, setShowAllFaqs] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState(ROLES[0])
  const [touched, setTouched] = useState(false)
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [selectedId, setSelectedId] = useState<string>(TEAM[0].id)

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase()
    const indexed = FAQ.items.map((item, idx) => ({ ...item, idx }))
    if (q) {
      return indexed.filter(
        (item) => item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q),
      )
    }
    return showAllFaqs ? indexed : indexed.slice(0, 6)
  }, [query, showAllFaqs])

  const FORM_ACTION =
    (import.meta.env.VITE_GOOGLE_FORM_ACTION as string | undefined) ??
    'https://docs.google.com/forms/d/e/1FAIpQLSf4Vruzlbu0oIySPNBW33dVq05tpY9ytPglLXfUCvEMlsTyEg/formResponse'
  const ENTRY = {
    name: (import.meta.env.VITE_GOOGLE_FORM_ENTRY_NAME as string | undefined) ?? 'entry.273512640',
    email: (import.meta.env.VITE_GOOGLE_FORM_ENTRY_EMAIL as string | undefined) ?? 'emailAddress',
    phone: (import.meta.env.VITE_GOOGLE_FORM_ENTRY_PHONE as string | undefined) ?? 'entry.1363306184',
    role: import.meta.env.VITE_GOOGLE_FORM_ENTRY_ROLE as string | undefined,
    about: (import.meta.env.VITE_GOOGLE_FORM_ENTRY_MESSAGE as string | undefined) ?? 'entry.1184808363',
  }

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const nameErr = !name.trim() ? 'Enter your name.' : ''
  const emailErr = !email.trim()
    ? 'Enter your email.'
    : !emailOk
      ? 'Enter a valid email address.'
      : ''
  const aboutErr = about.trim().length < 6 ? 'Share a short note or question.' : ''
  const valid = !nameErr && !emailErr && !aboutErr

  const mailto =
    `mailto:${CONTACT.email}?subject=${encodeURIComponent(`MoldGuard feedback — ${name || 'website'}`)}` +
    `&body=${encodeURIComponent(`Name: ${name}\nEmail: ${email}\nPhone: ${phone || '—'}\nI am a: ${role}\n\n${about}`)}`

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!valid) {
      document.getElementById(nameErr ? 'v2-name' : emailErr ? 'v2-email' : 'v2-about')?.focus()
      return
    }
    setState('sending')
    try {
      await fetch(FORM_ACTION, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          ...(ENTRY.name ? { [ENTRY.name]: name.trim() } : {}),
          ...(ENTRY.email ? { [ENTRY.email]: email.trim() } : {}),
          ...(ENTRY.phone ? { [ENTRY.phone]: phone.trim() } : {}),
          ...(ENTRY.role ? { [ENTRY.role]: role } : {}),
          ...(ENTRY.about
            ? { [ENTRY.about]: ENTRY.role ? about.trim() : `I am a: ${role}\n\n${about.trim()}` }
            : {}),
          fvv: '1',
          pageHistory: '0',
          fbzx: '0',
        }),
      })
      setState('sent')
    } catch {
      setState('error')
    }
  }

  const activeMember = TEAM.find((m) => m.id === selectedId) ?? TEAM[0]
  const hasHiddenFaqs = !query.trim() && FAQ.items.length > 6

  return (
    <section id="v2-feedback" className="bg-[#f7fbff] py-20 lg:py-28">
      <div className="v2-shell">
        {/* Searchable FAQ */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.48, ease: EASE }}
          className="grid gap-10 border-b border-[#d5e2f0] pb-18 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16 lg:pb-20"
        >
          <div>
            <h2 className="text-[clamp(1.85rem,3vw,2.5rem)] leading-[1.08] font-bold text-[#15385e]">
              Clear answers before you decide.
            </h2>

            <div className="relative mt-6 max-w-[340px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#425a75]"
                strokeWidth={1.9}
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search (e.g. Wi-Fi, tank, price)"
                aria-label="Search frequently asked questions"
                className="min-h-[44px] w-full rounded-[10px] border border-[#d5e2f0] bg-white py-2 pr-11 pl-10 text-[14px] text-[#15385e] placeholder:text-[#536b85] focus:border-[#1d4ed8] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-[8px] text-[#425a75] hover:bg-[#eaf2fc] hover:text-[#15385e]"
                >
                  <X className="size-4" strokeWidth={2} />
                </button>
              )}
            </div>
            <p className="mt-2.5 text-[12.5px] text-[#425a75] v2-tabular">
              {query.trim()
                ? `${filteredFaqs.length} matching ${filteredFaqs.length === 1 ? 'question' : 'questions'}`
                : `Showing ${filteredFaqs.length} of ${FAQ.items.length} questions`}
            </p>
          </div>

          <div>
            <div className="divide-y divide-[#d5e2f0] border-t border-b border-[#d5e2f0]">
              {filteredFaqs.length === 0 ? (
                <p className="py-8 text-[14.5px] text-[#425a75]">
                  No matches for &ldquo;{query}&rdquo;. Ask us directly in the feedback form below.
                </p>
              ) : (
                filteredFaqs.map((item) => {
                  const open = openFaq === item.idx
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setOpenFaq(open ? null : item.idx)}
                        className="flex min-h-[58px] w-full items-center justify-between gap-4 py-4 text-left transition-colors hover:text-[#1d4ed8]"
                      >
                        <span className="text-[15.5px] font-medium text-[#15385e]">{item.q}</span>
                        <ChevronDown
                          className={`size-4 shrink-0 text-[#425a75] transition-transform duration-200 ${
                            open ? 'rotate-180 text-[#1d4ed8]' : ''
                          }`}
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {open && (
                          <motion.div
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.2, ease: EASE }}
                          >
                            <p className="max-w-[64ch] pb-5 text-[14.5px] leading-[1.65] text-[#425a75]">
                              {item.a}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )
                })
              )}
            </div>

            {hasHiddenFaqs && (
              <button
                type="button"
                onClick={() => setShowAllFaqs((v) => !v)}
                className="mt-5 inline-flex min-h-[40px] items-center gap-1.5 text-[13.5px] font-medium text-[#1d4ed8] underline-offset-4 hover:underline"
              >
                {showAllFaqs ? 'Show fewer questions' : `Show all ${FAQ.items.length} questions`}
                <ChevronDown
                  className={`size-4 transition-transform duration-200 ${
                    showAllFaqs ? 'rotate-180' : ''
                  }`}
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
        </motion.div>

        {/* Feedback Form Split */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.48, ease: EASE }}
          className="grid gap-12 pt-18 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:gap-16 lg:pt-20"
        >
          <div>
            <h2 className="text-[clamp(1.9rem,3.4vw,2.75rem)] leading-[1.06] font-bold text-[#15385e]">
              Tell us what you think.
            </h2>
            <p className="mt-3 max-w-[42ch] text-[16px] leading-[1.6] text-[#425a75]">
              {CONTACT_PAGE.lede}
            </p>

            <div className="mt-8 space-y-2.5 border-t border-[#d5e2f0] pt-6 text-[14.5px]">
              <a
                href={`mailto:${CONTACT.email}`}
                className="flex min-h-[40px] w-fit items-center gap-2.5 font-medium text-[#15385e] hover:text-[#1d4ed8]"
              >
                <Mail className="size-4 text-[#1d4ed8]" strokeWidth={1.8} aria-hidden="true" />
                {CONTACT.email}
              </a>
              <a
                href={`tel:${CONTACT.phoneHref}`}
                className="flex min-h-[40px] w-fit items-center gap-2.5 font-medium text-[#15385e] v2-tabular hover:text-[#1d4ed8]"
              >
                <Phone className="size-4 text-[#1d4ed8]" strokeWidth={1.8} aria-hidden="true" />
                {CONTACT.phone}
              </a>
            </div>

            <ol className="mt-8 space-y-4 border-t border-[#d5e2f0] pt-6">
              {CONTACT_PAGE.steps.items.map((step) => (
                <li key={step.n} className="flex items-baseline gap-3">
                  <span className="v2-tabular font-mono text-[12px] font-medium text-[#1d4ed8]">
                    {step.n}
                  </span>
                  <div>
                    <p className="text-[14px] font-medium text-[#15385e]">{step.title}</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-[#425a75]">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-[24px] border border-[#d5e2f0] bg-white p-6 shadow-[0_20px_46px_-32px_rgba(21,56,94,0.28)] lg:p-10">
            <AnimatePresence mode="wait">
              {state === 'sent' ? (
                <motion.div
                  key="sent"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25, ease: EASE }}
                  role="status"
                  aria-live="polite"
                  className="py-10 text-center"
                >
                  <CheckCircle2
                    className="mx-auto size-10 text-[#177069]"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <h3 className="mt-4 text-[22px] text-[#15385e]">
                    Feedback received.
                  </h3>
                  <p className="mx-auto mt-2 max-w-[40ch] text-[15px] leading-relaxed text-[#425a75]">
                    Submitted via Google Forms. No payment was taken on this site.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onAboutChange('')
                      setTouched(false)
                      setState('idle')
                    }}
                    className="mt-6 inline-flex min-h-[44px] items-center rounded-[10px] border border-[#d5e2f0] bg-[#f7fbff] px-5 py-2.5 text-[14px] font-medium text-[#15385e] hover:border-[#15385e]"
                  >
                    Send another note
                  </button>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onSubmit={submit}
                  noValidate
                  className="space-y-5"
                >
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="v2-name"
                        className="block text-[13px] font-medium text-[#15385e]"
                      >
                        Name
                      </label>
                      <input
                        id="v2-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoComplete="name"
                        placeholder="Your name"
                        aria-invalid={touched && Boolean(nameErr)}
                        aria-describedby={touched && nameErr ? 'v2-name-err' : undefined}
                        className="mt-1.5 min-h-[46px] w-full rounded-[10px] border border-[#d5e2f0] bg-[#f7fbff] px-3.5 text-[14.5px] text-[#15385e] placeholder:text-[#536b85] focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
                      />
                      {touched && nameErr && (
                        <p id="v2-name-err" className="mt-1 text-[12.5px] font-medium text-[#bf2d2a]">{nameErr}</p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="v2-email"
                        className="block text-[13px] font-medium text-[#15385e]"
                      >
                        Email
                      </label>
                      <input
                        id="v2-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        placeholder="you@example.com"
                        aria-invalid={touched && Boolean(emailErr)}
                        aria-describedby={touched && emailErr ? 'v2-email-err' : undefined}
                        className="mt-1.5 min-h-[46px] w-full rounded-[10px] border border-[#d5e2f0] bg-[#f7fbff] px-3.5 text-[14.5px] text-[#15385e] placeholder:text-[#536b85] focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
                      />
                      {touched && emailErr && (
                        <p id="v2-email-err" className="mt-1 text-[12.5px] font-medium text-[#bf2d2a]">{emailErr}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="v2-phone"
                        className="block text-[13px] font-medium text-[#15385e]"
                      >
                        Phone <span className="font-normal text-[#425a75]">(optional)</span>
                      </label>
                      <input
                        id="v2-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        autoComplete="tel"
                        placeholder="0992 543 0608"
                        className="mt-1.5 min-h-[46px] w-full rounded-[10px] border border-[#d5e2f0] bg-[#f7fbff] px-3.5 text-[14.5px] text-[#15385e] placeholder:text-[#536b85] focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="v2-role"
                        className="block text-[13px] font-medium text-[#15385e]"
                      >
                        I am a
                      </label>
                      <div className="relative mt-1.5">
                        <select
                          id="v2-role"
                          value={role}
                          onChange={(e) => setRole(e.target.value)}
                          className="min-h-[46px] w-full appearance-none rounded-[10px] border border-[#d5e2f0] bg-[#f7fbff] pr-10 pl-3.5 text-[14.5px] text-[#15385e] focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-[#425a75]"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between gap-3">
                      <label
                        htmlFor="v2-about"
                        className="block text-[13px] font-medium text-[#15385e]"
                      >
                        Message or room question
                      </label>
                      {about.startsWith('Room fit check:') && (
                        <button
                          type="button"
                          onClick={() => onAboutChange('')}
                          className="text-[12px] font-medium text-[#1d4ed8] underline-offset-2 hover:underline"
                        >
                          Clear prefilled note
                        </button>
                      )}
                    </div>
                    <textarea
                      id="v2-about"
                      rows={4}
                      value={about}
                      onChange={(e) => onAboutChange(e.target.value)}
                      placeholder="Share thoughts on the hardware, companion app, setup, or your room..."
                      aria-invalid={touched && Boolean(aboutErr)}
                      aria-describedby={touched && aboutErr ? 'v2-about-err' : undefined}
                      className="mt-1.5 w-full rounded-[10px] border border-[#d5e2f0] bg-[#f7fbff] px-3.5 py-3 text-[14.5px] leading-relaxed text-[#15385e] placeholder:text-[#536b85] focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
                    />
                    {touched && aboutErr && (
                      <p id="v2-about-err" className="mt-1 text-[12.5px] font-medium text-[#bf2d2a]">{aboutErr}</p>
                    )}
                  </div>

                  {state === 'error' && (
                    <p role="alert" className="text-[13.5px] text-[#bf2d2a]">
                      Could not reach Google Forms.{' '}
                      <a href={mailto} className="font-medium underline">
                        Email us directly instead
                      </a>
                      .
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                    <p className="text-[12.5px] text-[#425a75]">
                      Fixed at {OFFER.price} · No payment taken here
                    </p>
                    <motion.button
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.985 }}
                      type="submit"
                      disabled={state === 'sending'}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-[10px] bg-[#1d4ed8] px-6 py-3 text-[14.5px] font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#15385e] disabled:opacity-60"
                    >
                      {state === 'sending' ? 'Sending...' : 'Send feedback'}
                      <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
                    </motion.button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Monochrome-to-Color Team Strip */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.48, ease: EASE }}
          className="mt-20 border-t border-[#d5e2f0] pt-14 lg:mt-24 lg:pt-16"
        >
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h3 className="text-[26px] text-[#15385e]">
              {CONTACT_PAGE.teamTitle}
            </h3>
            <div className="min-h-[64px] max-w-[480px] text-left lg:text-right">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeMember.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: EASE }}
                >
                  <p className="text-[15px] font-medium text-[#15385e]">
                    {activeMember.name}
                    <span className="mx-2 font-normal text-[#8ca3be]" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-normal text-[#425a75]">{activeMember.role}</span>
                  </p>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-[#425a75]">
                    {activeMember.bio}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div
            className="mt-8 grid grid-cols-4 gap-3 sm:grid-cols-8"
            onKeyDown={(e) => {
              const idx = TEAM.findIndex((m) => m.id === activeMember.id)
              if (e.key === 'ArrowRight') {
                e.preventDefault()
                setSelectedId(TEAM[(idx + 1) % TEAM.length].id)
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault()
                setSelectedId(TEAM[(idx - 1 + TEAM.length) % TEAM.length].id)
              }
            }}
          >
            {TEAM.map((member) => {
              const active = member.id === activeMember.id
              return (
                <button
                  key={member.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedId(member.id)}
                  className="group relative rounded-[12px] pb-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] focus-visible:ring-offset-2"
                >
                  <div
                    className={`overflow-hidden rounded-[12px] transition-opacity ${
                      active ? 'opacity-100' : 'opacity-85 group-hover:opacity-100'
                    }`}
                  >
                    <Portrait member={member} active={active} />
                  </div>
                  <p
                    className={`mt-2 truncate text-[12.5px] ${
                      active ? 'font-medium text-[#15385e]' : 'text-[#425a75]'
                    }`}
                  >
                    {member.firstName}
                  </p>
                  {active && (
                    <motion.span
                      layoutId="v2-team-underline"
                      transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                      className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#1d4ed8]"
                    />
                  )}
                </button>
              )
            })}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
