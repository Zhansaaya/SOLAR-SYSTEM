// Procedural "astronomical image" renderer. Every object gets a deterministic,
// scientifically-inspired portrait drawn on a 2D canvas (transparent background).
// Real photographs can be supplied via `image` in the data; this is the fallback.

import type { Visual } from '../data/types'
import { hexToRgb, kelvinToRgb, rgba, mixRgb, starColor } from '../lib/color'
import { seeded } from '../lib/random'

type RGB = [number, number, number]
type Ctx = CanvasRenderingContext2D

export interface ArtSpec {
  id: string
  visual: Visual
  temperatureK?: number | null
}

const TAU = Math.PI * 2

export function drawObjectArt(ctx: Ctx, w: number, h: number, spec: ArtSpec, t = 0) {
  ctx.save()
  ctx.clearRect(0, 0, w, h)
  const rand = seeded(spec.id)
  const cx = w / 2
  const cy = h / 2
  const R = Math.min(w, h) / 2
  const k = spec.visual.kind
  switch (k) {
    case 'sun':
      backdropStars(ctx, w, h, rand, 40)
      drawSun(ctx, cx, cy, R * 0.42, t, rand)
      break
    case 'star':
      backdropStars(ctx, w, h, rand, 60)
      drawStar(ctx, cx, cy, R, spec, rand)
      break
    case 'star-giant':
      backdropStars(ctx, w, h, rand, 50)
      drawGiant(ctx, cx, cy, R * 0.55, spec, t, rand)
      break
    case 'planet':
      backdropStars(ctx, w, h, rand, 50)
      drawPlanet(ctx, cx, cy, R * 0.5, spec.visual.preset ?? 'rocky', t, rand, spec.visual.rings)
      break
    case 'galaxy-spiral':
    case 'galaxy-barred':
    case 'galaxy-milkyway':
      backdropStars(ctx, w, h, rand, 70)
      drawSpiral(ctx, cx, cy, R * 0.92, spec, rand)
      break
    case 'galaxy-elliptical':
      backdropStars(ctx, w, h, rand, 60)
      drawElliptical(ctx, cx, cy, R, rand, true)
      break
    case 'galaxy-irregular':
      backdropStars(ctx, w, h, rand, 60)
      drawIrregular(ctx, cx, cy, R, spec, rand)
      break
    case 'galaxy-sombrero':
      backdropStars(ctx, w, h, rand, 60)
      drawSombrero(ctx, cx, cy, R, rand)
      break
    case 'galaxy-centaurus':
      backdropStars(ctx, w, h, rand, 60)
      drawCentaurus(ctx, cx, cy, R, rand)
      break
    case 'nebula':
      drawNebula(ctx, w, h, spec.visual.palette ?? ['#ff6a8a', '#6fe3ff', '#9277ff'], rand)
      break
    case 'nebula-crab':
      drawCrab(ctx, w, h, rand)
      break
    case 'nebula-pillars':
      drawPillars(ctx, w, h, rand)
      break
    case 'nebula-horsehead':
      drawHorsehead(ctx, w, h, rand)
      break
    case 'nebula-ring':
      backdropStars(ctx, w, h, rand, 70)
      drawRingNebula(ctx, cx, cy, R, spec.visual.palette ?? ['#5fd6ff', '#9be8a8', '#ff7a5c'], rand)
      break
    case 'black-hole':
      backdropStars(ctx, w, h, rand, 90)
      drawBlackHole(ctx, cx, cy, R, spec.visual.palette ?? ['#ffb066', '#ff6a3d', '#fff1cf'], t)
      break
    case 'pulsar':
      backdropStars(ctx, w, h, rand, 70)
      drawPulsar(ctx, cx, cy, R, t)
      break
    case 'quasar':
      backdropStars(ctx, w, h, rand, 80)
      drawQuasar(ctx, cx, cy, R, rand)
      break
    case 'comet':
      backdropStars(ctx, w, h, rand, 80)
      drawComet(ctx, w, h, rand)
      break
    case 'asteroid':
      backdropStars(ctx, w, h, rand, 60)
      drawRock(ctx, cx, cy, R * 0.46, rand, false)
      break
    case 'dwarf-planet':
      backdropStars(ctx, w, h, rand, 60)
      drawRock(ctx, cx, cy, R * 0.46, rand, true)
      break
    case 'supernova':
      backdropStars(ctx, w, h, rand, 80)
      drawSupernova(ctx, cx, cy, R, rand)
      break
    case 'supernova-remnant':
      backdropStars(ctx, w, h, rand, 70)
      drawRemnant(ctx, cx, cy, R, rand)
      break
    case 'cluster':
      backdropStars(ctx, w, h, rand, 60)
      drawCluster(ctx, w, h, rand)
      break
    case 'constellation':
      backdropStars(ctx, w, h, rand, 120)
      break
  }
  ctx.restore()
}

/** Kinds that benefit from continuous animation (rotation / pulsing) */
export const animatedKinds = new Set(['planet', 'sun', 'black-hole', 'pulsar', 'star-giant'])

// ---------------------------------------------------------------- helpers

function glow(ctx: Ctx, x: number, y: number, r: number, col: RGB, a = 1, inner = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, rgba(mixRgb(col, [255, 255, 255], 0.6 * inner), a))
  g.addColorStop(0.15, rgba(col, a * 0.65))
  g.addColorStop(0.45, rgba(col, a * 0.18))
  g.addColorStop(1, rgba(col, 0))
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}

function backdropStars(ctx: Ctx, w: number, h: number, rand: () => number, n: number) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const scale = Math.max(1, (w * h) / 160000)
  const count = Math.round(n * scale)
  for (let i = 0; i < count; i++) {
    const x = rand() * w
    const y = rand() * h
    const s = rand()
    const a = 0.2 + s * 0.6
    const r = 0.4 + Math.pow(s, 4) * 1.6
    // fade out towards the edges so the art blends into the page
    const dx = (x - w / 2) / (w / 2)
    const dy = (y - h / 2) / (h / 2)
    const edge = Math.max(0, 1 - Math.pow(Math.hypot(dx, dy) / 1.25, 3))
    ctx.fillStyle = `rgba(${220 + rand() * 35},${220 + rand() * 35},255,${a * edge})`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, TAU)
    ctx.fill()
  }
  ctx.restore()
}

function spikes(ctx: Ctx, x: number, y: number, len: number, col: RGB, a = 0.6) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (const ang of [0, Math.PI / 2]) {
    for (const dir of [1, -1]) {
      const ex = x + Math.cos(ang) * len * dir
      const ey = y + Math.sin(ang) * len * dir
      const g = ctx.createLinearGradient(x, y, ex, ey)
      g.addColorStop(0, rgba(col, a))
      g.addColorStop(1, rgba(col, 0))
      ctx.strokeStyle = g
      ctx.lineWidth = Math.max(1, len * 0.012)
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(ex, ey)
      ctx.stroke()
    }
  }
  ctx.restore()
}

function edgeMask(ctx: Ctx, w: number, h: number) {
  // soft radial vignette that fades art into transparency
  ctx.save()
  ctx.globalCompositeOperation = 'destination-in'
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.62)
  g.addColorStop(0, 'rgba(0,0,0,1)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  ctx.restore()
}

// ---------------------------------------------------------------- stars

