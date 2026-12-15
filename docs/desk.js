import { sportsWatch } from './watch.js'
import { buildDesktop } from './desk-surface.js'
import { drawProject, drawWallpaper } from './monitor.js'
import { diskStation } from './disks.js'
import * as T from './lib/three.module.min.js'
import {
  pi,
  put,
  mesh,
  pbr,
  ink,
  box,
  cylinder,
  quad,
  cord,
  ring,
  texture,
  glow,
  fade,
} from './materials.js'
import { satin } from './props.js'
import { makeNotebook } from './notebook-model.js'
import { makeHeadphones } from './headphones.js'
import { makeKeyboard, makeMouse } from './keyboard-model.js'
import { makeCoffee, warmCoffee } from './coffee.js'

const dark = pbr(0x14151a, 0.4, 0.35)
const brass = pbr(0xb88251, 0.3, 0.76)

function display(parent) {
  const monitor = put(parent, new T.Group(), -0.447, 0, 0.107)
  const rim = satin(0x68656a, 0.34, 0.86, 0.055)
  const housing = satin(0x1b1c21, 0.59, 0.15, 0.09)
  monitor.rotation.y = 0.11
  box(monitor, housing, 0, 0.008, 0, 0.342, 0.016, 0.183, 0.007)
  box(monitor, rim, 0, 0.006, 0, 0.345, 0.005, 0.184, 0.002)
  box(monitor, housing, 0, 0.16, -0.033, 0.068, 0.302, 0.03, 0.009)
  box(monitor, rim, 0, 0.358, 0, 0.856, 0.49, 0.027, 0.011)
  box(monitor, housing, 0, 0.358, 0.01, 0.854, 0.488, 0.023, 0.01)
  box(monitor, housing, 0, 0.334, -0.025, 0.47, 0.3, 0.035, 0.016)
  mesh(monitor, new T.SphereGeometry(0.0016), ink('#cef6e2'), 0.38, 0.118, 0.022)
  cord(
    monitor,
    dark,
    [
      [0, 0.235, -0.048],
      [0.007, 0.129, -0.066],
      [0.018, 0.05, -0.07],
      [0.069, 0.01, -0.088],
      [0.166, 0.005, -0.123],
      [0.211, -0.149, -0.144],
    ],
    0.004,
  )
  const screenMap = texture(1792, 984, drawWallpaper)
  const panel = quad(monitor, ink(0xffffff, { map: screenMap }), 0, 0.361, 0.0222, 0.837, 0.46)
  const bars = put(
    monitor,
    new T.InstancedMesh(new T.PlaneGeometry(0.00175, 1), ink('#ffce94'), 145),
    0,
    0.17,
    0.0227,
  )
  const aura = quad(
    monitor,
    ink(0xe36f4a, {
      map: fade,
      transparent: true,
      blending: T.AdditiveBlending,
      opacity: 0.29,
      depthWrite: false,
    }),
    0,
    0.17,
    0.0223,
    0.74,
    0.95,
  )
  aura.scale.y = 0.17
  const dummy = new T.Object3D()
  let caseMap
  let loaded = null

  function showProject(project, compact = false) {
    loaded = project
    if (project) {
      caseMap ??= texture(1792, 984, () => {})
      drawProject(caseMap.image, project, compact)
      caseMap.needsUpdate = true
    }
    panel.material.map = project ? caseMap : screenMap
    bars.visible = aura.visible = false
  }

  function animate(t, samples) {
    bars.visible = aura.visible = !loaded && !!samples
    if (!bars.visible) return
    for (let i = 0; i < 145; i++) {
      const q = i / 144
      dummy.position.x = (q - 0.5) * 0.79
      dummy.scale.y = 0.0016 + Math.abs(samples[i]) * 0.077
      dummy.updateMatrix()
      bars.setMatrixAt(i, dummy.matrix)
    }
    bars.instanceMatrix.needsUpdate = true
  }

  animate(0, false)
  return { monitor, panel, animate, showProject }
}

