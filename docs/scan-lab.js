import { runs } from './scan-data.js'

// Each table comes from one of the nine actual classifiers. No individual
// record, image or model parameter is needed to reproduce these totals.
const models = ['Full scan', 'Patches', 'Tumour crop']
const colors = ['#9fd3ff', '#c1a3f7', '#ff906d']
const seeds = Object.keys(runs)

export function outcomes(seed, model, step) {
  if (
    !Object.hasOwn(runs, seed) ||
    !Number.isInteger(model) ||
    !runs[seed][model] ||
    !Number.isInteger(step) ||
    step < 0 ||
    step > 100
  ) {
    throw new RangeError('Unknown evaluation setting')
  }
  const { counts, auc } = runs[seed][model]
  const [hits, alarms] = counts[step]
  return { hits, alarms, misses: 100 - hits, correctLow: 99 - alarms, auc }
}

const pt = (hits, alarms) => [45 + (alarms * 305) / 99, 198 - hits * 1.8]

function graph() {
  const ticks = [0, 25, 50, 75, 100]
  return `<svg viewBox="0 0 373 247" aria-hidden="true">
  <rect x="45" y="18" width="305" height="180" fill="#0d0e20"/>
  ${ticks
    .map((n) => {
      const [x, y] = pt(n, n * 0.99)
      return `<path d="M${x} 18V198M45 ${y}H350" stroke="#373950"/>
    <text x="36" y="${y + 5}" text-anchor="end">${n}</text>
    <text x="${x}" y="217">${n}</text>`
    })
    .join('')}
  <path d="M45 198L350 18" stroke="#8d91a4" stroke-dasharray="3 6"/>
  <text x="196" y="241">False positive rate (%)</text>
  <g class="grade-traces"></g>
  <path class="grade-guides" stroke-dasharray="3 3" stroke="#fff3d9"/>
  <circle class="grade-point" r="6.5" stroke="#fff3d9" stroke-width="2.5"/>
 </svg>`
}

function lines(seed, model) {
  // Draw only measured operating points. The 1.00 cutoff can still have hits.
  return [0, 1, 2]
    .sort((a, b) => Number(a === model) - Number(b === model))
    .map((i) => {
      const coords = runs[seed][i].counts
        .map((pair) =>
          pt(...pair)
            .map((v) => v.toFixed(1))
            .join(' '),
        )
        .join(' ')
      return `<polyline points="${coords}" stroke="${colors[i]}" stroke-width="${model === i ? 3.5 : 1.8}" opacity="${model === i ? 1 : 0.67}"/>`
    })
    .join('')
}

function field(name, total) {
  return `<div class="grade-field">
   <div class="grade-label">${name}</div>
   <div class="grade-blocks" aria-hidden="true">${'<i></i>'.repeat(total)}</div>
   <div class="grade-total"></div>
 </div>`
}

export function mount(root) {
  let model = 2
  root.innerHTML = `<section class="grade-explorer">
   <div class="lab-tag">UCSF-PDGM · 199 cases · Saved predictions</div>
   <h2 class="lab-title">What changes with the cutoff?</h2>
   <p class="grade-intro">Each model flags grade 4 at or above the cutoff. Drag to compare errors.</p>
   <div class="grade-options">
     <div class="grade-views" role="group" aria-label="Model input and AUROC for the selected run">
       ${models.map((name, i) => `<button style="--line:${colors[i]}" data-grade-model="${i}"><span>${name}</span><span></span></button>`).join('')}
     </div>
     <select class="grade-run" aria-label="Training run">${seeds.map((seed, i) => `<option value="${seed}">Run ${i + 1} · seed ${seed}</option>`).join('')}</select>
   </div>
   <div class="grade-grid">
     <div class="grade-live">
       <div class="grade-rule">
         <label for="grade-cutoff">Cutoff <output></output></label>
         <input id="grade-cutoff" type="range" min="0" max="100" step="1" value="50">
         <button class="grade-reset" aria-label="Reset cutoff to 0.50">Reset</button>
       </div>
       <div class="grade-pair">${field('Grade 4', 100)}${field('Grades 2–3', 99)}</div>
       <p class="grade-summary" role="status"></p>
     </div>
     <div class="grade-plot">
       <div class="grade-label">True positive rate (%)</div>
       ${graph()}
       <p>The dot tracks the cutoff in steps of 0.01. AUROC measures ranking across all scores, so it stays fixed.</p>
     </div>
   </div>
   <details><summary>How I counted these results</summary>
     <p>Each run used a different training seed (42, 43 or 44). I evaluated all nine classifiers on the same 100 grade 4 and 99 grade 2–3 cases. One block per case. Light blocks are correct. Stripes mark errors.</p>
     <p>I computed AUROC from unrounded scores. The disk reports the average over all three runs. This page replays aggregate research results and contains no individual scans or records.</p>
   </details>
 </section>`
  const get = (s) => root.querySelector(s)
  const all = (s) => Array.from(root.querySelectorAll(s))
  const run = get('.grade-run')
  const slider = get('#grade-cutoff')
  const reset = get('.grade-reset')
  const buttons = all('[data-grade-model]')
  const groups = all('.grade-field')
  const squares = groups.map((el) => [...el.querySelectorAll('i')])
  const point = get('.grade-point')
  const guides = get('.grade-guides')

  function draw() {
    const { hits, alarms, misses, correctLow } = outcomes(run.value, model, slider.valueAsNumber)
    const cutoff = (slider.valueAsNumber / 100).toFixed(2)
    get('output').textContent = cutoff
    slider.setAttribute('aria-valuetext', cutoff)
    const [x, y] = pt(hits, alarms)
    point.setAttribute('cx', x)
    point.setAttribute('cy', y)
    point.setAttribute('fill', colors[model])
    guides.setAttribute('d', `M45 ${y}H${x}V198`)
    groups.forEach((group, i) => {
      const count = i ? correctLow : hits
      squares[i].forEach((sq, j) => sq.classList.toggle('wrong', j >= count))
      group.querySelector('.grade-total').textContent =
        count + ' / ' + squares[i].length + ' correct'
    })
    get('.grade-summary').innerHTML =
      `<strong>${misses}</strong> missed grade 4 ${misses === 1 ? 'case' : 'cases'} · <strong>${alarms}</strong> false ${alarms === 1 ? 'alarm' : 'alarms'}`
  }

  function select() {
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === model))
      button.lastElementChild.textContent = 'AUROC ' + runs[run.value][i].auc.toFixed(3)
    })
    get('.grade-traces').innerHTML = lines(run.value, model)
    draw()
  }

  buttons.forEach(
    (btn, i) =>
      (btn.onclick = () => {
        model = i
        select()
      }),
  )
  slider.oninput = draw
  run.onchange = select
  reset.onclick = () => {
    slider.value = 50
    draw()
  }
  select()
}
