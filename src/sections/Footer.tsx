import { CONTACT, OFFER } from '../content'
import { Logo } from '../components/Marks'

const LINKS = [
  { href: '/features', label: 'Features' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/contact', label: 'Contact' },
  // The footer keeps app access discoverable without presenting it as a live
  // store destination. No store listing exists yet.
  { href: '/download', label: 'App access (by request)' },
]

export default function Footer() {
  return (
    <footer className="band-dark border-t border-[#eaf2fc1f]">
      <div className="shell grid gap-10 py-12 md:grid-cols-3">
        <div className="max-w-[280px]">
          <span className="flex items-center gap-2.5">
            <Logo className="size-[34px] text-on-dark" />
            <span className="font-display text-[1.22rem] font-bold tracking-[-0.02em] text-on-dark">MoldGuard</span>
          </span>
          <p className="mt-1.5 text-[14px] text-on-dark-2">Room monitoring &amp; automatic dehumidification</p>
          <p className="mt-1 text-[12.5px] text-on-dark-2">{OFFER.priceLabel}: {OFFER.price}</p>
        </div>

        <nav aria-label="Footer" className="grid gap-2 text-[14px]">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="inline-flex min-h-11 items-center py-1 text-on-dark-2 transition-colors hover:text-on-dark">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="grid gap-2 text-[14px]">
          <a href={`mailto:${CONTACT.email}`} className="inline-flex min-h-11 items-center py-1 text-on-dark-2 transition-colors hover:text-on-dark">
            {CONTACT.email}
          </a>
          <a href={`tel:${CONTACT.phoneHref}`} className="inline-flex min-h-11 items-center py-1 text-on-dark-2 transition-colors hover:text-on-dark">
            {CONTACT.phone}
          </a>
        </div>
      </div>

      <div className="shell flex flex-wrap items-end justify-between gap-x-10 gap-y-3 border-t border-[#eaf2fc1f] py-6 text-[12px] leading-relaxed tracking-[0.1em] text-on-dark-2 uppercase">
        <div className="grid gap-1.5">
          <span>&copy; {CONTACT.year} MoldGuard Team</span>
          <span className="max-w-[46ch] normal-case tracking-normal text-[12px]">{CONTACT.disclaimer}</span>
        </div>
        {/* Data statement instead of inventing Privacy/Terms pages: the form has
            no backend, so there is no stored personal data to write a policy
            about. This states what actually happens, which is the trust signal a
            legal-link row would otherwise stand in for. */}
        <span>We use only what you send us, to reply to you.</span>
      </div>
    </footer>
  )
}
