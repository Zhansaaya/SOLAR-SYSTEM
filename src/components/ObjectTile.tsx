import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { categoryMeta, headlineStat, objectPath, type AstroObject } from '../data'
import ObjectVisual from '../visuals/ObjectVisual'
import ConstellationMap from './ConstellationMap'
import FavoriteButton from './FavoriteButton'

/** Compact entry used in grids: art, name, Russian name and one key stat. */
export default function ObjectTile({ object, size = 'md', showCategory = false }: { object: AstroObject; size?: 'sm' | 'md' | 'lg'; showCategory?: boolean }) {
  const art = size === 'lg' ? 'h-64' : size === 'sm' ? 'h-36' : 'h-48'
  return (
    <motion.div whileHover={{ y: -6 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }} className="group relative">
      <Link
        to={objectPath(object.id)}
        className="relative block overflow-hidden rounded-3xl bg-gradient-to-b from-white/[0.035] to-transparent p-1 transition-shadow duration-500 hover:shadow-[0_30px_80px_-40px_rgba(146,119,255,.9)]"
      >
        <div className={`relative ${art} overflow-hidden rounded-[20px]`}>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_60%,rgba(146,119,255,.12),transparent_70%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
          {object.category === 'constellation' ? (
            <ConstellationMap constellation={object} compact className="absolute inset-0 p-4" />
          ) : (
            <ObjectVisual object={object} animate={false} className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.06]" />
          )}
        </div>
        <div className="px-3 pb-4 pt-3">
          {showCategory && <p className="eyebrow mb-1.5 text-[10px]">{categoryMeta[object.category].label}</p>}
          <h3 className="font-display text-lg font-medium text-starlight">{object.name}</h3>
          <p className="mt-0.5 font-serif text-[15px] italic text-muted">{object.ru}</p>
          <p className="mt-2 truncate text-xs text-muted/80">{headlineStat(object)}</p>
        </div>
      </Link>
      <div className="absolute right-3 top-3 opacity-80 transition-opacity group-hover:opacity-100">
        <FavoriteButton id={object.id} name={object.name} variant="icon" />
      </div>
    </motion.div>
  )
}
