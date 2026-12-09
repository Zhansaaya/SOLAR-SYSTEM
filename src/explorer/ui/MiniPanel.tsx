import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useExplorer } from '../store'
import { getUniverseObject, systemPlanetIndex } from '../universe'
import { cosmicKindLabel, getObject, objectPath, type AstroObject, type Stat } from '../../data'
import ObjectVisual from '../../visuals/ObjectVisual'
import PronounceButton from '../../components/PronounceButton'
import FavoriteButton from '../../components/FavoriteButton'
import { CloseIcon, OrbitIcon, ArrowRightIcon } from '../../components/Icons'

function classification(o: AstroObject): string {
  switch (o.category) {
    case 'star':
      return `${o.type} · ${o.spectralClass}`
    case 'cosmic':
      return `${cosmicKindLabel[o.cosmicKind]} · ${o.type}`
    default:
      return o.type
  }
}

function panelStats(o: AstroObject): Stat[] {
  const s: Stat[] = []
  s.push({ label: 'Distance from Earth', value: o.distanceText ?? '—' })
  if (o.constellation) s.push({ label: 'Constellation', value: o.constellation })
  if (o.category === 'star') s.push({ label: 'Temperature', value: o.temperatureText })
  if (o.category === 'planet') {
    s.push({ label: 'Mean temperature', value: o.meanTemperature })
    s.push({ label: 'Diameter', value: `${o.diameterKm.toLocaleString('en-US')} km` })
    s.push({ label: 'Orbital period', value: o.orbitalPeriod })
  }
  if (o.category === 'galaxy') s.push({ label: 'Diameter', value: o.diameter })
  if (o.category === 'cosmic') s.push(...o.stats.slice(0, 2))
  return s
}

function Row({ s }: { s: Stat }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-white/[0.06] py-2">
      <dt className="shrink-0 text-[10px] uppercase tracking-[0.18em] text-muted">{s.label}</dt>
      <dd className="text-right text-[13px] text-starlight">{s.value}</dd>
    </div>
  )
}

