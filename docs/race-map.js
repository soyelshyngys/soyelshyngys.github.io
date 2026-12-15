import { gap } from './race-data.js'

const tau = Math.PI * 2
const paper = '#fff3d9'
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const defaults = { swim: [0.08, 0.79], bike: [-0.48, 0.77], run: [-0.23, 0.73] }

function stroke(ctx, color, width, path) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  if (path) ctx.stroke(path)
  else ctx.stroke()
}

function dot(ctx, x, y, r, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, tau)
  ctx.fill()
}

function line(ctx, x, y, x2, y2) {
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x2, y2)
}

// An orthographic plot in local metres. Altitude is deliberately exaggerated.
// Cache the grid, curtain and untravelled route until the viewing angle changes.
function plot(base, w, h, stage, angle, tilt) {
  const { points, id, color } = stage
  const { byDistance } = stage
  const spanOf = (i) => Math.max(...points.map((p) => p[i])) - Math.min(...points.map((p) => p[i]))
  const extent = Math.max(40, spanOf(1), spanOf(2))
  const floor = byDistance ? Math.min(...points.map((p) => p[4])) : 0
  const vertical = byDistance
    ? Math.min(26, (extent * 0.18) / Math.max(1, spanOf(4)))
    : id === 'swim'
      ? 0
      : id === 'run'
        ? 10
        : 38
  const scaleBar = byDistance
    ? [1000, 500, 200, 100, 50, 20, 10].find((n) => n <= extent * 0.3)
    : id === 'swim'
      ? 100
      : id === 'bike'
        ? 5000
        : 500
  const ratio = Math.min(1.55, Math.max(0.72, w / 710))
  const co = Math.cos(angle)
  const si = Math.sin(angle)
  const flat = Math.sin(tilt)
  const rise = Math.cos(tilt)
  const rotate = (x, y, z = floor) => [
    co * x - si * y,
    -flat * (si * x + co * y) - (z - floor) * vertical * rise,
  ]
  const shape = points.map(([, x, y, , z]) => rotate(x, y, z))
  const u = shape.map((p) => p[0])
  const v = shape.map((p) => p[1])
  const left = Math.min(...u)
  const right = Math.max(...u)
  const top = Math.min(...v)
  const bottom = Math.max(...v, ...points.map(([, x, y]) => rotate(x, y)[1]))
  const k = Math.min(
    (w * 0.8) / Math.max(40, right - left),
    (h * 0.73) / Math.max(40, bottom - top),
  )
  const cx = w * 0.5 - ((left + right) * k) / 2
  const cy = h * 0.524 - ((top + bottom) * k) / 2
  const project = (x, y, z = floor) => {
    const [u, v] = rotate(x, y, z)
    return [cx + u * k, cy + v * k]
  }
  const route = points.map(([, x, y, , z]) => project(x, y, z))
  const ground = points.map(([, x, y]) => project(x, y))
  const ctx = base
  ctx.clearRect(0, 0, w, h)
  ctx.lineJoin = ctx.lineCap = 'round'
  const halo = ctx.createRadialGradient(w * 0.52, h * 0.59, 0, w * 0.52, h * 0.59, w * 0.72)
  halo.addColorStop(0, color + '1c')
  halo.addColorStop(0.65, '#1e234703')
  halo.addColorStop(1, '#13112500')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, w, h)
  // Rulers are on the same plane as the ground shadow. Use metre multiples
  // rather than a fixed screen-space texture so they rotate with the course.
  const grid = scaleBar / (id === 'bike' ? 4 : 2)
  const span = Math.ceil((2 * (w + h)) / (k * flat * grid))
  for (let i = -span; i <= span; i++) {
    ctx.beginPath()
    ctx.moveTo(...project(-span * grid, i * grid))
    ctx.lineTo(...project(span * grid, i * grid))
    ctx.moveTo(...project(i * grid, -span * grid))
    ctx.lineTo(...project(i * grid, span * grid))
    stroke(ctx, i % 4 ? '#8197c721' : '#aabced35', i % 4 ? 0.7 : 1)
  }
  const shadow = new Path2D()
  for (const p of ground) shadow.lineTo(...p)
  stroke(ctx, '#060a22ab', 7 * ratio, shadow)
  if (vertical) {
    const shade = ctx.createLinearGradient(0, h * 0.09, 0, h * 0.93)
    shade.addColorStop(0, color + '6c')
    shade.addColorStop(1, color + '0a')
    ctx.fillStyle = shade
    ctx.beginPath()
    for (let i = 1; i < route.length; i++) {
      ctx.moveTo(...ground[i - 1])
      ctx.lineTo(...route[i - 1])
      ctx.lineTo(...route[i])
      ctx.lineTo(...ground[i])
      ctx.closePath()
    }
    // Hatch only beneath the line. The track has no measurements for the
    // surrounding terrain.
    ctx.fill()
    ctx.beginPath()
    for (let i = 0; i < route.length; i += 3) {
      ctx.moveTo(...ground[i])
      ctx.lineTo(...route[i])
    }
    stroke(ctx, color + '42', 0.88 * ratio)
  }
  const normal = new Path2D()
  const missing = new Path2D()
  normal.moveTo(...route[0])
  for (let i = 1; i < points.length; i++) {
    if (!byDistance && gap(points[i - 1], points[i])) {
      missing.moveTo(...route[i - 1])
      missing.lineTo(...route[i])
      normal.moveTo(...route[i])
    } else normal.lineTo(...route[i])
  }
  stroke(ctx, '#080d23', 7 * ratio, normal)
  stroke(ctx, color + 'ac', 3.5 * ratio, normal)
  ctx.setLineDash([5 * ratio, 6 * ratio])
  stroke(ctx, color + 'bb', 3 * ratio, missing)
  ctx.setLineDash([])
  // Small flags stand on the actual endpoints. Offset the second flag
  // when the recorded finish almost coincides with the start.
  const [fx, fy] = route.at(-1)
  const [sx, sy] = route[0]
  ctx.save()
  ctx.translate(fx, fy)
  ctx.scale(ratio, ratio)
  line(ctx, 0, 0, 0, -27)
  stroke(ctx, paper, 1.5)
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 3; j++) {
      ctx.fillStyle = (i + j) % 2 ? '#15142a' : paper
      ctx.fillRect(i * 4, -27 + j * 4, 4.2, 4.2)
    }
  }
  ctx.restore()
  if (Math.hypot(fx - sx, fy - sy) > 9 * ratio) {
    dot(ctx, sx, sy, 5 * ratio, paper)
    dot(ctx, sx, sy, 2.8 * ratio, '#201b32')
  }
  // Compass and true horizontal scale.
  const unit = Math.max(0.84, ratio)
  ctx.save()
  ctx.translate(w - 34 * unit, 35 * unit)
  ctx.scale(unit, unit)
  ctx.rotate(Math.atan2(-si, co * flat))
  ctx.beginPath()
  ctx.moveTo(0, -13)
  ctx.lineTo(6, 10)
  ctx.lineTo(0, 6)
  ctx.lineTo(-6, 10)
  ctx.closePath()
  ctx.fillStyle = paper
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(0, -13)
  ctx.lineTo(6, 10)
  ctx.lineTo(0, 6)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  ctx.font = '17px VT323, monospace'
  ctx.textAlign = 'center'
  ctx.fillStyle = paper
  ctx.fillText('N', 0, -16)
  ctx.restore()
  const scale = scaleBar * k
  const margin = 17 * unit
  ctx.beginPath()
  ctx.moveTo(margin, h - margin - 4)
  ctx.lineTo(margin, h - margin)
  ctx.lineTo(margin + scale, h - margin)
  ctx.lineTo(margin + scale, h - margin - 4)
  stroke(ctx, paper, 1.4)
  ctx.fillStyle = paper
  ctx.font = 17 * unit + 'px VT323, monospace'
  ctx.fillText(scaleBar >= 1000 ? scaleBar / 1000 + ' km' : scaleBar + ' m', margin, h - margin - 9)
  return { project, route, ratio }
}

