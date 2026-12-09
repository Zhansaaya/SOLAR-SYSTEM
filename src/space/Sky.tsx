import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

// A procedural Milky Way rendered ONCE into an equirectangular texture on the GPU,
// then shown on a sky sphere that always surrounds the camera (it sits at infinity,
// so it never moves, flickers or parallaxes). Illustrative: the band follows the real
// galactic plane and is brightest toward the galactic centre in Sagittarius, but the
// cloud and dust-lane structure is generated, not mapped.

type V3 = [number, number, number]

const noiseGLSL = /* glsl */ `
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float vnoise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                   mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                   mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p, int oct) {
    float s = 0.0, a = 0.5, n = 0.0;
    for (int i = 0; i < 7; i++) {
      if (i >= oct) break;
      s += a * vnoise(p);
      n += a;
      p = p * 2.03 + vec3(1.7, 9.2, 3.1);
      a *= 0.5;
    }
    return s / n;
  }
`

const bakeVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`

const bakeFragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform mat3 uSceneToGal;
  uniform float uIntensity;
  ${noiseGLSL}
  void main() {
    float lon = (vUv.x - 0.5) * 6.28318530718;
    float lat = (vUv.y - 0.5) * 3.14159265359;
    vec3 dir = vec3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon));
    vec3 g = uSceneToGal * dir;              // galactic cartesian: x→centre, z→north pole
    float b = asin(clamp(g.z, -1.0, 1.0));    // galactic latitude
    float l = atan(g.y, g.x);                 // galactic longitude, 0 at the centre
    float cl = cos(l);

    // disc: thin band, thicker and brighter toward the centre (bulge)
    float thick = 0.10 + 0.07 * smoothstep(-0.2, 1.0, cl);
    float disc = exp(-pow(b / thick, 2.0));
    float bulge = exp(-(l * l) / 0.18 - (b * b) / 0.035);
    float along = 0.55 + 0.45 * smoothstep(-1.0, 1.0, cl);

    vec3 p = dir * 3.2;
    float warp = fbm(p * 1.3 + 4.0, 4);
    float clouds = fbm(p * 2.2 + warp * 1.4, 6);
    float fine = fbm(p * 7.0 + warp, 5);
    float star = clouds * 0.75 + fine * 0.35;
    // dark dust lanes hugging the plane (Great Rift-like), strongest near the centre
    float dust = smoothstep(0.48, 0.72, fbm(p * 2.8 + 11.0 + warp, 6));
    float rift = exp(-pow((b - 0.012) / 0.045, 2.0)) * smoothstep(-0.3, 0.9, cl);
    float dark = clamp(dust * disc * 1.15 + rift * 0.55 * dust + rift * 0.25, 0.0, 0.92);

    float I = (disc * along * (0.35 + star * 0.9) + bulge * (0.9 + clouds * 0.6)) * (1.0 - dark);
    // faint all-sky haze (zodiacal / unresolved light)
    I += 0.035 * fbm(p * 1.1 + 20.0, 3);
    I *= uIntensity;

    // colour: warm core, neutral-blue arms, slightly reddened where dust thins the light
    vec3 armCol = vec3(0.78, 0.84, 1.0);
    vec3 coreCol = vec3(1.0, 0.86, 0.68);
    vec3 col = mix(armCol, coreCol, clamp(bulge * 1.4 + 0.3 * smoothstep(0.3, 1.0, cl), 0.0, 1.0));
    col = mix(col, vec3(1.0, 0.72, 0.55), dark * 0.35);
    // a few soft emission regions along the plane (illustrative)
    float hii = smoothstep(0.74, 0.9, fbm(p * 3.6 + 40.0, 4)) * disc;
    col += vec3(0.55, 0.12, 0.22) * hii * 0.8;
    gl_FragColor = vec4(col * I, 1.0);
  }
`

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_Position.z = gl_Position.w * 0.9999; // pin to the far plane
  }
`
const skyFragment = /* glsl */ `
  varying vec3 vDir;
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform vec3 uBase;
  void main() {
    vec3 d = normalize(vDir);
    float lon = atan(d.z, d.x);
    float lat = asin(clamp(d.y, -1.0, 1.0));
    vec2 uv = vec2(lon / 6.28318530718 + 0.5, lat / 3.14159265359 + 0.5);
    vec3 c = texture2D(uMap, uv).rgb * uOpacity;
    // tiny dither removes banding in the dark gradients
    float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    gl_FragColor = vec4(uBase + c + (n - 0.5) / 255.0, 1.0);
  }
`

/** Bake the Milky Way texture once (shared between scenes with the same frame). */
const bakeCache = new Map<string, THREE.Texture>()
function bakeMilkyWay(gl: THREE.WebGLRenderer, key: string, galToScene: (l: number, b: number) => V3, size: number, intensity: number) {
  const hit = bakeCache.get(key)
  if (hit) return hit
  // rows of the scene→galactic matrix are the scene directions of the galactic axes
  const X = galToScene(0, 0)
  const Y = galToScene(Math.PI / 2, 0)
  const Z = galToScene(0, Math.PI / 2)
  const m = new THREE.Matrix3().set(X[0], X[1], X[2], Y[0], Y[1], Y[2], Z[0], Z[1], Z[2])
  const rt = new THREE.WebGLRenderTarget(size, size / 2, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: false,
    depthBuffer: false,
    wrapS: THREE.RepeatWrapping,
  })
  const mat = new THREE.ShaderMaterial({ vertexShader: bakeVertex, fragmentShader: bakeFragment, uniforms: { uSceneToGal: { value: m }, uIntensity: { value: intensity } }, depthTest: false, depthWrite: false })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat)
  const scene = new THREE.Scene()
  scene.add(quad)
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const prev = gl.getRenderTarget()
  const prevAuto = gl.autoClear
  gl.autoClear = true
  gl.setRenderTarget(rt)
  gl.render(scene, cam)
  gl.setRenderTarget(prev)
  gl.autoClear = prevAuto
  quad.geometry.dispose()
  mat.dispose()
  rt.texture.wrapS = THREE.RepeatWrapping
  bakeCache.set(key, rt.texture)
  return rt.texture
}

export default function Sky({ frame, galToScene, size = 2048, intensity = 0.16, opacity = 1, base = '#04050d' }: { frame: string; galToScene: (l: number, b: number) => V3; size?: number; intensity?: number; opacity?: number; base?: string }) {
  const gl = useThree((s) => s.gl)
  const mesh = useRef<THREE.Mesh>(null)
  const texture = useMemo(() => bakeMilkyWay(gl, `${frame}:${size}:${intensity}`, galToScene, size, intensity), [gl, frame, galToScene, size, intensity])
  const uniforms = useMemo(() => {
    const c = new THREE.Color(base)
    return { uMap: { value: texture }, uOpacity: { value: opacity }, uBase: { value: new THREE.Vector3(c.r, c.g, c.b) } }
  }, [texture, opacity, base])
  // the sky always surrounds the camera (at infinity)
  useFrame(({ camera }) => {
    mesh.current?.position.copy(camera.position)
  })
  return (
    <mesh ref={mesh} renderOrder={-200} frustumCulled={false}>
      <sphereGeometry args={[100, 64, 32]} />
      <shaderMaterial vertexShader={skyVertex} fragmentShader={skyFragment} uniforms={uniforms} side={THREE.BackSide} depthWrite={false} depthTest={false} toneMapped={false} />
    </mesh>
  )
}
