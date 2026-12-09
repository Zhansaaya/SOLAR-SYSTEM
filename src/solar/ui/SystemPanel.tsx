import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { solarBodies } from '../../data/solarSystem'
import { moonsOf } from '../../data/moons'
import { useSolar } from '../store'
import { ChevronDownIcon, ChevronUpIcon } from '../../components/Icons'

const planets = solarBodies.filter((b) => b.kind === 'planet')
const dwarfs = solarBodies.filter((b) => b.kind === 'dwarf-planet')
const asteroids = solarBodies.filter((b) => b.kind === 'asteroid')
const comets = solarBodies.filter((b) => b.kind === 'comet')
const withMoons = ['earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']

function Item({ id, name, color, depth = 0, count }: { id: string; name: string; color?: string; depth?: number; count?: number }) {
  const focusId = useSolar((s) => s.focusId)
  const selection = useSolar((s) => s.selection)
  const select = useSolar((s) => s.select)
  const focus = useSolar((s) => s.focus)
  const active = focusId === id || (selection?.type === 'body' && selection.id === id)
  return (
    <button
      type="button"
      onClick={() => {
        select({ type: 'body', id })
        focus(id)
      }}
      className={`flex w-full items-center gap-2 rounded-lg py-1.5 pr-2 text-left text-[13px] transition ${active ? 'bg-ice/15 text-starlight' : 'text-starlight/80 hover:bg-white/[0.05]'}`}
      style={{ paddingLeft: 10 + depth * 14 }}
    >
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color ?? '#bdb8ae', boxShadow: `0 0 6px ${color ?? '#bdb8ae'}` }} />
      <span className="flex-1 truncate">{name}</span>
      {count !== undefined && <span className="text-[10px] text-muted">{count}</span>}
    </button>
  )
}

function Section({ title, children, open: initial = true }: { title: string; children: React.ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(initial)
  return (
    <div className="border-b border-white/[0.06] py-1.5 last:border-0">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-2 py-1 text-[10px] uppercase tracking-[0.22em] text-muted hover:text-starlight">
        {title}
        {open ? <ChevronUpIcon size={12} /> : <ChevronDownIcon size={12} />}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** SOLAR SYSTEM navigator: Sun, planets (with their moons), dwarf planets, satellites, asteroids, comets */
export default function SystemPanel() {
  const focusId = useSolar((s) => s.focusId)
  const [collapsed, setCollapsed] = useState(false)
  const expandedPlanet = withMoons.includes(focusId) ? focusId : moonsOf(focusId).length ? focusId : null
  const parentOfFocus = solarBodies.find((b) => moonsOf(b.id).some((m) => m.id === focusId))?.id ?? null
  const openPlanet = expandedPlanet ?? parentOfFocus

  return (
    <div className="glass pointer-events-auto flex max-h-[calc(100dvh-19rem)] w-60 flex-col rounded-3xl">
      <button type="button" onClick={() => setCollapsed(!collapsed)} className="flex items-center justify-between px-4 py-3 font-display text-[11px] tracking-[0.3em] text-starlight">
        SOLAR SYSTEM
        {collapsed ? <ChevronDownIcon size={14} /> : <ChevronUpIcon size={14} />}
      </button>
      {!collapsed && (
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          <Section title="Sun">
            <Item id="sun" name="Sun" color="#ffb347" />
          </Section>
          <Section title="Planets">
            {planets.map((p) => {
              const ms = moonsOf(p.id)
              return (
                <div key={p.id}>
                  <Item id={p.id} name={p.name} color={p.color} count={ms.length || undefined} />
                  {openPlanet === p.id && ms.map((m) => <Item key={m.id} id={m.id} name={m.name} depth={1} />)}
                </div>
              )
            })}
          </Section>
          <Section title="Dwarf planets">
            {dwarfs.map((d) => (
              <div key={d.id}>
                <Item id={d.id} name={d.name} color={d.color} count={moonsOf(d.id).length || undefined} />
                {openPlanet === d.id && moonsOf(d.id).map((m) => <Item key={m.id} id={m.id} name={m.name} depth={1} />)}
              </div>
            ))}
          </Section>
          <Section title="Natural satellites" open={false}>
            {withMoons.map((pid) => (
              <div key={pid} className="mb-1">
                <p className="px-2.5 pt-1 text-[10px] text-muted">{solarBodies.find((b) => b.id === pid)?.name}</p>
                {moonsOf(pid).map((m) => (
                  <Item key={m.id} id={m.id} name={m.name} depth={0.5} />
                ))}
              </div>
            ))}
          </Section>
          <Section title="Asteroids">
            {asteroids.map((a) => (
              <Item key={a.id} id={a.id} name={a.name} color={a.color} />
            ))}
          </Section>
          <Section title="Comets">
            {comets.map((c) => (
              <Item key={c.id} id={c.id} name={c.name} color="#65cfff" />
            ))}
          </Section>
        </div>
      )}
    </div>
  )
}
