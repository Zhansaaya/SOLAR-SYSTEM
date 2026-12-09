// Runtime world model of the Solar System Explorer (no React, no Three.js).
//
// Scene unit: 1 unit = 1,000 km, in both scale modes.
//   REAL SCALE         — true radii and true distances.
//   EXPLORATION SCALE  — true radii (sizes keep their real proportions) but distances compressed:
//                        planets  r' = 2,500 + 8,000·√(r / 1 AU) units, same direction as reality
//                        moons    true distance up to 2,000 units; beyond that 2,000 + 20·√(excess)
//
// The camera always sits at the scene origin: every object is drawn at (world − camera), which keeps
// float precision perfect even 4.5 billion km from the Sun ("floating origin").

import { bodyById, solarBodies, AU_KM, type SolarBody } from '../data/solarSystem'
import { moons } from '../data/moons'
import type { MoonObject } from '../data/types'
import {
  ECLIPTIC_BASIS,
  cross,
  eclToScene,
  equatorBasis,
  equatorialDirToScene,
  gmst,
  julianDate,
  keplerPosition,
  moonGeocentric,
  moonNode,
  norm,
  satellitePosition,
  type V3,
} from './ephemeris'

export type ScaleMode = 'exploration' | 'real'
export const KM = 1 / 1000 // km → scene units

export const world = {
  /** simulation time, ms since 1970 (UTC) */
  t: Date.now(),
  jd: julianDate(Date.now()),
  mode: 'exploration' as ScaleMode,
  /** camera world position in scene units (double precision) */
  cam: [0, 40, 120] as V3,
  /** world positions of every body this frame */
  pos: new Map<string, V3>(),
  /** body-fixed (rotating) bases (scene) this frame */
  basis: new Map<string, { x: V3; y: V3; z: V3 }>(),
  /** non-rotating equatorial bases, used to orbit giant planets without spinning with them */
  ibasis: new Map<string, { x: V3; y: V3; z: V3 }>(),
  speed: 0,
}

// ------------------------------------------------------------------ scaling

export function planetDistance(rKm: number, mode: ScaleMode) {
  const units = rKm * KM
  if (mode === 'real') return units
  return 2500 + 8000 * Math.sqrt(rKm / AU_KM)
}

export function moonDistance(aKm: number, mode: ScaleMode) {
  const units = aKm * KM
  if (mode === 'real' || units <= 2000) return units
  return 2000 + 20 * Math.sqrt(units - 2000)
}

export const isMoonCompressed = (aKm: number, mode: ScaleMode) => mode === 'exploration' && aKm * KM > 2000

/** apply the radial scale law to a heliocentric scene vector given in km */
export function scaleHelio(vKm: V3, mode: ScaleMode): V3 {
  const r = Math.hypot(vKm[0], vKm[1], vKm[2])
  if (r === 0) return [0, 0, 0]
  const k = planetDistance(r, mode) / r
  return [vKm[0] * k, vKm[1] * k, vKm[2] * k]
}

// ------------------------------------------------------------------ orientation

const poleCache = new Map<string, V3>()
export function poleOf(b: SolarBody): V3 {
  let p = poleCache.get(b.id)
  if (!p) {
    p = b.poleRA !== undefined && b.poleDec !== undefined ? equatorialDirToScene(b.poleRA, b.poleDec) : [0, 1, 0]
    poleCache.set(b.id, p)
  }
  return p
}

export function planeOf(m: MoonObject): { x: V3; y: V3; z: V3 } {
  if (m.orbitFrame === 'ecliptic') return ECLIPTIC_BASIS
  const parent = bodyById.get(m.parent)
  return parent ? equatorBasis(poleOf(parent)) : ECLIPTIC_BASIS
}

type Basis = { x: V3; y: V3; z: V3 }

/** rotate a basis about its own Y axis by angle W, writing into `out` (no allocation) */
function spinInto(b: Basis, W: number, out: Basis) {
  const c = Math.cos(W)
  const s = Math.sin(W)
  // x' = x cos W − z sin W ;  z' = x sin W + z cos W   (east longitudes move toward −Z)
  for (let i = 0; i < 3; i++) {
    const bx = b.x[i]
    const bz = b.z[i]
    out.x[i] = bx * c - bz * s
    out.z[i] = bx * s + bz * c
    out.y[i] = b.y[i]
  }
  return out
}

const newBasis = (): Basis => ({ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] })

/** write a position into the reusable array stored for `id` */
function setPos(id: string, x: number, y: number, z: number) {
  let p = world.pos.get(id)
  if (!p) {
    p = [0, 0, 0]
    world.pos.set(id, p)
  }
  p[0] = x
  p[1] = y
  p[2] = z
  return p
}
function basisSlot(map: Map<string, Basis>, id: string) {
  let b = map.get(id)
  if (!b) {
    b = newBasis()
    map.set(id, b)
  }
  return b
}

// ------------------------------------------------------------------ positions

