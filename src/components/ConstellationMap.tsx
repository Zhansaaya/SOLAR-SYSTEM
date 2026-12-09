import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import type { ConstellationObject } from '../data'
import { objectPath } from '../data'

const D = Math.PI / 180

/** Gnomonic (tangent-plane) projection around the pattern's centre — keeps shapes true even near the poles. */
export function projectPattern(c: ConstellationObject, width: number, height: number, pad: number) {
  const vecs = c.pattern.stars.map((s) => [Math.cos(s.dec * D) * Math.cos(s.ra * D), Math.cos(s.dec * D) * Math.sin(s.ra * D), Math.sin(s.dec * D)])
  const m = vecs.reduce((a, v) => [a[0] + v[0], a[1] + v[1], a[2] + v[2]], [0, 0, 0])
  const len = Math.hypot(m[0], m[1], m[2])
  const a0 = Math.atan2(m[1] / len, m[0] / len)
  const d0 = Math.asin(m[2] / len)
  const raw = c.pattern.stars.map((s) => {
    const a = s.ra * D
    const d = s.dec * D
    const cosc = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(a - a0)
    const x = (Math.cos(d) * Math.sin(a - a0)) / cosc
    const y = (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(a - a0)) / cosc
    // east is to the left when looking up at the sky
    return { x: -x, y: -y }
  })
  const xs = raw.map((p) => p.x)
  const ys = raw.map((p) => p.y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const scale = Math.min((width - pad * 2) / (maxX - minX || 1), (height - pad * 2) / (maxY - minY || 1))
  const ox = (width - (maxX - minX) * scale) / 2
  const oy = (height - (maxY - minY) * scale) / 2
  return raw.map((p) => ({ x: ox + (p.x - minX) * scale, y: oy + (p.y - minY) * scale }))
}

export default function ConstellationMap({ constellation, compact = false, className = '' }: { constellation: ConstellationObject; compact?: boolean; className?: string }) {
  const W = 600
  const H = 420
  const pts = useMemo(() => projectPattern(constellation, W, H, compact ? 70 : 60), [constellation, compact])
  const reduced = useReducedMotion()
  const stars = constellation.pattern.stars

  return (
    <div className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full overflow-visible" role="img" aria-label={`Star pattern of ${constellation.name}`}>
        <defs>
          <radialGradient id={`cg-${constellation.id}`}>
            <stop offset="0" stopColor="#fff" />
            <stop offset=".35" stopColor="#bfe9ff" stopOpacity=".9" />
            <stop offset="1" stopColor="#65cfff" stopOpacity="0" />
          </radialGradient>
        </defs>
        {constellation.pattern.lines.map(([a, b], i) => (
          <motion.path
            key={i}
            d={`M${pts[a].x},${pts[a].y} L${pts[b].x},${pts[b].y}`}
            strokeWidth={compact ? 1.4 : 1.2}
            fill="none"
            style={{ stroke: 'rgba(146,119,255,.65)' }}
            initial={reduced ? false : { pathLength: 0, opacity: 0 }}
            whileInView={{ pathLength: 1, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.1, delay: 0.15 + i * 0.12, ease: 'easeInOut' }}
          />
        ))}
        {stars.map((s, i) => {
          const r = Math.max(2.2, Math.min(9, 7.5 - s.mag * 1.3))
          const node = (
            <g key={s.name}>
              <circle cx={pts[i].x} cy={pts[i].y} r={r * 3.2} fill={`url(#cg-${constellation.id})`} opacity={0.5} />
              <circle cx={pts[i].x} cy={pts[i].y} r={r * 0.55} fill="#fff" />
              {!compact && (
                <text x={pts[i].x + r + 8} y={pts[i].y + 4} fill={s.id ? '#65cfff' : 'rgba(245,243,255,.55)'} fontSize="13" fontFamily="Space Grotesk, sans-serif">
                  {s.name}
                </text>
              )}
            </g>
          )
          return s.id && !compact ? (
            <Link key={s.name} to={objectPath(s.id)} aria-label={`Open ${s.name}`}>
              {node}
            </Link>
          ) : (
            node
          )
        })}
      </svg>
    </div>
  )
}
