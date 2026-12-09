import { useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { bodyById, solarBodies } from '../data/solarSystem'
import { moons } from '../data/moons'
import { useLazyTexture, glowTexture } from './textures'
import { KM, isMoonCompressed, moonDistance, planeOf, radiusUnits, scaleHelio, world } from './world'
import { ECLIPTIC_BASIS, eclToScene, equatorBasis, moonNode, orbitPath, satelliteOrbitPath, type V3 } from './ephemeris'
import { useSolar } from './store'
import { seeded } from '../lib/random'
import { useBodyTransform } from './Body'

// ------------------------------------------------------------------ Sun

export function Sun() {
  const sb = bodyById.get('sun')!
  const group = useRef<THREE.Group>(null)
  const orient = useRef<THREE.Group>(null)
  const light = useRef<THREE.PointLight>(null)
  const farGlow = useRef<THREE.Sprite>(null)
  useBodyTransform('sun', group, orient)
  const tex = useLazyTexture(sb.texture)
  const select = useSolar((s) => s.select)
  const R = sb.radiusKm * KM
  useFrame(() => {
    if (!group.current || !farGlow.current) return
    // keep a visible point-like glow when the Sun is far away
    const d = group.current.position.length()
    const k = Math.max(R * 9, d * 0.045)
    farGlow.current.scale.set(k, k, 1)
    light.current?.position.copy(group.current.position)
  })
  return (
    <>
      <pointLight ref={light} intensity={3.1} decay={0} distance={0} color="#fff3e2" />
      <group ref={group}>
        <group ref={orient}>
          <mesh
            scale={R}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation()
              if (e.delta <= 6) select({ type: 'body', id: 'sun' })
            }}
          >
            <sphereGeometry args={[1, 64, 48]} />
            <meshBasicMaterial map={tex ?? undefined} color={tex ? '#ffe2b0' : '#ffb347'} toneMapped={false} />
          </mesh>
        </group>
        <sprite scale={[R * 4.2, R * 4.2, 1]}>
          <spriteMaterial map={glowTexture()} color="#ffd59a" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.9} />
        </sprite>
        <sprite ref={farGlow}>
          <spriteMaterial map={glowTexture()} color="#ffe7c4" transparent depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} opacity={0.55} />
        </sprite>
      </group>
    </>
  )
}

// ------------------------------------------------------------------ orbit lines

function lineGeometry(points: V3[]) {
  const arr = new Float32Array(points.length * 3)
  points.forEach((p, i) => arr.set(p, i * 3))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3))
  g.computeBoundingSphere()
  return g
}

/** Heliocentric orbits of planets, dwarf planets, asteroids and comets */
export function PlanetOrbits() {
  const mode = useSolar((s) => s.mode)
  const focusId = useSolar((s) => s.focusId)
  const show = useSolar((s) => s.showOrbits)
  const group = useRef<THREE.Group>(null)
  const lines = useMemo(() => {
    const jd = world.jd
    return solarBodies
      .filter((b) => b.orbit)
      .map((b) => {
        const pts = orbitPath(b.orbit!, jd, b.orbit!.e > 0.5 ? 720 : 360).map((p) => scaleHelio(eclToScene(p[0], p[1], p[2]), mode))
        const color = b.kind === 'planet' ? '#7f8cff' : b.kind === 'comet' ? '#65cfff' : b.kind === 'asteroid' ? '#a3a3a3' : '#c9a0ff'
        return { id: b.id, geo: lineGeometry(pts), color, opacity: b.kind === 'planet' ? 0.38 : 0.22 }
      })
  }, [mode])
  const mats = useRef<(THREE.LineBasicMaterial | null)[]>([])
  useFrame(() => {
    group.current?.position.set(-world.cam[0], -world.cam[1], -world.cam[2])
    // near a planet the heliocentric orbits are seen edge-on and cut across the view: fade them
    const primary = moons.find((m) => m.id === focusId)?.parent ?? focusId
    const p = world.pos.get(primary)
    const near = p ? Math.hypot(p[0] - world.cam[0], p[1] - world.cam[1], p[2] - world.cam[2]) / Math.max(radiusUnits(primary), 1e-3) : 1e9
    const k = Math.min(1, Math.max(0, (near - 20) / 400))
    lines.forEach((l, i) => {
      const m = mats.current[i]
      if (m) {
        m.opacity = (focusId === l.id ? 0.85 : l.opacity) * k
        m.visible = k > 0.002
      }
    })
  })
  if (!show) return null
  return (
    <group ref={group}>
      {lines.map((l, i) => (
        <lineLoop key={l.id} geometry={l.geo}>
          <lineBasicMaterial ref={(m) => void (mats.current[i] = m)} color={l.color} transparent opacity={l.opacity} depthWrite={false} />
        </lineLoop>
      ))}
    </group>
  )
}

