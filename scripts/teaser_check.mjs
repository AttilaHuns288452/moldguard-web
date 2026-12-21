/** Round 8b gate: #meet teaser video default, lazy 3D mount, playback controls.
 *  node scripts/teaser_check.mjs [url]
 *
 *  Asserts the Option A contract:
 *  - default view is the <video> (poster/muted/playsinline/loop/preload=metadata),
 *    no #meet canvas, and NO DeviceScene chunk or moldguard.glb request before the
 *    3D tab is clicked;
 *  - both modes' switcher buttons are >=44px tall and aria-pressed flips;
 *  - with motion allowed the video autoplays muted in view, advances, pauses and
 *    resumes from its control, and its labels flip;
 *  - with reducedMotion=reduce play() is never called and it stays on the poster
 *    until the user presses Play;
 *  - choosing 3D unmounts the video and mounts the canvas (+ requests the chunk);
 *    choosing the video tab unmounts the canvas and brings the video back;
 *  - the two teaser assets resolve 200 with the right media type.
 */
import { chromium } from 'playwright'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { findChromium } = require('./find-chromium.cjs')

const BASE = (process.argv[2] || 'http://127.0.0.1:4173').replace(/\/$/, '')
const issues = []
const log = (...a) => console.log(...a)
const b = await chromium.launch({ executablePath: findChromium(), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })

// asset availability
{
  const p = await b.newPage()
  for (const [path, type] of [['/moldguard-teaser.mp4', 'video/mp4'], ['/moldguard-teaser-poster.jpg', 'image/jpeg']]) {
    const r = await p.request.get(BASE + path)
    const ct = r.headers()['content-type'] || ''
    const len = Number(r.headers()['content-length'] || 0)
    log('ASSET', path, r.status(), ct, len)
    if (r.status() !== 200 || !ct.startsWith(type) || len < 10000) issues.push(`asset ${path}: ${r.status()} ${ct} ${len}`)
  }
  await p.close()
}

