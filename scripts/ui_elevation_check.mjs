/**
 * Targeted UI/UX verification for the elevation brief:
 *   node scripts/ui_elevation_check.mjs [base-url]
 * Checks overflow on 5 routes x 4 viewports, hero fold, gauge needle/score,
 * chart tick clipping, band ring/legend inks, phone-frame footprints + nav,
 * contact labels/baselines/CTAs, FAQ dividers, footer rows, keyboard tour and
 * the forced no-WebGL fallback. Writes screenshots + report.json to .qa/final.
 */
import { chromium } from 'playwright'
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { spawn } from 'node:child_process'
const require_ = createRequire(import.meta.url)
const { findChromium } = require_('./find-chromium.cjs')
const ARG_BASE = process.argv[2] ? process.argv[2].replace(/\/$/, '') : ''
const OUT = resolve('.qa/final')
mkdirSync(OUT, { recursive: true })

async function isUp(url) {
  try { const r = await fetch(url); return r.ok } catch { return false }
}

let BASE = ARG_BASE || 'http://127.0.0.1:4173'
let ownedSrv = null
if (!ARG_BASE && !(await isUp(BASE + '/'))) {
  const port = 4178
  BASE = `http://127.0.0.1:${port}`
  ownedSrv = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    stdio: 'ignore',
    detached: true,
  })
  const start = Date.now()
  while (Date.now() - start < 15000 && !(await isUp(BASE + '/'))) {
    await new Promise((r) => setTimeout(r, 200))
  }
}

const browser = await chromium.launch({ executablePath: findChromium(), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const issues = []
const log = (...a) => console.log(...a)
async function block(name, fn) {
  try { await fn() } catch (e) { issues.push(`BLOCK ${name} threw: ${String(e).slice(0, 300)}`) }
}

await block('routes', async () => {
  const VP = [{ n: '1440', w: 1440, h: 900 }, { n: '1280', w: 1280, h: 720 }, { n: '768', w: 768, h: 1024 }, { n: '375', w: 375, h: 812 }]
  for (const vp of VP) {
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h } })
    const page = await ctx.newPage()
    const errs = []
    page.on('pageerror', (e) => errs.push(String(e)))
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()) })
    for (const r of ['/', '/v2', '/original', '/features', '/how-it-works', '/download', '/contact']) {
      await page.goto(BASE + r, { waitUntil: 'load' })
      await page.waitForTimeout(1100)
      const info = await page.evaluate(() => {
        const de = document.documentElement
        const over = de.scrollWidth - de.clientWidth
        const bad = []
        if (over > 1) for (const el of document.querySelectorAll('main *')) {
          const b = el.getBoundingClientRect()
          if (b.width > 0 && b.right > innerWidth + 1.5 && el.getAttribute('aria-hidden') !== 'true') {
            bad.push(`${el.tagName}.${String(el.className).slice(0, 60)} right=${Math.round(b.right)}`)
            if (bad.length > 4) break
          }
        }
        return { over, bad }
      })
      if (info.over > 1) issues.push(`${vp.n}${r} H-OVERFLOW ${info.over}px ${info.bad.join(' | ')}`)
    }
    if (errs.length) issues.push(`${vp.n} console errors: ${[...new Set(errs)].slice(0, 3).join(' || ')}`)
    await ctx.close()
  }
})

await block('hero-fold', async () => {
  for (const [w, h] of [[1280, 720], [1440, 900]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } })
    const p = await ctx.newPage()
    await p.goto(BASE + '/original', { waitUntil: 'load' })
    await p.waitForTimeout(900)
    const m = await p.evaluate(() => {
      const frame = document.querySelector('.hero-frame')?.getBoundingClientRect()
      const wrapper = document.querySelector('.hero-visual')?.getBoundingClientRect()
      const readout = document.querySelector('.hero-readout')
      const rb = readout?.getBoundingClientRect()
      const ctas = [...document.querySelectorAll('section#top a')].filter((a) => a.textContent.trim().length && a.classList.contains('btn-mag')).map((a) => ({ t: a.textContent.trim().slice(0, 30), b: Math.round(a.getBoundingClientRect().bottom) }))
      const txt = readout?.innerText || ''
      return { frame: frame && { top: Math.round(frame.top), bottom: Math.round(frame.bottom), w: Math.round(frame.width), h: Math.round(frame.height) },
        ctas, innerH: innerHeight,
        readout: { shown: /\b38\b/.test(txt) && /Bedroom/.test(txt) && /Safe/.test(txt), flush: !!(rb && wrapper) && Math.abs(rb.right - wrapper.right) <= 1 } }
    })
    log('HERO', w, h, JSON.stringify(m))
    if (m.frame && m.frame.bottom > h) issues.push(`hero frame below fold at ${w}x${h} (${m.frame.bottom})`)
    if (m.readout && (!m.readout.shown || !m.readout.flush)) issues.push(`hero readout wrong at ${w}x${h}: ${JSON.stringify(m.readout)}`)
    if (m.frame) await p.screenshot({ path: `${OUT}/hero-fold-${w}x${h}.png` })
    await ctx.close()
  }
})

await block('hero-mobile', async () => {
  for (const [w, h] of [[320, 700], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true })
    const p = await ctx.newPage()
    await p.goto(BASE + '/original', { waitUntil: 'load' })
    await p.evaluate(async () => { await document.fonts.ready })
    await p.waitForTimeout(500)
    const m = await p.evaluate(() => {
      const R = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, r: r.right, b: r.bottom, w: r.width, h: r.height } }
      const f = R('.hero-frame'), c = R('.hero-caption'), ro = R('.hero-readout')
      const overlap = (a, b) => !!(a && b) && !(a.r <= b.x || b.r <= a.x || a.b <= b.y || b.b <= a.y)
      const ctas = [...document.querySelectorAll('#top a.btn-mag')].map((a) => { const r = a.getBoundingClientRect(); return { t: a.textContent.trim().slice(0, 24), w: +r.width.toFixed(1), h: +r.height.toFixed(1), x: Math.round(r.x) } })
      return { f, c, ro, overlap: overlap(c, ro), ctas, vh: innerHeight }
    })
    log('HERO-MOBILE', w, h, JSON.stringify({ f: m.f, c: m.c, ro: m.ro, overlap: m.overlap, ctas: m.ctas, vh: m.vh }))
    // The hero visual sits inside the first phone screen; its caption is visible
    // (it was clipped by the frame before) and never collides with the readout.
    // Needs at least 80px of the visual inside the fold (at 320x700 the frame
    // top is 588; the old layout put it at 811, fully below the fold).
    if (!m.f || m.f.y > m.vh - 80) issues.push(`hero visual below first screen at ${w}x${h} (top ${Math.round(m.f?.y)})`)
    if (!m.c || m.c.h <= 0 || m.c.x < -0.5 || m.c.r > w + 0.5) issues.push(`hero caption clipped at ${w}x${h}`)
    if (m.overlap) issues.push(`hero caption overlaps readout at ${w}x${h}`)
    // Phone CTA pair: equal widths (they filled a ragged 243/212 stack before) and
    // at least 44px tall. sm+ returns to natural widths side by side, so only <640.
    if (w < 640) {
      if (m.ctas.length !== 2) issues.push(`expected 2 hero CTAs at ${w}x${h}, got ${m.ctas.length}`)
      else {
        if (Math.abs(m.ctas[0].w - m.ctas[1].w) > 1) issues.push(`hero CTA widths differ at ${w}x${h}: ${m.ctas[0].w} vs ${m.ctas[1].w}`)
        if (Math.abs(m.ctas[0].h - m.ctas[1].h) > 1) issues.push(`hero CTA heights differ at ${w}x${h}: ${m.ctas[0].h} vs ${m.ctas[1].h}`)
        if (Math.min(...m.ctas.map((c) => c.h)) < 44) issues.push(`hero CTA under 44px tall at ${w}x${h}`)
      }
    }
    await ctx.close()
  }
})

