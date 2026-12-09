// Data provenance used across the Solar System Explorer and Earth atlas.
// "Quality" separates confirmed measurements, approximate estimates, unknown values
// and artistic material so the UI never presents decoration as data.

export type Quality = 'measured' | 'derived' | 'estimate' | 'unknown'
export type ImageQuality = 'mapped' | 'partial' | 'artistic' | 'procedural'

export interface SourceRef {
  id: string
  name: string
  url?: string
  /** publication/update date or access date */
  date?: string
}

export const SOURCES: Record<string, SourceRef> = {
  nssdc: {
    id: 'nssdc',
    name: 'NASA NSSDC Planetary Fact Sheet',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/',
    date: 'last updated 13 Nov 2026',
  },
  jplSatPhys: {
    id: 'jplSatPhys',
    name: 'JPL Solar System Dynamics — Planetary Satellite Physical Parameters',
    url: 'https://ssd.jpl.nasa.gov/sats/phys_par/',
    date: 'accessed 2 Dec 2026',
  },
  jplSatElem: {
    id: 'jplSatElem',
    name: 'JPL Solar System Dynamics — Planetary Satellite Mean Elements',
    url: 'https://ssd.jpl.nasa.gov/sats/elem/',
    date: 'epoch 2000-01-01.5 TDB (Sycorax, Nereid: 2020-01-01); accessed 2 Dec 2026',
  },
  jplSbdb: {
    id: 'jplSbdb',
    name: 'JPL Small-Body Database (orbit solutions, rotation from LCDB)',
    url: 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html',
    date: 'orbit epoch JD 2461200.5; accessed 2 Dec 2026',
  },
  iau2015: {
    id: 'iau2015',
    name: 'IAU 2015 Resolution B3 (nominal solar radius 695 700 km)',
    url: 'https://www.iau.org/static/resolutions/IAU2015_English.pdf',
  },
  nssdcApollo: {
    id: 'nssdcApollo',
    name: 'NASA NSSDC — Apollo landing site coordinates (LRO-derived, ME frame)',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_sites.html',
    date: 'last updated 6 Mar 2017',
  },
  wikiLunarObjects: {
    id: 'wikiLunarObjects',
    name: 'Wikipedia — List of artificial objects on the Moon (compiled from mission data)',
    url: 'https://en.wikipedia.org/wiki/List_of_artificial_objects_on_the_Moon',
    date: 'accessed 2 Dec 2026',
  },
  iauGazetteer: {
    id: 'iauGazetteer',
    name: 'IAU/USGS Gazetteer of Planetary Nomenclature (feature centres, rounded)',
    url: 'https://planetarynames.wr.usgs.gov/Page/MOON/target',
  },
  naturalEarth: {
    id: 'naturalEarth',
    name: 'Natural Earth 5.2 (Admin 0 countries, boundary lines, disputed areas, physical layers)',
    url: 'https://www.naturalearthdata.com/',
    date: 'version 5.2.0',
  },
  mledoze: {
    id: 'mledoze',
    name: 'mledoze/countries (capitals, area, languages, neighbours, translations)',
    url: 'https://github.com/mledoze/countries',
    date: 'accessed 2 Dec 2026',
  },
  flagIcons: {
    id: 'flagIcons',
    name: 'lipis/flag-icons (MIT)',
    url: 'https://github.com/lipis/flag-icons',
  },
}

export const qualityLabel: Record<Quality, string> = {
  measured: 'Measured',
  derived: 'Derived',
  estimate: 'Estimate',
  unknown: 'Unknown',
}

export const imageQualityLabel: Record<ImageQuality, string> = {
  mapped: 'Spacecraft/telescope map',
  partial: 'Map with gaps filled artistically',
  artistic: 'Artistic texture (surface not mapped)',
  procedural: 'Procedural illustration',
}

/** Newtonian constant of gravitation in km³ kg⁻¹ s⁻² — used to derive mass from GM */
export const G_KM = 6.6743e-20

export function formatMassFromGM(gm: number | null | undefined): string | null {
  if (!gm) return null
  return formatSci(gm / G_KM) + ' kg'
}

export function formatSci(v: number): string {
  const e = Math.floor(Math.log10(Math.abs(v)))
  const m = v / Math.pow(10, e)
  const sup = String(e)
    .split('')
    .map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c] ?? (c === '-' ? '⁻' : c))
    .join('')
  return `${m.toFixed(m < 10 ? 3 : 2).replace(/\.?0+$/, '')} × 10${sup}`
}
