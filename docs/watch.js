import { seededRandom } from './random.js'
import * as T from './lib/three.module.min.js'
import { model } from './studio.js'
import { pi, put, mesh, pbr, ink, box, cylinder, texture } from './materials.js'
import { duration, chronograph } from './stopwatch.js'

export const watchModel = (read) => model('./assets/watch.bin?v=9e505c9c0d11', read)
const clock = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Almaty',
})
const date = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: '2-digit',
  month: 'short',
  timeZone: 'Asia/Almaty',
})
const orange = '#ff6724'
const icy = '#8fe4ee'
const ivory = '#f5f7eb'

function dial(c, time, timer, elapsed) {
  const timing = timer.running || elapsed > 0
  const progress = ((timing ? elapsed : time.getTime()) % 60000) / 60000
  const bg = c.createLinearGradient(0, 0, 480, 512)
  bg.addColorStop(0, '#303745')
  bg.addColorStop(0.47, '#101521')
  bg.addColorStop(1, '#050711')
  c.fillStyle = bg
  c.fillRect(0, 0, 512, 512)
  c.save()
  c.translate(256, 256)
  // Contours continue under the numerals like the elevation traces on a route map.
  c.lineWidth = 1.7
  c.strokeStyle = '#4f809645'
  for (let i = 0; i < 16; i++) {
    c.beginPath()
    for (let x = -270; x <= 270; x += 4) {
      c.lineTo(
        x,
        68 +
          i * 11 +
          24 * Math.sin(x * 0.021 + i * 0.078) +
          13 * Math.cos(x * 0.031 - i * 0.14) +
          10 * Math.sin(x * 0.07),
      )
    }
    c.stroke()
  }
  c.lineWidth = 11
  for (const [color, fraction] of [
    ['#485565', 1],
    [timer.running ? icy : orange, progress],
  ]) {
    c.beginPath()
    c.arc(0, 0, 237, -pi / 2, pi * 2 * fraction - pi / 2)
    c.strokeStyle = color
    c.stroke()
  }
  c.fillStyle = ivory
  for (let j = 0; j < 12; j++) {
    c.fillRect(-2, -222, 4, j % 3 ? 7 : 13)
    c.rotate(pi / 6)
  }

  function label(value, y, size, color, width = 372) {
    c.font = '800 condensed ' + size + 'px Archivo, sans-serif'
    c.textAlign = 'center'
    c.fillStyle = color
    c.fillText(value, 0, y, width)
  }

  c.beginPath()
  c.moveTo(-23, -142)
  c.lineTo(0, -178)
  c.lineTo(23, -142)
  c.lineTo(0, -155)
  c.closePath()
  c.fillStyle = orange
  c.fill()
  label(
    timing
      ? timer.running
        ? 'LAP ' + String(timer.count + 1).padStart(2, '0')
        : 'PAUSED'
      : date.format(time).toUpperCase(),
    -87,
    36,
    icy,
  )
  label(timing ? duration(elapsed) : clock.format(time), 49, 164, ivory, 377)
  label(timing ? 'ASTANA   ' + clock.format(time) : 'A S T A N A', 112, 35, orange)
  label('SWIM   /   BIKE   /   RUN', 164, 23, ivory)
  c.restore()
}

// A missing accessory must never stop the rest of the room from opening.
function simpleCase() {
  const group = new T.Group()
  const nylon = pbr(0x232734)
  const band = pbr(0xff5a24)
  cylinder(group, nylon, 0, 0.007, 0, 0.025, 0.014)
  box(group, band, 0, 0.002, 0.016, 0.023, 0.004, 0.25, 0.002)
  return group
}

function brushed(asset) {
  const rough = texture(512, 512, (c) => {
    const random = seededRandom(823)
    for (let i = 0; i < 370; i++) {
      c.strokeStyle = 'hsl(0,0%,' + (60 + 40 * random()) + '%)'
      c.lineWidth = 1.4
      c.beginPath()
      c.arc(256, 256, i * 0.75, 0, 2 * pi)
      c.stroke()
    }
  })
  asset.traverse((node) => {
    if (!node.isMesh) return
    node.userData.imported = true
    if (node.material.name !== 'Brushed titanium') return
    const geo = node.geometry
    const points = geo.attributes.position
    const uv = new Float32Array(points.count * 2)
    for (let i = 0; i < points.count; i++) {
      uv[2 * i] = 0.5 + points.getX(i) / 0.056
      uv[2 * i + 1] = 0.5 + points.getZ(i) / 0.056
    }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
    node.material.roughnessMap = rough
    node.material.roughness = 0.48
  })
}

export function sportsWatch(table, asset) {
  const watch = put(table, new T.Group(), 0.076, 0, 0.552)
  watch.rotation.y = -0.31
  watch.scale.setScalar(1.24)
  if (asset) brushed(asset)
  const shell = asset || simpleCase()
  shell.traverse((node) => {
    node.userData.imported = true
  })
  watch.add(shell)
  const map = texture(512, 512, () => {})
  const face = mesh(watch, new T.CircleGeometry(0.0185, 96), ink(0xffffff, { map }), 0, 0.01403, 0)
  face.rotation.x = -pi / 2
  const timer = chronograph()
  let display
  let changed = true
  let stamp = 0

  function buttons() {
    const toggle = document.getElementById('timer-start')
    toggle.textContent = timer.running
      ? 'Pause'
      : timer.elapsed(performance.now())
        ? 'Resume'
        : 'Start'
    toggle.setAttribute('aria-pressed', String(timer.running))
    document.getElementById('timer-lap').disabled = !timer.running
    document.getElementById('timer-reset').disabled =
      timer.running || !timer.elapsed(performance.now())
    document.getElementById('laps').innerHTML = timer.laps
      .map(
        ({ lap, split, total }) =>
          '<li><span>Lap ' +
          lap +
          '</span><span>+' +
          duration(split) +
          '</span><span>' +
          duration(total) +
          '</span></li>',
      )
      .join('')
  }

  function control(command) {
    timer[command](performance.now())
    changed = true
    buttons()
  }

  function tick(now, close) {
    // Only redraw the little dial at stopwatch resolution during inspection.
    const next = Math.floor(
      (close && timer.running ? now : Date.now()) / (close ? (timer.running ? 100 : 1000) : 60000),
    )
    if (!changed && stamp === next) return false
    changed = false
    stamp = next
    const elapsed = timer.elapsed(now)
    if (display) display.textContent = duration(elapsed)
    dial(map.image.getContext('2d'), new Date(), timer, elapsed)
    map.needsUpdate = true
    return true
  }

  function show(visible) {
    display = visible ? document.getElementById('timer-value') : null
    if (visible) buttons()
    changed = true
  }

  return {
    watch,
    tick,
    show,
    control,
    upgrade(full) {
      brushed(full)
      watch.remove(shell)
      watch.add(full)
      changed = true
      return shell
    },
  }
}