await block('loop-return', async () => {
  // 640/768 matter: from sm up the line is an absolute overlay again, so a label
  // that grew near the row width there would mask it the same way.
  for (const [w, h] of [[320, 700], [390, 844], [640, 900], [768, 1024], [1440, 900]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 500, hasTouch: w < 500 })
    const p = await ctx.newPage()
    await p.goto(BASE + '/how-it-works', { waitUntil: 'load' })
    await p.locator('#how').scrollIntoViewIfNeeded()
    await p.waitForTimeout(600)
    const m = await p.evaluate(() => {
      const svg = [...document.querySelectorAll('#how svg')].find((s) => s.getAttribute('viewBox') === '0 0 1000 16')
      const row = svg?.parentElement, label = row?.querySelector('p')
      if (!svg || !row || !label) return { missing: true }
      const s = svg.getBoundingClientRect(), l = label.getBoundingClientRect(), r = row.getBoundingClientRect()
      return {
        svgLeft: Math.round(s.left), svgRight: Math.round(s.right), rowLeft: Math.round(r.left), rowRight: Math.round(r.right),
        covered: l.left <= s.left + 0.5 && l.right >= s.right - 0.5 && l.top < s.bottom - 0.5 && l.bottom > s.top + 0.5,
      }
    })
    log('LOOP-RETURN', w, JSON.stringify(m))
    if (m.missing) issues.push(`loop return row missing at ${w}`)
    else {
      if (m.svgRight > m.rowRight + 0.5 || m.svgLeft < m.rowLeft - 0.5) issues.push(`loop return svg overflows row at ${w}`)
      // At phone widths the label fills the row, so an overlaid line would be hidden.
      if (m.covered) issues.push(`loop return dashed line hidden behind its label at ${w}`)
    }
    await ctx.close()
  }
})

await block('risk-labels', async () => {
  // The gauge/list two-column grid starts at 480px (RiskShowcase). Measured:
  // list track = width - 286; the widest metric row needs 150px ("Dew-point
  // margin" + gap 8 + "-0.4°C" 43). At 420 (track 134) and 430 (track 144) a
  // label wrapped and the card height jumped 46/27px across scenario taps; at
  // 480 (track 194) every label is one line and card height is constant.
  // Assertions: every metric label renders on exactly one line at every width;
  // below RISK_SPLIT the gauge is centred above the list, at/above it sits
  // left of the list sharing its vertical band; at/above RISK_SPLIT the card
  // height is stable across the four scenarios (no reflow on tab click).
  // Note: stacked widths (< RISK_SPLIT) still shift 21px between scenarios
  // because the "Below dew point, so it condenses" note only renders on the
  // two condensing scenarios. That is a content change inside the card, not
  // label reflow, so the stability assertion applies at/above RISK_SPLIT only.
  // Context pins reducedMotion=reduce so the arc animation cannot shift rects.
  const RISK_SPLIT = 480
  for (const w of [320, 390, 430, 479, 480, 640, 1024, 1440]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, isMobile: w < 500, hasTouch: w < 500, reducedMotion: 'reduce' })
    const p = await ctx.newPage()
    await p.goto(BASE + '/features', { waitUntil: 'load' })
    await p.evaluate(async () => { await document.fonts.ready })
    await p.locator('#risk').scrollIntoViewIfNeeded().catch(() => {})
    await p.waitForTimeout(400)
    const tabs = p.locator('#risk button[aria-pressed]')
    const n = await tabs.count()
    const geo = await p.evaluate(() => {
      const ul = [...document.querySelectorAll('#risk ul')].find((u) => /Temperature/.test(u.textContent))
      const gauge = [...document.querySelectorAll('#risk svg')].find((s) => s.getAttribute('viewBox') === '0 0 168 168')
      if (!ul || !gauge) return null
      const g = gauge.getBoundingClientRect(), u = ul.getBoundingClientRect()
      return { gx: g.x, gr: g.right, gy: g.y, gb: g.bottom, ux: u.x, ur: u.right, uy: u.y, ub: u.bottom }
    })
    const off = geo ? +(Math.abs((geo.gx + geo.gr) / 2 - (geo.ux + geo.ur) / 2)).toFixed(1) : null
    log('RISK-GEOM', w, JSON.stringify(geo && { off, gauge: [Math.round(geo.gx), Math.round(geo.gr), Math.round(geo.gy), Math.round(geo.gb)], list: [Math.round(geo.ux), Math.round(geo.ur), Math.round(geo.uy), Math.round(geo.ub)] }))
    if (!geo) issues.push(`risk gauge or list missing at ${w}`)
    else if (w < RISK_SPLIT) {
      // stacked: gauge centred above the list
      if (off > 2) issues.push(`risk gauge not centred at ${w} (off ${off}px)`)
      if (geo.gb > geo.uy + 1) issues.push(`risk gauge not above list at ${w}`)
    } else {
      // two columns: gauge sits left of the list and their vertical bands overlap
      // (the gauge is centred against a taller list, so compare intervals, not tops)
      if (geo.gr > geo.ux + 1) issues.push(`risk gauge not left of list at ${w}`)
      if (geo.gb <= geo.uy || geo.gy >= geo.ub) issues.push(`risk gauge and list do not share a row at ${w}`)
    }
    const wrapped = []
    const cardH = []
    for (let i = 0; i < n; i++) {
      if (i) { await tabs.nth(i).click(); await p.waitForTimeout(200) }
      const m = await p.evaluate(() => {
        const ul = [...document.querySelectorAll('#risk ul')].find((u) => /Temperature/.test(u.textContent))
        if (!ul) return null
        const lines = []
        for (const span of ul.querySelectorAll('li > div > span:first-child')) {
          const walker = document.createTreeWalker(span, NodeFilter.SHOW_TEXT)
          let node
          const tops = new Set()
          while ((node = walker.nextNode())) {
            for (const word of node.data.split(/\s+/)) {
              if (!word) continue
              const idx = node.data.indexOf(word)
              const rg = document.createRange(); rg.setStart(node, idx); rg.setEnd(node, idx + word.length)
              for (const r of rg.getClientRects()) if (r.width > 0.5) tops.add(Math.round(r.top))
            }
          }
          lines.push([span.textContent.trim(), tops.size])
        }
        const card = ul.closest('div.rounded-shell')
        return { lines, h: card ? Math.round(card.getBoundingClientRect().height) : null }
      })
      if (m === null) wrapped.push(`${i}:risk list missing`)
      else {
        for (const [label, count] of m.lines) if (count > 1) wrapped.push(`${i}:${label}:${count}L`)
        if (m.h !== null) cardH.push(m.h)
      }
    }
    const delta = cardH.length ? Math.max(...cardH) - Math.min(...cardH) : null
    log('RISK-LABELS', w, JSON.stringify({ scenarios: n, wrapped, cardH, delta }))
    if (n !== 4) issues.push(`expected 4 risk scenario buttons at ${w}, got ${n}`)
    if (wrapped.length) issues.push(`risk metric label wrapped to multiple lines at ${w}: ${wrapped.join(' ')}`)
    if (w >= RISK_SPLIT && delta !== null && delta > 2) issues.push(`risk card height shifts ${delta}px across scenarios at ${w}`)
    await ctx.close()
  }
})