function drawStar(ctx: Ctx, cx: number, cy: number, R: number, spec: ArtSpec, rand: () => number) {
  const col = hexToRgb(spec.visual.color ?? starColor(spec.temperatureK))
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  glow(ctx, cx, cy, R * 0.95, col, 0.55)
  glow(ctx, cx, cy, R * 0.45, col, 0.9)
  // corona streaks
  for (let i = 0; i < 18; i++) {
    const a = rand() * TAU
    const len = R * (0.25 + rand() * 0.35)
    const g = ctx.createLinearGradient(cx, cy, cx + Math.cos(a) * len, cy + Math.sin(a) * len)
    g.addColorStop(0, rgba(col, 0.25))
    g.addColorStop(1, rgba(col, 0))
    ctx.strokeStyle = g
    ctx.lineWidth = 1 + rand() * 2
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len)
    ctx.stroke()
  }
  // photosphere core
  const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.13)
  core.addColorStop(0, 'rgba(255,255,255,1)')
  core.addColorStop(0.6, rgba(mixRgb(col, [255, 255, 255], 0.5), 1))
  core.addColorStop(1, rgba(col, 0))
  ctx.fillStyle = core
  ctx.beginPath()
  ctx.arc(cx, cy, R * 0.13, 0, TAU)
  ctx.fill()
  spikes(ctx, cx, cy, R * 0.9, mixRgb(col, [255, 255, 255], 0.4), 0.5)
  if (spec.visual.binary) {
    const bx = cx + R * 0.36
    const by = cy - R * 0.18
    const c2: RGB = spec.temperatureK && spec.temperatureK < 5000 ? [255, 200, 150] : [200, 225, 255]
    glow(ctx, bx, by, R * 0.16, c2, 0.9)
    ctx.fillStyle = 'rgba(255,255,255,0.95)'
    ctx.beginPath()
    ctx.arc(bx, by, R * 0.025, 0, TAU)
    ctx.fill()
    // faint orbit
    ctx.strokeStyle = rgba(col, 0.15)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.ellipse(cx + R * 0.05, cy, R * 0.38, R * 0.2, -0.45, 0, TAU)
    ctx.stroke()
  }
  ctx.restore()
}

function drawSun(ctx: Ctx, cx: number, cy: number, r: number, t: number, rand: () => number) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  glow(ctx, cx, cy, r * 2.4, [255, 170, 60], 0.45)
  glow(ctx, cx, cy, r * 1.5, [255, 200, 90], 0.6)
  ctx.restore()
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, TAU)
  ctx.clip()
  const body = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, r * 0.1, cx, cy, r)
  body.addColorStop(0, '#fff7d0')
  body.addColorStop(0.55, '#ffc24a')
  body.addColorStop(0.9, '#ff8a1e')
  body.addColorStop(1, '#e0560e')
  ctx.fillStyle = body
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
  // granulation
  const gr = seeded(99)
  ctx.globalCompositeOperation = 'overlay'
  for (let i = 0; i < 260; i++) {
    const a = gr() * TAU
    const d = Math.sqrt(gr()) * r
    const x = cx + Math.cos(a + t * 0.02) * d
    const y = cy + Math.sin(a) * d
    ctx.fillStyle = gr() > 0.5 ? 'rgba(255,255,220,0.25)' : 'rgba(150,50,0,0.25)'
    ctx.beginPath()
    ctx.arc(x, y, r * (0.02 + gr() * 0.05), 0, TAU)
    ctx.fill()
  }
  // sunspots
  ctx.globalCompositeOperation = 'source-over'
  for (let i = 0; i < 3; i++) {
    const lon = rand() * TAU + t * 0.08
    const lat = (rand() - 0.5) * 0.9
    const vis = Math.cos(lon)
    if (vis <= 0) continue
    const x = cx + Math.sin(lon) * Math.cos(lat) * r
    const y = cy + Math.sin(lat) * r
    ctx.fillStyle = 'rgba(80,25,0,0.55)'
    ctx.beginPath()
    ctx.ellipse(x, y, r * 0.05 * vis, r * 0.04, 0, 0, TAU)
    ctx.fill()
  }
  ctx.restore()
  // prominences on limb
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 5; i++) {
    const a = rand() * TAU
    const x = cx + Math.cos(a) * r
    const y = cy + Math.sin(a) * r
    ctx.strokeStyle = 'rgba(255,120,60,0.35)'
    ctx.lineWidth = r * 0.03
    ctx.beginPath()
    ctx.arc(x, y, r * (0.06 + rand() * 0.08), a + Math.PI * 0.9, a + Math.PI * 2.1)
    ctx.stroke()
  }
  ctx.restore()
}

function drawGiant(ctx: Ctx, cx: number, cy: number, r: number, spec: ArtSpec, t: number, rand: () => number) {
  const col = hexToRgb(spec.visual.color ?? starColor(spec.temperatureK))
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  glow(ctx, cx, cy, r * 1.9, col, 0.4, 0.2)
  ctx.restore()
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, TAU)
  ctx.clip()
  const body = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.05, cx, cy, r)
  body.addColorStop(0, rgba(mixRgb(col, [255, 240, 200], 0.6), 1))
  body.addColorStop(0.6, rgba(col, 1))
  body.addColorStop(1, rgba(mixRgb(col, [60, 10, 0], 0.6), 1))
  ctx.fillStyle = body
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
  // giant convection cells — only a handful cover the whole surface of a supergiant
  const cells = seeded(spec.id + 'cells')
  for (let i = 0; i < 26; i++) {
    const a = cells() * TAU
    const d = Math.sqrt(cells()) * r
    const x = cx + Math.cos(a + t * 0.01) * d
    const y = cy + Math.sin(a + t * 0.008) * d
    const s = r * (0.15 + cells() * 0.25)
    const g = ctx.createRadialGradient(x, y, 0, x, y, s)
    const bright = cells() > 0.5
    g.addColorStop(0, bright ? 'rgba(255,230,180,0.22)' : 'rgba(70,10,0,0.28)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - s, y - s, s * 2, s * 2)
  }
  // limb darkening
  const limb = ctx.createRadialGradient(cx, cy, r * 0.55, cx, cy, r)
  limb.addColorStop(0, 'rgba(0,0,0,0)')
  limb.addColorStop(1, 'rgba(20,0,0,0.55)')
  ctx.fillStyle = limb
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
  ctx.restore()
  // outflowing dusty envelope
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 6; i++) {
    const a = rand() * TAU
    const x = cx + Math.cos(a) * r * 1.2
    const y = cy + Math.sin(a) * r * 1.2
    glow(ctx, x, y, r * 0.6, mixRgb(col, [255, 120, 60], 0.3), 0.08, 0)
  }
  ctx.restore()
}

// ---------------------------------------------------------------- planets

interface PlanetPreset {
  bands: string[]
  turbulence: number
  features?: (ctx: Ctx, cx: number, cy: number, r: number, rot: number, rand: () => number) => void
  atmosphere?: string
  rings?: { inner: number; outer: number; color: string; tilt: number; squash: number }
}

/** project a (longitude, latitude) surface point onto the disc */
function surf(cx: number, cy: number, r: number, lon: number, lat: number) {
  const vis = Math.cos(lon) * Math.cos(lat)
  return { x: cx + Math.sin(lon) * Math.cos(lat) * r, y: cy - Math.sin(lat) * r, vis, scaleX: Math.max(0, Math.cos(lon)) }
}

