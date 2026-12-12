// Shared helpers for the 2026-11-29 structure proposal screens. Not production code.

/** Icon symbols, drawn in the thin SF Symbols manner. */
const ICONS = {
  days: '<rect x="5" y="6.5" width="12" height="14" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 3.5h10.5a1.5 1.5 0 0 1 1.5 1.5v13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M8 11h6M8 14.5h4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
  shelf:
    '<path d="M3.5 20.5h17" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><rect x="5" y="6" width="3.6" height="14.5" rx=".8" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="10.2" y="4" width="3.6" height="16.5" rx=".8" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m15.6 7.4 3.4-1 3 13.8-3.4.8z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  people:
    '<circle cx="9" cy="9" r="3.2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="16.5" cy="9.5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M16 14.2c2.4 0 4 1.5 4.6 4.3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
  search:
    '<circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m15 15 5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  album:
    '<rect x="4.5" y="3.5" width="15" height="7.5" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="4.5" y="13" width="15" height="7.5" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  calendar:
    '<rect x="4.5" y="5.5" width="15" height="14.5" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M4.5 10h15M8.5 3.5v3.5M15.5 3.5v3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
  map: '<path d="m3.5 6.5 5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M9 4.5v13M15 6.5v13" stroke="currentColor" stroke-width="1.5"/>',
  gear: '<path d="M10.3 3h3.4l.5 2.4 1.6.9 2.3-.8 1.7 2.9-1.8 1.6v1.9l1.8 1.6-1.7 2.9-2.3-.8-1.6.9-.5 2.5h-3.4l-.5-2.5-1.6-.9-2.3.8-1.7-2.9 1.8-1.6v-1.9L4.2 8.4l1.7-2.9 2.3.8 1.6-.9z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.8" fill="none" stroke="currentColor" stroke-width="1.4"/>',
  back: '<path d="M14.5 5 8 12l6.5 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  more: '<circle cx="6" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="18" cy="12" r="1.6" fill="currentColor"/>',
  close:
    '<path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  flash:
    '<path d="M13 3 6 13.5h5L10 21l8-11h-5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  photos:
    '<rect x="3.5" y="6.5" width="14" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M7 4.5h11.5a2 2 0 0 1 2 2V15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="m4 16.5 4-4 3.5 3.5 2-2 3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
  pen: '<path d="M5 19l1-4L16 5l3 3L9 18z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M14 7l3 3" stroke="currentColor" stroke-width="1.5"/>',
  camera:
    '<path d="M4 8.5a2 2 0 0 1 2-2h2.2l1.4-2h4.8l1.4 2H18a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="12.6" r="3.4" fill="none" stroke="currentColor" stroke-width="1.7"/>',
  lens: '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M8.5 10h7M8.5 14h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  chevron:
    '<path d="m9.5 5 6.5 7-6.5 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
}

/**
 * Returns inline SVG markup for an icon.
 * @param {string} name - Key of ICONS.
 * @returns {string} SVG markup.
 */
function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24">${ICONS[name]}</svg>`
}

const STATUS_SVG =
  '<svg aria-hidden="true" viewBox="0 0 18 12" width="18" height="12"><rect x="0" y="8" width="3" height="4" rx="1" fill="currentColor"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="currentColor"/><rect x="10" y="3" width="3" height="9" rx="1" fill="currentColor"/><rect x="15" y="0" width="3" height="12" rx="1" fill="currentColor"/></svg>' +
  '<svg aria-hidden="true" viewBox="0 0 16 12" width="16" height="12"><path d="M8 11.5 5.6 9a3.4 3.4 0 0 1 4.8 0zM3.4 6.8a6.6 6.6 0 0 1 9.2 0l-1.4 1.4a4.6 4.6 0 0 0-6.4 0zM1 4.4a10 10 0 0 1 14 0l-1.4 1.4a8 8 0 0 0-11.2 0z" fill="currentColor"/></svg>' +
  '<svg aria-hidden="true" viewBox="0 0 27 13" width="27" height="13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="17" height="9" rx="2" fill="currentColor"/><path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" fill="currentColor" opacity=".45"/></svg>'

/**
 * Builds the URL of an Unsplash placeholder photo.
 * @param {string} id - Unsplash photo id (the part after "photo-").
 * @param {number} w - Width in CSS pixels.
 * @param {number} h - Height in CSS pixels.
 * @returns {string} Image URL at 2x.
 */
function photoUrl(id, w, h) {
  return `https://images.unsplash.com/photo-${id}?w=${w * 2}&h=${h * 2}&fit=crop&crop=entropy&q=72&auto=format`
}

/**
 * Draws today's seal: the record button carries the day of the month.
 * @param {string} day - Day of the month to print.
 * @returns {string} SVG markup.
 */
function sealSvg(day) {
  return (
    '<svg aria-hidden="true" viewBox="-21 -21 42 42">' +
    '<circle r="16.6" fill="none" stroke="currentColor" stroke-width="1.5"/>' +
    '<circle r="14.2" fill="none" stroke="currentColor" stroke-width=".6"/>' +
    '<path d="M-13.2 -5.2H13.2M-13.2 6.4H13.2" stroke="currentColor" stroke-width=".6"/>' +
    `<text x="0" y="4.6" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="13.5" font-weight="600" fill="currentColor">${day}</text>` +
    '</svg>'
  )
}