await block('gauge', async () => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } })
  const p = await ctx.newPage()
  await p.goto(BASE + '/how-it-works', { waitUntil: 'load' })
  await p.waitForTimeout(700)
  await p.click('#how-tab-1')
  await p.waitForTimeout(400)
  const g = await p.evaluate(() => {
    const panel = document.querySelector('#how-panel-1')
    const svg = panel?.querySelector('figure svg')
    const score = panel?.querySelector('figure .measure') || [...panel.querySelectorAll('figure p')].find((x) => /^\d+\/\d+$/.test(x.textContent.replace(/\s/g, '')))
    const cap = panel?.querySelector('figcaption')
    const card = document.querySelector('#how .overflow-hidden.rounded-soft') || document.querySelector('#how .mt-10')
    const line = svg?.querySelector('line')
    if (!panel || !svg || !score || !cap) return { missing: true }
    const b = (e) => e.getBoundingClientRect()
    const lb = b(line), sb = b(score)
    const overlap = lb.width > 0 && !(lb.bottom < sb.top || lb.top > sb.bottom || lb.right < sb.left || lb.left > sb.right)
    return {
      score: score.textContent.trim(), cap: cap.innerText,
      overlap, capH: Math.round(b(cap).height), capW: Math.round(b(cap).width),
      overflow: card ? getComputedStyle(card).overflow : null,
      aria: svg.getAttribute('aria-label'),
      loopMeta: document.querySelector('#how-panel-1 p.mt-4')?.innerText,
      labels: (() => {
        const row = [...panel.querySelectorAll('div')].find((d) => /^SafeWatchAct$/i.test(d.textContent.replace(/\s+/g, '')))
        const rects = row ? [...row.children].map((c) => c.getBoundingClientRect()) : []
        let collide = false
        for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
          if (!(rects[i].right <= rects[j].left + 0.5 || rects[j].right <= rects[i].left + 0.5)) collide = true
        }
        return rects.length === 3 ? { collide } : { collide: true, count: rects.length }
      })(),
    }
  })
  log('GAUGE', JSON.stringify(g))
  if (g.missing) issues.push('gauge block missing elements')
  else {
    if (g.overlap) issues.push('gauge needle overlaps score')
    if (!g.cap.includes('dew margin')) issues.push('gauge caption missing dew margin')
    if (g.overflow !== 'hidden') issues.push('loop card overflow ' + g.overflow)
    if (!/38 out of 100, Safe/.test(g.aria || '')) issues.push('gauge aria ' + g.aria)
    if (g.labels?.collide) issues.push('gauge band labels collide: ' + JSON.stringify(g.labels))
  }
  await p.locator('#how-panel-1 figure').screenshot({ path: `${OUT}/gauge-375.png` })
  await ctx.close()
})

await block('features', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const p = await ctx.newPage()
  await p.goto(BASE + '/features', { waitUntil: 'load' })
  await p.waitForTimeout(1200)
  const f = await p.evaluate(() => {
    const svg = document.querySelector('.fx-chart svg')
    if (!svg) return { missing: true }
    const sr = svg.getBoundingClientRect()
    const labels = [...svg.querySelectorAll('text')].map((t) => ({ s: t.textContent, r: t.getBoundingClientRect() }))
    const clipped = labels.filter((l) => l.r.right > sr.right - 0.5 || l.r.left < sr.left + 0.5).map((l) => l.s)
    const fakeTabs = document.querySelectorAll('.fx-visual-head [role="group"]').length
    const head = document.querySelector('#what .fx-visual-head')?.innerText
    const circles = [...document.querySelectorAll('#risk svg circle')].map((c) => c.getAttribute('stroke'))
    const legend = [...document.querySelectorAll('#risk span[style*="background"]')].map((s) => s.style.background)
    return { clipped, fakeTabs, head, circles, legend }
  })
  log('FEATURES', JSON.stringify(f))
  if (f.missing) issues.push('features chart missing')
  else {
    if (f.clipped.length) issues.push('chart labels clipped: ' + f.clipped.join(','))
    if (f.fakeTabs) issues.push('fake range tabs still present')
    if (new Set(f.legend).size < 3) issues.push('legend colours not distinct: ' + f.legend.join(','))
  }
  // Scroll the section into view so the dial count-up runs, then read DOM text
  // (innerText omits SVG <text> in Chromium). Default tab is the canonical
  // SAMPLE room: Bedroom, 38/100 Safe -> teal ring and the SAMPLE rows.
  await p.locator('#risk').scrollIntoViewIfNeeded()
  await p.waitForTimeout(1300)
  const readRisk = () => p.evaluate(() => {
    const risk = document.querySelector('#risk')
    const norm = (t) => (t || '').replace(/\s+/g, ' ').trim()
    return {
      svg: [...risk.querySelectorAll('svg text')].map((t) => norm(t.textContent)).join(' | '),
      rows: [...risk.querySelectorAll('ul li')].map((li) => norm(li.textContent)).join(' | '),
      pressed: [...risk.querySelectorAll('button[aria-pressed="true"]')].map((b) => norm(b.textContent)),
      note: norm(risk.querySelector('[data-risk-note]')?.textContent),
      ring: [...risk.querySelectorAll('svg circle')][1]?.getAttribute('stroke'),
    }
  })
  const r0 = await readRisk()
  await p.locator('#risk button', { hasText: 'Closet' }).click()
  await p.waitForTimeout(900)
  const rCloset = await readRisk()
  await p.locator('#risk button', { hasText: 'Bathroom' }).click()
  await p.waitForTimeout(900)
  const rBath = await readRisk()
  await p.locator('#risk button', { hasText: 'Bedroom' }).click()
  await p.waitForTimeout(900)
  const rBack = await readRisk()
  log('RING', JSON.stringify({ ringDefault: r0.ring, ringCloset: rCloset.ring, ringBath: rBath.ring, ringBack: rBack.ring, svg: r0.svg, rows: r0.rows, pressed: r0.pressed }))
  if (r0.ring !== '#177069') issues.push(`default ring not Safe ink: ${r0.ring}`)
  if (rCloset.ring !== '#bf2d2a') issues.push(`Closet ring not Act ink: ${rCloset.ring}`)
  if (rBath.ring !== '#9c6200') issues.push(`Bathroom ring not Watch ink: ${rBath.ring}`)
  if (rBack.ring !== r0.ring) issues.push(`ring did not return to Safe ink: ${rBack.ring}`)
  if (!/38/.test(r0.svg) || !/SAFE/.test(r0.svg) || !/100/.test(r0.svg)) issues.push('default SVG text wrong: ' + r0.svg)
  if (!/55% RH/.test(r0.rows) || !/28°C/.test(r0.rows) || !/2h/.test(r0.rows) || !/4\.1°C/.test(r0.rows))
    issues.push('default rows missing SAMPLE values: ' + r0.rows)
  if (JSON.stringify(r0.pressed) !== '["Bedroom"]') issues.push('default pressed tab: ' + JSON.stringify(r0.pressed))
  if (!/outside the mold window/.test(r0.note)) issues.push('default note wrong: ' + r0.note)
  if (!/Closet at 79% RH/.test(rCloset.note) || !/26 hours/.test(rCloset.note))
    issues.push('Closet note does not match its 79% RH / 26h scenario: ' + rCloset.note)
  if (/PDF sample/.test(rCloset.note) || /82%/.test(rCloset.note)) issues.push('draft/82% still in Closet note: ' + rCloset.note)
  await p.locator('#risk button', { hasText: 'Closet' }).click()
  await p.waitForTimeout(900)
  const rCloset2 = await readRisk()
  await p.locator('#risk button', { hasText: 'Bedroom' }).click()
  await p.waitForTimeout(900)
  if (!/87/.test(rCloset2.svg) || !/ACT/.test(rCloset2.svg)) issues.push('Closet SVG text wrong: ' + rCloset2.svg)
  await p.locator('#risk').screenshot({ path: `${OUT}/features-risk.png` })
  await p.locator('#what').screenshot({ path: `${OUT}/features-what.png` })
  await ctx.close()
})

