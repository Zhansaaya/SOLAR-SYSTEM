import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { GalaxyRenderer, type BgTheme } from './galaxyRenderer'
import { isLowPowerDevice, usePrefersReducedMotion } from '../lib/hooks'
import { getQuality } from '../lib/quality'
import { getObject } from '../data'

function themeForPath(path: string): BgTheme {
  if (path.startsWith('/stars')) return 'stars'
  if (path.startsWith('/planets') || path.startsWith('/moons')) return 'planets'
  if (path.startsWith('/galaxies')) return 'galaxies'
  if (path.startsWith('/constellations')) return 'constellations'
  if (path.startsWith('/cosmic')) return 'cosmic'
  if (path.startsWith('/favorites')) return 'favorites'
  if (path.startsWith('/object/')) {
    const o = getObject(path.split('/')[2])
    if (o) {
      const map = { star: 'stars', planet: 'planets', moon: 'planets', galaxy: 'galaxies', constellation: 'constellations', cosmic: 'cosmic' } as const
      return map[o.category]
    }
  }
  return 'home'
}

/** Fixed full-viewport animated galaxy that lives behind every page. */
export default function GalaxyBackground() {
  const ref = useRef<HTMLCanvasElement>(null)
  const renderer = useRef<GalaxyRenderer | null>(null)
  const reduced = usePrefersReducedMotion()
  const { pathname } = useLocation()

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    let r: GalaxyRenderer
    try {
      const q = getQuality()
      r = new GalaxyRenderer(canvas, { reducedMotion: reduced, lowPower: isLowPowerDevice(), maxDpr: q.bgMaxDpr, density: q.bgStars })
    } catch {
      return
    }
    renderer.current = r
    r.start()

    let resizeRaf = 0
    const onResize = () => {
      cancelAnimationFrame(resizeRaf)
      resizeRaf = requestAnimationFrame(() => r.resize())
    }
    const onMove = (e: PointerEvent) => {
      r.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1)
    }
    const onScroll = () => r.setScroll(window.scrollY)
    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', onScroll)
      r.destroy()
      renderer.current = null
    }
    // the renderer is created once; reduced-motion changes are pushed below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    renderer.current?.setReducedMotion(reduced)
  }, [reduced])

  useEffect(() => {
    renderer.current?.setTheme(themeForPath(pathname))
  }, [pathname])

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />
}
