import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react'
import { ArrowRight, Box, Gauge, Maximize2, Pause, Play, RotateCcw } from 'lucide-react'
import { prefersReducedMotion } from '../lib/motion'
import type { PartId } from '../components/parts'
import { LOOP } from '../content'

const EASE = [0.22, 1, 0.36, 1] as const

type Props = {
  onInspectHardware?: (stepIndex: number, partId?: PartId | null) => void
}

type Chapter = {
  id: string
  time: number
  end: number
  stamp: string
  label: string
  detail: string
  specTag: string
  hardwareStep: number
  hardwarePart: PartId | null
  inspectLabel: string
}

const CHAPTERS: Chapter[] = [
  {
    id: 'risk',
    time: 0.0,
    end: 6.0,
    stamp: '0:02',
    label: 'Risk Index',
    detail: 'Front 16×2 LCD reports the live Mold Risk Index and Safe/Watch/Act band right on the unit.',
    specTag: '16×2 LCD · Local readout',
    hardwareStep: 0,
    hardwarePart: 'display',
    inspectLabel: 'Inspect front display in 3D',
  },
  {
    id: 'cooling',
    time: 6.0,
    end: 10.0,
    stamp: '0:06',
    label: 'Dual fans & heatsink',
    detail: 'Exploded 12-module stack reveals the twin 80 mm axial fans, extruded aluminium fins, and Peltier coolers.',
    specTag: '12 modular assemblies · Dual 80 mm fans',
    hardwareStep: 3,
    hardwarePart: 'fan',
    inspectLabel: 'Inspect cooling stack in 3D',
  },
  {
    id: 'tank',
    time: 10.0,
    end: 14.0,
    stamp: '0:10',
    label: '1 L reservoir',
    detail: 'Extracted condensate drains cleanly down twin funnels into the removable bottom 1-litre tank.',
    specTag: '1 L removable tank · Fill-level sensor',
    hardwareStep: 1,
    hardwarePart: 'sensor',
    inspectLabel: 'Inspect sensing & tank in 3D',
  },
  {
    id: 'loop',
    time: 14.0,
    end: 18.0,
    stamp: '0:14',
    label: 'Closed loop',
    detail: 'ESP32-S3 computes sustained risk locally, closes the relay to dry, and returns quietly to standby.',
    specTag: 'ESP32-S3 · 4-channel relay',
    hardwareStep: 2,
    hardwarePart: 'controller',
    inspectLabel: 'Inspect ESP32-S3 & relay in 3D',
  },
  {
    id: 'summary',
    time: 18.0,
    end: 20.0,
    stamp: '0:18',
    label: 'Summary',
    detail: 'One compact enclosure built for one small enclosed room, owned outright with no subscription.',
    specTag: '318 × 255 × 159 mm · ₱9,994 once',
    hardwareStep: 4,
    hardwarePart: null,
    inspectLabel: 'Explore exploded view in 3D',
  },
]

