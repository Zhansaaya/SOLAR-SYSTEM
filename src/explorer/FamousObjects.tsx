import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { useLabels, labelState, type LabelSpec } from '../labels/labels'
import { universe, type UniverseObject } from './universe'
import { useExplorer } from './store'
import { artTexture, glowTexture, ringTexture, spikeTexture } from './textures'
import { artSpecFor } from '../visuals/ObjectVisual'

const sphere = new THREE.SphereGeometry(1, 14, 10)
const MIN_SCREEN = 0.016 // minimum apparent size (fraction of distance) so far objects stay clickable

const Marker = memo(function Marker({ u }: { u: UniverseObject }) {
  const group = useRef<THREE.Group>(null)
  const halo = useRef<THREE.Sprite>(null)
  const ring = useRef<THREE.Sprite>(null)
  const selected = useExplorer((s) => s.selectedId === u.id)
  const hovered = useExplorer((s) => s.hoveredId === u.id)
  const inSystem = useExplorer((s) => !!s.activeSystem && s.activeSystem === u.systemId)
  const hover = useExplorer((s) => s.hover)
  const select = useExplorer((s) => s.select)
  const isStar = u.kind === 'star'
  const usesArt = !isStar && u.kind !== 'quasar'
  const color = useMemo(() => new THREE.Color(u.color), [u.color])
  const pos = useMemo(() => new THREE.Vector3(...u.position), [u.position])
  const phase = useMemo(() => Math.random() * 10, [])

  useFrame(({ camera, clock }) => {
    if (!group.current) return
    const dist = camera.position.distanceTo(pos)
    const minScale = (dist * MIN_SCREEN) / Math.max(0.6, isStar ? u.size * 0.5 : u.size * 0.12)
    const hoverBoost = hovered ? 1.35 : 1
    const s = Math.max(1, minScale) * hoverBoost
    group.current.scale.setScalar(s)
    if (halo.current && isStar) {
      // subtle stellar shimmer
      const tw = 1 + Math.sin(clock.elapsedTime * 2.1 + phase) * 0.05
      const k = u.size * 3.2 * tw * (inSystem ? 0.6 : 1)
      halo.current.scale.set(k, k, 1)
    }
    if (ring.current) {
      ring.current.material.rotation += 0.01
      const k = (isStar ? u.size * 1.6 : u.size * 0.75) * (1 + Math.sin(clock.elapsedTime * 3) * 0.04)
      ring.current.scale.set(k, k, 1)
    }
  })

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    hover(u.id)
    document.body.style.cursor = 'pointer'
  }
  const onOut = () => {
    if (useExplorer.getState().hoveredId === u.id) hover(null)
    document.body.style.cursor = ''
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > 6) return // it was a drag, not a click
    select(u.id)
  }

  const hitRadius = isStar ? Math.max(1.1, u.size * 0.7) : u.size * 0.45

  return (
    <group ref={group} position={u.position}>
      {usesArt ? (
        <sprite scale={[u.size, u.size, 1]}>
          <spriteMaterial map={artTexture(artSpecFor(u.object))} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      ) : (
        <>
          <sprite ref={halo} scale={[u.size * 3.2, u.size * 3.2, 1]}>
            <spriteMaterial map={glowTexture()} color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
          {u.size > 2 && (
            <sprite scale={[u.size * 5, u.size * 5, 1]}>
              <spriteMaterial map={spikeTexture()} color={color} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
            </sprite>
          )}
          <mesh geometry={sphere} scale={Math.max(0.12, u.size * 0.12)}>
            <meshBasicMaterial color={color.clone().lerp(new THREE.Color('#ffffff'), 0.55)} />
          </mesh>
        </>
      )}

      {(selected || hovered) && (
        <sprite ref={ring}>
          <spriteMaterial map={ringTexture()} transparent opacity={selected ? 1 : 0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      )}

      {/* invisible, generous hit target for raycasting */}
      <mesh geometry={sphere} scale={hitRadius} onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  )
})

/** Names of all famous objects, rendered by the shared screen-space label layer */
function UniverseLabels() {
  const setGroup = useLabels((s) => s.setGroup)
  const clearGroup = useLabels((s) => s.clearGroup)
  const selectedId = useExplorer((s) => s.selectedId)
  const hoveredId = useExplorer((s) => s.hoveredId)
  useEffect(() => {
    const specs: LabelSpec[] = universe.map((u) => ({
      id: 'u:' + u.id,
      text: u.name,
      kind: u.kind === 'star' ? 'star' : 'object',
      priority: u.kind === 'star' ? 10 + u.size : 8 + u.size * 0.2,
      position: (out) => {
        out[0] = u.position[0]
        out[1] = u.position[1] + (u.kind === 'star' ? 0.8 : u.size * 0.45)
        out[2] = u.position[2]
        return out
      },
      maxDistance: () => (useExplorer.getState().settings.labels ? (u.kind === 'star' ? 95 : 300) : 0),
      onClick: () => useExplorer.getState().select(u.id),
    }))
    setGroup('universe', specs)
    return () => clearGroup('universe')
  }, [setGroup, clearGroup])
  useEffect(() => {
    for (const id of [...labelState.highlighted]) if (id.startsWith('u:')) labelState.highlighted.delete(id)
    if (selectedId) labelState.highlighted.add('u:' + selectedId)
    if (hoveredId) labelState.highlighted.add('u:' + hoveredId)
  }, [selectedId, hoveredId])
  return null
}

export default function FamousObjects() {
  return (
    <group>
      {universe.map((u) => (
        <Marker key={u.id} u={u} />
      ))}
      <UniverseLabels />
    </group>
  )
}
