import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  Box,
  Gauge,
  Maximize2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { PartId } from '../components/parts'
import { useReducedMotion } from '../lib/motion'

type Props = {
  onInspectHardware?: (stepIndex: number, partId?: PartId | null) => void
}

type Chapter = {
  id: string
  time: number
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
    id: 'display',
    time: 2,
    stamp: '0:02',
    label: 'Risk Index',
    detail: 'Front status display reports the current Mold Risk Index and Safe, Watch, or Act band right on the unit.',
    specTag: 'Front display · Local readout',
    hardwareStep: 0,
    hardwarePart: 'display',
    inspectLabel: 'Inspect front display in 3D',
  },
  {
    id: 'airflow',
    time: 6,
    stamp: '0:06',
    label: 'Cooling stack',
    detail: 'Circulation fan draws enclosed room air across aluminum heatsink fins bonded to the thermoelectric stack.',
    specTag: 'Axial fan · Aluminum heatsink',
    hardwareStep: 3,
    hardwarePart: 'fan',
    inspectLabel: 'Inspect cooling stack in 3D',
  },
  {
    id: 'tank',
    time: 10,
    stamp: '0:10',
    label: '1 L reservoir',
    detail: 'Condensed moisture collects into the removable 1 L bottom tank with monitored fill level.',
    specTag: '1 L tank · Fill-level monitored',
    hardwareStep: 1,
    hardwarePart: 'sensor',
    inspectLabel: 'Inspect tank & sensors in 3D',
  },
  {
    id: 'control',
    time: 14,
    stamp: '0:14',
    label: 'Auto switching',
    detail: 'Controller board runs the risk scoring locally and engages the relay module only when dampness persists.',
    specTag: 'Controller board · Relay module',
    hardwareStep: 2,
    hardwarePart: 'controller',
    inspectLabel: 'Inspect controller & relay in 3D',
  },
  {
    id: 'summary',
    time: 18,
    stamp: '0:18',
    label: 'Assembly',
    detail: 'One compact enclosure combining sensing, risk scoring, and automatic dehumidifying for one small room.',
    specTag: 'Approx. 318 × 255 × 159 mm · ₱9,994 once',
    hardwareStep: 4,
    hardwarePart: null,
    inspectLabel: 'Explore exploded view in 3D',
  },
]

const SPEEDS = [1, 0.5] as const

