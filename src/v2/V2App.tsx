import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion, useScroll, useSpring } from 'motion/react'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { Logo } from '../components/Marks'
import { CONTACT } from '../content'
import { navigate } from '../lib/route'
import V2Hero from './V2Hero'
import ProductFilm from './ProductFilm'
import V2CapabilitiesAndLoop from './V2CapabilitiesAndLoop'
import RiskSimulator from './RiskSimulator'
import HardwareExplorer from './HardwareExplorer'
import AppShowcase from './AppShowcase'
import ClosedLoopAndFit from './ClosedLoopAndFit'
import FeedbackAndTeam from './FeedbackAndTeam'
import './v2.css'

const NAV_LINKS = [
  { id: 'v2-features', label: 'Features' },
  { id: 'v2-simulator', label: 'Risk Lab' },
  { id: 'v2-hardware', label: 'Hardware' },
  { id: 'v2-app', label: 'App' },
  { id: 'v2-compare', label: 'Compare' },
]

export default function V2App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [activeNav, setActiveNav] = useState<string>('')
  const [feedbackMessage, setFeedbackMessage] = useState('')
  const [roomSelection, setRoomSelection] = useState<{ label: string; nonce: number }>({
    label: 'Bedroom',
    nonce: 0,
  })

  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 280, damping: 32, restDelta: 0.001 })

  useEffect(() => {
    const prev = document.documentElement.style.scrollPaddingTop
    document.documentElement.style.scrollPaddingTop = '0px'
    return () => {
      document.documentElement.style.scrollPaddingTop = prev
    }
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const ids = [...NAV_LINKS.map((l) => l.id), 'v2-top', 'v2-rooms', 'v2-film', 'v2-own', 'v2-feedback']
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el))
    if (!elements.length) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)
        const id = visible[0]?.target.id
        if (!id) return
        if (id === 'v2-top' || id === 'v2-rooms' || id === 'v2-film' || id === 'v2-own' || id === 'v2-feedback') {
          setActiveNav('')
        } else {
          setActiveNav(id)
        }
      },
      { rootMargin: '-22% 0px -56% 0px', threshold: [0.08, 0.3, 0.55] },
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  const jumpTo = useCallback((id: string) => {
    setMenuOpen(false)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  const handleSelectRoomPreset = useCallback(
    (presetLabel: string) => {
      setRoomSelection((prev) => ({ label: presetLabel, nonce: prev.nonce + 1 }))
      jumpTo('v2-simulator')
    },
    [jumpTo],
  )

  const handleSendFitToFeedback = useCallback(
    (summary: string) => {
      setFeedbackMessage(summary)
      jumpTo('v2-feedback')
      window.setTimeout(() => {
        const area = document.getElementById('v2-about') as HTMLTextAreaElement | null
        if (area) {
          area.focus({ preventScroll: true })
          area.setSelectionRange(area.value.length, area.value.length)
        }
      }, 450)
    },
    [jumpTo],
  )

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <MotionConfig reducedMotion="user">
      <div className="mg-v2">
        <a
          href="#v2-main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[8px] focus:bg-[#15385e] focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>

        {/* Cobalt scroll progress hairline */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX }}
          className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-[#1d4ed8]"
        />

        {/* Strict 3-zone Top Bar */}
        <header
          className={`sticky top-0 z-40 transition-colors duration-200 ${
            scrolled
              ? 'border-b border-[#d5e2f0] bg-[#f7fbff]/95 backdrop-blur-md'
              : 'border-b border-transparent bg-[#f7fbff]'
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
              className="inline-flex items-center gap-2 font-display text-[19px] font-bold tracking-[-0.025em] text-[#15385e] whitespace-nowrap shrink-0"
            >
              <Logo className="size-[25px] text-[#1d4ed8]" />
              MoldGuard
            </a>

            <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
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
                    className={`relative py-2 text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      isActive ? 'text-[#15385e]' : 'text-[#425a75] hover:text-[#15385e]'
                    }`}
                  >
                    {link.label}
                    {isActive && (
                      <motion.span
                        layoutId="v2-nav-underline"
                        transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#1d4ed8]"
                      />
                    )}
                  </a>
                )
              })}
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault()
                  navigate('home')
                }}
                className="hidden min-h-[40px] items-center gap-1 text-[13.5px] font-medium text-[#425a75] whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-[#15385e] hover:underline md:inline-flex"
              >
                Original site
                <ArrowUpRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => jumpTo('v2-feedback')}
                className="hidden min-h-[40px] items-center rounded-[9px] bg-[#1d4ed8] px-4 py-2 text-[13.5px] font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#15385e] md:inline-flex"
              >
                Share feedback
              </button>

              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                className="grid size-11 place-items-center rounded-[9px] border border-[#d5e2f0] text-[#15385e] md:hidden"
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
                transition={{ duration: 0.18 }}
                aria-label="Mobile navigation"
                className="v2-shell border-t border-[#d5e2f0] bg-[#f7fbff] py-3 md:hidden"
              >
                <div className="flex flex-col divide-y divide-[#d5e2f0]">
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
                    href="#v2-feedback"
                    onClick={(e) => {
                      e.preventDefault()
                      jumpTo('v2-feedback')
                    }}
                    className="flex min-h-[46px] items-center text-[15px] font-medium text-[#15385e]"
                  >
                    FAQ &amp; team
                  </a>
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
                    <ArrowUpRight className="size-4 text-[#425a75]" strokeWidth={2} aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => jumpTo('v2-feedback')}
                    className="mt-3 min-h-[46px] w-full rounded-[10px] bg-[#1d4ed8] px-4 py-2.5 text-[14.5px] font-medium text-white"
                  >
                    Share feedback
                  </button>
                </div>
              </motion.nav>
            )}
          </AnimatePresence>
        </header>

        <main id="v2-main" tabIndex={-1}>
          <V2Hero onJump={jumpTo} onSelectRoomPreset={handleSelectRoomPreset} />
          <ProductFilm />
          <V2CapabilitiesAndLoop />
          <RiskSimulator key={roomSelection.nonce} initialPreset={roomSelection.label} />
          <HardwareExplorer />
          <AppShowcase />
          <ClosedLoopAndFit
            onSendFitToFeedback={handleSendFitToFeedback}
            onJumpFeedback={() => jumpTo('v2-feedback')}
          />
          <FeedbackAndTeam about={feedbackMessage} onAboutChange={setFeedbackMessage} />
        </main>

        <footer className="v2-dark bg-[#0f2747] py-14 text-[#cbd5e1]">
          <div className="v2-shell">
            <div className="flex flex-col gap-8 border-b border-[#eaf2fc]/14 pb-10 md:flex-row md:items-start md:justify-between">
              <div className="max-w-[380px]">
                <p className="inline-flex items-center gap-2 font-display text-[20px] font-bold text-white">
                  <Logo className="size-6 text-[#93c5fd]" />
                  MoldGuard
                </p>
                <p className="mt-3 text-[14px] leading-relaxed text-[#a8bcd4]">
                  Quiet environmental sensing and automatic dehumidification for one small enclosed room.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#c3d3e7]">
                  <a
                    href={`mailto:${CONTACT.email}`}
                    className="underline-offset-4 transition-colors hover:text-white hover:underline"
                  >
                    {CONTACT.email}
                  </a>
                  <span aria-hidden="true" className="text-[#8ea5c0]">·</span>
                  <a
                    href={`tel:${CONTACT.phoneHref}`}
                    className="v2-tabular underline-offset-4 transition-colors hover:text-white hover:underline"
                  >
                    {CONTACT.phone}
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-[14px]">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.id}
                    href={`#${link.id}`}
                    onClick={(e) => {
                      e.preventDefault()
                      jumpTo(link.id)
                    }}
                    className="inline-flex min-h-[40px] items-center text-[#a8bcd4] transition-colors hover:text-white"
                  >
                    {link.label}
                  </a>
                ))}
                <a
                  href="#v2-feedback"
                  onClick={(e) => {
                    e.preventDefault()
                    jumpTo('v2-feedback')
                  }}
                  className="inline-flex min-h-[40px] items-center text-[#a8bcd4] transition-colors hover:text-white"
                >
                  FAQ
                </a>
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault()
                    navigate('home')
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1 font-medium text-white underline-offset-4 hover:underline"
                >
                  Open original site
                  <ArrowUpRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2 text-[12.5px] text-[#8ea5c0] sm:flex-row sm:items-center sm:justify-between">
              <p>
                © {CONTACT.year} MoldGuard
                <span className="mx-2" aria-hidden="true">·</span>
                {CONTACT.disclaimer}
              </p>
              <p>Isolated redesign preview · /v2</p>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  )
}
