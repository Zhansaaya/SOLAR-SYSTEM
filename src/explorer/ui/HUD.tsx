import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { nav } from '../nav'
import { SPEED_LEVELS, useExplorer } from '../store'
import { explorerCanShow } from '../universe'
import Logo from '../../components/Logo'
import SearchBox from '../../components/SearchBox'
import Radar from './Radar'
import Joystick from './Joystick'
import { ExitIcon, HomeIcon, MinusIcon, PauseIcon, PlayIcon, PlusIcon, SettingsIcon } from '../../components/Icons'
import type { AstroObject } from '../../data'
import { HideUiButton } from '../../components/ImmersiveToggle'

function SpeedIndicator() {
  const bar = useRef<HTMLDivElement>(null)
  const num = useRef<HTMLSpanElement>(null)
  const level = useExplorer((s) => s.speedLevel)
  const setLevel = useExplorer((s) => s.setSpeedLevel)
  useEffect(() => {
    let raf = 0
    let lastW = ''
    let lastN = ''
    const tick = () => {
      // DOM is touched only when the shown value actually changes
      const max = SPEED_LEVELS[SPEED_LEVELS.length - 1]
      const w = `${Math.min(100, (nav.speed / max) * 100).toFixed(1)}%`
      const n = nav.speed < 0.05 ? '0.0' : nav.speed.toFixed(1)
      if (bar.current && w !== lastW) bar.current.style.width = lastW = w
      if (num.current && n !== lastN) num.current.textContent = lastN = n
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div className="w-[220px]">
      <div className="flex items-baseline justify-between">
        <span className="text-[9px] uppercase tracking-[0.22em] text-muted">Speed</span>
        <span className="font-display text-sm tabular-nums text-starlight">
          <span ref={num}>0.0</span> <span className="text-[10px] text-muted">u/s</span>
        </span>
      </div>
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10">
        <div ref={bar} className="h-full rounded-full bg-gradient-to-r from-nebula to-ice transition-[width] duration-100" style={{ width: 0 }} />
      </div>
      <div className="mt-2.5 flex items-center gap-2">
        <button type="button" aria-label="Slower" onClick={() => setLevel(level - 1)} className="grid h-7 w-7 place-items-center rounded-full ring-1 ring-white/15 hover:ring-ice/60">
          <MinusIcon size={12} />
        </button>
        <div className="flex flex-1 gap-1" aria-label={`Thrust level ${level + 1} of ${SPEED_LEVELS.length}`}>
          {SPEED_LEVELS.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Thrust level ${i + 1}`}
              onClick={() => setLevel(i)}
              className={`h-2 flex-1 rounded-full transition ${i <= level ? 'bg-ice shadow-[0_0_8px_rgba(101,207,255,.8)]' : 'bg-white/15'}`}
            />
          ))}
        </div>
        <button type="button" aria-label="Faster" onClick={() => setLevel(level + 1)} className="grid h-7 w-7 place-items-center rounded-full ring-1 ring-white/15 hover:ring-ice/60">
          <PlusIcon size={12} />
        </button>
      </div>
    </div>
  )
}

function Settings() {
  const [open, setOpen] = useState(false)
  const settings = useExplorer((s) => s.settings)
  const toggle = useExplorer((s) => s.toggleSetting)
  const items: [keyof typeof settings, string, string][] = [
    ['labels', 'Object labels', 'L'],
    ['constellations', 'Constellation lines', 'C'],
    ['effects', 'Speed effects', 'F'],
  ]
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Settings"
        className="glass grid h-10 w-10 place-items-center rounded-full text-muted hover:text-starlight"
      >
        <SettingsIcon size={17} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="glass-strong absolute right-0 top-12 z-40 w-64 rounded-2xl p-2"
          >
            {items.map(([k, label, key]) => (
              <button
                key={k}
                type="button"
                role="switch"
                aria-checked={settings[k]}
                onClick={() => toggle(k)}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm text-starlight hover:bg-white/[0.05]"
              >
                <span>
                  {label} <kbd className="ml-1 text-[10px] text-muted">{key}</kbd>
                </span>
                <span className={`relative h-5 w-9 rounded-full transition ${settings[k] ? 'bg-ice/70' : 'bg-white/15'}`}>
                  <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${settings[k] ? 'left-[18px]' : 'left-0.5'}`} />
                </span>
              </button>
            ))}
            <p className="px-3 pb-2 pt-3 text-[11px] leading-relaxed text-muted">
              Named objects sit at their <span className="text-ice">real sky directions</span>; distances are log-compressed. Background stars and clouds are illustrative.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const canShow = (o: AstroObject) => explorerCanShow(o.id)

export default function HUD({ touch }: { touch: boolean }) {
  const autopilot = useExplorer((s) => s.autopilot)
  const setAutopilot = useExplorer((s) => s.setAutopilot)
  const goHome = useExplorer((s) => s.goHome)
  const flyTo = useExplorer((s) => s.flyTo)
  const activeSystem = useExplorer((s) => s.activeSystem)
  const exitSystem = useExplorer((s) => s.exitSystem)
  const [hint, setHint] = useState(true)

  useEffect(() => {
    const t = window.setTimeout(() => setHint(false), 9000)
    return () => window.clearTimeout(t)
  }, [])

  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none">
      {/* top left */}
      <div className="pointer-events-auto absolute left-4 top-4 flex items-center gap-3 sm:left-5 sm:top-5">
        <Link to="/" aria-label="STELLAR home">
          <Logo compact={touch} />
        </Link>
        <span className="hidden text-[10px] uppercase tracking-[0.28em] text-muted md:inline">Universe Explorer</span>
      </div>

      {/* top right */}
      <div className="pointer-events-auto absolute right-4 top-4 flex items-center gap-2 sm:right-5 sm:top-5">
        <div className="w-40 sm:w-60">
          <SearchBox placeholder="Find & fly to…" onPick={(o) => flyTo(o.id)} filter={canShow} />
        </div>
        <Settings />
        <HideUiButton onHide={() => useExplorer.getState().setUiHidden(true)} />
        <Link to="/" className="glass flex h-10 items-center gap-2 rounded-full px-3.5 text-sm text-muted hover:text-starlight" aria-label="Exit explorer">
          <ExitIcon size={16} />
          <span className="hidden sm:inline">Exit</span>
        </Link>
      </div>

      {/* system banner */}
      <AnimatePresence>
        {activeSystem && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="pointer-events-auto absolute left-1/2 top-20 hidden -translate-x-1/2 items-center gap-3 rounded-full glass px-4 py-2 text-xs text-starlight sm:flex"
          >
            Exploring planetary system · orbits compressed, sizes exaggerated
            {activeSystem === 'solar-system' && (
              <Link to="/solar?focus=earth" className="rounded-full bg-ice/15 px-3 py-1 text-ice ring-1 ring-ice/40">
                Open true-scale Solar System →
              </Link>
            )}
            <button type="button" onClick={exitSystem} className="text-ice">
              Leave <kbd className="text-[10px] text-muted">Esc</kbd>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* first-run hint */}
      <AnimatePresence>
        {hint && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.8 }}
            className="absolute left-1/2 top-[38%] w-[min(90vw,440px)] -translate-x-1/2 rounded-2xl px-5 py-4 text-center text-sm text-starlight/90 glass"
          >
            {touch ? 'Swipe to look around · joystick to fly · pinch to zoom · tap a star' : 'Drag to look around · WASD to fly · Space / Shift up & down · wheel to zoom · click a star'}
          </motion.div>
        )}
      </AnimatePresence>

      {/* bottom left */}
      <div className="absolute bottom-4 left-4 flex flex-col gap-3 sm:bottom-5 sm:left-5">
        {touch ? (
          <Joystick />
        ) : (
          <div className="glass pointer-events-auto rounded-3xl p-4">
            <dl className="mb-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[11px] text-muted">
              {[
                ['WASD', 'move'],
                ['Space / Shift', 'up / down'],
                ['Drag · Wheel', 'rotate · zoom'],
                ['Esc · H', 'close · home'],
                ['U', 'hide interface'],
              ].map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="font-display text-starlight">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <SpeedIndicator />
          </div>
        )}
        <div className="pointer-events-auto flex gap-2">
          <button
            type="button"
            onClick={() => setAutopilot(!autopilot)}
            aria-pressed={autopilot}
            className={`glass flex h-10 items-center gap-2 rounded-full px-4 text-xs transition ${autopilot ? 'text-ice ring-1 ring-ice/60' : 'text-muted hover:text-starlight'}`}
          >
            {autopilot ? <PauseIcon size={14} /> : <PlayIcon size={14} />}
            Autopilot
          </button>
          <button type="button" onClick={goHome} className="glass flex h-10 items-center gap-2 rounded-full px-4 text-xs text-muted hover:text-starlight" aria-label="Return to start">
            <HomeIcon size={14} /> {touch ? '' : 'Start position'}
          </button>
          <Link to="/solar" className="glass flex h-10 items-center gap-2 rounded-full px-4 text-xs text-ice hover:text-starlight" title="Real-size planets, moons and the Earth atlas">
            Solar System {touch ? '' : '· true scale'}
          </Link>
        </div>
      </div>

      {/* bottom right */}
      <div className={`absolute bottom-4 right-4 sm:bottom-5 sm:right-5 ${touch ? 'origin-bottom-right scale-[.8]' : ''}`}>
        <Radar size={touch ? 140 : 176} />
      </div>
    </div>
  )
}
