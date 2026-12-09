import * as THREE from 'three'
import { drawObjectArt, type ArtSpec } from '../visuals/drawObject'
import { hexToRgb } from '../lib/color'
import { seeded } from '../lib/random'
import { fbm } from '../lib/noise'

const cache = new Map<string, THREE.Texture>()

function canvasTexture(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.Texture {
  const hit = cache.get(key)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.needsUpdate = true
  cache.set(key, t)
  return t
}

/** Soft white radial glow, tinted per-sprite via material colour */
export const glowTexture = () =>
  canvasTexture('glow', 128, 128, (g) => {
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grd.addColorStop(0, 'rgba(255,255,255,1)')
    grd.addColorStop(0.08, 'rgba(255,255,255,0.9)')
    grd.addColorStop(0.22, 'rgba(255,255,255,0.35)')
    grd.addColorStop(0.5, 'rgba(255,255,255,0.08)')
    grd.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, 128, 128)
  })

/** Four-point diffraction spikes for bright stars */
export const spikeTexture = () =>
  canvasTexture('spike', 128, 128, (g) => {
    g.globalCompositeOperation = 'lighter'
    for (const [x1, y1, x2, y2] of [
      [0, 64, 128, 64],
      [64, 0, 64, 128],
    ]) {
      const grd = g.createLinearGradient(x1, y1, x2, y2)
      grd.addColorStop(0, 'rgba(255,255,255,0)')
      grd.addColorStop(0.5, 'rgba(255,255,255,0.8)')
      grd.addColorStop(1, 'rgba(255,255,255,0)')
      g.strokeStyle = grd
      g.lineWidth = 1.5
      g.beginPath()
      g.moveTo(x1, y1)
      g.lineTo(x2, y2)
      g.stroke()
    }
  })

/** Thin glowing selection ring */
export const ringTexture = () =>
  canvasTexture('ring', 256, 256, (g) => {
    g.strokeStyle = 'rgba(101,207,255,0.95)'
    g.lineWidth = 3
    g.shadowColor = 'rgba(101,207,255,1)'
    g.shadowBlur = 12
    g.beginPath()
    g.arc(128, 128, 100, 0, Math.PI * 2)
    g.stroke()
    g.shadowBlur = 0
    g.strokeStyle = 'rgba(146,119,255,0.9)'
    g.lineWidth = 2
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2
      g.beginPath()
      g.arc(128, 128, 116, a - 0.25, a + 0.25)
      g.stroke()
    }
  })

/** Procedural portrait (galaxies, nebulae, black holes...) used as a billboard */
export const artTexture = (spec: ArtSpec, size = 384) =>
  canvasTexture('art:' + spec.id, size, size, (g) => drawObjectArt(g, size, size, spec, 1.5))

/** Wispy cloud for illustrative nebulae: domain-warped fBm with a soft, irregular edge */
export const cloudTexture = (seed: number) =>
  canvasTexture('cloud:' + seed, 192, 192, (g) => {
    const N = 192
    const img = g.createImageData(N, N)
    const d = img.data
    const s0 = 1000 + seed * 97
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const u = x / N - 0.5
        const v = y / N - 0.5
        const wx = fbm(u * 3 + 5, v * 3 + 1, s0, 3) - 0.5
        const wy = fbm(u * 3 + 2, v * 3 + 8, s0 + 1, 3) - 0.5
        const uu = u * 4 + wx * 2.2
        const vv = v * 4 + wy * 2.2
        const f = fbm(uu, vv, s0 + 2, 5)
        const fil = fbm(uu * 2.5, vv * 2.5, s0 + 3, 4)
        // irregular falloff so the sprite never shows a round or square border
        const rr = Math.hypot(u, v) * 2 + (fbm(u * 2 + 9, v * 2 + 3, s0 + 4, 3) - 0.5) * 0.55
        const edge = Math.max(0, 1 - Math.pow(Math.max(0, rr), 2.2))
        const dens = Math.max(0, f - 0.38) * 1.9 + Math.max(0, fil - 0.55) * 0.9
        const a = Math.min(1, dens * edge * edge * 1.25)
        const o = (y * N + x) * 4
        d[o] = d[o + 1] = d[o + 2] = 255
        d[o + 3] = a * 255
      }
    }
    g.putImageData(img, 0, 0)
  })

