import { createSound } from './sound.js'
import { typingKey } from './keys.js'
import { siteName, person } from './profile.js'
import { viewTitles, detailPanel, projectPanel } from './panels.js'
import { actionForHash, hashForAction, escapeAction, isTrainingView } from './navigation.js'
import { projects } from './projects.js'
import { program, labWindow } from './lab.js'

const $ = (selector) => document.querySelector(selector)
const all = (selector) => Array.from(document.querySelectorAll(selector))

const reader = $('#reader')
const detail = $('#detail')
const marks = $('#markers')
const world = $('#world')
const canvas = $('#room')
const loading = $('#loading')
const progress = $('#load-progress')
const status = $('#status')

let engine
let notebook
let skies
let starting = false
let failed = false
let markers = true
let lit = true
let view = ''
let statusTimer

reader.hidden = true
document.body.classList.remove('booting')

function notify(message) {
  clearTimeout(statusTimer)
  status.textContent = message
  statusTimer = setTimeout(() => {
    status.textContent = ''
  }, 2000)
}

// A short oscilloscope trace of the actual mix, sampled without new
// buffers per frame. Use the same time window at every device sample rate.
function monitorSignal(ctx, master) {
  const analyser = ctx.createAnalyser()
  const bars = new Float32Array(145)
  const span = Math.round(ctx.sampleRate * 0.036)
  const lead = Math.ceil(ctx.sampleRate * 0.012)
  analyser.fftSize = 2 ** Math.ceil(Math.log2(span + lead + 1))
  const data = new Float32Array(analyser.fftSize)
  master.connect(analyser).connect(ctx.destination)
  return function sample() {
    analyser.getFloatTimeDomainData(data)
    // Start on a rising zero crossing so sustained notes hold their shape.
    let start = data.length - span - 1
    const limit = start - lead
    while (start > limit && !(data[start - 1] <= 0 && data[start] > 0)) start--
    for (let i = 0; i < bars.length; i++) {
      const index = start + Math.round((i * span) / (bars.length - 1))
      bars[i] = Math.tanh(data[index] * 26)
    }
    return bars
  }
}

function refreshAudio({ running, music, mechanical, sample }) {
  const active = Boolean(running && music)
  engine?.music(active, sample)
  const label = active ? 'Mute music' : 'Play music'
  all('[data-action=sound]').forEach((b) => {
    b.setAttribute('aria-pressed', String(active))
    b.title = label + ' · River Lights'
    b.setAttribute('aria-label', label)
  })
  $('#soundlabel').textContent = active ? 'Music on' : 'Music off'
  $('#os-tape button').textContent = label
  const listenButton = $('.listen [data-action=sound]')
  if (listenButton) listenButton.textContent = label
  $('#markers [data-action=sound] span').textContent = label
  $('#markers [data-action=sound]').setAttribute('aria-label', 'Headphones, ' + label)
  const chain = $('[data-action=chain]')
  if (chain) {
    chain.setAttribute('aria-pressed', String(mechanical))
    chain.textContent = mechanical ? 'Chain on' : 'Chain off'
  }
}

const audio = createSound(refreshAudio, monitorSignal)
const hideHelp = () => ($('#drag').style.opacity = '0')
const archive = $('#project-room')
const picker = $('#disk-picker')
const story = $('#disk-story')
let activeProject = -1
let opener

const choices = projects.map((project, index) => {
  const button = document.createElement('button')
  button.type = 'button'
  button.dataset.project = index
  button.setAttribute('aria-keyshortcuts', String(index + 1))
  button.style.setProperty('--accent', project.accent)
  button.innerHTML =
    '<i aria-hidden="true"></i><span>' +
    project.name +
    '</span><kbd aria-hidden="true">' +
    (index + 1) +
    '</kbd>'
  const mark = () => engine?.hoverDisk(index)
  const clear = () => engine?.hoverDisk(-1)
  button.addEventListener('mouseenter', mark)
  button.addEventListener('mouseleave', clear)
  button.addEventListener('focus', mark)
  button.addEventListener('blur', clear)
  $('#disk-list').append(button)
  return button
})

