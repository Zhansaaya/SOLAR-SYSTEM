import { motion } from 'framer-motion'
import { HeartIcon } from './Icons'
import { useFavorites, useIsFavorite } from '../store/favorites'

export default function FavoriteButton({ id, name, variant = 'pill' }: { id: string; name: string; variant?: 'pill' | 'icon' }) {
  const fav = useIsFavorite(id)
  const toggle = useFavorites((s) => s.toggle)
  const label = fav ? `Remove ${name} from favorites` : `Add ${name} to favorites`
  if (variant === 'icon')
    return (
      <motion.button
        type="button"
        whileTap={{ scale: 0.85 }}
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          toggle(id)
        }}
        aria-pressed={fav}
        aria-label={label}
        title={label}
        className={`grid h-9 w-9 place-items-center rounded-full backdrop-blur-md transition ${
          fav ? 'bg-nebula/25 text-[#ff9ad5]' : 'bg-void/40 text-muted hover:text-starlight'
        }`}
      >
        <HeartIcon size={16} filled={fav} />
      </motion.button>
    )
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      onClick={() => toggle(id)}
      aria-pressed={fav}
      aria-label={label}
      className={`inline-flex h-11 items-center gap-2 rounded-full px-5 font-display text-sm transition ${
        fav ? 'bg-nebula/20 text-starlight ring-1 ring-nebula/60 shadow-[0_0_30px_-8px_rgba(146,119,255,.9)]' : 'text-muted ring-1 ring-white/15 hover:text-starlight hover:ring-white/30'
      }`}
    >
      <HeartIcon size={16} filled={fav} className={fav ? 'text-[#ff9ad5]' : ''} />
      {fav ? 'In favorites' : 'Add to favorites'}
    </motion.button>
  )
}
