import { useMemo } from 'react'
import { Linking, Pressable, Text as RNText, View } from 'react-native'
import Svg, { Path, Rect } from 'react-native-svg'
import { fontOf, useTheme } from '../../theme/theme'
import {
  bay,
  districts,
  type LatLng,
  labels,
  lake,
  land,
  parks,
  railways,
  rivers,
  roads,
  townNames,
  towns,
} from './mapGeography'
import { boundsOf, project } from './mapProjection'
import type { MapCamera } from './types'

/** The OpenStreetMap copyright page the credit line opens. */
const osmCopyright = 'https://www.openstreetmap.org/copyright'

/**
 * The map's credit line (© OpenStreetMap), always shown in small type at the map's lower left,
 * like the source line in the corner of a printed map; never folded away (ADR-0006).
 * @param props.small - The album's small map: smaller type, and not a link.
 */
export function MapCredit({ small = false }: { readonly small?: boolean }) {
  const { colors, platform } = useTheme()
  const text = (
    <RNText
      allowFontScaling={false}
      style={{
        ...fontOf('sans', platform),
        fontSize: small ? 8 : 10,
        letterSpacing: 0.3,
        color: colors.inkSecondary,
        textShadowColor: colors.paper,
        textShadowRadius: 3,
        textShadowOffset: { width: 0, height: 0 },
      }}
    >
      © OpenStreetMap
    </RNText>
  )
  if (small) return text
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="地図のデータ、OpenStreetMap の協力者"
      hitSlop={8}
      onPress={() => Linking.openURL(osmCopyright)}
      style={{ alignSelf: 'flex-start' }}
    >
      {text}
    </Pressable>
  )
}

/** Wider than this (km across), the map shows the region instead of the streets. */
const regionKm = 60

/** Props of MapStandIn. */
export interface MapStandInProps {
  readonly camera: MapCamera
  readonly width: number
  readonly height: number
}

/**
 * A pseudo-random number in -0.5..0.5 for two integers (stable between renders).
 * @param a - First index.
 * @param b - Second index.
 * @returns Noise.
 */
function noise(a: number, b: number): number {
  const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453
  return v - Math.floor(v) - 0.5
}

/**
 * A quiet paper map drawn in the four paper tones (paper, surface, rule, ink). Production draws
 * the same map from OpenStreetMap tiles with MapLibre, in the same tones and type (ADR-0006).
 * Streets come in a fine mesh; JR lines are drawn as on Japanese paper maps; ward names show
 * from 5 to 30km across and town names at 5km or less; at the widest view only land, sea and
 * the Shinkansen remain. No shop or facility of the base map is named: only HINAMI's pins.
 */
