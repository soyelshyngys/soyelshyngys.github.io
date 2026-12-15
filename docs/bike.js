import { seededRandom } from './random.js'
import * as T from './lib/three.module.min.js'
import { bikeComputer } from './bike-computer.js'
import { mountDrive } from './crank.js'
import { makeRacers } from './racer.js'
import { detailBike, hydration } from './finishes.js'
import { binary, model } from './studio.js'
import { pi, put, mesh, box, cylinder, cord, quad, ring, pbr, texture } from './materials.js'

export const setup = {
  x: 1.183,
  z: -0.708,
  yaw: -0.145,
  axle: -0.4902,
  height: 0.33688,
  mat: 0.006,
}

export async function equipment(
  read = binary,
  loadImage = (url) => new T.ImageLoader().loadAsync(url),
) {
  const image = read === binary ? loadImage('./assets/racer-side.webp?v=5d9f53ee8f20') : undefined
  return Promise.all([model('./assets/chassis.bin?v=cd8d8f63b578', read), image])
}

function mat(parent) {
  const grain = texture(1024, 512, (c, w, h) => {
    const image = c.createImageData(w, h)
    const rng = seededRandom(121)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const k = (y * w + x) * 4
        const n = 43 + (rng() - 0.5) * 16 + 3 * Math.sin(y * pi * 0.89)
        image.data[k] = n
        image.data[k + 1] = n + 2
        image.data[k + 2] = n + 7
        image.data[k + 3] = 255
      }
    }
    c.putImageData(image, 0, 0)
    c.strokeStyle = '#17161c'
    c.lineWidth = 3
    c.strokeRect(7, 7, w - 14, h - 14)
    c.lineWidth = 1.1
    c.strokeStyle = '#777984'
    c.setLineDash([2, 2])
    c.strokeRect(8, 8, w - 16, h - 16)
    c.fillStyle = '#df5d19'
    c.fillRect(934, 485, 61, 5)
  })
  const material = pbr(0xffffff, 0.86, 0, { map: grain, bumpMap: grain, bumpScale: 0.00028 })
  const m = box(parent, material, 0.069, setup.mat / 2, 0, 1.778, setup.mat, 0.85, 0.0029)
  m.name = 'Trainer mat'
  // Top-down registration lets the same room shadow map continue across the mat.
  const pos = m.geometry.attributes.position
  const uv = m.geometry.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, 0.5 + pos.getX(i) / 1.778, 0.5 - pos.getZ(i) / 0.85)
  }
  return m
}

