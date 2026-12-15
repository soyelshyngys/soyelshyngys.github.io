import { cases, canoe } from './frame-cases.js'
import { predict, probability } from './frame-router.js'

// The two views deliberately have separate cohorts and scoring paths. Only
// the historical TF-IDF scorer runs on arbitrary prompts in the browser.
const names = {
  CogVideoX: 'CogVideoX',
  easyanimatev4: 'EasyAnimate v4',
  gen3: 'Gen-3',
  kling: 'Kling',
  'kling1.5': 'Kling 1.5',
  luma: 'Luma',
  'luma1.6': 'Luma 1.6',
  minimax: 'MiniMax',
  'opensora1.2': 'Open-Sora 1.2',
  qingying: 'Qingying',
  tongyi: 'Tongyi',
  vidu: 'Vidu',
  'seedance-2.5': 'Seedance 2.5',
  'gemini-omni-1.1-flash': 'Gemini Omni 1.1 Flash',
  'wan-3.0': 'Wan 3.0',
  'flux-3-video': 'FLUX 3 Video',
  'minimax-h3-max': 'MiniMax H3 Max',
  'kling-3.0-pro': 'Kling 3.0 Pro',
  'pixverse-v6': 'PixVerse v6',
  'ray-3.2': 'Ray 3.2',
  'happyhorse-1.1': 'HappyHorse 1.1',
  'grok-imagine-1.5': 'Grok Imagine 1.5',
  'ltx-2.5-pro': 'LTX 2.5 Pro',
  'veo-3.1': 'Veo 3.1',
  'vidu-q3-pro': 'Vidu Q3 Pro',
  'pika-2.5': 'Pika 2.5',
}
const pct = (value) => (100 * value).toFixed(1) + '%'
const number = (n) => String(n).padStart(2, '0')
const fixed = 'kling1.5'
const replay = {
  estimates: canoe.scores,
  ranking: Object.keys(canoe.scores).sort((a, b) => canoe.scores[b] - canoe.scores[a]),
}

function board(run, observed) {
  const best = observed ? Math.max(...Object.values(observed)) : 0
  return `<table class="frame-ranking">
 <thead><tr><th scope="col">#</th><th scope="col">Generator</th><th scope="col">Forecast</th>${observed ? '<th scope="col" class="frame-actual">Human</th>' : ''}</tr></thead>
 <tbody>${run.ranking
   .map(
     (id, index) => `<tr>
   <td>${number(index + 1)}</td><th scope="row">${names[id]}</th>
   <td><div><i aria-hidden="true" style="--score:${run.estimates[id] * 100}%"></i>${pct(run.estimates[id])}</div></td>
   ${observed ? `<td class="frame-actual">${observed[id] === best ? '<span class="sr">Best recorded score </span>' : ''}${pct(observed[id])}</td>` : ''}
 </tr>`,
   )
   .join('')}</tbody></table>`
}

