import type { ReactElement, ReactNode } from 'react'
import './figma.css'

/* Icons: inline 24x24, stroke-width 2, currentColor — the file's own convention. */
const I = ({ d, s = 18, c }: { d: string; s?: number; c?: string }) => (
  <svg className="ic" width={s} height={s} viewBox="0 0 24 24" aria-hidden="true" style={c ? { color: c } : undefined}><path d={d} /></svg>
)
const Svg = ({ s = 18, c, children }: { s?: number; c?: string; children: ReactNode }) => (
  <svg className="ic" width={s} height={s} viewBox="0 0 24 24" aria-hidden="true" style={c ? { color: c } : undefined}>{children}</svg>
)
const CloudRain = ({ s = 18, c }: { s?: number; c?: string }) => (
  <Svg s={s} c={c}>
    <path d="M17.5 16.5a4.5 4.5 0 0 0-.5-8.97A7 7 0 1 0 5.4 14.3" />
    <path d="M8 19v2M12 19.5v2M16 19v2" />
  </Svg>
)
const Pin = ({ s = 18, c }: { s?: number; c?: string }) => (
  <Svg s={s} c={c}>
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <circle cx={12} cy={10} r={3} />
  </Svg>
)
const NavHome = () => (<Svg s={22}><path d="M3 11l9-8 9 8" /><path d="M5 9.8V21h14V9.8" /><path d="M9 21v-6h6v6" /></Svg>)
const NavDevices = () => (<Svg s={22}><rect x={7} y={2} width={10} height={20} rx={5} /><circle cx={12} cy={8.5} r={2.6} /><path d="M12 17.5h.01" /></Svg>)
const NavAnalytics = () => (<Svg s={22}><line x1={18} y1={20} x2={18} y2={10} /><line x1={12} y1={20} x2={12} y2={4} /><line x1={6} y1={20} x2={6} y2={14} /></Svg>)
const NavAlerts = () => (<Svg s={22}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" fill="currentColor" stroke="none" /></Svg>)
const NavMe = () => (<Svg s={24}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx={12} cy={7} r={4} /></Svg>)
const P = {
  bolt: 'M13 2 3 14h7l-1 8 10-12h-7z',
  drop: 'M12 2.7 6.5 8.6a5 5 0 1 0 11 0z',
  thermo: 'M14 4v11a2 2 0 1 1-4 0V4a2 2 0 1 1 4 0zM12 9h.01',
  chart: 'M4 20V10m6 10V4m6 16v-7m6 7V8',
  bell: 'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18M10 21h4M13.7 21a2 2 0 0 1-3.4 0',
  plus: 'M12 5v14M5 12h14',
  chev: 'M6 9l6 6 6-6',
  back: 'M19 12H5m7 7-7-7 7-7',
  power: 'M18.4 6.6a9 9 0 1 1-12.8 12.8M12 2v10',
  wifi: 'M5 12.6a10 10 0 1 1 14 0M8.5 16.1a5 5 0 1 1 7 0M12 20h.01',
}

const NAV_ICON: Record<string, () => ReactElement> = {
  Home: NavHome, Room: NavDevices, Analytics: NavAnalytics, Alerts: NavAlerts,
}
const NAV = [{ k: 'Home' }, { k: 'Room' }, { k: 'Me' }, { k: 'Analytics' }, { k: 'Alerts' }]

function Nav({ active }: { active?: string }) {
  return (
    <div className="nav">
      {NAV.map((n) =>
        n.k === 'Me' ? (
          <div key="me" className={`nav-bubble${active === 'Me' ? ' me-active' : ''}`}>
            <NavMe />
          </div>
        ) : (
          <div key={n.k} className={`nav-item${active === n.k ? ' active' : ''}`}>
            <span className="nic">{NAV_ICON[n.k]()}</span>
            {n.k}
          </div>
        ),
      )}
    </div>
  )
}

/** Frame 11 — Home. One room, one status, one answer. */
export function FrameHome() {
  return (
    <div className="mg">
      <div className="hdr">
        <div className="brand">
          <div className="loc">My room <I d={P.chev} s={15} /></div>
        </div>
        <div className="wx-chip"><CloudRain s={15} />28°C · 55% RH</div>
        <div className="icon-btn"><I d={P.bell} s={19} /><span className="dot-badge" /></div>
      </div>

      <div className="body">
        <div className="card" style={{ padding: '11px 13px', gap: 11, display: 'flex', flexDirection: 'column' }}>
          <div className="hstack"><Pin s={18} c="#3d6bdf" /><span style={{ fontSize: 13, fontWeight: 700 }}>Bedroom</span></div>
          <div className="hint">Device online · Automatic response</div>
        </div>

        <div className="pod-card">
          <div className="pod-top">
            <div className="risk-tag sub-safe"><span className="dot9" style={{ background: 'var(--safe)' }} />38/100 · Safe</div>
            <div className="pw"><I d={P.bolt} s={15} /></div>
          </div>
          <div className="readout">28°C · 55% RH</div>
          <div className="pod-name">Bedroom</div>
          <div className="pod-sub sub-safe">Dehumidifier · Standby</div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div className="hstack between">
            <span className="small-t">Automatic response</span>
            <span className="badge-ok">Standby</span>
          </div>
          <p className="hint">Device online · watching the room continuously</p>
        </div>

        <div className="banner info mt-auto">
          <CloudRain s={16} />
          <span><b>Room status:</b> conditions steady.</span>
        </div>
      </div>
      <Nav active="Home" />
    </div>
  )
}

/** Frame 13 — Room detail. The same room and illustrative reading. */
export function FrameDetail() {
  return (
    <div className="mg">
      <div className="hdr">
        <div className="icon-btn"><I d={P.back} s={19} /></div>
        <div className="flex1">
          <div className="t" style={{ fontSize: 16 }}>Bedroom</div>
          <div className="s"><span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--safe)' }} />Device online</div>
        </div>
        <div className="icon-btn"><I d={P.power} s={19} /></div>
      </div>

      <div className="body body-11">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '16px 14px' }}>
          <svg width={180} height={180} viewBox="0 0 190 190" aria-hidden="true">
            <circle cx={95} cy={95} r={76} fill="none" stroke="#e3e8f0" strokeWidth={12} />
            <circle cx={95} cy={95} r={76} fill="none" stroke="var(--safe)" strokeWidth={12} strokeLinecap="round"
              strokeDasharray="180 478" transform="rotate(-90 95 95)" />
            <text x={95} y={95} textAnchor="middle" dominantBaseline="middle" fontSize={40} fontWeight={700} fill="var(--safe)">38/100</text>
            <text x={95} y={122} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--safe)">SAFE</text>
          </svg>
          <div className="banner info" style={{ width: '100%' }}>
            <span><b>Conditions steady:</b> no action needed.</span>
          </div>
        </div>

        <div className="strip">
          <I d={P.drop} s={14} c="#1f2c3d" />Humidity 55% RH
          <span className="sep">|</span>
          <I d={P.thermo} s={14} c="#1f2c3d" />Temperature 28°C
        </div>

        <div className="pod-grid" style={{ gap: 10 }}>
          <div className="kpi">
            <div className="hstack between"><span className="kl">Humidity</span><I d={P.drop} s={15} /></div>
            <div className="kv">55% RH</div>
            <div className="ku">Room reading</div>
          </div>
          <div className="kpi">
            <div className="hstack between"><span className="kl">Temperature</span><I d={P.thermo} s={15} /></div>
            <div className="kv">28.0°C</div>
            <div className="ku">Room reading</div>
          </div>
          <div className="kpi">
            <div className="hstack between"><span className="kl">Automatic response</span><I d={P.bolt} s={15} /></div>
            <div className="kv">Standby</div>
            <div className="ku">Device online</div>
          </div>
        </div>

        <div className="entry-card">
          <span className="aic info"><I d={P.chart} s={17} /></span>
          <span className="st flex1">Room history</span>
          <span className="chip on">Last 7 days</span>
        </div>
        <div
          className="entry-card">
          <span className="aic info"><I d={P.bell} s={17} /></span>
          <span className="st flex1">Alerts</span>
          <I d={P.chev} s={16} c="#8a8f98" />
        </div>
      </div>
      <Nav active="Room" />
    </div>
  )
}

