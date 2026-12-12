// Builds HINAMI's two map styles (light and dark paper) for MapLibre from the Protomaps basemap
// (v4 layers). The look follows the mock's stand-in map (apps/mobile/src/screens/days/MapStandIn.tsx):
// four paper tones only, a fine mesh of small streets, main streets as paper roads between two
// rules, JR lines as on Japanese paper maps (a dark line with a paper dash inside), and, wider
// than 60 km, only land, sea and the Shinkansen.
//
// Two small sources sit beside the basemap (made by scripts/extract_rail.py and
// extract_stations.py): the railways sorted into JR, Shinkansen and other companies (the
// basemap has no railways below z11 and no names on its z11 railways), and one point per station
// name (the basemap has a point per operator, so 新宿 would be set three times).
//
// Usage: node make-style.mjs   (writes hinami-light.json and hinami-dark.json next to this file)
//
// The URLs are placeholders that the spike app fills in at run time.

import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Values from packages/design/src/colors.ts (docs/design/tokens.md "色"), standard contrast.
const palettes = {
  light: {
    paper: '#F3EEE6',
    surface: '#EAE4D9',
    ink: '#16130F',
    inkSecondary: '#6B645B',
    rule: '#D6CEC0',
  },
  dark: {
    paper: '#16130F',
    surface: '#221E19',
    ink: '#F2EDE4',
    inkSecondary: '#A39B8F',
    rule: '#3A342C',
  },
}

/**
 * The zoom at which a 402 pt wide screen (iPhone 17) shows `km` across, around Tokyo.
 * MapLibre's zoom is in 512 px tiles: the world is 512 * 2^z pt wide.
 * @param {number} km width shown across the screen
 * @returns {number} the zoom, rounded to 0.1
 */
function zoomAt(km) {
  const world = 40075016.686 * Math.cos((35.67 * Math.PI) / 180)
  return Math.round(Math.log2((world * 402) / (512 * km * 1000)) * 10) / 10
}

// Wider than 60 km (MapStandIn's regionKm): only land, sea and the Shinkansen. z8.7.
const regionZoom = zoomAt(60)

// Ward and city names show between 30 km and 5 km across (MapStandIn's wards). z9.7 to z12.3.
const wardsFrom = zoomAt(30)
const wardsTo = zoomAt(5)

// Fonts: kanji and kana are drawn with the local font (Info.plist MLNIdeographicFontFamilyName);
// Latin letters and digits come from the glyph PBFs of this font stack.
const sans = ['Noto Sans Regular']
const mincho = ['Hiragino Mincho ProN W3', 'Noto Sans Regular']

// Railway names that belong to companies other than JR. The basemap has no operator, so JR is
// told apart by name (lines from z12, where names are kept). Unnamed lines are drawn plain.
const privateRail = [
  '京王',
  '小田急',
  '東急',
  '西武',
  '東武',
  '京急',
  '京浜急行',
  '京成',
  '相鉄',
  '相模鉄道',
  'メトロ',
  '都営',
  '臨海',
  'りんかい',
  'ゆりかもめ',
  '多摩',
  'つくば',
  '首都圏新都市',
  '埼玉高速',
  '横浜市営',
  'みなとみらい',
  '江ノ',
  '湘南モノレール',
  '箱根',
  '伊豆',
  '富士急',
  '東葉',
  '北総',
  '新京成',
  '流鉄',
  '秩父',
  '舞浜',
  '千葉都市',
  '山万',
  '関東鉄道',
  '上信',
  '上毛',
  '銚子',
  'いすみ',
  '小湊',
  '真岡',
  'わたらせ',
  '野岩',
  '会津',
  'シーサイド',
  'モノレール',
  '舎人',
  '芝山',
  '東京都交通局',
  '横浜高速',
  '伊勢原',
  '大山',
  '高尾登山',
  '御岳登山',
  'ケーブル',
  '鉄道',
  '電鉄',
  '鐵道',
  '伊勢崎',
  '桐生線',
  'まきば',
  'リニア',
  'Parked',
]

