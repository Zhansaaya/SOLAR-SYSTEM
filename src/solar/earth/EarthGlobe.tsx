import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { bodyById } from '../../data/solarSystem'
import { KM, world } from '../world'
import { useSolar } from '../store'
import { useBodyTransform, Atmosphere } from '../Body'
import { useLazyTexture } from '../textures'
import { latLonToLocal, type V3 } from '../ephemeris'
import { useLabels, labelState, type LabelSpec } from '../../labels/labels'
import {
  countryAt,
  disputedAt,
  linesToDashed,
  linesToSegments,
  loadBorders,
  loadCoast,
  loadCountryGeo,
  loadCountryMeta,
  loadDisputed,
  loadGeoLabels,
  loadIce,
  loadLakes,
  loadRivers,
  pathPolys,
  type CountryGeo,
  type CountryMeta,
  type DisputedArea,
  type Ring,
} from './earthData'
import { isLowPowerDevice } from '../../lib/hooks'
import { getQuality } from '../../lib/quality'

const EARTH = bodyById.get('earth')!
const R = EARTH.radiusKm * KM
const FLAT = EARTH.flattening ?? 1

// Muted political palette indexed by Natural Earth MAPCOLOR7 (1–7)
const POLITICAL = ['#000000', '#c9a86a', '#8fb37a', '#d48f7a', '#7fa6c9', '#b48fc9', '#d6c27a', '#7fc0b4']

/** shared state readable from the UI */
export const earthRuntime = {
  meta: null as null | { list: CountryMeta[]; byId: Map<string, CountryMeta>; byIso3: Map<string, CountryMeta> },
  disputed: [] as DisputedArea[],
  altitudeR: 99,
}

function useAltitude() {
  const [lod, setLod] = useState({ geo: 0 as 0 | 1 | 2, hiTex: false, near: false, rivers: 0 as 0 | 1 | 2, labels: false })
  useFrame(() => {
    const p = world.pos.get('earth')
    if (!p) return
    const d = Math.hypot(p[0] - world.cam[0], p[1] - world.cam[1], p[2] - world.cam[2])
    const alt = d / R - 1
    earthRuntime.altitudeR = alt
    const next = {
      geo: (alt > 2.5 ? 0 : alt > 0.45 ? 1 : 2) as 0 | 1 | 2,
      hiTex: alt < 1.3,
      near: alt < 12,
      rivers: (alt > 3 ? 0 : alt > 0.5 ? 1 : 2) as 0 | 1 | 2,
      labels: alt < 6,
    }
    if (next.geo !== lod.geo || next.hiTex !== lod.hiTex || next.near !== lod.near || next.rivers !== lod.rivers || next.labels !== lod.labels) setLod(next)
  })
  return lod
}

function segGeometry(arr: Float32Array) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3))
  return g
}

function dashedGeometry(lines: Ring[], radius: number) {
  const { pos, dist } = linesToDashed(lines, radius)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('lineDistance', new THREE.BufferAttribute(dist, 1))
  return g
}

function makeCanvas(w: number, h: number, mipmaps = true) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  if (!mipmaps) {
    // re-uploaded on every hover: skip mipmap generation to keep the update instant
    tex.generateMipmaps = false
    tex.minFilter = THREE.LinearFilter
  }
  return { canvas: c, ctx: c.getContext('2d', { willReadFrequently: false })!, tex }
}

/** world-space label position helper for a point on Earth’s surface */
function surfacePos(local: V3, lift: number) {
  return (out: V3): V3 | null => {
    const p = world.pos.get('earth')
    const b = world.basis.get('earth')
    if (!p || !b) return null
    const k = R * lift
    const lx = local[0] * k, ly = local[1] * k * FLAT, lz = local[2] * k
    out[0] = p[0] - world.cam[0] + b.x[0] * lx + b.y[0] * ly + b.z[0] * lz
    out[1] = p[1] - world.cam[1] + b.x[1] * lx + b.y[1] * ly + b.z[1] * lz
    out[2] = p[2] - world.cam[2] + b.x[2] * lx + b.y[2] * ly + b.z[2] * lz
    return out
  }
}
const earthOccluder = () => {
  const p = world.pos.get('earth')
  if (!p) return null
  return { c: [p[0] - world.cam[0], p[1] - world.cam[1], p[2] - world.cam[2]] as V3, r: R * 0.999 }
}

