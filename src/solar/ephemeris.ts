// Ephemeris maths for the Solar System Explorer. Pure functions, no Three.js.
//
// Frames
//   ecliptic J2000:  x → vernal equinox, z → ecliptic north
//   scene:           X = x, Y = z (ecliptic north is "up"), Z = −y
// Units: kilometres in this module.

import { AU_KM, type KeplerElements } from '../data/solarSystem'

export type V3 = [number, number, number]

const D2R = Math.PI / 180
export const J2000 = 2451545.0

export const julianDate = (ms: number) => ms / 86_400_000 + 2440587.5

export const eclToScene = (x: number, y: number, z: number): V3 => [x, z, -y]

/** Solve Kepler's equation E − e·sin E = M (radians). Handles e up to ~0.999. */
export function solveKepler(M: number, e: number): number {
  M = ((M + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI
  let E = e < 0.8 ? M : Math.PI * Math.sign(M || 1)
  for (let k = 0; k < 50; k++) {
    const f = E - e * Math.sin(E) - M
    const d = f / (1 - e * Math.cos(E))
    E -= d
    if (Math.abs(d) < 1e-12) break
  }
  return E
}

/** Position in the orbital plane → ecliptic, given argument of perihelion ω, node Ω, inclination I (radians) */
function orbitalToEcliptic(xp: number, yp: number, w: number, node: number, inc: number): V3 {
  const cw = Math.cos(w), sw = Math.sin(w)
  const cO = Math.cos(node), sO = Math.sin(node)
  const cI = Math.cos(inc), sI = Math.sin(inc)
  const x = (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp
  const y = (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp
  const z = sw * sI * xp + cw * sI * yp
  return [x, y, z]
}

export interface ElementsAt {
  a: number // km
  e: number
  inc: number // rad
  node: number // rad
  w: number // argument of perihelion, rad
  M: number // mean anomaly, rad
}

/** Elements at Julian Date jd (JPL approximate-positions method for planets; tp-based for small bodies) */
export function elementsAt(o: KeplerElements, jd: number): ElementsAt {
  const T = (jd - J2000) / 36525
  const node = (o.node + (o.rates?.node ?? 0) * T) * D2R
  const peri = (o.peri + (o.rates?.peri ?? 0) * T) * D2R
  let M: number
  if (o.L !== undefined) {
    const L = (o.L + (o.rates?.L ?? 0) * T) * D2R
    M = L - peri
  } else {
    const n = (2 * Math.PI) / o.periodDays
    M = n * (jd - (o.tp ?? J2000))
  }
  return { a: o.a * AU_KM, e: o.e, inc: o.i * D2R, node, w: peri - node, M }
}

/** Heliocentric ecliptic position (km) */
export function keplerPosition(o: KeplerElements, jd: number): V3 {
  const el = elementsAt(o, jd)
  const E = solveKepler(el.M, el.e)
  const xp = el.a * (Math.cos(E) - el.e)
  const yp = el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E)
  return orbitalToEcliptic(xp, yp, el.w, el.node, el.inc)
}

/** Sampled orbit path (ecliptic km), `n` points around the full ellipse */
export function orbitPath(o: KeplerElements, jd: number, n = 256): V3[] {
  const el = elementsAt(o, jd)
  const pts: V3[] = []
  const b = el.a * Math.sqrt(1 - el.e * el.e)
  for (let k = 0; k <= n; k++) {
    // sample in eccentric anomaly so points cluster where curvature is high
    const E = (k / n) * 2 * Math.PI
    pts.push(orbitalToEcliptic(el.a * (Math.cos(E) - el.e), b * Math.sin(E), el.w, el.node, el.inc))
  }
  return pts
}

/**
 * Geocentric Moon, ecliptic of date (km). Low-precision series (Astronomical Almanac style),
 * accurate to roughly 0.3° in longitude — good enough for phase and position.
 */
export function moonGeocentric(jd: number): V3 {
  const d = jd - J2000
  const L = (218.316 + 13.176396 * d) * D2R
  const M = (134.963 + 13.064993 * d) * D2R
  const F = (93.272 + 13.22935 * d) * D2R
  const Ms = (357.529 + 0.98560028 * d) * D2R
  const D = (297.85 + 12.190749 * d) * D2R
  const lon =
    L +
    D2R *
      (6.289 * Math.sin(M) +
        1.274 * Math.sin(2 * D - M) +
        0.658 * Math.sin(2 * D) +
        0.214 * Math.sin(2 * M) -
        0.186 * Math.sin(Ms) -
        0.114 * Math.sin(2 * F))
  const lat = D2R * (5.128 * Math.sin(F) + 0.28 * Math.sin(M + F) + 0.277 * Math.sin(M - F))
  const dist = 385001 - 20905 * Math.cos(M) - 3699 * Math.cos(2 * D - M) - 2956 * Math.cos(2 * D)
  return [dist * Math.cos(lat) * Math.cos(lon), dist * Math.cos(lat) * Math.sin(lon), dist * Math.sin(lat)]
}

/** Lunar ascending node longitude (rad) — for drawing the Moon’s orbit plane */
export const moonNode = (jd: number) => (125.044 - 0.0529539 * (jd - J2000)) * D2R

/** Greenwich mean sidereal time, radians */
export function gmst(jd: number): number {
  const d = jd - J2000
  const T = d / 36525
  const deg = 280.46061837 + 360.98564736629 * d + 0.000387933 * T * T
  return (((deg % 360) + 360) % 360) * D2R
}

const OBLIQUITY = 23.43928 * D2R

/** Unit vector (scene) of a direction given as J2000 equatorial RA/Dec in degrees */
export function equatorialDirToScene(raDeg: number, decDeg: number): V3 {
  const ra = raDeg * D2R
  const dec = decDeg * D2R
  const xe = Math.cos(dec) * Math.cos(ra)
  const ye = Math.cos(dec) * Math.sin(ra)
  const ze = Math.sin(dec)
  // equatorial → ecliptic (rotate about x by −ε)
  const x = xe
  const y = ye * Math.cos(OBLIQUITY) + ze * Math.sin(OBLIQUITY)
  const z = -ye * Math.sin(OBLIQUITY) + ze * Math.cos(OBLIQUITY)
  return eclToScene(x, y, z)
}

export const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2])

/**
 * Body-fixed basis in scene coordinates: columns X (prime meridian at W = 0 lies along the
 * ascending node of the equator on the ecliptic), Y (north pole), Z = X × Y.
 */
export function equatorBasis(pole: V3): { x: V3; y: V3; z: V3 } {
  const up: V3 = [0, 1, 0]
  let n = cross(up, pole)
  if (len(n) < 1e-6) n = [1, 0, 0]
  n = norm(n)
  return { x: n, y: pole, z: cross(n, pole) }
}

/** Position of a point given in a plane basis (x, y = normal) at angle θ and radius r, inclination already in basis */
export function inBasis(b: { x: V3; y: V3; z: V3 }, lx: number, ly: number, lz: number): V3 {
  return [
    b.x[0] * lx + b.y[0] * ly + b.z[0] * lz,
    b.x[1] * lx + b.y[1] * ly + b.z[1] * lz,
    b.x[2] * lx + b.y[2] * ly + b.z[2] * lz,
  ]
}

/** Position on a satellite orbit (km, relative to the planet) in a reference plane basis */
export function satellitePosition(
  plane: { x: V3; y: V3; z: V3 },
  aKm: number,
  e: number,
  incDeg: number,
  periodDays: number,
  jd: number,
  phase0: number,
  node0 = 0,
): V3 {
  const M = phase0 + (2 * Math.PI * (jd - J2000)) / periodDays
  const E = solveKepler(M, e)
  const xp = aKm * (Math.cos(E) - e)
  const yp = aKm * Math.sqrt(1 - e * e) * Math.sin(E)
  const o = orbitalToEcliptic(xp, yp, 0, node0, incDeg * D2R) // in the plane's own (x, y, z=normal) coordinates
  // plane basis: x → plane.x, y → −plane.z (so that positive motion is counter-clockwise seen from plane.y), z (normal) → plane.y
  return inBasis(plane, o[0], o[2], -o[1])
}

export function satelliteOrbitPath(plane: { x: V3; y: V3; z: V3 }, aKm: number, e: number, incDeg: number, node0 = 0, n = 192): V3[] {
  const pts: V3[] = []
  const b = aKm * Math.sqrt(1 - e * e)
  for (let k = 0; k <= n; k++) {
    const E = (k / n) * 2 * Math.PI
    const o = orbitalToEcliptic(aKm * (Math.cos(E) - e), b * Math.sin(E), 0, node0, incDeg * D2R)
    pts.push(inBasis(plane, o[0], o[2], -o[1]))
  }
  return pts
}

/** Ecliptic plane basis in scene coordinates */
export const ECLIPTIC_BASIS = { x: [1, 0, 0] as V3, y: [0, 1, 0] as V3, z: [0, 0, 1] as V3 }

/** Selenographic/planetographic lat/lon (deg, east positive) → body-fixed unit vector matching three.js sphere UVs */
export function latLonToLocal(latDeg: number, lonDeg: number): V3 {
  const lat = latDeg * D2R
  const lon = lonDeg * D2R
  return [Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon)]
}

