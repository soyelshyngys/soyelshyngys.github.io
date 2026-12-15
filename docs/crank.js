import * as T from './lib/three.module.min.js'
import { mergeGeometries } from './lib/BufferGeometryUtils.js'
import { put, mesh, box, pbr, cord } from './materials.js'
import { path, front, lower, upper, rear, pitch, tau, arm, createRide } from './transmission.js'

const alloy = pbr(0xd4d8d9, 0.32, 0.72)
const steel = pbr(0x787e87, 0.32, 0.62)
const black = pbr(0x161a20, 0.34, 0.42)
const forged = pbr(0x434955, 0.31, 0.52)
const grip = pbr(0x0e0f14, 0.59, 0.09)
const coral = pbr(0xff7045, 0.4, 0.15)
const group = (p, x = 0, y = 0, z = 0) => put(p, new T.Group(), x, y, z)
const axle = (p, m, x, y, z, r, d, n = 32) =>
  mesh(p, new T.CylinderGeometry(r, r, d, n), m, x, y, z).rotateX(Math.PI / 2)

function torus(p, m, x, y, z, r, width) {
  return mesh(p, new T.TorusGeometry(r, width, 6, 64), m, x, y, z)
}

function screw(p, x, y, z, s = 1) {
  axle(p, alloy, x, y, z, 0.005, 0.002, 20)
  axle(p, black, x, y, z + s * 0.0012, 0.00295, 0.001, 6)
}

// Merge only within a rigid body. Scene batching must leave all rotation axes intact.
function finish(root, mobile = true) {
  const pools = new Map()
  root.updateMatrixWorld(true)
  for (const m of [...root.children]) {
    if (!m.isMesh || m.isInstancedMesh) continue
    if (!pools.has(m.material)) pools.set(m.material, [])
    const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    pools.get(m.material).push(geo.applyMatrix4(m.matrix))
    m.removeFromParent()
  }
  for (const [material, items] of pools) {
    const m = mesh(root, mergeGeometries(items), material, 0, 0, 0)
    m.userData.imported = true
    m.userData.inkShadow = mobile
    m.castShadow = !mobile
  }
}

function extrude(outline, d) {
  return new T.ExtrudeGeometry(outline, {
    depth: d,
    curveSegments: 4,
    bevelEnabled: false,
  }).translate(0, 0, -d / 2)
}

// Give a large ring a round edge without subdividing every tiny relief hole.
function circle(path, x, y, r, reverse = false) {
  const n = r > 0.04 ? 64 : r > 0.01 ? 16 : 8
  path.moveTo(x + r, y)
  for (let i = 1; i < n; i++) {
    const a = ((reverse ? -tau : tau) * i) / n
    path.lineTo(x + r * Math.cos(a), y + r * Math.sin(a))
  }
  path.closePath()
}

function cut(shape, x, y, r) {
  const hole = new T.Path()
  circle(hole, x, y, r, true)
  shape.holes.push(hole)
}

function cog(parent, mat, n, z, inside, phase = 0, holes = false) {
  const rim = new T.Shape()
  const r = (pitch * n) / tau
  const polar = (angle, r) => [r * Math.cos(angle), r * Math.sin(angle)]
  for (let i = 0; i < n; i++) {
    for (const [part, offset] of [
      [0, -0.0034],
      [0.23, -0.0026],
      [0.36, 0.0027],
      [0.62, 0.0027],
      [0.77, -0.0026],
    ]) {
      const xy = polar((tau * (i + part)) / n, r + offset)
      if (i === 0 && !part) rim.moveTo(...xy)
      else rim.lineTo(...xy)
    }
  }
  rim.closePath()
  cut(rim, 0, 0, inside)
  if (holes) {
    const span = (inside + r - 0.004) * 0.5
    // Leave metal between neighbouring holes on the largest cassette cogs.
    const radius = Math.min((r - inside - 0.005) * 0.36, span * 0.26)
    for (let i = 0; i < 10; i++) cut(rim, ...polar((i * tau) / 10, span), radius)
  }
  const gear = mesh(parent, extrude(rim, 0.0018), mat, 0, 0, z)
  gear.rotation.z = phase
}

