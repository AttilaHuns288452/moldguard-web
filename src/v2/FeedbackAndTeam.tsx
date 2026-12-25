import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronDown, Mail, Phone, Search, X } from 'lucide-react'
import { CONTACT, CONTACT_PAGE, FAQ, TEAM, type TeamMember } from '../content'

type Props = {
  about: string
  onAboutChange: (value: string) => void
}

const EASE = [0.22, 1, 0.36, 1] as const
const ROLES = ['Select one (optional)', 'Homeowner', 'Renter', 'Building manager', 'Student / researcher', 'Other']

const FAQ_CHIPS = ['Price', 'Room', 'Wi-Fi', 'Tank', 'App'] as const

const QUICK_TOPICS: { label: string; starter: string }[] = [
  {
    label: 'Ask about my room fit',
    starter: 'I would like to check whether MoldGuard fits my room (type and approximate size): ',
  },
  {
    label: 'Pricing & availability',
    starter: 'I have a question about MoldGuard at ₱9,994 and expected availability.',
  },
  {
    label: 'Hardware / app feedback',
    starter: 'Feedback on the MoldGuard hardware prototype and companion app: ',
  },
]

const TEAM_SHORT_ROLE: Record<string, string> = {
  'louie-banting': 'PM / Firmware',
  'jeremy-cabuntas': 'QA / Research',
  'maron-fajardo': 'Backend Lead',
  'akira-fernandez': 'Full Stack',
  'bernadette-lalata': 'UI/UX & HW',
  'michael-litang': 'IoT Lead',
  'jessica-palma': 'UI/UX & FE',
  'attila-sabiniano': 'Frontend Lead',
}

