/**
 * Customer-facing copy for the feedback site.
 *
 * ONE business model: a one-time hardware sale. No subscriptions, no premium
 * tiers, no development fees on customer surfaces. The selling price
 * (₱9,994) comes from the feasibility study (Section 3.4) and the
 * cost-benefit analysis. Availability, delivery, warranty and service terms
 * are confirmed in writing before purchase, never on this site. Nothing here is a
 * checkout: every funnel path ends at /contact.
 *
 * Dashboard/app numbers are sample data and are labelled as such on screen
 * (hero, Meet, data-flow figure). MoldGuard monitors environmental conditions;
 * it is not a mold diagnostic and does not guarantee prevention.
 *
 * p1 — hero, problem, product story, features, ownership, placement, FAQ, closing
 * p2 — capabilities, comparison, parts, and product outcomes
 * p3 — closed loop, four stages, setup, FAQ, closing
 * p4 — contact, feedback steps, team
 * p5 — app download
 */

export const CONTACT = {
  email: 'moldguard.dev.team@gmail.com',
  phone: '0992 543 0608',
  // The displayed number is the local PH form: 0992 543 0608 -> +63 992 543 0608.
  phoneHref: '+639925430608',
  year: 2026,
  disclaimer: 'Monitoring device · not a mold diagnostic or substitute for professional inspection',
}

/** Severity ink for Risk Index instruments. Same three AA-checked values as
 *  figma.css (--safe / --warn / --crit), so a Safe/Watch/Act reading is one
 *  colour everywhere it appears. */
export type Band = 'Safe' | 'Watch' | 'Act'
export const BAND_INK: Record<Band, string> = {
  Safe: '#177069',
  Watch: '#9c6200',
  Act: '#bf2d2a',
}

/** The site's canonical illustrative reading (DIRECTION.md: 38/100, Safe).
 *  One record feeds the hero readout, the app frames, the ANALYZE dial and its
 *  caption, so the number, band, room and inputs cannot drift apart. */
export const SAMPLE = {
  room: 'Bedroom', index: 38, band: 'Safe' as Band,
  rh: 55, temp: 28, hours: 2, dew: 4.1,
}

/** The one offer, stated the same way everywhere on the site. */
export const OFFER = {
  price: '₱9,994',
  priceLabel: 'One-time price',
  // The buyer's first qualifying question, answered beside the price.
  specs: ['One small enclosed room', 'Approx. 318 × 255 × 159 mm', '1-litre removable tank'],
  priceNote: 'One payment. The device and its companion app are yours; nothing renews.',
  source: 'Priced from the feasibility study, Section 3.4',
  cta: { label: 'Tell us what you think', href: '/contact' },
  terms:
    'One-time purchase, no subscription. The price is fixed at ₱9,994; no payment is taken on this site.',
  // Reassurance at the decision point: what happens after the click.
  reassurance: 'The price is fixed at ₱9,994. Share feedback, questions or concerns through the form.',
}

export const HERO = {
  cat: '',
  titleLines: ['Keep one damp room', 'under control.'],
  // The problem only. The mechanism is stated once below, by the comparison line
  // and the three bullets; repeating it here made the hero say the same thing
  // three times in one viewport.
  lede: 'Nothing is watching the room between the times you check it. MoldGuard keeps watching, then dries the room when its risk pattern stays high.',
  // the hero shows the unit open; one line so the visitor knows what they are
  // looking at rather than reading it as a broken front door
  stageNote: 'Sensors, stack, fan, tank',
  // Under the CTAs, beside the price: what the buyer gets, in their terms.
  bullets: [
    { title: 'One number for the room', body: 'A risk score from humidity, temperature and how long damp conditions last.' },
    { title: 'It runs the dehumidifier', body: 'Starts when the risk pattern stays high, stops once conditions settle.' },
    { title: 'Status from your phone', body: 'Alerts and manual control in the companion app while the device is online.' },
  ],
  primary: OFFER.cta,
  secondary: { label: 'See how it works', href: '/how-it-works' },
  // One comparison a buyer makes immediately, answered before the FAQ.
  compare: 'A basic dehumidifier dries when you switch it on. MoldGuard watches the room and decides when to dry.',
}

