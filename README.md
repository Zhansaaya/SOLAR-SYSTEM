<div align="center">

# ✦ STELLAR

### Интерактивная энциклопедия Вселенной с 3D-картой звёзд и Солнечной системой в реальном масштабе

*An interactive universe encyclopedia: 3D star map, a true-scale Solar System, a 195-country Earth atlas and a detailed Moon — built with React, Three.js and real scientific data.*

<br/>

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white&labelColor=0b1020)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white&labelColor=0b1020)
![Three.js](https://img.shields.io/badge/Three.js-r179-ffffff?style=for-the-badge&logo=threedotjs&logoColor=white&labelColor=0b1020)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=for-the-badge&logo=vite&logoColor=white&labelColor=0b1020)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white&labelColor=0b1020)

<br/>

<img src="docs/screenshots/home.jpg" alt="Главная страница STELLAR" width="100%"/>

<br/>

[**Возможности**](#-возможности) ·
[**Скриншоты**](#-скриншоты) ·
[**Запуск**](#-быстрый-старт) ·
[**Управление**](#-управление) ·
[**Данные и точность**](#-данные-и-научная-точность) ·
[**Структура**](#-структура-проекта)

</div>

---

## 🌌 О проекте

**STELLAR** — веб-приложение, где можно листать энциклопедию звёзд, планет, спутников, галактик и созвездий, а потом «влететь» в каждый объект в 3D.

- 🔭 **Universe Explorer**: свободный полёт среди звёзд, туманностей и галактик. Направления на объекты реальные.
- 🪐 **Solar System Explorer**: Солнечная система в **настоящем масштабе** и на **текущую дату**, с 44 спутниками.
- 🌍 **Земля-атлас**: все **195 государств** с реальными границами, слоями карты и карточками стран.
- 🌕 **Луна**: моря, кратеры, горы и **места посадок** от Apollo 11 до Blue Ghost.

Все числа взяты из открытых источников (NASA, JPL, IAU, Natural Earth). У каждого значения есть пометка: измерено, оценка или неизвестно.

---

## ✨ Возможности

<table>
<tr>
<td width="50%" valign="top">

### 📚 Энциклопедия
- 30 звёзд, 8 планет, **44 спутника**, 10 галактик, 12 созвездий, 24 космических объекта
- Поиск на английском и русском с автодополнением (клавиша `/`)
- Фильтры и сортировка в каждом разделе
- Избранное, случайный объект, произношение названий
- Плавные переходы страниц, учитывается `prefers-reduced-motion`

</td>
<td width="50%" valign="top">

### 🔭 Universe Explorer
- Полёт на **WASD**, автопилот, радар, мини-карта
- Планетные системы звёзд с подтверждёнными экзопланетами
- Процедурный Млечный Путь вдоль настоящей галактической плоскости
- Кнопка **Hide UI** (клавиша `U`), чтобы просто любоваться видом
- Управление с телефона: джойстик, свайпы, щипок

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🪐 Solar System Explorer
- Режимы **REAL SCALE** и **EXPLORATION SCALE**
- Настоящие радиусы, сжатие, наклоны осей и положения на сегодня
- Управление временем: пауза, обратный ход, до 1 года в секунду
- Тени колец Сатурна, атмосферы, сравнение размеров
- Кнопка **RETURN TO** для возврата от спутника к планете

</td>
<td width="50%" valign="top">

### 🌍 Земля и 🌕 Луна
- Границы Natural Earth, детализация меняется с высотой (3 уровня)
- Слои: границы, политическая, физическая, спутник, рельеф, океаны, реки, ночные огни
- Карточка страны: флаг, столица, площадь, население, языки, соседи
- Спорные территории выделены отдельно и нигде не показаны как бесспорные
- Луна: 24 места посадок с кнопкой **FLY THERE**

</td>
</tr>
</table>

---

## 📸 Скриншоты

<table>
<tr>
<td width="50%"><img src="docs/screenshots/universe-explorer.jpg" alt="Universe Explorer"/><p align="center"><b>Universe Explorer</b>: туманность Ориона и Млечный Путь</p></td>
<td width="50%"><img src="docs/screenshots/earth.jpg" alt="Земля"/><p align="center"><b>Земля</b>: границы стран, облака, атмосфера</p></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/saturn.jpg" alt="Сатурн"/><p align="center"><b>Сатурн</b>: кольца, тени и орбиты спутников</p></td>
<td width="50%"><img src="docs/screenshots/moon.jpg" alt="Луна"/><p align="center"><b>Луна</b>: места посадок и подробная карточка</p></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/earth-country-card.jpg" alt="Карточка страны"/><p align="center"><b>Карточка страны</b>: Япония и ночные огни городов</p></td>
<td width="50%"><img src="docs/screenshots/object-page.jpg" alt="Страница объекта"/><p align="center"><b>Страница объекта</b>: Юпитер</p></td>
</tr>
<tr>
<td colspan="2"><img src="docs/screenshots/moons-catalog.jpg" alt="Каталог спутников"/><p align="center"><b>Каталог спутников</b>: 44 спутника с фильтрами по планетам</p></td>
</tr>
</table>

---

## 🚀 Быстрый старт

Нужен **Node.js 20.19+** (или 22+).

```bash
git clone https://github.com/Zhansaaya/SOLAR-SYSTEM.git
cd SOLAR-SYSTEM
npm install
npm run dev
```

Откройте адрес, который покажет Vite (обычно http://localhost:5173).

| Команда | Что делает |
|---|---|
| `npm run dev` | запуск для разработки |
| `npm run build` | сборка сайта в папку `dist/` |
| `npm run preview` | просмотр собранной версии |
| `npm run typecheck` | проверка типов TypeScript |

### Полезные ссылки внутри сайта

| Адрес | Что откроется |
|---|---|
| `/explorer` | 3D-карта звёзд |
| `/explorer?focus=sirius` | сразу полёт к Сириусу |
| `/solar` | Солнечная система |
| `/solar?focus=saturn` | Сатурн |
| `/solar?focus=country:FRA` | Франция на глобусе |
| `/solar?focus=lunar:apollo-11` | место посадки Apollo 11 |
| `/moons` | каталог спутников |
| `?quality=low` / `medium` / `high` | принудительно задать качество графики |

---

## 🎮 Управление

<details open>
<summary><b>Universe Explorer</b> (<code>/explorer</code>)</summary>

| Клавиша | Действие |
|---|---|
| `W` `A` `S` `D` / стрелки | полёт |
| `Space` / `Shift` (или `E` / `Q`) | вверх / вниз |
| Перетаскивание мышью | поворот камеры |
| Колесо мыши | зум |
| `+` / `−` | скорость |
| `P` | автопилот |
| `H` | вернуться в начальную точку |
| `L` / `C` / `F` | подписи / линии созвездий / эффекты скорости |
| `U` | скрыть или показать интерфейс |
| `Esc` | закрыть панель, выйти из системы |

📱 На телефоне: джойстик, кнопки вверх/вниз, свайп для поворота, щипок для зума, тап для выбора.

</details>

<details open>
<summary><b>Solar System Explorer</b> (<code>/solar</code>)</summary>

| Клавиша | Действие |
|---|---|
| Перетаскивание мышью | вращение вокруг тела |
| Колесо мыши | высота |
| Стрелки | движение над поверхностью |
| `W` `A` `S` `D` | свободный полёт |
| `P` | пауза времени |
| `[` / `]` | медленнее / быстрее |
| `O` / `L` | орбиты / подписи |
| `U` | скрыть или показать интерфейс |
| `Esc` | закрыть панель |

</details>

---

## 🔬 Данные и научная точность

| Данные | Источник | Версия |
|---|---|---|
| Радиусы, массы, плотности, периоды планет | NASA NSSDC Planetary Fact Sheets | 2023–2024 |
| Физика и орбиты спутников | JPL Solar System Dynamics | 2024 |
| Орбиты планет | JPL «Approximate Positions of the Planets» | 1800–2050 |
| Малые тела | JPL Small-Body Database | 2024 |
| Ориентация осей | IAU WGCCRE | 2015 |
| Границы, реки, озёра, ледники | Natural Earth | v5.1 |
| Столицы, языки, площади, соседи | mledoze/countries | ODbL |
| Флаги | lipis/flag-icons | MIT |
| Места посадок Apollo | NASA NSSDC (по данным LRO) | 2017 |
| Названия объектов на Луне | IAU Gazetteer of Planetary Nomenclature | — |

**Что реальное, а что нет:**
- ✅ Направления на звёзды и галактики реальные (J2000). Расстояния в Universe Explorer сжаты логарифмически, иначе Проксима Центавра и далёкий квазар не поместились бы в одну сцену.
- ✅ Положения планет, вращение Земли, фазы Луны и ночная сторона рассчитываются на текущую дату.
- ⚠️ Фоновые звёзды, туманности и Млечный Путь **иллюстративные**: сгенерированы вдоль настоящей галактической плоскости.
- ⚠️ Положение Луны рассчитано упрощённой теорией (ошибка около 0,3°). Фазы орбит других спутников условные.
- 🏷️ В карточках каждое значение помечено **measured / estimate / unknown**, а каждая текстура — **real map / partial / artistic**. Авторы текстур: [`public/textures/CREDITS.md`](public/textures/CREDITS.md).

---

## ⚡ Графика и производительность

- **Адаптивное качество**: уровень `low / medium / high` выбирается по видеокарте, процессору и экрану. Если FPS проседает, разрешение рендера плавно снижается, а при запасе мощности возвращается.
- **Без мерцания**: звёзды не бывают меньше 2 пикселей, яркие звёзды «дышат», а не мигают, подписи появляются и исчезают плавно.
- **Плавающее начало координат** и логарифмический буфер глубины: точность сохраняется на масштабах от метров до миллиардов километров.
- **LOD**: текстуры Земли 4k → 8k, Луны 1k → 4k; границы стран в 3 уровнях детализации.
- Большие текстуры декодируются вне главного потока. Млечный Путь один раз «запекается» на видеокарте. Когда вкладка скрыта, анимация останавливается.
- 3D-разделы загружаются отдельными частями (code splitting), поэтому энциклопедия открывается быстро.

---

## 🗂 Структура проекта

```
src/
├── pages/          страницы энциклопедии: главная, разделы, объект, поиск, избранное
├── components/     навигация, карточки, поиск, общие элементы интерфейса
├── background/     анимированный фон-галактика (Canvas 2D)
├── visuals/        процедурные изображения объектов
├── data/           звёзды, планеты, спутники, галактики, Луна, источники
├── explorer/       3D Universe Explorer
├── solar/          3D Solar System Explorer
│   └── earth/      Земля-атлас: границы, слои, карточки стран
├── space/          общее 3D-небо (Млечный Путь)
├── labels/         экранные подписи для 3D-сцен
└── lib/            качество графики, шум, утилиты
public/
├── data/earth/     подготовленные данные Natural Earth
├── textures/       карты планет, спутников, Земли и Луны
└── flags/          флаги стран (SVG)
tools/
└── build_earth.py  пересборка данных Земли из Natural Earth
```

<details>
<summary><b>Как добавить свой объект или фото</b></summary>

- Добавьте запись в нужный файл в `src/data/` (типы описаны в `src/data/types.ts`). Если у объекта есть `ra`, `dec` и `distanceLy`, он сам появится в Universe Explorer.
- Чтобы показать настоящую фотографию вместо процедурной иллюстрации, укажите у объекта поля `image: 'https://…'` и `imageCredit`.
- Данные Земли пересобираются командой `python3 tools/build_earth.py` (нужны shapefile Natural Earth и `countries.json` из mledoze). Готовые файлы уже лежат в `public/data/earth/`.

</details>

---

## 🛠 Технологии

**React 19** · **TypeScript** · **Vite 7** · **Tailwind CSS 4** · **Framer Motion** · **Three.js** · **React Three Fiber** · **Drei** · **Zustand** · **React Router**

---

<div align="center">

Сделано с любовью к космосу 🌠

Данные: NASA · JPL · IAU · Natural Earth. Текстуры: см. [CREDITS](public/textures/CREDITS.md)

</div>
