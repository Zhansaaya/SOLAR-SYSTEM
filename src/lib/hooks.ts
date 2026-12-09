import { getQuality } from './quality'
import { useEffect, useState } from 'react'

export function useMediaQuery(query: string): boolean {
  const get = () => (typeof window !== 'undefined' ? window.matchMedia(query).matches : false)
  const [matches, setMatches] = useState(get)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setMatches(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])
  return matches
}

export const usePrefersReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)')
export const useIsTouch = () => useMediaQuery('(pointer: coarse)')
export const useIsMobile = () => useMediaQuery('(max-width: 767px)')

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** weak device (phone, few cores, software GPU): see lib/quality.ts */
export const isLowPowerDevice = () => typeof window !== 'undefined' && getQuality().tier === 'low'
