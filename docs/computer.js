import { Matrix4 } from './lib/three.module.min.js'
import { drawSkyline } from './skyline.js'
import { projects } from './projects.js'
import { command } from './shell.js'

// Pixel runner on the riverbank. The joints change with the foot strike.
function sprint(canvas) {
  const ctx = canvas.getContext('2d')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const start = performance.now()
  canvas.hidden = false
  let frame

  function draw(now) {
    const t = (now - start) / 1000
    if (t > 7.5 || canvas.hidden) {
      canvas.hidden = true
      return
    }
    const x = reduced ? 360 : Math.round((460 * t) / 7.5) - 6
    const phase = Math.floor((reduced ? 0.12 : t) * 14) % 8
    const stride = [0, 2, 4, 5, 4, 2, 0, -2][phase]
    ctx.clearRect(0, 0, 448, 28)
    ctx.fillStyle = '#10162c'
    ctx.fillRect(0, 24, 448, 4)
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = (i + j) % 2 ? '#ffe5aa' : '#110e26'
        ctx.fillRect(403 + 2 * i, 16 + 2 * j, 2, 2)
      }
    }

    function rect(dx, y, w, h, color) {
      ctx.fillStyle = color
      ctx.fillRect(x + dx, y, w, h)
    }

    const skin = '#ffce95'
    const blue = '#4f71cf'
    const vest = '#ff6531'
    const dark = '#222343'
    rect(-5, 24, 11, 1, '#020416')
    const bob = phase % 4 < 2 ? 0 : -1
    for (let j = 0; j < 2; j++) {
      const d = j ? stride - 2 : 2 - stride
      const y = (j ? phase < 4 : phase >= 4) ? 17 : 20
      for (let s = 0; s <= 6; s++) {
        rect(Math.round((d * s) / 6), Math.round(15 + ((y - 15) * s) / 6), 2, 3, j ? skin : blue)
      }
      rect(d, y + 2, 4, 2, blue)
      rect(d + 1, y + 3, 4, 1, vest)
      rect(-d, 11 + bob, 2, 3, skin)
      rect(Math.min(0, -d), 11 + bob, Math.abs(d) + 1, 2, j ? vest : dark)
    }
    rect(1, 4 + bob, 4, 5, skin)
    rect(0, 3 + bob, 5, 2, dark)
    rect(1, 4 + bob, 6, 1, vest)
    rect(-1, 9 + bob, 5, 6, vest)
    rect(-1, 15 + bob, 5, 3, dark)
    rect(1, 11 + bob, 3, 2, '#fffdd9')
    if (!reduced) frame = requestAnimationFrame(draw)
  }

  draw(start)
  const finish = reduced
    ? setTimeout(() => {
        canvas.hidden = true
      }, 3000)
    : null
  return () => {
    clearTimeout(finish)
    cancelAnimationFrame(frame)
    canvas.hidden = true
  }
}

function shell(root, open, activate) {
  const input = root.querySelector('#os-input')
  const log = root.querySelector('#os-log')
  const history = []
  let index = 0
  let cancel

  function print(text, typed = false) {
    const row = document.createElement('div')
    row.textContent = text
    if (typed) row.className = 'typed'
    log.append(row)
    if (log.childElementCount > 64) log.firstChild.remove()
    log.scrollTop = log.scrollHeight
  }

  print('soyelOS  /  Astana\nType “help” for commands or “ls” to list my work.')
  input.addEventListener('keydown', (e) => {
    if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    index = Math.max(0, Math.min(history.length, index + (e.key === 'ArrowUp' ? -1 : 1)))
    input.value = history[index] || ''
  })
  input.form.addEventListener('submit', (e) => {
    e.preventDefault()
    const text = input.value.trim()
    input.value = ''
    input.focus({ preventScroll: true })
    if (!text) return
    history.push(text)
    if (history.length > 48) history.shift()
    index = history.length
    print('~ $ ' + text, true)
    const result = command(text, document.getElementById('conditions').textContent)
    if (result.clear) log.replaceChildren()
    if (result.text) print(result.text)
    if (result.run) {
      cancel?.()
      cancel = sprint(root.querySelector('#os-runner'))
    }
    if ('app' in result) open(result.app)
    if (result.action) activate(result.action)
  })
  return () => cancel?.()
}

function moveWindow(root, win, handle) {
  let drag
  handle.addEventListener('pointerdown', (e) => {
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      e.target.closest('button') ||
      root.classList.contains('pocket')
    ) {
      return
    }
    handle.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX - win.offsetLeft, y: e.clientY - win.offsetTop }
  })
  handle.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return
    const low = handle.offsetHeight + 8
    win.style.left =
      Math.max(2, Math.min(root.clientWidth - win.offsetWidth - 5, e.clientX - drag.x)) + 'px'
    win.style.top =
      Math.max(low, Math.min(root.clientHeight - win.offsetHeight - 6, e.clientY - drag.y)) + 'px'
  })
  handle.addEventListener('lostpointercapture', () => {
    drag = null
  })
  return () => {
    win.style.left = win.style.top = ''
  }
}