/** Orbits of the satellites of one planet (the focused system) plus the Moon */
export function MoonOrbits() {
  const mode = useSolar((s) => s.mode)
  const focusId = useSolar((s) => s.focusId)
  const selection = useSolar((s) => s.selection)
  const show = useSolar((s) => s.showOrbits)
  const system = moons.find((m) => m.id === focusId)?.parent ?? focusId
  const groups = useRef<Record<string, THREE.Group | null>>({})
  const list = useMemo(() => {
    const ms = moons.filter((m) => m.parent === system || m.id === 'moon')
    return ms.map((m) => {
      let pts: V3[]
      if (m.id === 'moon') {
        // drawn in the ecliptic with the current node; eccentricity omitted because the perigee precesses
        pts = satelliteOrbitPath(ECLIPTIC_BASIS, m.semiMajorAxisKm, 0, m.inclinationDeg, moonNode(world.jd))
      } else {
        pts = satelliteOrbitPath(planeOf(m), m.semiMajorAxisKm, m.eccentricity, m.inclinationDeg)
      }
      pts = pts.map((p) => {
        const r = Math.hypot(p[0], p[1], p[2])
        const k = moonDistance(r, mode) / r
        return [p[0] * k, p[1] * k, p[2] * k] as V3
      })
      return { m, geo: lineGeometry(pts), compressed: isMoonCompressed(m.semiMajorAxisKm, mode) }
    })
  }, [system, mode])
  useFrame(() => {
    for (const { m } of list) {
      const g = groups.current[m.id]
      const p = world.pos.get(m.parent)
      if (g && p) g.position.set(p[0] - world.cam[0], p[1] - world.cam[1], p[2] - world.cam[2])
    }
  })
  if (!show) return null
  return (
    <>
      {list.map(({ m, geo, compressed }) => {
        const sel = selection?.type === 'body' && selection.id === m.id
        return (
          <group key={m.id} ref={(g) => void (groups.current[m.id] = g)}>
            <lineLoop geometry={geo}>
              <lineBasicMaterial
                color={m.retrograde ? '#ff9ad5' : sel ? '#65cfff' : '#9fb4ff'}
                transparent
                opacity={sel ? 0.95 : compressed ? 0.18 : 0.32}
                depthWrite={false}
              />
            </lineLoop>
          </group>
        )
      })}
    </>
  )
}

// ------------------------------------------------------------------ asteroid belt (illustrative)

export function AsteroidBelt() {
  const mode = useSolar((s) => s.mode)
  const group = useRef<THREE.Group>(null)
  const geo = useMemo(() => {
    const r = seeded(1801)
    const n = 3500
    const arr = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const au = 2.15 + Math.pow(r(), 0.8) * 1.15
      const th = r() * Math.PI * 2
      const inc = (r() - 0.5) * 0.35
      const km = au * 149_597_870.7
      const p = scaleHelio(eclToScene(km * Math.cos(th) * Math.cos(inc), km * Math.sin(th) * Math.cos(inc), km * Math.sin(inc)), mode)
      arr.set(p, i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3))
    return g
  }, [mode])
  useFrame(() => {
    if (!group.current) return
    group.current.position.set(-world.cam[0], -world.cam[1], -world.cam[2])
    // average orbital period ≈ 4.6 years (illustrative rigid rotation)
    group.current.rotation.y = -((world.jd - 2451545) / (4.6 * 365.25)) * Math.PI * 2
  })
  return (
    <group ref={group}>
      <points geometry={geo}>
        <pointsMaterial color="#b7aa96" size={1.6} sizeAttenuation={false} transparent opacity={0.55} depthWrite={false} />
      </points>
    </group>
  )
}

export { equatorBasis }
