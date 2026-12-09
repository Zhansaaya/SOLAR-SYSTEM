// Physical and orbital data for the Solar System Explorer.
// Radii are real (km). Positions of the planets are computed for the current date
// from JPL's "Approximate Positions of the Planets" (Table 1, 1800–2050 AD).

import type { ImageQuality, Quality } from './sources'

export type BodyKind = 'star' | 'planet' | 'dwarf-planet' | 'moon' | 'asteroid' | 'comet'

export interface KeplerElements {
  /** semi-major axis, au */
  a: number
  e: number
  /** inclination to the ecliptic, deg */
  i: number
  /** mean longitude at J2000, deg (planets) */
  L?: number
  /** longitude of perihelion, deg */
  peri: number
  /** longitude of ascending node, deg */
  node: number
  /** rates per Julian century for L, peri, node (planets) */
  rates?: { L: number; peri: number; node: number }
  /** time of perihelion as Julian Date (small bodies) */
  tp?: number
  periodDays: number
}

export interface RingSystem {
  innerKm: number
  outerKm: number
  color?: string
  alpha?: string
  tint: string
  opacity: number
  note: string
}

export interface SolarBody {
  id: string
  /** id of the encyclopedia entry, when it differs from id or exists */
  encyclopediaId?: string
  name: string
  ru: string
  kind: BodyKind
  parent: string | null
  /** mean (or equatorial for giants) radius, km */
  radiusKm: number
  radiusNote?: string
  radiusQuality: Quality
  /** polar/equatorial ratio, for visibly flattened bodies */
  flattening?: number
  /** sidereal rotation, hours; negative = retrograde */
  rotationHours: number | null
  /** north pole direction, J2000 equatorial (deg) */
  poleRA?: number
  poleDec?: number
  axialTiltDeg?: number
  orbit?: KeplerElements
  texture?: string
  textureHi?: string
  bump?: string
  textureQuality: ImageQuality
  textureCredit: string
  color: string
  emissive?: boolean
  atmosphere?: { color: string; strength: number }
  rings?: RingSystem
  sources: string[]
  meanTemperature?: string
}

const AU_KM = 149_597_870.7
export { AU_KM }

