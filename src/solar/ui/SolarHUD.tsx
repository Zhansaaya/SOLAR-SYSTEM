import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useSolar, TIME_RATES, type BaseMap, type EarthLayers } from '../store'
import { world } from '../world'
import { solarNav } from '../SolarControls'
import { moons } from '../../data/moons'
import Logo from '../../components/Logo'
import SolarSearch from './SolarSearch'
import { HideUiButton } from '../../components/ImmersiveToggle'
import { ExitIcon, MinusIcon, PauseIcon, PlayIcon, PlusIcon, SettingsIcon, SparkIcon, ArrowLeftIcon, OrbitIcon } from '../../components/Icons'

const moonParent = new Map(moons.map((m) => [m.id, m.parentName] as const))
const moonParentId = new Map(moons.map((m) => [m.id, m.parent] as const))

function Clock() {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    let raf = 0
    let last = ''
    let lastT = NaN
    const tick = () => {
      if (ref.current && Math.floor(world.t / 60000) !== lastT) {
        lastT = Math.floor(world.t / 60000)
        const txt = new Date(world.t).toISOString().replace('T', ' ').slice(0, 16) + ' UTC'
        if (txt !== last) ref.current.textContent = last = txt
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <span ref={ref} className="font-display text-[13px] tabular-nums text-starlight" />
}

function TimeControls() {
  const { rateIndex, paused, reverse, setRate, togglePause, toggleReverse, resetTime } = useSolar()
  return (
    <div className="glass pointer-events-auto flex items-center gap-1.5 rounded-full px-2 py-1.5">
      <button type="button" onClick={toggleReverse} title="Reverse time" aria-pressed={reverse} className={`grid h-8 w-8 place-items-center rounded-full text-xs ${reverse ? 'bg-amber-400/20 text-amber-200' : 'text-muted hover:text-starlight'}`}>
        ◀◀
      </button>
      <button type="button" onClick={togglePause} title={paused ? 'Resume (P)' : 'Pause (P)'} className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.06] text-starlight hover:bg-white/[0.12]">
        {paused ? <PlayIcon size={14} /> : <PauseIcon size={14} />}
      </button>
      <button type="button" onClick={() => setRate(rateIndex - 1)} aria-label="Slower" className="grid h-8 w-8 place-items-center rounded-full text-muted hover:text-starlight">
        <MinusIcon size={13} />
      </button>
      <div className="flex min-w-[150px] flex-col items-center leading-tight">
        <Clock />
        <span className="text-[10px] text-ice">{paused ? 'Paused' : `${reverse ? '−' : ''}${TIME_RATES[rateIndex].label}`}</span>
      </div>
      <button type="button" onClick={() => setRate(rateIndex + 1)} aria-label="Faster" className="grid h-8 w-8 place-items-center rounded-full text-muted hover:text-starlight">
        <PlusIcon size={13} />
      </button>
      <button type="button" onClick={resetTime} title="Return to the present moment" className="h-8 rounded-full px-2.5 text-[11px] text-muted hover:text-starlight">
        Now
      </button>
    </div>
  )
}

function ScaleSwitch() {
  const mode = useSolar((s) => s.mode)
  const setMode = useSolar((s) => s.setMode)
  const [info, setInfo] = useState(false)
  return (
    <div className="relative pointer-events-auto">
      <div className="glass flex items-center rounded-full p-1">
        {(['exploration', 'real'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            aria-pressed={mode === m}
            className={`rounded-full px-3 py-1.5 font-display text-[11px] font-semibold tracking-[0.14em] transition ${mode === m ? 'bg-gradient-to-r from-nebula to-ice/80 text-void' : 'text-muted hover:text-starlight'}`}
          >
            {m === 'real' ? 'REAL SCALE' : 'EXPLORATION SCALE'}
          </button>
        ))}
        <button type="button" onClick={() => setInfo(!info)} className="ml-1 grid h-7 w-7 place-items-center rounded-full text-xs text-muted hover:text-starlight" aria-label="What do the scales mean?">
          ?
        </button>
      </div>
      <AnimatePresence>
        {info && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="glass-strong absolute left-0 top-12 z-40 w-80 rounded-2xl p-4 text-[12px] leading-relaxed text-starlight/85">
            <p>
              <b className="text-ice">Now using: {mode === 'real' ? 'REAL SCALE' : 'EXPLORATION SCALE'}.</b>
            </p>
            <p className="mt-2">
              <b>REAL SCALE</b> — true radii and true distances (1 unit = 1,000 km). Planets become tiny dots between huge gaps; use labels and the Solar System panel to travel.
            </p>
            <p className="mt-2">
              <b>EXPLORATION SCALE</b> — every body keeps its true radius, so sizes stay correctly proportional, but distances are compressed: planets at 2,500 + 8,000·√(AU) thousand km in their true directions; moons farther than 2 million km are pulled in (marked as compressed).
            </p>
            <p className="mt-2 text-muted">Planet positions are computed for the simulated date (JPL approximate positions, 1800–2050). Orbital phases of most moons are illustrative; the Moon’s position is computed.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const LAYER_TOGGLES: [keyof EarthLayers, string][] = [
  ['borders', 'Country borders'],
  ['labels', 'Country names'],
  ['terrain', 'Terrain'],
  ['oceans', 'Oceans'],
  ['rivers', 'Rivers & lakes'],
  ['night', 'Night lights'],
  ['clouds', 'Clouds'],
  ['geo', 'Geography labels'],
]

function EarthLayersMenu() {
  const [open, setOpen] = useState(false)
  const layers = useSolar((s) => s.layers)
  const setLayer = useSolar((s) => s.setLayer)
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="glass flex h-10 items-center gap-2 rounded-full px-3.5 text-sm text-muted hover:text-starlight">
        <SettingsIcon size={15} /> <span className="hidden md:inline">Earth layers</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="glass-strong absolute right-0 top-12 z-40 w-64 rounded-2xl p-2">
            <p className="px-3 pb-1 pt-2 text-[10px] uppercase tracking-[0.2em] text-muted">Base map</p>
            <div className="grid grid-cols-3 gap-1 px-2 pb-2">
              {(
                [
                  ['satellite', 'Satellite'],
                  ['physical', 'Physical'],
                  ['political', 'Political'],
                ] as [BaseMap, string][]
              ).map(([b, label]) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setLayer('base', b)}
                  aria-pressed={layers.base === b}
                  className={`rounded-xl px-2 py-2 text-[11px] ${layers.base === b ? 'bg-ice/20 text-starlight ring-1 ring-ice/60' : 'text-muted ring-1 ring-white/10 hover:text-starlight'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            {LAYER_TOGGLES.map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="switch"
                aria-checked={!!layers[k]}
                onClick={() => setLayer(k, !layers[k] as never)}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm text-starlight hover:bg-white/[0.05]"
              >
                {label}
                <span className={`relative h-5 w-9 rounded-full transition ${layers[k] ? 'bg-ice/70' : 'bg-white/15'}`}>
                  <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${layers[k] ? 'left-[18px]' : 'left-0.5'}`} />
                </span>
              </button>
            ))}
            <p className="px-3 pb-2 pt-2 text-[10px] leading-relaxed text-muted">
              Borders: Natural Earth 5.2. Dashed orange lines and hatched areas mark disputed boundaries and territories.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Telemetry() {
  const ref = useRef<HTMLSpanElement>(null)
  const modeRef = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    let raf = 0
    let lastA = ''
    let lastM = ''
    let next = 0
    const tick = (now: number) => {
      // ~12 updates per second is plenty for a readout and avoids per-frame layout
      if (now >= next) {
        next = now + 80
        const a = solarNav.altitudeKm
        const txt = a > 1e9 ? `${(a / 1.495978707e8).toFixed(2)} AU` : a > 1e6 ? `${(a / 1e6).toFixed(2)} million km` : `${Math.round(a).toLocaleString('en-US')} km`
        if (ref.current && txt !== lastA) ref.current.textContent = lastA = txt
        const m = solarNav.flying ? 'Travelling…' : solarNav.mode === 'orbit' ? 'Orbit mode' : 'Free flight'
        if (modeRef.current && m !== lastM) modeRef.current.textContent = lastM = m
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <>
      <span ref={modeRef} className="text-ice" />
      <span className="text-muted"> · altitude </span>
      <span ref={ref} className="tabular-nums text-starlight" />
    </>
  )
}

export default function SolarHUD({ touch }: { touch: boolean }) {
  const focusId = useSolar((s) => s.focusId)
  const focus = useSolar((s) => s.focus)
  const set = useSolar((s) => s.set)
  const showOrbits = useSolar((s) => s.showOrbits)
  const showLabels = useSolar((s) => s.showLabels)
  const parent = moonParentId.get(focusId)
  const earthish = focusId === 'earth' || focusId === 'moon'

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <div className="pointer-events-auto absolute left-4 top-4 flex items-center gap-3 sm:left-5">
        <Link to="/" aria-label="STELLAR home">
          <Logo compact />
        </Link>
        <span className="hidden font-display text-[11px] tracking-[0.3em] text-starlight xl:inline">SOLAR SYSTEM EXPLORER</span>
        <ScaleSwitch />
      </div>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 max-md:bottom-auto max-md:top-[68px] sm:bottom-5">
        <TimeControls />
      </div>

      <div className="pointer-events-auto absolute right-4 top-4 flex items-center gap-2 sm:right-5">
        <div className="hidden w-60 md:block">
          <SolarSearch />
        </div>
        {earthish && <EarthLayersMenu />}
        <button type="button" onClick={() => set({ compareOpen: true })} className="glass flex h-10 items-center gap-2 rounded-full px-3.5 text-sm text-muted hover:text-starlight" title="Compare planet sizes">
          <SparkIcon size={15} /> <span className="hidden xl:inline">Compare sizes</span>
        </button>
        <HideUiButton onHide={() => set({ uiHidden: true })} />
        <Link to="/explorer" className="glass hidden h-10 items-center gap-2 rounded-full px-3.5 text-sm text-muted hover:text-starlight lg:flex" title="Open the star map">
          <OrbitIcon size={15} /> Stars
        </Link>
        <Link to="/" className="glass flex h-10 items-center gap-2 rounded-full px-3.5 text-sm text-muted hover:text-starlight" aria-label="Exit">
          <ExitIcon size={15} />
        </Link>
      </div>

      {touch && (
        <div className="pointer-events-auto absolute left-4 right-4 top-[118px] md:hidden">
          <SolarSearch />
        </div>
      )}

      <div className="pointer-events-auto absolute bottom-4 left-4 flex flex-col items-start gap-2 sm:bottom-5 sm:left-5">
        {parent && (
          <button type="button" onClick={() => focus(parent)} className="flex h-10 items-center gap-2 rounded-full bg-gradient-to-r from-nebula to-ice/80 px-4 font-display text-[12px] font-semibold tracking-[0.14em] text-void">
            <ArrowLeftIcon size={14} /> RETURN TO {moonParent.get(focusId)?.toUpperCase()}
          </button>
        )}
        <div className="glass rounded-2xl px-4 py-3 text-[11px]">
          <p>
            <Telemetry />
          </p>
          <p className="mt-1.5 text-muted">
            {touch ? 'Drag to rotate · pinch to zoom · tap names' : 'Drag rotate · wheel zoom · ←↑→↓ move over surface · WASD free flight · U hide UI · P pause'}
          </p>
          <div className="mt-2 flex gap-3">
            <button type="button" onClick={() => set({ showOrbits: !showOrbits })} className={showOrbits ? 'text-ice' : 'text-muted'}>
              Orbits {showOrbits ? 'on' : 'off'}
            </button>
            <button type="button" onClick={() => set({ showLabels: !showLabels })} className={showLabels ? 'text-ice' : 'text-muted'}>
              Names {showLabels ? 'on' : 'off'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
