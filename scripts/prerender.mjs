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
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const DIST = resolve('dist')
const HOST = 'https://moldguard-web.vercel.app'

const ROUTES = {
  '': {
    title: 'MoldGuard - less guessing, more control over damp rooms',
    description:
      'One device for one small enclosed room: it watches humidity, temperature and sustained damp conditions, then runs its built-in dehumidifier. One-time price ₱9,994, no subscription. Tell us what you think.',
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
  '__404__': {
    title: 'Page not found - MoldGuard',
    description: 'That page does not exist. Head back to the MoldGuard home page.',
  },
}

const src = readFileSync(resolve(DIST, 'index.html'), 'utf8')
const faqSchema = readFileSync(resolve(DIST, 'faq.json'), 'utf8').trim().replace(/</g, '\\u003c')
const FAQ_SCHEMA_SLOT = '<script type="application/ld+json" id="faq-schema"></script>'
const FAQ_ROUTES = new Set([''])

if (!src.includes(FAQ_SCHEMA_SLOT)) throw new Error('prerender: FAQ schema slot missing in index.html')
for (const [route, meta] of Object.entries(ROUTES)) {
  const notFound = route === '__404__'
  const url = `${HOST}/${route}`
  const faqMarkup = FAQ_ROUTES.has(route) ? `<script type="application/ld+json" id="faq-schema">${faqSchema}</script>` : ''
  let html = src.replace(FAQ_SCHEMA_SLOT, faqMarkup)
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
  console.log(`prerendered ${route === '__404__' ? '404' : route || '/'} -> ${out.replace(DIST + '/', '')}`)
}