// The demo readout used by DataFlow. It is NOT the hero card (that is explicit
// markup), but it is live, so its values must obey the site's one risk vocabulary:
// Safe / Watch / Act. It previously carried three rooms and "Elevated" — the same
// contradiction that was removed from the hero, still shipping in this component.
export const APP_MOCK = {
  risk: SAMPLE.index,
  cap: 'Conditions steady',
  room: { name: SAMPLE.room, state: SAMPLE.band },
  device: { name: 'Dehumidifier', state: 'Standby' },
}

export const PROBLEM = {
  title: "Damp rooms don't announce the problem early.",
  lede: 'Condensation on the windows. A cupboard that smells musty. A dehumidifier switched on by hand and forgotten. By the time you see mold, the room has already been damp for a while.',
  bridge: 'MoldGuard keeps watching between checks, then runs its built-in dehumidifier when the room stays damp. You get a clearer answer than a meter can give you.',
  items: [
    { n: '01', title: "The cupboard you don't open", body: 'Damp collects behind closed doors, where you notice it only once the smell or the stains arrive.' },
    { n: '02', title: 'Wet windows after wet weather', body: "Condensation can linger on cold surfaces. Checking one humidity reading doesn't tell you how long damp conditions have lasted." },
    { n: '03', title: 'Switching it on by hand', body: 'Manual switching leaves the timing to you. MoldGuard links its built-in dehumidifier to the room’s risk score.' },
    { n: '04', title: 'Not knowing while you are away', body: 'A long week at work or a trip away: the room keeps its own conditions, and you find out afterwards.' },
  ],
}

export const MEET = {
  title: 'See what happens between checks.',
  lede: 'MoldGuard keeps watching one room, scores the conditions over time, and runs the built-in dehumidifier when the room needs it. You own the hardware.',
  caption: 'Open MoldGuard assembly · component view',
  stages: [
    { n: '01', title: 'The device senses', body: 'Temperature and humidity, read continuously.' },
    { n: '02', title: 'The room gets a score', body: 'Readings become a picture of the room over time.' },
    { n: '03', title: 'You see when risk rises', body: 'A single Mold Risk Index makes the pattern easier to act on.' },
    { n: '04', title: 'The device responds', body: 'The built-in dehumidifier switches itself on and off.' },
  ],
  flowLabel: 'See the full data flow',
  flowLede: 'MoldGuard monitors indoor conditions, identifies increasing mold or condensation risk, and dehumidifies automatically.',
  flowNote: 'Sample data.',
}

export const FEATURES = {
  title: 'See the difference in the room.',
  cta: { label: 'Compare the options', href: '/features#compare' },
  items: [
    { n: '1', title: 'Know where the room stands', body: 'One Mold Risk Index turns humidity, temperature and how long conditions persist into a status you can act on, instead of a raw percentage.' },
    { n: '2', title: 'See when conditions need attention', body: 'Track humidity, temperature and how long those conditions persist, so you can respond to a changing room without waiting for visible signs.' },
    { n: '3', title: 'Let the device handle the response', body: 'When the risk pattern stays high, the built-in thermoelectric dehumidifier starts, then stops once conditions return to range. No schedule to set.' },
    { n: '4', title: 'Look back instead of guessing', body: 'Humidity, temperature and dew-point history for the room, so you can see patterns and changes instead of relying on memory.' },
    { n: '5', title: 'Check in while you are away', body: 'Check live status, alerts and manual override in the companion app while the device is online, wherever you are.' },
    { n: '6', title: 'Buy it once', body: 'You pay for the hardware once. The device and its companion app keep working for the room you own.' },
  ],
}

