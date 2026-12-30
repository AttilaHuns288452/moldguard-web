import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  ArrowDownRight,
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

type Props = {
  playRequestSeq?: number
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
    detail: 'Front status display reports the current Mold Risk Index and Safe, Watch, or Act band directly on the unit.',
    specTag: 'Front display',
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
    specTag: 'Fan & heatsink',
    hardwareStep: 3,
    hardwarePart: 'fan',
    inspectLabel: 'Inspect cooling stack in 3D',
  },
  {
    id: 'tank',
    time: 10,
    stamp: '0:10',
    label: '1 L reservoir',
    detail: 'Condensed moisture collects into the removable 1-litre bottom tank with monitored fill level.',
    specTag: 'Fill-level monitored',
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
    specTag: 'Controller & relay',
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
    specTag: '318 × 255 × 159 mm',
    hardwareStep: 4,
    hardwarePart: null,
    inspectLabel: 'Explore exploded view in 3D',
  },
]

function fmt(sec: number) {
  const s = Math.max(0, Math.floor(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export default function ProductFilm({ playRequestSeq = 0, onInspectHardware }: Props) {
  const sectionRef = useRef<HTMLElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const lastPlaySeqRef = useRef(0)

  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [buffering, setBuffering] = useState(false)
  const [duration, setDuration] = useState(20)
  const [currentTime, setCurrentTime] = useState(0)
  const [playbackRate, setPlaybackRate] = useState<1 | 0.5>(1)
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

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const onVisibility = () => {
      if (document.hidden && videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause()
        setPlaying(false)
      }
    }

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry && !entry.isIntersecting && videoRef.current && !videoRef.current.paused) {
          videoRef.current.pause()
          setPlaying(false)
        }
      },
      { threshold: 0.05 },
    )

    io.observe(section)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  useEffect(() => {
    if (playRequestSeq <= 0 || playRequestSeq === lastPlaySeqRef.current) return
    lastPlaySeqRef.current = playRequestSeq
    const vid = videoRef.current
    if (!vid || failed) return
    vid.muted = true
    setMuted(true)
    vid.playbackRate = playbackRate
    vid.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
  }, [playRequestSeq, failed, playbackRate])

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
    const next: 1 | 0.5 = playbackRate === 1 ? 0.5 : 1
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
        ref={sectionRef}
        id="v2-film"
        aria-labelledby="v2-film-title"
        className="v2-dark border-y border-[var(--v2-anchor-line)] bg-[var(--v2-cinema-bg)] py-6 text-[#f0f6fe] lg:py-7"
      >
        <div className="v2-shell">
          <div className="mx-auto max-w-[780px]">
            {/* Compact Cinema Masthead: Title left, 3D Hardware Handoff right */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono text-[12px] font-medium tracking-[0.12em] text-[#93c5fd] uppercase">
                  02 · 20-Second Hardware Film
                </p>
                <h2
                  id="v2-film-title"
                  className="v2-h2 mt-1.5 text-white"
                >
                  See the unit in motion.
                </h2>
              </div>

              {onInspectHardware && (
                <button
                  type="button"
                  onClick={() =>
                    onInspectHardware(activeChapterObj.hardwareStep, activeChapterObj.hardwarePart)
                  }
                  className="inline-flex min-h-[44px] w-fit shrink-0 items-center gap-1.5 border-b border-white/50 pb-1 text-[13.5px] font-medium text-white whitespace-nowrap transition-colors hover:border-[#93c5fd] hover:text-[#93c5fd]"
                >
                  <span>{activeChapterObj.inspectLabel}</span>
                  <ArrowDownRight className="size-4" strokeWidth={2} aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Framed 16:9 Cinema Plate (fits comfortably inside a single 900px viewport with controls & chapters) */}
            <div
              role="region"
              tabIndex={0}
              onKeyDown={handleStageKeyDown}
              aria-label="Hardware film player. Press Space or K to play or pause, Left or Right arrows to seek 2 seconds, M to mute, or F for fullscreen."
              className="mt-3.5 overflow-hidden rounded-[14px] border border-[var(--v2-anchor-line)] bg-[#060f1d] shadow-[0_24px_56px_-24px_rgba(2,8,18,0.85)] focus-visible:outline-2 focus-visible:outline-[#93c5fd] focus-visible:outline-offset-2 lg:mt-4"
            >
          <div className="relative aspect-[16/9] w-full bg-[#060f1d]">
            {failed ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center text-[#eaf2fc]">
                <img
                  src="/v2-hero-poster.webp"
                  alt="MoldGuard hardware preview"
                  className="max-h-[220px] w-auto object-contain"
                />
                <p className="text-[14px] text-[#c4d5e8]">
                  The film could not load. Check your connection and try again.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFailed(false)
                    setRetryKey((k) => k + 1)
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] border border-[#eaf2fc]/30 bg-[#173860] px-4 text-[13.5px] font-medium text-white hover:border-white"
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
                  preload="none"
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
                  className="h-full w-full cursor-pointer object-cover bg-[#060f1d]"
                />

                {buffering && (
                  <span
                    role="status"
                    aria-live="polite"
                    className="pointer-events-none absolute top-4 left-4 rounded-[4px] border border-[#eaf2fc]/22 bg-[#0b1b30] px-3 py-1.5 text-[12.5px] font-medium text-[#eaf2fc]"
                  >
                    Buffering...
                  </span>
                )}

                {!playing && !buffering && (
                  <button
                    type="button"
                    aria-label="Play 20-second hardware film"
                    onClick={togglePlay}
                    className="absolute inset-0 m-auto grid size-[72px] place-items-center rounded-full border border-white/65 bg-[#081322]/90 text-white shadow-[0_12px_32px_rgba(2,8,18,0.65)] ring-4 ring-white/10 transition-all duration-200 hover:scale-105 hover:bg-[#1745c2] hover:ring-white/25 active:scale-95 motion-reduce:hover:scale-100"
                  >
                    <Play className="ml-0.5 size-6 fill-current" aria-hidden="true" />
                  </button>
                )}
              </>
            )}
          </div>

          {/* Restrained Attached Cinema Transport Bar */}
          <div className="border-t border-[var(--v2-anchor-line)] bg-[#081322] px-3.5 py-2 sm:px-5">
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
              <div className="order-2 flex flex-wrap items-center justify-between gap-2 sm:order-1 sm:justify-start">
                <button
                  type="button"
                  disabled={failed}
                  onClick={togglePlay}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] border border-[#eaf2fc]/28 bg-[#112744] px-3.5 text-[13px] font-medium text-[#f0f6fe] transition-colors hover:border-white hover:bg-[#17365e] disabled:opacity-40"
                >
                  {playing ? (
                    <Pause className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Play className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  )}
                  <span>{playing ? 'Pause' : 'Play'}</span>
                </button>
                <span className="font-mono text-[12.5px] text-[#c4d5e8] v2-tabular whitespace-nowrap">
                  {fmt(currentTime)} / {fmt(duration)}
                </span>
              </div>

              <div className="order-1 relative flex min-h-[44px] flex-1 items-center rounded-[4px] focus-within:outline-2 focus-within:outline-[#93c5fd] focus-within:outline-offset-2 sm:order-2">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 overflow-hidden bg-white/16"
                >
                  <div
                    className="h-full bg-[#75b8ff]"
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

              <div className="order-3 flex items-center justify-between gap-1.5 sm:justify-end">
                <button
                  type="button"
                  disabled={failed}
                  aria-pressed={!muted}
                  aria-label={muted ? 'Unmute film' : 'Mute film'}
                  onClick={toggleMute}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-[8px] border border-[#eaf2fc]/28 bg-[#112744] px-3 text-[13px] font-medium text-[#f0f6fe] transition-colors hover:border-white hover:bg-[#17365e] disabled:opacity-40"
                >
                  {muted ? (
                    <VolumeX className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Volume2 className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  )}
                  <span className="sr-only md:not-sr-only">{muted ? 'Unmute' : 'Mute'}</span>
                </button>
                <button
                  type="button"
                  disabled={failed}
                  aria-label={`${playbackRate}× playback speed, toggle slow motion`}
                  onClick={cycleSpeed}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-[8px] border border-[#eaf2fc]/28 bg-[#112744] px-3 text-[13px] font-medium text-[#f0f6fe] transition-colors hover:border-white hover:bg-[#17365e] disabled:opacity-40"
                >
                  <Gauge className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  <span className="font-mono v2-tabular">{playbackRate}×</span>
                </button>
                <button
                  type="button"
                  disabled={failed}
                  aria-label="Replay film"
                  onClick={() => jumpChapter(0)}
                  className="grid size-11 place-items-center rounded-[8px] border border-[#eaf2fc]/28 bg-[#112744] text-[#f0f6fe] transition-colors hover:border-white hover:bg-[#17365e] disabled:opacity-40"
                >
                  <RotateCcw className="size-4" strokeWidth={2} aria-hidden="true" />
                </button>
                {canFullscreen && (
                  <button
                    type="button"
                    disabled={failed}
                    aria-label="Fullscreen film"
                    onClick={openFullscreen}
                    className="grid size-11 place-items-center rounded-[8px] border border-[#eaf2fc]/28 bg-[#112744] text-[#f0f6fe] transition-colors hover:border-white hover:bg-[#17365e] disabled:opacity-40"
                  >
                    <Maximize2 className="size-4" strokeWidth={2} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

            {/* Chapter Caption + 5-Column Hairline Chapter Index */}
            <div className="mt-3 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
              <p className="font-mono text-[12px] text-[#93c5fd] whitespace-nowrap v2-tabular">
                0{activeChapter + 1} / 0{CHAPTERS.length} · {activeChapterObj.stamp} · {activeChapterObj.label}
              </p>
              <p className="text-[15px] leading-snug text-[#c4d5e8]">
                {activeChapterObj.detail}
              </p>
            </div>

            <div
              role="group"
              aria-label="Film chapters"
              className="mt-2.5 grid grid-cols-2 border-t border-[var(--v2-anchor-line)] md:grid-cols-5"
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
                    className={`group relative flex min-h-[54px] flex-col items-start justify-between border-b border-[var(--v2-anchor-line)] px-3.5 py-2.5 text-left transition-colors disabled:opacity-40 md:border-b-0 ${
                      idx === CHAPTERS.length - 1 ? 'col-span-2 md:col-span-1' : ''
                    } ${
                      idx % 2 === 1 ? 'border-l border-[var(--v2-anchor-line)] md:border-l-0' : ''
                    } ${
                      idx > 0 ? 'md:border-l md:border-[var(--v2-anchor-line)]' : ''
                    } ${active ? 'bg-white/[0.14] text-white' : 'text-[#d3e1f0] hover:bg-white/[0.06] hover:text-white'}`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 top-[-1px] h-[3px] bg-[#8cc6ff]"
                      />
                    )}
                    <span className={`font-mono text-[12px] v2-tabular ${active ? 'text-[#a5d2ff]' : 'text-[#8fb8e6]'}`}>{ch.stamp}</span>
                    <span className="mt-1 text-[13.5px] font-semibold leading-snug">{ch.label}</span>
                    <span className={`mt-0.5 text-[12px] leading-snug ${active ? 'text-[#dbe8f6]' : 'text-[#b9cee2]'}`}>{ch.specTag}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </section>
  )
}
