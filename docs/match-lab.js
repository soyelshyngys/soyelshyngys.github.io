import { rank } from './match-ranker.js'

// Product facts and part strings from Sony and B&H. Display titles shortened.
// The manufacturer writes WH-1000XM6/B, the retailer writes WH1000XM6/B.
export const listings = [
  ['Sony WH-1000XM6 wireless headphones, black', 'WH-1000XM6/B'],
  ['Sony WH-1000XM6 over-ear headphones, black', 'WH1000XM6/B'],
  ['Sony WH-1000XM6 over-ear headphones, silver', 'WH1000XM6/S'],
  ['Sony WH-1000XM5 over-ear headphones, black', 'WH1000XM5/B'],
].map(([title, part], i) => ({ sku: ['Order', 'A', 'B', 'C'][i], brand: 'Sony', title, part }))

// Aggregate results from the original research, independent of the public
// reproduction. The audit and the ranking evaluation used separate samples.
export const methods = [
  ['17-feature reranker', 96],
  ['Keyword search', 88],
  ['Raw shortlist', 86],
  ['Part number', 66],
  ['Title encoder', 61],
]

export const audit = [
  ['Confirmed', 56],
  ['Different', 6],
  ['Unresolved', 38],
]
const featureNames = [
  'Title fragments',
  'Shared words',
  'Same brand',
  'Exact model',
  'Part conflict',
]
const fmt = (value) => (value > 0 ? '+' : '') + value.toFixed(3)

function editor(id) {
  const label = id ? 'Offer ' + listings[id].sku : 'Search'
  return `<fieldset data-offer="${id}"><legend>${label}</legend>
   <label>Listing title<textarea autocomplete="off" rows="2" spellcheck="false" name="title" maxlength="220" aria-label="${label} title"></textarea></label>
   <div><label>Brand<input name="brand" maxlength="70" aria-label="${label} brand"></label><label>Part number<input name="part" spellcheck="false" maxlength="70" aria-label="${label} part number"></label></div></fieldset>`
}

