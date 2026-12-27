import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { AnimatePresence, MotionConfig, motion, useScroll, useSpring } from 'motion/react'
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react'
import { Logo } from '../components/Marks'
import type { PartId } from '../components/parts'
import { CONTACT, OFFER, type Band } from '../content'
import { navigate } from '../lib/route'
import { prefersReducedMotion, useReducedMotion } from '../lib/motion'
import { simulateRoomRisk } from './riskModel'
import V2Hero from './V2Hero'
import RiskSimulator from './RiskSimulator'
import ProductFilm from './ProductFilm'
import HardwareExplorer, { type HardwareExternalFocus } from './HardwareExplorer'
import AppShowcase from './AppShowcase'
import ClosedLoopAndFit from './ClosedLoopAndFit'
import FeedbackAndTeam from './FeedbackAndTeam'
import './v2.css'

export type V2Theme = 'light' | 'dark'

export type V2LiveTelemetry = {
  rh: number
  tempC: number
  hours: number
  riskIndex: number
  riskBand: Band
  dewPointC: number
  dewSpreadC: number
  dehumidifierState: string
  tankStatus: string
  presetLabel: string
  roomName: string
}

const DEFAULT_SIM = simulateRoomRisk(55, 28, 2, 'Bedroom')
const DEFAULT_TELEMETRY: V2LiveTelemetry = {
  rh: 55,
  tempC: 28,
  hours: 2,
  riskIndex: DEFAULT_SIM.index,
  riskBand: DEFAULT_SIM.band,
  dewPointC: DEFAULT_SIM.dewPointC,
  dewSpreadC: DEFAULT_SIM.dewSpreadC,
  dehumidifierState: DEFAULT_SIM.dehumidifier,
  tankStatus: DEFAULT_SIM.tankStatus,
  presetLabel: 'Bedroom',
  roomName: 'Bedroom',
}

const THEME_STORAGE_KEY = 'mg-v2-theme'

const NAV_LINKS = [
  { id: 'v2-simulator', label: 'Risk Lab' },
  { id: 'v2-hardware', label: 'Hardware' },
  { id: 'v2-app', label: 'App' },
  { id: 'v2-compare', label: 'Compare' },
] as const

function readInitialTheme(): V2Theme {
  if (typeof window === 'undefined') return 'light'
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    // Storage unavailable
  }
  return 'light'
}

