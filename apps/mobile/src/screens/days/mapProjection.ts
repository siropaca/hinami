import type { GeoPoint, MapCamera, MapPlaceVM } from './types'

/** Kilometers per degree of latitude. */
const kmPerLat = 110.95

/**
 * Kilometers per degree of longitude at a latitude.
 * @param lat - Latitude.
 * @returns Kilometers.
 */
function kmPerLng(lat: number): number {
  return 111.32 * Math.cos((lat * Math.PI) / 180)
}

/** A point on the screen. */
export interface ScreenPoint {
  readonly x: number
  readonly y: number
}

/**
 * Projects a point onto the map (a local flat projection; fine for a stand-in).
 * @param p - The point.
 * @param cam - Camera.
 * @param w - Map width.
 * @param h - Map height.
 * @returns Screen position.
 */
export function project(
  p: GeoPoint,
  cam: MapCamera,
  w: number,
  h: number,
): ScreenPoint {
  const pxPerKm = w / cam.kmWide
  return {
    x: w / 2 + (p.lng - cam.center.lng) * kmPerLng(cam.center.lat) * pxPerKm,
    y: h / 2 - (p.lat - cam.center.lat) * kmPerLat * pxPerKm,
  }
}

/**
 * Moves the camera by a drag on the screen.
 * @param cam - Camera.
 * @param dx - Drag right, in points.
 * @param dy - Drag down, in points.
 * @param w - Map width.
 * @returns The moved camera.
 */
export function panned(
  cam: MapCamera,
  dx: number,
  dy: number,
  w: number,
): MapCamera {
  const kmPerPx = cam.kmWide / w
  return {
    kmWide: cam.kmWide,
    center: {
      lat: cam.center.lat + (dy * kmPerPx) / kmPerLat,
      lng: cam.center.lng - (dx * kmPerPx) / kmPerLng(cam.center.lat),
    },
  }
}

/**
 * The visible area of the camera, with a margin.
 * @param cam - Camera.
 * @param w - Map width.
 * @param h - Map height.
 * @param margin - Extra share of the size on each side.
 * @returns South, west, north and east edges.
 */
export function boundsOf(
  cam: MapCamera,
  w: number,
  h: number,
  margin = 0.25,
): { south: number; west: number; north: number; east: number } {
  const halfLng = (cam.kmWide / 2 / kmPerLng(cam.center.lat)) * (1 + margin)
  const halfLat = ((cam.kmWide * (h / w)) / 2 / kmPerLat) * (1 + margin)
  return {
    south: cam.center.lat - halfLat,
    north: cam.center.lat + halfLat,
    west: cam.center.lng - halfLng,
    east: cam.center.lng + halfLng,
  }
}

/** Pins closer than this many points are gathered into one. */
export const clusterRadius = 50

/** A pin on the screen: one place, or near places gathered as the map zooms out. */
export interface PinCluster {
  readonly key: string
  readonly places: readonly MapPlaceVM[]
  readonly x: number
  readonly y: number
  readonly count: number
  readonly lead: MapPlaceVM
}

/**
 * Gathers places that would overlap on the screen (近いピンは、縮めるとまとまる). The place with
 * the most meals leads and keeps its position.
 * @param places - Places, most meals first.
 * @param cam - Camera.
 * @param w - Map width.
 * @param h - Map height.
 * @returns Pins.
 */
export function clusterPins(
  places: readonly MapPlaceVM[],
  cam: MapCamera,
  w: number,
  h: number,
): PinCluster[] {
  const out: {
    lead: MapPlaceVM
    x: number
    y: number
    members: MapPlaceVM[]
  }[] = []
  for (const p of places) {
    const pt = project(p.at, cam, w, h)
    const near = out.find(
      (c) => Math.hypot(c.x - pt.x, c.y - pt.y) < clusterRadius,
    )
    if (near) near.members.push(p)
    else out.push({ lead: p, x: pt.x, y: pt.y, members: [p] })
  }
  return out.map((c) => ({
    key: c.members.map((m) => m.key).join(','),
    places: c.members,
    x: c.x,
    y: c.y,
    count: c.members.reduce((n, m) => n + m.count, 0),
    lead: c.members.reduce((a, b) => (b.latestAt > a.latestAt ? b : a)),
  }))
}

/**
 * The middle of some places.
 * @param places - Places.
 * @returns Their center.
 */
export function centerOf(places: readonly MapPlaceVM[]): GeoPoint {
  const n = Math.max(1, places.length)
  return {
    lat: places.reduce((a, p) => a + p.at.lat, 0) / n,
    lng: places.reduce((a, p) => a + p.at.lng, 0) / n,
  }
}

/**
 * A camera that shows every point.
 * @param points - Points to fit.
 * @param aspect - Width over height of the map.
 * @param fallback - Center when there is no point.
 * @returns Camera.
 */
export function fitCamera(
  points: readonly GeoPoint[],
  aspect: number,
  fallback: GeoPoint,
): MapCamera {
  if (points.length === 0) return { center: fallback, kmWide: 11 }
  const lats = points.map((p) => p.lat)
  const lngs = points.map((p) => p.lng)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const minLng = Math.min(...lngs)
  const maxLng = Math.max(...lngs)
  const center = { lat: (minLat + maxLat) / 2, lng: (minLng + maxLng) / 2 }
  const wide = (maxLng - minLng) * kmPerLng(center.lat)
  const tall = (maxLat - minLat) * kmPerLat
  return {
    center,
    kmWide: Math.max(3, Math.max(wide, tall * aspect) * 1.5 + 2),
  }
}
