// Universe data for the 3D explorer, separated from rendering.
//
// Directions are REAL: right ascension / declination (J2000) of each object.
// Distances are LOG-COMPRESSED so that a red dwarf 4 ly away and a quasar
// 10 billion ly away can share one navigable scene:  r = 40 · log10(1 + d[ly]).
// Procedural background stars and nebula clouds are illustrative only.

import { allObjects, getObject, systems, type AstroObject } from '../data'
import { starColor } from '../lib/color'

export type Vec3 = [number, number, number]
export type MarkerKind = 'star' | 'galaxy' | 'nebula' | 'black-hole' | 'cluster' | 'quasar' | 'supernova'

export const DISTANCE_SCALE = 40

export const sceneRadius = (ly: number) => (ly <= 0 ? 0 : DISTANCE_SCALE * Math.log10(1 + ly))

/** Equatorial coordinates → scene space. +Y points to the north celestial pole. */
export function toScene(raDeg: number, decDeg: number, r: number): Vec3 {
  const a = (raDeg * Math.PI) / 180
  const d = (decDeg * Math.PI) / 180
  return [r * Math.cos(d) * Math.cos(a), r * Math.sin(d), -r * Math.cos(d) * Math.sin(a)]
}

/** Galactic → equatorial rotation (transpose of the IAU J2000 matrix) */
const T = [
  [-0.0548755604, -0.873437090, -0.4838350155],
  [0.4941094279, -0.44482963, 0.7469822445],
  [-0.867666149, -0.1980763734, 0.4559837762],
]
/** Galactic longitude/latitude (radians) → scene direction (unit vector) */
export function galacticToScene(l: number, b: number): Vec3 {
  const g = [Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)]
  const ex = T[0][0] * g[0] + T[1][0] * g[1] + T[2][0] * g[2]
  const ey = T[0][1] * g[0] + T[1][1] * g[1] + T[2][1] * g[2]
  const ez = T[0][2] * g[0] + T[1][2] * g[1] + T[2][2] * g[2]
  // equatorial cartesian (x→RA 0, y→RA 90°, z→pole) to scene
  return [ex, ez, -ey]
}

export interface UniverseObject {
  id: string
  name: string
  kind: MarkerKind
  position: Vec3
  color: string
  /** visual scale of the marker in scene units */
  size: number
  systemId?: string
  /** always true here — positions come from real coordinates */
  real: true
  object: AstroObject
}

function luminosityNumber(text: string): number {
  const m = text.replace(/,/g, '').match(/[\d.]+/)
  if (!m) return 1000
  let v = parseFloat(m[0])
  if (/million/i.test(text)) v *= 1e6
  return v
}

function kindFor(o: AstroObject): MarkerKind {
  if (o.category === 'star') return 'star'
  if (o.category === 'galaxy') return 'galaxy'
  if (o.category === 'cosmic') {
    switch (o.cosmicKind) {
      case 'black-hole':
        return 'black-hole'
      case 'star-cluster':
        return 'cluster'
      case 'quasar':
        return 'quasar'
      case 'supernova':
        return 'supernova'
      default:
        return 'nebula'
    }
  }
  return 'star'
}

function build(): UniverseObject[] {
  const out: UniverseObject[] = []
  for (const o of allObjects) {
    if (o.category === 'planet' || o.category === 'constellation') continue
    if (o.category === 'cosmic' && o.inExplorer === false) continue
    const isSun = o.id === 'sun'
    if (!isSun && (o.ra === undefined || o.dec === undefined || o.distanceLy === undefined)) continue
    const kind = kindFor(o)
    const position: Vec3 = isSun ? [0, 0, 0] : toScene(o.ra!, o.dec!, sceneRadius(o.distanceLy!))
    let color = '#f5f3ff'
    let size = 2
    if (o.category === 'star') {
      color = o.visual.color ?? starColor(o.temperatureK)
      size = Math.min(4.6, Math.max(0.8, 1.25 + 0.42 * Math.log10(luminosityNumber(o.luminosity))))
    } else if (o.category === 'galaxy') {
      color = '#c9b8ff'
      size = o.id === 'andromeda' ? 26 : 14
    } else if (o.category === 'cosmic') {
      color = o.visual.palette?.[0] ?? '#ff8fc7'
      size = kind === 'nebula' ? 7 : kind === 'cluster' ? 6 : kind === 'quasar' ? 7 : kind === 'black-hole' ? 5 : 5
      if (o.id === 'carina-nebula') size = 12
    }
    out.push({ id: o.id, name: o.name, kind, position, color, size, systemId: o.category === 'star' ? o.systemId : undefined, real: true, object: o })
  }
  return out
}

