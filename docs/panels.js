import { person, contact, training } from './profile.js'
import { cv } from './journal.js'
import { projects, measures } from './projects.js'
import { trainingViews, isTrainingView } from './navigation.js'

const musicViews = { keys: 'Keyboard', phones: 'Headphones' }

export const viewTitles = {
  ...musicViews,
  work: 'Projects',
  book: 'Notebook',
  watch: 'Sports watch',
  desktop: 'soyelOS',
  replay: 'Race replay',
  ultra: '100 km route',
  ...Object.fromEntries(Object.entries(training).map(([id, [category]]) => [id, category])),
  snow: 'Astana Airport',
  contact: person.location,
}

function externalLink(text, url) {
  return `<a target="_blank" rel="noopener noreferrer" href="${url}">${text}</a>`
}

function feature(title, description) {
  return `<div class="feature"><h2>${title}</h2><p>${description}</p></div>`
}

function tabs(label, views, current) {
  const buttons = Object.entries(views).map(
    ([id, name]) => `<button data-action="${id}" aria-pressed="${id === current}">${name}</button>`,
  )
  return `<div class="sports" role="group" aria-label="${label}">${buttons.join('')}</div>`
}

const trainingControls = {
  bike: `<section id="trainer" aria-label="Interactive bike trainer">
    <div id="cadence">
      <span id="stroke">Drag a pedal</span>
      <b><span id="rpm">0</span> RPM</b>
    </div>
    <div class="ride-actions">
      <button data-action="spin" aria-pressed="false">Spin pedals</button>
      <button data-action="zoom-bike" aria-pressed="false">Chain view</button>
      <button data-action="chain" aria-label="Chain sound" aria-pressed="true">Chain on</button>
    </div>
    <button class="bike-display" data-action="computer-bike" aria-pressed="false">Handlebar computer ↗</button>
  </section>`,
  watch: `<div class="stopwatch">
    <h2>Stopwatch</h2>
    <output role="timer" id="timer-value" aria-label="Elapsed time">00:00.0</output>
    <div class="ride-actions">
      <button data-action="timer-toggle" id="timer-start">Start</button>
      <button data-action="timer-lap" id="timer-lap">Lap</button>
      <button data-action="timer-reset" id="timer-reset">Reset</button>
    </div>
    <p>Tap the watch to start or pause. The timer keeps running while you explore the room.</p>
    <ol id="laps" aria-label="Last eight splits" aria-live="polite"></ol>
  </div>`,
  race: `<div class="ride-actions race-controls">
    <button data-action="replay">Replay race</button>
    <button data-action="flip" aria-pressed="false">Turn medal</button>
  </div>`,
  run: `<div class="ride-actions race-controls">
    <button data-action="ultra">Replay 100 km</button>
  </div>`,
}

function trainingPanel(view) {
  const heading = tabs('Training views', trainingViews, view)
  const controls = trainingControls[view]
  if (view === 'watch') return heading + controls
  const [, title, description] = training[view]
  return heading + controls + feature(title, description)
}

const musicControls = `<div class="ride-actions listen">
  <button data-action="sound" aria-pressed="false">Play music</button>
  <button data-action="desktop">soyelOS</button>
</div>`

const keyboard =
  feature(
    'Play along',
    'Tap a key or slide across a row. Play A S D F G H J K for an octave, or tap a dial for a chord.',
  ) +
  `<div class="key-strip">
    <select id="key-row" aria-label="Keyboard row"></select>
    <output id="key-readout">A♭ major</output>
  </div>
  <div id="notes" role="group" aria-label="Play a note"></div>`

const headphones = feature(
  'River Lights',
  'A lo-fi loop in A flat at 98 beats per minute. Your browser plays the keys, guitar and percussion. Switch to the keyboard and join in.',
)

function contactPanel() {
  const profiles = person.profiles.map(([name, url]) =>
    externalLink(name === 'LinkedIn' ? 'Message me on LinkedIn' : name, url),
  )
  return (
    feature('Coffee?', 'I’m Shyngys, an engineer, triathlete and ultrarunner. ' + contact) +
    `<div class="contact-links">
      ${profiles.join('')}
      <a href="${cv.url}" download="${cv.file}">Download CV · PDF</a>
    </div>`
  )
}

function snowPanel() {
  const index = projects.findIndex((project) => project.id === 'snowfall')
  return (
    feature(
      'Snow at the next check?',
      'Every half hour, Astana Airport files a weather report. I used eight winters of those reports to predict whether the next one would mention snow.',
    ) +
    `<section>
      <span class="meta">The last winter</span>
      <h3>One station or two?</h3>
      <p>I expected observations from the city to help. Across 5,145 forecasts, the airport alone did better.</p>
      <button class="load-weather" data-action="disk-${index}">Load the snowfall disk</button>
    </section>`
  )
}

export function detailPanel(view) {
  if (isTrainingView(view)) return trainingPanel(view)
  if (view === 'snow') return snowPanel()
  if (view === 'contact') return contactPanel()
  if (Object.hasOwn(musicViews, view)) {
    const instrument = view === 'keys' ? keyboard : headphones
    return tabs('Music views', musicViews, view) + instrument + musicControls
  }
  throw new Error('No detail panel for ' + view)
}

export function projectPanel(project) {
  return `<span class="meta">${project.name} / ${project.topic}</span>
    <h2>${project.question}</h2>
    <div class="try-links">
      <a href="#try-${project.id}">${project.cta}</a>
      <a href="#notes-${project.id}">Journal</a>
    </div>
    <p>${project.story}</p>
    <p>${project.result}</p>
    <span class="sr">${measures(project)}</span>
    <div class="project-links">
      ${externalLink(project.source, project.url)}
      <button class="copy-link" data-action="share">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m10 13 4-4m-5 1 5-5a4 4 0 0 1 6 6l-3 3m-2 0-5 5a4 4 0 0 1-6-6l3-3"/>
        </svg>
        <span aria-live="polite">Copy link</span>
      </button>
    </div>`
}
