import { rows, cutoffs } from './snow-data.js'

const names = [
  'Monthly baseline',
  'Logistic · airport',
  'Trees · airport',
  'Logistic · both',
  'Trees · both',
]
const start = Date.UTC(2025, 10, 1)
const stamp = (slot) => new Date(start + slot * 1800000).toISOString()
const dayOf = (row) => Math.floor(row[0] / 48)
const days = Array.from({ length: 151 }, () => [])
rows.forEach((row, i) => days[dayOf(row)].push(i))
const format = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
const label = (day) => format.format(start + day * 86400000)
const pct = (p) => (p * 100).toFixed(2) + '%'

// Work in local wall-clock slots. The seasonal export covers one winter
// entirely in UTC+05. Use the saved alert bits at the original thresholds.
export function observation(row) {
  const key = stamp(row[0])
  return { date: key.slice(0, 10), time: key.slice(11, 16), snow: !!row[1] }
}

function alerted(row, model, cut) {
  return cut === null ? !!(row[2] & (1 << model)) : row[3 + model] >= cut * 1000
}

export function evaluate(model, cut = null) {
  const stats = { hit: [], miss: [], false: [] }
  const daily = days.map(() => ({ hit: 0, miss: 0, false: 0 }))
  rows.forEach((row, i) => {
    const alert = alerted(row, model, cut)
    if (!row[1] && !alert) return
    const key = row[1] ? (alert ? 'hit' : 'miss') : 'false'
    stats[key].push(i)
    daily[dayOf(row)][key]++
  })
  return { stats, daily }
}

// One column per local calendar day. Keep gaps for days with no scored rows.
// Use independent scales above and below the axis so a permissive threshold
// can still show how many snow onsets were missed.
function chart(daily) {
  const depth = Math.max(4, ...daily.map((d) => d.false))
  const bars = { hit: '', miss: '', false: '', absent: '' }
  for (const [i, d] of daily.entries()) {
    const x = i + 0.5
    if (!days[i].length) bars.absent += 'M' + x + ' 0V78'
    if (d.hit) bars.hit += 'M' + x + ' 49v-' + 6 * d.hit
    if (d.miss) bars.miss += 'M' + x + ' ' + (49 - 6 * d.hit) + 'v-' + 6 * d.miss
    if (d.false) bars.false += 'M' + x + ' 52v' + ((26 * d.false) / depth).toFixed(2)
  }
  return (
    `<path d="M0 50.5H151 M30 0V78 M61 0V78 M92 0V78 M120 0V78" stroke="#efebff44" stroke-width=".34"/>` +
    Object.entries(bars)
      .map(([key, d]) => (d ? `<path d="${d}" class="snow-${key}"/>` : ''))
      .join('')
  )
}

