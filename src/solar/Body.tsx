import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { bodyById, type SolarBody } from '../data/solarSystem'
import { moons } from '../data/moons'
import type { MoonObject } from '../data/types'
import { KM, world } from './world'
import { useSolar } from './store'
import { useLazyTexture } from './textures'
import { seeded } from '../lib/random'

const moonById = new Map(moons.map((m) => [m.id, m]))
const m4 = new THREE.Matrix4()
const vx = new THREE.Vector3()
const vy = new THREE.Vector3()
const vz = new THREE.Vector3()

/** Writes position (camera-relative) and body-fixed orientation each frame */
export function useBodyTransform(id: string, group: React.RefObject<THREE.Group | null>, orient: React.RefObject<THREE.Group | null>) {
  useFrame(() => {
    const p = world.pos.get(id)
    if (!p || !group.current) return
    group.current.position.set(p[0] - world.cam[0], p[1] - world.cam[1], p[2] - world.cam[2])
    const b = world.basis.get(id)
    if (b && orient.current) {
      vx.set(b.x[0], b.x[1], b.x[2])
      vy.set(b.y[0], b.y[1], b.y[2])
      vz.set(b.z[0], b.z[1], b.z[2])
      m4.makeBasis(vx, vy, vz)
      orient.current.quaternion.setFromRotationMatrix(m4)
    }
  })
}

const atmoVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`
const atmoFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uStrength;
  uniform vec3 uSunView;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    // front-facing shell: bright just outside the limb, fading to zero at the shell edge
    float d = max(dot(vNormal, vView), 0.0);
    // thin limb glow, almost absent on the night side (no hard ring around the planet)
    float glow = pow(1.0 - d, 4.0) * smoothstep(0.0, 0.24, d) * uStrength * 2.1;
    float lit = smoothstep(-0.25, 0.45, dot(vNormal, uSunView));
    gl_FragColor = vec4(uColor * glow * (0.04 + lit), glow * (0.08 + lit * 0.92));
  }
`

const sunView = new THREE.Vector3()
const sunWorld = new THREE.Vector3()

/** Fresnel atmosphere shell, brighter on the day side */
export function Atmosphere({ radius, color, strength, bodyId }: { radius: number; color: string; strength: number; bodyId: string }) {
  const mat = useRef<THREE.ShaderMaterial>(null)
  const uniforms = useMemo(() => ({ uColor: { value: new THREE.Color(color) }, uStrength: { value: strength }, uSunView: { value: new THREE.Vector3(1, 0, 0) } }), [color, strength])
  useFrame(({ camera }) => {
    const p = world.pos.get(bodyId)
    if (!p || !mat.current) return
    // direction body → sun, in view space
    sunWorld.set(-p[0], -p[1], -p[2]).normalize()
    sunView.copy(sunWorld).transformDirection(camera.matrixWorldInverse)
    mat.current.uniforms.uSunView.value.copy(sunView)
  })
  return (
    <mesh scale={radius * 1.06} renderOrder={2}>
      <sphereGeometry args={[1, 64, 48]} />
      <shaderMaterial ref={mat} vertexShader={atmoVertex} fragmentShader={atmoFragment} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  )
}

function ringGeometry(inner: number, outer: number) {
  const g = new THREE.RingGeometry(inner, outer, 256, 1)
  const pos = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i))
    uv.setXY(i, (r - inner) / (outer - inner), 0.5)
  }
  return g
}

// ------------------------------------------------------------------ ring shadows
// Shared per-frame uniforms (view space) for a ringed planet: its centre, pole, the
// direction to the Sun and the ring radii. Used twice:
//   • on the rings: the planet's shadow falling across them;
//   • on the planet: the rings' shadow on the cloud tops (density from the ring alpha map).
export interface RingShadowUniforms {
  uCenter: { value: THREE.Vector3 }
  uPole: { value: THREE.Vector3 }
  uSun: { value: THREE.Vector3 }
  uR: { value: number }
  uInner: { value: number }
  uOuter: { value: number }
  uRingAlpha: { value: THREE.Texture | null }
  uHasAlpha: { value: number }
}

