import type { Stat } from '../data'

/** Elegant key/value list separated by hairlines rather than boxes. */
export default function StatList({ stats, columns = 2 }: { stats: Stat[]; columns?: 1 | 2 }) {
  return (
    <dl className={`grid gap-x-10 ${columns === 2 ? 'sm:grid-cols-2' : ''}`}>
      {stats.map((s) => (
        <div key={s.label} className="flex flex-col gap-1 border-b border-white/[0.07] py-4">
          <dt className="font-display text-[11px] uppercase tracking-[0.22em] text-muted/80">{s.label}</dt>
          <dd className="text-[15px] leading-snug text-starlight">{s.value}</dd>
        </div>
      ))}
    </dl>
  )
}