function spot(ctx: Ctx, cx: number, cy: number, r: number, lon: number, lat: number, size: number, color: string) {
  const p = surf(cx, cy, r, lon, lat)
  if (p.vis <= 0.02) return
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(p.x, p.y, Math.max(0.3, size * r * p.scaleX), size * r * Math.max(0.3, Math.cos(lat)), 0, 0, TAU)
  ctx.fill()
}

const PRESETS: Record<string, PlanetPreset> = {
  mercury: {
    bands: ['#8f8a84', '#a19b93', '#7d7873', '#9a948c'],
    turbulence: 0.05,
    features: (ctx, cx, cy, r, rot, rand) => {
      for (let i = 0; i < 40; i++) {
        const lon = rand() * TAU + rot
        const lat = Math.asin(rand() * 2 - 1)
        const s = 0.02 + Math.pow(rand(), 2) * 0.08
        spot(ctx, cx, cy, r, lon, lat, s, 'rgba(60,56,52,0.45)')
        spot(ctx, cx, cy, r, lon - 0.01, lat + 0.01, s * 0.7, 'rgba(190,184,176,0.25)')
      }
    },
  },
  venus: {
    bands: ['#f1dfae', '#e4c88c', '#f6e7bf', '#dcbb7c', '#eed6a0'],
    turbulence: 0.14,
    atmosphere: 'rgba(255,230,170,0.35)',
  },
  earth: {
    bands: ['#1f4fa8', '#2a63c4', '#1d4796', '#2b6acb'],
    turbulence: 0.02,
    atmosphere: 'rgba(120,190,255,0.45)',
    features: (ctx, cx, cy, r, rot) => {
      const land = seeded('earth-land')
      const greens = ['rgba(64,128,70,0.95)', 'rgba(120,140,70,0.95)', 'rgba(170,150,95,0.9)']
      for (let c = 0; c < 9; c++) {
        const lon0 = land() * TAU
        const lat0 = (land() - 0.5) * 1.6
        for (let i = 0; i < 18; i++) {
          spot(ctx, cx, cy, r, lon0 + (land() - 0.5) * 0.7 + rot, lat0 + (land() - 0.5) * 0.5, 0.05 + land() * 0.09, greens[i % 3])
        }
      }
      // polar ice
      ctx.fillStyle = 'rgba(240,248,255,0.9)'
      ctx.beginPath()
      ctx.ellipse(cx, cy - r * 0.94, r * 0.45, r * 0.1, 0, 0, TAU)
      ctx.ellipse(cx, cy + r * 0.95, r * 0.5, r * 0.1, 0, 0, TAU)
      ctx.fill()
      // clouds drift slightly faster than the surface
      const cl = seeded('earth-clouds')
      for (let i = 0; i < 60; i++) {
        spot(ctx, cx, cy, r, cl() * TAU + rot * 1.25, (cl() - 0.5) * 2.4, 0.03 + cl() * 0.08, 'rgba(255,255,255,0.55)')
      }
    },
  },
  mars: {
    bands: ['#c1502c', '#d0643c', '#b5492a', '#cf7449'],
    turbulence: 0.06,
    atmosphere: 'rgba(255,160,120,0.25)',
    features: (ctx, cx, cy, r, rot, rand) => {
      for (let i = 0; i < 26; i++) {
        spot(ctx, cx, cy, r, rand() * TAU + rot, (rand() - 0.5) * 1.4, 0.04 + rand() * 0.1, 'rgba(90,35,20,0.4)')
      }
      ctx.fillStyle = 'rgba(250,245,240,0.85)'
      ctx.beginPath()
      ctx.ellipse(cx, cy - r * 0.95, r * 0.3, r * 0.07, 0, 0, TAU)
      ctx.fill()
    },
  },
  jupiter: {
    bands: ['#e9dcc4', '#c99c6e', '#f2e6d0', '#b07a4f', '#e3cfac', '#a86c43', '#efe2c8', '#c08b5c'],
    turbulence: 0.12,
    features: (ctx, cx, cy, r, rot) => {
      // Great Red Spot
      const p = surf(cx, cy, r, 0.8 + rot, -0.38)
      if (p.vis > 0.05) {
        ctx.fillStyle = 'rgba(190,80,50,0.85)'
        ctx.beginPath()
        ctx.ellipse(p.x, p.y, r * 0.14 * p.scaleX, r * 0.075, 0, 0, TAU)
        ctx.fill()
        ctx.strokeStyle = 'rgba(240,200,170,0.6)'
        ctx.lineWidth = r * 0.01
        ctx.stroke()
      }
    },
  },
  saturn: {
    bands: ['#ead7a8', '#d9bf85', '#f1e2bb', '#c9aa70', '#e6cf98'],
    turbulence: 0.05,
    rings: { inner: 1.25, outer: 2.25, color: '220,200,160', tilt: -0.3, squash: 0.32 },
  },
  uranus: {
    bands: ['#a9e7ea', '#9fe0e6', '#b5ecee'],
    turbulence: 0.02,
    atmosphere: 'rgba(170,240,245,0.35)',
    rings: { inner: 1.5, outer: 1.75, color: '190,230,235', tilt: 1.35, squash: 0.18 },
  },
  neptune: {
    bands: ['#3a62d6', '#3157c4', '#4471e0', '#2c4fb5'],
    turbulence: 0.08,
    atmosphere: 'rgba(110,150,255,0.4)',
    features: (ctx, cx, cy, r, rot) => {
      const p = surf(cx, cy, r, 1.2 + rot, -0.35)
      if (p.vis > 0.05) {
        ctx.fillStyle = 'rgba(20,30,90,0.7)'
        ctx.beginPath()
        ctx.ellipse(p.x, p.y, r * 0.12 * p.scaleX, r * 0.06, 0, 0, TAU)
        ctx.fill()
      }
      const q = surf(cx, cy, r, 1.4 + rot * 1.3, -0.25)
      if (q.vis > 0.05) {
        ctx.fillStyle = 'rgba(240,248,255,0.8)'
        ctx.beginPath()
        ctx.ellipse(q.x, q.y, r * 0.06 * q.scaleX, r * 0.015, 0, 0, TAU)
        ctx.fill()
      }
    },
  },
  rocky: { bands: ['#9a8f82', '#857a6e', '#a69b8d'], turbulence: 0.08, features: craters },
  'rocky-hot': { bands: ['#b9714f', '#9c5a3e', '#c98762'], turbulence: 0.1, features: craters, atmosphere: 'rgba(255,150,100,0.2)' },
  'rocky-temperate': {
    bands: ['#5d8fb8', '#6f9fc8', '#4f7fa8'],
    turbulence: 0.06,
    atmosphere: 'rgba(150,200,255,0.35)',
    features: (ctx, cx, cy, r, rot, rand) => {
      for (let i = 0; i < 30; i++) spot(ctx, cx, cy, r, rand() * TAU + rot, (rand() - 0.5) * 1.8, 0.04 + rand() * 0.08, 'rgba(230,240,255,0.35)')
    },
  },
  'rocky-cold': { bands: ['#c8d6e2', '#b4c4d2', '#dbe5ee'], turbulence: 0.04, features: craters },
  gas: { bands: ['#e2c49a', '#c9a074', '#edd8b5', '#b88a5c'], turbulence: 0.1 },
}