await block('download', async () => {
  for (const w of [375, 390, 1440]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 } })
    const p = await ctx.newPage()
    await p.goto(BASE + '/download', { waitUntil: 'load' })
    await p.waitForTimeout(2000)
    const d = await p.evaluate(() => {
      const frames = [...document.querySelectorAll('.app-frame')].slice(0, 4).map((f) => {
        const b = f.getBoundingClientRect()
        const ib = f.firstElementChild.getBoundingClientRect()
        const mg = f.firstElementChild.firstElementChild
        const navCount = mg.querySelectorAll('.nav').length
        const nav = navCount === 1
        const mgb = mg.getBoundingClientRect()
        const navEl = mg.querySelector('.nav')
        const nb = navEl?.getBoundingClientRect()
        return {
          fw: Math.round(b.width), fh: Math.round(b.height), iw: Math.round(ib.width), ih: Math.round(ib.height),
          nav, navCount, mgOverflow: mg.scrollHeight - mg.clientHeight,
          navInside: nb ? Math.round(nb.bottom - mgb.bottom) : null,
        }
      })
      const external = [...document.querySelectorAll('#app a[href^="http"]')].map((a) => a.getAttribute('href'))
      const txt = document.querySelector('#app')?.innerText || ''
      return { frames, external, honest: /no public store listing yet/.test(txt) }
    })
    log('DOWNLOAD', w, JSON.stringify(d))
    if (d.frames.some((f) => !f.nav)) issues.push(`frame nav != exactly one at ${w}: ${d.frames.map((f) => f.navCount).join(',')}`)
    if (d.frames.some((f) => Math.abs(f.fw - f.iw) > 2 || Math.abs(f.fh - f.ih) > 2)) issues.push(`frame footprint mismatch at ${w}: ${JSON.stringify(d.frames[0])}`)
    if (d.frames.some((f) => f.mgOverflow > 1)) issues.push(`frame content overflow at ${w}: ${d.frames.map((f) => f.mgOverflow).join(',')}`)
    if (d.external.length) issues.push('self-link still in QR card: ' + d.external.join(','))
    if (!d.honest) issues.push('download card copy missing honest listing state')
    if (w === 375) await p.locator('#app').screenshot({ path: `${OUT}/download-375.png` })
    await ctx.close()
  }
})

await block('contact', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const p = await ctx.newPage()
  await p.goto(BASE + '/contact', { waitUntil: 'load' })
  await p.waitForTimeout(1200)
  const c = await p.evaluate(() => {
    const labels = [...document.querySelectorAll('#contact-form label')].map((l) => l.textContent)
    const pr = parseFloat(getComputedStyle(document.querySelector('#c-role')).paddingRight)
    const rows = {}
    for (const li of document.querySelectorAll('[data-team-profiles] > li')) {
      const btn = li.querySelector('.team-card')
      const rowKey = [...document.querySelectorAll('[data-team-profiles] > li')].indexOf(li) >> 2
      const b = btn?.getBoundingClientRect()
      if (b) { (rows[rowKey] ||= []).push({ cta: Math.round(btn.querySelector('.team-card__cta')?.getBoundingClientRect().bottom || 0), btn: btn.getBoundingClientRect().height }) }
    }
    const misaligned = Object.values(rows).filter((v) => new Set(v.map((x) => x.cta)).size > 1).length
    return { labels, pr, misaligned, rows, teamCount: document.querySelectorAll('[data-team-profiles] li').length }
  })
  log('CONTACT', JSON.stringify(c))
  if (c.pr < 28) issues.push('select right padding ' + c.pr)
  for (const req of ['Name', 'Email', 'Message']) {
    if (!c.labels.some((l) => l.startsWith(req) && /required/i.test(l))) issues.push(`label ${req} not marked required`)
  }
  if (c.misaligned) issues.push('team rows misaligned: ' + JSON.stringify(c.rows))
  // closing primary anchors/focuses the form
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await p.waitForTimeout(500)
  const closing = p.locator('#contact a', { hasText: 'Tell us what you think' }).last()
  await closing.click()
  await p.waitForTimeout(800)
  const f = await p.evaluate(() => ({ active: document.activeElement?.id, top: Math.round(document.getElementById('contact-form').getBoundingClientRect().top), vh: innerHeight }))
  log('CONTACT primary', JSON.stringify(f))
  if (f.active !== 'c-name') issues.push('closing CTA did not focus c-name: ' + f.active)
  await p.locator('#contact a', { hasText: 'Get the app' }).last().click()
  await p.waitForTimeout(500)
  const path = await p.evaluate(() => location.pathname)
  log('CONTACT secondary', path)
  if (path !== '/download') issues.push('contact closing secondary path ' + path)
  await ctx.close()
})

