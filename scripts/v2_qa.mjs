/**
 * Dedicated MoldGuard V2 Playwright verification + visual screenshot capture.
 * Covers: / and /v2, Light & Dark modes, 5 breakpoints (1440x900, 390x844,
 * 320x568, 768x1024, 1920x1080), single WebGL context enforcement, forced
 * no-WebGL fallback, zero glass blur, zero text < 12px, interactive targets >= 44px,
 * scroll-spy accuracy, Risk Lab / App Showcase / Room Fit / FAQ Search / Form
 * validation + intercepted Google Form POST / Team keyboard nav / reduced motion,
 * and product-truth DOM scans.
 *
 * Usage: node scripts/v2_qa.mjs [base-url]
 */
import { chromium } from 'playwright'
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'

const require_ = createRequire(import.meta.url)
const { findChromium } = require_('./find-chromium.cjs')

const ARG_BASE = process.argv[2] ? process.argv[2].replace(/\/$/, '') : ''
const OUT = '.qa/after'
mkdirSync(OUT, { recursive: true })

async function waitForUrl(url, ms = 15000) {
  const start = Date.now()
  while (Date.now() - start < ms) {
    try {
      const res = await fetch(url)
      if (res.ok) return true
    } catch {}
    await new Promise((r) => setTimeout(r, 200))
  }
  return false
}

let BASE = ARG_BASE
let ownedSrv = null
if (!BASE) {
  const port = 4176
  BASE = `http://127.0.0.1:${port}`
  ownedSrv = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    stdio: 'ignore',
    detached: true,
  })
  const ok = await waitForUrl(BASE + '/')
  if (!ok) {
    try { process.kill(-ownedSrv.pid, 'SIGTERM') } catch {}
    throw new Error('Could not start local preview server on port ' + port)
  }
}

