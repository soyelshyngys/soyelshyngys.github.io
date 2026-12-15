import { mount as mountRecorder } from './dictate.js'
import { clips, run } from './voice-cases.js'

// Use Unicode words for the score, but keep the full original string so
// visitors can inspect casing, punctuation, hallucinations and omissions.
function tokens(line) {
  return Array.from(line.matchAll(/[\p{L}\p{M}\p{N}]+/gu), (m) => ({
    raw: m[0],
    key: m[0].normalize('NFC').toLocaleLowerCase('kk'),
    start: m.index,
  }))
}

export function align(reference, recognized) {
  const a = tokens(reference)
  const b = tokens(recognized)
  const cost = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i && j ? 0 : i + j)),
  )
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      cost[i][j] = Math.min(
        cost[i - 1][j] + 1,
        cost[i][j - 1] + 1,
        cost[i - 1][j - 1] + Number(a[i - 1].key !== b[j - 1].key),
      )
    }
  }
  let i = a.length
  let j = b.length
  const edits = []
  while (i || j) {
    if (i && j && a[i - 1].key === b[j - 1].key) {
      i--
      j--
      continue
    }
    if (i && j && cost[i - 1][j - 1] + 1 === cost[i][j]) {
      edits.push({ type: 'changed', from: a[--i].raw, ...b[--j] })
    } else if (i && cost[i - 1][j] + 1 === cost[i][j]) {
      edits.push({
        type: 'missing',
        from: a[--i].raw,
        start: b[j]?.start ?? recognized.length,
        raw: '',
      })
    } else edits.push({ type: 'extra', ...b[--j] })
  }
  const errors = cost[a.length][b.length]
  return {
    errors,
    total: a.length,
    rate: a.length ? (100 * errors) / a.length : null,
    edits: edits.reverse(),
  }
}

function renderLine(row, reference, line, highlight) {
  const result = align(reference, line)
  const output = row.querySelector('p')
  const count = result.errors
  const indicator = row.querySelector('.voice-errors')
  indicator.textContent = count + ' word error' + (count === 1 ? '' : 's')
  indicator.disabled = !count
  indicator.setAttribute('aria-expanded', 'false')
  output.replaceChildren()
  let cursor = 0
  const details = row.querySelector('ul')
  details.replaceChildren()
  for (const edit of result.edits) {
    const label =
      edit.type === 'changed'
        ? edit.raw + ' → ' + edit.from
        : edit.type === 'extra'
          ? 'Extra · ' + edit.raw
          : 'Missing · ' + edit.from
    const item = document.createElement('li')
    item.textContent = label
    details.append(item)
    if (!highlight) continue
    output.append(line.slice(cursor, edit.start))
    const mark = document.createElement('mark')
    mark.textContent = edit.raw || '▴'
    mark.title = label
    mark.setAttribute('aria-label', label)
    output.append(mark)
    cursor = edit.start + edit.raw.length
  }
  output.append(line.slice(cursor))
  details.hidden = true
  indicator.onclick = () => {
    details.hidden = !details.hidden
    indicator.setAttribute('aria-expanded', String(!details.hidden))
  }
}