export const OWN = {
  title: 'One device. One price. Yours to keep.',
  lede: 'Keep one small enclosed room from relying on a manual check. MoldGuard watches the pattern, runs its built-in dehumidifier when needed, and shows the result in the app.',
  price: {
    label: OFFER.priceLabel,
    figure: OFFER.price,
    note: OFFER.priceNote,
    terms: OFFER.terms,
    source: OFFER.source,
  },
  includesTitle: 'What the system consists of',
  includes: [
    { title: 'Room sensing', body: 'Humidity and temperature sensing, with the Mold Risk Index running on the device.' },
    { title: 'Automatic dehumidifier', body: 'Thermoelectric stack and fan that pull moisture from the air when risk rises.' },
    { title: 'Removable reservoir', body: 'A 1-litre tank collects the extracted water, with its fill level monitored.' },
    { title: 'Companion app', body: "The app shows live status, alerts and manual control. It runs alongside the device; it doesn't work on its own." },
  ],
  fitTitle: 'Is it a fit for your room?',
  fitYesTitle: 'Good fit',
  fitNoTitle: 'Not built for',
  fitYes: [
    'One small enclosed room: a cupboard, bathroom, basement or small bedroom',
    'You want the room handled without reading a meter by hand',
    'You would rather buy hardware once than pay a monitoring subscription',
  ],
  fitNo: [
    'You need whole-house or open-plan coverage. One device covers one small room.',
    'You have existing mold growth; that needs professional remediation, not a monitoring device.',
  ],
  cta: OFFER.cta,
}

export const PLACEMENT = {
  title: 'Made for the rooms where mold actually starts.',
  lede: 'Place MoldGuard in a bathroom, closet, basement or small bedroom, near the humidity that feeds damp. It works on a tabletop or mounted on the wall. Share feedback if you have questions about room fit.',
  cta: { label: 'Placement & setup', href: '/how-it-works' },
  // A bathroom, not the hero product shot again: the section is about WHERE it goes.
  photo: '/condensation.webp',
  photoAlt: 'A damp-prone bathroom with a freestanding bath, the kind of room MoldGuard is built for',
  photoCaption: 'Bathrooms, closets and basements: the rooms where damp air lingers.',
}

export const CTA = {
  title: 'What you get with MoldGuard.',
  lede: 'MoldGuard keeps watching one small enclosed room, scores the pattern behind the readings, and runs its built-in dehumidifier when the room needs it. The app shows you what happened.',
  primary: OFFER.cta,
  // Never a second contact link: this route already ends on /contact.
  secondary: { label: 'Companion app', href: '/download' },
  // The companion app is included with the device; the app page shows its finished experience.
  downloadSecondary: { label: 'Companion app', href: '/download' },
}

export const CAPABILITIES = {
  title: "One reading isn't the whole room.",
  // The supplied sources describe forecast integration as planned/under
  // evaluation, so keep it out of the base offer until it is verified live.
  lede: "Warm, humid rooms are mold's ideal habitat. A humidity reading alone doesn't show how long damp conditions have persisted. MoldGuard reads humidity, temperature, exposure duration and a dew-point estimate, then responds on its own.",
  blocks: [
    {
      n: '01',
      eyebrow: 'Mold Risk Index engine',
      body: "Risk scoring uses humidity, temperature, how long those conditions last, and a surface dew-point estimate. It doesn't rely on one humidity threshold, so a brief spike doesn't set it off.",
      index: 38,
      band: 'Safe',
    },
    {
      n: '02',
      eyebrow: 'Room trend context',
      body: 'Indoor readings and their duration are kept together so you can see when a room needs attention instead of reacting to one short spike.',
    },
  ],
}

export const WHAT_IT_DOES = {
  title: 'The useful part is what happens next.',
  lede: 'Each one exists so a damp room stops depending on you checking it.',
  auto: {
    eyebrow: 'Automatic Dehumidification',
    title: 'It acts before you would.',
    body: "When risk climbs, the dehumidifier starts. It stops once conditions return to a safe range, so you don't have to schedule it or remember to switch it off.",
    diagram: [
      { a: '76% RH held', b: 'Watch' },
      { a: 'Risk pattern stays high', b: 'Decision made' },
      { a: 'Moisture pulled down', b: 'Running on auto' },
    ],
  },
  sensors: {
    eyebrow: 'Environmental Sensors',
    title: 'Every number the risk engine needs.',
    body: 'Temperature and relative humidity measured continuously, alongside a dew-point estimate for cold surfaces, so the risk score is built on the full picture, not one input.',
    pod: 'Bedroom sensor',
    readings: [
      { k: 'Temperature', v: '28.0°C' },
      { k: 'Humidity', v: '55% RH' },
    ],
  },
  analytics: {
    eyebrow: 'Analytics & History',
    title: 'See which days caused the problem.',
    body: "Humidity, temperature and dew-point trends are logged for the room, so you can look back at the week the damp started. One room per device; multi-room views aren't part of this offer.",
    sample: 'Bedroom · 30 days',
    rangeNote: 'Sample data',
  },
}