function makeRingShadowUniforms(R: number, inner: number, outer: number): RingShadowUniforms {
  return {
    uCenter: { value: new THREE.Vector3() },
    uPole: { value: new THREE.Vector3(0, 1, 0) },
    uSun: { value: new THREE.Vector3(1, 0, 0) },
    uR: { value: R },
    uInner: { value: inner },
    uOuter: { value: outer },
    uRingAlpha: { value: null },
    uHasAlpha: { value: 0 },
  }
}

const rsTmp = new THREE.Vector3()
const rsQ = new THREE.Quaternion()
function useRingShadowFrame(id: string, u: RingShadowUniforms | null, planet: React.RefObject<THREE.Object3D | null>) {
  useFrame(({ camera }) => {
    const p = world.pos.get(id)
    const b = world.basis.get(id)
    if (!u || !p || !b || !planet.current) return
    planet.current.getWorldPosition(rsTmp)
    u.uCenter.value.copy(rsTmp).applyMatrix4(camera.matrixWorldInverse)
    rsQ.copy(camera.quaternion).invert()
    u.uPole.value.set(b.y[0], b.y[1], b.y[2]).applyQuaternion(rsQ).normalize()
    u.uSun.value.set(-p[0], -p[1], -p[2]).normalize().applyQuaternion(rsQ)
  })
}

const ringShadowPars = /* glsl */ `
  uniform vec3 uCenter;
  uniform vec3 uPole;
  uniform vec3 uSun;
  uniform float uR;
  uniform float uInner;
  uniform float uOuter;
  uniform sampler2D uRingAlpha;
  uniform float uHasAlpha;
`

function Rings({ body, shadow }: { body: SolarBody; shadow: RingShadowUniforms }) {
  const r = body.rings!
  const colorTex = useLazyTexture(r.color ?? null)
  const alphaTex = useLazyTexture(r.alpha ?? null, true, false)
  const geo = useMemo(() => ringGeometry(r.innerKm * KM, r.outerKm * KM), [r.innerKm, r.outerKm])
  useEffect(() => {
    shadow.uRingAlpha.value = alphaTex
    shadow.uHasAlpha.value = alphaTex ? 1 : 0
  }, [alphaTex, shadow])
  // the planet's shadow across the rings (soft penumbra edge)
  const onBeforeCompile = useMemo(
    () => (sh: THREE.WebGLProgramParametersWithUniforms) => {
      Object.assign(sh.uniforms, shadow)
      sh.fragmentShader = ringShadowPars + sh.fragmentShader.replace(
        '#include <opaque_fragment>',
        `{
          vec3 P = -vViewPosition;
          vec3 toC = uCenter - P;
          float t = dot(toC, uSun);
          float d = length(toC - uSun * t);
          float sh = t > 0.0 ? 1.0 - smoothstep(uR * 0.985, uR * 1.02, d) : 0.0;
          outgoingLight *= 1.0 - sh * 0.94;
        }
        #include <opaque_fragment>`,
      )
    },
    [shadow],
  )
  return (
    <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
      <meshStandardMaterial
        map={colorTex ?? undefined}
        alphaMap={alphaTex ?? undefined}
        color={colorTex ? '#ffffff' : r.tint}
        transparent
        opacity={r.opacity}
        side={THREE.DoubleSide}
        depthWrite={false}
        roughness={1}
        metalness={0}
        emissive={r.tint}
        emissiveMap={colorTex ?? undefined}
        emissiveIntensity={0.35}
        onBeforeCompile={onBeforeCompile}
        customProgramCacheKey={() => 'ring-shadow'}
        key={`${!!colorTex}-${!!alphaTex}`}
      />
    </mesh>
  )
}

/** shader patch for the ringed planet itself: shadow of the rings on the globe */
function planetRingShadow(shadow: RingShadowUniforms) {
  return (sh: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(sh.uniforms, shadow)
    sh.fragmentShader = ringShadowPars + sh.fragmentShader.replace(
      '#include <opaque_fragment>',
      `{
        vec3 P = -vViewPosition;
        float denom = dot(uSun, uPole);
        if (abs(denom) > 1e-4) {
          float t = dot(uCenter - P, uPole) / denom;     // ray P + uSun·t meets the ring plane
          if (t > 0.0) {
            vec3 H = P + uSun * t;
            float rr = length(H - uCenter);
            if (rr > uInner && rr < uOuter) {
              float k = (rr - uInner) / (uOuter - uInner);
              float a = uHasAlpha > 0.5 ? texture2D(uRingAlpha, vec2(k, 0.5)).r : 0.6;
              outgoingLight *= 1.0 - a * 0.82;
            }
          }
        }
      }
      #include <opaque_fragment>`,
    )
  }
}

