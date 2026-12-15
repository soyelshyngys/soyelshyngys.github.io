import * as T from './lib/three.module.min.js'
import { put, pbr, texture, mesh, box, cord } from './materials.js'
import { route } from './print-path.js'

function card(c, w, h) {
  c.fillStyle = '#efdfbd'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#162f42'
  c.fillRect(12, 12, w - 24, h - 24)
  c.fillStyle = '#f25c31'
  c.fillRect(34, 34, 85, 9)
  c.font = '900 condensed 143px Archivo'
  c.fillStyle = '#ffedcf'
  c.fillText('100', 31, 172)
  c.font = '900 condensed 55px Archivo'
  c.fillText('KM', 225, 172)
  c.font = '34px VT323'
  c.fillText('ULTRA  /  2024', 39, 214)
  c.save()
  c.translate(314, 31)
  c.strokeStyle = '#74edd6'
  c.lineWidth = 5
  c.lineJoin = c.lineCap = 'round'
  c.stroke(new Path2D(route))
  c.restore()
  c.fillStyle = '#ffc36d'
  c.font = '600 44px Caveat'
  c.fillText('Shyngys Baizhan', 37, 270)
}

export function keepsakes(scene, register) {
  if (typeof Path2D === 'undefined') return
  const print = put(scene, new T.Group(), 2.02, 1.096, -1.508)
  print.name = '100 km route print'
  print.rotation.z = -0.047
  const paper = new T.PlaneGeometry(0.351, 0.167, 12, 10)
  const pos = paper.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const low = (0.083 - pos.getY(i)) / 0.167
    pos.setZ(i, 0.004 * low * low + 0.005 * Math.pow(pos.getX(i) / 0.176, 4) * low)
  }
  paper.computeVertexNormals()
  mesh(print, paper, pbr(0xffffff, 0.84, 0, { map: texture(656, 312, card) }), 0, 0, 0)
  const tape = pbr(0xe7bd79, 0.8, 0.03)
  for (const s of [-1, 1]) {
    box(print, tape, s * 0.128, 0.08, 0.001, 0.053, 0.026, 0.001).rotation.z = s * 0.31
  }
  register('ultra', print)

  // Power follows the trainer base to the wall, with slack above the mat.
  const cable = pbr(0x171824, 0.56, 0.16)
  cord(
    scene,
    cable,
    [
      [0.628, 0.15, -0.825],
      [0.64, 0.043, -0.91],
      [0.62, 0.013, -1.035],
      [0.54, 0.009, -1.18],
      [0.43, 0.004, -1.23],
      [0.27, 0.005, -1.287],
      [0.16, 0.065, -1.42],
      [0.16, 0.115, -1.442],
    ],
    0.0037,
  )
  box(scene, cable, 0.16, 0.111, -1.455, 0.033, 0.034, 0.054, 0.006)
}