export const LOOP = {
  title: 'From room conditions to a clear next step.',
  lede: 'MoldGuard runs one continuous loop: monitor the room, analyze the real mold risk, respond on its own, and keep conditions in range while you get on with your week.',
  label: 'The closed loop: sense → analyze → respond → protect',
  rail: [
    { n: '01', name: 'SENSE', meta: 'Humidity, temperature, dew point' },
    { n: '02', name: 'ANALYZE', meta: 'The Mold Risk Index engine' },
    { n: '03', name: 'RESPOND', meta: 'Dehumidifier on auto' },
    { n: '04', name: 'PROTECT', meta: 'History, alerts, control' },
  ],
  stages: [
    {
      n: '01', kicker: 'SENSE', head: 'Sense the room, continuously.',
      body: "A compact sensor pod watches the conditions mold actually cares about: relative humidity and temperature, read continuously. Those two feed the risk engine's core inputs, and an air dew-point calculation estimates condensation risk at cold surfaces a single ambient sensor cannot see.",
      meta: 'Readings stream in around the clock',
    },
    {
      n: '02', kicker: 'ANALYZE', head: 'Turn readings into a risk score.',
      body: "The Mold Risk Index combines humidity, temperature, and how long those conditions persist, instead of reacting to a single humidity threshold. It catches a sustained pattern before it becomes visible.",
      meta: `Illustrative reading · ${SAMPLE.index}/100 ${SAMPLE.band} · ${SAMPLE.room}`,
    },
    {
      n: '03', kicker: 'RESPOND · AUTO', head: 'Act: dehumidify, no hands.',
      body: "When the risk pattern stays high, the thermoelectric stack starts and pulls moisture back down, closing the loop without you touching anything. Extracted water collects in a removable 1-litre reservoir, monitored so you are told before it is full.",
      meta: 'Dry air out · Automatic response when risk stays high',
    },
    {
      n: '04', kicker: 'PROTECT', head: 'Report: see the room while you are away.',
      body: 'Live status and history live in the companion app. The moment risk rises you get an alert, and the dehumidifier has already responded. When the device is online you can step in with manual override from wherever you are.',
      meta: 'History, alerts, control · device online',
    },
  ],
}

export const SETUP = {
  title: 'Setup that stays simple.',
  steps: [
    { n: '1', title: 'Place the unit', body: 'Tabletop or wall-mounted, near the humidity-prone area: a cupboard, bathroom, basement or small bedroom.' },
    { n: '2', title: 'Open the companion app', body: 'The app comes with the device and shows room status, alerts, history and control while the device is online.' },
    { n: '3', title: 'Let the loop run', body: "From here it's automatic. Check trends in the app and empty the tank when it's full." },
  ],
  caption: 'Placed in the room, tabletop or wall-mount',
}

export const FAQ = {
  title: 'Questions before you buy.',
  items: [
    { q: 'What is MoldGuard?', a: 'A one-time-purchase device for one small enclosed room. It monitors humidity and temperature, scores a room-level Mold Risk Index, and runs a built-in thermoelectric dehumidifier automatically. The companion app shows status, alerts and control.' },
    { q: 'How does the risk score work?', a: 'It scores the conditions mold needs rather than looking for mold. The Mold Risk Index combines humidity, temperature, how long those conditions persist, and a dew-point estimate for condensation on cold surfaces. It isn\'t a single humidity threshold.' },
    { q: 'Does it include a dehumidifier?', a: 'Yes. MoldGuard contains its own thermoelectric dehumidifier. When the risk pattern stays high it pulls moisture from the air, then stops once conditions settle.' },
    { q: 'Why not just buy a cheap dehumidifier?', a: 'A dehumidifier dries when you switch it on. MoldGuard also decides when that should happen, using humidity, temperature and how long the room has stayed damp rather than one humidity reading. You are paying for the sensing and the automatic response in the same unit. If you only need a fan and a compressor on a manual switch, a cheaper unit covers that.' },
    { q: 'What does the app show?', a: 'Live status for the room: the readings behind the score, humidity and temperature history, alerts, and manual override when the device is online. The app is a companion to the device; monitoring and dehumidification run on the unit itself.' },
    { q: 'What room does one device cover?', a: 'One MoldGuard is scoped to one small enclosed room, such as a cupboard, bathroom, basement or small bedroom. Larger or open-plan spaces are outside scope; share feedback if you have questions about room fit.' },
    { q: 'What happens if Wi-Fi drops?', a: 'The device continues its local monitoring and automatic response; remote status, alerts and app control require it to be online. Share feedback if you have questions about connectivity.' },
    { q: 'How do I empty and maintain the tank?', a: 'When the removable tank needs attention, empty it and return it to the device. Share feedback if you have questions about water handling or maintenance.' },
    { q: 'How do setup and connectivity work?', a: 'Place it tabletop or wall-mounted in one small enclosed room, then open the companion app while the device is online. Share feedback if you have questions about connection or installation.' },
    { q: 'How much is it, and what happens after I share feedback?', a: 'The current one-time price is ₱9,994 with no subscription or monthly monitoring fee. Use the form to share feedback, questions or concerns about the device and companion app. No payment is taken on this site.' },
  ],
}