await block('faq-footer', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const p = await ctx.newPage()
  await p.goto(BASE + '/original', { waitUntil: 'load' })
  await p.waitForTimeout(800)
  await p.locator('#faq').scrollIntoViewIfNeeded()
  await p.waitForTimeout(600)
  const faq = await p.evaluate(() => {
    const lis = [...document.querySelectorAll('#faq li')]
    const widths = lis.map((l) => Math.round(l.getBoundingClientRect().width))
    const answers = [...document.querySelectorAll('#faq .faq-answer')]
    const ownBorder = answers.map((a) => getComputedStyle(a).borderBottomWidth)
    const svgIcons = [...document.querySelectorAll('#faq li button > span:last-child')].slice(0, 3).map((s) => ({ has: !!s.querySelector('svg'), cb: s.closest('button')?.getAttribute('aria-expanded') }))
    return { widths, ownBorder, svgIcons, openCount: answers.filter((a) => !a.hidden).length, n: lis.length }
  })
  const foot = await p.evaluate(() => {
    const links = [...document.querySelectorAll('footer a[href^="mailto"], footer a[href^="tel"]')].map((a) => Math.round(a.getBoundingClientRect().height))
    const text = document.querySelector('footer')?.innerText || ''
    return { links, comma: /us, to reply/.test(text) }
  })
  log('FAQ', JSON.stringify(faq)); log('FOOT', JSON.stringify(foot))
  if (new Set(faq.widths).size > 1) issues.push('FAQ li widths differ ' + faq.widths)
  if (faq.ownBorder.some((b) => b !== '0px')) issues.push('faq-answer still carries its own border')
  if (!faq.svgIcons.length || faq.svgIcons.some((x) => !x.has)) issues.push('FAQ icons not matched svg ' + JSON.stringify(faq.svgIcons))
  if (foot.links.some((h) => h > 52)) issues.push('footer contact rows stretched ' + foot.links)
  if (foot.comma) issues.push('footer comma still present')
  await p.locator('#faq').screenshot({ path: `${OUT}/faq-1440.png` })
  await ctx.close()
})

await block('meet', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const p = await ctx.newPage()
  await p.goto(BASE + '/original', { waitUntil: 'load' })
  await p.locator('#meet').scrollIntoViewIfNeeded()
  await p.waitForTimeout(1600)
  const stepLabel = () => p.evaluate(() => (document.querySelector('#meet')?.innerText.match(/Step \d+ of \d+/) || [''])[0])
  // Click Next from the untouched tour: step 1. Then ArrowRight must advance to
  // step 2 and again to step 3 (proves the keydown handler actually fires), and
  // ArrowLeft must return to step 2.
  await p.locator('#meet button[aria-label="Next component"]').click()
  await p.waitForTimeout(250)
  const afterClick = await stepLabel()
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250)
  const afterRight1 = await stepLabel()
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250)
  const afterRight2 = await stepLabel()
  await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(250)
  const afterLeft = await stepLabel()
  const m = await p.evaluate(() => {
    const txt = document.querySelector('#meet')?.innerText || ''
    return { count: /12 documented components/.test(txt) }
  })
  log('MEET', JSON.stringify({ afterClick, afterRight1, afterRight2, afterLeft, count: m.count }))
  if (afterClick !== 'Step 1 of 12' || afterRight1 !== 'Step 2 of 12' || afterRight2 !== 'Step 3 of 12' || afterLeft !== 'Step 2 of 12' || !m.count)
    issues.push('meet keyboard/step wrong: ' + JSON.stringify({ afterClick, afterRight1, afterRight2, afterLeft, m }))
  await ctx.close()

  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const p2 = await ctx2.newPage()
  await p2.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (String(type).includes('webgl')) return null
      return orig.call(this, type, ...args)
    }
  })
  await p2.goto(BASE + '/original', { waitUntil: 'load' })
  await p2.locator('#meet').scrollIntoViewIfNeeded()
  await p2.waitForTimeout(1000)
  const fb = await p2.evaluate(() => {
    const sec = document.querySelector('#meet')
    const txt = sec?.innerText || ''
    const stage = sec?.querySelector('.aspect-square')
    const sb = stage?.getBoundingClientRect()
    const img = sec?.querySelector('img[data-print-still]')
    const visBtns = [...(sec?.querySelectorAll('button') || [])].filter((b) => {
      const r = b.getBoundingClientRect()
      return r.width > 0 && /Assembled|Exploded|Auto-rotate|Stop rotation/.test(b.textContent)
    }).length
    return {
      caption: /moldguard product photo · component list/i.test(txt),
      instruction: /Pick one from the list below to see what each part does/.test(txt),
      errorTone: /unavailable|failed|not supported/i.test(txt),
      still: (() => {
        const i = sec?.querySelector('img[data-print-still]')
        if (!i) return null
        const cs = getComputedStyle(i), r = i.getBoundingClientRect()
        return { src: i.getAttribute('src'), complete: i.complete, nw: i.naturalWidth, opacity: cs.opacity, vis: cs.visibility, w: Math.round(r.width), h: Math.round(r.height) }
      })(),
      aspect: sb ? Math.round((sb.width / sb.height) * 100) / 100 : null,
      imgPE: img ? getComputedStyle(img).pointerEvents : null,
      visBtns,
    }
  })
  const items = p2.locator('#meet li button')
  if (await items.count()) { await items.nth(3).click(); await p2.waitForTimeout(300) }
  const selected = await p2.evaluate(() => [...document.querySelectorAll('#meet h3')].map((h) => h.textContent).find((t) => t !== 'Pick a component' && t.length > 2))
  log('FALLBACK', JSON.stringify({ fb, selected }))
  if (!fb.caption || !fb.instruction) issues.push('fallback copy wrong ' + JSON.stringify(fb))
  if (fb.errorTone) issues.push('fallback copy still reads like an error: ' + JSON.stringify(fb))
  if (!fb.still || !fb.still.complete || !(fb.still.nw > 0) || fb.still.w < 40 || fb.still.vis === 'hidden' || fb.still.opacity === '0') issues.push('fallback still image not painted: ' + JSON.stringify(fb.still))
  if (fb.visBtns) issues.push('WebGL-only mode buttons visible in fallback')
  if (fb.aspect !== 1) issues.push('fallback stage not square: ' + fb.aspect)
  if (fb.imgPE !== 'none') issues.push('fallback image pointer-events ' + fb.imgPE)
  if (!selected) issues.push('fallback list selection failed')
  await p2.locator('#meet').screenshot({ path: `${OUT}/meet-fallback-1280.png` })
  await p2.locator('#meet').screenshot({ path: `${OUT}/meet-fallback.png` })
  await ctx2.close()
})

