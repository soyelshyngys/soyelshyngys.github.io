import { seededRandom } from './random.js'
import * as T from './lib/three.module.min.js'
import { mergeGeometries } from './lib/BufferGeometryUtils.js'
import { pi, mesh, pbr, ink, box, cylinder, quad, texture } from './materials.js'

// Work in millimetres, then weld each material's parts to a single rigid
// assembly. The pivot and all exported dimensions are in room metres.
function finish(parts, name, moving = false) {
  const root = new T.Group()
  const batches = new Map()
  root.name = name
  parts.scale.setScalar(0.001)
  parts.updateMatrixWorld(true)
  for (const obj of parts.children) {
    const m = obj.material
    if (!batches.has(m)) batches.set(m, [])
    const g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry
    g.applyMatrix4(obj.matrixWorld)
    batches.get(m).push(g)
  }
  for (const [m, parts] of batches) {
    const obj = mesh(root, parts.length === 1 ? parts[0] : mergeGeometries(parts), m, 0, 0, 0)
    if (moving) {
      obj.userData.imported = true
      obj.userData.inkShadow = true
      obj.userData.disk = true
      obj.castShadow = false
    }
  }
  return root
}

function sticker(project, index) {
  const map = texture(1024, 640, (c, w, h) => {
    const random = seededRandom(713 + index * 91)
    const paper = c.createLinearGradient(0, 0, w, h)
    paper.addColorStop(0, '#f8edcc')
    paper.addColorStop(0.6, '#fff8df')
    paper.addColorStop(1, '#eddbbc')
    c.fillStyle = paper
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#302f39'
    c.fillRect(0, 0, w, 76)
    c.fillStyle = project.color
    c.fillRect(0, 0, 208, 76)
    c.fillStyle = '#fff8df'
    c.font = 'bold 43px monospace'
    c.textAlign = 'right'
    c.fillText('2HD   1.44 MB', w - 35, 54)
    c.font = 'bold 46px monospace'
    c.fillStyle = '#1f2230'
    c.textAlign = 'center'
    c.fillText('SB / 0' + (index + 1), 104, 55, 184)
    c.fillStyle = '#8099a08a'
    for (const y of [172, 422, 540]) c.fillRect(27, y, w - 54, 3)
    c.save()
    c.translate(w * 0.5, h * 0.63)
    c.rotate(-0.026 + random() * 0.026)
    c.font = '600 110px Caveat, cursive'
    const penWidth = c.measureText(project.disk).width
    c.scale(Math.min(2.78, (w - 78) / penWidth), 2.74)
    c.fillStyle = c.strokeStyle = '#131f43'
    c.lineWidth = 0.92
    c.strokeText(project.disk, 0, 0)
    c.fillText(project.disk, 0, 0)
    c.restore()
    // Paper flecks, rubbed corners and a short tear at the perforation.
    for (let j = 0; j < 8200; j++) {
      c.fillStyle = random() > 0.46 ? '#632b1418' : '#fffde946'
      c.fillRect(random() * w, random() * h, random() * 4, random() * 2)
    }
    c.fillStyle = '#45362133'
    for (let j = 0; j < 120; j++) c.fillRect(j * 9, h - random() * 5, 4, 6)
  })
  return pbr(0xffffff, 0.88, 0.005, { map, emissive: 0x31302c, emissiveMap: map })
}

function windowCut(shape, x, y, w, h) {
  const path = new T.Path()
  path.moveTo(x - w / 2, y - h / 2)
  path.lineTo(x + w / 2, y - h / 2)
  path.lineTo(x + w / 2, y + h / 2)
  path.lineTo(x - w / 2, y + h / 2)
  path.closePath()
  shape.holes.push(path)
}

function face(parts, mat, shape, y, thickness, bevel) {
  const g = new T.ExtrudeGeometry(shape, {
    depth: thickness - 2 * bevel,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 1,
    curveSegments: 3,
  })
  g.rotateX(-pi / 2)
  return mesh(parts, g, mat, 0, y - thickness / 2 + bevel, 0)
}

let steel
let stamp

function shutter() {
  if (steel) return steel
  const brush = texture(256, 256, (c, w, h) => {
    const rng = seededRandom(43)
    c.fillStyle = '#e4e2df'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 420; i++) {
      c.fillStyle = rng() > 0.5 ? '#fff6d927' : '#20242d22'
      c.fillRect(rng() * w - w * 0.45, rng() * h, w * (0.6 + rng()), 1)
    }
  })
  steel = pbr(0xe5e2dd, 0.31, 0.69, { map: brush })
  return steel
}

