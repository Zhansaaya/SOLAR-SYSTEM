import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { FrameGovernor, getQuality } from './quality'

/**
 * Keeps a 3D scene near 60 fps: when frames are consistently slow the render resolution
 * is lowered in small steps (and raised again when there is headroom). Changes are rare
 * and gradual, so they are not perceived as flicker.
 */
export default function AdaptiveQuality() {
  const setDpr = useThree((s) => s.setDpr)
  const q = getQuality()
  const device = Math.min(window.devicePixelRatio || 1, q.dpr[1])
  const governor = useMemo(
    () =>
      new FrameGovernor((scale) => {
        setDpr(Math.max(q.dpr[0], +(device * scale).toFixed(2)))
      }),
    [setDpr, device, q.dpr],
  )
  useEffect(() => {
    // re-sync after the window moves to another monitor / is resized
    const onResize = () => setDpr(Math.max(q.dpr[0], +(Math.min(window.devicePixelRatio || 1, q.dpr[1]) * governor.scale).toFixed(2)))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [governor, setDpr, q.dpr])
  useFrame((_, dt) => governor.sample(dt))
  return null
}

/** Initial device-pixel-ratio for a <Canvas> */
export const canvasDpr = (): number => {
  const q = getQuality()
  return Math.max(q.dpr[0], Math.min(window.devicePixelRatio || 1, q.dpr[1]))
}
