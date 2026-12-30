const { chromium } = require('playwright')
const fs = require('fs')
const { spawn } = require('child_process')

/**
 * axe-core over every route (including V2 / and /v2 in BOTH Light and Dark themes,
 * plus legacy /original, /features, /how-it-works, /contact, /download).
 * Pass a base URL or omit it to test the local dist/ build via an ephemeral preview server.
 */
const ARG_BASE = process.argv[2] ? process.argv[2].replace(/\/$/, '') : ''
const AXE = require.resolve('axe-core/axe.min.js')
const { findChromium } = require('./find-chromium.cjs')

const ROUTE_SPECS = [
  { route: '/', theme: 'light' },
  { route: '/', theme: 'dark' },
  { route: '/v2', theme: 'light' },
  { route: '/v2', theme: 'dark' },
  { route: '/original', theme: null },
  { route: '/features', theme: null },
  { route: '/how-it-works', theme: null },
  { route: '/contact', theme: null },
  { route: '/download', theme: null },
]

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

async function resolveServer() {
  if (ARG_BASE) return { base: ARG_BASE, stop: () => {} }
  const port = 4177
  const base = `http://127.0.0.1:${port}`
  const srv = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    stdio: 'ignore',
    detached: true,
  })
  const ok = await waitForUrl(base + '/')
  if (!ok) {
    try { process.kill(-srv.pid, 'SIGTERM') } catch {}
    throw new Error('Could not start local vite preview server on port ' + port)
  }
  return {
    base,
    stop: () => {
      try { process.kill(-srv.pid, 'SIGTERM') } catch {}
    },
  }
}

;(async () => {
  fs.mkdirSync('.qa', { recursive: true })
  const server = await resolveServer()
  let total = 0
  const report = {}
  try {
    const b = await chromium.launch({
      executablePath: findChromium(),
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    })

    for (const spec of ROUTE_SPECS) {
      for (const vp of [
        { w: 390, h: 844, name: 'mobile' },
        { w: 1440, h: 900, name: 'desktop' },
      ]) {
        const ctx = await b.newContext({
          viewport: { width: vp.w, height: vp.h },
          isMobile: vp.w < 500,
          hasTouch: vp.w < 500,
          reducedMotion: 'reduce',
        })
        if (spec.theme) {
          await ctx.addInitScript((t) => {
            window.localStorage.setItem('mg-v2-theme', t)
          }, spec.theme)
        }
        const p = await ctx.newPage()
        await p.goto(server.base + spec.route, { waitUntil: 'load', timeout: 60000 })
        await p.evaluate(async () => {
          document.documentElement.style.scrollBehavior = 'auto'
          for (let y = 0; y < document.body.scrollHeight; y += 500) {
            window.scrollTo(0, y)
            await new Promise((res) => setTimeout(res, 25))
          }
          window.scrollTo(0, 0)
        })
        await p.evaluate(async () => {
          const wait = (ms) => new Promise((r) => setTimeout(r, ms))
          for (let i = 0; i < 40; i++) {
            const running = document.getAnimations().filter((a) => a.playState === 'running')
            if (!running.length) break
            await wait(80)
          }
        })
        await p.waitForTimeout(500)
        await p.addScriptTag({ content: fs.readFileSync(AXE, 'utf8') })
        const violations = await p.evaluate(async () => {
          const out = await window.axe.run(document, {
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
          })
          return out.violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            help: v.help,
            nodes: v.nodes.length,
            target: v.nodes[0]?.target?.join(' ').slice(0, 70) || '',
            summary: (v.nodes[0]?.failureSummary || '').split('\n')[1]?.trim().slice(0, 90) || '',
          }))
        })
        const key = `${spec.route}${spec.theme ? ` [${spec.theme}]` : ''} ${vp.name}`
        report[key] = violations
        total += violations.length
        await ctx.close()
      }
    }
    await b.close()
  } finally {
    server.stop()
  }

  for (const [k, v] of Object.entries(report)) {
    if (!v.length) {
      console.log('CLEAN  ' + k)
      continue
    }
    console.log('VIOLATIONS  ' + k)
    v.forEach((x) =>
      console.log('   [' + x.impact + '] ' + x.id + ' x' + x.nodes + '  ' + x.target + '  :: ' + x.summary),
    )
  }
  console.log(`\n${total} violation types across ${Object.keys(report).length} route/theme/viewport combinations`)
  fs.writeFileSync('.qa/axe-report.json', JSON.stringify(report, null, 1))
  process.exit(total ? 1 : 0)
})().catch((err) => {
  console.error(err)
  process.exit(1)
})
