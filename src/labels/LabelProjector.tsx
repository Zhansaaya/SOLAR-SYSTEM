import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { labelElements, labelState, useLabels, type LabelSpec, type V3 } from './labels'

// Projects every registered label once per frame and decides which ones are shown.
//
// Anti-flicker rules
//  • Labels never switch on/off instantly: each has an opacity that eases toward its target
//    (~150 ms), so a label crossing a limit fades instead of blinking.
//  • Hysteresis: a label that is already visible is placed before newcomers and keeps its
//    slot unless something with higher priority needs it, so labels don't swap every frame.
//  • Distance limits fade over the last 15 % of the range instead of cutting off.
//  • DOM is only written when a value actually changes; nothing is allocated per frame.

const v = new THREE.Vector3()
const tmp: V3 = [0, 0, 0]

interface Slot {
  spec: LabelSpec
  x: number
  y: number
  d: number
  fade: number // distance-based target opacity
  incumbent: boolean
  hl: boolean
}

interface Shown {
  alpha: number
  x: number
  y: number
  writtenAlpha: string
  writtenT: string
  hl: boolean
  el: HTMLElement | null
}

/** Is the segment camera→p blocked by the sphere (c, r)? */
function blocked(p: V3, c: V3, r: number, onSurface: boolean, cam: THREE.Vector3) {
  const px = p[0] - cam.x,
    py = p[1] - cam.y,
    pz = p[2] - cam.z
  const cx = c[0] - cam.x,
    cy = c[1] - cam.y,
    cz = c[2] - cam.z
  if (onSurface) {
    // horizon test: surface normal must face the camera
    const nx = p[0] - c[0],
      ny = p[1] - c[1],
      nz = p[2] - c[2]
    return nx * -px + ny * -py + nz * -pz < 0
  }
  const pl = Math.hypot(px, py, pz)
  const dx = px / pl,
    dy = py / pl,
    dz = pz / pl
  const t = cx * dx + cy * dy + cz * dz
  if (t < 0 || t > pl) return false
  const qx = cx - dx * t,
    qy = cy - dy * t,
    qz = cz - dz * t
  return qx * qx + qy * qy + qz * qz < r * r
}

