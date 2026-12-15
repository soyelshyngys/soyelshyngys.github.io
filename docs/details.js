import { seededRandom } from './random.js'
// Hand-built room props. Scene units are metres. Custom surface grids keep
// the goggle seals, ribbon folds and leaves smooth at close viewing distances.
import * as T from './lib/three.module.min.js'
import { medallion, medalShadow } from './medal.js'
import { pi, put, mesh, pbr, ink, box, cylinder, quad, cord, texture } from './materials.js'

const tau = pi * 2
const { sin, cos } = Math

function grid(parent, mat, n, m, at) {
  const g = new T.PlaneGeometry(1, 1, n, m)
  const { position, uv } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = at(uv.getX(i), uv.getY(i))
    position.setXYZ(i, x, y, z)
  }
  g.computeVertexNormals()
  return mesh(parent, g, mat, 0, 0, 0)
}

function disc(p, m, x, y, z, r, h) {
  const d = cylinder(p, m, x, y, z, r, h)
  d.rotation.x = pi / 2
  return d
}

function grain(c, w, h, count, seed) {
  const random = seededRandom(seed)
  for (let i = 0; i < count; i++) {
    c.fillStyle = random() < 0.5 ? '#fff0db33' : '#1b080c45'
    c.fillRect(random() * w, random() * h, 1 + random() * 1.32, 0.6 + random())
  }
}

function goggles(parent, rubber, brass) {
  const seal = pbr(0x2b3641, 0.36, 0.14)
  // A curved polar lens with a wider temple than nose. Color bands simulate
  // mirrored multilayer coatings. Real environment reflections follow the eye.
  const coat = texture(512, 256, (c, w, h) => {
    const g = c.createLinearGradient(6, 0, 45, h)
    for (const [x, col] of [
      [0, '#1b3456'],
      [0.14, '#37719d'],
      [0.31, '#39ebf1'],
      [0.42, '#0693d5'],
      [0.61, '#224693'],
      [0.88, '#50296c'],
      [1, '#812958'],
    ]) {
      g.addColorStop(x, col)
    }
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
  })
  const mirror = pbr(0xffffff, 0.115, 0.6, { map: coat, envMapIntensity: 2.55 })
  const set = put(parent, new T.Group(), 0.154, -0.039, 0.007)
  set.rotation.z = 0.078
  for (const s of [-1, 1]) {
    const lens = put(set, new T.Group(), s * 0.034, 0, 0)
    lens.rotation.set(-0.08, s * 0.23, s * 0.117)
    const lensPoint = (u, k, z) => {
      const a = u * tau
      const b = 1 - 0.075 * s * cos(a) + 0.044 * sin(a * 2) * s
      return [0.0305 * k * cos(a) * b, 0.0204 * k * sin(a) * (1 + 0.14 * s * cos(a)), z]
    }
    // Sweep the cross section of the gasket and the sculpted outer shroud.
    const rim = (mat, shape) =>
      grid(lens, mat, 40, shape.length - 1, (u, t) => {
        const [k, z] = shape[Math.round(t * (shape.length - 1))]
        return lensPoint(1 - u, k, z)
      })
    rim(seal, [
      [0.95, 0.006],
      [1.16, 0.001],
      [1.2, -0.003],
      [1.19, -0.005],
      [1.1, -0.006],
      [0.88, -0.003],
      [0.82, 0.004],
    ])
    rim(rubber, [
      [0.81, 0.023],
      [0.93, 0.021],
      [1.03, 0.014],
      [1.07, 0.008],
      [1.06, 0.004],
      [0.93, 0.001],
    ])
    rim(brass, [
      [0.817, 0.0237],
      [0.859, 0.0233],
      [0.894, 0.02225],
    ])
    const pane = grid(lens, mirror, 40, 9, (u, t) =>
      lensPoint(u, 0.835 * (1 - t), 0.023 + 0.007 * t * (2 - t)),
    )
    const { position, uv } = pane.geometry.attributes
    for (let j = 0; j < position.count; j++) {
      uv.setXY(j, 0.5 + position.getX(j) / 0.056, 0.5 + position.getY(j) / 0.037)
    }
    box(lens, rubber, 0.031 * s, 0, 0.012, 0.016, 0.012, 0.007, 0.002)
    box(lens, seal, 0.0375 * s, 0, 0.013, 0.005, 0.014, 0.008, 0.002)
    disc(lens, brass, 0.031 * s, 0, 0.016, 0.0016, 0.001)
    // Split elastic loop from buckle to spring-loaded wall peg.
    for (const j of [-1, 1]) {
      const band = cord(
        parent,
        rubber,
        [
          [0.154 + 0.071 * s, -0.037 + 0.005 * s, 0.013],
          [0.154 + 0.071 * s, -0.018 + 0.005 * s, 0.016],
          [0.154 + (0.056 + j * 0.008) * s, 0.032, 0.013],
          [0.154 + (0.034 + j * 0.006) * s, 0.1, 0.016],
          [0.154 + 0.012 * s, 0.151, 0.017 + j * 0.004],
          [0.154 + 0.007 * s, 0.16, 0.017 + j * 0.004],
          [0.154, 0.162, 0.017 + j * 0.004],
        ],
        0.0021,
      )
      band.name = 'Split silicone head strap'
    }
    box(
      parent,
      seal,
      0.154 + 0.069 * s,
      -0.011 + 0.005 * s,
      0.016,
      0.008,
      0.013,
      0.008,
      0.002,
    ).rotation.z = 0.2 * s
  }
  cord(
    set,
    rubber,
    [
      [-0.01, 0, 0.021],
      [-0.006, 0.002, 0.025],
      [0, 0.004, 0.028],
      [0.006, 0.002, 0.025],
      [0.01, 0, 0.021],
    ],
    0.0032,
  )
}