function rod(p, m, x, y, xx, yy, z, d, h) {
  const obj = box(
    p,
    m,
    (x + xx) * 0.5,
    (y + yy) * 0.5,
    z,
    Math.hypot(xx - x, yy - y),
    h,
    d,
    d < 0.002 ? 0 : Math.min(d * 0.34, 0.003),
  )
  obj.rotation.z = Math.atan2(yy - y, xx - x)
}

function pedal(root, sign) {
  const p = group(root, sign * arm, 0, sign * 0.1125)
  p.name = sign === 1 ? 'Drive side pedal' : 'Far pedal'
  axle(p, alloy, 0, 0, -0.017 * sign, 0.007, 0.048)
  axle(p, forged, 0, 0, 0, 0.011, 0.058)
  axle(p, steel, 0, 0, 0.03 * sign, 0.0085, 0.004, 8)
  // Open-sided pedal with grippy serrated rails and an anodized leading edge.
  for (const s of [-1, 1]) {
    box(p, black, s * 0.034, 0, 0, 0.015, 0.018, 0.068, 0.004)
    box(p, s === 1 ? coral : steel, s * 0.0417, 0, 0, 0.0014, 0.009, 0.048, 0.0006)
    box(p, forged, 0, 0, s * 0.029, 0.071, 0.014, 0.011, 0.003)
    box(p, steel, 0, 0, s * 0.0346, 0.064, 0.003, 0.0008)
    for (let j = -2; j <= 2; j++) {
      mesh(p, new T.CylinderGeometry(0.0018, 0.0025, 0.0036, 6), alloy, s * 0.034, 0.009, 0.012 * j)
    }
  }
  screw(p, 0.028, 0, 0.0342)
  finish(p)
  return p
}

function crankset(root) {
  const rotor = group(root, front.x, front.y)
  rotor.name = 'Crankset'
  const { r, z } = front
  axle(rotor, steel, 0, 0, 0, 0.0146, 0.161)
  cog(rotor, steel, 34, 0.044, 0.055, 0, true)
  cog(rotor, alloy, front.teeth, z, r - 0.011, front.enter)
  const disc = new T.Shape()
  circle(disc, 0, 0, r - 0.0053)
  cut(disc, 0, 0, r - 0.0245)
  // The cutouts go all the way through the spider, inside the toothed band.
  for (let i = 0; i < 24; i++) {
    cut(disc, 0.0802 * Math.cos((i * tau) / 24), 0.0802 * Math.sin((i * tau) / 24), 0.0036)
  }
  mesh(rotor, extrude(disc, 0.004), forged, 0, 0, z + 0.001)
  torus(rotor, steel, 0, 0, z + 0.003, 0.088, 0.00115)
  torus(rotor, alloy, 0, 0, z + 0.003, 0.0733, 0.00065)
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4 + 0.74
    const x = Math.cos(a)
    const y = Math.sin(a)
    rod(
      rotor,
      black,
      0.009 * x,
      0.009 * y,
      0.08 * x - 0.014 * y,
      0.08 * y + 0.014 * x,
      z + 0.001,
      0.01,
      0.024,
    )
    rod(
      rotor,
      forged,
      0.028 * x - 0.004 * y,
      0.028 * y + 0.004 * x,
      0.076 * x + 0.02 * y,
      0.076 * y - 0.02 * x,
      z + 0.002,
      0.008,
      0.015,
    )
    axle(rotor, black, x * 0.066, y * 0.066, z + 0.002, 0.01, 0.012)
    screw(rotor, x * 0.066, y * 0.066, z + 0.009)
  }
  const pedals = []
  for (const s of [1, -1]) {
    const plate = 0.073 * s
    axle(rotor, black, 0, 0, 0.058 * s, 0.027, 0.02)
    const a = new T.Shape()
    a.moveTo(-0.003, 0.021)
    a.bezierCurveTo(0.046, 0.019, 0.117, 0.012, 0.172, 0.012)
    a.bezierCurveTo(0.19, 0.011, 0.19, -0.012, 0.172, -0.012)
    a.bezierCurveTo(0.126, -0.014, 0.066, -0.013, 0, -0.023)
    a.bezierCurveTo(-0.026, -0.023, -0.031, 0.019, -0.003, 0.021)
    const armShape = new T.ExtrudeGeometry(a, {
      depth: 0.014,
      curveSegments: 10,
      bevelSize: 0.0016,
      bevelThickness: 0.002,
      bevelSegments: 3,
    })
    const beam = mesh(rotor, armShape.translate(0, 0, -0.007), forged, 0, 0, plate)
    beam.rotation.z = s === 1 ? 0 : Math.PI
    rod(
      rotor,
      steel,
      0.026 * s,
      0.011 * s,
      0.153 * s,
      0.007 * s,
      plate + 0.0091 * s,
      0.0012,
      0.0016,
    )
    for (let j = 0; j < 3; j++) {
      const x = (0.136 - j * 0.007) * s
      rod(
        rotor,
        j === 0 ? coral : alloy,
        x,
        -0.008 * s,
        x + 0.004 * s,
        0.003 * s,
        plate + 0.0092 * s,
        0.00075,
        0.0034,
      )
    }
    rod(
      rotor,
      black,
      0.029 * s,
      -0.006 * s,
      0.119 * s,
      -0.004 * s,
      plate + 0.0091 * s,
      0.0015,
      0.006,
    )
    axle(rotor, black, 0, 0, 0.082 * s, 0.016, 0.005)
    torus(rotor, steel, 0, 0, 0.0845 * s, 0.012, 0.001)
    axle(rotor, steel, 0, 0, 0.085 * s, 0.006, 0.001, 6)
    screw(rotor, s * arm, 0, 0.063 * s, -s)
    pedals.push(pedal(rotor, s))
  }
  finish(rotor)
  return { rotor, pedals }
}