await block('mobile-menu', async () => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } })
  const p = await ctx.newPage()
  await p.goto(BASE + '/original', { waitUntil: 'load' })
  const btn = p.locator('button[aria-controls="mobile-menu"]')
  await btn.click(); await p.waitForTimeout(280)
  const openState = await p.evaluate(() => ({
    expanded: document.querySelector('button[aria-controls="mobile-menu"]')?.getAttribute('aria-expanded'),
    links: [...document.querySelectorAll('#mobile-menu a')].map((a) => a.textContent.trim()),
  }))
  await p.keyboard.press('Escape'); await p.waitForTimeout(280)
  const closedState = await p.evaluate(() => ({
    expanded: document.querySelector('button[aria-controls="mobile-menu"]')?.getAttribute('aria-expanded'),
    focus: document.activeElement?.getAttribute('aria-label'),
  }))
  log('MENU', JSON.stringify({ openState, closedState }))
  if (openState.expanded !== 'true' || openState.links.length < 3) issues.push('mobile menu open wrong ' + JSON.stringify(openState))
  if (closedState.expanded !== 'false' || closedState.focus !== 'Open menu') issues.push('mobile menu close/focus wrong ' + JSON.stringify(closedState))
  await ctx.close()
})


await block('header-motion', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const p = await ctx.newPage()
  await p.goto(BASE + '/original', { waitUntil: 'load' })
  await p.waitForTimeout(400)
  const at = () => p.evaluate(() => {
    const h = document.querySelector('header.site-header')
    const cs = h && getComputedStyle(h)
    return { scrolled: h?.getAttribute('data-scrolled'), h: h?.offsetHeight, bg: cs?.backgroundColor, bf: cs?.backdropFilter || '' }
  })
  const top = await at()
  await p.evaluate(() => window.scrollTo(0, 500)); await p.waitForTimeout(350)
  const down = await at()
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(350)
  const back = await at()
  // routechange while scrolled: the new route scrolls to top AFTER routechange,
  // so the deferred rAF must clear the frost once the new page is at rest.
  await p.evaluate(() => window.scrollTo(0, 500)); await p.waitForTimeout(250)
  await p.locator('header nav a[href="/features"]').first().click(); await p.waitForTimeout(650)
  const afterRoute = await p.evaluate(() => ({ path: location.pathname, y: Math.round(scrollY), scrolled: document.querySelector('header.site-header')?.getAttribute('data-scrolled') }))
  log('HEADER', JSON.stringify({ top, down, back, afterRoute }))
  if (top.scrolled) issues.push('header data-scrolled present at top')
  if (down.scrolled !== 'true' || !/blur/.test(down.bf) || down.bg === top.bg) issues.push('header frost not active: ' + JSON.stringify(down))
  if (down.h !== top.h) issues.push('header height changed on scroll: ' + top.h + ' -> ' + down.h)
  if (back.scrolled) issues.push('header frost stuck at top: ' + JSON.stringify(back))
  if (afterRoute.path !== '/features' || afterRoute.y !== 0 || afterRoute.scrolled) issues.push('header frost after routechange wrong: ' + JSON.stringify(afterRoute))
  await ctx.close()

  // 375: frost + open mobile panel stay within the viewport and readable
  const ctx2 = await browser.newContext({ viewport: { width: 375, height: 812 } })
  const p2 = await ctx2.newPage()
  await p2.goto(BASE + '/original', { waitUntil: 'load' })
  await p2.waitForTimeout(300)
  await p2.evaluate(() => window.scrollTo(0, 500)); await p2.waitForTimeout(300)
  const scrolledMob = await p2.evaluate(() => document.querySelector('header.site-header')?.getAttribute('data-scrolled'))
  await p2.locator('button[aria-controls="mobile-menu"]').click(); await p2.waitForTimeout(300)
  const menu = await p2.evaluate(() => {
    const nav = document.getElementById('mobile-menu')
    const nb = nav?.getBoundingClientRect()
    const links = [...(nav?.querySelectorAll('a') || [])].map((a) => a.getBoundingClientRect())
    return { pos: nav && getComputedStyle(nav).position, top: nb && Math.round(nb.top), bottom: nb && Math.round(nb.bottom),
      ok: !!nav && nb.bottom <= innerHeight && links.every((r) => r.top >= 0 && r.bottom <= innerHeight && r.width > 0) }
  })
  await p2.keyboard.press('Escape'); await p2.waitForTimeout(300)
  const closed = await p2.evaluate(() => !document.getElementById('mobile-menu'))
  log('MENU-SCROLLED', JSON.stringify({ scrolledMob, menu, closed }))
  if (scrolledMob !== 'true' || !menu.ok || !closed) issues.push('scrolled mobile menu wrong: ' + JSON.stringify({ scrolledMob, menu, closed }))
  await ctx2.close()
})

await block('hero-motion', async () => {
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } })
    const p = await ctx.newPage()
    await p.goto(BASE + '/original', { waitUntil: 'load' })
    await p.waitForTimeout(700)
    const m = await p.evaluate(() => {
      const amb = document.querySelector('.hero-ambient')
      const cs = amb && getComputedStyle(amb)
      const chip = document.querySelector('.hero-readout .fx-tag')
      const dot = chip && getComputedStyle(chip, '::before')
      const de = document.documentElement
      const topSec = document.getElementById('top')
      return {
        amb: !!amb, bg: cs?.backgroundImage.slice(0, 60), pe: cs?.pointerEvents,
        dotAnim: dot?.animationName, dotBg: dot?.backgroundColor,
        over: de.scrollWidth - de.clientWidth, clip: topSec && getComputedStyle(topSec).overflow,
        readout: !!document.querySelector('.hero-readout'),
      }
    })
    log('HERO-MOTION', w, JSON.stringify(m))
    if (!m.amb || !/radial-gradient/.test(m.bg || '') || m.pe !== 'none') issues.push(`hero ambient wrong at ${w}: ` + JSON.stringify(m))
    if (m.dotAnim !== 'tag-breathe') issues.push(`sample chip dot not breathing at ${w}: ` + JSON.stringify(m))
    if (m.over > 1 || m.clip !== 'hidden') issues.push(`hero ambient overflow at ${w}: over=${m.over} clip=${m.clip}`)
    await ctx.close()
  }
})

await block('faq-rotate', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const p = await ctx.newPage()
  await p.goto(BASE + '/original', { waitUntil: 'load' })
  await p.locator('#faq').scrollIntoViewIfNeeded(); await p.waitForTimeout(600)
  await p.locator('#faq li button').nth(1).click(); await p.waitForTimeout(320)
  const open = await p.evaluate(() => {
    const btn = document.querySelectorAll('#faq li button')[1]
    const span = btn?.querySelector(':scope > span:last-child')
    const ans = document.getElementById('faq-1')
    return { expanded: btn?.getAttribute('aria-expanded'), rotate: span ? getComputedStyle(span).rotate : null, svgs: span?.querySelectorAll('svg').length, hidden: ans?.hidden }
  })
  await p.locator('#faq li button').nth(1).click(); await p.waitForTimeout(320)
  const shut = await p.evaluate(() => {
    const btn = document.querySelectorAll('#faq li button')[1]
    const span = btn?.querySelector(':scope > span:last-child')
    const ans = document.getElementById('faq-1')
    return { expanded: btn?.getAttribute('aria-expanded'), rotate: span ? getComputedStyle(span).rotate : null, hidden: ans?.hidden }
  })
  log('FAQ-ROTATE', JSON.stringify({ open, shut }))
  if (open.expanded !== 'true' || open.hidden || open.rotate !== '45deg' || open.svgs !== 1) issues.push('FAQ open rotate wrong: ' + JSON.stringify(open))
  if (shut.expanded !== 'false' || !shut.hidden || !(shut.rotate === 'none' || shut.rotate === '0deg')) issues.push('FAQ closed rotate wrong: ' + JSON.stringify(shut))
  await ctx.close()
})

