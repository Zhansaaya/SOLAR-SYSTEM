import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { categoryMeta, objectPath, searchObjects, type AstroObject } from '../data'
import { SearchIcon } from './Icons'
import { starColor } from '../lib/color'

interface Props {
  variant?: 'nav' | 'large'
  placeholder?: string
  onPick?: (o: AstroObject) => void
  /** filter the pool, e.g. only objects present in the 3D explorer */
  filter?: (o: AstroObject) => boolean
  autoFocus?: boolean
  className?: string
  onDone?: () => void
}

export function dotColor(o: AstroObject): string {
  if (o.category === 'star') return starColor(o.temperatureK)
  if (o.category === 'planet') return '#e6c48f'
  if (o.category === 'galaxy') return '#b9a4ff'
  if (o.category === 'constellation') return '#65cfff'
  return '#ff8fc7'
}

export default function SearchBox({ variant = 'nav', placeholder = 'Search the universe…', onPick, filter, autoFocus, className = '', onDone }: Props) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  const results = useMemo(() => {
    if (!q.trim()) return []
    return searchObjects(q, 'all', 40)
      .map((h) => h.object)
      .filter((o) => (filter ? filter(o) : true))
      .slice(0, 8)
  }, [q, filter])

  useEffect(() => setActive(0), [q])

  useEffect(() => {
    const onDoc = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDoc)
    return () => document.removeEventListener('pointerdown', onDoc)
  }, [])

  const pick = (o: AstroObject) => {
    setOpen(false)
    setQ('')
    inputRef.current?.blur()
    if (onPick) onPick(o)
    else navigate(objectPath(o.id))
    onDone?.()
  }

  const submit = () => {
    if (results[active]) pick(results[active])
    else if (q.trim() && !onPick) {
      navigate(`/search?q=${encodeURIComponent(q.trim())}`)
      setOpen(false)
      onDone?.()
    }
  }

  const large = variant === 'large'

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <div
        className={`group flex items-center gap-2.5 rounded-full transition-all duration-300 ${
          large ? 'glass h-14 px-5' : 'h-10 bg-white/[0.04] px-3.5 ring-1 ring-white/10 focus-within:bg-white/[0.07] focus-within:ring-nebula/50'
        }`}
      >
        <SearchIcon size={large ? 20 : 16} className="shrink-0 text-muted transition-colors group-focus-within:text-ice" />
        <input
          ref={inputRef}
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((a) => Math.min(a + 1, results.length - 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((a) => Math.max(a - 1, 0))
            } else if (e.key === 'Enter') {
              e.preventDefault()
              submit()
            } else if (e.key === 'Escape') {
              setOpen(false)
              inputRef.current?.blur()
            }
            e.stopPropagation()
          }}
          placeholder={placeholder}
          role="combobox"
          aria-expanded={open && results.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label="Search astronomical objects"
          className={`w-full min-w-0 bg-transparent text-starlight placeholder:text-muted/70 focus:outline-none ${large ? 'text-base' : 'text-sm'}`}
        />
        {!large && <kbd className="hidden rounded border border-white/10 px-1.5 text-[10px] text-muted xl:block">/</kbd>}
      </div>

      <AnimatePresence>
        {open && q.trim() && (
          <motion.ul
            id={listId}
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="glass-strong absolute left-0 right-0 top-[calc(100%+8px)] z-50 max-h-[60vh] min-w-[280px] overflow-auto rounded-2xl p-1.5"
          >
            {results.length === 0 && <li className="px-3 py-3 text-sm text-muted">Nothing found for “{q}”. Try “nebula”, “Сириус” or “Mars”.</li>}
            {results.map((o, i) => (
              <li key={o.id} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(o)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${i === active ? 'bg-white/[0.08]' : ''}`}
                >
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: dotColor(o), boxShadow: `0 0 10px ${dotColor(o)}` }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-starlight">{o.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {o.ru} · {o.type}
                    </span>
                  </span>
                  <span className="shrink-0 text-[10px] uppercase tracking-widest text-muted/70">{categoryMeta[o.category].label}</span>
                </button>
              </li>
            ))}
            {results.length > 0 && !onPick && (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    navigate(`/search?q=${encodeURIComponent(q.trim())}`)
                    setOpen(false)
                    onDone?.()
                  }}
                  className="w-full rounded-xl px-3 py-2 text-left text-xs text-ice hover:bg-white/[0.05]"
                >
                  See all results with filters →
                </button>
              </li>
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
