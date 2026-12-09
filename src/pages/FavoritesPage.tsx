import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { getObject, type AstroObject } from '../data'
import { useFavorites } from '../store/favorites'
import ObjectTile from '../components/ObjectTile'
import Reveal from '../components/Reveal'
import { HeartIcon } from '../components/Icons'
import { useRandomJump } from '../components/Navbar'

export default function FavoritesPage() {
  const ids = useFavorites((s) => s.ids)
  const clear = useFavorites((s) => s.clear)
  const random = useRandomJump()
  const items = ids.map((id) => getObject(id)).filter(Boolean) as AstroObject[]

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-10 pt-32 sm:px-8 lg:pt-40">
      <Reveal>
        <p className="eyebrow mb-4">Your collection · saved on this device</p>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h1 className="font-display text-5xl font-light tracking-tight text-starlight sm:text-7xl">
            Favorites <span className="ml-3 font-serif text-3xl italic text-muted/80 sm:text-5xl">Избранное</span>
          </h1>
          {items.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Remove all favorites?')) clear()
              }}
              className="text-sm text-muted hover:text-starlight"
            >
              Clear all
            </button>
          )}
        </div>
      </Reveal>

      {items.length === 0 ? (
        <Reveal>
          <div className="mt-20 flex flex-col items-center text-center">
            <div className="grid h-24 w-24 place-items-center rounded-full bg-nebula/10 ring-1 ring-nebula/30">
              <HeartIcon size={36} className="text-nebula" />
            </div>
            <h2 className="mt-8 font-display text-2xl text-starlight">Your sky is still empty</h2>
            <p className="mt-3 max-w-md text-muted">Tap the heart on any star, planet or nebula to keep it here. Favorites are stored in your browser.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/stars" className="rounded-full px-6 py-3 font-display text-sm text-starlight ring-1 ring-white/20 hover:ring-ice/60">
                Browse stars
              </Link>
              <button type="button" onClick={random} className="rounded-full bg-nebula/20 px-6 py-3 font-display text-sm text-starlight ring-1 ring-nebula/50">
                Surprise me
              </button>
            </div>
          </div>
        </Reveal>
      ) : (
        <motion.div layout className="mt-12 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {items.map((o) => (
              <motion.div key={o.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }}>
                <ObjectTile object={o} showCategory />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  )
}
