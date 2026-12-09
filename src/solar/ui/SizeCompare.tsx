import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { solarBodies } from '../../data/solarSystem'
import { moons } from '../../data/moons'
import { useSolar } from '../store'
import { CloseIcon } from '../../components/Icons'

/** True-to-scale size comparison of the Sun, planets, dwarf planets and the largest moons */
export default function SizeCompare() {
  const open = useSolar((s) => s.compareOpen)
  const set = useSolar((s) => s.set)
  const [group, setGroup] = useState<'planets' | 'small'>('planets')
  const planets = solarBodies.filter((b) => b.kind === 'planet')
  const small = [
    ...solarBodies.filter((b) => b.kind === 'dwarf-planet' || b.id === 'mercury'),
    ...moons.filter((m) => m.radiusKm > 700).map((m) => ({ id: m.id, name: m.name, radiusKm: m.radiusKm, texture: m.visual.texture, color: '#aaa' })),
  ].sort((a, b) => b.radiusKm - a.radiusKm)
  const items = group === 'planets' ? planets : small
  const maxR = Math.max(...items.map((i) => i.radiusKm))
  const W = 1100
  const H = 360
  const scale = (H * 0.42) / maxR
  let x = group === 'planets' ? 150 : 40
  const placed = items.map((it, i) => {
    const r = Math.max(1.2, it.radiusKm * scale)
    // Saturn needs room for its rings; tiny bodies need room for their names
    const half = Math.max(it.id === 'saturn' ? r * 2.3 : r, 34)
    const cx = x + half
    x += half * 2 + 10
    return { it, r, cx, row: r < 20 ? i % 2 : 0 }
  })
  const totalW = x + 20
  const sunR = 695700 * scale
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="pointer-events-auto absolute inset-0 z-50 grid place-items-center bg-void/70 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => set({ compareOpen: false })}>
          <motion.div initial={{ scale: 0.96, y: 10 }} animate={{ scale: 1, y: 0 }} className="glass-strong relative w-full max-w-6xl rounded-3xl p-5" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => set({ compareOpen: false })} className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-void/60" aria-label="Close">
              <CloseIcon size={16} />
            </button>
            <p className="eyebrow">True-scale comparison · real mean/equatorial radii</p>
            <div className="mt-3 flex gap-2">
              {(['planets', 'small'] as const).map((g) => (
                <button key={g} type="button" onClick={() => setGroup(g)} className={`rounded-full px-3 py-1.5 text-xs ${group === g ? 'bg-ice/20 text-starlight ring-1 ring-ice/60' : 'text-muted ring-1 ring-white/10'}`}>
                  {g === 'planets' ? 'Sun & planets' : 'Dwarf planets & large moons'}
                </button>
              ))}
            </div>
            <div className="mt-4 overflow-x-auto">
              <svg viewBox={`0 0 ${Math.max(W, totalW)} ${H}`} className="h-[46vh] min-h-[260px] w-full min-w-[720px]">
                <defs>
                  {placed.map(({ it }) =>
                    it.texture ? (
                      <pattern key={it.id} id={`tex-${it.id}`} patternContentUnits="objectBoundingBox" width="1" height="1">
                        <image href={it.texture} x="-0.5" y="0" width="2" height="1" preserveAspectRatio="none" />
                      </pattern>
                    ) : null,
                  )}
                  <radialGradient id="shade" cx="35%" cy="35%" r="75%">
                    <stop offset="0" stopColor="#fff" stopOpacity="0.1" />
                    <stop offset="0.7" stopColor="#000" stopOpacity="0.15" />
                    <stop offset="1" stopColor="#000" stopOpacity="0.65" />
                  </radialGradient>
                </defs>
                {group === 'planets' && (
                  <g>
                    <circle cx={120 - sunR} cy={H / 2} r={sunR} fill="#ffb347" opacity="0.95" />
                    <text x={18} y={30} fill="#fff4dc" fontSize="14" fontFamily="Space Grotesk">
                      Sun · 695,700 km (edge only)
                    </text>
                  </g>
                )}
                {placed.map(({ it, r, cx, row }) => (
                  <g key={it.id}>
                    <circle cx={cx} cy={H / 2} r={r} fill={it.texture ? `url(#tex-${it.id})` : it.color} />
                    <circle cx={cx} cy={H / 2} r={r} fill="url(#shade)" />
                    {it.id === 'saturn' && <ellipse cx={cx} cy={H / 2} rx={r * 2.27} ry={r * 0.42} fill="none" stroke="#e8d9b8" strokeOpacity="0.55" strokeWidth={r * 0.35} />}
                    <text x={cx} y={H / 2 + Math.max(r, 10) + 22 + row * 34} textAnchor="middle" fill="#f5f3ff" fontSize="13" fontFamily="Space Grotesk">
                      {it.name}
                    </text>
                    <text x={cx} y={H / 2 + Math.max(r, 10) + 38 + row * 34} textAnchor="middle" fill="#a9a6c9" fontSize="11">
                      {Math.round(it.radiusKm).toLocaleString('en-US')} km
                    </text>
                  </g>
                ))}
              </svg>
            </div>
            <p className="mt-2 text-xs text-muted">Distances between bodies are not to scale in this view. Saturn’s ring outline follows the main rings (to 136,775 km).</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