export function raceMap(canvas, reset, overhead) {
  const ctx = canvas.getContext('2d')
  const base = document.createElement('canvas')
  const staticLayer = base.getContext('2d')
  let angle = 0
  let tilt = 0
  let drag
  let layout
  let shown
  let last

  function draw(point = last) {
    if (!point) return
    last = point
    const { stage } = point
    const leg = stage.before || stage
    if (shown !== leg) {
      shown = leg
      const initial = defaults[leg.id] || [-0.55, 0.88]
      angle = initial[0]
      tilt = initial[1]
      layout = null
    }
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    const pixel = Math.min(2, devicePixelRatio || 1)
    const width = Math.round(w * pixel)
    const height = Math.round(h * pixel)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = base.width = width
      canvas.height = base.height = height
      ctx.setTransform(pixel, 0, 0, pixel, 0, 0)
      staticLayer.setTransform(pixel, 0, 0, pixel, 0, 0)
      layout = null
    }
    if (!layout) {
      layout = plot(staticLayer, w, h, leg, angle, tilt)
      overhead.setAttribute('aria-pressed', String(tilt === Math.PI / 2))
    }
    ctx.clearRect(0, 0, w, h)
    ctx.drawImage(base, 0, 0, w, h)
    const { project, route, ratio } = layout
    const { color, points } = leg
    const end = stage.before ? route.length - 1 : point.index
    const [x, y] = stage.before ? route.at(-1) : project(point.x, point.y, point.altitude)
    const covered = new Path2D()
    covered.moveTo(...route[0])
    for (let j = 1; j <= end; j++) {
      if (!leg.byDistance && gap(points[j - 1], points[j])) covered.moveTo(...route[j])
      else covered.lineTo(...route[j])
    }
    if (!stage.before && !point.estimated) covered.lineTo(x, y)
    ctx.lineCap = ctx.lineJoin = 'round'
    stroke(ctx, color + '42', 9 * ratio, covered)
    stroke(ctx, color, 4.4 * ratio, covered)
    stroke(ctx, '#fffee494', 1.3 * ratio, covered)
    const r = ratio * 7
    if (!stage.before) {
      const [px, py] = project(point.x, point.y)
      line(ctx, x, y, px, py)
      stroke(ctx, paper, 1.3)
      dot(ctx, px, py, r * 0.5, '#faebbe')
    }
    dot(ctx, x, y, r * 2.15, color + '42')
    dot(ctx, x, y, r * 1.28, '#0e1830')
    dot(ctx, x, y, r, paper)
    dot(ctx, x, y, r * 0.62, point.estimated ? '#161b30' : color)
  }

  function rotate(dx, dy) {
    angle += dx
    tilt = clamp(tilt + dy, 0.33, Math.PI / 2)
    layout = null
    draw()
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  })
  canvas.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return
    rotate(
      ((drag.x - e.clientX) * 4) / canvas.clientWidth,
      ((e.clientY - drag.y) * 1.7) / canvas.clientHeight,
    )
    drag.x = e.clientX
    drag.y = e.clientY
  })
  canvas.addEventListener('lostpointercapture', () => {
    drag = null
  })
  canvas.addEventListener('keydown', (e) => {
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    rotate(
      e.key === 'ArrowLeft' ? 0.12 : e.key === 'ArrowRight' ? -0.12 : 0,
      e.key === 'ArrowUp' ? 0.1 : e.key === 'ArrowDown' ? -0.1 : 0,
    )
  })
  reset.addEventListener('click', () => {
    shown = null
    draw()
  })
  overhead.addEventListener('click', () => {
    if (!shown) return
    if (tilt === Math.PI / 2) {
      shown = null
      draw()
    } else {
      angle = 0
      tilt = Math.PI / 2
      layout = null
      draw()
    }
  })
  const observer = new ResizeObserver(() => draw())
  observer.observe(canvas)
  return {
    draw,
    clear() {
      shown = layout = last = null
    },
  }
}
