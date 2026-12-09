import { Link, useParams } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { allObjects, categoryMeta, getObject, objectPath, relatedObjects, sourcesFor, statsFor, systemById, type AstroObject } from '../data'
import ObjectVisual from '../visuals/ObjectVisual'
import ConstellationMap from '../components/ConstellationMap'
import PronounceButton from '../components/PronounceButton'
import FavoriteButton from '../components/FavoriteButton'
import StatList from '../components/StatList'
import ObjectTile from '../components/ObjectTile'
import Reveal from '../components/Reveal'
import { ArrowLeftIcon, ArrowRightIcon, OrbitIcon } from '../components/Icons'
import NotFound from './NotFound'
import { explorerCanShow } from '../explorer/universe'

function Neighbours({ o }: { o: AstroObject }) {
  const same = allObjects.filter((x) => x.category === o.category)
  const i = same.findIndex((x) => x.id === o.id)
  const prev = same[(i - 1 + same.length) % same.length]
  const next = same[(i + 1) % same.length]
  return (
    <nav className="mt-24 grid gap-4 border-t border-white/[0.07] pt-8 sm:grid-cols-2" aria-label="Neighbouring entries">
      <Link to={objectPath(prev.id)} className="group flex items-center gap-4">
        <ArrowLeftIcon className="text-muted transition group-hover:-translate-x-1 group-hover:text-ice" />
        <span>
          <span className="block text-[11px] uppercase tracking-[0.2em] text-muted">Previous</span>
          <span className="font-display text-lg text-starlight">{prev.name}</span>
        </span>
      </Link>
      <Link to={objectPath(next.id)} className="group flex items-center justify-end gap-4 text-right">
        <span>
          <span className="block text-[11px] uppercase tracking-[0.2em] text-muted">Next</span>
          <span className="font-display text-lg text-starlight">{next.name}</span>
        </span>
        <ArrowRightIcon className="text-muted transition group-hover:translate-x-1 group-hover:text-ice" />
      </Link>
    </nav>
  )
}

