import type { MoonObject } from './types'
import { formatMassFromGM, type ImageQuality, type Quality } from './sources'

// Natural satellites. Radius, GM and density: JPL SSD Planetary Satellite Physical Parameters.
// a, e, i, period and reference frame: JPL SSD Planetary Satellite Mean Elements.
// Values marked "estimate" come from published approximate sizes (not in the JPL physical table).

interface Row {
  id: string
  name: string
  ru: string
  ipa: string
  parent: 'earth' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto'
  r: number
  rQ?: Quality
  gm: number | null
  rho: number | null
  a: number
  e: number
  i: number
  P: number
  frame: 'ecliptic' | 'laplace' | 'equatorial'
  rot: 'sync' | 'chaotic' | number | null
  rotQ?: Quality
  found: string
  surface: string
  temp?: [string, Quality]
  atmo?: string
  group?: string
  tex?: string
  texQ?: ImageQuality
  summary: string
  facts: string[]
}

const ROWS: Row[] = [
  // ------------------------------------------------ Earth
  {
    id: 'moon', name: 'Moon', ru: 'Луна', ipa: '/muːn/', parent: 'earth',
    r: 1737.4, gm: 4902.8, rho: 3.344, a: 384400, e: 0.0554, i: 5.16, P: 27.322, frame: 'ecliptic', rot: 'sync',
    found: 'Known since prehistory',
    surface: 'Silicate rock: dark basaltic maria and bright anorthositic highlands, covered by regolith',
    temp: ['−20 °C mean; ≈ −173 °C at night to ≈ 127 °C at noon (equator)', 'measured'],
    atmo: 'Extremely thin exosphere (helium, argon, sodium, potassium)',
    tex: '/textures/moon/color-1k.jpg', texQ: 'mapped',
    summary: 'Earth’s only natural satellite — the fifth-largest moon in the Solar System and the only other world humans have walked on.',
    facts: [
      'The Moon always shows the same face to Earth because it rotates once per orbit (tidal locking).',
      'Twelve astronauts walked on the Moon during six Apollo landings between 1969 and 1972.',
      'It is receding from Earth by about 3.8 cm per year, measured with laser reflectors left by Apollo and Lunokhod.',
      'Water ice is thought to exist in permanently shadowed craters near the poles.',
    ],
  },
  // ------------------------------------------------ Mars
  {
    id: 'phobos', name: 'Phobos', ru: 'Фобос', ipa: '/ˈfoʊbɒs/', parent: 'mars',
    r: 11.08, gm: 0.0007087, rho: 1.872, a: 9375, e: 0.015, i: 1.1, P: 0.3187, frame: 'laplace', rot: 'sync',
    found: '1877, Asaph Hall', surface: 'Dark, carbon-rich regolith; grooves and the large Stickney crater',
    tex: '/textures/moons/phobos.jpg', texQ: 'mapped',
    summary: 'The larger, inner moon of Mars — an irregular lump that orbits faster than Mars rotates.',
    facts: [
      'Phobos orbits Mars three times a day, so from Mars it rises in the west and sets in the east.',
      'Tides are slowly dragging it inward; in tens of millions of years it will break up or hit Mars.',
      'Stickney crater is about 9 km across — almost half the moon’s size.',
    ],
  },
  {
    id: 'deimos', name: 'Deimos', ru: 'Деймос', ipa: '/ˈdaɪməs/', parent: 'mars',
    r: 6.2, gm: 0.0000962, rho: 1.471, a: 23457, e: 0.0, i: 1.8, P: 1.2625, frame: 'laplace', rot: 'sync',
    found: '1877, Asaph Hall', surface: 'Smooth, dark regolith that fills most craters',
    tex: '/textures/moons/deimos.jpg', texQ: 'mapped',
    summary: 'The small outer moon of Mars, smoother than Phobos and gradually drifting away from the planet.',
    facts: [
      'Deimos is one of the smallest known moons, only about 12 km across.',
      'From Mars it would look like a bright star rather than a disk.',
      'Its origin — captured asteroid or debris from an impact on Mars — is still debated.',
    ],
  },
  // ------------------------------------------------ Jupiter
  {
    id: 'io', name: 'Io', ru: 'Ио', ipa: '/ˈaɪoʊ/', parent: 'jupiter',
    r: 1821.49, gm: 5959.91547, rho: 3.5276, a: 421800, e: 0.004, i: 0.0, P: 1.762732, frame: 'laplace', rot: 'sync',
    found: '1610, Galileo Galilei', group: 'Galilean moons',
    surface: 'Sulfur and sulfur dioxide frosts over silicate rock; hundreds of active volcanoes',
    temp: ['≈ −160 °C typical surface; volcanic hot spots exceed 1,000 °C', 'estimate'],
    atmo: 'Thin, patchy sulfur-dioxide atmosphere',
    tex: '/textures/moons/io.jpg', texQ: 'mapped',
    summary: 'The most volcanically active body in the Solar System, heated by tides from Jupiter.',
    facts: [
      'Io has more than 400 active volcanoes; some plumes rise hundreds of kilometres high.',
      'Its orbital resonance with Europa and Ganymede (1:2:4) keeps its orbit slightly eccentric, powering tidal heating.',
      'Volcanic material from Io feeds a doughnut of plasma around Jupiter called the Io torus.',
    ],
  },
  {
    id: 'europa', name: 'Europa', ru: 'Европа', ipa: '/jʊˈroʊpə/', parent: 'jupiter',
    r: 1560.8, gm: 3202.7121, rho: 3.013, a: 671100, e: 0.009, i: 0.5, P: 3.525463, frame: 'laplace', rot: 'sync',
    found: '1610, Galileo Galilei', group: 'Galilean moons',
    surface: 'Water-ice crust crossed by ridges and cracks; salty ocean beneath',
    temp: ['≈ −160 °C at the equator, colder at the poles', 'estimate'],
    atmo: 'Very thin oxygen exosphere',
    tex: '/textures/moons/europa.jpg', texQ: 'mapped',
    summary: 'An ice-covered moon hiding a global saltwater ocean — one of the best places to search for life.',
    facts: [
      'Its subsurface ocean may contain about twice as much water as all of Earth’s oceans.',
      'NASA’s Europa Clipper, launched in 2024, is designed to study whether Europa could be habitable.',
      'The surface is young and smooth, with very few large craters.',
    ],
  },
  {
    id: 'ganymede', name: 'Ganymede', ru: 'Ганимед', ipa: '/ˈɡænɪmiːd/', parent: 'jupiter',
    r: 2631.2, gm: 9887.83275, rho: 1.9416, a: 1070400, e: 0.001, i: 0.2, P: 7.155588, frame: 'laplace', rot: 'sync',
    found: '1610, Galileo Galilei', group: 'Galilean moons',
    surface: 'Mixture of dark, ancient cratered terrain and lighter grooved ice',
    temp: ['≈ −160 °C (day side)', 'estimate'],
    atmo: 'Thin oxygen exosphere',
    tex: '/textures/moons/ganymede.jpg', texQ: 'mapped',
    summary: 'The largest moon in the Solar System — bigger than Mercury — with its own magnetic field.',
    facts: [
      'Ganymede is the only moon known to generate its own magnetic field, producing auroras.',
      'A salty ocean is thought to lie between layers of ice deep inside.',
      'ESA’s JUICE mission is scheduled to enter orbit around Ganymede in the 2030s.',
    ],
  },
  {
    id: 'callisto', name: 'Callisto', ru: 'Каллисто', ipa: '/kəˈlɪstoʊ/', parent: 'jupiter',
    r: 2410.3, gm: 7179.2834, rho: 1.834, a: 1882700, e: 0.007, i: 0.3, P: 16.69044, frame: 'laplace', rot: 'sync',
    found: '1610, Galileo Galilei', group: 'Galilean moons',
    surface: 'Dark, ancient ice-rock surface saturated with impact craters',
    temp: ['≈ −139 °C (mean surface)', 'estimate'],
    atmo: 'Very thin carbon-dioxide and oxygen exosphere',
    tex: '/textures/moons/callisto.jpg', texQ: 'partial',
    summary: 'One of the most heavily cratered objects known, little changed for billions of years.',
    facts: [
      'Callisto’s surface is about 4 billion years old — among the oldest in the Solar System.',
      'The Valhalla impact basin is surrounded by rings up to about 3,800 km across.',
      'It lies outside Jupiter’s main radiation belts, making it a candidate site for future human bases.',
    ],
  },
  {
    id: 'amalthea', name: 'Amalthea', ru: 'Амальтея', ipa: '/ˌæməlˈθiːə/', parent: 'jupiter',
    r: 83.5, gm: 0.16456, rho: 1.0111, a: 181400, e: 0.003, i: 0.4, P: 0.499918, frame: 'laplace', rot: 'sync',
    found: '1892, E. E. Barnard', group: 'Inner moons', surface: 'Reddish, irregular rocky body',
    tex: '/textures/moons/amalthea.jpg', texQ: 'partial',
    summary: 'The largest of Jupiter’s inner moons and one of the reddest objects in the Solar System.',
    facts: [
      'Amalthea was the last moon discovered by eye at a telescope, in 1892.',
      'Its low density suggests a porous rubble pile of ice and rock.',
      'It radiates slightly more heat than it receives, probably due to Jupiter’s magnetosphere.',
    ],
  },
  {
    id: 'thebe', name: 'Thebe', ru: 'Фива', ipa: '/ˈθiːbiː/', parent: 'jupiter',
    r: 49.3, gm: 0.03015, rho: 0.9, a: 221900, e: 0.018, i: 1.1, P: 0.676105, frame: 'laplace', rot: 'sync',
    found: '1979, Voyager 1 images (S. Synnott)', group: 'Inner moons', surface: 'Dark, irregular rocky body',
    summary: 'A small inner moon of Jupiter that supplies dust to the faint Thebe gossamer ring.',
    facts: ['Dust knocked off Thebe by impacts forms the outer gossamer ring of Jupiter.', 'It has a large crater, Zethus, about 40 km across.'],
  },
  {
    id: 'metis', name: 'Metis', ru: 'Метида', ipa: '/ˈmiːtɪs/', parent: 'jupiter',
    r: 21.5, gm: 0.0025, rho: 0.9002, a: 128000, e: 0.0, i: 0.0, P: 0.294779, frame: 'laplace', rot: 'sync',
    found: '1979, Voyager 1 images (S. Synnott)', group: 'Inner moons', surface: 'Irregular rocky body',
    summary: 'Jupiter’s innermost known moon, orbiting inside the main ring.',
    facts: ['Metis orbits Jupiter in under 7.1 hours — faster than Jupiter rotates.', 'Along with Adrastea it is a source of material for the main ring.'],
  },
  {
    id: 'adrastea', name: 'Adrastea', ru: 'Адрастея', ipa: '/ˌædrəˈstiːə/', parent: 'jupiter',
    r: 8.2, gm: 0.00014, rho: 0.9018, a: 129000, e: 0.0, i: 0.0, P: 0.29826, frame: 'laplace', rot: 'sync',
    found: '1979, Voyager 2 images (D. Jewitt & G. Danielson)', group: 'Inner moons', surface: 'Irregular rocky body',
    summary: 'A tiny moon at the outer edge of Jupiter’s main ring.',
    facts: ['It was the first moon discovered from images taken by an interplanetary spacecraft.', 'Its orbit lies just inside Jupiter’s synchronous orbit radius.'],
  },
  {
    id: 'himalia', name: 'Himalia', ru: 'Гималия', ipa: '/hɪˈmeɪliə/', parent: 'jupiter',
    r: 85, gm: 0.15155, rho: 0.8827, a: 11439000, e: 0.16, i: 28.4, P: 249.909, frame: 'ecliptic', rot: 7.8, rotQ: 'estimate',
    found: '1904, Charles Perrine', group: 'Irregular moons (Himalia group)', surface: 'Dark, probably carbonaceous surface',
    summary: 'The largest of Jupiter’s irregular moons, probably a captured asteroid.',
    facts: ['Himalia gives its name to a group of prograde irregular moons on similar orbits.', 'New Horizons imaged it from a distance in 2007.'],
  },
  {
    id: 'elara', name: 'Elara', ru: 'Элара', ipa: '/ˈɛlərə/', parent: 'jupiter',
    r: 43, rQ: 'estimate', gm: null, rho: null, a: 11710700, e: 0.212, i: 27.8, P: 258.8861, frame: 'ecliptic', rot: null,
    found: '1905, Charles Perrine', group: 'Irregular moons (Himalia group)', surface: 'Dark, probably carbonaceous surface',
    summary: 'A member of Jupiter’s prograde Himalia group of irregular moons.',
    facts: ['Its size is estimated from brightness; no spacecraft has imaged it in detail.'],
  },
  {
    id: 'pasiphae', name: 'Pasiphae', ru: 'Пасифе', ipa: '/pəˈsɪfiː/', parent: 'jupiter',
    r: 30, rQ: 'estimate', gm: null, rho: null, a: 23463200, e: 0.412, i: 148.3, P: 734.4215, frame: 'ecliptic', rot: null,
    found: '1908, Philibert Melotte', group: 'Irregular moons (retrograde)', surface: 'Dark, probably carbonaceous surface',
    summary: 'A distant retrograde moon of Jupiter, probably a fragment of a captured asteroid.',
    facts: ['It orbits Jupiter backwards (retrograde) on a highly eccentric orbit.', 'It takes about two Earth years to circle Jupiter once.'],
  },
  {
    id: 'sinope', name: 'Sinope', ru: 'Синопе', ipa: '/sɪˈnoʊpiː/', parent: 'jupiter',
    r: 19, rQ: 'estimate', gm: null, rho: null, a: 23679300, e: 0.262, i: 157.3, P: 744.5951, frame: 'ecliptic', rot: null,
    found: '1914, Seth Nicholson', group: 'Irregular moons (retrograde)', surface: 'Dark, reddish surface',
    summary: 'One of Jupiter’s outermost retrograde moons.',
    facts: ['Sinope was the first of four Jupiter moons discovered by Seth Nicholson.'],
  },
  {
    id: 'carme', name: 'Carme', ru: 'Карме', ipa: '/ˈkɑːrmiː/', parent: 'jupiter',
    r: 23, rQ: 'estimate', gm: null, rho: null, a: 23139200, e: 0.261, i: 164.6, P: 719.2806, frame: 'ecliptic', rot: null,
    found: '1938, Seth Nicholson', group: 'Irregular moons (Carme group, retrograde)', surface: 'Dark surface',
    summary: 'The largest member of a family of retrograde moons sharing similar orbits.',
    facts: ['The Carme group is thought to be fragments of one captured body.'],
  },
  {
    id: 'ananke', name: 'Ananke', ru: 'Ананке', ipa: '/əˈnæŋkiː/', parent: 'jupiter',
    r: 14, rQ: 'estimate', gm: null, rho: null, a: 21029500, e: 0.238, i: 147.6, P: 623.1097, frame: 'ecliptic', rot: null,
    found: '1951, Seth Nicholson', group: 'Irregular moons (Ananke group, retrograde)', surface: 'Dark surface',
    summary: 'A small retrograde moon that gives its name to the Ananke group.',
    facts: ['Like most outer irregular moons, it was probably captured early in Jupiter’s history.'],
  },
  // ------------------------------------------------ Saturn
  {
    id: 'mimas', name: 'Mimas', ru: 'Мимас', ipa: '/ˈmaɪməs/', parent: 'saturn',
    r: 198.2, gm: 2.50349, rho: 1.1501, a: 186000, e: 0.02, i: 1.6, P: 0.942422, frame: 'laplace', rot: 'sync',
    found: '1789, William Herschel', group: 'Major moons', surface: 'Water ice, heavily cratered',
    tex: '/textures/moons/mimas.jpg', texQ: 'mapped',
    summary: 'A small icy moon dominated by the giant Herschel crater.',
    facts: [
      'Herschel crater is about 130 km wide — a third of Mimas’s diameter.',
      'Mimas’s gravity clears the Cassini Division in Saturn’s rings.',
      'Cassini data suggest a young ocean may lie beneath its surface.',
    ],
  },
  {
    id: 'enceladus', name: 'Enceladus', ru: 'Энцелад', ipa: '/ɛnˈsɛlədəs/', parent: 'saturn',
    r: 252.1, gm: 7.21037, rho: 1.6097, a: 238400, e: 0.005, i: 0.0, P: 1.370218, frame: 'laplace', rot: 'sync',
    found: '1789, William Herschel', group: 'Major moons', surface: 'Fresh water ice — the most reflective surface in the Solar System',
    temp: ['≈ −198 °C (mean surface)', 'estimate'],
    atmo: 'Water-vapour plumes erupting from the south polar region',
    tex: '/textures/moons/enceladus.jpg', texQ: 'mapped',
    summary: 'A small icy moon that sprays a salty ocean into space through cracks at its south pole.',
    facts: [
      'Cassini flew through the plumes and found water, salts, silica and organic molecules.',
      'Material from the plumes forms Saturn’s E ring.',
      'Its “tiger stripe” fractures near the south pole are warmer than the surrounding ice.',
    ],
  },
  {
    id: 'tethys', name: 'Tethys', ru: 'Тефия', ipa: '/ˈtiːθɪs/', parent: 'saturn',
    r: 531.1, gm: 41.21353, rho: 0.984, a: 295000, e: 0.001, i: 1.1, P: 1.887802, frame: 'laplace', rot: 'sync',
    found: '1684, Giovanni Cassini', group: 'Major moons', surface: 'Almost pure water ice',
    tex: '/textures/moons/tethys.jpg', texQ: 'mapped',
    summary: 'An icy moon with the huge Odysseus crater and the long canyon Ithaca Chasma.',
    facts: ['Its density is close to that of water ice.', 'Ithaca Chasma stretches about three-quarters of the way around the moon.', 'Telesto and Calypso share its orbit at the Lagrange points.'],
  },
  {
    id: 'dione', name: 'Dione', ru: 'Диона', ipa: '/daɪˈoʊniː/', parent: 'saturn',
    r: 561.4, gm: 73.11607, rho: 1.4781, a: 377700, e: 0.002, i: 0.0, P: 2.736916, frame: 'laplace', rot: 'sync',
    found: '1684, Giovanni Cassini', group: 'Major moons', surface: 'Water ice with bright ice cliffs (“wispy terrain”)',
    atmo: 'Very tenuous oxygen exosphere',
    tex: '/textures/moons/dione.jpg', texQ: 'mapped',
    summary: 'An icy moon whose bright “wisps” turned out to be enormous ice cliffs.',
    facts: ['Cassini detected a thin layer of oxygen ions around Dione.', 'It may hold a subsurface ocean.'],
  },
  {
    id: 'rhea', name: 'Rhea', ru: 'Рея', ipa: '/ˈriːə/', parent: 'saturn',
    r: 763.5, gm: 153.94175, rho: 1.2372, a: 527200, e: 0.001, i: 0.3, P: 4.517503, frame: 'laplace', rot: 'sync',
    found: '1672, Giovanni Cassini', group: 'Major moons', surface: 'Water ice, heavily cratered',
    atmo: 'Tenuous oxygen and carbon-dioxide exosphere (Cassini, 2010)',
    tex: '/textures/moons/rhea.jpg', texQ: 'partial',
    summary: 'Saturn’s second-largest moon, a cold, cratered ball of ice and rock.',
    facts: ['Rhea was the first moon where an oxygen–carbon-dioxide exosphere was directly detected.', 'Its surface records billions of years of impacts.'],
  },
  {
    id: 'titan', name: 'Titan', ru: 'Титан', ipa: '/ˈtaɪtən/', parent: 'saturn',
    r: 2574.76, gm: 8978.1371, rho: 1.8814, a: 1221900, e: 0.029, i: 0.3, P: 15.945448, frame: 'laplace', rot: 'sync',
    found: '1655, Christiaan Huygens', group: 'Major moons',
    surface: 'Water-ice crust covered by organic dunes, with lakes and seas of liquid methane and ethane',
    temp: ['≈ −179 °C (94 K), measured by the Huygens probe', 'measured'],
    atmo: 'Thick nitrogen atmosphere (≈ 95% N₂, ≈ 5% CH₄ near the surface); surface pressure ≈ 1.5 bar',
    tex: '/textures/moons/titan.jpg', texQ: 'artistic',
    summary: 'Saturn’s largest moon — the only moon with a thick atmosphere and stable surface liquids.',
    facts: [
      'In 2005 ESA’s Huygens probe landed on Titan, the most distant landing ever made.',
      'Rain, rivers and seas exist on Titan, but they are made of methane and ethane.',
      'NASA’s Dragonfly rotorcraft is planned to fly across Titan’s surface.',
    ],
  },
  {
    id: 'hyperion', name: 'Hyperion', ru: 'Гиперион', ipa: '/haɪˈpɪəriən/', parent: 'saturn',
    r: 135, gm: 0.37049, rho: 0.5386, a: 1481500, e: 0.105, i: 0.6, P: 21.276658, frame: 'laplace', rot: 'chaotic',
    found: '1848, W. C. Bond, G. P. Bond and W. Lassell', group: 'Major moons', surface: 'Porous water ice with deep, sponge-like craters',
    tex: '/textures/moons/hyperion.jpg', texQ: 'partial',
    summary: 'A sponge-like, irregular moon that tumbles chaotically along its orbit.',
    facts: ['Hyperion’s rotation is chaotic: its spin axis wanders unpredictably.', 'Its very low density means much of its interior is empty space.'],
  },
  {
    id: 'iapetus', name: 'Iapetus', ru: 'Япет', ipa: '/aɪˈæpɪtəs/', parent: 'saturn',
    r: 734.3, gm: 120.51511, rho: 1.0887, a: 3561700, e: 0.028, i: 7.6, P: 79.331002, frame: 'laplace', rot: 'sync',
    found: '1671, Giovanni Cassini', group: 'Major moons', surface: 'Two-toned: one hemisphere dark as coal, the other bright as snow',
    tex: '/textures/moons/iapetus.jpg', texQ: 'mapped',
    summary: 'The two-faced moon, with a striking equatorial ridge and a dark leading hemisphere.',
    facts: [
      'Cassini noticed in 1671 that Iapetus was visible on one side of Saturn but not the other.',
      'An equatorial ridge up to about 20 km high runs along much of its equator.',
      'Its Laplace plane is strongly tilted from Saturn’s equator; the orbit here is drawn relative to the equator.',
    ],
  },
  {
    id: 'phoebe', name: 'Phoebe', ru: 'Феба', ipa: '/ˈfiːbi/', parent: 'saturn',
    r: 106.5, gm: 0.55479, rho: 1.6428, a: 12929400, e: 0.164, i: 175.2, P: 550.30391, frame: 'laplace', rot: 9.274, rotQ: 'measured',
    found: '1899, William H. Pickering', group: 'Irregular moons (retrograde)', surface: 'Dark ice-rich surface, probably a captured Kuiper Belt object',
    tex: '/textures/moons/phoebe.jpg', texQ: 'mapped',
    summary: 'A dark retrograde moon, likely a captured outer-Solar-System body, source of a giant faint ring.',
    facts: ['Phoebe was the first moon discovered photographically.', 'Dust from Phoebe forms an enormous, nearly invisible ring discovered by Spitzer in 2009.'],
  },
  {
    id: 'janus', name: 'Janus', ru: 'Янус', ipa: '/ˈdʒeɪnəs/', parent: 'saturn',
    r: 89.2, gm: 0.12662, rho: 0.6381, a: 151500, e: 0.007, i: 0.2, P: 0.697353, frame: 'laplace', rot: 'sync',
    found: '1966, Audouin Dollfus', group: 'Inner moons', surface: 'Porous, cratered ice',
    summary: 'A co-orbital moon that swaps orbits with Epimetheus every four years.',
    facts: ['Janus and Epimetheus orbit only about 50 km apart and trade places instead of colliding.'],
  },
  {
    id: 'epimetheus', name: 'Epimetheus', ru: 'Эпиметей', ipa: '/ˌɛpɪˈmiːθiəs/', parent: 'saturn',
    r: 58.2, gm: 0.03514, rho: 0.6375, a: 151400, e: 0.02, i: 0.3, P: 0.697012, frame: 'laplace', rot: 'sync',
    found: '1966/1978, Richard Walker; confirmed by S. Larson and J. Fountain', group: 'Inner moons', surface: 'Porous, cratered ice',
    summary: 'Janus’s co-orbital partner — the two moons exchange orbits every four years.',
    facts: ['It was long confused with Janus because the two share almost the same orbit.'],
  },
  {
    id: 'pan', name: 'Pan', ru: 'Пан', ipa: '/pæn/', parent: 'saturn',
    r: 14, gm: 0.00028, rho: 0.365, a: 133600, e: 0.0, i: 0.0, P: 0.575051, frame: 'laplace', rot: 'sync',
    found: '1990, Mark Showalter (Voyager 2 images)', group: 'Ring shepherds', surface: 'Ice with an equatorial ridge of ring particles',
    summary: 'A walnut-shaped moon that keeps the Encke Gap in Saturn’s A ring open.',
    facts: ['Pan’s equatorial ridge, made of accreted ring material, gives it a “ravioli” shape.'],
  },
  {
    id: 'atlas', name: 'Atlas', ru: 'Атлас', ipa: '/ˈætləs/', parent: 'saturn',
    r: 15.1, gm: 0.00037, rho: 0.385, a: 137700, e: 0.001, i: 0.0, P: 0.604602, frame: 'laplace', rot: 'sync',
    found: '1980, Voyager 1 images (R. Terrile)', group: 'Ring shepherds', surface: 'Ice with a smooth equatorial ridge',
    summary: 'A small flying-saucer-shaped moon orbiting just outside the A ring.',
    facts: ['Like Pan, Atlas has gathered a smooth ridge of ring particles around its equator.'],
  },
  {
    id: 'prometheus', name: 'Prometheus', ru: 'Прометей', ipa: '/proʊˈmiːθiəs/', parent: 'saturn',
    r: 43.1, gm: 0.01071, rho: 0.4784, a: 139400, e: 0.002, i: 0.0, P: 0.615878, frame: 'laplace', rot: 'sync',
    found: '1980, Voyager 1 images (S. Collins)', group: 'Ring shepherds', surface: 'Porous ice',
    summary: 'The inner shepherd moon of Saturn’s narrow F ring.',
    facts: ['Prometheus pulls streamers of material out of the F ring on every close approach.'],
  },
  {
    id: 'pandora', name: 'Pandora', ru: 'Пандора', ipa: '/pænˈdɔːrə/', parent: 'saturn',
    r: 40.6, gm: 0.00926, rho: 0.4948, a: 141700, e: 0.004, i: 0.0, P: 0.631369, frame: 'laplace', rot: 'sync',
    found: '1980, Voyager 1 images (S. Collins)', group: 'Ring shepherds', surface: 'Porous ice covered in fine debris',
    summary: 'The outer shepherd moon of the F ring.',
    facts: ['Pandora and Prometheus together confine the narrow F ring.'],
  },
  // ------------------------------------------------ Uranus
  {
    id: 'miranda', name: 'Miranda', ru: 'Миранда', ipa: '/mɪˈrændə/', parent: 'uranus',
    r: 235.8, gm: 4.3, rho: 1.178, a: 129846, e: 0.001, i: 4.4, P: 1.413479, frame: 'equatorial', rot: 'sync',
    found: '1948, Gerard Kuiper', group: 'Major moons', surface: 'Ice and rock with patchwork terrain and giant cliffs',
    tex: '/textures/moons/miranda.jpg', texQ: 'partial',
    summary: 'A patchwork moon with some of the tallest cliffs in the Solar System.',
    facts: ['Verona Rupes is a cliff roughly 20 km high.', 'Voyager 2 imaged only the southern hemisphere in 1986.'],
  },
  {
    id: 'ariel', name: 'Ariel', ru: 'Ариэль', ipa: '/ˈɛəriəl/', parent: 'uranus',
    r: 578.9, gm: 83.5, rho: 1.539, a: 190929, e: 0.001, i: 0.0, P: 2.520379, frame: 'equatorial', rot: 'sync',
    found: '1851, William Lassell', group: 'Major moons', surface: 'Water ice with carbon-dioxide ice; young surface with canyons',
    tex: '/textures/moons/ariel.jpg', texQ: 'partial',
    summary: 'The brightest and possibly youngest-surfaced of Uranus’s major moons.',
    facts: ['Its surface is criss-crossed by fault valleys (chasmata).', 'JWST detected carbon-dioxide ice on its trailing side.'],
  },
  {
    id: 'umbriel', name: 'Umbriel', ru: 'Умбриэль', ipa: '/ˈʌmbriəl/', parent: 'uranus',
    r: 584.7, gm: 85.1, rho: 1.523, a: 265986, e: 0.004, i: 0.1, P: 4.144177, frame: 'equatorial', rot: 'sync',
    found: '1851, William Lassell', group: 'Major moons', surface: 'Dark, old, cratered ice',
    tex: '/textures/moons/umbriel.jpg', texQ: 'partial',
    summary: 'The darkest of Uranus’s large moons, marked by a mysterious bright ring (Wunda crater).',
    facts: ['A bright ring on the floor of Wunda crater stands out on its dark surface.'],
  },
  {
    id: 'titania', name: 'Titania', ru: 'Титания', ipa: '/tɪˈtɑːniə/', parent: 'uranus',
    r: 788.9, gm: 226.9, rho: 1.653, a: 436298, e: 0.002, i: 0.1, P: 8.705869, frame: 'equatorial', rot: 'sync',
    found: '1787, William Herschel', group: 'Major moons', surface: 'Ice and rock with huge canyons and scarps',
    tex: '/textures/moons/titania.jpg', texQ: 'partial',
    summary: 'The largest moon of Uranus, with fault canyons up to 1,500 km long.',
    facts: ['A 2001 stellar occultation showed it has no substantial atmosphere.', 'Messina Chasma is one of its longest canyons.'],
  },
  {
    id: 'oberon', name: 'Oberon', ru: 'Оберон', ipa: '/ˈoʊbərɒn/', parent: 'uranus',
    r: 761.4, gm: 205.3, rho: 1.664, a: 583511, e: 0.002, i: 0.1, P: 13.463237, frame: 'equatorial', rot: 'sync',
    found: '1787, William Herschel', group: 'Major moons', surface: 'Old, heavily cratered ice and rock',
    tex: '/textures/moons/oberon.jpg', texQ: 'partial',
    summary: 'The outermost large moon of Uranus, with an ancient cratered surface.',
    facts: ['A mountain about 11 km high was seen on its limb by Voyager 2.'],
  },
  {
    id: 'puck', name: 'Puck', ru: 'Пак', ipa: '/pʌk/', parent: 'uranus',
    r: 81, rQ: 'estimate', gm: null, rho: null, a: 86004, e: 0.0, i: 0.3, P: 0.761833, frame: 'equatorial', rot: 'sync',
    found: '1985, Voyager 2 images (S. Synnott)', group: 'Inner moons', surface: 'Dark, carbon-rich surface',
    summary: 'The largest of Uranus’s small inner moons, discovered by Voyager 2.',
    facts: ['Puck was the first new moon found by Voyager 2 at Uranus.'],
  },
  {
    id: 'sycorax', name: 'Sycorax', ru: 'Сикоракса', ipa: '/ˈsɪkəræks/', parent: 'uranus',
    r: 78, rQ: 'estimate', gm: null, rho: null, a: 12193200, e: 0.52, i: 157.0, P: 1286, frame: 'ecliptic', rot: 6.9, rotQ: 'estimate',
    found: '1997, B. Gladman, P. Nicholson, J. Burns and J. Kavelaars', group: 'Irregular moons (retrograde)', surface: 'Reddish surface',
    summary: 'The largest irregular moon of Uranus, orbiting backwards far from the planet.',
    facts: ['It takes about 3.5 years to orbit Uranus once.'],
  },
  // ------------------------------------------------ Neptune
  {
    id: 'triton', name: 'Triton', ru: 'Тритон', ipa: '/ˈtraɪtən/', parent: 'neptune',
    r: 1352.6, gm: 1428.49546, rho: 2.0649, a: 354800, e: 0.0, i: 157.3, P: 5.8792, frame: 'equatorial', rot: 'sync',
    found: '1846, William Lassell',
    surface: 'Nitrogen, water and CO₂ ices; “cantaloupe terrain” and active nitrogen geysers',
    temp: ['≈ −235 °C (38 K), measured by Voyager 2', 'measured'],
    atmo: 'Thin nitrogen atmosphere (surface pressure ≈ 14 microbar)',
    tex: '/textures/moons/triton.jpg', texQ: 'partial',
    summary: 'Neptune’s large moon that orbits backwards — almost certainly a captured Kuiper Belt object.',
    facts: [
      'Triton is the only large moon with a retrograde orbit.',
      'Voyager 2 saw dark plumes erupting several kilometres high in 1989.',
      'Tides are slowly bringing it closer to Neptune, which may tear it apart in the distant future.',
    ],
  },
  {
    id: 'nereid', name: 'Nereid', ru: 'Нереида', ipa: '/ˈnɪəriɪd/', parent: 'neptune',
    r: 170, gm: null, rho: null, a: 5513900, e: 0.751, i: 5.1, P: 360.133039, frame: 'ecliptic', rot: 11.6, rotQ: 'estimate',
    found: '1949, Gerard Kuiper', surface: 'Grey surface with water ice',
    tex: '/textures/moons/nereid.jpg', texQ: 'artistic',
    summary: 'A moon on one of the most eccentric orbits of any known satellite.',
    facts: ['Its distance from Neptune varies by a factor of about seven along its orbit.'],
  },
  {
    id: 'proteus', name: 'Proteus', ru: 'Протей', ipa: '/ˈproʊtiəs/', parent: 'neptune',
    r: 208, gm: 2.58342, rho: 1.0269, a: 117700, e: 0.001, i: 0.6, P: 1.1229, frame: 'equatorial', rot: 'sync',
    found: '1989, Voyager 2', surface: 'Very dark, cratered surface',
    tex: '/textures/moons/proteus.jpg', texQ: 'partial',
    summary: 'Neptune’s second-largest moon, so dark that telescopes missed it before Voyager 2.',
    facts: ['Proteus is about as large as a body can be before gravity pulls it into a sphere.'],
  },
  {
    id: 'larissa', name: 'Larissa', ru: 'Ларисса', ipa: '/ləˈrɪsə/', parent: 'neptune',
    r: 96, gm: 0.25484, rho: 1.0303, a: 73600, e: 0.001, i: 0.2, P: 0.5549, frame: 'equatorial', rot: 'sync',
    found: '1981 (stellar occultation); confirmed by Voyager 2 in 1989', surface: 'Dark, irregular, cratered',
    summary: 'A small inner moon of Neptune, slowly spiralling inward.',
    facts: ['It was first detected when it passed in front of a star in 1981.'],
  },
  // ------------------------------------------------ Pluto
  {
    id: 'charon', name: 'Charon', ru: 'Харон', ipa: '/ˈkɛərən/', parent: 'pluto',
    r: 606, gm: 106.1, rho: 1.853, a: 19600, e: 0.0, i: 0.0, P: 6.387222, frame: 'equatorial', rot: 'sync',
    found: '1978, James Christy', surface: 'Water ice; reddish north polar cap (Mordor Macula)',
    tex: '/textures/moons/charon.jpg', texQ: 'partial',
    summary: 'Pluto’s largest moon — so big relative to Pluto that they orbit a point in space between them.',
    facts: ['Pluto and Charon are mutually tidally locked, always showing each other the same face.', 'New Horizons imaged its reddish polar cap in 2015.'],
  },
]

