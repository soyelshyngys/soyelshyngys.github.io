import * as THREE from './lib/three.module.min.js'
import {
  halfTurn,
  quarterTurn,
  tau,
  vec,
  paint,
  part,
  group,
  startProp,
  block,
  round,
  rod,
  texture,
  satin,
} from './props.js'

// Radial sections run from the inside of the cup out to the touch surface.
// The last coordinate is ambient occlusion in the grooves and cloth recess.
function earSection(profile, steps, soft = false) {
  const g = new THREE.LatheGeometry(
    profile.map(([x, r]) => new THREE.Vector2(r, x)),
    steps,
  )
  const { position, uv } = g.attributes
  const colors = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    const j = i % profile.length
    const u = uv.getX(i)
    const a = tau * u
    let [x, r, shade = 1] = profile[j]
    if (soft) {
      // The cover gathers at the retaining lip and on the inner wall. Let
      // the creases die away across the smooth face of the memory foam.
      const tension = THREE.MathUtils.smoothstep(x, -35, -13)
      const phase = 25 * a + 2 * Math.sin(6 * a) + 1.4 * Math.cos(9 * a) + 0.085 * x
      const fold = (0.5 + 0.5 * Math.cos(phase)) ** 4 * tension
      r += (r < 30 ? 1 : -1) * (0.66 * fold + 0.2 * Math.sin(17 * a) * tension)
      x += 0.26 * Math.sin(8 * a) + 0.16 * Math.cos(11 * a)
      shade *= 1 - 0.23 * fold
    }
    // The opening is taller than a scaled copy of the outside ellipse.
    const ry = soft ? r * 1.03 + 8.4 : r * 1.22
    position.setXYZ(i, ry * Math.sin(a), x, r * Math.cos(a))
    colors.fill(shade, i * 3, i * 3 + 3)
    if (soft) uv.setXY(i, u * 5, j / (profile.length - 1))
    else {
      const reach = (r + Math.max(0, 16 - x)) / 48
      uv.setXY(i, reach * Math.sin(a), reach * Math.cos(a))
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  g.computeVertexNormals()
  // Match the normals on the two sides of the texture wrap.
  const normal = g.attributes.normal
  if (!soft) {
    for (let i = 0; i < normal.count; i += profile.length) {
      normal.setXYZ(i, 0, -1, 0)
      normal.setXYZ(i + profile.length - 1, 0, 1, 0)
    }
  }
  for (let i = 0; i < profile.length; i++) {
    const last = i + steps * profile.length
    const n = vec()
      .fromBufferAttribute(normal, i)
      .add(vec().fromBufferAttribute(normal, last))
      .normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
    normal.setXYZ(last, n.x, n.y, n.z)
  }
  return g.rotateZ(-quarterTurn)
}

export function makeHeadphones() {
  const p = startProp('Sony WH-1000XM6')
  const rubber = satin(0x202025, 0.79)
  const seam = paint(0x08090a, 0.9)
  const shell = satin(0x303034, 0.59, 0, 0.052)
  const swivel = satin(0x55545b, 0.4, 0.64, 0.048)
  const copper = paint(0xb78658, 0.34, 0.73)
  const leather = satin(0x272529, 0.69, 0, 0.19)
  const moulding = satin(0x323236, 0.58, 0, 0.047)
  leather.vertexColors = moulding.vertexColors = true
  const pad = earSection(
    [
      [-11, 24, 0.12],
      [-14, 21, 0.15],
      [-21, 20, 0.24],
      [-28, 20.5, 0.47],
      [-32, 22, 0.76],
      [-34.7, 25, 0.96],
      [-35.7, 29],
      [-35.5, 34],
      [-34, 39],
      [-31, 42.5],
      [-28, 43.9],
      [-26.7, 44.1, 0.82],
      [-26, 43.5, 0.32],
      [-25.2, 44.35, 0.77],
      [-22, 44.7],
      [-15, 44.2],
      [-12.5, 43.4, 0.75],
      [-10.8, 42, 0.36],
      [-10, 36, 0.18],
    ],
    88,
    true,
  )
  const cup = earSection(
    [
      [-11, 0, 0.2],
      [-11, 41, 0.25],
      [-10.7, 43.7, 0.36],
      [-9.8, 44.5, 0.66],
      [-8.2, 45],
      [5, 45],
      [9, 44.5],
      [11.6, 43.7],
      [12.7, 42.8, 0.75],
      [12.95, 41.4, 0.19],
      [13.6, 41.35, 0.1],
      [14, 42.4, 0.5],
      [15.6, 42.85],
      [18, 42.2],
      [20, 40.6],
      [21.7, 37],
      [23.4, 29],
      [24.1, 16],
      [24.3, 0],
    ],
    52,
  )
  round(p, seam, 0, 1.6, 0, 58, 3)
  round(p, shell, 0, 5.3, 0, 57, 5.2, 58)
  round(p, rubber, 0, 8.2, 0, 54, 1, 56.9)
  round(p, swivel, 0, 135, 0, 5.6, 254)
  round(p, copper, 0, 11, 0, 7, 4)
  const set = group(p, 0, 0, 0)
  set.rotation.y = 0.65
  block(set, rubber, 0, 253, 0, 38, 11, 48, 5)

  // Sweep the leather headband around the stand. A recessed welt separates
  // the rounded crown from the softer underside, which tapers at the sliders.
  const bandSection = [
    [64, 0],
    [64.8, -7],
    [66.7, -11],
    [69, -12.7],
    [71, -13],
    [71.7, -12.4, 0.28],
    [72.5, -13.3, 0.8],
    [75, -12.9],
    [77.5, -11],
    [78.8, -7],
    [79.2, 0],
  ]
  bandSection.push(
    ...bandSection
      .slice(0, -1)
      .reverse()
      .map(([r, z, c]) => [r, -z, c]),
  )
  const band = new THREE.LatheGeometry(
    bandSection.map(([r, z]) => new THREE.Vector2(r, z)),
    48,
    -1.47,
    2.94,
  )
  const { position, uv } = band.attributes
  const tones = new Float32Array(uv.count * 3)
  for (let i = 0; i < position.count; i++) {
    const [r, z, c = 1] = bandSection[i % bandSection.length]
    const u = uv.getX(i)
    const t = (u - 0.5) * 2.94
    const end = THREE.MathUtils.smoothstep(Math.abs(t), 0.95, 1.47)
    const radius = r + (77 - r) * end * 0.35
    position.setXYZ(i, radius * Math.sin(t), z * (1 - 0.12 * end), radius * Math.cos(t))
    tones.fill(c, i * 3, i * 3 + 3)
    uv.setX(i, u * 4)
  }
  band.setAttribute('color', new THREE.BufferAttribute(tones, 3))
  band.computeVertexNormals()
  part(set, band, leather, 0, 194, 0).rotation.x = -quarterTurn
  const logo = texture(384, 104, (c) => {
    c.fillStyle = '#e5b98a'
    c.textAlign = 'center'
    c.font = 'bold 93px Georgia, serif'
    c.fillText('SONY', 192, 85)
  })
  const type = paint(0xffffff, 0.42, 0.06, { map: logo, alphaTest: 0.23 })
  for (const side of [-1, 1]) {
    const bridge = group(set, side * 74.5, 185, 0)
    bridge.rotation.z = side * 0.04
    block(bridge, swivel, 0, 6, 0, 6.4, 23, 17, 2, 1)
    block(bridge, rubber, 0, 16, 0, 10, 4.6, 23.5, 2)
    block(bridge, shell, 0, -4, 0, 11.6, 19, 24, 4)
    block(bridge, seam, 0, -12, 0, 10.8, 1.3, 23, 0.6, 1)
    const label = part(bridge, new THREE.PlaneGeometry(18, 4.9), type, side * 5.86, -3, 0)
    label.rotation.y = side * quarterTurn
    // Hinge pin across the slider and a short swivelling neck into the cup.
    for (const [m, r, length] of [
      [swivel, 4.7, 23],
      [rubber, 3.6, 23.5],
      [copper, 1.4, 23.8],
    ]) {
      round(bridge, m, 0, -12, 0, r, length, r, 16).rotation.x = quarterTurn
    }
    const neck = group(bridge, 0, -18, -1.5)
    neck.rotation.x = 0.24
    round(neck, rubber, 0, 0, 0, 5.9, 13, 6.4, 24)
    round(neck, copper, 0, -2, 0, 6.4, 1.05, 6.4, 24)
    round(neck, shell, 0, -5, 0, 7.1, 4, 8, 24)
    const ear = group(set, side * 61, 110, 0)
    ear.rotation.z = -0.24
    ear.rotation.x = -0.13
    ear.rotation.y = side * 0.13
    if (side < 0) ear.rotation.y += halfTurn
    part(ear, cup, moulding)
    part(ear, pad, leather)
    const cloth = rod(ear, seam, -12, 0, 0, 26, 3)
    cloth.scale.x = 1.48

    // Mount each control normal to the local surface of the elliptical rim.
    const rim = (x, a) => {
      const mount = group(ear, x, 54.9 * Math.sin(a), 45 * Math.cos(a))
      mount.rotation.x = -Math.atan2(Math.sin(a) / 1.22, Math.cos(a))
      return mount
    }
    for (const a of [0.88, 2.26, -0.11, halfTurn + 0.11]) {
      const mic = rim(5, a)
      block(mic, seam, 0, 0, -0.36, 2.2, 8, 1.2, 0.6, 1)
    }
    if (side < 0) {
      const nc = rim(-1, halfTurn + 0.54)
      const power = rim(-1, halfTurn + 0.93)
      const jack = rim(-1, halfTurn + 1.39)
      block(nc, seam, 0, 0, -0.25, 6.6, 14, 1.6, 0.8, 1)
      block(nc, shell, 0, 0, 0.48, 5.6, 12.8, 2, 1, 1)
      for (const [m, r, z] of [
        [seam, 4.5, 0],
        [shell, 3.8, 1],
      ]) {
        round(power, m, 0, 0, z, r, 1.4, r, 20).rotation.x = quarterTurn
      }
      for (const [m, r, z] of [
        [swivel, 3.3, 0],
        [seam, 2.4, 0.34],
      ]) {
        round(jack, m, 0, 0, z, r, 0.8, r, 20).rotation.x = quarterTurn
      }
    } else {
      const usb = rim(-1, -1.24)
      block(usb, swivel, 0, 0, -0.2, 5.1, 11, 1.45, 0.7, 1)
      block(usb, seam, 0, 0, 0.12, 4.1, 10, 1.1, 0.55, 1)
      block(usb, rubber, 0, 0, 0.55, 1.1, 7, 0.5, 0.23, 1)
    }
  }
  return p
}
