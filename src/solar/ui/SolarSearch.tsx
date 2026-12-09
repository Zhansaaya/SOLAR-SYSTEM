import { useEffect, useMemo, useRef, useState } from 'react'
import { selectables } from '../world'
import { useSolar } from '../store'
import { lunarFeatures } from '../../data/lunarFeatures'
import { countryView, loadCountryMeta, type CountryMeta } from '../earth/earthData'
import { SearchIcon } from '../../components/Icons'

type Hit =
  | { kind: 'body'; id: string; name: string; sub: string }
  | { kind: 'country'; c: CountryMeta; name: string; sub: string }
  | { kind: 'lunar'; id: string; lat: number; lon: number; name: string; sub: string }

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ё/g, 'е')

/** Search planets, moons, small bodies, every country and lunar feature (English or Russian) */
export default function SolarSearch() {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [countries, setCountries] = useState<CountryMeta[]>([])
  const wrap = useRef<HTMLDivElement>(null)
  const focus = useSolar((s) => s.focus)
  const select = useSolar((s) => s.select)

  useEffect(() => {
    loadCountryMeta().then((m) => setCountries(m.list))
  }, [])
  useEffect(() => {
    const onDoc = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', onDoc)
    return () => document.removeEventListener('pointerdown', onDoc)
  }, [])

  const hits = useMemo<Hit[]>(() => {
    const s = norm(q.trim())
    if (!s) return []
    const score = (a: string, b: string) => {
      const x = norm(a)
      const y = norm(b)
      if (x === s || y === s) return 100
      if (x.startsWith(s) || y.startsWith(s)) return 80
      if (x.includes(s) || y.includes(s)) return 50
      return 0
    }
    const out: (Hit & { score: number })[] = []
    for (const b of selectables) {
      const sc = score(b.name, b.ru)
      if (sc) out.push({ kind: 'body', id: b.id, name: b.name, sub: `${b.ru} · ${b.kind === 'moon' ? 'moon' : b.kind.replace('-', ' ')}`, score: sc + 5 })
    }
    for (const c of countries) {
      const sc = Math.max(score(c.name, c.ru), score(c.nameLong, c.capital.join(' ')) * 0.8)
      if (sc) out.push({ kind: 'country', c, name: c.name, sub: `${c.ru} · ${c.unMember ? 'country' : 'territory'}`, score: sc + (c.unMember ? 2 : 0) })
    }
    for (const f of lunarFeatures) {
      const sc = score(f.name, f.ru)
      if (sc) out.push({ kind: 'lunar', id: f.id, lat: f.lat, lon: f.lon, name: f.name, sub: `${f.ru} · Moon`, score: sc })
    }
    return out.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, 9)
  }, [q, countries])

  useEffect(() => setActive(0), [q])

  const pick = (h: Hit) => {
    setOpen(false)
    setQ('')
    if (h.kind === 'body') {
      select({ type: 'body', id: h.id })
      focus(h.id)
    } else if (h.kind === 'country') {
      select({ type: 'country', id: h.c.id })
      focus('earth', { ...countryView(h.c), select: false })
    } else {
      select({ type: 'lunar', id: h.id })
      focus('moon', { lat: h.lat, lon: h.lon, altitude: 0.35, select: false })
    }
  }

  return (
    <div ref={wrap} className="relative">
      <div className="flex h-10 items-center gap-2 rounded-full bg-white/[0.05] px-3.5 ring-1 ring-white/10 focus-within:ring-nebula/50 glass">
        <SearchIcon size={15} className="text-muted" />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'ArrowDown') setActive((a) => Math.min(a + 1, hits.length - 1))
            else if (e.key === 'ArrowUp') setActive((a) => Math.max(a - 1, 0))
            else if (e.key === 'Enter' && hits[active]) pick(hits[active])
            else if (e.key === 'Escape') setOpen(false)
          }}
          placeholder="Planet, moon, country, crater…"
          aria-label="Search the Solar System and Earth"
          className="w-full min-w-0 bg-transparent text-sm text-starlight placeholder:text-muted/70 focus:outline-none"
        />
      </div>
      {open && q.trim() && (
        <ul className="glass-strong absolute right-0 top-12 z-50 max-h-[60vh] w-[min(88vw,320px)] overflow-auto rounded-2xl p-1.5" role="listbox">
          {hits.length === 0 && <li className="px-3 py-3 text-sm text-muted">Nothing found.</li>}
          {hits.map((h, i) => (
            <li key={h.kind + h.name + i}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(h)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left ${i === active ? 'bg-white/[0.08]' : ''}`}
              >
                {h.kind === 'country' && h.c.flag ? (
                  <img src={`/flags/${h.c.flag}.svg`} alt="" className="h-3.5 w-5 rounded-sm object-cover" />
                ) : (
                  <span className={`h-2 w-2 rounded-full ${h.kind === 'lunar' ? 'bg-amber-300' : 'bg-ice'}`} />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-starlight">{h.name}</span>
                  <span className="block truncate text-xs text-muted">{h.sub}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