function trainer(root) {
  const base = put(root, new T.Group(), setup.axle, setup.mat, 0)
  const y = setup.height
  base.name = 'Direct drive smart trainer'
  const rubber = pbr(0x101115, 0.83, 0)
  const abs = pbr(0x282a2d, 0.46, 0.07)
  const steel = pbr(0x959798, 0.25, 0.86)
  const graphite = pbr(0x292b32, 0.34, 0.64)
  const black = pbr(0x14151a, 0.37, 0.43)
  const orange = pbr(0xff5c15, 0.31, 0.29)
  const axle = (m, x, y, z, r, d, seg = 60) => {
    const o = mesh(base, new T.CylinderGeometry(r, r, d, seg), m, x, y, z)
    o.rotation.x = pi / 2
    return o
  }
  const bolt = (x, y, z) => {
    axle(steel, x, y, z, 0.0046, 0.003, 12)
    axle(rubber, x, y, z + 0.0018, 0.0023, 0.0007, 6)
  }
  // The trainer is cantilevered behind the dropouts.
  axle(steel, 0, y, 0.002, 0.009, 0.16)
  axle(orange, 0, y, -0.064, 0.023, 0.032)
  axle(black, 0, y, -0.089, 0.052, 0.022)
  const fly = [-0.148, 0.206, -0.143]
  const [x0, y0, z0] = fly
  const belt = new T.Shape()
  belt.moveTo(0.062, 0.345)
  belt.bezierCurveTo(0.056, 0.409, -0.015, 0.423, -0.055, 0.384)
  belt.lineTo(-0.248, 0.31)
  belt.bezierCurveTo(-0.386, 0.19, -0.233, -0.017, -0.066, 0.074)
  belt.lineTo(0.03, 0.18)
  belt.lineTo(0.062, 0.345)
  const body = mesh(
    base,
    new T.ExtrudeGeometry(belt, {
      depth: 0.054,
      bevelSize: 0.005,
      bevelThickness: 0.006,
      bevelSegments: 5,
      curveSegments: 24,
    }),
    abs,
    0,
    0,
    -0.144,
  )
  body.name = 'Belt housing'
  axle(black, x0, y0, z0, 0.153, 0.097, 96)
  axle(abs, x0, y0, -0.085, 0.144, 0.02, 96)
  ring(base, graphite, x0, y0, -0.075, 0.137, 0.0044)
  axle(rubber, x0, y0, -0.073, 0.128, 0.006, 88)
  const wheel = put(base, new T.Group(), x0, y0, -0.069)
  wheel.name = 'Flywheel'
  const slat = new T.InstancedMesh(
    new T.BoxGeometry(0.03, 0.004, 0.004),
    pbr(0x585c66, 0.32, 0.52),
    40,
  )
  slat.userData.imported = true
  const dummy = new T.Object3D()
  for (let i = 0; i < 40; i++) {
    const a = (i * 2 * pi) / 40
    dummy.position.set(0.109 * Math.cos(a), 0.109 * Math.sin(a), -0.001)
    dummy.rotation.z = a + 0.29
    dummy.updateMatrix()
    slat.setMatrixAt(i, dummy.matrix)
    slat.setColorAt(i, new T.Color(i === 0 || i === 1 ? 0xffae81 : 0xffffff))
  }
  wheel.add(slat)
  const dot = box(wheel, orange, 0.108, 0, 0.001, 0.017, 0.004, 0.002)
  dot.userData.imported = dot.userData.inkShadow = true
  axle(abs, x0, y0, -0.068, 0.094, 0.01)
  ring(base, orange, x0, y0, -0.063, 0.09, 0.0027)
  // A machined lip frames the moving cooling fins.
  for (const [radius, depth] of [
    [0.127, -0.069],
    [0.085, -0.063],
  ]) {
    mesh(base, new T.TorusGeometry(radius, 0.0011, 6, 64), steel, x0, y0, depth)
  }
  for (let i = 0; i < 6; i++) {
    bolt(x0 + 0.134 * Math.cos((i * pi) / 3), y0 + 0.134 * Math.sin((i * pi) / 3), -0.069)
  }
  axle(graphite, 0, y, -0.078, 0.05, 0.009)
  for (const x of [-0.105, 0.112]) {
    box(base, black, x, 0.029, -0.021, 0.051, 0.05, x < 0 ? 0.635 : 0.456, 0.007)
    for (const s of [-1, 1]) {
      const z = s * (x < 0 ? 0.317 : 0.235) - 0.021
      box(base, rubber, x, 0.027, z, 0.089, 0.054, 0.064, 0.01)
      box(base, orange, x, 0.052, z, 0.056, 0.002, 0.006, 0.0008)
      mesh(base, new T.CylinderGeometry(0.013, 0.014, 0.005, 24), graphite, x, 0.055, z)
      mesh(base, new T.CylinderGeometry(0.009, 0.009, 0.004, 6), steel, x, 0.058, z)
      mesh(base, new T.CylinderGeometry(0.004, 0.004, 0.001, 6), rubber, x, 0.0603, z)
    }
  }
  for (const [x, angle] of [
    [0.06, 0.29],
    [-0.042, -0.45],
  ]) {
    box(base, graphite, x, 0.171, -0.125, 0.05, 0.303, 0.047, 0.009).rotation.z = angle
    bolt(x, 0.057, -0.099)
  }
  box(base, abs, -0.014, 0.066, -0.119, 0.25, 0.068, 0.079, 0.014)
  const mark = texture(512, 174, (c, w) => {
    c.fillStyle = '#f8f7f3'
    c.font = 'italic 900 130px Arial, sans-serif'
    c.textAlign = 'center'
    c.fillText('ZWIFT', w / 2, 132, 485)
  })
  quad(base, pbr(0xffffff, 0.49, 0, { map: mark, alphaTest: 0.45 }), x0, y0, -0.062, 0.151, 0.051)
  const led = mesh(
    base,
    new T.SphereGeometry(0.0027, 12, 6),
    pbr(0x6ae9fe, 0.24, 0, { emissive: 0x409dff, emissiveIntensity: 2 }),
    -0.192,
    0.073,
    -0.072,
  )
  led.name = 'Bluetooth indicator'
  // Low voltage lead drops to the mat and runs back to the window sill.
  cord(
    base,
    rubber,
    [
      [-0.108, 0.088, -0.168],
      [-0.066, 0.049, -0.24],
      [-0.038, 0.007, -0.313],
      [-0.12, 0.004, -0.38],
      [-0.196, 0.002, -0.455],
      [-0.26, -0.003, -0.635],
      [-0.37, -0.003, -0.819],
    ],
    0.0028,
  )
}

