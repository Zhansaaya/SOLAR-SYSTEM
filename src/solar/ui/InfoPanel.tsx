import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useSolar } from '../store'
import { world, KM, isMoonCompressed, selectableById } from '../world'
import { bodyById } from '../../data/solarSystem'
import { moons, moonsOf } from '../../data/moons'
import { getObject } from '../../data'
import { lunarFeatures } from '../../data/lunarFeatures'
import { ImageBadge, Row, Sources, fmtAU, fmtKm, fmtPeriod } from './bits'
import PronounceButton from '../../components/PronounceButton'
import { CloseIcon, OrbitIcon, ArrowRightIcon, ArrowLeftIcon } from '../../components/Icons'
import { countrySummary, countryView, formatPopulation, loadCountryMeta, type CountryMeta } from '../earth/earthData'
import { earthRuntime } from '../earth/EarthGlobe'
import ObjectVisual from '../../visuals/ObjectVisual'

const moonById = new Map(moons.map((m) => [m.id, m]))
const EARTH_R_KM = 6371

function useTick(ms = 500) {
  const [, set] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => set((x) => x + 1), ms)
    return () => window.clearInterval(t)
  }, [ms])
}

function liveDistanceKm(a: string, b: string) {
  const pa = world.pos.get(a)
  const pb = world.pos.get(b)
  if (!pa || !pb) return null
  return Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]) / KM
}

function Actions({ children }: { children: React.ReactNode }) {
  return <div className="flex shrink-0 flex-wrap gap-2 border-t border-white/[0.07] p-3">{children}</div>
}
const btnPrimary =
  'flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-nebula to-ice/80 px-4 font-display text-[12px] font-semibold tracking-[0.12em] text-void transition hover:brightness-110'
const btnGhost =
  'flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full px-4 font-display text-[12px] font-semibold tracking-[0.12em] text-starlight ring-1 ring-white/20 transition hover:ring-ice/60'

// ------------------------------------------------------------------ bodies

