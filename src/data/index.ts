import { stars } from './stars'
import { planets } from './planets'
import { galaxies } from './galaxies'
import { constellations } from './constellations'
import { cosmicObjects } from './cosmic'
import { moons } from './moons'
import { SOURCES } from './sources'
import type { AstroObject, Category, Stat } from './types'

export * from './types'
export { stars, planets, galaxies, constellations, cosmicObjects, moons }
export { moonsOf } from './moons'
export * from './sources'
export { systems, systemById, systemForStar } from './systems'

export const allObjects: AstroObject[] = [...stars, ...planets, ...moons, ...galaxies, ...constellations, ...cosmicObjects]

const byId = new Map(allObjects.map((o) => [o.id, o]))

export const getObject = (id: string | undefined): AstroObject | undefined => (id ? byId.get(id) : undefined)

export const categoryMeta: Record<Category, { label: string; plural: string; path: string; ru: string; blurb: string }> = {
  star: {
    label: 'Star',
    plural: 'Stars',
    path: '/stars',
    ru: 'Звёзды',
    blurb: 'From red dwarfs to blue supergiants — the furnaces that forge the elements.',
  },
  planet: {
    label: 'Planet',
    plural: 'Planets',
    path: '/planets',
    ru: 'Планеты',
    blurb: 'Eight worlds of rock, gas and ice circling our Sun.',
  },
  moon: {
    label: 'Moon',
    plural: 'Moons',
    path: '/moons',
    ru: 'Спутники',
    blurb: 'Natural satellites of the planets — volcanic Io, ocean-hiding Europa, hazy Titan and dozens more, with JPL data.',
  },
  galaxy: {
    label: 'Galaxy',
    plural: 'Galaxies',
    path: '/galaxies',
    ru: 'Галактики',
    blurb: 'Island universes of billions of stars, scattered across cosmic space.',
  },
  constellation: {
    label: 'Constellation',
    plural: 'Constellations',
    path: '/constellations',
    ru: 'Созвездия',
    blurb: 'Patterns in the night sky that guided travellers and storytellers for millennia.',
  },
  cosmic: {
    label: 'Cosmic object',
    plural: 'Cosmic Objects',
    path: '/cosmic',
    ru: 'Космические объекты',
    blurb: 'Black holes, nebulae, pulsars, quasars, comets and the wildest phenomena in the universe.',
  },
}

export const cosmicKindLabel: Record<string, string> = {
  nebula: 'Nebula',
  'black-hole': 'Black hole',
  pulsar: 'Pulsar',
  quasar: 'Quasar',
  comet: 'Comet',
  asteroid: 'Asteroid',
  'dwarf-planet': 'Dwarf planet',
  supernova: 'Supernova',
  'supernova-remnant': 'Supernova remnant',
  'star-cluster': 'Star cluster',
}

/** Key stats used by detail pages, tiles and the explorer panel */
export function statsFor(o: AstroObject): Stat[] {
  switch (o.category) {
    case 'star':
      return [
        { label: 'Classification', value: o.spectralClass },
        { label: 'Constellation', value: o.constellation ?? '—' },
        { label: 'Distance from Earth', value: o.distanceText ?? '—' },
        { label: 'Temperature', value: o.temperatureText },
        { label: 'Mass', value: o.mass },
        { label: 'Radius', value: o.radius },
        { label: 'Luminosity', value: o.luminosity },
        ...(o.apparentMag !== undefined ? [{ label: 'Apparent magnitude', value: String(o.apparentMag) }] : []),
      ]
    case 'planet':
      return [
        { label: 'Diameter', value: `${o.diameterKm.toLocaleString('en-US')} km` },
        { label: 'Mass', value: o.mass },
        { label: 'Surface gravity', value: o.gravity },
        { label: 'Orbital period', value: o.orbitalPeriod },
        { label: 'Rotation period', value: o.rotationPeriod },
        { label: 'Atmosphere', value: o.atmosphere },
        { label: 'Moons', value: o.moonsNote ? `${o.moons} — ${o.moonsNote}` : String(o.moons) },
        { label: 'Mean temperature', value: o.meanTemperature },
        { label: 'Distance from Sun', value: o.distanceText ?? '—' },
      ]
    case 'moon':
      return [
        { label: 'Parent planet', value: o.parentName },
        { label: 'Mean radius', value: `${o.radiusKm.toLocaleString('en-US')} km${o.radiusQuality === 'estimate' ? ' (estimate)' : ''}` },
        { label: 'Mass', value: o.massText ? `${o.massText} (derived from GM)` : 'Not measured' },
        { label: 'Mean density', value: o.densityGcm3 ? `${o.densityGcm3} g/cm³` : 'Not measured' },
        { label: 'Distance from planet', value: `${o.semiMajorAxisKm.toLocaleString('en-US')} km (semi-major axis)` },
        { label: 'Orbital period', value: `${o.orbitalPeriodDays} days${o.retrograde ? ' · retrograde' : ''}` },
        { label: 'Orbital inclination', value: `${o.inclinationDeg}° (to the ${o.orbitFrame === 'laplace' ? 'Laplace plane' : o.orbitFrame === 'equatorial' ? 'planet’s equator' : 'ecliptic'})` },
        { label: 'Eccentricity', value: String(o.eccentricity) },
        { label: 'Rotation', value: o.rotationText },
        { label: 'Surface', value: o.surface },
        { label: 'Temperature', value: o.temperature ? `${o.temperature.text}${o.temperature.quality === 'estimate' ? ' (estimate)' : ''}` : 'No reliable estimate' },
        { label: 'Atmosphere', value: o.atmosphere ?? 'None detected' },
        { label: 'Discovered', value: o.discovered },
      ]
    case 'galaxy':
      return [
        { label: 'Type', value: `${o.type} (${o.hubbleType})` },
        { label: 'Constellation', value: o.constellation ?? '—' },
        { label: 'Distance', value: o.distanceText ?? '—' },
        { label: 'Diameter', value: o.diameter },
        { label: 'Number of stars', value: o.starCount },
      ]
    case 'constellation':
      return [
        { label: 'Abbreviation', value: o.abbreviation },
        { label: 'Area', value: `${o.areaSqDeg} square degrees` },
        { label: 'Brightest star', value: o.brightestStar },
        { label: 'Hemisphere', value: o.hemisphere === 'equatorial' ? 'Equatorial (both)' : o.hemisphere === 'northern' ? 'Northern' : 'Southern' },
        { label: 'Best seen', value: o.bestSeen },
      ]
    case 'cosmic':
      return [
        { label: 'Type', value: o.type },
        ...(o.constellation ? [{ label: 'Constellation', value: o.constellation }] : []),
        ...(o.distanceText ? [{ label: 'Distance', value: o.distanceText }] : []),
        ...o.stats,
      ]
  }
}