export default function EarthGlobe() {
  const group = useRef<THREE.Group>(null)
  const orient = useRef<THREE.Group>(null)
  const clouds = useRef<THREE.Mesh>(null)
  useBodyTransform('earth', group, orient)
  const layers = useSolar((s) => s.layers)
  const focusId = useSolar((s) => s.focusId)
  const selection = useSolar((s) => s.selection)
  const hovered = useSolar((s) => s.hoveredCountry)
  const setSolar = useSolar((s) => s.set)
  const select = useSolar((s) => s.select)
  const lod = useAltitude()
  const lowPower = useMemo(() => isLowPowerDevice(), [])
  const active = focusId === 'earth' || focusId === 'moon' || lod.near

  // ---------------------------------------------------------------- textures (lazy)
  const satellite = useLazyTexture('/textures/earth/satellite-4k.jpg')
  const satelliteHi = useLazyTexture('/textures/earth/satellite-8k.jpg', active && lod.hiTex && layers.base !== 'physical' && getQuality().hiresTextures)
  const physical = useLazyTexture('/textures/earth/physical-4k.jpg', layers.base === 'physical')
  const night = useLazyTexture('/textures/earth/night-4k.jpg', active && layers.night)
  const topo = useLazyTexture('/textures/earth/topo-4k.jpg', active, false)
  const ocean = useLazyTexture('/textures/earth/ocean-mask-2k.jpg', active, false)
  const cloudTex = useLazyTexture('/textures/earth/clouds-4k.jpg', layers.clouds, false)
  const baseMap = layers.base === 'physical' ? physical ?? satellite : (lod.hiTex && satelliteHi) || satellite

  // ---------------------------------------------------------------- material with night lights & ocean glint
  const uniforms = useMemo(() => ({ uSunView: { value: new THREE.Vector3(1, 0, 0) }, uNight: { value: 1 }, uOcean: { value: 1 } }), [])
  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 })
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.fragmentShader =
        'uniform vec3 uSunView;\nuniform float uNight;\nuniform float uOcean;\n' +
        shader.fragmentShader
          .replace(
            '#include <roughnessmap_fragment>',
            `float roughnessFactor = roughness;
            #ifdef USE_ROUGHNESSMAP
              vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
              roughnessFactor = mix( roughnessFactor, 0.5, texelRoughness.g * uOcean );
            #endif`,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
            float sunDot = dot( nonPerturbedNormal, uSunView );
            totalEmissiveRadiance *= uNight * smoothstep( 0.06, -0.2, sunDot );`,
          )
          .replace(
            '#include <opaque_fragment>',
            `// thin-atmosphere look: Rayleigh blue haze that thickens toward the lit limb
            {
              float mu = clamp( dot( nonPerturbedNormal, normalize( vViewPosition ) ), 0.0, 1.0 );
              float day = smoothstep( -0.12, 0.4, dot( nonPerturbedNormal, uSunView ) );
              float rim = pow( 1.0 - mu, 3.0 );
              outgoingLight = mix( outgoingLight, outgoingLight * vec3( 0.93, 0.97, 1.06 ), day * 0.6 );
              outgoingLight += vec3( 0.16, 0.32, 0.75 ) * ( rim * 0.55 + 0.035 ) * day;
            }
            #include <opaque_fragment>`,
          )
    }
    return m
  }, [uniforms])

  useEffect(() => {
    material.map = baseMap ?? null
    material.color.set(layers.base === 'political' ? '#8a8f99' : '#ffffff')
    material.bumpMap = layers.terrain ? topo : null
    material.bumpScale = 3.2
    material.roughnessMap = ocean
    material.emissiveMap = night
    material.emissive.set(night && layers.night ? '#ffd7a0' : '#000000')
    material.emissiveIntensity = 1.4
    uniforms.uNight.value = layers.night ? 1 : 0
    uniforms.uOcean.value = layers.oceans ? 1 : 0
    material.needsUpdate = true
  }, [material, baseMap, topo, ocean, night, layers.base, layers.terrain, layers.night, layers.oceans, uniforms])

  const sunWorld = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera }) => {
    const p = world.pos.get('earth')
    if (!p) return
    sunWorld.set(-p[0], -p[1], -p[2]).normalize().transformDirection(camera.matrixWorldInverse)
    uniforms.uSunView.value.copy(sunWorld)
    if (clouds.current) clouds.current.rotation.y = ((world.t / 3.6e6) * 0.004) % (Math.PI * 2)
  })

  // ---------------------------------------------------------------- data (lazy by level of detail)
  const [meta, setMeta] = useState<typeof earthRuntime.meta>(null)
  const [geo, setGeo] = useState<{ level: number; list: CountryGeo[] } | null>(null)
  const [disputed, setDisputed] = useState<DisputedArea[]>([])
  const [borderGeo, setBorderGeo] = useState<{ solid: THREE.BufferGeometry; disputed: THREE.BufferGeometry; control: THREE.BufferGeometry; other: THREE.BufferGeometry } | null>(null)
  const [coastGeo, setCoastGeo] = useState<THREE.BufferGeometry | null>(null)
  const [riverGeo, setRiverGeo] = useState<THREE.BufferGeometry | null>(null)
  const [lakes, setLakes] = useState<Awaited<ReturnType<typeof loadLakes>> | null>(null)
  const [ice, setIce] = useState<Ring[][] | null>(null)

  useEffect(() => {
    if (!active) return
    loadCountryMeta().then((m) => {
      earthRuntime.meta = m
      setMeta(m)
    })
    loadDisputed().then((d) => {
      earthRuntime.disputed = d
      setDisputed(d)
    })
  }, [active])

  useEffect(() => {
    if (!active) return
    let alive = true
    loadCountryGeo(lod.geo).then((list) => alive && setGeo((g) => (g && g.level > lod.geo ? g : { level: lod.geo, list })))
    loadBorders(lod.geo).then((b) => {
      if (!alive) return
      const lines = (f: (c: number) => boolean) => b.filter((x) => f(x.cls)).map((x) => x.line)
      setBorderGeo({
        solid: segGeometry(linesToSegments(lines((c) => c === 0), 1.0013)),
        disputed: dashedGeometry(lines((c) => c === 1 || c === 6), 1.0013),
        control: dashedGeometry(lines((c) => c === 2), 1.0013),
        other: dashedGeometry(lines((c) => c >= 3 && c <= 5), 1.0013),
      })
    })
    loadCoast(lod.geo).then((c) => alive && setCoastGeo(segGeometry(linesToSegments(c, 1.0011))))
    return () => {
      alive = false
    }
  }, [active, lod.geo])

  useEffect(() => {
    if (!active || !layers.rivers || lod.rivers === 0) return
    let alive = true
    loadRivers(lod.rivers as 1 | 2).then((rv) => alive && setRiverGeo(segGeometry(linesToSegments(rv.map((r) => r.line), 1.0012))))
    loadLakes(lod.rivers as 1 | 2).then((l) => alive && setLakes(l))
    return () => {
      alive = false
    }
  }, [active, layers.rivers, lod.rivers])

  useEffect(() => {
    if (layers.base === 'physical' && active) loadIce().then((i) => setIce(i))
  }, [layers.base, active])

  // ---------------------------------------------------------------- overlay canvases
  const overlay = useMemo(() => (lowPower ? makeCanvas(2048, 1024) : makeCanvas(4096, 2048)), [lowPower])
  const highlight = useMemo(() => makeCanvas(1536, 768, false), [])

  useEffect(() => {
    const { ctx, canvas, tex } = overlay
    const W = canvas.width
    const H = canvas.height
    ctx.clearRect(0, 0, W, H)
    if (layers.base === 'political' && geo && meta) {
      for (const c of geo.list) {
        const m = meta.byId.get(c.id)
        ctx.fillStyle = POLITICAL[m?.mapcolor ?? 1] ?? POLITICAL[1]
        ctx.globalAlpha = 0.78
        pathPolys(ctx, c.polys, W, H)
        ctx.fill('evenodd')
      }
      ctx.globalAlpha = 1
    }
    if (layers.base === 'physical' && ice) {
      ctx.fillStyle = 'rgba(236,246,255,0.55)'
      pathPolys(ctx, ice, W, H)
      ctx.fill('evenodd')
    }
    if (layers.rivers && lakes) {
      ctx.fillStyle = '#2f6fbf'
      for (const l of lakes) {
        pathPolys(ctx, l.polys, W, H)
        ctx.fill('evenodd')
      }
    }
    if (layers.borders && disputed.length) {
      // hatch disputed / breakaway areas so they are never shown as undisputed territory
      const pat = document.createElement('canvas')
      pat.width = pat.height = 8
      const pc = pat.getContext('2d')!
      pc.strokeStyle = 'rgba(255,196,92,0.85)'
      pc.lineWidth = 1.4
      pc.beginPath()
      pc.moveTo(0, 8)
      pc.lineTo(8, 0)
      pc.stroke()
      ctx.fillStyle = ctx.createPattern(pat, 'repeat')!
      for (const d of disputed) {
        pathPolys(ctx, d.polys, W, H)
        ctx.fill('evenodd')
      }
    }
    tex.needsUpdate = true
  }, [overlay, geo, meta, layers.base, layers.rivers, layers.borders, lakes, ice, disputed])

  const selectedCountry = selection?.type === 'country' ? selection.id : null
  useEffect(() => {
    const { ctx, canvas, tex } = highlight
    const W = canvas.width
    const H = canvas.height
    ctx.clearRect(0, 0, W, H)
    if (geo) {
      for (const [id, color] of [
        [hovered, 'rgba(255,255,255,0.22)'],
        [selectedCountry, 'rgba(101,207,255,0.32)'],
      ] as const) {
        if (!id) continue
        const c = geo.list.find((x) => x.id === id)
        if (!c) continue
        ctx.fillStyle = color
        pathPolys(ctx, c.polys, W, H)
        ctx.fill('evenodd')
      }
    }
    tex.needsUpdate = true
  }, [highlight, geo, hovered, selectedCountry])

  // vector outlines for hovered/selected countries (crisp at any zoom)
  const outline = (id: string | null) => {
    if (!id || !geo) return null
    const c = geo.list.find((x) => x.id === id)
    if (!c) return null
    return segGeometry(linesToSegments(c.polys.flatMap((p) => p), 1.0016, true))
  }
  const hoverOutline = useMemo(() => outline(hovered), [hovered, geo]) // eslint-disable-line react-hooks/exhaustive-deps
  const selectOutline = useMemo(() => outline(selectedCountry), [selectedCountry, geo]) // eslint-disable-line react-hooks/exhaustive-deps
  // free GPU buffers of geometries that were replaced (hover / LOD changes) — no memory growth
  useEffect(() => () => hoverOutline?.dispose(), [hoverOutline])
  useEffect(() => () => selectOutline?.dispose(), [selectOutline])
  useEffect(() => () => coastGeo?.dispose(), [coastGeo])
  useEffect(() => () => riverGeo?.dispose(), [riverGeo])
  useEffect(
    () => () => {
      if (borderGeo) for (const g of Object.values(borderGeo)) g.dispose()
    },
    [borderGeo],
  )

  // ---------------------------------------------------------------- picking
  const lastPick = useRef(0)
  const toLatLon = (e: ThreeEvent<PointerEvent | MouseEvent>): [number, number] | null => {
    if (!orient.current) return null
    const v = orient.current.worldToLocal(e.point.clone())
    v.y /= FLAT
    const l = v.length()
    if (!l) return null
    return [(Math.asin(v.y / l) * 180) / Math.PI, (Math.atan2(-v.z, v.x) * 180) / Math.PI]
  }
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (!geo || !layers.borders && layers.base !== 'political') return
    const now = performance.now()
    if (now - lastPick.current < 40) return
    lastPick.current = now
    const ll = toLatLon(e)
    if (!ll) return
    const id = countryAt(geo.list, ll[1], ll[0])
    if (id !== useSolar.getState().hoveredCountry) setSolar({ hoveredCountry: id })
    document.body.style.cursor = id ? 'pointer' : ''
  }
  const onOut = () => {
    setSolar({ hoveredCountry: null })
    document.body.style.cursor = ''
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > 6) return
    const ll = toLatLon(e)
    if (!ll || !geo) {
      select({ type: 'body', id: 'earth' })
      return
    }
    const di = layers.borders ? disputedAt(disputed, ll[1], ll[0]) : -1
    if (di >= 0) {
      select({ type: 'disputed', index: di })
      return
    }
    const id = countryAt(geo.list, ll[1], ll[0])
    select(id ? { type: 'country', id } : { type: 'body', id: 'earth' })
  }

  // ---------------------------------------------------------------- labels
  const setGroup = useLabels((s) => s.setGroup)
  const clearGroup = useLabels((s) => s.clearGroup)
  useEffect(() => {
    if (!meta || !lod.labels || !layers.labels) {
      clearGroup('earth-countries')
      clearGroup('earth-capitals')
      return
    }
    const countries: LabelSpec[] = meta.list
      .filter((c) => c.continent !== 'Seven seas (open ocean)' || c.population)
      .map((c) => {
        // label visibility follows the real land area, not the bounding box (overseas territories)
        const sqrtA = Math.sqrt(Math.max(1, c.areaKm2 ?? 1000))
        return {
          id: 'country:' + c.id,
          text: c.name,
          kind: 'country',
          priority: 10 + Math.log10(sqrtA) * 6,
          position: surfacePos(latLonToLocal(c.label[1], c.label[0]), 1.002),
          occluder: earthOccluder,
          onSurface: true,
          maxDistance: R * Math.min(4, Math.max(0.15, 0.15 + sqrtA / 700)),
          onClick: () => useSolar.getState().select({ type: 'country', id: c.id }),
        }
      })
    setGroup('earth-countries', countries)
    const capitals: LabelSpec[] = meta.list
      .filter((c) => c.capitalCoord && c.capital.length)
      .map((c) => ({
        id: 'capital:' + c.id,
        text: c.capital[0],
        kind: 'capital',
        priority: 4 + (c.unMember ? 1 : 0),
        position: surfacePos(latLonToLocal(c.capitalCoord![0], c.capitalCoord![1]), 1.0015),
        occluder: earthOccluder,
        onSurface: true,
        maxDistance: R * 0.55,
      }))
    setGroup('earth-capitals', capitals)
  }, [meta, lod.labels, layers.labels, setGroup, clearGroup])

  const [geoLabels, setGeoLabels] = useState<Awaited<ReturnType<typeof loadGeoLabels>> | null>(null)
  const showGeo = layers.geo || layers.base === 'physical'
  useEffect(() => {
    if ((showGeo || layers.oceans) && lod.labels) loadGeoLabels().then(setGeoLabels)
  }, [showGeo, layers.oceans, lod.labels])
  useEffect(() => {
    if (!geoLabels || !lod.labels) {
      clearGroup('earth-geo')
      return
    }
    const specs: LabelSpec[] = []
    const peaks = geoLabels.filter((l) => l.t === 'peak').sort((a, b) => (b.e ?? 0) - (a.e ?? 0)).slice(0, 160)
    for (const [gi, l] of geoLabels.entries()) {
      const isSea = l.t === 'sea' || l.t === 'ocean'
      if (isSea && !layers.oceans) continue
      if (!isSea && !showGeo) continue
      if (l.t === 'peak' && !peaks.includes(l)) continue
      if (l.t === 'island' || l.t === 'islands') continue
      specs.push({
        id: `geo:${gi}`,
        text: l.n,
        sub: l.t === 'peak' && l.e ? `${l.e.toLocaleString('en-US')} m` : undefined,
        kind: isSea ? 'sea' : l.t === 'peak' ? 'peak' : 'geo',
        priority: isSea ? (l.t === 'ocean' ? 9 : 6 - l.r * 0.5) : l.t === 'peak' ? 3 : 5 - l.r * 0.4,
        position: surfacePos(latLonToLocal(l.lat, l.lon), 1.002),
        occluder: earthOccluder,
        onSurface: true,
        maxDistance: R * (l.t === 'ocean' ? 4 : l.t === 'peak' ? 0.35 : Math.max(0.3, 2.2 - l.r * 0.28)),
        title: l.ru ? `${l.n} — ${l.ru}` : l.n,
      })
    }
    if (layers.rivers && lakes) {
      for (const [li, lk] of lakes.entries()) {
        if (!lk.name) continue
        const b = lk.bbox
        specs.push({
          id: `lake:${li}`,
          text: lk.name,
          kind: 'lake',
          priority: 4 + Math.log10(Math.max(0.01, (b[2] - b[0]) * (b[3] - b[1]))),
          position: surfacePos(latLonToLocal((b[1] + b[3]) / 2, (b[0] + b[2]) / 2), 1.002),
          occluder: earthOccluder,
          onSurface: true,
          maxDistance: R * 0.9,
        })
      }
    }
    setGroup('earth-geo', specs)
  }, [geoLabels, showGeo, layers.oceans, layers.rivers, lakes, lod.labels, setGroup, clearGroup])

  useEffect(() => {
    labelState.highlighted.clear()
    if (hovered) labelState.highlighted.add('country:' + hovered)
    if (selectedCountry) labelState.highlighted.add('country:' + selectedCountry)
  }, [hovered, selectedCountry])

  useEffect(
    () => () => {
      clearGroup('earth-countries')
      clearGroup('earth-capitals')
      clearGroup('earth-geo')
    },
    [clearGroup],
  )

  const showVectors = active && lod.near
  return (
    <group ref={group}>
      <group ref={orient}>
        <group scale={[R, R * FLAT, R]}>
          <mesh material={material} onPointerMove={onMove} onPointerOut={onOut} onClick={onClick}>
            <sphereGeometry args={[1, active ? 192 : 64, active ? 128 : 48]} />
          </mesh>
          {showVectors && (
            <>
              <mesh scale={1.0006} renderOrder={1}>
                <sphereGeometry args={[1, 128, 96]} />
                <meshBasicMaterial map={overlay.tex} transparent depthWrite={false} toneMapped={false} />
              </mesh>
              <mesh scale={1.0009} renderOrder={1}>
                <sphereGeometry args={[1, 128, 96]} />
                <meshBasicMaterial map={highlight.tex} transparent depthWrite={false} toneMapped={false} />
              </mesh>
            </>
          )}
          {layers.clouds && cloudTex && (
            <mesh ref={clouds} scale={1.006} renderOrder={2}>
              <sphereGeometry args={[1, 96, 64]} />
              <meshStandardMaterial alphaMap={cloudTex} color="#ffffff" transparent opacity={layers.borders && lod.geo === 2 ? 0.28 : layers.borders && lod.geo === 1 ? 0.55 : 0.9} depthWrite={false} roughness={1} />
            </mesh>
          )}
          {showVectors && coastGeo && (
            <lineSegments geometry={coastGeo} renderOrder={3}>
              <lineBasicMaterial color="#bfe6ff" transparent opacity={layers.base === 'political' ? 0.55 : 0.28} depthWrite={false} />
            </lineSegments>
          )}
          {showVectors && layers.borders && borderGeo && (
            <>
              <lineSegments geometry={borderGeo.solid} renderOrder={3}>
                <lineBasicMaterial color="#ffffff" transparent opacity={0.75} depthWrite={false} />
              </lineSegments>
              <lineSegments geometry={borderGeo.disputed} renderOrder={3}>
                <lineDashedMaterial color="#ffc45c" dashSize={0.006} gapSize={0.004} transparent opacity={0.95} depthWrite={false} />
              </lineSegments>
              <lineSegments geometry={borderGeo.control} renderOrder={3}>
                <lineDashedMaterial color="#ff7a7a" dashSize={0.004} gapSize={0.004} transparent opacity={0.95} depthWrite={false} />
              </lineSegments>
              <lineSegments geometry={borderGeo.other} renderOrder={3}>
                <lineDashedMaterial color="#d0d0d0" dashSize={0.002} gapSize={0.003} transparent opacity={0.8} depthWrite={false} />
              </lineSegments>
            </>
          )}
          {showVectors && layers.rivers && riverGeo && (
            <lineSegments geometry={riverGeo} renderOrder={3}>
              <lineBasicMaterial color="#5fb2ff" transparent opacity={0.85} depthWrite={false} />
            </lineSegments>
          )}
          {hoverOutline && (
            <lineSegments geometry={hoverOutline} renderOrder={4}>
              <lineBasicMaterial color="#ffffff" transparent opacity={0.9} depthWrite={false} />
            </lineSegments>
          )}
          {selectOutline && (
            <lineSegments geometry={selectOutline} renderOrder={5}>
              <lineBasicMaterial color="#65cfff" depthWrite={false} />
            </lineSegments>
          )}
        </group>
      </group>
      <Atmosphere radius={R} color={EARTH.atmosphere!.color} strength={EARTH.atmosphere!.strength} bodyId="earth" />
    </group>
  )
}