export function makeDisk(project, index) {
  const disk = new T.Group()
  const shell = pbr(project.color, 0.52, 0.025)
  const dark = pbr(0x242328, 0.49, 0.14)
  const silver = shutter()
  const tint = pbr(new T.Color(project.color).multiplyScalar(0.34), 0.6, 0.03)
  const body = new T.Shape()
  body.moveTo(-43, 46.84)
  body.lineTo(37, 46.84)
  body.lineTo(44.84, 39)
  body.lineTo(44.84, -45.3)
  body.quadraticCurveTo(44.84, -46.84, 43.3, -46.84)
  body.lineTo(-43.3, -46.84)
  body.quadraticCurveTo(-44.84, -46.84, -44.84, -45.3)
  body.lineTo(-44.84, 45)
  body.quadraticCurveTo(-44.84, 46.84, -43, 46.84)
  windowCut(body, -41, -39, 4.3, 8.6)
  windowCut(body, 41, -39, 4.3, 5.4)
  for (const side of [-1, 1]) face(disk, shell, body, 0.804 * side, 1.5, 0.16)
  face(disk, tint, body, 0, 0.13, 0)
  // Write protect slider, registration holes and tightly rolled shutter.
  box(disk, dark, -41, 0, 40.8, 4.2, 2.8, 4.75, 0.3)
  for (let i = 0; i < 3; i++) box(disk, tint, -41, 1.45, 40 + i, 3, 0.19, 0.24)
  box(disk, tint, 3.5, 1.58, -29.86, 54, 0.08, 33)
  box(disk, shell, 4, 1.61, -29.7, 52, 0.08, 32)
  const gate = new T.Shape()
  gate.moveTo(-22.5, 46.94)
  gate.lineTo(22.5, 46.94)
  gate.lineTo(22.5, 17)
  gate.quadraticCurveTo(22.5, 15, 20.5, 15)
  gate.lineTo(-20.5, 15)
  gate.quadraticCurveTo(-22.5, 15, -22.5, 17)
  gate.closePath()
  windowCut(gate, -12.4, 30.7, 11, 26)
  for (const side of [-1, 1]) {
    const leaf = face(disk, silver, gate, side * 1.737, 0.126, 0.04)
    const { position, uv } = leaf.geometry.attributes
    for (let j = 0; j < uv.count; j++) {
      uv.setXY(j, position.getX(j) / 45 + 0.5, (-position.getZ(j) - 15) / 32)
    }
  }
  box(disk, silver, 0, 0, -46.92, 45, 3.52, 0.15)
  box(disk, dark, 17, 1.762, -44, 4, 0.065, 1.8)
  cylinder(disk, dark, 0, -1.59, 1.5, 14, 0.12)
  cylinder(disk, silver, 0, -1.703, 1.5, 12.6, 0.18)
  box(disk, dark, 0, -1.787, 1.5, 4, 0.02, 4)
  box(disk, dark, 7, -1.787, 5, 3, 0.02, 5).rotation.y = 0.67
  for (const x of [-39.6, 39.6]) {
    cylinder(disk, dark, x, 1.6, -9.8, 1.42, 0.12)
    cylinder(disk, silver, x, 1.661, -9.8, 1.06, 0.12)
    for (const angle of [0.4, 1.97]) {
      box(disk, dark, x, 1.733, -9.8, 1.54, 0.04, 0.24).rotation.y = angle
    }
  }
  stamp ??= pbr(0xffffff, 0.67, 0, {
    alphaTest: 0.45,
    map: texture(512, 256, (c) => {
      c.fillStyle = '#181922'
      c.font = 'italic 900 179px Arial, sans-serif'
      c.textAlign = 'center'
      c.fillText('HD', 256, 183, 394)
      c.fillRect(58, 204, 393, 19)
    }),
  })
  quad(disk, stamp, -34, 1.675, -35, 16, 8).rotation.x = -pi / 2
  for (const sign of [-1, 1]) {
    box(disk, tint, 37 + 1.22 * sign, 1.61, -34, 0.84, 0.16, 4.75).rotation.y = sign * 0.58
  }
  box(disk, tint, 37, 1.61, -31, 0.84, 0.16, 5.1)
  box(disk, tint, 0, 1.577, 17.8, 75, 0.11, 53, 0.048)
  quad(disk, sticker(project, index), 0, 1.72, 17.9, 73.9, 51.4).rotation.x = -pi / 2
  return finish(disk, project.disk + ' · 3.5 inch floppy', true)
}

