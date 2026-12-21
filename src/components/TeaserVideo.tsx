import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { prefersReducedMotion } from '../lib/motion'

/**
 * 20 s MoldGuard teaser (1280x720 H.264 + AAC, moov before mdat) — the default
 * #meet showcase from round 8b. The interactive WebGL scene mounts only when
 * the user picks "Explore interactive 3D"; this file never imports it.
 *
 * Autoplay rules: muted, in view (IntersectionObserver, threshold 0.35), and
 * only when prefers-reduced-motion is not set. Under reduced motion the poster
 * stays and the Play control starts playback. `play()` is always caught: a
 * rejected autoplay must never surface as an uncaught console error.
 *
 * Controls sit bottom-RIGHT as a pair (play/pause then mute): the poster has a
 * baked "MoldGuard · avisala.exe" pill bottom-centre, ~3 s shows that pill
 * top-left, and the end card (16-20 s) carries a bottom-left credit line, so
 * only the right corner is clear for the whole 20 s. 44x44 targets (size-11).
 */
export default function TeaserVideo() {
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  // A pause the user chose survives scrolling the section out and back in;
  // an unmute does not (re-entering starts muted again, as the footer says).
  const userPaused = useRef(false)

  useEffect(() => {
    const v = ref.current
    if (!v) return
    // React does not reliably write the muted property to the DOM node; set it
    // directly (and defaultMuted) so autoplay policies see a muted element.
    v.muted = true
    v.defaultMuted = true
    // Do not leave audio running in a background tab — including under reduced
    // motion, where the observer below is not installed.
    const onVis = () => { if (document.hidden) v.pause() }
    document.addEventListener('visibilitychange', onVis)
    if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) {
      return () => document.removeEventListener('visibilitychange', onVis)
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            if (userPaused.current) continue
            v.muted = true
            setMuted(true)
            v.play().catch(() => {})
          } else {
            v.pause()
          }
        }
      },
      { threshold: 0.35 },
    )
    io.observe(v)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  const togglePlay = () => {
    const v = ref.current
    if (!v) return
    if (v.paused) {
      userPaused.current = false
      v.play().catch(() => {})
    } else {
      userPaused.current = true
      v.pause()
    }
  }

  const toggleMute = () => {
    const v = ref.current
    if (!v) return
    v.muted = !v.muted
    setMuted(v.muted)
  }

  return (
    <div data-meet-panel="video" className="flex flex-1 flex-col">
      {/* The stage fills whatever height the row gives the card (the components
          panel beside it is the taller one at 1024px), so the video sits centred
          in a dark player field instead of leaving a pale gap under the strip. */}
      <div className="flex flex-1 items-center justify-center bg-[#05080f]">
      <div className="relative aspect-video max-h-full w-full overflow-hidden bg-[#05080f]">
        <video
          ref={ref}
          data-teaser-video
          poster="/moldguard-teaser-poster.jpg"
          muted
          playsInline
          loop
          preload="metadata"
          width={1280}
          height={720}
          className="h-full w-full object-cover"
          aria-label="20 second MoldGuard teaser render. A white enclosure on a dark studio backdrop shows its green LCD, a Mold Risk Index card reading 38 of 100 Safe, an exploded stack with fans and heatsink, the controller board, and an end card with the price and site address."
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onClick={togglePlay}
        >
          <source src="/moldguard-teaser.mp4" type="video/mp4" />
        </video>

        {/* Bottom scrim so the corner controls stay legible over bright frames. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-black/55 to-transparent sm:h-20" />

        {!playing && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 m-auto grid size-14 place-items-center rounded-full bg-deep/80 text-white ring-1 ring-white/25">
            <Play className="size-5 translate-x-0.5" strokeWidth={2} fill="currentColor" />
          </span>
        )}

        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? 'Pause the teaser video' : 'Play the teaser video'}
          className="absolute right-14 bottom-2 grid size-11 place-items-center rounded-full bg-black/60 text-white ring-1 ring-white/20 transition-colors hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {playing ? <Pause className="size-4" strokeWidth={2} aria-hidden="true" /> : <Play className="size-4 translate-x-px" strokeWidth={2} aria-hidden="true" />}
        </button>
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? 'Unmute the teaser video' : 'Mute the teaser video'}
          className="absolute right-2 bottom-2 grid size-11 place-items-center rounded-full bg-black/60 text-white ring-1 ring-white/20 transition-colors hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {muted ? <VolumeX className="size-4" strokeWidth={2} aria-hidden="true" /> : <Volume2 className="size-4" strokeWidth={2} aria-hidden="true" />}
        </button>
      </div>
      </div>

      {/* The HUD card in the video shows the same 38/100 / 55% RH reading as the
          rest of the site without a qualifier; this strip carries it. The
          render also bakes a "MoldGuard · avisala.exe" credit pill: it is part
          of the supplied asset and stays. */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line px-4 py-2.5">
        <span className="text-[12px] text-ink-3">Teaser render · sample readings</span>
        <span className="measure text-[12px] text-ink-3">20 s · muted by default</span>
      </div>
    </div>
  )
}
