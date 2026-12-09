import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { nav } from './nav'
import { SPEED_LEVELS, useExplorer } from './store'
import { approachFor, getUniverseObject, HOME_POSITION, HOME_TARGET, type Vec3 } from './universe'
import { easeInOutCubic } from '../lib/random'
import { prefersReducedMotion } from '../lib/hooks'
import { systems } from '../data'

interface Flight {
  from: THREE.Vector3
  to: THREE.Vector3
  qFrom: THREE.Quaternion
  qTo: THREE.Quaternion
  t: number
  duration: number
  arc: number
}

const tmpV = new THREE.Vector3()
const tmpM = new THREE.Matrix4()
const tmpE = new THREE.Euler(0, 0, 0, 'YXZ')
const UP = new THREE.Vector3(0, 1, 0)

function lookQuaternion(eye: THREE.Vector3, target: THREE.Vector3) {
  tmpM.lookAt(eye, target, UP)
  return new THREE.Quaternion().setFromRotationMatrix(tmpM)
}

/**
 * Free-flight camera: WASD/arrows move, Space/Shift (or Q/E) go up/down, drag to look,
 * wheel zooms (field of view), pinch zooms on touch. Also performs smooth cinematic
 * flights requested through the store (EXPLORE, radar clicks, search, autopilot).
 */
