// Screen-space label system shared by both 3D explorers.
//
// Labels are plain DOM elements positioned every frame by a single projector running
// inside the R3F render loop. This replaces drei <Html> (one React root per label),
// which caused React 19 unmount warnings and does not scale to hundreds of labels.

import { create } from 'zustand'

export type V3 = [number, number, number]

export interface LabelSpec {
  id: string
  text: string
  sub?: string
  /** visual variant, maps to a CSS class in LabelLayer */
  kind: string
  /** higher = placed first when labels collide */
  priority: number
  /** current position in scene coordinates (camera-relative scenes return relative coords); null hides */
  position: (out: V3) => V3 | null
  /** hide when this sphere is between the camera and the label */
  occluder?: () => { c: V3; r: number } | null
  /** the label sits on the occluder's surface: use the faster horizon test */
  onSurface?: boolean
  /** visible only when the camera is closer than this (scene units) */
  maxDistance?: number | (() => number)
  minDistance?: number
  /** ignore collisions (always shown when in view) */
  force?: boolean
  onClick?: () => void
  title?: string
}

interface LabelState {
  groups: Record<string, LabelSpec[]>
  version: number
  setGroup: (key: string, specs: LabelSpec[]) => void
  clearGroup: (key: string) => void
}

export const useLabels = create<LabelState>()((set) => ({
  groups: {},
  version: 0,
  setGroup: (key, specs) => set((s) => ({ groups: { ...s.groups, [key]: specs }, version: s.version + 1 })),
  clearGroup: (key) =>
    set((s) => {
      if (!(key in s.groups)) return s
      const g = { ...s.groups }
      delete g[key]
      return { groups: g, version: s.version + 1 }
    }),
}))

/** DOM nodes of rendered labels, filled by <LabelLayer/>, read by the projector */
export const labelElements = new Map<string, HTMLElement>()

/** per-frame highlight state (hover/selection) set by scenes */
export const labelState = {
  highlighted: new Set<string>(),
  hidden: false,
}