export function mount(root, { duck = () => {} } = {}) {
  const modelLink = (name, label) => {
    const model = run.models[name]
    return (
      '<a href="https://huggingface.co/' +
      model.repo +
      '/tree/' +
      model.revision +
      '" target="_blank" rel="noopener noreferrer">' +
      label +
      '</a>'
    )
  }
  root.innerHTML = `<section class="voice-lab">
   <div class="voice-head"><h2 class="lab-title">Two takes on Kazakh</h2>
   <span class="lab-tag">FLEURS / saved results</span></div>
   <div data-dictate></div>
   <div class="lab-actions voice-clips" role="group" aria-label="Kazakh recordings">
    ${clips.map((c, i) => `<button data-clip="${i}">0${i + 1} ${c.title}</button>`).join('')}
   </div>
   <div class="voice-tape">
     <button class="lab-primary">Play</button>
     <div class="voice-track"><div aria-hidden="true"></div><input aria-label="Seek in recording" type="range" min="0" step="0.01" value="0"></div>
     <span class="voice-time" aria-hidden="true"></span>
   </div>
   <div class="voice-message" role="status"></div>
   <section class="voice-gold">
     <div class="voice-ref-head"><span class="lab-tag">Human reference</span>
     <label><input type="checkbox" checked> Mark differences</label></div>
     <p lang="kk"></p>
   </section>
   <div class="voice-compare" aria-live="polite">
     ${['Original Whisper', 'Qazaq Whisper']
       .map(
         (name, i) => `<section data-read="${i ? 'qazaq' : 'base'}">
       <div class="voice-read-head"><span class="lab-tag">${name}</span><button type="button" class="voice-errors" aria-controls="voice-diff-${i}"></button></div>
       <p lang="kk"></p><ul id="voice-diff-${i}" aria-label="Differences from reference" hidden></ul></section>`,
       )
       .join('')}
   </div>
   <div class="voice-foot">
    <p><b>35.5% → 6.8%</b> word error rate on the separate 30-hour evaluation. These three public clips are for listening.</p>
    <details><summary>Recording, checkpoints and scoring</summary>
      <p>Google <a href="https://huggingface.co/datasets/google/fleurs/tree/main/data/kk_kz" target="_blank" rel="noopener noreferrer">FLEURS</a> (Conneau et al., 2022), Kazakh test set under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. <span class="voice-source"></span> I trimmed silence and encoded the audio as MP3.</p>
      <p>Each clip ran through ${modelLink('base', 'Whisper large-v3-turbo')} and ${modelLink('qazaq', 'Qazaq Whisper ASR')} by the <a href="https://huggingface.co/InternationalQazaqLanguageSociety/Qazaq-Whisper-ASR" target="_blank" rel="noopener noreferrer">International Qazaq Language Society</a> (<a href="https://creativecommons.org/licenses/by-nc/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC 4.0</a>). Both used the original published weights and greedy decoding in Kazakh.</p>
      <p>I counted changed, extra and missing words after ignoring punctuation and case. Tap the error count for a breakdown. Arrows point from the model’s word to the reference. Triangles mark omissions. Turn off highlighting to see the untouched text.</p>
    </details>
   </div>
 </section>`
  const get = (sel) => root.querySelector(sel)
  const play = get('.voice-tape button')
  const track = get('.voice-track div')
  const seek = get('.voice-track input')
  const status = get('.voice-message')
  const slot = get('[data-dictate]')
  const toggle = get('.voice-ref-head input')
  const buttons = [...root.querySelectorAll('[data-clip]')]
  const audio = new Audio()
  let sample
  let frame
  let closed = false
  let ducked = false

  function draw() {
    seek.value = audio.currentTime
    const played = Math.min(100, (100 * audio.currentTime) / Number(seek.max)) + '%'
    track.style.setProperty('--played', played)
    for (const stop of track.querySelectorAll('stop')) stop.setAttribute('offset', played)
    seek.setAttribute('aria-valuetext', audio.currentTime.toFixed(1) + ' seconds')
    get('.voice-time').textContent =
      audio.currentTime.toFixed(1) + ' / ' + Number(seek.max).toFixed(1) + 's'
  }

  function tick() {
    if (closed) return
    draw()
    if (!audio.paused) frame = requestAnimationFrame(tick)
  }

  function stop() {
    cancelAnimationFrame(frame)
    if (ducked) {
      ducked = false
      duck(false)
    }
    play.textContent = audio.ended ? 'Replay' : 'Play'
    draw()
  }

  function pause() {
    audio.pause()
    stop()
  }

  function compare() {
    for (const key of ['base', 'qazaq']) {
      const row = get('[data-read=' + key + ']')
      if (sample[key]) renderLine(row, sample.reference, sample[key], toggle.checked)
    }
  }

  function load(i) {
    pause()
    sample = clips[i]
    status.textContent = ''
    audio.src = new URL(
      './assets/voice/' + sample.id + '.mp3?v=' + sample.sha256.slice(0, 12),
      import.meta.url,
    )
    seek.max = sample.duration
    track.innerHTML = `<svg viewBox="0 0 ${sample.peaks.length * 3} 100" preserveAspectRatio="none">
     <defs><linearGradient id="voice-fill"><stop stop-color="var(--accent)"/><stop stop-color="#9196b2"/></linearGradient></defs>
     <path fill="url(#voice-fill)" d="${sample.peaks
       .map((n, i) => {
         const h = Math.max(4, n)
         return 'M' + i * 3 + ' ' + (50 - h / 2) + 'h2v' + h + 'h-2Z'
       })
       .join('')}"/></svg>`
    draw()
    buttons.forEach((el, j) => el.setAttribute('aria-pressed', String(i === j)))
    get('.voice-gold p').textContent = sample.reference
    get('.voice-source').textContent =
      sample.file + ' · ' + sample.start + '–' + sample.stop + ' s.'
    compare()
  }

  buttons.forEach((button, i) => (button.onclick = () => load(i)))
  toggle.onchange = compare
  seek.oninput = () => {
    audio.currentTime = Number(seek.value)
    draw()
  }
  const recorder = mountRecorder(slot, { duck, onStart: pause })
  audio.onloadedmetadata = () => {
    if (Number.isFinite(audio.duration)) seek.max = audio.duration
    draw()
  }
  audio.onplaying = () => {
    if (closed || audio.paused) return
    ducked = true
    duck(true)
    play.textContent = 'Pause'
    cancelAnimationFrame(frame)
    tick()
  }
  audio.onpause = audio.onended = () => {
    if (audio.paused) stop()
  }
  play.onclick = async () => {
    if (!audio.paused) {
      pause()
      return
    }
    recorder.collapse()
    try {
      await audio.play()
    } catch (error) {
      if (closed || error.name === 'AbortError') return
      stop()
      status.textContent = 'Can’t play audio here. The transcripts are still available.'
    }
  }
  const visibility = () => {
    if (document.hidden) pause()
  }
  document.addEventListener('visibilitychange', visibility)
  load(0)
  return () => {
    closed = true
    document.removeEventListener('visibilitychange', visibility)
    recorder.dispose()
    audio.onpause = audio.onended = audio.onplaying = audio.onloadedmetadata = null
    pause()
    audio.removeAttribute('src')
    audio.load()
  }
}
