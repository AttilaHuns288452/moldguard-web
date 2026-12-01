/**
 * Per-section evidence capture: every section of the live site at desktop + mobile.
 *   node scripts/shot_sections.mjs [url] [outdir]
 * Reuses the reveal-walk from shots.mjs so below-fold .reveal blocks are not
 * screenshotted at opacity 0.
 */
import { chromium } from 'playwright'
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'

const URL_ = (process.argv[2] || 'https://moldguard-web.vercel.app').replace(/\/$/, '')
const OUT = process.argv[3] || `${process.env.HOME}/Downloads/moldguard-screenshots`
mkdirSync(OUT, { recursive: true })

const require_ = createRequire(import.meta.url)
const { findChromium } = require_('./find-chromium.cjs')

const ROUTES = ['/', '/features', '/how-it-works', '/contact', '/download']
const VIEWPORTS = [
  { name: 'desktop', w: 1440, h: 900, dpr: 1 },
  { name: 'mobile', w: 390, h: 844, dpr: 2 },
]

const walk = () => {
  document.documentElement.style.scrollBehavior = 'auto'
  return (async () => {
    for (let pass = 0; pass < 3; pass++) {
      const step = innerHeight * 0.6
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo({ top: y, behavior: 'instant' })
        await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 90)))
      }
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })
      await new Promise((r) => setTimeout(r, 600))
      if (window.scrollY + innerHeight >= document.body.scrollHeight - 4) break
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
    await new Promise((r) => setTimeout(r, 500))
    const hidden = [...document.querySelectorAll('.reveal')].filter((e) => getComputedStyle(e).opacity !== '1').length
    return hidden
  })()
}

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})

let n = 0
for (const vp of VIEWPORTS) {
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: vp.dpr })
  const page = await ctx.newPage()
  let seq = 0
  for (const route of ROUTES) {
    await page.goto(URL_ + (route === '/' ? '/?cb=' : route + '?cb=') + Date.now(), { waitUntil: 'load', timeout: 60000 })
    const hidden = await page.evaluate(walk)
    if (hidden) console.warn(`  ! ${vp.name} ${route}: ${hidden} reveals still hidden`)
    await page.waitForTimeout(2500) // 3D stage idle

    const slug = route === '/' ? 'home' : route.slice(1).replace(/\//g, '-')
    await page.screenshot({ path: `${OUT}/${vp.name}-${String(++seq).padStart(2, '0')}-${slug}-fullpage.png`, fullPage: true })
    n++

    if (route === '/') {
      const parts = ['header', ...['top', 'problem', 'meet', 'features', 'ownership', 'placement', 'faq', 'closing-cta'].map((id) => `section#${id}`), 'footer']
      // element.screenshot scrolls the section under the sticky nav, so the nav
      // paints over the top of every tall capture. Hide it, show it only for its own shot.
      const hideHeader = (hide) => page.evaluate((h) => {
        const el = document.querySelector('header')
        if (el) el.style.visibility = h ? 'hidden' : ''
      }, hide)
      for (const sel of parts) {
        const el = page.locator(sel).first()
        if (!(await el.count())) continue
        await hideHeader(sel !== 'header')
        await el.scrollIntoViewIfNeeded()
        await page.waitForTimeout(400)
        const label = sel.startsWith('section#') ? sel.slice(8) : sel
        await el.screenshot({ path: `${OUT}/${vp.name}-${String(++seq).padStart(2, '0')}-${label}.png` })
        n++
      }
      await hideHeader(false)
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    }
  }
  await ctx.close()
}

await browser.close()
console.log(`\n${n} screenshots -> ${OUT}`)
