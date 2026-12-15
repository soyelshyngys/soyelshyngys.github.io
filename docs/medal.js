import { seededRandom } from './random.js'
// Working in a 320 × 396 die with Y down lets the cutouts, feather tips,
// enamel and back engraving all register to the same cast edge.
import * as T from './lib/three.module.min.js'
import { pi, put, mesh, pbr, texture } from './materials.js'
import { enamel, mdot } from './enamel.js'
import { ribbonMaterial } from './ribbon.js'

const { sin, cos } = Math
const scale = 0.00035
const cx = 320
const cy = 554
const smooth = T.MathUtils.smoothstep
const mirror = ([x, y]) => [640 - x, y]
const reflected = (pts) => pts.slice().reverse().map(mirror)

function spline(points) {
  const curve = new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, 0)))
  return (t) => {
    const p = curve.getPointAt(T.MathUtils.clamp(t, 0, 1))
    return [p.x, p.y]
  }
}

// Each row of pinions grows outward from the next. The outer row also
// controls the scalloped metal contour, right around the upturned wing.
const rows = [
  [
    [339, 593],
    [359, 588],
    [383, 578],
    [405, 564],
    [426, 546],
    [444, 526],
    [457, 502],
    [463, 477],
    [460, 452],
    [449, 426],
    [432, 406],
    [415, 397],
    [393, 397],
    [370, 402],
  ],
  [
    [336, 569],
    [366, 560],
    [395, 542],
    [418, 521],
    [429, 500],
    [431, 477],
    [422, 456],
    [407, 444],
    [396, 442],
  ],
  [
    [335, 552],
    [357, 546],
    [383, 531],
    [402, 511],
    [411, 490],
    [409, 468],
    [397, 447],
  ],
  [
    [332, 527],
    [354, 520],
    [375, 506],
    [389, 489],
    [396, 465],
    [396, 445],
  ],
].map(spline)
const counts = [33, 24, 21]

function mould() {
  const side = [
    [401, 396],
    [402, 371],
    [400, 364],
    [394, 359],
    [387, 358],
  ]
  const edge = []
  for (let i = 0; i < counts[0]; i++) {
    const [x, y] = rows[0]((i + 0.5) / counts[0])
    const [a, b] = rows[0](i / counts[0])
    const [d, e] = rows[0]((i + 1) / counts[0])
    // Small radiused notches in the cast silhouette between feather tips.
    const normal = Math.atan2(e - b, d - a) + pi / 2
    edge.push(
      [a + cos(normal) * 2, b + sin(normal) * 2],
      [(a + x) / 2 + cos(normal) * 4, (b + y) / 2 + sin(normal) * 4],
      [x + cos(normal) * 4.6, y + sin(normal) * 4.6],
      [(d + x) / 2 + cos(normal) * 4, (e + y) / 2 + sin(normal) * 4],
    )
  }
  // The fan overlaps the shoulder of the pyramid. Only its outermost
  // scallops are on the die perimeter.
  const outline = [
    [320, 749],
    [413, 747],
    [420, 745],
    [425, 738],
    [446, 738],
    [453, 734],
    [455, 727],
    [454, 700],
    [463, 695],
    [466, 689],
    [464, 677],
    [473, 675],
    [478, 670],
    [477, 665],
    [413, 562],
    ...edge.filter(([x, y]) => x >= 411 && y < 561),
  ]
  const right = [...outline, ...side]
  const polygon = (points, Shape = T.Path) =>
    new Shape(points.map(([x, y]) => new T.Vector2(x - cx, cy - y)))
  const die = polygon([...right, ...reflected(right).slice(0, -1)], T.Shape)
  // One open window through the loop and around the central roundel.
  const inner = [
    [389, 373],
    [389, 393],
    [374, 396],
    [367, 400],
    [367, 405],
    [375, 413],
    [383, 422],
    [389, 437],
    [391, 449],
    [391, 460],
    [388, 471],
    [384, 479],
    [381, 481],
  ]
  for (let i = 0; i <= 36; i++) {
    const a = -0.22 + (i * (pi / 2 + 0.22)) / 36
    inner.push([320 + 59 * cos(a), 468 - 59 * sin(a)])
  }
  die.holes.push(polygon([...inner, ...reflected(inner).slice(1)]))
  const slot = [
    [353, 602],
    [380, 609],
    [381, 616],
    [412, 616],
    [389, 581],
    [371, 590],
    [362, 597],
    [353, 596],
    [346, 593],
  ]
  // The talons touch the bar, splitting each negative space in two.
  const notch = [
    [336, 616],
    [355, 616],
    [353, 613],
    [346, 611],
    [336, 601],
  ]
  for (const cut of [slot, notch]) {
    die.holes.push(polygon(cut), polygon(reflected(cut)))
  }
  return die
}

