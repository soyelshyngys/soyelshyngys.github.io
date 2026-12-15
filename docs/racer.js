import { seededRandom } from './random.js'
import * as T from './lib/three.module.min.js'
import { mergeGeometries } from './lib/BufferGeometryUtils.js'
import { pbr, texture, mesh } from './materials.js'

// Last and tooling. X, Y are profile measurements in the supplied 962 x 630
// side view, Z is transverse. Fit a 304 mm outsole and loft the sections.
const { sin, cos, PI: pi } = Math
const { lerp, smoothstep, clamp } = T.MathUtils
const profile = (pts) => (x) => {
  let k = 0
  while (k < pts.length - 2 && pts[k + 1][0] < x) k++
  const [a, b] = pts[k]
  const [c, d] = pts[k + 1]
  const [p, q] = pts[k - 1] || pts[k]
  const [r, s] = pts[k + 2] || pts[k + 1]
  const u = clamp((x - a) / (c - a), 0, 1)
  const m = (d - b) * (b - q) > 0 ? (d - q) / (c - p) : 0
  const n = (s - d) * (d - b) > 0 ? (s - b) / (r - a) : 0
  return lerp(b, d, u * u * (3 - 2 * u)) + (c - a) * u * (1 - u) * (m * (1 - u) - n * u)
}
const sole = profile([
  [11, 385],
  [31, 427],
  [64, 472],
  [112, 501],
  [176, 515],
  [258, 518],
  [375, 514],
  [434, 514],
  [586, 524],
  [682, 525],
  [732, 518],
  [809, 494],
  [890, 451],
  [924, 417],
  [937, 384],
  [940, 354],
])
const rim = profile([
  [11, 385],
  [23, 367],
  [53, 356],
  [76, 337],
  [92, 335],
  [158, 306],
  [223, 321],
  [289, 340],
  [343, 328],
  [392, 341],
  [499, 372],
  [609, 393],
  [697, 394],
  [783, 390],
  [847, 381],
  [900, 363],
  [916, 356],
  [940, 354],
])
const split = profile([
  [11, 385],
  [30, 378],
  [114, 411],
  [236, 448],
  [376, 412],
  [471, 437],
  [619, 475],
  [718, 453],
  [827, 412],
  [912, 359],
  [940, 354],
])
const width = profile([
  [11, 0],
  [22, 44],
  [60, 91],
  [129, 131],
  [220, 144],
  [348, 139],
  [447, 128],
  [540, 144],
  [672, 172],
  [748, 173],
  [818, 162],
  [892, 120],
  [915, 86],
  [927, 65],
  [934, 44],
  [939, 18],
  [940, 0],
])
const center = profile([
  [11, 7],
  [240, 8],
  [446, 13],
  [670, 0],
  [819, -15],
  [940, -33],
])
const shaft = profile([
  [87, 0],
  [99, 49],
  [132, 87],
  [185, 109],
  [262, 116],
  [425, 110],
  [494, 117],
  [621, 143],
  [732, 157],
  [827, 142],
  [889, 103],
  [915, 74],
  [925, 51],
  [932, 30],
  [935, 0],
])
const edge = profile([
  [87, 120],
  [122, 128],
  [160, 164],
  [205, 207],
  [263, 226],
  [313, 213],
  [364, 163],
  [400, 148],
  [432, 182],
  [486, 204],
  [544, 230],
  [607, 252],
  [669, 272],
  [704, 279],
  [749, 281],
  [824, 286],
  [882, 292],
  [910, 299],
  [926, 309],
  [933, 330],
  [935, 356],
])
const gap = profile([
  [87, 0],
  [126, 57],
  [202, 83],
  [302, 84],
  [374, 78],
  [444, 64],
  [541, 61],
  [626, 55],
  [699, 44],
  [733, 0],
])
const crown = profile([
  [325, 172],
  [383, 98],
  [425, 127],
  [470, 149],
  [504, 176],
  [547, 203],
  [616, 230],
  [669, 250],
  [705, 262],
  [733, 280],
])
const heel = (x) => 30 * (1 - smoothstep(x, 87, 198))
const point = (x, y, z) => new T.Vector3(x - 475, 525 - y, z + center(x))

