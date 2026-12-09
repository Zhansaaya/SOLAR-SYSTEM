// Natural Earth data for the Earth atlas: lazy loading, decoding and spatial queries.
// Geometry was simplified at three levels of detail and delta-encoded (see scripts/build_earth.py).

export interface CountryMeta {
  id: string
  iso3: string | null
  iso2: string | null
  name: string
  nameLong: string
  formal: string | null
  ru: string
  sovereign: string
  type: string
  status: string
  unMember: boolean
  continent: string
  continentRu: string
  region: string
  subregion: string
  capital: string[]
  capitalCoord: [number, number] | null
  capitalNote: string | null
  areaKm2: number | null
  population: number | null
  populationYear: number | null
  latlng: [number, number] | null
  languages: string[]
  borders: string[]
  borderNames: string[]
  label: [number, number]
  bbox: [number, number, number, number]
  mapcolor: number
  note: string | null
  wikidata: string | null
  flag: string | null
}

/** rings as flat [lon, lat, lon, lat, ...] */
export type Ring = Float32Array
export type Polygon = Ring[]

export interface CountryGeo {
  id: string
  polys: Polygon[]
  bbox: [number, number, number, number]
}

export interface DisputedArea {
  name: string
  ru: string
  admin: string
  note: string | null
  type: string
  bbox: [number, number, number, number]
  polys: Polygon[]
}

export interface GeoLabel {
  t: string
  n: string
  ru: string
  r: number
  lon: number
  lat: number
  e?: number
}

const BASE = '/data/earth/'
const jsonCache = new Map<string, Promise<unknown>>()
function getJSON<T>(name: string): Promise<T> {
  let p = jsonCache.get(name)
  if (!p) {
    p = fetch(BASE + name).then((r) => {
      if (!r.ok) throw new Error(`Failed to load ${name}`)
      return r.json()
    })
    jsonCache.set(name, p)
  }
  return p as Promise<T>
}

function decodeRing(d: number[], q: number): Ring {
  const out = new Float32Array(d.length)
  let x = 0
  let y = 0
  for (let i = 0; i < d.length; i += 2) {
    x += d[i]
    y += d[i + 1]
    out[i] = x / q
    out[i + 1] = y / q
  }
  return out
}

const decodePolys = (polys: number[][][], q: number): Polygon[] => polys.map((p) => p.map((r) => decodeRing(r, q)))

function bboxOf(polys: Polygon[]): [number, number, number, number] {
  let a = 180, b = 90, c = -180, d = -90
  for (const p of polys) {
    const r = p[0]
    for (let i = 0; i < r.length; i += 2) {
      if (r[i] < a) a = r[i]
      if (r[i] > c) c = r[i]
      if (r[i + 1] < b) b = r[i + 1]
      if (r[i + 1] > d) d = r[i + 1]
    }
  }
  return [a, b, c, d]
}

// ------------------------------------------------------------------ public loaders

let metaPromise: Promise<{ list: CountryMeta[]; byId: Map<string, CountryMeta>; byIso3: Map<string, CountryMeta> }> | null = null
export function loadCountryMeta() {
  if (!metaPromise) {
    metaPromise = getJSON<{ countries: CountryMeta[] }>('countries-meta.json').then(({ countries }) => ({
      list: countries,
      byId: new Map(countries.map((c) => [c.id, c])),
      byIso3: new Map(countries.filter((c) => c.iso3).map((c) => [c.iso3 as string, c])),
    }))
  }
  return metaPromise
}

const geoCache = new Map<number, Promise<CountryGeo[]>>()
export function loadCountryGeo(level: 0 | 1 | 2): Promise<CountryGeo[]> {
  let p = geoCache.get(level)
  if (!p) {
    p = getJSON<{ q: number; countries: [string, number[][][]][] }>(`countries-l${level}.json`).then(({ q, countries }) =>
      countries.map(([id, polys]) => {
        const decoded = decodePolys(polys, q)
        return { id, polys: decoded, bbox: bboxOf(decoded) }
      }),
    )
    geoCache.set(level, p)
  }
  return p
}

export const BORDER_CLASSES = ['International boundary', 'Disputed boundary', 'Line of control', 'Indefinite boundary', 'Lease limit', 'Overlay limit', 'Unrecognized boundary']

