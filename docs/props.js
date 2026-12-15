import { seededRandom } from './random.js'
import * as THREE from './lib/three.module.min.js'
import { RoundedBoxGeometry } from './lib/RoundedBoxGeometry.js'

// Tabletop objects are drafted in millimetres, and scaled to metres as a unit.
export const halfTurn = Math.PI
export const quarterTurn = halfTurn / 2
export const tau = halfTurn * 2
export const vec = (...coordinates) => new THREE.Vector3(...coordinates)

export const paint = (color, roughness = 0.64, metalness = 0, options = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...options })

export const warmMetal = () => paint(0xc59a54, 0.28, 0.64)

export function part(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

export function group(parent, x = 0, y = 0, z = 0) {
  const assembly = new THREE.Group()
  assembly.position.set(x, y, z)
  parent?.add(assembly)
  return assembly
}

export function startProp(label) {
  const model = group()
  model.name = label
  model.scale.setScalar(0.001)
  return model
}

export function block(parent, material, x, y, z, width, height, depth, radius = 1, segments = 2) {
  const geometry = new RoundedBoxGeometry(width, height, depth, segments, radius)
  return part(parent, geometry, material, x, y, z)
}

export function round(
  parent,
  material,
  x,
  y,
  z,
  radius,
  height,
  baseRadius = radius,
  segments = 40,
) {
  const geometry = new THREE.CylinderGeometry(radius, baseRadius, height, segments)
  return part(parent, geometry, material, x, y, z)
}

export function rod(parent, material, x, y, z, radius, length, baseRadius = radius) {
  const shaft = round(parent, material, x, y, z, radius, length, baseRadius, 32)
  shaft.rotation.z = -quarterTurn
  return shaft
}

export function tube(parent, material, points, radius, segments = 24) {
  const path = new THREE.CatmullRomCurve3(points.map((point) => vec(...point)))
  return part(parent, new THREE.TubeGeometry(path, segments, radius, 10, false), material)
}

export function texture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  context.lineCap = 'round'
  context.lineJoin = 'round'
  draw(context, width, height)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// Red holds the stipple height, green the local roughness. Mip filtering
// blends this down to a satin finish at the main room's viewing distance.
function stipple() {
  const size = 128
  const data = new Uint8Array(size * size * 2)
  const rng = seededRandom(4120)
  for (let i = 0; i < data.length; i += 2) {
    const grain = rng() + rng() - 1
    data[i] = 128 + grain * 120
    data[i + 1] = 218 - grain * 24 + (rng() - 0.5) * 22
  }
  const tile = new THREE.DataTexture(data, size, size, THREE.RGFormat)
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping
  tile.magFilter = THREE.LinearFilter
  tile.minFilter = THREE.LinearMipmapLinearFilter
  tile.generateMipmaps = true
  tile.needsUpdate = true
  return tile
}

export const satinGrain = stipple()

export function satin(color, roughness, metalness = 0, bumpScale = 0.12) {
  return paint(color, roughness, metalness, {
    bumpMap: satinGrain,
    roughnessMap: satinGrain,
    bumpScale,
  })
}

export function speckle(context, width, height, color, count, size, seed = 2003) {
  const random = seededRandom(seed)
  context.fillStyle = color
  for (let i = 0; i < count; i++) {
    context.beginPath()
    context.arc(random() * width, random() * height, 0.25 + random() ** 3 * size, 0, tau)
    context.fill()
  }
}
