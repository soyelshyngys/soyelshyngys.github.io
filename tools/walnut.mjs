import { seededRandom } from '../docs/random.js'
// Run with Node and cwebp installed. Bake flat-sawn wood in millimetres, once.
// The second image holds linear microheight plus a low-contrast roughness variation.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { statSync } from 'node:fs'

const random = seededRandom(382398885)
const samples = Float32Array.from({ length: 512 * 512 }, () => random() - 0.5)
const smooth = (t) => t * t * (3 - 2 * t)

function noise(x, y) {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const a = i & 511
  const b = (i + 1) & 511
  const c = (j & 511) * 512
  const d = ((j + 1) & 511) * 512
  const s = smooth(x - i)
  const t = smooth(y - j)
  return (
    ((1 - s) * samples[c + a] + s * samples[c + b]) * (1 - t) +
    ((1 - s) * samples[d + a] + s * samples[d + b]) * t
  )
}

const W = 2560
const H = 1354
const color = new Uint8ClampedArray(W * H * 3)
const grain = new Uint8ClampedArray(W * H)
const edge = [0, 146, 303, 481, 644, 801]
// Axial tilt, centre of flat cut, heartwood depth, tree radius variation and colour offset.
const boards = [
  [-0.008, 13, 87, 7, -6],
  [0.012, 92, 72, 11, 2],
  [-0.011, 190, 112, 4, 6],
  [-0.005, 63, 62, 14, -3],
  [0.014, 61, 89, 10, 3],
]
for (let j = 0; j < H; j++) {
  const y0 = ((j + 0.5) * 801) / H
  let board = 0
  while (y0 > edge[board + 1]) board++
  const [slope, core, depth, wave, tone] = boards[board]
  const local = y0 - edge[board]
  const seam = Math.max(0, 1 - Math.min(local, edge[board + 1] - y0) * 2)
  for (let i = 0; i < W; i++) {
    const x = ((i + 0.5) * 1514) / W
    const u = x + board * 566
    const v = local + board * 198
    // Slowly changing distance from the pith produces cathedral patterns. Finer
    // variations follow the direction of the fibres rather than pixel rows.
    const broad =
      6 * noise(u / 390, v / 80) + 2 * noise(u / 124, v / 34) + 0.6 * noise(u / 52, v / 14)
    const z =
      depth +
      slope * (x - 760) +
      wave * noise(u / 460, board * 12 + 2.6) +
      0.95 * noise(u / 144, v / 89)
    const fibre =
      local - core + 12 * noise(u / 519, board * 21) + broad + 1.3 * noise(u / 104, v / 49)
    const f = fibre + board * 394 + 0.22 * noise(u / 20, v / 6.7)
    const r =
      Math.hypot(fibre, z) +
      0.33 * noise(u / 68, f / 20) +
      0.15 * noise(x / 26, v / 9) +
      0.045 * noise(x / 3, v / 4)
    const rings =
      r * 0.35 +
      0.83 * noise(r / 13, board * 8) +
      0.21 * noise(r / 4, board * 5) +
      0.047 * noise(x / 12, r / 3)
    const age = Math.floor(rings)
    const t = rings - age
    const latewood = Math.exp(-((t - 0.3) ** 2) / 0.009)
    const ageVar = noise(age, board * 3)
    const ringLight =
      4 * noise(rings * 2, board) +
      17 * ageVar * Math.sin(t * Math.PI) -
      (8 + 16 * (0.5 + ageVar)) * latewood +
      4 * Math.sin(t * 6.283)
    // Irregular bands of pigment follow the broad annual rings, especially at a flat cut.
    const figure =
      21 * noise(rings / 2.34, board + u / 1217) + 11 * noise(rings / 1.08, board + u / 604)
    const grainVeins =
      15 * noise(u / 65, f / 0.79) + 8 * noise(u / 12, f / 0.54) + 8 * noise(x / 4, f * 0.85)
    const vessel = Math.max(0, (noise(x / 3.75, f / 0.69) - 0.21) * 3.4)
    const pores = vessel * vessel * (22 + 24 * latewood)
    const strips =
      20 * noise(u / 227, f / 19) + 13 * noise(u / 183, f / 5) + 8 * noise(x / 614, f / 1.8)
    const tint = noise(x / 431, v / 48) + 0.36 * noise(u / 152, f / 13)
    const micro = random() - 0.5
    const light = ringLight + figure + grainVeins + strips + tone - pores - 17 * seam + 7 * micro
    const k = j * W + i
    color[k * 3] = 131 + light + 8 * tint
    color[k * 3 + 1] = 82 + light * 0.82 + 3 * tint
    color[k * 3 + 2] = 55 + light * 0.63 - 3 * tint
    grain[k] =
      166 +
      10 * noise(u / 123, v / 22) +
      1.36 * grainVeins +
      micro * 7 +
      strips * 0.42 -
      pores * 2.15 -
      6 * latewood -
      28 * seam
  }
}

function encode(name, bytes, q, format) {
  const path = fileURLToPath(new URL('../docs/assets/' + name + '.webp', import.meta.url))
  const result = spawnSync(
    'cwebp',
    ['-quiet', '-q', String(q), '-m', '5', '-mt', '-o', path, '--', '-'],
    {
      input: Buffer.concat([
        Buffer.from(format + '\n' + W + ' ' + H + '\n255\n'),
        Buffer.from(bytes),
      ]),
    },
  )
  if (result.status !== 0) throw Error(result.error ?? result.stderr.toString())
  console.log(name, statSync(path).size)
}

encode('walnut', color, 91, 'P6')
encode('walnut-grain', grain, 82, 'P5')