function frontGuide(guide) {
  // The two stamped plates flank the chain on its approach to the big ring.
  // Keep the outer wall inside the swept face of the crank arm (z = 64 mm).
  const plate = new T.Shape()
  plate.moveTo(-0.164, 0.375)
  plate.lineTo(-0.158, 0.362)
  plate.quadraticCurveTo(-0.118, 0.376, -0.084, 0.374)
  plate.lineTo(-0.074, 0.379)
  plate.lineTo(-0.083, 0.39)
  plate.quadraticCurveTo(-0.128, 0.397, -0.164, 0.375)
  const slot = new T.Path()
  slot.moveTo(-0.148, 0.373)
  slot.quadraticCurveTo(-0.124, 0.386, -0.096, 0.386)
  slot.lineTo(-0.098, 0.38)
  slot.quadraticCurveTo(-0.124, 0.38, -0.148, 0.37)
  slot.closePath()
  plate.holes.push(slot)
  const cage = new T.ExtrudeGeometry(plate, {
    depth: 0.001,
    curveSegments: 7,
    bevelSize: 0.0005,
    bevelThickness: 0.0004,
    bevelSegments: 2,
  }).translate(0, 0, -0.0005)
  mesh(guide, cage, steel, 0, 0, 0.039)
  mesh(guide, cage, steel, 0, 0, 0.059)
  rod(guide, black, -0.16, 0.363, -0.149, 0.367, 0.049, 0.021, 0.004)
  box(guide, forged, -0.109, 0.392, 0.049, 0.024, 0.009, 0.021, 0.0015)
  mesh(
    guide,
    new T.CylinderGeometry(0.0208, 0.0208, 0.017, 24),
    black,
    -0.13,
    0.421,
    0,
  ).rotation.z = 0.258
  box(guide, black, -0.13, 0.421, 0.026, 0.026, 0.019, 0.022, 0.003).rotation.z = 0.258
  for (const x of [-0.138, -0.122]) {
    rod(guide, forged, x, 0.421, x + 0.013, 0.397, 0.039, 0.014, 0.01)
    axle(guide, black, x, 0.421, 0.042, 0.006, 0.011, 16)
    screw(guide, x, 0.421, 0.048)
  }
  axle(guide, steel, -0.117, 0.398, 0.044, 0.008, 0.021, 16)
  screw(guide, -0.117, 0.398, 0.055)
  cord(
    guide,
    steel,
    [
      [-0.109, 0.337, 0.019],
      [-0.125, 0.382, 0.024],
      [-0.141, 0.424, 0.032],
    ],
    0.001,
  )
}