const issues = []
const checks = []
const record = (name, ok, detail = '') => {
  checks.push({ name, ok, detail })
  if (!ok) issues.push(`${name}: ${detail}`)
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`)
}

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})

const metricsReport = { routes: {}, interactions: {} }

try {
  const VIEWPORTS = [
    { name: '1440x900', w: 1440, h: 900, mobile: false },
    { name: '390x844', w: 390, h: 844, mobile: true },
    { name: '320x568', w: 320, h: 568, mobile: true },
    { name: '768x1024', w: 768, h: 1024, mobile: false },
    { name: '1920x1080', w: 1920, h: 1080, mobile: false },
  ]

  // 1. Layout, overflow, typography, anti-slop, hero fold & screenshots across / and /v2
  for (const route of ['/', '/v2']) {
    metricsReport.routes[route] = {}
    for (const vp of VIEWPORTS) {
      for (const theme of ['light', 'dark']) {
        const key = `${vp.name}-${theme}`
        const ctx = await browser.newContext({
          viewport: { width: vp.w, height: vp.h },
          isMobile: vp.mobile,
          hasTouch: vp.mobile,
          deviceScaleFactor: vp.mobile ? 2 : 1,
        })
        await ctx.addInitScript((t) => {
          localStorage.setItem('mg-v2-theme', t)
        }, theme)
        const page = await ctx.newPage()
        const consoleErrors = []
        const pageErrors = []
        page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()) })
        page.on('pageerror', (e) => pageErrors.push(String(e)))

        await page.goto(BASE + route, { waitUntil: 'load', timeout: 30000 })
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(600)

        if (route === '/' && (vp.name === '1440x900' || vp.name === '390x844' || vp.name === '320x568' || (vp.name === '768x1024' && theme === 'light') || (vp.name === '1920x1080' && theme === 'light'))) {
          await page.screenshot({ path: `${OUT}/fold-${vp.name}-${theme}.png` })
        }

        // Scroll entire page so all whileInView animations settle
        await page.evaluate(async () => {
          document.documentElement.style.scrollBehavior = 'auto'
          for (let y = 0; y <= document.body.scrollHeight; y += 500) {
            window.scrollTo(0, y)
            await new Promise((r) => setTimeout(r, 35))
          }
          window.scrollTo(0, 0)
        })
        await page.waitForTimeout(550)

        const m = await page.evaluate(() => {
          const de = document.documentElement
          const hero = document.getElementById('v2-top')
          const heroRect = hero?.getBoundingClientRect()
          const heroImg = hero?.querySelector('img')
          const heroImgRect = heroImg?.getBoundingClientRect()
          const heroCanvases = hero?.querySelectorAll('canvas').length ?? 0
          const allCanvases = document.querySelectorAll('canvas').length
          const header = document.querySelector('header')
          const h1 = document.querySelector('h1')
          const sections = [...document.querySelectorAll('main > section')].map((s) => ({
            id: s.id,
            height: Math.round(s.getBoundingClientRect().height),
          }))
          const glassCount = [...document.querySelectorAll('.mg-v2 *')].filter((el) => {
            const bf = getComputedStyle(el).backdropFilter
            return bf && bf !== 'none'
          }).length
          const smallTexts = []
          for (const el of document.querySelectorAll('.mg-v2 *')) {
            const cs = getComputedStyle(el)
            if (cs.display === 'none' || cs.visibility === 'hidden') continue
            const fs = parseFloat(cs.fontSize)
            if (fs < 11.9 && el.childNodes.length === 1 && el.childNodes[0].nodeType === 3 && el.textContent.trim()) {
              const r = el.getBoundingClientRect()
              if (r.width > 0 && r.height > 0) smallTexts.push({ text: el.textContent.trim().slice(0, 24), fs })
            }
          }
          const smallControls = []
          for (const el of document.querySelectorAll('.mg-v2 button, .mg-v2 a[href], .mg-v2 summary, .mg-v2 input, .mg-v2 select')) {
            if (el.classList.contains('sr-only')) continue
            const cs = getComputedStyle(el)
            if (cs.display === 'none' || cs.visibility === 'hidden') continue
            const r = el.getBoundingClientRect()
            if (r.width === 0 || r.height === 0) continue
            if (r.height < 43.5 || r.width < 43.5) {
              smallControls.push({ label: (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) })
            }
          }
          const bodyText = document.body.innerText
          const forbidden = [
            /\bWatch\s+50\b/i,
            /\bAct\s+75\b/i,
            /\bPower Saved\b/i,
            /\bDHT11\b/i,
            /\bVL53L0X\b/i,
            /\bESP32\b/i,
            /\bSHT41\b/i,
          ].filter((rx) => rx.test(bodyText)).map((rx) => rx.source)
          const hasHeroCta = /Ask about a unit/.test(hero?.innerText || '')
          const hasHeroPrice = /₱9,994/.test(hero?.innerText || '')
          const footerNavLinks = [...document.querySelectorAll('footer nav a')].map((a) => ({
            text: a.textContent?.trim() || '',
            top: Math.round(a.getBoundingClientRect().top),
          }))
          const footerNavRowSpread = footerNavLinks.length
            ? Math.max(...footerNavLinks.map((l) => l.top)) - Math.min(...footerNavLinks.map((l) => l.top))
            : 0
          return {
            scrollHeight: document.body.scrollHeight,
            overflowX: de.scrollWidth - de.clientWidth,
            themeAttr: document.querySelector('.mg-v2')?.getAttribute('data-theme'),
            headerHeight: header ? Math.round(header.getBoundingClientRect().height) : 0,
            heroHeight: heroRect ? Math.round(heroRect.height) : 0,
            heroBottom: heroRect ? Math.round(heroRect.bottom) : 0,
            heroImgLoaded: Boolean(heroImg && heroImg.complete && heroImg.naturalWidth > 0),
            heroImgBottom: heroImgRect ? Math.round(heroImgRect.bottom) : 0,
            heroCanvases,
            allCanvases,
            h1Count: document.querySelectorAll('h1').length,
            h1Text: h1?.textContent?.trim(),
            glassCount,
            smallTexts,
            smallControls,
            forbidden,
            hasHeroCta,
            hasHeroPrice,
            footerNavCount: footerNavLinks.length,
            footerNavRowSpread,
            sections,
          }
        })

        // Capture full-page and per-section screenshots on / for 1440 light/dark and 390 light
        if (route === '/' && (vp.name === '1440x900' || (vp.name === '390x844' && theme === 'light'))) {
          await page.screenshot({ path: `${OUT}/full-${vp.name}-${theme}.png`, fullPage: true })
          for (const sec of m.sections) {
            const loc = page.locator(`#${sec.id}`)
            if (await loc.count()) {
              await loc.scrollIntoViewIfNeeded()
              await page.waitForTimeout(180)
              await loc.screenshot({ path: `${OUT}/sec-${vp.name}-${theme}-${sec.id}.png` }).catch(() => {})
            }
          }
          const footLoc = page.locator('footer')
          if (await footLoc.count()) {
            await footLoc.scrollIntoViewIfNeeded()
            await page.waitForTimeout(120)
            await footLoc.screenshot({ path: `${OUT}/sec-${vp.name}-${theme}-footer.png` }).catch(() => {})
          }
        }

        metricsReport.routes[route][key] = { ...m, consoleErrors, pageErrors }

        record(`${route} ${key}: zero overflow`, m.overflowX <= 1, `${m.overflowX}px`)
        record(`${route} ${key}: zero errors`, consoleErrors.length === 0 && pageErrors.length === 0, `${consoleErrors.length} console, ${pageErrors.length} page`)
        record(`${route} ${key}: zero glass blur`, m.glassCount === 0, `glass=${m.glassCount}`)
        record(`${route} ${key}: zero text <12px`, m.smallTexts.length === 0, JSON.stringify(m.smallTexts.slice(0, 3)))
        record(`${route} ${key}: all controls >=44px`, m.smallControls.length === 0, JSON.stringify(m.smallControls.slice(0, 3)))
        record(`${route} ${key}: zero forbidden copy`, m.forbidden.length === 0, m.forbidden.join(','))
        record(`${route} ${key}: hero poster + CTA + price + <=1 WebGL`, m.heroImgLoaded && m.hasHeroCta && m.hasHeroPrice && m.allCanvases <= 1, `img=${m.heroImgLoaded} cta=${m.hasHeroCta} price=${m.hasHeroPrice} allCanvas=${m.allCanvases} heroCanvas=${m.heroCanvases}`)
        if (vp.name === '1440x900') {
          record(`${route} ${key}: hero fits above 900px fold`, m.heroBottom <= 905, `heroBottom=${m.heroBottom}px`)
          // Ceiling raised from 10607 after the Hardware Explorer tail spacer + end-cap card
          // (441px sticky release pad + ~220px card) so every guided layer keeps its stage.
          record(`${route} ${key}: page height within architected ceiling 11500px`, m.scrollHeight < 11500 && m.scrollHeight > 9500, `scrollHeight=${m.scrollHeight}px`)
          record(`${route} ${key}: desktop footer nav on single row`, m.footerNavCount === 6 && m.footerNavRowSpread <= 2, `links=${m.footerNavCount} spread=${m.footerNavRowSpread}px`)
        }
        if (vp.name === '1920x1080') {
          record(`${route} ${key}: wide desktop footer nav on single row`, m.footerNavCount === 6 && m.footerNavRowSpread <= 2, `links=${m.footerNavCount} spread=${m.footerNavRowSpread}px`)
        }
        if (vp.name === '390x844') {
          record(`${route} ${key}: mobile height tighter than 15278px baseline`, m.scrollHeight < 15278, `scrollHeight=${m.scrollHeight}px`)
        }
        await ctx.close()
      }
    }
  }

  // 2. Hero interactive draggable 3D + single WebGL context handoff to Hardware Explorer + forced no-WebGL fallback
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    const heroGlErrors = []
    page.on('console', (m) => { if (m.type() === 'error') heroGlErrors.push(m.text()) })
    page.on('pageerror', (e) => heroGlErrors.push(String(e)))
    await page.goto(BASE + '/', { waitUntil: 'load' })
    await page.waitForSelector('#v2-top')
    await page.waitForTimeout(350)
    const swPosterBefore = await page.evaluate(() => ({
      src: document.querySelector('#v2-top img[data-print-still]')?.getAttribute('src') || '',
      hasPauseBtn: [...document.querySelectorAll('#v2-top button')].some((b) => /Pause 3D rotation|Resume 3D rotation/i.test(b.getAttribute('aria-label') || '')),
    }))
    await page.locator('#v2-top button', { hasText: 'Cutaway' }).click()
    const swPosterImmediate = await page.evaluate(() => document.querySelector('#v2-top img[data-print-still]')?.getAttribute('src') || '')
    record(
      'Software-GL Hero Cutaway swaps still image immediately & hides dead spin control',
      swPosterBefore.src === '/v2-hero-poster.webp' && !swPosterBefore.hasPauseBtn && swPosterImmediate === '/v2-hero-cutaway.webp',
      JSON.stringify({ swPosterBefore, swPosterImmediate }),
    )
    await page.waitForFunction(
      () =>
        document.querySelectorAll('#v2-top canvas').length === 1 &&
        document.querySelector('#v2-top [data-model-loaded]')?.getAttribute('data-model-loaded') === 'true',
      { timeout: 20000 },
    ).catch(() => {})
    await page.waitForTimeout(300)
    const canvasBox = await page.locator('#v2-top canvas').first().boundingBox()
    if (canvasBox) {
      const cx = canvasBox.x + canvasBox.width / 2
      const cy = canvasBox.y + canvasBox.height / 2
      await page.mouse.move(cx, cy)
      await page.mouse.down()
      await page.mouse.move(cx + 90, cy - 18, { steps: 6 })
      await page.mouse.up()
    }
    await page.locator('#v2-top button', { hasText: 'Airflow' }).click()
    await page.waitForTimeout(250)
    const heroGl = await page.evaluate(() => ({
      totalCanvases: document.querySelectorAll('canvas').length,
      heroCanvases: document.querySelectorAll('#v2-top canvas').length,
      hardwareCanvases: document.querySelectorAll('#v2-hardware canvas').length,
      modelLoaded: document.querySelector('#v2-top [data-model-loaded]')?.getAttribute('data-model-loaded'),
      airflowPressed: [...document.querySelectorAll('#v2-top button')].find((b) => /Airflow/i.test(b.textContent || ''))?.getAttribute('aria-pressed'),
    }))
    record(
      'Hero 3D interactive drag + Airflow + single WebGL context',
      heroGl.totalCanvases === 1 && heroGl.heroCanvases === 1 && heroGl.hardwareCanvases === 0 && heroGl.modelLoaded === 'true' && heroGl.airflowPressed === 'true' && heroGlErrors.length === 0,
      JSON.stringify({ ...heroGl, errors: heroGlErrors.length }),
    )

    await page.locator('#v2-hardware').scrollIntoViewIfNeeded()
    await page.waitForFunction(
      () =>
        Boolean(document.querySelector('#v2-hardware canvas')) ||
        [...document.querySelectorAll('#v2-hardware button')].some((b) =>
          /Open interactive 3D cutaway/i.test(b.textContent || ''),
        ),
      { timeout: 6000 },
    )
    const openBtn = page.locator('#v2-hardware button', { hasText: /Open interactive 3D cutaway/i })
    if (await openBtn.count()) {
      // Clicking a desktop Guided layers chapter <h3> headline on software-GL must select layer 03 & trigger 3D load
      await page.locator('#v2-hardware h3 button', { hasText: 'Turns readings into a decision, then switches power.' }).click()
    } else {
      await page.locator('#v2-hardware h3 button', { hasText: 'Turns readings into a decision, then switches power.' }).click()
    }
    await page.waitForFunction(
      () =>
        document.querySelectorAll('#v2-hardware canvas').length === 1 &&
        document.querySelectorAll('#v2-top canvas').length === 0 &&
        document.querySelector('#v2-hardware [data-model-loaded]')?.getAttribute('data-model-loaded') === 'true',
      { timeout: 20000 },
    ).catch(() => {})
    await page.waitForTimeout(400)
    const glCheck = await page.evaluate(() => ({
      totalCanvases: document.querySelectorAll('canvas').length,
      heroCanvases: document.querySelectorAll('#v2-top canvas').length,
      hardwareCanvases: document.querySelectorAll('#v2-hardware canvas').length,
      modelLoaded: document.querySelector('#v2-hardware [data-model-loaded]')?.getAttribute('data-model-loaded'),
      activeLayer: document.querySelector('#v2-hardware')?.innerText.match(/Layer 0\d \/ 05/)?.[0] || '',
    }))
    record('1-WebGL-context handoff Hero -> Hardware Explorer', glCheck.totalCanvases === 1 && glCheck.heroCanvases === 0 && glCheck.hardwareCanvases === 1 && glCheck.activeLayer === 'Layer 03 / 05', JSON.stringify(glCheck))
    // Switch to Explore 12 parts and select a part, then click Assembled and confirm part clears
    await page.locator('#v2-hardware button', { hasText: 'Explore 12 parts' }).click()
    await page.waitForTimeout(250)
    await page.locator('#v2-hardware button:not(.v2-hotspot-btn)', { hasText: 'Thermoelectric cooling stack' }).first().click()
    await page.waitForTimeout(250)
    const selectedText = await page.locator('#v2-hardware h3').first().textContent()
    record('Hardware Explorer 12-part selection', /Thermoelectric cooling stack/i.test(selectedText || ''), selectedText || '')
    await page.locator('#v2-hardware button', { hasText: 'Assembled' }).click()
    await page.waitForTimeout(250)
    const assembledHeading = await page.locator('#v2-hardware h3').first().textContent()
    record('Hardware Explorer Assembled clears isolated part', /12 labeled assembly groups/i.test(assembledHeading || ''), assembledHeading || '')
    await ctx.close()

    // Real-GPU spoof: scrolling Hero -> Hardware -> Hero -> Hardware must NEVER drop into "Static technical view"
    {
      const ctxGpu = await browser.newContext({ viewport: { width: 1440, height: 900 } })
      const pGpu = await ctxGpu.newPage()
      const gpuErrors = []
      pGpu.on('console', (m) => { if (m.type() === 'error') gpuErrors.push(m.text()) })
      pGpu.on('pageerror', (e) => gpuErrors.push(String(e)))
      await pGpu.addInitScript(() => {
        const patch = (proto) => {
          if (!proto) return
          const orig = proto.getParameter
          proto.getParameter = function (p) {
            if (p === 37446) return 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Laptop GPU Direct3D11 vs_5_0 ps_5_0)'
            return orig.call(this, p)
          }
        }
        patch(WebGLRenderingContext?.prototype)
        patch(WebGL2RenderingContext?.prototype)
      })
      await pGpu.goto(BASE + '/', { waitUntil: 'load' })
      await pGpu.waitForFunction(
        () => document.querySelector('#v2-top [data-model-loaded]')?.getAttribute('data-model-loaded') === 'true',
        { timeout: 20000 },
      ).catch(() => {})
      const step1 = await pGpu.evaluate(() => ({
        heroLoaded: document.querySelector('#v2-top [data-model-loaded]')?.getAttribute('data-model-loaded'),
        heroCanvases: document.querySelectorAll('#v2-top canvas').length,
        heroStatic: /Static technical view/i.test(document.getElementById('v2-top')?.innerText || ''),
      }))
      await pGpu.locator('#v2-hardware').scrollIntoViewIfNeeded()
      await pGpu.waitForFunction(
        () =>
          document.querySelector('#v2-hardware [data-model-loaded]')?.getAttribute('data-model-loaded') === 'true' &&
          document.querySelectorAll('#v2-top canvas').length === 0,
        { timeout: 20000 },
      ).catch(() => {})
      await pGpu.waitForTimeout(300)
      const step2 = await pGpu.evaluate(() => ({
        hwLoaded: document.querySelector('#v2-hardware [data-model-loaded]')?.getAttribute('data-model-loaded'),
        hwCanvases: document.querySelectorAll('#v2-hardware canvas').length,
        totalCanvases: document.querySelectorAll('canvas').length,
        heroStatic: /Static technical view/i.test(document.getElementById('v2-top')?.innerText || ''),
        hwStatic: /Static technical view/i.test(document.getElementById('v2-hardware')?.innerText || ''),
      }))
      await pGpu.evaluate(() => window.scrollTo(0, 0))
      await pGpu.waitForFunction(
        () =>
          document.querySelector('#v2-top [data-model-loaded]')?.getAttribute('data-model-loaded') === 'true' &&
          document.querySelectorAll('#v2-hardware canvas').length === 0,
        { timeout: 20000 },
      ).catch(() => {})
      await pGpu.waitForTimeout(300)
      const step3 = await pGpu.evaluate(() => ({
        heroLoaded: document.querySelector('#v2-top [data-model-loaded]')?.getAttribute('data-model-loaded'),
        heroCanvases: document.querySelectorAll('#v2-top canvas').length,
        totalCanvases: document.querySelectorAll('canvas').length,
        heroStatic: /Static technical view/i.test(document.getElementById('v2-top')?.innerText || ''),
        hwStatic: /Static technical view/i.test(document.getElementById('v2-hardware')?.innerText || ''),
      }))
      await pGpu.locator('#v2-hardware').scrollIntoViewIfNeeded()
      await pGpu.waitForFunction(
        () =>
          document.querySelector('#v2-hardware [data-model-loaded]')?.getAttribute('data-model-loaded') === 'true' &&
          document.querySelectorAll('#v2-top canvas').length === 0,
        { timeout: 20000 },
      ).catch(() => {})
      const step4 = await pGpu.evaluate(() => ({
        hwLoaded: document.querySelector('#v2-hardware [data-model-loaded]')?.getAttribute('data-model-loaded'),
        hwCanvases: document.querySelectorAll('#v2-hardware canvas').length,
        heroStatic: /Static technical view/i.test(document.getElementById('v2-top')?.innerText || ''),
        hwStatic: /Static technical view/i.test(document.getElementById('v2-hardware')?.innerText || ''),
      }))
      record(
        'Real-GPU scroll round-trip Hero <-> Hardware preserves live 3D (zero false context-loss fallback)',
        step1.heroLoaded === 'true' && !step1.heroStatic &&
          step2.hwLoaded === 'true' && step2.totalCanvases === 1 && !step2.heroStatic && !step2.hwStatic &&
          step3.heroLoaded === 'true' && step3.totalCanvases === 1 && !step3.heroStatic && !step3.hwStatic &&
          step4.hwLoaded === 'true' && !step4.heroStatic && !step4.hwStatic &&
          gpuErrors.length === 0,
        JSON.stringify({ step1, step2, step3, step4, errors: gpuErrors.length }),
      )
      await ctxGpu.close()
    }

    // Forced no-WebGL fallback (both Hero and Hardware Explorer)
    const ctxFb = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const pFb = await ctxFb.newPage()
    await pFb.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (String(type).includes('webgl')) return null
        return orig.call(this, type, ...args)
      }
    })
    await pFb.goto(BASE + '/', { waitUntil: 'load' })
    await pFb.waitForFunction(
      () => /Static technical view/i.test(document.getElementById('v2-top')?.innerText || ''),
      { timeout: 6000 },
    ).catch(() => {})
    const heroFbCheck = await pFb.evaluate(() => {
      const hero = document.getElementById('v2-top')
      const img = hero?.querySelector('img[data-print-still]')
      return {
        canvases: document.querySelectorAll('canvas').length,
        hasStaticNote: /Static technical view/i.test(hero?.innerText || ''),
        imgOk: Boolean(img && img.complete && img.naturalWidth > 0),
      }
    })
    await pFb.locator('#v2-hardware').scrollIntoViewIfNeeded()
    await pFb.waitForTimeout(800)
    await pFb.locator('#v2-hardware button', { hasText: 'Explore 12 parts' }).click()
    await pFb.waitForTimeout(200)
    await pFb.getByRole('button', { name: 'Enclosure', exact: true }).click()
    await pFb.waitForTimeout(200)
    const fbCheck = await pFb.evaluate(() => {
      const hw = document.getElementById('v2-hardware')
      const img = hw?.querySelector('img[data-print-still]')
      return {
        canvases: document.querySelectorAll('canvas').length,
        hasStaticNote: /Static technical view/i.test(hw?.innerText || ''),
        noStaleSliderCopy: !/Explode layers slider/i.test(hw?.innerText || ''),
        imgOk: Boolean(img && img.complete && img.naturalWidth > 0),
      }
    })
    record('Forced no-WebGL fallback clean & truthful copy (Hero + Hardware)', heroFbCheck.canvases === 0 && heroFbCheck.hasStaticNote && heroFbCheck.imgOk && fbCheck.canvases === 0 && fbCheck.hasStaticNote && fbCheck.noStaleSliderCopy && fbCheck.imgOk, JSON.stringify({ heroFbCheck, fbCheck }))
    await ctxFb.close()
  }

  // 3. Interactive controls, scroll-spy, theme toggle, FAQ search, Room Fit -> Feedback prefill, form validation + intercepted POST, keyboard focus
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    let postedBody = ''
    await page.route('https://docs.google.com/forms/**', async (route) => {
      postedBody = route.request().postData() || ''
      await route.fulfill({ status: 200, contentType: 'text/plain', body: 'ok' })
    })
    await page.goto(BASE + '/', { waitUntil: 'load' })
    await page.waitForTimeout(400)

    // Keyboard focus: first Tab reaches Skip to content
    await page.keyboard.press('Tab')
    const firstFocus = await page.evaluate(() => document.activeElement?.textContent?.trim())
    record('Keyboard first Tab hits Skip to content', firstFocus === 'Skip to content', firstFocus || '')

    // Theme toggle switches light <-> dark
    await page.locator('header button[aria-label="Switch to dark mode"]').click()
    await page
      .waitForFunction(() => document.querySelector('.mg-v2')?.getAttribute('data-theme') === 'dark', null, { timeout: 3000 })
      .catch(() => {})
    const darkAttr = await page.locator('.mg-v2').getAttribute('data-theme')
    record('Theme toggle switches to dark', darkAttr === 'dark', darkAttr || '')
    await page.locator('header button[aria-label="Switch to light mode"]').click()
    await page.waitForTimeout(250)

    // Scroll-spy check: highlights Risk Lab, Hardware, Compare, and clears in Ownership & Feedback
    const spyAt = async (id) => {
      await page.evaluate(async (targetId) => {
        document.documentElement.style.scrollBehavior = 'auto'
        const el = document.getElementById(targetId)
        if (el) window.scrollTo(0, el.offsetTop - 90)
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      }, id)
      await page.waitForTimeout(180)
      return page.evaluate(() => document.querySelector('header nav a[aria-current="location"]')?.textContent?.trim() || '')
    }
    const spySim = await spyAt('v2-simulator')
    const spyHw = await spyAt('v2-hardware')
    const spyCmp = await spyAt('v2-compare')
    const spyOwn = await spyAt('v2-own')
    const spyForm = await spyAt('v2-feedback-form')
    record('Scroll-spy active & clears cleanly', spySim === 'Risk Lab' && spyHw === 'Hardware' && spyCmp === 'Compare' && spyOwn === '' && spyForm === '', `sim=${spySim} hw=${spyHw} cmp=${spyCmp} own=${spyOwn} form=${spyForm}`)

    // Flush anchor-jump alignment check (single 67px header offset, zero double scroll offset)
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = ''
      window.scrollTo(0, 0)
    })
    await page.waitForTimeout(150)
    const waitScrollSettle = async () => {
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            let stableTicks = 0
            let lastY = window.scrollY
            const start = Date.now()
            const poll = () => {
              const y = window.scrollY
              if (Math.abs(y - lastY) <= 0.5) stableTicks++
              else stableTicks = 0
              lastY = y
              if ((Date.now() - start >= 400 && stableTicks >= 5) || Date.now() - start >= 3500) {
                resolve(undefined)
                return
              }
              window.setTimeout(poll, 100)
            }
            window.setTimeout(poll, 150)
          }),
      )
    }
    await page.locator('header nav a', { hasText: 'Film' }).click()
    await waitScrollSettle()
    const filmJump = await page.evaluate(() => {
      const sec = document.getElementById('v2-film')
      const r = sec?.getBoundingClientRect()
      const chapterBottoms = [...document.querySelectorAll('#v2-film [aria-label="Film chapters"] button')].map((b) => Math.round(b.getBoundingClientRect().bottom))
      return {
        top: r ? Math.round(r.top) : -1,
        bottom: r ? Math.round(r.bottom) : -1,
        height: r ? Math.round(r.height) : -1,
        maxChapterBottom: chapterBottoms.length ? Math.max(...chapterBottoms) : -1,
      }
    })
    await page.screenshot({ path: `${OUT}/jump-1440x900-film.png` })
    record(
      'Anchor jump #v2-film lands flush under 67px header & fits 900px viewport',
      Math.abs(filmJump.top - 67) <= 4 && filmJump.bottom <= 900 && filmJump.maxChapterBottom <= 900,
      JSON.stringify(filmJump),
    )

    await page.locator('header button', { hasText: 'Ask about a unit' }).click()
    await waitScrollSettle()
    const formJump = await page.evaluate(() => {
      const r = document.getElementById('v2-feedback-form')?.getBoundingClientRect()
      return { top: r ? Math.round(r.top) : -1, bottom: r ? Math.round(r.bottom) : -1 }
    })
    await page.screenshot({ path: `${OUT}/jump-1440x900-feedback.png` })
    record(
      'Anchor jump #v2-feedback-form lands flush under 67px header',
      Math.abs(formJump.top - 67) <= 4,
      JSON.stringify(formJump),
    )

    await page.locator('header a[href="#v2-top"]').click()
    await waitScrollSettle()
    const topJump = await page.evaluate(() => ({
      scrollY: Math.round(window.scrollY),
      top: Math.round(document.getElementById('v2-top')?.getBoundingClientRect().top ?? -1),
    }))
    record(
      'Anchor jump #v2-top returns flush to scrollY=0',
      topJump.scrollY <= 2 && Math.abs(topJump.top - 67) <= 4,
      JSON.stringify(topJump),
    )

    // Ownership Climax (#v2-own) accent consistency: blue marine (#93c5fd) for structural eyebrow/specs/indices, mint-teal strictly for Good fit
    const ownAccents = await page.evaluate(() => {
      const own = document.getElementById('v2-own')
      if (!own) return null
      const findColor = (rx) => {
        const el = [...own.querySelectorAll('p, span')].find((n) => rx.test(n.textContent?.trim() || ''))
        return el ? getComputedStyle(el).color : ''
      }
      return {
        eyebrow: findColor(/^07 · Ownership$/i),
        specs: findColor(/Approx\. 318/),
        idx01: findColor(/^01$/),
        goodFit: findColor(/^Good fit$/i),
      }
    })
    record(
      'Ownership Climax accents consistent (blue #93c5fd structural, mint-teal semantic Good fit)',
      ownAccents?.eyebrow === 'rgb(147, 197, 253)' &&
        ownAccents?.specs === 'rgb(147, 197, 253)' &&
        ownAccents?.idx01 === 'rgb(147, 197, 253)' &&
        ownAccents?.goodFit === 'rgb(125, 226, 216)',
      JSON.stringify(ownAccents),
    )

    // Header has no "Original site" link; section eyebrows run 01..09 sequentially; contact CTAs unified
    const detailsAudit = await page.evaluate(() => {
      const headerText = document.querySelector('header')?.innerText || ''
      const eyebrows = [...document.querySelectorAll('main section p')]
        .filter((p) => p.offsetParent !== null && getComputedStyle(p).textTransform === 'uppercase')
        .map((p) => p.textContent?.trim() || '')
        .filter((t) => /^0\d · /.test(t))
      const nums = eyebrows.map((t) => t.slice(0, 2))
      const headerCta = [...document.querySelectorAll('header button')].find((b) => /Ask about a unit/i.test(b.textContent || ''))?.textContent?.trim() || ''
      const heroCta = [...document.querySelectorAll('#v2-top button')].find((b) => /Ask about a unit/i.test(b.textContent || ''))?.textContent?.trim() || ''
      const ownCta = [...document.querySelectorAll('#v2-own button')].find((b) => /Ask about a unit/i.test(b.textContent || ''))?.textContent?.trim() || ''
      const submitCta = document.querySelector('#v2-feedback-form button[type="submit"]')?.textContent?.trim() || ''
      return {
        headerHasOriginal: /Original site/i.test(headerText),
        nums,
        headerCta,
        heroCta,
        ownCta,
        submitCta,
      }
    })
    record(
      'Header omits Original site, eyebrows 01..09 sequential, contact CTAs unified',
      !detailsAudit.headerHasOriginal &&
        detailsAudit.nums.join(',') === '01,02,03,04,05,06,07,08,09' &&
        detailsAudit.headerCta === 'Ask about a unit' &&
        detailsAudit.heroCta === 'Ask about a unit' &&
        detailsAudit.ownCta === 'Ask about a unit' &&
        detailsAudit.submitCta === 'Ask about a unit',
      JSON.stringify(detailsAudit),
    )

    // Risk Lab defaults to Shower spike (showing basic-switch contrast) while Hero opens calm on Bedroom (38/100 Safe); clicking a preset syncs Hero + App
    const initialLab = await page.evaluate(() => ({
      heroText: document.getElementById('v2-top')?.innerText || '',
      simText: document.getElementById('v2-simulator')?.innerText || '',
      appText: document.getElementById('v2-app')?.innerText || '',
    }))
    record(
      'Risk Lab opens on Shower spike (basic switch ON vs Monitoring) while Hero stays calm Bedroom (38/100 Safe)',
      /38 \/ 100 · Safe/.test(initialLab.heroText) &&
        /Switches on immediately/.test(initialLab.simText) &&
        /Monitoring/.test(initialLab.simText) &&
        /82% RH/.test(initialLab.appText),
      'Hero=38/100 Safe, Lab=Shower spike, App=82% RH',
    )
    await page.locator('#v2-simulator button', { hasText: 'Closet' }).click()
    await page.waitForTimeout(250)
    const syncCheck = await page.evaluate(() => ({
      heroText: document.getElementById('v2-top')?.innerText || '',
      appText: document.getElementById('v2-app')?.innerText || '',
    }))
    record('Risk Lab interaction syncs Hero + App live', /Act/.test(syncCheck.heroText) && /79% RH/.test(syncCheck.appText), 'synced Act & 79% RH')

    // App Showcase tabs including Duty Cycle (not Power Saved)
    await page.locator('#v2-app-tab-analytics').click()
    await page.waitForTimeout(200)
    await page.locator('#v2-app button', { hasText: 'Duty Cycle' }).click()
    await page.waitForTimeout(200)
    const dutyVisible = /Standby duty cycle/i.test(await page.locator('#v2-app').innerText())
    record('App Showcase Analytics Duty Cycle tab', dutyVisible, String(dutyVisible))

    // Room Fit Check -> Feedback prefill
    await page.locator('#v2-fit-check button', { hasText: 'Open-plan' }).click()
    await page.locator('#v2-fit-check button', { hasText: 'Yes' }).click()
    await page.waitForTimeout(200)
    const dualVerdict = /Remediate existing visible mold first/i.test(await page.locator('#v2-fit-check').innerText())
    await page.locator('#v2-fit-check button', { hasText: /Send this room profile/i }).click()
    await page.waitForTimeout(300)
    const prefilled = await page.locator('#v2-about').inputValue()
    record('Room Fit dual verdict + honest Open-plan prefill', dualVerdict && /Open-plan space/.test(prefilled) && !/Open-plan \(small enclosed\)/.test(prefilled), prefilled.slice(0, 70))

    // FAQ search filter + empty state + reset
    await page.locator('#v2-faq-search').fill('Wi-Fi')
    await page.waitForTimeout(150)
    const wifiCount = await page.locator('#v2-faq h3 button').count()
    await page.locator('#v2-faq-search').fill('xyznonexistent')
    await page.waitForTimeout(150)
    const zeroState = await page.locator('#v2-faq button', { hasText: 'Reset filter' }).count()
    await page.locator('#v2-faq button', { hasText: 'Reset filter' }).click()
    await page.waitForTimeout(150)
    const restoredCount = await page.locator('#v2-faq h3 button').count()
    record('FAQ search filters, empty state, and resets', wifiCount === 1 && zeroState === 1 && restoredCount === 10, `wifi=${wifiCount} zero=${zeroState} restored=${restoredCount}`)

    // Feedback form validation + intercepted Google Forms POST
    await page.locator('#v2-about').fill('')
    await page.locator('#v2-feedback-form button[type="submit"]').click()
    await page.waitForTimeout(200)
    const errSummaryVisible = await page.locator('#v2-form-error-summary').isVisible()
    await page.locator('#v2-name').fill('QA Reviewer')
    await page.locator('#v2-email').fill('qa@example.com')
    await page.locator('#v2-about').fill('Testing small bathroom room fit.')
    await page.locator('#v2-feedback-form button[type="submit"]').click()
    await page.waitForTimeout(400)
    const sentText = await page.locator('#v2-feedback-form').innerText()
    const payloadOk = postedBody.includes('entry.273512640=QA+Reviewer') && postedBody.includes('emailAddress=qa%40example.com') && postedBody.includes('entry.1184808363=')
    const truthfulSent = /Sent by your browser to Google Forms/i.test(sentText) && /cannot confirm/i.test(sentText)
    record('Form validation + Google Forms payload + truthful status', errSummaryVisible && payloadOk && truthfulSent, `errSum=${errSummaryVisible} payload=${payloadOk} truthful=${truthfulSent}`)

    // Team keyboard ArrowRight switches bio panel
    await page.locator('#v2-team button[role="tab"]').first().focus()
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(150)
    const activeTeamText = await page.locator('#v2-team [role="tabpanel"]:not([hidden])').innerText()
    record('Team ArrowRight keyboard navigation', /Jeremy V\. Cabuntas/.test(activeTeamText), activeTeamText.slice(0, 45))

    await ctx.close()
  }

  // 4. Reduced motion & @media print check: all sections visible (opacity: 1) without stuck invisible blocks
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    await page.goto(BASE + '/', { waitUntil: 'load' })
    await page.evaluate(async () => {
      for (let y = 0; y <= document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y)
        await new Promise((r) => setTimeout(r, 30))
      }
    })
    await page.waitForTimeout(300)
    const stuckHidden = await page.evaluate(() => {
      return [...document.querySelectorAll('main section, main section > div > div')].filter((el) => {
        const cs = getComputedStyle(el)
        return cs.display !== 'none' && parseFloat(cs.opacity) < 0.99
      }).length
    })
    record('Reduced motion: zero stuck invisible sections', stuckHidden === 0, `stuck=${stuckHidden}`)
    await ctx.close()

    // Print media without scrolling first (every below-fold whileInView block must print at opacity 1)
    const ctxPrint = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const pagePrint = await ctxPrint.newPage()
    await pagePrint.goto(BASE + '/', { waitUntil: 'load' })
    await pagePrint.waitForTimeout(300)
    await pagePrint.emulateMedia({ media: 'print' })
    await pagePrint.waitForTimeout(150)
    const printHidden = await pagePrint.evaluate(() => {
      return [...document.querySelectorAll('main section *')].filter((el) => {
        const cs = getComputedStyle(el)
        return cs.display !== 'none' && parseFloat(cs.opacity) < 0.99 && el.getBoundingClientRect().height > 40
      }).length
    })
    record('@media print: zero invisible sections without scrolling', printHidden === 0, `printHidden=${printHidden}`)
    await ctxPrint.close()
  }

  // 5. Round 3 regression gates: mobile drawer out-of-flow jumps, cold-load URL hash deep links,
  //    1280x720 HardwareExplorer chapter click vs IO lock, Dark-mode #v2-own colors, 1024x768 footer row.
  {
    const waitSettle = (page) =>
      page.evaluate(
        () =>
          new Promise((resolve) => {
            let stable = 0
            let lastY = window.scrollY
            const start = Date.now()
            const poll = () => {
              const y = window.scrollY
              if (Math.abs(y - lastY) <= 0.5) stable++
              else stable = 0
              lastY = y
              if ((Date.now() - start >= 400 && stable >= 5) || Date.now() - start >= 8000) {
                resolve(undefined)
                return
              }
              window.setTimeout(poll, 100)
            }
            window.setTimeout(poll, 150)
          }),
      )

    // 5a. Mobile drawer anchor jumps (390x844): drawer stays out-of-flow (header <= 69px) & targets land flush at 67px
    for (const target of [
      { label: 'Film', id: 'v2-film', isBtn: false },
      { label: 'Hardware', id: 'v2-hardware', isBtn: false },
      { label: 'Ask about a unit', id: 'v2-feedback-form', isBtn: true },
    ]) {
      const ctxMob = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const pMob = await ctxMob.newPage()
      await pMob.goto(BASE + '/', { waitUntil: 'load' })
      await pMob.waitForSelector('#v2-top')
      await pMob.waitForTimeout(250)
      await pMob.locator('header button[aria-controls="v2-mobile-nav"]').click()
      await pMob.waitForTimeout(220)
      const hdrOpenH = await pMob.evaluate(() => Math.round(document.querySelector('header')?.getBoundingClientRect().height ?? 0))
      if (target.id === 'v2-film') {
        await pMob.screenshot({ path: `${OUT}/drawer-390x844-light.png` })
      }
      if (target.isBtn) {
        await pMob.locator('#v2-mobile-nav button', { hasText: target.label }).click()
      } else {
        await pMob.locator('#v2-mobile-nav a', { hasText: target.label }).click()
      }
      await waitSettle(pMob)
      const res = await pMob.evaluate((id) => ({
        top: Math.round(document.getElementById(id)?.getBoundingClientRect().top ?? -999),
        hdrH: Math.round(document.querySelector('header')?.getBoundingClientRect().height ?? 0),
        menuOpen: Boolean(document.getElementById('v2-mobile-nav')),
      }), target.id)
      record(
        `Mobile drawer jump #${target.id} lands flush without overshoot`,
        hdrOpenH <= 69 && !res.menuOpen && Math.abs(res.top - 67) <= 4,
        JSON.stringify({ hdrOpenH, ...res }),
      )
      await ctxMob.close()
    }

    // 5b. Cold-load URL hash deep links (/#v2-film, /#v2-feedback-form, /v2#v2-hardware, /#v2-fit-check)
    for (const hashCase of [
      { url: '/#v2-film', id: 'v2-film', expectedNav: 'Film' },
      { url: '/#v2-feedback-form', id: 'v2-feedback-form', expectedNav: '' },
      { url: '/v2#v2-hardware', id: 'v2-hardware', expectedNav: 'Hardware' },
      { url: '/#v2-fit-check', id: 'v2-fit-check', expectedNav: '' },
    ]) {
      const ctxHash = await browser.newContext({ viewport: { width: 1440, height: 900 } })
      const pHash = await ctxHash.newPage()
      await pHash.goto(BASE + hashCase.url, { waitUntil: 'load' })
      await pHash.waitForSelector(`#${hashCase.id}`)
      await pHash.evaluate(() => document.fonts.ready)
      await pHash.waitForTimeout(450)
      const res = await pHash.evaluate((id) => ({
        scrollY: Math.round(window.scrollY),
        top: Math.round(document.getElementById(id)?.getBoundingClientRect().top ?? -999),
        activeNav: document.querySelector('header nav a[aria-current="location"]')?.textContent?.trim() || '',
      }), hashCase.id)
      record(
        `Cold-load hash ${hashCase.url} lands flush under 67px header`,
        res.scrollY > 0 && Math.abs(res.top - 67) <= 4 && (hashCase.expectedNav === '' || res.activeNav === hashCase.expectedNav),
        JSON.stringify(res),
      )
      await ctxHash.close()
    }

    // 5c. Desktop HardwareExplorer chapter click vs IO stability at 1280x720 + progress dot #5 zero bounce
    {
      const ctxHw = await browser.newContext({ viewport: { width: 1280, height: 720 } })
      const pHw = await ctxHw.newPage()
      await pHw.goto(BASE + '/', { waitUntil: 'load' })
      await pHw.waitForSelector('#v2-hardware')
      await pHw.locator('header nav a', { hasText: 'Hardware' }).click()
      await waitSettle(pHw)
      await pHw.locator('#v2-hardware h3 button', { hasText: 'Turns readings into a decision' }).click()
      await pHw.waitForTimeout(250)
      const afterClick = await pHw.evaluate(() => document.querySelector('#v2-hardware')?.innerText.match(/Layer 0\d \/ 05/)?.[0] || '')
      await pHw.mouse.wheel(0, 30)
      await pHw.waitForTimeout(300)
      const afterWheel = await pHw.evaluate(() => document.querySelector('#v2-hardware')?.innerText.match(/Layer 0\d \/ 05/)?.[0] || '')
      await pHw.locator('#v2-hardware button[aria-label^="Jump to layer 05"]').click()
      const dotSamples = []
      for (let i = 0; i < 8; i++) {
        await pHw.waitForTimeout(80)
        dotSamples.push(await pHw.evaluate(() => document.querySelector('#v2-hardware')?.innerText.match(/Layer 0\d \/ 05/)?.[0] || ''))
      }
      const noBounce = dotSamples.every((s) => s === 'Layer 05 / 05')
      record(
        'HardwareExplorer 1280x720 chapter click & progress dot resist IO override',
        afterClick === 'Layer 03 / 05' && afterWheel === 'Layer 03 / 05' && noBounce,
        JSON.stringify({ afterClick, afterWheel, dotSamples }),
      )
      await ctxHw.close()
    }

    // 5d. Dark-mode Ownership Climax (#v2-own) computed colors + 1024x768 desktop single-row footer
    {
      const ctxDk = await browser.newContext({ viewport: { width: 1024, height: 768 } })
      await ctxDk.addInitScript(() => localStorage.setItem('mg-v2-theme', 'dark'))
      const pDk = await ctxDk.newPage()
      await pDk.goto(BASE + '/', { waitUntil: 'load' })
      await pDk.waitForSelector('#v2-own')
      await pDk.evaluate(() => document.fonts.ready)
      await pDk.waitForTimeout(300)
      const dkRes = await pDk.evaluate(() => {
        const own = document.getElementById('v2-own')
        const findColor = (rx) => {
          const el = own ? [...own.querySelectorAll('p, span')].find((n) => rx.test(n.textContent?.trim() || '')) : null
          return el ? getComputedStyle(el).color : ''
        }
        const footLinks = [...document.querySelectorAll('footer nav a')].map((a) => ({
          t: a.textContent?.trim() || '',
          top: Math.round(a.getBoundingClientRect().top),
          w: Math.round(a.getBoundingClientRect().width),
        }))
        return {
          overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          bg: own ? getComputedStyle(own).backgroundColor : '',
          eyebrow: findColor(/^07 · Ownership$/i),
          specs: findColor(/Approx\. 318/),
          idx01: findColor(/^01$/),
          goodFit: findColor(/^Good fit$/i),
          footCount: footLinks.length,
          footSpread: footLinks.length ? Math.max(...footLinks.map((x) => x.top)) - Math.min(...footLinks.map((x) => x.top)) : -1,
          minFootW: footLinks.length ? Math.min(...footLinks.map((x) => x.w)) : 0,
        }
      })
      record(
        'Dark-mode Ownership Climax accents consistent',
        dkRes.bg === 'rgb(5, 14, 28)' &&
          dkRes.eyebrow === 'rgb(147, 197, 253)' &&
          dkRes.specs === 'rgb(147, 197, 253)' &&
          dkRes.idx01 === 'rgb(147, 197, 253)' &&
          dkRes.goodFit === 'rgb(94, 234, 212)',
        JSON.stringify({ bg: dkRes.bg, eyebrow: dkRes.eyebrow, specs: dkRes.specs, idx01: dkRes.idx01, goodFit: dkRes.goodFit }),
      )
      record(
        '1024x768 footer single-row nav with >=44px links & zero overflow',
        dkRes.overflowX <= 1 && dkRes.footCount === 6 && dkRes.footSpread <= 2 && dkRes.minFootW >= 44,
        JSON.stringify({ overflowX: dkRes.overflowX, footCount: dkRes.footCount, footSpread: dkRes.footSpread, minFootW: dkRes.minFootW }),
      )
      await ctxDk.close()
    }
  }

  writeFileSync(`${OUT}/after-metrics.json`, JSON.stringify({ metricsReport, checks, issues }, null, 2))
  console.log(`\nV2 QA SUMMARY: ${checks.filter((c) => c.ok).length}/${checks.length} passed, ${issues.length} issues`)
  if (issues.length) {
    console.log('ISSUES:\n - ' + issues.join('\n - '))
  }
} finally {
  await browser.close()
  if (ownedSrv) {
    try { process.kill(-ownedSrv.pid, 'SIGTERM') } catch {}
  }
}

process.exit(issues.length ? 1 : 0)
