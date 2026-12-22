import { useState } from 'react'
import { motion } from 'motion/react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Eye,
  Layers,
  Minus,
  Moon,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  ScanEye,
  Sun,
  Wind,
} from 'lucide-react'
import V2DeviceViewer from './V2DeviceViewer'
import type { V2Backdrop, V2CameraPreset, V2Finish, V2ViewerMode } from './V2DeviceScene'
import { prefersReducedMotion } from '../lib/motion'
import bathImage from '../assets/images/mg_room_bathroom_1797808218110.jpg'
import closetImage from '../assets/images/mg_room_closet_1797808216969.jpg'
import basementImage from '../assets/images/mg_room_basement_1797808217390.jpg'
import { HERO, OFFER, PROBLEM, SAMPLE } from '../content'

type Props = {
  onJump: (sectionId: string) => void
  onSelectRoomPreset: (presetLabel: string) => void
}

const EASE = [0.22, 1, 0.36, 1] as const

const ROOM_CARDS = [
  {
    preset: 'Bathroom',
    title: 'Bathrooms & showers',
    caption: 'Brief steam spikes stay calm; lingering moisture triggers drying.',
    metric: '71% RH · 9 hrs sample',
    rhPct: 71,
    band: 'Watch',
    bandColor: '#9c6200',
    image: bathImage,
    alt: 'Minimalist bathroom with dry glass shower and soft daylight',
  },
  {
    preset: 'Closet',
    title: 'Closed wardrobes',
    caption: 'Stale air behind closed doors stays watched without daily checks.',
    metric: '79% RH · 26 hrs sample',
    rhPct: 79,
    band: 'Act',
    bandColor: '#bf2d2a',
    image: closetImage,
    alt: 'Calm built-in wardrobe filled with neatly spaced linen garments',
  },
  {
    preset: 'Basement',
    title: 'Cool lower corners',
    caption: 'Cold walls and warm air meet below the dew point first.',
    metric: '86% RH · 41 hrs sample',
    rhPct: 86,
    band: 'Act',
    bandColor: '#bf2d2a',
    image: basementImage,
    alt: 'Refined concrete lower-level study nook with warm indirect light',
  },
]

function RoomPhoto({ src, alt, title }: { src: string; alt: string; title: string }) {
  const [broken, setBroken] = useState(false)
  if (broken) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,#eaf2fc_0%,#d4e3f3_100%)] p-6 text-center text-[13.5px] font-medium text-[#15385e]">
        {title}
      </div>
    )
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setBroken(true)}
      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
    />
  )
}

const MODE_OPTIONS: { id: V2ViewerMode; label: string; Icon: typeof Eye }[] = [
  { id: 'tour', label: 'Assembled', Icon: Eye },
  { id: 'cutaway', label: 'Cutaway', Icon: ScanEye },
  { id: 'explode', label: 'Exploded', Icon: Layers },
]

const CAMERA_PRESETS: { id: V2CameraPreset; label: string }[] = [
  { id: 'hero', label: '3/4' },
  { id: 'front', label: 'Front' },
  { id: 'top', label: 'Top' },
]

const FINISH_SWATCHES: { id: V2Finish; label: string; swatch: string }[] = [
  { id: 'arctic', label: 'Arctic finish', swatch: '#d5e0ec' },
  { id: 'slate', label: 'Slate finish', swatch: '#2d3f56' },
  { id: 'glacier', label: 'Glacier finish', swatch: '#8abae9' },
]

const clampZoom = (z: number) => Math.min(2.8, Math.max(0.68, z))