function craters(ctx: Ctx, cx: number, cy: number, r: number, rot: number, rand: () => number) {
  for (let i = 0; i < 25; i++) {
    spot(ctx, cx, cy, r, rand() * TAU + rot, Math.asin(rand() * 2 - 1), 0.02 + rand() * 0.06, 'rgba(40,35,30,0.35)')
  }
}

/** Ring parameters of a planet preset, if it has rings */
export function presetRings(presetId: string | undefined, force?: boolean) {
  const p = presetId ? PRESETS[presetId] : undefined
  return p?.rings ?? (force ? { inner: 1.3, outer: 2, color: '220,200,170', tilt: -0.3, squash: 0.3 } : undefined)
}

export function drawPlanet(ctx: Ctx, cx: number, cy: number, r: number, presetId: string, t: number, rand: () => number, forceRings?: boolean) {
  const p = PRESETS[presetId] ?? PRESETS.rocky
  const rot = t * 0.12
  const rings = p.rings ?? (forceRings ? { inner: 1.3, outer: 2, color: '220,200,170', tilt: -0.3, squash: 0.3 } : undefined)
  const base = hexToRgb(p.bands[0])

  // halo
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  glow(ctx, cx, cy, r * 1.7, base, 0.18, 0)
  ctx.restore()

  if (rings) drawPlanetRings(ctx, cx, cy, r, rings, 'back')

  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, TAU)
  ctx.clip()
  // base fill so turbulent band edges never leave gaps
  ctx.fillStyle = p.bands[0]
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
  // latitude bands with turbulent edges that drift with rotation
  const n = p.bands.length * 2
  const bh = (r * 2) / n
  for (let i = 0; i <= n; i++) {
    ctx.fillStyle = p.bands[i % p.bands.length]
    const y0 = cy - r + i * bh
    ctx.beginPath()
    ctx.moveTo(cx - r, y0)
    for (let s = 0; s <= 24; s++) {
      const x = cx - r + (s / 24) * r * 2
      const wv = Math.sin(s * 0.8 + i * 1.7 + rot * 6) * bh * p.turbulence * 2 + Math.sin(s * 2.3 + i + rot * 9) * bh * p.turbulence
      ctx.lineTo(x, y0 + wv)
    }
    ctx.lineTo(cx + r, y0 + bh + 2)
    ctx.lineTo(cx - r, y0 + bh + 2)
    ctx.closePath()
    ctx.fill()
  }
  p.features?.(ctx, cx, cy, r, rot, seeded(presetId + 'f'))
  // day/night terminator + limb darkening
  const sh = ctx.createRadialGradient(cx - r * 0.45, cy - r * 0.4, r * 0.05, cx, cy, r * 1.2)
  sh.addColorStop(0, 'rgba(255,255,255,0.22)')
  sh.addColorStop(0.45, 'rgba(0,0,0,0)')
  sh.addColorStop(0.8, 'rgba(3,4,14,0.55)')
  sh.addColorStop(1, 'rgba(3,4,14,0.95)')
  ctx.fillStyle = sh
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
  ctx.restore()

  // atmosphere rim
  if (p.atmosphere) {
    ctx.save()
    ctx.strokeStyle = p.atmosphere
    ctx.lineWidth = r * 0.05
    ctx.beginPath()
    ctx.arc(cx, cy, r * 1.01, Math.PI * 0.95, Math.PI * 1.75)
    ctx.stroke()
    ctx.restore()
  }

  if (rings) drawPlanetRings(ctx, cx, cy, r, rings, 'front')
  void rand
}

export function drawPlanetRings(ctx: Ctx, cx: number, cy: number, r: number, ring: NonNullable<PlanetPreset['rings']>, half: 'back' | 'front') {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(ring.tilt)
  ctx.scale(1, ring.squash)
  const start = half === 'back' ? Math.PI : 0
  const end = half === 'back' ? TAU : Math.PI
  const steps = 26
  for (let i = 0; i < steps; i++) {
    const k = i / steps
    const rr = r * (ring.inner + (ring.outer - ring.inner) * k)
    // Cassini-division-like gap
    const gap = k > 0.62 && k < 0.68
    const a = gap ? 0.04 : (0.25 + 0.35 * Math.sin(k * 19) ** 2) * (half === 'back' ? 0.7 : 1)
    ctx.strokeStyle = `rgba(${ring.color},${a})`
    ctx.lineWidth = ((ring.outer - ring.inner) * r) / steps + 0.6
    ctx.beginPath()
    ctx.arc(0, 0, rr, start, end)
    ctx.stroke()
  }
  ctx.restore()
}

// ---------------------------------------------------------------- galaxies

function drawSpiral(ctx: Ctx, cx: number, cy: number, R: number, spec: ArtSpec, rand: () => number) {
  const mw = spec.visual.kind === 'galaxy-milkyway'
  const barred = mw || spec.visual.kind === 'galaxy-barred'
  const pal = (spec.visual.palette ?? ['#ffe9c7', '#9db8ff', '#c9a4ff']).map(hexToRgb)
  const incline = mw ? 0.55 : 0.45 + rand() * 0.4
  const angle = rand() * Math.PI
  const arms = mw ? 4 : 2
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(angle)
  ctx.scale(1, incline)
  ctx.globalCompositeOperation = 'lighter'
  // diffuse disk
  glow(ctx, 0, 0, R * 0.95, pal[1], 0.3, 0)
  glow(ctx, 0, 0, R * 0.55, pal[0], 0.35, 0)
  // soft clouds tracing the arms
  for (let i = 0; i < 70; i++) {
    const arm = i % arms
    const rr = 0.15 + rand() * 0.75
    const th = (arm / arms) * TAU + Math.log(rr * 8 + 1) * 2.6 + (rand() - 0.5) * 0.25
    const c = rand() > 0.85 ? pal[2] : pal[1]
    glow(ctx, Math.cos(th) * rr * R, Math.sin(th) * rr * R, R * (0.06 + rand() * 0.1), c, 0.16, 0.2)
  }
  // arms made of thousands of points along logarithmic spirals
  const N = 4200
  for (let i = 0; i < N; i++) {
    const arm = i % arms
    const tt = Math.pow(rand(), 0.8)
    const rr = (barred ? 0.18 : 0.06) + tt * 0.85
    const theta = (arm / arms) * TAU + Math.log(rr * 8 + 1) * 2.6 + (rand() - 0.5) * (0.55 - tt * 0.25)
    const spread = (rand() - 0.5) * 0.08 * R
    const x = Math.cos(theta) * rr * R + spread
    const y = Math.sin(theta) * rr * R + spread
    const c = tt < 0.25 ? pal[0] : rand() > 0.94 ? pal[2] : pal[1]
    const a = (0.15 + rand() * 0.5) * (1 - tt * 0.6)
    const s = rand() > 0.985 ? 2.2 : 0.6 + rand() * 0.9
    ctx.fillStyle = rgba(c, a)
    ctx.fillRect(x, y, s, s)
  }
  // dust lanes
  ctx.globalCompositeOperation = 'source-over'
  for (let arm = 0; arm < arms; arm++) {
    ctx.strokeStyle = 'rgba(8,6,16,0.35)'
    ctx.lineWidth = R * 0.025
    ctx.beginPath()
    for (let s = 0; s <= 60; s++) {
      const rr = 0.15 + (s / 60) * 0.7
      const th = (arm / arms) * TAU + Math.log(rr * 8 + 1) * 2.6 - 0.18
      const x = Math.cos(th) * rr * R
      const y = Math.sin(th) * rr * R
      if (s === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  ctx.globalCompositeOperation = 'lighter'
  if (barred) {
    ctx.save()
    ctx.scale(1, 0.32)
    glow(ctx, 0, 0, R * 0.3, pal[0], 0.7)
    ctx.restore()
  }
  glow(ctx, 0, 0, R * 0.38, pal[0], 0.95)
  glow(ctx, 0, 0, R * 0.1, [255, 250, 235], 1)
  ctx.restore()
}

function drawElliptical(ctx: Ctx, cx: number, cy: number, R: number, rand: () => number, jet: boolean) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.translate(cx, cy)
  ctx.scale(1, 0.82)
  glow(ctx, 0, 0, R * 0.9, [255, 214, 170], 0.5, 0.3)
  glow(ctx, 0, 0, R * 0.35, [255, 236, 210], 0.9)
  // globular clusters
  for (let i = 0; i < 120; i++) {
    const a = rand() * TAU
    const d = Math.pow(rand(), 0.6) * R * 0.85
    ctx.fillStyle = `rgba(255,235,210,${0.3 + rand() * 0.5})`
    ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, 1.2, 1.2)
  }
  ctx.restore()
  if (jet) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    const g = ctx.createLinearGradient(cx, cy, cx + R * 0.55, cy - R * 0.32)
    g.addColorStop(0, 'rgba(160,210,255,0.85)')
    g.addColorStop(1, 'rgba(146,119,255,0)')
    ctx.strokeStyle = g
    ctx.lineWidth = Math.max(1.5, R * 0.012)
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx + R * 0.55, cy - R * 0.32)
    ctx.stroke()
    ctx.restore()
  }
}