export function explorer(root, weather, report, initial) {
  const issue = report(initial)
  let index = rows.findIndex((row) => stamp(row[0]).startsWith(issue.date + 'T' + issue.time))
  if (index < 0) index = 0
  let model = 2
  let cut = null
  let outcome = true
  let stats
  let renderedDay
  root.innerHTML = `<div class="snow-legend" aria-label="Go to the next event">
   <button data-event="hit" class="snow-hit"></button>
   <button data-event="miss" class="snow-miss"></button>
   <button data-event="false" class="snow-false"></button>
 </div>
 <div class="snow-plot">
   <svg aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 151 78"></svg>
   <input type="range" aria-label="Winter timeline, day of the season" min="0" max="150" step="1">
 </div>
 <div class="snow-months" aria-hidden="true"><span>Nov</span><span>Dec</span><span>Jan</span><span>Feb</span><span>Mar</span></div>
 <div class="snow-dates">
   <button data-step="-1" aria-label="Previous forecast">‹</button>
   <select aria-label="Local issue date">${days.map((ids, day) => (ids.length ? `<option value="${day}">${label(day)}</option>` : '')).join('')}</select>
   <select aria-label="Local issue time"></select>
   <button data-step="1" aria-label="Next forecast">›</button>
 </div>
 <div class="snow-view" role="group" aria-label="Weather in the window">
   <button data-view="issue"></button><button data-view="outcome"></button>
 </div>
 <p class="snow-hint">Choose a model to explore its winter alerts.</p>
 <div class="snow-predictions" role="group" aria-label="Model scores and alert decisions">
   ${names.map((name, i) => `<button data-model="${i}"><span>${name}</span><span></span><span></span></button>`).join('')}
 </div>
 <div class="snow-adjust">
   <label>Alert at <b></b><input type="range" min="0" max="1000" step="1" aria-label="Alert threshold in percent"></label>
   <button data-reset>Reset</button>
 </div>
 <p class="snow-caption" role="status"></p>
 <p class="snow-source">I saved 5,145 forecasts that started without falling snow. The window shows local time and the airport’s snow report 30 minutes later. No snow can include rain. Hours without a scored forecast are skipped.</p>
 <p class="snow-caption">The chart counts snow onsets above the line and false alerts below it, each on its own scale. Tap a count to jump to the next example. “Both” adds Saryarka station to the airport data.</p>`
  const find = (s) => root.querySelector(s)
  const date = find('[aria-label="Local issue date"]')
  const time = find('[aria-label="Local issue time"]')
  const cursor = find('.snow-plot input')
  const slider = find('.snow-adjust input')
  const choices = [...root.querySelectorAll('[data-model]')]
  const views = [...root.querySelectorAll('[data-view]')]
  const events = [...root.querySelectorAll('[data-event]')]

  function renderScores() {
    const row = rows[index]
    for (const [i, button] of choices.entries()) {
      const threshold = i === model ? cut : null
      const alert = alerted(row, i, threshold)
      button.setAttribute('aria-pressed', String(i === model))
      // Round integer millionths to basis points first to preserve exact
      // half-points that binary floating point can turn into 0.499999…
      button.children[1].textContent = pct(Math.round(row[3 + i] / 100) / 10000)
      button.children[2].textContent = alert
        ? row[1]
          ? 'Hit'
          : 'False'
        : row[1]
          ? 'Miss'
          : 'Quiet'
      button.dataset.alert = String(alert)
    }
  }

  function renderStats() {
    const summary = evaluate(model, cut)
    stats = summary.stats
    find('.snow-plot svg').innerHTML = chart(summary.daily)
    const labels = { hit: 'caught', miss: 'missed', false: 'false alerts' }
    for (const button of events) {
      const key = button.dataset.event
      const n = stats[key].length
      button.disabled = !n
      button.textContent = n + ' ' + labels[key]
      button.setAttribute('aria-label', n + ' ' + labels[key] + '. Jump to next example')
    }
    const value = cut === null ? cutoffs[model] : cut / 1000
    const threshold = value > 1 ? 'off' : pct(value)
    slider.value = Math.min(1000, Math.round(value * 1000))
    slider.setAttribute('aria-valuetext', threshold)
    find('.snow-adjust b').textContent = threshold
    find('[data-reset]').disabled = cut === null
    find('[role=status]').textContent =
      (cut === null ? 'Saved alerts' : 'Your cutoff') +
      ' · ' +
      stats.hit.length +
      ' of 165 caught · ' +
      stats.false.length.toLocaleString('en-US') +
      ' false alerts'
    renderScores()
  }

  function refresh() {
    const row = rows[index]
    const day = dayOf(row)
    const c = observation(row)
    const before = report(c)
    const after = report(c, true)
    if (day !== renderedDay) {
      renderedDay = day
      date.value = day
      time.innerHTML = days[day]
        .map((i) => `<option value="${i}">${observation(rows[i]).time}</option>`)
        .join('')
    }
    time.value = index
    cursor.value = day
    cursor.setAttribute('aria-valuetext', label(day))
    views[0].textContent = before.time + ' · Issue'
    views[1].textContent = after.time + (c.snow ? ' · Snow' : ' · No snow')
    views.forEach((b, i) => b.setAttribute('aria-pressed', String(!!i === outcome)))
    weather(outcome ? after : before)
    renderScores()
  }

  function pickDay(d) {
    const direction = d >= dayOf(rows[index]) ? 1 : -1
    while (!days[d].length) d += direction
    const ids = days[d]
    index = ids.find((i) => rows[i][1]) ?? ids.find((i) => rows[i][0] % 48 >= 24) ?? ids[0]
    refresh()
  }

  function change({ target }) {
    if (target === slider) {
      cut = +slider.value
      renderStats()
    } else if (target === date || target === cursor) pickDay(+target.value)
    else if (target === time) {
      index = +time.value
      refresh()
    }
  }

  function click(e) {
    const button = e.target.closest('button')
    if (!button) return
    const data = button.dataset
    if (data.model !== undefined || data.reset !== undefined) {
      if (data.model !== undefined) {
        if (+data.model === model) return
        model = +data.model
      }
      cut = null
      renderStats()
      return
    }
    if (data.step) index = (index + Number(data.step) + rows.length) % rows.length
    if (data.view) outcome = data.view === 'outcome'
    if (data.event) {
      const list = stats[data.event]
      index = list.find((i) => i > index) ?? list[0]
      outcome = true
    }
    refresh()
  }

  renderStats()
  root.addEventListener('input', change)
  root.addEventListener('click', click)
  return {
    refresh,
    close() {
      root.removeEventListener('input', change)
      root.removeEventListener('click', click)
    },
  }
}
