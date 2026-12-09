import { solarBodies } from '../data/solarSystem'
import { moons } from '../data/moons'
import StarField from '../explorer/StarField'
import Sky from '../space/Sky'
import { getQuality } from '../lib/quality'
import { galToSolarScene } from './ephemeris'
import LabelProjector from '../labels/LabelProjector'
import Body from './Body'
import EarthGlobe from './earth/EarthGlobe'
import { AsteroidBelt, MoonOrbits, PlanetOrbits, Sun } from './SceneParts'
import { BodyLabels, LunarLabels } from './SolarLabels'
import SolarControls from './SolarControls'

export default function SolarScene({ lowPower, reduced }: { lowPower: boolean; reduced: boolean }) {
  const q = getQuality()
  return (
    <>
      <color attach="background" args={['#020309']} />
      <ambientLight intensity={0.035} />
      {/* Milky Way + illustrative background stars (always at infinity, drawn first) */}
      <Sky frame="ecliptic" galToScene={galToSolarScene} size={q.tier === 'low' ? 1024 : 2048} intensity={0.13} base="#020309" />
      <StarField count={Math.round(13000 * q.particles)} twinkle={!reduced} background />
      <SolarControls />
      <Sun />
      {solarBodies
        .filter((b) => b.id !== 'sun' && b.id !== 'earth')
        .map((b) => (
          <Body key={b.id} id={b.id} />
        ))}
      <EarthGlobe />
      {moons.map((m) => (
        <Body key={m.id} id={m.id} />
      ))}
      <PlanetOrbits />
      <MoonOrbits />
      <AsteroidBelt />
      <BodyLabels />
      <LunarLabels />
      <LabelProjector maxLabels={lowPower ? 70 : 140} />
    </>
  )
}
