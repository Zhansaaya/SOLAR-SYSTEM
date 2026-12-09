// Named lunar features and landing sites, selenographic coordinates (deg; east longitude positive).
// Landing sites: NASA NSSDC (Apollo, LRO-derived) and the Wikipedia list of artificial objects on the Moon.
// Feature centres: IAU/USGS Gazetteer of Planetary Nomenclature, rounded to ~0.5°.

export type LunarFeatureType = 'mare' | 'crater' | 'mountains' | 'region' | 'landing'

export interface LunarFeature {
  id: string
  name: string
  ru: string
  type: LunarFeatureType
  lat: number
  lon: number
  /** size, km (diameter or length) */
  sizeKm?: number
  side: 'near' | 'far'
  description: string
  /** landing sites */
  mission?: string
  agency?: string
  date?: string
  outcome?: 'landed' | 'crashed' | 'impact'
  source: string
}

const F = (f: Omit<LunarFeature, 'side' | 'source'> & { source?: string }): LunarFeature => ({
  ...f,
  side: Math.abs(f.lon) > 90 ? 'far' : 'near',
  source: f.source ?? 'iauGazetteer',
})

export const lunarFeatures: LunarFeature[] = [
  // --- maria
  F({ id: 'procellarum', name: 'Oceanus Procellarum', ru: 'Океан Бурь', type: 'mare', lat: 18.4, lon: -57.4, sizeKm: 2568, description: 'The largest dark basaltic plain on the Moon, covering about 10% of its surface.' }),
  F({ id: 'imbrium', name: 'Mare Imbrium', ru: 'Море Дождей', type: 'mare', lat: 32.8, lon: -15.6, sizeKm: 1146, description: 'A vast lava-filled impact basin; the “right eye” of the Man in the Moon.' }),
  F({ id: 'serenitatis', name: 'Mare Serenitatis', ru: 'Море Ясности', type: 'mare', lat: 28.0, lon: 17.5, sizeKm: 674, description: 'A round mare; Apollo 17 and Lunokhod 2 explored its edge.' }),
  F({ id: 'tranquillitatis', name: 'Mare Tranquillitatis', ru: 'Море Спокойствия', type: 'mare', lat: 8.5, lon: 31.4, sizeKm: 873, description: 'Site of the first crewed landing, Apollo 11, in 1969.' }),
  F({ id: 'crisium', name: 'Mare Crisium', ru: 'Море Кризисов', type: 'mare', lat: 17.0, lon: 59.1, sizeKm: 556, description: 'An isolated mare near the eastern limb; Luna 24 returned samples from it.' }),
  F({ id: 'fecunditatis', name: 'Mare Fecunditatis', ru: 'Море Изобилия', type: 'mare', lat: -7.8, lon: 51.3, sizeKm: 909, description: 'Luna 16 made the first robotic sample return from this mare in 1970.' }),
  F({ id: 'nectaris', name: 'Mare Nectaris', ru: 'Море Нектара', type: 'mare', lat: -15.2, lon: 35.5, sizeKm: 339, description: 'A small mare whose basin is used as a time marker in lunar geology (Nectarian period).' }),
  F({ id: 'nubium', name: 'Mare Nubium', ru: 'Море Облаков', type: 'mare', lat: -21.3, lon: -16.6, sizeKm: 715, description: 'A southern mare crossed by the Rupes Recta fault (“Straight Wall”).' }),
  F({ id: 'humorum', name: 'Mare Humorum', ru: 'Море Влажности', type: 'mare', lat: -24.5, lon: -38.6, sizeKm: 420, description: 'A circular mare on the south-western near side.' }),
  F({ id: 'frigoris', name: 'Mare Frigoris', ru: 'Море Холода', type: 'mare', lat: 56.0, lon: 1.4, sizeKm: 1446, description: 'A long, narrow mare stretching across the far north of the near side.' }),
  F({ id: 'moscoviense', name: 'Mare Moscoviense', ru: 'Море Москвы', type: 'mare', lat: 27.3, lon: 147.9, sizeKm: 277, description: 'One of very few maria on the far side, first seen in 1959 images from Luna 3.' }),
  F({ id: 'orientale', name: 'Mare Orientale', ru: 'Море Восточное', type: 'mare', lat: -19.9, lon: -94.7, sizeKm: 294, description: 'Centre of a spectacular 930-km bull’s-eye impact basin on the western limb.' }),
  // --- craters
  F({ id: 'tycho', name: 'Tycho', ru: 'Тихо', type: 'crater', lat: -43.3, lon: -11.4, sizeKm: 86, description: 'A young (~108 million years) crater with bright rays visible across the near side.' }),
  F({ id: 'copernicus', name: 'Copernicus', ru: 'Коперник', type: 'crater', lat: 9.6, lon: -20.1, sizeKm: 96, description: 'A classic terraced crater with central peaks, about 800 million years old.' }),
  F({ id: 'kepler', name: 'Kepler', ru: 'Кеплер', type: 'crater', lat: 8.1, lon: -38.0, sizeKm: 30, description: 'A bright rayed crater in Oceanus Procellarum.' }),
  F({ id: 'aristarchus', name: 'Aristarchus', ru: 'Аристарх', type: 'crater', lat: 23.7, lon: -47.5, sizeKm: 40, description: 'The brightest large feature on the Moon.' }),
  F({ id: 'plato', name: 'Plato', ru: 'Платон', type: 'crater', lat: 51.6, lon: -9.4, sizeKm: 101, description: 'A dark, lava-flooded crater on the edge of Mare Imbrium.' }),
  F({ id: 'clavius', name: 'Clavius', ru: 'Клавий', type: 'crater', lat: -58.6, lon: -14.7, sizeKm: 231, description: 'One of the largest near-side craters; SOFIA detected water molecules here in 2020.' }),
  F({ id: 'grimaldi', name: 'Grimaldi', ru: 'Гримальди', type: 'crater', lat: -5.2, lon: -68.6, sizeKm: 173, description: 'A dark-floored basin near the western limb.' }),
  F({ id: 'shackleton', name: 'Shackleton', ru: 'Шеклтон', type: 'crater', lat: -89.7, lon: 129.8, sizeKm: 21, description: 'A crater at the lunar south pole whose interior is in permanent shadow — a target for future landings.' }),
  F({ id: 'tsiolkovskiy', name: 'Tsiolkovskiy', ru: 'Циолковский', type: 'crater', lat: -20.4, lon: 129.1, sizeKm: 185, description: 'A far-side crater with a striking dark lava-filled floor and central peak.' }),
  F({ id: 'von-karman', name: 'Von Kármán', ru: 'Фон Карман', type: 'crater', lat: -44.5, lon: 175.9, sizeKm: 186, description: 'A far-side crater inside the South Pole–Aitken basin, where Chang’e 4 landed.' }),
  F({ id: 'apollo-basin', name: 'Apollo', ru: 'Аполлон', type: 'crater', lat: -36.1, lon: -151.8, sizeKm: 524, description: 'A large far-side impact basin within South Pole–Aitken.' }),
  // --- regions & mountains
  F({ id: 'spa', name: 'South Pole–Aitken basin', ru: 'Бассейн Южный полюс — Эйткен', type: 'region', lat: -53, lon: -169, sizeKm: 2500, description: 'One of the largest known impact basins in the Solar System, about 2,500 km across and up to 8 km deep.' }),
  F({ id: 'south-pole', name: 'Lunar south pole', ru: 'Южный полюс Луны', type: 'region', lat: -90, lon: 0, description: 'A region of permanently shadowed craters that may hold water ice; target of Artemis, Chandrayaan-3 and others.' }),
  F({ id: 'north-pole', name: 'Lunar north pole', ru: 'Северный полюс Луны', type: 'region', lat: 90, lon: 0, description: 'The north polar region with craters such as Peary, which has near-permanent illumination on its rim.' }),
  F({ id: 'apenninus', name: 'Montes Apenninus', ru: 'Горы Апеннины', type: 'mountains', lat: 18.9, lon: -3.7, sizeKm: 600, description: 'The highest lunar mountain range, part of the rim of the Imbrium basin; Apollo 15 landed at its foot.' }),
  F({ id: 'alpes', name: 'Montes Alpes', ru: 'Горы Альпы', type: 'mountains', lat: 46.4, lon: -0.8, sizeKm: 281, description: 'A range cut by the long, straight Vallis Alpes.' }),
  F({ id: 'carpatus', name: 'Montes Carpatus', ru: 'Горы Карпаты', type: 'mountains', lat: 14.5, lon: -24.4, sizeKm: 361, description: 'Mountains on the southern edge of Mare Imbrium.' }),
  F({ id: 'caucasus', name: 'Montes Caucasus', ru: 'Горы Кавказ', type: 'mountains', lat: 38.4, lon: 10.0, sizeKm: 445, description: 'A range separating Mare Imbrium from Mare Serenitatis.' }),
  // --- landing sites (NASA NSSDC for Apollo; Wikipedia list for others)
  F({ id: 'apollo-11', name: 'Apollo 11', ru: 'Аполлон-11', type: 'landing', lat: 0.67416, lon: 23.47314, mission: 'Apollo 11 — Neil Armstrong, Buzz Aldrin', agency: 'NASA', date: '20 July 1969', outcome: 'landed', source: 'nssdcApollo', description: 'First crewed landing on the Moon, in Mare Tranquillitatis.' }),
  F({ id: 'apollo-12', name: 'Apollo 12', ru: 'Аполлон-12', type: 'landing', lat: -3.0128, lon: -23.4219, mission: 'Apollo 12 — Pete Conrad, Alan Bean', agency: 'NASA', date: '19 November 1969', outcome: 'landed', source: 'nssdcApollo', description: 'Precision landing next to the Surveyor 3 probe in Oceanus Procellarum.' }),
  F({ id: 'apollo-14', name: 'Apollo 14', ru: 'Аполлон-14', type: 'landing', lat: -3.64589, lon: -17.47194, mission: 'Apollo 14 — Alan Shepard, Edgar Mitchell', agency: 'NASA', date: '5 February 1971', outcome: 'landed', source: 'nssdcApollo', description: 'Explored the Fra Mauro highlands.' }),
  F({ id: 'apollo-15', name: 'Apollo 15', ru: 'Аполлон-15', type: 'landing', lat: 26.13239, lon: 3.6333, mission: 'Apollo 15 — David Scott, James Irwin', agency: 'NASA', date: '30 July 1971', outcome: 'landed', source: 'nssdcApollo', description: 'First mission with the Lunar Roving Vehicle, at Hadley Rille below the Apennines.' }),
  F({ id: 'apollo-16', name: 'Apollo 16', ru: 'Аполлон-16', type: 'landing', lat: -8.9734, lon: 15.5011, mission: 'Apollo 16 — John Young, Charles Duke', agency: 'NASA', date: '21 April 1972', outcome: 'landed', source: 'nssdcApollo', description: 'The only Apollo landing in the central highlands (Descartes).' }),
  F({ id: 'apollo-17', name: 'Apollo 17', ru: 'Аполлон-17', type: 'landing', lat: 20.1911, lon: 30.7723, mission: 'Apollo 17 — Eugene Cernan, Harrison Schmitt', agency: 'NASA', date: '11 December 1972', outcome: 'landed', source: 'nssdcApollo', description: 'The last crewed landing so far, in the Taurus–Littrow valley.' }),
  F({ id: 'luna-2', name: 'Luna 2', ru: 'Луна-2', type: 'landing', lat: 29.1, lon: 0.0, mission: 'Luna 2', agency: 'USSR', date: '1959', outcome: 'impact', source: 'wikiLunarObjects', description: 'The first human-made object to reach the surface of the Moon.' }),
  F({ id: 'luna-9', name: 'Luna 9', ru: 'Луна-9', type: 'landing', lat: 7.08, lon: -64.37, mission: 'Luna 9', agency: 'USSR', date: '1966', outcome: 'landed', source: 'wikiLunarObjects', description: 'The first soft landing on the Moon and the first photographs from its surface.' }),
  F({ id: 'luna-16', name: 'Luna 16', ru: 'Луна-16', type: 'landing', lat: -0.68, lon: 56.3, mission: 'Luna 16', agency: 'USSR', date: '1970', outcome: 'landed', source: 'wikiLunarObjects', description: 'The first robotic mission to return lunar soil to Earth.' }),
  F({ id: 'luna-17', name: 'Luna 17 / Lunokhod 1', ru: 'Луна-17 / Луноход-1', type: 'landing', lat: 38.28, lon: -35.0, mission: 'Luna 17 with Lunokhod 1', agency: 'USSR', date: '1970', outcome: 'landed', source: 'wikiLunarObjects', description: 'Delivered Lunokhod 1, the first remote-controlled rover on another world.' }),
  F({ id: 'luna-20', name: 'Luna 20', ru: 'Луна-20', type: 'landing', lat: 3.57, lon: 56.5, mission: 'Luna 20', agency: 'USSR', date: '1972', outcome: 'landed', source: 'wikiLunarObjects', description: 'Robotic sample return from the highlands near Mare Fecunditatis.' }),
  F({ id: 'luna-21', name: 'Luna 21 / Lunokhod 2', ru: 'Луна-21 / Луноход-2', type: 'landing', lat: 25.85, lon: 30.45, mission: 'Luna 21 with Lunokhod 2', agency: 'USSR', date: '1973', outcome: 'landed', source: 'wikiLunarObjects', description: 'Lunokhod 2 drove about 39–42 km (LRO-based re-measurement), a distance record that stood for decades.' }),
  F({ id: 'luna-24', name: 'Luna 24', ru: 'Луна-24', type: 'landing', lat: 12.75, lon: 62.2, mission: 'Luna 24', agency: 'USSR', date: '1976', outcome: 'landed', source: 'wikiLunarObjects', description: 'The last Soviet lunar mission; returned samples from Mare Crisium.' }),
  F({ id: 'luna-25', name: 'Luna 25', ru: 'Луна-25', type: 'landing', lat: -57.865, lon: 61.36, mission: 'Luna 25', agency: 'Roscosmos', date: '2023', outcome: 'crashed', source: 'wikiLunarObjects', description: 'Russian south-polar lander that crashed during an orbital manoeuvre in August 2023.' }),
  F({ id: 'change-3', name: "Chang'e 3 / Yutu", ru: 'Чанъэ-3 / Юйту', type: 'landing', lat: 44.12, lon: -19.52, mission: "Chang'e 3 with the Yutu rover", agency: 'CNSA', date: '2013', outcome: 'landed', source: 'wikiLunarObjects', description: 'China’s first lunar landing, in Mare Imbrium.' }),
  F({ id: 'change-4', name: "Chang'e 4 / Yutu-2", ru: 'Чанъэ-4 / Юйту-2', type: 'landing', lat: -45.456, lon: 177.589, mission: "Chang'e 4 with the Yutu-2 rover", agency: 'CNSA', date: '2019', outcome: 'landed', source: 'wikiLunarObjects', description: 'The first soft landing on the far side of the Moon, in Von Kármán crater.' }),
  F({ id: 'change-5', name: "Chang'e 5", ru: 'Чанъэ-5', type: 'landing', lat: 43.058, lon: -51.916, mission: "Chang'e 5", agency: 'CNSA', date: '2020', outcome: 'landed', source: 'wikiLunarObjects', description: 'Returned 1.73 kg of young basalt samples from Oceanus Procellarum.' }),
  F({ id: 'change-6', name: "Chang'e 6", ru: 'Чанъэ-6', type: 'landing', lat: -41.639, lon: -153.985, mission: "Chang'e 6", agency: 'CNSA', date: '2024', outcome: 'landed', source: 'wikiLunarObjects', description: 'The first sample return from the far side, from the South Pole–Aitken basin.' }),
  F({ id: 'chandrayaan-1', name: 'Chandrayaan-1 MIP', ru: 'Чандраян-1 (зонд MIP)', type: 'landing', lat: -89.767, lon: -39.4, mission: 'Chandrayaan-1 Moon Impact Probe', agency: 'ISRO', date: '2008', outcome: 'impact', source: 'wikiLunarObjects', description: 'India’s impact probe near the south pole; the orbiter’s instruments helped confirm water on the Moon.' }),
  F({ id: 'chandrayaan-2', name: 'Chandrayaan-2 Vikram', ru: 'Чандраян-2 (Викрам)', type: 'landing', lat: -70.881, lon: 22.784, mission: 'Chandrayaan-2 Vikram lander', agency: 'ISRO', date: '2019', outcome: 'crashed', source: 'wikiLunarObjects', description: 'The lander was lost during descent; the orbiter continues to operate.' }),
  F({ id: 'chandrayaan-3', name: 'Chandrayaan-3 Vikram', ru: 'Чандраян-3 (Викрам)', type: 'landing', lat: -69.373, lon: 32.319, mission: 'Chandrayaan-3 Vikram lander with Pragyan rover', agency: 'ISRO', date: '23 August 2023', outcome: 'landed', source: 'wikiLunarObjects', description: 'The first soft landing near the lunar south pole.' }),
  F({ id: 'slim', name: 'SLIM', ru: 'SLIM', type: 'landing', lat: -13.316, lon: 25.251, mission: 'Smart Lander for Investigating Moon', agency: 'JAXA', date: '2024', outcome: 'landed', source: 'wikiLunarObjects', description: 'Japan’s precision lander touched down within about 100 m of its target, though it tipped over.' }),
  F({ id: 'im-1', name: 'IM-1 Odysseus', ru: 'IM-1 «Одиссей»', type: 'landing', lat: -84.9, lon: 12.9, mission: 'Intuitive Machines IM-1', agency: 'Intuitive Machines / NASA CLPS', date: '2024', outcome: 'landed', source: 'wikiLunarObjects', description: 'The first commercial lunar landing; the lander came to rest on its side near Malapert A.' }),
  F({ id: 'blue-ghost-1', name: 'Blue Ghost M1', ru: 'Blue Ghost M1', type: 'landing', lat: 18.562, lon: 61.81, mission: 'Firefly Blue Ghost Mission 1', agency: 'Firefly Aerospace / NASA CLPS', date: '2025', outcome: 'landed', source: 'wikiLunarObjects', description: 'A commercial landing in Mare Crisium that operated for a full lunar day.' }),
]