function drawIrregular(ctx: Ctx, cx: number, cy: number, R: number, spec: ArtSpec, rand: () => number) {
  const pal = (spec.visual.palette ?? ['#dfe9ff', '#ff8fb8', '#9fd8ff']).map(hexToRgb)
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  // off-centre bar
  ctx.save()
  ctx.translate(cx - R * 0.08, cy)
  ctx.rotate(-0.4)
  ctx.scale(1, 0.35)
  glow(ctx, 0, 0, R * 0.45, pal[0], 0.55)
  ctx.restore()
  for (let c = 0; c < 9; c++) {
    const x = cx + (rand() - 0.5) * R * 1.1
    const y = cy + (rand() - 0.5) * R * 0.8
    glow(ctx, x, y, R * (0.15 + rand() * 0.25), pal[c % 3], 0.22, 0.3)
    for (let i = 0; i < 160; i++) {
      const a = rand() * TAU
      const d = Math.pow(rand(), 0.7) * R * 0.2
      ctx.fillStyle = rgba(pal[(i + c) % 3], 0.2 + rand() * 0.5)
      ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 1, 1)
    }
  }
  // star-forming knot (e.g. Tarantula)
  glow(ctx, cx + R * 0.3, cy - R * 0.12, R * 0.12, [255, 120, 170], 0.8)
  ctx.restore()
}

function drawSombrero(ctx: Ctx, cx: number, cy: number, R: number, rand: () => number) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(-0.1)
  ctx.globalCompositeOperation = 'lighter'
  ctx.save()
  ctx.scale(1, 0.62)
  glow(ctx, 0, 0, R * 0.7, [255, 220, 180], 0.65, 0.4)
  ctx.restore()
  ctx.save()
  ctx.scale(1, 0.16)
  glow(ctx, 0, 0, R * 0.95, [255, 230, 200], 0.55, 0.2)
  ctx.restore()
  // the dust brim
  ctx.globalCompositeOperation = 'source-over'
  ctx.save()
  ctx.scale(1, 0.12)
  ctx.strokeStyle = 'rgba(20,10,6,0.85)'
  ctx.lineWidth = R * 0.3
  ctx.beginPath()
  ctx.arc(0, 0, R * 0.78, 0, Math.PI)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(255,190,140,0.25)'
  ctx.lineWidth = R * 0.08
  ctx.beginPath()
  ctx.arc(0, 0, R * 0.95, 0, Math.PI)
  ctx.stroke()
  ctx.restore()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 80; i++) {
    const a = rand() * TAU
    const d = R * (0.3 + rand() * 0.6)
    ctx.fillStyle = `rgba(255,235,210,${0.2 + rand() * 0.4})`
    ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d * 0.7, 1.1, 1.1)
  }
  ctx.restore()
}

function drawCentaurus(ctx: Ctx, cx: number, cy: number, R: number, rand: () => number) {
  drawElliptical(ctx, cx, cy, R * 0.9, rand, false)
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(-0.55)
  // warped dust lane with glowing star-forming edges
  ctx.strokeStyle = 'rgba(25,12,8,0.85)'
  ctx.lineWidth = R * 0.12
  ctx.beginPath()
  ctx.moveTo(-R * 0.6, R * 0.05)
  ctx.bezierCurveTo(-R * 0.2, -R * 0.1, R * 0.2, R * 0.12, R * 0.6, -R * 0.04)
  ctx.stroke()
  ctx.globalCompositeOperation = 'lighter'
  ctx.strokeStyle = 'rgba(255,140,120,0.25)'
  ctx.lineWidth = R * 0.02
  ctx.stroke()
  // radio jets
  for (const d of [1, -1]) {
    const g = ctx.createLinearGradient(0, 0, 0, -R * 0.95 * d)
    g.addColorStop(0, 'rgba(101,207,255,0.6)')
    g.addColorStop(1, 'rgba(146,119,255,0)')
    ctx.strokeStyle = g
    ctx.lineWidth = R * 0.03
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(R * 0.05 * d, -R * 0.95 * d)
    ctx.stroke()
    glow(ctx, R * 0.08 * d, -R * 0.85 * d, R * 0.2, [146, 119, 255], 0.3, 0)
  }
  ctx.restore()
}

// ---------------------------------------------------------------- nebulae

function cloud(ctx: Ctx, x: number, y: number, r: number, col: RGB, a: number, rand: () => number, puffs = 9) {
  for (let i = 0; i < puffs; i++) {
    const px = x + (rand() - 0.5) * r * 1.2
    const py = y + (rand() - 0.5) * r * 1.2
    glow(ctx, px, py, r * (0.4 + rand() * 0.6), col, a * (0.5 + rand() * 0.5), 0)
  }
}

function drawNebula(ctx: Ctx, w: number, h: number, palette: string[], rand: () => number) {
  const pal = palette.map(hexToRgb)
  const R = Math.min(w, h) / 2
  const cx = w / 2
  const cy = h / 2
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 16; i++) {
    const a = rand() * TAU
    const d = Math.pow(rand(), 0.8) * R * 0.6
    cloud(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, R * (0.25 + rand() * 0.3), pal[i % pal.length], 0.16, rand, 6)
  }
  // bright ionising core
  glow(ctx, cx + R * 0.05, cy - R * 0.02, R * 0.35, pal[1 % pal.length], 0.45)
  glow(ctx, cx + R * 0.05, cy - R * 0.02, R * 0.12, [255, 250, 240], 0.85)
  ctx.restore()
  // dust filaments
  ctx.save()
  for (let i = 0; i < 7; i++) {
    ctx.strokeStyle = `rgba(6,5,14,${0.25 + rand() * 0.3})`
    ctx.lineWidth = R * (0.03 + rand() * 0.07)
    ctx.lineCap = 'round'
    ctx.beginPath()
    const sx = rand() * w
    const sy = rand() * h
    ctx.moveTo(sx, sy)
    ctx.bezierCurveTo(rand() * w, rand() * h, rand() * w, rand() * h, rand() * w, rand() * h)
    ctx.stroke()
  }
  ctx.restore()
  // embedded young stars
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 5; i++) {
    const x = cx + (rand() - 0.4) * R * 0.25
    const y = cy + (rand() - 0.5) * R * 0.2
    glow(ctx, x, y, R * 0.06, [220, 235, 255], 0.9)
  }
  ctx.restore()
  backdropStars(ctx, w, h, rand, 60)
  edgeMask(ctx, w, h)
}

