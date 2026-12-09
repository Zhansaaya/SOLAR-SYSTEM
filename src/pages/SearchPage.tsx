import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { categoryMeta, searchObjects, type Category } from '../data'
import ObjectTile from '../components/ObjectTile'
import Reveal from '../components/Reveal'
import { SearchIcon } from '../components/Icons'

const CATS: (Category | 'all')[] = ['all', 'star', 'planet', 'galaxy', 'constellation', 'cosmic']

export default function SearchPage() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const cat = (params.get('cat') as Category | 'all' | null) ?? 'all'
  const results = useMemo(() => (q.trim() ? searchObjects(q, cat, 100) : []), [q, cat])
  const counts = useMemo(() => {
    const all = q.trim() ? searchObjects(q, 'all', 200) : []
    const c: Record<string, number> = { all: all.length }
    for (const h of all) c[h.object.category] = (c[h.object.category] ?? 0) + 1
    return c
  }, [q])

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v)
    else next.delete(k)
    setParams(next, { replace: true })
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-10 pt-32 sm:px-8 lg:pt-40">
      <Reveal>
        <p className="eyebrow mb-4">Search</p>
        <label className="glass flex h-16 items-center gap-3 rounded-full px-6">
          <SearchIcon size={22} className="text-ice" />
          <input
            autoFocus
            value={q}
            onChange={(e) => set('q', e.target.value)}
            placeholder="Search in English or Russian — e.g. “black hole”, “Вега”"
            className="w-full bg-transparent font-display text-xl text-starlight placeholder:text-muted/60 focus:outline-none"
            aria-label="Search"
          />
        </label>
        <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto" role="group" aria-label="Category filter">
          {CATS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => set('cat', c === 'all' ? '' : c)}
              aria-pressed={cat === c}
              className={`h-9 shrink-0 rounded-full px-4 text-[13px] transition ${cat === c ? 'bg-nebula/25 text-starlight ring-1 ring-nebula/70' : 'text-muted ring-1 ring-white/10 hover:text-starlight'}`}
            >
              {c === 'all' ? 'Everything' : categoryMeta[c].plural}
              {q.trim() && <span className="ml-1.5 text-muted/70">{counts[c] ?? 0}</span>}
            </button>
          ))}
        </div>
      </Reveal>
      {q.trim() && results.length === 0 && <p className="py-24 text-center text-muted">No objects match “{q}”.</p>}
      {!q.trim() && <p className="py-24 text-center text-muted">Start typing to search {Object.keys(categoryMeta).length} categories of objects.</p>}
      <div className="mt-10 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {results.map(({ object }) => (
          <ObjectTile key={object.id} object={object} showCategory />
        ))}
      </div>
    </div>
  )
}