export function mount(root) {
  root.innerHTML = `<section class="rank-shop">
   <div class="shop-modes" role="group" aria-label="Product matcher version">
     <button data-shop="public" aria-pressed="true">Live demo</button>
     <button data-shop="original" aria-pressed="false">Original study</button>
     <span class="lab-tag">Public ranker · 5 features</span>
   </div>
   <section class="shop-public">
   <h2 class="lab-title">How much is a hyphen worth?</h2>
   <div class="shop-layout"><div class="shop-inputs">
   <p>Sony writes the part number with a hyphen. B&amp;H leaves it out. Try removing it and watch the score.</p>
   ${editor(0)}
   <div class="lab-actions"><button class="lab-primary" data-hyphen>Remove hyphen</button><button data-restore>Reset</button></div>
   <details class="custom-offers"><summary>Edit the three offers</summary>
   <p>Use your own listings in the search and offer fields. A blank title removes an offer.</p>
   ${[1, 2, 3].map(editor).join('')}</details>
   </div>
   <div class="shop-results"><div class="shop-board"><div class="lab-tag">Ranked offers <span>Score ↓</span></div>
   <div class="shop-hits" role="group" aria-label="Inspect a candidate score"></div></div>
   <div class="shop-inspect"></div>
   <div role="status" class="sr"></div></div></div>
   <p class="shop-footer">I trained this five-feature version on fictional listings. The 96/100 result belongs to the original 17-feature model. Your edits stay on this device.</p>
   <div class="shop-links">Starting listings · <a target="_blank" rel="noopener noreferrer" href="https://electronics.sony.com/audio/headphones/headband/p/wh1000xm6-b">Sony</a> / <a target="_blank" rel="noopener noreferrer" href="https://www.bhphotovideo.com/c/buy/sony-wireless-bluetooth-headphones/ci/5985">B&amp;H</a></div>
   </section>
   <section class="shop-study" hidden>
     <h2 class="lab-title">Would I place that order?</h2>
     <div class="shop-layout">
       <section>
         <div class="lab-tag">01 / Finding the item</div>
         <p>Each of these 100 part-number searches had a known match. How often did it come first?</p>
         <div class="shop-methods">${methods.map(([label, value]) => `<div><span>${label}</span><i aria-hidden="true"><b style="width:${value}%"></b></i><strong>${value}</strong></div>`).join('')}</div>
         <p class="shop-footer">The shortlist contained the right item 99 times. After reranking, it came first in 96 searches, up from 86.</p>
       </section>
       <section>
         <div class="lab-tag">02 / Checking the purchase</div>
         <p>Two automated reviewers independently checked what the buyer would receive in a separate sample of 100 approved orders.</p>
         <div class="shop-audit" aria-hidden="true">${audit.map(([, count], i) => `<i class="shop-audit-${i}"></i>`.repeat(count)).join('')}</div>
         <div class="shop-key">${audit.map(([name, value], i) => `<div><i class="shop-audit-${i}"></i>${name} <strong>${value}</strong></div>`).join('')}</div>
         <p class="shop-footer">Even if all 38 unresolved orders matched, that would give 94 confirmed purchases. My target was 95.</p>
       </section>
     </div>
     <p class="shop-footer">Ordinary listings were harder. On another set of 40 first choices, reviewers confirmed one catalog match and no equivalent purchases. <a href="https://github.com/soyelshyngys/marketplace-product-matcher/blob/main/docs/evaluation.md#original-research" target="_blank" rel="noopener noreferrer">Study results ↗</a></p>
   </section>
 </section>`
  const $ = (s) => root.querySelector(s)
  const modes = [...root.querySelectorAll('[data-shop]')]
  for (const button of modes) {
    button.onclick = () => {
      const live = button.dataset.shop === 'public'
      $('.shop-public').hidden = !live
      $('.shop-study').hidden = live
      $('.shop-modes .lab-tag').textContent = live
        ? 'Public ranker · 5 features'
        : 'Saved results · 17 features'
      for (const mode of modes) mode.setAttribute('aria-pressed', String(button === mode))
    }
  }
  const fields = Array.from(root.querySelectorAll('[data-offer]'))
  const toggle = $('[data-hyphen]')
  const rows = $('.shop-hits')
  const inspector = $('.shop-inspect')
  const part = fields[0].elements.part
  let current
  let results = []

  function detail() {
    const row = results.find((r) => r.offer.sku === current) || results[0]
    for (const node of rows.querySelectorAll('button')) {
      node.setAttribute('aria-pressed', String(node.dataset.code === row?.offer.sku))
    }
    if (!row) {
      inspector.replaceChildren()
      return
    }
    inspector.innerHTML = `<div class="lab-tag">Score breakdown / ${row.offer.sku}</div>
   <dl>${featureNames
     .map((name, i) => {
       const t = row.terms[i]
       return `<div><dt>${name}</dt><dd><i aria-hidden="true"><b style="width:${Math.abs(t) * 37}%;${t < 0 ? 'right:50%;background:#ff956f' : 'left:50%'}"></b></i>${fmt(t)}</dd></div>`
     })
     .join('')}</dl>`
  }

  function refresh() {
    const [query, ...offers] = fields.map((f, i) =>
      Object.fromEntries([
        ['sku', listings[i].sku],
        ...['title', 'brand', 'part'].map((k) => [k, f.elements[k].value.trim()]),
      ]),
    )
    const custom = !/^WH-?1000XM6\/B$/i.test(part.value)
    toggle.textContent = custom
      ? 'Try original part'
      : part.value.includes('-')
        ? 'Remove hyphen'
        : 'Restore hyphen'
    current = null
    results = rank(
      query,
      offers.filter((o) => o.title),
    )
    const empty = 'No candidate found. Try a shared word or an exact brand and part number.'
    rows.replaceChildren()
    for (const { offer, score } of results) {
      const node = document.createElement('button')
      node.dataset.code = offer.sku
      node.innerHTML = '<strong></strong><span></span><b></b>'
      node.firstChild.textContent = offer.sku
      node.children[1].textContent = offer.title
      const partCode = document.createElement('small')
      partCode.textContent = offer.part || 'No part number'
      node.children[1].append(partCode)
      node.lastChild.textContent = score.toFixed(3)
      node.onclick = () => {
        current = offer.sku
        detail()
      }
      rows.append(node)
    }
    if (!results.length) rows.textContent = empty
    $('[role=status]').textContent = results.length
      ? 'Top offer ' + results[0].offer.sku + ', score ' + results[0].score.toFixed(3)
      : empty
    detail()
  }

  function reset() {
    fields.forEach((f, i) => {
      for (const key of ['title', 'brand', 'part']) f.elements[key].value = listings[i][key]
    })
    refresh()
  }

  toggle.onclick = () => {
    part.value = part.value.toUpperCase() === listings[0].part ? listings[1].part : listings[0].part
    refresh()
  }
  $('[data-restore]').onclick = reset
  fields.forEach((field) => (field.oninput = refresh))
  reset()
}
