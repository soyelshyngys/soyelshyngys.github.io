import { seededRandom } from './random.js'
import * as T from './lib/three.module.min.js'
import { texture, pbr } from './materials.js'
import { wordmark } from './enamel.js'

// Units are 1/128 of the strap width. Read the print up from the medal slot.
function print(c) {
  const brick = '#d03909'
  const sun = '#ff9421'
  const cream = '#fff6e7'

  function patch(color, x, y, ...rest) {
    c.beginPath()
    c.moveTo(x, y)
    for (let i = 0; i < rest.length; i += 2) c.lineTo(rest[i], rest[i + 1])
    c.closePath()
    c.fillStyle = color
    c.fill()
  }

  c.fillStyle = '#ff7110'
  c.fillRect(0, 0, 128, 640)
  // Centre stripe flares out above the two halves of the eye.
  patch(
    brick,
    9,
    147,
    47,
    186,
    54,
    296,
    0,
    329,
    0,
    377,
    64,
    342,
    128,
    377,
    128,
    329,
    76,
    296,
    81,
    186,
    119,
    147,
  )
  patch(sun, 0, 283, 0, 316, 42, 296, 47, 281)
  patch(sun, 128, 283, 128, 316, 86, 296, 81, 281)
  c.fillStyle = '#e54808'
  c.fillRect(0, 0, 128, 134)
  patch(sun, 32, 134, 64, 0, 96, 134, 85, 134, 64, 37, 43, 134)
  patch(brick, 31, 134, 64, 41, 97, 134)
  for (const side of [1, -1]) {
    c.save()
    if (side < 0) {
      c.translate(128, 0)
      c.scale(-1, 1)
    }
    patch('#b72b09', 0, 0, 52, 0, 32, 57, 0, 79)
    patch('#f4ded3', 0, 109, 17, 120, 46, 124, 44, 114, 20, 111, 0, 101)
    patch('#f4ded3', 0, 96, 26, 108, 42, 110, 40, 98, 47, 69, 34, 58, 0, 67)
    patch('#14394a', 0, 95, 25, 106, 31, 81, 35, 74)
    patch('#101d30', 0, 93, 20, 76, 0, 83)
    patch('#ee8021', 0, 94, 4, 98, 32, 70)
    patch('#ffd5b3', 37, 58, 48, 66, 52, 55)
    patch('#bc340a', 0, 376, 64, 347, 64, 608, 0, 578)
    patch('#ff8b18', 0, 391, 18, 400, 28, 557, 0, 568)
    patch('#ff8b18', 0, 588, 64, 617, 64, 630, 0, 601)
    c.restore()
  }
  // Once rotated the right edge of the artwork points towards the wall peg.
  c.save()
  c.transform(0, 1, 1, 0, 30, 202)
  c.scale(0.78, 0.78)
  c.fillStyle = cream
  wordmark(c, false)
  c.restore()
  c.save()
  c.transform(0, 1, 1, 0, 64, 477)
  c.font = '900 53px Arial,sans-serif'
  c.textAlign = 'center'
  c.fillStyle = c.strokeStyle = cream
  c.lineWidth = 1.5
  c.fillText('FINISHER', 0, 19, 184)
  c.strokeText('FINISHER', 0, 19, 184)
  c.restore()
}

function weave(c, w, h) {
  const rand = seededRandom(8732)
  // The fine warp extends through the dye. Alternate bright and dark picks.
  for (let x = 0; x < w; x += 2) {
    c.fillStyle = rand() < 0.5 ? '#5e0f0016' : '#fff2c717'
    c.fillRect(x, 0, 0.9, h)
  }
  for (let y = 0; y < h; y += 4) {
    c.fillStyle = '#6b160023'
    c.fillRect(0, y, w, 1)
    c.fillStyle = '#fff4cf1c'
    c.fillRect(0, y + 1, w, 1)
  }
  for (let i = 0; i < 3500; i++) {
    c.fillStyle = i % 2 ? '#fff2cc30' : '#75332120'
    c.fillRect(rand() * w, rand() * h, 1, 3 + rand() * 8)
  }
  // Compact selvedges and a folded end secured with a single lockstitch.
  for (const x of [0, w - 9]) {
    c.fillStyle = '#61090052'
    c.fillRect(x, 0, 9, h)
    for (let y = 0; y < h; y += 6) {
      c.fillStyle = '#ffb660a0'
      c.fillRect(x, y, 9, 2)
      c.fillStyle = '#5a0b0070'
      c.fillRect(x, y + 3, 9, 1.5)
    }
  }
  const fold = c.createLinearGradient(0, h, 0, h - 162)
  for (const [at, tint] of [
    [0, '#3f1001bd'],
    [0.18, '#40050035'],
    [0.45, '#ffad501c'],
    [0.78, '#58090069'],
    [1, '#640d0000'],
  ]) {
    fold.addColorStop(at, tint)
  }
  c.fillStyle = fold
  c.fillRect(0, h - 162, w, 162)
  for (let x = 10; x < w - 10; x += 13) {
    const y = h - 130 + rand() * 2
    c.fillStyle = '#4d100489'
    c.fillRect(x, y, 12, 4)
    c.fillStyle = '#fc6a21b3'
    c.fillRect(x + 2, y + 1, 10, 1.6)
  }
}

export function ribbonMaterial() {
  const map = texture(384, 1920, (c, w, h) => {
    c.save()
    c.translate(0, h)
    c.scale(3, -3)
    print(c)
    c.restore()
    weave(c, w, h)
  })
  return pbr(0xffffff, 0.76, 0, { map, bumpMap: map, bumpScale: 0.000055, side: T.DoubleSide })
}
