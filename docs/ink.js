import { seededRandom } from './random.js'
import { entries, headings, cv, rule, page } from './journal.js'
import { sketch } from './sketch.js'

const black = '#1b1715'
const red = '#a63021'
const green = '#21562e'
const pencil = '#6a5337'
const navy = '#173758'
let grain

// One small reusable tile gives the stock both coarse pulp and fine cotton fibers.
function stock() {
  const tile = document.createElement('canvas')
  const n = (tile.width = tile.height = 512)
  const c = tile.getContext('2d')
  const random = seededRandom(672)
  const image = c.createImageData(n, n)
  for (let i = 0; i < image.data.length; i += 4) {
    const t = random()
    image.data[i] = image.data[i + 1] = image.data[i + 2] = t < 0.5 ? 255 : 26
    image.data[i + 3] = Math.abs(t - 0.5) * 55
  }
  c.putImageData(image, 0, 0)
  c.lineCap = 'round'
  for (let j = 0; j < 2450; j++) {
    c.strokeStyle = random() > 0.4 ? '#74441729' : '#fffde073'
    const x = n * random()
    const y = n * random()
    c.lineWidth = 0.24 + random() * 0.98
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + random() * 9 - 4, y + random() * 6 - 3)
    c.stroke()
  }
  return tile
}

function paper(c, right) {
  const g = c.createLinearGradient(right ? 0 : 1000, 0, right ? 1000 : 0, 0)
  for (const [x, color] of [
    [0, '#7a4625'],
    [0.014, '#aa713f'],
    [0.047, '#d7a764'],
    [0.122, '#edc786'],
    [0.34, '#f5d497'],
    [0.73, '#f5d79b'],
    [0.964, '#ebc487'],
    [0.995, '#f4d296'],
    [1, '#ffe6b8'],
  ]) {
    g.addColorStop(x, color)
  }
  c.fillStyle = g
  c.fillRect(0, 0, 1000, 1400)
  const tint = c.createRadialGradient(370, 840, 50, 370, 840, 910)
  tint.addColorStop(0, '#fffed722')
  tint.addColorStop(0.7, '#bf7c2104')
  tint.addColorStop(1, '#8d551134')
  c.fillStyle = tint
  c.fillRect(0, 0, 1000, 1400)
  grain ??= stock()
  for (const scale of [1, 4, 14]) {
    c.save()
    c.scale(scale, scale)
    c.globalAlpha = scale === 1 ? 0.77 : 0.115
    c.fillStyle = c.createPattern(grain, 'repeat')
    c.fillRect(0, 0, 1000 / scale, 1400 / scale)
    c.restore()
  }
  c.fillStyle = '#51656562'
  for (let n = 0; rule(n) < 1400; n++) c.fillRect(0, rule(n), 1000, 1.95)
  c.fillStyle = '#c4422884'
  for (const x of [99, 105]) c.fillRect(x, 0, 2, 1400)
  if (!right) {
    c.save()
    c.shadowColor = '#5a3618aa'
    c.shadowBlur = 9
    c.shadowOffsetX = 4
    c.shadowOffsetY = 4
    c.beginPath()
    c.moveTo(51, -2)
    c.lineTo(51, 115)
    c.bezierCurveTo(51, 161, 99, 149, 96, 114)
    c.lineTo(89, -3)
    c.lineWidth = 6
    c.strokeStyle = '#78431499'
    c.stroke()
    c.restore()
  }
}

function barrelShade(c) {
  c.save()
  c.scale(1 / page.convertX, 1 / page.convertY)
  c.translate(81, 187.5)
  c.rotate(-0.186)
  // Accumulate soft silhouettes directly in page space, each cast by a
  // different point on the ring. The nib starts a little higher than the grip.
  const random = seededRandom(107)
  c.fillStyle = '#341904'
  for (let i = 0; i < 72; i++) {
    const angle = i * 2.399963
    const spread = i < 44 ? 5.5 : 2
    const radius = Math.sqrt(random()) * spread
    const dx = (i < 44 ? 3.5 : 1.1) + Math.cos(angle) * radius
    const dy = (i < 44 ? 3.4 : 1.5) + Math.sin(angle) * radius
    c.save()
    c.translate(dx, dy)
    c.globalAlpha = i < 44 ? 0.012 : 0.044
    c.beginPath()
    c.moveTo(-69 + dx * 0.5, dy * 0.45)
    c.lineTo(-53, -5.15)
    c.lineTo(58, -5.8)
    c.bezierCurveTo(67, -6, 68, 5.7, 58, 5.9)
    c.lineTo(-53, 5.25)
    c.closePath()
    c.fill()
    c.restore()
  }
  c.restore()
}

