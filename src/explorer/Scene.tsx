import { useExplorer } from './store'
import StarField from './StarField'
import Nebulae from './Nebulae'
import FamousObjects from './FamousObjects'
import StarSystem from './StarSystem'
import FlightControls from './FlightControls'
import SpeedEffects from './SpeedEffects'
import ConstellationLines from './ConstellationLines'
import LabelProjector from '../labels/LabelProjector'
import Sky from '../space/Sky'
import { galacticToScene } from './universe'
import { getQuality } from '../lib/quality'

export default function Scene({ lowPower, reduced }: { lowPower: boolean; reduced: boolean }) {
  const activeSystem = useExplorer((s) => s.activeSystem)
  const settings = useExplorer((s) => s.settings)
  const q = getQuality()
  return (
    <>
      <color attach="background" args={['#04050d']} />
      <ambientLight intensity={0.12} />
      <Sky frame="equatorial" galToScene={galacticToScene} size={q.tier === 'low' ? 1024 : 2048} intensity={0.15} />
      <StarField count={Math.round(16000 * q.particles)} twinkle={!reduced} />
      <Nebulae count={lowPower ? 14 : 26} />
      {settings.constellations && <ConstellationLines />}
      <FamousObjects />
      {activeSystem && <StarSystem key={activeSystem} systemId={activeSystem} />}
      <SpeedEffects count={Math.round(420 * q.particles)} enabled={settings.effects} />
      <FlightControls />
      <LabelProjector maxLabels={lowPower ? 60 : 120} />
    </>
  )
}