/** Lumpy geometry for small irregular bodies (shape illustrative) */
function lumpyGeometry(seed: string, amount: number) {
  const g = new THREE.SphereGeometry(1, 48, 32)
  const rand = seeded(seed)
  const bumps = Array.from({ length: 7 }, () => ({ d: new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(), k: (rand() - 0.4) * amount }))
  const p = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    let s = 1
    for (const b of bumps) s += b.k * Math.pow(Math.max(0, v.dot(b.d)), 3)
    v.multiplyScalar(s)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

interface BodyProps {
  id: string
}

/** Planet, dwarf planet, moon, asteroid or comet nucleus at true size. */
export default function Body({ id }: BodyProps) {
  const sb = bodyById.get(id)
  const moon: MoonObject | undefined = moonById.get(id)
  const group = useRef<THREE.Group>(null)
  const orient = useRef<THREE.Group>(null)
  useBodyTransform(id, group, orient)
  const focusId = useSolar((s) => s.focusId)
  const select = useSolar((s) => s.select)
  const focused = focusId === id || (moon && focusId === moon.parent) || (sb && focusId !== id && moonById.get(focusId)?.parent === id)

  const radius = (sb?.radiusKm ?? moon?.radiusKm ?? 1) * KM
  const isMoon = id === 'moon'
  // level of detail: hi-res maps only for the focused body
  const baseUrl = isMoon ? '/textures/moon/color-1k.jpg' : (sb?.texture ?? moon?.visual.texture)
  const hiUrl = isMoon ? '/textures/moon/color-4k.jpg' : undefined
  const bumpUrl = isMoon ? (focusId === 'moon' ? '/textures/moon/topo-4k.jpg' : '/textures/moon/topo-1k.jpg') : sb?.bump
  const base = useLazyTexture(baseUrl)
  const hi = useLazyTexture(hiUrl, focusId === 'moon')
  const bump = useLazyTexture(bumpUrl, !!focused, false)
  const map = hi ?? base

  const planetMesh = useRef<THREE.Mesh>(null)
  const ringShadow = useMemo(() => (sb?.rings ? makeRingShadowUniforms(radius, sb.rings.innerKm * KM, sb.rings.outerKm * KM) : null), [sb, radius])
  useRingShadowFrame(id, ringShadow, planetMesh)
  const planetPatch = useMemo(() => (ringShadow ? planetRingShadow(ringShadow) : undefined), [ringShadow])

  const irregular = radius < 0.2 && !sb
  const geometry = useMemo(() => (irregular ? lumpyGeometry(id, 0.35) : null), [irregular, id])
  const flat = sb?.flattening ?? 1
  const color = sb?.color ?? '#a9a49c'
  const emissive = sb?.emissive

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > 6) return
    select({ type: 'body', id })
  }

  return (
    <group ref={group}>
      <group ref={orient}>
        <mesh ref={planetMesh} scale={[radius, radius * flat, radius]} onClick={onClick} geometry={geometry ?? undefined}>
          {!geometry && <sphereGeometry args={[1, focused ? 128 : 48, focused ? 96 : 32]} />}
          {emissive ? (
            <meshBasicMaterial map={map ?? undefined} color={map ? '#ffffff' : color} toneMapped={false} />
          ) : (
            <meshStandardMaterial
              key={`${!!map}-${!!bump}`}
              map={map ?? undefined}
              color={map ? '#ffffff' : color}
              bumpMap={bump ?? undefined}
              bumpScale={isMoon ? 0.8 : 0.9}
              roughness={0.95}
              metalness={0}
              onBeforeCompile={planetPatch}
              customProgramCacheKey={planetPatch ? () => 'planet-ring-shadow' : undefined}
            />
          )}
        </mesh>
        {sb?.rings && ringShadow && <Rings body={sb} shadow={ringShadow} />}
      </group>
      {sb?.atmosphere && <Atmosphere radius={radius} color={sb.atmosphere.color} strength={sb.atmosphere.strength} bodyId={id} />}
      {id === 'titan' && <Atmosphere radius={radius * 1.06} color="#e8b76a" strength={1.1} bodyId={id} />}
    </group>
  )
}
