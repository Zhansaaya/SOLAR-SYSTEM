import { motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'

/** Cinematic cross-fade between pages: content drifts up out of a soft blur. */
export default function PageTransition({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion()
  return (
    <motion.main
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24, filter: 'blur(10px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, y: -16, filter: 'blur(8px)' }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="relative min-h-[100dvh]"
    >
      {children}
    </motion.main>
  )
}
