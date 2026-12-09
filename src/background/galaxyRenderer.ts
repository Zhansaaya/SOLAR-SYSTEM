// STELLAR signature background: a layered, living galaxy drawn on a 2D canvas.
// Framework-free so it can be tested and reused. One instance per canvas.
//
// Performance / stability design
//  • Faint star layers are pre-rendered once into tiles and only translated each frame
//    (bilinear sub-pixel blits): no per-star work, no sub-pixel popping, no shimmer.
//  • Nebulae are a one-time fBm density field coloured per theme; theme changes crossfade.
//  • Only the few bright foreground stars are drawn individually, with a slow, shallow
//    "breathing" (±10 %), never an on/off blink.
//  • Gradients are built once per resize; nothing is allocated inside the frame loop.
//  • A frame-time governor lowers resolution and density on slow machines.
//  • The loop stops while the tab is hidden and resumes with a clamped time step.

import { seeded, lerp } from '../lib/random'
import { fbm } from '../lib/noise'
import { FrameGovernor } from '../lib/quality'

export type BgTheme = 'home' | 'stars' | 'planets' | 'galaxies' | 'constellations' | 'cosmic' | 'favorites'

type RGB = [number, number, number]

interface ThemeColors {
  nebulaA: RGB
  nebulaB: RGB
  nebulaC: RGB
  /** where the brightest nebula sits (0..1 of viewport) */
  focusX: number
  focusY: number
}

const THEMES: Record<BgTheme, ThemeColors> = {
  home: { nebulaA: [146, 119, 255], nebulaB: [101, 207, 255], nebulaC: [214, 92, 196], focusX: 0.72, focusY: 0.32 },
  stars: { nebulaA: [101, 207, 255], nebulaB: [146, 119, 255], nebulaC: [255, 214, 160], focusX: 0.25, focusY: 0.3 },
  planets: { nebulaA: [255, 170, 110], nebulaB: [146, 119, 255], nebulaC: [101, 207, 255], focusX: 0.8, focusY: 0.6 },
  galaxies: { nebulaA: [178, 120, 255], nebulaB: [255, 120, 190], nebulaC: [101, 207, 255], focusX: 0.5, focusY: 0.25 },
  constellations: { nebulaA: [90, 140, 255], nebulaB: [101, 207, 255], nebulaC: [146, 119, 255], focusX: 0.3, focusY: 0.65 },
  cosmic: { nebulaA: [255, 90, 140], nebulaB: [146, 119, 255], nebulaC: [70, 230, 220], focusX: 0.65, focusY: 0.45 },
  favorites: { nebulaA: [255, 200, 120], nebulaB: [146, 119, 255], nebulaC: [101, 207, 255], focusX: 0.5, focusY: 0.5 },
}

/** star colours by spectral class (O/B … M), weighted toward the common cool stars */
const TINTS: RGB[] = [
  [170, 196, 255], // O/B  blue
  [202, 216, 255], // A    blue-white
  [246, 245, 255], // F    white
  [255, 244, 222], // G    yellow-white
  [255, 222, 180], // K    orange
  [255, 200, 160], // M    red-orange
]
const TINT_WEIGHTS = [0.06, 0.14, 0.22, 0.24, 0.2, 0.14]

interface BrightStar {
  x: number
  y: number
  size: number
  alpha: number
  speed: number
  phase: number
  tint: number
  halo: boolean
}

interface TileLayer {
  depth: number
  tile: HTMLCanvasElement
  tw: number // tile size, CSS px
  th: number
  ox: number // accumulated drift
  drift: number
}

interface Shooting {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  len: number
}

interface Planet {
  x: number
  y: number
  r: number
  depth: number
  bands: RGB[]
  rot: number
  rotSpeed: number
  ring: boolean
  tilt: number
  sprite: HTMLCanvasElement
  spriteAge: number
}

export interface GalaxyOptions {
  reducedMotion?: boolean
  lowPower?: boolean
  maxDpr?: number
  /** star density multiplier (quality tier) */
  density?: number
}