const shape = mould()

export function medalShadow(c) {
  c.save()
  c.translate(0, -0.052)
  c.rotate(0.017)
  c.scale(scale, scale)
  c.beginPath()
  for (const contour of [shape, ...shape.holes]) {
    const [start, ...rest] = contour.getPoints()
    c.moveTo(start.x, start.y)
    for (const p of rest) c.lineTo(p.x, p.y)
    c.closePath()
  }
  c.fill('evenodd')
  c.restore()
  c.lineWidth = 0.043
  for (const s of [-1, 1]) {
    c.beginPath()
    c.moveTo(s * 0.008, 0.258)
    c.bezierCurveTo(s * 0.055, 0.195, 0, 0.104, 0, 0.015)
    c.stroke()
  }
}

function surface(draw) {
  // Front and back share the same planar UV layout.
  return texture(1020, 1224, (c) => {
    c.scale(3, 3)
    c.translate(-150, -350)
    const brass = c.createLinearGradient(178, 391, 465, 725)
    for (const [t, color] of [
      [0, '#f1c786'],
      [0.22, '#ffe1a3'],
      [0.5, '#d9a665'],
      [0.63, '#ffe3ab'],
      [0.74, '#f6c78a'],
      [0.83, '#ffe2a1'],
      [1, '#d39b53'],
    ]) {
      brass.addColorStop(t, color)
    }
    c.fillStyle = brass
    c.fillRect(150, 350, 340, 408)
    const rnd = seededRandom(754)
    for (let i = 0; i < 23000; i++) {
      c.fillStyle = i % 2 ? '#fff6df44' : '#5227082e'
      c.fillRect(150 + rnd() * 340, 350 + rnd() * 408, 0.2 + 0.7 * rnd(), 0.2 + 0.35 * rnd())
    }
    c.lineCap = c.lineJoin = 'round'
    draw(c)
  })
}

function front(c) {
  // Slight oxidation in the valleys between feathers. Leave the shoulder
  // flat where the wing meets the black enamel on the plinth.
  c.fillStyle = '#d29a56'
  for (const s of [-1, 1]) {
    c.save()
    c.translate(320, 0)
    c.scale(s, 1)
    c.beginPath()
    c.moveTo(0, 533)
    c.bezierCurveTo(36, 527, 85, 501, 77, 444)
    c.lineTo(49, 401)
    c.lineTo(129, 405)
    c.lineTo(151, 481)
    c.bezierCurveTo(142, 534, 68, 588, 12, 595)
    c.lineTo(0, 601)
    c.fill()
    c.restore()
  }
  c.save()
  c.shadowColor = '#fff4bf'
  c.shadowOffsetY = 3.2
  c.shadowBlur = 1.3
  enamel(c, '#151116')
  c.restore()
  c.beginPath()
  c.arc(320, 468, 55.5, 0, pi * 2)
  const dark = c.createLinearGradient(270, 440, 366, 496)
  for (const [t, col] of [
    [0, '#080712'],
    [0.34, '#1e1b1e'],
    [0.68, '#0b0a10'],
    [1, '#1c1721'],
  ]) {
    dark.addColorStop(t, col)
  }
  c.fillStyle = dark
  c.fill()
  c.save()
  c.translate(320, 468)
  c.fillStyle = '#ffd896'
  mdot(c)
  c.restore()
}