function Portrait({
  member,
  active,
  size = 'thumb',
}: {
  member: TeamMember
  active: boolean
  size?: 'thumb' | 'spotlight'
}) {
  const [failed, setFailed] = useState(false)
  if (failed) {
    return (
      <div
        className={`grid aspect-[4/5] w-full place-items-center bg-[var(--v2-surface-strong)] font-semibold text-[var(--v2-ink)] ${
          size === 'spotlight' ? 'text-[28px]' : 'text-[18px]'
        }`}
      >
        {member.initials}
      </div>
    )
  }
  return (
    <div className="v2-portrait-frame aspect-[4/5] w-full">
      <img
        src={member.photo}
        alt={member.name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        loading="lazy"
        className={`h-full w-full object-cover object-top transition duration-300 ${
          size === 'spotlight'
            ? 'grayscale-0'
            : active
              ? 'scale-[1.03] grayscale-0'
              : 'grayscale-[32%] group-hover:scale-[1.03] group-hover:grayscale-0'
        }`}
      />
    </div>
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
  const [copied, setCopied] = useState(false)
  const [selectedId, setSelectedId] = useState<string>(TEAM[0].id)
  const memberBtnRefs = useRef<(HTMLButtonElement | null)[]>([])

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

  const hasRole = role !== ROLES[0]
  const mailto =
    `mailto:${CONTACT.email}?subject=${encodeURIComponent(`MoldGuard feedback: ${name || 'website'}`)}` +
    `&body=${encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\nPhone: ${phone || 'N/A'}${hasRole ? `\nI am a: ${role}` : ''}\n\n${about}`,
    )}`

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(about)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard API unavailable
    }
  }

  const applyStarter = (starter: string) => {
    onAboutChange(starter)
    window.requestAnimationFrame(() => {
      const box = document.getElementById('v2-about') as HTMLTextAreaElement | null
      if (!box) return
      box.focus()
      box.setSelectionRange(starter.length, starter.length)
    })
  }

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
          ...(ENTRY.role && hasRole ? { [ENTRY.role]: role } : {}),
          ...(ENTRY.about
            ? {
                [ENTRY.about]:
                  ENTRY.role || !hasRole ? about.trim() : `I am a: ${role}\n\n${about.trim()}`,
              }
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

  const activeMemberIdx = Math.max(0, TEAM.findIndex((m) => m.id === selectedId))
  const activeMember = TEAM[activeMemberIdx] ?? TEAM[0]
  const stepMember = (dir: 1 | -1, moveFocus = false) => {
    const next = (activeMemberIdx + dir + TEAM.length) % TEAM.length
    setSelectedId(TEAM[next].id)
    if (moveFocus) memberBtnRefs.current[next]?.focus()
  }
  const onTeamKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      stepMember(1, true)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      stepMember(-1, true)
    } else if (e.key === 'Home') {
      e.preventDefault()
      setSelectedId(TEAM[0].id)
      memberBtnRefs.current[0]?.focus()
    } else if (e.key === 'End') {
      e.preventDefault()
      setSelectedId(TEAM[TEAM.length - 1].id)
      memberBtnRefs.current[TEAM.length - 1]?.focus()
    }
  }
  const hasHiddenFaqs = !query.trim() && FAQ.items.length > 6

  return (
    <section
      id="v2-feedback"
      className="bg-[var(--v2-bg-hero)] py-14 text-[var(--v2-ink)] transition-colors duration-200 lg:py-20"
    >
      <div className="v2-shell">
        {/* Searchable FAQ (zero eyebrow kicker) */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.48, ease: EASE }}
          className="grid gap-10 border-b border-[var(--v2-line)] pb-14 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16 lg:pb-16"
        >
          <div>
            <h2 className="text-[clamp(2rem,3.4vw,2.85rem)] leading-[1.04] font-bold tracking-[-0.032em] text-[var(--v2-ink)]">
              Common questions.
            </h2>

            <div className="relative mt-6 max-w-[340px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[var(--v2-ink-3)]"
                strokeWidth={1.9}
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search (e.g. Wi-Fi, tank, price)"
                aria-label="Search frequently asked questions"
                className="min-h-[44px] w-full rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] py-2 pr-12 pl-10 text-[14px] text-[var(--v2-ink)] placeholder:text-[var(--v2-ink-3)] focus:border-[var(--v2-accent)] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-0 grid size-11 -translate-y-1/2 place-items-center rounded-[10px] text-[var(--v2-ink-2)] hover:bg-[var(--v2-surface-strong)] hover:text-[var(--v2-ink)]"
                >
                  <X className="size-4" strokeWidth={2} />
                </button>
              )}
            </div>
            <div className="mt-3 flex max-w-[340px] flex-wrap items-center gap-1.5" aria-label="Quick FAQ topic filters">
              {FAQ_CHIPS.map((chip) => {
                const isOn = query.trim().toLowerCase() === chip.toLowerCase()
                return (
                  <button
                    key={chip}
                    type="button"
                    aria-pressed={isOn}
                    onClick={() => setQuery(isOn ? '' : chip)}
                    className={`min-h-[44px] rounded-[8px] border px-3 text-[12px] font-medium transition-colors ${
                      isOn
                        ? 'border-[var(--v2-inv-bg)] bg-[var(--v2-inv-bg)] text-[var(--v2-inv-ink)]'
                        : 'border-[var(--v2-line)] bg-[var(--v2-card)] text-[var(--v2-ink-2)] hover:border-[var(--v2-ink)] hover:text-[var(--v2-ink)]'
                    }`}
                  >
                    {chip}
                  </button>
                )
              })}
            </div>
            <p aria-live="polite" className="v2-tabular mt-2.5 text-[12.5px] text-[var(--v2-ink-3)]">
              {query.trim()
                ? `${filteredFaqs.length} matching ${filteredFaqs.length === 1 ? 'question' : 'questions'}`
                : `Showing ${filteredFaqs.length} of ${FAQ.items.length} questions`}
            </p>
          </div>

          <div>
            <div className="divide-y divide-[var(--v2-line)] border-t border-b border-[var(--v2-line)]">
              {filteredFaqs.length === 0 ? (
                <p className="py-8 text-[14.5px] text-[var(--v2-ink-2)]">
                  No matches for &ldquo;{query}&rdquo;. Ask us directly in the feedback form below.
                </p>
              ) : (
                filteredFaqs.map((item) => {
                  const open = openFaq === item.idx
                  return (
                    <div key={item.q}>
                      <button
                        id={`v2-faq-btn-${item.idx}`}
                        type="button"
                        aria-expanded={open}
                        aria-controls={`v2-faq-panel-${item.idx}`}
                        onClick={() => setOpenFaq(open ? null : item.idx)}
                        className="flex min-h-[58px] w-full items-center justify-between gap-4 py-4 text-left transition-colors hover:text-[var(--v2-accent)]"
                      >
                        <span className="text-[15.5px] font-medium text-[var(--v2-ink)]">
                          {item.q}
                        </span>
                        <ChevronDown
                          className={`size-4 shrink-0 text-[var(--v2-ink-3)] transition-transform duration-200 ${
                            open ? 'rotate-180 text-[var(--v2-ink)]' : ''
                          }`}
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {open && (
                          <motion.div
                            id={`v2-faq-panel-${item.idx}`}
                            role="region"
                            aria-labelledby={`v2-faq-btn-${item.idx}`}
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.24, ease: EASE }}
                            className="overflow-hidden"
                          >
                            <p className="max-w-[64ch] pb-5 text-[14.5px] leading-[1.65] text-[var(--v2-ink-2)]">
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
                className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 text-[13.5px] font-medium text-[var(--v2-ink)] underline-offset-4 hover:text-[var(--v2-accent)] hover:underline"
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
          className="grid gap-12 pt-20 lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] lg:gap-16 lg:pt-24"
        >
          <div>
            <h2 className="text-[clamp(1.9rem,3.4vw,2.75rem)] leading-[1.06] font-bold text-[var(--v2-ink)]">
              Tell us what you think.
            </h2>
            <p className="mt-3 max-w-[42ch] text-[15.5px] leading-[1.62] text-[var(--v2-ink-2)]">
              {CONTACT_PAGE.lede}
            </p>

            <div className="mt-8 space-y-2 border-t border-[var(--v2-line)] pt-6 text-[14.5px]">
              <a
                href={`mailto:${CONTACT.email}`}
                className="flex min-h-[44px] w-fit items-center gap-2.5 font-medium text-[var(--v2-ink)] hover:text-[var(--v2-accent)]"
              >
                <Mail className="size-4 text-[var(--v2-accent)]" strokeWidth={1.8} aria-hidden="true" />
                {CONTACT.email}
              </a>
              <a
                href={`tel:${CONTACT.phoneHref}`}
                className="v2-tabular flex min-h-[44px] w-fit items-center gap-2.5 font-medium text-[var(--v2-ink)] hover:text-[var(--v2-accent)]"
              >
                <Phone className="size-4 text-[var(--v2-accent)]" strokeWidth={1.8} aria-hidden="true" />
                {CONTACT.phone}
              </a>
            </div>

            <ol className="mt-8 space-y-4 border-t border-[var(--v2-line)] pt-6">
              {CONTACT_PAGE.steps.items.map((step) => (
                <li key={step.n} className="flex items-baseline gap-3">
                  <span className="v2-tabular font-mono text-[12px] font-medium text-[var(--v2-accent)]">
                    {step.n}
                  </span>
                  <div>
                    <p className="text-[14px] font-medium text-[var(--v2-ink)]">{step.title}</p>
                    <p className="mt-0.5 text-[13.5px] leading-relaxed text-[var(--v2-ink-2)]">
                      {step.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="v2-surface-card rounded-[20px] p-7 lg:p-10">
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
                    className="mx-auto size-10 text-[var(--v2-safe)]"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <h3 className="mt-4 text-[22px] font-bold text-[var(--v2-ink)]">
                    Sent by your browser.
                  </h3>
                  <p className="mx-auto mt-2 max-w-[44ch] text-[15px] leading-relaxed text-[var(--v2-ink-2)]">
                    Your browser sent this note to Google Forms, though this page cannot confirm it was received. If you do not hear back, email us directly. No payment was taken on this site.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <a
                      href={mailto}
                      className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[var(--v2-accent-btn)] px-5 py-2.5 text-[14px] font-medium text-white hover:bg-[var(--v2-accent-btn-hover)]"
                    >
                      Email {CONTACT.email}
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        onAboutChange('')
                        setTouched(false)
                        setState('idle')
                      }}
                      className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-surface)] px-5 py-2.5 text-[14px] font-medium text-[var(--v2-ink)] hover:border-[var(--v2-ink)]"
                    >
                      Send another note
                    </button>
                  </div>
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
                        className="block text-[13.5px] font-medium text-[var(--v2-ink)]"
                      >
                        Name
                      </label>
                      <input
                        id="v2-name"
                        type="text"
                        required
                        aria-required="true"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoComplete="name"
                        placeholder="Your name"
                        aria-invalid={touched && Boolean(nameErr)}
                        aria-describedby={touched && nameErr ? 'v2-name-err' : undefined}
                        className="mt-1.5 min-h-[46px] w-full rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-surface)] px-3.5 text-[14.5px] text-[var(--v2-ink)] placeholder:text-[var(--v2-ink-3)] focus:border-[var(--v2-accent)] focus:bg-[var(--v2-card)] focus:outline-none"
                      />
                      {touched && nameErr && (
                        <p id="v2-name-err" role="alert" className="mt-1 text-[12.5px] font-medium text-[var(--v2-act)]">
                          {nameErr}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="v2-email"
                        className="block text-[13.5px] font-medium text-[var(--v2-ink)]"
                      >
                        Email
                      </label>
                      <input
                        id="v2-email"
                        type="email"
                        required
                        aria-required="true"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        placeholder="you@example.com"
                        aria-invalid={touched && Boolean(emailErr)}
                        aria-describedby={touched && emailErr ? 'v2-email-err' : undefined}
                        className="mt-1.5 min-h-[46px] w-full rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-surface)] px-3.5 text-[14.5px] text-[var(--v2-ink)] placeholder:text-[var(--v2-ink-3)] focus:border-[var(--v2-accent)] focus:bg-[var(--v2-card)] focus:outline-none"
                      />
                      {touched && emailErr && (
                        <p id="v2-email-err" role="alert" className="mt-1 text-[12.5px] font-medium text-[var(--v2-act)]">
                          {emailErr}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="v2-phone"
                        className="block text-[13.5px] font-medium text-[var(--v2-ink)]"
                      >
                        Phone <span className="font-normal text-[var(--v2-ink-3)]">(optional)</span>
                      </label>
                      <input
                        id="v2-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        autoComplete="tel"
                        placeholder="09XX XXX XXXX"
                        className="mt-1.5 min-h-[46px] w-full rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-surface)] px-3.5 text-[14.5px] text-[var(--v2-ink)] placeholder:text-[var(--v2-ink-3)] focus:border-[var(--v2-accent)] focus:bg-[var(--v2-card)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="v2-role"
                        className="block text-[13.5px] font-medium text-[var(--v2-ink)]"
                      >
                        I am a <span className="font-normal text-[var(--v2-ink-3)]">(optional)</span>
                      </label>
                      <div className="relative mt-1.5">
                        <select
                          id="v2-role"
                          value={role}
                          onChange={(e) => setRole(e.target.value)}
                          className="min-h-[46px] w-full appearance-none rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-surface)] pr-10 pl-3.5 text-[14.5px] text-[var(--v2-ink)] focus:border-[var(--v2-accent)] focus:bg-[var(--v2-card)] focus:outline-none"
                        >
                          {ROLES.map((r) => (
                            <option
                              key={r}
                              value={r}
                              className="bg-[var(--v2-card)] text-[var(--v2-ink)]"
                            >
                              {r}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-[var(--v2-ink-3)]"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <label
                        htmlFor="v2-about"
                        className="block text-[13.5px] font-medium text-[var(--v2-ink)]"
                      >
                        Message or room question
                      </label>
                      {about.trim().length > 0 && (
                        <button
                          type="button"
                          onClick={() => onAboutChange('')}
                          className="min-h-[44px] text-[12.5px] font-medium text-[var(--v2-accent)] underline-offset-2 hover:underline"
                        >
                          Clear note
                        </button>
                      )}
                    </div>

                    {/* Cognitive-ease starter prompts when empty */}
                    {!about.trim() && (
                      <div
                        className="mt-2 flex flex-wrap items-center gap-2"
                        aria-label="Quick message starters"
                      >
                        {QUICK_TOPICS.map((topic) => (
                          <button
                            key={topic.label}
                            type="button"
                            onClick={() => applyStarter(topic.starter)}
                            className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[var(--v2-line)] bg-[var(--v2-surface)] px-3.5 text-[12.5px] font-medium text-[var(--v2-ink)] transition-colors hover:border-[var(--v2-ink)] hover:bg-[var(--v2-surface-strong)]"
                          >
                            {topic.label}
                          </button>
                        ))}
                      </div>
                    )}

                    <textarea
                      id="v2-about"
                      rows={4}
                      required
                      aria-required="true"
                      value={about}
                      onChange={(e) => onAboutChange(e.target.value)}
                      placeholder="Share thoughts on the hardware, companion app, setup, or your room..."
                      aria-invalid={touched && Boolean(aboutErr)}
                      aria-describedby={touched && aboutErr ? 'v2-about-err' : undefined}
                      className="mt-2 w-full rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-surface)] px-3.5 py-3 text-[14.5px] leading-relaxed text-[var(--v2-ink)] placeholder:text-[var(--v2-ink-3)] focus:border-[var(--v2-accent)] focus:bg-[var(--v2-card)] focus:outline-none"
                    />
                    {touched && aboutErr && (
                      <p id="v2-about-err" role="alert" className="mt-1 text-[12.5px] font-medium text-[var(--v2-act)]">
                        {aboutErr}
                      </p>
                    )}
                  </div>

                  {state === 'error' && (
                    <div role="alert" className="flex flex-wrap items-center gap-3 text-[13.5px] text-[var(--v2-act)]">
                      <span>
                        Could not reach Google Forms.{' '}
                        <a href={mailto} className="font-medium underline">
                          Email us directly instead
                        </a>
                        .
                      </span>
                      <button
                        type="button"
                        onClick={copyMessage}
                        className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] px-3 text-[12.5px] font-medium text-[var(--v2-ink)] hover:border-[var(--v2-ink)]"
                      >
                        {copied ? 'Copied' : 'Copy message'}
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                    <p className="max-w-[36ch] text-[12.5px] leading-relaxed text-[var(--v2-ink-3)]">
                      Sent via Google Forms to the MoldGuard team. No payment is taken on this site.
                    </p>
                    <motion.button
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.985 }}
                      type="submit"
                      disabled={state === 'sending'}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-[10px] bg-[var(--v2-accent-btn)] px-6 py-3 text-[14.5px] font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[var(--v2-accent-btn-hover)] disabled:opacity-60"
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

        {/* Editorial Master-Detail Team Showcase */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.48, ease: EASE }}
          className="mt-16 border-t border-[var(--v2-line)] pt-14 lg:mt-20 lg:pt-16"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h3 className="text-[26px] font-bold tracking-[-0.028em] text-[var(--v2-ink)] sm:text-[30px]">
              Meet the team.
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous team member"
                onClick={() => stepMember(-1)}
                className="grid size-11 place-items-center rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink)] transition-colors hover:border-[var(--v2-ink)]"
              >
                <ArrowLeft className="size-4" strokeWidth={2} aria-hidden="true" />
              </button>
              <span className="v2-tabular min-w-[52px] text-center font-mono text-[12.5px] text-[var(--v2-ink-2)]">
                0{activeMemberIdx + 1} / 0{TEAM.length}
              </span>
              <button
                type="button"
                aria-label="Next team member"
                onClick={() => stepMember(1)}
                className="grid size-11 place-items-center rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink)] transition-colors hover:border-[var(--v2-ink)]"
              >
                <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Featured Member Spotlight */}
          <div aria-live="polite" className="v2-surface-card mt-7 overflow-hidden rounded-[20px] p-5 sm:p-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeMember.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: EASE }}
                className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7"
              >
                <div className="w-[108px] shrink-0 overflow-hidden rounded-[14px] border border-[var(--v2-line)] sm:w-[128px]">
                  <Portrait member={activeMember} active={true} size="spotlight" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h4 className="font-display text-[22px] leading-tight font-bold text-[var(--v2-ink)]">
                      {activeMember.name}
                    </h4>
                    <span className="rounded-[8px] border border-[var(--v2-accent)]/30 bg-[var(--v2-accent-soft)] px-2.5 py-0.5 text-[12.5px] font-medium text-[var(--v2-accent)]">
                      {activeMember.role}
                    </span>
                  </div>
                  <p className="mt-2.5 max-w-[60ch] text-[15px] leading-[1.65] text-[var(--v2-ink-2)]">
                    {activeMember.bio}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* 8-Member Selector Strip with Names and Role Subtitles */}
          <div
            className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8"
            onKeyDown={onTeamKeyDown}
          >
            {TEAM.map((member, idx) => {
              const active = member.id === activeMember.id
              return (
                <button
                  key={member.id}
                  ref={(el) => {
                    memberBtnRefs.current[idx] = el
                  }}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedId(member.id)}
                  className="group relative rounded-[14px] pb-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--v2-accent)] focus-visible:ring-offset-2"
                >
                  <div
                    className={`overflow-hidden rounded-[12px] border transition-all ${
                      active
                        ? 'border-[var(--v2-accent)] opacity-100 ring-2 ring-[var(--v2-accent)]/25'
                        : 'border-[var(--v2-line)] opacity-85 group-hover:border-[var(--v2-line-hi)] group-hover:opacity-100'
                    }`}
                  >
                    <Portrait member={member} active={active} size="thumb" />
                  </div>
                  <p
                    className={`mt-2 truncate text-[13px] ${
                      active ? 'font-semibold text-[var(--v2-ink)]' : 'font-medium text-[var(--v2-ink-2)]'
                    }`}
                  >
                    {member.firstName}
                  </p>
                  <p className="truncate text-[12px] text-[var(--v2-ink-3)]">
                    {TEAM_SHORT_ROLE[member.id] ?? member.role.split('/')[0].trim()}
                  </p>
                  {active && (
                    <motion.span
                      layoutId="v2-team-underline"
                      transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                      className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--v2-accent)]"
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