function drawCrab(ctx: Ctx, w: number, h: number, rand: () => number) {
  const cx = w / 2
  const cy = h / 2
  const R = Math.min(w, h) / 2
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.translate(cx, cy)
  ctx.rotate(-0.5)
  ctx.scale(1, 0.72)
  glow(ctx, 0, 0, R * 0.75, [120, 150, 255], 0.5, 0.2) // synchrotron glow
  // filaments
  for (let i = 0; i < 140; i++) {
    const a = rand() * TAU
    const d0 = R * (0.1 + rand() * 0.3)
    const d1 = R * (0.45 + rand() * 0.25)
    const col: RGB = rand() > 0.5 ? [255, 120, 70] : rand() > 0.5 ? [255, 190, 110] : [120, 230, 180]
    ctx.strokeStyle = rgba(col, 0.15 + rand() * 0.3)
    ctx.lineWidth = 0.6 + rand() * 1.6
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * d0, Math.sin(a) * d0)
    const mid = a + (rand() - 0.5) * 0.5
    ctx.quadraticCurveTo(Math.cos(mid) * (d0 + d1) * 0.5, Math.sin(mid) * (d0 + d1) * 0.5, Math.cos(a + (rand() - 0.5) * 0.3) * d1, Math.sin(a) * d1)
    ctx.stroke()
  }
  glow(ctx, 0, 0, R * 0.08, [230, 240, 255], 1)
  ctx.restore()
  backdropStars(ctx, w, h, rand, 50)
  edgeMask(ctx, w, h)
}

function drawPillars(ctx: Ctx, w: number, h: number, rand: () => number) {
  const R = Math.min(w, h) / 2
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  cloud(ctx, w * 0.5, h * 0.35, R * 0.8, [80, 190, 200], 0.18, rand, 10)
  cloud(ctx, w * 0.5, h * 0.25, R * 0.6, [255, 200, 120], 0.14, rand, 8)
  ctx.restore()
  const pillars = [
    { x: 0.3, top: 0.28, width: 0.1, lean: -0.05 },
    { x: 0.52, top: 0.4, width: 0.085, lean: 0.03 },
    { x: 0.72, top: 0.55, width: 0.06, lean: 0.06 },
  ]
  for (const p of pillars) {
    const x = p.x * w
    const top = p.top * h
    const pw = p.width * w
    ctx.save()
    const g = ctx.createLinearGradient(x - pw, 0, x + pw, 0)
    g.addColorStop(0, 'rgba(70,40,25,0.95)')
    g.addColorStop(0.5, 'rgba(110,65,40,0.98)')
    g.addColorStop(1, 'rgba(45,25,18,0.95)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(x - pw * 0.5, top)
    ctx.bezierCurveTo(x - pw * 0.9, top - pw * 0.6, x + pw * 0.9, top - pw * 0.7, x + pw * 0.55, top + pw * 0.2)
    const bottom = h * 1.05
    ctx.bezierCurveTo(x + pw * 0.8 + p.lean * w, top + (bottom - top) * 0.4, x + pw * 1.6, bottom * 0.9, x + pw * 1.8, bottom)
    ctx.lineTo(x - pw * 1.6, bottom)
    ctx.bezierCurveTo(x - pw * 1.2, bottom * 0.85, x - pw * 0.7 + p.lean * w, top + (bottom - top) * 0.4, x - pw * 0.5, top)
    ctx.fill()
    // lit rims facing the ionising stars above
    ctx.globalCompositeOperation = 'lighter'
    ctx.strokeStyle = 'rgba(255,210,150,0.55)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(x - pw * 0.5, top)
    ctx.bezierCurveTo(x - pw * 0.9, top - pw * 0.6, x + pw * 0.9, top - pw * 0.7, x + pw * 0.55, top + pw * 0.2)
    ctx.stroke()
    glow(ctx, x, top - pw * 0.1, pw * 0.9, [255, 200, 140], 0.25, 0)
    ctx.restore()
  }
  backdropStars(ctx, w, h, rand, 50)
  edgeMask(ctx, w, h)
}

function drawHorsehead(ctx: Ctx, w: number, h: number, rand: () => number) {
  const R = Math.min(w, h) / 2
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  cloud(ctx, w * 0.5, h * 0.4, R * 0.9, [230, 60, 90], 0.2, rand, 14)
  cloud(ctx, w * 0.65, h * 0.25, R * 0.4, [255, 120, 140], 0.15, rand, 6)
  ctx.restore()
  // the dark horse head silhouette rising from a dark cloud
  ctx.save()
  ctx.fillStyle = 'rgba(10,6,12,0.96)'
  const s = Math.min(w, h)
  const ox = w * 0.5
  const oy = h * 0.52
  ctx.beginPath()
  ctx.moveTo(ox - s * 0.5, h)
  ctx.lineTo(ox - s * 0.5, oy + s * 0.25)
  ctx.bezierCurveTo(ox - s * 0.3, oy + s * 0.18, ox - s * 0.12, oy + s * 0.2, ox - s * 0.05, oy + s * 0.1)
  ctx.bezierCurveTo(ox - s * 0.1, oy - s * 0.02, ox - s * 0.12, oy - s * 0.12, ox - s * 0.06, oy - s * 0.2)
  ctx.bezierCurveTo(ox - s * 0.04, oy - s * 0.26, ox + s * 0.0, oy - s * 0.3, ox + s * 0.02, oy - s * 0.24)
  ctx.bezierCurveTo(ox + s * 0.08, oy - s * 0.22, ox + s * 0.16, oy - s * 0.12, ox + s * 0.2, oy - s * 0.04)
  ctx.bezierCurveTo(ox + s * 0.22, oy + s * 0.02, ox + s * 0.14, oy + s * 0.04, ox + s * 0.1, oy + s * 0.02)
  ctx.bezierCurveTo(ox + s * 0.06, oy + s * 0.1, ox + s * 0.1, oy + s * 0.2, ox + s * 0.5, oy + s * 0.26)
  ctx.lineTo(ox + s * 0.5, h)
  ctx.closePath()
  ctx.fill()
  ctx.globalCompositeOperation = 'lighter'
  ctx.strokeStyle = 'rgba(255,130,150,0.3)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.restore()
  // Alnitak glare
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  glow(ctx, w * 0.82, h * 0.12, R * 0.25, [200, 220, 255], 0.8)
  spikes(ctx, w * 0.82, h * 0.12, R * 0.4, [200, 220, 255], 0.5)
  ctx.restore()
  backdropStars(ctx, w, h, rand, 50)
  edgeMask(ctx, w, h)
}

function drawRingNebula(ctx: Ctx, cx: number, cy: number, R: number, palette: string[], rand: () => number) {
  const [inner, mid, outer] = palette.map(hexToRgb)
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(rand() * Math.PI)
  ctx.scale(1, 0.82)
  ctx.globalCompositeOperation = 'lighter'
  glow(ctx, 0, 0, R * 0.42, inner, 0.55, 0)
  const ring = (rr: number, width: number, col: RGB, a: number) => {
    ctx.strokeStyle = rgba(col, a)
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.arc(0, 0, rr, 0, TAU)
    ctx.stroke()
  }
  for (let i = 0; i < 6; i++) ring(R * (0.36 + i * 0.02), R * 0.05, mid, 0.12)
  for (let i = 0; i < 8; i++) ring(R * (0.48 + i * 0.025), R * 0.05, outer, 0.1)
  // knots
  for (let i = 0; i < 160; i++) {
    const a = rand() * TAU
    const d = R * (0.5 + rand() * 0.2)
    ctx.fillStyle = rgba(outer, 0.2 + rand() * 0.3)
    ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, 1.4, 1.4)
  }
  glow(ctx, 0, 0, R * 0.05, [240, 250, 255], 1)
  ctx.restore()
}

