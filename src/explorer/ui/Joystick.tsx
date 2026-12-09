import { useRef, useState } from 'react'
import { nav } from '../nav'
import { ChevronDownIcon, ChevronUpIcon } from '../../components/Icons'

/** Touch joystick for movement plus up/down thrusters. */
export default function Joystick() {
  const base = useRef<HTMLDivElement>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const active = useRef<number | null>(null)
  const R = 46

  const update = (clientX: number, clientY: number) => {
    const rect = base.current!.getBoundingClientRect()
    let x = clientX - (rect.left + rect.width / 2)
    let y = clientY - (rect.top + rect.height / 2)
    const d = Math.hypot(x, y)
    if (d > R) {
      x = (x / d) * R
      y = (y / d) * R
    }
    setKnob({ x, y })
    nav.joyX = x / R
    nav.joyY = y / R
  }
  const end = () => {
    active.current = null
    setKnob({ x: 0, y: 0 })
    nav.joyX = 0
    nav.joyY = 0
  }

  const thruster = (dir: 1 | -1, label: string, Icon: typeof ChevronUpIcon) => (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        nav.upDown = dir
      }}
      onPointerUp={() => (nav.upDown = 0)}
      onPointerCancel={() => (nav.upDown = 0)}
      className="glass grid h-12 w-12 place-items-center rounded-full text-starlight active:bg-ice/20"
    >
      <Icon size={20} />
    </button>
  )

  return (
    <div className="pointer-events-auto flex items-end gap-3 select-none">
      <div
        ref={base}
        className="glass relative h-[124px] w-[124px] touch-none rounded-full"
        onPointerDown={(e) => {
          active.current = e.pointerId
          e.currentTarget.setPointerCapture(e.pointerId)
          update(e.clientX, e.clientY)
        }}
        onPointerMove={(e) => {
          if (active.current === e.pointerId) update(e.clientX, e.clientY)
        }}
        onPointerUp={end}
        onPointerCancel={end}
        aria-label="Movement joystick"
        role="application"
      >
        <div className="absolute inset-4 rounded-full ring-1 ring-white/10" />
        <div
          className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-gradient-to-br from-nebula/80 to-ice/60 shadow-[0_0_24px_rgba(146,119,255,.7)]"
          style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
        />
      </div>
      <div className="flex flex-col gap-2">
        {thruster(1, 'Move up', ChevronUpIcon)}
        {thruster(-1, 'Move down', ChevronDownIcon)}
      </div>
    </div>
  )
}