export default function FlightControls() {
  const { camera, gl } = useThree()
  const cam = camera as THREE.PerspectiveCamera
  const keys = useRef(new Set<string>())
  const look = useRef({ yaw: 0, pitch: 0, tyaw: 0, tpitch: 0 })
  const velocity = useRef(new THREE.Vector3())
  const fovTarget = useRef(60)
  const flight = useRef<Flight | null>(null)
  const idle = useRef(0)
  const lastPos = useRef(new THREE.Vector3())
  const reduced = useRef(prefersReducedMotion())

  const flightReq = useExplorer((s) => s.flight)

  // initial pose
  useEffect(() => {
    cam.position.set(...HOME_POSITION)
    cam.quaternion.copy(lookQuaternion(cam.position, new THREE.Vector3(...HOME_TARGET)))
    tmpE.setFromQuaternion(cam.quaternion, 'YXZ')
    look.current = { yaw: tmpE.y, pitch: tmpE.x, tyaw: tmpE.y, tpitch: tmpE.x }
    lastPos.current.copy(cam.position)
  }, [cam])

  // start a cinematic flight whenever the store asks for one
  useEffect(() => {
    if (!flightReq) return
    const pos = cam.position
    let to: THREE.Vector3
    let target: THREE.Vector3
    if (flightReq.id === 'home') {
      to = new THREE.Vector3(...HOME_POSITION)
      target = new THREE.Vector3(...HOME_TARGET)
    } else {
      const a = approachFor(flightReq.id, [pos.x, pos.y, pos.z], flightReq.withSystem)
      if (!a) {
        useExplorer.getState().flightDone()
        return
      }
      to = new THREE.Vector3(...a.to)
      target = new THREE.Vector3(...(a.target as Vec3))
    }
    const dist = pos.distanceTo(to)
    flight.current = {
      from: pos.clone(),
      to,
      qFrom: cam.quaternion.clone(),
      qTo: lookQuaternion(to, target),
      t: 0,
      duration: reduced.current ? 0.35 : Math.min(5.5, 1.4 + Math.log10(1 + dist) * 1.25),
      arc: reduced.current ? 0 : Math.min(30, dist * 0.12),
    }
    velocity.current.set(0, 0, 0)
    nav.flying = true
  }, [flightReq, cam])

  // input listeners
  useEffect(() => {
    const el = gl.domElement
    const pointers = new Map<number, { x: number; y: number }>()
    let pinchStart = 0
    let fovAtPinch = 60

    const isTyping = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
    }
    const cancelAuto = () => {
      const st = useExplorer.getState()
      if (st.autopilot) st.setAutopilot(false)
      if (flight.current) {
        flight.current = null
        nav.flying = false
        tmpE.setFromQuaternion(cam.quaternion, 'YXZ')
        look.current = { yaw: tmpE.y, pitch: tmpE.x, tyaw: tmpE.y, tpitch: tmpE.x }
        st.flightDone()
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e)) return
      const k = e.code
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) {
        if (k === 'Space' || k.startsWith('Arrow')) e.preventDefault()
        keys.current.add(k)
        cancelAuto()
      }
    }
    const onKeyUp = (e: KeyboardEvent) => keys.current.delete(e.code)
    const onBlur = () => keys.current.clear()

    const onPointerDown = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      nav.dragDistance = 0
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]
        pinchStart = Math.hypot(a.x - b.x, a.y - b.y)
        fovAtPinch = fovTarget.current
      }
    }
    const onPointerMove = (e: PointerEvent) => {
      const p = pointers.get(e.pointerId)
      if (!p) return
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      p.x = e.clientX
      p.y = e.clientY
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (pinchStart > 0) fovTarget.current = THREE.MathUtils.clamp((fovAtPinch * pinchStart) / d, 18, 85)
        nav.dragDistance += 10
        return
      }
      nav.dragDistance += Math.abs(dx) + Math.abs(dy)
      if (nav.dragDistance < 4) return
      if (flight.current) cancelAuto()
      const sens = 0.0032 * (cam.fov / 60) * (e.pointerType === 'touch' ? 1.4 : 1)
      look.current.tyaw -= dx * sens
      look.current.tpitch = THREE.MathUtils.clamp(look.current.tpitch - dy * sens, -1.5, 1.5)
    }
    const onPointerUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId)
      if (pointers.size < 2) pinchStart = 0
    }
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      fovTarget.current = THREE.MathUtils.clamp(fovTarget.current + e.deltaY * 0.03, 18, 85)
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    el.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    el.addEventListener('wheel', onWheel, { passive: false })
    el.style.touchAction = 'none'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      el.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      el.removeEventListener('wheel', onWheel)
    }
  }, [gl, cam])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const st = useExplorer.getState()
    const f = flight.current

    if (f) {
      f.t = Math.min(1, f.t + dt / f.duration)
      const k = easeInOutCubic(f.t)
      cam.position.lerpVectors(f.from, f.to, k)
      cam.position.y += Math.sin(Math.PI * k) * f.arc
      cam.quaternion.slerpQuaternions(f.qFrom, f.qTo, easeInOutCubic(Math.min(1, f.t * 1.6)))
      if (f.t >= 1) {
        flight.current = null
        nav.flying = false
        tmpE.setFromQuaternion(cam.quaternion, 'YXZ')
        look.current = { yaw: tmpE.y, pitch: tmpE.x, tyaw: tmpE.y, tpitch: tmpE.x }
        idle.current = 0
        st.flightDone()
      }
    } else {
      // smooth look
      const L = look.current
      const lk = 1 - Math.exp(-dt * 14)
      L.yaw += (L.tyaw - L.yaw) * lk
      L.pitch += (L.tpitch - L.pitch) * lk
      tmpE.set(L.pitch, L.yaw, 0, 'YXZ')
      cam.quaternion.setFromEuler(tmpE)

      // movement input in camera space
      const K = keys.current
      let fwd = (K.has('KeyW') || K.has('ArrowUp') ? 1 : 0) - (K.has('KeyS') || K.has('ArrowDown') ? 1 : 0)
      let side = (K.has('KeyD') || K.has('ArrowRight') ? 1 : 0) - (K.has('KeyA') || K.has('ArrowLeft') ? 1 : 0)
      let up = (K.has('Space') || K.has('KeyE') ? 1 : 0) - (K.has('ShiftLeft') || K.has('ShiftRight') || K.has('KeyQ') ? 1 : 0)
      fwd += -nav.joyY
      side += nav.joyX
      up += nav.upDown
      if (nav.joyX || nav.joyY || nav.upDown) {
        if (st.autopilot) st.setAutopilot(false)
      }
      const maxSpeed = SPEED_LEVELS[st.speedLevel]
      tmpV.set(side, up, -fwd)
      if (tmpV.lengthSq() > 1) tmpV.normalize()
      tmpV.applyQuaternion(cam.quaternion).multiplyScalar(maxSpeed)
      const ak = 1 - Math.exp(-dt * (tmpV.lengthSq() > 0 ? 3.2 : 2.4))
      velocity.current.lerp(tmpV, ak)
      cam.position.addScaledVector(velocity.current, dt)

      // autopilot: pause at each stop, then continue the tour
      if (st.autopilot && !st.flight) {
        idle.current += dt
        if (idle.current > 6.5) {
          idle.current = 0
          st.nextTourStop()
        }
      }
    }

    // leaving a planetary system closes it
    if (st.activeSystem) {
      const star: Vec3 = getUniverseObject(sysHost(st.activeSystem))?.position ?? [0, 0, 0]
      const d = Math.hypot(cam.position.x - star[0], cam.position.y - star[1], cam.position.z - star[2])
      if (d > 110 && !flight.current) st.exitSystem()
    }

    // velocity from actual displacement (covers flights too)
    const inv = dt > 0 ? 1 / dt : 0
    nav.vx = (cam.position.x - lastPos.current.x) * inv
    nav.vy = (cam.position.y - lastPos.current.y) * inv
    nav.vz = (cam.position.z - lastPos.current.z) * inv
    nav.speed = Math.hypot(nav.vx, nav.vy, nav.vz)
    lastPos.current.copy(cam.position)

    // field of view: zoom plus a gentle widening at high speed ("warp" feel)
    const warp = st.settings.effects ? Math.min(14, nav.speed * 0.09) : 0
    const fov = THREE.MathUtils.lerp(cam.fov, fovTarget.current + warp, 1 - Math.exp(-dt * 5))
    if (Math.abs(fov - cam.fov) > 0.01) {
      cam.fov = fov
      cam.updateProjectionMatrix()
    }

    nav.x = cam.position.x
    nav.y = cam.position.y
    nav.z = cam.position.z
    tmpE.setFromQuaternion(cam.quaternion, 'YXZ')
    nav.yaw = tmpE.y
    nav.pitch = tmpE.x
    nav.fov = cam.fov
  })

  return null
}

function sysHost(systemId: string) {
  return systems.find((s) => s.id === systemId)?.starId
}
