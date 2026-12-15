import { climateAt, watchClimate } from './climate.js'
import { previews } from './atmosphere.js'

export function skyMode(search) {
  const key = new URLSearchParams(search).get('sky')
  return Object.hasOwn(previews, key) ? key : 'live'
}

export function bindSky(onChange) {
  const toggle = document.getElementById('sky-toggle')
  const panel = document.getElementById('sky-panel')
  const choices = Array.from(panel.querySelectorAll('[data-sky]'))
  const time = document.getElementById('time')
  const badge = document.getElementById('sky-mode')
  const conditions = document.getElementById('conditions')
  const clock = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Almaty',
  })
  let current = climateAt()
  let mode = skyMode(location.search)
  let stop
  const snapshot = () => (mode === 'live' ? current : previews[mode])

  function update() {
    time.textContent = current.time
    document.querySelector('.os-clock time').textContent = current.time
    badge.textContent = mode
    const weather = current.weather
    conditions.textContent = weather
      ? weather.temperature + ' °C · ' + weather.label + ' · ' + clock.format(weather.observedAt)
      : 'Local time only · Weather unavailable'
    for (const btn of choices) btn.setAttribute('aria-pressed', String(btn.dataset.sky === mode))
    toggle.setAttribute(
      'aria-label',
      'Astana ' + current.time + ', ' + mode + ' sky. Change light and weather',
    )
    onChange(snapshot())
  }

  function open(show) {
    panel.hidden = !show
    toggle.setAttribute('aria-expanded', String(show))
  }

  toggle.addEventListener('click', () => open(panel.hidden))
  panel.addEventListener('click', (e) => {
    const button = e.target.closest('button[data-sky]')
    if (!button) return
    mode = button.dataset.sky
    const url = new URL(location.href)
    if (mode === 'live') url.searchParams.delete('sky')
    else url.searchParams.set('sky', mode)
    history.replaceState(history.state, '', url)
    update()
  })
  window.addEventListener('popstate', () => {
    const choice = skyMode(location.search)
    if (choice === mode) return
    mode = choice
    if (stop) update()
  })
  document.addEventListener('pointerdown', (e) => {
    if (!panel.hidden && !panel.contains(e.target) && !toggle.contains(e.target)) open(false)
  })
  document.addEventListener('focusin', (e) => {
    if (!panel.hidden && !panel.contains(e.target) && !toggle.contains(e.target)) open(false)
  })
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || panel.hidden) return
      e.stopPropagation()
      open(false)
      toggle.focus({ preventScroll: true })
    },
    true,
  )

  function active(show) {
    if (!show) {
      open(false)
      stop?.()
      stop = null
    } else if (!stop) {
      stop = watchClimate((data) => {
        current = data
        update()
      })
    }
  }

  active(true)
  return { snapshot, active }
}