export default function V2App() {
  const [theme, setTheme] = useState<V2Theme>(readInitialTheme)
  const [menuOpen, setMenuOpen] = useState(false)
  const [filmOpen, setFilmOpen] = useState(false)
  const [activeNav, setActiveNav] = useState<string>('')
  const [about, setAbout] = useState('')
  const [telemetry, setTelemetry] = useState<V2LiveTelemetry>(DEFAULT_TELEMETRY)
  const [hardwareFocus, setHardwareFocus] = useState<HardwareExternalFocus | null>(null)
  const [feedbackResetSeq, setFeedbackResetSeq] = useState(0)
  const menuBtnRef = useRef<HTMLButtonElement | null>(null)
  const lastFilmTriggerRef = useRef<HTMLElement | null>(null)
  const scrollLockUntilRef = useRef(0)
  const reducedMotion = useReducedMotion()

  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 280, damping: 34, restDelta: 0.001 })

  useEffect(() => {
    document.documentElement.dataset.v2Theme = theme
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Ignore storage errors
    }
  }, [theme])

  useEffect(() => {
    return () => {
      delete document.documentElement.dataset.v2Theme
    }
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
        menuBtnRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  // Deterministic active nav scroll-spy
  useEffect(() => {
    const navIdSet = new Set<string>(NAV_LINKS.map((l) => l.id))
    const orderedIds = [
      'v2-top',
      'v2-simulator',
      'v2-hardware',
      'v2-app',
      'v2-compare',
      'v2-own',
      'v2-feedback',
    ]

    let rafId = 0
    const syncScrollState = () => {
      if (Date.now() < scrollLockUntilRef.current) return
      if (window.scrollY < 120) {
        setActiveNav('')
      } else {
        const cutoff = 180
        let current = ''
        for (const id of orderedIds) {
          const el = document.getElementById(id)
          if (!el) continue
          if (el.getBoundingClientRect().top <= cutoff) {
            current = id
          }
        }
        setActiveNav(navIdSet.has(current) ? current : '')
      }
    }

    const scheduleSync = () => {
      if (rafId) return
      rafId = window.requestAnimationFrame(() => {
        rafId = 0
        syncScrollState()
      })
    }

    syncScrollState()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleSync) : null
    ro?.observe(document.body)
    window.addEventListener('scroll', scheduleSync, { passive: true })
    window.addEventListener('resize', scheduleSync, { passive: true })
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      ro?.disconnect()
      window.removeEventListener('scroll', scheduleSync)
      window.removeEventListener('resize', scheduleSync)
    }
  }, [theme])

  const toggleTheme = (e: MouseEvent<HTMLButtonElement>) => {
    const next: V2Theme = theme === 'light' ? 'dark' : 'light'
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> }
    }
    if (prefersReducedMotion() || !doc.startViewTransition) {
      setTheme(next)
      return
    }
    const rect = e.currentTarget.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    const maxR = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )
    const root = document.documentElement
    root.style.setProperty('--v2-iris-x', `${x}px`)
    root.style.setProperty('--v2-iris-y', `${y}px`)
    root.style.setProperty('--v2-iris-r', `${maxR}px`)

    root.classList.add('v2-theme-switching')
    const vt = doc.startViewTransition(() => {
      flushSync(() => {
        setTheme(next)
      })
    })
    vt.finished.finally(() => {
      root.classList.remove('v2-theme-switching')
    })
  }

  const jumpTo = (id: string) => {
    setMenuOpen(false)
    if (NAV_LINKS.some((l) => l.id === id)) {
      setActiveNav(id)
      scrollLockUntilRef.current = Date.now() + 650
    }
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }

  const openFilm = (triggerEl?: HTMLElement | null) => {
    setMenuOpen(false)
    if (triggerEl) lastFilmTriggerRef.current = triggerEl
    setFilmOpen(true)
  }

  const closeFilm = () => {
    setFilmOpen(false)
    const trigger = lastFilmTriggerRef.current
    if (trigger && trigger.isConnected) {
      window.setTimeout(() => trigger.focus({ preventScroll: true }), 0)
    }
  }

  const handleInspectFromFilm = (stepIndex: number, partId?: PartId | null) => {
    setFilmOpen(false)
    setHardwareFocus((prev) => ({
      stepIndex,
      partId: partId ?? null,
      seq: (prev?.seq ?? 0) + 1,
    }))
    jumpTo('v2-hardware')
  }

  const handleSendFit = (summary: string) => {
    setAbout(summary)
    setFeedbackResetSeq((n) => n + 1)
    jumpTo('v2-feedback-form')
    window.setTimeout(() => {
      const box = document.getElementById('v2-about') as HTMLTextAreaElement | null
      box?.focus({ preventScroll: true })
    }, 500)
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="mg-v2" data-theme={theme}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-[10px] focus:bg-[var(--v2-inv-bg)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--v2-inv-ink)]"
        >
          Skip to content
        </a>

        {/* Hairline scroll progress rule */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: reducedMotion ? scrollYProgress : scaleX }}
          className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-[var(--v2-accent)]"
        />

        {/* 3-Zone Architectural Header */}
        <header className="sticky top-0 z-40 border-b border-[var(--v2-line)] bg-[var(--v2-header-bg)] text-[var(--v2-ink)] backdrop-blur-md transition-colors duration-200">
          <div className="v2-shell flex h-[66px] items-center justify-between gap-4 lg:gap-6">
            <a
              href="#v2-top"
              onClick={(e) => {
                e.preventDefault()
                setActiveNav('')
                jumpTo('v2-top')
              }}
              className="inline-flex min-h-[44px] items-center gap-2 font-display text-[19px] font-bold tracking-[-0.03em] text-[var(--v2-ink)] whitespace-nowrap shrink-0"
            >
              <Logo className="size-[22px]" />
              MoldGuard
            </a>

            <nav aria-label="Primary navigation" className="hidden items-center gap-5 lg:flex xl:gap-7">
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
                    className={`relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-2 text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? 'text-[var(--v2-ink)]'
                        : 'text-[var(--v2-ink-2)] hover:text-[var(--v2-ink)]'
                    }`}
                  >
                    {link.label}
                    {isActive && (
                      <motion.span
                        layoutId="v2-nav-underline"
                        transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                        className="absolute inset-x-0 bottom-1.5 h-[2px] rounded-full bg-[var(--v2-accent)]"
                      />
                    )}
                  </a>
                )
              })}
              <button
                type="button"
                onClick={(e) => openFilm(e.currentTarget)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-2 text-[14px] font-medium text-[var(--v2-ink-2)] whitespace-nowrap shrink-0 transition-colors hover:text-[var(--v2-ink)]"
              >
                Film
              </button>
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault()
                  navigate('home')
                }}
                className="inline-flex min-h-[44px] items-center gap-1 border-l border-[var(--v2-line)] pl-5 text-[14px] font-medium text-[var(--v2-ink-2)] whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-[var(--v2-ink)] hover:underline"
              >
                Original site
                <ArrowUpRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </a>
            </nav>

            <div className="flex items-center gap-2.5 shrink-0">
              <motion.button
                type="button"
                whileTap={{ scale: 0.93 }}
                onClick={toggleTheme}
                aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
                title={theme === 'light' ? 'Dark mode' : 'Light mode'}
                className="grid size-11 place-items-center overflow-hidden rounded-[10px] border border-[var(--v2-line-hi)] bg-[var(--v2-card)] text-[var(--v2-ink)] transition-colors hover:border-[var(--v2-ink)]"
              >
                {theme === 'light' ? (
                  <Moon className="size-4" strokeWidth={1.9} aria-hidden="true" />
                ) : (
                  <Sun className="size-4" strokeWidth={1.9} aria-hidden="true" />
                )}
              </motion.button>

              <button
                type="button"
                onClick={() => jumpTo('v2-feedback-form')}
                className="hidden min-h-[44px] items-center rounded-[10px] bg-[var(--v2-inv-bg)] px-4 py-2 text-[13.5px] font-medium text-[var(--v2-inv-ink)] whitespace-nowrap shrink-0 transition-colors hover:bg-[var(--v2-accent-btn)] hover:text-white lg:inline-flex"
              >
                {OFFER.cta.label}
              </button>

              <button
                ref={menuBtnRef}
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-controls="v2-mobile-nav"
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                className="grid size-11 place-items-center rounded-[10px] border border-[var(--v2-line-hi)] text-[var(--v2-ink)] lg:hidden"
              >
                {menuOpen ? <X className="size-5" strokeWidth={2} /> : <Menu className="size-5" strokeWidth={2} />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {menuOpen && (
              <>
                <div
                  aria-hidden="true"
                  onClick={() => setMenuOpen(false)}
                  className="fixed inset-x-0 top-[67px] bottom-0 z-30 bg-[#0c1a2e]/25 lg:hidden"
                />
                <motion.nav
                  id="v2-mobile-nav"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.14 }}
                  aria-label="Mobile navigation"
                  className="v2-shell relative z-40 border-t border-[var(--v2-line)] bg-[var(--v2-bg-hero)] py-3 text-[var(--v2-ink)] lg:hidden"
                >
                  <div className="flex flex-col divide-y divide-[var(--v2-line)]">
                    {NAV_LINKS.map((link) => {
                      const isActive = activeNav === link.id
                      return (
                        <a
                          key={link.id}
                          href={`#${link.id}`}
                          aria-current={isActive ? 'location' : undefined}
                          onClick={(e) => {
                            e.preventDefault()
                            jumpTo(link.id)
                          }}
                          className={`flex min-h-[46px] items-center text-[15px] ${
                            isActive ? 'font-semibold text-[var(--v2-accent)]' : 'font-medium text-[var(--v2-ink)]'
                          }`}
                        >
                          {link.label}
                        </a>
                      )
                    })}
                    <button
                      type="button"
                      onClick={(e) => openFilm(e.currentTarget)}
                      className="flex min-h-[46px] w-full items-center text-left text-[15px] font-medium text-[var(--v2-ink)]"
                    >
                      Film (20s)
                    </button>
                    <a
                      href="/"
                      onClick={(e) => {
                        e.preventDefault()
                        setMenuOpen(false)
                        navigate('home')
                      }}
                      className="flex min-h-[46px] items-center justify-between text-[15px] font-medium text-[var(--v2-ink-2)]"
                    >
                      Original site
                      <ArrowUpRight className="size-4" strokeWidth={2} aria-hidden="true" />
                    </a>
                    <div className="pt-3 pb-1">
                      <button
                        type="button"
                        onClick={() => jumpTo('v2-feedback-form')}
                        className="inline-flex min-h-[46px] w-full items-center justify-center rounded-[10px] bg-[var(--v2-accent-btn)] px-4 text-[14.5px] font-medium text-white"
                      >
                        {OFFER.cta.label}
                      </button>
                    </div>
                  </div>
                </motion.nav>
              </>
            )}
          </AnimatePresence>
        </header>

        <main id="main" tabIndex={-1}>
          {/* 1. Luminous 2-column split architectural hero */}
          <V2Hero
            theme={theme}
            riskBand={telemetry.riskBand}
            riskIndex={telemetry.riskIndex}
            onOpenFilm={openFilm}
            onJumpSection={jumpTo}
          />

          {/* 2. Live Psychrometric Risk Lab + Problem Context */}
          <RiskSimulator theme={theme} onTelemetryChange={setTelemetry} />

          {/* 3. Sticky 3D Scrollytelling Hardware Explorer */}
          <HardwareExplorer
            theme={theme}
            riskBand={telemetry.riskBand}
            externalFocus={hardwareFocus}
            onOpenFilm={openFilm}
          />

          {/* 4. Theme-Aware Real Mobile App Showcase & Placement */}
          <AppShowcase telemetry={telemetry} theme={theme} />

          {/* 5. Comparison, Room Fit, Ownership, FAQ, Feedback & Team */}
          <ClosedLoopAndFit
            onSendFitToFeedback={handleSendFit}
            onJumpFeedback={() => jumpTo('v2-feedback-form')}
          />
          <FeedbackAndTeam
            about={about}
            onAboutChange={setAbout}
            resetSeq={feedbackResetSeq}
          />
        </main>

        <footer className="border-t border-[var(--v2-line)] bg-[var(--v2-bg-alt)] py-12 lg:py-14">
          <div className="v2-shell flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <a
                href="#v2-top"
                onClick={(e) => {
                  e.preventDefault()
                  setActiveNav('')
                  jumpTo('v2-top')
                }}
                className="inline-flex min-h-[44px] items-center gap-2 font-display text-[18px] font-bold tracking-[-0.025em] text-[var(--v2-ink)] transition-colors hover:text-[var(--v2-accent)]"
              >
                <Logo className="size-5" />
                <span>MoldGuard</span>
              </a>
              <p className="max-w-[46ch] text-[13.5px] leading-relaxed text-[var(--v2-ink-2)]">
                Autonomous dehumidification for one small enclosed room. {CONTACT.disclaimer}
              </p>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[13.5px] font-medium text-[var(--v2-ink-2)]">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(e) => {
                    e.preventDefault()
                    jumpTo(link.id)
                  }}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center transition-colors hover:text-[var(--v2-ink)]"
                >
                  {link.label}
                </a>
              ))}
              <button
                type="button"
                onClick={(e) => openFilm(e.currentTarget)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center transition-colors hover:text-[var(--v2-ink)]"
              >
                Film
              </button>
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault()
                  navigate('home')
                }}
                className="inline-flex min-h-[44px] items-center gap-1 border-l border-[var(--v2-line)] pl-5 text-[var(--v2-ink)] underline-offset-4 transition-colors hover:text-[var(--v2-accent)] hover:underline"
              >
                Original site
                <ArrowUpRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </a>
            </nav>
          </div>
        </footer>

        <ProductFilm
          open={filmOpen}
          onClose={closeFilm}
          onInspectHardware={handleInspectFromFilm}
        />
      </div>
    </MotionConfig>
  )
}
