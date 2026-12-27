/**
 * Minimal path routing. The PDF promo site is five separate pages, not one long
 * scroll, so the nav links are real routes. No router library: five static paths
 * and a popstate listener is all this needs.
 */
export const PAGES = ['home', 'original', 'features', 'how-it-works', 'contact', 'download'] as const
export type Page = (typeof PAGES)[number]
/** Not a route: a URL that matches nothing. Rendered as a real 404. */
export type Location_ = Page | 'v2' | 'not-found'

const PATHS: Record<Page, string> = {
  home: '/',
  original: '/original',
  features: '/features',
  'how-it-works': '/how-it-works',
  contact: '/contact',
  download: '/download',
}

export function pathFor(page: Page): string {
  return PATHS[page]
}

/** Path -> known route, or null. One lookup, shared by the initial read and by
 *  the delegated link handler in App, so an unknown path never becomes a route. */
export function pageFor(pathname: string): Page | null {
  const p = pathname.replace(/\/+$/, '') || '/'
  const hit = (Object.entries(PATHS) as [Page, string][]).find(([, v]) => v === p)
  return hit ? hit[0] : null
}

export function pageFromLocation(): Location_ {
  const p = window.location.pathname.replace(/\/+$/, '') || '/'
  if (p === '/v2' || p.startsWith('/v2/')) return 'v2'
  // 'not-found', NOT 'home': falling back to the home page served every mistyped
  // URL with HTTP 200 and the home content, so a broken link looked fine to both
  // the visitor and to a crawler.
  return pageFor(window.location.pathname) ?? 'not-found'
}

export function navigate(page: Page | 'v2') {
  const path = page === 'v2' ? '/v2' : pathFor(page)
  if (window.location.pathname !== path) {
    window.history.pushState({}, '', path)
    window.dispatchEvent(new Event('routechange'))
  }
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
}

/**
 * Per-route document head. Every route was serving the home title, description
 * and canonical, and four of the five pages started at h2 — invisible to search
 * engines and awkward for a screen reader, which had no page heading to announce.
 */
const HEAD: Record<Location_, { title: string; description: string }> = {
  home: {
    title: 'MoldGuard - less guessing, more control over damp rooms',
    description:
      'One device for one small enclosed room: it watches humidity, temperature and sustained damp conditions, then runs its built-in dehumidifier. One-time price ₱9,994, no subscription. Tell us what you think.',
  },
  original: {
    title: 'MoldGuard - Original site',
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
  v2: {
    title: 'MoldGuard — Redesign Preview',
    description:
      'Isolated UI/UX redesign preview for MoldGuard featuring an interactive Mold Risk Index simulator, 3D hardware explorer, room fit checker, and app preview.',
  },
  'not-found': {
    title: 'Page not found - MoldGuard',
    description: 'That page does not exist. Head back to the MoldGuard home page.',
  },
}

export function applyHead(page: Location_) {
  const meta = HEAD[page]
  document.title = meta.title
  const set = (sel: string, attr: string, value: string) => {
    const el = document.querySelector(sel)
    if (el) el.setAttribute(attr, value)
  }
  set('meta[name="description"]', 'content', meta.description)
  // No canonical for a URL that does not exist: pointing it at '/' would tell a
  // crawler the wrong page is canonical.
  const url =
    page === 'not-found'
      ? null
      : page === 'v2'
        ? `https://moldguard-web.vercel.app/v2`
        : `https://moldguard-web.vercel.app${pathFor(page)}`
  if (url) {
    set('link[rel="canonical"]', 'href', url)
    set('meta[property="og:url"]', 'content', url)
  } else {
    document.querySelector('link[rel="canonical"]')?.removeAttribute('href')
    // An unknown client-side path must not advertise the home URL as og:url.
    document.querySelector('meta[property="og:url"]')?.removeAttribute('content')
  }
  // FAQPage JSON-LD describes the home page FAQ. Toggle its type rather than
  // deleting it, so a client-side trip away from home and back keeps the schema.
  document.getElementById('faq-schema')?.setAttribute('type', page === 'home' || page === 'original' ? 'application/ld+json' : 'text/plain')
  set('meta[property="og:title"]', 'content', meta.title)
  set('meta[property="og:description"]', 'content', meta.description)
  set('meta[name="twitter:title"]', 'content', meta.title)
  set('meta[name="twitter:description"]', 'content', meta.description)

  // Prevent search engines from indexing the /v2 preview, /original archive, or 404 routes.
  let robots = document.querySelector('meta[name="robots"]')
  if (!robots) {
    robots = document.createElement('meta')
    robots.setAttribute('name', 'robots')
    document.head.appendChild(robots)
  }
  robots.setAttribute('content', page === 'v2' || page === 'original' || page === 'not-found' ? 'noindex, nofollow' : 'index, follow')
}