// Below z12 the railways come from the small rail source, already sorted by scripts/extract_rail.py.
const railFrom = 12

const nameOf = ['coalesce', ['get', 'name:ja'], ['get', 'name']]
const notTunnel = ['!=', ['get', 'is_tunnel'], true]
// Main streets drawn as paper roads; below z13 secondary streets join the mesh instead.
const mainRoads = [
  'all',
  ['in', ['get', 'kind'], ['literal', ['highway', 'major_road']]],
  notTunnel,
  [
    'any',
    ['>=', ['zoom'], 13],
    [
      '!',
      [
        'in',
        ['get', 'kind_detail'],
        [
          'literal',
          ['secondary', 'secondary_link', 'tertiary', 'tertiary_link'],
        ],
      ],
    ],
  ],
]
const isPrivate = [
  'any',
  ...privateRail.map((p) => ['in', p, ['coalesce', ['get', 'name'], '']]),
]
const isShinkansen = ['in', '新幹線', ['coalesce', ['get', 'name'], '']]
const visibleRail = [
  'all',
  ['==', ['get', 'kind'], 'rail'],
  ['!', ['has', 'service']],
  ['!=', ['get', 'is_tunnel'], true],
  [
    'in',
    ['get', 'kind_detail'],
    [
      'literal',
      ['rail', 'narrow_gauge', 'light_rail', 'monorail', 'preserved'],
    ],
  ],
]
const jrRail = [
  'all',
  visibleRail,
  ['has', 'name'],
  ['==', ['get', 'kind_detail'], 'rail'],
  ['!', isPrivate],
]
const privateRailFilter = [
  'all',
  visibleRail,
  ['has', 'name'],
  ['any', isPrivate, ['!=', ['get', 'kind_detail'], 'rail']],
]
const unnamedRail = ['all', visibleRail, ['!', ['has', 'name']]]

/**
 * A zoom-interpolated value.
 * @param {Array<[number, number]>} stops - Zoom and value pairs.
 * @returns {Array} The expression.
 */
function byZoom(stops) {
  return ['interpolate', ['linear'], ['zoom'], ...stops.flat()]
}

/**
 * The railway layers for one source: other companies (a thin line with ticks), unnamed lines
 * (plain), and JR (a dark line with a paper dash inside; the Shinkansen a little heavier).
 * @param {object} c - Palette.
 * @param {string} key - Suffix of the layer ids.
 * @param {object} where - Source, source layer and zoom range.
 * @param {Array} privateF - Filter of other companies' lines.
 * @param {Array} jrF - Filter of JR lines.
 * @param {Array} shinkansenF - Whether a JR line is the Shinkansen.
 * @param {Array} unnamedF - Filter of lines without a name.
 * @returns {Array<object>} Layers.
 */
function railLayers(c, key, where, privateF, jrF, shinkansenF, unnamedF) {
  const tickFrom = Math.max(where.minzoom ?? 0, 11)
  return [
    {
      id: `rail-private-ticks-${key}`,
      type: 'line',
      ...where,
      minzoom: tickFrom,
      filter: privateF,
      paint: {
        'line-color': c.inkSecondary,
        'line-width': 4.5,
        'line-dasharray': [0.22, 2.6],
      },
    },
    {
      id: `rail-private-${key}`,
      type: 'line',
      ...where,
      filter: privateF,
      paint: { 'line-color': c.inkSecondary, 'line-width': 1.1 },
    },
    {
      id: `rail-unnamed-${key}`,
      type: 'line',
      ...where,
      filter: unnamedF,
      paint: { 'line-color': c.inkSecondary, 'line-width': 1.1 },
    },
    // JR: a dark line with a paper dash inside (MapStandIn: 3 pt line, 1.6 pt dash of 7 pt).
    {
      id: `rail-jr-casing-${key}`,
      type: 'line',
      ...where,
      filter: jrF,
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': c.inkSecondary,
        'line-width': ['case', shinkansenF, 3.6, 3],
      },
    },
    // Dash lengths are in line widths: 7 pt dashes on a 1.6 pt line.
    {
      id: `rail-jr-dash-${key}`,
      type: 'line',
      ...where,
      filter: jrF,
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': c.paper,
        'line-width': 1.6,
        'line-dasharray': [4.375, 4.375],
      },
    },
  ]
}

