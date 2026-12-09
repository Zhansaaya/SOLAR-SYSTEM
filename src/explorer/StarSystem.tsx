import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { Detailed, Line } from '@react-three/drei'
import { useLabels, labelState } from '../labels/labels'

/** world positions of system planets, for their labels */
const planetWorld = new Map<string, THREE.Vector3>()
import * as THREE from 'three'
import { getUniverseObject, systemLayout } from './universe'
import { useExplorer } from './store'
import { glowTexture, planetTexture, ringBandTexture, ringTexture } from './textures'
import { prefersReducedMotion } from '../lib/hooks'

type Layout = NonNullable<ReturnType<typeof systemLayout>>
type LaidPlanet = Layout['planets'][number]

function orbitPoints(r: number) {
  const pts: [number, number, number][] = []
  for (let i = 0; i <= 128; i++) {
    const a = (i / 128) * Math.PI * 2
    pts.push([Math.cos(a) * r, 0, Math.sin(a) * r])
  }
  return pts
}

function ringGeometry(inner: number, outer: number) {
  const g = new THREE.RingGeometry(inner, outer, 96, 1)
  // remap UVs radially so the band texture runs from inner to outer edge
  const pos = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i))
    uv.setXY(i, (r - inner) / (outer - inner), 0.5)
  }
  return g
}

function Planet({ lp, time }: { lp: LaidPlanet; time: { current: number } }) {
  const group = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const ring = useRef<THREE.Sprite>(null)
  const id = lp.planet.id
  const selected = useExplorer((s) => s.selectedId === id)
  const hovered = useExplorer((s) => s.hoveredId === id)
  const hover = useExplorer((s) => s.hover)
  const select = useExplorer((s) => s.select)
  const tex = useMemo(() => planetTexture(lp.planet.preset ?? 'rocky', lp.planet.color), [lp.planet.preset, lp.planet.color])
  const rings = useMemo(() => (lp.planet.rings ? ringGeometry(lp.radius * 1.35, lp.radius * 2.3) : null), [lp.planet.rings, lp.radius])

  useFrame((_, dt) => {
    const a = lp.phase + time.current * lp.omega
    group.current?.position.set(Math.cos(a) * lp.orbit, 0, Math.sin(a) * lp.orbit)
    if (group.current) {
      let v = planetWorld.get(id)
      if (!v) planetWorld.set(id, (v = new THREE.Vector3()))
      group.current.getWorldPosition(v)
    }
    if (body.current) body.current.rotation.y += dt * 0.6
    if (ring.current) ring.current.material.rotation += 0.012
  })

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    hover(id)
    document.body.style.cursor = 'pointer'
  }
  const onOut = () => {
    if (useExplorer.getState().hoveredId === id) hover(null)
    document.body.style.cursor = ''
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > 6) return
    select(id)
  }

  return (
    <group ref={group}>
      <group ref={body} rotation={[0.2, 0, 0.1]}>
        {/* Level of detail: fewer segments when the camera is far away */}
        <Detailed distances={[0, 18, 45]}>
          <mesh scale={lp.radius}>
            <sphereGeometry args={[1, 48, 32]} />
            <meshStandardMaterial map={tex} roughness={0.9} metalness={0} />
          </mesh>
          <mesh scale={lp.radius}>
            <sphereGeometry args={[1, 20, 14]} />
            <meshStandardMaterial map={tex} roughness={0.9} metalness={0} />
          </mesh>
          <mesh scale={lp.radius}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color={lp.planet.color} roughness={0.9} />
          </mesh>
        </Detailed>
        {rings && (
          <mesh geometry={rings} rotation={[-Math.PI / 2 + 0.45, 0, 0]}>
            <meshBasicMaterial map={ringBandTexture()} transparent side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        )}
      </group>
      {(selected || hovered) && (
        <sprite ref={ring} scale={[lp.radius * 4.2, lp.radius * 4.2, 1]}>
          <spriteMaterial map={ringTexture()} transparent opacity={selected ? 1 : 0.5} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      )}
      <mesh scale={Math.max(0.5, lp.radius * 1.8)} onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  )
}

/** A confirmed planetary system, drawn around its host star when the user chooses EXPLORE. */
export default function StarSystem({ systemId }: { systemId: string }) {
  const layout = useMemo(() => systemLayout(systemId), [systemId])
  const host = layout ? getUniverseObject(layout.system.starId) : undefined
  const time = useRef(0)
  const dashRefs = useRef<(THREE.Object3D | null)[]>([])
  const appear = useRef(0)
  const root = useRef<THREE.Group>(null)
  const reduced = useMemo(() => prefersReducedMotion(), [])

  useFrame((_, dt) => {
    time.current += reduced ? dt * 0.15 : dt
    appear.current = Math.min(1, appear.current + dt * 0.8)
    root.current?.scale.setScalar(0.6 + 0.4 * (1 - Math.pow(1 - appear.current, 3)))
    for (const l of dashRefs.current) {
      const m = (l as unknown as { material?: { dashOffset: number } } | null)?.material
      if (m) m.dashOffset -= dt * 0.25
    }
  })

  const setGroup = useLabels((s) => s.setGroup)
  const clearGroup = useLabels((s) => s.clearGroup)
  const selectedId = useExplorer((s) => s.selectedId)
  useEffect(() => {
    if (!layout) return
    setGroup(
      'system',
      layout.planets.map((lp) => ({
        id: 'sp:' + lp.planet.id,
        text: lp.planet.name,
        kind: 'moon',
        priority: 20,
        position: (out) => {
          const v = planetWorld.get(lp.planet.id)
          if (!v) return null
          out[0] = v.x
          out[1] = v.y + lp.radius + 0.35
          out[2] = v.z
          return out
        },
        maxDistance: 140,
        onClick: () => useExplorer.getState().select(lp.planet.id),
      })),
    )
    return () => clearGroup('system')
  }, [layout, setGroup, clearGroup])
  useEffect(() => {
    for (const id of [...labelState.highlighted]) if (id.startsWith('sp:')) labelState.highlighted.delete(id)
    if (selectedId) labelState.highlighted.add('sp:' + selectedId)
  }, [selectedId])

  if (!layout || !host) return null
  const color = new THREE.Color(host.color)

  return (
    <group position={host.position}>
      <group ref={root}>
        <pointLight color={color} intensity={3.2} distance={0} decay={0} />
        <mesh>
          <sphereGeometry args={[0.95, 48, 32]} />
          <meshBasicMaterial color={color.clone().lerp(new THREE.Color('#ffffff'), 0.4)} />
        </mesh>
        <sprite scale={[7, 7, 1]}>
          <spriteMaterial map={glowTexture()} color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
        {layout.planets.map((lp, i) => (
          <Line
            key={'orbit-' + lp.planet.id}
            ref={(el: THREE.Object3D | null) => {
              dashRefs.current[i] = el
            }}
            points={orbitPoints(lp.orbit)}
            color={lp.planet.note?.includes('habitable') ? '#65cfff' : '#9277ff'}
            lineWidth={1}
            transparent
            opacity={0.45}
            dashed
            dashSize={0.5}
            gapSize={0.35}
          />
        ))}
        {layout.planets.map((lp) => (
          <Planet key={lp.planet.id} lp={lp} time={time} />
        ))}
      </group>
    </group>
  )
}