// Data stamps (same construction as docs/records/decks/design-2026-11-28/screens/index.html).
const SH = {
  circle: {
    outer: '<circle r="46" pathLength="100"/>',
    inner: '<circle r="41"/>',
    band: 11,
    half: 39.5,
    ty: -19,
    dy: 5,
    by: 29,
  },
  square: {
    outer:
      '<rect x="-44" y="-44" width="88" height="88" rx="9" pathLength="100"/>',
    inner: '<rect x="-39.5" y="-39.5" width="79" height="79" rx="6"/>',
    band: 11,
    half: 39.5,
    ty: -20,
    dy: 5,
    by: 30,
  },
  oval: {
    outer: '<ellipse rx="48" ry="38" pathLength="100"/>',
    inner: '<ellipse rx="43.5" ry="33.5"/>',
    band: 10,
    half: 41.5,
    ty: -16,
    dy: 5,
    by: 25,
  },
}
const FACE = {
  mincho: 'font-family="Hiragino Mincho ProN, Noto Serif JP, serif"',
  num: 'font-family="Cormorant Garamond, serif" style="font-variant-numeric:lining-nums"',
  sans: 'font-family="Hiragino Sans, Noto Sans JP, sans-serif"',
}

/**
 * Builds one SVG text line centered on the stamp.
 * @returns {string} SVG text markup.
 */
function stampText(y, face, size, weight, fill, s, ls) {
  return `<text x="0" y="${y}" text-anchor="middle" ${FACE[face]} font-size="${size}" font-weight="${weight}"${ls ? ` letter-spacing="${ls}"` : ''} fill="${fill}">${s}</text>`
}

/**
 * Renders a data stamp into an svg element from its data attributes.
 * @param {SVGElement} el - Target svg with data-stamp, data-shape, data-top, data-date, data-bot.
 */
function renderStamp(el) {
  const kind = el.dataset.stamp
  const rot = el.dataset.rot || 0
  const sh = SH[el.dataset.shape || 'circle']
  el.setAttribute('viewBox', '-50 -50 100 100')
  el.setAttribute('aria-hidden', 'true')
  const top = el.dataset.top || ''
  const bot = el.dataset.bot || ''
  const date = el.dataset.date || ''
  const topSize = top.length > 4 ? 9.5 : 11.5
  const band = `<path d="M-${sh.half} -${sh.band}H${sh.half}M-${sh.half} ${sh.band}H${sh.half}"/>`
  if (kind === 'on' || kind === 'ink') {
    const col = kind === 'on' ? 'var(--shu)' : 'var(--ink)'
    const inner =
      kind === 'ink'
        ? stampText(sh.ty, 'num', 10.5, 600, col, 'HINAMI', 1.6) +
          stampText(sh.dy, 'num', 17, 600, col, date, 0.6) +
          stampText(sh.by - 1, 'sans', 9, 500, col, '日次', 1)
        : stampText(sh.ty, 'mincho', topSize, 600, col, top) +
          stampText(sh.dy, 'num', 16, 600, col, date, 0.5) +
          stampText(sh.by, 'sans', 9.5, 500, col, bot)
    el.innerHTML =
      `<g transform="rotate(${rot})" filter="url(#inkgrain)">` +
      `<g fill="none" stroke="${col}" stroke-width="2.6">${sh.outer}</g>` +
      `<g fill="none" stroke="${col}" stroke-width=".9">${sh.inner}${band}</g>${inner}</g>`
  } else if (kind === 'off') {
    const p = +el.dataset.p || 0
    el.innerHTML =
      `<g fill="none" stroke="var(--rule)" stroke-width="2.6">${sh.outer}</g>` +
      `<g fill="none" stroke="var(--shu)" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="${(p * 100).toFixed(1)} 100" transform="rotate(-90)">${sh.outer}</g>` +
      `<g fill="none" stroke="var(--rule)" stroke-width=".9" stroke-dasharray="2 3">${sh.inner}</g>` +
      `<g stroke="var(--rule)" stroke-width=".9">${band}</g>` +
      stampText(sh.ty, 'mincho', topSize, 600, 'var(--sub)', top) +
      stampText(sh.dy, 'num', 16, 400, 'var(--rule)', '– . – . –') +
      stampText(sh.by, 'num', 13, 600, 'var(--sub)', bot)
  }
}

/** Fills placeholders once the page is parsed. */
function hydrate() {
  for (const el of document.querySelectorAll('[data-status]')) {
    el.innerHTML = `<span>${el.dataset.status || '9:41'}</span><span class="icons">${STATUS_SVG}</span>`
  }
  for (const el of document.querySelectorAll('[data-icon]')) {
    el.innerHTML = icon(el.dataset.icon)
  }
  for (const im of document.querySelectorAll('img[data-u]')) {
    const w = +im.dataset.w || im.width || 120
    const h = +im.dataset.h || im.height || 150
    im.src = photoUrl(im.dataset.u, w, h)
    im.alt = ''
  }
  for (const el of document.querySelectorAll('[data-seal]')) {
    el.innerHTML = sealSvg(el.dataset.seal)
  }
  for (const el of document.querySelectorAll('svg[data-stamp]')) {
    renderStamp(el)
  }
  for (const el of document.querySelectorAll('[data-tabs]')) {
    const tabs = el.dataset.tabs.split(',')
    const on = el.dataset.on
    el.innerHTML = tabs
      .map((t) => {
        const [key, label, badge] = t.split(':')
        return `<div class="tab${key === on ? ' on' : ''}">${icon(key)}<span>${label}</span>${badge ? `<i class="badge">${badge}</i>` : ''}</div>`
      })
      .join('')
  }
}

document.addEventListener('DOMContentLoaded', hydrate)