export function loadBorders(level: 0 | 1 | 2) {
  return getJSON<{ q: number; lines: [number, number[]][] }>(`borders-l${level}.json`).then(({ q, lines }) =>
    lines.map(([c, l]) => ({ cls: c, line: decodeRing(l, q) })),
  )
}
export function loadCoast(level: 0 | 1 | 2) {
  return getJSON<{ q: number; lines: number[][] }>(`coast-l${level}.json`).then(({ q, lines }) => lines.map((l) => decodeRing(l, q)))
}
export function loadRivers(level: 1 | 2) {
  return getJSON<{ q: number; rivers: [number, string, number[]][] }>(`rivers-l${level}.json`).then(({ q, rivers }) =>
    rivers.map(([rank, name, l]) => ({ rank, name, line: decodeRing(l, q) })),
  )
}
export function loadLakes(level: 1 | 2) {
  return getJSON<{ q: number; lakes: [string, string, number[][][]][] }>(`lakes-l${level}.json`).then(({ q, lakes }) =>
    lakes.map(([name, ru, polys]) => {
      const p = decodePolys(polys, q)
      return { name, ru, polys: p, bbox: bboxOf(p) }
    }),
  )
}
export function loadIce() {
  return getJSON<{ q: number; polys: number[][][] }>('ice-l1.json').then(({ q, polys }) => decodePolys(polys, q))
}
export function loadDisputed() {
  return getJSON<{ q: number; areas: (Omit<DisputedArea, 'polys'> & { polys: number[][][] })[] }>('disputed.json').then(({ q, areas }) =>
    areas.map((a) => ({ ...a, polys: decodePolys(a.polys, q) })) as DisputedArea[],
  )
}
export function loadGeoLabels() {
  return getJSON<{ labels: GeoLabel[] }>('labels.json').then((d) => d.labels)
}

// ------------------------------------------------------------------ point in polygon

function inRing(r: Ring, lon: number, lat: number) {
  let inside = false
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const xi = r[i], yi = r[i + 1], xj = r[j], yj = r[j + 1]
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi) inside = !inside
  }
  return inside
}

export function inPolys(polys: Polygon[], lon: number, lat: number) {
  for (const p of polys) {
    if (!inRing(p[0], lon, lat)) continue
    let hole = false
    for (let h = 1; h < p.length; h++) if (inRing(p[h], lon, lat)) hole = true
    if (!hole) return true
  }
  return false
}

export function countryAt(list: CountryGeo[], lon: number, lat: number): string | null {
  // smaller countries first so enclaves (e.g. Vatican in Italy) win
  let best: string | null = null
  let bestArea = Infinity
  for (const c of list) {
    const b = c.bbox
    if (lon < b[0] || lon > b[2] || lat < b[1] || lat > b[3]) continue
    const area = (b[2] - b[0]) * (b[3] - b[1])
    if (area >= bestArea) continue
    if (inPolys(c.polys, lon, lat)) {
      best = c.id
      bestArea = area
    }
  }
  return best
}

export function disputedAt(list: DisputedArea[], lon: number, lat: number): number {
  for (let i = 0; i < list.length; i++) {
    const b = list[i].bbox
    if (lon < b[0] || lon > b[2] || lat < b[1] || lat > b[3]) continue
    if (inPolys(list[i].polys, lon, lat)) return i
  }
  return -1
}

// ------------------------------------------------------------------ geometry builders

const D2R = Math.PI / 180

/** unit-sphere line-segment positions (three.js sphere UV convention) */
/**
 * Long straight segments are chords that sag below the globe and get partly hidden by it
 * (borders "breaking up" while the camera moves). Every line is densified so that no
 * segment spans more than MAX_SEG_DEG, which keeps the sag far below the line's lift.
 */
const MAX_SEG_DEG = 1.2

function densify(l: Ring, closed: boolean): Ring {
  const m = l.length / 2
  const segs = closed ? m : m - 1
  let needs = false
  for (let i = 0; i < segs && !needs; i++) {
    const j = (i + 1) % m
    if (Math.abs(l[j * 2] - l[i * 2]) > MAX_SEG_DEG || Math.abs(l[j * 2 + 1] - l[i * 2 + 1]) > MAX_SEG_DEG) needs = true
  }
  if (!needs) return l
  const out: number[] = []
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % m
    const lo0 = l[i * 2], la0 = l[i * 2 + 1]
    const lo1 = l[j * 2], la1 = l[j * 2 + 1]
    // do not interpolate across the antimeridian
    const dlo = Math.abs(lo1 - lo0) > 180 ? 0 : lo1 - lo0
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dlo), Math.abs(la1 - la0)) / MAX_SEG_DEG))
    for (let k = 0; k < steps; k++) out.push(lo0 + (dlo * k) / steps, la0 + ((la1 - la0) * k) / steps)
  }
  if (!closed) out.push(l[(m - 1) * 2], l[(m - 1) * 2 + 1])
  return Float32Array.from(out)
}