export const universe: UniverseObject[] = build()
const byId = new Map(universe.map((u) => [u.id, u]))
export const getUniverseObject = (id: string | null | undefined) => (id ? byId.get(id) : undefined)

/** Planets of planetary systems that can be selected inside the explorer */
export const systemPlanetIndex = new Map(
  systems.flatMap((s) => s.planets.map((p) => [p.id, { system: s, planet: p }] as const)),
)

/** Every encyclopedia id that the explorer can show or open a panel for */
export function explorerCanShow(id: string): boolean {
  return byId.has(id) || systemPlanetIndex.has(id) || id === 'milky-way'
}

export const HOME_POSITION: Vec3 = [0, 16, 58]
export const HOME_TARGET: Vec3 = [0, 0, 0]

/** Autopilot tour, in order */
export const TOUR = ['sirius', 'betelgeuse', 'orion-nebula', 'rigel', 'pleiades', 'vega', 'polaris', 'sagittarius-a-star', 'andromeda', 'trappist-1', 'sun']

/** Orbit layout of a planetary system in scene units */
export function systemLayout(systemId: string) {
  const s = systems.find((x) => x.id === systemId)
  if (!s) return undefined
  const amax = Math.max(...s.planets.map((p) => p.semiMajorAU))
  const pmin = Math.min(...s.planets.map((p) => p.periodDays))
  const planets = s.planets.map((p, i) => {
    const orbit = s.planets.length === 1 ? 6 : 2.4 + 13 * Math.pow(p.semiMajorAU / amax, 0.42)
    const gas = p.preset === 'gas' || (p.radiusEarth ?? 0) > 3
    const radius = s.sizesMeasured && p.radiusEarth ? 0.12 + 0.1 * Math.sqrt(p.radiusEarth) : gas ? 0.42 : 0.22
    const omega = 0.9 / Math.sqrt(p.periodDays / pmin)
    return { planet: p, orbit, radius, omega, phase: (i * 2.39996) % (Math.PI * 2) }
  })
  const extent = Math.max(...planets.map((p) => p.orbit))
  return { system: s, planets, extent }
}

/** Where the camera should go to look at an object */
export function approachFor(id: string, cameraPos: Vec3, withSystem: boolean): { to: Vec3; target: Vec3 } | undefined {
  const sp = systemPlanetIndex.get(id)
  if (sp) {
    const host = byId.get(sp.system.starId)
    if (!host) return undefined
    return approachFor(host.id, cameraPos, true)
  }
  const u = byId.get(id)
  if (!u) return undefined
  const P = u.position
  let dist: number
  const layout = u.systemId ? systemLayout(u.systemId) : undefined
  if (withSystem && layout) dist = layout.extent * 2.1 + 4
  else if (u.kind === 'star') dist = 7 + u.size * 2.5
  else if (u.kind === 'galaxy') dist = u.size * 2.4
  else dist = u.size * 3 + 6
  // approach from the side the camera is on, lifted for a three-quarter view
  let dx = cameraPos[0] - P[0]
  let dy = cameraPos[1] - P[1]
  let dz = cameraPos[2] - P[2]
  let len = Math.hypot(dx, dy, dz)
  if (len < 1e-3) {
    dx = 0
    dy = 0.3
    dz = 1
    len = Math.hypot(dx, dy, dz)
  }
  dx /= len
  dy /= len
  dz /= len
  const lift = withSystem && layout ? 0.6 : 0.25
  dy = dy * 0.4 + lift
  const l2 = Math.hypot(dx, dy, dz)
  const to: Vec3 = [P[0] + (dx / l2) * dist, P[1] + (dy / l2) * dist, P[2] + (dz / l2) * dist]
  return { to, target: P }
}

export function areaName(pos: Vec3, activeSystem: string | null): string {
  if (activeSystem) return systems.find((s) => s.id === activeSystem)?.name ?? 'Star system'
  let best: UniverseObject | undefined
  let bd = Infinity
  for (const u of universe) {
    const d = Math.hypot(u.position[0] - pos[0], u.position[1] - pos[1], u.position[2] - pos[2])
    if (d < bd) {
      bd = d
      best = u
    }
  }
  if (best && bd < Math.max(14, best.size * 2.2)) return `Near ${best.name}`
  const r = Math.hypot(pos[0], pos[1], pos[2])
  if (r < 75) return 'Solar neighbourhood'
  if (r < 190) return 'Milky Way disk'
  if (r < 300) return 'Local Group'
  return 'Deep universe'
}

export const objectForPanel = (id: string) => getObject(id)
