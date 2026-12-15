import { mainRows, navigation, dials } from './keys.js'
import * as THREE from './lib/three.module.min.js'
import {
  quarterTurn,
  tau,
  vec,
  paint,
  warmMetal,
  part,
  group,
  startProp,
  block,
  round,
  rod,
  tube,
  texture,
  satin,
  satinGrain,
} from './props.js'

// Write the scalloped keycaps directly into one indexed mesh. Each row has
// its own pitch. The silkscreen follows the dished surface down to its centre.
function keycaps(assembly, keys) {
  const atlas = texture(2048, 716, (c, w, h) => {
    c.fillStyle = '#1a1a1f'
    c.fillRect(0, 0, w, h)
    c.scale(w / 430, h / 150)
    c.translate(215, 75)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const shifted = {
      1: '!',
      2: '@',
      3: '#',
      4: '$',
      5: '%',
      6: '^',
      7: '&',
      8: '*',
      9: '(',
      0: ')',
      '−': '_',
      '=': '+',
      '[': '{',
      ']': '}',
      ';': ':',
      '’': '"',
      '/': '?',
      ',': '<',
      '.': '>',
      '~': '~',
      '|': '|',
    }
    for (const { key, x, z, width, depth, tint } of keys) {
      c.fillStyle = tint
      c.fillRect(x - width / 2 - 0.7, z - depth / 2 - 0.8, width + 1.4, depth + 1.6)
      if (key === '_') continue
      c.fillStyle = '#fff6df'
      if (shifted[key]) {
        c.font = '500 3.85px Arial, sans-serif'
        c.fillText(shifted[key], x, z - 2.8)
        c.font = '500 4.5px Arial, sans-serif'
        c.fillText(key === '~' ? '`' : key === '|' ? '\\' : key, x, z + 2.3)
      } else {
        c.font =
          '500 ' + (key.length > 3 ? 3.8 : key.length > 1 ? 4.3 : 5.25) + 'px Arial, sans-serif'
        c.fillText(key, x, z)
      }
    }
  })
  atlas.anisotropy = 8
  const positions = []
  const normals = []
  const uv = []
  const grainUV = []
  const tones = []
  const indices = []
  const sections = []
  const n = vec()
  for (const { key, id, x, z, width, depth, row } of keys) {
    const high = [16, 15.4, 14.4, 13.95, 14.1, 14.7][row]
    const slope = [-0.08, -0.1, -0.07, -0.03, 0.015, 0.052][row]
    const dish = key === '_' ? 0 : 0.78
    // Four rings form the skirt and a rolled shoulder. Each edge has
    // seven samples, including the flat transition onto each corner.
    const start = positions.length / 3
    for (const [inset, level, up, tone] of [
      [0, 4.3, 0.13, 0.24],
      [1.12, -1.4, 0.19, 0.72],
      [1.55, -0.38, 0.72, 0.95],
      [2.34, 0, 1, 1],
    ]) {
      const a = width / 2 - inset
      const b = depth / 2 - inset
      const corner = 1.25 - 0.26 * inset
      for (const side of [1, -1]) {
        for (let j = -3; j <= 3; j++) {
          const edge = Math.abs(j) === 3
          const dx = side * (edge ? Math.sign(j) * a : (j * (a - corner)) / 2)
          const dz = side * (edge ? b - corner : b)
          const y = level > 0 ? level : high + level + slope * dz + dish * (dx / a) ** 2
          positions.push(x + dx, y, z + dz)
          const lateral = Math.sqrt(1 - up * up) * (edge ? Math.SQRT1_2 : 1)
          n.set(
            (edge ? Math.sign(dx) * lateral : 0) - (up * 2 * dish * dx) / (a * a),
            up,
            side * lateral - slope * up,
          ).normalize()
          normals.push(n.x, n.y, n.z)
          uv.push(0.5 + (x + dx) / 430, 0.5 - (z + dz) / 150)
          // Unwrap the skirt independently so its grain stays the same
          // size as the top, even on the narrow sides of the spacebar.
          const drop = Math.max(0, high - y)
          grainUV.push((dx + (drop * dx) / a) / 24, (dz + (drop * dz) / b) / 24)
          tones.push(tone, tone, tone)
        }
      }
    }
    for (let k = start; k < start + 42; k++) {
      const next = (k - start) % 14 === 13 ? k - 13 : k + 1
      indices.push(k, next, k + 14, next, next + 14, k + 14)
    }
    const top = start + 42
    for (let j = 0; j < 6; j++) {
      const front = top + j
      const back = top + 13 - j
      indices.push(front, front + 1, back, back, front + 1, back - 1)
    }
    sections.push({ key, id, start, end: positions.length / 3, triangles: indices.length / 3 })
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('uv1', new THREE.Float32BufferAttribute(grainUV, 2))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3))
  geometry.setIndex(indices)
  const plastic = satinGrain.clone()
  plastic.channel = 1
  const caps = paint(0xffffff, 0.65, 0, {
    map: atlas,
    bumpMap: plastic,
    bumpScale: 0.08,
    roughnessMap: plastic,
    vertexColors: true,
  })
  const keybed = part(assembly, geometry, caps)
  keybed.name = 'Sculpted keycaps'
  keybed.userData.sections = sections
}

