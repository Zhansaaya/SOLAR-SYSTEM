import type { PlanetarySystem } from './types'

// Only confirmed planets are listed. Stars without confirmed planets get no system.

export const systems: PlanetarySystem[] = [
  {
    id: 'solar-system',
    starId: 'sun',
    name: 'Solar System',
    note: 'Orbit distances are compressed (square-root scale) and planet sizes exaggerated so everything fits on screen.',
    sizesMeasured: true,
    planets: [
      { id: 'mercury', objectId: 'mercury', name: 'Mercury', semiMajorAU: 0.387, periodDays: 87.97, radiusEarth: 0.383, massText: '0.055 M⊕', color: '#a9a39b', preset: 'mercury' },
      { id: 'venus', objectId: 'venus', name: 'Venus', semiMajorAU: 0.723, periodDays: 224.7, radiusEarth: 0.949, massText: '0.815 M⊕', color: '#e8cf9a', preset: 'venus' },
      { id: 'earth', objectId: 'earth', name: 'Earth', semiMajorAU: 1, periodDays: 365.26, radiusEarth: 1, massText: '1 M⊕', color: '#4f8fe6', preset: 'earth' },
      { id: 'mars', objectId: 'mars', name: 'Mars', semiMajorAU: 1.524, periodDays: 687, radiusEarth: 0.532, massText: '0.107 M⊕', color: '#d0643c', preset: 'mars' },
      { id: 'jupiter', objectId: 'jupiter', name: 'Jupiter', semiMajorAU: 5.203, periodDays: 4333, radiusEarth: 11.21, massText: '318 M⊕', color: '#d9b48a', preset: 'jupiter' },
      { id: 'saturn', objectId: 'saturn', name: 'Saturn', semiMajorAU: 9.537, periodDays: 10759, radiusEarth: 9.45, massText: '95 M⊕', color: '#e6d1a1', preset: 'saturn', rings: true },
      { id: 'uranus', objectId: 'uranus', name: 'Uranus', semiMajorAU: 19.19, periodDays: 30687, radiusEarth: 4.01, massText: '14.5 M⊕', color: '#9fe3e8', preset: 'uranus' },
      { id: 'neptune', objectId: 'neptune', name: 'Neptune', semiMajorAU: 30.07, periodDays: 60190, radiusEarth: 3.88, massText: '17.1 M⊕', color: '#3f6fe0', preset: 'neptune' },
    ],
  },
  {
    id: 'trappist-system',
    starId: 'trappist-1',
    name: 'TRAPPIST-1 system',
    note: 'Seven transiting rocky planets. Radii and masses come from transit timing; colours are illustrative.',
    sizesMeasured: true,
    planets: [
      { id: 'trappist-1b', name: 'TRAPPIST-1 b', semiMajorAU: 0.0115, periodDays: 1.51, radiusEarth: 1.116, massText: '≈ 1.37 M⊕', discovered: '2016', color: '#c9785a', preset: 'rocky-hot' },
      { id: 'trappist-1c', name: 'TRAPPIST-1 c', semiMajorAU: 0.0158, periodDays: 2.42, radiusEarth: 1.097, massText: '≈ 1.31 M⊕', discovered: '2016', color: '#b98c6a', preset: 'rocky-hot' },
      { id: 'trappist-1d', name: 'TRAPPIST-1 d', semiMajorAU: 0.0223, periodDays: 4.05, radiusEarth: 0.788, massText: '≈ 0.39 M⊕', discovered: '2017', color: '#a8a08e', preset: 'rocky' },
      { id: 'trappist-1e', name: 'TRAPPIST-1 e', semiMajorAU: 0.0293, periodDays: 6.1, radiusEarth: 0.92, massText: '≈ 0.69 M⊕', discovered: '2017', note: 'In the habitable zone', color: '#6f9fc8', preset: 'rocky-temperate' },
      { id: 'trappist-1f', name: 'TRAPPIST-1 f', semiMajorAU: 0.0385, periodDays: 9.21, radiusEarth: 1.045, massText: '≈ 1.04 M⊕', discovered: '2017', note: 'In the habitable zone', color: '#7fb4c9', preset: 'rocky-temperate' },
      { id: 'trappist-1g', name: 'TRAPPIST-1 g', semiMajorAU: 0.0468, periodDays: 12.35, radiusEarth: 1.129, massText: '≈ 1.32 M⊕', discovered: '2017', note: 'Near the outer edge of the habitable zone', color: '#a9c7dc', preset: 'rocky-cold' },
      { id: 'trappist-1h', name: 'TRAPPIST-1 h', semiMajorAU: 0.0619, periodDays: 18.77, radiusEarth: 0.755, massText: '≈ 0.33 M⊕', discovered: '2017', color: '#cfdbe6', preset: 'rocky-cold' },
    ],
  },
  {
    id: 'proxima-system',
    starId: 'proxima-centauri',
    name: 'Proxima Centauri system',
    note: 'Planets found by radial velocity: only minimum masses are known, so sizes and colours are illustrative.',
    sizesMeasured: false,
    planets: [
      { id: 'proxima-d', name: 'Proxima d', semiMajorAU: 0.029, periodDays: 5.12, massText: '≥ 0.26 M⊕ (minimum)', discovered: '2022', color: '#b99272', preset: 'rocky-hot' },
      { id: 'proxima-b', name: 'Proxima b', semiMajorAU: 0.0485, periodDays: 11.19, massText: '≥ 1.07 M⊕ (minimum)', discovered: '2016', note: 'In the habitable zone', color: '#8aa6b8', preset: 'rocky-temperate' },
    ],
  },
  {
    id: 'barnard-system',
    starId: 'barnards-star',
    name: "Barnard's Star system",
    note: 'Four small planets confirmed in 2024–2025 by radial velocity; sizes and colours are illustrative.',
    sizesMeasured: false,
    planets: [
      { id: 'barnard-d', name: "Barnard's Star d", semiMajorAU: 0.019, periodDays: 2.34, massText: 'below Earth mass (minimum mass)', discovered: '2025', color: '#b48466', preset: 'rocky-hot' },
      { id: 'barnard-b', name: "Barnard's Star b", semiMajorAU: 0.023, periodDays: 3.15, massText: 'below Earth mass (minimum mass)', discovered: '2024', color: '#a07a62', preset: 'rocky-hot' },
      { id: 'barnard-c', name: "Barnard's Star c", semiMajorAU: 0.027, periodDays: 4.12, massText: 'below Earth mass (minimum mass)', discovered: '2025', color: '#9a8b7c', preset: 'rocky' },
      { id: 'barnard-e', name: "Barnard's Star e", semiMajorAU: 0.038, periodDays: 6.74, massText: 'below Earth mass (minimum mass)', discovered: '2025', color: '#8f8f8a', preset: 'rocky' },
    ],
  },
  {
    id: 'pollux-system',
    starId: 'pollux',
    name: 'Pollux system',
    note: 'One confirmed gas giant found by radial velocity; size and colour are illustrative.',
    sizesMeasured: false,
    planets: [
      { id: 'pollux-b', name: 'Pollux b (Thestias)', semiMajorAU: 1.64, periodDays: 589.6, massText: '≥ 2.3 Jupiter masses (minimum)', discovered: '2006', color: '#d9a873', preset: 'gas' },
    ],
  },
  {
    id: 'eps-eri-system',
    starId: 'epsilon-eridani',
    name: 'Epsilon Eridani system',
    note: 'One confirmed giant planet; the star is also surrounded by dust belts. Size and colour are illustrative.',
    sizesMeasured: false,
    planets: [
      { id: 'eps-eri-b', name: 'Epsilon Eridani b (AEgir)', semiMajorAU: 3.5, periodDays: 2690, massText: '≈ 0.6–0.8 Jupiter masses', discovered: '2000', color: '#c9b08a', preset: 'gas' },
    ],
  },
]

export const systemById = (id?: string) => systems.find((s) => s.id === id)
export const systemForStar = (starId: string) => systems.find((s) => s.starId === starId)