export default function ObjectPage() {
  const { id } = useParams()
  const o = getObject(id)
  const reduced = useReducedMotion()
  if (!o) return <NotFound />
  const meta = categoryMeta[o.category]
  const related = relatedObjects(o)
  const system = o.category === 'star' ? systemById(o.systemId) : undefined
  const inSolar = o.category === 'planet' || o.category === 'moon' || ['sun', 'ceres', 'pluto', 'eris', 'haumea', 'vesta', 'halleys-comet', 'hale-bopp', 'makemake'].includes(o.id)
  const inExplorer = !inSolar && explorerCanShow(o.id)

  return (
    <article className="mx-auto max-w-[1440px] px-5 pb-10 pt-28 sm:px-8 lg:pt-32">
      <Link to={meta.path} className="group inline-flex items-center gap-2 text-sm text-muted hover:text-starlight">
        <ArrowLeftIcon size={16} className="transition group-hover:-translate-x-1" /> All {meta.plural.toLowerCase()}
      </Link>

      <header className="mt-6 grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
        <div className="order-2 lg:order-1">
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="eyebrow mb-5">
            {meta.label} · {o.type}
          </motion.p>
          <motion.h1
            initial={reduced ? false : { opacity: 0, y: 30, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-5xl font-light leading-[0.95] tracking-tight text-starlight sm:text-7xl xl:text-8xl"
          >
            {o.name}
          </motion.h1>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="mt-5 flex flex-wrap items-center gap-3">
            <span className="font-serif text-3xl italic text-starlight/80" lang="ru">
              {o.ru}
            </span>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="mt-6 flex flex-wrap items-center gap-3">
            <PronounceButton text={o.name} ipa={o.ipa} />
            <FavoriteButton id={o.id} name={o.name} />
            {inSolar && (
              <Link
                to={`/solar?focus=${o.id}`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-nebula/90 to-ice/80 px-5 font-display text-sm font-medium text-void transition hover:brightness-110"
              >
                <OrbitIcon size={16} /> View in 3D (true size)
              </Link>
            )}
            {inExplorer && (
              <Link
                to={`/explorer?focus=${o.id}`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-nebula/90 to-ice/80 px-5 font-display text-sm font-medium text-void transition hover:brightness-110"
              >
                <OrbitIcon size={16} /> View in 3D
              </Link>
            )}
          </motion.div>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-8 max-w-xl font-serif text-2xl leading-snug text-starlight/90">
            {o.summary}
          </motion.p>
        </div>
        <motion.div
          className="relative order-1 h-[52vh] max-h-[620px] min-h-[320px] lg:order-2 lg:h-[68vh]"
          initial={reduced ? false : { opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgba(146,119,255,.18),transparent_70%)] blur-2xl" />
          {o.category === 'constellation' ? (
            <ConstellationMap constellation={o} className="absolute inset-0" />
          ) : (
            <ObjectVisual object={o} className="absolute inset-0" />
          )}
          <p className="absolute bottom-1 right-2 text-[10px] uppercase tracking-[0.2em] text-muted/50">
            {o.image ? o.imageCredit ?? 'Photograph' : o.category === 'constellation' ? 'Star pattern · real positions' : 'Artistic visualisation'}
          </p>
        </motion.div>
      </header>

      <div className="mt-20 grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
        <div>
          <Reveal>
            <h2 className="eyebrow mb-5">About</h2>
            <p className="text-lg leading-relaxed text-starlight/85">{o.description}</p>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="eyebrow mb-6 mt-14">Interesting facts</h2>
            <ol className="space-y-6">
              {o.facts.map((f, i) => (
                <li key={i} className="grid grid-cols-[48px_1fr] gap-4">
                  <span className="font-display text-3xl font-light text-nebula/80">{String(i + 1).padStart(2, '0')}</span>
                  <p className="pt-1.5 text-[15px] leading-relaxed text-starlight/85">{f}</p>
                </li>
              ))}
            </ol>
          </Reveal>

          {system && (
            <Reveal>
              <h2 className="eyebrow mb-5 mt-14">Known planets · {system.planets.length}</h2>
              <ul className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
                {system.planets.map((p) => (
                  <li key={p.id} className="grid grid-cols-[16px_1fr_auto] items-center gap-4 py-3.5">
                    <span className="h-3 w-3 rounded-full" style={{ background: p.color, boxShadow: `0 0 12px ${p.color}` }} />
                    <span>
                      {p.objectId ? (
                        <Link to={objectPath(p.objectId)} className="text-starlight hover:text-ice">
                          {p.name}
                        </Link>
                      ) : (
                        <span className="text-starlight">{p.name}</span>
                      )}
                      <span className="block text-xs text-muted">
                        {p.massText}
                        {p.note ? ` · ${p.note}` : ''}
                      </span>
                    </span>
                    <span className="text-right text-xs text-muted">
                      {p.periodDays < 1000 ? `${p.periodDays} d` : `${(p.periodDays / 365.25).toFixed(1)} yr`}
                      {p.discovered && <span className="block">found {p.discovered}</span>}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted/70">{system.note}</p>
            </Reveal>
          )}

          {o.category === 'constellation' && (
            <Reveal>
              <h2 className="eyebrow mb-5 mt-14">Main stars</h2>
              <ul className="flex flex-wrap gap-2">
                {o.pattern.stars.map((s) =>
                  s.id ? (
                    <li key={s.name}>
                      <Link to={objectPath(s.id)} className="inline-block rounded-full px-3.5 py-1.5 text-sm text-ice ring-1 ring-ice/40 hover:bg-ice/10">
                        {s.name}
                      </Link>
                    </li>
                  ) : (
                    <li key={s.name} className="rounded-full px-3.5 py-1.5 text-sm text-muted ring-1 ring-white/10">
                      {s.name} <span className="text-muted/60">· mag {s.mag}</span>
                    </li>
                  ),
                )}
              </ul>
            </Reveal>
          )}
        </div>

        <aside>
          <Reveal>
            <div className="glass sticky top-28 rounded-[28px] p-6 sm:p-8">
              <h2 className="eyebrow mb-2">Key data</h2>
              <StatList stats={[{ label: 'English name', value: o.name }, { label: 'Russian name', value: o.ru }, { label: 'IPA', value: o.ipa }, ...statsFor(o)]} columns={1} />
              {sourcesFor(o).length > 0 && (
                <div className="mt-5 text-[11px] leading-relaxed text-muted">
                  <p className="mb-1 text-[9px] uppercase tracking-[0.2em]">Sources</p>
                  {sourcesFor(o).map((s) => (
                    <p key={s.id}>
                      <a href={s.url} target="_blank" rel="noreferrer" className="text-ice/90 hover:underline">
                        {s.name}
                      </a>
                      {s.date ? ` — ${s.date}` : ''}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </Reveal>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-28">
          <Reveal>
            <h2 className="mb-8 font-display text-3xl font-light text-starlight">
              Related objects <span className="font-serif text-2xl italic text-muted">Связанные</span>
            </h2>
          </Reveal>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((r, i) => (
              <Reveal key={r.id} delay={i * 0.05}>
                <ObjectTile object={r} size="sm" showCategory />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <Neighbours o={o} />
    </article>
  )
}
