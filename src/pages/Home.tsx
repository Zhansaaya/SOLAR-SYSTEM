import { Link } from 'react-router-dom'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion'
import { useEffect } from 'react'
import {
  allObjects,
  categoryMeta,
  constellations,
  cosmicKindLabel,
  cosmicObjects,
  galaxies,
  getObject,
  objectOfTheDay,
  objectPath,
  planets,
  stars,
  type AstroObject,
} from '../data'
import ObjectVisual from '../visuals/ObjectVisual'
import ObjectTile from '../components/ObjectTile'
import SectionHeading from '../components/SectionHeading'
import Reveal from '../components/Reveal'
import PronounceButton from '../components/PronounceButton'
import { ArrowRightIcon, OrbitIcon, SparkIcon } from '../components/Icons'
import SearchBox from '../components/SearchBox'

const pick = (ids: string[]) => ids.map((id) => getObject(id)).filter(Boolean) as AstroObject[]

const FEATURED_STARS = pick(['sirius', 'betelgeuse', 'rigel', 'vega', 'polaris', 'antares', 'proxima-centauri', 'eta-carinae', 'trappist-1'])
const MYSTERIES = pick(['sagittarius-a-star', 'pillars-of-creation', 'crab-pulsar', 'ton-618', 'ring-nebula', 'cygnus-x-1'])
const FAMOUS_GALAXIES = pick(['andromeda', 'milky-way', 'whirlpool', 'sombrero', 'messier-87', 'large-magellanic-cloud'])

const HEADLINE = 'EXPLORE THE UNIVERSE'