const LOOP_SPECS = [
  'SHT41 / DHT11 ambient sensing behind the intake grille',
  'ESP32-S3 time-weighted Mold Risk Index (0–100)',
  '4-channel relay drives dual 80 mm fans & Peltier stack',
  '1 L tank level watched; stack returns to quiet standby',
]

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${r < 10 ? '0' : ''}${r}`
}

export default function ProductFilm({ onInspectHardware }: Props) {
  const sectionRef = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const userPausedRef = useRef(false)
  const [playing, setPlaying] = useState(false)
  const [slowMo, setSlowMo] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(20)
  const [videoFailed, setVideoFailed] = useState(false)
  const [activeStage, setActiveStage] = useState(0)
  const stageRefs = useRef<(HTMLButtonElement | null)[]>([])

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'center center'],
  })
  const frameScale = useTransform(scrollYProgress, [0, 1], [0.975, 1])

  useEffect(() => {
    const el = sectionRef.current
    const vid = videoRef.current
    if (!el || !vid || videoFailed) return
    const reduced = prefersReducedMotion()

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting)
        if (visible && !reduced && !userPausedRef.current) {
          vid.play().catch(() => {})
        } else if (!visible && !vid.paused) {
          vid.pause()
        }
      },
      { threshold: 0.3 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [videoFailed])

  useEffect(() => {
    const vid = videoRef.current
    if (!vid) return
    vid.playbackRate = slowMo ? 0.5 : 1.0
  }, [slowMo])

  const activeChapterIdx = useMemo(() => {
    for (let i = CHAPTERS.length - 1; i >= 0; i--) {
      if (time >= CHAPTERS[i].time - 0.1) return i
    }
    return 0
  }, [time])

  const activeChapterObj = CHAPTERS[activeChapterIdx]

  const togglePlay = () => {
    const vid = videoRef.current
    if (!vid || videoFailed) return
    if (vid.paused) {
      userPausedRef.current = false
      vid.play().catch(() => {})
    } else {
      userPausedRef.current = true
      vid.pause()
    }
  }

  const seekTo = (t: number) => {
    const clamped = Math.max(0, Math.min(duration, t))
    setTime(clamped)
    const vid = videoRef.current
    if (!vid || videoFailed) return
    try {
      vid.currentTime = clamped
    } catch {
      // Metadata not yet loaded
    }
  }

  const jumpToChapter = (t: number) => {
    seekTo(t === 0 ? 0.2 : t + 0.15)
    const vid = videoRef.current
    if (!vid || videoFailed) return
    userPausedRef.current = false
    vid.play().catch(() => {})
  }

  const openFullscreen = () => {
    const vid = videoRef.current
    if (!vid) return
    if (vid.requestFullscreen) {
      vid.requestFullscreen().catch(() => {})
    }
  }

  const pct = duration > 0 ? Math.min(100, (time / duration) * 100) : 0
  const stage = LOOP.rail[activeStage]

  return (
    <section
      id="v2-film"
      ref={sectionRef}
      className="bg-[var(--v2-bg-alt)] py-16 text-[var(--v2-ink)] transition-colors duration-200 lg:py-24"
    >
      <div className="v2-shell">
        {/* Clean Editorial Header — bright, breathable, zero mechanical prefixes */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="grid gap-6 lg:grid-cols-12 lg:items-end"
        >
          <div className="lg:col-span-7">
            <p className="text-[13.5px] font-medium text-[var(--v2-ink-2)]">
              Product film · 20 seconds
            </p>
            <h2 className="mt-2.5 text-[clamp(2.1rem,3.6vw,3.15rem)] leading-[1.04] font-bold text-[var(--v2-ink)]">
              Watch the whole closed loop.
            </h2>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-[var(--v2-line)] lg:pl-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={activeChapterObj.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.2, ease: EASE }}
                className="font-mono text-[12.5px] font-medium text-[var(--v2-accent)] v2-tabular"
              >
                {activeChapterObj.specTag}
              </motion.p>
            </AnimatePresence>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-[var(--v2-ink-2)]">
              Jump directly to any chapter or switch to 0.5× slow-motion to study the internal layout frame by frame.
            </p>
          </div>
        </motion.div>

        {/* Museum-Framed Cinema Stage — dark projection frame floating in a bright architectural gallery */}
        <motion.div
          style={{ scale: frameScale }}
          className="v2-dark mt-9 overflow-hidden rounded-[20px] border border-[var(--v2-line)] bg-[#0c1d34] shadow-[var(--v2-elev)] will-change-transform"
          onKeyDown={(e) => {
            if (e.target instanceof HTMLInputElement) return
            if (e.key === ' ' || e.key.toLowerCase() === 'k') {
              e.preventDefault()
              togglePlay()
            } else if (e.key === 'ArrowRight') {
              e.preventDefault()
              seekTo(time + 2)
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault()
              seekTo(time - 2)
            }
          }}
        >
          <div className="relative aspect-[16/9] w-full bg-[#0b1b30]">
            {videoFailed ? (
              <img
                src="/moldguard-teaser-poster.jpg"
                alt="MoldGuard hardware film poster showing the white enclosure and green LCD display"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <video
                ref={videoRef}
                className="h-full w-full cursor-pointer object-cover"
                src="/moldguard-teaser.mp4"
                poster="/moldguard-teaser-poster.jpg"
                muted
                loop
                playsInline
                preload="metadata"
                onClick={togglePlay}
                onLoadedMetadata={(e) => {
                  const d = e.currentTarget.duration
                  if (Number.isFinite(d) && d > 0) setDuration(d)
                  e.currentTarget.playbackRate = slowMo ? 0.5 : 1.0
                }}
                onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onError={() => setVideoFailed(true)}
                aria-label="20 second MoldGuard hardware film showing the white enclosure and green LCD, a sample Mold Risk Index reading of 38 out of 100 Safe, the exploded 12-module hardware stack with twin fans and heatsink, the 1-litre removable reservoir, and the four-step loop."
              />
            )}

            {!videoFailed && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-3.5 left-3.5 z-10 inline-flex items-center gap-2 rounded-[8px] border border-[#eaf2fc]/22 bg-[#0b1b30]/80 px-2.5 py-1.5 font-mono text-[11.5px] font-medium text-[#eaf2fc] backdrop-blur-sm"
              >
                <span className="text-[#93c5fd]">0{activeChapterIdx + 1} / 0{CHAPTERS.length}</span>
                <span className="h-3 w-px bg-[#eaf2fc]/25" />
                <span className="font-sans">{activeChapterObj.label}</span>
              </div>
            )}

            {!playing && !videoFailed && (
              <button
                type="button"
                onClick={togglePlay}
                aria-label="Play 20-second MoldGuard film"
                className="absolute inset-0 m-auto grid size-16 place-items-center rounded-2xl border border-[#eaf2fc]/35 bg-[#0f2747]/92 text-white transition-transform duration-150 hover:scale-105 hover:bg-[#1d4ed8]"
              >
                <Play className="size-6 translate-x-0.5" fill="currentColor" strokeWidth={1.8} />
              </button>
            )}
          </div>

          {/* Synchronized Chapter Narration + Direct 3D Handoff */}
          <div className="flex flex-col gap-3 border-t border-[#eaf2fc]/14 bg-[#0f2440] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="min-w-0">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeChapterObj.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: EASE }}
                >
                  <p className="font-mono text-[12px] text-[#93c5fd] v2-tabular">
                    {activeChapterObj.stamp} · {activeChapterObj.label}
                  </p>
                  <p className="mt-0.5 text-[14.5px] leading-snug text-[#eef5fd]">
                    {activeChapterObj.detail}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
            {onInspectHardware && (
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.975 }}
                onClick={() =>
                  onInspectHardware(activeChapterObj.hardwareStep, activeChapterObj.hardwarePart)
                }
                className="group inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-[10px] border border-[#eaf2fc]/26 bg-[#173860] px-4 text-[13px] font-medium text-white whitespace-nowrap transition-colors hover:border-white hover:bg-[#2563eb]"
              >
                <Box className="size-3.5" strokeWidth={2} aria-hidden="true" />
                <span>{activeChapterObj.inspectLabel}</span>
                <ArrowRight
                  className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </motion.button>
            )}
          </div>

          {/* Timeline Scrubber with Chapter Notches */}
          {!videoFailed && (
            <div className="border-t border-[#eaf2fc]/12 bg-[#0f2440] px-5 pt-2.5 pb-1">
              <div className="relative flex h-6 items-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none relative h-[3px] w-full rounded-full bg-[#eaf2fc]/18"
                >
                  <div
                    className="h-full rounded-full bg-[#93c5fd]"
                    style={{ width: `${pct}%` }}
                  />
                  {CHAPTERS.slice(1).map((ch) => (
                    <span
                      key={ch.id}
                      style={{ left: `${Math.min(98, (ch.time / duration) * 100)}%` }}
                      className="absolute top-1/2 h-2.5 w-[2px] -translate-x-1/2 -translate-y-1/2 bg-[#eaf2fc]/80"
                    />
                  ))}
                </div>
                <input
                  type="range"
                  min={0}
                  max={duration}
                  step={0.1}
                  value={time}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  aria-label="Scrub 20-second product film timeline"
                  aria-valuetext={`${formatTime(time)} of ${formatTime(duration)}`}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </div>
            </div>
          )}

          {/* Individual Chapter Progress Buttons + Transport Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0f2440] px-4 pb-4 sm:px-5">
            <div
              role="group"
              aria-label="Film chapters"
              className="flex flex-wrap items-center gap-1"
            >
              {CHAPTERS.map((ch, idx) => {
                const isOn = idx === activeChapterIdx
                const chSpan = Math.max(0.1, ch.end - ch.time)
                const chFill =
                  time >= ch.end
                    ? 100
                    : time <= ch.time
                      ? 0
                      : Math.min(100, Math.max(0, ((time - ch.time) / chSpan) * 100))
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => jumpToChapter(ch.time)}
                    aria-pressed={isOn}
                    className={`relative inline-flex min-h-[44px] items-center gap-1.5 overflow-hidden rounded-[8px] px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                      isOn
                        ? 'text-[#0f2747]'
                        : 'text-[#c3d3e7] hover:bg-[#173860] hover:text-white'
                    }`}
                  >
                    {isOn && (
                      <motion.span
                        layoutId="v2-film-chapter-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        className="absolute inset-0 rounded-[8px] bg-white"
                      />
                    )}
                    <span
                      className={`v2-tabular relative z-10 font-mono text-[12px] ${
                        isOn ? 'text-[#1d4ed8]' : 'text-[#93c5fd]'
                      }`}
                    >
                      {ch.stamp}
                    </span>
                    <span className="relative z-10">{ch.label}</span>
                    {!videoFailed && (
                      <span
                        aria-hidden="true"
                        className={`absolute inset-x-0 bottom-0 z-10 h-[2px] ${
                          isOn ? 'bg-[#d5e2f0]' : 'bg-white/10'
                        }`}
                      >
                        <span
                          className={`block h-full transition-[width] duration-100 ${
                            isOn ? 'bg-[#1d4ed8]' : 'bg-[#93c5fd]/70'
                          }`}
                          style={{ width: `${chFill}%` }}
                        />
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            {!videoFailed && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1.5 font-mono text-[12px] text-[#c3d3e7] v2-tabular whitespace-nowrap">
                  {formatTime(time)} / {formatTime(duration)}
                </span>

                <button
                  type="button"
                  onClick={() => setSlowMo((s) => !s)}
                  aria-pressed={slowMo}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[8px] border px-3 font-mono text-[12px] font-medium whitespace-nowrap transition-colors ${
                    slowMo
                      ? 'border-[#93c5fd] bg-[#2563eb] text-white'
                      : 'border-[#eaf2fc]/22 text-[#eaf2fc] hover:border-[#eaf2fc]/55 hover:bg-[#173860]'
                  }`}
                >
                  <Gauge className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  <span>{slowMo ? '0.5× slow' : '1× speed'}</span>
                </button>

                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? 'Pause film' : 'Play film'}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[8px] border border-[#eaf2fc]/22 px-3 text-[12.5px] font-medium text-white whitespace-nowrap transition-colors hover:border-[#eaf2fc]/55 hover:bg-[#173860]"
                >
                  {playing ? (
                    <>
                      <Pause className="size-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="size-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>Play</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => jumpToChapter(0)}
                  aria-label="Replay film from start"
                  title="Replay"
                  className="grid size-[44px] shrink-0 place-items-center rounded-[8px] border border-[#eaf2fc]/22 text-[#eaf2fc] transition-colors hover:border-[#eaf2fc]/55 hover:bg-[#173860]"
                >
                  <RotateCcw className="size-4" strokeWidth={2} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={openFullscreen}
                  aria-label="Fullscreen film"
                  title="Fullscreen"
                  className="grid size-[44px] shrink-0 place-items-center rounded-[8px] border border-[#eaf2fc]/22 text-[#eaf2fc] transition-colors hover:border-[#eaf2fc]/55 hover:bg-[#173860]"
                >
                  <Maximize2 className="size-4" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </motion.div>

        {/* Airy Adaptive 4-Stage Closed-Loop Architecture */}
        <div id="v2-loop" className="mt-14 border-t border-[var(--v2-line)] pt-12 lg:mt-16 lg:pt-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[13.5px] font-medium text-[var(--v2-ink-2)]">
                Closed-loop workflow
              </p>
              <h3 className="mt-1.5 text-[clamp(1.6rem,2.5vw,2.2rem)] leading-[1.1] font-bold text-[var(--v2-ink)]">
                {LOOP.title}
              </h3>
            </div>
            <p className="max-w-[44ch] text-[14.5px] leading-relaxed text-[var(--v2-ink-2)]">
              Select any stage to trace how MoldGuard senses, scores, dries, and confirms automatically.
            </p>
          </div>

          <div className="v2-surface-card mt-7 overflow-hidden rounded-[16px]">
            <div
              role="tablist"
              aria-label="Closed-loop stages"
              onKeyDown={(e) => {
                let next: number | null = null
                if (e.key === 'ArrowRight') next = (activeStage + 1) % LOOP.rail.length
                else if (e.key === 'ArrowLeft')
                  next = (activeStage - 1 + LOOP.rail.length) % LOOP.rail.length
                else if (e.key === 'Home') next = 0
                else if (e.key === 'End') next = LOOP.rail.length - 1
                if (next === null) return
                e.preventDefault()
                setActiveStage(next)
                stageRefs.current[next]?.focus()
              }}
              className="grid grid-cols-2 border-b border-[var(--v2-line)] sm:grid-cols-4"
            >
              {LOOP.rail.map((item, i) => {
                const selected = i === activeStage
                return (
                  <button
                    key={item.n}
                    ref={(el) => {
                      stageRefs.current[i] = el
                    }}
                    type="button"
                    role="tab"
                    tabIndex={selected ? 0 : -1}
                    aria-selected={selected}
                    onClick={() => setActiveStage(i)}
                    className={`relative flex min-h-[88px] flex-col justify-between overflow-hidden p-5 text-left transition-colors ${
                      i > 0 ? 'border-l border-[var(--v2-line)]' : ''
                    } ${i >= 2 ? 'border-t border-[var(--v2-line)] sm:border-t-0' : ''} ${
                      selected
                        ? 'text-[var(--v2-inv-ink)]'
                        : 'bg-[var(--v2-card)] text-[var(--v2-ink-2)] hover:bg-[var(--v2-surface)] hover:text-[var(--v2-ink)]'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="v2-loop-stage-bg"
                        transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                        className="absolute inset-0 bg-[var(--v2-inv-bg)]"
                      />
                    )}
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span
                        className={`v2-tabular font-mono text-[12px] font-medium ${
                          selected ? 'text-[var(--v2-inv-muted)]' : 'text-[var(--v2-accent)]'
                        }`}
                      >
                        {item.n}
                      </span>
                      {i < LOOP.rail.length - 1 && (
                        <ArrowRight
                          className={`hidden size-3.5 sm:block ${
                            selected ? 'text-[var(--v2-inv-ink)]/70' : 'text-[var(--v2-ink-3)]'
                          }`}
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <span
                      className={`relative z-10 mt-2 font-display text-[17px] font-[650] ${
                        selected ? 'text-[var(--v2-inv-ink)]' : 'text-[var(--v2-ink)]'
                      }`}
                    >
                      {item.name.charAt(0) + item.name.slice(1).toLowerCase()}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="bg-[var(--v2-surface)] px-6 py-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={stage.n}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.16, ease: EASE }}
                  className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="max-w-[64ch]">
                    <p className="text-[16px] leading-[1.45] font-medium text-[var(--v2-ink)]">
                      <span className="mr-2 font-mono text-[12.5px] text-[var(--v2-accent)]">
                        {stage.n}
                      </span>
                      {LOOP.stages[activeStage]?.head ?? stage.meta}
                    </p>
                    <p className="mt-1.5 text-[14.5px] leading-relaxed text-[var(--v2-ink-2)]">
                      {LOOP.stages[activeStage]?.body ?? LOOP_SPECS[activeStage]}
                    </p>
                  </div>
                  <p className="shrink-0 font-mono text-[12px] text-[var(--v2-ink-3)] v2-tabular">
                    {activeStage === 3
                      ? 'Cycle returns to 01 Sense'
                      : `Next: ${LOOP.rail[activeStage + 1].n} ${LOOP.rail[activeStage + 1].name.charAt(0) + LOOP.rail[activeStage + 1].name.slice(1).toLowerCase()}`}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