function BodyCard({ id }: { id: string }) {
  useTick()
  const focus = useSolar((s) => s.focus)
  const mode = useSolar((s) => s.mode)
  const select = useSolar((s) => s.select)
  const sb = bodyById.get(id)
  const moon = moonById.get(id)
  const ency = getObject(id)
  const name = sb?.name ?? moon?.name ?? id
  const ru = sb?.ru ?? moon?.ru ?? ''
  const radius = sb?.radiusKm ?? moon?.radiusKm ?? 0
  const fromSun = id !== 'sun' && !moon ? liveDistanceKm(id, 'sun') : null
  const fromEarth = id !== 'earth' ? liveDistanceKm(id, 'earth') : null
  const children = moon ? [] : moonsOf(id)
  const realDistances = mode === 'real'

  return (
    <>
      <div className="relative h-40 shrink-0">
        {ency ? <ObjectVisual object={ency} className="absolute inset-0" /> : <ObjectVisual spec={{ id, visual: { kind: 'planet', preset: 'rocky', texture: sb?.texture } }} className="absolute inset-0" />}
        <div className="absolute inset-0 bg-gradient-to-t from-[#141936] to-transparent" />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-3">
        <p className="text-[10px] uppercase tracking-[0.22em] text-ice">{moon ? `Moon of ${moon.parentName}` : sb?.kind.replace('-', ' ')}</p>
        <h2 className="font-display text-2xl text-starlight">{name}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-serif text-lg italic text-muted">{ru}</span>
          {ency && <PronounceButton text={ency.name} ipa={ency.ipa} size="sm" />}
        </div>
        <dl className="mt-3">
          <Row label="Radius" q={sb?.radiusQuality ?? moon?.radiusQuality}>
            {radius.toLocaleString('en-US')} km
          </Row>
          {sb?.radiusNote && <p className="-mt-1 pb-1 text-right text-[10px] text-muted">{sb.radiusNote}</p>}
          {id !== 'earth' && radius > 0 && <Row label="Size vs Earth">{radius / EARTH_R_KM >= 0.1 ? `${(radius / EARTH_R_KM).toFixed(2)} ×` : `${((radius / EARTH_R_KM) * 100).toFixed(2)} %`}</Row>}
          {moon && (
            <>
              <Row label="Distance from planet" q="measured">
                {moon.semiMajorAxisKm.toLocaleString('en-US')} km
              </Row>
              <Row label="Orbital period">{fmtPeriod(moon.orbitalPeriodDays)}{moon.retrograde ? ' · retrograde' : ''}</Row>
              <Row label="Inclination">{moon.inclinationDeg}° ({moon.orbitFrame === 'laplace' ? 'Laplace plane' : moon.orbitFrame === 'equatorial' ? 'equator' : 'ecliptic'})</Row>
              <Row label="Mass" q={moon.massText ? 'derived' : 'unknown'}>
                {moon.massText ?? 'not measured'}
              </Row>
              <Row label="Density" q={moon.densityGcm3 ? 'measured' : 'unknown'}>
                {moon.densityGcm3 ? `${moon.densityGcm3} g/cm³` : '—'}
              </Row>
              <Row label="Rotation">{moon.rotationText}</Row>
              <Row label="Temperature" q={moon.temperature?.quality ?? 'unknown'}>
                {moon.temperature?.text ?? 'no reliable estimate'}
              </Row>
              <Row label="Atmosphere">{moon.atmosphere ?? 'none detected'}</Row>
              <Row label="Surface">{moon.surface}</Row>
              <Row label="Discovered">{moon.discovered}</Row>
            </>
          )}
          {sb?.orbit && (
            <>
              <Row label="Orbital period">{fmtPeriod(sb.orbit.periodDays)}</Row>
              <Row label="Semi-major axis">{sb.orbit.a.toFixed(sb.orbit.a < 10 ? 3 : 1)} AU</Row>
              <Row label="Eccentricity / inclination">
                {sb.orbit.e} / {sb.orbit.i}°
              </Row>
            </>
          )}
          {sb && sb.rotationHours && <Row label="Rotation">{fmtPeriod(Math.abs(sb.rotationHours) / 24)}{sb.rotationHours < 0 ? ' (retrograde)' : ''}</Row>}
          {sb?.axialTiltDeg !== undefined && <Row label="Axial tilt">{sb.axialTiltDeg}°</Row>}
          {sb?.meanTemperature && <Row label="Temperature">{sb.meanTemperature}</Row>}
          {realDistances && fromSun !== null && <Row label="Distance from Sun now">{fmtKm(fromSun)} · {fmtAU(fromSun)}</Row>}
          {realDistances && fromEarth !== null && !moon && <Row label="Distance from Earth now">{fmtKm(fromEarth)} · {fmtAU(fromEarth)}</Row>}
          {sb?.rings && <p className="pt-2 text-[11px] leading-relaxed text-muted">{sb.rings.note}</p>}
        </dl>
        {!realDistances && !moon && id !== 'sun' && (
          <p className="mt-2 text-[11px] text-amber-200/80">Live distances are shown in REAL SCALE; exploration scale compresses distances.</p>
        )}
        {moon && isMoonCompressed(moon.semiMajorAxisKm, mode) && (
          <p className="mt-2 text-[11px] text-amber-200/80">This orbit is drawn compressed in exploration scale. Switch to REAL SCALE for true distance.</p>
        )}
        {moon && <p className="mt-3 text-[13px] leading-relaxed text-starlight/80">{moon.summary}</p>}
        {children.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-muted">Moons in this catalogue · {children.length}</p>
            <div className="flex flex-wrap gap-1.5">
              {children.map((m) => (
                <button key={m.id} type="button" onClick={() => select({ type: 'body', id: m.id })} className="rounded-full px-2.5 py-1 text-xs text-starlight ring-1 ring-white/15 hover:ring-ice/60">
                  {m.name}
                </button>
              ))}
            </div>
          </div>
        )}
        <ImageBadge q={sb?.textureQuality ?? moon?.textureQuality ?? 'procedural'} credit={sb?.textureCredit} />
        <Sources ids={sb?.sources ?? moon?.sources ?? []} extra={moon && moon.radiusQuality === 'estimate' ? 'Radius: published approximate size (not in the JPL physical table).' : undefined} />
      </div>
      <Actions>
        <button type="button" className={btnPrimary} onClick={() => focus(id)}>
          <OrbitIcon size={14} /> EXPLORE
        </button>
        {moon && (
          <button type="button" className={btnGhost} onClick={() => focus(moon.parent)}>
            <ArrowLeftIcon size={13} /> RETURN TO {moon.parentName.toUpperCase()}
          </button>
        )}
        {ency && (
          <Link to={`/object/${id}`} className={btnGhost}>
            DETAILS <ArrowRightIcon size={13} />
          </Link>
        )}
      </Actions>
    </>
  )
}

// ------------------------------------------------------------------ countries