export const CONTACT_PAGE = {
  title: 'Tell us what you think about MoldGuard.',
  lede: 'Share feedback, questions or concerns about the device, companion app or setup. The price is fixed at ₱9,994.',
  formTitle: 'Share your feedback.',
  directTitle: 'Prefer direct?',
  directNotes: [
    'Feedback and product questions, replies from the team.',
    'Call to talk through the device or anything else.',
    "Sharing feedback doesn't place an order.",
  ],
  app: {
    kicker: 'Included with the device',
    body: 'The MoldGuard companion shows live risk scores, alerts and controls for the room.',
    cta: 'Companion app',
  },
  steps: {
    title: 'What happens after you share feedback.',
    note: 'Your message goes through Google Forms. This site takes no payment.',
    items: [
      { n: '01', title: 'Share your thoughts', body: 'Tell us what you think about the device, companion app, setup or room fit.' },
      { n: '02', title: 'We read your message', body: 'Your feedback helps us understand questions, concerns and improvements that matter.' },
      { n: '03', title: 'Follow up if needed', body: 'If you ask a question, we reply using the contact details you provide. Nothing is charged through this site.' },
    ],
  },
  teamTitle: 'The people behind the loop.',
  teamLede: 'MoldGuard is built in-house, across hardware, firmware, backend, frontend, design and QA.',
  closing: { title: 'Have feedback for us?', primary: 'Tell us what you think', secondary: 'Companion app' },
}

export type TeamMember = {
  id: string
  name: string
  initials: string
  role: string
  /** Work area, not a job title: the row the profile sits under. */
  section: string
  photo: string
  firstName: string
  bio: string
}

/** Order follows the supplied team sheet (photo grid, left to right, top row first).
 *  Bios are first-person and role-grounded only — no background or credentials
 *  that the team sheet does not state. */