export function medalAndGoggles(scene, register) {
  const group = put(scene, new T.Group(), 1.866, 1.344, -1.49)
  group.name = 'Race keepsakes'
  group.scale.setScalar(1.39)
  const bronze = pbr(0xc18449, 0.315, 0.76, { envMapIntensity: 1.65 })
  const brass = pbr(0xf3c276, 0.23, 0.81, { envMapIntensity: 1.75 })
  const rubber = pbr(0x101621, 0.48, 0.08)
  for (const [x, y] of [
    [0, 0.258],
    [0.154, 0.152],
  ]) {
    disc(group, bronze, x, y, -0.016, 0.017, 0.005)
    disc(group, rubber, x, y, 0.004, 0.008, 0.041)
    disc(group, brass, x, y, 0.026, 0.012, 0.006)
    disc(group, bronze, x, y, 0.029, 0.0089, 0.0018)
    disc(group, rubber, x, y, 0.03, 0.002, 0.001)
  }
  goggles(group, rubber, brass)
  // Keep the hooks and goggles in contact when the medal lifts off the wall.
  wallShadow(group, false)
  group.userData.medallion = medallion(group, wallShadow(group, true))
  register('race', group)
}

function wallShadow(group, movable) {
  const map = texture(384, 512, (c, w, h) => {
    c.scale(w / 0.36, h / 0.48)
    c.translate(0.101, 0.305)
    c.scale(1, -1)
    c.fillStyle = c.strokeStyle = '#120b07'
    c.lineCap = 'round'
    for (const [blur, alpha] of [
      [23, 0.35],
      [10, 0.29],
      [6, 0.19],
    ]) {
      c.save()
      c.shadowOffsetX = 420
      c.shadowOffsetY = 3
      c.shadowColor = '#160901'
      c.shadowBlur = blur
      c.globalAlpha = alpha
      c.translate((-420 * 0.36) / w, 0)
      if (movable) medalShadow(c)
      else {
        for (const [x, y] of [
          [0.154, 0.152],
          [0, 0.258],
        ]) {
          c.beginPath()
          c.arc(x, y, 0.018, 0, tau)
          c.fill()
        }
        c.beginPath()
        c.ellipse(0.154, -0.04, 0.067, 0.024, 0, 0, tau)
        c.fill()
        for (const s of [-1, 1]) {
          c.lineWidth = 0.006
          c.beginPath()
          c.moveTo(0.154, 0.157)
          c.lineTo(0.154 + s * 0.067, -0.035)
          c.stroke()
        }
      }
      c.restore()
    }
  })
  const ao = quad(
    group,
    ink(0xffffff, { map, transparent: true, depthWrite: false }),
    0.079,
    0.065,
    -0.0176,
    0.36,
    0.48,
  )
  ao.renderOrder = 1
  return ao
}

