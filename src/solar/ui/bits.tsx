import type { ReactNode } from 'react'
import { SOURCES, type ImageQuality, type Quality, imageQualityLabel } from '../../data/sources'

const Q_STYLE: Record<Quality, string> = {
  measured: 'bg-emerald-400/15 text-emerald-200 ring-emerald-300/30',
  derived: 'bg-sky-400/15 text-sky-200 ring-sky-300/30',
  estimate: 'bg-amber-400/15 text-amber-200 ring-amber-300/30',
  unknown: 'bg-white/10 text-muted ring-white/15',
}

export function QualityBadge({ q }: { q: Quality }) {
  const label = { measured: 'measured', derived: 'derived', estimate: 'estimate', unknown: 'unknown' }[q]
  return <span className={`ml-1.5 inline-block rounded-full px-1.5 py-px align-middle text-[9px] uppercase tracking-wider ring-1 ${Q_STYLE[q]}`}>{label}</span>
}

export function ImageBadge({ q, credit }: { q: ImageQuality; credit?: string }) {
  const color = q === 'mapped' ? 'text-emerald-200' : q === 'partial' ? 'text-sky-200' : q === 'artistic' ? 'text-amber-200' : 'text-muted'
  return (
    <p className="mt-3 text-[11px] leading-relaxed text-muted">
      <span className={`font-medium ${color}`}>Surface image: {imageQualityLabel[q]}</span>
      {credit ? ` · ${credit}` : ''}
    </p>
  )
}

export function Row({ label, children, q }: { label: string; children: ReactNode; q?: Quality }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-white/[0.06] py-2">
      <dt className="shrink-0 text-[10px] uppercase tracking-[0.16em] text-muted">{label}</dt>
      <dd className="text-right text-[13px] text-starlight">
        {children}
        {q && <QualityBadge q={q} />}
      </dd>
    </div>
  )
}

export function Sources({ ids, extra }: { ids: string[]; extra?: string }) {
  const list = ids.map((i) => SOURCES[i]).filter(Boolean)
  if (!list.length && !extra) return null
  return (
    <div className="mt-4 border-t border-white/[0.07] pt-3 text-[11px] leading-relaxed text-muted">
      <p className="mb-1 text-[9px] uppercase tracking-[0.2em] text-muted/80">Sources</p>
      {list.map((s) => (
        <p key={s.id}>
          {s.url ? (
            <a href={s.url} target="_blank" rel="noreferrer" className="text-ice/90 hover:underline">
              {s.name}
            </a>
          ) : (
            s.name
          )}
          {s.date ? ` — ${s.date}` : ''}
        </p>
      ))}
      {extra && <p className="mt-1">{extra}</p>}
    </div>
  )
}

export const fmtKm = (km: number) =>
  km >= 1e9 ? `${(km / 1e9).toFixed(2)} billion km` : km >= 1e6 ? `${(km / 1e6).toFixed(km >= 1e8 ? 0 : 1)} million km` : `${Math.round(km).toLocaleString('en-US')} km`

export const fmtAU = (km: number) => `${(km / 149_597_870.7).toFixed(km > 1.5e10 ? 1 : 3)} AU`

export function fmtPeriod(days: number) {
  if (Math.abs(days) < 2) return `${(days * 24).toFixed(1)} h`
  if (Math.abs(days) < 800) return `${days.toLocaleString('en-US', { maximumFractionDigits: 2 })} days`
  return `${(days / 365.25).toLocaleString('en-US', { maximumFractionDigits: 1 })} years`
}
