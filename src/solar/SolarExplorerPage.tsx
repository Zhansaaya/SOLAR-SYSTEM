import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Canvas } from '@react-three/fiber'
import SolarScene from './SolarScene'
import SolarHUD from './ui/SolarHUD'
import SystemPanel from './ui/SystemPanel'
import InfoPanel from './ui/InfoPanel'
import SizeCompare from './ui/SizeCompare'
import LabelLayer from '../labels/LabelLayer'
import { labelState } from '../labels/labels'
import { ShowUiButton } from '../components/ImmersiveToggle'
import { useSolar } from './store'
import AdaptiveQuality, { canvasDpr } from '../lib/AdaptiveQuality'
import { getQuality } from '../lib/quality'
import { selectableById, world } from './world'
import { lunarFeatures } from '../data/lunarFeatures'
import { countryView, loadCountryMeta } from './earth/earthData'
import { isLowPowerDevice, useIsTouch, usePrefersReducedMotion } from '../lib/hooks'

/** Solar System Explorer: real-size Sun, planets, moons and an interactive Earth atlas. */
export default function SolarExplorerPage() {
  const [params] = useSearchParams()
  const touch = useIsTouch()
  const reduced = usePrefersReducedMotion()
  const lowPower = useMemo(() => isLowPowerDevice(), [])
  const dpr = useMemo(() => canvasDpr(), [])
  const uiHidden = useSolar((s) => s.uiHidden)
  const set = useSolar((s) => s.set)

  useEffect(() => {
    const prev = document.title
    document.title = 'Solar System Explorer — STELLAR'
    document.body.style.overflow = 'hidden'
    world.t = Date.now()
    return () => {
      document.title = prev
      document.body.style.overflow = ''
      document.body.style.cursor = ''
      labelState.hidden = false
      useSolar.setState({ selection: null, hoveredCountry: null, uiHidden: false, compareOpen: false })
    }
  }, [])

  // deep links: ?focus=jupiter | ?focus=country:FRA | ?focus=lunar:apollo-11
  useEffect(() => {
    const f = params.get('focus') ?? 'earth'
    const st = useSolar.getState()
    if (f.startsWith('country:')) {
      loadCountryMeta().then((m) => {
        const c = m.byIso3.get(f.slice(8)) ?? m.byId.get(f.slice(8))
        if (!c) return
        st.select({ type: 'country', id: c.id })
        st.focus('earth', { ...countryView(c), select: false })
      })
    } else if (f.startsWith('lunar:')) {
      const lf = lunarFeatures.find((x) => x.id === f.slice(6))
      if (lf) {
        st.select({ type: 'lunar', id: lf.id })
        st.focus('moon', { lat: lf.lat, lon: lf.lon, altitude: 0.35, select: false })
      }
    } else if (selectableById.has(f)) {
      st.focus(f)
    } else st.focus('earth')
  }, [params])

  // hiding the interface also hides names, leaving only the view
  useEffect(() => {
    labelState.hidden = uiHidden
  }, [uiHidden])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      const st = useSolar.getState()
      switch (e.code) {
        case 'KeyU':
          st.set({ uiHidden: !st.uiHidden })
          break
        case 'Escape':
          if (st.compareOpen) st.set({ compareOpen: false })
          else if (st.uiHidden) st.set({ uiHidden: false })
          else st.select(null)
          break
        case 'KeyP':
          st.togglePause()
          break
        case 'BracketRight':
          st.setRate(st.rateIndex + 1)
          break
        case 'BracketLeft':
          st.setRate(st.rateIndex - 1)
          break
        case 'KeyO':
          st.set({ showOrbits: !st.showOrbits })
          break
        case 'KeyL':
          st.set({ showLabels: !st.showLabels })
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#020309] text-starlight" style={{ touchAction: 'none' }}>
      <Canvas
        camera={{ fov: 50, near: 0.0001, far: 1e9, position: [0, 0, 0] }}
        dpr={dpr}
        gl={{ antialias: getQuality().antialias, logarithmicDepthBuffer: true, powerPreference: 'high-performance', alpha: false }}
        onPointerMissed={() => useSolar.getState().set({ hoveredCountry: null })}
      >
        <AdaptiveQuality />
        <SolarScene lowPower={lowPower} reduced={reduced} />
      </Canvas>
      <LabelLayer hidden={uiHidden} />
      {!uiHidden && (
        <>
          <SolarHUD touch={touch} />
          <div className="pointer-events-none absolute left-4 top-[132px] z-20 hidden sm:left-5 md:block">
            <SystemPanel />
          </div>
          <InfoPanel />
          <SizeCompare />
        </>
      )}
      <ShowUiButton hidden={uiHidden} onShow={() => set({ uiHidden: false })} />
    </div>
  )
}