export function pageInk(canvas, right, index) {
  const c = canvas.getContext('2d')
  c.save()
  c.scale(canvas.width / 1000, canvas.height / 1400)
  c.lineCap = c.lineJoin = 'round'
  paper(c, right)
  const rng = seededRandom(right ? 2601 + index : 2477)

  // Keep joined strokes within each word, varying pen angle, pressure and baseline between words.
  function write(
    text,
    x,
    y,
    size,
    maxWidth,
    color = black,
    weight = 600,
    align = 'left',
    tilt = 0,
  ) {
    c.save()
    c.translate(x, y)
    c.rotate(tilt)
    c.font = weight + ' ' + size + 'px "Caveat", "Bradley Hand", "Segoe Print", cursive'
    const words = text.split(' ')
    const gap = size * 0.216
    const widths = words.map((word) => c.measureText(word).width)
    const total = widths.reduce((sum, n) => sum + n, 0) + (words.length - 1) * gap
    const ratio = Math.min(1, maxWidth / total)
    c.scale(ratio, 1)
    c.fillStyle = color
    c.strokeStyle = color
    let start = align === 'right' ? -total : 0
    words.forEach((word, i) => {
      c.save()
      c.translate(start, (rng() - 0.5) * 2.7)
      c.rotate((rng() - 0.5) * 0.019)
      c.transform(1, 0, -0.04 - rng() * 0.048, 0.989 + 0.025 * rng(), 0, 0)
      c.lineWidth = (0.003 + rng() * 0.005) * size
      c.globalAlpha = 0.952 + 0.045 * rng()
      c.strokeText(word, 0, 0)
      c.fillText(word, 0, 0)
      c.restore()
      start += gap + widths[i]
    })
    c.restore()
    return total * ratio
  }

  function swipe(x, y, length, color, width, dy = 0) {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    c.moveTo(x, y)
    c.bezierCurveTo(x + length * 0.34, y - 3, x + length * 0.6, y + 1, x + length, y + dy)
    c.stroke()
  }

  function heading(text, x = 122) {
    const w = write(text, x, 126, 144, 784, black, 700, 'left', -0.026)
    swipe(x - 6, 142, w + 23, red, 3.7, -8)
    swipe(x + 3, 149, w - 5, red, 2.5, -5)
  }

  if (!right) {
    heading('Work')
    for (const [line, tip] of headings) {
      const y = rule(line)
      const width = write(tip, 123, y - 6, 68, 795, red, 700, 'left', -0.004)
      swipe(125, y + 2, width, '#9f381ca6', 2.4, -3)
    }
    entries.forEach(({ line, label, when }, i) => {
      const y = rule(line) - 8
      if (index === i) {
        swipe(130, y - 11, 460, '#efa91d4d', 37, -6)
        swipe(124, y - 22, 519, '#ffb5083b', 26, -5)
      }
      write(String(i + 1).padStart(2, '0'), 87, y, 49, 63, pencil, 540, 'right', -0.02)
      write(label, 123, y, 64, 560, black, 600, 'left', -0.002 - 0.006 * rng())
      write(when, 932, y - 2, 51, 224, green, 600, 'right', -0.016 + rng() * 0.018)
    })
    const y = rule(cv.line) - 8
    const width = write(cv.name, 125, y, 65, 500, navy, 650, 'left', -0.015)
    swipe(123, y + 6, width, navy, 2.8, -4)
    c.strokeStyle = navy
    c.lineWidth = 3.4
    c.beginPath()
    c.moveTo(48, y + 1)
    c.lineTo(46, y - 39)
    c.lineTo(69, y - 40)
    c.lineTo(80, y - 28)
    c.lineTo(81, y)
    c.closePath()
    c.stroke()
    c.beginPath()
    c.moveTo(68, y - 40)
    c.lineTo(68, y - 27)
    c.lineTo(79, y - 28)
    for (const d of [19, 11]) {
      c.moveTo(54, y - d)
      c.lineTo(73, y - d - 1)
    }
    c.stroke()
    write('PDF', 929, y, 48, 150, green, 610, 'right', -0.019)
  } else {
    const entry = entries[index]
    const label = entry.note || entry.label
    const w = write(label, 120, 126, 100, 809, black, 688, 'left', -0.014)
    swipe(119, 141, w + 6, red, 3.3, -6)
    swipe(129, 147, w * 0.87, red, 2.2, -4)
    write(entry.where, 125, rule(1) - 7, 59, 481, red, 640, 'left', -0.011)
    write(entry.dates, 950, rule(1) - 8, 48, 329, green, 587, 'right', -0.012)
    c.save()
    c.translate(140, rule(1) + 15)
    c.scale(0.961, 0.948)
    sketch(c, entry.kind)
    c.restore()
    const line = (s, n) =>
      write(s, 121 + (rng() - 0.5) * 8, rule(n) - 8, 56, 825, black, 570, 'left', -0.006 * rng())
    entry.lines.forEach((s, i) => line(s, i + 6))
    entry.more.forEach((s, i) => line(s, i + 11))
    if (entry.url) {
      const y = rule(14) - 8
      const width = write(entry.link, 126, y, 62, 790, navy, 643, 'left', -0.012)
      swipe(128, y + 5, width, navy, 2.7, -3)
    }
    barrelShade(c)
  }
  c.restore()
}