function Flag({ code, name }: { code: string | null; name: string }) {
  const [ok, setOk] = useState(true)
  if (!code || !ok) return <div className="grid h-12 w-16 place-items-center rounded-md bg-white/5 text-[10px] text-muted">no flag</div>
  return <img src={`/flags/${code}.svg`} alt={`Flag of ${name}`} onError={() => setOk(false)} className="h-12 w-16 rounded-md object-cover shadow-lg ring-1 ring-white/15" />
}

function CountryCard({ id }: { id: string }) {
  const [c, setC] = useState<CountryMeta | null>(earthRuntime.meta?.byId.get(id) ?? null)
  const focus = useSolar((s) => s.focus)
  const select = useSolar((s) => s.select)
  useEffect(() => {
    loadCountryMeta().then((m) => setC(m.byId.get(id) ?? null))
  }, [id])
  if (!c) return <div className="p-6 text-sm text-muted">Loading…</div>
  const zoomTo = () => focus('earth', { ...countryView(c), select: false })
  const coords = c.latlng ?? [c.label[1], c.label[0]]
  const neighbours = c.borders
    .map((iso, i) => ({ iso, name: c.borderNames[i], meta: earthRuntime.meta?.byIso3.get(iso) }))
    .filter((n) => n.name)
  return (
    <>
      <div className="flex shrink-0 items-center gap-4 px-5 pb-2 pt-5">
        <Flag code={c.flag} name={c.name} />
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.2em] text-ice">{c.unMember ? 'Country' : 'Territory'}</p>
          <h2 className="truncate font-display text-2xl text-starlight">{c.name}</h2>
          <p className="font-serif text-lg italic text-muted" lang="ru">
            {c.ru}
          </p>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-3">
        {c.formal && c.formal !== c.name && <p className="text-xs text-muted">{c.formal}</p>}
        <p className={`mt-2 rounded-xl px-3 py-2 text-[12px] ${c.unMember ? 'bg-white/[0.04] text-starlight/85' : 'bg-amber-400/10 text-amber-100'}`}>{c.status}</p>
        <dl className="mt-2">
          <Row label="Capital">{c.capital.length ? c.capital.join(', ') : '—'}</Row>
          {c.capitalNote && <p className="-mt-1 pb-2 text-right text-[11px] leading-snug text-amber-100/80">{c.capitalNote}</p>}
          <Row label="Area">{c.areaKm2 !== null ? `${c.areaKm2.toLocaleString('en-US')} km²` : 'Unknown'}</Row>
          <Row label="Population" q="estimate">
            {formatPopulation(c.population)}
            {c.populationYear ? ` (${c.populationYear})` : ''}
          </Row>
          <Row label="Continent">
            {c.continent} · {c.continentRu}
          </Row>
          {c.subregion && <Row label="Region">{c.subregion}</Row>}
          <Row label="Coordinates">
            {Math.abs(coords[0]).toFixed(1)}° {coords[0] >= 0 ? 'N' : 'S'}, {Math.abs(coords[1]).toFixed(1)}° {coords[1] >= 0 ? 'E' : 'W'}
          </Row>
          <Row label="Official languages">{c.languages.length ? c.languages.join(', ') : '—'}</Row>
        </dl>
        {neighbours.length > 0 && (
          <div className="mt-3">
            <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-muted">Neighbouring states · {neighbours.length}</p>
            <div className="flex flex-wrap gap-1.5">
              {neighbours.map((n) => (
                <button
                  key={n.iso}
                  type="button"
                  onClick={() => n.meta && select({ type: 'country', id: n.meta.id })}
                  className="rounded-full px-2.5 py-1 text-xs text-starlight ring-1 ring-white/15 hover:ring-ice/60"
                >
                  {n.name}
                </button>
              ))}
            </div>
          </div>
        )}
        <p className="mt-4 text-[13px] leading-relaxed text-starlight/80">{countrySummary(c)}</p>
        {c.note && <p className="mt-2 text-[11px] text-amber-100/80">{c.note.replace('..', '.')}</p>}
        <p className="mt-2 text-[11px] text-muted">Summary generated from the dataset fields. Population: Natural Earth estimate for the year shown.</p>
        <Sources ids={['naturalEarth', 'mledoze', 'flagIcons']} />
      </div>
      <Actions>
        <button type="button" className={btnPrimary} onClick={zoomTo}>
          <OrbitIcon size={14} /> ZOOM TO COUNTRY
        </button>
      </Actions>
    </>
  )
}