function pickTint(r: number) {
  let acc = 0
  for (let i = 0; i < TINT_WEIGHTS.length; i++) {
    acc += TINT_WEIGHTS[i]
    if (r <= acc) return i
  }
  return 3
}

const mod = (a: number, n: number) => ((a % n) + n) % n

export class GalaxyRenderer {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private opts: Required<GalaxyOptions>
  private w = 0
  private h = 0
  private dpr = 1
  private qualityScale = 1
  private tiles: TileLayer[] = []
  private bright: BrightStar[] = []
  private shooting: Shooting[] = []
  private planets: Planet[] = []
  private sprites: HTMLCanvasElement[] = []
  private haloSprite: HTMLCanvasElement
  // nebula: density fields (generated once) + coloured canvases (per theme)
  private fields: { a: Float32Array; b: Float32Array; c: Float32Array; dust: Float32Array } | null = null
  private nebCur: HTMLCanvasElement
  private nebNext: HTMLCanvasElement
  private nebMix = 1 // 0 → showing nebCur only … 1 → crossfade done
  private baseGrad: CanvasGradient | null = null
  private vignette: CanvasGradient | null = null
  private raf = 0
  private last = 0
  private time = 0
  private nextShoot = 4
  private pointer = { x: 0, y: 0, tx: 0, ty: 0 }
  private scroll = { y: 0, smooth: 0 }
  private theme: ThemeColors
  private running = false
  private rand = seeded(20260611)
  private governor: FrameGovernor
  private resizeTimer = 0
  private NEB_W = 448
  private NEB_H = 280
  private onVisibility = () => {
    if (document.hidden) this.pause()
    else if (!this.opts.reducedMotion) this.start()
  }

