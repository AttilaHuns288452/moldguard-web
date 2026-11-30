import { useState } from 'react'
import { CONTACT, CONTACT_PAGE } from '../content'
import { Reveal, LineReveal } from '../components/ui'
import { splitTitle } from '../lib/motion'
import TeamProfiles from '../components/TeamProfiles'
import { ArrowRight, Lock } from 'lucide-react'

/**
 * PDF page 4, section for section:
 *   "Let's keep your space ahead of mold."   hero
 *   "Start the conversation."                the form (Name / Email / Phone / I am a… / Message)
 *   "Prefer direct?"                         EMAIL / PHONE / QUOTE / APP
 *   "From message to quote in three steps."  01 / 02 / 03
 *   "One team. One loop."                    the team
 *   "Ready when you are."                    closing CTA
 *
 * The previous version rendered only the hero, a 3-field form and the roster under
 * the wrong label, which is why the page read as a stub. The form still composes
 * a mailto: and says so — there is no backend and it does not pretend otherwise.
 */
export default function Contact() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState('Homeowner')
  const [about, setAbout] = useState('')

  const errs = {
    name: name.trim().length === 0 ? 'Enter your name' : '',
    email: /.+@.+\..+/.test(email) ? '' : 'Enter an email we can reply to',
    about: about.trim().length === 0 ? 'Tell us about the space' : '',
  }
  const touched = { name: name.length > 0, email: email.length > 0, about: about.length > 0 }
  const valid = !errs.name && !errs.email && !errs.about
  // Google Forms endpoint. VITE_GOOGLE_FORM_ACTION is the form's formResponse
  // URL; the entry.* field ids map this form's inputs onto that form's questions.
  // When it is not configured we fall back to a mailto: so the page never
  // silently does nothing. Same pattern as the animewaifu feedback form.
  // The MoldGuard form, verified live 2026-11-19 by submitting it and reading the
  // real POST body. These ids are PUBLIC - a form id and entry ids are not secrets,
  // and anyone can read them off the rendered form - so they ship as defaults and
  // `VITE_*` only overrides them. Keeping them here means production works without
  // a build-time env dance, and the fallback is decided by real configuration
  // rather than by whichever deploy happened to have the variables set.
  const FORM_ACTION =
    (import.meta.env.VITE_GOOGLE_FORM_ACTION as string | undefined) ??
    'https://docs.google.com/forms/d/e/1FAIpQLSf4Vruzlbu0oIySPNBW33dVq05tpY9ytPglLXfUCvEMlsTyEg/formResponse'
  const ENTRY = {
    name: (import.meta.env.VITE_GOOGLE_FORM_ENTRY_NAME as string | undefined) ?? 'entry.273512640',
    // `emailAddress` is Google's built-in email collector, NOT an entry id.
    email: (import.meta.env.VITE_GOOGLE_FORM_ENTRY_EMAIL as string | undefined) ?? 'emailAddress',
    phone: (import.meta.env.VITE_GOOGLE_FORM_ENTRY_PHONE as string | undefined) ?? 'entry.1363306184',
    role: import.meta.env.VITE_GOOGLE_FORM_ENTRY_ROLE as string | undefined,
    about: (import.meta.env.VITE_GOOGLE_FORM_ENTRY_MESSAGE as string | undefined) ?? 'entry.1184808363',
  }
  const useForm = Boolean(FORM_ACTION && ENTRY.about)

  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  const mailto =
    `mailto:${CONTACT.email}?subject=${encodeURIComponent(`MoldGuard enquiry — ${name || 'website'}`)}` +
    `&body=${encodeURIComponent(`Name: ${name}\nEmail: ${email}\nPhone: ${phone || '—'}\nI am a: ${role}\n\n${about}`)}`

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    // Guard here rather than disabling the button: a disabled submit gave the
    // user no way to trigger the browser's own "this field is invalid" prompt.
    if (!valid) {
      const first = !errs.name ? (errs.email ? 'c-email' : 'c-about') : 'c-name'
      document.getElementById(first)?.focus()
      return
    }
    if (!useForm) { window.location.href = mailto; return }
    setState('sending')
    try {
      // mode:'no-cors' is what Google Forms requires from a static site: the
      // response is opaque, so success can only mean "the request left".
      await fetch(FORM_ACTION!, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          ...(ENTRY.name ? { [ENTRY.name]: name } : {}),
          ...(ENTRY.email ? { [ENTRY.email]: email } : {}),
          ...(ENTRY.phone ? { [ENTRY.phone]: phone } : {}),
          ...(ENTRY.role ? { [ENTRY.role]: role } : {}),
          // The form has no "I am a" question yet, so without this the visitor's
          // choice was silently dropped on the Forms path (it only survived in the
          // mailto fallback). Fold it into the message rather than lose it.
          ...(ENTRY.about ? { [ENTRY.about]: ENTRY.role ? about : `I am a: ${role}\n\n${about}` } : {}),
          fvv: '1', pageHistory: '0', fbzx: '0',
        }),
      })
      setState('sent')
    } catch {
      setState('error')
    }
  }

  return (
    <section id="contact" className="section band-white">
      <div className="shell">
        <div className="max-w-[720px]">
          <LineReveal
            as="h1"
            lines={splitTitle(CONTACT_PAGE.title)}
            className="max-w-[26ch] text-[clamp(2.1rem,3.9vw,3.6rem)] leading-[1.1] font-[650] text-deep"
          />
          <Reveal delay={70}>
            <p className="lede mt-3">{CONTACT_PAGE.lede}</p>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] lg:items-stretch lg:gap-10">
          {/* ── Start the conversation ── */}
          <Reveal>
            <div className="mb-4 rounded-soft border border-line-hi bg-paper-deep px-4 py-3">
      <div className="rounded-shell border border-line bg-card px-5 py-6 shadow-e1">
        <p className="text-[13px] font-[650] text-deep">What happens after you reach out</p>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2">We confirm fit, price and the written quote before you commit.</p>
      </div>
            </div>
            {state === 'sent' ? (
              <div role="status" aria-live="polite" className="rounded-soft border border-[#177069]/30 bg-[#1770690d] p-7 text-center md:p-8">
                <p className="text-[1.15rem] font-[650] text-[#177069]">Your message has been submitted.</p>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
                  The form sends the request; this page cannot confirm that the team inbox received it. We reply to {email}. If you do not hear back within two business days, email us directly at{' '}
                  <a href={`mailto:${CONTACT.email}`} className="font-[650] text-accent-ink underline-offset-2 hover:underline">{CONTACT.email}</a>.
                </p>
                <button
                  type="button"
                  onClick={() => setState('idle')}
                  className="mt-5 inline-flex min-h-11 items-center rounded-btn border border-line-hi bg-card px-5 py-2.5 text-[14px] font-semibold text-ink transition-colors hover:border-ink-3"
                >
                  Send another message
                </button>
              </div>
            ) : (
            <form
              id="contact-form"
              className="rounded-soft border border-line bg-card p-7 md:p-8"
              onSubmit={submit}
            >
              <h2 className="text-[1.15rem] font-[650] text-deep">Your room</h2>

              <div className="mt-5 space-y-4">
                <Field id="c-name" label="Name" error={touched.name ? errs.name : ''}>
                  <input id="c-name" required value={name} onChange={(e) => setName(e.target.value)}
                    placeholder="Your name" autoComplete="name" className="input"
                    aria-invalid={touched.name && !!errs.name}
                    aria-describedby={touched.name && errs.name ? 'c-name-err' : undefined} />
                </Field>
                <Field id="c-email" label="Email" error={touched.email ? errs.email : ''}>
                  <input id="c-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com" autoComplete="email" className="input"
                    aria-invalid={touched.email && !!errs.email}
                    aria-describedby={touched.email && errs.email ? 'c-email-err' : undefined} />
                </Field>
                <Field id="c-phone" label="Phone (optional)">
                  <input id="c-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
                    placeholder="09xx xxx xxxx" autoComplete="tel" className="input" />
                </Field>
                <Field id="c-role" label="I am a...">
                  <select id="c-role" value={role} onChange={(e) => setRole(e.target.value)} className="input">
                    {['Homeowner', 'Renter', 'Property manager', 'Dormitory or school', 'Other'].map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </Field>
                <Field id="c-about" label="Message" error={touched.about ? errs.about : ''}>
                  <textarea id="c-about" required rows={4} value={about} onChange={(e) => setAbout(e.target.value)}
                    placeholder="Questions about the device, app, price, setup, availability or concerns"
                    className="input resize-y"
                    aria-invalid={touched.about && !!errs.about}
                    aria-describedby={touched.about && errs.about ? 'c-about-err' : undefined} />
                </Field>
              </div>

              <>
              {state === 'error' && (
                <p role="alert" className="mt-4 rounded-tight border border-[#bf2d2a]/30 bg-[#bf2d2a0a] px-3 py-2 text-[13px] text-[#bf2d2a]">
                  That did not send. Email us directly at {CONTACT.email} and we will pick it up, or{' '}
                  <a href={`${FORM_ACTION.replace(/formResponse$/, 'viewform')}`} target="_blank" rel="noreferrer" className="font-[650] underline underline-offset-2">
                    fill in the form directly
                  </a>.
                </p>
              )}
              {/* Only disabled while sending. Disabling on invalid input trapped
                  the user: they could neither submit nor get the native
                  validation message, so the form looked dead. Submission is
                  blocked by validation instead, which explains itself. */}
              <button
                type="submit"
                disabled={state === 'sending'}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-btn bg-accent-ink px-6 py-3.5 text-[15px] font-semibold text-white transition-all hover:bg-deep active:scale-[.99] disabled:cursor-not-allowed disabled:bg-[#d7e3f2] disabled:text-[#3f5670] disabled:opacity-100"
              >
                {state === 'sending' ? 'Sending...' : 'Request a quote'}
                <ArrowRight className="size-4" strokeWidth={2} />
              </button>
              </>

              {/* This sat under an EMPTY, unsent form with a checkmark and the
                  past tense "Sent straight to..." — a false confirmation of a send,
                  directly under a disabled button. It now only states what will
                  happen when you press it. */}
              <p className="mt-3 flex max-w-[72ch] items-start gap-1.5 text-[13px] leading-relaxed text-ink-3">
                <Lock className="mt-0.5 size-3 shrink-0 text-ink-3" strokeWidth={2} />
                {useForm
                  ? 'Your request is submitted through Google Forms. Use the email option if you need to follow up.'
                  : `Opens your own mail app with the message ready, addressed to ${CONTACT.email}.`}
              </p>
            </form>
            )}
          </Reveal>

          {/* ── Prefer direct? ── */}
          <Reveal delay={80}>
            {/* The form comes first on mobile: a visitor is here to ask a question,
                share a concern, or request pricing, not only request a quote. */}
            <div className="rounded-soft border border-line bg-card p-7 md:p-8 lg:flex lg:h-full lg:flex-col">
              <h2 className="text-[1.15rem] font-[650] text-deep">{CONTACT_PAGE.directTitle}</h2>
              <ul className="mt-5 divide-y divide-line lg:flex lg:flex-1 lg:flex-col">
                <li className="py-4 lg:flex lg:flex-1 lg:flex-col lg:justify-center">
                  <p className="text-[12px] font-[650] tracking-[0.12em] text-ink-3 uppercase">Email</p>
                  <a href={`mailto:${CONTACT.email}`}
                    className="mt-1 inline-flex min-h-11 items-center text-[15px] font-[650] text-deep underline-offset-2 hover:underline">
                    {CONTACT.email}
                  </a>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-2">{CONTACT_PAGE.directNotes[0]}</p>
                </li>
                <li className="py-4 lg:flex lg:flex-1 lg:flex-col lg:justify-center">
                  <p className="text-[12px] font-[650] tracking-[0.12em] text-ink-3 uppercase">Phone</p>
                  <a href={`tel:${CONTACT.phoneHref}`}
                    className="mt-1 inline-flex min-h-11 items-center text-[15px] font-[650] text-deep underline-offset-2 hover:underline">
                    {CONTACT.phone}
                  </a>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-2">{CONTACT_PAGE.directNotes[1]}</p>
                </li>
                <li className="py-4 lg:flex lg:flex-1 lg:flex-col lg:justify-center">
                  <p className="text-[12px] font-[650] tracking-[0.12em] text-ink-3 uppercase">Quote</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-2">{CONTACT_PAGE.directNotes[2]}</p>
                </li>
                <li className="py-4 lg:flex lg:flex-1 lg:flex-col lg:justify-center">
                  <p className="text-[12px] font-[650] tracking-[0.12em] text-ink-3 uppercase">App</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
                    {CONTACT_PAGE.app.kicker} {CONTACT_PAGE.app.body}{' '}
                    <a href="/download" className="inline-flex min-h-11 items-center font-[650] text-accent-ink underline-offset-2 hover:underline">
                      {CONTACT_PAGE.app.cta}
                    </a>
                  </p>
                </li>
              </ul>
            </div>
          </Reveal>
        </div>

        {/* ── From message to quote in three steps ── */}
        <div className="mt-14 border-t border-line pt-10">
          <Reveal>
            {/* 22ch = 478px at 33.6px, but this heading needs ~517px: "reach out."
                orphaned onto a 58px final line. 26ch sets it on one line. */}
            <h2 className="max-w-[26ch] text-[clamp(1.5rem,2.8vw,2.1rem)] font-[650] text-deep">
              {CONTACT_PAGE.steps.title}
            </h2>
            <p className="mt-3 max-w-[66ch] text-[13px] leading-relaxed text-ink-3">
              {CONTACT_PAGE.steps.note}
            </p>
          </Reveal>
          <ol className="mt-6 grid gap-px overflow-hidden rounded-soft border border-line bg-line md:grid-cols-3">
            {CONTACT_PAGE.steps.items.map((s2, i) => (
              <Reveal as="li" key={s2.n} delay={i * 60}>
                <div className="h-full bg-card px-5 py-5">
                  <span className="measure text-[12px] tracking-[0.14em] text-accent">{s2.n}</span>
                  <h3 className="mt-1.5 text-[15px] font-[650] text-deep">{s2.title}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-ink-2">{s2.body}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>

        {/* ── Meet the team (secondary credibility) ── */}
        <div className="mt-14 border-t border-line pt-10">
          <Reveal>
            <h2 className="max-w-[24ch] text-[clamp(1.5rem,2.8vw,2.1rem)] font-[650] text-deep">
              Meet the team
            </h2>
            <p className="mt-2 max-w-[62ch] text-[15px] leading-relaxed text-ink-2">{CONTACT_PAGE.teamLede}</p>
          </Reveal>
          <TeamProfiles />
        </div>

        {/* ── Want to see if it fits? ── */}
        <Reveal>
          <div className="mt-14 flex flex-wrap items-center justify-between gap-6 rounded-shell border border-line bg-paper-deep px-7 py-8 md:px-10">
            <div>
              <h2 className="text-[clamp(1.5rem,2.8vw,2.1rem)] font-[650] text-deep">{CONTACT_PAGE.closing.title}</h2>
              <p className="mt-1.5 text-[1rem] text-ink-2">One message starts the conversation.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href="/contact"
                onClick={(e) => { e.preventDefault(); document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); document.getElementById('c-name')?.focus({ preventScroll: true }) }}
                className="inline-flex items-center rounded-btn bg-accent-ink px-6 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-deep"
              >
                {CONTACT_PAGE.closing.primary}
              </a>
              <a href="/download" onClick={(e) => { e.preventDefault(); window.history.pushState({}, '', '/download'); window.dispatchEvent(new Event('routechange')) }} className="inline-flex items-center rounded-btn border border-line-hi bg-card px-6 py-3 text-[15px] font-semibold text-ink transition-colors hover:border-ink-3">
                View the app
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="text-[13px] font-[650] text-ink">{label}</label>
      <div className="mt-1.5">{children}</div>
      {error ? (
        <p id={`${id}-err`} className="mt-1.5 text-[12px] text-[#c0392b]">{error}</p>
      ) : null}
    </div>
  )
}
