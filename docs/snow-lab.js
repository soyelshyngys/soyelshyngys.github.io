import { climateAt } from './climate.js'

// Rows keyed by issue_time_local in astana_winter/results/test_predictions.csv.gz.
// Use the two frozen validation thresholds in results/test.json without rounding.
// The observations are from the corresponding UACC METARs in the December 2025
// Iowa Environmental Mesonet archive (data/airport_manifest.json). A 9999
// visibility group means 10 km or more. DRSN alone is drifting, not falling snow.
const airportCutoff = 0.27633206338064187
const cityCutoff = 0.2772301299632229

export const cases = [
  {
    day: 15,
    time: '20:00',
    temp: -11,
    dew: -14,
    wind: 13,
    visibility: '10+',
    clue: 'The last report had light snow. It has stopped for now. The wind is still lifting snow off the ground.',
    airport: 0.2864524058765864,
    city: 0.33428821556784655,
    snow: true,
    note: 'Light snow returned and visibility fell to 7 km. The airport model cleared its alert threshold by just one percentage point.',
  },
  {
    day: 13,
    time: '16:00',
    temp: -5,
    dew: -6,
    wind: 6,
    visibility: '10+',
    clue: 'A snow shower passed through half an hour ago. Visibility has improved since then.',
    airport: 0.3615433298865685,
    city: 0.25177628773362193,
    snow: false,
    note: 'Adding the city station avoided a false alarm. The timing matters here. Light snow did show up at 17:00, a full hour after the forecast.',
  },
  {
    day: 24,
    time: '15:00',
    temp: -4,
    dew: -5,
    wind: 8,
    visibility: '10+',
    clue: 'Low clouds hang over the runway. The last report had light snow, but the airport is dry again.',
    airport: 0.2455379933503748,
    city: 0.21139068747755557,
    snow: true,
    note: 'Both models missed it. In just 30 minutes, visibility dropped from at least 10 km to 3 km as snow started falling.',
  },
  {
    day: 1,
    time: '12:30',
    temp: 2,
    dew: -2,
    wind: 4,
    visibility: '10+',
    clue: 'The temperature rose one degree over the last half hour. The wind held steady.',
    airport: 0.003307309658372294,
    city: 0.00599422284272653,
    snow: false,
    note: 'The airport reported no precipitation and at least 10 km visibility. Both models put this case below 1%. Most of the winter’s reports were quiet like this one.',
  },
  {
    day: 25,
    time: '15:30',
    temp: -8,
    dew: -10,
    wind: 10,
    visibility: '10+',
    clue: 'The cloud base has dropped by 200 feet. Loose snow is drifting across the ground.',
    airport: 0.41292033599540523,
    city: 0.3762238519499935,
    snow: false,
    note: 'Two false alarms. Snow kept drifting, but the airport reported no fresh snowfall. Only falling snow or snow grains count here.',
  },
  {
    day: 19,
    time: '03:00',
    temp: -9,
    dew: -9,
    wind: 7,
    visibility: '6',
    clue: 'The air temperature and dew point are equal. Mist has lifted, leaving a low ceiling of cloud.',
    airport: 0.2916525090840354,
    city: 0.23009513315594984,
    snow: true,
    note: 'The airport logged light snow with 6 km visibility. This time adding city data pushed the score below the threshold and cost the model a hit.',
  },
]

export function report(c, reveal = false) {
  const issue = c.date || '2025-12-' + String(c.day).padStart(2, '0')
  const at = new Date(Date.parse(issue + 'T' + c.time + ':00+05:00') + (reveal ? 1_800_000 : 0))
  const date = new Date(+at + 5 * 3600000).toISOString().slice(0, 10)
  const { time, elevation } = climateAt(at)
  const snow = reveal && c.snow
  const mode = snow
    ? 'snow'
    : reveal && c.rain
      ? 'rain'
      : elevation < -6
        ? 'night'
        : elevation < 4
          ? 'dusk'
          : 'day'
  const label = at.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Almaty',
  })
  return { mode, time, date, snow, caption: label + ' · ' + time }
}

const pct = (value) => (100 * value).toFixed(2) + '%'

function model(label, score, threshold) {
  return `<div class="snow-model">
   <strong>${label}</strong><span>${pct(score)}</span><b>${score >= threshold ? 'Alert' : 'No alert'}</b>
   <div aria-hidden="true" style="--value:${pct(score)};--cut:${pct(threshold)}"></div>
 </div>`
}

function readings(c) {
  const temp = (t) => String(t).replace('-', '−') + '°C'
  return `<dl class="snow-station">
   <div><dt>Air</dt><dd>${temp(c.temp)}</dd></div>
   <div><dt>Dew point</dt><dd>${temp(c.dew)}</dd></div>
   <div><dt>Wind</dt><dd>${c.wind} m/s</dd></div>
   <div><dt>Visibility</dt><dd>${c.visibility} km</dd></div>
 </dl>`
}