export default function MiniPanel() {
  const id = useExplorer((s) => s.selectedId)
  const open = useExplorer((s) => s.panelOpen)
  const closePanel = useExplorer((s) => s.closePanel)
  const explore = useExplorer((s) => s.explore)
  const activeSystem = useExplorer((s) => s.activeSystem)

  const sp = id ? systemPlanetIndex.get(id) : undefined
  const object = id ? (sp ? (sp.planet.objectId ? getObject(sp.planet.objectId) : undefined) : getObject(id)) : undefined
  const host = sp ? getObject(sp.system.starId) : undefined
  const u = id ? getUniverseObject(id) : undefined
  const canExplore = !!u || !!sp
  const hasSystem = !!u?.systemId
  const alreadyThere = hasSystem && activeSystem === u?.systemId

  return (
    <AnimatePresence>
      {open && id && (object || sp) && (
        <motion.aside
          key={id}
          initial={{ opacity: 0, x: 40, scale: 0.97 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 40, scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
          className="glass-strong pointer-events-auto absolute inset-x-3 bottom-3 z-30 flex max-h-[56vh] flex-col overflow-hidden rounded-3xl sm:inset-x-auto sm:bottom-auto sm:right-5 sm:top-20 sm:max-h-[calc(100dvh-7rem)] sm:w-[370px]"
          aria-label="Object information"
        >
          <div className="relative h-36 shrink-0 sm:h-44">
            {object ? (
              <ObjectVisual object={object} className="absolute inset-0" />
            ) : (
              <ObjectVisual spec={{ id: sp!.planet.id, visual: { kind: 'planet', preset: sp!.planet.preset } }} className="absolute inset-0" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#141936] via-transparent to-transparent" />
            <span className="absolute left-4 top-4 rounded-full bg-void/50 px-2.5 py-1 text-[10px] uppercase tracking-[0.2em] text-ice backdrop-blur">
              Mini map
            </span>
            <button
              type="button"
              onClick={closePanel}
              aria-label="Close"
              className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-void/50 text-starlight backdrop-blur hover:bg-void/80"
            >
              <CloseIcon size={16} />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
            {object ? (
              <>
                <h2 className="font-display text-2xl font-medium text-starlight">{object.name}</h2>
                <p className="font-serif text-lg italic text-muted" lang="ru">
                  {object.ru}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <PronounceButton text={object.name} ipa={object.ipa} size="sm" />
                  <FavoriteButton id={object.id} name={object.name} variant="icon" />
                </div>
                <p className="mt-3 text-[11px] uppercase tracking-[0.18em] text-ice/90">{classification(object)}</p>
                <dl className="mt-2">
                  {panelStats(object).map((s) => (
                    <Row key={s.label} s={s} />
                  ))}
                </dl>
                <p className="mt-3 text-[13px] leading-relaxed text-starlight/80">{object.summary}</p>
                {!u && !sp && <p className="mt-3 text-xs text-muted">We are inside this object, so it has no single point to fly to — look along the bright band of stars.</p>}
                {sp && <p className="mt-3 text-xs text-muted">{sp.system.note}</p>}
              </>
            ) : (
              sp && (
                <>
                  <h2 className="font-display text-2xl font-medium text-starlight">{sp.planet.name}</h2>
                  <p className="font-serif text-lg italic text-muted">Экзопланета · {host?.ru}</p>
                  <p className="mt-3 text-[11px] uppercase tracking-[0.18em] text-ice/90">Confirmed exoplanet of {host?.name}</p>
                  <dl className="mt-2">
                    <Row s={{ label: 'Host star', value: host?.name ?? '—' }} />
                    <Row s={{ label: 'Distance from Earth', value: host?.distanceText ?? '—' }} />
                    <Row s={{ label: 'Orbital period', value: `${sp.planet.periodDays} days` }} />
                    <Row s={{ label: 'Orbit size', value: `${sp.planet.semiMajorAU} AU` }} />
                    <Row s={{ label: 'Mass', value: sp.planet.massText }} />
                    {sp.planet.radiusEarth && <Row s={{ label: 'Radius', value: `${sp.planet.radiusEarth} R⊕` }} />}
                    {sp.planet.discovered && <Row s={{ label: 'Discovered', value: sp.planet.discovered }} />}
                  </dl>
                  {sp.planet.note && <p className="mt-3 text-[13px] text-starlight/85">{sp.planet.note}.</p>}
                  <p className="mt-2 text-xs text-muted">{sp.system.note}</p>
                </>
              )
            )}
          </div>

          <div className="grid shrink-0 grid-cols-3 gap-2 border-t border-white/[0.07] p-3">
            <button
              type="button"
              disabled={!canExplore || alreadyThere}
              onClick={() => id && explore(id)}
              className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-nebula to-ice/80 font-display text-[12px] font-semibold tracking-[0.14em] text-void transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              title={hasSystem ? 'Travel closer and reveal the planetary system' : 'Travel closer'}
            >
              <OrbitIcon size={14} /> EXPLORE
            </button>
            <Link
              to={objectPath(object?.id ?? host?.id ?? '')}
              className="flex h-11 items-center justify-center gap-1.5 rounded-full font-display text-[12px] font-semibold tracking-[0.14em] text-starlight ring-1 ring-white/20 transition hover:ring-ice/60"
            >
              DETAILS <ArrowRightIcon size={13} />
            </Link>
            <button
              type="button"
              onClick={closePanel}
              className="flex h-11 items-center justify-center rounded-full font-display text-[12px] font-semibold tracking-[0.14em] text-muted ring-1 ring-white/10 transition hover:text-starlight"
            >
              CLOSE
            </button>
          </div>
          {hasSystem && !alreadyThere && <p className="-mt-1 px-4 pb-3 text-center text-[11px] text-ice/80">This star has confirmed planets — EXPLORE to visit them.</p>}
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