export function makeDrive() {
  const chassis = new T.Group()
  const led = ink(0x98d78a)
  const silver = pbr(0xd9d6cc, 0.34, 0.49)
  const face = pbr(0xccc9bd, 0.47, 0.23)
  const black = pbr(0x181719, 0.69, 0.12)
  const gap = pbr(0x08090b, 0.91, 0.01)
  const steel = pbr(0x837f77, 0.4, 0.56)
  const rubber = pbr(0x23242a, 0.86, 0.03)
  // The front halves and two short side pillars leave a 98 x 9 mm tunnel.
  // Its rear stop is 120 mm behind the bezel, beyond a fully loaded disk.
  for (const x of [-84, 84]) for (const z of [-77, 77]) cylinder(chassis, rubber, x, 2, z, 10, 4)
  box(chassis, black, 0, 6, 0, 203, 5, 192, 2.2)
  box(chassis, silver, 0, 30.5, -1.5, 210.7, 46, 198, 3.4)
  box(chassis, silver, 0, 77.42, -1.5, 211, 26.84, 198, 3.4)
  box(chassis, gap, 0, 59, -59.5, 207, 15, 80, 1)
  box(chassis, gap, 0, 52.8, 37, 202, 2.5, 117)
  box(chassis, gap, 0, 65.2, 37, 202, 2.5, 117)
  for (const side of [-1, 1]) {
    box(chassis, silver, side * 101.5, 59, -1, 8, 21, 190, 2)
    box(chassis, gap, side * 76, 59, 35, 54, 15, 121, 2)
    for (let i = 0; i < 21; i++) {
      box(chassis, black, side * 105.36, 28, -79 + i * 5, 0.28, 21, 2.55)
    }
  }
  // Shadow gap around the removable bezel, eject key and power switch.
  box(chassis, black, 0, 33, 96.9, 203, 42, 4, 1)
  box(chassis, black, 0, 75, 96.9, 203, 21, 4, 1)
  box(chassis, face, 0, 33, 98.55, 201, 42.8, 3.6, 1.36)
  box(chassis, face, 0, 75, 98.55, 201, 22.8, 3.6, 1.36)
  for (const side of [-1, 1]) {
    box(chassis, black, side * 75.5, 59, 97, 53, 14, 3)
    box(chassis, face, side * 74.75, 59, 98.55, 51.5, 13.6, 3.6, 1)
  }
  box(chassis, black, 38, 41, 99.95, 24, 8, 0.92, 0.42)
  box(chassis, steel, 38, 41, 100.11, 22.3, 6.4, 0.68, 0.36)
  for (let i = -4; i <= 4; i++) box(chassis, black, 38 + i * 1.5, 41, 100.44, 0.46, 3, 0.12)
  box(chassis, gap, -44, 41, 100.18, 12, 4, 0.49, 0.3)
  box(chassis, led, -44, 41, 100.44, 10, 2.2, 0.12)
  for (const [r, m, z] of [
    [7.9, black, 100.34],
    [6.75, steel, 100.39],
    [6, face, 100.43],
  ]) {
    cylinder(chassis, m, 81, 33, z, r, 0.06).rotation.x = pi / 2
  }
  cylinder(chassis, black, 81, 33, 100.47, 1.1, 0.06).rotation.x = pi / 2
  const marking = texture(768, 128, (c, w) => {
    c.fillStyle = '#353639'
    c.font = '600 86px monospace'
    c.textAlign = 'center'
    c.fillText('3.5"  2HD', w / 2, 94)
  })
  quad(
    chassis,
    pbr(0xffffff, 0.6, 0.02, { map: marking, alphaTest: 0.45 }),
    -74,
    59,
    100.5,
    39,
    6.5,
  )
  for (let j = 0; j < 5; j++) box(chassis, black, -73, 31 + 2.4 * j, 100.42, 34, 0.96, 0.16)
  for (let j = 0; j < 17; j++) box(chassis, black, (j - 8) * 6.4, 90.88, -72, 3.1, 0.24, 23)
  return { root: finish(chassis, '3.5 inch disk workstation'), led }
}
