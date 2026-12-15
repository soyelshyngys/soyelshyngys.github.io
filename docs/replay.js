import { timeSections, distanceSections, clock, split, position, pace } from './race-data.js'
import { raceMap } from './race-map.js'

// The scrubber follows elapsed seconds in Egypt and metres on the ultra.
// Draw a separate profile per section to avoid joining unrelated elevations.
function profile(stages, finish) {
  let svg = '<svg aria-hidden="true" viewBox="0 0 1200 64" preserveAspectRatio="none">'
  const x = (t) => ((1200 * t) / finish).toFixed(2)
  for (const s of stages) {
    svg +=
      '<rect x="' +
      x(s.start) +
      '" y="57" width="' +
      x(s.end - s.start) +
      '" height="6" fill="' +
      s.color +
      '"/>'
    if (!s.points || s.id === 'swim') continue
    const y = (z) => (s.byDistance ? 54 - (z - 333) * 1.18 : 54 - z * 0.44)
    const path = s.points.map(([t, , , , z]) => x(t + s.start) + ',' + y(z).toFixed(1)).join(' ')
    svg +=
      '<polygon points="' +
      x(s.start) +
      ',55 ' +
      path +
      ' ' +
      x(s.end) +
      ',55" fill="' +
      s.color +
      '" opacity=".24"/>'
    svg +=
      '<polyline points="' +
      path +
      '" stroke="' +
      s.color +
      '" stroke-width="1.7" vector-effect="non-scaling-stroke"/>'
  }
  return svg + '</svg>'
}

const km = (m) => (m / 1000).toFixed(2)

function stageButtons(stages) {
  return stages
    .map((s) => {
      const tag = s.byDistance
        ? ' aria-label="Section ' +
          s.name +
          ' at ' +
          km(s.start) +
          ' km" title="' +
          km(s.start) +
          ' km"'
        : ''
      const duration = s.byDistance ? '' : '<b>' + split(s.duration) + '</b>'
      return (
        '<button data-segment="' +
        s.id +
        '"' +
        tag +
        ' style="--leg:' +
        s.color +
        '"><span>' +
        s.name +
        '</span>' +
        duration +
        '</button>'
      )
    })
    .join('')
}

const triSpeeds = [
  [1, '1×'],
  [60, '60×'],
  [300, '300×'],
  [600, '600×'],
  [1200, '1200×'],
]
const runSpeeds = [
  [100, '0.1'],
  [500, '0.5'],
  [1000, '1'],
  [2000, '2'],
  [5000, '5'],
]
const markup = `
 <div class="race-body">
   <div class="race-stage">
     <canvas id="course-map" tabindex="0" aria-label="Recorded race path. Drag or use arrow keys to turn and tilt. Elevation is exaggerated."></canvas>
     <div class="race-place"></div>
     <div class="race-gaps"></div>
     <div class="map-actions"><button id="map-flat" aria-pressed="false">Top view</button><button id="map-reset" aria-label="Reset map angle" title="Reset map angle"><svg><use href="#reset"/></svg></button></div>
     <div id="transfer" hidden></div>
   </div>
   <div class="race-data">
     <div class="race-kicker"></div>
     <h2 id="discipline" aria-live="polite"></h2>
     <div class="stage-clock" role="timer"></div>
     <div id="ride-metrics">
       <div><span id="metric-name">GPS km</span><b id="leg-km"></b></div>
       <div><span id="pace-unit"></span><b id="leg-pace"></b></div>
       <div><span>Elevation</span><b id="leg-height"></b></div>
     </div>
     <div id="fix-caption"></div>
   </div>
 </div>
 <div id="stage-list" role="group"></div>
 <div class="race-film">
   <div class="transport">
     <button id="race-play">Play</button>
     <select id="race-speed" aria-label="Replay speed"></select>
   </div>
   <div class="race-scrub">
     <span class="elevation-profile"></span>
     <input type="range" id="race-seek" aria-label="Elapsed time in recording" min="0" max="1" value="0" step="1">
   </div>
   <div class="race-duration"><span>GPX elapsed</span><div><b id="race-elapsed"></b><span id="race-end"></span></div></div>
 </div>`