function engraving(c) {
  // Only the front is visible in the references. Keep the room's custom
  // three-discipline engraving on the reverse, fitted to the new outline.
  c.strokeStyle = c.fillStyle = '#30231c'
  c.shadowColor = '#fff0c6'
  c.shadowOffsetY = 2
  const line = (weight, x, y, ...points) => {
    c.beginPath()
    c.moveTo(x, y)
    c.lineWidth = weight
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    c.stroke()
  }
  const circle = (x, y, r, w = 0) => {
    c.beginPath()
    c.arc(x, y, r, 0, pi * 2)
    if (w) {
      c.lineWidth = w
      c.stroke()
    } else c.fill()
  }
  c.textAlign = 'center'
  circle(320, 468, 51.5, 1.8)
  circle(320, 468, 48, 0.8)
  c.beginPath()
  c.arc(320, 454, 13, pi, 2 * pi)
  c.fill()
  for (let i = 0; i <= 8; i++) {
    const a = (i * pi) / 8
    line(1.6, 320 + cos(a) * 17, 454 - sin(a) * 17, 320 + cos(a) * 23, 454 - sin(a) * 23)
  }
  line(1.8, 291, 458, 349, 458)
  line(1, 303, 462, 337, 462)
  c.font = '900 21px Arial,sans-serif'
  c.fillText('EGYPT', 320, 483, 78)
  c.font = 'bold 14px Arial,sans-serif'
  c.fillText('2026', 320, 500)
  // Fine cut lines fan away from the central roundel.
  for (const side of [-1, 1]) {
    c.save()
    c.translate(320, 0)
    c.scale(side, 1)
    for (let j = 0; j < 5; j++) {
      c.lineWidth = j === 0 || j === 4 ? 1.4 : 0.8
      c.beginPath()
      c.moveTo(8 + j * 2, 539 + 11 * j)
      c.bezierCurveTo(72 + j * 6, 526 + 12 * j, 112 + j * 10, 464 + 7 * j, 66 + j * 9, 411 + j * 3)
      c.stroke()
    }
    line(2, 84, 575, 137, 665, 116, 665)
    c.restore()
  }
  c.font = '900 13px Arial,sans-serif'
  c.fillText('SWIM    •    BIKE    •    RUN', 320, 641, 178)
  line(1, 218, 647, 422, 647)
  line(1, 218, 696, 422, 696)
  c.save()
  c.translate(320, 686)
  c.scale(0.39, 0.39)
  circle(-141, -42, 13)
  line(14, -211, -15, -168, -44, -206, -75, -228, -57)
  for (const y of [-6, 15]) {
    c.beginPath()
    c.lineWidth = 8
    for (let i = -54; i <= 54; i++) c.lineTo(-175 + i, y + 6 * sin((i * pi) / 18))
    c.stroke()
  }
  circle(-39, -4, 24, 7)
  circle(39, -4, 24, 7)
  circle(16, -78, 12)
  line(12, 3, -61, -20, -39, 3, -23, -5, 13)
  line(10, 3, -61, 20, -39, 31, -39)
  line(7, 39, -4, 26, -36)
  circle(198, -81, 13)
  line(16, 185, -49, 166, -22, 202, -11, 218, 16)
  line(14, 166, -22, 150, 7, 122, -4)
  line(11, 148, -45, 166, -62, 205, -35, 224, -51)
  c.restore()
  for (const [x, km] of [
    [252, '1.9'],
    [320, '90'],
    [388, '21.1'],
  ]) {
    c.font = '900 16px Arial,sans-serif'
    c.fillText(km + ' km', x, 716, 57)
  }
  c.font = 'bold 12px Arial,sans-serif'
  c.fillText('F I N I S H E R', 320, 737)
}

