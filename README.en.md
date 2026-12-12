<div align="center">

# ✦ STELLAR

### An interactive universe encyclopedia with a 3D star map and a true-scale Solar System

**English** · [Русский](README.md)

<br/>

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white&labelColor=0b1020)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white&labelColor=0b1020)
![Three.js](https://img.shields.io/badge/Three.js-r179-ffffff?style=for-the-badge&logo=threedotjs&logoColor=white&labelColor=0b1020)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=for-the-badge&logo=vite&logoColor=white&labelColor=0b1020)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white&labelColor=0b1020)

<br/>

<img src="docs/screenshots/home.jpg" alt="STELLAR home page" width="100%"/>

<br/>

[**Features**](#-features) ·
[**Screenshots**](#-screenshots) ·
[**Getting started**](#-getting-started) ·
[**Controls**](#-controls) ·
[**Data & accuracy**](#-data--scientific-accuracy) ·
[**Structure**](#-project-structure)

</div>

---

## 🌌 About

**STELLAR** is a web app where you can browse an encyclopedia of stars, planets, moons, galaxies and constellations, then fly to any of them in 3D.

- 🔭 **Universe Explorer**: free flight among stars, nebulae and galaxies, with real sky directions.
- 🪐 **Solar System Explorer**: the Solar System at **true scale** and at **today's date**, with 44 moons.
- 🌍 **Earth atlas**: all **195 countries** with real borders, map layers and country cards.
- 🌕 **The Moon**: maria, craters, mountains and **landing sites** from Apollo 11 to Blue Ghost.

Every number comes from open sources (NASA, JPL, IAU, Natural Earth), and every value is labelled as measured, estimated or unknown.

---

## ✨ Features

<table>
<tr>
<td width="50%" valign="top">

### 📚 Encyclopedia
- 30 stars, 8 planets, **44 moons**, 10 galaxies, 12 constellations, 24 cosmic objects
- Search in English and Russian with autocomplete (press `/`)
- Filters and sorting in every section
- Favourites, random object, name pronunciation
- Smooth page transitions; respects `prefers-reduced-motion`

</td>
<td width="50%" valign="top">

### 🔭 Universe Explorer
- **WASD** flight, autopilot, radar, mini map
- Planetary systems for stars with confirmed exoplanets
- Procedural Milky Way along the real galactic plane
- **Hide UI** button (`U` key) to just enjoy the view
- Touch controls: joystick, swipe, pinch

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🪐 Solar System Explorer
- **REAL SCALE** and **EXPLORATION SCALE** modes
- Real radii, flattening, axial tilts and today's positions
- Time control: pause, reverse, up to 1 year per second
- Saturn's ring shadows, atmospheres, size comparison
- **RETURN TO** button to go back from a moon to its planet

</td>
<td width="50%" valign="top">

### 🌍 Earth & 🌕 Moon
- Natural Earth borders with 3 levels of detail that change with altitude
- Layers: borders, political, physical, satellite, terrain, oceans, rivers, night lights
- Country card: flag, capital, area, population, languages, neighbours
- Disputed territories are marked separately and never shown as undisputed
- Moon: 24 landing sites with a **FLY THERE** button

</td>
</tr>
</table>

---

## 📸 Screenshots

<table>
<tr>
<td width="50%"><img src="docs/screenshots/universe-explorer.jpg" alt="Universe Explorer"/><p align="center"><b>Universe Explorer</b>: the Orion Nebula and the Milky Way</p></td>
<td width="50%"><img src="docs/screenshots/earth.jpg" alt="Earth"/><p align="center"><b>Earth</b>: country borders, clouds, atmosphere</p></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/saturn.jpg" alt="Saturn"/><p align="center"><b>Saturn</b>: rings, shadows and moon orbits</p></td>
<td width="50%"><img src="docs/screenshots/moon.jpg" alt="Moon"/><p align="center"><b>The Moon</b>: landing sites and a detailed card</p></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/earth-country-card.jpg" alt="Country card"/><p align="center"><b>Country card</b>: Japan with city lights at night</p></td>
<td width="50%"><img src="docs/screenshots/object-page.jpg" alt="Object page"/><p align="center"><b>Object page</b>: Jupiter</p></td>
</tr>
<tr>
<td colspan="2"><img src="docs/screenshots/moons-catalog.jpg" alt="Moons catalogue"/><p align="center"><b>Moons catalogue</b>: 44 moons with filters by planet</p></td>
</tr>
</table>

---

## 🚀 Getting started

Requires **Node.js 20.19+** (or 22+).

```bash
git clone https://github.com/Zhansaaya/SOLAR-SYSTEM.git
cd SOLAR-SYSTEM
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173).

| Command | What it does |
|---|---|
| `npm run dev` | start the dev server |
| `npm run build` | build the site into `dist/` |
| `npm run preview` | preview the production build |
| `npm run typecheck` | run the TypeScript type check |

### Handy links inside the app

| URL | Opens |
|---|---|
| `/explorer` | 3D star map |
| `/explorer?focus=sirius` | flies straight to Sirius |
| `/solar` | the Solar System |
| `/solar?focus=saturn` | Saturn |
| `/solar?focus=country:FRA` | France on the globe |
| `/solar?focus=lunar:apollo-11` | the Apollo 11 landing site |
| `/moons` | moons catalogue |
| `?quality=low` / `medium` / `high` | force a graphics quality level |

---

## 🎮 Controls

<details open>
<summary><b>Universe Explorer</b> (<code>/explorer</code>)</summary>

| Key | Action |
|---|---|
| `W` `A` `S` `D` / arrows | fly |
| `Space` / `Shift` (or `E` / `Q`) | up / down |
| Mouse drag | look around |
| Mouse wheel | zoom |
| `+` / `−` | speed |
| `P` | autopilot |
| `H` | back to the start position |
| `L` / `C` / `F` | labels / constellation lines / speed effects |
| `U` | hide or show the interface |
| `Esc` | close the panel, leave a star system |

📱 On a phone: joystick, up/down buttons, swipe to look, pinch to zoom, tap to select.

</details>

<details open>
<summary><b>Solar System Explorer</b> (<code>/solar</code>)</summary>

| Key | Action |
|---|---|
| Mouse drag | orbit around the body |
| Mouse wheel | altitude |
| Arrows | move over the surface |
| `W` `A` `S` `D` | free flight |
| `P` | pause time |
| `[` / `]` | slower / faster |
| `O` / `L` | orbits / labels |
| `U` | hide or show the interface |
| `Esc` | close the panel |

</details>

---

## 🔬 Data & scientific accuracy

| Data | Source | Version |
|---|---|---|
| Planet radii, masses, densities, periods | NASA NSSDC Planetary Fact Sheets | 2023–2024 |
| Moon physical data and orbits | JPL Solar System Dynamics | 2024 |
| Planet orbits | JPL "Approximate Positions of the Planets" | 1800–2050 |
| Small bodies | JPL Small-Body Database | 2024 |
| Rotation axes | IAU WGCCRE | 2015 |
| Borders, rivers, lakes, glaciers | Natural Earth | v5.1 |
| Capitals, languages, areas, neighbours | mledoze/countries | ODbL |
| Flags | lipis/flag-icons | MIT |
| Apollo landing sites | NASA NSSDC (LRO-derived) | 2017 |
| Lunar feature names | IAU Gazetteer of Planetary Nomenclature | — |

**What is real and what is not:**
- ✅ Directions to stars and galaxies are real (J2000). Distances in the Universe Explorer are compressed logarithmically; otherwise Proxima Centauri and a distant quasar could not fit in one scene.
- ✅ Planet positions, Earth's rotation, lunar phases and the night side are computed for the current date.
- ⚠️ Background stars, nebulae and the Milky Way are **illustrative**: generated along the real galactic plane.
- ⚠️ The Moon's position uses a simplified theory (about 0.3° error). Orbital phases of other moons are approximate.
- 🏷️ Every value in the cards is labelled **measured / estimate / unknown**, and every texture **real map / partial / artistic**. Texture credits: [`public/textures/CREDITS.md`](public/textures/CREDITS.md).

---

## ⚡ Graphics & performance

- **Adaptive quality**: a `low / medium / high` level is chosen from the GPU, CPU and screen. If the frame rate drops, render resolution is lowered gradually and restored when there is headroom.
- **No flicker**: stars are never smaller than 2 pixels, bright stars "breathe" instead of blinking, labels fade in and out smoothly.
- **Floating origin** and a logarithmic depth buffer keep precision from metres to billions of kilometres.
- **LOD**: Earth textures 4k → 8k, Moon 1k → 4k; country borders in 3 levels of detail.
- Large textures are decoded off the main thread, the Milky Way is baked once on the GPU, and animation stops while the tab is hidden.
- The 3D sections are code-split, so the encyclopedia opens fast.

---

## 🗂 Project structure

```
src/
├── pages/          encyclopedia pages: home, sections, object, search, favourites
├── components/     navigation, cards, search, shared UI
├── background/     animated galaxy background (Canvas 2D)
├── visuals/        procedural object illustrations
├── data/           stars, planets, moons, galaxies, lunar features, sources
├── explorer/       3D Universe Explorer
├── solar/          3D Solar System Explorer
│   └── earth/      Earth atlas: borders, layers, country cards
├── space/          shared 3D sky (Milky Way)
├── labels/         screen-space labels for 3D scenes
└── lib/            graphics quality, noise, utilities
public/
├── data/earth/     prepared Natural Earth data
├── textures/       planet, moon, Earth and lunar maps
└── flags/          country flags (SVG)
tools/
└── build_earth.py  rebuilds Earth data from Natural Earth
```

<details>
<summary><b>Adding your own object or photo</b></summary>

- Add an entry to the right file in `src/data/` (types are in `src/data/types.ts`). If the object has `ra`, `dec` and `distanceLy`, it appears in the Universe Explorer automatically.
- To show a real photo instead of the procedural illustration, set `image: 'https://…'` and `imageCredit` on the object.
- Rebuild the Earth data with `python3 tools/build_earth.py` (needs the Natural Earth shapefiles and `countries.json` from mledoze). The prepared files are already in `public/data/earth/`.

</details>

---

## 🛠 Tech stack

**React 19** · **TypeScript** · **Vite 7** · **Tailwind CSS 4** · **Framer Motion** · **Three.js** · **React Three Fiber** · **Drei** · **Zustand** · **React Router**

---

<div align="center">

Made with love for space 🌠

Data: NASA · JPL · IAU · Natural Earth. Textures: see [CREDITS](public/textures/CREDITS.md)

</div>
