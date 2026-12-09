import * as THREE from 'three'
import { useEffect, useState } from 'react'

// Texture cache with lazy loading. A texture is requested only when a body becomes
// relevant (focused / close), so the large 4–8k maps never all load at once.

const cache = new Map<string, Promise<THREE.Texture>>()
const done = new Map<string, THREE.Texture>()
const loader = new THREE.TextureLoader()

// JPEG/PNG decoding of 4–8k maps is done off the main thread with createImageBitmap
// where it is reliable (Chromium, Firefox); Safari keeps the classic loader.
const ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''
const useBitmaps = typeof createImageBitmap !== 'undefined' && !(/safari/i.test(ua) && !/chrome|chromium|android/i.test(ua))
let bitmapLoader: THREE.ImageBitmapLoader | null = null

function configure(t: THREE.Texture, color: boolean) {
  if (color) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.needsUpdate = true
}

export function loadTexture(url: string, color = true): Promise<THREE.Texture> {
  const key = url + (color ? '|c' : '|d')
  let p = cache.get(key)
  if (!p) {
    p = new Promise((resolve, reject) => {
      const finish = (t: THREE.Texture) => {
        configure(t, color)
        done.set(key, t)
        resolve(t)
      }
      if (useBitmaps) {
        if (!bitmapLoader) {
          bitmapLoader = new THREE.ImageBitmapLoader()
          bitmapLoader.setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
        }
        bitmapLoader.load(
          url,
          (bmp) => {
            const t = new THREE.Texture(bmp as unknown as HTMLImageElement)
            t.flipY = false // already flipped while decoding
            finish(t)
          },
          undefined,
          () =>
            // fall back to the regular loader
            loader.load(url, finish, undefined, (e) => reject(e)),
        )
      } else loader.load(url, finish, undefined, (e) => reject(e))
    })
    cache.set(key, p)
  }
  return p
}

export const peekTexture = (url: string, color = true) => done.get(url + (color ? '|c' : '|d')) ?? null

/** React hook: returns the texture once loaded (null before / when url is undefined) */
export function useLazyTexture(url: string | undefined | null, enabled = true, color = true): THREE.Texture | null {
  const [tex, setTex] = useState<THREE.Texture | null>(() => (url ? peekTexture(url, color) : null))
  useEffect(() => {
    if (!url || !enabled) return
    const ready = peekTexture(url, color)
    if (ready) {
      setTex(ready)
      return
    }
    let alive = true
    loadTexture(url, color)
      .then((t) => alive && setTex(t))
      .catch(() => alive && setTex(null))
    return () => {
      alive = false
    }
  }, [url, enabled, color])
  return url ? tex : null
}

/** Soft radial glow for sprites */
let glowTex: THREE.Texture | null = null
export function glowTexture() {
  if (glowTex) return glowTex
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128)
  grd.addColorStop(0, 'rgba(255,255,255,1)')
  grd.addColorStop(0.12, 'rgba(255,240,210,0.85)')
  grd.addColorStop(0.35, 'rgba(255,200,120,0.25)')
  grd.addColorStop(1, 'rgba(255,170,80,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 256, 256)
  glowTex = new THREE.CanvasTexture(c)
  glowTex.colorSpace = THREE.SRGBColorSpace
  return glowTex
}
