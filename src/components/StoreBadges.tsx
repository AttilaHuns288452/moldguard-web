import { ArrowRight } from 'lucide-react'
import { navigate } from '../lib/route'

/**
 * Honest distribution state. No Google Play or App Store listing is live yet,
 * so the page explains the access path instead of rendering dead store badges.
 */
export default function StoreBadges() {
  return (
    <div className="rounded-soft border border-line bg-paper-deep p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12px] font-[650] tracking-[0.1em] text-ink-3 uppercase">App distribution</p>
        <span className="rounded-full border border-line-hi bg-card px-3 py-1 text-[12px] font-[650] text-ink-2">Store listings not live</span>
      </div>
      <p className="mt-3 max-w-[54ch] text-[15px] leading-relaxed text-ink-2">
        The companion app is sent by the team with the device. Google Play and App Store links will be added here when the listings exist.
      </p>
      <a
        href="/contact"
        onClick={(e) => { e.preventDefault(); navigate('contact') }}
        className="mt-4 inline-flex min-h-11 items-center gap-2 text-[14px] font-[650] text-accent-ink underline-offset-2 hover:underline"
      >
        Request a quote
        <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
      </a>
    </div>
  )
}
