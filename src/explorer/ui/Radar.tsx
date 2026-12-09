import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { nav } from '../nav'
import { useExplorer } from '../store'
import { areaName, universe, type UniverseObject } from '../universe'
import { MinusIcon, PlusIcon } from '../../components/Icons'

const RANGES = [40, 120, 420]

/**
 * Heading-up navigation radar. Shows nearby real objects projected onto the
 * camera's horizontal plane, the selected target, and the direction of motion.
 * Click a blip to travel there.
 */
export default function Radar({ size = 176 }: { size?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [rangeIdx, setRangeIdx] = useState(1)
  const [area, setArea] = useState('Solar neighbourhood')
  const blips = useRef<{ u: UniverseObject; x: number; y: number }[]>([])
  const rangeRef = useRef(RANGES[rangeIdx])
  rangeRef.current = RANGES[rangeIdx]

  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const ctx = c.getContext('2d')!
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    c.width = size * dpr
    c.height = size * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    let raf = 0
    let frame = 0
    const R = size / 2 - 6
    const cx = size / 2
    const cy = size / 2

    let next = 0
    let tick = 0
    const draw = (now: number) => {
      // ~30 fps is smooth for a mini-map and halves its cost; animation is time-based
      if (now < next) {
        raf = requestAnimationFrame(draw)
        return
      }
      next = now + 32
      frame = now / 16.667
      tick++
      const range = rangeRef.current
      const scale = R / range
      const { selectedId, activeSystem } = useExplorer.getState()
      const cos = Math.cos(nav.yaw)
      const sin = Math.sin(nav.yaw)
      // camera basis on the horizontal plane
      const fx = -sin
      const fz = -cos
      const rx = cos
      const rz = -sin

      ctx.clearRect(0, 0, size, size)
      // disc
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R)
      g.addColorStop(0, 'rgba(101,207,255,0.10)')
      g.addColorStop(1, 'rgba(16,21,43,0.65)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(cx, cy, R, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(146,119,255,0.35)'
      ctx.lineWidth = 1
      for (const k of [1, 0.66, 0.33]) {
        ctx.beginPath()
        ctx.arc(cx, cy, R * k, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.strokeStyle = 'rgba(245,243,255,0.07)'
      ctx.beginPath()
      ctx.moveTo(cx - R, cy)
      ctx.lineTo(cx + R, cy)
      ctx.moveTo(cx, cy - R)
      ctx.lineTo(cx, cy + R)
      ctx.stroke()

      // sweep
      const sweep = (frame * 0.025) % (Math.PI * 2)
      const sg = ctx.createConicGradient ? ctx.createConicGradient(sweep, cx, cy) : null
      if (sg) {
        sg.addColorStop(0, 'rgba(101,207,255,0.18)')
        sg.addColorStop(0.12, 'rgba(101,207,255,0)')
        sg.addColorStop(1, 'rgba(101,207,255,0)')
        ctx.fillStyle = sg
        ctx.beginPath()
        ctx.arc(cx, cy, R, 0, Math.PI * 2)
        ctx.fill()
      }

      const list: typeof blips.current = []
      for (const u of universe) {
        const dx = u.position[0] - nav.x
        const dy = u.position[1] - nav.y
        const dz = u.position[2] - nav.z
        const along = dx * fx + dz * fz
        const across = dx * rx + dz * rz
        let x = cx + across * scale
        let y = cy - along * scale
        const d = Math.hypot(x - cx, y - cy)
        const selected = u.id === selectedId
        if (d > R - 3) {
          if (!selected) continue
          // clamp the selected target to the rim as a direction indicator
          x = cx + ((x - cx) / d) * (R - 3)
          y = cy + ((y - cy) / d) * (R - 3)
        }
        const heightFade = Math.max(0.35, 1 - Math.abs(dy) / (range * 1.2))
        ctx.globalAlpha = heightFade
        ctx.fillStyle = u.kind === 'star' ? u.color : u.kind === 'galaxy' ? '#c9b8ff' : '#ff8fc7'
        ctx.beginPath()
        ctx.arc(x, y, selected ? 3.2 : u.kind === 'star' ? 2 : 2.6, 0, Math.PI * 2)
        ctx.fill()
        // above / below tick
        if (Math.abs(dy) > range * 0.08) {
          ctx.strokeStyle = 'rgba(245,243,255,0.35)'
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x, y + (dy > 0 ? -5 : 5))
          ctx.stroke()
        }
        if (selected) {
          ctx.globalAlpha = 1
          ctx.strokeStyle = '#65cfff'
          ctx.lineWidth = 1.4
          ctx.beginPath()
          ctx.arc(x, y, 6 + Math.sin(frame * 0.12) * 1.2, 0, Math.PI * 2)
          ctx.stroke()
          ctx.lineWidth = 1
        }
        ctx.globalAlpha = 1
        list.push({ u, x, y })
      }
      blips.current = list

      // direction of movement
      if (nav.speed > 0.5) {
        const mvAlong = nav.vx * fx + nav.vz * fz
        const mvAcross = nav.vx * rx + nav.vz * rz
        const m = Math.hypot(mvAlong, mvAcross)
        if (m > 0.1) {
          const L = Math.min(R * 0.8, 12 + nav.speed * 0.6)
          ctx.strokeStyle = 'rgba(146,119,255,0.9)'
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.moveTo(cx, cy)
          ctx.lineTo(cx + (mvAcross / m) * L, cy - (mvAlong / m) * L)
          ctx.stroke()
          ctx.lineWidth = 1
        }
      }

      // camera
      ctx.fillStyle = '#f5f3ff'
      ctx.beginPath()
      ctx.moveTo(cx, cy - 7)
      ctx.lineTo(cx + 5, cy + 5)
      ctx.lineTo(cx, cy + 2.5)
      ctx.lineTo(cx - 5, cy + 5)
      ctx.closePath()
      ctx.fill()
      // field of view wedge
      const half = ((nav.fov / 2) * Math.PI) / 180
      ctx.fillStyle = 'rgba(245,243,255,0.05)'
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.arc(cx, cy, R, -Math.PI / 2 - half, -Math.PI / 2 + half)
      ctx.closePath()
      ctx.fill()

      if (tick % 10 === 0) setArea(areaName([nav.x, nav.y, nav.z], activeSystem))
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [size])

  const onClick = (e: MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    let best: UniverseObject | undefined
    let bd = 12
    for (const b of blips.current) {
      const d = Math.hypot(b.x - x, b.y - y)
      if (d < bd) {
        bd = d
        best = b.u
      }
    }
    if (best) useExplorer.getState().flyTo(best.id)
  }

  return (
    <div className="glass pointer-events-auto flex flex-col items-center gap-2 rounded-3xl p-3">
      <div className="flex w-full items-center justify-between gap-2 px-1">
        <span className="text-[9px] uppercase tracking-[0.22em] text-muted">Radar</span>
        <span className="truncate text-[10px] text-ice" title={area}>
          {area}
        </span>
      </div>
      <canvas ref={canvas} onClick={onClick} style={{ width: size, height: size }} className="cursor-crosshair" aria-label="Navigation radar — click a blip to travel" />
      <div className="flex w-full items-center justify-between px-1">
        <button type="button" onClick={() => setRangeIdx((i) => Math.max(0, i - 1))} aria-label="Zoom radar in" className="grid h-6 w-6 place-items-center rounded-full text-muted ring-1 ring-white/10 hover:text-starlight">
          <MinusIcon size={12} />
        </button>
        <span className="text-[10px] text-muted">range {RANGES[rangeIdx]} u</span>
        <button type="button" onClick={() => setRangeIdx((i) => Math.min(RANGES.length - 1, i + 1))} aria-label="Zoom radar out" className="grid h-6 w-6 place-items-center rounded-full text-muted ring-1 ring-white/10 hover:text-starlight">
          <PlusIcon size={12} />
        </button>
      </div>
    </div>
  )
}