const PARENT_RU: Record<Row['parent'], string> = {
  earth: 'Земли',
  mars: 'Марса',
  jupiter: 'Юпитера',
  saturn: 'Сатурна',
  uranus: 'Урана',
  neptune: 'Нептуна',
  pluto: 'Плутона',
}
const PARENT_EN: Record<Row['parent'], string> = {
  earth: 'Earth',
  mars: 'Mars',
  jupiter: 'Jupiter',
  saturn: 'Saturn',
  uranus: 'Uranus',
  neptune: 'Neptune',
  pluto: 'Pluto',
}

function rotationText(r: Row): string {
  if (r.rot === 'sync') return 'Synchronous (tidally locked)'
  if (r.rot === 'chaotic') return 'Chaotic tumbling'
  if (typeof r.rot === 'number') return `${r.rot} h${r.rotQ === 'estimate' ? ' (estimate)' : ''}`
  return 'Not reliably known'
}

export const moons: MoonObject[] = ROWS.map((r) => {
  const retro = r.i > 90
  const siblings = ROWS.filter((x) => x.parent === r.parent && x.id !== r.id)
    .sort((a, b) => Math.abs(a.a - r.a) - Math.abs(b.a - r.a))
    .slice(0, 2)
    .map((x) => x.id)
  return {
    id: r.id,
    category: 'moon',
    name: r.name,
    ru: r.ru,
    ipa: r.ipa,
    type: `Natural satellite of ${PARENT_EN[r.parent]}${r.group ? ` · ${r.group}` : ''}`,
    parent: r.parent,
    parentName: PARENT_EN[r.parent],
    parentRu: PARENT_RU[r.parent],
    group: r.group,
    summary: r.summary,
    description: `${r.summary} ${r.name} orbits ${PARENT_EN[r.parent]} at an average distance of ${r.a.toLocaleString('en-US')} km every ${r.P < 2 ? `${(r.P * 24).toFixed(1)} hours` : `${r.P.toLocaleString('en-US')} days`}${retro ? ', in the opposite direction to the planet’s rotation (retrograde)' : ''}.`,
    facts: r.facts,
    related: [r.parent === 'pluto' ? 'pluto' : r.parent, ...siblings].filter((x) => x !== 'pluto'),
    distanceText: `${r.a.toLocaleString('en-US')} km from ${PARENT_EN[r.parent]}`,
    visual: { kind: 'planet', preset: 'rocky-cold', texture: r.tex },
    radiusKm: r.r,
    radiusQuality: r.rQ ?? 'measured',
    gm: r.gm,
    massText: formatMassFromGM(r.gm),
    densityGcm3: r.rho,
    semiMajorAxisKm: r.a,
    eccentricity: r.e,
    inclinationDeg: r.i,
    orbitalPeriodDays: r.P,
    orbitFrame: r.frame,
    retrograde: retro,
    rotationText: rotationText(r),
    rotation: r.rot,
    discovered: r.found,
    surface: r.surface,
    temperature: r.temp ? { text: r.temp[0], quality: r.temp[1] } : null,
    atmosphere: r.atmo ?? null,
    textureQuality: r.tex ? (r.texQ ?? 'partial') : 'procedural',
    sources: ['jplSatPhys', 'jplSatElem'],
  }
})

export const moonsOf = (planetId: string) => moons.filter((m) => m.parent === planetId).sort((a, b) => a.semiMajorAxisKm - b.semiMajorAxisKm)
