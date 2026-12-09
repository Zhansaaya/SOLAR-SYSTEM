// Mutable per-frame navigation state shared between the 3D scene and the HUD.
// Kept outside React so 60 fps updates never trigger re-renders.

export const nav = {
  x: 0,
  y: 16,
  z: 58,
  yaw: 0,
  pitch: 0,
  /** current speed, scene units / second */
  speed: 0,
  /** world-space velocity */
  vx: 0,
  vy: 0,
  vz: 0,
  fov: 60,
  /** virtual joystick (-1..1) and vertical buttons (-1, 0, 1) */
  joyX: 0,
  joyY: 0,
  upDown: 0,
  /** pixels moved during the current pointer press — used to tell clicks from drags */
  dragDistance: 0,
  flying: false,
}

export type Nav = typeof nav
