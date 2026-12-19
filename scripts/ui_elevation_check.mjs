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
const require_ = createRequire(import.meta.url)
const { findChromium } = require_('./find-chromium.cjs')
const BASE = (process.argv[2] || 'http://127.0.0.1:4173').replace(/\/$/, '')
const OUT = resolve('.qa/final')
mkdirSync(OUT, { recursive: true })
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
    for (const r of ['/', '/features', '/how-it-works', '/download', '/contact']) {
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
    await p.goto(BASE + '/', { waitUntil: 'load' })
    await p.waitForTimeout(900)
    const m = await p.evaluate(() => {
      const frame = document.querySelector('.hero-frame')?.getBoundingClientRect()
      const wrapper = document.querySelector('.hero-visual')?.getBoundingClientRect()
      const readout = document.querySelector('.hero-visual > div:last-child')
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
  await p.goto(BASE + '/', { waitUntil: 'load' })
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
  await p.goto(BASE + '/', { waitUntil: 'load' })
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
  await p2.goto(BASE + '/', { waitUntil: 'load' })
  await p2.locator('#meet').scrollIntoViewIfNeeded()
  await p2.waitForTimeout(1000)
  const fb = await p2.evaluate(() => {
    const sec = document.querySelector('#meet')
    const txt = sec?.innerText || ''
    const stage = sec?.querySelector('.aspect-square')
    const sb = stage?.getBoundingClientRect()
    const img = sec?.querySelector('img[alt*="still"]')
    const visBtns = [...(sec?.querySelectorAll('button') || [])].filter((b) => {
      const r = b.getBoundingClientRect()
      return r.width > 0 && /Assembled|Exploded|Auto-rotate|Stop rotation/.test(b.textContent)
    }).length
    return {
      caption: /moldguard product image · component list/i.test(txt),
      instruction: /Interactive 3D is unavailable here/.test(txt),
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
  await p.goto(BASE + '/', { waitUntil: 'load' })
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
  if (openState.expanded !== 'true' || openState.links.length !== 3) issues.push('mobile menu open wrong ' + JSON.stringify(openState))
  if (closedState.expanded !== 'false' || closedState.focus !== 'Open menu') issues.push('mobile menu close/focus wrong ' + JSON.stringify(closedState))
  await ctx.close()
})

console.log('\nISSUES:', issues.length ? '\n - ' + issues.join('\n - ') : 'none')
writeFileSync(`${OUT}/report.json`, JSON.stringify({ issues }, null, 2))
process.exitCode = issues.length ? 1 : 0
await browser.close()
