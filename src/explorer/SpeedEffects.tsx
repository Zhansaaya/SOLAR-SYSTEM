import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { nav } from './nav'
import { seeded } from '../lib/random'

// Near-field space dust that wraps around the camera: drifts past during
// movement and stretches into streaks at high speed.

const BOX = 70

/** Soft round dust motes: size capped in pixels and faded out right next to the camera,
 *  so a mote passing the lens never becomes a large square. */
function makeDustMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0.3 }, uPixelRatio: { value: 1 } },
    vertexShader: /* glsl */ `
      uniform float uPixelRatio;
      varying float vFade;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float d = -mv.z;
        vFade = smoothstep(0.6, 3.0, d) * (1.0 - smoothstep(25.0, 35.0, d));
        gl_PointSize = clamp(14.0 / max(d, 0.1), 1.5, 3.5) * uPixelRatio;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vFade;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float a = exp(-dot(c, c) * 14.0) * uOpacity * vFade;
        if (a < 0.003) discard;
        gl_FragColor = vec4(vec3(0.81, 0.9, 1.0), a);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
}

export default function SpeedEffects({ count = 420, enabled }: { count?: number; enabled: boolean }) {
  const lines = useRef<THREE.LineSegments>(null)
  const pointsRef = useRef<THREE.Points>(null)
  const { seeds, linePos, pointPos } = useMemo(() => {
    const r = seeded(4242)
    const seeds = new Float32Array(count * 3)
    for (let i = 0; i < seeds.length; i++) seeds[i] = (r() - 0.5) * BOX
    return { seeds, linePos: new Float32Array(count * 6), pointPos: new Float32Array(count * 3) }
  }, [count])

  const lineGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(linePos, 3))
    return g
  }, [linePos])
  const pointGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pointPos, 3))
    return g
  }, [pointPos])

  const gl = useThree((s) => s.gl)
  const dustMaterial = useMemo(() => makeDustMaterial(), [])
  useEffect(() => () => dustMaterial.dispose(), [dustMaterial])
  useFrame(({ camera }) => {
    const cx = camera.position.x
    const cy = camera.position.y
    const cz = camera.position.z
    const half = BOX / 2
    const stretch = Math.min(0.12, 0.004 + nav.speed * 0.0009)
    for (let i = 0; i < count; i++) {
      // world-anchored dust: wrap each particle into the box around the camera
      let x = seeds[i * 3] - cx
      let y = seeds[i * 3 + 1] - cy
      let z = seeds[i * 3 + 2] - cz
      x = ((((x + half) % BOX) + BOX) % BOX) - half
      y = ((((y + half) % BOX) + BOX) % BOX) - half
      z = ((((z + half) % BOX) + BOX) % BOX) - half
      const px = cx + x
      const py = cy + y
      const pz = cz + z
      pointPos[i * 3] = px
      pointPos[i * 3 + 1] = py
      pointPos[i * 3 + 2] = pz
      linePos[i * 6] = px
      linePos[i * 6 + 1] = py
      linePos[i * 6 + 2] = pz
      linePos[i * 6 + 3] = px - nav.vx * stretch
      linePos[i * 6 + 4] = py - nav.vy * stretch
      linePos[i * 6 + 5] = pz - nav.vz * stretch
    }
    lineGeo.attributes.position.needsUpdate = true
    pointGeo.attributes.position.needsUpdate = true
    const k = enabled ? Math.min(1, Math.max(0, (nav.speed - 4) / 35)) : 0
    if (lines.current) {
      ;(lines.current.material as THREE.LineBasicMaterial).opacity = k * 0.55
      lines.current.visible = k > 0.01
    }
    dustMaterial.uniforms.uOpacity.value = enabled ? 0.35 + k * 0.3 : 0.25
    dustMaterial.uniforms.uPixelRatio.value = gl.getPixelRatio()
  })

  return (
    <>
      <lineSegments ref={lines} geometry={lineGeo} frustumCulled={false}>
        <lineBasicMaterial color="#9fd8ff" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </lineSegments>
      <points ref={pointsRef} geometry={pointGeo} frustumCulled={false} material={dustMaterial} />
    </>
  )
}