export const TEAM: TeamMember[] = [
  {
    id: 'louie-banting', name: 'Louie Jein D. Banting', initials: 'LB',
    role: 'Project Manager / Firmware Developer', section: 'Leadership & Firmware',
    photo: '/team/louie-banting.webp', firstName: 'Louie',
    bio: "Hello, I'm Louie. I manage the MoldGuard project and work on its firmware, keeping the build on schedule and the device logic dependable.",
  },
  {
    id: 'jeremy-cabuntas', name: 'Jeremy V. Cabuntas', initials: 'JC',
    role: 'Quality Assurance / Research Developer', section: 'Quality & Research',
    photo: '/team/jeremy-cabuntas.webp', firstName: 'Jeremy',
    bio: "Hello, I'm Jeremy. I look after quality assurance and research, testing what we ship and checking the questions behind each decision.",
  },
  {
    id: 'maron-fajardo', name: 'Maron E. Fajardo', initials: 'MF',
    role: 'Backend Lead / Database', section: 'Backend & Data',
    photo: '/team/maron-fajardo.webp', firstName: 'Maron',
    bio: "Hello, I'm Maron. I lead the backend and database work, making sure every reading from the device lands somewhere reliable.",
  },
  {
    id: 'akira-fernandez', name: 'Mcraven Akira S. Fernandez', initials: 'MA',
    role: 'Full Stack Developer', section: 'Full Stack',
    photo: '/team/akira-fernandez.webp', firstName: 'Akira',
    bio: "Hello, I'm Akira. I work across the full stack, connecting the interface, the server, and the device so the whole loop holds together.",
  },
  {
    id: 'bernadette-lalata', name: 'Bernadette B. Lalata', initials: 'BL',
    role: 'UI/UX / Hardware Specialist', section: 'Design & Hardware',
    photo: '/team/bernadette-lalata.webp', firstName: 'Bernadette',
    bio: "Hello, I'm Bernadette. I work on UI/UX and hardware, shaping how MoldGuard looks and how its parts fit together.",
  },
  {
    id: 'michael-litang', name: 'Michael T. Litang', initials: 'ML',
    role: 'IoT Lead', section: 'IoT & Hardware',
    photo: '/team/michael-litang.webp', firstName: 'Michael',
    bio: "Hello, I'm Michael. I lead IoT, bringing the sensors and connectivity together into one working system.",
  },
  {
    id: 'jessica-palma', name: 'Jessica Mae T. Palma', initials: 'JP',
    role: 'UI/UX / Frontend Developer', section: 'UI/UX & Frontend',
    photo: '/team/jessica-palma.webp', firstName: 'Jessica',
    bio: "Hello, I'm Jessica. I work on UI/UX and the frontend, turning our designs into the screens people actually use.",
  },
  {
    id: 'attila-sabiniano', name: 'Attila P. Sabiniano', initials: 'AS',
    role: 'Frontend Lead', section: 'UI/UX & Frontend',
    photo: '/team/attila-sabiniano.webp', firstName: 'Attila',
    bio: "Hello, I'm Attila. I lead MoldGuard's frontend and UI/UX, turning our designs into clear, responsive screens and making the interface easy to use.",
  },
]

/** PAGE 2 — the alert + automation copy, verbatim. */
export const ALERTS = {
  eyebrow: 'Alerts',
  title: 'Told the moment it matters.',
  body: 'Push notifications as risk rises, so you can check a changing room while the device is online.',
}

export const AUTOMATIONS = {
  eyebrow: 'Automations',
  title: 'The rule is on the screen.',
  body: "The loop's decisions are visible, not hidden in a black box: the rule the system runs is written right on the screen.",
  rule: 'When the risk pattern stays high → Run the dehumidifier',
  note: 'Runs automatically. You can override when the device is online.',
}

/** Sample scenarios (canonical SAMPLE room first, then the other three).
 *  The only invented numbers, labelled as sample data, anchored to the
 *  PDF's own sample readings. */
export const RISK_SCENARIOS = [
  { label: SAMPLE.room, room: SAMPLE.room, index: SAMPLE.index, band: SAMPLE.band, rh: SAMPLE.rh, temp: SAMPLE.temp, hours: SAMPLE.hours, dew: SAMPLE.dew,
    note: 'Conditions sit outside the mold window. Nothing to do but keep watching.' },
  { label: 'Closet', room: 'Closet', index: 87, band: 'Act', rh: 79, temp: 29, hours: 26, dew: -0.4,
    note: 'Closet at 79% RH for 26 hours, dew point margin −0.4°C. The loop has already switched the dehumidifier on.' },
  { label: 'Bathroom', room: 'Bathroom', index: 58, band: 'Watch', rh: 71, temp: 29, hours: 9, dew: 1.6,
    note: 'A shower spikes humidity for minutes. Time-weighted scoring keeps this at Watch instead of escalating.' },
  { label: 'Basement', room: 'Basement', index: 93, band: 'Act', rh: 86, temp: 23, hours: 41, dew: -0.2,
    note: 'Warm air meets cold stone, and condensation waits. A negative dew-point margin means surfaces are already wet.' },
]

/** PDF page 2, "How it compares." Rows follow the PDF's four columns (option /
 *  what it does / cost model / drawbacks); the MoldGuard row uses confirmed
 *  offer wording instead of the PDF draft, so not every cell is verbatim. */