export const solarBodies: SolarBody[] = [
  {
    id: 'sun',
    name: 'Sun',
    ru: 'Солнце',
    kind: 'star',
    parent: null,
    radiusKm: 695_700,
    radiusQuality: 'measured',
    radiusNote: 'IAU nominal solar radius',
    rotationHours: 609.12,
    poleRA: 286.13,
    poleDec: 63.87,
    axialTiltDeg: 7.25,
    texture: '/textures/planets/sun.jpg',
    textureQuality: 'artistic',
    textureCredit: 'Texture via sanderblue/solar-system-threejs (Apache-2.0); stylised photosphere',
    color: '#ffb347',
    emissive: true,
    sources: ['iau2015'],
    meanTemperature: '≈ 5,772 K (photosphere)',
  },
  {
    id: 'mercury',
    name: 'Mercury',
    ru: 'Меркурий',
    kind: 'planet',
    parent: 'sun',
    radiusKm: 2439.5,
    radiusQuality: 'measured',
    rotationHours: 1407.6,
    poleRA: 281.01,
    poleDec: 61.42,
    axialTiltDeg: 0.034,
    orbit: { a: 0.38709927, e: 0.20563593, i: 7.00497902, L: 252.2503235, peri: 77.45779628, node: 48.33076593, rates: { L: 149472.67411175, peri: 0.16047689, node: -0.12534081 }, periodDays: 88.0 },
    texture: '/textures/planets/mercury.jpg',
    bump: '/textures/planets/mercury-topo.jpg',
    textureQuality: 'mapped',
    textureCredit: 'MESSENGER-based map via sanderblue/solar-system-threejs (Apache-2.0)',
    color: '#9c9690',
    sources: ['nssdc'],
    meanTemperature: '167 °C (mean; −180 to 430 °C)',
  },
  {
    id: 'venus',
    name: 'Venus',
    ru: 'Венера',
    kind: 'planet',
    parent: 'sun',
    radiusKm: 6052,
    radiusQuality: 'measured',
    rotationHours: -5832.5,
    poleRA: 272.76,
    poleDec: 67.16,
    axialTiltDeg: 177.4,
    orbit: { a: 0.72333566, e: 0.00677672, i: 3.39467605, L: 181.9790995, peri: 131.60246718, node: 76.67984255, rates: { L: 58517.81538729, peri: 0.00268329, node: -0.27769418 }, periodDays: 224.7 },
    texture: '/textures/planets/venus-clouds.jpg',
    textureQuality: 'artistic',
    textureCredit: 'Cloud-deck texture from Stellarium (processed by Oleg Pluton, CC BY 4.0)',
    color: '#e8cf9a',
    atmosphere: { color: '#ffd9a0', strength: 0.9 },
    sources: ['nssdc'],
    meanTemperature: '464 °C',
  },
  {
    id: 'earth',
    name: 'Earth',
    ru: 'Земля',
    kind: 'planet',
    parent: 'sun',
    radiusKm: 6378.1,
    radiusNote: 'equatorial radius (mean 6,371 km)',
    radiusQuality: 'measured',
    flattening: 0.99665,
    rotationHours: 23.9345,
    poleRA: 0,
    poleDec: 90,
    axialTiltDeg: 23.44,
    orbit: { a: 1.00000261, e: 0.01671123, i: -0.00001531, L: 100.46457166, peri: 102.93768193, node: 0, rates: { L: 35999.37244981, peri: 0.32327364, node: 0 }, periodDays: 365.256 },
    texture: '/textures/earth/satellite-4k.jpg',
    textureHi: '/textures/earth/satellite-8k.jpg',
    bump: '/textures/earth/topo-4k.jpg',
    textureQuality: 'mapped',
    textureCredit: 'NASA Blue Marble (NASA Earth Observatory) via vasturiano/three-globe; NASA Black Marble night lights via three.js',
    color: '#3a6fd8',
    atmosphere: { color: '#6fb6ff', strength: 1 },
    sources: ['nssdc', 'naturalEarth'],
    meanTemperature: '15 °C',
  },
  {
    id: 'mars',
    name: 'Mars',
    ru: 'Марс',
    kind: 'planet',
    parent: 'sun',
    radiusKm: 3396.2,
    radiusQuality: 'measured',
    flattening: 0.99411,
    rotationHours: 24.6229,
    poleRA: 317.68,
    poleDec: 52.89,
    axialTiltDeg: 25.19,
    orbit: { a: 1.52371034, e: 0.0933941, i: 1.84969142, L: -4.55343205, peri: -23.94362959, node: 49.55953891, rates: { L: 19140.30268499, peri: 0.44441088, node: -0.29257343 }, periodDays: 687.0 },
    texture: '/textures/planets/mars.jpg',
    bump: '/textures/planets/mars-topo.jpg',
    textureQuality: 'mapped',
    textureCredit: 'Viking/MGS-based map via sanderblue/solar-system-threejs (Apache-2.0)',
    color: '#c1502c',
    atmosphere: { color: '#ffb48a', strength: 0.35 },
    sources: ['nssdc'],
    meanTemperature: '−65 °C',
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    ru: 'Юпитер',
    kind: 'planet',
    parent: 'sun',
    radiusKm: 71492,
    radiusNote: 'equatorial radius at 1 bar (polar 66,854 km)',
    radiusQuality: 'measured',
    flattening: 0.93513,
    rotationHours: 9.925,
    poleRA: 268.06,
    poleDec: 64.5,
    axialTiltDeg: 3.13,
    orbit: { a: 5.202887, e: 0.04838624, i: 1.30439695, L: 34.39644051, peri: 14.72847983, node: 100.47390909, rates: { L: 3034.74612775, peri: 0.21252668, node: 0.20469106 }, periodDays: 4331 },
    texture: '/textures/planets/jupiter.jpg',
    textureQuality: 'mapped',
    textureCredit: 'Cassini/Voyager-based map via sanderblue/solar-system-threejs (Apache-2.0)',
    color: '#d9b48a',
    atmosphere: { color: '#f4dcb8', strength: 0.35 },
    sources: ['nssdc'],
    meanTemperature: '−110 °C (1 bar level)',
  },
  {
    id: 'saturn',
    name: 'Saturn',
    ru: 'Сатурн',
    kind: 'planet',
    parent: 'sun',
    radiusKm: 60268,
    radiusNote: 'equatorial radius at 1 bar (polar 54,364 km)',
    radiusQuality: 'measured',
    flattening: 0.90204,
    rotationHours: 10.656,
    poleRA: 40.59,
    poleDec: 83.54,
    axialTiltDeg: 26.73,
    orbit: { a: 9.53667594, e: 0.05386179, i: 2.48599187, L: 49.95424423, peri: 92.59887831, node: 113.66242448, rates: { L: 1222.49362201, peri: -0.41897216, node: -0.28867794 }, periodDays: 10747 },
    texture: '/textures/planets/saturn.jpg',
    textureQuality: 'mapped',
    textureCredit: 'Cassini-based map via sanderblue/solar-system-threejs (Apache-2.0)',
    color: '#e6d1a1',
    atmosphere: { color: '#f6e6c0', strength: 0.3 },
    rings: {
      innerKm: 74_658,
      outerKm: 136_775,
      color: '/textures/planets/saturn-rings-color.png',
      alpha: '/textures/planets/saturn-rings-alpha.png',
      tint: '#e8d9b8',
      opacity: 1,
      note: 'Main rings C, B and A from 74,658 to 136,775 km from Saturn’s centre (NASA NSSDC Saturnian Rings Fact Sheet); radial brightness from Cassini imagery.',
    },
    sources: ['nssdc'],
    meanTemperature: '−140 °C (1 bar level)',
  },
  {
    id: 'uranus',
    name: 'Uranus',
    ru: 'Уран',
    kind: 'planet',
    parent: 'sun',
    radiusKm: 25559,
    radiusNote: 'equatorial radius at 1 bar (polar 24,973 km)',
    radiusQuality: 'measured',
    flattening: 0.97707,
    rotationHours: -17.24,
    poleRA: 257.31,
    poleDec: -15.18,
    axialTiltDeg: 97.77,
    orbit: { a: 19.18916464, e: 0.04725744, i: 0.77263783, L: 313.23810451, peri: 170.9542763, node: 74.01692503, rates: { L: 428.48202785, peri: 0.40805281, node: 0.04240589 }, periodDays: 30589 },
    texture: '/textures/planets/uranus.jpg',
    textureQuality: 'mapped',
    textureCredit: 'Voyager 2-based map via sanderblue/solar-system-threejs (Apache-2.0)',
    color: '#9fe3e8',
    atmosphere: { color: '#b8f1f5', strength: 0.5 },
    rings: {
      innerKm: 41_837,
      outerKm: 51_149,
      alpha: '/textures/planets/uranus-rings.png',
      tint: '#9fb6c2',
      opacity: 0.55,
      note: 'Narrow rings from ring 6 (41,837 km) to the ε ring (51,149 km); shown brighter than reality.',
    },
    sources: ['nssdc'],
    meanTemperature: '−195 °C (1 bar level)',
  },
  {
    id: 'neptune',
    name: 'Neptune',
    ru: 'Нептун',
    kind: 'planet',
    parent: 'sun',
    radiusKm: 24764,
    radiusNote: 'equatorial radius at 1 bar (polar 24,341 km)',
    radiusQuality: 'measured',
    flattening: 0.98292,
    rotationHours: 16.11,
    poleRA: 299.36,
    poleDec: 43.46,
    axialTiltDeg: 28.32,
    orbit: { a: 30.06992276, e: 0.00859048, i: 1.77004347, L: -55.12002969, peri: 44.96476227, node: 131.78422574, rates: { L: 218.45945325, peri: -0.32241464, node: -0.00508664 }, periodDays: 59800 },
    texture: '/textures/planets/neptune.jpg',
    textureQuality: 'mapped',
    textureCredit: 'Voyager 2-based map via sanderblue/solar-system-threejs (Apache-2.0)',
    color: '#3f6fe0',
    atmosphere: { color: '#7aa2ff', strength: 0.55 },
    sources: ['nssdc'],
    meanTemperature: '−200 °C (1 bar level)',
  },
  // ---------------- dwarf planets
  {
    id: 'ceres',
    name: 'Ceres',
    ru: 'Церера',
    kind: 'dwarf-planet',
    parent: 'sun',
    radiusKm: 469.7,
    radiusQuality: 'measured',
    radiusNote: 'mean radius from NASA Dawn',
    rotationHours: 9.074,
    orbit: { a: 2.77, e: 0.0797, i: 10.6, peri: 153.5, node: 80.2, tp: 2461599.841, periodDays: 1680 },
    texture: '/textures/planets/ceres.jpg',
    textureQuality: 'mapped',
    textureCredit: 'Dawn-based map from Stellarium (Oleg Pluton, CC BY 4.0)',
    color: '#8d8a85',
    sources: ['jplSbdb'],
  },
  {
    id: 'pluto',
    name: 'Pluto',
    ru: 'Плутон',
    kind: 'dwarf-planet',
    parent: 'sun',
    radiusKm: 1188.3,
    radiusQuality: 'measured',
    radiusNote: 'New Horizons',
    rotationHours: -153.29,
    poleRA: 132.99,
    poleDec: -6.16,
    axialTiltDeg: 119.5,
    orbit: { a: 39.48, e: 0.2488, i: 17.16, peri: 224.07, node: 110.3, tp: 2447774.5, periodDays: 90560 },
    texture: '/textures/planets/pluto.jpg',
    textureQuality: 'partial',
    textureCredit: 'New Horizons-based map via sanderblue/solar-system-threejs; far hemisphere poorly imaged',
    color: '#c9b49a',
    sources: ['nssdc'],
    meanTemperature: '−225 °C',
  },
  {
    id: 'eris',
    name: 'Eris',
    ru: 'Эрида',
    kind: 'dwarf-planet',
    parent: 'sun',
    radiusKm: 1163,
    radiusQuality: 'estimate',
    radiusNote: 'from a 2010 stellar occultation (≈ 2,326 km diameter)',
    rotationHours: 25.9,
    orbit: { a: 67.9, e: 0.438, i: 43.9, peri: 187.0, node: 35.9, tp: 2545500.5, periodDays: 205000 },
    texture: '/textures/planets/eris.jpg',
    textureQuality: 'artistic',
    textureCredit: 'Artistic texture from Stellarium (MrSpace43/Oleg Pluton, CC BY 4.0) — Eris has never been imaged in detail',
    color: '#d9d6d0',
    sources: ['jplSbdb'],
  },
  {
    id: 'haumea',
    name: 'Haumea',
    ru: 'Хаумеа',
    kind: 'dwarf-planet',
    parent: 'sun',
    radiusKm: 798,
    radiusQuality: 'estimate',
    radiusNote: 'volume-equivalent radius; strongly elongated body (stellar occultation, 2017)',
    flattening: 0.51,
    rotationHours: 3.9154,
    orbit: { a: 43.1, e: 0.194, i: 28.2, peri: 361.0, node: 122.2, tp: 2500000.5, periodDays: 103000 },
    texture: '/textures/planets/haumea.jpg',
    textureQuality: 'artistic',
    textureCredit: 'Artistic texture from Stellarium (Snowfall/Oleg Pluton, CC BY 4.0)',
    color: '#e3e1dc',
    sources: ['jplSbdb'],
  },
  {
    id: 'makemake',
    name: 'Makemake',
    ru: 'Макемаке',
    kind: 'dwarf-planet',
    parent: 'sun',
    radiusKm: 715,
    radiusQuality: 'estimate',
    radiusNote: 'from a 2011 stellar occultation (≈ 1,430 km diameter)',
    rotationHours: 22.8266,
    orbit: { a: 45.6, e: 0.159, i: 29.0, peri: 374.0, node: 79.6, tp: 2407000.5, periodDays: 112000 },
    textureQuality: 'procedural',
    textureCredit: 'No surface map exists — procedural colouring',
    color: '#c79a7a',
    sources: ['jplSbdb'],
  },
  // ---------------- asteroids & comets
  {
    id: 'vesta',
    name: 'Vesta',
    ru: 'Веста',
    kind: 'asteroid',
    parent: 'sun',
    radiusKm: 262.7,
    radiusQuality: 'measured',
    radiusNote: 'mean radius (NASA Dawn)',
    rotationHours: 5.342,
    orbit: { a: 2.36, e: 0.0902, i: 7.14, peri: 255.0, node: 104.0, tp: 2460901.587, periodDays: 1330 },
    texture: '/textures/planets/vesta.jpg',
    textureQuality: 'mapped',
    textureCredit: 'Dawn-based map from Stellarium (Oleg Pluton, CC BY 4.0)',
    color: '#9a948c',
    sources: ['jplSbdb'],
  },
  {
    id: 'halleys-comet',
    name: "Halley's Comet",
    ru: 'Комета Галлея',
    kind: 'comet',
    parent: 'sun',
    radiusKm: 5.5,
    radiusQuality: 'measured',
    radiusNote: 'nucleus ≈ 15 × 8 km (Giotto); mean diameter ≈ 11 km',
    rotationHours: null,
    orbit: { a: 17.9, e: 0.968, i: 162.0, peri: 171.1, node: 59.1, tp: 2446469.974, periodDays: 27700 },
    textureQuality: 'procedural',
    textureCredit: 'Procedural nucleus',
    color: '#55504a',
    sources: ['jplSbdb'],
  },
  {
    id: 'hale-bopp',
    name: 'Comet Hale–Bopp',
    ru: 'Комета Хейла — Боппа',
    kind: 'comet',
    parent: 'sun',
    radiusKm: 30,
    radiusQuality: 'estimate',
    radiusNote: 'nucleus diameter ≈ 60 ± 20 km',
    rotationHours: null,
    orbit: { a: 177, e: 0.995, i: 89.3, peri: 413.0, node: 283.0, tp: 2450537.135, periodDays: 863000 },
    textureQuality: 'procedural',
    textureCredit: 'Procedural nucleus',
    color: '#5a554f',
    sources: ['jplSbdb'],
  },
]

/** Longitude of perihelion for small bodies = node + argument of perihelion (ω). Values above follow that convention. */

export const bodyById = new Map(solarBodies.map((b) => [b.id, b]))
