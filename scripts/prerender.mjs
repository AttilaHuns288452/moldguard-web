/**
 * Static per-route HTML after build.
 *
 * Vercel rewrites every path to one index.html, and applyHead() only runs in a
 * client effect - so curl, Slack/LinkedIn unfurlers and any crawler that does not
 * execute JS saw the HOME title/canonical/og on all five routes. Verified live:
 * `curl /features | grep title` returned the home title. This copies index.html to
 * features.html, how-it-works.html, contact.html and download.html with that
 * route's own head, so the raw HTML is correct and the SPA still takes over.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const DIST = resolve('dist')
const HOST = 'https://moldguard-web.vercel.app'

const ROUTES = {
  '': {
    title: 'MoldGuard - keep one damp room under control',
    description:
      'One device for one small enclosed room: it watches humidity and temperature, then runs its built-in dehumidifier when risk stays high. ₱9,994, no subscription.',
  },
  original: {
    title: 'MoldGuard - Original site',
    description:
      'One device for one small enclosed room: it watches humidity and temperature, then runs its built-in dehumidifier when risk stays high. ₱9,994, no subscription.',
  },
  features: {
    title: 'Features - MoldGuard',
    description:
      'Mold Risk Index engine, sustained-condition tracking, automatic dehumidification, room history, alerts and control. See how MoldGuard compares with passive absorbers and commercial dehumidifiers.',
  },
  'how-it-works': {
    title: 'How it works - MoldGuard',
    description:
      'The closed loop: sense the room, score sustained conditions, run built-in dehumidification when needed, and report status to the companion app.',
  },
  contact: {
    title: 'Tell us what you think - MoldGuard',
    description:
      'Tell us what you think about MoldGuard, the device, companion app, setup or fit for your room. The one-time price is ₱9,994; there is no subscription.',
  },
  download: {
    title: 'MoldGuard app - MoldGuard',
    description:
      'The companion app for MoldGuard: live room status, Mold Risk Index history, alerts and device control. Included with the hardware.',
  },
  v2: {
    title: 'MoldGuard — Redesign Preview',
    description:
      'Isolated UI/UX redesign preview for MoldGuard featuring an interactive Mold Risk Index simulator, 3D hardware explorer, room fit checker, and app preview.',
  },
  '__404__': {
    title: 'Page not found - MoldGuard',
    description: 'That page does not exist. Head back to the MoldGuard home page.',
  },
}

const src = readFileSync(resolve(DIST, 'index.html'), 'utf8')
const faqSchema = readFileSync(resolve(DIST, 'faq.json'), 'utf8').trim().replace(/</g, '\\u003c')
const FAQ_SCHEMA_SLOT = '<script type="application/ld+json" id="faq-schema"></script>'
const FAQ_ROUTES = new Set(['', 'original'])
const HERO_PRELOAD = '    <link rel="preload" as="image" href="/pod-hero.webp" fetchpriority="high" />\n'
const V2_HERO_PRELOAD = '    <link rel="preload" as="image" href="/v2-hero-poster.webp" fetchpriority="high" />\n'

if (!src.includes(FAQ_SCHEMA_SLOT)) throw new Error('prerender: FAQ schema slot missing in index.html')
// The template's own meta tags must already say what the home route swaps in,
// or a dev preview (which never runs this script) ships stale copy.
const templateDescription = src.match(/<meta name="description" content="([^"]*)"/)?.[1]
if (templateDescription !== ROUTES[''].description) {
  throw new Error('prerender: index.html meta description drifted from the home route description')
}
for (const [route, meta] of Object.entries(ROUTES)) {
  const notFound = route === '__404__'
  const url = `${HOST}/${route}`
  const faqMarkup = FAQ_ROUTES.has(route) ? `<script type="application/ld+json" id="faq-schema">${faqSchema}</script>` : ''
  let html = src.replace(FAQ_SCHEMA_SLOT, faqMarkup)
  // Root (/) and /v2 preload the matched CAD poster; /original preloads the original landing photo.
  if (!html.includes(V2_HERO_PRELOAD)) throw new Error('prerender: v2 hero poster preload missing in index.html')
  if (route === 'original') {
    html = html.replace(V2_HERO_PRELOAD, HERO_PRELOAD)
    // /original is the archived first design, so its unfurl keeps the first share card.
    html = html
      .replace(/<meta property="og:image" content="[^"]*"/, '<meta property="og:image" content="https://moldguard-web.vercel.app/og-v1.png"')
      .replace(/<meta name="twitter:image" content="[^"]*"/, '<meta name="twitter:image" content="https://moldguard-web.vercel.app/og-v1.png"')
  } else if (route !== '' && route !== 'v2') {
    html = html.replace(V2_HERO_PRELOAD, '')
  }
  if (notFound) {
    html = html
      .replace(/<link rel="canonical" href="[^"]*"\s*\/>\n?/, '')
      .replace(/<meta property="og:url" content="[^"]*"\s*\/>\s*/, '')
  }
  // each replacement targets the exact tag index.html ships, so a template
  // change fails loudly here instead of silently emitting the wrong head
  const swaps = [
    [/<title>[^<]*<\/title>/, `<title>${meta.title}</title>`],
    [/<meta name="description" content="[^"]*"/, `<meta name="description" content="${meta.description}"`],
    ...(!notFound ? [[/<link rel="canonical" href="[^"]*"/, `<link rel="canonical" href="${url}"`]] : []),
    [/<meta property="og:title" content="[^"]*"/, `<meta property="og:title" content="${meta.title}"`],
    [/<meta property="og:description" content="[^"]*"/, `<meta property="og:description" content="${meta.description}"`],
    ...(!notFound ? [[/<meta property="og:url" content="[^"]*"/, `<meta property="og:url" content="${url}"`]] : []),
    [/<meta name="twitter:title" content="[^"]*"/, `<meta name="twitter:title" content="${meta.title}"`],
    [/<meta name="twitter:description" content="[^"]*"/, `<meta name="twitter:description" content="${meta.description}"`],
  ]
  for (const [re, rep] of swaps) {
    if (!re.test(html)) throw new Error(`prerender: ${re} did not match in index.html`)
    html = html.replace(re, rep)
  }
  const out = resolve(DIST, route === '' ? 'index.html' : route === '__404__' ? '404.html' : `${route}.html`)
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, html)
  if (route === 'v2') {
    const nested = resolve(DIST, 'v2/index.html')
    mkdirSync(dirname(nested), { recursive: true })
    writeFileSync(nested, html)
    console.log('prerendered v2/ -> v2/index.html')
  }
  console.log(`prerendered ${route === '__404__' ? '404' : route || '/'} -> ${out.replace(DIST + '/', '')}`)
}

// Preload checks across all 9 generated HTML files.
for (const file of ['index.html', 'original.html', 'features.html', 'how-it-works.html', 'contact.html', 'download.html', 'v2.html', 'v2/index.html', '404.html']) {
  const html = readFileSync(resolve(DIST, file), 'utf8')
  const has = html.includes('rel="preload" as="image" href="/pod-hero.webp"')
  if (has !== (file === 'original.html')) throw new Error(`prerender: hero preload presence wrong in ${file}`)
  const hasV2 = html.includes('rel="preload" as="image" href="/v2-hero-poster.webp"')
  const expectV2 = file === 'index.html' || file === 'v2.html' || file === 'v2/index.html'
  if (hasV2 !== expectV2) throw new Error(`prerender: v2 hero poster preload presence wrong in ${file}`)
  const ogCard = file === 'original.html' ? 'og-v1.png' : 'og.png'
  if (!html.includes(`<meta property="og:image" content="https://moldguard-web.vercel.app/${ogCard}"`)) {
    throw new Error(`prerender: og:image should be ${ogCard} in ${file}`)
  }
}

// Two build-output canaries for the exact regressions seen in round 6:
// 1. Tailwind's automatic source scan used to read QA-LOG.md and compile doc
//    words into CSS (`.snap-mandatory{`). If that class is ever used bare in
//    src/, update this assertion instead of bypassing it.
// 2. Scoped scanning once let Tailwind tree-shake --color-surface / --shadow-e*,
//    which plain CSS consumes via var(); @theme static keeps them.
{
  const assets = resolve(DIST, 'assets')
  const cssFile = readdirSync(assets).find((f) => /^index-.*\.css$/.test(f))
  if (!cssFile) throw new Error('prerender: built CSS not found')
  const css = readFileSync(resolve(assets, cssFile), 'utf8')
  if (css.includes('.snap-mandatory{')) throw new Error('prerender: doc-leaked .snap-mandatory rule in built CSS (tailwind source scan too broad)')
  for (const token of ['--color-surface:', '--shadow-e1:', '--shadow-e2:', '--shadow-e3:']) {
    if (!css.includes(token)) throw new Error(`prerender: ${token} missing from built CSS (theme tokens tree-shaken)`)
  }
  if (!css.includes('motion-reduce\\:snap-mandatory{')) throw new Error('prerender: motion-reduce snap utility missing from built CSS')
}