/** Frame 14 — Room control. Consumer controls, not implementation details. */
export function FrameControl() {
  return (
    <div className="mg">
      <div className="hdr">
        <div className="icon-btn"><I d={P.back} s={19} /></div>
        <div className="flex1">
          <div className="t" style={{ fontSize: 16 }}>Bedroom</div>
          <div className="s"><span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--safe)' }} />Device online</div>
        </div>
        <div className="icon-btn"><I d={P.power} s={19} /></div>
      </div>

      <div className="body">
        <div className="seg"><div className="on">Automatic response</div><div>Manual control</div></div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div className="row row-52">
            <I d={P.bolt} s={18} c="#1f2c3d" />
            <div className="flex1">
              <div className="st">Dehumidifier</div>
              <div className="ss">Automatic response</div>
            </div>
            <span className="chip">Standby</span>
          </div>
          <div className="row row-52">
            <I d={P.power} s={18} c="var(--safe)" />
            <div className="flex1">
              <div className="st">Room status</div>
              <div className="ss">28°C · 55% RH</div>
            </div>
            <span className="chip on">Safe</span>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="hstack between">
            <span className="small-t">Water tank</span>
            <span className="badge-ok"><I d={P.drop} s={13} />Ready</span>
          </div>
          <div className="tank-track"><div className="tank-fill" style={{ width: '24%' }} /></div>
          <div className="hstack between">
            <span style={{ fontSize: 13, fontWeight: 700 }}>24% full</span>
            <span className="hint">Device online</span>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', padding: '4px 14px' }}>
          <div className="step-item">
            <I d={P.wifi} s={18} c="#1f2c3d" />
            <div className="flex1"><div className="st">Device online</div><div className="ss">App connected</div></div>
            <span className="chip on">Ready</span>
          </div>
          <div className="step-item">
            <I d={P.chart} s={18} c="#8a8f98" />
            <div className="flex1"><div className="st">Room history</div><div className="ss">Last 7 days</div></div>
            <I d={P.chev} s={16} c="#8a8f98" />
          </div>
        </div>
      </div>
      <Nav active="Room" />
    </div>
  )
}

