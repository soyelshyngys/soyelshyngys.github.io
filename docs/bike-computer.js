import * as T from './lib/three.module.min.js'
import { box, cylinder, mesh, put, quad, pbr, ink, texture, v, pi } from './materials.js'
import { tau } from './transmission.js'

// One elevation sample per 1/60th of the public Sharm track. Keep the full
// replay lazy. The equipment test checks these against the race export.
export const sharm = {
  distance: '91.21 km',
  split: '3:42:13',
  profile: [
    8, 49, 73, 76, 90, 104, 109, 116, 101, 90, 73, 59, 55, 64, 79, 94, 103, 111, 107, 98, 88, 77,
    85, 77, 91, 86, 86, 87, 91, 76, 75, 79, 92, 99, 105, 110, 100, 81, 63, 54, 55, 66, 82, 95, 111,
    110, 104, 96, 86, 80, 80, 95, 90, 89, 83, 93, 74, 82, 63, 24, 3,
  ],
}

function cradle(bike) {
  const bridge = put(bike, new T.Group(), 0.402, 0.977, 0)
  bridge.name = 'Aero bar bridge'
  const rubber = pbr(0x16171a, 0.67, 0.02)
  const alloy = pbr(0x474f55, 0.29, 0.74)
  // Clamps sit on the two taped extensions where they bend inwards.
  for (const side of [-1, 1]) {
    const band = put(bridge, new T.Group(), 0, 0, side * 0.036)
    band.rotation.set(0, 0.21 * side, 0.09)
    for (const [material, r, w] of [
      [rubber, 0.0118, 0.018],
      [alloy, 0.0126, 0.014],
    ]) {
      cylinder(band, material, 0, 0, 0, r, w).rotation.z = pi / 2
    }
    cylinder(bridge, alloy, 0, 0.015, side * 0.036, 0.004, 0.003)
    mesh(bridge, new T.CylinderGeometry(0.0018, 0.0018, 0.0006, 6), rubber, 0, 0.0165, side * 0.036)
  }
  box(bridge, rubber, 0, 0.011, 0, 0.019, 0.007, 0.084, 0.003)
  cylinder(bridge, alloy, 0, 0.018, 0, 0.013, 0.01)
  cylinder(bridge, rubber, 0, 0.024, 0, 0.0145, 0.008)
  const unit = put(bridge, new T.Group(), 0, 0.036, 0)
  unit.name = 'Cycling computer'
  // Read upright from the saddle. Screen X points to the rider's right.
  const angle = (16 * pi) / 180
  const s = Math.sin(angle)
  const c = Math.cos(angle)
  unit.quaternion.setFromRotationMatrix(
    new T.Matrix4().makeBasis(v(0, 0, 1), v(c, s, 0), v(-s, c, 0)),
  )
  const bezel = pbr(0x0a1016, 0.19, 0.12)
  const orange = pbr(0xf65a26, 0.5, 0.12)
  box(unit, rubber, 0, 0, -0.001, 0.06, 0.094, 0.016, 0.0056)
  box(unit, alloy, 0, 0, 0.004, 0.0604, 0.0944, 0.003, 0.0014)
  box(unit, bezel, 0, 0, 0.0068, 0.0596, 0.0936, 0.0042, 0.002)
  for (const side of [-1, 1]) {
    for (const y of [-0.018, 0.012]) {
      box(unit, rubber, side * 0.0302, y, -0.0009, 0.002, 0.014, 0.005, 0.001)
      box(
        unit,
        side === 1 && y < 0 ? orange : alloy,
        side * 0.0313,
        y,
        -0.0009,
        0.0013,
        0.011,
        0.0033,
        0.0006,
      )
    }
    box(unit, rubber, 0.015 * side, -0.0472, 0, 0.014, 0.002, 0.005, 0.001)
  }
  // Small ambient light sensor in the bezel and a debossed speaker grille.
  cylinder(unit, alloy, 0, 0.043, 0.0089, 0.0014, 0.0003).rotation.x = pi / 2
  for (let i = -2; i <= 2; i++) {
    box(unit, rubber, 0.003 * i, -0.043, 0.00895, 0.0013, 0.0018, 0.00018)
  }
  return unit
}