export function MapStandIn({ camera, width, height }: MapStandInProps) {
  const { colors, platform } = useTheme()
  const region = camera.kmWide > regionKm
  const paths = useMemo(() => {
    const toXY = (p: LatLng) =>
      project({ lat: p[0], lng: p[1] }, camera, width, height)
    const line = (pts: readonly LatLng[]) =>
      pts
        .map((p, i) => {
          const { x, y } = toXY(p)
          return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
        })
        .join(' ')
    // Closed outlines are drawn through the midpoints with soft curves, like a hand-drawn map.
    const shape = (pts: readonly LatLng[]) => {
      const xy = pts.map(toXY)
      const mid = (a: { x: number; y: number }, b: { x: number; y: number }) =>
        `${((a.x + b.x) / 2).toFixed(1)} ${((a.y + b.y) / 2).toFixed(1)}`
      const n = xy.length
      const first = xy[0]
      const last = xy[n - 1]
      if (!first || !last) return ''
      let d = `M${mid(last, first)}`
      xy.forEach((p, i) => {
        const next = xy[(i + 1) % n] ?? first
        d += ` Q${p.x.toFixed(1)} ${p.y.toFixed(1)} ${mid(p, next)}`
      })
      return `${d} Z`
    }
    const b = boundsOf(camera, width, height)
    const mesh: string[] = []
    if (!region) {
      // Small streets: a jittered lattice whose edges are left out here and there, so blocks
      // join, end and bend as town streets do. Kyoto keeps its straight grid.
      const sp =
        camera.kmWide <= 4 ? 0.0017 : camera.kmWide <= 20 ? 0.0048 : 0.011
      for (const t of towns) {
        const south = Math.max(t.south, b.south)
        const north = Math.min(t.north, b.north)
        const west = Math.max(t.west, b.west)
        const east = Math.min(t.east, b.east)
        if (south >= north || west >= east) continue
        const jitter = t.grid ? 0 : sp * 0.42
        const keep = t.grid ? 0.9 : 0.62
        const i0 = Math.floor(south / sp)
        const i1 = Math.ceil(north / sp)
        const j0 = Math.floor(west / sp)
        const j1 = Math.ceil(east / sp)
        const at = (i: number, j: number): LatLng => [
          i * sp + noise(i, j) * jitter,
          j * sp + noise(j + 7, i) * jitter,
        ]
        for (let i = i0; i <= i1; i += 1) {
          for (let j = j0; j <= j1; j += 1) {
            const a = at(i, j)
            if (noise(i + 31, j) + 0.5 < keep)
              mesh.push(line([a, at(i, j + 1)]))
            if (noise(i, j + 57) + 0.5 < keep)
              mesh.push(line([a, at(i + 1, j)]))
            if (!t.grid && noise(i + 13, j + 91) > 0.42)
              mesh.push(line([a, at(i + 1, j + 1)]))
          }
        }
      }
    }
    return {
      land: shape(land),
      lake: shape(lake),
      bay: shape(bay),
      parks: parks.map(shape),
      rivers: rivers.map(line),
      roads: roads.map(line),
      rails: (region ? railways.slice(2, 3) : railways).map(line),
      mesh: mesh.join(' '),
    }
  }, [camera, width, height, region])
  const shown = placeLabels(
    labels
      .filter((l) => l.level === (region ? 'region' : 'city'))
      .map((l) => ({
        ...l,
        pt: project({ lat: l.at[0], lng: l.at[1] }, camera, width, height),
      })),
    width,
    height,
  )
  const wards =
    !region && camera.kmWide > 5 && camera.kmWide <= 30
      ? districts
          .map((d) => ({
            ...d,
            pt: project({ lat: d.at[0], lng: d.at[1] }, camera, width, height),
          }))
          .filter(
            (d) =>
              d.pt.x > 40 &&
              d.pt.x < width - 40 &&
              d.pt.y > 0 &&
              d.pt.y < height,
          )
      : []
  const townsShown =
    !region && camera.kmWide <= 5
      ? townNames
          .map((t) => ({
            ...t,
            pt: project({ lat: t.at[0], lng: t.at[1] }, camera, width, height),
          }))
          .filter(
            (t) =>
              t.pt.x > 30 &&
              t.pt.x < width - 30 &&
              t.pt.y > 0 &&
              t.pt.y < height,
          )
      : []
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', left: 0, top: 0, width, height }}
    >
      <Svg width={width} height={height} aria-hidden>
        {region ? (
          <>
            <Rect
              x={0}
              y={0}
              width={width}
              height={height}
              fill={colors.surface}
            />
            <Path
              d={paths.land}
              fill={colors.paper}
              stroke={colors.rule}
              strokeWidth={1}
            />
            <Path
              d={paths.lake}
              fill={colors.surface}
              stroke={colors.rule}
              strokeWidth={0.8}
            />
          </>
        ) : (
          <>
            <Rect
              x={0}
              y={0}
              width={width}
              height={height}
              fill={colors.paper}
            />
            <Path d={paths.bay} fill={colors.surface} />
            {paths.parks.map((d) => (
              <Path key={d} d={d} fill={colors.rule} fillOpacity={0.42} />
            ))}
            <Path
              d={paths.mesh}
              stroke={colors.rule}
              strokeWidth={0.9}
              strokeOpacity={0.55}
              strokeLinecap="round"
              fill="none"
            />
            {paths.roads.map((d) => (
              <Path
                key={`c-${d}`}
                d={d}
                stroke={colors.rule}
                strokeWidth={5.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            ))}
            {paths.roads.map((d) => (
              <Path
                key={`f-${d}`}
                d={d}
                stroke={colors.paper}
                strokeWidth={3.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            ))}
            {paths.rivers.map((d) => (
              <Path
                key={d}
                d={d}
                stroke={colors.surface}
                strokeWidth={4}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            ))}
            {paths.rivers.map((d) => (
              <Path
                key={`e-${d}`}
                d={d}
                stroke={colors.rule}
                strokeWidth={0.8}
                strokeLinejoin="round"
                fill="none"
              />
            ))}
          </>
        )}
        {paths.rails.map((d) => (
          <Path
            key={`r-${d}`}
            d={d}
            stroke={colors.inkSecondary}
            strokeWidth={region ? 2.2 : 3}
            strokeLinejoin="round"
            fill="none"
          />
        ))}
        {paths.rails.map((d) => (
          <Path
            key={`d-${d}`}
            d={d}
            stroke={colors.paper}
            strokeWidth={region ? 1 : 1.6}
            strokeDasharray={region ? '5 5' : '7 7'}
            strokeLinejoin="round"
            fill="none"
          />
        ))}
      </Svg>
      {wards.map((d) => (
        <RNText
          key={d.name}
          allowFontScaling={false}
          style={{
            position: 'absolute',
            left: d.pt.x - 50,
            top: d.pt.y - 8,
            width: 100,
            textAlign: 'center',
            ...fontOf('mincho', platform),
            fontSize: 12,
            letterSpacing: 4,
            color: colors.inkSecondary,
            opacity: 0.55,
          }}
        >
          {d.name}
        </RNText>
      ))}
      {townsShown.map((t) => (
        <RNText
          key={t.name}
          allowFontScaling={false}
          style={{
            position: 'absolute',
            left: t.pt.x - 50,
            top: t.pt.y - 7,
            width: 100,
            textAlign: 'center',
            ...fontOf('mincho', platform),
            fontSize: 11,
            letterSpacing: 3,
            color: colors.inkSecondary,
            opacity: 0.5,
          }}
        >
          {t.name}
        </RNText>
      ))}
      {shown.map((l) => (
        <RNText
          key={`${l.name}-${l.level}`}
          allowFontScaling={false}
          style={{
            position: 'absolute',
            left: l.pt.x + 5,
            top: l.pt.y + 3,
            ...fontOf('sans', platform),
            fontSize: region ? 11 : 10.5,
            letterSpacing: 0.5,
            color: colors.inkSecondary,
            textShadowColor: colors.paper,
            textShadowRadius: 3,
            textShadowOffset: { width: 0, height: 0 },
          }}
        >
          {l.name}
        </RNText>
      ))}
    </View>
  )
}

/**
 * Keeps the labels that fit on the map without running into each other (first come, first
 * kept; labels are listed by importance).
 * @param list - Labels with their screen points.
 * @param width - Map width.
 * @param height - Map height.
 * @returns Labels to draw.
 */
function placeLabels<T extends { name: string; pt: { x: number; y: number } }>(
  list: readonly T[],
  width: number,
  height: number,
): T[] {
  const boxes: { x: number; y: number; w: number }[] = []
  const out: T[] = []
  for (const l of list) {
    const w = [...l.name].length * 11 + 6
    const x = l.pt.x + 5
    const y = l.pt.y + 3
    if (x < -w || x > width || y < -14 || y > height) continue
    if (
      boxes.some((b) => x < b.x + b.w && b.x < x + w && Math.abs(b.y - y) < 14)
    )
      continue
    boxes.push({ x, y, w })
    out.push(l)
  }
  return out
}