function onDisk(index) {
  if (view !== 'work') return
  if (index < 0 || activeProject !== index) return
  const p = projects[index]
  audio.disk()
  picker.hidden = true
  story.hidden = false
  $('#case-detail').innerHTML = projectPanel(p)
  archive.style.setProperty('--accent', p.accent)
  $('#disk-panel').scrollTop = 0
  $('[data-action=eject]').focus({ preventScroll: true })
}

function selectProject(index, approach = false) {
  if (!engine || view !== 'work') return
  const previous = activeProject
  activeProject = index
  picker.hidden = false
  story.hidden = true
  $('#disk-panel').scrollTop = 0
  $('#motor').textContent = index < 0 ? '' : 'Loading ' + projects[index].disk + '…'
  choices.forEach((b, i) => b.setAttribute('aria-pressed', String(index === i)))
  if (index < 0 && previous >= 0) {
    audio.disk()
    choices[previous].focus({ preventScroll: true })
  } else if (index >= 0) choices[index].focus({ preventScroll: true })
  engine.project(index, approach)
}

async function shareProject() {
  const button = $('.copy-link')
  const url = new URL(document.querySelector('link[rel=canonical]').href)
  url.hash = location.hash
  const label = button.querySelector('span')
  try {
    await navigator.clipboard.writeText(url.href)
    label.textContent = 'Copied'
    setTimeout(() => {
      label.textContent = 'Copy link'
    }, 2200)
  } catch {
    const field = document.createElement('input')
    field.readOnly = true
    field.value = url.href
    field.setAttribute('aria-label', 'Project URL')
    button.parentElement.append(field)
    button.hidden = true
    field.select()
  }
}

function perform(action) {
  if (action === 'aurora') {
    const active = engine.aurora()
    notify(active ? 'Northern lights · Look out the window' : 'Back to the Astana sky')
    const readout = $('#key-readout')
    if (readout) readout.textContent = active ? '✦ Northern lights' : 'Astana sky'
    return
  }
  if (action === 'drive') action = 'work'
  if (action === 'eject' && view === 'work') return selectProject(-1)
  if (action.startsWith('disk-')) {
    const approach = view !== 'work'
    if (approach) perform('work')
    return selectProject(Number(action.slice(5)), approach)
  }
  if (action === 'next-project' && view === 'work') {
    return selectProject((activeProject + 1) % projects.length)
  }
  if (action === 'share') return shareProject()
  if (action === 'sound') {
    const { music } = audio.changeMusic()
    if (!view) {
      hideHelp()
      notify(music ? 'River Lights · Lo-fi' : 'Music off')
    }
    return
  }
  if (action === 'spin') return engine?.spin()
  if (view === 'race' && action === 'flip') {
    const button = $('[data-action=flip]')
    const back = engine.flip()
    button.setAttribute('aria-pressed', String(back))
    button.textContent = back ? 'Show front' : 'Turn medal'
    return
  }
  if (view === 'watch' && action.startsWith('timer-')) return engine.timer(action.slice(6))
  if (action === 'computer-bike' || action === 'zoom-bike') {
    return engine?.focusBike(action === 'computer-bike')
  }
  if (action === 'chain') return audio.changeChain()
  if (action === 'lamp') {
    lit = !lit
    engine?.illuminate(lit)
    const btn = $('#markers [data-action=lamp]')
    btn.setAttribute('aria-pressed', String(lit))
    btn.querySelector('span').textContent = lit ? 'Dim lamp' : 'Brighten lamp'
    btn.setAttribute('aria-label', btn.querySelector('span').textContent)
    return
  }
  if (action === 'marks') {
    markers = !markers
    marks.hidden = !markers
    $('#marklabel').textContent = markers ? 'Hide points' : 'Show points'
    const toggle = $('[data-action=marks]')
    toggle.setAttribute('aria-pressed', String(markers))
    toggle.title = $('#marklabel').textContent
    return
  }
  if (action === 'reset') {
    notify('')
    engine?.recenter()
    return
  }
  if (action === 'reader' || action === 'home') return showOverview(action === 'reader')
  if (engine && action !== view && Object.hasOwn(viewTitles, action)) openView(action)
}