// Stagger the open stitches in the mesh. The two strands of each stitch
// overlap their neighbours and leave a small recessed vent at the centre.
function grain(type) {
  const random = seededRandom(461)
  const cloth = texture(256, 256, (c, w, h) => {
    const tile = c.createImageData(w, h)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const k = (y * w + x) * 4
        let t = 145 + 98 * (random() - 0.5)
        if (type === 'mesh') {
          const a = (2 * pi * x) / 16
          const b = (2 * pi * y) / 16
          const strand = cos(2 * a + 2.1 * sin(b)) + cos(2 * b - a)
          const vent = cos(a + 0.7 * sin(b)) + cos(b * 0.5) * cos(a * 0.5)
          t += 28 * strand + 17 * cos(4 * a - 3 * b) - 136 * smoothstep(vent, 0.54, 1.37)
        } else if (type === 'braid') {
          const row = y % 32 < 16 ? y % 16 : 16 - (y % 16)
          t += 16 + 47 * cos((pi * (x + row * 0.7)) / 4) + 19 * cos((pi * y) / 4)
        }
        tile.data[k] = tile.data[k + 1] = tile.data[k + 2] = t
        tile.data[k + 3] = 255
      }
    }
    c.putImageData(tile, 0, 0)
  })
  cloth.colorSpace = T.NoColorSpace
  cloth.wrapS = cloth.wrapT = T.RepeatWrapping
  return cloth
}

