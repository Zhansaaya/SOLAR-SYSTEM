import { create } from 'zustand'
import { getUniverseObject, systemPlanetIndex, TOUR } from './universe'
import { prefersReducedMotion } from '../lib/hooks'

export interface FlightRequest {
  id: string | 'home'
  nonce: number
  withSystem: boolean
}

interface Settings {
  labels: boolean
  constellations: boolean
  effects: boolean
}

interface ExplorerState {
  selectedId: string | null
  hoveredId: string | null
  panelOpen: boolean
  activeSystem: string | null
  autopilot: boolean
  tourIndex: number
  speedLevel: number
  settings: Settings
  flight: FlightRequest | null
  uiHidden: boolean
  setUiHidden: (v: boolean) => void
  hover: (id: string | null) => void
  select: (id: string) => void
  closePanel: () => void
  /** EXPLORE: travel to the object and open its planetary system if it has one */
  explore: (id: string) => void
  /** travel without opening the system (radar, search, autopilot) */
  flyTo: (id: string) => void
  goHome: () => void
  exitSystem: () => void
  setAutopilot: (on: boolean) => void
  nextTourStop: () => void
  setSpeedLevel: (n: number) => void
  toggleSetting: (k: keyof Settings) => void
  flightDone: () => void
}

let nonce = 0

export const SPEED_LEVELS = [3, 8, 20, 50, 120]

export const useExplorer = create<ExplorerState>()((set, get) => ({
  selectedId: null,
  hoveredId: null,
  panelOpen: false,
  activeSystem: null,
  autopilot: false,
  tourIndex: 0,
  speedLevel: 2,
  settings: { labels: true, constellations: false, effects: !prefersReducedMotion() },
  flight: null,
  uiHidden: false,
  setUiHidden: (v) => set({ uiHidden: v }),

  hover: (id) => set({ hoveredId: id }),
  select: (id) => set({ selectedId: id, panelOpen: true }),
  closePanel: () => set({ panelOpen: false, selectedId: null }),

  explore: (id) => {
    const sp = systemPlanetIndex.get(id)
    const u = getUniverseObject(sp ? sp.system.starId : id)
    if (!u) return
    const systemId = sp ? sp.system.id : u.systemId ?? null
    set({ activeSystem: systemId, flight: { id: u.id, nonce: ++nonce, withSystem: !!systemId }, selectedId: id, panelOpen: true })
  },

  flyTo: (id) => {
    const sp = systemPlanetIndex.get(id)
    if (sp) {
      get().explore(id)
      return
    }
    if (!getUniverseObject(id)) {
      // objects without a position (e.g. the Milky Way) only open their panel
      set({ selectedId: id, panelOpen: true })
      return
    }
    const keep = get().activeSystem && getUniverseObject(id)?.systemId === get().activeSystem
    set({ flight: { id, nonce: ++nonce, withSystem: !!keep }, selectedId: id, panelOpen: true, activeSystem: keep ? get().activeSystem : null })
  },

  goHome: () => set({ flight: { id: 'home', nonce: ++nonce, withSystem: false }, activeSystem: null, autopilot: false }),

  exitSystem: () => set({ activeSystem: null }),

  setAutopilot: (on) => {
    set({ autopilot: on })
    if (on) get().nextTourStop()
  },

  nextTourStop: () => {
    const i = get().tourIndex % TOUR.length
    const id = TOUR[i]
    set({ tourIndex: i + 1 })
    const u = getUniverseObject(id)
    if (u?.systemId) get().explore(id)
    else get().flyTo(id)
  },

  setSpeedLevel: (n) => set({ speedLevel: Math.max(0, Math.min(SPEED_LEVELS.length - 1, n)) }),

  toggleSetting: (k) => set((s) => ({ settings: { ...s.settings, [k]: !s.settings[k] } })),

  flightDone: () => set({ flight: null }),
}))
