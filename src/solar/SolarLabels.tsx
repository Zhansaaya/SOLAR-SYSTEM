import { useEffect } from 'react'
import { useLabels, labelState, type LabelSpec, type V3 } from '../labels/labels'
import { selectables, world, radiusUnits, KM } from './world'
import { useSolar } from './store'
import { lunarFeatures } from '../data/lunarFeatures'
import { latLonToLocal } from './ephemeris'
import { moons } from '../data/moons'

const moonParent = new Map(moons.map((m) => [m.id, m.parent]))

function relPos(id: string) {
  return (out: V3): V3 | null => {
    const p = world.pos.get(id)
    if (!p) return null
    out[0] = p[0] - world.cam[0]
    out[1] = p[1] - world.cam[1]
    out[2] = p[2] - world.cam[2]
    return out
  }
}

function occluderOf(id: string | null | undefined) {
  if (!id) return undefined
  return () => {
    const p = world.pos.get(id)
    if (!p) return null
    return { c: [p[0] - world.cam[0], p[1] - world.cam[1], p[2] - world.cam[2]] as V3, r: radiusUnits(id) * 0.99 }
  }
}

/** Clickable name labels for every body; moons only around the focused system */
export function BodyLabels() {
  const focusId = useSolar((s) => s.focusId)
  const show = useSolar((s) => s.showLabels)
  const setGroup = useLabels((s) => s.setGroup)
  const clearGroup = useLabels((s) => s.clearGroup)
  const system = moonParent.get(focusId) ?? focusId

  useEffect(() => {
    if (!show) {
      clearGroup('bodies')
      return
    }
    const specs: LabelSpec[] = selectables
      .filter((s) => s.kind !== 'moon' || s.parent === system || s.id === 'moon')
      .map((s) => {
        const R = radiusUnits(s.id)
        const kind = s.kind === 'planet' || s.kind === 'star' ? 'planet' : s.kind === 'moon' ? 'moon' : s.kind === 'dwarf-planet' ? 'dwarf' : 'small'
        return {
          id: 'body:' + s.id,
          text: s.name,
          kind,
          priority: s.kind === 'star' ? 30 : s.kind === 'planet' ? 25 : s.kind === 'dwarf-planet' ? 14 : s.kind === 'moon' ? 10 + Math.log10(s.radiusKm) : 8,
          position: relPos(s.id),
          // hide a body's own label once it fills the view
          minDistance: R * 6,
          // hidden behind the focused body (e.g. a planet label behind Earth) or behind its own planet
          occluder: () => {
            const f = useSolar.getState().focusId
            const id = f !== s.id && f !== 'sun' ? f : s.parent && s.parent !== 'sun' ? s.parent : null
            return id && id !== s.id ? occluderOf(id)!() : null
          },
          maxDistance: s.kind === 'moon' && s.id !== 'moon' ? () => Math.max(radiusUnits(s.parent!) * 400, 2e4 * KM * 1000) : undefined,
          onClick: () => useSolar.getState().select({ type: 'body', id: s.id }),
          title: `${s.name} — ${s.ru}`,
        }
      })
    setGroup('bodies', specs)
  }, [system, show, setGroup, clearGroup])

  useEffect(() => () => clearGroup('bodies'), [clearGroup])
  return null
}

/** Lunar maria, craters, mountains, poles and landing sites */
export function LunarLabels() {
  const focusId = useSolar((s) => s.focusId)
  const selection = useSolar((s) => s.selection)
  const setGroup = useLabels((s) => s.setGroup)
  const clearGroup = useLabels((s) => s.clearGroup)
  const active = focusId === 'moon'

  useEffect(() => {
    if (!active) {
      clearGroup('lunar')
      return
    }
    const R = radiusUnits('moon')
    const specs: LabelSpec[] = lunarFeatures.map((f) => {
      const local = latLonToLocal(f.lat, f.lon)
      return {
        id: 'lunar:' + f.id,
        text: f.name,
        kind: f.type === 'landing' ? 'landing' : 'lunar',
        priority: f.type === 'landing' ? 12 : f.type === 'mare' ? 10 : f.type === 'region' ? 9 : 6 + Math.log10(f.sizeKm ?? 10),
        position: (out: V3) => {
          const p = world.pos.get('moon')
          const b = world.basis.get('moon')
          if (!p || !b) return null
          const k = R * 1.003
          out[0] = p[0] - world.cam[0] + (b.x[0] * local[0] + b.y[0] * local[1] + b.z[0] * local[2]) * k
          out[1] = p[1] - world.cam[1] + (b.x[1] * local[0] + b.y[1] * local[1] + b.z[1] * local[2]) * k
          out[2] = p[2] - world.cam[2] + (b.x[2] * local[0] + b.y[2] * local[1] + b.z[2] * local[2]) * k
          return out
        },
        occluder: occluderOf('moon'),
        onSurface: true,
        maxDistance: R * (f.type === 'landing' ? 3.5 : f.type === 'crater' ? 3 + (f.sizeKm ?? 50) / 120 : 6),
        onClick: () => useSolar.getState().select({ type: 'lunar', id: f.id }),
        title: `${f.name} — ${f.ru}`,
      }
    })
    setGroup('lunar', specs)
  }, [active, setGroup, clearGroup])

  useEffect(() => {
    if (selection?.type === 'lunar') labelState.highlighted.add('lunar:' + selection.id)
    return () => {
      if (selection?.type === 'lunar') labelState.highlighted.delete('lunar:' + selection.id)
    }
  }, [selection])

  useEffect(() => () => clearGroup('lunar'), [clearGroup])
  return null
}
