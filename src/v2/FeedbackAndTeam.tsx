import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Loader2,
  Mail,
  Phone,
  Search,
  X,
} from 'lucide-react'
import { CONTACT, CONTACT_PAGE, FAQ, TEAM, type TeamMember } from '../content'
import { useReducedMotion } from '../lib/motion'

type Props = {
  about: string
  onAboutChange: (value: string) => void
  resetSeq?: number
}

const EASE = [0.22, 1, 0.36, 1] as const
const ROLES = ['Select one (optional)', 'Homeowner', 'Renter', 'Building manager', 'Student / researcher', 'Other']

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
        alt=""
        width={240}
        height={300}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        loading="lazy"
        className={`h-full w-full object-cover object-top transition duration-200 ${
          size === 'spotlight'
            ? ''
            : active
              ? 'scale-[1.02]'
              : 'opacity-90 group-hover:scale-[1.02] group-hover:opacity-100'
        }`}
      />
    </div>
  )
}

export default function FeedbackAndTeam({ about, onAboutChange, resetSeq = 0 }: Props) {
  const reducedMotion = useReducedMotion()
  const [faqQuery, setFaqQuery] = useState('')
  const [openFaqs, setOpenFaqs] = useState<number[]>([])

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase()
    const indexed = FAQ.items.map((item, idx) => ({ ...item, idx }))
    if (!q) return indexed
    return indexed.filter(
      (item) => item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q),
    )
  }, [faqQuery])

  const allVisibleOpen =
    filteredFaqs.length > 0 && filteredFaqs.every((item) => openFaqs.includes(item.idx))

  const toggleFaq = (idx: number) => {
    setOpenFaqs((prev) => (prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]))
  }

  const toggleAllFaqs = () => {
    if (allVisibleOpen) {
      const visibleIds = new Set(filteredFaqs.map((i) => i.idx))
      setOpenFaqs((prev) => prev.filter((i) => !visibleIds.has(i)))
    } else {
      setOpenFaqs((prev) => [...new Set([...prev, ...filteredFaqs.map((i) => i.idx)])])
    }
  }

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState(ROLES[0])
  const [touched, setTouched] = useState(false)
  const [blurred, setBlurred] = useState({ name: false, email: false, about: false })
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [offlineNote, setOfflineNote] = useState(false)
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [selectedId, setSelectedId] = useState<string>(TEAM[0].id)
  const [focusErrorTarget, setFocusErrorTarget] = useState<{ id: string; seq: number } | null>(null)
  const memberBtnRefs = useRef<(HTMLButtonElement | null)[]>([])
  const sentHeadingRef = useRef<HTMLHeadingElement | null>(null)
  const errorSummaryRef = useRef<HTMLDivElement | null>(null)
  const focusNameAfterResetRef = useRef(false)

  useEffect(() => {
    if (resetSeq === 0) return
    setState('idle')
    setTouched(false)
    setBlurred({ name: false, email: false, about: false })
    setOfflineNote(false)
  }, [resetSeq])

  useEffect(() => {
    if (state === 'sent') {
      sentHeadingRef.current?.focus()
    } else if (state === 'idle' && focusNameAfterResetRef.current) {
      focusNameAfterResetRef.current = false
      document.getElementById('v2-name')?.focus()
    }
  }, [state])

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
  const formErrors = [
    ...(nameErr ? [{ id: 'v2-name', message: nameErr }] : []),
    ...(emailErr ? [{ id: 'v2-email', message: emailErr }] : []),
    ...(aboutErr ? [{ id: 'v2-about', message: aboutErr }] : []),
  ]
  const valid = formErrors.length === 0
  const showNameErr = (touched || blurred.name) && Boolean(nameErr)
  const showEmailErr = (touched || blurred.email) && Boolean(emailErr)
  const showAboutErr = (touched || blurred.about) && Boolean(aboutErr)

  useEffect(() => {
    if (!focusErrorTarget) return
    if (focusErrorTarget.id === 'v2-form-error-summary') {
      errorSummaryRef.current?.focus()
      return
    }
    document.getElementById(focusErrorTarget.id)?.focus()
  }, [focusErrorTarget])

  const hasRole = role !== ROLES[0]
  const mailto =
    `mailto:${CONTACT.email}?subject=${encodeURIComponent(`MoldGuard feedback: ${name || 'website'}`)}` +
    `&body=${encodeURIComponent(`Name: ${name}\nEmail: ${email}\nPhone: ${phone || 'N/A'}${hasRole ? `\nI am a: ${role}` : ''}\n\n${about}`)}`

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(about)
      setCopyStatus('copied')
      window.setTimeout(() => setCopyStatus('idle'), 2000)
    } catch {
      setCopyStatus('failed')
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    setOfflineNote(false)
    if (!valid) {
      const targetId = formErrors.length > 1 ? 'v2-form-error-summary' : formErrors[0].id
      setFocusErrorTarget((prev) => ({ id: targetId, seq: (prev?.seq ?? 0) + 1 }))
      return
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setOfflineNote(true)
      setState('error')
      return
    }
    setState('sending')
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 15000)
    try {
      const aboutPayload =
        ENTRY.role || !hasRole ? about.trim() : `I am a: ${role}\n\n${about.trim()}`
      await fetch(FORM_ACTION, {
        method: 'POST',
        mode: 'no-cors',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          ...(ENTRY.name ? { [ENTRY.name]: name.trim() } : {}),
          ...(ENTRY.email ? { [ENTRY.email]: email.trim() } : {}),
          ...(ENTRY.phone ? { [ENTRY.phone]: phone.trim() } : {}),
          ...(ENTRY.role && hasRole ? { [ENTRY.role]: role } : {}),
          ...(ENTRY.about ? { [ENTRY.about]: aboutPayload } : {}),
          fvv: '1',
          pageHistory: '0',
          fbzx: '0',
        }),
      })
      setState('sent')
    } catch {
      setState('error')
    } finally {
      window.clearTimeout(timer)
    }
  }

  const activeMemberIdx = Math.max(0, TEAM.findIndex((m) => m.id === selectedId))
  const activeMember = TEAM[activeMemberIdx] ?? TEAM[0]

  const inputClass =
    'mt-1.5 min-h-[46px] w-full rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-input-bg)] px-3.5 text-[16px] text-[var(--v2-ink)] placeholder:text-[var(--v2-placeholder)] transition-colors hover:border-[var(--v2-ink-3)] focus-visible:border-[var(--v2-accent)] focus-visible:bg-[var(--v2-card)] focus-visible:outline-2 focus-visible:outline-[var(--v2-accent)] focus-visible:outline-offset-2 sm:text-[14.5px]'

  return (
    <>
      {/* 1. Searchable Hairline FAQ Accordion */}
      <section
        id="v2-faq"
        className="v2-section bg-[var(--v2-bg)] text-[var(--v2-ink)] transition-colors duration-200"
      >
        <div className="v2-shell">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="grid gap-6 lg:grid-cols-12 lg:gap-14"
          >
            <div className="lg:sticky lg:top-[96px] lg:col-span-4 lg:self-start">
              <p className="font-mono text-[12px] font-medium tracking-[0.12em] text-[var(--v2-accent)] uppercase">
                08 · Frequently Asked
              </p>
              <h2 className="v2-h2 mt-2 text-[var(--v2-ink)]">
                {FAQ.title}
              </h2>
              <p className="mt-3 max-w-[36ch] text-[15px] leading-[1.6] text-[var(--v2-ink-2)]">
                {FAQ.items.length} plain answers covering scope, price, placement, and hardware limits.
              </p>

              {/* Tactile Search Filter */}
              <div className="mt-4 lg:mt-6">
                <label htmlFor="v2-faq-search" className="sr-only">
                  Search frequently asked questions
                </label>
                <div className="relative flex items-center rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-surface)] pl-3.5 pr-1 transition-colors focus-within:border-[var(--v2-accent)] focus-within:bg-[var(--v2-card)]">
                  <Search
                    className="pointer-events-none size-4 shrink-0 text-[var(--v2-ink-3)]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <input
                    id="v2-faq-search"
                    type="search"
                    value={faqQuery}
                    onChange={(e) => setFaqQuery(e.target.value)}
                    placeholder="Filter questions (e.g. tank, Wi-Fi, price)..."
                    className="min-h-[46px] w-full bg-transparent pr-2 pl-2.5 text-[15px] text-[var(--v2-ink)] placeholder:text-[var(--v2-placeholder)] focus:outline-none sm:text-[14.5px]"
                  />
                  {faqQuery.length > 0 && (
                    <button
                      type="button"
                      aria-label="Clear FAQ search"
                      onClick={() => setFaqQuery('')}
                      className="grid size-11 shrink-0 place-items-center text-[var(--v2-ink-3)] transition-colors hover:text-[var(--v2-ink)]"
                    >
                      <X className="size-4" strokeWidth={2} aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <span
                    role="status"
                    aria-live="polite"
                    className="font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular"
                  >
                    {faqQuery.trim()
                      ? `${filteredFaqs.length} of ${FAQ.items.length} shown`
                      : `${FAQ.items.length} answers`}
                  </span>
                  {filteredFaqs.length > 0 && (
                    <button
                      type="button"
                      onClick={toggleAllFaqs}
                      className="inline-flex min-h-[44px] items-center text-[13.5px] font-medium text-[var(--v2-ink)] underline-offset-4 transition-colors hover:text-[var(--v2-accent)] hover:underline"
                    >
                      {allVisibleOpen ? 'Collapse all' : 'Expand all'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-8">
              {filteredFaqs.length === 0 ? (
                <div className="border-t border-b border-[var(--v2-line)] py-10">
                  <p className="text-[15.5px] font-medium text-[var(--v2-ink)]">
                    No questions match &ldquo;{faqQuery.trim()}&rdquo;.
                  </p>
                  <p className="mt-1.5 text-[15px] text-[var(--v2-ink-2)]">
                    Try another keyword or ask us directly in the form below.
                  </p>
                  <button
                    type="button"
                    onClick={() => setFaqQuery('')}
                    className="mt-4 inline-flex min-h-[44px] items-center rounded-[6px] border border-[var(--v2-line-hi)] px-4 text-[13.5px] font-medium text-[var(--v2-ink)] transition-colors hover:border-[var(--v2-ink)]"
                  >
                    Reset filter
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[var(--v2-line)] border-t border-b border-[var(--v2-line)]">
                  {filteredFaqs.map((item) => {
                    const open = openFaqs.includes(item.idx)
                    const panelId = `v2-faq-panel-${item.idx}`
                    const triggerId = `v2-faq-trigger-${item.idx}`
                    const num = String(item.idx + 1).padStart(2, '0')
                    return (
                      <div key={item.q}>
                        <h3>
                          <button
                            id={triggerId}
                            type="button"
                            aria-expanded={open}
                            aria-controls={open ? panelId : undefined}
                            onClick={() => toggleFaq(item.idx)}
                            className="flex min-h-[48px] w-full items-center justify-between gap-4 rounded-[10px] px-2.5 py-2.5 text-left transition-colors hover:bg-[var(--v2-surface)]/80 hover:text-[var(--v2-accent)] focus-visible:outline-2 focus-visible:outline-[var(--v2-accent)] focus-visible:outline-offset-2 lg:min-h-[58px] lg:px-3 lg:py-4"
                          >
                            <span className="flex items-baseline gap-3.5">
                              <span
                                className={`font-mono text-[12px] v2-tabular transition-colors ${
                                  open ? 'font-semibold text-[var(--v2-accent)]' : 'text-[var(--v2-ink-3)]'
                                }`}
                              >
                                {num}
                              </span>
                              <span className="text-[15.5px] font-medium text-[var(--v2-ink)]">
                                {item.q}
                              </span>
                            </span>
                            <ChevronDown
                              className={`size-4 shrink-0 text-[var(--v2-ink-3)] transition-transform duration-200 ${
                                open ? 'rotate-180 text-[var(--v2-accent)]' : ''
                              }`}
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                          </button>
                        </h3>
                        <AnimatePresence initial={false}>
                          {open && (
                            <motion.div
                              id={panelId}
                              role="region"
                              aria-labelledby={triggerId}
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.22, ease: EASE }}
                              className="overflow-hidden"
                            >
                              <p className="max-w-[64ch] pb-5 pl-11 pr-3 text-[15px] leading-[1.66] text-[var(--v2-ink-2)]">
                                {item.a}
                              </p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Calm Feedback Desk Band (Form-first 7/5 split; distinct from FAQ's 4/8 left-rail layout) */}
      <section
        id="v2-feedback-form"
        className="v2-section bg-[var(--v2-bg-alt)] text-[var(--v2-ink)] transition-colors duration-200"
      >
        <div className="v2-shell">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            <div className="max-w-[640px]">
              <p className="font-mono text-[12px] font-medium tracking-[0.12em] text-[var(--v2-accent)] uppercase">
                09 · Feedback & Questions
              </p>
              <h2 className="v2-h2 mt-2 text-[var(--v2-ink)]">
                Ask about a unit.
              </h2>
              <p className="mt-3 text-[15.5px] leading-[1.62] text-[var(--v2-ink-2)]">
                {CONTACT_PAGE.lede}
              </p>
            </div>

            <div className="mt-5 grid gap-6 lg:mt-7 lg:grid-cols-12 lg:items-start lg:gap-12">
              <div className="v2-surface-card rounded-[16px] p-5 shadow-[var(--v2-elev-soft)] sm:p-7 lg:col-span-7 lg:p-9">
              {state === 'sent' ? (
                <div
                  key="sent"
                  role="status"
                  aria-live="polite"
                  className="py-10 text-center"
                >
                  <CheckCircle2
                    className="mx-auto size-10 text-[var(--v2-safe)]"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <h3
                    ref={sentHeadingRef}
                    tabIndex={-1}
                    className="mt-4 text-[22px] font-bold text-[var(--v2-ink)] focus-visible:outline-2 focus-visible:outline-[var(--v2-accent)]"
                  >
                    Sent by your browser to Google Forms.
                  </h3>
                  <p className="mx-auto mt-2.5 max-w-[46ch] text-[15px] leading-relaxed text-[var(--v2-ink-2)]">
                    Because this form posts directly from your browser without a receipt callback, your browser cannot confirm delivery from Google Forms. If you want a copy in your sent mail, use the email backup or copy your note below.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <a
                      href={mailto}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-[var(--v2-accent-btn)] px-5 py-2.5 text-[14px] font-medium text-white hover:bg-[var(--v2-accent-btn-hover)]"
                    >
                      <Mail className="size-4" strokeWidth={2} aria-hidden="true" />
                      Email backup
                    </a>
                    <button
                      type="button"
                      onClick={copyMessage}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] border border-[var(--v2-line-hi)] bg-[var(--v2-surface)] px-5 py-2.5 text-[14px] font-medium text-[var(--v2-ink)] hover:border-[var(--v2-ink)]"
                    >
                      {copyStatus === 'copied' ? (
                        <Check className="size-4 text-[var(--v2-safe)]" strokeWidth={2} aria-hidden="true" />
                      ) : (
                        <Copy className="size-4" strokeWidth={2} aria-hidden="true" />
                      )}
                      {copyStatus === 'copied' ? 'Copied' : 'Copy message'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        focusNameAfterResetRef.current = true
                        onAboutChange('')
                        setTouched(false)
                        setBlurred({ name: false, email: false, about: false })
                        setCopyStatus('idle')
                        setState('idle')
                      }}
                      className="inline-flex min-h-[44px] items-center rounded-[6px] border border-[var(--v2-line-hi)] bg-[var(--v2-surface)] px-5 py-2.5 text-[14px] font-medium text-[var(--v2-ink)] hover:border-[var(--v2-ink)]"
                    >
                      Send another note
                    </button>
                  </div>
                  <span className="sr-only" aria-live="polite">
                    {copyStatus === 'copied' ? 'Message copied to clipboard.' : ''}
                  </span>
                  {copyStatus === 'failed' && (
                    <p role="alert" className="mt-3 text-[13px] text-[var(--v2-act)]">
                      Clipboard access is blocked. Use the Email backup button above instead.
                    </p>
                  )}
                </div>
              ) : (
                <form
                  key="form"
                  onSubmit={submit}
                  noValidate
                  className="space-y-3.5 lg:space-y-5"
                >
                  {touched && formErrors.length > 0 && (
                    <div
                      id="v2-form-error-summary"
                      ref={errorSummaryRef}
                      role="alert"
                      tabIndex={-1}
                      className="rounded-[6px] border border-[var(--v2-act)]/45 bg-[var(--v2-surface)] p-4 text-[13.5px] text-[var(--v2-ink)]"
                    >
                      <p className="flex items-center gap-2 font-semibold text-[var(--v2-act)]">
                        <AlertCircle className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                        <span>
                          Please fix {formErrors.length === 1 ? 'this field' : `these ${formErrors.length} fields`} before sending:
                        </span>
                      </p>
                      <ul className="mt-2 list-disc space-y-1 pl-6">
                        {formErrors.map((err) => (
                          <li key={err.id}>
                            <a
                              href={`#${err.id}`}
                              onClick={(e) => {
                                e.preventDefault()
                                document.getElementById(err.id)?.focus()
                              }}
                              className="font-medium text-[var(--v2-ink)] underline underline-offset-2 hover:text-[var(--v2-accent)]"
                            >
                              {err.message}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-5">
                    <div>
                      <label
                        htmlFor="v2-name"
                        className="block text-[14.5px] font-medium text-[var(--v2-ink)]"
                      >
                        Name
                        <span aria-hidden="true" className="ml-0.5 text-[var(--v2-act)]">*</span>
                      </label>
                      <input
                        id="v2-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        onBlur={() => setBlurred((b) => ({ ...b, name: true }))}
                        autoComplete="name"
                        placeholder="Your name"
                        aria-invalid={showNameErr}
                        aria-describedby={showNameErr ? 'v2-name-err' : undefined}
                        className={inputClass}
                      />
                      {showNameErr && (
                        <p id="v2-name-err" className="mt-1.5 flex items-start gap-1.5 text-[13px] font-medium text-[var(--v2-act)]">
                          <AlertCircle className="mt-0.5 size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                          <span>{nameErr}</span>
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="v2-email"
                        className="block text-[14.5px] font-medium text-[var(--v2-ink)]"
                      >
                        Email
                        <span aria-hidden="true" className="ml-0.5 text-[var(--v2-act)]">*</span>
                      </label>
                      <input
                        id="v2-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onBlur={() => setBlurred((b) => ({ ...b, email: true }))}
                        autoComplete="email"
                        placeholder="you@example.com"
                        aria-invalid={showEmailErr}
                        aria-describedby={showEmailErr ? 'v2-email-err' : undefined}
                        className={inputClass}
                      />
                      {showEmailErr && (
                        <p id="v2-email-err" className="mt-1.5 flex items-start gap-1.5 text-[13px] font-medium text-[var(--v2-act)]">
                          <AlertCircle className="mt-0.5 size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                          <span>{emailErr}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-5">
                    <div>
                      <label
                        htmlFor="v2-phone"
                        className="block text-[14.5px] font-medium text-[var(--v2-ink)]"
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
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="v2-role"
                        className="block text-[14.5px] font-medium text-[var(--v2-ink)]"
                      >
                        I am a
                      </label>
                      <div className="relative mt-1.5">
                        <select
                          id="v2-role"
                          value={role}
                          onChange={(e) => setRole(e.target.value)}
                          className="min-h-[46px] w-full appearance-none rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-input-bg)] pr-10 pl-3.5 text-[16px] text-[var(--v2-ink)] transition-colors hover:border-[var(--v2-ink-3)] focus-visible:border-[var(--v2-accent)] focus-visible:bg-[var(--v2-card)] focus-visible:outline-2 focus-visible:outline-[var(--v2-accent)] focus-visible:outline-offset-2 sm:text-[14.5px]"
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
                        className="block text-[14.5px] font-medium text-[var(--v2-ink)]"
                      >
                        Message or room question
                        <span aria-hidden="true" className="ml-0.5 text-[var(--v2-act)]">*</span>
                      </label>
                      {about.trim().length > 0 && (
                        <button
                          type="button"
                          onClick={() => onAboutChange('')}
                          className="min-h-[44px] text-[13px] font-medium text-[var(--v2-accent)] underline-offset-2 hover:underline"
                        >
                          Clear note
                        </button>
                      )}
                    </div>

                    <textarea
                      id="v2-about"
                      rows={4}
                      required
                      value={about}
                      onChange={(e) => onAboutChange(e.target.value)}
                      onBlur={() => setBlurred((b) => ({ ...b, about: true }))}
                      placeholder="Share thoughts on the hardware, companion app, setup, or your room..."
                      aria-invalid={showAboutErr}
                      aria-describedby={showAboutErr ? 'v2-about-err' : undefined}
                      className="mt-1.5 w-full rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-input-bg)] px-3.5 py-3 text-[16px] leading-relaxed text-[var(--v2-ink)] placeholder:text-[var(--v2-placeholder)] transition-colors hover:border-[var(--v2-ink-3)] focus-visible:border-[var(--v2-accent)] focus-visible:bg-[var(--v2-card)] focus-visible:outline-2 focus-visible:outline-[var(--v2-accent)] focus-visible:outline-offset-2 sm:text-[14.5px]"
                    />
                    {showAboutErr && (
                      <p id="v2-about-err" className="mt-1.5 flex items-start gap-1.5 text-[13px] font-medium text-[var(--v2-act)]">
                        <AlertCircle className="mt-0.5 size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                        <span>{aboutErr}</span>
                      </p>
                    )}
                  </div>

                  {state === 'error' && (
                    <p role="alert" className="text-[13.5px] text-[var(--v2-act)]">
                      {offlineNote
                        ? 'You appear to be offline. '
                        : 'Could not reach Google Forms. '}
                      <a href={mailto} className="font-medium underline">
                        Email us directly instead
                      </a>
                      .
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--v2-line)] pt-5">
                    <p className="max-w-[38ch] text-[14px] leading-relaxed text-[var(--v2-ink-3)]">
                      Sent via Google Forms to the MoldGuard team. We only use your contact details to reply to your message.
                    </p>
                    <button
                      type="submit"
                      disabled={state === 'sending'}
                      className="v2-btn-primary group inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-[10px] px-6 py-3 text-[15px] font-medium whitespace-nowrap disabled:opacity-60 sm:w-auto"
                    >
                      {state === 'sending' ? (
                        <>
                          <Loader2 className="size-4 animate-spin motion-reduce:animate-none" strokeWidth={2} aria-hidden="true" />
                          <span>Sending...</span>
                        </>
                      ) : (
                        <>
                          <span>Ask about a unit</span>
                          <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" strokeWidth={2} aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
              </div>

              {/* Right 5 cols: Direct Contact Channels & Three-Step Process Ledger */}
              <div className="lg:col-span-5">
                <p className="font-mono text-[12px] font-medium tracking-[0.1em] text-[var(--v2-ink-3)] uppercase">
                  {CONTACT_PAGE.directTitle}
                </p>
                <div className="mt-3 divide-y divide-[var(--v2-line)] border-t border-b border-[var(--v2-line)] text-[15px]">
                  <a
                    href={`mailto:${CONTACT.email}`}
                    className="group flex min-h-[48px] items-center justify-between gap-3 py-1 font-medium text-[var(--v2-ink)] transition-colors hover:text-[var(--v2-accent)]"
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Mail className="size-4 shrink-0 text-[var(--v2-accent)]" strokeWidth={1.8} aria-hidden="true" />
                      <span className="truncate">{CONTACT.email}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-[var(--v2-ink-3)] transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-[var(--v2-accent)]" strokeWidth={2} aria-hidden="true" />
                  </a>
                  <a
                    href={`tel:${CONTACT.phoneHref}`}
                    className="v2-tabular group flex min-h-[48px] items-center justify-between gap-3 py-1 font-medium text-[var(--v2-ink)] transition-colors hover:text-[var(--v2-accent)]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Phone className="size-4 shrink-0 text-[var(--v2-accent)]" strokeWidth={1.8} aria-hidden="true" />
                      <span>{CONTACT.phone}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-[var(--v2-ink-3)] transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-[var(--v2-accent)]" strokeWidth={2} aria-hidden="true" />
                  </a>
                </div>

                <p className="mt-5 font-mono text-[12px] font-medium tracking-[0.1em] text-[var(--v2-ink-3)] uppercase lg:mt-7">
                  What happens next
                </p>
                <ol className="mt-3 divide-y divide-[var(--v2-line)] border-t border-b border-[var(--v2-line)]">
                  {CONTACT_PAGE.steps.items.map((step) => (
                    <li key={step.n} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3 py-2.5 lg:py-3.5">
                      <span className="v2-tabular pt-0.5 font-mono text-[12px] font-semibold text-[var(--v2-accent)]">
                        {step.n}
                      </span>
                      <div>
                        <p className="text-[15.5px] font-medium text-[var(--v2-ink)]">{step.title}</p>
                        <p className="mt-0.5 text-[15px] leading-relaxed text-[var(--v2-ink-2)]">
                          {step.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3. Team Spotlight & 8-Portrait Strip (preserved 91607b3 layout) */}
      <section
        id="v2-team"
        className="v2-section bg-[var(--v2-bg)] text-[var(--v2-ink)] transition-colors duration-200"
      >
        <div className="v2-shell">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            <h2 className="v2-h2 text-[var(--v2-ink)]">
              The team behind MoldGuard.
            </h2>

            <div className="v2-surface-card mt-7 overflow-hidden rounded-[20px] p-5 shadow-[var(--v2-elev-soft)] sm:p-6">
              {TEAM.map((member) => {
                const isSelected = member.id === activeMember.id
                return (
                  <div
                    key={member.id}
                    id={`v2-team-panel-${member.id}`}
                    role="tabpanel"
                    aria-labelledby={`v2-team-tab-${member.id}`}
                    hidden={!isSelected}
                    className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7"
                  >
                    <div className="w-[108px] shrink-0 overflow-hidden rounded-[14px] border border-[var(--v2-line)] sm:w-[128px]">
                      <Portrait member={member} active={true} size="spotlight" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="font-display text-[22px] leading-tight font-bold text-[var(--v2-ink)]">
                          {member.name}
                        </h3>
                        <span className="rounded-[8px] border border-[var(--v2-accent)]/35 bg-[var(--v2-bg-hero)] px-2.5 py-0.5 text-[13px] font-medium text-[var(--v2-accent)]">
                          {member.role}
                        </span>
                      </div>
                      <p className="mt-2.5 max-w-[60ch] text-[15px] leading-[1.65] text-[var(--v2-ink-2)]">
                        {member.bio}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>

            <div
              role="tablist"
              aria-label="MoldGuard team members"
              className="v2-no-scrollbar mt-5 flex flex-nowrap items-start gap-2.5 overflow-x-auto pb-2 snap-x sm:grid sm:grid-cols-4 sm:gap-3 sm:overflow-visible sm:pb-0 lg:grid-cols-8"
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') {
                  e.preventDefault()
                  const next = (activeMemberIdx + 1) % TEAM.length
                  setSelectedId(TEAM[next].id)
                  memberBtnRefs.current[next]?.focus()
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault()
                  const next = (activeMemberIdx - 1 + TEAM.length) % TEAM.length
                  setSelectedId(TEAM[next].id)
                  memberBtnRefs.current[next]?.focus()
                } else if (e.key === 'Home') {
                  e.preventDefault()
                  setSelectedId(TEAM[0].id)
                  memberBtnRefs.current[0]?.focus()
                } else if (e.key === 'End') {
                  e.preventDefault()
                  setSelectedId(TEAM[TEAM.length - 1].id)
                  memberBtnRefs.current[TEAM.length - 1]?.focus()
                }
              }}
            >
              {TEAM.map((member, idx) => {
                const active = member.id === activeMember.id
                return (
                  <button
                    key={member.id}
                    id={`v2-team-tab-${member.id}`}
                    ref={(el) => {
                      memberBtnRefs.current[idx] = el
                    }}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    aria-controls={`v2-team-panel-${member.id}`}
                    tabIndex={active ? 0 : -1}
                    onClick={() => setSelectedId(member.id)}
                    className="group relative w-[96px] shrink-0 snap-start rounded-[14px] pb-2.5 text-left focus-visible:outline-2 focus-visible:outline-[var(--v2-accent)] focus-visible:outline-offset-2 sm:w-auto"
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
                      className={`mt-2 truncate text-[13.5px] ${
                        active ? 'font-semibold text-[var(--v2-ink)]' : 'font-medium text-[var(--v2-ink-2)]'
                      }`}
                    >
                      {member.firstName}
                    </p>
                    <p className="text-[12.5px] leading-snug text-[var(--v2-ink-3)] sm:text-[13px]">
                      {member.role}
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
    </>
  )
}
