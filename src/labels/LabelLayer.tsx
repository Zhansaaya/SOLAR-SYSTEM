import { memo, useMemo } from 'react'
import { labelElements, useLabels, type LabelSpec } from './labels'

const KIND_CLASS: Record<string, string> = {
  star: 'text-[11px] text-starlight/85',
  object: 'text-[11px] text-starlight/80',
  planet: 'text-[12px] font-medium text-starlight',
  dwarf: 'text-[11px] text-starlight/75',
  moon: 'text-[10px] text-starlight/70',
  small: 'text-[10px] text-starlight/60',
  country: 'text-[11px] font-medium uppercase tracking-[0.12em] text-white/90 [text-shadow:0_1px_3px_rgba(0,0,0,.9)]',
  capital: 'text-[10px] text-white/85 [text-shadow:0_1px_2px_rgba(0,0,0,.9)]',
  geo: 'text-[10px] italic text-amber-100/90 [text-shadow:0_1px_2px_rgba(0,0,0,.9)]',
  peak: 'text-[10px] text-orange-100/90 [text-shadow:0_1px_2px_rgba(0,0,0,.9)]',
  sea: 'text-[11px] italic tracking-[0.18em] text-sky-200/80 [text-shadow:0_1px_2px_rgba(0,0,0,.8)]',
  lake: 'text-[10px] italic text-sky-200/85 [text-shadow:0_1px_2px_rgba(0,0,0,.9)]',
  lunar: 'text-[10px] text-starlight/85 [text-shadow:0_1px_2px_rgba(0,0,0,.9)]',
  landing: 'text-[10px] font-medium text-amber-200 [text-shadow:0_1px_2px_rgba(0,0,0,.9)]',
}

const DOT_CLASS: Record<string, string> = {
  planet: 'bg-ice shadow-[0_0_8px_rgba(101,207,255,.9)]',
  dwarf: 'bg-starlight/70',
  moon: 'bg-starlight/60',
  small: 'bg-starlight/40',
  capital: 'bg-white ring-1 ring-black/40',
  peak: 'bg-orange-300',
  landing: 'bg-amber-300 shadow-[0_0_6px_rgba(252,211,77,.9)]',
  lunar: 'bg-starlight/70',
}

const Label = memo(function Label({ spec }: { spec: LabelSpec }) {
  const dot = DOT_CLASS[spec.kind]
  const clickable = !!spec.onClick
  return (
    <div
      ref={(el) => {
        if (el) labelElements.set(spec.id, el)
        else labelElements.delete(spec.id)
      }}
      data-label={spec.id}
      title={spec.title}
      onClick={
        clickable
          ? (e) => {
              e.stopPropagation()
              spec.onClick?.()
            }
          : undefined
      }
      className={`stellar-label absolute left-0 top-0 flex items-center gap-1.5 whitespace-nowrap will-change-transform ${clickable ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'}`}
      style={{ opacity: 0, transform: 'translate3d(-9999px,-9999px,0)' }}
    >
      {dot && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />}
      <span className={`label-text rounded-full px-1.5 py-0.5 font-display leading-none transition-colors ${KIND_CLASS[spec.kind] ?? KIND_CLASS.object}`}>
        {spec.text}
        {spec.sub && <span className="ml-1 text-[9px] text-muted/90">{spec.sub}</span>}
      </span>
    </div>
  )
})

/** DOM container for every registered label. Place it over the canvas. */
export default function LabelLayer({ hidden = false }: { hidden?: boolean }) {
  const groups = useLabels((s) => s.groups)
  const all = useMemo(() => Object.values(groups).flat(), [groups])
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" style={{ visibility: hidden ? 'hidden' : 'visible' }} aria-hidden={hidden}>
      {all.map((s) => (
        <Label key={s.id} spec={s} />
      ))}
    </div>
  )
}
