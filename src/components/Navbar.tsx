import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import SearchBox from './SearchBox'
import { CloseIcon, DiceIcon, HeartIcon, MenuIcon, OrbitIcon } from './Icons'
import { objectPath, randomObject } from '../data'
import { useFavorites } from '../store/favorites'
import Logo from './Logo'

export const NAV_LINKS = [
  { to: '/', label: 'Home', ru: 'Главная' },
  { to: '/stars', label: 'Stars', ru: 'Звёзды' },
  { to: '/planets', label: 'Planets', ru: 'Планеты' },
  { to: '/moons', label: 'Moons', ru: 'Спутники' },
  { to: '/galaxies', label: 'Galaxies', ru: 'Галактики' },
  { to: '/constellations', label: 'Constellations', ru: 'Созвездия' },
  { to: '/cosmic', label: 'Cosmic Objects', ru: 'Объекты' },
  { to: '/favorites', label: 'Favorites', ru: 'Избранное' },
]

export function useRandomJump() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  return () => {
    const current = pathname.startsWith('/object/') ? pathname.split('/')[2] : undefined
    navigate(objectPath(randomObject(current).id))
  }
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menu, setMenu] = useState(false)
  const { pathname } = useLocation()
  const favCount = useFavorites((s) => s.ids.length)
  const random = useRandomJump()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => setMenu(false), [pathname])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(el.tagName)) {
        e.preventDefault()
        document.querySelector<HTMLInputElement>('[data-nav-search] input')?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    document.body.style.overflow = menu ? 'hidden' : ''
  }, [menu])

  return (
    <header className="fixed inset-x-0 top-0 z-40">
      <div
        className={`mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-4 transition-all duration-500 sm:px-6 lg:h-[72px] ${
          scrolled ? 'mt-2 w-[calc(100%-1rem)] rounded-2xl glass lg:mt-3 lg:w-[calc(100%-2rem)]' : 'bg-transparent'
        }`}
      >
        <Link to="/" className="shrink-0" aria-label="STELLAR home">
          <Logo />
        </Link>

        <nav className="ml-4 hidden items-center gap-1 xl:flex" aria-label="Main">
          {NAV_LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={({ isActive }) =>
                `relative rounded-full px-3 py-2 font-display text-[13px] tracking-wide transition-colors ${
                  isActive ? 'text-starlight' : 'text-muted hover:text-starlight'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {l.label}
                  {l.to === '/favorites' && favCount > 0 && (
                    <span className="ml-1 rounded-full bg-nebula/30 px-1.5 text-[10px] text-starlight">{favCount}</span>
                  )}
                  {isActive && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute inset-x-3 -bottom-px h-px bg-gradient-to-r from-transparent via-ice to-transparent"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <div data-nav-search className="hidden w-56 md:block lg:w-64">
            <SearchBox />
          </div>
          <button
            type="button"
            onClick={random}
            title="Random celestial object"
            aria-label="Random celestial object"
            className="grid h-10 w-10 place-items-center rounded-full text-muted ring-1 ring-white/10 transition hover:text-starlight hover:ring-nebula/60 hover:shadow-[0_0_24px_-4px_rgba(146,119,255,.7)]"
          >
            <DiceIcon />
          </button>
          <Link
            to="/solar"
            className="hidden h-10 items-center gap-2 rounded-full px-4 font-display text-[13px] text-starlight ring-1 ring-white/15 transition hover:ring-ice/60 2xl:flex"
          >
            Solar System
          </Link>
          <Link
            to="/explorer"
            className="hidden h-10 items-center gap-2 rounded-full bg-gradient-to-r from-nebula to-ice/80 px-4 font-display text-[13px] font-medium text-void shadow-[0_0_30px_-6px_rgba(146,119,255,.9)] transition hover:brightness-110 sm:flex"
          >
            <OrbitIcon size={16} /> Universe Explorer
          </Link>
          <button
            type="button"
            onClick={() => setMenu(true)}
            className="grid h-10 w-10 place-items-center rounded-full text-starlight ring-1 ring-white/10 xl:hidden"
            aria-label="Open menu"
          >
            <MenuIcon />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menu && (
          <motion.div
            className="fixed inset-0 z-50 xl:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-void/70 backdrop-blur-md" onClick={() => setMenu(false)} />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 260, damping: 30 }}
              className="glass-strong absolute bottom-0 right-0 top-0 flex w-[86%] max-w-sm flex-col gap-6 overflow-y-auto p-6"
            >
              <div className="flex items-center justify-between">
                <Logo />
                <button type="button" onClick={() => setMenu(false)} aria-label="Close menu" className="grid h-10 w-10 place-items-center rounded-full ring-1 ring-white/10">
                  <CloseIcon />
                </button>
              </div>
              <SearchBox onDone={() => setMenu(false)} />
              <nav className="flex flex-col" aria-label="Mobile">
                {NAV_LINKS.map((l, i) => (
                  <motion.div key={l.to} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + i * 0.04 }}>
                    <NavLink
                      to={l.to}
                      end={l.to === '/'}
                      className={({ isActive }) =>
                        `flex items-baseline justify-between border-b border-white/5 py-3.5 font-display text-lg ${isActive ? 'text-starlight' : 'text-muted'}`
                      }
                    >
                      <span className="flex items-center gap-2">
                        {l.label}
                        {l.to === '/favorites' && favCount > 0 && <HeartIcon size={14} filled className="text-nebula" />}
                      </span>
                      <span className="text-xs text-muted/70">{l.ru}</span>
                    </NavLink>
                  </motion.div>
                ))}
              </nav>
              <Link to="/solar" className="mt-auto flex h-12 items-center justify-center gap-2 rounded-full font-display text-starlight ring-1 ring-white/20">
                Solar System & Earth atlas
              </Link>
              <Link
                to="/explorer"
                className="flex h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-nebula to-ice/80 font-display font-medium text-void"
              >
                <OrbitIcon size={18} /> Universe Explorer
              </Link>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