function DisputedCard({ index }: { index: number }) {
  const d = earthRuntime.disputed[index]
  const focus = useSolar((s) => s.focus)
  if (!d) return null
  const b = d.bbox
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-3 pt-5">
        <p className="text-[10px] uppercase tracking-[0.2em] text-amber-200">Disputed or breakaway area</p>
        <h2 className="font-display text-2xl text-starlight">{d.name}</h2>
        {d.ru && <p className="font-serif text-lg italic text-muted">{d.ru}</p>}
        <dl className="mt-3">
          {d.note && <Row label="Status (Natural Earth)">{d.note}</Row>}
          <Row label="Shown on base map as part of">{d.admin}</Row>
        </dl>
        <p className="mt-3 text-[12px] leading-relaxed text-starlight/80">
          This area is drawn with orange hatching and its boundaries with dashed lines because its status is contested. The base map follows Natural Earth’s default
          (de facto) view, which does not imply recognition by STELLAR.
        </p>
        <Sources ids={['naturalEarth']} />
      </div>
      <Actions>
        <button type="button" className={btnPrimary} onClick={() => focus('earth', { lat: (b[1] + b[3]) / 2, lon: (b[0] + b[2]) / 2, altitude: 0.12, select: false })}>
          <OrbitIcon size={14} /> ZOOM IN
        </button>
      </Actions>
    </>
  )
}

// ------------------------------------------------------------------ lunar features

function LunarCard({ id }: { id: string }) {
  const f = lunarFeatures.find((x) => x.id === id)
  const focus = useSolar((s) => s.focus)
  if (!f) return null
  const typeLabel = { mare: 'Mare (lunar sea)', crater: 'Impact crater', mountains: 'Mountain range', region: 'Region', landing: 'Landing / impact site' }[f.type]
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-3 pt-5">
        <p className={`text-[10px] uppercase tracking-[0.2em] ${f.type === 'landing' ? 'text-amber-200' : 'text-ice'}`}>{typeLabel} · {f.side} side</p>
        <h2 className="font-display text-2xl text-starlight">{f.name}</h2>
        <p className="font-serif text-lg italic text-muted">{f.ru}</p>
        <dl className="mt-3">
          <Row label="Coordinates" q={f.type === 'landing' ? 'measured' : 'estimate'}>
            {Math.abs(f.lat).toFixed(2)}° {f.lat >= 0 ? 'N' : 'S'}, {Math.abs(f.lon).toFixed(2)}° {f.lon >= 0 ? 'E' : 'W'}
          </Row>
          {f.sizeKm && <Row label="Size">{f.sizeKm.toLocaleString('en-US')} km</Row>}
          {f.mission && <Row label="Mission">{f.mission}</Row>}
          {f.agency && <Row label="Agency">{f.agency}</Row>}
          {f.date && <Row label="Date">{f.date}</Row>}
          {f.outcome && <Row label="Outcome">{f.outcome}</Row>}
        </dl>
        <p className="mt-3 text-[13px] leading-relaxed text-starlight/80">{f.description}</p>
        <Sources ids={[f.source]} />
      </div>
      <Actions>
        <button type="button" className={btnPrimary} onClick={() => focus('moon', { lat: f.lat, lon: f.lon, altitude: f.type === 'landing' ? 0.18 : 0.45, select: false })}>
          <OrbitIcon size={14} /> FLY THERE
        </button>
      </Actions>
    </>
  )
}

export default function InfoPanel() {
  const sel = useSolar((s) => s.selection)
  const select = useSolar((s) => s.select)
  const key = sel ? JSON.stringify(sel) : 'none'
  return (
    <AnimatePresence>
      {sel && (
        <motion.aside
          key={key}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 30 }}
          transition={{ type: 'spring', stiffness: 280, damping: 30 }}
          className="glass-strong pointer-events-auto absolute inset-x-3 bottom-3 z-30 flex max-h-[58vh] flex-col overflow-hidden rounded-3xl sm:inset-x-auto sm:bottom-auto sm:right-5 sm:top-20 sm:max-h-[calc(100dvh-7.5rem)] sm:w-[380px]"
        >
          <button type="button" onClick={() => select(null)} aria-label="Close" className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-void/60 text-starlight backdrop-blur hover:bg-void/90">
            <CloseIcon size={16} />
          </button>
          {sel.type === 'body' && selectableById.has(sel.id) && <BodyCard id={sel.id} />}
          {sel.type === 'country' && <CountryCard id={sel.id} />}
          {sel.type === 'disputed' && <DisputedCard index={sel.index} />}
          {sel.type === 'lunar' && <LunarCard id={sel.id} />}
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