export function makeKeyboard() {
  const p = startProp('Graphite mechanical keyboard')
  const base = satin(0x424146, 0.46, 0.64, 0.07)
  const recess = paint(0x101113, 0.83)
  block(p, recess, 0, 3, 0, 426, 6, 146, 2)
  block(p, base, 0, 9, 0, 430, 13, 150, 4)
  const assembly = group(p, 0, 18, 0)
  assembly.rotation.x = 0.025
  block(assembly, base, 0, -3.6, 0, 429, 6, 149, 2.4)
  block(assembly, recess, 0, -0.7, 0, 422, 2.4, 142, 1.1)
  const keys = []
  const pitch = 22.1

  function keyRow(layout, start, z, row) {
    let x = start
    for (const { id, key, units } of layout) {
      const w = units * pitch
      if (key) {
        const tint =
          key === 'esc' || key === 'enter'
            ? '#cd7539'
            : !row || units > 1 || key.length > 1
              ? '#30313a'
              : '#4b4c52'
        keys.push({ key, id, x: x + w / 2, z, width: w - 1.65, depth: row ? 20 : 17, row, tint })
      }
      x += w
    }
  }

  mainRows.forEach((layout, i) => keyRow(layout, -203.8, i === 0 ? -59 : -56 + i * 22.4, i))
  navigation.forEach((layout, i) => keyRow(layout, 137, -33.6 + i * 22.4, i + 1))
  keycaps(assembly, keys)

  // Exposed switches sit on the tilted plate, below the lip of every cap.
  // The scene batches these shared parts by material and click action.
  const nylon = paint(0x393a42, 0.63)
  const stem = paint(0xae633c, 0.61)
  const housing = new THREE.BoxGeometry(15.4, 2.2, 15.4)
  const slider = new THREE.BoxGeometry(10, 3.7, 10)
  const corners = housing.attributes.position
  for (let i = 0; i < corners.count; i++) {
    if (corners.getY(i) > 0) {
      corners.setXYZ(i, corners.getX(i) * 0.86, corners.getY(i), corners.getZ(i) * 0.86)
    }
  }
  housing.computeVertexNormals()
  for (const { key, x, z, width } of keys) {
    part(assembly, housing, nylon, x, 1.55, z)
    part(assembly, slider, stem, x, 4.42, z)
    if (width > 40) {
      const span = key === '_' ? 54 : 13.5
      for (const side of [-1, 1]) {
        part(assembly, slider, nylon, x + side * span, 3.4, z).scale.y = 1.65
      }
    }
    // The two tactile ridges sit above the keybed and can be hit first.
    if (key === 'F' || key === 'J') {
      const ridge = block(assembly, nylon, x, 13.95, z + 5, 5.5, 0.85, 1.25, 0.38, 1)
      ridge.userData.control = key
    }
  }
  // Scallops cut into the edges of the three rotary controls.
  const gold = warmMetal()
  const dial = new THREE.CylinderGeometry(7.95, 7.95, 11.9, 56, 1, true).toNonIndexed()
  const rim = dial.attributes.position
  for (let i = 0; i < rim.count; i++) {
    if (Math.round(56 * dial.attributes.uv.getX(i)) % 2) {
      rim.setXYZ(i, rim.getX(i) * 0.94, rim.getY(i), rim.getZ(i) * 0.94)
    }
  }
  dial.computeVertexNormals()
  for (const [i, id] of dials.entries()) {
    const knob = group(assembly, 145 + 20 * i, 0, -58)
    knob.userData.control = id
    part(knob, dial, recess, 0, 6.44, 0)
    round(knob, base, 0, 13.1, 0, 7.5, 1.6, 8, 28)
    block(knob, gold, 0, 14, -4.5, 1.6, 0.4, 4.8, 0.2, 1)
  }
  // Keep these moving details out of the static room batch.
  for (const item of assembly.children) {
    if (!item.userData.control) continue
    item.traverse((child) => {
      if (!child.isMesh) return
      child.userData.imported = true
      child.userData.keyId = item.userData.control
    })
  }
  return p
}

export function makeMouse() {
  const p = startProp('Satin black mouse')
  const base = satin(0x141518, 0.81)
  const body = satin(0x303036, 0.52, 0, 0.15)
  const steel = paint(0x6b6b70, 0.32, 0.76)
  const shape = (mat, start, end, n) => {
    const w = 32
    const rs = 42
    const attr = []
    const uv = []
    const faces = []
    for (let i = 0; i <= n; i++) {
      const a = start + ((end - start) * i) / n
      const r = Math.cos(a)
      const y = 8 + Math.sin(a) * 32
      for (let j = 0; j <= rs; j++) {
        const t = (j / rs) * tau
        const x = Math.cos(t)
        const z = Math.sin(t)
        const curve = (t) => Math.sign(t) * Math.pow(Math.abs(t), 0.77)
        attr.push(
          curve(x) * w * (1 + 0.05 * z) * r,
          Math.max(0, y + (y - 8) * (0.28 * z * r)),
          curve(z) * 59 * r + 9 * (1 - r),
        )
        uv.push((3 * j) / rs, i / n)
        if (i < n && j < rs) {
          const k = i * (rs + 1) + j
          faces.push(k, k + rs + 1, k + 1, k + rs + 1, k + rs + 2, k + 1)
        }
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(attr, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(faces)
    g.computeVertexNormals()
    part(p, g, mat)
  }
  shape(base, -0.21, 0.105, 6)
  shape(body, 0.105, quarterTurn, 21)
  block(p, base, 0, 2, 0, 54, 4, 83, 2)
  const wheel = rod(p, steel, 0, 26, -26, 7, 6)
  wheel.scale.x = 1.05
  for (let i = -2; i <= 2; i++) rod(p, base, i * 1.28, 26, -26, 7.4, 0.48)
  tube(
    p,
    base,
    [
      [0, 11, -58.7],
      [0, 18, -53],
      [0, 24, -44],
      [0, 29, -33],
      [0, 33, -22],
      [0, 38, -8],
    ],
    0.45,
    16,
  )
  return p
}
