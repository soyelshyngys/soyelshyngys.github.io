import { seededRandom } from './random.js'

// Ink studies for an 800 × 210 area of the ruled page. Each pen stroke has
// a slight bow and a finer second pass. Keep the marks stable across redraws.
export function sketch(ctx, kind = 'speech') {
  const blue = '#173558'
  const red = '#a03925'
  const pi = Math.PI
  const random = seededRandom(583)
  const vary = () => random() * 2 - 1
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'

  function pen(path, width = 4.7, color = blue) {
    ctx.strokeStyle = color
    for (const pass of [0, 1]) {
      const wiggle = pass ? 2.2 : 0.65
      const p = (n) => n + wiggle * vary()
      let x = p(path[0])
      let y = p(path[1])
      ctx.beginPath()
      ctx.moveTo(x, y)
      for (let j = 2; j < path.length; ) {
        const u = path[j++]
        if (Array.isArray(u)) {
          const a = u.map(p)
          if (a.length === 4) ctx.quadraticCurveTo(...a)
          else ctx.bezierCurveTo(...a)
          x = a[a.length - 2]
          y = a[a.length - 1]
        } else {
          const a = p(u)
          const b = p(path[j++])
          const bend = Math.min(3, Math.hypot(a - x, b - y) * 0.038)
          ctx.quadraticCurveTo((x + a) / 2 + bend * vary(), (y + b) / 2 + bend * vary(), a, b)
          x = a
          y = b
        }
      }
      ctx.lineWidth = width * (pass ? 0.33 : 0.94 + 0.12 * vary())
      ctx.stroke()
      if (width < 3.3) break
    }
  }

  function oval(x, y, w, h, weight = 4.4, color = blue) {
    const a = w * 0.56
    const b = h * 0.56
    pen(
      [
        x - w,
        y,
        [x - w, y - b, x - a, y - h, x, y - h],
        [x + a, y - h, x + w, y - b, x + w, y],
        [x + w, y + b, x + a, y + h, x, y + h],
        [x - a, y + h, x - w, y + b, x - w, y - 2],
      ],
      weight,
      color,
    )
  }

  function hatch(x, y, n, dx, dy, w, h) {
    for (let k = 0; k < n; k++, x += dx, y += dy) pen([x, y, x + w, y + h], 2.4)
  }

  function signal(start, end, center, height) {
    pen([start - 8, center, [start + 72, center - 2, end + 5, center + 1]], 2.4)
    const lobes = [
      [0.17, 0.065, 0.55],
      [0.36, 0.071, 1],
      [0.57, 0.043, 0.64],
      [0.76, 0.067, 0.37],
      [0.91, 0.04, 0.15],
    ]
    for (let x = start; x < end; x += 9.1) {
      const t = (x - start) / (end - start)
      const scale = lobes.reduce((a, [c, w, h]) => a + h * Math.exp(-(((t - c) / w) ** 2)), 0)
      const amp = 4 + height * scale * (0.84 + 0.16 * vary())
      pen([x + 1, center - amp, x - 1, center + amp * (0.9 + 0.13 * vary())], 4.6 + vary())
    }
  }

  function speech() {
    // Suspended ribbon microphone on a short stand.
    pen([65, 191, [105, 184, 189, 189]], 5.5)
    pen([93, 197, 166, 195], 2.5)
    pen([86, 187, [96, 174, 117, 176], 118, 146, 131, 145, 131, 175, [155, 175, 164, 187]])
    pen([71, 81, 72, 104, [78, 163, 147, 158, 170, 112], 176, 83], 5.1)
    pen([79, 84, 89, 85, 91, 94, 73, 93], 3)
    pen([161, 88, 175, 88, 174, 98, 160, 98], 3)
    ctx.save()
    ctx.translate(125, 70)
    ctx.rotate(0.105)
    pen([-36, 21, -36, -20, [-37, -74, 36, -74, 36, -22], 36, 21, [36, 72, -36, 69, -36, 21]], 5.5)
    pen([-26, -23, [-23, -56, 23, -53, 26, -22], 26, 20, [25, 56, -26, 55, -26, 19], -26, -22], 2.7)
    for (let y = -27; y < 39; y += 10) {
      const r = 26 - Math.max(0, Math.abs(y) - 20) * 0.7
      pen([-r, y, [-6, y + 3, r, y]], 3.6)
    }
    hatch(-15, -35, 4, 9, 0, 0, 70)
    hatch(-32, 19, 5, 1, 5, 6, 5)
    ctx.restore()
    pen([51, 59, 22, 51], 4, red)
    pen([60, 42, 38, 24], 4.3, red)
    pen([78, 28, 70, 13], 4, red)
    signal(200, 625, 103, 84)
    pen(
      [
        653,
        126,
        [615, 66, 685, 37, 742, 61],
        [794, 86, 747, 151, 693, 139],
        663,
        159,
        670,
        136,
        [660, 134, 653, 126],
      ],
      4.1,
    )
    for (const x of [675, 705, 735]) oval(x, 97, 4, 4, 7, red)
    hatch(708, 145, 6, 8, -2, 6, -8)
  }

  function data() {
    pen([84, 158, 104, 34, 227, 49, 327, 166, 85, 183, 84, 158], 3.3)
    pen([105, 166, 94, 67, 143, 19, 292, 33, 301, 172, 106, 166], 3.6)
    pen([120, 178, 147, 43, 346, 55, 319, 192, 120, 178], 4.6)
    pen([165, 66, 237, 71], 5, red)
    pen([161, 82, 309, 94], 3)
    for (let k = 0; k < 5; k++) {
      const y = 103 + k * 12
      pen([160 - k * 2, y, 218 - k * 2, y + 4], 3)
      pen([238 - k * 2, y + 5, 293 - k * 2, y + 9], 3)
    }
    hatch(87, 159, 5, 6, 1, 9, -12)
    pen([394, 27, 397, 178, 708, 169], 4.8)
    for (let i = 0; i < 5; i++) {
      const x = 426 + i * 55
      const y = [137, 109, 114, 80, 51][i]
      pen([x, 172 - i, x - 2, y, x + 30, y - 2, x + 31, 171 - i])
      hatch(x + 3, y + 11, 4, 6, 0, 9, -11)
    }
    pen([419, 105, 493, 69, 560, 84, 616, 42, 684, 18], 4.4, red)
    pen([659, 14, 686, 18, 676, 42], 3.9, red)
  }

  function antenna() {
    pen([127, 184, 177, 43, 224, 184, 126, 185], 5)
    pen([154, 109, 198, 106, 141, 148, 210, 144, 142, 183], 3.2)
    pen([199, 106, 208, 144, 154, 110], 3.1)
    pen([98, 189, 255, 185], 3.2)
    oval(177, 41, 8, 8, 7, red)
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const r = 20 + i * 24
        pen(
          [177 + dir * r, 40 - r * 0.43, [177 + dir * 1.35 * r, 43, 177 + dir * r, 43 + r * 0.5]],
          4.3,
        )
      }
    }
    pen([285, 102, 724, 100], 2.6)
    for (let i = 0; i < 4; i++) {
      const x = 289 + 108 * i
      const a = 113 - i * 19
      pen(
        [
          x,
          102,
          [x + 27, 102 - a, x + 31, 102 - a, x + 53, 102],
          [x + 80, 102 + a, x + 86, 102 + a, x + 108, 102],
        ],
        4.9,
        i === 0 ? red : blue,
      )
    }
  }

  function mri() {
    // Two axial cross sections with the same region outlined on the right.
    for (const x of [253, 547]) {
      ctx.save()
      ctx.translate(x, 105)
      for (const dir of [-1, 1]) {
        ctx.save()
        ctx.scale(dir, 1)
        pen([
          0,
          -62,
          [6, -99, 56, -93, 64, -67],
          [90, -66, 92, -38],
          [116, -22, 103, 5],
          [113, 29, 88, 44],
          [82, 72, 58, 73],
          [29, 102, 1, 70],
          [9, 50, -4, 28, 3, 5],
          [6, -29, -4, -31, 0, -62],
        ])
        pen([64, -67, [41, -66, 50, -38], [32, -37, 32, -14]], 3.6)
        pen([14, -57, [39, -59, 38, -79]], 3.7)
        pen([92, -38, [67, -44, 74, -15], [58, -10, 55, -24]], 3.6)
        pen([103, 5, [82, -1, 74, 14], [61, 21, 52, 10]], 3.5)
        pen([88, 44, [67, 33, 57, 53], [45, 46, 43, 31]], 3.8)
        pen([16, 51, [41, 38, 40, 70]], 3.5)
        pen([12, -25, [18, -44, 47, -2, 26, 11], [15, 25, 21, 39, 35, 29]], 3.7)
        hatch(65, 55, 4, 5, -3, -9, 12)
        ctx.restore()
      }
      if (x > 300) {
        pen(
          [41, -36, [31, -59, 55, -62], [73, -68, 80, -52], [94, -24, 68, -24], [48, -14, 41, -36]],
          5,
          red,
        )
        for (let i = 0; i < 5; i++) {
          pen([43 + i * 7, -39 + i * 3, 57 + i * 5, -57 + i * 3], 3.8, red)
        }
      }
      ctx.restore()
    }
  }

  function satellite() {
    ctx.save()
    ctx.translate(352, 102)
    ctx.rotate(-0.175)
    for (const dir of [-1, 1]) {
      ctx.save()
      ctx.scale(dir, 1)
      pen([57, -4, 94, -4, 94, 6, 57, 6], 3.7)
      pen([86, -44, 254, -42, 252, 44, 85, 44, 86, -44])
      for (let x = 111; x < 252; x += 29) pen([x, -43, x + 1, 42], 3.4)
      for (let y = -17; y < 36; y += 29) pen([86, y, 252, y + 1], 3.4)
      hatch(89, -31, 5, 32, 0, 9, -11)
      ctx.restore()
    }
    pen([-62, -48, 29, -45, 63, -19, 60, 55, -26, 57, -60, 30, -62, -48])
    pen([-62, -48, -25, -19, 62, -19, -25, -19, -26, 57], 3.6)
    oval(15, 18, 23, 22, 4.6, red)
    oval(15, 18, 11, 10, 3)
    hatch(-55, -20, 7, 0, 8, 20, 17)
    pen([-12, -47, -10, -72, [-36, -72, -48, -91], 31, -91, [15, -68, -10, -72]], 3.9)
    ctx.restore()
    for (let i = 0; i < 3; i++) {
      const x = 636 + i * 29
      pen([x, 46 - i * 10, [x + 39, 77, x + 11, 115 + i * 12]], 4, red)
    }
  }

  function snow() {
    ctx.save()
    ctx.translate(176, 100)
    for (let k = 0; k < 6; k++) {
      pen([0, 0, 1, -85])
      pen([-20, -71, 0, -49, 20, -70], 4.1)
      pen([0, -31, 26, -15], 3.8)
      ctx.rotate(pi / 3)
    }
    ctx.restore()
    pen([301, 175, 734, 177], 4)
    pen(
      [
        320, 172, 320, 125, 353, 123, 354, 101, 391, 98, 392, 168, 422, 169, 425, 138, 461, 138,
        461, 175,
      ],
      4,
    )
    pen(
      [
        564, 175, 564, 114, 587, 114, 607, 64, 628, 116, 628, 157, 652, 157, 656, 105, 694, 105,
        694, 174,
      ],
      4,
    )
    hatch(363, 112, 4, 0, 13, 16, 0)
    hatch(666, 118, 4, 0, 12, 16, 0)
    oval(512, 51, 29, 28, 4.3, red)
    for (const dir of [-1, 1]) {
      for (const a of [1, 0.72, 0.45]) {
        pen(
          [
            512 + dir * 46 * a,
            34,
            [512 + dir * 11 * a, 94, 512 + dir * 6 * a, 159, 512 + dir * 31 * a, 175],
          ],
          3.3,
        )
      }
      pen([512 + dir * 30, 78, 512 - dir * 15, 125, 512 + dir * 20, 156], 2.5)
    }
    for (const [x, y] of [
      [318, 64],
      [421, 49],
      [385, 33],
      [568, 90],
      [676, 49],
      [722, 81],
    ]) {
      pen([x - 6, y, x + 6, y], 3)
      pen([x, y - 6, x, y + 6], 3)
    }
  }

  function search() {
    pen([118, 64, 226, 17, 337, 55, 336, 150, 228, 194, 120, 153, 118, 64, 229, 103, 337, 55])
    pen([229, 103, 228, 194], 4)
    pen([164, 45, 276, 82, 277, 116, 302, 106, 302, 70, 190, 33], 3.5, red)
    hatch(240, 176, 12, 8, -3.2, 7, -14)
    pen([147, 136, 148, 97, 198, 115, 196, 154, 147, 136], 3.6)
    hatch(158, 109, 5, 7, 2, 0, 23)
    oval(510, 85, 71, 71, 5.8)
    oval(510, 85, 59, 59, 3)
    pen([565, 131, 585, 146, 576, 158, 554, 142], 4.1)
    pen([595, 137, 679, 184, [688, 194, 662, 199], 575, 163, 595, 137])
    hatch(595, 158, 9, 8, 4.4, -8, 9)
    pen([477, 88, 503, 111, 544, 61], 6.3, red)
    pen([462, 70, [469, 44, 501, 37]], 3.3)
  }

  function film() {
    pen([100, 19, 680, 19, 680, 193, 100, 193, 100, 19])
    for (const y of [29, 165]) {
      for (let x = 112; x < 666; x += 32) {
        pen([x, y, x + 15, y, x + 15, y + 13, x, y + 13, x, y], 2.7)
      }
    }
    for (const x of [123, 306, 489]) pen([x, 54, x + 167, 54, x + 167, 155, x, 155, x, 54], 3.6)
    for (let i = 0; i < 3; i++) {
      const x = 123 + i * 183
      pen([x + 4, 146, x + 46, 103, x + 79, 129, x + 119, 90, x + 165, 137], 3.8)
      oval(x + 34 + i * 39, 79, 13, 13, 4.6, red)
    }
    pen([367, 71, 420, 102, 367, 138, 367, 71], 7, red)
  }

  const studies = { film, speech, data, rf: antenna, mri, satellite, snow, search }
  ;(studies[kind] ?? speech)()
  ctx.restore()
}