/** Frame 15 — Room history. The same bedroom and the same current readings. */
export function FrameAnalytics() {
  return (
    <div className="mg">
      <div className="hdr">
        <div className="flex1"><div className="t">Room history</div></div>
        <div className="icon-btn"><I d={P.chev} s={19} /></div>
      </div>

      <div className="body body-11">
        <div className="hstack" style={{ gap: 10 }}>
          <div className="card" style={{ flex: 1, padding: '10px 12px', display: 'flex', alignContent: 'center', alignItems: 'center', gap: 8 }}>
            <I d={P.bolt} s={16} c="#1f2c3d" />
            <span style={{ fontSize: 13, fontWeight: 700 }}>Bedroom</span>
            <I d={P.chev} s={14} c="#8a8f98" />
          </div>
          <div className="seg" style={{ flex: 1.1 }}><div>24 hours</div><div className="on">Last 7 days</div></div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="hstack between">
            <span className="small-t">Humidity &amp; temperature</span>
            <div className="legend-row compact-legend">
              <span className="lg"><span className="swatch" style={{ background: '#2f4156' }} />Humidity (% RH)</span>
              <span className="lg"><span className="swatch" style={{ borderTop: '2px dashed #3d6bdf', height: 0 }} />Temperature (°C)</span>
            </div>
          </div>
          <svg width={330} height={172} viewBox="0 0 330 172" style={{ width: '100%' }} role="img" aria-label="Illustrative bedroom humidity and temperature history for the last 7 days">
            {[30, 70, 110, 150].map((y) => <line key={y} x1={30} x2={325} y1={y} y2={y} stroke="#e3e8f0" />)}
            {/* Y axis ticks: the axis carries the humidity scale in % RH; temperature
                (dashed) is drawn on the same frame for shape only in this mock. */}
            {[['80', 30], ['60', 70], ['40', 110], ['20', 150]].map(([t, y]) => (
              <text key={t} x={24} y={Number(y) + 4} fontSize={13} textAnchor="end" fill="#666b74" fontFamily="Arial">{t}</text>
            ))}
            <text x={24} y={18} fontSize={12} textAnchor="end" fill="#666b74" fontFamily="Arial">%RH</text>
            <polyline points="40,102 90,84 140,76 190,66 240,78 290,92 320,92" fill="none" stroke="#3d6bdf" strokeWidth={2} strokeDasharray="5 4" />
            <polyline points="40,100 90,74 140,62 190,76 240,58 290,86 320,94" fill="none" stroke="#2f4156" strokeWidth={2.5} />
            <circle cx={190} cy={76} r={3.5} fill="#2f4156" />
            {[['Mon', 40], ['Wed', 140], ['Fri', 240], ['Today', 300]].map(([t, x]) => (
              <text key={t} x={x} y={166} fontSize={12} fill="#666b74" fontFamily="Arial">{t}</text>
            ))}
          </svg>
          <div className="banner info">
            <span><b>Current:</b> 28°C · 55% RH · Device online</span>
          </div>
        </div>

      </div>
      <Nav active="Analytics" />
    </div>
  )
}

export const FRAMES = [
  { id: 'home', label: 'Home', el: FrameHome },
  { id: 'detail', label: 'Room detail', el: FrameDetail },
  { id: 'control', label: 'Control', el: FrameControl },
  { id: 'analytics', label: 'Room history', el: FrameAnalytics },
]