function paint(c, rpm, metres, gold) {
  const fg = '#eaf6f4'
  const muted = '#a4c3cb'
  const bg = '#0d1820'
  const accent = gold ? '#ffd16a' : '#65ede2'

  function label(str, x, y, size, color = fg, align = 'left') {
    c.fillStyle = color
    c.font = 'bold ' + size + 'px Arial, sans-serif'
    c.textAlign = align
    c.fillText(str, x, y)
  }

  c.fillStyle = bg
  c.fillRect(0, 0, 256, 400)
  c.fillStyle = accent
  c.fillRect(0, 0, 256, 41)
  label('TRAINER', 13, 29, 22, bg)
  if (gold) {
    c.fillStyle = bg
    c.beginPath()
    c.moveTo(154, 30)
    c.lineTo(170, 8)
    c.lineTo(186, 30)
    c.fill()
    label('70.3', 242, 29, 23, bg, 'right')
  } else {
    for (let i = 0; i < 4; i++) c.fillRect(206 + 10 * i, 26 - i * 5, 6, 5 + i * 5)
  }
  for (let i = 0; i < 24; i++) {
    c.fillStyle = rpm > i * 5 ? accent : '#34454b'
    c.fillRect(9 + i * 10, 51, 7, 14)
  }
  label(rpm, 128, 160, 111, fg, 'center')
  label('CADENCE  /  RPM', 128, 187, 19, accent, 'center')
  c.fillStyle = '#364856'
  c.fillRect(10, 201, 236, 2)
  label('RIDE', 12, 236, 19, muted)
  label(
    metres < 1000 ? metres + ' m' : (metres / 1000).toFixed(2) + ' km',
    244,
    237,
    30,
    fg,
    'right',
  )
  c.fillStyle = '#364856'
  c.fillRect(10, 251, 236, 2)
  label('SHARM  /  2026', 128, 281, 21, accent, 'center')
  c.beginPath()
  c.moveTo(9, 350)
  sharm.profile.forEach((z, i) =>
    c.lineTo(9 + (238 * i) / (sharm.profile.length - 1), 350 - z * 0.47),
  )
  c.lineTo(247, 350)
  c.fillStyle = gold ? '#664427' : '#154c54'
  c.fill()
  c.strokeStyle = accent
  c.lineWidth = 3
  c.stroke()
  label(sharm.distance, 11, 385, 22)
  label(sharm.split, 245, 385, 22, fg, 'right')
}

export function bikeComputer(bike, drive, radius) {
  const unit = cradle(bike)
  const map = texture(256, 400, () => {})
  const screen = quad(unit, ink(0xffffff, { map }), 0, 0, 0.00905, 0.0512, 0.08)
  screen.name = 'Trainer LCD'
  const { ride } = drive
  const initial = ride.angle
  let rpm
  let metres
  let unlocked

  function sync() {
    // The flywheel angle includes coasting. Reverse cranking cannot propel it.
    const distance = Math.floor(ride.flywheel * radius)
    // Sum of absolute travel and signed travel equals twice the forward travel.
    const forward = (ride.turns + (ride.angle - initial) / tau) / 2
    const gold = forward >= 7 - 1e-8
    if (rpm === ride.rpm && metres === distance && unlocked === gold) return
    rpm = ride.rpm
    metres = distance
    unlocked = gold
    paint(map.image.getContext('2d'), rpm, metres, unlocked)
    map.needsUpdate = true
  }

  sync()
  // A stop on leaving the bike can occur without a final drivetrain step.
  screen.onBeforeRender = sync
  return {
    screen,
    sync,
    get rpm() {
      return rpm
    },
    get metres() {
      return metres
    },
    get unlocked() {
      return unlocked
    },
  }
}
