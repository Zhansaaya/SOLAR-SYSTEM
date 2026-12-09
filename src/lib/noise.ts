// Tiny value-noise / fBm for one-time procedural textures (nebulae, dust).
// Deterministic, allocation-free per sample.

function hash2(x: number, y: number, seed: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

const fade = (t: number) => t * t * (3 - 2 * t)

/** smooth value noise in [0,1], tileable with period `px`×`py` cells when given */
export function valueNoise(x: number, y: number, seed: number, px = 0, py = 0) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = fade(x - xi)
  const yf = fade(y - yi)
  const x0 = px ? ((xi % px) + px) % px : xi
  const y0 = py ? ((yi % py) + py) % py : yi
  const x1 = px ? (x0 + 1) % px : xi + 1
  const y1 = py ? (y0 + 1) % py : yi + 1
  const a = hash2(x0, y0, seed)
  const b = hash2(x1, y0, seed)
  const c = hash2(x0, y1, seed)
  const d = hash2(x1, y1, seed)
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf
}

/** fractal sum of value noise, normalised to ~[0,1] */
export function fbm(x: number, y: number, seed: number, octaves = 5, gain = 0.5, lacunarity = 2.03) {
  let sum = 0
  let amp = 0.5
  let norm = 0
  let f = 1
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(x * f, y * f, seed + i * 17) * amp
    norm += amp
    amp *= gain
    f *= lacunarity
  }
  return sum / norm
}
