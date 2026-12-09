// Approximate blackbody colour for a given temperature (Kelvin) → [r,g,b] 0..255
export function kelvinToRgb(kelvin: number): [number, number, number] {
  const t = Math.min(40000, Math.max(1000, kelvin)) / 100
  let r: number, g: number, b: number
  if (t <= 66) {
    r = 255
    g = 99.4708025861 * Math.log(t) - 161.1195681661
    b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307
  } else {
    r = 329.698727446 * Math.pow(t - 60, -0.1332047592)
    g = 288.1221695283 * Math.pow(t - 60, -0.0755148492)
    b = 255
  }
  const c = (v: number) => Math.round(Math.min(255, Math.max(0, v)))
  return [c(r), c(g), c(b)]
}

export const rgbToHex = ([r, g, b]: [number, number, number]) =>
  '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const n = parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export const rgba = (rgb: [number, number, number], a: number) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`

export function mixRgb(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

/** Slightly saturated display colour for a star of a given temperature */
export function starColor(kelvin: number | null | undefined, fallback = '#fff4e0'): string {
  if (!kelvin) return fallback
  const [r, g, b] = kelvinToRgb(kelvin)
  // boost saturation a little so classes are distinguishable on dark backgrounds
  const avg = (r + g + b) / 3
  const s = 1.35
  const c = (v: number) => Math.round(Math.min(255, Math.max(0, avg + (v - avg) * s)))
  return rgbToHex([c(r), c(g), c(b)])
}

export const spectralTemperature: Record<string, number> = {
  O: 35000,
  B: 18000,
  A: 9000,
  F: 6800,
  G: 5600,
  K: 4400,
  M: 3200,
}
