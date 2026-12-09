import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

export const EyeIcon = ({ off = false, size = 16 }: { off?: boolean; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="3" />
    {off && <path d="M4 4l16 16" />}
  </svg>
)

/** Button that hides the whole interface so the view can be enjoyed (key: U). */
export function HideUiButton({ onHide, className = '' }: { onHide: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onHide}
      title="Hide interface (U)"
      aria-label="Hide interface"
      className={`glass flex h-10 items-center gap-2 rounded-full px-3.5 text-sm text-muted transition hover:text-starlight ${className}`}
    >
      <EyeIcon off />
      <span className="hidden lg:inline">Hide UI</span>
    </button>
  )
}

/**
 * Shown while the interface is hidden: a single small "Show interface" button that fades out
 * when the mouse is still, so nothing distracts from the view.
 */
export function ShowUiButton({ hidden, onShow }: { hidden: boolean; onShow: () => void }) {
  const [awake, setAwake] = useState(true)
  useEffect(() => {
    if (!hidden) return
    let t = window.setTimeout(() => setAwake(false), 2600)
    const wake = () => {
      setAwake(true)
      window.clearTimeout(t)
      t = window.setTimeout(() => setAwake(false), 2600)
    }
    window.addEventListener('pointermove', wake)
    window.addEventListener('pointerdown', wake)
    window.addEventListener('keydown', wake)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('pointermove', wake)
      window.removeEventListener('pointerdown', wake)
      window.removeEventListener('keydown', wake)
    }
  }, [hidden])
  return (
    <AnimatePresence>
      {hidden && (
        <motion.button
          type="button"
          onClick={onShow}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: awake ? 1 : 0.14, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.4 }}
          className="glass absolute bottom-5 left-1/2 z-40 flex h-11 -translate-x-1/2 items-center gap-2 rounded-full px-5 text-sm text-starlight"
          aria-label="Show interface"
          title="Show interface (U)"
        >
          <EyeIcon />
          Show interface
          <kbd className="ml-1 rounded border border-white/15 px-1.5 text-[10px] text-muted">U</kbd>
        </motion.button>
      )}
    </AnimatePresence>
  )
}
