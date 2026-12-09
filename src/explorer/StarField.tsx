import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { galacticToScene } from './universe'
import { kelvinToRgb } from '../lib/color'
import { seeded } from '../lib/random'

// ILLUSTRATIVE background population: procedurally generated stars,
// concentrated towards the real plane of the Milky Way so the sky shows a
// believable galactic band. These are not catalogued stars.

const SPECTRAL_MIX: [number, number][] = [
  [3200, 0.42],
  [4300, 0.2],
  [5600, 0.13],
  [6700, 0.1],
  [8800, 0.08],
  [15000, 0.05],
  [28000, 0.02],
]

function pickTemp(r: number) {
  let acc = 0
  for (const [t, w] of SPECTRAL_MIX) {
    acc += w
    if (r <= acc) return t
  }
  return 5600
}

// Stars are rendered as tiny gaussian point sprites. Two rules keep them rock-steady:
//  • a point is never drawn smaller than ~2 device pixels; fainter/smaller stars lose
//    brightness instead of size (energy conserving), so they cannot pop in and out of
//    the pixel grid while the camera moves (classic sub-pixel shimmer);
//  • "twinkle" is a slow ±6 % breathing on the brighter stars only, never a blink.
const vertex = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uTwinkle;
  uniform float uScale;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float dist = max(-mv.z, 1.0);
    float px = aSize * uScale / dist * uPixelRatio;          // ideal diameter in device px
    float minPx = 2.0 * uPixelRatio;
    float drawn = clamp(px, minPx, 9.0 * uPixelRatio);
    float energy = clamp((px * px) / (drawn * drawn), 0.0, 1.0); // keep total light constant
    float bright = smoothstep(1.5, 4.0, px / uPixelRatio);
    float tw = 1.0 - uTwinkle * bright * 0.06 * (0.5 + 0.5 * sin(uTime * (0.35 + aPhase * 0.6) + aPhase * 40.0));
    vAlpha = clamp(energy * 1.35, 0.0, 1.0) * tw;
    gl_PointSize = drawn;
    vColor = aColor;
    gl_Position = projectionMatrix * mv;
  }
`

const fragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r2 = dot(c, c) * 4.0;              // 0 at centre, 1 at the sprite edge
    float core = exp(-r2 * 7.0);
    float halo = exp(-r2 * 2.2) * 0.18;
    float a = (core + halo) * vAlpha * (1.0 - smoothstep(0.75, 1.0, r2));
    if (a < 0.004) discard;
    gl_FragColor = vec4(vColor * (0.75 + core * 0.45), a);
  }
`

export default function StarField({ count, twinkle, background = false, scale = 260 }: { count: number; twinkle: boolean; background?: boolean; scale?: number }) {
  const mat = useRef<THREE.ShaderMaterial>(null)
  const gl = useThree((s) => s.gl)

  const geometry = useMemo(() => {
    const r = seeded(9001)
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const size = new Float32Array(count)
    const phase = new Float32Array(count)
    const gauss = () => (r() + r() + r() + r() - 2) / 2
    for (let i = 0; i < count; i++) {
      let dir: [number, number, number]
      let rad: number
      if (r() < 0.62) {
        // galactic disk band — denser towards the galactic centre (l ≈ 0)
        const l = r() < 0.35 ? gauss() * 0.9 : r() * Math.PI * 2
        const b = gauss() * 0.16
        dir = galacticToScene(l, b)
        rad = 30 + Math.pow(r(), 0.6) * 520
      } else {
        const u = r() * 2 - 1
        const th = r() * Math.PI * 2
        const s = Math.sqrt(1 - u * u)
        dir = [s * Math.cos(th), u, s * Math.sin(th)]
        rad = 14 + Math.pow(r(), 0.8) * 560
      }
      pos[i * 3] = dir[0] * rad
      pos[i * 3 + 1] = dir[1] * rad
      pos[i * 3 + 2] = dir[2] * rad
      const [cr, cg, cb] = kelvinToRgb(pickTemp(r()))
      col[i * 3] = cr / 255
      col[i * 3 + 1] = cg / 255
      col[i * 3 + 2] = cb / 255
      size[i] = 0.3 + Math.pow(r(), 4) * 2.6
      phase[i] = r()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
    g.computeBoundingSphere()
    return g
  }, [count])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uTwinkle: { value: twinkle ? 1 : 0 },
      uScale: { value: scale },
    }),
    [twinkle, scale],
  )

  useFrame((_, dt) => {
    if (!mat.current) return
    const u = mat.current.uniforms
    u.uTime.value = (u.uTime.value + Math.min(dt, 0.1)) % 10000
    // follow the live render resolution (adaptive quality may change it)
    u.uPixelRatio.value = gl.getPixelRatio()
  })

  return (
    <points geometry={geometry} frustumCulled={false} renderOrder={background ? -100 : 0}>
      <shaderMaterial
        ref={mat}
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent={!background}
        depthWrite={false}
        depthTest={!background}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}
