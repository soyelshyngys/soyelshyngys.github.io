import { page, heightAt } from './journal.js'
import { pageInk } from './ink.js'
import * as THREE from './lib/three.module.min.js'
import { seededRandom } from './random.js'
import {
  quarterTurn,
  paint,
  warmMetal,
  part,
  group,
  startProp,
  block,
  rod,
  tube,
  texture,
  speckle,
} from './props.js'

function foreEdge() {
  const paper = texture(512, 128, (c, w, h) => {
    const rng = seededRandom(1734)
    c.fillStyle = '#d7b789'
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 21; j++) {
      const y = j * 6.25
      c.fillStyle = 'rgba(117,73,35,' + (0.19 + rng() * 0.5) + ')'
      c.fillRect(0, y, w, 1 + rng() * 1.9)
      c.fillStyle = 'rgba(255,244,213,' + (0.38 + rng() * 0.36) + ')'
      c.fillRect(0, y + 3, w, 1 + rng() * 2)
    }
    const shade = c.createLinearGradient(0, 0, 0, h)
    shade.addColorStop(0, '#fff5d687')
    shade.addColorStop(0.14, '#ffedc400')
    shade.addColorStop(0.72, '#61320a00')
    shade.addColorStop(1, '#41261290')
    c.fillStyle = shade
    c.fillRect(0, 0, w, h)
    speckle(c, w, h, '#52220b2f', 1100, 0.7)
  })
  return paint(0xffffff, 0.88, 0, { map: paper })
}

