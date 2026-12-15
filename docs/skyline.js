import { seededRandom } from './random.js'

// A tiny indexed-colour landscape. All coordinates are in the monitor's
// 448 × 246 wallpaper grid so the edges stay on the pixel lattice.
export function drawSkyline(c, w, h) {
  const W = 448
  const H = 246
  const bank = 195
  const X = 353
  const screen = new Uint32Array(W * H)
  const rand = seededRandom(12141997)
  const roll = (n) => Math.floor(rand() * n)
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
  const ramp = (colors, t, x, y) =>
    colors[
      Math.max(0, Math.min(colors.length - 1, Math.floor(t + bayer[(x & 3) + 4 * (y & 3)] / 16)))
    ]
  const point = (x, y, k) => {
    x = Math.round(x)
    y = Math.round(y)
    if (x >= 0 && x < W && y >= 0 && y < H) screen[x + y * W] = k
  }

  function rect(x, y, a, b, k) {
    x = Math.round(x)
    y = Math.round(y)
    for (let j = y; j < y + b; j++) {
      if (j >= 0 && j < H && x < W && x + a > 0) {
        screen.fill(k, j * W + Math.max(x, 0), j * W + Math.min(x + a, W))
      }
    }
  }

  function line(x, y, u, v, k) {
    const n = Math.ceil(Math.max(Math.abs(u - x), Math.abs(v - y)))
    for (let i = 0; i <= n; i++) point(x + ((u - x) * i) / n, y + ((v - y) * i) / n, k)
  }

  function disc(x, y, r, k) {
    for (let j = -r; j <= r; j++) {
      const dx = Math.floor(Math.sqrt(r * r - j * j))
      rect(x - dx, y + j, dx * 2 + 1, 1, k)
    }
  }

  const cream = 0xfffadc
  const gold = 0xffbd62
  const melon = 0xff876a
  const rose = 0xeb5f8d
  const ice = 0xa2d4ff
  const indigo = 0x282347
  const ink = 0x0c102c
  const sky = [
    0x080e25, 0x0f1433, 0x171941, 0x221e4b, 0x302457, 0x412964, 0x5c3373, 0x814080, 0xab4f83,
    0xd96380, 0xf68379, 0xffa476, 0xffce84,
  ]
  for (let y = 0; y < bank; y++) {
    for (let x = 0; x < W; x++) {
      const dusk = y / 168
      const glow = Math.exp(-(((x - 360) / 99) ** 2 + ((y - 122) / 74) ** 2))
      const t =
        0.36 + dusk * 3.7 + Math.pow(dusk, 6) * 7.4 + glow * (4.2 + Math.sin(y * 0.11) * 0.12)
      screen[x + y * W] = ramp(sky, t, x, y)
    }
  }
  // Windbreaks in the last orange light
  for (let i = 0; i < 49; i++) {
    const x = roll(W)
    const y = 109 + roll(56)
    if (x < 290 && y < 140) continue
    const col = sky[Math.max(1, sky.indexOf(screen[x + y * W]) - 2)]
    for (let j = 0; j < 4; j++) rect(x + roll(28) - 8, y - j, roll(44 - j * 8) + 3, 1, col)
    rect(x + 4, y + 1, roll(17) + 1, 1, sky[Math.min(12, sky.indexOf(col) + 3)])
  }
  const star = (x, y, col) => {
    rect(x - 1, y, 3, 1, col)
    rect(x, y - 2, 1, 5, col)
    point(x, y, cream)
  }
  for (let i = 0; i < 220; i++) {
    const x = roll(W)
    const y = roll(133)
    const muted = x > 16 && x < 282 && y > 18
    if (muted && rand() < 0.73) continue
    point(x, y, muted ? 0x5d5080 : [ice, cream, 0x9784d0, 0x595a99][roll(4)])
  }
  for (const [x, y] of [
    [306, 37],
    [412, 84],
    [373, 11],
    [12, 88],
    [227, 12],
    [279, 92],
  ]) {
    star(x, y, ice)
  }
  // A little waxing moon
  for (let dy = -9; dy <= 9; dy++) {
    for (let dx = -9; dx <= 9; dx++) {
      if (dx * dx + dy * dy <= 81 && (dx + 4) ** 2 + (dy + 3) ** 2 > 76) {
        point(403 + dx, 35 + dy, dx - dy > 5 ? cream : 0xffcd98)
      }
    }
  }
  // Distant silhouettes
  for (let x = -5; x < W; ) {
    const y = 151 + roll(17)
    const width = 5 + roll(12)
    rect(x, y, width, bank - y, 0x9a4b79)
    rect(x + 2, y - 2, width - 5, 3, 0x9a4b79)
    if (rand() < 0.28) rect(x + 3, y - 9, 1, 9, 0x9a4b79)
    for (let i = 0; i < 6; i++) rect(x + roll(width), y + roll(21), 1, 1, 0xfa917b)
    x += width - 1
  }
  // Khan Shatyr's asymmetric tent and leaning mast
  for (let j = 0; j < 30; j++) {
    const u = (j / 30) ** 1.8
    const a = 139 - 39 * u
    const b = 139 + 18 * u
    rect(a, 142 + j, Math.ceil(b - a) + 1, 1, 0xaf6489)
    point(a, 142 + j, cream)
    point(b, 142 + j, melon)
    for (let i = 1; i < 6; i++) point(a + ((b - a) * i) / 6, 142 + j, i % 2 ? 0x773e76 : 0xffb17a)
  }
  line(139, 143, 141, 135, 0xd2a4bc)
  point(141, 135, melon)
  const windows = [gold, cream, melon, ice, 0x7977c5, 0x984b87]

  function tower(x, y, a, bright = false) {
    const edge = bright ? 0x735196 : 0x42366e
    const front = bright ? 0x473876 : 0x23204b
    rect(x, y, a, bank - y, front)
    rect(x, y, 3, bank - y, edge)
    rect(x + a * 0.72, y, Math.ceil(a * 0.28), bank - y, bright ? 0x392957 : 0x181834)
    rect(x, y, a, 1, bright ? 0xee8b8c : 0x946395)
    rect(x + 2, y - 2, Math.max(1, a - 6), 2, front)
    for (let j = y + 3; j < bank; j += 3) {
      const b = roll(6)
      for (let i = x + 2; i < x + a - 1; i += 3) {
        if (rand() < 0.54) {
          rect(i, j, rand() < 0.56 ? 1 : 2, 1, rand() < 0.6 ? windows[b] : windows[roll(6)])
        }
      }
    }
  }

  for (let x = -2; x < W; ) {
    const a = 6 + roll(14)
    tower(x, 156 + roll(22), a, true)
    x += a + roll(3)
  }
  for (const [x, y, a] of [
    [2, 136, 22],
    [47, 149, 15],
    [76, 157, 14],
    [155, 145, 18],
    [175, 147, 12],
    [206, 151, 11],
    [233, 145, 25],
    [270, 129, 14],
    [288, 114, 19],
    [308, 138, 13],
    [385, 139, 18],
    [415, 108, 22],
    [437, 99, 15],
  ]) {
    tower(x, y, a)
    if (a > 16) {
      rect(x + 4, y - 5, a - 9, 4, 0x272042)
      rect(x + 6, y - 12, 1, 7, 0x30264f)
      point(x + 6, y - 12, rose)
      rect(x + 1, y + 2, 1, bank - y, 0xf18389)
    }
  }
  // The crown of Baiterek. The diagonal ribs flare around a gilded
  // observation sphere with a dark horizon reflected around its equator.
  const cy = 75
  for (let y = 40; y < 115; y++) {
    for (let x = X - 36; x <= X + 36; x++) {
      const d = Math.hypot(x - X, y - cy)
      if (d < 33 && d > 17 && bayer[(x & 3) + (y & 3) * 4] < (33 - d) * 0.39) {
        point(x, y, d < 23 ? 0xf78c6a : 0xcb5c80)
      }
    }
  }
  rect(X - 1, 49, 3, 13, 0xffb877)
  rect(X, 46, 1, 12, cream)
  point(X, 45, melon)
  const globe = [0x733650, 0xaf474a, 0xd56745, 0xf98843, 0xffad43, 0xffd36b, 0xffec99, cream]
  for (let y = -17; y <= 17; y++) {
    for (let x = -17; x <= 17; x++) {
      const r = Math.hypot(x, y)
      if (r > 17.2) continue
      const s = y + Math.round(2.4 * (1 - (x * x) / 289))
      let t = 4.8 - y * 0.14 - x * 0.09 - (r / 17) ** 3 * 1.5
      if (s >= 0 && s < 3) t = 1.5 + Math.sin(x * 2.1)
      if (s === -1 || s === 3) t = 6
      if (s > 3) t += 1.6
      if (Math.abs((x / (1.5 - r * 0.032)) % 4) < 0.65) t -= 0.92
      point(X + x, cy + y, r > 16.3 ? 0xffdb86 : ramp(globe, t, x, y))
    }
  }
  disc(X - 6, cy - 8, 3, cream)
  star(X - 12, cy - 12, cream)
  rect(X - 4, 92, 9, 87, 0x64416c)
  rect(X - 2, 92, 3, 87, cream)
  for (let j = 0; j < 85; j++) {
    const radius = 5 + 17 * Math.pow((j - 56) / 56, 2)
    for (const side of [-1, 1]) {
      const k = side === 1 ? 0xe2a396 : 0xfff0c0
      if (j % 7 === 0) rect(X - radius, 92 + j, Math.round(radius * 2), 1, 0xe4a39a)
      for (let i = 0; i < 3; i++) {
        point(
          X + side * radius * (1 - i * 0.27),
          92 + j,
          i === 0 ? k : i === 1 ? 0x91496a : 0xffbc72,
        )
      }
    }
  }
  for (const s of [-1, 1]) {
    line(X + s * 5, 145, X + s * 27, 76, cream)
    line(X + s * 5, 146, X + s * 20, 75, gold)
    for (let i = 0; i < 6; i++) {
      const j = i * 5
      line(X + s * (26 - j * 0.32), 78 + j, X + s * 3, 100 + j, cream)
      line(X + s * (24 - j * 0.32), 89 + j, X - s * 4, 104 + j, 0xffc484)
    }
  }
  for (let i = 0; i < 4; i++) {
    rect(X - 10 - i * 3, 174 + i * 2, 21 + i * 6, 2, i % 2 ? 0xf9a367 : 0x563769)
  }
  // Embankment and suspension bridge
  for (let x = -10; x < W; x += 9) {
    tower(x, 176 + roll(10), 10)
    disc(x + 4, 190, roll(5) + 3, ink)
  }
  rect(0, 191, W, 4, ink)
  for (const p of [47, 193]) {
    for (let i = -82; i < 82; i++) {
      const y = 181 - 33 * (1 - Math.abs(i) / 82) ** 2
      point(p + i, y, 0xf4b090)
      if (i % 6 === 0) rect(p + i, y, 1, 182 - Math.floor(y), 0x885b8d)
    }
    rect(p - 2, 146, 5, 48, indigo)
    rect(p, 146, 1, 46, 0xf29286)
    point(p, 145, rose)
  }
  rect(0, 182, 274, 4, ink)
  rect(0, 182, 274, 1, 0xe88d75)
  for (let i = 0; i < 42; i++) rect(roll(271), 181, roll(4) + 1, 1, i % 2 ? cream : rose)
  for (let x = 0; x < W; x += 8) rect(x, 192, 1 + roll(3), 1, rand() < 0.6 ? gold : 0xb792ea)
  // Fractured reflections in the Ishim
  const water = [0x111632, 0x22224d, 0x3b3168, 0x604078, 0x995082]
  for (let y = bank; y < H; y++) {
    const d = (y - bank) / (H - bank)
    for (let x = 0; x < W; x++) {
      const t =
        2.1 +
        Math.sin(x * 0.044) +
        0.55 * Math.sin(y * 2 + x * 0.07) +
        1.5 * Math.exp(-(((x - X) / 26) ** 2)) -
        3 * d
      point(x, y, ramp(water, t, x, y))
    }
    for (let j = 0; j < 26; j++) rect(roll(W), y, 2 + roll(10), 1, water[roll(3)])
    for (const p of [25, 62, 92, 126, 186, 238, 273, 302, 326, 353, 382, 406, 430]) {
      if (rand() > 1 - d * 0.87) continue
      const s = p === X ? 2 : 1
      rect(
        p + (rand() - 0.5) * (8 + 23 * d) * s - 3,
        y,
        roll(6) * s + 1,
        1,
        s === 2 ? [gold, melon, cream][roll(3)] : [rose, 0x9464b3, 0x847fd4, melon][roll(4)],
      )
    }
  }
  for (let i = 0; i < 14; i++) rect(X + roll(10) - 7, bank + roll(28), 2 + roll(10), 1, cream)
  // Near shore, snowy spruce branches and the promenade rail
  for (let x = 0; x < W; x++) {
    const y = 235 + Math.sin(x * 0.03) * 2 + Math.sin(x * 0.13) + roll(3)
    rect(x, y, 1, 18, ink)
    point(x, y, 0x715690)
  }
  rect(0, 229, W, 2, ink)
  rect(0, 228, W, 1, 0x936693)
  for (let x = 0; x < W; x += 16) rect(x, 230, 2, 12, ink)
  for (const [x, y] of [
    [3, 152],
    [24, 184],
    [44, 204],
    [66, 216],
    [398, 216],
    [418, 199],
    [442, 165],
  ]) {
    rect(x - 1, y, 3, H - y, ink)
    for (let j = y; j < 242; j += 3) {
      for (const side of [-1, 1]) {
        const r = 2 + roll(3) + (j - y) * 0.27
        line(x, j, x + r * side, j + r * 0.66, 0x3c3263)
        for (let k = 1; k < 6; k++) line(x, j + k, x + r * side, j + r * 0.72, ink)
      }
    }
  }
  const image = c.createImageData(w, h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const rgb = screen[Math.floor((x * W) / w) + Math.floor((y * H) / h) * W]
      const i = (y * w + x) * 4
      image.data[i] = rgb >> 16
      image.data[i + 1] = (rgb >> 8) & 255
      image.data[i + 2] = rgb & 255
      image.data[i + 3] = 255
    }
  }
  c.putImageData(image, 0, 0)
}
