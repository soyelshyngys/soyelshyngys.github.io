import { seededRandom } from './random.js'
import * as T from './lib/three.module.min.js'
import { RoundedBoxGeometry } from './lib/RoundedBoxGeometry.js'

export const pi = Math.PI

export const v = (...args) => new T.Vector3(...args)

export const pbr = (color, roughness = 0.55, metalness = 0.08, rest = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...rest })

export const ink = (color, extra = {}) =>
  new T.MeshBasicMaterial({ color, toneMapped: false, ...extra })

export function put(parent, object, x = 0, y = 0, z = 0) {
  parent.add(object)
  object.position.set(x, y, z)
  return object
}

export function mesh(parent, geometry, material, x, y, z) {
  const object = put(parent, new T.Mesh(geometry, material), x, y, z)
  if (!material.isMeshBasicMaterial) {
    object.castShadow = true
    object.receiveShadow = true
  }
  return object
}

export function box(parent, material, x, y, z, width, height, depth, radius = 0) {
  const geometry = radius
    ? new RoundedBoxGeometry(width, height, depth, 2, radius)
    : new T.BoxGeometry(width, height, depth)
  return mesh(parent, geometry, material, x, y, z)
}

export function cylinder(parent, material, x, y, z, radius, height, baseRadius = radius) {
  const geometry = new T.CylinderGeometry(radius, baseRadius, height, 48)
  return mesh(parent, geometry, material, x, y, z)
}

export function ring(parent, material, x, y, z, radius, thickness) {
  return mesh(parent, new T.TorusGeometry(radius, thickness, 12, 80), material, x, y, z)
}

export function quad(parent, material, x, y, z, width, height) {
  return mesh(parent, new T.PlaneGeometry(width, height), material, x, y, z)
}

export function cord(parent, material, points, radius) {
  const curve = new T.CatmullRomCurve3(points.map((point) => v(...point)))
  const segments = Math.max(20, points.length * 5)
  return mesh(parent, new T.TubeGeometry(curve, segments, radius, 7, false), material)
}

export function texture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'), width, height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

const grainRandom = seededRandom(8542)

export function timber(color = 0xffffff, repeat = 1) {
  const map = texture(1536, 768, (ctx, w, h) => {
    const im = ctx.createImageData(w, h)
    const data = im.data
    const noise = Float32Array.from({ length: 512 * 512 }, () => grainRandom() - 0.5)

    function n(x, y) {
      const i = Math.floor(x)
      const j = Math.floor(y)
      const s = x - i
      const t = y - j
      const a = (j & 511) * 512
      const b = ((j + 1) & 511) * 512
      const k = i & 511
      const l = (i + 1) & 511
      return (
        (noise[a + k] * (1 - s) + noise[a + l] * s) * (1 - t) +
        (noise[b + k] * (1 - s) + noise[b + l] * s) * t
      )
    }

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const g =
          y +
          18 * n(x * 0.002, y * 0.009) +
          4 * n(x * 0.007, y * 0.015) +
          1.3 * n(x * 0.007, y * 0.07) +
          n(x * 0.05, y * 0.5)
        const band = (g + 5 * n(x * 0.001, g * 0.022)) * 0.32
        const k = 4 * (y * w + x)
        const lum =
          28 * n(x * 0.003, g * 0.016) +
          24 * n(x * 0.004, g * 0.22) +
          15 * n(x * 0.011, g * 0.66) +
          9 * n(x * 0.02, g * 2) +
          15 * (grainRandom() - 0.5) -
          Math.pow(0.5 + 0.5 * Math.cos(band), 7) * 12 +
          4 * Math.sin(band * 2)
        const plank = y % 153.6 < 1 ? -22 : ((((y / 153.6) | 0) % 3) - 1) * 5
        data[k] = 134 + lum + plank
        data[k + 1] = 76 + lum * 0.76 + plank
        data[k + 2] = 45 + lum * 0.56 + plank * 0.6
        data[k + 3] = 255
      }
    }
    ctx.putImageData(im, 0, 0)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeat, repeat)
  return pbr(color, 0.59, 0.022, { map, bumpMap: map, bumpScale: 0.00045 })
}

export const fade = texture(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [o, a] of [
    [0, 1],
    [0.25, 0.88],
    [0.5, 0.46],
    [0.75, 0.1],
    [1, 0],
  ]) {
    g.addColorStop(o, 'rgba(255,255,255,' + a + ')')
  }
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})

export function shade(parent, x, y, z, w, h, opacity = 0.75) {
  const s = quad(
    parent,
    ink(0x100911, { map: fade, transparent: true, opacity, depthWrite: false }),
    x,
    y + 0.001,
    z,
    w,
    h,
  )
  s.rotation.x = -pi / 2
  s.renderOrder = 1
  return s
}

export function glow(parent, x, y, z, size, color, opacity) {
  const s = put(
    parent,
    new T.Sprite(
      new T.SpriteMaterial({
        map: fade,
        color,
        transparent: true,
        opacity,
        blending: T.AdditiveBlending,
        toneMapped: false,
        depthWrite: false,
      }),
    ),
    x,
    y,
    z,
  )
  s.scale.setScalar(size)
  return s
}
