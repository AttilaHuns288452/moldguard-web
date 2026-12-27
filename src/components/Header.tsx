import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Menu, X, ArrowRight } from 'lucide-react'
import { Logo } from './Marks'
import { OFFER } from '../content'

import { navigate, pathFor, type Page, type Location_ } from '../lib/route'
import { usePresence } from '../lib/motion'

const NAV: { id: Page; label: string }[] = [
  { id: 'features', label: 'Features' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'download', label: 'Get the app' },
]

export default function Header({ page }: { page: Location_ }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  // Header gains a frosted backing + hairline shadow once the page moves.
  // Boolean only: padding and height stay fixed, so --header-h (ResizeObserver
  // above) and anchor scroll-margin never shift mid-scroll.
  // Layout effect so a reload restored mid-page paints the frost on frame 0.
  // routechange/popstate are DEFERRED to the next frame, like ScrollProgress:
  // the new route scrolls to top after the event fires, so reading scrollY
  // synchronously would see the outgoing page's offset and stay frosted.
  const [scrolled, setScrolled] = useState(false)
  useLayoutEffect(() => {
    let frame = 0
    const update = () => { frame = 0; setScrolled(window.scrollY > 8) }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    window.addEventListener('routechange', schedule)
    window.addEventListener('popstate', schedule)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('routechange', schedule)
      window.removeEventListener('popstate', schedule)
    }
  }, [])
  // Keep the panel mounted through a short exit; `inert` on the closing panel
  // takes its links out of the tab order and the a11y tree at once, so a
  // keyboard user can never land on a link that is halfway off screen.
  const menu = usePresence(mobileOpen, 190)
  const menuBtn = useRef<HTMLButtonElement>(null)
  // keep anchor jumps clear of the sticky header, whatever height it takes
  useEffect(() => {
    const el = document.querySelector('header')
    if (!el) return
    const apply = () => document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`)
    apply()
    const ro = new ResizeObserver(apply)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Escape closes the open menu and returns focus to the control that opened it,
  // so a keyboard user is never left with focus on a link that just unmounted.
  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setMobileOpen(false)
      menuBtn.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [mobileOpen])

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-0 focus:top-0 focus:z-50 focus:rounded-br-[10px] focus:bg-deep focus:px-4 focus:py-2 focus:text-on-dark">
        Skip to content
      </a>

      <header className="site-header sticky top-0 z-40 border-b border-line bg-card" data-scrolled={scrolled ? 'true' : undefined}>
        <nav aria-label="Main" className="shell flex h-[64px] items-center gap-x-2 py-2.5 min-[380px]:gap-x-4 lg:h-auto lg:flex-nowrap lg:gap-x-6 lg:gap-y-2 lg:py-[18px]">
          <a href={pathFor('original')} onClick={(e) => { e.preventDefault(); navigate('original') }} className="flex min-h-11 shrink-0 items-center gap-2 min-[380px]:gap-[11px]" aria-label="MoldGuard original home">
            <Logo className="size-[30px] text-accent min-[380px]:size-[34px]" />
            <span className="font-display text-[15px] font-bold tracking-[-0.02em] text-ink min-[380px]:text-[1.08rem] sm:text-[1.22rem]">MoldGuard</span>
          </a>

          {/* desktop links */}
          <div className="order-3 hidden w-full basis-full gap-2 text-[13.5px] font-medium lg:order-none lg:ml-auto lg:flex lg:w-auto lg:basis-auto lg:gap-7 lg:text-[14px]">
            {NAV.map((n) => (
              <a
                key={n.id}
                href={pathFor(n.id)}
                onClick={(e) => { e.preventDefault(); navigate(n.id) }}
                aria-current={page === n.id ? 'page' : undefined}
                className="nav-grow flex min-h-11 flex-1 items-center justify-center py-2.5 text-center text-[12px] text-ink-2 transition-colors hover:text-ink min-h-11 lg:flex-none lg:justify-start lg:py-1 lg:text-[14px] lg:text-left"
              >
                {n.label}
              </a>
            ))}
            <a
              href="/v2"
              onClick={(e) => { e.preventDefault(); navigate('v2') }}
              className="nav-grow flex min-h-11 flex-1 items-center justify-center py-2.5 text-center text-[12px] text-accent transition-colors hover:text-deep lg:flex-none lg:justify-start lg:py-1 lg:text-[14px] lg:text-left"
            >
              v2 preview
            </a>
          </div>

          {/* Mobile menu toggle stays in the header. App access remains discoverable
              in the menu and footer as the secondary product experience. */}
          <button
            ref={menuBtn}
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="order-1 ml-auto grid size-11 shrink-0 place-items-center rounded-tight border border-line-hi text-deep lg:hidden"
          >
            {mobileOpen ? <X className="size-5" strokeWidth={2} /> : <Menu className="size-5" strokeWidth={2} />}
          </button>

          {/* Primary sale action. The app link stays secondary: it is a companion to
              the hardware, not the product being sold. */}
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault()
                  if (page === 'contact') {
                    document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                    document.getElementById('c-name')?.focus({ preventScroll: true })
                  } else {
                    navigate('contact')
                  }
                }}
              className="order-2 ml-auto hidden min-h-11 shrink-0 items-center gap-1.5 rounded-btn px-3 py-2.5 text-[13px] font-[650] text-white bg-accent-ink border border-accent-ink transition-colors hover:bg-deep active:scale-[.99] sm:px-4 sm:text-[14px] lg:inline-flex lg:ml-0 lg:-ml-2 lg:py-[10px]"
              >
                {OFFER.cta.label}
              </a>
        </nav>

        {menu.mounted && (
          <nav
            id="mobile-menu"
            aria-label="Mobile"
            inert={menu.closing || undefined}
            className={`menu-panel shell border-t border-line pb-4 lg:hidden ${menu.closing ? 'is-closing' : ''}`}
          >
            {NAV.map((n) => (
              <a
                key={n.id}
                href={pathFor(n.id)}
                onClick={(e) => {
                  // Close on the way out, navigate NOW: the exit animation must
                  // never sit between the tap and the route change.
                  e.preventDefault()
                  setMobileOpen(false)
                  navigate(n.id)
                }}
                aria-current={page === n.id ? 'page' : undefined}
                className={`flex min-h-12 items-center justify-between border-b border-line text-[16px] transition-colors active:text-deep ${page === n.id ? 'font-[650] text-deep' : 'text-ink-2'}`}
              >
                {n.label}
                <ArrowRight className="size-4 text-ink-3" strokeWidth={2} />
              </a>
            ))}
            <a
              href="/v2"
              onClick={(e) => {
                e.preventDefault()
                setMobileOpen(false)
                navigate('v2')
              }}
              className="flex min-h-12 items-center justify-between text-[16px] font-medium text-accent transition-colors active:text-deep"
            >
              v2 preview
              <ArrowRight className="size-4 text-accent" strokeWidth={2} />
            </a>
          </nav>
        )}
      </header>
    </>
  )
}