const moonPhase = new Map(moons.map((m, i) => [m.id, (i * 2.39996323) % (Math.PI * 2)]))
// orientation frames that never change (pole directions are fixed in J2000)
const bodyEquator = new Map<string, Basis>()
const moonPlane = new Map<string, Basis>()
const moonEquator = new Map<string, Basis>()
const equatorOfBody = (b: SolarBody) => {
  let e = bodyEquator.get(b.id)
  if (!e) bodyEquator.set(b.id, (e = equatorBasis(poleOf(b))))
  return e
}
const planeOfCached = (m: MoonObject) => {
  let e = moonPlane.get(m.id)
  if (!e) moonPlane.set(m.id, (e = planeOf(m)))
  return e
}
const equatorOfMoon = (m: MoonObject) => {
  let e = moonEquator.get(m.id)
  if (!e) moonEquator.set(m.id, (e = equatorBasis(planeOfCached(m).y)))
  return e
}

/** Recompute every position and body frame for the current world.t and world.mode */
export function updateWorld() {
  const jd = julianDate(world.t)
  world.jd = jd
  const mode = world.mode
  setPos('sun', 0, 0, 0)
  const hours = (jd - 2451545) * 24
  for (const b of solarBodies) {
    if (b.orbit) {
      const e = keplerPosition(b.orbit, jd)
      const sc = scaleHelio(eclToScene(e[0], e[1], e[2]), mode)
      setPos(b.id, sc[0], sc[1], sc[2])
    }
    const base = equatorOfBody(b)
    world.ibasis.set(b.id, base)
    let W = 0
    if (b.id === 'earth') W = gmst(jd)
    else if (b.rotationHours) W = ((hours / b.rotationHours) % 1) * Math.PI * 2
    spinInto(base, W, basisSlot(world.basis, b.id))
  }
  // satellites
  for (const m of moons) {
    const parentPos = world.pos.get(m.parent)
    if (!parentPos) continue
    let rx: number, ry: number, rz: number
    if (m.id === 'moon') {
      const g = moonGeocentric(jd)
      const s = eclToScene(g[0], g[1], g[2])
      const r = Math.hypot(s[0], s[1], s[2])
      const k = moonDistance(r, mode) / r
      rx = s[0] * k
      ry = s[1] * k
      rz = s[2] * k
    } else {
      const plane = planeOfCached(m)
      const p = satellitePosition(plane, m.semiMajorAxisKm, m.eccentricity, m.inclinationDeg, m.orbitalPeriodDays, jd, moonPhase.get(m.id) ?? 0)
      const r = Math.hypot(p[0], p[1], p[2])
      const k = moonDistance(r, mode) / r
      rx = p[0] * k
      ry = p[1] * k
      rz = p[2] * k
    }
    setPos(m.id, parentPos[0] + rx, parentPos[1] + ry, parentPos[2] + rz)
    // tidally locked moons keep their prime meridian (+X) pointed at the planet
    if (m.rotation === 'sync') {
      const toParent = norm([-rx, -ry, -rz])
      const plane = m.id === 'moon' ? ECLIPTIC_BASIS : planeOfCached(m)
      const xz = cross(toParent, plane.y)
      const y = norm(cross(xz, toParent))
      const out = basisSlot(world.basis, m.id)
      const z = cross(toParent, y)
      for (let i = 0; i < 3; i++) {
        out.x[i] = toParent[i]
        out.y[i] = y[i]
        out.z[i] = z[i]
      }
      world.ibasis.set(m.id, out)
    } else {
      const eq = equatorOfMoon(m)
      const W = typeof m.rotation === 'number' ? ((hours / m.rotation) % 1) * Math.PI * 2 : 0
      spinInto(eq, W, basisSlot(world.basis, m.id))
      world.ibasis.set(m.id, eq)
    }
  }
}

export const lunarNodeAt = () => moonNode(world.jd)

// ------------------------------------------------------------------ catalogue of everything selectable

export interface Selectable {
  id: string
  name: string
  ru: string
  kind: 'star' | 'planet' | 'dwarf-planet' | 'moon' | 'asteroid' | 'comet'
  radiusKm: number
  parent: string | null
  color: string
}

export const selectables: Selectable[] = [
  ...solarBodies.map((b) => ({ id: b.id, name: b.name, ru: b.ru, kind: b.kind, radiusKm: b.radiusKm, parent: b.parent, color: b.color })),
  ...moons.map((m) => ({ id: m.id, name: m.name, ru: m.ru, kind: 'moon' as const, radiusKm: m.radiusKm, parent: m.parent, color: '#bdb8ae' })),
]
export const selectableById = new Map(selectables.map((s) => [s.id, s]))

export const radiusUnits = (id: string) => (selectableById.get(id)?.radiusKm ?? 1) * KM

/** relative position (scene) of a body to the camera */
export function rel(id: string, out: V3 = [0, 0, 0]): V3 {
  const p = world.pos.get(id)
  if (!p) return out
  out[0] = p[0] - world.cam[0]
  out[1] = p[1] - world.cam[1]
  out[2] = p[2] - world.cam[2]
  return out
}

/** distance from the camera to a body's surface, scene units */
export function surfaceDistance(id: string) {
  const p = world.pos.get(id)
  if (!p) return Infinity
  return Math.hypot(p[0] - world.cam[0], p[1] - world.cam[1], p[2] - world.cam[2]) - radiusUnits(id)
}

/** nearest body surface to the camera (used to adapt flight speed) */
export function nearestSurface(): { id: string; d: number } {
  let best = { id: 'sun', d: Infinity }
  for (const s of selectables) {
    const d = surfaceDistance(s.id)
    if (d < best.d) best = { id: s.id, d }
  }
  return best
}