function orbitLamp(parent, orbit) {
  const lamp = put(parent, new T.Group(), -1.024, 0, 0.209)
  if (orbit) {
    // The static housing was exported in world units, including desk height.
    lamp.attach(orbit)
  } else {
    cylinder(lamp, dark, 0, 0.014, 0, 0.117, 0.023, 0.118)
    cylinder(lamp, brass, 0, 0.026, 0, 0.108, 0.002)
    cylinder(lamp, dark, 0, 0.028, 0, 0.106, 0.004)
    cylinder(lamp, brass, 0.066, 0.033, 0.05, 0.013, 0.008)
    cord(
      lamp,
      dark,
      [
        [0, 0.02, 0],
        [0, 0.11, 0],
        [0.014, 0.178, 0.001],
        [0.045, 0.23, 0],
      ],
      0.0095,
    )
  }
  const head = put(lamp, new T.Group(), 0.044, 0.254, 0)
  head.rotation.order = 'ZXY'
  head.rotation.z = 0.666
  head.rotation.x = -1.17
  if (!orbit) ring(head, brass, 0, 0, 0, 0.148, 0.009)
  const strip = ink(0xfff5d9)
  ring(head, strip, 0, 0, 0.004, 0.144, 0.007)
  ring(head, strip, 0, 0, -0.004, 0.144, 0.006)
  const halo = glow(lamp, 0.039, 0.255, 0.028, 0.68, 0xffa44e, 0.37)
  const bloom = []
  for (let j = 0; j < 18; j++) {
    const a = (j / 9) * pi
    bloom.push(glow(head, Math.cos(a) * 0.144, Math.sin(a) * 0.144, 0.011, 0.172, 0xffa13a, 0.17))
  }
  const light = put(lamp, new T.PointLight(0xffb36f, 0.72, 2, 1.6), 0.065, 0.288, 0.026)
  const pool = put(lamp, new T.PointLight(0xffb66a, 0.31, 1.25, 1.8), 0.21, 0.285, 0.235)
  const bright = new T.Color(0xfff7d8)
  const low = new T.Color(0x483732)
  return {
    lamp,
    shine(amount) {
      light.intensity = 0.67 * amount
      pool.intensity = 0.28 * amount
      halo.material.opacity = amount * 0.4
      strip.color.copy(low).lerp(bright, amount)
      for (const flare of bloom) flare.material.opacity = 0.19 * amount
    },
  }
}

export function furniture(scene, register, loader, orbit, sky, watchModel) {
  const table = put(scene, new T.Group(), 0, 0.735, 0)
  buildDesktop(table, loader, sky)
  for (const x of [-1.209, 0.153]) {
    for (const z of [0.036, 0.701]) box(table, dark, x, -0.395, z, 0.046, 0.68, 0.055, 0.007)
    box(table, dark, x, -0.699, 0.366, 0.046, 0.06, 0.7, 0.006)
  }
  const { monitor, panel, animate, showProject } = display(table)
  const { lamp, shine } = orbitLamp(table, orbit)
  const wrist = sportsWatch(table, watchModel)
  register('watch', wrist.watch)
  const phones = put(table, makeHeadphones(), 0.092, 0, 0.23)
  phones.scale.multiplyScalar(1.16)
  const book = put(table, makeNotebook(), -0.264, 0, 0.608)
  book.scale.multiplyScalar(1.16)
  book.rotation.y = 0.075
  const kb = put(table, makeKeyboard(), -0.44, 0, 0.334)
  kb.rotation.y = 0.045
  const mouse = put(table, makeMouse(), -0.119, 0, 0.322)
  mouse.rotation.y = -0.13
  const mug = put(table, makeCoffee(), -1.084, 0, 0.443)
  mug.scale.multiplyScalar(1.23)
  const station = diskStation(table, register)
  const steam = warmCoffee(table)
  register('work', monitor, mouse)
  register('keys', kb)
  register('lamp', lamp)
  register('sound', phones)
  register('book', book)
  register('contact', mug)
  return {
    animate,
    shine,
    showProject,
    steam,
    book,
    station,
    wrist,
    panel,
    keybed: kb.getObjectByName('Sculpted keycaps'),
  }
}
