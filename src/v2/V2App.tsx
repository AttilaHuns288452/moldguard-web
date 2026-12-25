import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { AnimatePresence, MotionConfig, motion, useScroll, useSpring } from 'motion/react'
import { Menu, Moon, Sun, X } from 'lucide-react'
import { Logo } from '../components/Marks'
import { CONTACT, OFFER, type Band } from '../content'
import { navigate } from '../lib/route'
import { prefersReducedMotion } from '../lib/motion'
import V2Hero from './V2Hero'
import RiskSimulator from './RiskSimulator'
import HardwareStudio, { type HardwareExternalFocus, type StudioView } from './HardwareStudio'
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
  presetLabel: string
  roomName: string
}

const DEFAULT_TELEMETRY: V2LiveTelemetry = {
  rh: 55,
  tempC: 28,
  hours: 2,
  riskIndex: 38,
  riskBand: 'Safe',
  dewPointC: 18.1,
  dewSpreadC: 9.9,
  dehumidifierState: 'Standby',
  presetLabel: 'Bedroom',
  roomName: 'Bedroom',
}

const THEME_STORAGE_KEY = 'mg-v2-theme'

const NAV_LINKS = [
  { id: 'v2-simulator', label: 'Risk Simulator' },
  { id: 'v2-hardware', label: 'Hardware & Video' },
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
  const [activeNav, setActiveNav] = useState<string>('')
  const [about, setAbout] = useState('')
  const [telemetry, setTelemetry] = useState<V2LiveTelemetry>(DEFAULT_TELEMETRY)
  // Default to the 20-second video so only one WebGL canvas mounts on initial load
  const [studioView, setStudioView] = useState<StudioView>('film')
  const [hardwareFocus, setHardwareFocus] = useState<HardwareExternalFocus | null>(null)
  const [filmAutoplaySeq, setFilmAutoplaySeq] = useState(0)
  const menuBtnRef = useRef<HTMLButtonElement>(null)
  const focusSeqRef = useRef(0)

  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 280, damping: 34, restDelta: 0.001 })

  useEffect(() => {
    const prev = document.title
    document.title = 'MoldGuard: Automated Room Humidity and Mold Prevention'
    return () => {
      document.title = prev
    }
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Ignore storage errors
    }
  }, [theme])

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

    const syncActive = () => {
      if (window.scrollY < 120) {
        setActiveNav('')
        return
      }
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

    syncActive()
    window.addEventListener('scroll', syncActive, { passive: true })
    window.addEventListener('resize', syncActive, { passive: true })
    return () => {
      window.removeEventListener('scroll', syncActive)
      window.removeEventListener('resize', syncActive)
    }
  }, [])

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
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
    el.focus({ preventScroll: true })
  }

  const handleOpenFilm = () => {
    setStudioView('film')
    setFilmAutoplaySeq((n) => n + 1)
    jumpTo('v2-hardware')
  }

  const handleOpenHardware3D = () => {
    setStudioView('3d')
    focusSeqRef.current += 1
    setHardwareFocus({ stepIndex: 4, partId: 'sensor', openExplore: true, seq: focusSeqRef.current })
    jumpTo('v2-hardware')
  }

  const handleSendFit = (summary: string) => {
    setAbout(summary)
    jumpTo('v2-feedback')
    window.setTimeout(() => {
      const box = document.getElementById('v2-about') as HTMLTextAreaElement | null
      box?.focus()
    }, 450)
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="mg-v2" data-theme={theme}>
        <a
          href="#v2-main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-[10px] focus:bg-[var(--v2-inv-bg)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--v2-inv-ink)]"
        >
          Skip to content
        </a>

        {/* Hairline scroll progress rule */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX }}
          className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-[var(--v2-accent)]"
        />

        {/* Solid Architectural Header */}
        <header className="sticky top-0 z-40 border-b border-[var(--v2-line)] bg-[var(--v2-header-bg)] text-[var(--v2-ink)] transition-colors duration-200">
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
                <motion.span
                  key={theme}
                  initial={{ rotate: -35, opacity: 0.5 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="grid place-items-center"
                >
                  {theme === 'light' ? (
                    <Moon className="size-4" strokeWidth={1.9} aria-hidden="true" />
                  ) : (
                    <Sun className="size-4" strokeWidth={1.9} aria-hidden="true" />
                  )}
                </motion.span>
              </motion.button>

              <button
                type="button"
                onClick={() => jumpTo('v2-feedback')}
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
              <motion.nav
                id="v2-mobile-nav"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.16 }}
                aria-label="Mobile navigation"
                className="v2-shell border-t border-[var(--v2-line)] bg-[var(--v2-bg-hero)] py-3 text-[var(--v2-ink)] lg:hidden"
              >
                <div className="flex flex-col divide-y divide-[var(--v2-line)]">
                  {NAV_LINKS.map((link) => (
                    <a
                      key={link.id}
                      href={`#${link.id}`}
                      onClick={(e) => {
                        e.preventDefault()
                        jumpTo(link.id)
                      }}
                      className="flex min-h-[46px] items-center text-[15px] font-medium text-[var(--v2-ink)]"
                    >
                      {link.label}
                    </a>
                  ))}
                  <div className="pt-3 pb-1">
                    <button
                      type="button"
                      onClick={() => jumpTo('v2-feedback')}
                      className="inline-flex min-h-[46px] w-full items-center justify-center rounded-[10px] bg-[var(--v2-accent-btn)] px-4 text-[14.5px] font-medium text-white"
                    >
                      {OFFER.cta.label}
                    </button>
                  </div>
                </div>
              </motion.nav>
            )}
          </AnimatePresence>
        </header>

        <main id="v2-main" tabIndex={-1}>
          <V2Hero
            theme={theme}
            riskBand={telemetry.riskBand}
            riskIndex={telemetry.riskIndex}
            onJumpFeedback={() => jumpTo('v2-feedback')}
            onOpenFilm={handleOpenFilm}
            onOpenHardware3D={handleOpenHardware3D}
            onJumpSection={jumpTo}
          />

          <RiskSimulator theme={theme} onTelemetryChange={setTelemetry} />

          <HardwareStudio
            studioView={studioView}
            onStudioViewChange={setStudioView}
            filmAutoplaySeq={filmAutoplaySeq}
            externalFocus={hardwareFocus}
          />

          <AppShowcase telemetry={telemetry} />

          <ClosedLoopAndFit
            onSendFitToFeedback={handleSendFit}
            onJumpFeedback={() => jumpTo('v2-feedback')}
          />
          <FeedbackAndTeam about={about} onAboutChange={setAbout} />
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
                Automatic dehumidification for one small enclosed room. {CONTACT.disclaimer}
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
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault()
                  navigate('home')
                }}
                className="inline-flex min-h-[44px] items-center border-l border-[var(--v2-line)] pl-5 text-[var(--v2-ink)] underline-offset-4 transition-colors hover:text-[var(--v2-accent)] hover:underline"
              >
                Original site
              </a>
            </nav>
          </div>
        </footer>
      </div>
    </MotionConfig>
  )
}