export function linesToSegments(lines0: Ring[], radius = 1, closed = false): Float32Array {
  const lines = lines0.map((l) => densify(l, closed))
  let n = 0
  for (const l of lines) n += Math.max(0, l.length / 2 - (closed ? 0 : 1)) * 6
  const out = new Float32Array(Math.max(0, n))
  let o = 0
  const put = (lon: number, lat: number) => {
    const la = lat * D2R
    const lo = lon * D2R
    out[o++] = radius * Math.cos(la) * Math.cos(lo)
    out[o++] = radius * Math.sin(la)
    out[o++] = -radius * Math.cos(la) * Math.sin(lo)
  }
  for (const l of lines) {
    const m = l.length / 2
    const segs = closed ? m : m - 1
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % m
      put(l[i * 2], l[i * 2 + 1])
      put(l[j * 2], l[j * 2 + 1])
    }
  }
  return out
}

/** unit-sphere segments with cumulative distance along each line (for dashed materials) */
export function linesToDashed(lines0: Ring[], radius = 1): { pos: Float32Array; dist: Float32Array } {
  const lines = lines0.map((l) => densify(l, false))
  let n = 0
  for (const l of lines) n += Math.max(0, l.length / 2 - 1) * 2
  const pos = new Float32Array(n * 3)
  const dist = new Float32Array(n)
  let o = 0
  let k = 0
  const v = (lon: number, lat: number): [number, number, number] => {
    const la = lat * D2R
    const lo = lon * D2R
    return [radius * Math.cos(la) * Math.cos(lo), radius * Math.sin(la), -radius * Math.cos(la) * Math.sin(lo)]
  }
  for (const l of lines) {
    let acc = 0
    let prev = v(l[0], l[1])
    for (let i = 2; i < l.length; i += 2) {
      const cur = v(l[i], l[i + 1])
      const d = Math.hypot(cur[0] - prev[0], cur[1] - prev[1], cur[2] - prev[2])
      pos.set(prev, o)
      pos.set(cur, o + 3)
      o += 6
      dist[k++] = acc
      acc += d
      dist[k++] = acc
      prev = cur
    }
  }
  return { pos, dist }
}

/** draw polygons onto an equirectangular 2D canvas */
export function pathPolys(ctx: CanvasRenderingContext2D, polys: Polygon[], W: number, H: number) {
  ctx.beginPath()
  for (const p of polys) {
    for (const r of p) {
      for (let i = 0; i < r.length; i += 2) {
        const x = ((r[i] + 180) / 360) * W
        const y = ((90 - r[i + 1]) / 180) * H
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.closePath()
    }
  }
}

/** Camera target for a country: its Natural Earth label point, altitude from the real land area */
export function countryView(c: CountryMeta) {
  const sqrtA = Math.sqrt(Math.max(1, c.areaKm2 ?? 2000))
  return { lat: c.label[1], lon: c.label[0], altitude: Math.min(2.2, Math.max(0.05, sqrtA / 2600)) }
}

export const formatPopulation = (n: number | null) => (n === null ? 'Unknown' : n.toLocaleString('en-US'))

/** Short neutral description generated only from the dataset fields */
export function countrySummary(c: CountryMeta): string {
  const parts: string[] = []
  const where = c.subregion && c.subregion !== c.continent ? `${c.subregion} (${c.continent})` : c.continent
  if (c.unMember) parts.push(`${c.name} is a sovereign state in ${where}.`)
  else parts.push(`${c.name} — ${c.status.charAt(0).toLowerCase() + c.status.slice(1)} — in ${where}.`)
  if (c.capital.length) parts.push(`Capital: ${c.capital.join(', ')}.`)
  if (c.borderNames.length) parts.push(`It borders ${c.borderNames.length} ${c.borderNames.length === 1 ? 'country' : 'countries'}.`)
  else if (c.continent !== 'Antarctica') parts.push('It has no land borders.')
  return parts.join(' ')
}