export default function LabelProjector({ maxLabels = 140 }: { maxLabels?: number }) {
  const { camera, size } = useThree()
  const shown = useRef(new Map<string, Shown>())
  // pooled per-frame buffers
  const pool = useRef<Slot[]>([])
  const cands = useRef<Slot[]>([])
  const rects = useRef<Float32Array>(new Float32Array(4 * 512))
  const targets = useRef(new Map<string, number>())

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const groups = useLabels.getState().groups
    const cam = camera.position
    const hiddenAll = labelState.hidden
    const S = shown.current
    const list = cands.current
    list.length = 0
    let used = 0

    if (!hiddenAll) {
      for (const key in groups) {
        for (const spec of groups[key]) {
          const p = spec.position(tmp)
          if (!p) continue
          const d = Math.hypot(p[0] - cam.x, p[1] - cam.y, p[2] - cam.z)
          const hl = labelState.highlighted.has(spec.id)
          let fade = 1
          if (!hl) {
            const maxD = typeof spec.maxDistance === 'function' ? spec.maxDistance() : spec.maxDistance
            if (maxD !== undefined) {
              if (d > maxD) continue
              fade = Math.min(1, (maxD - d) / (maxD * 0.15))
            }
            if (spec.minDistance !== undefined) {
              if (d < spec.minDistance) continue
              fade = Math.min(fade, (d - spec.minDistance) / (spec.minDistance * 0.15))
            }
          }
          v.set(p[0], p[1], p[2]).project(camera)
          if (v.z > 1 || v.z < -1 || v.x < -1.05 || v.x > 1.05 || v.y < -1.05 || v.y > 1.05) continue
          const occ = spec.occluder?.()
          if (occ && blocked(p, occ.c, occ.r, !!spec.onSurface, cam)) continue
          let slot = pool.current[used]
          if (!slot) slot = pool.current[used] = { spec, x: 0, y: 0, d: 0, fade: 1, incumbent: false, hl: false }
          used++
          slot.spec = spec
          slot.x = (v.x * 0.5 + 0.5) * size.width
          slot.y = (-v.y * 0.5 + 0.5) * size.height
          slot.d = d
          slot.fade = fade
          slot.hl = hl
          const prev = S.get(spec.id)
          slot.incumbent = !!prev && prev.alpha > 0.5
          list.push(slot)
        }
      }
    }

    // highlighted first, then priority, then labels that are already on screen, then nearest
    list.sort((a, b) => Number(b.hl) - Number(a.hl) || b.spec.priority - a.spec.priority || Number(b.incumbent) - Number(a.incumbent) || a.d - b.d)

    const T = targets.current
    T.clear()
    let placed = 0
    let R = rects.current
    for (const c of list) {
      if (T.size >= maxLabels) break
      const w = c.spec.text.length * 6.6 + (c.spec.sub ? c.spec.sub.length * 5 : 0) + 22
      // incumbents defend a slightly smaller box → newcomers need clear space to push in
      const shrink = c.incumbent ? 3 : 0
      const x0 = c.x - 6 + shrink
      const y0 = c.y - 9 + shrink * 0.5
      const x1 = x0 + w - shrink * 2
      const y1 = y0 + 18 - shrink
      const forced = c.spec.force || c.hl
      let hit = false
      if (!forced) {
        for (let i = 0; i < placed; i++) {
          const o = i * 4
          if (x0 < R[o + 2] && x1 > R[o] && y0 < R[o + 3] && y1 > R[o + 1]) {
            hit = true
            break
          }
        }
      }
      if (hit) continue
      if ((placed + 1) * 4 > R.length) {
        const nr = new Float32Array(R.length * 2)
        nr.set(R)
        R = rects.current = nr
      }
      const o = placed * 4
      R[o] = x0
      R[o + 1] = y0
      R[o + 2] = x1
      R[o + 3] = y1
      placed++
      T.set(c.spec.id, c.fade)
      let s = S.get(c.spec.id)
      if (!s) {
        s = { alpha: 0, x: c.x, y: c.y, writtenAlpha: '', writtenT: '', hl: false, el: null }
        S.set(c.spec.id, s)
      }
      s.x = c.x
      s.y = c.y
      if (s.hl !== c.hl) {
        s.hl = c.hl
        labelElements.get(c.spec.id)?.classList.toggle('is-highlighted', c.hl)
      }
    }

    // ease every label toward its target; write to the DOM only on change
    const k = 1 - Math.exp(-dt * 14)
    for (const [id, s] of S) {
      const target = T.get(id) ?? 0
      s.alpha += (target - s.alpha) * k
      if (target === 0 && s.alpha < 0.02) s.alpha = 0
      const el = labelElements.get(id)
      if (!el) {
        if (s.alpha === 0) S.delete(id)
        continue
      }
      if (el !== s.el) {
        // a fresh DOM node (remounted label): forget what was written to the old one
        s.el = el
        s.writtenAlpha = s.writtenT = ''
        el.classList.toggle('is-highlighted', s.hl)
      }
      const a = s.alpha.toFixed(2)
      if (a !== s.writtenAlpha) {
        el.style.opacity = a
        s.writtenAlpha = a
      }
      if (s.alpha === 0) {
        if (s.writtenT !== 'off') {
          el.style.transform = 'translate3d(-9999px,-9999px,0)'
          s.writtenT = 'off'
        }
        S.delete(id)
        continue
      }
      // half-pixel snapping: smooth motion, crisp text, no 1 px jitter
      const tx = Math.round((s.x - 3) * 2) / 2
      const ty = Math.round((s.y - 8) * 2) / 2
      const tr = `translate3d(${tx}px,${ty}px,0)`
      if (tr !== s.writtenT) {
        el.style.transform = tr
        s.writtenT = tr
      }
    }
  })
  return null
}