// The lateral print follows the shell. At the toe and instep the screen
// print gives way to the dyed upper. A separate UV set follows the knit.
function finish(photo, grainMap, foam) {
  const mat = pbr(0xffffff, foam ? 0.58 : 0.82, 0, {
    map: photo,
    side: T.DoubleSide,
    vertexColors: true,
    bumpMap: grainMap,
    bumpScale: foam ? 0.31 : 0.67,
  })
  if (!photo) {
    mat.color.setHex(foam ? 0xff7056 : 0x232266)
    return mat
  }
  mat.customProgramCacheKey = () => 'race-shoe-' + foam
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute vec3 knit; varying float ink;\n' +
      s.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\nvBumpMapUv=knit.xy; ink=knit.z;',
      )
    s.fragmentShader =
      'varying float ink;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
     vec2 sampleAt=vMapUv;
     vec3 pigment=texture2D(map,sampleAt).rgb;
     float grain=texture2D(bumpMap,vBumpMapUv).r;
     if(${foam ? 'true' : 'false'}){
       // Mirror only the type. Feather the surrounding colour into the foam.
       vec2 label=vec2(962.*sampleAt.x-638.,630.*(1.-sampleAt.y)-422.);
       vec2 edge=smoothstep(vec2(35.,6.),vec2(42.,10.),abs(label));
       vec3 legend=texture2D(map,vec2((638.-label.x)/962.,sampleAt.y)).rgb;
       pigment=mix(legend,pigment,max(edge.x,edge.y));
       pigment=mix(pigment,vec3(.016,.017,.117),smoothstep(895.,912.,sampleAt.x*962.));
       diffuseColor.rgb*=pigment*(1.+.66*(grain-.57));
     }else{
       vec3 dye=mix(vec3(.022,.023,.147),pigment,ink);
       // The heat-transfer graphic fills some of the open mesh.
       float fabric=1.-.69*smoothstep(.055,.38,dye.g);
       diffuseColor.rgb*=dye*(1.+fabric*1.75*(grain-.394));
     }
   `,
      )
  }
  return mat
}

function buildShoe(image) {
  const shoe = new T.Group()
  const parts = new Map()
  const photo = image?.isTexture ? image : image ? new T.Texture(image) : null
  if (photo) {
    photo.needsUpdate = true
    photo.colorSpace = T.SRGBColorSpace
    photo.anisotropy = 8
    photo.minFilter = T.LinearFilter
  }
  const weave = grain('mesh')
  const upper = finish(photo, weave, false)
  const foam = finish(photo, grain('foam'), true)
  const soleInk = pbr(0x1e1c53, 0.73, 0)
  const rubber = pbr(0x08643d, 0.87, 0, { bumpMap: foam.bumpMap, bumpScale: 0.51 })
  const midnight = pbr(0x090821, 0.96, 0, { side: T.DoubleSide })
  const trim = pbr(0x242372, 0.75, 0)
  const thread = pbr(0x655aa9, 0.8, 0)
  const braid = grain('braid')
  const woven = { side: T.DoubleSide, map: braid, bumpMap: braid, bumpScale: 0.64 }
  const binding = pbr(0xf9886d, 0.72, 0)
  const shell = pbr(0x383b95, 0.86, 0, { ...woven, map: weave, bumpMap: weave })
  const lace = pbr(0x544cc6, 0.72, 0, woven)
  const laceBack = pbr(0x413eae, 0.78, 0, woven)
  const facing = pbr(0x23245e, 0.69, 0, woven)

  function add(m, g) {
    if (!parts.has(m)) parts.set(m, [])
    parts.get(m).push(g)
  }

  function grid(mat, n, m, fn, sign = 1) {
    const xyz = []
    const uv = []
    const rgb = []
    const knit = []
    const faces = []
    for (let j = 0; j <= m; j++) {
      for (let i = 0; i <= n; i++) {
        const [v, u = i / n, w = j / m, shade = 1, f = 1, a = 0, b = 0] = fn(i / n, j / m)
        xyz.push(v.x, v.y, v.z)
        uv.push(u, w)
        rgb.push(shade, shade, shade)
        knit.push(a, b, f)
        if (i < n && j < m) {
          const k = j * (n + 1) + i
          const q = k + n + 1
          if (sign === 1) faces.push(k, k + 1, q, k + 1, q + 1, q)
          else faces.push(k, q, k + 1, q, q + 1, k + 1)
        }
      }
    }
    const g = new T.BufferGeometry()
    const attrib = (name, arr, k) => g.setAttribute(name, new T.Float32BufferAttribute(arr, k))
    attrib('position', xyz, 3)
    attrib('uv', uv, 2)
    if (mat === upper || mat === foam) {
      attrib('color', rgb, 3)
      attrib('knit', knit, 3)
    }
    g.setIndex(faces)
    g.computeVertexNormals()
    add(mat, g)
  }

  function pipe(m, pts, r, div = pts.length * 2) {
    const track = new T.CatmullRomCurve3(pts)
    add(m, new T.TubeGeometry(track, div, r, 7, false))
  }

  const along = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / (n - 1)))
  // Four sculpted zones from the tread to the upper. Interpolate each
  // between its own pair of profiles so creases follow the tool lines.
  const groove = profile([
    [30, 408],
    [113, 463],
    [275, 477],
    [479, 485],
    [637, 488],
    [748, 465],
    [922, 373],
  ])
  const crest = profile([
    [20, 378],
    [143, 358],
    [270, 365],
    [387, 398],
    [508, 421],
    [618, 455],
    [814, 402],
    [930, 356],
  ])
  const base = (x) => sole(x) - Math.min(5, (sole(x) - split(x)) * 0.2)
  // Each entry gives the height within its zone, half-width and occlusion.
  const bands = [
    [0, 0.668, 0.5],
    [0.23, 0.871, 0.64],
    [0.7, 0.955, 0.88],
    [0.93, 0.96, 0.92],
    [1, 0.935, 0.6],
    [1.09, 0.969, 0.85],
    [1.46, 0.997, 0.95],
    [1.91, 0.988, 0.89],
    [2, 0.966, 0.63],
    [2.07, 1, 0.95],
    [2.22, 1.008, 0.98],
    [2.82, 0.969, 0.84],
    [3, 0.936, 0.68],
    [3.16, 0.979, 0.94],
    [3.56, 0.996, 0.96],
    [3.85, 0.979, 0.97],
    [4, 0.929, 0.85],
  ]
  const run = (u) => 11 + 929 * (u - 0.095 * sin(2 * pi * u))
  for (const side of [1, -1]) {
    grid(
      foam,
      172,
      bands.length - 1,
      (u, t) => {
        const x = run(u)
        const k = Math.round(t * (bands.length - 1))
        const [level, size, shade] = bands[k]
        const floor = base(x)
        const line = split(x)
        const top = rim(x)
        const low = clamp(groove(x), lerp(line, floor, 0.19), lerp(line, floor, 0.8))
        const high = clamp(crest(x), lerp(top, line, 0.24), lerp(top, line, 0.78))
        const heights = [floor, low, line, high, top]
        const i = Math.min(3, Math.floor(level))
        const y = lerp(heights[i], heights[i + 1], level - i)
        const depth = smoothstep(line - top, 0, 26)
        const z = width(x) * (level > 2 ? lerp(0.965, size, depth) : size)
        const sx = clamp(x, 25, 912)
        const sy = clamp(y, rim(sx) + 5, sole(sx) - 11)
        return [point(x, y, side * z), sx / 962, 1 - sy / 630, shade, 1, x / 173, y / 173]
      },
      side,
    )
  }
  grid(foam, 172, 6, (u, t) => {
    const x = run(u)
    const sx = clamp(x, 31, 912)
    const z = (0.5 - t) * 2 * width(x) * lerp(0.965, 0.929, smoothstep(split(x) - rim(x), 0, 26))
    return [point(x, rim(x), z), sx / 962, 1 - (rim(sx) + 7) / 630, 0.75, 1, x / 173, z / 173]
  })
  grid(
    soleInk,
    172,
    3,
    (u, t) => {
      const x = run(u)
      return [point(x, base(x), (0.5 - t) * 1.336 * width(x))]
    },
    -1,
  )
  // Bevel each rubber block into the rocker. Raked gaps separate the
  // contact patches and a central relief leaves the waist exposed.
  const tread = [
    [0.07, 6],
    [0.1, 0],
    [0.7, 0],
    [0.805, 1.8],
    [0.864, 5],
    [0.885, 9],
    [0.856, 14],
    [0.814, 18],
  ]
  for (const side of [-1, 1]) {
    for (const [from, to, count] of [
      [53, 354, 8],
      [524, 923, 12],
    ]) {
      const pitch = (to - from) / count
      for (let i = 0; i < count; i++) {
        grid(
          rubber,
          6,
          tread.length - 1,
          (u, v) => {
            const [span, depth] = tread[Math.round(v * (tread.length - 1))]
            const bevel = (2 * u - 1) ** 8
            const x = from + pitch * i + (pitch - 2.7) * u + 13 * (span - 0.5)
            const z = width(x) * (span - 0.034 * bevel)
            return [
              point(x, Math.min(525, sole(x)) - depth - 4 * bevel, side * z),
              x / 120,
              z / 120,
            ]
          },
          side,
        )
      }
    }
  }
  // The forefoot rubber turns up over the toe of the last.
  const toe = [
    [915, 416, 24],
    [927, 411, 38],
    [936, 392, 45],
    [941, 375, 43],
    [942, 353, 40],
    [940, 334, 34],
    [935, 320, 26],
    [929, 315, 14],
  ]
  grid(
    rubber,
    14,
    toe.length - 1,
    (u, v) => {
      const [x, y, w] = toe[Math.round(v * (toe.length - 1))]
      const z = w * (2 * u - 1)
      return [point(x - z * z * 0.0049, y + z * z * 0.003, z), z / 80, y / 80]
    },
    -1,
  )
  const fit = (x, t, side) => {
    const top = edge(x)
    const a = t * pi * 0.5
    const X = x + heel(x) * sin(a)
    const H = lerp(rim(x) + 4, top, sin(a))
    const W = gap(x) + (shaft(x) - gap(x)) * cos(a) ** 0.86 + sin(t * pi) * shaft(x) * 0.099
    return { X, H, W, pt: point(X, H, side * W) }
  }
  for (const side of [1, -1]) {
    grid(
      upper,
      168,
      31,
      (u, t) => {
        const x = 87 + 848 * (u - 0.115 * sin(2 * pi * u))
        const { X, H, pt } = fit(x, t, side)
        const sx = clamp(X, 121, 916)
        const sy = clamp(H, edge(sx) + 12, rim(sx) - 4)
        const stay = smoothstep(X, 370, 412) * (1 - smoothstep(X, 698, 732))
        const fade = Math.max(
          smoothstep(t, 0.45, 0.94),
          stay * (1 - smoothstep(H - edge(sx), 32, 51)),
        )
        const shade = 0.61 + 0.56 * smoothstep(t, 0, 0.24) - 0.16 * smoothstep(t, 0.7, 1)
        const arc = (rim(x) - edge(x) + shaft(x) - gap(x)) * 0.82
        return [
          pt,
          sx / 962,
          1 - sy / 630,
          shade,
          1 - fade,
          (X + 0.17 * H) / 104,
          ((1 - t) * arc) / 113,
        ]
      },
      side,
    )
    grid(
      midnight,
      112,
      6,
      (u, t) => {
        const x = 87 + 646 * u
        return [
          point(
            x + heel(x) * (1 - t),
            lerp(edge(x), rim(x) + 8, t),
            side * gap(x) * (1 - 0.18 * sin(t * pi)),
          ),
        ]
      },
      side,
    )
    // The soft lining and its piping trace the ankle aperture.
    pipe(
      trim,
      along(65, (u) => fit(87 + 646 * u, 1, side).pt),
      7.9,
      92,
    )
    pipe(
      thread,
      along(50, (u) => fit(91 + 603 * u, 0.966, side).pt),
      1.55,
      82,
    )
    grid(
      facing,
      64,
      12,
      (u, v) => {
        const x = 87 + 326 * u
        const a = pi * v
        const z = gap(x) - (4 + 15 * sin(a)) * smoothstep(x, 87, 104)
        return [point(x + heel(x) + 10 * sin(a), edge(x) + 38 * v, side * z), u * 4.2, v * 0.52]
      },
      side,
    )
  }
  grid(midnight, 34, 8, (u, t) => {
    const x = 87 + 385 * u
    return [point(x, rim(x) - 11, (1 - 2 * t) * gap(x) * 1.3)]
  })

  // Floating padded tongue. The slight falloff at its edges leaves a shadow
  // under the upper binding instead of running the laces across a solid shoe.
  function tongue(x, q) {
    const a = q * q
    const h = crown(x) + a * lerp(15, edge(x) - crown(x) + 9, smoothstep(x, 363, 432))
    const w = gap(x) * (1.03 - 0.34 * (1 - smoothstep(x, 324, 402)))
    return point(x, h, w * q)
  }

  grid(shell, 84, 20, (u, v) => [tongue(325 + 408 * u, 1 - v * 2), u * 5.85, v * 1.59])
  for (const side of [-1, 1]) {
    pipe(
      trim,
      along(36, (u) => tongue(327 + 375 * u, side * 0.991)),
      4.8,
      52,
    )
    pipe(
      thread,
      along(24, (u) => tongue(340 + 128 * u, side * 0.829)),
      1.48,
      28,
    )
  }
  pipe(
    soleInk,
    along(27, (v) => tongue(383, v * 2 - 1)),
    3.72,
    32,
  )
  pipe(
    pbr(0x36baaf, 0.56, 0.16),
    along(27, (v) => tongue(400, v * 1.68 - 0.84)),
    2.8,
    32,
  )
  // Embroidered keeper on the tongue with three narrow cross-stitches.
  const welt = pbr(0xc7cfef, 0.65, 0.12)
  for (let j = 0; j < 3; j++) {
    pipe(
      welt,
      along(10, (u) => tongue(409 + 5 * j, lerp(-0.28 + j * 0.02, 0.26 - j * 0.11, u))),
      1.54,
      12,
    )
  }
  // The eyestay, grommets and webbing follow the curved quarters. Offset
  // them towards the surface normal so the laces can tuck into each hole.
  const eyes = [420, 479, 535, 592, 647, 692]

  function surface(x, t, side, lift) {
    const { pt } = fit(x, t, side)
    pt.y += lift * sin((pi * t) / 2)
    pt.z += side * lift * cos((pi * t) / 2)
    return pt
  }

  const seat = 0.813

  function eyelet(x, side) {
    const ring = [
      [-0.5, 1.26],
      [2.5, 1.07],
      [2.8, 0.92],
      [1, 0.8],
    ]
    grid(
      trim,
      16,
      3,
      (u, v) => {
        const [height, r] = ring[Math.round(v * 3)]
        return [
          surface(
            x + 13 * r * cos(2 * pi * u),
            seat + 0.041 * r * sin(2 * pi * u),
            side,
            2 + height,
          ),
        ]
      },
      side,
    )
    grid(midnight, 16, 1, (u, r) => [
      surface(x + 11 * r * cos(2 * pi * u), seat + 0.034 * r * sin(2 * pi * u), side, 2.5),
    ])
  }

  for (const side of [-1, 1]) {
    // A small bonded cap on the toe and a narrow rear seam.
    grid(
      facing,
      20,
      22,
      (u, v) => {
        const x = lerp(861 + 36 * smoothstep(v, 0, 0.69), 935, u)
        const pt = surface(x, v, side, 1.05)
        pt.x += 1.75 * smoothstep(x, 895, 932)
        return [pt, x / 86, v * 1.9]
      },
      side,
    )
    grid(
      facing,
      5,
      22,
      (u, v) => {
        const { pt } = fit(87 + 4 * u, v, side)
        pt.x -= 1.4
        return [pt, u * 0.31, v * 2.1]
      },
      side,
    )
    grid(
      facing,
      69,
      6,
      (u, v) => {
        const x = 369 + 353 * u
        const taper = smoothstep(u, 0, 0.14) * (1 - smoothstep(u, 0.93, 1))
        return [
          surface(x, 1 - (0.41 + 0.012 * sin(x * 0.12)) * taper * v, side, 1.6),
          u * 4.1,
          v * 0.93,
        ]
      },
      -side,
    )
    for (let x = 408; x < 699; x += 9) {
      pipe(
        thread,
        along(3, (u) => surface(x + 4.8 * u, 0.631, side, 1.89)),
        0.98,
        2,
      )
    }
    eyelet(390, side)
    for (let i = 0; i < eyes.length; i++) {
      const x = eyes[i]
      eyelet(x, side)
      if (!i) continue
      const loop = [
        [0.19, 0.856],
        [0.195, 0.788],
        [0.26, 0.715],
        [0.39, 0.68],
        [0.57, 0.69],
        [0.73, 0.735],
        [0.81, 0.78],
        [0.81, 0.87],
      ]
      const path = loop.map(([u, t], j) =>
        surface(lerp(eyes[i - 1], x, u), t, side, j === 0 || j === 7 ? -3 : 4.2),
      )
      pipe(binding, path, 3.55, 14)
    }
  }

  // The lace folds down over the piping at both ends. Flatten and twist
  // its cross section slightly as the lower pass runs beneath its partner.
  function ribbon(a, b, side, over) {
    grid(
      over ? lace : laceBack,
      30,
      10,
      (u, v) => {
        const q = clamp((u - 0.18) / 0.64, 0, 1)
        const span = sin(pi * q)
        const angle = v * 2 * pi
        const half = side * (1 - 2 * q)
        const bend = Math.min(u, 1 - u) / 0.18
        const x =
          lerp(a, b, 0.39 * u + 0.61 * q) +
          (6.5 + 3.6 * span) * cos(angle) +
          side * 1.9 * sin(2 * pi * q)
        const depth = 2.7 * sin(angle) + 1.8 * cos(angle) * sin(2 * pi * q)
        const lift = 10 + depth
        const pt =
          bend < 1
            ? surface(x, lerp(seat - 0.02, 1, bend), half, lift * smoothstep(bend, -0.09, 0.62))
            : point(
                x,
                lerp(crown(x), edge(x), half * half) - lift + (over ? -1.2 : 6.1) * span,
                half * gap(x),
              )
        return [pt, u * 2.08, v * 0.49]
      },
      side,
    )
  }

  for (const side of [-1, 1]) {
    for (let i = 1; i < eyes.length; i++) {
      ribbon(eyes[i - 1] + 5, eyes[i] - 5, side, side > 0)
    }
  }
  ribbon(696, 698, -1, true)
  ribbon(414, 416, -1, true)
  // Keep both feet as independent, low-draw-call assemblies sharing the
  // same buffers. Three handles the winding of the mirrored last.
  for (const [mat, geos] of parts) {
    const geometry = geos.length === 1 ? geos[0] : mergeGeometries(geos)
    const node = mesh(shoe, geometry, mat, 0, 0, 0)
    node.userData.imported = true
    node.name =
      mat === upper
        ? 'Knitted upper'
        : mat === foam
          ? 'Sculpted midsole'
          : mat === lace
            ? 'Woven laces'
            : 'Racer trim'
  }
  return shoe
}

export function makeRacers(image) {
  const pair = new T.Group()
  pair.name = 'Running shoes'
  const right = buildShoe(image)
  const left = right.clone()
  const scale = 0.304 / 929
  right.name = 'Right ASICS racer'
  right.position.set(-0.049, 0, 0.566)
  right.rotation.y = -2.681
  right.scale.setScalar(scale)
  left.name = 'Left ASICS racer'
  left.position.set(0.017, 0, 0.709)
  left.rotation.y = -2.539
  left.scale.set(scale, scale, -scale)
  pair.add(right, left)
  return pair
}
