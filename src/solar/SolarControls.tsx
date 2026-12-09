import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useSolar, TIME_RATES } from './store'
import { nearestSurface, radiusUnits, selectableById, updateWorld, world } from './world'
import { latLonToLocal, localToLatLon, type V3 } from './ephemeris'
import { bodyById } from '../data/solarSystem'
import { easeInOutCubic, clamp } from '../lib/random'
import { prefersReducedMotion } from '../lib/hooks'

export const solarNav = {
  mode: 'orbit' as 'orbit' | 'free',
  altitudeKm: 0,
  flying: false,
  speedLevel: 2,
}

// limits of the JPL approximate-position tables (1800–2050 AD)
const T_MIN = Date.UTC(1800, 0, 1)
const T_MAX = Date.UTC(2050, 0, 1)
const FREE_SPEED = [0.15, 0.4, 1, 2.5, 6]

const m4 = new THREE.Matrix4()
const qTmp = new THREE.Quaternion()
const vA = new THREE.Vector3()
const vB = new THREE.Vector3()
const UPV = new THREE.Vector3()
const eul = new THREE.Euler(0, 0, 0, 'YXZ')

/** Earth (atlas) and tidally locked moons are orbited in their rotating frame, everything else in a non-spinning one */
const corotating = (id: string) => id === 'earth' || !!world.ibasis.get(id) && world.ibasis.get(id) === world.basis.get(id)
const frameOf = (id: string) => (corotating(id) ? world.basis.get(id) : world.ibasis.get(id))

function basisToWorld(id: string, local: V3): V3 {
  const b = frameOf(id)
  if (!b) return local
  return [
    b.x[0] * local[0] + b.y[0] * local[1] + b.z[0] * local[2],
    b.x[1] * local[0] + b.y[1] * local[1] + b.z[1] * local[2],
    b.x[2] * local[0] + b.y[2] * local[1] + b.z[2] * local[2],
  ]
}
function worldToBasis(id: string, v: V3): V3 {
  const b = frameOf(id)
  if (!b) return v
  return [
    b.x[0] * v[0] + b.x[1] * v[1] + b.x[2] * v[2],
    b.y[0] * v[0] + b.y[1] * v[1] + b.y[2] * v[2],
    b.z[0] * v[0] + b.z[1] * v[1] + b.z[2] * v[2],
  ]
}

/** spherical interpolation of unit directions (stable even for nearly opposite vectors) */
function slerpDir(a: V3, b: V3, t: number): V3 {
  const dot = clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)
  const om = Math.acos(dot)
  if (om < 1e-4) return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
  let axisDir: V3 | null = null
  if (Math.PI - om < 1e-3) {
    // opposite: rotate around any axis perpendicular to a
    const ref: V3 = Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
    const c: V3 = [a[1] * ref[2] - a[2] * ref[1], a[2] * ref[0] - a[0] * ref[2], a[0] * ref[1] - a[1] * ref[0]]
    const l = Math.hypot(c[0], c[1], c[2])
    axisDir = [c[0] / l, c[1] / l, c[2] / l]
    const ang = Math.PI * t
    return [a[0] * Math.cos(ang) + axisDir[0] * Math.sin(ang), a[1] * Math.cos(ang) + axisDir[1] * Math.sin(ang), a[2] * Math.cos(ang) + axisDir[2] * Math.sin(ang)]
  }
  const s = Math.sin(om)
  const wa = Math.sin((1 - t) * om) / s
  const wb = Math.sin(t * om) / s
  return [a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb]
}

/** quaternion that looks from the origin along `dir` with `up` */
function lookQuat(dir: V3, up: V3, out: THREE.Quaternion) {
  vA.set(0, 0, 0)
  vB.set(dir[0], dir[1], dir[2])
  UPV.set(up[0], up[1], up[2])
  m4.lookAt(vA, vB, UPV)
  return out.setFromRotationMatrix(m4)
}