// Index the whole relief as one mesh. A curved cross section and the
// ridge along each feather catch the environment at different angles.
function relief() {
  const coords = []
  const indices = []
  const colors = []
  const uv = []

  function feather(a, b, width, z, height, bow = 0, side = 1, quill = true) {
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const length = Math.hypot(dx, dy)
    const start = coords.length / 3
    const n = length > 24 ? 10 : 7
    const m = quill ? 10 : 6
    for (let i = 0; i <= n; i++) {
      const t = (1 - cos((pi * i) / n)) * 0.5
      const arch = sin(pi * t)
      const w = width * (0.024 + 0.976 * arch ** 0.36) * (0.72 + 0.4 * t)
      for (let j = 0; j <= m; j++) {
        const u = (j * 2) / m - 1
        const ridge = quill && j === m / 2 ? 0.16 : 0
        const d = (bow * arch + w * u) / length
        const x = a[0] + dx * t - dy * d
        const y = a[1] + dy * t + dx * d
        const k = Math.sqrt(1 - u * u) * arch ** 0.32
        const glow = 0.38 + 0.62 * Math.min(1, k * 1.6)
        coords.push((x - cx) * side, cy - y, z + height * k * (1 + ridge))
        colors.push(glow, 0.655 * glow, 0.278 * glow)
        uv.push((x - 150) / 340, 1 - (y - 350) / 408)
        if (!i || !j) continue
        const q = start + i * (m + 1) + j
        if (side === -1) indices.push(q, q - m - 1, q - 1, q - 1, q - m - 1, q - m - 2)
        else indices.push(q, q - 1, q - m - 1, q - 1, q - m - 2, q - m - 1)
      }
    }
  }

  for (const s of [-1, 1]) {
    counts.forEach((n, row) => {
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n
        const tip = rows[row](t)
        const base = rows[row + 1](t * 0.96)
        const width = [5.84, 4.68, 4.12][row]
        feather(
          base,
          tip,
          width,
          6 + row * 1.45,
          [4.3, 3.7, 3.15][row],
          [1.8, 1.4, 0.6][row] - smooth(t, 0.63, 1) * 5,
          s,
        )
      }
    })
    // Scaled leading edge curling up and around the central crest.
    for (let i = 0; i < 18; i++) {
      const a = rows[3](i / 18)
      const b = rows[3]((i + 1) / 18)
      feather([a[0] - 0.6, a[1] - 1], [b[0] + 1.3, b[1] + 0.6], 3.5, 9.8, 2.8, 0.5, s, false)
    }
    feather([324, 602], [335, 654], 4.55, 6.35, 4.5, -2.8, s)
    feather([332, 580], [352, 609], 5, 6.4, 5, 0.8, s)
    feather([346, 604], [378, 612], 3.8, 6.2, 3.8, -2, s)
    for (const i of [0, 1, 2]) {
      feather([358 + 7 * i, 608], [364 + 7 * i, 621 - i], 2.7, 6.5, 2.8, -1.3, s, false)
    }
  }
  feather([320, 596], [320, 649], 5.5, 7, 5.4)
  feather([320, 522], [320, 605], 17, 7.3, 8)
  for (const s of [-1, 1]) {
    feather([330, 527], [323, 603], 3.1, 10, 3, -7.2, s)
    for (let i = 0; i < 7; i++) {
      const y = 544 + i * 6.6
      feather([320, y], [329, y + 8], 2.5, 13, 3, -1, s, false)
    }
  }
  // The falcon faces left. A small curled beak and folded mantle.
  feather([328, 546], [314, 533], 8, 13, 5, 3, 1, false)
  feather([318, 533], [309, 542], 3.2, 13, 4, 3, 1, false)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function cast(medal) {
  const body = put(medal, new T.Group())
  body.scale.setScalar(scale)
  const edge = new T.ExtrudeGeometry(shape, {
    depth: 10,
    bevelSegments: 3,
    bevelSize: 1.3,
    bevelThickness: 1.45,
  })
  edge.translate(0, 0, -5)
  // The two caps have separate designs. Draw just the rim from the extrusion.
  const bevel = edge.groups[1]
  edge.setDrawRange(bevel.start, bevel.count)
  const bright = pbr(0xffd48a, 0.26, 0.82, { envMapIntensity: 1.86 })
  mesh(body, edge, bright).name = 'Bevel and pierced edges'
  const face = new T.ShapeGeometry(shape)
  const { position, uv } = face.attributes
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (position.getX(i) + cx - 150) / 340, 1 - (cy - position.getY(i) - 350) / 408)
  }
  for (const s of [1, -1]) {
    const map = surface(s === 1 ? front : engraving)
    const metal = pbr(0xffffff, 0.365, 0.59, {
      map,
      bumpMap: map,
      bumpScale: 0.46,
      envMapIntensity: 1.75,
    })
    const plate = mesh(body, face, metal, 0, 0, s * 6.45)
    plate.name = s === 1 ? 'Enamel face' : 'Engraved splits'
    if (s < 0) plate.rotation.y = pi
  }
  for (const [r, t] of [
    [57.3, 1.75],
    [50.5, 0.91],
  ]) {
    mesh(body, new T.TorusGeometry(r, t, 8, 96), bright, 0, cy - 468, 6.7)
  }
  const satin = texture(128, 128, (c, w, h) => {
    c.fillStyle = '#fff'
    c.fillRect(0, 0, w, h)
    const rnd = seededRandom(320)
    c.fillStyle = '#56412528'
    for (let i = 0; i < 1800; i++) c.fillRect(w * rnd(), h * rnd(), 1, 1)
  })
  const gilt = pbr(0xffffff, 0.345, 0.74, { vertexColors: true, map: satin, envMapIntensity: 1.58 })
  mesh(body, relief(), gilt).name = 'Falcon relief'
}