const run = async (w, h, reduced) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 500, hasTouch: w < 500, reducedMotion: reduced ? 'reduce' : 'no-preference' })
  const p = await ctx.newPage()
  const reqs = []
  p.on('request', (r) => { const u = r.url(); if (/DeviceScene-|moldguard\.glb/.test(u)) reqs.push(u.split('/').pop()) })
  await p.addInitScript(() => {
    window.__playCalls = 0
    const orig = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function (...a) { window.__playCalls++; return orig.apply(this, a) }
  })
  await p.goto(BASE + '/', { waitUntil: 'load' })
  await p.evaluate(async () => { await document.fonts.ready })
  await p.locator('#meet').scrollIntoViewIfNeeded()
  await p.waitForTimeout(1400)
  const before = await p.evaluate(() => {
    const sec = document.querySelector('#meet')
    const v = sec?.querySelector('video[data-teaser-video]')
    const fr = v?.closest('.aspect-video')?.getBoundingClientRect()
    const tabs = [...(sec?.querySelectorAll('[data-meet-view]') || [])].map((el) => { const r = el.getBoundingClientRect(); return { k: el.dataset.meetView, pressed: el.getAttribute('aria-pressed'), h: Math.round(r.height), w: Math.round(r.width), sw: el.scrollWidth, cw: el.clientWidth } })
    const btns = [...(sec?.querySelectorAll('button') || [])].filter((el) => /teaser video$/i.test(el.getAttribute('aria-label') || '')).map((el) => { const r = el.getBoundingClientRect(); return { label: el.getAttribute('aria-label'), w: Math.round(r.width), h: Math.round(r.height), inside: fr ? (r.left >= fr.left - 0.5 && r.right <= fr.right + 0.5 && r.top >= fr.top - 0.5 && r.bottom <= fr.bottom + 0.5) : false } })
    return {
      hasVideo: !!v, poster: v?.getAttribute('poster') ?? null, muted: v?.muted ?? null, inline: v?.playsInline ?? null, loop: v?.loop ?? null,
      preload: v?.getAttribute('preload') ?? null, autoplayAttr: v?.hasAttribute('autoplay') ?? null, controlsAttr: v?.controls ?? null,
      srcAttr: v?.querySelector('source')?.getAttribute('src') ?? null,
      canvases: sec?.querySelectorAll('canvas').length ?? 0, tabs, btns, frame: fr ? { w: Math.round(fr.width), h: Math.round(fr.height), ratio: +(fr.width / fr.height).toFixed(3) } : null,
      playing: v ? !v.paused : null, t: v ? +v.currentTime.toFixed(2) : null, playCalls: window.__playCalls,
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      caption: (sec?.innerText || '').includes('Teaser render · sample readings'),
    }
  })
  await p.waitForTimeout(900)
  const t2 = await p.evaluate(() => { const v = document.querySelector('#meet video[data-teaser-video]'); return v ? { t: +v.currentTime.toFixed(2), playing: !v.paused, muted: v.muted } : null })
  log('TEASER', w, reduced ? 'reduce' : 'motion', JSON.stringify({ before, t2, reqs: [...new Set(reqs)] }))

  if (!before.hasVideo) issues.push(`teaser video missing at ${w}`)
  if (before.srcAttr !== '/moldguard-teaser.mp4') issues.push(`teaser source wrong at ${w}: ${before.srcAttr}`)
  if (before.poster !== '/moldguard-teaser-poster.jpg') issues.push(`teaser poster wrong at ${w}: ${before.poster}`)
  if (before.muted !== true) issues.push(`teaser not muted at ${w}`)
  if (before.inline !== true) issues.push(`teaser missing playsinline at ${w}`)
  if (before.loop !== true) issues.push(`teaser not looping at ${w}`)
  if (before.preload !== 'metadata') issues.push(`teaser preload ${before.preload} at ${w}`)
  if (before.autoplayAttr || before.controlsAttr) issues.push(`teaser sets autoplay/controls attr at ${w}`)
  if (before.canvases !== 0) issues.push(`3D canvas present before 3D tab at ${w}`)
  if (reqs.length) issues.push(`3D assets requested before 3D tab at ${w}: ${reqs.slice(0, 3).join(',')}`)
  if (before.overflowX) issues.push(`horizontal overflow at ${w}`)
  if (!before.caption) issues.push(`teaser sample-readings strip missing at ${w}`)
  if (!before.frame || Math.abs(before.frame.ratio - 16 / 9) > 0.02) issues.push(`teaser frame not 16:9 at ${w}: ${JSON.stringify(before.frame)}`)
  if (before.tabs.length !== 2 || before.tabs[0].k !== 'video' || before.tabs[0].pressed !== 'true' || before.tabs[1].k !== '3d' || before.tabs[1].pressed !== 'false') issues.push(`meet view tabs wrong at ${w}: ${JSON.stringify(before.tabs)}`)
  if (before.tabs.some((t) => t.h < 44)) issues.push(`meet view tab under 44px at ${w}`)
  if (before.tabs.some((t) => t.sw > t.cw + 1)) issues.push(`meet view tab text clipped at ${w}: ${JSON.stringify(before.tabs)}`)
  if (before.btns.length !== 2) issues.push(`teaser controls expected 2 at ${w}, got ${before.btns.length}`)
  for (const c of before.btns) {
    if (c.w < 44 || c.h < 44) issues.push(`teaser control under 44px at ${w}: ${c.label} ${c.w}x${c.h}`)
    if (!c.inside) issues.push(`teaser control outside frame at ${w}: ${c.label}`)
  }

  if (reduced) {
    if (before.playing !== false) issues.push(`teaser autoplays under reduced motion at ${w}`)
    if (before.t !== 0) issues.push(`teaser progressed under reduced motion at ${w}: ${before.t}`)
    if (before.playCalls !== 0) issues.push(`play() called under reduced motion at ${w}: ${before.playCalls}`)
    await p.locator('#meet button[aria-label="Play the teaser video"]').click()
    await p.waitForTimeout(1000)
    const after = await p.evaluate(() => { const v = document.querySelector('#meet video[data-teaser-video]'); const lbl = [...document.querySelectorAll('#meet button')].map((el) => el.getAttribute('aria-label')).filter(Boolean); return v ? { playing: !v.paused, t: +v.currentTime.toFixed(2), muted: v.muted, labels: lbl.filter((l) => /teaser video$/.test(l)) } : null })
    log('TEASER-PLAY', w, JSON.stringify(after))
    if (!after || !after.playing || !(after.t > 0.1)) issues.push(`teaser Play did not start at ${w}: ${JSON.stringify(after)}`)
    if (!after || !after.labels.includes('Pause the teaser video')) issues.push(`teaser pause label missing after Play at ${w}: ${JSON.stringify(after?.labels)}`)
  } else {
    if (!before.playing || !(t2.t > before.t)) issues.push(`teaser not advancing in view at ${w}: ${JSON.stringify({ playing: before.playing, t: before.t, t2 })}`)
    await p.locator('#meet button[aria-label="Pause the teaser video"]').click()
    await p.waitForTimeout(400)
    const paused = await p.evaluate(() => { const v = document.querySelector('#meet video[data-teaser-video]'); const lbl = [...document.querySelectorAll('#meet button')].map((el) => el.getAttribute('aria-label')).filter(Boolean); return { paused: v.paused, labels: lbl.filter((l) => /teaser video$/.test(l)) } })
    if (!paused.paused) issues.push(`teaser did not pause at ${w}`)
    if (!paused.labels.includes('Play the teaser video')) issues.push(`teaser play label did not flip after pause at ${w}: ${JSON.stringify(paused.labels)}`)
    await p.locator('#meet button[aria-label="Unmute the teaser video"]').click()
    await p.waitForTimeout(250)
    const unm = await p.evaluate(() => { const v = document.querySelector('#meet video[data-teaser-video]'); const lbl = [...document.querySelectorAll('#meet button')].map((el) => el.getAttribute('aria-label')).filter(Boolean); return { muted: v.muted, labels: lbl.filter((l) => /teaser video$/.test(l)) } })
    if (unm.muted !== false) issues.push(`teaser did not unmute at ${w}`)
    if (!unm.labels.includes('Mute the teaser video')) issues.push(`teaser mute label did not flip at ${w}: ${JSON.stringify(unm.labels)}`)
    await p.locator('#meet button[aria-label="Play the teaser video"]').click()
    await p.waitForTimeout(300)
  }

  // switch to 3D
  await p.locator('#meet [data-meet-view="3d"]').click()
  await p.waitForFunction(() => document.querySelector('#meet [data-device-canvas] canvas') && document.querySelector('#meet [data-model-loaded="true"]'), null, { timeout: 30000 }).catch(() => {})
  await p.waitForTimeout(600)
  const three = await p.evaluate(() => ({
    video: document.querySelectorAll('#meet video[data-teaser-video]').length,
    canvas: document.querySelectorAll('#meet [data-device-canvas] canvas').length,
    loaded: document.querySelector('#meet [data-model-loaded]')?.getAttribute('data-model-loaded') || null,
    pressed: [...document.querySelectorAll('#meet [data-meet-view]')].map((el) => el.dataset.meetView + ':' + el.getAttribute('aria-pressed')),
    tour: /Guided tour · 12 stops|Step \d+ of 12/.test(document.querySelector('#meet')?.innerText || ''),
  }))
  log('TEASER-3D', w, JSON.stringify({ three, reqs: [...new Set(reqs)] }))
  if (three.video !== 0) issues.push(`video still mounted in 3D mode at ${w}`)
  if (!three.canvas) issues.push(`no 3D canvas after choosing 3D at ${w}`)
  if (!reqs.some((u) => /DeviceScene-/.test(u))) issues.push(`DeviceScene chunk not requested after 3D at ${w}`)
  if (three.pressed.join(',') !== 'video:false,3d:true') issues.push(`3D tab aria-pressed wrong at ${w}: ${three.pressed}`)
  if (!three.tour) issues.push(`guided tour strip missing in 3D mode at ${w}`)

  // back to video
  await p.locator('#meet [data-meet-view="video"]').click()
  await p.waitForTimeout(700)
  const back = await p.evaluate(() => ({ video: document.querySelectorAll('#meet video[data-teaser-video]').length, canvas: document.querySelectorAll('#meet [data-device-canvas] canvas').length, pressed: [...document.querySelectorAll('#meet [data-meet-view]')].map((el) => el.dataset.meetView + ':' + el.getAttribute('aria-pressed')) }))
  log('TEASER-BACK', w, JSON.stringify(back))
  if (back.video !== 1 || back.canvas !== 0) issues.push(`back-to-video state wrong at ${w}: ${JSON.stringify(back)}`)
  if (back.pressed.join(',') !== 'video:true,3d:false') issues.push(`video tab aria-pressed wrong at ${w}: ${back.pressed}`)
  await ctx.close()
}

await run(320, 700, false)
await run(390, 844, false)
await run(1440, 900, false)
await run(390, 844, true)
await b.close()
if (issues.length) {
  console.log('TEASER ISSUES:')
  for (const i of issues) console.log(' -', i)
  process.exit(1)
}
console.log('TEASER: PASS')