/** One short highlight used on tiles */
export function headlineStat(o: AstroObject): string {
  switch (o.category) {
    case 'star':
      return o.distanceText ?? o.spectralClass
    case 'planet':
      return `${o.diameterKm.toLocaleString('en-US')} km · ${o.moons} moon${o.moons === 1 ? '' : 's'}`
    case 'moon':
      return `${o.parentName} · r ${o.radiusKm.toLocaleString('en-US')} km`
    case 'galaxy':
      return o.distanceText ?? o.hubbleType
    case 'constellation':
      return `${o.areaSqDeg} sq° · ${o.brightestStar}`
    case 'cosmic':
      return o.distanceText ?? o.type
  }
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ё/g, 'е')
    .trim()

export interface SearchHit {
  object: AstroObject
  score: number
}

/** Ranked search across English names, Russian names, types and constellations */
export function searchObjects(query: string, category?: Category | 'all', limit = 50): SearchHit[] {
  const q = normalize(query)
  const pool = !category || category === 'all' ? allObjects : allObjects.filter((o) => o.category === category)
  if (!q) return pool.slice(0, limit).map((object) => ({ object, score: 0 }))
  const hits: SearchHit[] = []
  for (const o of pool) {
    const name = normalize(o.name)
    const ru = normalize(o.ru)
    let score = 0
    if (name === q || ru === q) score = 100
    else if (name.startsWith(q) || ru.startsWith(q)) score = 80
    else if (name.split(/[\s-]+/).some((w) => w.startsWith(q)) || ru.split(/[\s-]+/).some((w) => w.startsWith(q))) score = 65
    else if (name.includes(q) || ru.includes(q)) score = 50
    else if (normalize(o.type).includes(q)) score = 30
    else if (o.constellation && normalize(o.constellation).includes(q)) score = 25
    else if (normalize(o.summary).includes(q)) score = 10
    if (score > 0) hits.push({ object: o, score })
  }
  return hits.sort((a, b) => b.score - a.score || a.object.name.localeCompare(b.object.name)).slice(0, limit)
}

export function randomObject(exceptId?: string): AstroObject {
  const pool = allObjects.filter((o) => o.id !== exceptId)
  return pool[Math.floor(Math.random() * pool.length)]
}

/** Deterministic "Astronomy of the Day" pick */
export function objectOfTheDay(date = new Date()): AstroObject {
  const key = date.getFullYear() * 1000 + Math.floor((date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86_400_000)
  const pool = allObjects.filter((o) => o.category !== 'constellation')
  let h = key
  h = ((h ^ 61) ^ (h >>> 16)) >>> 0
  h = Math.imul(h, 0x27d4eb2d) >>> 0
  return pool[h % pool.length]
}

export const relatedObjects = (o: AstroObject) => o.related.map((id) => byId.get(id)).filter(Boolean) as AstroObject[]

export const objectPath = (id: string) => `/object/${id}`

/** Data sources for an object, for display under its data */
export function sourcesFor(o: AstroObject) {
  if (o.category === 'moon') return o.sources.map((s) => SOURCES[s]).filter(Boolean)
  if (o.category === 'planet') return [SOURCES.nssdc]
  return []
}