function oakBoard() {
  const random = seededRandom(2041)
  const veneer = texture(768, 384, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h)
    bg.addColorStop(0, '#55372f')
    bg.addColorStop(0.54, '#774838')
    bg.addColorStop(1, '#53382c')
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 1850; i++) {
      const x = random() * w
      const y = random() * h
      c.lineWidth = random() * 1.2 + 0.45
      c.strokeStyle = random() > 0.55 ? '#2d18102d' : '#eba26721'
      c.beginPath()
      c.moveTo(x, y)
      c.bezierCurveTo(
        x - 150,
        y + sin(y / 9) * 7,
        x - 400,
        y - 3,
        x - w * random(),
        y + random() * 3,
      )
      c.stroke()
    }
    grain(c, w, h, 21000, 28)
  })
  return pbr(0xffffff, 0.48, 0.02, { map: veneer, bumpMap: veneer, bumpScale: 0.00016 })
}

function editions() {
  const palette = [
    ['#173239', '#dfbd73'],
    ['#bbad8d', '#211c1a'],
    ['#3b2320', '#dcc591'],
    ['#a2492c', '#f3dac1'],
    ['#24374a', '#b9d2cf'],
    ['#312c34', '#dbb67e'],
    ['#685344', '#cfc7af'],
    ['#84704a', '#281d1a'],
    ['#25282d', '#e5e1cf'],
    ['#d7c9ac', '#5a281a'],
    ['#4a5343', '#dbdcbb'],
    ['#31414c', '#daa558'],
  ]
  const titles = [
    'Pattern Recognition',
    'Linear Algebra',
    'Computer Systems',
    'Deep Learning',
    'Numerical Methods',
    'The Silk Roads',
    'Signal Processing',
    'Endurance',
    'Machine Learning',
    'Algorithms',
    'The Art of Running',
    'Astana',
    'Designing Data-Intensive Applications',
    'Probability',
    'Reinforcement Learning',
    'Artificial Intelligence',
    'Neural Networks',
    'Statistics',
    'Speech Processing',
    'Computer Vision',
    'Physics',
    'Kazakh Literature',
    'Electronics',
    'The Marathon',
  ]
  const random = seededRandom(744)
  // A single atlas keeps different bindings in one batch.
  const bindings = texture(1536, 1536, (c, w, h) => {
    for (let j = 0; j < 24; j++) {
      c.save()
      c.translate((j % 12) * 128, Math.floor(j / 12) * 768)
      const [cloth, foil] = palette[(j * 5 + Math.floor(j / 12) * 7) % 12]
      c.fillStyle = cloth
      c.fillRect(0, 0, 128, 768)
      c.fillStyle = foil
      c.fillRect(39, 671, 50, 4)
      if (j % 3 === 0) {
        for (const y of [52, 70, 625, 642]) c.fillRect(12, y, 104, 4)
      } else if (j % 3 === 1) {
        c.fillStyle = '#0d12174f'
        c.fillRect(0, 40, 128, 274)
        c.fillStyle = foil
        c.fillRect(17, 311, 94, 4)
      }
      c.beginPath()
      c.arc(64, 706, 14, 0, tau)
      c.strokeStyle = foil
      c.lineWidth = 3
      c.stroke()
      c.save()
      c.translate(65, 94)
      c.rotate(pi / 2)
      c.textBaseline = 'middle'
      c.font = j % 2 ? '700 43px Georgia,serif' : 'bold 44px Arial,sans-serif'
      c.fillText(titles[j], 0, 0, 495)
      c.restore()
      const shadow = c.createLinearGradient(0, 0, 128, 0)
      for (const [x, col] of [
        [0, '#160b09a9'],
        [0.12, '#160b0914'],
        [0.32, '#fff3c717'],
        [0.65, '#40201003'],
        [0.92, '#40201032'],
        [1, '#160b09ac'],
      ]) {
        shadow.addColorStop(x, col)
      }
      c.fillStyle = shadow
      c.fillRect(0, 0, 128, 768)
      for (let k = 0; k < 160; k++) {
        c.fillStyle = random() < 0.5 ? '#ffffff0d' : '#0d010c21'
        c.fillRect(4 + random() * 120, random() * 768, 0.67, 225)
      }
      c.restore()
    }
    grain(c, w, h, 41000, 693)
  })
  return pbr(0xffffff, 0.65, 0.014, { map: bindings })
}