export default function V2Hero({ onJump, onSelectRoomPreset }: Props) {
  const [heroMode, setHeroMode] = useState<V2ViewerMode>('tour')
  const [cameraPreset, setCameraPreset] = useState<V2CameraPreset>('hero')
  const [finish, setFinish] = useState<V2Finish>('arctic')
  const [backdrop, setBackdrop] = useState<V2Backdrop>('studio')
  const [showFlow, setShowFlow] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [resetKey, setResetKey] = useState(0)
  const [heroSpin, setHeroSpin] = useState(() => !prefersReducedMotion())
  const [fallback, setFallback] = useState(false)

  const handleReset = () => {
    setCameraPreset('hero')
    setZoom(1)
    setResetKey((k) => k + 1)
  }

  return (
    <>
      {/* Flagship Studio Hardware Hero calibrated so header + intro + CTA + full uncropped 3D unit +
          entire control dock all fit comfortably above the fold on 1440×900 desktop. */}
      <section
        id="v2-top"
        className="border-b border-[#d5e2f0] bg-[linear-gradient(180deg,#f7fbff_0%,#eef4fc_68%,#eaf2fc_100%)]"
      >
        <div className="v2-shell pt-6 pb-12 lg:pt-7 lg:pb-14">
          {/* Centered editorial intro */}
          <div className="mx-auto max-w-[780px] text-center">
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, ease: EASE }}
              className="mx-auto max-w-[16ch] text-[clamp(2.2rem,4.5vw,3.75rem)] leading-[1.02] text-[#15385e]"
            >
              Keep one damp room under control.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.44, delay: 0.06, ease: EASE }}
              className="mx-auto mt-3.5 max-w-[56ch] text-[15.5px] leading-[1.52] text-[#364e68] sm:text-[16.5px]"
            >
              {HERO.lede}
            </motion.p>

            {/* Single calm action row with one-time price */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.44, delay: 0.12, ease: EASE }}
              className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5"
            >
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.985 }}
                type="button"
                onClick={() => onJump('v2-feedback')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#1d4ed8] px-5 py-2.5 text-[14.5px] font-medium text-white shadow-[0_12px_24px_-12px_rgba(29,78,216,0.72)] whitespace-nowrap shrink-0 transition-colors hover:bg-[#15385e]"
              >
                {HERO.primary.label}
                <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
              </motion.button>

              <button
                type="button"
                onClick={() => onJump('v2-film')}
                className="inline-flex min-h-[42px] items-center gap-1.5 text-[14px] font-medium text-[#15385e] whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-[#1d4ed8] hover:underline"
              >
                <Play className="size-3.5" fill="currentColor" strokeWidth={1.8} aria-hidden="true" />
                Watch 20s film
              </button>

              <button
                type="button"
                onClick={() => onJump('v2-features')}
                className="inline-flex min-h-[42px] items-center gap-1.5 text-[14px] font-medium text-[#15385e] whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-[#1d4ed8] hover:underline"
              >
                See how it works
                <ArrowDown className="size-4" strokeWidth={2} aria-hidden="true" />
              </button>

              <span className="hidden h-4 w-px bg-[#15385e]/18 sm:inline-block" aria-hidden="true" />

              <p className="text-[13.5px] text-[#364e68] v2-tabular whitespace-nowrap">
                <strong className="font-display text-[16px] font-bold text-[#15385e]">
                  {OFFER.price}
                </strong>{' '}
                one-time · no subscription
              </p>
            </motion.div>
          </div>

          {/* Interactive 3D Studio Stage (NO transform/will-change wrapper around WebGL) */}
          <div
            className={`mt-6 overflow-hidden rounded-[22px] border lg:mt-7 ${
              backdrop === 'daylight'
                ? 'border-[#c5d7ec] bg-[#eef4fc] shadow-[0_32px_68px_-34px_rgba(15,39,71,0.28)]'
                : 'v2-dark border-[#1d3a62]/70 bg-[#0b1c31] shadow-[0_36px_76px_-34px_rgba(9,23,40,0.62)]'
            }`}
          >
            {/* Unobstructed full-bleed studio viewport */}
            <div
              className={
                fallback
                  ? `${backdrop === 'daylight' ? 'v2-studio-daylight' : 'v2-studio-stage'} relative aspect-[16/10] w-full`
                  : `${backdrop === 'daylight' ? 'v2-studio-daylight' : 'v2-studio-stage'} relative h-[320px] w-full sm:h-[380px] lg:h-[clamp(350px,46vh,430px)]`
              }
            >
              <V2DeviceViewer
                active={null}
                onSelect={() => {}}
                mode={heroMode}
                cameraPreset={cameraPreset}
                finish={finish}
                backdrop={backdrop}
                showFlow={showFlow}
                zoom={zoom}
                onZoomChange={setZoom}
                onModeShortcut={(m) => {
                  setHeroMode(m)
                  if (m === 'explode') setHeroSpin(false)
                }}
                onToggleFlow={() => {
                  setShowFlow((v) => {
                    const next = !v
                    if (next && heroMode === 'tour') setHeroMode('cutaway')
                    return next
                  })
                }}
                onRequestReset={handleReset}
                autoSpin={heroSpin}
                resetKey={resetKey}
                hotspots={false}
                onFallback={() => setFallback(true)}
              />
            </div>

            {/* Sleek single-row control dock cleanly BELOW the canvas (never occludes hardware) */}
            <div className="v2-dark flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-[#eaf2fc]/12 bg-[#091729] px-3 py-2.5 sm:px-4 lg:flex-nowrap">
              {!fallback ? (
                <div className="flex flex-wrap items-center gap-1.5 lg:flex-nowrap">
                  {/* View mode switcher: Assembled / Cutaway / Exploded */}
                  <div
                    role="group"
                    aria-label="Hero model view mode"
                    className="inline-flex rounded-[9px] bg-[#eaf2fc]/8 p-0.5"
                  >
                    {MODE_OPTIONS.map(({ id, label, Icon }) => {
                      const active = heroMode === id
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setHeroMode(id)
                            if (id === 'explode') setHeroSpin(false)
                          }}
                          aria-pressed={active}
                          className={`relative inline-flex min-h-[30px] items-center gap-1 rounded-[7px] px-2.5 text-[11.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                            active ? 'text-[#0f2747]' : 'text-[#c3d3e7] hover:text-white'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="v2-hero-mode-pill"
                              transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                              className="absolute inset-0 rounded-[7px] bg-white"
                            />
                          )}
                          <Icon className="relative z-10 size-3.5" strokeWidth={2} aria-hidden="true" />
                          <span className="relative z-10">{label}</span>
                        </button>
                      )
                    })}
                  </div>

                  {/* Camera angle shortcuts */}
                  <div
                    role="group"
                    aria-label="Camera angle"
                    className="hidden items-center gap-0.5 border-l border-[#eaf2fc]/14 pl-1.5 md:inline-flex"
                  >
                    {CAMERA_PRESETS.map((preset) => {
                      const isOn = cameraPreset === preset.id
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          aria-pressed={isOn}
                          onClick={() => {
                            setCameraPreset(preset.id)
                            setResetKey((k) => k + 1)
                          }}
                          className={`min-h-[30px] rounded-[7px] px-2 text-[11.5px] font-medium whitespace-nowrap transition-colors ${
                            isOn
                              ? 'bg-[#1d4ed8]/40 text-white'
                              : 'text-[#a8bcd4] hover:text-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      )
                    })}
                  </div>

                  {/* Finish swatches */}
                  <div
                    role="group"
                    aria-label="Enclosure finish"
                    className="inline-flex items-center gap-1 border-l border-[#eaf2fc]/14 pl-1.5"
                  >
                    {FINISH_SWATCHES.map((sw) => {
                      const isOn = finish === sw.id
                      return (
                        <button
                          key={sw.id}
                          type="button"
                          onClick={() => setFinish(sw.id)}
                          aria-label={sw.label}
                          aria-pressed={isOn}
                          title={sw.label}
                          className={`grid size-[24px] place-items-center rounded-full border transition-transform hover:scale-110 ${
                            isOn
                              ? 'border-[#93c5fd] ring-2 ring-[#60a5fa]/45'
                              : 'border-white/25'
                          }`}
                        >
                          <span
                            className="size-3.5 rounded-full"
                            style={{ backgroundColor: sw.swatch }}
                          />
                        </button>
                      )
                    })}
                  </div>

                  {/* Airflow & condensation overlay */}
                  <button
                    type="button"
                    onClick={() =>
                      setShowFlow((v) => {
                        const next = !v
                        if (next && heroMode === 'tour') setHeroMode('cutaway')
                        return next
                      })
                    }
                    aria-pressed={showFlow}
                    title="Toggle airflow and condensation stream"
                    className={`inline-flex min-h-[30px] items-center gap-1 rounded-[8px] border px-2 text-[11.5px] font-medium whitespace-nowrap transition-colors ${
                      showFlow
                        ? 'border-[#67e8f9]/65 bg-[#0e7490]/35 text-white'
                        : 'border-[#eaf2fc]/18 text-[#c3d3e7] hover:border-[#eaf2fc]/45 hover:text-white'
                    }`}
                  >
                    <Wind className="size-3.5" strokeWidth={2} aria-hidden="true" />
                    <span className="hidden sm:inline">Flow</span>
                  </button>

                  {/* Zoom -/+ controls */}
                  <div className="inline-flex items-center overflow-hidden rounded-[8px] border border-[#eaf2fc]/18">
                    <button
                      type="button"
                      onClick={() => setZoom((z) => clampZoom(z - 0.18))}
                      aria-label="Zoom out"
                      className="grid size-[28px] place-items-center text-[#c3d3e7] transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <Minus className="size-3" strokeWidth={2} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => clampZoom(z + 0.18))}
                      aria-label="Zoom in"
                      className="grid size-[28px] place-items-center border-l border-[#eaf2fc]/14 text-[#c3d3e7] transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <Plus className="size-3" strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>

                  {/* Backdrop switch (Studio dark vs Daylight ice-silver) */}
                  <button
                    type="button"
                    onClick={() => setBackdrop((b) => (b === 'studio' ? 'daylight' : 'studio'))}
                    aria-label={
                      backdrop === 'studio'
                        ? 'Switch to Daylight studio backdrop'
                        : 'Switch to Dark studio backdrop'
                    }
                    title={backdrop === 'studio' ? 'Daylight backdrop' : 'Studio backdrop'}
                    className="grid size-[30px] place-items-center rounded-[8px] border border-[#eaf2fc]/18 text-[#c3d3e7] transition-colors hover:border-[#eaf2fc]/45 hover:text-white"
                  >
                    {backdrop === 'studio' ? (
                      <Sun className="size-3.5" strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <Moon className="size-3.5" strokeWidth={2} aria-hidden="true" />
                    )}
                  </button>

                  {/* Spin & Reset */}
                  <button
                    type="button"
                    onClick={() => setHeroSpin((v) => !v)}
                    aria-pressed={heroSpin}
                    aria-label={heroSpin ? 'Pause rotation' : 'Auto-rotate'}
                    title={heroSpin ? 'Pause rotation' : 'Auto-rotate'}
                    className={`grid size-[30px] place-items-center rounded-[8px] border transition-colors ${
                      heroSpin
                        ? 'border-[#93c5fd]/55 bg-[#1d4ed8]/30 text-white'
                        : 'border-[#eaf2fc]/18 text-[#c3d3e7] hover:border-[#eaf2fc]/45 hover:text-white'
                    }`}
                  >
                    <RefreshCw className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Reset camera view"
                    title="Reset camera view"
                    className="grid size-[30px] place-items-center rounded-[8px] border border-[#eaf2fc]/18 text-[#c3d3e7] transition-colors hover:border-[#eaf2fc]/45 hover:text-white"
                  >
                    <RotateCcw className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <span className="text-[12.5px] text-[#c3d3e7]">MoldGuard hardware assembly</span>
              )}

              {/* Right quiet sample metadata + jump to 12-part explorer */}
              <div className="flex shrink-0 items-center gap-3 text-[11.5px] text-[#a8bcd4] v2-tabular whitespace-nowrap">
                <span className="hidden xl:inline">
                  Sample: <strong className="text-white">{SAMPLE.room}</strong> ·{' '}
                  <span className="font-mono font-medium text-[#8ee3dc]">
                    {SAMPLE.index}/100 {SAMPLE.band}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onJump('v2-hardware')}
                  className="inline-flex items-center gap-1 font-medium text-[#93c5fd] whitespace-nowrap underline-offset-4 hover:text-white hover:underline"
                >
                  Inspect 12 parts
                  <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* 3 core buyer outcomes from original HERO.bullets */}
          <div className="mt-10 grid gap-6 border-t border-[#15385e]/12 pt-7 md:grid-cols-3 md:gap-0">
            {HERO.bullets.map((bullet, i) => (
              <div
                key={bullet.title}
                className={
                  i === 0
                    ? 'md:pr-8'
                    : i === 1
                      ? 'md:border-l md:border-[#15385e]/12 md:px-8'
                      : 'md:border-l md:border-[#15385e]/12 md:pl-8'
                }
              >
                <span className="v2-tabular font-mono text-[12px] font-medium text-[#1d4ed8]">
                  0{i + 1}
                </span>
                <h2 className="mt-1.5 font-display text-[17.5px] leading-snug font-[650] text-[#15385e]">
                  {bullet.title}
                </h2>
                <p className="mt-1 text-[14px] leading-relaxed text-[#425a75]">{bullet.body}</p>
              </div>
            ))}
          </div>

          <p className="mt-6 text-center text-[13.5px] text-[#364e68]">{HERO.compare}</p>
        </div>
      </section>

      {/* Problem & Real Rooms Section on crisp #ffffff */}
      <section id="v2-rooms" className="border-b border-[#d5e2f0] bg-white py-20 lg:py-24">
        <div className="v2-shell">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.48, ease: EASE }}
            className="grid gap-10 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:gap-16"
          >
            <div>
              <h2 className="max-w-[16ch] text-[clamp(2rem,3.4vw,2.85rem)] leading-[1.06] text-[#15385e]">
                {PROBLEM.title}
              </h2>
              <p className="mt-4 max-w-[44ch] text-[16px] leading-[1.62] text-[#425a75]">
                {PROBLEM.lede}
              </p>
              <p className="mt-5 max-w-[44ch] border-t border-[#e3ecf7] pt-4 text-[14.5px] leading-[1.6] font-medium text-[#15385e]">
                {PROBLEM.bridge}
              </p>
            </div>

            <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
              {PROBLEM.items.map((item) => (
                <div key={item.n} className="border-t border-[#d5e2f0] pt-4">
                  <span className="v2-tabular font-mono text-[12px] font-medium text-[#1d4ed8]">
                    {item.n}
                  </span>
                  <h3 className="mt-2 text-[17px] leading-snug text-[#15385e]">{item.title}</h3>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[#425a75]">{item.body}</p>
                </div>
              ))}
            </div>
          </motion.div>

          <div className="mt-16 border-t border-[#e3ecf7] pt-14 lg:mt-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h3 className="text-[clamp(1.45rem,2.4vw,1.95rem)] leading-[1.12] text-[#15385e]">
                  Where damp quietly builds first.
                </h3>
                <p className="mt-2 max-w-[44ch] text-[14.5px] text-[#425a75]">
                  Select a room to load its sample humidity profile inside the Risk Lab.
                </p>
              </div>
              <p className="v2-tabular text-[12.5px] text-[#425a75]">
                Risk bands:{' '}
                <span className="font-medium text-[#177069]">Safe 0–49</span>
                <span className="mx-1.5 text-[#8ca3be]" aria-hidden="true">·</span>
                <span className="font-medium text-[#9c6200]">Watch 50–74</span>
                <span className="mx-1.5 text-[#8ca3be]" aria-hidden="true">·</span>
                <span className="font-medium text-[#bf2d2a]">Act 75–100</span>
              </p>
            </div>

            <div className="mt-8 grid gap-7 md:grid-cols-3 lg:gap-9">
              {ROOM_CARDS.map((room, i) => (
                <motion.button
                  key={room.preset}
                  type="button"
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.46, delay: i * 0.06, ease: EASE }}
                  onClick={() => onSelectRoomPreset(room.preset)}
                  className="group flex flex-col rounded-[18px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] focus-visible:ring-offset-4"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-[#eaf2fc]">
                    <RoomPhoto src={room.image} alt={room.alt} title={room.title} />
                  </div>
                  <div className="mt-4 flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h4 className="text-[19px] leading-snug text-[#15385e] transition-colors group-hover:text-[#1d4ed8]">
                          {room.title}
                        </h4>
                        <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-[#1d4ed8]">
                          <span className="opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                            Simulate
                          </span>
                          <ArrowUpRight
                            className="size-4 text-[#425a75] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#1d4ed8]"
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                      <p className="mt-1.5 text-[14px] leading-relaxed text-[#425a75]">
                        {room.caption}
                      </p>
                    </div>
                    <div className="mt-4 pt-3">
                      <div
                        aria-hidden="true"
                        className="mb-2.5 h-[3px] w-full overflow-hidden rounded-full bg-[#e3ecf7]"
                      >
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${room.rhPct}%`, backgroundColor: room.bandColor }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[12.5px]">
                        <span className="v2-tabular font-mono text-[#364e68]">{room.metric}</span>
                        <span className="font-medium" style={{ color: room.bandColor }}>
                          {room.band}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