/**
 * The style for one paper.
 * @param {keyof typeof palettes} appearance - Light or dark paper.
 * @returns {object} The style JSON.
 */
function style(appearance) {
  const c = palettes[appearance]
  const parkOpacity = appearance === 'light' ? 0.42 : 0.6
  const meshOpacity = appearance === 'light' ? 0.7 : 0.85
  return {
    version: 8,
    name: `HINAMI ${appearance} paper`,
    metadata: { 'hinami:regionZoom': regionZoom },
    glyphs: 'GLYPHS_URL/{fontstack}/{range}.pbf',
    sources: {
      protomaps: {
        type: 'vector',
        url: 'pmtiles://TILES_URL',
        attribution:
          '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>',
      },
      rail: { type: 'geojson', data: 'RAIL_URL' },
      stations: { type: 'geojson', data: 'STATIONS_URL' },
    },
    layers: [
      {
        id: 'sea',
        type: 'background',
        paint: { 'background-color': c.surface },
      },
      {
        id: 'land',
        type: 'fill',
        source: 'protomaps',
        'source-layer': 'earth',
        paint: { 'fill-color': c.paper },
      },
      {
        id: 'parks',
        type: 'fill',
        source: 'protomaps',
        'source-layer': 'landuse',
        minzoom: regionZoom,
        filter: [
          'in',
          ['get', 'kind'],
          [
            'literal',
            [
              'park',
              'garden',
              'wood',
              'forest',
              'nature_reserve',
              'grass',
              'meadow',
              'cemetery',
              'golf_course',
              'national_park',
              'protected_area',
              'zoo',
            ],
          ],
        ],
        paint: { 'fill-color': c.rule, 'fill-opacity': parkOpacity },
      },
      {
        id: 'water',
        type: 'fill',
        source: 'protomaps',
        'source-layer': 'water',
        filter: ['==', ['geometry-type'], 'Polygon'],
        paint: { 'fill-color': c.surface },
      },
      {
        id: 'water-edge',
        type: 'line',
        source: 'protomaps',
        'source-layer': 'water',
        filter: [
          'all',
          ['==', ['geometry-type'], 'Polygon'],
          ['!=', ['get', 'kind'], 'ocean'],
        ],
        paint: { 'line-color': c.rule, 'line-width': 0.8 },
      },
      {
        id: 'coast',
        type: 'line',
        source: 'protomaps',
        'source-layer': 'earth',
        maxzoom: regionZoom,
        paint: { 'line-color': c.rule, 'line-width': 1 },
      },
      {
        id: 'stream-edge',
        type: 'line',
        source: 'protomaps',
        'source-layer': 'water',
        minzoom: 13,
        filter: ['==', ['geometry-type'], 'LineString'],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': c.rule,
          'line-width': byZoom([
            [13, 1.6],
            [16, 4.6],
          ]),
        },
      },
      {
        id: 'stream',
        type: 'line',
        source: 'protomaps',
        'source-layer': 'water',
        minzoom: 13,
        filter: ['==', ['geometry-type'], 'LineString'],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': c.surface,
          'line-width': byZoom([
            [13, 0.8],
            [16, 3],
          ]),
        },
      },
      // Small streets: a fine mesh of thin rules (MapStandIn's jittered lattice).
      {
        id: 'paths',
        type: 'line',
        source: 'protomaps',
        'source-layer': 'roads',
        minzoom: 15,
        filter: [
          'all',
          ['==', ['get', 'kind'], 'path'],
          ['!=', ['get', 'is_tunnel'], true],
        ],
        paint: {
          'line-color': c.rule,
          'line-width': 0.6,
          'line-opacity': meshOpacity * 0.7,
        },
      },
      {
        id: 'mesh',
        type: 'line',
        source: 'protomaps',
        'source-layer': 'roads',
        minzoom: regionZoom,
        filter: [
          'all',
          ['==', ['get', 'kind'], 'minor_road'],
          ['!=', ['get', 'is_tunnel'], true],
        ],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': c.rule,
          'line-width': byZoom([
            [12, 0.5],
            [14, 0.9],
            [16, 2.2],
          ]),
          'line-opacity': meshOpacity,
        },
      },
      // Below z13 the basemap has no small streets: secondary streets stand in for the mesh.
      {
        id: 'mesh-secondary',
        type: 'line',
        source: 'protomaps',
        'source-layer': 'roads',
        minzoom: regionZoom,
        maxzoom: 13,
        filter: [
          'all',
          [
            'in',
            ['get', 'kind_detail'],
            [
              'literal',
              ['secondary', 'secondary_link', 'tertiary', 'tertiary_link'],
            ],
          ],
          ['!=', ['get', 'is_tunnel'], true],
        ],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': c.rule,
          'line-width': 0.9,
          'line-opacity': meshOpacity,
        },
      },
      // Main streets: paper roads between two thin rules.
      {
        id: 'road-casing',
        type: 'line',
        source: 'protomaps',
        'source-layer': 'roads',
        minzoom: regionZoom,
        filter: mainRoads,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': c.rule,
          'line-width': [
            '*',
            [
              'match',
              ['get', 'kind_detail'],
              ['tertiary', 'tertiary_link'],
              0.7,
              1,
            ],
            byZoom([
              [9, 1],
              [11, 2.5],
              [13, 5.5],
              [15, 8],
              [17, 14],
            ]),
          ],
        },
      },
      {
        id: 'road',
        type: 'line',
        source: 'protomaps',
        'source-layer': 'roads',
        minzoom: regionZoom,
        filter: mainRoads,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': c.paper,
          'line-width': [
            '*',
            [
              'match',
              ['get', 'kind_detail'],
              ['tertiary', 'tertiary_link'],
              0.7,
              1,
            ],
            byZoom([
              [9, 0],
              [11, 1.2],
              [13, 3.5],
              [15, 6],
              [17, 12],
            ]),
          ],
        },
      },
      // Railways other than JR: a thin line with short ticks, as on Japanese paper maps.
      ...railLayers(
        c,
        'low',
        { source: 'rail', minzoom: regionZoom, maxzoom: railFrom },
        ['==', ['get', 'sort'], 'private'],
        ['in', ['get', 'sort'], ['literal', ['jr', 'shinkansen']]],
        ['==', ['get', 'sort'], 'shinkansen'],
        ['literal', false],
      ),
      ...railLayers(
        c,
        'high',
        { source: 'protomaps', 'source-layer': 'roads', minzoom: railFrom },
        privateRailFilter,
        jrRail,
        isShinkansen,
        unnamedRail,
      ),
      // Wider than 60 km: the Shinkansen only (MapStandIn: 2.2 pt line, 1 pt dash of 5 pt).
      {
        id: 'shinkansen-casing',
        type: 'line',
        source: 'rail',
        maxzoom: regionZoom,
        filter: ['==', ['get', 'sort'], 'shinkansen'],
        layout: { 'line-join': 'round' },
        paint: { 'line-color': c.inkSecondary, 'line-width': 2.2 },
      },
      {
        id: 'shinkansen-dash',
        type: 'line',
        source: 'rail',
        maxzoom: regionZoom,
        filter: ['==', ['get', 'sort'], 'shinkansen'],
        layout: { 'line-join': 'round' },
        paint: {
          'line-color': c.paper,
          'line-width': 1,
          'line-dasharray': [5, 5],
        },
      },
      // Ward and city names, set quietly in spaced mincho (MapStandIn: 12 pt, 4 pt spacing, 55%).
      {
        id: 'wards',
        type: 'symbol',
        source: 'protomaps',
        'source-layer': 'places',
        minzoom: wardsFrom,
        maxzoom: wardsTo,
        filter: [
          'all',
          ['==', ['get', 'kind'], 'locality'],
          ['in', ['get', 'kind_detail'], ['literal', ['city', 'town', 'ward']]],
        ],
        layout: {
          'text-field': nameOf,
          'text-font': mincho,
          'text-size': 12,
          'text-letter-spacing': 0.33,
          'text-padding': 8,
        },
        paint: { 'text-color': c.inkSecondary, 'text-opacity': 0.55 },
      },
      // Closer than 5 km: town names in the same quiet mincho (not in the mock, which has no names
      // of its own below the ward names; added so the street view has its places).
      {
        id: 'towns',
        type: 'symbol',
        source: 'protomaps',
        'source-layer': 'places',
        minzoom: wardsTo,
        filter: [
          'all',
          ['in', ['get', 'kind'], ['literal', ['macrohood', 'neighbourhood']]],
          ['<=', ['get', 'min_zoom'], ['+', ['zoom'], 0.5]],
        ],
        layout: {
          'text-field': nameOf,
          'text-font': mincho,
          'text-size': 11,
          'text-letter-spacing': 0.25,
          'text-padding': 10,
        },
        paint: { 'text-color': c.inkSecondary, 'text-opacity': 0.6 },
      },
      // Station names (MapStandIn: sans 10.5 pt, a paper halo, set to the lower right of the point).
      {
        id: 'stations',
        type: 'symbol',
        source: 'stations',
        minzoom: regionZoom,
        filter: ['<=', ['get', 'min_zoom'], ['+', ['zoom'], 0.5]],
        layout: {
          'text-field': nameOf,
          'text-font': sans,
          'text-size': 10.5,
          'text-letter-spacing': 0.05,
          'text-variable-anchor': [
            'top-left',
            'bottom-left',
            'top-right',
            'bottom-right',
          ],
          'text-radial-offset': 0.45,
          'text-justify': 'auto',
          'text-padding': 4,
          'symbol-sort-key': ['get', 'min_zoom'],
        },
        paint: {
          'text-color': c.inkSecondary,
          'text-halo-color': c.paper,
          'text-halo-width': 1.5,
          'text-halo-blur': 0.5,
        },
      },
      // Wider than 60 km: the names of cities (MapStandIn: sans 11 pt).
      {
        id: 'cities',
        type: 'symbol',
        source: 'protomaps',
        'source-layer': 'places',
        maxzoom: regionZoom,
        // Large cities and prefectural capitals only (MapStandIn: 東京, 横浜, 名古屋, 京都, 大阪).
        filter: [
          'all',
          ['==', ['get', 'kind'], 'locality'],
          [
            'any',
            ['>=', ['coalesce', ['get', 'population_rank'], 0], 12],
            ['in', ['get', 'capital'], ['literal', ['yes', '4']]],
          ],
          ['<=', ['get', 'min_zoom'], ['+', ['zoom'], 1]],
        ],
        layout: {
          'text-field': nameOf,
          'text-font': sans,
          'text-size': 11,
          'text-letter-spacing': 0.05,
          'text-variable-anchor': [
            'top-left',
            'bottom-left',
            'top-right',
            'bottom-right',
          ],
          'text-radial-offset': 0.4,
          'text-padding': 6,
          'symbol-sort-key': [
            '-',
            20,
            ['coalesce', ['get', 'population_rank'], 0],
          ],
        },
        paint: {
          'text-color': c.inkSecondary,
          'text-halo-color': c.paper,
          'text-halo-width': 1.5,
          'text-halo-blur': 0.5,
        },
      },
    ],
  }
}

const here = dirname(fileURLToPath(import.meta.url))
for (const appearance of ['light', 'dark']) {
  writeFileSync(
    join(here, `hinami-${appearance}.json`),
    `${JSON.stringify(style(appearance), null, 2)}\n`,
  )
}
console.log('wrote hinami-light.json and hinami-dark.json')
