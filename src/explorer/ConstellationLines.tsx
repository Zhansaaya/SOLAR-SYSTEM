import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { constellations } from '../data'
import { toScene } from './universe'

/**
 * Constellation stick figures projected on a sky sphere that travels with the
 * camera — they show the patterns as seen from the camera's direction (they
 * are a sky overlay, not physical structures).
 */
export default function ConstellationLines() {
  const group = useRef<THREE.Group>(null)
  const geometry = useMemo(() => {
    const pts: number[] = []
    for (const c of constellations) {
      for (const [a, b] of c.pattern.lines) {
        const A = c.pattern.stars[a]
        const B = c.pattern.stars[b]
        pts.push(...toScene(A.ra, A.dec, 1500), ...toScene(B.ra, B.dec, 1500))
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    return g
  }, [])

  useFrame(({ camera }) => {
    group.current?.position.copy(camera.position)
  })

  return (
    <group ref={group}>
      <lineSegments geometry={geometry} frustumCulled={false}>
        <lineBasicMaterial color="#9277ff" transparent opacity={0.35} depthWrite={false} />
      </lineSegments>
    </group>
  )
}
