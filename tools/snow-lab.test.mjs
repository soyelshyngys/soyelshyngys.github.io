import test from 'node:test'
import assert from 'node:assert/strict'
import { cases, report, mount } from '../docs/snow-lab.js'

test('Saved UACC issue times are local and every revealed endpoint is exactly 30 minutes later', () => {
  assert.equal(new Set(cases.map((c) => report(c).caption)).size, 6)
  for (const c of cases) {
    const start = report(c)
    const end = report(c, true)
    const at = (r) => Date.parse(r.date + 'T' + r.time + ':00+05:00')
    assert.equal(end.mode === 'snow', c.snow)
    assert.equal(start.time, c.time)
    assert.equal(start.snow, false)
    assert.equal(at(end) - at(start), 1_800_000)
  }
  assert.deepEqual(
    cases.map((c) => report(c).mode),
    ['night', 'dusk', 'day', 'day', 'dusk', 'night'],
  )
  assert.equal(report(cases[0], true).caption, '15 Dec 2025 · 20:30')
})

function setup() {
  const select = new EventTarget()
  const panel = new EventTarget()
  const score = {}
  const reports = []
  const root = {
    querySelector: (s) =>
      ({ select, '.snow-modes': new EventTarget(), '.snow-panel': panel, '.snow-top span': score })[
        s
      ],
  }
  panel.querySelector = () => ({ focus() {} })
  const cleanup = mount(root, { weather: (w) => reports.push(w) })

  function choose(i) {
    select.selectedIndex = i
    select.dispatchEvent(new Event('change'))
  }

  panel.closest = () => panel

  function click(name, value = '') {
    panel.hasAttribute = (key) => key === 'data-' + name
    panel.dataset = { [name]: value }
    panel.dispatchEvent(new Event('click'))
  }

  return { choose, click, cleanup, panel, reports, score }
}

test('The quiz replays the saved model decisions, including misses and false alarms', () => {
  // alert_boosting_airport, alert_boosting_airport_city, snow_onset from
  // soyelshyngys/astana-snowfall-nowcast astana_winter/results/test_predictions.csv.gz
  const expected = ['111', '100', '001', '000', '110', '101']
  const { click, panel, score, cleanup } = setup()
  assert.match(panel.innerHTML, /−11°C/)
  for (const [i, row] of cases.entries()) {
    assert.doesNotMatch(panel.innerHTML, /snow-model/)
    click('pick', row.snow ? 'snow' : 'dry')
    const decisions = Array.from(panel.innerHTML.matchAll(/<b>(No alert|Alert)<\/b>/g), (m) =>
      Number(m[1] === 'Alert'),
    )
    assert.equal(decisions.join('') + Number(row.snow), expected[i])
    if (!i) {
      assert.match(panel.innerHTML, /28.65%/)
      assert.match(panel.innerHTML, /33.43%/)
    }
    if (i === 5) {
      assert.match(panel.innerHTML, /Play again/)
      assert.equal(score.textContent, '6 / 6 right')
    }
    click('next')
  }
  assert.match(panel.innerHTML, /−11°C/)
  assert.equal(score.textContent, '1 of 6')
  cleanup()
})

test('Revisiting an answer keeps its outcome and never counts twice. Closing releases the listeners', () => {
  const { choose, click, score, reports, cleanup } = setup()
  click('pick', 'dry')
  assert.equal(reports.at(-1).mode, 'snow')
  choose(3)
  assert.equal(reports.at(-1).mode, 'day')
  choose(0)
  assert.equal(reports.at(-1).mode, 'snow')
  assert.equal(score.textContent, '0 / 1 right')
  cleanup()
  const count = reports.length
  choose(1)
  click('next')
  assert.equal(reports.length, count)
})

import { evaluate, observation } from '../docs/snow-winter.js'
import { rows, cutoffs } from '../docs/snow-data.js'

test('The full winter archive keeps all 5,145 unique scored half-hours and local calendar boundaries', () => {
  assert.equal(rows.length, 5145)
  assert.equal(
    rows.reduce((sum, row) => sum + row[1], 0),
    165,
  )
  assert.equal(report(observation(rows[0])).caption, '1 Nov 2025 · 04:30')
  assert.equal(report(observation(rows.at(-1)), true).caption, '31 Mar 2026 · 23:30')
  const boundary = rows.find(
    (row) => observation(row).date === '2026-02-28' && observation(row).time === '23:30',
  )
  assert.equal(report(observation(boundary), true).date, '2026-03-01')
  assert.equal(report(observation(boundary), true).time, '00:00')
  for (const [i, row] of rows.entries()) {
    if (i > 0) assert.ok(row[0] > rows[i - 1][0])
    assert.equal(row.length, 8)
    for (const [j, cut] of cutoffs.entries()) {
      const score = row[3 + j] / 1e6
      assert.ok(score >= 0 && score <= 1)
      assert.equal(!!(row[2] & (1 << j)), score >= cut)
    }
  }
})

test('Switching from any quiz forecast to its archived counterpart preserves both scores and the observation', () => {
  for (const c of cases) {
    const date = report(c).date
    const row = rows.find(
      (row) => observation(row).date === date && observation(row).time === c.time,
    )
    assert.equal(observation(row).snow, c.snow)
    assert.equal(row[5], Math.floor(1e6 * c.airport))
    assert.equal(row[7], Math.floor(1e6 * c.city))
  }
})

test('The five original decision masks reproduce the counts from results/test.json', () => {
  const expected = [
    [0, 165, 0],
    [14, 151, 23],
    [13, 152, 25],
    [13, 152, 28],
    [9, 156, 31],
  ]
  for (const [model, counts] of expected.entries()) {
    const { stats, daily } = evaluate(model)
    assert.deepEqual([stats.hit.length, stats.miss.length, stats.false.length], counts)
    for (const key of ['hit', 'miss', 'false']) {
      assert.equal(
        daily.reduce((n, d) => n + d[key], 0),
        stats[key].length,
      )
    }
  }
})

test('Custom thresholds explore the full tradeoff without mutating the study results', () => {
  const original = evaluate(2).stats
  const loose = evaluate(2, 0).stats
  const tight = evaluate(2, 1000).stats
  assert.equal(loose.hit.length, 165)
  assert.equal(loose.false.length, 4980)
  assert.equal(tight.miss.length, 165)
  assert.equal(tight.false.length, 0)
  assert.deepEqual(evaluate(2).stats, original)
})
