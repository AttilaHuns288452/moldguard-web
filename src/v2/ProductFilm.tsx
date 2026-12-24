import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Maximize2, Pause, Play, RotateCcw } from 'lucide-react'
import { prefersReducedMotion } from '../lib/motion'
import { LOOP } from '../content'

const EASE = [0.22, 1, 0.36, 1] as const

type Chapter = {
  id: string
  time: number
  stamp: string
  label: string
  detail: string
}

const CHAPTERS: Chapter[] = [
  {
    id: 'risk',
    time: 2.0,
    stamp: '0:02',
    label: 'Risk Index',
    detail: 'Front 16×2 LCD reports the live Mold Risk Index and Safe/Watch/Act band without a phone.',
  },
  {
    id: 'cooling',
    time: 6.2,
    stamp: '0:06',
    label: 'Dual fans & heatsink',
    detail: 'Exploded 12-module stack reveals the twin 80 mm axial fans, extruded aluminium fins, and Peltier coolers.',
  },
  {
    id: 'tank',
    time: 10.2,
    stamp: '0:10',
    label: '1 L reservoir',
    detail: 'Extracted condensate drains cleanly down twin funnels into the removable bottom 1-litre tank.',
  },
  {
    id: 'loop',
    time: 14.2,
    stamp: '0:14',
    label: 'Closed loop',
    detail: 'Continuous sensing, on-device scoring, automatic drying, and return-to-standby confirmation.',
  },
  {
    id: 'summary',
    time: 18.0,
    stamp: '0:18',
    label: 'Summary',
    detail: 'One compact enclosure built for one small enclosed room — owned outright with no subscription.',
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

export default function ProductFilm() {
  const sectionRef = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const userPausedRef = useRef(false)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(20)
  const [videoFailed, setVideoFailed] = useState(false)
  const [activeStage, setActiveStage] = useState(0)
  const stageRefs = useRef<(HTMLButtonElement | null)[]>([])

  // Viewport-aware autoplay: plays quietly when scrolled into view (unless reduced motion or user paused)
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

  const activeChapterObj = useMemo(() => {
    for (let i = CHAPTERS.length - 1; i >= 0; i--) {
      if (time >= CHAPTERS[i].time - 0.35) return CHAPTERS[i]
    }
    return CHAPTERS[0]
  }, [time])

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
      // Metadata not yet loaded; video stays safe on current frame
    }
  }

  const jumpToChapter = (t: number) => {
    seekTo(t)
    const vid = videoRef.current
    if (!vid || videoFailed) return
    userPausedRef.current = false
    vid.play().catch(() => {})
  }

  const replay = () => {
    jumpToChapter(0)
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
      className="v2-dark border-b border-[#eaf2fc]/12 bg-[#081424] py-14 text-[#eaf2fc] lg:py-18"
    >
      <div className="v2-shell">
        {/* Top architectural header */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="mx-auto flex max-w-[1000px] flex-wrap items-end justify-between gap-4"
        >
          <div className="max-w-[600px]">
            <h2 className="text-[clamp(1.85rem,3.1vw,2.6rem)] leading-[1.06] font-bold text-white">
              See the whole loop in 20 seconds.
            </h2>
            <p className="mt-2.5 text-[15px] leading-[1.58] text-[#c3d3e7]">
              {activeChapterObj.detail}
            </p>
          </div>
          <p className="v2-tabular font-mono text-[12px] text-[#b6c9e0]">
            1280 × 720 · Silent hardware film
          </p>
        </motion.div>

        {/* Cinema frame with interactive scrubbable timeline */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.16 }}
          transition={{ duration: 0.48, ease: EASE }}
          className="mx-auto mt-6 max-w-[1000px] overflow-hidden rounded-[20px] border border-[#eaf2fc]/18 bg-[#05080f]"
        >
          <div className="relative aspect-video w-full bg-[#05080f]">
            {!videoFailed ? (
              <video
                ref={videoRef}
                data-v2-teaser-video
                poster="/moldguard-teaser-poster.jpg"
                muted
                playsInline
                loop
                preload="metadata"
                width={1280}
                height={720}
                aria-label="20 second MoldGuard hardware film showing the white enclosure and green LCD, a sample Mold Risk Index reading of 38 out of 100 Safe, the exploded 12-module hardware stack with twin fans and heatsink, the 1-litre removable reservoir, and the four-step loop."
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onLoadedMetadata={(e) => {
                  const d = e.currentTarget.duration
                  if (Number.isFinite(d) && d > 0) setDuration(d)
                }}
                onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
                onError={() => setVideoFailed(true)}
                onClick={togglePlay}
                className="h-full w-full cursor-pointer object-cover"
              >
                <source src="/moldguard-teaser.mp4" type="video/mp4" />
              </video>
            ) : (
              <img
                src="/moldguard-teaser-poster.jpg"
                alt="MoldGuard hardware film preview"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            )}

            {/* Calm centered play trigger ONLY while paused */}
            {!playing && !videoFailed && (
              <button
                type="button"
                onClick={togglePlay}
                aria-label="Play 20-second MoldGuard film"
                className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full border border-white/30 bg-[#0f2747]/90 text-white shadow-[0_18px_40px_rgba(0,0,0,0.55)] transition-transform duration-150 hover:scale-105 hover:bg-[#1d4ed8]"
              >
                <Play className="size-6 translate-x-0.5" fill="currentColor" strokeWidth={1.8} />
              </button>
            )}
          </div>

          {/* Interactive scrubbable timeline with chapter notches */}
          {!videoFailed && (
            <div className="border-t border-[#eaf2fc]/10 bg-[#071222] px-4 pt-3 pb-1">
              <div className="relative flex h-6 items-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none relative h-[4px] w-full rounded-full bg-white/14"
                >
                  <div
                    className="h-full rounded-full bg-[#60a5fa]"
                    style={{ width: `${pct}%` }}
                  />
                  {CHAPTERS.map((ch) => (
                    <span
                      key={ch.id}
                      style={{ left: `${Math.min(98, (ch.time / duration) * 100)}%` }}
                      className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#eaf2fc]/70"
                    />
                  ))}
                </div>
                <input
                  type="range"
                  min={0}
                  max={duration}
                  step={0.2}
                  value={time}
                  aria-label="Scrub 20-second product film timeline"
                  aria-valuetext={`${formatTime(time)} of ${formatTime(duration)}, ${activeChapterObj.label}`}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </div>
            </div>
          )}

          {/* Single-row chapter jump & playback bar */}
          <div className="flex flex-col gap-2 bg-[#071222] px-3 pt-1 pb-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="group"
              aria-label="Film chapters"
              className="flex flex-wrap items-center gap-0.5 lg:flex-nowrap"
            >
              {CHAPTERS.map((ch) => {
                const isOn = activeChapterObj.id === ch.id
                return (
                  <button
                    key={ch.id}
                    type="button"
                    aria-pressed={isOn}
                    onClick={() => jumpToChapter(ch.time)}
                    className={`inline-flex min-h-[44px] items-center gap-1 rounded-[7px] px-2 text-[12px] whitespace-nowrap shrink-0 transition-colors ${
                      isOn
                        ? 'bg-[#eaf2fc]/16 font-medium text-white'
                        : 'text-[#c3d3e7] hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <span className="v2-tabular font-mono text-[12px] text-[#93c5fd]">
                      {ch.stamp}
                    </span>
                    <span>{ch.label}</span>
                  </button>
                )
              })}
            </div>

            {!videoFailed && (
              <div className="flex shrink-0 items-center gap-1.5">
                <span className="v2-tabular mr-1 font-mono text-[12px] text-[#c3d3e7]">
                  {formatTime(time)} / {formatTime(duration)}
                </span>

                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? 'Pause film' : 'Play film'}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-[8px] border border-[#eaf2fc]/26 px-3 text-[12px] font-medium text-[#f4f8ff] whitespace-nowrap transition-colors hover:border-[#eaf2fc]/55 hover:text-white"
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
                  onClick={replay}
                  aria-label="Replay film from start"
                  title="Replay"
                  className="grid size-[44px] place-items-center rounded-[8px] border border-[#eaf2fc]/24 text-[#dbeafe] transition-colors hover:border-[#eaf2fc]/55 hover:text-white"
                >
                  <RotateCcw className="size-4" strokeWidth={2} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={openFullscreen}
                  aria-label="Fullscreen film"
                  title="Fullscreen"
                  className="grid size-[44px] place-items-center rounded-[8px] border border-[#eaf2fc]/24 text-[#dbeafe] transition-colors hover:border-[#eaf2fc]/55 hover:text-white"
                >
                  <Maximize2 className="size-4" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </motion.div>

        {/* Integrated 4-Stage Closed Loop right beneath the film (eliminates redundant light section) */}
        <div
          id="v2-loop"
          className="mx-auto mt-12 max-w-[1000px] border-t border-[#eaf2fc]/14 pt-10"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[12px] text-[#93c5fd]">Closed-loop architecture</p>
              <h3 className="mt-1 text-[clamp(1.45rem,2.4vw,2rem)] leading-[1.12] font-bold text-white">
                {LOOP.title}
              </h3>
            </div>
            <p className="max-w-[44ch] text-[14px] leading-relaxed text-[#c3d3e7]">
              Select any stage to trace how MoldGuard senses, scores, dries, and confirms without manual timers.
            </p>
          </div>

          {/* 4-column architectural stage selector */}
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
            className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4"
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
                  className={`flex min-h-[76px] flex-col justify-between rounded-[12px] border p-3.5 text-left transition-colors ${
                    selected
                      ? 'border-[#93c5fd]/75 bg-[#15385e]/75 text-white'
                      : 'border-[#eaf2fc]/14 bg-white/[0.02] text-[#c3d3e7] hover:border-[#eaf2fc]/34 hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="v2-tabular font-mono text-[12px] font-medium text-[#93c5fd]">
                      {item.n}
                    </span>
                    {i < LOOP.rail.length - 1 && (
                      <ArrowRight
                        className="hidden size-3.5 text-[#93c5fd]/60 sm:block"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <span className="mt-2 font-display text-[17px] font-[650] text-white">
                    {item.name}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Crisp detail strip for active stage */}
          <div className="mt-4 rounded-[12px] border border-[#eaf2fc]/14 bg-[#0c1e35] px-5 py-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={stage.n}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: EASE }}
                className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="max-w-[62ch]">
                  <p className="text-[15.5px] leading-[1.5] font-medium text-white">
                    <span className="mr-2 font-mono text-[12.5px] text-[#93c5fd]">{stage.n}</span>
                    {LOOP.stages[activeStage]?.head ?? stage.meta}
                  </p>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-[#c3d3e7]">
                    {LOOP.stages[activeStage]?.body ?? LOOP_SPECS[activeStage]}
                  </p>
                </div>
                <p className="shrink-0 font-mono text-[12px] text-[#93c5fd] v2-tabular">
                  {activeStage === 3 ? 'Loop returns to 01 SENSE ↺' : `Next: ${LOOP.rail[activeStage + 1].n} ${LOOP.rail[activeStage + 1].name}`}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}