function fmt(sec: number) {
  const s = Math.max(0, Math.floor(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export default function ProductFilm({ onInspectHardware }: Props) {
  const reducedMotion = useReducedMotion()
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [buffering, setBuffering] = useState(false)
  const [duration, setDuration] = useState(20)
  const [currentTime, setCurrentTime] = useState(0)
  const [playbackRate, setPlaybackRate] = useState<(typeof SPEEDS)[number]>(1)
  const [failed, setFailed] = useState(false)
  const [canFullscreen, setCanFullscreen] = useState(false)
  const [retryKey, setRetryKey] = useState(0)

  const activeChapter = (() => {
    let idx = 0
    for (let i = 0; i < CHAPTERS.length; i++) {
      if (currentTime + 0.35 >= CHAPTERS[i].time) idx = i
    }
    return idx
  })()

  useEffect(() => {
    const vid = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null
    setCanFullscreen(
      Boolean(
        vid &&
          (typeof vid.requestFullscreen === 'function' ||
            typeof vid.webkitEnterFullscreen === 'function'),
      ),
    )
  }, [retryKey])

  // Auto-play muted when in view so browsers permit autoplay (respects reduced motion)
  useEffect(() => {
    const el = containerRef.current
    const vid = videoRef.current
    if (!el || !vid || reducedMotion || failed) return
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) return
        if (entry.isIntersecting) {
          vid.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
        } else {
          vid.pause()
          setPlaying(false)
        }
      },
      { threshold: 0.4 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [reducedMotion, failed, retryKey])

  const togglePlay = () => {
    const vid = videoRef.current
    if (!vid || failed) return
    if (vid.paused) {
      vid.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    } else {
      vid.pause()
      setPlaying(false)
    }
  }

  const seek = (sec: number) => {
    const vid = videoRef.current
    if (!vid) return
    const next = Math.max(0, Math.min(duration || 20, sec))
    vid.currentTime = next
    setCurrentTime(next)
  }

  const jumpChapter = (time: number) => {
    const vid = videoRef.current
    seek(time)
    if (vid && !failed && vid.paused) {
      vid.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    }
  }

  const toggleMute = () => {
    setMuted((prev) => {
      const next = !prev
      if (videoRef.current) videoRef.current.muted = next
      return next
    })
  }

  const cycleSpeed = () => {
    const next = playbackRate === 1 ? 0.5 : 1
    setPlaybackRate(next)
    if (videoRef.current) videoRef.current.playbackRate = next
  }

  const openFullscreen = () => {
    const vid = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null
    if (!vid) return
    if (typeof vid.requestFullscreen === 'function') {
      vid.requestFullscreen().catch(() => {})
    } else if (typeof vid.webkitEnterFullscreen === 'function') {
      vid.webkitEnterFullscreen()
    }
  }

  const handleStageKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Never hijack Space/Enter/Arrow keys when a nested control is focused
    if (
      e.target instanceof HTMLElement &&
      e.target.closest('button, input, a, select, textarea')
    ) {
      return
    }
    if (e.key === ' ' || e.key.toLowerCase() === 'k') {
      e.preventDefault()
      togglePlay()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      seek(currentTime - 2)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      seek(currentTime + 2)
    } else if (e.key.toLowerCase() === 'm') {
      e.preventDefault()
      toggleMute()
    } else if (e.key.toLowerCase() === 'f') {
      e.preventDefault()
      openFullscreen()
    }
  }

  const activeChapterObj = CHAPTERS[activeChapter]
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0

  return (
    <section
      id="v2-film"
      ref={containerRef}
      className="v2-section bg-[var(--v2-bg-alt)] text-[var(--v2-ink)] transition-colors duration-200"
    >
      <div className="v2-shell">
        <div className="grid gap-5 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="text-[13px] font-medium text-[var(--v2-ink-2)]">
              Product film · 20 seconds
            </p>
            <h2 className="v2-h2 mt-2">See the unit in motion.</h2>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-[var(--v2-line)] lg:pl-6">
            <p className="font-mono text-[12.5px] font-medium text-[var(--v2-accent)] v2-tabular">
              {activeChapterObj.specTag}
            </p>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-[var(--v2-ink-2)]">
              Jump directly to any chapter or switch to 0.5× speed to inspect the layout at a slower pace.
            </p>
          </div>
        </div>

        {/* Clean dark cinema player frame */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Product film player. Space or K to play or pause, M to mute or unmute, Left or Right arrows to seek."
          className="v2-dark mt-8 overflow-hidden rounded-[20px] border border-[var(--v2-line)] bg-[#0c1d34] shadow-[var(--v2-elev)] focus-visible:outline-2 focus-visible:outline-[var(--v2-accent)] focus-visible:outline-offset-2"
          onKeyDown={handleStageKeyDown}
        >
          <div className="relative aspect-[16/9] w-full bg-[#081425]">
            {failed ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center text-[#eaf2fc]">
                <img
                  src="/moldguard-teaser-poster.jpg"
                  alt="MoldGuard hardware film preview still"
                  className="max-h-[240px] w-auto rounded-[12px] opacity-80"
                />
                <p className="text-[14px] text-[#c2d4e7]">
                  The film could not load. Check your connection and try again.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFailed(false)
                    setRetryKey((k) => k + 1)
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#eaf2fc]/30 bg-[#173860] px-4 text-[13.5px] font-medium text-white hover:border-white"
                >
                  <RefreshCw className="size-4" strokeWidth={2} aria-hidden="true" />
                  Retry film
                </button>
              </div>
            ) : (
              <>
                <video
                  key={retryKey}
                  ref={videoRef}
                  src="/moldguard-teaser.mp4"
                  poster="/moldguard-teaser-poster.jpg"
                  muted={muted}
                  loop
                  playsInline
                  preload="metadata"
                  onClick={togglePlay}
                  onLoadedMetadata={(e) => {
                    const v = e.currentTarget
                    if (Number.isFinite(v.duration) && v.duration > 0) setDuration(v.duration)
                    v.playbackRate = playbackRate
                    v.muted = muted
                  }}
                  onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                  onWaiting={() => setBuffering(true)}
                  onCanPlay={() => setBuffering(false)}
                  onPlaying={() => {
                    setBuffering(false)
                    setPlaying(true)
                  }}
                  onPause={() => setPlaying(false)}
                  onError={() => {
                    setBuffering(false)
                    setFailed(true)
                  }}
                  aria-label="20-second MoldGuard hardware film showing the front status display, internal cooling stack, 1 L removable tank, and controller assembly"
                  className="h-full w-full cursor-pointer object-contain"
                />

                {buffering && (
                  <span
                    role="status"
                    aria-live="polite"
                    className="pointer-events-none absolute top-4 left-4 rounded-[8px] border border-[#eaf2fc]/22 bg-[#0f2747]/90 px-3 py-1.5 text-[12px] font-medium text-[#eaf2fc]"
                  >
                    Buffering...
                  </span>
                )}

                {!playing && !buffering && (
                  <button
                    type="button"
                    aria-label="Play product film"
                    onClick={togglePlay}
                    className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full border border-white/40 bg-[#0c1d34]/75 text-white transition-transform hover:scale-105"
                  >
                    <Play className="ml-0.5 size-6 fill-current" aria-hidden="true" />
                  </button>
                )}

                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 left-4 rounded-[8px] border border-[#eaf2fc]/20 bg-[#0f2747]/85 px-2.5 py-1 font-mono text-[12px] text-[#eaf2fc] v2-tabular"
                >
                  0{activeChapter + 1} / 0{CHAPTERS.length} · {activeChapterObj.label}
                </span>
              </>
            )}
          </div>

          {/* Chapter Narration + Direct 3D Handoff */}
          <div className="flex flex-col gap-3 border-t border-[#eaf2fc]/14 bg-[#0f2440] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="min-w-0" aria-live="polite" aria-atomic="true">
              <p className="font-mono text-[12px] text-[#93c5fd] v2-tabular">
                {activeChapterObj.stamp} · {activeChapterObj.label}
              </p>
              <p className="mt-0.5 text-[14.5px] leading-snug text-[#eef5fd]">
                {activeChapterObj.detail}
              </p>
            </div>

            {onInspectHardware && (
              <button
                type="button"
                onClick={() =>
                  onInspectHardware(activeChapterObj.hardwareStep, activeChapterObj.hardwarePart)
                }
                className="box-border inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[10px] border border-[#eaf2fc]/28 bg-[#173860] px-4 py-2 text-[13px] font-medium text-white whitespace-nowrap transition-colors hover:border-white hover:bg-[#2563eb]"
              >
                <Box className="size-4" strokeWidth={2} aria-hidden="true" />
                <span>{activeChapterObj.inspectLabel}</span>
              </button>
            )}
          </div>

          {/* Scrubber & Transport Controls */}
          <div className="border-t border-[#eaf2fc]/14 bg-[#0b1b30] px-4 pt-1 pb-4 sm:px-6">
            <div className="relative flex min-h-[44px] items-center rounded-[8px] focus-within:outline-2 focus-within:outline-[#93c5fd] focus-within:outline-offset-2">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-1/2 h-[4px] -translate-y-1/2 overflow-hidden rounded-full bg-white/16"
              >
                <div
                  className="h-full bg-[#60a5fa]"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={duration || 20}
                step={0.1}
                value={currentTime}
                disabled={failed}
                aria-label="Film timeline scrubber"
                aria-valuetext={`${fmt(currentTime)} of ${fmt(duration)}`}
                onChange={(e) => seek(Number(e.target.value))}
                className="v2-film-scrubber relative z-10"
              />
            </div>

            <div className="mt-1 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div
                role="group"
                aria-label="Film chapters"
                className="flex flex-wrap items-center gap-1.5"
              >
                {CHAPTERS.map((ch, idx) => {
                  const active = idx === activeChapter
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      disabled={failed}
                      aria-pressed={active}
                      onClick={() => jumpChapter(ch.time)}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[9px] border px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors disabled:opacity-40 ${
                        active
                          ? 'border-white bg-white text-[#0c1a2e]'
                          : 'border-[#eaf2fc]/18 bg-[#122640] text-[#c2d4e7] hover:border-white/50 hover:text-white'
                      }`}
                    >
                      <span className="font-mono text-[12px] v2-tabular">{ch.stamp}</span>
                      <span>{ch.label}</span>
                    </button>
                  )
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 font-mono text-[12px] text-[#c2d4e7] v2-tabular">
                  {fmt(currentTime)} / {fmt(duration)}
                </span>
                <button
                  type="button"
                  disabled={failed}
                  aria-label={`${playbackRate}× playback speed, toggle slow motion`}
                  onClick={cycleSpeed}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[9px] border border-[#eaf2fc]/22 px-3 text-[12.5px] font-medium text-[#eaf2fc] hover:border-white disabled:opacity-40"
                >
                  <Gauge className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  <span className="font-mono v2-tabular">{playbackRate}×</span>
                </button>
                <button
                  type="button"
                  disabled={failed}
                  onClick={togglePlay}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[9px] border border-[#eaf2fc]/22 px-3 text-[12.5px] font-medium text-[#eaf2fc] hover:border-white disabled:opacity-40"
                >
                  {playing ? (
                    <Pause className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Play className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  )}
                  <span>{playing ? 'Pause' : 'Play'}</span>
                </button>
                <button
                  type="button"
                  disabled={failed}
                  aria-pressed={!muted}
                  onClick={toggleMute}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[9px] border border-[#eaf2fc]/22 px-3 text-[12.5px] font-medium text-[#eaf2fc] hover:border-white disabled:opacity-40"
                >
                  {muted ? (
                    <VolumeX className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Volume2 className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  )}
                  <span>{muted ? 'Unmute' : 'Mute'}</span>
                </button>
                <button
                  type="button"
                  disabled={failed}
                  aria-label="Replay film"
                  onClick={() => jumpChapter(0)}
                  className="grid size-11 place-items-center rounded-[9px] border border-[#eaf2fc]/22 text-[#eaf2fc] hover:border-white disabled:opacity-40"
                >
                  <RotateCcw className="size-4" strokeWidth={2} aria-hidden="true" />
                </button>
                {canFullscreen && (
                  <button
                    type="button"
                    disabled={failed}
                    aria-label="Fullscreen film"
                    onClick={openFullscreen}
                    className="grid size-11 place-items-center rounded-[9px] border border-[#eaf2fc]/22 text-[#eaf2fc] hover:border-white disabled:opacity-40"
                  >
                    <Maximize2 className="size-4" strokeWidth={2} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
