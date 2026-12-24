import { useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion, useScroll, useSpring } from 'motion/react'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { Logo } from '../components/Marks'
import type { PartId } from '../components/parts'
import { CONTACT, type Band } from '../content'
import { navigate } from '../lib/route'
import { prefersReducedMotion } from '../lib/motion'
import V2Hero from './V2Hero'
import RiskSimulator from './RiskSimulator'
import ProductFilm from './ProductFilm'
import HardwareExplorer, { type HardwareExternalFocus } from './HardwareExplorer'
import AppShowcase from './AppShowcase'
import ClosedLoopAndFit from './ClosedLoopAndFit'
import FeedbackAndTeam from './FeedbackAndTeam'
import './v2.css'

const NAV_LINKS = [
  { id: 'v2-simulator', label: 'Risk Lab' },
  { id: 'v2-film', label: 'Film' },
  { id: 'v2-hardware', label: 'Hardware' },
  { id: 'v2-app', label: 'App' },
  { id: 'v2-compare', label: 'Compare' },
] as const

export default function V2App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [activeNav, setActiveNav] = useState<string>('')
  const [about, setAbout] = useState('')
  const [activeRiskBand, setActiveRiskBand] = useState<Band>('Safe')
  const [activeRiskIndex, setActiveRiskIndex] = useState<number>(38)
  const [hardwareFocus, setHardwareFocus] = useState<HardwareExternalFocus | null>(null)

  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 280, damping: 34, restDelta: 0.001 })

  // Document title, canonical, and robots meta are managed centrally by applyHead(page) in App.tsx.

  // Header surface transition: deep marine navy seamless over hero -> crisp airy paper on scroll
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 560)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Active nav highlight synced to section visibility
  useEffect(() => {
    const ids = NAV_LINKS.map((l) => l.id)
    const els = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el))
    if (!els.length) return

    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (hit) setActiveNav(hit.target.id)
      },
      { rootMargin: '-32% 0px -52% 0px', threshold: [0.05, 0.25, 0.5] },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  const jumpTo = (id: string) => {
    setMenuOpen(false)
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }

  const handleSendFit = (summary: string) => {
    setAbout(summary)
    jumpTo('v2-feedback')
    window.setTimeout(() => {
      const box = document.getElementById('v2-about') as HTMLTextAreaElement | null
      box?.focus()
    }, 450)
  }

  const handleInspectFromFilm = (stepIndex: number, partId?: PartId | null) => {
    setHardwareFocus((prev) => ({
      stepIndex,
      partId: partId ?? null,
      seq: (prev?.seq ?? 0) + 1,
    }))
    jumpTo('v2-hardware')
  }

  const darkHeader = !scrolled && !menuOpen

  return (
    <MotionConfig reducedMotion="user">
      <div className="mg-v2">
        <a
          href="#v2-main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-[4px] focus:bg-[#15385e] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Skip to content
        </a>

        {/* Hairline scroll progress rule */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX }}
          className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-[#1d4ed8]"
        />

        {/* Strict 3-Zone Top Bar — adapts seamlessly from Deep Marine Hero to Crisp Ice Paper */}
        <header
          className={`sticky top-0 z-40 border-b transition-colors duration-200 ${
            darkHeader
              ? 'v2-dark border-[#eaf2fc]/14 bg-[#0f2747] text-[#eaf2fc]'
              : 'border-[#d5e2f0] bg-[#f7fbff] text-[#15385e]'
          }`}
        >
          <div className="v2-shell flex h-[64px] items-center justify-between gap-8">
            <a
              href="#v2-top"
              onClick={(e) => {
                e.preventDefault()
                setActiveNav('')
                jumpTo('v2-top')
              }}
              className={`inline-flex min-h-[44px] items-center gap-2 font-display text-[19px] font-bold tracking-[-0.03em] whitespace-nowrap shrink-0 transition-colors ${
                darkHeader ? 'text-white' : 'text-[#15385e]'
              }`}
            >
              <Logo className="size-[23px]" />
              MoldGuard
            </a>

            <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
              {NAV_LINKS.map((link) => {
                const isActive = activeNav === link.id
                return (
                  <a
                    key={link.id}
                    href={`#${link.id}`}
                    aria-current={isActive ? 'location' : undefined}
                    onClick={(e) => {
                      e.preventDefault()
                      setActiveNav(link.id)
                      jumpTo(link.id)
                    }}
                    className={`relative inline-flex min-h-[44px] items-center px-1 text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      darkHeader
                        ? isActive
                          ? 'text-white'
                          : 'text-[#c3d3e7] hover:text-white'
                        : isActive
                          ? 'text-[#15385e]'
                          : 'text-[#425a75] hover:text-[#15385e]'
                    }`}
                  >
                    {link.label}
                    {isActive && (
                      <motion.span
                        layoutId="v2-nav-underline"
                        transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                        className={`absolute inset-x-0 bottom-1.5 h-[2px] ${
                          darkHeader ? 'bg-[#93c5fd]' : 'bg-[#1d4ed8]'
                        }`}
                      />
                    )}
                  </a>
                )
              })}
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault()
                  navigate('home')
                }}
                className={`inline-flex min-h-[44px] items-center gap-1 border-l pl-5 text-[13.5px] font-medium whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:underline ${
                  darkHeader
                    ? 'border-[#eaf2fc]/18 text-[#c3d3e7] hover:text-white'
                    : 'border-[#d5e2f0] text-[#425a75] hover:text-[#15385e]'
                }`}
              >
                Original site
                <ArrowUpRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </a>
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => jumpTo('v2-feedback')}
                className={`hidden min-h-[44px] items-center rounded-[4px] px-4 py-2 text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors md:inline-flex ${
                  darkHeader
                    ? 'bg-white text-[#15385e] hover:bg-[#eaf2fc]'
                    : 'bg-[#15385e] text-white hover:bg-[#1d4ed8]'
                }`}
              >
                Share feedback
              </button>

              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                className={`grid size-11 place-items-center rounded-[4px] border md:hidden ${
                  darkHeader
                    ? 'border-[#eaf2fc]/25 text-[#eaf2fc]'
                    : 'border-[#b5cae2] text-[#15385e]'
                }`}
              >
                {menuOpen ? <X className="size-5" strokeWidth={2} /> : <Menu className="size-5" strokeWidth={2} />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {menuOpen && (
              <motion.nav
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.16 }}
                aria-label="Mobile navigation"
                className="v2-shell border-t border-[#d5e2f0] bg-[#f7fbff] py-3 text-[#15385e] md:hidden"
              >
                <div className="flex flex-col divide-y divide-[#e3ecf7]">
                  {NAV_LINKS.map((link) => (
                    <a
                      key={link.id}
                      href={`#${link.id}`}
                      onClick={(e) => {
                        e.preventDefault()
                        jumpTo(link.id)
                      }}
                      className="flex min-h-[46px] items-center text-[15px] font-medium text-[#15385e]"
                    >
                      {link.label}
                    </a>
                  ))}
                  <a
                    href="/"
                    onClick={(e) => {
                      e.preventDefault()
                      setMenuOpen(false)
                      navigate('home')
                    }}
                    className="flex min-h-[46px] items-center justify-between text-[15px] font-medium text-[#425a75]"
                  >
                    Original site
                    <ArrowUpRight className="size-4" strokeWidth={2} aria-hidden="true" />
                  </a>
                  <div className="pt-3 pb-1">
                    <button
                      type="button"
                      onClick={() => jumpTo('v2-feedback')}
                      className="inline-flex min-h-[46px] w-full items-center justify-center rounded-[4px] bg-[#1d4ed8] px-4 text-[14.5px] font-medium text-white"
                    >
                      Share feedback
                    </button>
                  </div>
                </div>
              </motion.nav>
            )}
          </AnimatePresence>
        </header>

        <main id="v2-main" tabIndex={-1}>
          {/* 1. Deep Marine Full-Viewport Hardware Studio Hero */}
          <V2Hero
            riskBand={activeRiskBand}
            riskIndex={activeRiskIndex}
            onJumpFeedback={() => jumpTo('v2-feedback')}
            onJumpLab={() => jumpTo('v2-simulator')}
            onJumpHardware={() => jumpTo('v2-hardware')}
            onJumpFilm={() => jumpTo('v2-film')}
          />

          {/* 2. Airy Ice Paper: Live Psychrometric Risk Lab + 30-Day Log + Problem Truths */}
          <RiskSimulator
            onBandChange={(band, idx) => {
              setActiveRiskBand(band)
              if (typeof idx === 'number') setActiveRiskIndex(idx)
            }}
          />

          {/* 3. Deep Navy Cinema: Upgraded 20s Hardware Film + 4-Stage Closed Loop Matrix */}
          <ProductFilm onInspectHardware={handleInspectFromFilm} />

          {/* 4. Pure Gallery White: Daylight 3D Hardware Dissection & 12-Part Matrix */}
          <HardwareExplorer riskBand={activeRiskBand} externalFocus={hardwareFocus} />

          {/* 5. Ice-Blue Paper: Companion App + Placement */}
          <AppShowcase />

          {/* 6. Gallery White Comparison + Room Fit Check + Deep Navy Ownership Manifesto */}
          <ClosedLoopAndFit
            onSendFitToFeedback={handleSendFit}
            onJumpFeedback={() => jumpTo('v2-feedback')}
          />

          {/* 7. Airy Ice Paper: Searchable FAQ + Validated Feedback Form + Team */}
          <FeedbackAndTeam about={about} onAboutChange={setAbout} />
        </main>

        <footer className="border-t border-[#d5e2f0] bg-[#eaf2fc] py-10">
          <div className="v2-shell flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-display text-[17px] font-bold text-[#15385e]">
                <Logo className="size-5" />
                <span>MoldGuard</span>
              </div>
              <p className="text-[13px] text-[#425a75]">{CONTACT.disclaimer}</p>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13.5px] font-medium text-[#425a75]">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(e) => {
                    e.preventDefault()
                    jumpTo(link.id)
                  }}
                  className="inline-flex min-h-[44px] items-center hover:text-[#15385e]"
                >
                  {link.label}
                </a>
              ))}
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault()
                  navigate('home')
                }}
                className="inline-flex min-h-[44px] items-center gap-1 text-[#15385e] underline-offset-4 hover:text-[#1d4ed8] hover:underline"
              >
                Original site
                <ArrowUpRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </a>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  )
}