/** Equirectangular surface texture for a 3D planet sphere */
export const planetTexture = (preset: string, color: string) =>
  canvasTexture(`planet:${preset}:${color}`, 512, 256, (g) => {
    const r = seeded(preset + color)
    const W = 512
    const H = 256
    const base = hexToRgb(color)
    const shade = (k: number) => `rgb(${Math.min(255, base[0] * k) | 0},${Math.min(255, base[1] * k) | 0},${Math.min(255, base[2] * k) | 0})`
    g.fillStyle = shade(1)
    g.fillRect(0, 0, W, H)
    const banded = ['jupiter', 'saturn', 'gas', 'venus', 'uranus', 'neptune'].includes(preset)
    if (banded) {
      const bands = preset === 'jupiter' ? 18 : preset === 'saturn' || preset === 'gas' ? 14 : 8
      for (let i = 0; i < bands; i++) {
        const y = (i / bands) * H
        const h = H / bands + 2
        g.fillStyle = shade(0.78 + r() * 0.42)
        g.beginPath()
        g.moveTo(0, y)
        for (let x = 0; x <= W; x += 16) g.lineTo(x, y + Math.sin(x * 0.03 + i) * (preset === 'uranus' ? 0.5 : 3))
        g.lineTo(W, y + h)
        g.lineTo(0, y + h)
        g.fill()
      }
      if (preset === 'jupiter') {
        g.fillStyle = 'rgba(190,80,50,0.9)'
        g.beginPath()
        g.ellipse(W * 0.3, H * 0.66, 26, 13, 0, 0, Math.PI * 2)
        g.fill()
      }
      if (preset === 'neptune') {
        g.fillStyle = 'rgba(20,30,90,0.7)'
        g.beginPath()
        g.ellipse(W * 0.6, H * 0.64, 22, 10, 0, 0, Math.PI * 2)
        g.fill()
      }
    } else {
      // rocky surface: mottled terrain and craters
      for (let i = 0; i < 260; i++) {
        g.fillStyle = shade(0.7 + r() * 0.55)
        g.globalAlpha = 0.35
        g.beginPath()
        g.arc(r() * W, r() * H, 4 + r() * 26, 0, Math.PI * 2)
        g.fill()
      }
      g.globalAlpha = 1
      if (preset === 'earth') {
        g.fillStyle = '#1f4fa8'
        g.fillRect(0, 0, W, H)
        for (let c = 0; c < 7; c++) {
          const cx = r() * W
          const cy = H * (0.2 + r() * 0.6)
          for (let i = 0; i < 40; i++) {
            g.fillStyle = r() > 0.4 ? '#3f7f46' : '#9c8a5a'
            g.beginPath()
            g.arc(cx + (r() - 0.5) * 90, cy + (r() - 0.5) * 50, 6 + r() * 16, 0, Math.PI * 2)
            g.fill()
          }
        }
        g.fillStyle = 'rgba(255,255,255,0.55)'
        for (let i = 0; i < 90; i++) {
          g.beginPath()
          g.ellipse(r() * W, r() * H, 10 + r() * 30, 3 + r() * 6, 0, 0, Math.PI * 2)
          g.fill()
        }
        g.fillStyle = '#eef6ff'
        g.fillRect(0, 0, W, 14)
        g.fillRect(0, H - 16, W, 16)
      }
      if (preset === 'mars') {
        g.fillStyle = '#f4efe9'
        g.fillRect(0, 0, W, 10)
      }
    }
  })

/** Radial colour strip for planetary rings */
export const ringBandTexture = () =>
  canvasTexture('ringband', 256, 8, (g) => {
    for (let x = 0; x < 256; x++) {
      const k = x / 256
      const gap = k > 0.62 && k < 0.67
      const a = gap ? 0.05 : 0.25 + 0.55 * Math.sin(k * 23) ** 2
      g.fillStyle = `rgba(225,205,165,${a})`
      g.fillRect(x, 0, 1, 8)
    }
  })
