import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Maximize2, Pause, Play, RotateCcw } from 'lucide-react'
import { prefersReducedMotion } from '../lib/motion'

const EASE = [0.22, 1, 0.36, 1] as const

const CHAPTERS = [
  { id: 'risk', label: 'Risk Index', time: 2.0, stamp: '0:02' },
  { id: 'exploded', label: 'Dual fans & heatsink', time: 6.2, stamp: '0:06' },
  { id: 'tank', label: '1L reservoir', time: 10.0, stamp: '0:10' },
  { id: 'loop', label: 'Closed loop', time: 14.4, stamp: '0:14' },
  { id: 'summary', label: 'Summary', time: 18.0, stamp: '0:18' },
] as const

const DURATION = 20

function formatTime(sec: number): string {
  const s = Math.max(0, Math.min(DURATION, Math.floor(sec)))
  return `0:${String(s).padStart(2, '0')}`
}

export default function ProductFilm() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const userPausedRef = useRef(false)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(DURATION)
  const [videoFailed, setVideoFailed] = useState(false)

  // Determine active chapter from live playback position
  const activeChapter = [...CHAPTERS]
    .reverse()
    .find((ch) => time >= ch.time - 0.35)?.id ?? CHAPTERS[0].id

  // Auto-play muted when scrolled >= 45% into view; pause offscreen or when tab hides
  useEffect(() => {
    const el = sectionRef.current
    const v = videoRef.current
    if (!el || !v || videoFailed) return
    const reduced = prefersReducedMotion()

    const io = new IntersectionObserver(
      (entries) => {
        const inView = entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.35)
        if (inView) {
          if (!reduced && !userPausedRef.current && !document.hidden) {
            v.play().catch(() => {})
          }
        } else if (!v.paused) {
          v.pause()
        }
      },
      { threshold: [0, 0.35, 0.65] },
    )
    io.observe(el)

    const onVis = () => {
      if (document.hidden && !v.paused) v.pause()
    }
    document.addEventListener('visibilitychange', onVis)

    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [videoFailed])

  const togglePlay = () => {
    const v = videoRef.current
    if (!v) return
    if (v.paused) {
      userPausedRef.current = false
      v.play().catch(() => {})
    } else {
      userPausedRef.current = true
      v.pause()
    }
  }

  const jumpToChapter = (sec: number) => {
    const v = videoRef.current
    if (!v) return
    userPausedRef.current = false
    v.currentTime = sec
    setTime(sec)
    v.play().catch(() => {})
  }

  const replay = () => jumpToChapter(0)

  const handleFullscreen = () => {
    const v = videoRef.current
    if (!v) return
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
    } else {
      v.requestFullscreen?.().catch(() => {})
    }
  }

  const pct = duration > 0 ? Math.min(100, Math.max(0, (time / duration) * 100)) : 0

  return (
    <section
      id="v2-film"
      ref={sectionRef}
      className="v2-dark border-b border-[#1d3a62] bg-[linear-gradient(180deg,#0b1b2f_0%,#0f2747_100%)] py-14 text-[#eaf2fc] lg:py-16"
    >
      <div className="v2-shell">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.48, ease: EASE }}
          className="mx-auto flex max-w-[960px] flex-wrap items-end justify-between gap-4"
        >
          <div className="max-w-[580px]">
            <h2 className="text-[clamp(1.8rem,3.1vw,2.5rem)] leading-[1.06] font-bold text-white">
              See the whole loop in 20 seconds.
            </h2>
            <p className="mt-2.5 text-[15.5px] leading-[1.55] text-[#c3d3e7]">
              From continuous room sensing to the Risk Index, exploded cooling stack, and 1-litre removable tank — watch how MoldGuard works as one unit.
            </p>
          </div>
          <p className="v2-tabular font-mono text-[12px] text-[#9cb6d4]">
            1280 × 720 · Silent loop
          </p>
        </motion.div>

        {/* Cinema frame sized to keep heading + full 16:9 video + chapter bar in view at 1440×900 */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.18 }}
          transition={{ duration: 0.52, ease: EASE }}
          className="mx-auto mt-6 max-w-[960px] overflow-hidden rounded-[22px] border border-[#eaf2fc]/18 bg-[#05080f] shadow-[0_38px_82px_-32px_rgba(4,10,20,0.78)]"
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
                aria-label="20 second MoldGuard teaser video showing the white enclosure and green LCD, a sample Mold Risk Index reading of 38 out of 100 Safe, the exploded 12-module hardware stack with twin fans and heatsink, the 1-litre removable reservoir, and the four-step loop."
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
                alt="MoldGuard hardware teaser preview"
                className="h-full w-full object-cover"
              />
            )}

            {/* Single calm centered play cue ONLY while paused */}
            {!playing && !videoFailed && (
              <button
                type="button"
                onClick={togglePlay}
                aria-label="Play 20-second MoldGuard film"
                className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full border border-white/30 bg-[#0f2747]/88 text-white shadow-[0_18px_40px_rgba(0,0,0,0.55)] transition-transform duration-150 hover:scale-105 hover:bg-[#1d4ed8]"
              >
                <Play className="size-6 translate-x-0.5" fill="currentColor" strokeWidth={1.8} />
              </button>
            )}

            {/* Whisper-thin live progress hairline hugging the bottom edge of the frame */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-white/10"
            >
              <div
                className="h-full bg-[#60a5fa] transition-[width] duration-150 ease-linear"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* Sleek control + chapter jump bar cleanly BELOW the video (matches 3D viewer dock) */}
          <div className="flex flex-col gap-2.5 border-t border-[#eaf2fc]/14 bg-[#091729] px-3.5 py-2.5 sm:px-4 lg:flex-row lg:items-center lg:justify-between lg:gap-x-3">
            {/* Chapter jump pills: scrollable single row on narrow mobile, clean flex row on desktop */}
            <div
              role="group"
              aria-label="Film chapters"
              className="flex items-center gap-1 overflow-x-auto pb-0.5 lg:flex-nowrap lg:overflow-visible lg:pb-0"
            >
              {CHAPTERS.map((ch) => {
                const isOn = activeChapter === ch.id
                return (
                  <button
                    key={ch.id}
                    type="button"
                    aria-pressed={isOn}
                    onClick={() => jumpToChapter(ch.time)}
                    className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-[7px] px-2.5 text-[11.5px] whitespace-nowrap shrink-0 transition-colors ${
                      isOn
                        ? 'bg-[#eaf2fc]/14 font-medium text-white'
                        : 'text-[#a8bcd4] hover:bg-white/[0.05] hover:text-white'
                    }`}
                  >
                    <span className="v2-tabular font-mono text-[10.5px] text-[#93c5fd]">
                      {ch.stamp}
                    </span>
                    <span>{ch.label}</span>
                  </button>
                )
              })}
            </div>

            {/* Playback controls */}
            {!videoFailed && (
              <div className="flex shrink-0 items-center gap-1.5">
                <span className="v2-tabular mr-1.5 font-mono text-[11.5px] text-[#9cb6d4]">
                  {formatTime(time)} / {formatTime(duration)}
                </span>

                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? 'Pause film' : 'Play film'}
                  className="inline-flex min-h-[30px] items-center gap-1.5 rounded-[8px] border border-[#eaf2fc]/22 px-2.5 text-[12px] font-medium text-[#eaf2fc] whitespace-nowrap transition-colors hover:border-[#eaf2fc]/55 hover:text-white"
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
                  className="grid size-[30px] place-items-center rounded-[8px] border border-[#eaf2fc]/20 text-[#c3d3e7] transition-colors hover:border-[#eaf2fc]/50 hover:text-white"
                >
                  <RotateCcw className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleFullscreen}
                  aria-label="Watch fullscreen"
                  title="Fullscreen"
                  className="grid size-[30px] place-items-center rounded-[8px] border border-[#eaf2fc]/20 text-[#c3d3e7] transition-colors hover:border-[#eaf2fc]/50 hover:text-white"
                >
                  <Maximize2 className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