function question(c) {
  return `<p class="lab-tag">Astana airport · ${c.time} local</p>
   <h2 class="lab-title" tabindex="-1">Snow in 30 minutes?</h2>
   ${readings(c)}
   <p class="lab-copy">${c.clue}</p>
   <p class="lab-copy">Will the airport report falling snow at <b>${report(c, true).time}</b>?</p>
   <div class="lab-actions"><button class="lab-primary" data-pick="snow">Snow</button><button data-pick="dry">No snow</button></div>`
}

function result(c, pick, done) {
  const right = pick === c.snow
  return `<p class="lab-tag">Astana airport · ${report(c, true).time} local</p>
   <h2 class="lab-title" tabindex="-1">${c.snow ? 'Snow reported' : 'No falling snow'}</h2>
   <p class="snow-verdict">You called ${pick ? 'snow' : 'no snow'}. <b>${right ? 'Correct.' : 'A miss.'}</b></p>
   <div class="lab-actions"><button class="lab-primary" data-next>${done ? 'Play again' : 'Next forecast →'}</button></div>
   <p class="lab-copy">${c.note}</p>
   ${model('Airport', c.airport, airportCutoff)}
   ${model('Airport + city', c.city, cityCutoff)}
   <p class="snow-caption">The white ticks mark the alert thresholds I set before testing the boosted trees. Airport alone needed ${pct(airportCutoff)}, airport + city ${pct(cityCutoff)}.</p>`
}

export function mount(root, { weather }) {
  const picks = new Map()
  let index = 0
  root.innerHTML = `<section class="snow-lab">
   <div class="snow-modes" role="group" aria-label="Snowfall demo">
     <button aria-pressed="true">Quiz · 6</button><button aria-pressed="false">Winter · 5,145</button>
   </div>
   <div class="snow-quiz">
   <div class="snow-top"><select aria-label="Forecast date and local time">
     ${cases.map((c, i) => `<option value="${i}">${report(c).caption}</option>`).join('')}
   </select><span class="lab-tag"></span></div>
   <div class="snow-panel"></div>
   <p class="snow-source">Six handpicked forecasts from my winter test. The scene follows local time and the observed weather at the airport.
     <a href="https://mesonet.agron.iastate.edu/request/download.phtml?network=KZ__ASOS" target="_blank" rel="noopener noreferrer">UACC reports ↗</a>
   </p>
   </div>
   <div class="snow-winter" hidden></div>
 </section>`
  const select = root.querySelector('select')
  const score = root.querySelector('.snow-top span')
  const panel = root.querySelector('.snow-panel')
  const modes = root.querySelector('.snow-modes')
  const quiz = root.querySelector('.snow-quiz')
  const winter = root.querySelector('.snow-winter')
  let archive
  let closed = false

  async function switchMode(event) {
    const button = event.target.closest('button')
    if (!button) return
    const explore = button === modes.lastElementChild
    for (const item of modes.children) item.setAttribute('aria-pressed', String(item === button))
    root.scrollTop = 0
    quiz.hidden = explore
    winter.hidden = !explore
    if (!explore) return render()
    if (archive) return archive.refresh()
    winter.innerHTML = '<p role="status">Loading all 5,145 forecasts…</p>'
    try {
      const { explorer } = await import('./snow-winter.js')
      if (closed || winter.hidden || archive) return
      archive = explorer(winter, weather, report, cases[index])
      archive.refresh()
    } catch (error) {
      console.error(error)
      winter.innerHTML = '<p role="alert">Couldn’t load the archive. Select Winter to retry.</p>'
    }
  }

  function render(focus = false) {
    const c = cases[index]
    const reveal = picks.has(c)
    select.selectedIndex = index
    score.textContent = picks.size
      ? Array.from(picks).filter(([row, guess]) => row.snow === guess).length +
        ' / ' +
        picks.size +
        ' right'
      : index + 1 + ' of ' + cases.length
    panel.innerHTML = reveal ? result(c, picks.get(c), picks.size === cases.length) : question(c)
    weather(report(c, reveal))
    root.scrollTop = 0
    if (focus) panel.querySelector('h2').focus({ preventScroll: true })
  }

  function choose() {
    index = select.selectedIndex
    render()
  }

  function interact(e) {
    const button = e.target.closest('button')
    if (!button) return
    if (button.hasAttribute('data-pick')) {
      picks.set(cases[index], button.dataset.pick === 'snow')
    } else if (button.hasAttribute('data-next')) {
      if (picks.size === cases.length) {
        index = 0
        picks.clear()
      } else {
        do {
          index = (index + 1) % cases.length
        } while (picks.has(cases[index]))
      }
    } else return
    render(true)
  }

  select.addEventListener('change', choose)
  panel.addEventListener('click', interact)
  modes.addEventListener('click', switchMode)
  render()
  return () => {
    closed = true
    modes.removeEventListener('click', switchMode)
    archive?.close()
    select.removeEventListener('change', choose)
    panel.removeEventListener('click', interact)
  }
}
