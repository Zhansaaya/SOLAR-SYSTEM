import { useMemo } from 'react'
import * as THREE from 'three'
import { cloudTexture } from './textures'
import { galacticToScene } from './universe'
import { seeded } from '../lib/random'

// ILLUSTRATIVE: soft glowing clouds placed along the galactic plane to give the
// sky depth. Not catalogued nebulae — real nebulae are separate markers.

const COLORS = ['#9277ff', '#65cfff', '#ff6fa8', '#6f8dff', '#c48bff', '#5fe0d0']

export default function Nebulae({ count = 26 }: { count?: number }) {
  const clouds = useMemo(() => {
    const r = seeded(31337)
    return Array.from({ length: count }, (_, i) => {
      const l = (r() - 0.5) * 2 * Math.PI
      const b = (r() - 0.5) * 0.35
      const d = galacticToScene(l, b)
      const rad = 180 + r() * 380
      return {
        key: i,
        position: [d[0] * rad, d[1] * rad, d[2] * rad] as [number, number, number],
        scale: 70 + r() * 160,
        color: new THREE.Color(COLORS[i % COLORS.length]),
        opacity: 0.045 + r() * 0.06,
        rotation: r() * Math.PI * 2,
        seed: i % 6,
      }
    })
  }, [count])

  return (
    <group>
      {clouds.map((c) => (
        <sprite key={c.key} position={c.position} scale={[c.scale, c.scale, 1]}>
          <spriteMaterial
            map={cloudTexture(c.seed)}
            color={c.color}
            transparent
            opacity={c.opacity}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            rotation={c.rotation}
          />
        </sprite>
      ))}
    </group>
  )
}