// ---------------------------------------------------------------- compact objects

function drawBlackHole(ctx: Ctx, cx: number, cy: number, R: number, palette: string[], t: number) {
  const [warm, hot, white] = palette.map(hexToRgb)
  const rh = R * 0.17
  ctx.save()
  ctx.translate(cx, cy)
  ctx.globalCompositeOperation = 'lighter'
  glow(ctx, 0, 0, R * 0.9, hot, 0.25, 0)
  // lensed far side of the disk arching over the shadow
  ctx.save()
  ctx.scale(1, 0.9)
  for (let i = 0; i < 18; i++) {
    const rr = rh * (1.25 + i * 0.05)
    ctx.strokeStyle = rgba(mixRgb(hot, white, i / 30), 0.08)
    ctx.lineWidth = rh * 0.12
    ctx.beginPath()
    ctx.arc(0, 0, rr, Math.PI * 1.02, Math.PI * 1.98)
    ctx.stroke()
  }
  ctx.restore()
  // accretion disk (near side)
  ctx.save()
  ctx.rotate(-0.12)
  ctx.scale(1, 0.24)
  for (let i = 0; i < 40; i++) {
    const k = i / 40
    const rr = rh * (1.5 + k * 3.6)
    const rot = t * (0.6 - k * 0.4)
    const a = (1 - k) * 0.22
    const g = ctx.createConicGradient ? ctx.createConicGradient(rot, 0, 0) : null
    if (g) {
      // Doppler beaming: one side of the disk is brighter
      g.addColorStop(0, rgba(white, a * 1.6))
      g.addColorStop(0.25, rgba(hot, a))
      g.addColorStop(0.5, rgba(warm, a * 0.45))
      g.addColorStop(0.75, rgba(hot, a))
      g.addColorStop(1, rgba(white, a * 1.6))
      ctx.strokeStyle = g
    } else ctx.strokeStyle = rgba(hot, a)
    ctx.lineWidth = rh * 0.14
    ctx.beginPath()
    ctx.arc(0, 0, rr, 0, TAU)
    ctx.stroke()
  }
  ctx.restore()
  // photon ring
  ctx.strokeStyle = rgba(white, 0.85)
  ctx.lineWidth = Math.max(1.2, rh * 0.06)
  ctx.beginPath()
  ctx.arc(0, 0, rh * 1.08, 0, TAU)
  ctx.stroke()
  ctx.restore()
  // the shadow
  ctx.save()
  ctx.fillStyle = '#000'
  ctx.beginPath()
  ctx.arc(cx, cy, rh, 0, TAU)
  ctx.fill()
  // front disk passing in front of the shadow
  ctx.globalCompositeOperation = 'lighter'
  ctx.translate(cx, cy)
  ctx.rotate(-0.12)
  ctx.scale(1, 0.24)
  ctx.strokeStyle = rgba(hot, 0.5)
  ctx.lineWidth = rh * 0.35
  ctx.beginPath()
  ctx.arc(0, 0, rh * 1.6, 0.05 * Math.PI, 0.95 * Math.PI)
  ctx.stroke()
  ctx.restore()
}

function drawPulsar(ctx: Ctx, cx: number, cy: number, R: number, t: number) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.globalCompositeOperation = 'lighter'
  glow(ctx, 0, 0, R * 0.7, [101, 140, 255], 0.25, 0)
  // magnetic field loops
  ctx.strokeStyle = 'rgba(146,119,255,0.25)'
  ctx.lineWidth = 1
  for (let i = 1; i <= 4; i++) {
    for (const d of [1, -1]) {
      ctx.beginPath()
      ctx.ellipse(d * R * 0.08 * i, 0, R * 0.08 * i, R * 0.12 * i, 0, 0, TAU)
      ctx.stroke()
    }
  }
  // rotating beams
  ctx.rotate(0.35 + Math.sin(t * 1.4) * 0.25)
  for (const d of [1, -1]) {
    const g = ctx.createLinearGradient(0, 0, 0, -R * 0.95 * d)
    g.addColorStop(0, 'rgba(220,240,255,0.95)')
    g.addColorStop(0.4, 'rgba(101,207,255,0.35)')
    g.addColorStop(1, 'rgba(101,207,255,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(-R * 0.16, -R * 0.95 * d)
    ctx.lineTo(R * 0.16, -R * 0.95 * d)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  glow(ctx, cx, cy, R * 0.12, [220, 240, 255], 1)
  ctx.restore()
}

function drawQuasar(ctx: Ctx, cx: number, cy: number, R: number, rand: () => number) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  // faint host galaxy
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(0.6)
  ctx.scale(1, 0.5)
  glow(ctx, 0, 0, R * 0.8, [180, 150, 255], 0.2, 0)
  ctx.restore()
  // relativistic jets
  ctx.translate(cx, cy)
  ctx.rotate(-0.9)
  for (const d of [1, -1]) {
    const g = ctx.createLinearGradient(0, 0, R * 0.98 * d, 0)
    g.addColorStop(0, 'rgba(255,255,255,0.9)')
    g.addColorStop(0.3, 'rgba(101,207,255,0.45)')
    g.addColorStop(1, 'rgba(146,119,255,0)')
    ctx.strokeStyle = g
    ctx.lineWidth = R * 0.025
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(R * 0.98 * d, (rand() - 0.5) * R * 0.04)
    ctx.stroke()
    for (let k = 0; k < 4; k++) glow(ctx, d * R * (0.3 + k * 0.17), 0, R * 0.05, [150, 200, 255], 0.4)
  }
  ctx.restore()
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  glow(ctx, cx, cy, R * 0.45, [255, 230, 255], 0.7)
  glow(ctx, cx, cy, R * 0.14, [255, 255, 255], 1)
  spikes(ctx, cx, cy, R * 0.85, [230, 230, 255], 0.6)
  ctx.restore()
}

// ---------------------------------------------------------------- small bodies