// The two layers of the ribbon meet under the hanger bar. During a turn,
// rotate each cross section a little less as it approaches the fixed peg.
function lanyard(peg, hinge, medal) {
  const material = ribbonMaterial()
  const p = new T.Vector3()
  const width = 132 * scale
  const bar = (cy - 365.5) * scale
  const r = 0.0044
  const layers = [1, -1].map((side) => {
    const panel = new T.PlaneGeometry(1, 1, 10, 56)
    const strap = mesh(peg, panel, material)
    strap.name = side > 0 ? 'Finisher ribbon' : 'Ribbon return'
    const { position, uv } = panel.attributes
    const pin = new T.Vector3()
    // Concentrate four rows of vertices under the bar where the fabric
    // bends most sharply. The rest of the strap drapes up to the peg.
    for (let i = 0; i < uv.count; i++) {
      const row = Math.round(uv.getY(i) * 56)
      uv.setY(i, row < 4 ? row * 0.00625 : 0.025 + ((row - 4) / 52) * 0.975)
    }
    return () => {
      pin
        .set(0, bar, 0)
        .applyQuaternion(medal.quaternion)
        .applyQuaternion(hinge.quaternion)
        .add(hinge.position)
      for (let i = 0; i < position.count; i++) {
        const u = uv.getX(i)
        const v = uv.getY(i)
        const t = Math.max(0, (v - 0.025) / 0.975)
        const fold = (Math.min(1, v / 0.025) * pi) / 2
        const spread = smooth(t, 0.13, 0.72) * (1 - smooth(t, 0.72, 1) * 0.7)
        const twist = medal.rotation.y * (1 - smooth(t, 0.09, 0.97))
        const span = (u - 0.5) * width * (1 - 0.38 * t ** 6)
        const z = side * (r * sin(fold) + 0.0024 * spread) + 0.0023 * sin(pi * u) * sin(pi * t)
        const x = span + side * 0.026 * spread
        p.set(x, -r * cos(fold), z)
        p.applyAxisAngle(roll, medal.rotation.z * (1 - t))
        p.applyAxisAngle(vertical, twist)
        p.applyAxisAngle(lateral, hinge.rotation.x * (1 - t))
        p.x += pin.x * (1 - t)
        p.y += pin.y * (1 - t) + 0.003 * t + 0.006 * (u - 0.5) * side * sin(pi * t)
        p.z += pin.z * (1 - t) + 0.003 * sin(7 * t) * sin(pi * t)
        position.setXYZ(i, p.x, p.y, p.z)
      }
      position.needsUpdate = true
      panel.computeVertexNormals()
      panel.computeBoundingSphere()
    }
  })
  return () => layers.forEach((update) => update())
}

const roll = new T.Vector3(0, 0, 1)
const vertical = new T.Vector3(0, 1, 0)
const lateral = new T.Vector3(1, 0, 0)

export function medallion(group, contact) {
  const peg = put(group, new T.Group(), 0, 0.258, 0.015)
  const hinge = put(peg, new T.Group(), 0, -0.31, 0)
  const medal = put(hinge, new T.Group())
  medal.name = 'Finisher medal'
  medal.rotation.z = 0.017
  cast(medal)
  const drape = lanyard(peg, hinge, medal)
  drape()
  peg.traverse((o) => {
    if (o.isMesh) o.userData.imported = o.userData.inkShadow = true
  })
  let lift = 0
  let turn = 0
  return {
    update(dt, inspecting, flip, reduced) {
      const nextLift = inspecting ? 1 : 0
      const nextTurn = inspecting && flip ? 1 : 0
      if ((lift === nextLift && turn === nextTurn) || (!reduced && dt <= 0)) return false
      const approach = (value, target, step) =>
        reduced ? target : value + T.MathUtils.clamp(target - value, -step, step)
      lift = approach(lift, nextLift, dt * 1.7)
      turn = approach(turn, nextTurn, dt * 1.95)
      const reach = smooth(lift, 0, 1)
      peg.rotation.x = -0.221 * reach
      hinge.rotation.x = 0.146 * reach
      medal.rotation.y = pi * smooth(turn, 0, 1) * smooth(reach, 0.39, 0.85) - 0.012 * reach
      medal.rotation.z = 0.017 * (1 - reach)
      drape()
      contact.material.opacity = 1 - 0.94 * reach
      return true
    },
  }
}