function showOverview(showReader) {
  if (failed && !showReader) {
    history.replaceState(null, '', location.pathname + location.search)
    location.reload()
    return
  }
  if (view === 'book') notebook.hide()
  if (!view && showReader && reader.hidden) opener = document.activeElement
  archive.hidden = detail.hidden = true
  view = ''
  activeProject = -1
  document.body.classList.remove('focus', 'studying')
  reader.hidden = !showReader
  world.hidden = showReader
  world.inert = showReader || !engine
  marks.hidden = showReader || !markers || !engine
  loading.hidden = showReader || !!engine
  skies?.active(!showReader)
  audio.pause(showReader)
  if (engine && !failed) engine.setView('')
  if (showReader) {
    reader.scrollTop = 0
    if (failed) $('#reader header button').textContent = 'Retry 3D'
    $('.unavailable').hidden = !failed
    $('.unavailable').textContent = '3D unavailable'
    reader.focus({ preventScroll: true })
  } else {
    if (opener?.isConnected && !opener.closest('[hidden],[inert]')) {
      opener.focus({ preventScroll: true })
    }
    opener = null
  }
}

function openView(action) {
  if (!view) opener = document.activeElement
  const switchingSport = isTrainingView(view) && isTrainingView(action)
  if (view === 'book') notebook.hide()

  view = action
  activeProject = -1
  document.body.classList.add('focus')
  document.body.classList.toggle('studying', action === 'book')
  world.inert = action === 'book'
  marks.hidden = true
  archive.hidden = action !== 'work'
  detail.hidden = true

  if (action === 'book') {
    notebook.open()
    engine.setView(action)
    return
  }
  if (action === 'work') {
    engine.setView(action)
    selectProject(-1)
    $('.room-return').focus({ preventScroll: true })
    return
  }
  if (['desktop', 'replay', 'ultra'].includes(action)) {
    engine.setView(action)
    return
  }

  // Mount controls before the keyboard, trainer or watch looks them up.
  $('#category').textContent = viewTitles[action]
  $('#copy').innerHTML = detailPanel(action)
  $('#copy h2').id = 'section-title'
  audio.refresh()
  detail.hidden = false
  detail.scrollTop = 0
  engine.setView(action)

  const focus =
    action === 'keys' ? canvas : switchingSport ? $('.sports [aria-pressed=true]') : $('.back')
  focus.focus({ preventScroll: true })
}

function current() {
  if (!reader.hidden) return 'reader'
  if (view === 'work' && activeProject >= 0) return 'disk-' + activeProject
  return view || 'home'
}

function updateTitle() {
  const name = !reader.hidden
    ? 'Quick view'
    : view === 'work' && activeProject >= 0
      ? projects[activeProject].name
      : viewTitles[view]
  document.title = name ? name + ' · ' + siteName : siteName + ' · ' + person.name
}

// Keep one history entry per visit. Switching disks or training views
// should leave Back pointing to the room.
function activate(action) {
  if (program('#' + action)) {
    history.pushState({ fromDisk: true }, '', '#' + action)
    followLocation()
    return
  }
  const before = current()
  perform(action)
  if (before === current()) return
  updateTitle()
  const hash = hashForAction(current())
  if (hash === location.hash) return
  const url = location.pathname + location.search + hash
  if (before === 'home') history.pushState({ fromRoom: true }, '', url)
  else if (!hash && history.state?.fromRoom) history.back()
  else history.replaceState(history.state, '', url)
  if (reader.hidden && !engine && !failed) startRoom()
}

const dialog = $('#lab')
let forecasting = false
const lab = labWindow(dialog, {
  duck: audio.duck,
  weather(report) {
    if (!engine || (!report && !forecasting)) return
    forecasting = !!report
    document.body.classList.toggle('forecasting', forecasting)
    engine.forecast(report, skies.snapshot())
  },
  back() {
    if (history.state?.fromDisk) history.back()
    else {
      history.replaceState(null, '', '#reader')
      followLocation()
    }
  },
  change(hash) {
    history.replaceState(history.state, '', hash)
    followLocation()
  },
})

