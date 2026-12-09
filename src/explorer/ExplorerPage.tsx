import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Canvas } from '@react-three/fiber'
import Scene from './Scene'
import HUD from './ui/HUD'
import MiniPanel from './ui/MiniPanel'
import LabelLayer from '../labels/LabelLayer'
import { labelState } from '../labels/labels'
import { ShowUiButton } from '../components/ImmersiveToggle'
import { useExplorer } from './store'
import AdaptiveQuality, { canvasDpr } from '../lib/AdaptiveQuality'
import { getQuality } from '../lib/quality'
import { explorerCanShow, getUniverseObject, systemPlanetIndex } from './universe'
import { isLowPowerDevice, useIsTouch, usePrefersReducedMotion } from '../lib/hooks'

export default function ExplorerPage() {
  const [params] = useSearchParams()
  const touch = useIsTouch()
  const reduced = usePrefersReducedMotion()
  const lowPower = useMemo(() => isLowPowerDevice(), [])
  const dpr = useMemo(() => canvasDpr(), [])
  const uiHidden = useExplorer((s) => s.uiHidden)
  const setUiHidden = useExplorer((s) => s.setUiHidden)
  useEffect(() => {
    labelState.hidden = uiHidden
    return () => {
      labelState.hidden = false
    }
  }, [uiHidden])

  // page chrome
  useEffect(() => {
    const prevTitle = document.title
    document.title = 'Universe Explorer — STELLAR'
    document.body.style.overflow = 'hidden'
    return () => {
      document.title = prevTitle
      document.body.style.overflow = ''
      document.body.style.cursor = ''
      // reset transient state so the next visit starts fresh
      useExplorer.setState({ selectedId: null, hoveredId: null, panelOpen: false, activeSystem: null, autopilot: false, flight: null, uiHidden: false })
    }
  }, [])

  // deep link: /explorer?focus=sirius
  useEffect(() => {
    const focus = params.get('focus')
    if (!focus || !explorerCanShow(focus)) return
    const t = window.setTimeout(() => {
      const st = useExplorer.getState()
      const u = getUniverseObject(focus)
      if (systemPlanetIndex.has(focus) || u?.systemId) st.explore(focus)
      else st.flyTo(focus)
    }, 700)
    return () => window.clearTimeout(t)
  }, [params])

  // global shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      const st = useExplorer.getState()
      switch (e.code) {
        case 'KeyU':
          st.setUiHidden(!st.uiHidden)
          break
        case 'Escape':
          if (st.uiHidden) st.setUiHidden(false)
          else if (st.panelOpen) st.closePanel()
          else if (st.activeSystem) st.exitSystem()
          break
        case 'KeyH':
          st.goHome()
          break
        case 'KeyP':
          st.setAutopilot(!st.autopilot)
          break
        case 'KeyL':
          st.toggleSetting('labels')
          break
        case 'KeyC':
          st.toggleSetting('constellations')
          break
        case 'KeyF':
          st.toggleSetting('effects')
          break
        case 'Equal':
        case 'NumpadAdd':
          st.setSpeedLevel(st.speedLevel + 1)
          break
        case 'Minus':
        case 'NumpadSubtract':
          st.setSpeedLevel(st.speedLevel - 1)
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#04050d] text-starlight" style={{ touchAction: 'none' }}>
      <Canvas
        camera={{ fov: 60, near: 0.05, far: 9000, position: [0, 16, 58] }}
        dpr={dpr}
        gl={{ antialias: getQuality().antialias, powerPreference: 'high-performance', alpha: false }}
        onCreated={({ gl }) => gl.setClearColor('#04050d')}
        onPointerMissed={() => useExplorer.getState().hover(null)}
      >
        <AdaptiveQuality />
        <Scene lowPower={lowPower} reduced={reduced} />
      </Canvas>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(2,3,10,.55))]" />
      <LabelLayer hidden={uiHidden} />
      {!uiHidden && <HUD touch={touch} />}
      {!uiHidden && <MiniPanel />}
      <ShowUiButton hidden={uiHidden} onShow={() => setUiHidden(false)} />
    </div>
  )
}