function Hero() {
  const reduced = useReducedMotion()
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 40, damping: 18 })
  const sy = useSpring(my, { stiffness: 40, damping: 18 })
  const px = useTransform(sx, (v) => v * 30)
  const py = useTransform(sy, (v) => v * 22)
  const px2 = useTransform(sx, (v) => v * -18)
  const py2 = useTransform(sy, (v) => v * -12)

  useEffect(() => {
    if (reduced) return
    const onMove = (e: PointerEvent) => {
      mx.set(e.clientX / window.innerWidth - 0.5)
      my.set(e.clientY / window.innerHeight - 0.5)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [mx, my, reduced])

  return (
    <section className="relative flex min-h-[100dvh] items-center overflow-hidden pt-24">
      {/* celestial composition */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <motion.div style={{ x: px2, y: py2 }} className="absolute -right-[18vw] top-[8vh] h-[80vmin] w-[80vmin] opacity-70 sm:-right-[8vw] lg:right-[2vw]">
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full animate-spin-slow">
            {[30, 38, 46].map((r, i) => (
              <ellipse key={r} cx="50" cy="50" rx={r} ry={r * 0.36} fill="none" stroke={i === 1 ? 'rgba(101,207,255,.25)' : 'rgba(146,119,255,.18)'} strokeWidth=".15" transform="rotate(-18 50 50)" />
            ))}
          </svg>
          <ObjectVisual spec={{ id: 'hero-sun', visual: { kind: 'sun' } }} className="absolute inset-[30%]" />
        </motion.div>
        <motion.div style={{ x: px, y: py }} className="absolute bottom-[6vh] right-[-6vw] h-[34vmin] w-[62vmin] animate-float sm:right-[14vw] lg:right-[27vw]">
          <ObjectVisual spec={{ id: 'hero-saturn', visual: { kind: 'planet', preset: 'saturn', rings: true } }} className="absolute inset-0" />
        </motion.div>
        <motion.div style={{ x: px2, y: py }} className="absolute left-[6vw] top-[10vh] hidden h-[12vmin] w-[12vmin] animate-float [animation-delay:-3s] md:block">
          <ObjectVisual spec={{ id: 'hero-neptune', visual: { kind: 'planet', preset: 'neptune' } }} className="absolute inset-0" />
        </motion.div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_50%,rgba(7,9,20,.85),transparent_60%)]" />
      </div>

      <div className="relative mx-auto w-full max-w-[1440px] px-5 sm:px-8">
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.8 }} className="eyebrow mb-6">
          Interactive Universe Encyclopedia
        </motion.p>
        <h1 className="max-w-4xl font-display text-[13vw] font-light leading-[0.92] tracking-[-0.02em] sm:text-7xl lg:text-[104px]" aria-label={HEADLINE}>
          {HEADLINE.split(' ').map((word, wi) => (
            <span key={wi} className="mr-[0.25em] inline-block whitespace-nowrap">
              {word.split('').map((ch, ci) => (
                <motion.span
                  key={ci}
                  aria-hidden
                  className={`inline-block ${wi === 2 ? 'text-gradient font-normal' : 'text-starlight'}`}
                  initial={reduced ? false : { opacity: 0, y: 40, filter: 'blur(12px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  transition={{ delay: 0.25 + (wi * 6 + ci) * 0.035, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                >
                  {ch}
                </motion.span>
              ))}
            </span>
          ))}
        </h1>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.1, duration: 0.9 }}
          className="mt-8 max-w-xl font-serif text-2xl italic leading-snug text-starlight/85 sm:text-3xl"
        >
          Discover the stars, planets and mysteries beyond our world.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.35, duration: 0.8 }} className="mt-10 flex flex-wrap gap-3">
          <Link
            to="/explorer"
            className="group inline-flex h-14 items-center gap-3 rounded-full bg-gradient-to-r from-nebula via-[#7f8dff] to-ice px-7 font-display text-sm font-semibold tracking-[0.18em] text-void shadow-[0_0_50px_-10px_rgba(146,119,255,1)] transition hover:shadow-[0_0_70px_-8px_rgba(101,207,255,1)]"
          >
            START EXPLORING
            <OrbitIcon size={18} className="transition-transform duration-500 group-hover:rotate-180" />
          </Link>
          <Link
            to="/stars"
            className="group inline-flex h-14 items-center gap-3 rounded-full px-7 font-display text-sm font-medium tracking-[0.18em] text-starlight ring-1 ring-white/20 backdrop-blur-sm transition hover:bg-white/[0.06] hover:ring-ice/60"
          >
            DISCOVER THE STARS
            <SparkIcon size={18} className="text-ice transition-transform duration-500 group-hover:rotate-90" />
          </Link>
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6, duration: 1 }} className="mt-10 max-w-md md:hidden">
          <SearchBox variant="large" placeholder="Search stars, planets, nebulae…" />
        </motion.div>
        <motion.dl
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.7, duration: 1 }}
          className="mt-16 grid max-w-2xl grid-cols-3 gap-6 border-t border-white/[0.08] pt-6 sm:grid-cols-5"
        >
          {[
            [stars.length, 'Stars'],
            [planets.length, 'Planets'],
            [galaxies.length, 'Galaxies'],
            [constellations.length, 'Constellations'],
            [cosmicObjects.length, 'Phenomena'],
          ].map(([n, l]) => (
            <div key={l}>
              <dt className="text-[11px] uppercase tracking-[0.2em] text-muted">{l}</dt>
              <dd className="mt-1 font-display text-2xl font-light text-starlight">{n}</dd>
            </div>
          ))}
        </motion.dl>
      </div>
      <motion.div
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-muted sm:flex"
        animate={reduced ? undefined : { y: [0, 6, 0] }}
        transition={{ duration: 2.4, repeat: Infinity }}
      >
        Scroll
        <span className="h-10 w-px bg-gradient-to-b from-ice to-transparent" />
      </motion.div>
    </section>
  )
}

function FeaturedStars() {
  return (
    <section className="relative mx-auto max-w-[1440px] px-5 pt-24 sm:px-8 lg:pt-36">
      <SectionHeading eyebrow="01 — Featured Stars" title="Lights of the night sky" ru="Звёзды" text="Supergiants, dwarfs and multiple systems — each with its own story written in light." link="/stars" />
      <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-6 sm:-mx-8 sm:px-8">
        {FEATURED_STARS.map((o, i) => (
          <Reveal key={o.id} delay={i * 0.05} className="w-[72vw] shrink-0 snap-start sm:w-[300px]">
            <ObjectTile object={o} size="lg" />
          </Reveal>
        ))}
      </div>
    </section>
  )
}