export function bindReplay(root) {
  root.innerHTML = markup
  const $ = (s) => root.querySelector(s)
  const toggle = $('#race-play')
  const speed = $('#race-speed')
  const seek = $('#race-seek')
  const map = raceMap($('#course-map'), $('#map-reset'), $('#map-flat'))
  let stages
  let finish
  let steps
  let ultra

  function configure({ paths, tracks }) {
    ultra = !!paths
    stages = ultra ? distanceSections(paths) : timeSections(tracks)
    finish = stages.at(-1).end
    root.setAttribute(
      'aria-label',
      ultra ? '100 km distance replay' : 'IRONMAN 70.3 Egypt race replay',
    )
    $('.race-place').innerHTML = ultra
      ? '100 KM <span> / 2024</span>'
      : 'EGYPT <span> / 2026</span>'
    $('.race-kicker').textContent = ultra ? 'Ultramarathon · 100 km' : 'IRONMAN 70.3 EGYPT'
    $('.race-gaps').textContent = ultra
      ? stages.length - 1 + ' GPS jumps omitted'
      : 'Dashed lines bridge GPS gaps'
    if (ultra) $('.stage-clock').removeAttribute('role')
    else $('.stage-clock').setAttribute('role', 'timer')
    $('#stage-list').innerHTML = stageButtons(stages)
    $('#stage-list').setAttribute(
      'aria-label',
      ultra ? 'Jump to a route section' : 'Go to a leg or a gap between recordings',
    )
    steps = Array.from(root.querySelectorAll('[data-segment]'))
    steps.forEach((b, i) => b.addEventListener('click', () => move(stages[i].start)))
    $('.elevation-profile').innerHTML = profile(stages, finish)
    speed.innerHTML = (ultra ? runSpeeds : triSpeeds)
      .map(
        ([value, label]) =>
          '<option value="' + value + '">' + label + (ultra ? ' km/s' : '') + '</option>',
      )
      .join('')
    speed.selectedIndex = 2
    seek.max = finish
    seek.setAttribute('aria-label', ultra ? 'Distance along the run' : 'Elapsed time in recording')
    $('.race-duration span').textContent = ultra ? 'GPS distance' : 'GPX elapsed'
    $('#race-end').textContent = ' / ' + (ultra ? km(finish) + ' km' : clock(finish))
  }

  const transfer = $('#transfer')
  let time = 0
  let active
  let playing = false
  let frame = 0
  let last

  function label() {
    toggle.textContent = playing ? 'Pause' : time >= finish ? 'Replay' : 'Play'
  }

  function paint() {
    const fix = position(time, stages)
    const { stage, elapsed } = fix
    const gap = !stage.points
    if (stage !== active) {
      active = stage
      root.style.setProperty('--tint', stage.color)
      for (const step of steps) {
        step.setAttribute('aria-pressed', String(stage.id === step.dataset.segment))
      }
      $('#discipline').textContent = ultra ? 'Run' : stage.name
      $('#metric-name').textContent = ultra ? 'Section' : gap ? 'Gap' : 'GPS km'
      $('#pace-unit').textContent = ultra
        ? 'Length'
        : gap
          ? 'Next'
          : stage.id === 'bike'
            ? 'km/h'
            : stage.id === 'swim'
              ? '/ 100 m'
              : '/ km'
      transfer.hidden = !gap
      if (gap) transfer.textContent = stage.before.name + ' → ' + stage.after
      $('.race-gaps').hidden = gap || stage.id === 'bike'
    }
    const distance = km(time) + ' km'
    $('#leg-height').textContent = fix.altitude == null ? '—' : Math.round(fix.altitude) + ' m'
    $('.stage-clock').textContent = ultra ? distance : clock(elapsed)
    if (ultra) {
      $('#leg-km').textContent = stage.name + ' / ' + steps.length
      $('#leg-pace').textContent =
        stage.metres < 100 ? stage.metres + ' m' : km(stage.metres) + ' km'
      $('#fix-caption').textContent =
        stage.metres < 10 ? 'Below 10 m map resolution' : 'Distance replay · no timestamps'
    } else {
      $('#leg-km').textContent = gap ? split(stage.duration) : km(fix.distance)
      $('#leg-pace').textContent = gap ? stage.after : pace(stage.id, fix.speed)
      $('#fix-caption').textContent = gap
        ? 'Time between recordings'
        : time >= finish
          ? 'End of recording'
          : fix.estimated
            ? 'GPS gap · estimated position'
            : 'Course ' + stage.course + ' · GPS estimate'
    }
    $('#race-elapsed').textContent = ultra ? km(time) : clock(time)
    seek.value = Math.floor(time)
    seek.setAttribute(
      'aria-valuetext',
      ultra
        ? 'Section ' + stage.name + ', ' + distance
        : stage.name + ', ' + clock(time) + ' elapsed',
    )
    map.draw(fix)
  }

  function pause() {
    cancelAnimationFrame(frame)
    playing = false
    label()
  }

  function advance(now) {
    time = Math.min(finish, time + (Math.max(0, now - last) * Number(speed.value)) / 1000)
    last = now
    paint()
    if (time === finish) pause()
    else frame = requestAnimationFrame(advance)
  }

  function play() {
    if (playing) return pause()
    if (time >= finish) time = 0
    playing = true
    label()
    last = performance.now()
    frame = requestAnimationFrame(advance)
  }

  function move(next) {
    time = Math.max(0, Math.min(finish, next))
    last = performance.now()
    if (time === finish) pause()
    label()
    paint()
  }

  toggle.addEventListener('click', play)
  seek.addEventListener('input', () => {
    pause()
    move(Number(seek.value))
  })
  seek.addEventListener('pointerdown', pause)
  seek.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault()
      if (!e.repeat) play()
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      pause()
      move(
        time +
          (e.key === 'ArrowRight' ? 1 : -1) *
            (ultra ? (e.shiftKey ? 1000 : 100) : e.shiftKey ? 300 : 30),
      )
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  return {
    show(data) {
      configure(data)
      move(0)
      toggle.focus({ preventScroll: true })
    },
    hide() {
      pause()
      map.clear()
      active = null
    },
  }
}