function bookBlock(shelf, cloth, pages, index, x, y, z, width, height, depth, tilt = 0) {
  const book = put(shelf, new T.Group(), x, y, z)
  book.rotation.z = tilt
  const w = width / 2
  const h = height / 2
  const d = depth / 2
  box(book, pages, 0, 0, -0.0015, width - 0.005, height - 0.008, depth - 0.005)
  const skin = (item, spine = false) => {
    const { uv } = item.geometry.attributes
    for (let k = 0; k < uv.count; k++) {
      const u = spine ? 0.02 + uv.getX(k) * 0.96 : 0.184
      const t = spine ? 0.01 + uv.getY(k) * 0.98 : 0.965
      uv.setXY(k, ((index % 12) + u) / 12, (1 - Math.floor(index / 12) + t) / 2)
    }
  }
  for (const s of [-1, 1]) {
    skin(box(book, cloth, s * (w - 0.0011), 0, -0.0006, 0.0021, height, depth))
  }
  skin(
    grid(book, cloth, 8, 1, (u, t) => [
      (u - 0.5) * width,
      (2 * t - 1) * h,
      d - 0.002 + 0.004 * sin(pi * u),
    ]),
    true,
  )
}

function ceramic(plant) {
  const clay = texture(768, 384, (c, w, h) => {
    const rnd = seededRandom(12)
    c.fillStyle = '#b86843'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 440; i++) {
      c.fillStyle = rnd() > 0.53 ? '#fbba7f24' : '#68351b1e'
      c.fillRect(0, i * 0.88, w, rnd() * 2)
    }
    grain(c, w, h, 23600, 11)
  })
  const pot = pbr(0xffffff, 0.84, 0, { map: clay, bumpMap: clay, bumpScale: 0.00036 })
  const taper = [
    [0.06, 0],
    [0.07, 0.001],
    [0.075, 0.004],
    [0.076, 0.007],
    [0.083, 0.052],
    [0.095, 0.126],
    [0.101, 0.128],
    [0.104, 0.131],
    [0.104, 0.155],
    [0.103, 0.157],
    [0.101, 0.159],
    [0.095, 0.159],
    [0.093, 0.157],
    [0.093, 0.127],
  ]
  const profile = (points) =>
    mesh(
      plant,
      new T.LatheGeometry(
        points.map(([x, y]) => new T.Vector2(x, y)),
        56,
      ),
      pot,
      0,
      0,
      0,
    )
  profile(taper)
  cylinder(plant, pbr(0x261811, 0.97, 0.01), 0, 0.138, 0, 0.092, 0.009)
}

