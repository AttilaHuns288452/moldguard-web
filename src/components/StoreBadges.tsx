/**
 * The companion app ships with the hardware. This page shows the finished app
 * experience without asking visitors to request a separate build.
 */
export default function StoreBadges() {
  return (
    <div className="rounded-soft border border-line bg-paper-deep p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12px] font-[650] tracking-[0.1em] text-ink-3 uppercase">Companion app</p>
        <span className="rounded-full border border-line-hi bg-card px-3 py-1 text-[12px] font-[650] text-ink-2">Included with MoldGuard</span>
      </div>
      <p className="mt-3 max-w-[54ch] text-[15px] leading-relaxed text-ink-2">
        Monitor the room, review the Mold Risk Index, receive alerts and control the device from the companion app.
      </p>
      <span className="mt-4 inline-flex min-h-11 items-center text-[14px] font-[650] text-ink-2">
        Available with the device
      </span>
    </div>
  )
}