export function bindComputer(panel, activate) {
  const root = document.getElementById('computer')
  const $ = (selector) => root.querySelector(selector)
  const win = $('#os-window')
  const close = $('.os-handle button')
  const icons = Array.from(root.querySelectorAll('[data-app]'))
  const reset = moveWindow(root, win, $('.os-handle'))

  // A phone's soft keyboard may shrink only the visual viewport. Keep the
  // command line above it without moving the 3D camera or zooming the page.
  function fitKeyboard() {
    const vp = window.visualViewport
    if (!vp || root.hidden || !root.classList.contains('pocket')) return
    const typing = active === 'terminal' && vp.scale === 1 && vp.height < window.innerHeight - 100
    root.style.height = typing ? vp.height + 'px' : ''
    root.style.top = typing ? vp.offsetTop + 'px' : ''
  }

  window.visualViewport?.addEventListener('resize', fitKeyboard)
  window.visualViewport?.addEventListener('scroll', fitKeyboard)
  let active = ''
  let built = false
  let player
  const race = $('#race-replay')

  function open(app, initial = false) {
    const previous = active
    active = app
    fitKeyboard()
    win.hidden = !app
    for (const icon of icons) icon.setAttribute('aria-pressed', String(icon.dataset.app === app))
    if (!app) {
      $('[data-app="' + previous + '"]').focus({ preventScroll: true })
      return
    }
    reset()
    for (const surface of root.querySelectorAll('[data-window]')) {
      surface.hidden = surface.dataset.window !== app
    }
    $('#os-title').textContent = {
      projects: 'Project disks',
      terminal: 'shyngys@astana',
      tape: 'Tape deck',
    }[app]
    const focus = initial
      ? $('[data-app="projects"]')
      : app === 'terminal'
        ? $('#os-input')
        : app === 'tape'
          ? $('#os-tape button')
          : $('#os-disks button')
    focus.focus({ preventScroll: true })
    $('#os-log').scrollTop = $('#os-log').scrollHeight
  }

  const stop = shell(root, open, activate)

  function build() {
    const paper = $('#wallpaper')
    drawSkyline(paper.getContext('2d'), paper.width, paper.height)
    $('#disk-count').textContent = projects.length + ' disks'
    for (const [index, p] of projects.entries()) {
      const button = document.createElement('button')
      button.type = 'button'
      button.dataset.project = index
      button.setAttribute('aria-label', 'Load ' + p.name)
      button.style.setProperty('--label', p.color)
      button.innerHTML =
        '<i aria-hidden="true"></i><span>' +
        p.name +
        '</span><small>' +
        p.topic +
        '</small><b aria-hidden="true">↗</b>'
      $('#os-disks').append(button)
    }
    built = true
  }

  for (const icon of icons) icon.addEventListener('click', () => open(icon.dataset.app))
  close.addEventListener('click', () => open(''))
  root.addEventListener('keydown', (e) => {
    if (active && e.key === 'Escape') {
      e.stopPropagation()
      open('')
    }
  })
  let request = 0

  async function show(on, replay = '') {
    const sequence = ++request
    root.hidden = !on
    root.classList.toggle('racing', !!replay)
    root.classList.toggle('ultra', replay === 'ultra')
    race.hidden = !replay
    player?.hide()
    stop()
    if (replay) {
      active = ''
      $('.replay-return').focus({ preventScroll: true })
      try {
        const [{ bindReplay }, data] = await Promise.all([
          import('./replay.js'),
          replay === 'ultra' ? import('./ultra-track.js') : import('./egypt.js'),
        ])
        if (sequence !== request) return
        player ??= bindReplay(race)
        player.show(data)
      } catch (error) {
        if (sequence !== request) return
        console.error('Replay unavailable', error)
        race.textContent = 'Could not open the tracks. Reload the page to retry.'
        player = null
      }
    } else if (on) {
      if (!built) build()
      open('projects', true)
    }
  }

  // Use the very same panel corners as the WebGL renderer. The CSS plane stays
  // attached to the bezel even while the camera flies in at an oblique angle.
  const clip = new Matrix4()
  const toPixels = new Matrix4()
  const local = new Matrix4()
  const { width, height } = panel.geometry.parameters
  let lastWidth
  let lastHeight

  function project(camera, w, h) {
    const size = Math.floor(Math.min(0.92 * w, (0.86 * h * width) / height))
    if (w !== lastWidth || h !== lastHeight) {
      reset()
      lastWidth = w
      lastHeight = h
      root.classList.toggle('pocket', size < 730 || w / h < 1.09)
      root.removeAttribute('style')
      if (root.classList.contains('pocket')) fitKeyboard()
      else {
        const sy = Math.round((size * height) / width)
        root.style.width = size + 'px'
        root.style.height = sy + 'px'
        local.set(
          width / size,
          0,
          0,
          -width / 2,
          0,
          -height / sy,
          0,
          height / 2,
          0,
          0,
          1,
          0,
          0,
          0,
          0,
          1,
        )
        toPixels.set(w / 2, 0, 0, w / 2, 0, -h / 2, 0, h / 2, 0, 0, 1, 0, 0, 0, 0, 1)
      }
    }
    if (root.classList.contains('pocket')) return
    clip
      .copy(toPixels)
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)
      .multiply(panel.matrixWorld)
      .multiply(local)
    // The HTML layer has no depth test. Flatten its Z while keeping perspective W.
    const m = clip.elements
    m[2] = m[6] = m[14] = 0
    m[10] = 1
    root.style.transform = 'matrix3d(' + m.join(',') + ')'
  }

  return { show, project }
}
