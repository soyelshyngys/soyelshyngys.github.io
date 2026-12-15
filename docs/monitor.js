import { drawSkyline } from './skyline.js'
import { drawIcon } from './disk-art.js'

// All monitor images share a 1792 x 984 texture. Keep the pixel art crisp,
// reserving native resolution for the lettering and fine rules.
function pixels(c, w, h, x, y, scale, paint) {
  const paper = document.createElement('canvas')
  paper.width = w
  paper.height = h
  paint(paper.getContext('2d'), w, h)
  c.imageSmoothingEnabled = false
  c.drawImage(paper, x, y, w * scale, h * scale)
}

function letter(c, s, x, y, size, color, max, style = 'pixel', align = 'left') {
  c.save()
  c.font =
    style === 'pixel'
      ? size + 'px VT323, monospace'
      : '900 condensed ' + size + 'px Archivo, sans-serif'
  c.textAlign = align
  if (style !== 'pixel') {
    c.letterSpacing = -size * 0.02 + 'px'
    c.wordSpacing = size * 0.093 + 'px'
  }
  c.fillStyle = color
  c.fillText(s, x, y, max)
  c.restore()
}

function glass(c, w, h) {
  c.fillStyle = 'rgba(3,5,22,.078)'
  for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 1)
  const g = c.createLinearGradient(0, 0, w * 0.72, h)
  g.addColorStop(0, '#ffd9c019')
  g.addColorStop(0.32, '#ffd9c000')
  g.addColorStop(1, '#5046a90b')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
}

export function drawWallpaper(c, w, h) {
  pixels(c, 448, 246, 0, 0, 4, drawSkyline)
  c.save()
  c.transform(1, 0, -0.118, 1, 0, 0)
  for (const [word, y] of [
    ['SHYNGYS', 224],
    ['BAIZHAN', 405],
  ]) {
    for (const [step, color] of [
      [14, '#0d122b'],
      [8, '#da5e61'],
      [0, '#fff4d6'],
    ]) {
      letter(c, word, 111 + step, y + step, 237, color, 986, 'display')
    }
  }
  c.restore()
  letter(c, 'ML ENGINEER / TRIATHLETE', 74, 501, 81, '#fff6d6', 970)
  glass(c, w, h)
}

export function drawProject(canvas, p, compact = false) {
  const c = canvas.getContext('2d')
  const { width: w, height: h } = canvas
  const color = p.accent
  const ivory = '#fff6df'
  const shadow = '#101021'
  c.save()
  c.fillStyle = shadow
  c.fillRect(0, 0, w, h)
  const glow = c.createRadialGradient(356, 567, 2, 356, 567, 646)
  glow.addColorStop(0, color + '2c')
  glow.addColorStop(1, color + '00')
  c.fillStyle = glow
  c.fillRect(0, 0, w, h)
  c.fillStyle = color
  c.fillRect(0, 0, w, 94)
  letter(c, 'A:\\' + p.id.toUpperCase() + '.EXE', 64, 70, 78, shadow, 700)
  letter(c, p.topic.toUpperCase(), w - 62, 70, compact ? 82 : 72, shadow, 880, 'pixel', 'right')
  letter(c, p.name.toUpperCase(), 57, 284, 195, ivory, w - 130, 'display')
  pixels(c, 128, 114, 46, 314, 4.72, (ctx) => drawIcon(ctx, p.id, color))
  const x = compact ? 655 : 724
  const edge = w - 69
  letter(c, p.metric.toUpperCase(), x, 408, compact ? 98 : 84, color, edge - x)
  const lineH = 398 / p.rows.length
  p.rows.forEach(([label, val, score], i) => {
    const y = 442 + lineH * (i + 0.63)
    letter(c, label, x, y, compact ? 106 : 86, ivory, edge - x - (compact ? 349 : 330))
    letter(c, score, edge, y, compact ? 112 : 91, ivory, compact ? 334 : 324, 'pixel', 'right')
    c.fillStyle = '#323143'
    c.fillRect(x, y + 23, edge - x, 20)
    c.fillStyle = color
    c.fillRect(x, y + 23, ((edge - x) * val) / p.ceiling, 20)
  })
  c.fillStyle = color
  for (let i = 60; i < w - 60; i += 26) c.fillRect(i, h - 115, 14, 4)
  letter(c, p.sample.toUpperCase(), 64, h - 34, compact ? 88 : 73, ivory, 960)
  letter(
    c,
    p.id === 'whisper' ? 'LOWER IS BETTER' : 'HIGHER IS BETTER',
    w - 64,
    h - 34,
    compact ? 88 : 68,
    color,
    700,
    'pixel',
    'right',
  )
  glass(c, w, h)
  c.restore()
}