function derailleur(root) {
  const rearGear = group(root, rear.x, rear.y, rear.z)
  rearGear.name = 'Eleven-speed cassette'
  const cogs = [27, 25, 23, 21, 19, 18, 17, 16, 15, 13, 11]
  cogs.forEach((n, i) => {
    const z = (i - 6) * 0.00385
    cog(
      rearGear,
      i % 2 ? alloy : steel,
      n,
      z,
      0.012,
      i === 6 ? rear.enter + rear.start / rear.r : i * 0.3,
      i < 6,
    )
    axle(rearGear, steel, 0, 0, z, 0.014, 0.0039)
  })
  finish(rearGear)
  const guide = group(root)
  frontGuide(guide)
  const idlers = [lower, upper].map((g) => {
    const p = group(root, g.x, g.y, g.z)
    p.name = 'Jockey wheel'
    cog(p, steel, g.teeth, 0, 0.007, g.enter + (g.sign * g.start) / g.r, true)
    axle(p, black, 0, 0, 0, 0.009, 0.006)
    finish(p)
    for (const s of [-1, 1]) axle(guide, black, g.x, g.y, g.z + 0.006 * s, 0.009, 0.004)
    screw(guide, g.x, g.y, g.z + 0.0085)
    return p
  })
  for (const s of [-1, 1]) {
    const z = lower.z + 0.006 * s
    rod(guide, forged, lower.x, lower.y, upper.x, upper.y, z, 0.003, 0.014)
    rod(
      guide,
      steel,
      lower.x + 0.005,
      lower.y + 0.009,
      upper.x,
      upper.y - 0.01,
      z + 0.0016,
      0.0007,
      0.002,
    )
  }
  axle(guide, black, rear.x, rear.y, 0.078, 0.014, 0.008)
  axle(guide, steel, rear.x, rear.y, 0.083, 0.01, 0.003, 12)
  axle(guide, black, rear.x, rear.y, 0.085, 0.005, 0.002, 6)
  axle(guide, black, rear.x, rear.y - 0.018, 0.066, 0.011, 0.017)
  screw(guide, rear.x, rear.y - 0.018, 0.076)
  // Twin links and pivot pins form the rear derailleur's parallelogram.
  for (const dy of [-0.008, 0.008]) {
    rod(
      guide,
      forged,
      rear.x,
      rear.y - 0.022 + dy,
      upper.x + 0.017,
      upper.y + 0.021 + dy,
      0.066,
      0.014,
      0.011,
    )
  }
  rod(guide, steel, upper.x + 0.017, upper.y + 0.021, upper.x, upper.y, 0.06, 0.017, 0.018)
  axle(guide, black, upper.x + 0.017, upper.y + 0.021, 0.065, 0.013, 0.021, 20)
  screw(guide, upper.x + 0.017, upper.y + 0.021, 0.076)
  axle(guide, black, upper.x, upper.y, 0.053, 0.013, 0.014)
  screw(guide, upper.x, upper.y, 0.062)
  cord(
    guide,
    grip,
    [
      [-0.313, 0.325, 0.045],
      [-0.417, 0.338, 0.061],
      [-0.508, 0.355, 0.092],
      [-0.545, 0.314, 0.089],
      [-0.493, 0.271, 0.069],
      [-0.45, 0.289, 0.067],
    ],
    0.0025,
  )
  rod(guide, steel, -0.472, 0.276, -0.453, 0.287, 0.067, 0.009, 0.009)
  rod(guide, black, -0.468, 0.278, -0.46, 0.283, 0.067, 0.011, 0.011)
  finish(guide, false)
  return [rearGear, ...idlers]
}

