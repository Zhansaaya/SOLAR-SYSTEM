import { create } from 'zustand'
import { world, type ScaleMode } from './world'

export type BaseMap = 'satellite' | 'physical' | 'political'

export interface EarthLayers {
  base: BaseMap
  borders: boolean
  terrain: boolean
  oceans: boolean
  rivers: boolean
  night: boolean
  clouds: boolean
  labels: boolean
  geo: boolean
}

export type Selection =
  | { type: 'body'; id: string }
  | { type: 'country'; id: string }
  | { type: 'disputed'; index: number }
  | { type: 'lunar'; id: string }
  | null

export interface FlightTarget {
  /** body to frame */
  id: string
  /** optional surface point to look at (lat, lon) and altitude in body radii */
  lat?: number
  lon?: number
  altitude?: number
  nonce: number
}

/** time rates in simulated seconds per real second */
export const TIME_RATES = [
  { v: 1, label: 'Real time' },
  { v: 60, label: '1 min / s' },
  { v: 3600, label: '1 hour / s' },
  { v: 86400, label: '1 day / s' },
  { v: 86400 * 7, label: '1 week / s' },
  { v: 86400 * 30, label: '1 month / s' },
  { v: 86400 * 365.25, label: '1 year / s' },
]

interface SolarState {
  mode: ScaleMode
  rateIndex: number
  paused: boolean
  reverse: boolean
  focusId: string
  selection: Selection
  hoveredCountry: string | null
  hoveredBody: string | null
  flight: FlightTarget | null
  layers: EarthLayers
  showOrbits: boolean
  showLabels: boolean
  uiHidden: boolean
  compareOpen: boolean
  setMode: (m: ScaleMode) => void
  setRate: (i: number) => void
  togglePause: () => void
  toggleReverse: () => void
  resetTime: () => void
  focus: (id: string, opts?: { lat?: number; lon?: number; altitude?: number; select?: boolean }) => void
  select: (s: Selection) => void
  setLayer: <K extends keyof EarthLayers>(k: K, v: EarthLayers[K]) => void
  set: (p: Partial<SolarState>) => void
}

let nonce = 0

export const useSolar = create<SolarState>()((set, get) => ({
  mode: 'exploration',
  rateIndex: 2,
  paused: false,
  reverse: false,
  focusId: 'earth',
  selection: null,
  hoveredCountry: null,
  hoveredBody: null,
  flight: null,
  layers: { base: 'satellite', borders: true, terrain: true, oceans: true, rivers: false, night: true, clouds: true, labels: true, geo: false },
  showOrbits: true,
  showLabels: true,
  uiHidden: false,
  compareOpen: false,
  setMode: (m) => {
    world.mode = m
    set({ mode: m, flight: { id: get().focusId, nonce: ++nonce } })
  },
  setRate: (i) => set({ rateIndex: Math.max(0, Math.min(TIME_RATES.length - 1, i)), paused: false }),
  togglePause: () => set((s) => ({ paused: !s.paused })),
  toggleReverse: () => set((s) => ({ reverse: !s.reverse })),
  resetTime: () => {
    world.t = Date.now()
    set({ rateIndex: 0, paused: false, reverse: false })
  },
  focus: (id, opts) =>
    set((s) => ({
      focusId: id,
      flight: { id, lat: opts?.lat, lon: opts?.lon, altitude: opts?.altitude, nonce: ++nonce },
      selection: opts?.select === false ? s.selection : s.selection?.type === 'country' && id === 'earth' && opts?.lat !== undefined ? s.selection : { type: 'body', id },
    })),
  select: (sel) => set({ selection: sel }),
  setLayer: (k, v) => set((s) => ({ layers: { ...s.layers, [k]: v } })),
  set: (p) => set(p),
}))