export function mount(root) {
  root.innerHTML = `<section class="frame-app" aria-label="FrameBench video model router">
   <div class="frame-switch" role="group" aria-label="Router version">
     <button data-live aria-pressed="true">Live TF-IDF</button>
     <button data-saved aria-pressed="false">Saved MiniLM</button>
     <span class="lab-tag">FrameBench / video routing</span>
   </div>
   <div class="frame-grid">
    <div class="frame-desk">
     <h2 class="lab-title">Who gets the shot?</h2>
     <div class="frame-editor">
      <label for="frame-prompt">Edit a prompt or pick one of 47 to rank 12 video generators.</label>
      <div class="frame-step">
       <select aria-label="Historical validation prompt">
        ${cases.map((item, i) => `<option value="${i}">${number(i + 1)} / ${item.title}</option>`).join('')}
        <option value="-1">Your own prompt</option>
       </select>
       <button data-next aria-label="Next validation prompt">→</button>
      </div>
      <textarea id="frame-prompt" rows="3" maxlength="1600" spellcheck="false" placeholder="Describe the scene…" autocomplete="off"></textarea>
      <div class="frame-edit-tools">
       <button data-write>Write your own</button>
       <button data-reset>Reset prompt</button>
      </div>
     </div>
     <div class="frame-canoe" hidden>
       <div class="lab-tag">Saved prediction · 14 generators</div>
       <blockquote>${canoe.prompt}</blockquote>
       This original prompt went through my MiniLM router. The ranking comes from the saved run. There’s no human judgment for this prompt.
     </div>
     <div class="frame-choice" role="status" aria-live="polite"></div>
     <button class="lab-primary" data-reveal hidden>Reveal human scores</button>
     <div class="frame-verdict" role="status" hidden></div>
     <details><summary>Matched words and phrases</summary><div class="frame-terms"></div></details>
    </div>
    <div>
     <div class="frame-board"></div>
     <div class="frame-note"></div>
    </div>
   </div>
   <div class="frame-foot">
    <span class="frame-study"></span>
    <a href="./frame-sources.txt" target="_blank" rel="noopener">Sources ↗</a>
    <a href="./frame-license.txt" target="_blank" rel="noopener">Apache 2.0 ↗</a>
   </div>
 </section>`
  const $ = (selector) => root.querySelector('.frame-app ' + selector)
  const prompt = $('textarea')
  const select = $('select')
  const choice = $('.frame-choice')
  const verdict = $('.frame-verdict')
  const reveal = $('[data-reveal]')
  const ranking = $('.frame-board')
  const note = $('.frame-note')
  const live = $('[data-live]')
  const saved = $('[data-saved]')
  const terms = $('details')
  let modern = false
  let index = 0
  let lastReplay = 0
  let revision = 0
  let shown = false

  function draw() {
    ++revision
    reveal.disabled = false
    reveal.textContent = 'Reveal human scores'
    shown = false
    verdict.hidden = true
    verdict.textContent = ''
    reveal.hidden = modern || index < 0
    terms.hidden = modern
    const run = modern ? replay : predict(prompt.value)
    const study = $('.frame-study')
    study.textContent = modern
      ? 'MiniLM · public decision trace'
      : 'VideoGen-RewardBench · 47 validation prompts'
    if (!run) {
      choice.textContent = 'Start typing to see the ranking.'
      terms.hidden = true
      ranking.replaceChildren()
      note.textContent = ''
      return
    }
    ranking.innerHTML = board(run)
    const [first, second] = run.ranking
    const winner = `<div class="frame-pick"><span>${modern ? 'Saved pick' : 'Router pick'}</span><strong>${names[first]}</strong></div>`
    if (modern) {
      choice.innerHTML =
        winner + `<div>${pct(run.estimates[first])} average forecast across 13 opponents.</div>`
      note.innerHTML = `This run used the newer set of generators. <a href="${canoe.source}" target="_blank" rel="noopener">View saved results ↗</a>`
      return
    }
    choice.innerHTML =
      winner +
      `<div>${pct(probability(run.scores, first, second))} chance of beating ${names[second]} in a decisive comparison.</div>` +
      (run.features.length
        ? ''
        : '<div>No familiar words. The model uses its starting scores.</div>') +
      (index < 0 ? '<div>Custom prompt · no recorded judgment.</div>' : '')
    $('summary').textContent = 'Matched words and phrases (' + run.features.length + ')'
    $('.frame-terms').textContent =
      run.features.join(' · ') || 'No matches in the training vocabulary.'
    note.textContent =
      'Forecast averages the predicted win probability against 11 opponents, excluding ties.'
  }

  function choose(i) {
    if (i >= 0) lastReplay = i
    index = i
    select.value = String(i)
    prompt.value = cases[i]?.prompt || ''
    prompt.scrollTop = 0
    draw()
    if (i < 0) prompt.focus()
  }

  function mode(on) {
    if (on === modern) return
    modern = on
    live.setAttribute('aria-pressed', String(!on))
    saved.setAttribute('aria-pressed', String(on))
    $('.frame-editor').hidden = on
    $('.frame-canoe').hidden = !on
    draw()
  }

  live.onclick = () => mode(false)
  saved.onclick = () => mode(true)
  select.onchange = () => choose(Number(select.value))
  $('[data-next]').onclick = () => choose((lastReplay + 1) % cases.length)
  $('[data-reset]').onclick = () => choose(lastReplay)
  $('[data-write]').onclick = () => choose(-1)
  prompt.oninput = () => {
    index = cases.findIndex((item) => item.prompt.trim() === prompt.value.trim())
    if (index >= 0) lastReplay = index
    select.value = String(index)
    draw()
  }
  reveal.onclick = async () => {
    if (modern || index < 0) return
    if (shown) {
      draw()
      return
    }
    const current = revision
    const run = predict(prompt.value)
    reveal.disabled = true
    reveal.textContent = 'Opening results…'
    try {
      const { credits } = await import('./frame-credits.js')
      if (current !== revision) return
      const observed = credits[index]
      const pick = run.ranking[0]
      const delta = observed[pick] - observed[fixed]
      ranking.innerHTML = board(run, observed)
      const outcome =
        pick === fixed
          ? 'The router kept the fixed choice.'
          : 'Switching ' +
            (delta > 0 ? 'gained ' : 'lost ') +
            (100 * Math.abs(delta)).toFixed(1) +
            ' points.'
      verdict.innerHTML = `<strong>${outcome}</strong> ${names[pick]} earned ${pct(observed[pick])}${pick === fixed ? '' : ' vs ' + pct(observed[fixed]) + ' for ' + names[fixed]} across 11 opponents. A tie earns half a point.`
      verdict.hidden = false
      if (verdict.getBoundingClientRect().bottom > root.getBoundingClientRect().bottom) {
        verdict.scrollIntoView({ block: 'nearest' })
      }
      shown = true
      reveal.textContent = 'Hide human scores'
      note.textContent =
        'Forecast excludes ties. Human scores give a half point for each tie. Rows stay in forecast order.'
    } catch {
      if (current !== revision) return
      verdict.textContent =
        'The recorded scores couldn’t load. Check your connection and try again.'
      verdict.hidden = false
      reveal.textContent = 'Try again'
    } finally {
      if (current === revision) reveal.disabled = false
    }
  }
  choose(0)
  return () => {
    ++revision
  }
}