/** sensible default viewing distance for a body (centre distance, scene units) */
export function defaultDistance(id: string) {
  const R = radiusUnits(id)
  const sb = bodyById.get(id)
  if (sb?.rings && id === 'saturn') return R * 5.2
  if (id === 'sun') return R * 3.2
  if (sb?.kind === 'comet') return Math.max(0.05, R * 30)
  return Math.max(R * 3.1, R + 0.03)
}

export default function SolarControls() {
  const { camera, gl } = useThree()
  const cam = camera as THREE.PerspectiveCamera
  const keys = useRef(new Set<string>())
  const orbit = useRef({ lat: 20, lon: 0, dist: 30, tlat: 20, tlon: 0, tdist: 30 })
  const look = useRef({ yaw: 0, pitch: 0, tyaw: 0, tpitch: 0 })
  const vel = useRef<V3>([0, 0, 0])
  const flight = useRef<null | {
    id: string
    o0: V3
    lat: number
    lon: number
    dist: number
    q0: THREE.Quaternion
    t: number
    duration: number
  }>(null)
  const lastCam = useRef<V3>([...world.cam])
  const reduced = useRef(prefersReducedMotion())
  const flightReq = useSolar((s) => s.flight)
  const fovTarget = useRef(50)

  // ---------------------------------------------------------------- flights
  useEffect(() => {
    if (!flightReq) return
    updateWorld()
    const id = flightReq.id
    const C = world.pos.get(id)
    if (!C) return
    const R = radiusUnits(id)
    let lat = flightReq.lat
    let lon = flightReq.lon
    let dist = flightReq.altitude !== undefined ? R * (1 + flightReq.altitude) : defaultDistance(id)
    if (lat === undefined || lon === undefined) {
      // approach over the sunlit side, slightly off the sub-solar point
      const toSun: V3 = [-C[0], -C[1], -C[2]]
      const l = Math.hypot(toSun[0], toSun[1], toSun[2]) || 1
      const local = worldToBasis(id, [toSun[0] / l, toSun[1] / l, toSun[2] / l])
      const [sLat, sLon] = localToLatLon(local)
      lat = clamp(sLat + 18, -70, 70)
      lon = sLon - 40
    }
    if (id === 'sun') dist = defaultDistance('sun')
    const o0: V3 = [world.cam[0] - C[0], world.cam[1] - C[1], world.cam[2] - C[2]]
    const startD = Math.hypot(o0[0], o0[1], o0[2])
    const ratio = Math.max(1, startD / dist)
    flight.current = {
      id,
      o0,
      lat,
      lon,
      dist,
      q0: cam.quaternion.clone(),
      t: 0,
      duration: reduced.current ? 0.4 : clamp(1.6 + Math.log10(ratio) * 0.75, 1.6, 6.5),
    }
    solarNav.flying = true
    solarNav.mode = 'orbit'
  }, [flightReq, cam])

  // ---------------------------------------------------------------- input
  useEffect(() => {
    const el = gl.domElement
    const pointers = new Map<number, { x: number; y: number }>()
    let pinch = 0
    const typing = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')
    }
    const toFree = () => {
      if (solarNav.mode === 'free') return
      solarNav.mode = 'free'
      flight.current = null
      solarNav.flying = false
      eul.setFromQuaternion(cam.quaternion, 'YXZ')
      look.current = { yaw: eul.y, pitch: eul.x, tyaw: eul.y, tpitch: eul.x }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (typing(e)) return
      const k = e.code
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyQ', 'KeyE'].includes(k)) {
        if (k === 'Space') e.preventDefault()
        keys.current.add(k)
        toFree()
      } else if (k.startsWith('Arrow')) {
        e.preventDefault()
        keys.current.add(k)
      }
    }
    const onKeyUp = (e: KeyboardEvent) => keys.current.delete(e.code)
    const onBlur = () => keys.current.clear()
    const zoom = (factor: number) => {
      const o = orbit.current
      const id = useSolar.getState().focusId
      const R = radiusUnits(id)
      const minD = R + Math.max(R * 0.006, 0.02)
      o.tdist = clamp(R + (o.tdist - R) * factor, minD, Math.max(R * 600, 5e5))
    }
    const onDown = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]
        pinch = Math.hypot(a.x - b.x, a.y - b.y)
      }
    }
    const onMove = (e: PointerEvent) => {
      const p = pointers.get(e.pointerId)
      if (!p) return
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      p.x = e.clientX
      p.y = e.clientY
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (pinch > 0 && solarNav.mode === 'orbit') zoom(pinch / d)
        pinch = d
        return
      }
      if (flight.current) return
      if (solarNav.mode === 'orbit') {
        const o = orbit.current
        const R = radiusUnits(useSolar.getState().focusId)
        const k = clamp(((o.dist - R) / R) * 0.22, 0.0015, 0.35) * (e.pointerType === 'touch' ? 1.5 : 1)
        o.tlon -= dx * k
        o.tlat = clamp(o.tlat + dy * k, -88, 88)
      } else {
        const sens = 0.0032 * (cam.fov / 60)
        look.current.tyaw -= dx * sens
        look.current.tpitch = clamp(look.current.tpitch - dy * sens, -1.5, 1.5)
      }
    }
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId)
      if (pointers.size < 2) pinch = 0
    }
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      if (solarNav.mode === 'orbit') zoom(Math.exp(e.deltaY * 0.0011))
      else fovTarget.current = clamp(fovTarget.current + e.deltaY * 0.02, 20, 80)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    el.addEventListener('wheel', onWheel, { passive: false })
    el.style.touchAction = 'none'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      el.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      el.removeEventListener('wheel', onWheel)
    }
  }, [gl, cam])

  // ---------------------------------------------------------------- frame
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const st = useSolar.getState()

    // 1. simulation clock
    if (!st.paused) {
      const rate = TIME_RATES[st.rateIndex].v * (st.reverse ? -1 : 1)
      world.t = clamp(world.t + dt * 1000 * rate, T_MIN, T_MAX)
    }
    world.mode = st.mode
    updateWorld()

    const id = st.focusId
    const C = world.pos.get(id) ?? [0, 0, 0]
    const R = radiusUnits(id)
    const f = flight.current

    if (f) {
      // 2a. cinematic flight relative to the (moving) target
      f.t = Math.min(1, f.t + dt / f.duration)
      const k = easeInOutCubic(f.t)
      const endDir = basisToWorld(f.id, latLonToLocal(f.lat, f.lon))
      const d0 = Math.hypot(f.o0[0], f.o0[1], f.o0[2]) || 1
      const dir0: V3 = [f.o0[0] / d0, f.o0[1] / d0, f.o0[2] / d0]
      // direction: normalized lerp (slerp-like), distance: logarithmic
      const dir = slerpDir(dir0, endDir, k)
      const dl = Math.hypot(dir[0], dir[1], dir[2]) || 1
      const dist = Math.exp(Math.log(d0) + (Math.log(f.dist) - Math.log(d0)) * k)
      const Cf = world.pos.get(f.id) ?? C
      world.cam = [Cf[0] + (dir[0] / dl) * dist, Cf[1] + (dir[1] / dl) * dist, Cf[2] + (dir[2] / dl) * dist]
      const up = world.basis.get(f.id)?.y ?? [0, 1, 0]
      lookQuat([Cf[0] - world.cam[0], Cf[1] - world.cam[1], Cf[2] - world.cam[2]], up, qTmp)
      cam.quaternion.slerpQuaternions(f.q0, qTmp, easeInOutCubic(Math.min(1, f.t * 2.2)))
      if (f.t >= 1) {
        flight.current = null
        solarNav.flying = false
        orbit.current = { lat: f.lat, lon: f.lon, dist: f.dist, tlat: f.lat, tlon: f.lon, tdist: f.dist }
        solarNav.mode = 'orbit'
      }
    } else if (solarNav.mode === 'orbit') {
      // 2b. orbit the focus body in its rotating (body-fixed) frame
      const o = orbit.current
      const K = keys.current
      const R0 = R
      const step = clamp(((o.dist - R0) / R0) * 40, 0.05, 60) * dt
      if (K.has('ArrowLeft')) o.tlon -= step
      if (K.has('ArrowRight')) o.tlon += step
      if (K.has('ArrowUp')) o.tlat = clamp(o.tlat + step, -88, 88)
      if (K.has('ArrowDown')) o.tlat = clamp(o.tlat - step, -88, 88)
      const s = 1 - Math.exp(-dt * 7)
      o.lat += (o.tlat - o.lat) * s
      o.lon += (o.tlon - o.lon) * s
      o.dist = Math.exp(Math.log(o.dist) + (Math.log(o.tdist) - Math.log(o.dist)) * s)
      const dir = basisToWorld(id, latLonToLocal(o.lat, o.lon))
      world.cam = [C[0] + dir[0] * o.dist, C[1] + dir[1] * o.dist, C[2] + dir[2] * o.dist]
      const up = world.basis.get(id)?.y ?? [0, 1, 0]
      lookQuat([-dir[0], -dir[1], -dir[2]], up, cam.quaternion)
    } else {
      // 2c. free flight, speed scaled by the distance to the nearest surface
      const L = look.current
      const ls = 1 - Math.exp(-dt * 14)
      L.yaw += (L.tyaw - L.yaw) * ls
      L.pitch += (L.tpitch - L.pitch) * ls
      eul.set(L.pitch, L.yaw, 0, 'YXZ')
      cam.quaternion.setFromEuler(eul)
      const K = keys.current
      const fwd = (K.has('KeyW') ? 1 : 0) - (K.has('KeyS') ? 1 : 0)
      const side = (K.has('KeyD') ? 1 : 0) - (K.has('KeyA') ? 1 : 0)
      const up = (K.has('Space') || K.has('KeyE') ? 1 : 0) - (K.has('ShiftLeft') || K.has('ShiftRight') || K.has('KeyQ') ? 1 : 0)
      const near = nearestSurface()
      const maxSpeed = Math.max(0.02, near.d) * FREE_SPEED[solarNav.speedLevel]
      vA.set(side, up, -fwd)
      if (vA.lengthSq() > 1) vA.normalize()
      vA.applyQuaternion(cam.quaternion).multiplyScalar(maxSpeed)
      const a = 1 - Math.exp(-dt * 3)
      const v = vel.current
      v[0] += (vA.x - v[0]) * a
      v[1] += (vA.y - v[1]) * a
      v[2] += (vA.z - v[2]) * a
      world.cam = [world.cam[0] + v[0] * dt, world.cam[1] + v[1] * dt, world.cam[2] + v[2] * dt]
      // never pass through a surface
      const P = world.pos.get(near.id)
      const Rn = radiusUnits(near.id)
      if (P) {
        const dx = world.cam[0] - P[0], dy = world.cam[1] - P[1], dz = world.cam[2] - P[2]
        const dd = Math.hypot(dx, dy, dz)
        const minD = Rn * 1.003 + 0.005
        if (dd < minD) world.cam = [P[0] + (dx / dd) * minD, P[1] + (dy / dd) * minD, P[2] + (dz / dd) * minD]
      }
    }

    // smooth field-of-view zoom
    if (Math.abs(cam.fov - fovTarget.current) > 0.01) {
      cam.fov += (fovTarget.current - cam.fov) * (1 - Math.exp(-dt * 8))
      cam.updateProjectionMatrix()
    }

    // 3. camera stays at the origin — the world moves around it
    cam.position.set(0, 0, 0)
    const lc = lastCam.current
    world.speed = Math.hypot(world.cam[0] - lc[0], world.cam[1] - lc[1], world.cam[2] - lc[2]) / Math.max(dt, 1e-4)
    lastCam.current = [...world.cam]
    const near = selectableById.has(id) ? Math.hypot(world.cam[0] - C[0], world.cam[1] - C[1], world.cam[2] - C[2]) - R : 0
    solarNav.altitudeKm = near * 1000
  })

  return null
}

export { basisToWorld, worldToBasis }