function foliage(plant) {
  const random = seededRandom(562)
  const leafMap = texture(384, 512, (c, w, h) => {
    const base = c.createLinearGradient(0, 0, w, 0)
    for (const [x, col] of [
      [0, '#526238'],
      [0.35, '#6a7a36'],
      [0.48, '#3f571d'],
      [0.5, '#acc467'],
      [0.53, '#637d2d'],
      [0.85, '#708334'],
      [1, '#52642a'],
    ]) {
      base.addColorStop(x, col)
    }
    c.fillStyle = base
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 24; j++) {
      for (const side of [-1, 1]) {
        const y = 50 + 21 * j + 5 * random()
        c.lineWidth = 1 + random() * 2
        c.strokeStyle = j % 3 ? '#cbd16c33' : '#f8f2a65e'
        c.beginPath()
        c.moveTo(w / 2, y)
        c.bezierCurveTo(
          w / 2 + side * 71,
          y - 89,
          w / 2 + side * 132,
          y - 20,
          w / 2 + side * 202,
          y - 124,
        )
        c.stroke()
      }
    }
    grain(c, w, h, 8800, 127)
  })
  const green = pbr(0xffffff, 0.53, 0, {
    map: leafMap,
    bumpMap: leafMap,
    bumpScale: 0.00015,
    vertexColors: true,
    side: T.DoubleSide,
  })
  const midrib = pbr(0x495326, 0.77, 0.015)
  const shades = [0xb2bc86, 0x859871, 0xf5e8a0, 0xa8b595, 0xd5dfab].map((col) => new T.Color(col))

  function leaf(parent, size, tint) {
    const { geometry } = grid(parent, green, 6, 10, (u, t) => {
      const side = u * 2 - 1
      const s = Math.abs(side)
      const radius = sin(pi * t) ** 0.57 * (1.18 - 0.53 * t)
      // Heart-shaped base, raised vein and natural droop at the pointed tip.
      return [
        size * side * radius * 0.4,
        size * (t - 0.18 * s * radius * (1 - t)),
        size * (-0.43 * t * t + 0.12 * s * radius + 0.018 * sin(18 * t + side) * s),
      ]
    })
    const pos = geometry.attributes.position
    const colors = new T.Float32BufferAttribute(new Float32Array(pos.count * 3), 3)
    for (let i = 0; i < pos.count; i++) {
      const k = 0.68 + 0.32 * geometry.attributes.uv.getY(i)
      colors.setXYZ(i, tint.r * k, tint.g * k, tint.b * k)
    }
    geometry.setAttribute('color', colors)
  }

  for (let j = 0; j < 9; j++) {
    const path = []
    const angle = [0.15, 0.53, 0.92, 1.48, 1.88, 2.11, 2.36, 0.761, 0.99][j]
    const length = [0.47, 0.75, 0.41, 0.55, 0.29, 0.33, 0.22, 0.286, 0.16][j]
    const n = Math.ceil(4 + length * 9)
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const sweep = 0.08 * sin(j * 7 + t * 4)
      const spread = (0.13 + 0.33 * length) * sin(1.91 * t)
      const x = cos(angle + sweep) * spread + 0.014 * sin(t * 6 + j)
      const y = 0.136 + 0.153 * sin(pi * t * 0.89) - length * t * t
      const z = sin(angle + sweep) * spread
      path.push([x, y, z])
      if (i < 2) continue
      const side = i % 2 === 0 ? 1 : -1
      const joint = put(plant, new T.Group(), x, y, z)
      joint.rotation.order = 'YXZ'
      joint.rotation.set(
        -0.47 + random() * 0.76,
        angle * 0.44 + random() * 1.4 - 1,
        side * (0.53 + t * 1.98 + random() * 0.44),
      )
      leaf(joint, 0.078 + random() * 0.058, shades[(i * 2 + j) % shades.length])
    }
    cord(plant, midrib, path, 0.0026)
  }
}