await block('reduced-motion', async () => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' })
  const p = await ctx.newPage()
  await p.goto(BASE + '/download', { waitUntil: 'load' }); await p.waitForTimeout(500)
  const dl = await p.evaluate(() => {
    const ticker = document.querySelector('ul[aria-label="MoldGuard app screens ticker"]')
    const cs = ticker && getComputedStyle(ticker)
    return { anim: cs?.animationName, dur: cs?.animationDuration }
  })
  await p.goto(BASE + '/original', { waitUntil: 'load' }); await p.waitForTimeout(500)
  const home = await p.evaluate(() => {
    const chip = document.querySelector('.hero-readout .fx-tag')
    const dot = chip && getComputedStyle(chip, '::before')
    const btn = document.querySelector('.btn-mag')
    const h = document.querySelector('header.site-header')
    return {
      dotAnim: dot?.animationName,
      dotContent: dot?.content,
      btnDur: btn && getComputedStyle(btn).transitionDuration,
      headerDur: h && getComputedStyle(h).transitionDuration,
    }
  })
  await p.locator('#faq li button').nth(1).click(); await p.waitForTimeout(80)
  const faq = await p.evaluate(() => {
    const btn = document.querySelectorAll('#faq li button')[1]
    const span = btn?.querySelector(':scope > span:last-child')
    const ans = document.getElementById('faq-1')
    return { expanded: btn?.getAttribute('aria-expanded'), rotate: span ? getComputedStyle(span).rotate : null, hidden: ans?.hidden, opacity: ans ? getComputedStyle(ans).opacity : null }
  })
  await p.evaluate(() => window.scrollTo(0, 500)); await p.waitForTimeout(150)
  const hdr = await p.evaluate(() => ({ scrolled: document.querySelector('header.site-header')?.getAttribute('data-scrolled') }))
  await p.goto(BASE + '/features', { waitUntil: 'load' }); await p.waitForTimeout(400)
  const r0 = await p.evaluate(() => ({ svg: [...document.querySelectorAll('#risk svg text')].map((t) => t.textContent.trim()).join('|') }))
  await p.locator('#risk button', { hasText: 'Closet' }).click(); await p.waitForTimeout(120)
  const risk = await p.evaluate(() => {
    const svg = [...document.querySelectorAll('#risk svg text')].map((t) => t.textContent.trim()).join('|')
    const ring = document.querySelector('#risk .risk-ring')
    const bar = document.querySelector('#risk .risk-bar')
    return { svg, stroke: ring?.getAttribute('stroke'), ringDur: ring && getComputedStyle(ring).transitionDuration, barDur: bar && getComputedStyle(bar).transitionDuration, barTransform: bar && getComputedStyle(bar).transform }
  })
  log('REDUCED', JSON.stringify({ dl, home, faq, hdr, r0, risk }))
  const zero = (v) => parseFloat(v) <= 0.002
  if (dl.anim !== 'none') issues.push('ticker not stopped under reduce: ' + JSON.stringify(dl))
  if (home.dotAnim !== 'none') issues.push('sample dot breath not killed under reduce: ' + JSON.stringify(home))
  if (faq.expanded !== 'true' || faq.hidden || faq.opacity !== '1' || faq.rotate !== '45deg') issues.push('FAQ reduced state wrong: ' + JSON.stringify(faq))
  if (!/38/.test(r0.svg) || !/87/.test(risk.svg) || risk.stroke !== '#bf2d2a') issues.push('risk did not jump to final under reduce: ' + JSON.stringify({ r0, risk }))
  if (!zero(home.btnDur) || !zero(home.headerDur) || !zero(risk.ringDur) || !zero(risk.barDur))
    issues.push('transitions not zeroed under reduce: ' + JSON.stringify({ home, risk }))
  if (home.dotContent === 'none' || home.dotContent === 'normal') issues.push('sample chip ::before has no dot: ' + home.dotContent)
  await p.goto(BASE + '/contact', { waitUntil: 'load' }); await p.waitForTimeout(300)
  const inputDur = await p.evaluate(() => getComputedStyle(document.querySelector('#c-name')).transitionDuration)
  log('REDUCED-INPUT', inputDur)
  if (!zero(inputDur)) issues.push('input transition not zeroed under reduce: ' + inputDur)
  if (hdr.scrolled !== 'true') issues.push('header frost did not toggle under reduce')
  await ctx.close()
})

await block('cls', async () => {
  // Fresh context per route: a shared page would reuse already-fetched fonts
  // after the first route and silently excuse later routes.
  for (const [w, h] of [[1440, 900], [1280, 720], [375, 812]]) {
    for (const r of ['/', '/v2', '/original', '/features', '/how-it-works', '/download', '/contact']) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } })
      const p = await ctx.newPage()
      await p.addInitScript(() => {
        window.__cls = 0
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value
        }).observe({ type: 'layout-shift', buffered: true })
      })
      await p.goto(BASE + r, { waitUntil: 'load' })
      await p.waitForTimeout(900)
      const idle = await p.evaluate(() => +(window.__cls || 0).toFixed(4))
      await p.evaluate(async () => {
        const max = document.documentElement.scrollHeight - innerHeight
        const step = Math.max(300, Math.round(innerHeight * 0.8))
        for (let y = 0; y <= max; y += step) { window.scrollTo(0, y); await new Promise((res) => setTimeout(res, 140)) }
      })
      await p.waitForTimeout(700)
      const total = await p.evaluate(() => +(window.__cls || 0).toFixed(4))
      log('CLS', w, r, idle, total)
      if (total > 0.01) issues.push(`CLS ${w}${r} = ${total} (idle ${idle})`)
      await ctx.close()
    }
  }
})