function ExplorePlanets() {
  const maxD = Math.max(...planets.map((p) => p.diameterKm))
  return (
    <section className="relative mx-auto max-w-[1440px] px-5 pt-28 sm:px-8 lg:pt-40">
      <SectionHeading eyebrow="02 — Explore Planets" title="Our Solar System" ru="Планеты" text="Sizes below are to scale with each other (by diameter). Hover a world to meet it." link="/planets" />
      <Reveal>
        <div className="relative">
          <div className="pointer-events-none absolute left-0 right-0 top-1/2 h-px bg-gradient-to-r from-[#ffb347]/60 via-nebula/30 to-transparent" />
          <div className="no-scrollbar flex items-center gap-4 overflow-x-auto py-10 sm:gap-6 lg:justify-between">
            <div className="relative h-40 w-20 shrink-0 overflow-hidden" aria-hidden>
              <ObjectVisual spec={{ id: 'strip-sun', visual: { kind: 'sun' } }} className="absolute -left-40 top-1/2 h-80 w-80 -translate-y-1/2" />
            </div>
            {planets.map((p) => {
              const size = 34 + Math.sqrt(p.diameterKm / maxD) * 130
              return (
                <Link key={p.id} to={objectPath(p.id)} className="group relative flex shrink-0 flex-col items-center gap-4">
                  <motion.div whileHover={{ scale: 1.12 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} style={{ width: size * (p.id === 'saturn' ? 1.9 : 1.25), height: size * 1.25 }}>
                    <ObjectVisual object={p} className="h-full w-full" />
                  </motion.div>
                  <div className="text-center">
                    <p className="font-display text-sm text-starlight">{p.name}</p>
                    <p className="font-serif text-sm italic text-muted">{p.ru}</p>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </Reveal>
    </section>
  )
}

function Mysteries() {
  const [hero, ...rest] = MYSTERIES
  return (
    <section className="relative mx-auto max-w-[1440px] px-5 pt-28 sm:px-8 lg:pt-40">
      <SectionHeading eyebrow="03 — Mysterious Cosmic Objects" title="Where physics gets extreme" ru="Тайны космоса" text="Black holes that bend light, neutron stars that spin hundreds of times a minute, quasars brighter than galaxies." link="/cosmic" />
      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <Reveal>
          <Link to={objectPath(hero.id)} className="group relative block h-[440px] overflow-hidden rounded-[32px] glass lg:h-full lg:min-h-[560px]">
            <ObjectVisual object={hero} className="absolute inset-0 transition-transform duration-[1.4s] group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-void via-void/20 to-transparent" />
            <div className="absolute bottom-0 p-7 sm:p-10">
              <p className="eyebrow mb-3">{hero.category === 'cosmic' ? cosmicKindLabel[hero.cosmicKind] : ''}</p>
              <h3 className="font-display text-4xl font-light text-starlight sm:text-5xl">{hero.name}</h3>
              <p className="mt-1 font-serif text-xl italic text-muted">{hero.ru}</p>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-starlight/80">{hero.summary}</p>
            </div>
          </Link>
        </Reveal>
        <div className="grid gap-5 sm:grid-cols-2">
          {rest.map((o, i) => (
            <Reveal key={o.id} delay={i * 0.06}>
              <Link to={objectPath(o.id)} className="group relative block h-64 overflow-hidden rounded-[28px] bg-white/[0.02] ring-1 ring-white/[0.06] transition hover:ring-nebula/40">
                <ObjectVisual object={o} animate={false} className="absolute inset-0 transition-transform duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-void/95 via-void/10 to-transparent" />
                <div className="absolute bottom-0 p-5">
                  <p className="text-[10px] uppercase tracking-[0.25em] text-ice">{o.category === 'cosmic' ? cosmicKindLabel[o.cosmicKind] : ''}</p>
                  <h3 className="mt-1 font-display text-xl text-starlight">{o.name}</h3>
                  <p className="font-serif text-sm italic text-muted">{o.ru}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

function FamousGalaxies() {
  return (
    <section className="relative mx-auto max-w-[1440px] px-5 pt-28 sm:px-8 lg:pt-40">
      <SectionHeading eyebrow="04 — Famous Galaxies" title="Island universes" ru="Галактики" text="Each of these is home to billions of suns. The nearest large one is 2.5 million light-years away." link="/galaxies" />
      <ul className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
        {FAMOUS_GALAXIES.map((g, i) => (
          <li key={g.id}>
            <Reveal delay={i * 0.04}>
              <Link to={objectPath(g.id)} className="group grid grid-cols-[72px_1fr] items-center gap-5 py-5 sm:grid-cols-[110px_1.2fr_1fr_1fr_auto] sm:gap-8">
                <ObjectVisual object={g} animate={false} className="h-[72px] w-[72px] transition-transform duration-700 group-hover:scale-125 group-hover:rotate-6 sm:h-[110px] sm:w-[110px]" />
                <div>
                  <h3 className="font-display text-xl text-starlight transition-colors group-hover:text-ice sm:text-2xl">{g.name}</h3>
                  <p className="font-serif italic text-muted">{g.ru}</p>
                  <p className="mt-1 text-xs text-muted sm:hidden">{g.distanceText}</p>
                </div>
                <p className="hidden text-sm text-muted sm:block">{g.type}</p>
                <p className="hidden text-sm text-starlight/80 sm:block">{g.distanceText}</p>
                <ArrowRightIcon className="hidden text-muted transition group-hover:translate-x-1 group-hover:text-ice sm:block" />
              </Link>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  )
}

function AstronomyOfTheDay() {
  const o = objectOfTheDay()
  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <section className="relative mx-auto max-w-[1440px] px-5 pt-28 sm:px-8 lg:pt-40">
      <Reveal>
        <div className="glass relative overflow-hidden rounded-[36px] glow-border">
          <div className="grid items-center lg:grid-cols-2">
            <ObjectVisual object={o} className="h-[340px] sm:h-[460px] lg:h-[560px]" />
            <div className="p-7 sm:p-12">
              <p className="eyebrow mb-4">05 — Astronomy of the Day · {date}</p>
              <p className="text-xs uppercase tracking-[0.2em] text-muted">{categoryMeta[o.category].label}</p>
              <h2 className="mt-2 font-display text-4xl font-light text-starlight sm:text-5xl">{o.name}</h2>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <span className="font-serif text-xl italic text-muted">{o.ru}</span>
                <PronounceButton text={o.name} ipa={o.ipa} size="sm" />
              </div>
              <p className="mt-6 text-[15px] leading-relaxed text-starlight/85">{o.description}</p>
              <p className="mt-6 border-l-2 border-nebula/60 pl-4 font-serif text-lg italic text-starlight/90">{o.facts[0]}</p>
              <Link to={objectPath(o.id)} className="group mt-8 inline-flex items-center gap-2 font-display text-sm text-ice">
                Read the full entry <ArrowRightIcon size={16} className="transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}

function ExplorerCta() {
  return (
    <section className="relative mx-auto max-w-[1440px] px-5 pt-28 sm:px-8 lg:pt-40">
      <Reveal>
        <div className="relative overflow-hidden rounded-[36px] px-7 py-16 text-center ring-1 ring-white/[0.08] sm:px-12 sm:py-24">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(146,119,255,.28),transparent_65%)]" />
          <div className="relative">
            <p className="eyebrow mb-5">Universe Explorer · 3D</p>
            <h2 className="mx-auto max-w-3xl font-display text-4xl font-light leading-tight text-starlight sm:text-6xl">
              Fly between the stars. <span className="text-gradient">Land on a whole new system.</span>
            </h2>
            <p className="mx-auto mt-6 max-w-xl text-muted">
              Real sky positions for {allObjects.filter((x) => x.ra !== undefined).length} objects, WASD flight, a mini radar, autopilot tours and planetary systems you can visit.
            </p>
            <Link to="/explorer" className="mt-10 inline-flex h-14 items-center gap-3 rounded-full bg-starlight px-8 font-display text-sm font-semibold tracking-[0.18em] text-void transition hover:shadow-[0_0_60px_-6px_rgba(245,243,255,.8)]">
              LAUNCH EXPLORER <OrbitIcon size={18} />
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <Hero />
      <FeaturedStars />
      <ExplorePlanets />
      <Mysteries />
      <FamousGalaxies />
      <AstronomyOfTheDay />
      <ExplorerCta />
    </>
  )
}