export function localToLatLon(v: V3): [number, number] {
  const l = len(v) || 1
  const lat = Math.asin(Math.max(-1, Math.min(1, v[1] / l))) / D2R
  const lon = Math.atan2(-v[2], v[0]) / D2R
  return [lat, lon]
}

/** Galactic longitude/latitude (radians) → solar-scene direction (via J2000 equatorial) */
const GAL_T = [
  [-0.0548755604, -0.873437090, -0.4838350155],
  [0.4941094279, -0.44482963, 0.7469822445],
  [-0.867666149, -0.1980763734, 0.4559837762],
]
export function galToSolarScene(l: number, b: number): V3 {
  const g = [Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)]
  const x = GAL_T[0][0] * g[0] + GAL_T[1][0] * g[1] + GAL_T[2][0] * g[2]
  const y = GAL_T[0][1] * g[0] + GAL_T[1][1] * g[1] + GAL_T[2][1] * g[2]
  const z = GAL_T[0][2] * g[0] + GAL_T[1][2] * g[1] + GAL_T[2][2] * g[2]
  const ra = (Math.atan2(y, x) * 180) / Math.PI
  const dec = (Math.asin(Math.max(-1, Math.min(1, z))) * 180) / Math.PI
  return equatorialDirToScene(ra, dec)
}