await block('header-align', async () => {
  for (const w of [375, 768, 1024, 1440]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 800 } })
    const p = await ctx.newPage()
    await p.goto(BASE + '/original', { waitUntil: 'load' })
    await p.waitForTimeout(300)
    const r = await p.evaluate(() => {
      const nav = document.querySelector('header.site-header nav')
      const nb = nav.getBoundingClientRect()
      const contentRight = nb.right - parseFloat(getComputedStyle(nav).paddingRight)
      const btn = document.querySelector('header.site-header button[aria-controls="mobile-menu"]')
      const cta = [...document.querySelectorAll('header.site-header a')].find((a) => /Tell us what you think/.test(a.textContent) && a.getBoundingClientRect().width > 0)
      const vis = btn && getComputedStyle(btn).display !== 'none' ? btn : (cta && getComputedStyle(cta).display !== 'none' ? cta : null)
      const vb = vis?.getBoundingClientRect()
      return { contentRight: Math.round(contentRight), el: vis === btn ? 'menu' : vis === cta ? 'cta' : null, elRight: vb ? Math.round(vb.right) : null, gap: vb ? Math.round(contentRight - vb.right) : null }
    })
    log('HEADER-ALIGN', w, JSON.stringify(r))
    if (!r.el || Math.abs(r.gap) > 1) issues.push('header right element not flush at ' + w + ': ' + JSON.stringify(r))
    await ctx.close()
  }
})

await block('fonts', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const p = await ctx.newPage()
  const bad = []
  const reqs = []
  p.on('request', (r) => { if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) bad.push(r.url()) })
  p.on('response', (r) => { if (/\/fonts\/.+\.woff2/.test(r.url())) reqs.push({ u: new URL(r.url()).pathname, s: r.status(), ct: r.headers()['content-type'] }) })
  await p.goto(BASE + '/', { waitUntil: 'load' })
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(700)
  const f = await p.evaluate(() => {
    const faces = [...document.fonts]
    const loaded = faces.filter((x) => x.status === 'loaded')
    const c = document.createElement('canvas'); const g = c.getContext('2d')
    const w = (font) => { g.font = font; return +g.measureText('₱9,994 Keep one damp room under control.').width.toFixed(1) }
    return {
      preloads: [...document.querySelectorAll('link[rel="preload"][as="font"]')].map((l) => new URL(l.href).pathname),
      checks: { display: document.fonts.check('700 16px "Bricolage Grotesque"'), sans: document.fonts.check('400 16px "Figtree"'), mono: document.fonts.check('450 16px "Spline Sans Mono"') },
      families: [...new Set(loaded.map((x) => x.family))],
      extLoaded: loaded.filter((x) => /Bricolage Grotesque|Figtree/.test(x.family) && /20AD|20A0/.test(x.unicodeRange || '')).map((x) => x.family).filter((v, i, a) => a.indexOf(v) === i),
      h1: getComputedStyle(document.querySelector('#v2-top h1, #top h1')).fontFamily,
      body: getComputedStyle(document.body).fontFamily,
      pesoFig: w('100px "Figtree"'), pesoLib: w('100px "Liberation Sans"'), pesoBric: w('100px "Bricolage Grotesque"'),
    }
  })
  log('FONTS', JSON.stringify({ ...f, reqs: reqs.map((r) => r.u), bad }))
  if (bad.length) issues.push('third-party font requests: ' + bad.join(','))
  if (f.preloads.length !== 5) issues.push('font preload count ' + f.preloads.length + ': ' + f.preloads.join(','))
  if (!f.checks.display || !f.checks.sans || !f.checks.mono) issues.push('brand fonts not loaded ' + JSON.stringify(f.checks))
  if (!f.families.some((x) => /Bricolage/.test(x)) || !f.families.some((x) => /Figtree/.test(x))) issues.push('brand faces not in loaded list ' + JSON.stringify(f.families))
  if (!f.extLoaded.includes('Figtree')) issues.push('Figtree latin-ext face not loaded for the peso price: ' + JSON.stringify(f.extLoaded))
  if (!/Bricolage Grotesque/.test(f.h1) || !/Figtree/.test(f.body)) issues.push('font stacks wrong h1=' + f.h1 + ' body=' + f.body)
  if (f.pesoFig === f.pesoLib) issues.push('peso measures as Liberation Sans fallback')
  const notOk = reqs.filter((r) => r.s !== 200 || !/woff2|octet-stream/.test(r.ct || ''))
  if (notOk.length) issues.push('font responses odd ' + JSON.stringify(notOk.slice(0, 3)))
  await ctx.close()
})

await block('media', async () => {
  // The "blank image" class of report: assert real decoded pixels for the
  // above-the-fold hero, /features photo, /download QR and a lazy team photo
  // at desktop and mobile widths (computed opacity/visibility included).
  const CASES = [
    ['/', '#v2-top img', '/v2-hero-poster.webp'],
    ['/original', '.hero-frame img', '/pod-hero.webp'],
    ['/features', '.fx-photo img', '/condensation.webp'],
    ['/download', 'img[alt*="QR code"]', '/download-qr.svg'],
    ['/contact', '.team-card__photo', null],
  ]
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } })
    const p = await ctx.newPage()
    for (const [r, sel, src] of CASES) {
      await p.goto(BASE + r, { waitUntil: 'load' })
      await p.evaluate(() => document.fonts.ready)
      const loc = p.locator(sel).first()
      await loc.waitFor({ state: 'attached', timeout: 5000 }).catch(() => {})
      if (!(await loc.count())) { issues.push(`media selector missing ${w}${r} ${sel}`); continue }
      await loc.scrollIntoViewIfNeeded()
      await loc.evaluate((img) => new Promise((res) => {
        if (img.complete && img.naturalWidth > 0) return res(true)
        const done = () => res(true)
        img.addEventListener('load', done, { once: true })
        img.addEventListener('error', done, { once: true })
        setTimeout(done, 2500)
      }))
      const m = await loc.evaluate(async (img) => {
        if (!img.complete) await new Promise((res) => { img.addEventListener('load', res, { once: true }); img.addEventListener('error', res, { once: true }); setTimeout(res, 1500) })
        try { await img.decode() } catch {}
        const cs = getComputedStyle(img), b = img.getBoundingClientRect()
        return { src: img.currentSrc ? new URL(img.currentSrc).pathname : img.getAttribute('src'), complete: img.complete, nw: img.naturalWidth, nh: img.naturalHeight, w: Math.round(b.width), h: Math.round(b.height), opacity: cs.opacity, vis: cs.visibility, display: cs.display }
      })
      log('MEDIA', w, r, JSON.stringify(m))
      if (!(m.complete && m.nw > 0 && m.nh > 0) || m.w < 20 || m.h < 20 || m.opacity === '0' || m.vis === 'hidden' || m.display === 'none') issues.push(`media not painted ${w}${r}: ` + JSON.stringify(m))
      if (src && m.src !== src) issues.push(`media wrong asset ${w}${r}: expected ${src} got ${m.src}`)
    }
    await ctx.close()
  }
})

console.log('\nISSUES:', issues.length ? '\n - ' + issues.join('\n - ') : 'none')
writeFileSync(`${OUT}/report.json`, JSON.stringify({ issues }, null, 2))
await browser.close()
if (ownedSrv) {
  try { process.kill(-ownedSrv.pid, 'SIGTERM') } catch {}
}
process.exit(issues.length ? 1 : 0)