// The shelf and its contents are batched in world space. Use the shelf
// heights for soft occlusion under the boards and in the back corners.
const boards = [0.14, 0.48, 0.85, 1.22, 1.62, 1.98]

function shelfLight(mat) {
  mat.customProgramCacheKey = () => 'shelf-occlusion'
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 shelfPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nshelfPos=(modelMatrix*vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 shelfPos;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     float heightGap=1.;
     ${boards.map((y) => 'heightGap=min(heightGap,abs(shelfPos.y-' + y + '));').join('\n')}
     float sideGap=.345-abs(shelfPos.x+1.88);
     float inset=smoothstep(.0,.047,-.591-shelfPos.z);
     float depthLight=smoothstep(-.838,-.604,shelfPos.z);
     float gap=smoothstep(.015,.076,heightGap)*smoothstep(-.01,.07,sideGap);
     outgoingLight*=mix(1.,(.36+.64*depthLight)*(.31+.69*gap),inset);
     #include <opaque_fragment>`,
      )
  }
}

export function books(scene) {
  const shelf = put(scene, new T.Group(), -1.88, 0, -0.726)
  shelf.name = 'Walnut bookcase'
  const wood = oakBoard()
  const cloth = editions()
  const pages = pbr(0xd8cbac, 0.82, 0)
  const backing = pbr(0x281815, 0.8, 0)
  const random = seededRandom(1193)
  for (const mat of [wood, cloth, pages]) shelfLight(mat)
  for (const y of boards) box(shelf, wood, 0, y, 0, y === 1.98 ? 0.75 : 0.69, 0.031, 0.27, 0.0028)
  // The top bay is open on the window side for the trailing vine.
  box(shelf, wood, -0.36, 0.98225, 0, 0.03, 1.9645, 0.27, 0.002)
  box(shelf, wood, 0.36, 0.81775, 0, 0.03, 1.6355, 0.27, 0.002)
  box(shelf, wood, 0.36, 1.8, -0.097, 0.03, 0.329, 0.053, 0.002)
  box(shelf, backing, 0, 1, -0.137, 0.73, 2, 0.026)
  let edition = 0
  for (const [i, y] of boards.slice(0, -1).entries()) {
    const floor = y + 0.0155
    let x = -0.343
    if (i === 1 || i === 3) {
      let y0 = floor
      for (let k = 0; k < 5; k++) {
        const w = 0.028 + random() * 0.014
        bookBlock(
          shelf,
          cloth,
          pages,
          edition++ % 24,
          x + 0.136 + random() * 0.017,
          y0 + w / 2,
          0.019,
          w,
          0.256 - k * 0.012,
          0.185,
          pi / 2,
        )
        y0 += w
      }
      x = -0.045
    }
    const end = i === 4 ? 0.052 : 0.333
    while (x < end - 0.04) {
      const w = 0.026 + random() * 0.028
      const h = 0.209 + random() * 0.075
      const lean = x + w + 0.065 >= end && x + w < end - 0.04 ? -0.127 : 0
      bookBlock(
        shelf,
        cloth,
        pages,
        edition++ % 24,
        x + w / 2 - (lean ? h * 0.5 * lean : 0),
        floor + h / 2,
        0.006 + random() * 0.015,
        w,
        h,
        0.17 + random() * 0.036,
        lean,
      )
      x += w + 0.0016 + (lean ? 0.041 : 0)
    }
  }
  // Run the grain along the long edge of the uprights.
  for (const board of shelf.children) {
    if (board.material !== wood || board.geometry.parameters.height < 0.3) continue
    const { position, uv } = board.geometry.attributes
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, 0.5 + position.getY(i) * 0.5, 0.5 + position.getZ(i) * 2 + position.getX(i))
    }
  }
  const plant = put(shelf, new T.Group(), 0.217, 1.6355, 0.029)
  ceramic(plant)
  foliage(plant)
}
