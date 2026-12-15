// Five tiny sprites. Draw on whole pixels so the same originals can be
// printed on disk labels and enlarged on the monitor with nearest sampling.
export function drawIcon(c, id, accent) {
  const night = '#0d1027'
  const ink = '#222143'
  const shade = '#3d3b69'
  const steel = '#676796'
  const lilac = '#a4a8d9'
  const ice = '#d7e1f2'
  const white = '#fff6df'
  const coral = '#ff906d'
  const gold = '#f5cc60'
  const rect = (x, y, w, h, color) => {
    c.fillStyle = color
    c.fillRect(Math.round(x), Math.round(y), w, h)
  }
  const dot = (x, y, color, size = 1) => rect(x, y, size, size, color)

  function stroke(color, size, ...xy) {
    for (let k = 2; k < xy.length; k += 2) {
      const x = xy[k - 2]
      const y = xy[k - 1]
      const dx = xy[k] - x
      const dy = xy[k + 1] - y
      const count = Math.max(Math.abs(dx), Math.abs(dy), 1)
      const off = Math.floor(size / 2)
      for (let j = 0; j <= count; j++) {
        dot(x + (j * dx) / count - off, y + (j * dy) / count - off, color, size)
      }
    }
  }

  function poly(color, ...xy) {
    const yy = xy.filter((_, i) => i % 2)
    for (let y = Math.min(...yy); y < Math.max(...yy); y++) {
      const cuts = []
      for (let i = 0; i < xy.length; i += 2) {
        const j = (i + 2) % xy.length
        const y0 = xy[i + 1]
        const y1 = xy[j + 1]
        if (y0 <= y !== y1 <= y) {
          cuts.push(Math.round(xy[i] + ((xy[j] - xy[i]) * (y - y0)) / (y1 - y0)))
        }
      }
      cuts.sort((a, b) => a - b)
      for (let i = 0; i < cuts.length; i += 2) rect(cuts[i], y, cuts[i + 1] - cuts[i], 1, color)
    }
  }

  function oval(x, y, a, b, color) {
    for (let k = -b; k <= b; k++) {
      const r = Math.round(a * Math.sqrt(1 - (k * k) / (b + 0.25) ** 2))
      rect(x - r, y + k, 2 * r + 1, 1, color)
    }
  }

  const glint = (x, y, color = white, r = 3) => {
    rect(x - r, y, r * 2 + 1, 1, color)
    rect(x, y - r, 1, r * 2 + 1, color)
    if (r > 3) rect(x - 1, y - 1, 3, 3, color)
  }

  function scan() {
    // Acquisition brackets and graduated guides.
    for (const sign of [-1, 1]) {
      const x = 64 + sign * 57
      for (const y of [9, 104]) stroke(steel, 2, x - sign * 14, y, x, y, x, y + (y < 57 ? 12 : -12))
      for (let k = 0; k < 13; k++) {
        rect(x - (sign === 1 ? 4 : 0), 32 + 4 * k, k % 3 ? 2 : 5, 1, shade)
      }
    }
    for (const [a, b, color] of [
      [43, 53, steel],
      [42, 52, ice],
      [40, 50, shade],
      [38, 48, night],
    ]) {
      oval(64, 57, a, b, color)
    }
    for (const sign of [-1, 1]) {
      const mirror = (xy) => xy.map((v, i) => (i % 2 ? v : 64 + v * sign))
      const shape = (color, ...xy) => poly(color, ...mirror(xy))
      shape(
        steel,
        2,
        17,
        6,
        14,
        13,
        15,
        19,
        19,
        25,
        25,
        27,
        30,
        31,
        35,
        32,
        41,
        36,
        49,
        35,
        58,
        37,
        66,
        33,
        76,
        29,
        80,
        26,
        88,
        20,
        94,
        12,
        99,
        6,
        98,
        2,
        94,
        1,
        77,
        6,
        72,
        2,
        62,
      )
      shape(
        lilac,
        3,
        24,
        11,
        19,
        19,
        24,
        27,
        39,
        30,
        54,
        28,
        73,
        20,
        86,
        8,
        94,
        4,
        90,
        6,
        75,
        3,
        60,
      )
      shape(
        shade,
        1,
        53,
        6,
        48,
        11,
        46,
        14,
        50,
        10,
        57,
        10,
        65,
        17,
        74,
        14,
        78,
        8,
        72,
        3,
        73,
        1,
        70,
      )
      shape(night, 2, 53, 9, 50, 6, 56, 5, 65, 10, 69, 4, 68, 1, 63)
      for (const p of [
        [2, 25, 8, 25, 12, 20],
        [5, 35, 9, 33, 15, 34, 19, 29, 18, 23],
        [28, 32, 23, 37, 24, 42, 20, 45, 20, 50],
        [33, 47, 29, 46, 26, 51],
        [35, 57, 27, 57, 23, 61, 18, 60],
        [33, 72, 28, 68, 28, 64],
        [23, 84, 22, 76, 18, 72],
        [2, 83, 10, 82, 14, 86, 13, 90, 10, 95],
        [12, 41, 15, 45, 15, 50],
        [4, 44, 5, 41, 9, 39],
        [32, 76, 28, 76, 25, 72],
      ]) {
        const a = mirror(p)
        stroke(ice, 3, ...a.map((v, i) => (i % 2 ? v - 1 : v)))
        stroke(shade, 2, ...a)
      }
      for (let k = 0; k < 3; k++) {
        stroke(ice, 1, ...mirror([6, 76 + k * 2, 9, 75 + k * 2, 14, 79 + k * 2]))
      }
    }
    // Localised irregular contour, drawn separately from the two hemispheres.
    oval(84, 42, 12, 13, '#743853')
    poly(accent, 74, 37, 78, 32, 86, 31, 90, 36, 94, 38, 93, 48, 87, 53, 81, 52, 76, 47)
    poly('#d35052', 78, 39, 83, 34, 88, 37, 90, 44, 86, 48, 81, 47)
    stroke(white, 2, 76, 40, 79, 35, 84, 33, 88, 34)
    for (const s of [-1, 1]) {
      stroke(accent, 1, 84, 42 + s * 14, 84, 42 + s * 30)
      stroke(accent, 1, 84 + s * 14, 42, 84 + s * 35, 42)
      for (const t of [-1, 1]) {
        stroke(white, 2, 84 + s * 8, 42 + t * 14, 84 + s * 14, 42 + t * 14, 84 + s * 14, 42 + t * 8)
      }
    }
    glint(84, 42, white, 3)
  }

  function snowfall() {
    // A winter dusk behind the runway.
    for (let y = -44; y <= 44; y++) {
      const w = Math.round(54 * Math.sqrt(1 - (y * y) / 1980))
      const color =
        y < -24
          ? ink
          : y < -12
            ? '#343566'
            : y < 3
              ? '#4a5493'
              : y < 14
                ? '#8c86be'
                : y < 22
                  ? '#e49a9d'
                  : lilac
      rect(65 - w, 55 + y, w * 2 + 1, 1, color)
    }
    oval(85, 58, 12, 12, '#ffb481')
    oval(85, 58, 10, 10, white)
    for (const [x, y, w] of [
      [90, 52, 20],
      [96, 54, 8],
      [54, 62, 31],
      [65, 64, 22],
    ]) {
      rect(x, y, w, 1, '#f2adc3')
    }
    poly(
      steel,
      12,
      69,
      25,
      61,
      31,
      63,
      44,
      57,
      61,
      67,
      74,
      63,
      91,
      68,
      108,
      59,
      118,
      68,
      112,
      79,
      16,
      79,
    )
    for (let i = 0; i < 14; i++) {
      const h = 3 + ((i * 7) % 10)
      const x = 11 + i * 8
      rect(x, 81 - h, 9, h, shade)
      rect(x, 81 - h, 9, 2, ice)
      if (i % 3) rect(x + 2, 84 - h, 5, 1, gold)
    }
    poly(accent, 8, 80, 121, 80, 109, 94, 96, 101, 80, 106, 43, 105, 19, 96)
    poly(shade, 68, 79, 80, 79, 112, 104, 22, 104)
    poly(ink, 69, 79, 79, 79, 101, 104, 34, 104)
    for (let k = 0; k < 5; k++) {
      const y = [80, 83, 87, 93, 101][k]
      rect(74 - k * 2, y, k + 1, k + 1, white)
      for (const s of [-1, 1]) {
        dot(75 + s * (9 + (y - 79) * 1.65) - (y - 79) / 3, y, gold, k < 3 ? 2 : 3)
      }
    }
    // Control tower, with a glazed cab and a beacon.
    rect(33, 14, 2, 12, ice)
    dot(32, 12, coral, 4)
    rect(44, 19, 1, 9, accent)
    poly(night, 21, 41, 49, 41, 45, 51, 44, 85, 27, 85, 27, 51)
    rect(29, 52, 9, 30, ice)
    rect(37, 52, 5, 32, steel)
    for (let i = 0; i < 5; i++) rect(34, 54 + i * 6, 4, 2, shade)
    poly(ink, 14, 29, 56, 29, 50, 44, 19, 44)
    poly('#3583ae', 18, 31, 52, 31, 48, 40, 21, 40)
    for (let k = 0; k < 4; k++) {
      poly(accent, 20 + k * 8, 31, 26 + k * 8, 31, 25 + k * 8, 37, 22 + k * 8, 37)
    }
    rect(16, 42, 38, 3, night)
    rect(16, 41, 38, 2, white)
    rect(20, 25, 30, 4, shade)
    rect(23, 23, 24, 2, ice)
    rect(13, 28, 44, 3, white)
    for (let k = 0; k < 5; k++) rect(24 + 5 * k, 46, 3, 1, gold)
    // Rising jet, in front of the snow.
    poly(
      accent,
      62,
      28,
      66,
      26,
      73,
      29,
      84,
      23,
      69,
      17,
      75,
      14,
      93,
      19,
      106,
      12,
      112,
      12,
      114,
      15,
      110,
      19,
      97,
      25,
      90,
      40,
      84,
      43,
      87,
      29,
      69,
      35,
    )
    stroke(white, 2, 70, 31, 107, 13, 111, 13)
    stroke(white, 2, 75, 15, 92, 20)
    rect(105, 15, 4, 2, night)
    for (let j = 0; j < 6; j++) rect(81 + 4 * j, 28 - j * 2, 2, 1, shade)
    for (const [x, y] of [
      [11, 18],
      [20, 54],
      [53, 10],
      [60, 42],
      [110, 37],
      [51, 65],
      [9, 90],
      [115, 89],
    ]) {
      glint(x, y, white, 3)
    }
    for (let i = 1; i < 55; i++) {
      dot(5 + ((i * 51) % 117), 6 + ((i * i * 57) % 69), ice, i % 5 ? 1 : 2)
    }
  }

  function cassette() {
    const amber = '#bc6738'
    // Peaks of a recording behind the shell.
    for (let i = 0; i < 32; i++) {
      const h = Math.round(3 + Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.28)) * 14)
      rect(17 + i * 3, 22 - h, 2, h, i % 5 ? amber : accent)
      rect(17 + i * 3, 20 - h, 2, 1, white)
    }
    poly(amber, 5, 26, 10, 21, 118, 21, 123, 26, 123, 95, 119, 99, 9, 99, 5, 95)
    rect(5, 27, 118, 65, accent)
    rect(8, 23, 112, 72, accent)
    stroke(white, 2, 6, 40, 6, 26, 10, 22, 116, 22)
    rect(13, 28, 102, 48, ink)
    rect(16, 26, 96, 52, night)
    rect(16, 28, 96, 18, white)
    rect(16, 41, 96, 4, coral)
    rect(16, 45, 96, 3, amber)
    rect(16, 48, 96, 5, shade)
    for (let k = 0; k < 5; k++) {
      poly(k % 2 ? night : coral, 22 + k * 5, 29, 25 + k * 5, 29, 21 + k * 5, 39, 18 + k * 5, 39)
    }
    rect(51, 32, 54, 1, lilac)
    rect(51, 36, 54, 1, lilac)
    rect(16, 64, 96, 10, shade)
    for (let k = 0; k < 3; k++) rect(16, 65 + k * 3, 96, 2, [coral, accent, '#65dec6'][k])
    rect(37, 46, 54, 21, night)
    rect(49, 51, 30, 13, steel)
    rect(51, 53, 26, 9, lilac)
    oval(48, 57, 13, 10, ink)
    rect(49, 50, 20, 2, night)
    rect(49, 62, 20, 4, night)
    for (let k = 0; k < 6; k++) rect(54 + 4 * k, 65, 1, 2 + (k % 2), ice)
    for (const x of [37, 91]) {
      for (const [r, color] of [
        [14, night],
        [12, steel],
        [11, ink],
        [9, ice],
        [7, night],
      ]) {
        oval(x, 57, r, r, color)
      }
      for (let k = 0; k < 6; k++) {
        dot(x + 6 * Math.cos((k * Math.PI) / 3) - 1, 56 + 6 * Math.sin((k * Math.PI) / 3), white, 2)
      }
      rect(x - 3, 46, 7, 1, white)
    }
    poly(amber, 22, 96, 28, 79, 100, 79, 106, 96)
    poly(ink, 24, 96, 30, 81, 98, 81, 104, 96)
    for (let k = 0; k < 4; k++) rect(33, 83 + k * 3, 62, 1, shade)
    for (const x of [39, 49, 79, 89]) {
      oval(x, 90, 4, 4, steel)
      oval(x, 90, 3, 3, night)
    }
    for (const x of [11, 117]) {
      for (const y of [28, 90]) {
        oval(x, y, 3, 3, amber)
        oval(x, y, 2, 2, night)
        glint(x, y, steel, 1)
      }
    }
    stroke(
      amber,
      2,
      40,
      100,
      48,
      105,
      59,
      106,
      74,
      101,
      82,
      102,
      86,
      106,
      82,
      109,
      77,
      107,
      75,
      102,
      86,
      98,
    )
    glint(112, 20, white, 5)
    glint(18, 99, white, 3)
  }

  function parcel() {
    const dark = '#247476'
    const mid = '#40ad92'
    // Two cardboard flaps, the overlap, and the side where the tape ends.
    poly(ink, 7, 80, 57, 61, 109, 84, 65, 109, 43, 109)
    poly(mid, 8, 29, 57, 49, 57, 104, 8, 82)
    poly(dark, 57, 49, 104, 29, 104, 82, 57, 104)
    poly(accent, 8, 29, 54, 7, 104, 29, 57, 52)
    stroke(white, 2, 8, 29, 54, 7, 103, 29)
    stroke(ink, 2, 8, 30, 57, 53, 104, 30)
    stroke(accent, 2, 9, 32, 9, 81, 56, 103, 102, 82, 103, 31)
    stroke(ice, 1, 56, 54, 56, 101)
    poly(white, 27, 20, 39, 15, 89, 36, 77, 42)
    poly(ice, 77, 42, 89, 36, 89, 56, 84, 55, 80, 61, 77, 60)
    stroke(steel, 1, 33, 18, 83, 39)
    poly(white, 15, 44, 47, 59, 47, 84, 15, 69)
    for (let i = 0; i < 12; i++) rect(18 + i * 2, 49 + i, 1 + (i % 4 === 0), 13, ink)
    stroke(steel, 1, 18, 65, 42, 77)
    stroke(dark, 2, 16, 76, 29, 82)
    stroke(ink, 16, 88, 75, 113, 100)
    stroke(dark, 12, 88, 75, 113, 100)
    stroke(accent, 6, 89, 72, 115, 98)
    stroke(ice, 2, 96, 78, 115, 97)
    for (const [r, color] of [
      [26, night],
      [24, white],
      [22, lilac],
      [20, night],
      [18, '#19455e'],
    ]) {
      oval(78, 63, r, r, color)
    }
    stroke('#30737e', 3, 64, 65, 75, 52)
    stroke('#30737e', 2, 73, 76, 91, 58)
    stroke(accent, 5, 68, 64, 75, 71, 89, 56)
    stroke(white, 1, 67, 62, 75, 70, 88, 55)
    glint(63, 45, white, 5)
    glint(14, 12, accent, 3)
    glint(115, 45, accent, 3)
  }

  function film() {
    // A pair of curling leaders and three different exposures of the same valley.
    const wave = (x) => Math.round(53 + 15 * Math.sin((x - 45) / 18))
    for (let x = 4; x <= 123; x++) {
      const y = wave(x)
      const n = x - 4
      const k = n % 40
      const i = Math.floor(n / 40)
      rect(x, y - 29, 1, 63, shade)
      rect(x, y - 30, 1, 59, accent)
      rect(x, y - 29, 1, 57, i === 1 ? '#69509f' : '#8164b4')
      rect(x, y - 22, 1, 44, night)
      if (n % 8 >= 2 && n % 8 < 7) {
        rect(x, y - 27, 1, 4, night)
        rect(x, y + 23, 1, 4, night)
      }
      if (k < 2 || k > 37) continue
      const sky = [
        ['#548bc9', '#83d8ff', '#ffe598'],
        ['#753f8c', '#fa7668', '#ffc566'],
        ['#302452', '#504797', '#958ac4'],
      ][i]
      rect(x, y - 20, 1, 41, sky[0])
      rect(x, y - 13, 1, 34, sky[1])
      rect(x, y - 6, 1, 27, sky[2])
      const dx = k - [13, 22, 29][i]
      if (Math.abs(dx) < 6) {
        const r = Math.floor(Math.sqrt(35 - dx * dx))
        rect(x, y - [10, 4, 12][i] - r, 1, 2 * r + 1, white)
      }
      if (i === 2 && k % 7 === 3) dot(x, y - 18 + ((k * 5) % 9), white)
      const d = Math.min(Math.abs(k - 13), Math.abs(k - 33) + 3)
      const peak = Math.min(8, Math.round(-4 + d * 1.05))
      rect(x, y + peak, 1, 21 - peak, [steel, '#ad4563', '#493273'][i])
      if (d < 4) rect(x, y + peak, 1, 3, ice)
      const near = Math.round(7 + 3 * Math.sin(k * 0.19 + i))
      rect(x, y + near, 1, 21 - near, ink)
      if (k > 10 && k < 32) {
        rect(x, y + 12, 1, 9, shade)
        if (Math.abs(k - 21) < 5 && k % 5) rect(x, y + 12 + (k % 3) * 3, 1, 1, sky[2])
      }
    }
    for (const [x, y, r] of [
      [9, 97, 3],
      [22, 88, 5],
      [79, 14, 4],
      [95, 22, 2],
      [109, 17, 5],
      [116, 89, 3],
    ]) {
      glint(x, y, r === 3 ? gold : white, r)
    }
    stroke(accent, 1, 41, 95, 55, 102, 70, 105, 84, 103)
    stroke(steel, 1, 53, 105, 68, 109, 75, 109)
  }

  c.save()
  const draw = { tumour: scan, snowfall, whisper: cassette, matcher: parcel, framebench: film }[id]
  if (draw) draw()
  c.restore()
}
