import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  allObjects,
  categoryMeta,
  cosmicKindLabel,
  type AstroObject,
  type Category,
} from '../data'
import ObjectTile from '../components/ObjectTile'
import Reveal from '../components/Reveal'
import { SearchIcon } from '../components/Icons'

interface FilterDef {
  id: string
  label: string
  test: (o: AstroObject) => boolean
}

interface SortDef {
  id: string
  label: string
  cmp: (a: AstroObject, b: AstroObject) => number
}

const byName: SortDef = { id: 'name', label: 'Name A–Z', cmp: (a, b) => a.name.localeCompare(b.name) }
const byDistance: SortDef = {
  id: 'distance',
  label: 'Nearest first',
  cmp: (a, b) => (a.distanceLy ?? Number.POSITIVE_INFINITY) - (b.distanceLy ?? Number.POSITIVE_INFINITY),
}

function config(category: Category): { filters: FilterDef[]; sorts: SortDef[] } {
  switch (category) {
    case 'star':
      return {
        filters: [
          ...(['O', 'B', 'A', 'F', 'G', 'K', 'M'] as const).map((l) => ({
            id: l,
            label: `Class ${l}`,
            test: (o: AstroObject) => o.category === 'star' && o.spectralLetter === l,
          })),
          { id: 'planets', label: 'Has planets', test: (o) => o.category === 'star' && !!o.systemId },
          { id: 'giants', label: 'Giants & supergiants', test: (o) => o.category === 'star' && /giant/i.test(o.type) },
          { id: 'multiple', label: 'Multiple systems', test: (o) => o.category === 'star' && /binary|triple|quadruple|sextuple|multiple/i.test(o.type) },
        ],
        sorts: [
          byDistance,
          byName,
          {
            id: 'temp',
            label: 'Hottest first',
            cmp: (a, b) => (b.category === 'star' ? b.temperatureK ?? 0 : 0) - (a.category === 'star' ? a.temperatureK ?? 0 : 0),
          },
          {
            id: 'bright',
            label: 'Brightest in sky',
            cmp: (a, b) => (a.category === 'star' ? a.apparentMag ?? 99 : 99) - (b.category === 'star' ? b.apparentMag ?? 99 : 99),
          },
        ],
      }
    case 'planet':
      return {
        filters: [
          { id: 'terrestrial', label: 'Terrestrial', test: (o) => o.category === 'planet' && o.planetKind === 'terrestrial' },
          { id: 'gas-giant', label: 'Gas giants', test: (o) => o.category === 'planet' && o.planetKind === 'gas-giant' },
          { id: 'ice-giant', label: 'Ice giants', test: (o) => o.category === 'planet' && o.planetKind === 'ice-giant' },
          { id: 'moons', label: 'With moons', test: (o) => o.category === 'planet' && o.moons > 0 },
        ],
        sorts: [
          { id: 'order', label: 'From the Sun', cmp: (a, b) => (a.category === 'planet' && b.category === 'planet' ? a.order - b.order : 0) },
          { id: 'size', label: 'Largest first', cmp: (a, b) => (a.category === 'planet' && b.category === 'planet' ? b.diameterKm - a.diameterKm : 0) },
          { id: 'moons', label: 'Most moons', cmp: (a, b) => (a.category === 'planet' && b.category === 'planet' ? b.moons - a.moons : 0) },
          byName,
        ],
      }
    case 'moon': {
      const parents = ['earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']
      const names: Record<string, string> = { earth: 'Earth', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune', pluto: 'Pluto' }
      return {
        filters: [
          ...parents.map((p) => ({ id: p, label: names[p], test: (o: AstroObject) => o.category === 'moon' && o.parent === p })),
          { id: 'retro', label: 'Retrograde', test: (o) => o.category === 'moon' && o.retrograde },
          { id: 'atmo', label: 'Has atmosphere', test: (o) => o.category === 'moon' && !!o.atmosphere },
        ],
        sorts: [
          { id: 'size', label: 'Largest first', cmp: (a, b) => (a.category === 'moon' && b.category === 'moon' ? b.radiusKm - a.radiusKm : 0) },
          { id: 'planet', label: 'By planet & distance', cmp: (a, b) => (a.category === 'moon' && b.category === 'moon' ? parents.indexOf(a.parent) - parents.indexOf(b.parent) || a.semiMajorAxisKm - b.semiMajorAxisKm : 0) },
          byName,
        ],
      }
    }
    case 'galaxy':
      return {
        filters: [
          { id: 'spiral', label: 'Spiral', test: (o) => o.category === 'galaxy' && (o.galaxyKind === 'spiral' || o.galaxyKind === 'barred-spiral') },
          { id: 'elliptical', label: 'Elliptical & lenticular', test: (o) => o.category === 'galaxy' && (o.galaxyKind === 'elliptical' || o.galaxyKind === 'lenticular') },
          { id: 'irregular', label: 'Irregular', test: (o) => o.category === 'galaxy' && o.galaxyKind === 'irregular' },
          { id: 'local', label: 'Local Group', test: (o) => o.category === 'galaxy' && (o.distanceLy ?? 0) < 3_500_000 },
        ],
        sorts: [byDistance, byName],
      }
    case 'constellation':
      return {
        filters: [
          { id: 'northern', label: 'Northern', test: (o) => o.category === 'constellation' && o.hemisphere === 'northern' },
          { id: 'southern', label: 'Southern', test: (o) => o.category === 'constellation' && o.hemisphere === 'southern' },
          { id: 'equatorial', label: 'Equatorial', test: (o) => o.category === 'constellation' && o.hemisphere === 'equatorial' },
          { id: 'zodiac', label: 'Zodiac', test: (o) => ['taurus', 'gemini', 'leo', 'scorpius'].includes(o.id) },
        ],
        sorts: [
          byName,
          { id: 'area', label: 'Largest area', cmp: (a, b) => (a.category === 'constellation' && b.category === 'constellation' ? b.areaSqDeg - a.areaSqDeg : 0) },
        ],
      }
    case 'cosmic': {
      const kinds = Array.from(new Set(allObjects.filter((o) => o.category === 'cosmic').map((o) => (o.category === 'cosmic' ? o.cosmicKind : ''))))
      return {
        filters: kinds.map((k) => ({ id: k, label: cosmicKindLabel[k] ?? k, test: (o: AstroObject) => o.category === 'cosmic' && o.cosmicKind === k })),
        sorts: [byName, byDistance],
      }
    }
  }
}

export default function CategoryPage({ category }: { category: Category }) {
  const meta = categoryMeta[category]
  const { filters, sorts } = useMemo(() => config(category), [category])
  const [params, setParams] = useSearchParams()
  const active = params.getAll('f')
  const sortId = params.get('sort') ?? sorts[0].id
  const q = params.get('q') ?? ''

  const pool = useMemo(() => allObjects.filter((o) => o.category === category), [category])

  const list = useMemo(() => {
    const ql = q.trim().toLowerCase()
    const activeDefs = filters.filter((f) => active.includes(f.id))
    const sort = sorts.find((s) => s.id === sortId) ?? sorts[0]
    return pool
      .filter((o) => activeDefs.length === 0 || activeDefs.some((f) => f.test(o)))
      .filter((o) => !ql || o.name.toLowerCase().includes(ql) || o.ru.toLowerCase().includes(ql) || o.type.toLowerCase().includes(ql) || (o.constellation ?? '').toLowerCase().includes(ql))
      .sort(sort.cmp)
  }, [pool, filters, sorts, active.join(','), sortId, q]) // eslint-disable-line react-hooks/exhaustive-deps

  const update = (fn: (p: URLSearchParams) => void) => {
    const next = new URLSearchParams(params)
    fn(next)
    setParams(next, { replace: true })
  }
  const toggleFilter = (id: string) =>
    update((p) => {
      const cur = p.getAll('f')
      p.delete('f')
      const nextVals = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]
      nextVals.forEach((v) => p.append('f', v))
    })

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-10 pt-32 sm:px-8 lg:pt-40">
      <Reveal>
        <p className="eyebrow mb-4">Encyclopedia · {pool.length} entries</p>
        <h1 className="font-display text-5xl font-light tracking-tight text-starlight sm:text-7xl">
          {meta.plural}
          <span className="ml-4 font-serif text-3xl italic text-muted/80 sm:text-5xl">{meta.ru}</span>
        </h1>
        <p className="mt-5 max-w-xl text-muted">{meta.blurb}</p>
      </Reveal>

      <div className="sticky top-[76px] z-20 -mx-2 mt-10 rounded-2xl px-2 py-3 lg:top-[88px]">
        <div className="glass flex flex-col gap-3 rounded-2xl p-3 lg:flex-row lg:items-center">
          <label className="flex h-10 items-center gap-2 rounded-full bg-white/[0.04] px-3.5 ring-1 ring-white/10 focus-within:ring-nebula/50 lg:w-64">
            <SearchIcon size={16} className="text-muted" />
            <input
              value={q}
              onChange={(e) => update((p) => (e.target.value ? p.set('q', e.target.value) : p.delete('q')))}
              placeholder={`Filter ${meta.plural.toLowerCase()}…`}
              aria-label={`Filter ${meta.plural}`}
              className="w-full bg-transparent text-sm text-starlight placeholder:text-muted/70 focus:outline-none"
            />
          </label>
          <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto" role="group" aria-label="Filters">
            {filters.map((f) => {
              const on = active.includes(f.id)
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => toggleFilter(f.id)}
                  aria-pressed={on}
                  className={`h-9 shrink-0 rounded-full px-4 text-[13px] transition ${
                    on ? 'bg-nebula/25 text-starlight ring-1 ring-nebula/70 shadow-[0_0_20px_-6px_rgba(146,119,255,.9)]' : 'text-muted ring-1 ring-white/10 hover:text-starlight'
                  }`}
                >
                  {f.label}
                </button>
              )
            })}
            {active.length > 0 && (
              <button type="button" onClick={() => update((p) => p.delete('f'))} className="h-9 shrink-0 px-2 text-[13px] text-ice">
                Clear
              </button>
            )}
          </div>
          <select
            value={sortId}
            onChange={(e) => update((p) => p.set('sort', e.target.value))}
            aria-label="Sort"
            className="h-10 rounded-full bg-white/[0.04] px-4 text-sm text-starlight ring-1 ring-white/10 focus:outline-none [&>option]:bg-deep"
          >
            {sorts.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <motion.div layout className="mt-8 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {list.map((o) => (
            <motion.div
              key={o.id}
              layout
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.35 }}
            >
              <ObjectTile object={o} />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
      {list.length === 0 && (
        <p className="py-24 text-center text-muted">
          No {meta.plural.toLowerCase()} match these filters.{' '}
          <button type="button" className="text-ice" onClick={() => setParams({}, { replace: true })}>
            Reset
          </button>
        </p>
      )}
    </div>
  )
}
