// Core data model for STELLAR. Content lives in the data files; components only render it.

export type Category = 'star' | 'planet' | 'moon' | 'galaxy' | 'constellation' | 'cosmic'

export type VisualKind =
  | 'star'
  | 'star-giant'
  | 'sun'
  | 'planet'
  | 'galaxy-spiral'
  | 'galaxy-barred'
  | 'galaxy-elliptical'
  | 'galaxy-irregular'
  | 'galaxy-sombrero'
  | 'galaxy-centaurus'
  | 'galaxy-milkyway'
  | 'nebula'
  | 'nebula-crab'
  | 'nebula-pillars'
  | 'nebula-horsehead'
  | 'nebula-ring'
  | 'black-hole'
  | 'pulsar'
  | 'quasar'
  | 'comet'
  | 'asteroid'
  | 'dwarf-planet'
  | 'supernova'
  | 'supernova-remnant'
  | 'cluster'
  | 'constellation'

export interface Visual {
  kind: VisualKind
  /** Main tint (hex). Stars derive it from temperature when omitted. */
  color?: string
  palette?: string[]
  /** Planet preset id (mercury, earth, jupiter...) or generic exoplanet palette */
  preset?: string
  /** Visual modifiers */
  binary?: boolean
  rings?: boolean
  /** equirectangular surface map; when present, portraits render the real map on a sphere */
  texture?: string
}

export interface Stat {
  label: string
  value: string
}

interface BaseObject {
  id: string
  category: Category
  name: string
  ipa: string
  ru: string
  /** Short classification line shown under the name */
  type: string
  summary: string
  description: string
  facts: string[]
  related: string[]
  /** Right ascension, degrees (J2000) */
  ra?: number
  /** Declination, degrees (J2000) */
  dec?: number
  /** Distance used for positioning in the 3D explorer, light-years */
  distanceLy?: number
  /** Human readable distance */
  distanceText?: string
  constellation?: string
  visual: Visual
  /** Optional URL of a real photograph; procedural art is used otherwise */
  image?: string
  imageCredit?: string
}

export type SpectralLetter = 'O' | 'B' | 'A' | 'F' | 'G' | 'K' | 'M'

export interface StarObject extends BaseObject {
  category: 'star'
  spectralClass: string
  spectralLetter: SpectralLetter
  temperatureK: number | null
  temperatureText: string
  mass: string
  radius: string
  luminosity: string
  apparentMag?: number
  /** id of an entry in systems.ts when the star has confirmed planets */
  systemId?: string
}

export type PlanetKind = 'terrestrial' | 'gas-giant' | 'ice-giant'

export interface PlanetObject extends BaseObject {
  category: 'planet'
  planetKind: PlanetKind
  order: number
  diameterKm: number
  mass: string
  gravity: string
  orbitalPeriod: string
  rotationPeriod: string
  atmosphere: string
  moons: number
  moonsNote?: string
  semiMajorAU: number
  meanTemperature: string
}

export type GalaxyKind = 'spiral' | 'barred-spiral' | 'elliptical' | 'irregular' | 'lenticular'

export interface GalaxyObject extends BaseObject {
  category: 'galaxy'
  galaxyKind: GalaxyKind
  hubbleType: string
  diameter: string
  starCount: string
}

export interface PatternStar {
  name: string
  ra: number
  dec: number
  mag: number
  /** links to a star entry when one exists */
  id?: string
}

export type Hemisphere = 'northern' | 'southern' | 'equatorial'

export interface ConstellationObject extends BaseObject {
  category: 'constellation'
  abbreviation: string
  areaSqDeg: number
  hemisphere: Hemisphere
  bestSeen: string
  brightestStar: string
  pattern: { stars: PatternStar[]; lines: [number, number][] }
}

export type CosmicKind =
  | 'nebula'
  | 'black-hole'
  | 'pulsar'
  | 'quasar'
  | 'comet'
  | 'asteroid'
  | 'dwarf-planet'
  | 'supernova'
  | 'supernova-remnant'
  | 'star-cluster'

export interface CosmicObject extends BaseObject {
  category: 'cosmic'
  cosmicKind: CosmicKind
  stats: Stat[]
  /** false = no marker in the 3D explorer (e.g. solar-system bodies, duplicates) */
  inExplorer?: boolean
}

export interface MoonObject extends BaseObject {
  category: 'moon'
  parent: string
  parentName: string
  parentRu: string
  group?: string
  radiusKm: number
  radiusQuality: import('./sources').Quality
  /** GM in km³/s² (JPL); null when not measured */
  gm: number | null
  massText: string | null
  densityGcm3: number | null
  semiMajorAxisKm: number
  eccentricity: number
  inclinationDeg: number
  orbitalPeriodDays: number
  orbitFrame: 'ecliptic' | 'laplace' | 'equatorial'
  retrograde: boolean
  rotation: 'sync' | 'chaotic' | number | null
  rotationText: string
  discovered: string
  surface: string
  temperature: { text: string; quality: import('./sources').Quality } | null
  atmosphere: string | null
  textureQuality: import('./sources').ImageQuality
  sources: string[]
}

export type AstroObject = StarObject | PlanetObject | MoonObject | GalaxyObject | ConstellationObject | CosmicObject

/** Planet belonging to a planetary system shown in the explorer */
export interface SystemPlanet {
  id: string
  name: string
  /** link to encyclopedia entry (solar system planets) */
  objectId?: string
  semiMajorAU: number
  periodDays: number
  /** Earth radii, when measured */
  radiusEarth?: number
  /** text: mass or minimum mass */
  massText: string
  discovered?: string
  note?: string
  color: string
  preset?: string
  rings?: boolean
}

export interface PlanetarySystem {
  id: string
  starId: string
  name: string
  note: string
  /** true when planet sizes are measured (transits), false when illustrative */
  sizesMeasured: boolean
  planets: SystemPlanet[]
}
