import { SAMPLE } from '../content'

/**
 * The ANALYZE illustration: a white card holding a semicircular risk dial with
 * three zones, the band axis, a needle, the score and the reading strip.
 *
 * The score, needle position, band and caption all read SAMPLE, the site's
 * one canonical illustrative reading (DIRECTION.md: 38/100, Safe, Bedroom,
 * 55% RH, 28°C, 2h, dew margin +4.1°C). The Act/Watch scenario table stays
 * only on /features (RISK_SCENARIOS), so the dial can never show one reading
 * while its caption quotes another scenario's numbers.
 */
export default function RiskGaugeCard() {
  const sc = SAMPLE
  const cx = 80
  const cy = 74
  const r = 62
  const angle = Math.PI * (1 - sc.index / 100) // 0 rad = left, pi = right
  // The score lives below the SVG (no -mt-6 pull), so a full-length needle from
  // the hub can never cross the digits.
  const nx = cx + r * Math.cos(angle)
  const ny = cy - r * Math.sin(angle)
  const dew = `${sc.dew < 0 ? '−' : '+'}${Math.abs(sc.dew).toFixed(1)}°C`

  return (
    <figure className="w-full max-w-[212px] overflow-hidden rounded-soft border border-line bg-card shadow-e1">
      <svg
        viewBox="0 -1 160 94"
        className="mx-auto mt-4 block w-[160px]"
        role="img"
        aria-label={`Mold Risk Index dial showing ${sc.index} out of 100, ${sc.band} band`}
      >
        {/* the approved PDF zone art (blue / light blue / navy) stays intact:
            brand palette guardrail. Its drawn boundaries place every sample in
            its band (31/38 Safe, 58 Watch, 87/93 Act); it is illustration
            geometry, not a published numeric threshold (DIRECTION.md). The
            Safe/Watch/Act legend dots + ring on /features carry BAND_INK. */}
        <path d="M10 74a70 70 0 0 1 46.7 -66.4" fill="none" stroke="var(--color-accent, #2563eb)" strokeWidth="9" strokeLinecap="round" />
        <path d="M56.7 7.6a70 70 0 0 1 46.6 0" fill="none" stroke="#8fc4e8" strokeWidth="9" />
        <path d="M103.3 7.6a70 70 0 0 1 46.7 66.4" fill="none" stroke="var(--color-deep, #15385e)" strokeWidth="9" strokeLinecap="round" />
        <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="var(--color-deep, #15385e)" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r="3.5" fill="var(--color-deep, #15385e)" />
      </svg>
      <div className="mt-1 text-center">
        <p className="measure text-[1.5rem] leading-none font-semibold text-deep">
          {sc.index}<span className="text-[12px] font-medium text-ink-3">/100</span>
        </p>
      </div>
      {/* Flow row: three labels in equal free space can never collide at 212px.
          (Absolute placement at arc centres produced "WATCHACT" in review.) */}
      <div className="mx-auto mt-2 flex w-[160px] justify-between text-[12px] tracking-[0.08em] text-ink-2 uppercase">
        <span>Safe</span><span>Watch</span><span>Act</span>
      </div>
      {/* Two deliberate lines; no separator can lead a wrapped line. */}
      <figcaption className="mt-3 border-t border-line px-4 py-2.5 text-center text-[12px] leading-relaxed text-ink-2">
        <span className="block whitespace-nowrap">{sc.room} · {sc.rh}% RH · {sc.hours}h</span>
        <span className="block whitespace-nowrap">dew margin {dew}</span>
      </figcaption>
    </figure>
  )
}
