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
      // Metadata not yet loaded
    }
  }

  const jumpToChapter = (t: number) => {
    seekTo(t)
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
      className="v2-dark border-b border-[#f4f3ef]/12 bg-[#0b0e13] py-16 text-[#f4f3ef] lg:py-22"
    >
      <div className="v2-shell">
        {/* Swiss Cinema Header */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="grid gap-6 lg:grid-cols-12 lg:items-end"
        >
          <div className="lg:col-span-7">
            <p className="font-mono text-[12px] text-[#9ea6b5]">
              <span>02</span>
              <span className="mx-2 text-[#4c5362]" aria-hidden="true">/</span>
              <span>Hardware film · 20 seconds</span>
            </p>
            <h2 className="mt-3 text-[clamp(2.1rem,3.6vw,3.1rem)] leading-[1.04] font-bold text-[#f4f3ef]">
              Watch the whole closed loop.
            </h2>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-[#f4f3ef]/12 lg:pl-6">
            <p className="font-mono text-[12px] text-[#60a5fa] v2-tabular">
              {activeChapterObj.stamp} · {activeChapterObj.label}
            </p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[#b4bac6]">
              {activeChapterObj.detail}
            </p>
          </div>
        </motion.div>

        {/* Frameless Machined Cinema Frame */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.14 }}
          transition={{ duration: 0.48, ease: EASE }}
          className="mt-8 overflow-hidden border border-[#f4f3ef]/14 bg-[#07090d]"
        >
          <div className="relative aspect-[16/9] w-full bg-[#07090d]">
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
                }}
                onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onError={() => setVideoFailed(true)}
                aria-label="20 second MoldGuard hardware film showing the white enclosure and green LCD, a sample Mold Risk Index reading of 38 out of 100 Safe, the exploded 12-module hardware stack with twin fans and heatsink, the 1-litre removable reservoir, and the four-step loop."
              />
            )}

            {!playing && !videoFailed && (
              <button
                type="button"
                onClick={togglePlay}
                aria-label="Play 20-second MoldGuard film"
                className="absolute inset-0 m-auto grid size-16 place-items-center rounded-[6px] border border-[#f4f3ef]/35 bg-[#0b0e13]/90 text-white transition-transform duration-150 hover:scale-105 hover:bg-[#1d4ed8]"
              >
                <Play className="size-6 translate-x-0.5" fill="currentColor" strokeWidth={1.8} />
              </button>
            )}
          </div>

          {/* Precision Timeline Scrubber with Chapter Notches */}
          {!videoFailed && (
            <div className="border-t border-[#f4f3ef]/10 bg-[#12161e] px-4 pt-3 pb-1">
              <div className="relative flex h-6 items-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none relative h-[3px] w-full bg-white/15"
                >
                  <div
                    className="h-full bg-[#60a5fa]"
                    style={{ width: `${pct}%` }}
                  />
                  {CHAPTERS.map((ch) => (
                    <span
                      key={ch.id}
                      style={{ left: `${Math.min(98, (ch.time / duration) * 100)}%` }}
                      className="absolute top-1/2 h-2.5 w-[2px] -translate-x-1/2 -translate-y-1/2 bg-[#f4f3ef]/70"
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

          {/* Chapter Jumps + Playback Transport */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#12161e] px-3 pb-2.5 sm:px-4">
            <div
              role="group"
              aria-label="Film chapters"
              className="flex flex-wrap items-center gap-1"
            >
              {CHAPTERS.map((ch) => {
                const isOn = activeChapterObj.id === ch.id
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => jumpToChapter(ch.time)}
                    aria-pressed={isOn}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] px-3 text-[12px] font-medium whitespace-nowrap transition-colors ${
                      isOn
                        ? 'bg-[#f4f3ef] text-[#0b0e13]'
                        : 'text-[#c4cad4] hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <span
                      className={`v2-tabular font-mono text-[12px] ${
                        isOn ? 'text-[#1d4ed8]' : 'text-[#7c8594]'
                      }`}
                    >
                      {ch.stamp}
                    </span>
                    <span>{ch.label}</span>
                  </button>
                )
              })}
            </div>

            {!videoFailed && (
              <div className="flex items-center gap-1.5">
                <span className="mr-1.5 font-mono text-[12px] text-[#9ea6b5] v2-tabular">
                  {formatTime(time)} / {formatTime(duration)}
                </span>

                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? 'Pause film' : 'Play film'}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border border-[#f4f3ef]/20 px-3 text-[12px] font-medium text-[#f4f3ef] whitespace-nowrap transition-colors hover:border-[#f4f3ef]/50 hover:bg-white/[0.06]"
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
                  className="grid size-[44px] place-items-center rounded-[4px] border border-[#f4f3ef]/20 text-[#c4cad4] transition-colors hover:border-[#f4f3ef]/50 hover:text-white"
                >
                  <RotateCcw className="size-4" strokeWidth={2} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={openFullscreen}
                  aria-label="Fullscreen film"
                  title="Fullscreen"
                  className="grid size-[44px] place-items-center rounded-[4px] border border-[#f4f3ef]/20 text-[#c4cad4] transition-colors hover:border-[#f4f3ef]/50 hover:text-white"
                >
                  <Maximize2 className="size-4" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </motion.div>

        {/* 4-Stage Swiss Closed-Loop Matrix */}
        <div
          id="v2-loop"
          className="mt-14 border-t border-[#f4f3ef]/12 pt-10"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[12px] text-[#9ea6b5]">Closed-loop architecture</p>
              <h3 className="mt-1 text-[clamp(1.5rem,2.4vw,2.1rem)] leading-[1.1] font-bold text-[#f4f3ef]">
                {LOOP.title}
              </h3>
            </div>
            <p className="max-w-[44ch] text-[14px] leading-relaxed text-[#b4bac6]">
              Select any stage to trace how MoldGuard senses, scores, dries, and confirms automatically.
            </p>
          </div>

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
            className="mt-6 grid grid-cols-2 border border-[#f4f3ef]/14 sm:grid-cols-4"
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
                  className={`flex min-h-[82px] flex-col justify-between p-4 text-left transition-colors ${
                    i > 0 ? 'border-l border-[#f4f3ef]/14' : ''
                  } ${i >= 2 ? 'border-t border-[#f4f3ef]/14 sm:border-t-0' : ''} ${
                    selected
                      ? 'bg-[#f4f3ef] text-[#0b0e13]'
                      : 'bg-[#12161e] text-[#c4cad4] hover:bg-[#1a202c] hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`v2-tabular font-mono text-[12px] font-medium ${
                        selected ? 'text-[#1d4ed8]' : 'text-[#9ea6b5]'
                      }`}
                    >
                      {item.n}
                    </span>
                    {i < LOOP.rail.length - 1 && (
                      <ArrowRight
                        className={`hidden size-3.5 sm:block ${
                          selected ? 'text-[#111419]/60' : 'text-[#7c8594]'
                        }`}
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <span
                    className={`mt-2 font-display text-[17px] font-[650] ${
                      selected ? 'text-[#0b0e13]' : 'text-[#f4f3ef]'
                    }`}
                  >
                    {item.name}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="border-x border-b border-[#f4f3ef]/14 bg-[#12161e] px-5 py-5">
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
                  <p className="text-[16px] leading-[1.45] font-medium text-[#f4f3ef]">
                    <span className="mr-2 font-mono text-[12.5px] text-[#60a5fa]">{stage.n}</span>
                    {LOOP.stages[activeStage]?.head ?? stage.meta}
                  </p>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[#b4bac6]">
                    {LOOP.stages[activeStage]?.body ?? LOOP_SPECS[activeStage]}
                  </p>
                </div>
                <p className="shrink-0 font-mono text-[12px] text-[#9ea6b5] v2-tabular">
                  {activeStage === 3
                    ? 'Loop returns to 01 SENSE ↺'
                    : `Next: ${LOOP.rail[activeStage + 1].n} ${LOOP.rail[activeStage + 1].name}`}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}