function chain(root) {
  // Link centres follow the route by arc length. Orient each pair of plates
  // along the chord between adjacent pins, including the lateral chainline.
  const shape = new T.Shape()
  const a = pitch * 0.5
  const b = 0.00383
  shape.moveTo(-a, b)
  shape.bezierCurveTo(-0.003, b, 0.002, 0.001, a, b)
  shape.absarc(a, 0, b, Math.PI / 2, -Math.PI / 2, true)
  shape.bezierCurveTo(0.002, -0.001, -0.003, -b, -a, -b)
  shape.absarc(-a, 0, b, -Math.PI / 2, Math.PI / 2, true)
  const leaf = extrude(shape, 0.00082)
  const pair = mergeGeometries([
    leaf.clone().translate(0, 0, 0.00228),
    leaf.clone().translate(0, 0, -0.00228),
  ])
  const pins = new T.CylinderGeometry(0.00182, 0.00182, 0.0081, 9).rotateX(Math.PI / 2)
  // Rivet centres share the roller transforms to avoid an extra draw call.
  const rollers = mergeGeometries([
    new T.CylinderGeometry(0.0032, 0.0032, 0.0041, 8),
    new T.CylinderGeometry(0.00095, 0.00095, 0.0084, 6),
  ]).rotateX(Math.PI / 2)

  function repeat(geo, mat, name) {
    const m = new T.InstancedMesh(geo, mat, path.count)
    m.name = name
    m.frustumCulled = false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.userData.imported = true
    m.userData.inkShadow = true
    root.add(m)
    return m
  }

  const plates = repeat(pair, pbr(0xffffff, 0.32, 0.48), 'Moving side plates')
  const studs = repeat(pins, black, 'Chain pins')
  const drums = repeat(rollers, alloy, 'Rollers')
  for (let i = 0; i < path.count; i++) {
    plates.setColorAt(i, new T.Color(i === 2 || i === 58 ? 0xffaf37 : i % 2 ? 0xe3e4e4 : 0x939ba0))
  }
  const matrix = new T.Matrix4()
  const v = new T.Vector3()
  const w = new T.Vector3()
  const mid = new T.Vector3()
  const across = new T.Vector3()
  const normal = new T.Vector3()
  const scale = new T.Vector3()
  return (distance) => {
    path.sample(distance, v)
    for (let i = 0; i < path.count; i++) {
      path.sample(distance + (i + 1) * pitch, w)
      studs.setMatrixAt(i, matrix.makeTranslation(v.x, v.y, v.z))
      drums.setMatrixAt(i, matrix)
      mid.lerpVectors(v, w, 0.5)
      v.subVectors(w, v)
      scale.set(v.length() / pitch, 1, i % 2 ? 1.38 : 1)
      // Preserve the plate face on the return run, including where the chain
      // crosses sideways between the crank and the narrower rear chainline.
      across.set(-v.y, v.x, 0).normalize()
      normal.crossVectors(v.normalize(), across)
      plates.setMatrixAt(i, matrix.makeBasis(v, across, normal).scale(scale).setPosition(mid))
      v.copy(w)
    }
    studs.instanceMatrix.needsUpdate =
      drums.instanceMatrix.needsUpdate =
      plates.instanceMatrix.needsUpdate =
        true
  }
}

export function mountDrive(bike) {
  const root = group(bike)
  root.name = 'Transmission'
  const ride = createRide()
  const { rotor, pedals } = crankset(root)
  const train = derailleur(root)
  const moveChain = chain(root)
  const fly = bike.getObjectByName('Flywheel')
  let lastAngle = null

  function sync() {
    if (fly) fly.rotation.z = -ride.flywheel
    if (ride.angle === lastAngle) return
    lastAngle = ride.angle
    rotor.rotation.z = -ride.angle
    for (const p of pedals) p.rotation.z = ride.angle
    const distance = ride.angle * front.r
    ;[rear, lower, upper].forEach((g, i) => {
      train[i].rotation.z = (-g.sign * distance) / g.r
    })
    moveChain(distance)
    root.updateWorldMatrix(true, true)
  }

  sync()
  return { ride, root, rotor, pedals, sync }
}
