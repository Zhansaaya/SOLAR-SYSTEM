import { useEffect, useRef } from 'react'
import type { AstroObject } from '../data'
import { drawObjectArt, animatedKinds, drawPlanetRings, presetRings, type ArtSpec } from './drawObject'
import { drawTexturedSphere, loadTexData, type TexData } from './texturedSphere'
import { prefersReducedMotion } from '../lib/hooks'

export function artSpecFor(o: AstroObject): ArtSpec {
  return { id: o.id, visual: o.visual, temperatureK: o.category === 'star' ? o.temperatureK : undefined }
}

interface Props {
  object?: AstroObject
  spec?: ArtSpec
  className?: string
  /** allow continuous animation (planet rotation etc.) */
  animate?: boolean
  label?: string
}

/**
 * One shared animation loop for every animated portrait on the page: a single
 * requestAnimationFrame drives all visible canvases, each throttled to its own
 * frame interval (procedural art ~30 fps, textured spheres ~20 fps). The loop
 * stops completely when nothing visible is animating.
 */
const ticker = (() => {
  type Job = { fn: (now: number) => void; every: number; next: number }
  const jobs = new Set<Job>()
  let raf = 0
  const loop = (now: number) => {
    raf = 0
    for (const j of jobs) {
      if (now >= j.next) {
        // keep a steady cadence without bursts after a stall
        j.next = Math.max(j.next + j.every, now + j.every * 0.5)
        j.fn(now)
      }
    }
    if (jobs.size) raf = requestAnimationFrame(loop)
  }
  return {
    add(fn: (now: number) => void, every: number) {
      const job: Job = { fn, every, next: 0 }
      jobs.add(job)
      if (!raf) raf = requestAnimationFrame(loop)
      return () => {
        jobs.delete(job)
        if (!jobs.size && raf) {
          cancelAnimationFrame(raf)
          raf = 0
        }
      }
    },
  }
})()

/**
 * Renders the procedural astronomical portrait of an object.
 * If the data provides a real `image` URL, it is shown on top of the art.
 */
export default function ObjectVisual({ object, spec, className = '', animate = true, label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const art = spec ?? (object ? artSpecFor(object) : undefined)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !art) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let w = 0
    let h = 0
    let visible = false
    let t = Math.random() * 10
    let last = performance.now()
    const textured = !!art.visual.texture
    let tex: TexData | null = null
    const shouldAnimate = animate && (animatedKinds.has(art.visual.kind) || textured) && !prefersReducedMotion()
    const rings = textured ? presetRings(art.visual.preset, art.visual.rings) : undefined
    const atmo: Record<string, string> = { earth: 'rgba(110,180,255,0.55)', venus: 'rgba(255,220,160,0.4)', uranus: 'rgba(170,240,245,0.35)', neptune: 'rgba(120,160,255,0.4)', mars: 'rgba(255,170,130,0.2)' }

    const paint = () => {
      if (!w || !h) return
      if (!textured || !tex) {
        drawObjectArt(ctx, w, h, art, t)
        return
      }
      // backdrop stars only, then the real map on a lit sphere
      drawObjectArt(ctx, w, h, { id: art.id, visual: { kind: 'constellation' } }, t)
      const cx = w / 2
      const cy = h / 2
      const r = Math.min(w, h) * (rings ? 0.21 : 0.36)
      if (rings) drawPlanetRings(ctx, cx, cy, r, rings, 'back')
      drawTexturedSphere(ctx, tex, cx, cy, r, t * 0.12, { tilt: rings ? -rings.tilt : 0, atmosphere: atmo[art.visual.preset ?? ''], resolution: Math.round(r * 2 * Math.min(window.devicePixelRatio || 1, 1.5)) })
      if (rings) drawPlanetRings(ctx, cx, cy, r, rings, 'front')
    }

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      if (!w || !h) return
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      paint()
    }
    size()
    let alive = true
    if (textured) {
      loadTexData(art.visual.texture!)
        .then((d) => {
          if (!alive) return
          tex = d
          paint()
        })
        .catch(() => undefined)
    }

    const ro = new ResizeObserver(size)
    ro.observe(canvas)

    let io: IntersectionObserver | undefined
    let unregister: (() => void) | undefined
    if (shouldAnimate) {
      io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting
        if (visible && !unregister) {
          last = performance.now()
          unregister = ticker.add((now) => {
            const dt = Math.min(0.1, (now - last) / 1000)
            last = now
            if (!w || !h) return
            t += dt
            paint()
          }, textured ? 50 : 33)
        } else if (!visible && unregister) {
          unregister()
          unregister = undefined
        }
      })
      io.observe(canvas)
    }
    return () => {
      alive = false
      unregister?.()
      ro.disconnect()
      io?.disconnect()
    }
  }, [art?.id, art?.visual.kind, art?.visual.texture, animate]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`${/\b(absolute|fixed)\b/.test(className) ? '' : 'relative'} ${className}`} role="img" aria-label={label ?? (object ? `Illustration of ${object.name}` : 'Astronomical illustration')}>
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
      {object?.image && (
        <img src={object.image} alt={object.name} loading="lazy" className="absolute inset-0 h-full w-full rounded-[inherit] object-cover" />
      )}
    </div>
  )
}