  constructor(canvas: HTMLCanvasElement, options: GalaxyOptions = {}) {
    this.canvas = canvas
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) throw new Error('2D canvas unavailable')
    this.ctx = ctx
    this.opts = {
      reducedMotion: options.reducedMotion ?? false,
      lowPower: options.lowPower ?? false,
      maxDpr: options.maxDpr ?? (options.lowPower ? 1 : 1.75),
      density: options.density ?? (options.lowPower ? 0.55 : 1),
    }
    this.theme = { ...THEMES.home, nebulaA: [...THEMES.home.nebulaA], nebulaB: [...THEMES.home.nebulaB], nebulaC: [...THEMES.home.nebulaC] }
    if (this.opts.lowPower) {
      this.NEB_W = 320
      this.NEB_H = 200
    }
    this.nebCur = document.createElement('canvas')
    this.nebNext = document.createElement('canvas')
    for (const c of [this.nebCur, this.nebNext]) {
      c.width = this.NEB_W
      c.height = this.NEB_H
    }
    this.sprites = TINTS.map((c) => this.makeStarSprite(c))
    this.haloSprite = this.makeHaloSprite()
    this.governor = new FrameGovernor(
      (s) => {
        this.qualityScale = s
        this.resize()
      },
      { min: 0.6, step: 0.2, slowMs: 22, fastMs: 14, maxChanges: 4 },
    )
    this.buildFields()
    this.colorizeNebula(this.nebCur, this.theme)
    this.resize()
    document.addEventListener('visibilitychange', this.onVisibility)
  }

  // ---------- public API ----------

  setTheme(name: BgTheme) {
    const target = THEMES[name]
    const t = this.theme
    if (t.focusX === target.focusX && t.focusY === target.focusY && t.nebulaA.join() === target.nebulaA.join()) return
    this.theme = { ...target, nebulaA: [...target.nebulaA], nebulaB: [...target.nebulaB], nebulaC: [...target.nebulaC] }
    // render the new colouring into the back buffer and crossfade to it
    if (this.nebMix < 1) {
      // a fade is already running: freeze its current look as the new start
      const c = this.nebCur.getContext('2d')!
      c.globalAlpha = this.nebMix
      c.drawImage(this.nebNext, 0, 0)
      c.globalAlpha = 1
    }
    this.colorizeNebula(this.nebNext, this.theme)
    this.nebMix = 0
    if (this.opts.reducedMotion || !this.running) {
      this.finishFade()
      this.renderFrame(0)
    }
  }

  /** normalized pointer, -1..1 */
  setPointer(nx: number, ny: number) {
    this.pointer.tx = nx
    this.pointer.ty = ny
  }

  setScroll(y: number) {
    this.scroll.y = y
  }

  setReducedMotion(v: boolean) {
    this.opts.reducedMotion = v
    if (v) {
      this.pause()
      this.finishFade()
      this.renderFrame(0)
    } else this.start()
  }

  start() {
    if (this.running) return
    if (this.opts.reducedMotion) {
      this.renderFrame(0)
      return
    }
    this.running = true
    this.last = performance.now()
    const loop = (now: number) => {
      if (!this.running) return
      const raw = (now - this.last) / 1000
      this.last = now
      this.governor.sample(raw)
      this.renderFrame(Math.min(0.05, raw))
      this.raf = requestAnimationFrame(loop)
    }
    this.raf = requestAnimationFrame(loop)
  }

  pause() {
    this.running = false
    cancelAnimationFrame(this.raf)
  }

  destroy() {
    this.pause()
    window.clearTimeout(this.resizeTimer)
    document.removeEventListener('visibilitychange', this.onVisibility)
    // release the big off-screen buffers
    for (const t of this.tiles) t.tile.width = t.tile.height = 0
    this.tiles = []
  }

  resize() {
    const dpr = Math.max(0.75, Math.min(window.devicePixelRatio || 1, this.opts.maxDpr) * this.qualityScale)
    const w = this.canvas.clientWidth || window.innerWidth
    const h = this.canvas.clientHeight || window.innerHeight
    const sizeChanged = Math.abs(w - this.w) > 1 || Math.abs(h - this.h) > 1 || dpr !== this.dpr
    this.dpr = dpr
    this.w = w
    this.h = h
    this.canvas.width = Math.round(w * dpr)
    this.canvas.height = Math.round(h * dpr)
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.ctx.imageSmoothingEnabled = true
    this.ctx.imageSmoothingQuality = 'high'
    this.buildGradients()
    if (!this.tiles.length) this.populate()
    else if (sizeChanged) {
      // while the window is being dragged keep the old tiles (they are just translated),
      // rebuild the star layout once the size has settled
      window.clearTimeout(this.resizeTimer)
      this.resizeTimer = window.setTimeout(() => {
        this.populate()
        if (!this.running) this.renderFrame(0)
      }, 220)
    }
    this.renderFrame(0)
  }

  // ---------- setup ----------

  private makeStarSprite(c: RGB) {
    const s = document.createElement('canvas')
    s.width = s.height = 32
    const g = s.getContext('2d')!
    const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    // gaussian-like profile: bright core, short soft falloff (no hard edge, no big bloom)
    grd.addColorStop(0, 'rgba(255,255,255,1)')
    grd.addColorStop(0.12, `rgba(${c[0]},${c[1]},${c[2]},0.95)`)
    grd.addColorStop(0.3, `rgba(${c[0]},${c[1]},${c[2]},0.32)`)
    grd.addColorStop(0.6, `rgba(${c[0]},${c[1]},${c[2]},0.06)`)
    grd.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`)
    g.fillStyle = grd
    g.fillRect(0, 0, 32, 32)
    return s
  }

  private makeHaloSprite() {
    const s = document.createElement('canvas')
    s.width = s.height = 64
    const g = s.getContext('2d')!
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    grd.addColorStop(0, 'rgba(255,255,255,0.22)')
    grd.addColorStop(0.35, 'rgba(255,255,255,0.06)')
    grd.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, 64, 64)
    // very faint, short diffraction cross for the brightest few
    g.globalCompositeOperation = 'lighter'
    for (const [x1, y1, x2, y2] of [
      [6, 32, 58, 32],
      [32, 6, 32, 58],
    ]) {
      const lg = g.createLinearGradient(x1, y1, x2, y2)
      lg.addColorStop(0, 'rgba(255,255,255,0)')
      lg.addColorStop(0.5, 'rgba(255,255,255,0.28)')
      lg.addColorStop(1, 'rgba(255,255,255,0)')
      g.strokeStyle = lg
      g.lineWidth = 1
      g.beginPath()
      g.moveTo(x1, y1)
      g.lineTo(x2, y2)
      g.stroke()
    }
    return s
  }

  /** one-time density fields for the nebula (resolution independent of the window) */
  private buildFields() {
    const { NEB_W, NEB_H } = this
    const n = NEB_W * NEB_H
    const a = new Float32Array(n)
    const b = new Float32Array(n)
    const c = new Float32Array(n)
    const dust = new Float32Array(n)
    const sx = 5.2 / NEB_W
    const sy = 3.25 / NEB_H
    const bandAngle = -0.42
    const ca = Math.cos(bandAngle)
    const sa = Math.sin(bandAngle)
    for (let y = 0; y < NEB_H; y++) {
      for (let x = 0; x < NEB_W; x++) {
        const i = y * NEB_W + x
        const u = x * sx
        const v = y * sy
        // light domain warp gives the clouds filaments instead of round blobs
        const wx = fbm(u + 3.1, v + 7.7, 11, 3) - 0.5
        const wy = fbm(u + 9.4, v + 1.3, 12, 3) - 0.5
        const uu = u + wx * 1.6
        const vv = v + wy * 1.6
        const shape = (f: number, lo: number) => Math.max(0, (f - lo) / (1 - lo))
        a[i] = Math.pow(shape(fbm(uu, vv, 101, 5), 0.42), 1.6)
        b[i] = Math.pow(shape(fbm(uu * 1.3 + 4, vv * 1.3 + 2, 202, 5), 0.45), 1.7)
        c[i] = Math.pow(shape(fbm(uu * 0.8 + 8, vv * 0.8 + 5, 303, 5), 0.5), 1.8)
        // galactic band: soft diagonal river of light
        const px = x / NEB_W - 0.5
        const py = y / NEB_H - 0.5
        const across = -px * sa + py * ca
        const band = Math.exp(-(across * across) / 0.018)
        a[i] += band * 0.25 * fbm(u * 2, v * 2, 404, 4)
        b[i] += band * 0.18 * fbm(u * 2 + 5, v * 2, 405, 4)
        // dark dust lanes, strongest along the band
        const d = shape(fbm(uu * 2.2 + 1, vv * 2.2 + 9, 505, 5), 0.5)
        dust[i] = Math.min(0.85, d * 1.6 * (0.45 + band * 0.9))
      }
    }
    this.fields = { a, b, c, dust }
  }

  private colorizeNebula(target: HTMLCanvasElement, th: ThemeColors) {
    const { NEB_W, NEB_H } = this
    const f = this.fields!
    const ctx = target.getContext('2d')!
    const img = ctx.createImageData(NEB_W, NEB_H)
    const d = img.data
    const [A, B, C] = [th.nebulaA, th.nebulaB, th.nebulaC]
    for (let y = 0; y < NEB_H; y++) {
      for (let x = 0; x < NEB_W; x++) {
        const i = y * NEB_W + x
        // brighter around the theme's focus point
        const dx = x / NEB_W - th.focusX
        const dy = (y / NEB_H - th.focusY) * 0.8
        const focus = 0.35 + 0.95 * Math.exp(-(dx * dx + dy * dy) / 0.09)
        const k = (1 - f.dust[i]) * focus * 0.62
        const fa = f.a[i] * k
        const fb = f.b[i] * k * 0.8
        const fc = f.c[i] * k * 0.7
        let r = A[0] * fa + B[0] * fb + C[0] * fc
        let g = A[1] * fa + B[1] * fb + C[1] * fc
        let bl = A[2] * fa + B[2] * fb + C[2] * fc
        // gentle highlight compression: no clipped, garish cores
        const m = Math.max(r, g, bl)
        if (m > 150) {
          const s = (150 + (m - 150) * 0.35) / m
          r *= s
          g *= s
          bl *= s
        }
        const o = i * 4
        d[o] = r
        d[o + 1] = g
        d[o + 2] = bl
        d[o + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
  }

  private finishFade() {
    if (this.nebMix >= 1) return
    const tmp = this.nebCur
    this.nebCur = this.nebNext
    this.nebNext = tmp
    this.nebMix = 1
  }

  private buildGradients() {
    const { w, h, ctx } = this
    const base = ctx.createLinearGradient(0, 0, 0, h)
    base.addColorStop(0, '#05070f')
    base.addColorStop(0.55, '#080b1a')
    base.addColorStop(1, '#0d1226')
    this.baseGrad = base
    const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.38, w / 2, h / 2, Math.max(w, h) * 0.78)
    vg.addColorStop(0, 'rgba(4,5,12,0)')
    vg.addColorStop(1, 'rgba(3,4,10,0.6)')
    this.vignette = vg
  }

  private populate() {
    const r = seeded(424242)
    const k = this.opts.density * (0.65 + this.qualityScale * 0.35)
    const margin = 80
    const spanW = this.w + margin * 2
    const spanH = this.h + margin * 2
    // band direction (matches the nebula band) — stars cluster around it
    const ang = -0.42
    const ca = Math.cos(ang)
    const sa = Math.sin(ang)
    const tileDpr = Math.min(this.dpr, 1.5)

    const makeTile = (count: number, depth: number, sizeMin: number, sizeMax: number, alphaMin: number, drift: number, tw: number, th: number): TileLayer => {
      const tile = document.createElement('canvas')
      tile.width = Math.round(tw * tileDpr)
      tile.height = Math.round(th * tileDpr)
      const g = tile.getContext('2d')!
      g.setTransform(tileDpr, 0, 0, tileDpr, 0, 0)
      g.globalCompositeOperation = 'lighter'
      let placed = 0
      let guard = 0
      while (placed < count && guard++ < count * 4) {
        const x = r() * tw
        const y = r() * th
        // rejection sampling: denser near the galactic band
        const px = (x / tw) - 0.5
        const py = (y / th) - 0.5
        const across = -px * sa + py * ca
        const dens = 0.35 + 0.65 * Math.exp(-(across * across) / 0.03)
        if (r() > dens) continue
        placed++
        const s = r()
        const size = sizeMin + Math.pow(s, 4) * (sizeMax - sizeMin)
        const a = alphaMin + Math.pow(r(), 1.5) * (1 - alphaMin)
        const tint = pickTint(r())
        const spr = this.sprites[tint]
        const d = size * 3.2
        g.globalAlpha = a
        // draw wrapped copies at the edges so the tile repeats seamlessly
        for (const ox of [0, -tw, tw]) {
          if (ox !== 0 && (x + ox < -d || x + ox > tw + d)) continue
          for (const oy of [0, -th, th]) {
            if (oy !== 0 && (y + oy < -d || y + oy > th + d)) continue
            g.drawImage(spr, x + ox - d / 2, y + oy - d / 2, d, d)
          }
        }
      }
      g.globalAlpha = 1
      return { depth, tile, tw, th, ox: 0, drift }
    }

    const area = (n: number, tw: number, th: number) => Math.round((n * tw * th * k) / 1_000_000)
    const tw1 = Math.min(spanW, 1280)
    const th1 = Math.min(spanH, 960)
    const tw2 = Math.min(spanW, 1180)
    const th2 = Math.min(spanH, 900)
    for (const t of this.tiles) t.tile.width = t.tile.height = 0
    this.tiles = [
      makeTile(area(1700, tw1, th1), 0.1, 0.6, 1.3, 0.12, 1.6, tw1, th1),
      makeTile(area(560, tw2, th2), 0.45, 0.8, 1.9, 0.22, 4.4, tw2, th2),
    ]

    // bright foreground stars drawn individually
    const nBright = Math.round((120 * (spanW * spanH)) / 1_000_000 * k)
    this.bright = []
    for (let i = 0; i < nBright; i++) {
      const size = 1.1 + Math.pow(r(), 3) * 2.2
      this.bright.push({
        x: r() * spanW - margin,
        y: r() * spanH - margin,
        size,
        alpha: 0.45 + r() * 0.55,
        speed: 0.12 + r() * 0.35,
        phase: r() * Math.PI * 2,
        tint: pickTint(r()),
        halo: size > 2.6,
      })
    }

    const m = Math.min(this.w, this.h)
    const mk = (x: number, y: number, r0: number, depth: number, bands: RGB[], rotSpeed: number, ring: boolean, tilt: number): Planet => ({
      x,
      y,
      r: r0,
      depth,
      bands,
      rot: 0,
      rotSpeed,
      ring,
      tilt,
      sprite: document.createElement('canvas'),
      spriteAge: Infinity,
    })
    this.planets = [
      mk(0.86, 0.78, Math.max(26, m * 0.05), 0.55, [[196, 150, 255], [120, 92, 214], [160, 130, 240], [90, 70, 180]], 0.015, true, -0.35),
      mk(0.56, 0.15, Math.max(12, m * 0.022), 0.25, [[120, 210, 255], [70, 140, 220], [150, 230, 255]], 0.03, false, 0),
      mk(0.42, 0.9, Math.max(7, m * 0.011), 0.15, [[255, 190, 140], [210, 130, 90]], 0.05, false, 0),
    ]
  }

  // ---------- rendering ----------

  renderFrame(dt: number) {
    if (!this.tiles.length || !this.baseGrad) return
    this.time += dt
    const reduced = this.opts.reducedMotion
    const p = this.pointer
    const follow = reduced ? 1 : 1 - Math.exp(-dt * 2.5)
    p.x = lerp(p.x, p.tx, follow)
    p.y = lerp(p.y, p.ty, follow)
    this.scroll.smooth = lerp(this.scroll.smooth, this.scroll.y, reduced ? 1 : 1 - Math.exp(-dt * 4))
    if (this.nebMix < 1) {
      this.nebMix = Math.min(1, this.nebMix + dt / 1.4)
      if (this.nebMix >= 1) this.finishFade()
    }

    const ctx = this.ctx
    const { w, h } = this
    const t = this.time

    // deep space base
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    ctx.fillStyle = this.baseGrad
    ctx.fillRect(0, 0, w, h)

    // nebula: low-res field scaled up with slow drift and pointer parallax
    ctx.globalCompositeOperation = 'lighter'
    const nx = -p.x * 14 + Math.sin(t * 0.021) * 18
    const ny = -p.y * 10 - this.scroll.smooth * 0.03 + Math.cos(t * 0.017) * 12
    const pad = 40
    ctx.globalAlpha = 0.95
    ctx.drawImage(this.nebCur, nx - pad, ny - pad, w + pad * 2, h + pad * 2)
    if (this.nebMix < 1) {
      // crossfade: fade the new colouring in over the old one
      const e = this.nebMix * this.nebMix * (3 - 2 * this.nebMix)
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
      ctx.fillStyle = this.baseGrad
      ctx.globalAlpha = e
      ctx.fillRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = 0.95 * e
      ctx.drawImage(this.nebNext, nx - pad, ny - pad, w + pad * 2, h + pad * 2)
    }
    ctx.globalAlpha = 1

    // pre-rendered faint star layers (only translated)
    for (const L of this.tiles) {
      if (!reduced) L.ox -= L.drift * dt
      const px = L.ox - p.x * (6 + L.depth * 38)
      const py = -p.y * (4 + L.depth * 26) - this.scroll.smooth * (0.02 + L.depth * 0.12)
      const x0 = mod(px, L.tw) - L.tw
      const y0 = mod(py, L.th) - L.th
      for (let x = x0; x < w; x += L.tw) {
        for (let y = y0; y < h; y += L.th) {
          ctx.drawImage(L.tile, x, y, L.tw, L.th)
        }
      }
    }

    // bright stars: individual sprites with a slow, shallow brightness breathing
    const margin = 80
    const spanX = w + margin * 2
    const spanY = h + margin * 2
    const bpx = -p.x * 44
    const bpy = -p.y * 30 - this.scroll.smooth * 0.14
    const driftX = reduced ? 0 : -t * 8.5
    for (const s of this.bright) {
      const x = mod(s.x + driftX + bpx + margin, spanX) - margin
      const y = mod(s.y + bpy + margin, spanY) - margin
      if (x < -12 || x > w + 12 || y < -12 || y > h + 12) continue
      const breathe = reduced ? 1 : 0.9 + 0.1 * Math.sin(t * s.speed + s.phase)
      const d = s.size * 4.4
      ctx.globalAlpha = s.alpha * breathe
      ctx.drawImage(this.sprites[s.tint], x - d / 2, y - d / 2, d, d)
      if (s.halo) {
        const hd = s.size * 9
        ctx.globalAlpha = s.alpha * 0.8
        ctx.drawImage(this.haloSprite, x - hd / 2, y - hd / 2, hd, hd)
      }
    }
    ctx.globalAlpha = 1

    // distant planets (sprites re-rendered a few times per second, positioned every frame)
    ctx.globalCompositeOperation = 'source-over'
    for (const pl of this.planets) this.drawPlanet(pl, dt)

    // shooting stars
    this.updateShooting(dt)

    // vignette
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    ctx.fillStyle = this.vignette!
    ctx.fillRect(0, 0, w, h)
  }

  private drawPlanet(pl: Planet, dt: number) {
    if (!this.opts.reducedMotion) pl.rot += pl.rotSpeed * dt
    pl.spriteAge += dt
    const pad = pl.r * 2.6
    const size = Math.ceil(pad * 2)
    const sdpr = Math.min(this.dpr, 2)
    if (pl.spriteAge > 0.12 || pl.sprite.width !== Math.round(size * sdpr)) {
      pl.spriteAge = 0
      if (pl.sprite.width !== Math.round(size * sdpr)) {
        pl.sprite.width = pl.sprite.height = Math.round(size * sdpr)
      }
      const g = pl.sprite.getContext('2d')!
      g.setTransform(sdpr, 0, 0, sdpr, 0, 0)
      g.clearRect(0, 0, size, size)
      this.paintPlanet(g, pl, size / 2, size / 2)
    }
    const x = pl.x * this.w - this.pointer.x * (10 + pl.depth * 40)
    const y = pl.y * this.h - this.pointer.y * (8 + pl.depth * 28) - this.scroll.smooth * pl.depth * 0.08
    this.ctx.drawImage(pl.sprite, x - size / 2, y - size / 2, size, size)
  }

  private paintPlanet(ctx: CanvasRenderingContext2D, pl: Planet, x: number, y: number) {
    const r = pl.r
    const c0 = pl.bands[0]
    // soft outer glow (kept faint)
    const glow = ctx.createRadialGradient(x, y, r * 0.9, x, y, r * 2.3)
    glow.addColorStop(0, `rgba(${c0[0]},${c0[1]},${c0[2]},0.12)`)
    glow.addColorStop(1, `rgba(${c0[0]},${c0[1]},${c0[2]},0)`)
    ctx.fillStyle = glow
    ctx.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8)

    if (pl.ring) this.drawRing(ctx, x, y, r, pl.tilt, 'back')

    ctx.save()
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.clip()
    const bandH = (r * 2) / (pl.bands.length * 2)
    for (let i = 0; i < pl.bands.length * 2 + 1; i++) {
      const col = pl.bands[i % pl.bands.length]
      ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`
      const yy = y - r + i * bandH
      ctx.beginPath()
      ctx.moveTo(x - r, yy)
      const steps = 14
      for (let s = 0; s <= steps; s++) {
        const xx = x - r + (s / steps) * r * 2
        const wav = Math.sin(s * 0.9 + pl.rot * 12 + i) * bandH * 0.18
        ctx.lineTo(xx, yy + wav)
      }
      ctx.lineTo(x + r, yy + bandH + 1)
      ctx.lineTo(x - r, yy + bandH + 1)
      ctx.closePath()
      ctx.fill()
    }
    // limb darkening + terminator
    const sh = ctx.createRadialGradient(x - r * 0.42, y - r * 0.42, r * 0.08, x, y, r * 1.12)
    sh.addColorStop(0, 'rgba(255,255,255,0.16)')
    sh.addColorStop(0.45, 'rgba(10,8,30,0.04)')
    sh.addColorStop(0.8, 'rgba(6,5,18,0.6)')
    sh.addColorStop(1, 'rgba(3,3,10,0.94)')
    ctx.fillStyle = sh
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
    ctx.restore()

    // thin rim light on the lit limb
    ctx.strokeStyle = `rgba(${c0[0]},${c0[1]},${c0[2]},0.3)`
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(x, y, r - 0.5, Math.PI * 1.05, Math.PI * 1.65)
    ctx.stroke()

    if (pl.ring) this.drawRing(ctx, x, y, r, pl.tilt, 'front')
  }

  private drawRing(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, tilt: number, half: 'back' | 'front') {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(tilt)
    ctx.scale(1, 0.28)
    ctx.lineWidth = r * 0.2
    const start = half === 'back' ? Math.PI : 0
    const end = half === 'back' ? Math.PI * 2 : Math.PI
    const rings: [number, number][] = [
      [1.55, 0.32],
      [1.84, 0.2],
      [2.08, 0.1],
    ]
    for (const [k, a] of rings) {
      ctx.strokeStyle = `rgba(215,200,255,${half === 'back' ? a * 0.7 : a})`
      ctx.beginPath()
      ctx.arc(0, 0, r * k, start, end)
      ctx.stroke()
    }
    ctx.restore()
  }

  private updateShooting(dt: number) {
    if (this.opts.reducedMotion) return
    this.nextShoot -= dt
    if (this.nextShoot <= 0) {
      this.nextShoot = 6 + this.rand() * 9
      const fromLeft = this.rand() > 0.5
      const speed = 650 + this.rand() * 500
      const angle = (fromLeft ? 0.35 : Math.PI - 0.35) + (this.rand() - 0.5) * 0.3
      this.shooting.push({
        x: this.rand() * this.w,
        y: this.rand() * this.h * 0.5,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.7 + this.rand() * 0.6,
        len: 90 + this.rand() * 120,
      })
    }
    if (!this.shooting.length) return
    const ctx = this.ctx
    ctx.globalCompositeOperation = 'lighter'
    let keep = 0
    for (let i = 0; i < this.shooting.length; i++) {
      const s = this.shooting[i]
      s.life += dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      const k = s.life / s.maxLife
      if (k >= 1) continue
      this.shooting[keep++] = s
      const fade = Math.sin(Math.PI * k)
      const v = Math.hypot(s.vx, s.vy)
      const tx = s.x - (s.vx / v) * s.len
      const ty = s.y - (s.vy / v) * s.len
      const g = ctx.createLinearGradient(s.x, s.y, tx, ty)
      g.addColorStop(0, `rgba(255,255,255,${0.8 * fade})`)
      g.addColorStop(0.25, `rgba(160,220,255,${0.32 * fade})`)
      g.addColorStop(1, 'rgba(146,119,255,0)')
      ctx.strokeStyle = g
      ctx.lineWidth = 1.3
      ctx.beginPath()
      ctx.moveTo(s.x, s.y)
      ctx.lineTo(tx, ty)
      ctx.stroke()
      ctx.globalAlpha = fade * 0.8
      ctx.drawImage(this.sprites[1], s.x - 5, s.y - 5, 10, 10)
      ctx.globalAlpha = 1
    }
    this.shooting.length = keep
  }
}