function fittings(bike) {
  const aluminum = pbr(0xb6bec4, 0.25, 0.75)
  const carbon = pbr(0x20252c, 0.39, 0.44)
  // Centre each adjuster on the joint between the brake housing and bare wire.
  const up = new T.Vector3(0, 1, 0)
  for (const [joint, axis] of [
    [
      [0.38, 0.714, 0.047],
      [-0.25, 1, -0.08],
    ],
    [
      [-0.269, 0.673, 0.047],
      [0.89, 1, -0.24],
    ],
  ]) {
    const barrel = put(bike, new T.Group(), ...joint)
    barrel.quaternion.setFromUnitVectors(up, new T.Vector3(...axis).normalize())
    mesh(barrel, new T.CylinderGeometry(0.004, 0.006, 0.009, 16), carbon, 0, 0.008, 0)
    mesh(barrel, new T.CylinderGeometry(0.006, 0.006, 0.008, 12), aluminum, 0, 0, 0)
    mesh(barrel, new T.CylinderGeometry(0.0065, 0.0065, 0.002, 6), carbon, 0, -0.003, 0)
  }
  const hub = put(bike, new T.Group(), 0.49018, 0.34288, 0)
  for (const [z, r, depth, n, m] of [
    [0.057, 0.012, 0.009, 24, carbon],
    [0.063, 0.009, 0.004, 12, aluminum],
    [0.066, 0.005, 0.003, 6, carbon],
  ]) {
    mesh(hub, new T.CylinderGeometry(r, r, depth, n), m, 0, 0, z).rotation.x = pi / 2
  }
  // Place the valve between neighbouring spokes, on the rim's alignment marks.
  const valve = put(hub, new T.Group())
  valve.rotation.z = 0.41 - pi / 2
  cylinder(valve, pbr(0xbba478, 0.26, 0.68), 0, 0.246, 0, 0.0031, 0.027)
  mesh(valve, new T.CylinderGeometry(0.0055, 0.0055, 0.004, 8), aluminum, 0, 0.255, 0)
  cylinder(valve, carbon, 0, 0.232, 0, 0.0042, 0.012)
}

export function installEquipment(scene, register, [model, shoe]) {
  const root = put(scene, new T.Group(), setup.x, 0, setup.z)
  root.rotation.y = setup.yaw
  root.name = 'Training area'
  const bike = put(root, new T.Group(), 0, 0, 0)
  mat(bike)
  trainer(bike)
  // The source's axle centres are at z = 3.281 and -2.846. The right side
  // of the frame faces the room and the tyre sits on the mat.
  const mount = put(bike, new T.Group(), 0.03481, setup.mat + 0.00563, 0)
  mount.rotation.y = -pi / 2
  mount.scale.setScalar(0.16)
  mount.add(model)
  model.name = 'Carbon aero road bike'
  detailBike(model, bike)
  hydration(bike)
  fittings(bike)
  root.drive = mountDrive(bike)
  const { sync } = root.drive
  root.drive.computer = bikeComputer(bike, root.drive, setup.height)
  root.drive.sync = () => {
    sync()
    root.drive.computer.sync()
  }
  register('bike', bike)
  const pair = makeRacers(shoe)
  pair.name = 'Running shoes'
  pair.traverse((o) => {
    if (o.isMesh) o.userData.imported = true
  })
  root.add(pair)
  register('run', pair)
  return root
}
