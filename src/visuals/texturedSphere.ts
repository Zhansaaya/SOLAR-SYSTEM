// Renders an equirectangular surface map onto a lit sphere in 2D (orthographic view).
// Used for encyclopedia portraits of planets and moons with real spacecraft maps.

export interface TexData {
  data: Uint8ClampedArray
  w: number
  h: number
}

const cache = new Map<string, Promise<TexData>>()

export function loadTexData(url: string, maxW = 1024): Promise<TexData> {
  let p = cache.get(url)
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => {
        const w = Math.min(maxW, img.naturalWidth)
        const h = Math.round((w * img.naturalHeight) / img.naturalWidth)
        const c = document.createElement('canvas')
        c.width = w
        c.height = h
        const g = c.getContext('2d', { willReadFrequently: true })!
        g.drawImage(img, 0, 0, w, h)
        resolve({ data: g.getImageData(0, 0, w, h).data, w, h })
      }
      img.onerror = reject
      img.src = url
    })
    cache.set(url, p)
  }
  return p
}

let scratch: HTMLCanvasElement | null = null

/**
 * Draw the textured sphere into ctx centred at (cx, cy) with radius r (CSS px).
 * rot: rotation in radians (longitude offset); tilt: axial tilt in the image plane.
 */
export function drawTexturedSphere(
  ctx: CanvasRenderingContext2D,
  tex: TexData,
  cx: number,
  cy: number,
  r: number,
  rot: number,
  opts: { tilt?: number; flatten?: number; resolution?: number; atmosphere?: string } = {},
) {
  const res = Math.max(64, Math.min(opts.resolution ?? 360, Math.round(r * 2)))
  if (!scratch) scratch = document.createElement('canvas')
  scratch.width = res
  scratch.height = res
  const g = scratch.getContext('2d')!
  const img = g.createImageData(res, res)
  const out = img.data
  const R = res / 2
  const tilt = opts.tilt ?? 0
  const ct = Math.cos(tilt)
  const st = Math.sin(tilt)
  const flat = opts.flatten ?? 1
  // light from upper-left, slightly in front
  const lx = -0.55, ly = 0.45, lz = 0.7
  const ll = Math.hypot(lx, ly, lz)
  const Lx = lx / ll, Ly = ly / ll, Lz = lz / ll
  const { data, w, h } = tex
  for (let y = 0; y < res; y++) {
    const sy = (R - y - 0.5) / R / flat
    for (let x = 0; x < res; x++) {
      const sx = (x + 0.5 - R) / R
      const d2 = sx * sx + sy * sy
      if (d2 > 1) continue
      const nz = Math.sqrt(1 - d2)
      // undo axial tilt (rotate about the view axis)
      const px = sx * ct + sy * st
      const py = -sx * st + sy * ct
      const lat = Math.asin(Math.max(-1, Math.min(1, py)))
      let lon = Math.atan2(px, nz) + rot
      lon = lon - Math.floor((lon + Math.PI) / (2 * Math.PI)) * 2 * Math.PI
      const u = Math.min(w - 1, Math.max(0, Math.floor(((lon + Math.PI) / (2 * Math.PI)) * w)))
      const v = Math.min(h - 1, Math.max(0, Math.floor((0.5 - lat / Math.PI) * h)))
      const ti = (v * w + u) * 4
      const diffuse = Math.max(0, sx * Lx + sy * flat * Ly + nz * Lz)
      const shade = (0.06 + 0.94 * Math.pow(diffuse, 0.85)) * (0.8 + 0.2 * nz)
      const o = (y * res + x) * 4
      out[o] = data[ti] * shade
      out[o + 1] = data[ti + 1] * shade
      out[o + 2] = data[ti + 2] * shade
      // anti-aliased edge
      out[o + 3] = d2 > 0.985 ? Math.max(0, (1 - d2) / 0.015) * 255 : 255
    }
  }
  g.putImageData(img, 0, 0)
  ctx.save()
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(scratch, cx - r, cy - r * flat, r * 2, r * 2 * flat)
  if (opts.atmosphere) {
    const grd = ctx.createRadialGradient(cx, cy, r * 0.92, cx, cy, r * 1.12)
    grd.addColorStop(0, 'rgba(0,0,0,0)')
    grd.addColorStop(0.45, opts.atmosphere)
    grd.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = grd
    ctx.fillRect(cx - r * 1.2, cy - r * 1.2, r * 2.4, r * 2.4)
  }
  ctx.restore()
}