function followLocation() {
  const demo = program(location.hash)
  if (demo) {
    if (!engine && reader.hidden) perform('reader')
    lab.open(demo, !!engine && view === 'work' && reader.hidden && !failed)
    document.title =
      demo.project.name + ' · ' + (demo.notes ? 'Journal' : 'Demo') + ' · ' + siteName
    return
  }
  lab.close()
  const action = actionForHash(location.hash)
  if (action === 'reader' || failed) {
    if (reader.hidden) perform('reader')
  } else {
    if (!reader.hidden) perform('home')
    if (!engine) startRoom()
    else if (action !== current()) {
      if (view === 'work' && action === 'work') selectProject(-1)
      else perform(action)
    }
  }
  updateTitle()
}

document.addEventListener('click', (e) => {
  if (dialog.open) return
  const zone = e.target.closest('[data-zone]')
  if (zone) return engine?.zone(zone.dataset.zone === 'training')
  const launch = e.target.closest('.try-links a,#study-notes')
  if (launch && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
    e.preventDefault()
    return activate(launch.dataset.study || launch.hash.slice(1))
  }
  const note = e.target.closest('button[data-note]')
  if (note && view === 'keys') return engine.play(note.dataset.note)
  const choice = e.target.closest('button[data-project]')
  if (choice) return activate('disk-' + choice.dataset.project)
  if (e.target.closest('#loading a')) {
    e.preventDefault()
    return activate('reader')
  }
  const shortcut = e.target.closest('[data-scroll]')
  if (shortcut) {
    const section = document.getElementById(shortcut.dataset.scroll)
    section.focus({ preventScroll: true })
    section.scrollIntoView({ block: 'start' })
    return
  }
  const b = e.target.closest('button[data-action]')
  if (b) activate(b.dataset.action)
})
document.addEventListener('keydown', (e) => {
  if (dialog.open) return
  if (!reader.hidden) {
    if (e.key === 'Escape' && !failed) activate('home')
    return
  }
  if (view === 'bike' && e.code === 'Space' && e.target === canvas) {
    e.preventDefault()
    if (!e.repeat) engine.spin()
  }
  if (view === 'keys') {
    const id = typingKey(e)
    if (id) {
      e.preventDefault()
      if (!e.repeat) engine.play(id)
      return
    }
  }
  if (e.key === 'Escape') activate(escapeAction(view, activeProject))
  if (view === 'work' && !e.ctrlKey && !e.metaKey && !e.altKey && /^[1-9]$/.test(e.key)) {
    const index = Number(e.key) - 1
    if (index < projects.length) activate('disk-' + index)
  }
})
canvas.addEventListener('pointerdown', hideHelp, { once: true })

function fallback() {
  failed = true
  perform('reader')
  updateTitle()
}

canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  fallback()
})
window.addEventListener('hashchange', followLocation)

async function startRoom() {
  if (starting || engine || failed) return
  starting = true
  const poster = loading.querySelector('img')
  poster.src = poster.dataset.src
  audio.begin()
  try {
    // Only 3D visitors load Three, the notebook and high-resolution surfaces.
    const [{ createRoom }, { bindNotebook }, { bindSky }] = await Promise.all([
      import('./scene.js'),
      import('./notebook.js'),
      import('./sky-controls.js'),
    ])
    progress.value = 19
    notebook = bindNotebook(
      (index) => engine?.readEntry(index),
      () => activate('home'),
    )
    skies = bindSky((snapshot) => {
      if (!forecasting) engine?.sky(snapshot)
    })
    if (!reader.hidden) skies.active(false)
    engine = await createRoom(
      canvas,
      activate,
      notebook,
      onDisk,
      audio,
      skies.snapshot(),
      (value) => {
        progress.value = value
      },
    )
    engine.sky(skies.snapshot())
    if (failed) return
    progress.value = 100
    audio.refresh()
    loading.hidden = true
    world.inert = !reader.hidden
    marks.hidden = !markers || !reader.hidden
    followLocation()
    setTimeout(hideHelp, 8500)
  } catch (error) {
    console.error('Room initialization failed', error)
    fallback()
  }
}

followLocation()