// Thick, splayed book block with a curved valley at the sewn binding.
export function makeNotebook() {
  const p = startProp('Work journal')
  const leaves = []
  const leather = paint(0x39241c, 0.59)
  const trim = paint(0x301b17, 0.5)
  block(p, leather, 0, 2.4, 0, 332, 4.8, 235, 2)
  block(p, trim, 0, 2, 0, 12, 3.5, 246, 1.4)
  const ribbon = block(p, paint(0x943c22, 0.77), 7, 4.7, 120, 9, 1.4, 30, 0.5)
  ribbon.rotation.order = 'YXZ'
  ribbon.rotation.y = 0.17
  ribbon.rotation.x = 0.21
  const paper = foreEdge()
  const height = heightAt
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const width = page.width + 3.4 - i * 0.62
      const depth = 229.8 - i * 0.83
      const geometry = new THREE.BoxGeometry(width, 2, depth, 42, 1, 2)
      // Distribute segments along the horizontal axis to make the spine soft.
      const att = geometry.getAttribute('position')
      for (let j = 0; j < att.count; j++) {
        const x = att.getX(j)
        const u = 0.5 + (sign * x) / width
        const f = (i + (att.getY(j) > 0 ? 1 : 0)) / 6
        const z = att.getZ(j)
        const bend =
          Math.max(0, Math.abs(z) - depth / 2 + 5) * Math.max(0, 1 - ((1 - u) * width) / 8)
        const edge = Math.max(0, Math.abs(z) - depth * 0.5 + 1)
        const wave = 0.16 * edge * Math.sin(u * 21 + i * 0.8)
        att.setXYZ(j, x - sign * 0.68 * bend, 4.55 + f * (12.5 + height(u)), z + wave)
      }
      geometry.computeVertexNormals()
      part(p, geometry, paper, (sign * width) / 2, 0, 0)
    }
    // Dense upper signature includes the visible fore edge.
    const w = page.width
    const d = page.depth
    const h = 1.25
    const top = new THREE.BoxGeometry(w, h, d, 72, 1, 44)
    const pos = top.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const u = 0.5 + (sign * x) / w
      const corner = Math.max(0, Math.abs(z) - d / 2 + 6)
      pos.setXYZ(
        i,
        x - sign * Math.max(0, 1 - ((1 - u) * w) / 7) * corner * 0.68,
        pos.getY(i) + height(u),
        z,
      )
    }
    top.computeVertexNormals()
    const small = globalThis.matchMedia?.('(pointer:coarse), (max-width: 600px)').matches
    const map = texture(small ? 1000 : 1500, small ? 1400 : 2100, () => {})
    map.anisotropy = 8
    const ink = paint(0xedd3ab, 0.98, 0, { map })
    leaves.push(map)
    const uv = top.getAttribute('uv')
    const normal = top.getAttribute('normal')
    for (let j = 0; j < uv.count; j++) {
      if (normal.getY(j) < 0.5) uv.setXY(j, 0.7, 0.98)
    }
    const shell = part(p, top, ink, (sign * w) / 2, 18 - h / 2, 0)
    shell.name = sign === 1 ? 'Journal notes' : 'Work index'
  }
  // A wire clip hugs the slightly curved outer corner and wraps around the first few sheets.
  const metal = paint(0xba8a50, 0.3, 0.74)
  const wire = [
    [11, -2, 13],
    [10, -2, -1],
    [9, 1, -2],
    [9, 1, 18],
    [9.8, 1, 22],
    [13.2, 1, 23.5],
    [16.8, 1, 22],
    [17.1, 1, 18],
    [15.8, 1, -1],
    [15.2, -1, -2],
    [14, -2, 0],
    [14, -2, 21],
  ]
  const path = []
  for (let j = 1; j < wire.length; j++) {
    const [x, y, z] = wire[j - 1]
    const [a, b, c] = wire[j]
    const n = Math.ceil(Math.hypot(a - x, b - y, c - z) / 3)
    for (let i = 0; i < n; i++) {
      const u = (x + ((a - x) * i) / n) * 0.9
      path.push([
        u - page.width,
        18 + height(1 - u / page.width) + (y + ((b - y) * i) / n) * 0.7,
        z + ((c - z) * i) / n - 112.5,
      ])
    }
  }
  tube(p, metal, path, 0.51, 64)
  const dark = paint(0x171921, 0.22, 0.24)
  const gold = warmMetal()
  const pen = group(p, 81, 37.6, 75)
  pen.rotation.y = 0.186
  pen.scale.setScalar(0.927)
  // Taper and roll the barrel edges to catch the lamp's specular strip.
  const turned = (mat, section) => {
    const shape = new THREE.LatheGeometry(
      section.map(([x, r]) => new THREE.Vector2(r, x)),
      30,
    )
    part(pen, shape, mat).rotation.z = -quarterTurn
  }
  turned(dark, [
    [-58, 0],
    [-58, 5],
    [-57, 5.7],
    [-49, 5.8],
    [-34, 5.6],
    [-25, 5.82],
    [8, 6],
    [8.8, 6.42],
    [62, 6.45],
    [67, 6],
    [70, 4.5],
    [70, 0],
  ])
  turned(gold, [
    [-74.5, 0],
    [-74, 0.78],
    [-72.3, 1.05],
    [-59, 5.46],
    [-57, 5.65],
  ])
  for (const x of [-53, -50, 8, 11.4, 65.4]) {
    rod(pen, gold, x, 0, 0, x < 0 ? 6.02 : x > 60 ? 6.46 : 6.7, x === 8 ? 2.4 : 1.12)
  }
  turned(gold, [
    [67.8, 5.98],
    [69.5, 5.12],
    [70.9, 3.35],
    [71.4, 0],
  ])
  tube(
    pen,
    gold,
    [
      [63, 5, 1],
      [60, 7.7, 1],
      [55, 8, 1],
      [24, 7.4, 1],
      [21, 6.8, 1],
    ],
    1,
    10,
  )
  // The pen's soft contact shadow is already on the page, including the tapered nib.
  pen.traverse((node) => {
    if (node.isMesh) node.userData.inkShadow = true
  })
  p.writeEntry = (index) => {
    leaves.forEach((t, i) => {
      pageInk(t.image, i === 1, index)
      t.needsUpdate = true
    })
  }
  // The desk shadow baker needs only geometry, never font or canvas rasterization.
  if (document.fonts) p.writeEntry(0)
  return p
}