function drawComet(ctx: Ctx, w: number, h: number, rand: () => number) {
  const nx = w * 0.68
  const ny = h * 0.38
  const R = Math.min(w, h) / 2
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  // straight blue ion tail (points directly away from the Sun)
  const ion = ctx.createLinearGradient(nx, ny, nx - w * 0.75, ny + h * 0.45)
  ion.addColorStop(0, 'rgba(120,190,255,0.7)')
  ion.addColorStop(1, 'rgba(101,150,255,0)')
  ctx.strokeStyle = ion
  ctx.lineWidth = R * 0.05
  ctx.beginPath()
  ctx.moveTo(nx, ny)
  ctx.lineTo(nx - w * 0.75, ny + h * 0.45)
  ctx.stroke()
  // curved dust tail
  for (let i = 0; i < 14; i++) {
    const g = ctx.createLinearGradient(nx, ny, nx - w * 0.6, ny + h * 0.65)
    g.addColorStop(0, 'rgba(255,240,210,0.16)')
    g.addColorStop(1, 'rgba(255,220,170,0)')
    ctx.strokeStyle = g
    ctx.lineWidth = R * (0.04 + i * 0.012)
    ctx.beginPath()
    ctx.moveTo(nx, ny)
    ctx.quadraticCurveTo(nx - w * 0.25, ny + h * 0.1 + i * 2, nx - w * 0.55 - i * 4, ny + h * 0.62)
    ctx.stroke()
  }
  glow(ctx, nx, ny, R * 0.28, [200, 230, 255], 0.7)
  glow(ctx, nx, ny, R * 0.06, [255, 255, 255], 1)
  ctx.restore()
  void rand
}

function drawRock(ctx: Ctx, cx: number, cy: number, r: number, rand: () => number, round: boolean) {
  const pts: [number, number][] = []
  const n = 28
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    const rr = r * (round ? 0.97 + rand() * 0.04 : 0.78 + rand() * 0.3)
    pts.push([cx + Math.cos(a) * rr * (round ? 1 : 1.12), cy + Math.sin(a) * rr * (round ? 1 : 0.86)])
  }
  ctx.save()
  ctx.beginPath()
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
  ctx.clip()
  const base = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r * 1.2)
  base.addColorStop(0, round ? '#b9b3aa' : '#a89a88')
  base.addColorStop(0.6, round ? '#7d7770' : '#6f6254')
  base.addColorStop(1, '#1b1814')
  ctx.fillStyle = base
  ctx.fillRect(cx - r * 1.3, cy - r * 1.3, r * 2.6, r * 2.6)
  for (let i = 0; i < 30; i++) {
    const x = cx + (rand() - 0.5) * r * 1.8
    const y = cy + (rand() - 0.5) * r * 1.6
    const s = r * (0.03 + Math.pow(rand(), 2) * 0.16)
    ctx.fillStyle = 'rgba(30,25,20,0.35)'
    ctx.beginPath()
    ctx.arc(x, y, s, 0, TAU)
    ctx.fill()
    ctx.strokeStyle = 'rgba(230,220,200,0.15)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(x - s * 0.15, y - s * 0.15, s, Math.PI, Math.PI * 1.6)
    ctx.stroke()
  }
  if (round) {
    // Ceres' bright salt deposits (Occator)
    ctx.globalCompositeOperation = 'lighter'
    glow(ctx, cx + r * 0.15, cy - r * 0.1, r * 0.08, [255, 255, 255], 0.9)
  }
  const shade = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r)
  shade.addColorStop(0, 'rgba(0,0,0,0)')
  shade.addColorStop(1, 'rgba(0,0,0,0.6)')
  ctx.globalCompositeOperation = 'source-over'
  ctx.fillStyle = shade
  ctx.fillRect(cx - r * 1.3, cy - r * 1.3, r * 2.6, r * 2.6)
  ctx.restore()
}

function drawSupernova(ctx: Ctx, cx: number, cy: number, R: number, rand: () => number) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  glow(ctx, cx, cy, R * 0.8, [255, 150, 120], 0.3, 0)
  // SN 1987A-style triple ring system
  ctx.translate(cx, cy)
  ctx.rotate(0.35)
  const ring = (y: number, rx: number, ry: number, col: RGB, a: number) => {
    ctx.strokeStyle = rgba(col, a)
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.ellipse(0, y, rx, ry, 0, 0, TAU)
    ctx.stroke()
  }
  ring(-R * 0.32, R * 0.42, R * 0.2, [255, 120, 160], 0.4)
  ring(R * 0.32, R * 0.42, R * 0.2, [255, 120, 160], 0.4)
  // equatorial ring of hot spots
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * TAU
    glow(ctx, Math.cos(a) * R * 0.28, Math.sin(a) * R * 0.12, R * 0.05, [255, 235, 200], 0.55 + rand() * 0.35)
  }
  ctx.restore()
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  glow(ctx, cx, cy, R * 0.12, [255, 220, 200], 0.9)
  ctx.restore()
}

function drawRemnant(ctx: Ctx, cx: number, cy: number, R: number, rand: () => number) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.translate(cx, cy)
  const cols: RGB[] = [
    [101, 207, 255],
    [255, 120, 90],
    [255, 210, 120],
    [146, 119, 255],
    [120, 230, 160],
  ]
  for (let i = 0; i < 380; i++) {
    const a = rand() * TAU
    const d = R * (0.42 + (rand() - 0.5) * 0.18)
    const col = cols[Math.floor(rand() * cols.length)]
    ctx.strokeStyle = rgba(col, 0.1 + rand() * 0.25)
    ctx.lineWidth = 0.8 + rand() * 2
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * d, Math.sin(a) * d)
    ctx.lineTo(Math.cos(a + 0.05) * (d + R * 0.06), Math.sin(a + 0.05) * (d + R * 0.06))
    ctx.stroke()
  }
  glow(ctx, 0, 0, R * 0.55, [146, 119, 255], 0.15, 0)
  glow(ctx, 0, 0, R * 0.03, [220, 240, 255], 1)
  ctx.restore()
}

function drawCluster(ctx: Ctx, w: number, h: number, rand: () => number) {
  const R = Math.min(w, h) / 2
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  cloud(ctx, w * 0.5, h * 0.5, R * 0.7, [90, 140, 255], 0.12, rand, 12)
  // reflection-nebula streaks
  for (let i = 0; i < 18; i++) {
    const x = rand() * w
    const y = rand() * h
    ctx.strokeStyle = 'rgba(120,170,255,0.08)'
    ctx.lineWidth = 6 + rand() * 10
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + R * 0.3, y + R * 0.12)
    ctx.stroke()
  }
  // the bright sisters (rough Pleiades "little dipper" layout)
  const sisters: [number, number, number][] = [
    [0.52, 0.48, 1],
    [0.66, 0.44, 0.8],
    [0.7, 0.56, 0.7],
    [0.42, 0.36, 0.75],
    [0.36, 0.42, 0.65],
    [0.34, 0.3, 0.55],
    [0.58, 0.3, 0.5],
    [0.45, 0.6, 0.45],
  ]
  for (const [x, y, s] of sisters) {
    const col = kelvinToRgb(14000)
    glow(ctx, x * w, y * h, R * 0.18 * s, col, 0.75)
    spikes(ctx, x * w, y * h, R * 0.28 * s, [200, 220, 255], 0.45)
  }
  for (let i = 0; i < 60; i++) {
    glow(ctx, w * (0.2 + rand() * 0.6), h * (0.2 + rand() * 0.6), R * 0.03, [200, 220, 255], 0.6)
  }
  ctx.restore()
  edgeMask(ctx, w, h)
}