export const COMPARISON = {
  title: 'How it compares.',
  lede: 'The key difference is simple: a basic dehumidifier removes moisture when you switch it on. MoldGuard watches one room, scores the pattern and handles the response.',
  columns: ['Option', 'What it does', 'Cost model', 'Drawbacks'],
  rows: [
    {
      option: 'Passive moisture absorbers',
      does: 'Chemical moisture absorption, no sensors.',
      cost: 'Low initial cost; replacements may be needed.',
      drawbacks: 'No monitoring, no data, no automation.',
    },
    {
      option: 'Commercial dehumidifiers',
      does: 'Removes moisture when you switch it on.',
      cost: 'Mid-to-high retail hardware cost.',
      drawbacks: 'You still choose when to run it, and monitoring features vary by model.',
    },
    {
      option: 'MoldGuard',
      does: 'Mold Risk Index (humidity + temperature + duration), automatic dehumidification, tank-fill monitoring and the companion app.',
      cost: 'One-time hardware price.',
      drawbacks: 'One small room per device; needs a power source; periodic tank emptying.',
      ours: true,
    },
  ],
}

/**
 * Verified hardware facts for the comparison section. Sources: DIRECTION.md
 * data contract (size) and moldguard-defense/context/feasibility-study.md §4.1
 * (ESP32 with Wi-Fi + BLE, 12 V Peltier subsystem, 80 mm fan class, 16x2 LCD,
 * monitored 1 L tank). The same study lists removal rate, room coverage, noise
 * and energy use as NOT measured, so the note says so instead of printing
 * invented numbers. Sensor part numbers are left out on purpose: the study
 * names SHT41/SGP40 while the current model and teaser say DHT11, and that
 * conflict is unresolved.
 */
export const SPECS = {
  title: 'Hardware, stated plainly',
  items: [
    ['Size', 'Approx. 318 × 255 × 159 mm'],
    ['Display', '16×2 backlit LCD on the unit'],
    ['Dehumidifier', 'Built-in thermoelectric (Peltier) stack, 12 V'],
    ['Fan', '80 mm axial fan across the heatsink'],
    ['Tank', '1 L removable, fill level monitored'],
    ['Controller', 'ESP32-S3 with Wi-Fi and Bluetooth LE'],
    ['Placement', 'Tabletop or wall-mounted'],
  ] as [string, string][],
  note: "Removal rate, room coverage, noise and running power haven't been measured yet, so we don't quote numbers for them. Warranty, shipping and lead time are confirmed per unit.",
}

/**
 * PDF page 2, "Built from parts you can trust." — six collapsed spec rows. The
 * PDF ships them collapsed so its text layer has no body copy; the spec text
 * here comes from the team's own hardware documents
 * (moldguard-defense/context/cost-benefit-analysis.md and
 * panel-defense-general-notes.md), so every line is verifiable, not invented.
 */
export const PARTS_TRUST = {
  title: 'The system, in plain English.',
  lede: 'Open, off-the-shelf components. Expand a row for the plain-language spec of each part.',
  rows: [
    {
      n: '01',
      title: 'Humidity & temperature sensing',
      body: 'The sensing module measures room humidity and temperature for the Mold Risk Index. Final component selection is confirmed in the product documentation.',
    },
    {
      n: '02',
      title: 'Condensate reservoir sensing',
      body: 'The removable reservoir is monitored for fill level and seating so the device can report when it needs attention. The exact sensor type is a hardware-source detail.',
    },
    {
      n: '03',
      title: 'Dehumidification unit',
      body: 'A thermoelectric cooling stack and fan pull moisture from the air into the removable reservoir. Final component and capacity details are confirmed before purchase.',
    },
    {
      n: '04',
      title: 'Brain & connectivity',
      body: 'The device runs the risk engine and automation rule, then shares status with the companion app while it is online. Final connectivity details are confirmed before purchase.',
    },
    {
      n: '05',
      title: 'Enclosure & placement',
      body: 'The supplied GLB measures approximately 318 × 255 × 159 mm and is shown as a technical assembly. Final production dimensions and enclosure materials may vary.',
    },
    {
      n: '06',
      title: 'Software stack',
      body: 'The companion app and device experience are illustrative in this site. The rule is explained in plain language rather than presenting an unverified implementation stack.',
    },
  ],
}
