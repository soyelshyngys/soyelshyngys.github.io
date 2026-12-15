import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { predict, probability } from '../docs/frame-router.js'
import { cases, canoe } from '../docs/frame-cases.js'
import { credits } from '../docs/frame-credits.js'
import { model } from '../docs/frame-model.js'

test('FrameBench reproduces all 47 public validation rankings and their observed credits', () => {
  assert.equal(model.vocabulary.names.length, 1000)
  assert.equal(model.generators.length, 12)
  assert.equal(cases.length, 47)
  assert.equal(credits.length, cases.length)
  assert.equal(new Set(cases.map((item) => item.prompt)).size, 47)
  const outcomes = { kept: 0, gain: 0, loss: 0 }
  const archive = cases.map(({ prompt }, i) => {
    const run = predict(prompt)
    const [winner] = run.ranking
    const truth = credits[i]
    assert.deepEqual(Object.keys(truth), model.generators)
    assert.ok(Math.abs(Object.values(run.estimates).reduce((v, s) => v + s, 0) - 6) < 1e-10)
    assert.ok(Math.abs(Object.values(truth).reduce((v, s) => v + s, 0) - 6) < 1e-10)
    for (const key of model.generators) {
      assert.ok(Math.abs(truth[key] * 22 - Math.round(truth[key] * 22)) < 1e-10)
    }
    if (winner === 'kling1.5') outcomes.kept++
    else if (truth[winner] > truth['kling1.5']) outcomes.gain++
    else if (truth[winner] < truth['kling1.5']) outcomes.loss++
    return [run.ranking, Object.values(run.scores).map((v) => v.toFixed(9)), truth]
  })
  assert.deepEqual(outcomes, { kept: 38, gain: 7, loss: 2 })
  // Snapshot verified against the public portfolio/site/historical.mjs and
  // reports/evidence/phase3a/results.json, in the portfolio's display order.
  assert.equal(
    createHash('sha256').update(JSON.stringify(archive)).digest('hex'),
    '9e7e0b39af3f47dc5409a091270944192a61f8d62220552ec18df577fb9cb3da',
  )
})

test('Free text handles unknown phrases, repeated words, and opposing preferences', () => {
  assert.equal(predict('  '), null)
  const unseen = predict('xx_qq_zz_91')
  assert.deepEqual(unseen.features, [])
  assert.equal(unseen.ranking[0], 'kling1.5')
  const run = predict(cases[0].prompt)
  assert.equal(run.features.length, 17)
  assert.equal(run.ranking[0], 'minimax')
  const forward = probability(run.scores, 'minimax', 'kling1.5')
  assert.ok(Math.abs(forward - 0.5239501635005415) < 1e-12)
  assert.ok(Math.abs(forward + probability(run.scores, 'kling1.5', 'minimax') - 1) < 1e-12)
  assert.throws(() => probability(run.scores, 'minimax', 'minimax'))
  assert.throws(() => probability(run.scores, 'minimax', 'missing'))
  assert.deepEqual(predict('SHOT shot out_of_dictionary'), predict('shot'))
  assert.equal(
    predict('Six horses graze in a field under a clear blue sky.').ranking[0],
    'kling1.5',
  )
})

test('Public MiniLM canoe trace is a distinct saved forecast for 14 models', () => {
  assert.equal(canoe.partition, 'original example')
  assert.equal(Object.keys(canoe.scores).length, 14)
  assert.equal(canoe.scores['seedance-2.5'], 0.5691772855829412)
  assert.equal(Math.max(...Object.values(canoe.scores)), canoe.scores['seedance-2.5'])
  assert.ok(!cases.some((item) => item.prompt === canoe.prompt))
})
