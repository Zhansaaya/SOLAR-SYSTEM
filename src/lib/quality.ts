// Device-aware graphics quality.
//
// A starting tier is guessed once from the hardware (GPU name, CPU cores, memory, screen),
// then the 3D scenes and the 2D background adapt at run time from measured frame times:
// a weak computer drops resolution and heavy effects, a strong one keeps full quality.

export type QualityTier = 'low' | 'medium' | 'high'

export interface QualityProfile {
  tier: QualityTier
  /** device-pixel-ratio range for WebGL canvases */
  dpr: [number, number]
  /** multiplier for particle / star counts */
  particles: number
  antialias: boolean
  /** allow 8k planet maps */
  hiresTextures: boolean
  /** 2D background star density multiplier */
  bgStars: number
  bgMaxDpr: number
}

let gpuName: string | null = null
function readGpuName(): string {
  if (gpuName !== null) return gpuName
  gpuName = ''
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      gpuName = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  } catch {
    /* ignore */
  }
  return gpuName
}

export function maxTextureSize(): number {
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    const v = gl ? (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) : 4096
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return v
  } catch {
    return 4096
  }
}

function detectTier(): QualityTier {
  if (typeof window === 'undefined') return 'medium'
  const forced = new URLSearchParams(window.location.search).get('quality')
  if (forced === 'low' || forced === 'medium' || forced === 'high') return forced
  const cores = navigator.hardwareConcurrency ?? 4
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  const touch = window.matchMedia('(pointer: coarse)').matches
  const small = Math.min(window.screen.width, window.screen.height) < 700
  const gpu = readGpuName()
  const software = /swiftshader|llvmpipe|software|basic render/.test(gpu)
  const integrated = /intel|uhd|iris|mali|adreno|powervr|apple gpu|vivante|videocore/.test(gpu) && !/arc a\d/.test(gpu)
  const discrete = /nvidia|geforce|rtx|gtx|quadro|radeon rx|radeon pro|arc a\d|apple m\d (pro|max|ultra)/.test(gpu)

  if (software || cores <= 2 || mem <= 2) return 'low'
  if (touch || small) return cores >= 8 && mem >= 6 && !integrated ? 'medium' : 'low'
  if (discrete && cores >= 6) return 'high'
  if (/apple m\d/.test(gpu)) return 'high'
  if (integrated) return cores >= 8 ? 'medium' : 'low'
  return cores >= 8 && mem >= 8 ? 'high' : 'medium'
}

const PROFILES: Record<QualityTier, Omit<QualityProfile, 'tier'>> = {
  low: { dpr: [0.75, 1], particles: 0.45, antialias: false, hiresTextures: false, bgStars: 0.5, bgMaxDpr: 1 },
  medium: { dpr: [1, 1.5], particles: 0.75, antialias: true, hiresTextures: false, bgStars: 0.8, bgMaxDpr: 1.5 },
  high: { dpr: [1, 2], particles: 1, antialias: true, hiresTextures: true, bgStars: 1, bgMaxDpr: 2 },
}

let cached: QualityProfile | null = null

/** The starting quality profile for this device (cached). Add ?quality=low|medium|high to force one. */
export function getQuality(): QualityProfile {
  if (cached) return cached
  const tier = detectTier()
  const p = PROFILES[tier]
  const hires = p.hiresTextures && maxTextureSize() >= 8192
  cached = { tier, ...p, hiresTextures: hires }
  return cached
}

/**
 * Frame-time monitor with hysteresis. Feed it frame deltas (seconds); it calls `onChange`
 * with a new scale factor in [min, 1] only after performance has been consistently poor or
 * consistently good for a while, so quality never oscillates visibly.
 */
export class FrameGovernor {
  private acc = 0
  private n = 0
  private window = 0
  private bad = 0
  private good = 0
  private changes = 0
  scale = 1

  constructor(
    private onChange: (scale: number) => void,
    private opts = { min: 0.6, step: 0.15, slowMs: 24, fastMs: 14, maxChanges: 6 },
  ) {}

  /** dt in seconds; ignores huge gaps (tab switches, texture uploads) */
  sample(dt: number) {
    if (dt <= 0 || dt > 0.25) return
    this.acc += dt
    this.n++
    this.window += dt
    if (this.window < 1) return
    const avgMs = (this.acc / this.n) * 1000
    this.acc = this.n = this.window = 0
    if (avgMs > this.opts.slowMs) {
      this.bad++
      this.good = 0
    } else if (avgMs < this.opts.fastMs) {
      this.good++
      this.bad = 0
    } else {
      this.bad = this.good = 0
    }
    if (this.changes >= this.opts.maxChanges) return
    if (this.bad >= 2 && this.scale > this.opts.min) {
      this.scale = Math.max(this.opts.min, +(this.scale - this.opts.step).toFixed(2))
      this.bad = 0
      this.changes++
      this.onChange(this.scale)
    } else if (this.good >= 6 && this.scale < 1) {
      this.scale = Math.min(1, +(this.scale + this.opts.step).toFixed(2))
      this.good = 0
      this.changes++
      this.onChange(this.scale)
    }
  }
}
