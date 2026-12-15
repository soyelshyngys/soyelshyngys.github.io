import test from 'node:test'
import assert from 'node:assert/strict'
import { rank, normalize } from '../docs/match-ranker.js'
import { listings } from '../docs/match-lab.js'

test('Live scores match the original Python pairwise model, including the real part-code mismatch', () => {
  const [query, ...offers] = listings
  for (const [part, order, scores] of [
    ['WH-1000XM6/B', 'ACB', [0.84535376208047, 0.7385055350811334, 0.6811491883821259]],
    ['WH1000XM6/B', 'ACB', [3.1183182203878843, 0.7385055350811334, 0.6811491883821259]],
    ['WH1000XM5/B', 'CAB', [3.0114699933885474, 0.84535376208047, 0.6811491883821259]],
    ['', 'ACB', [1.9818359912341772, 1.8749877642348405, 1.817631417535833]],
  ]) {
    const results = rank({ ...query, part }, offers)
    assert.equal(results.map((r) => r.offer.sku).join(''), order)
    results.forEach(({ score }, i) => assert.ok(Math.abs(score - scores[i]) < 1e-12))
  }
})

test('Shortlisting can reject all offers, match a code alone and resolve tied candidates in SKU order', () => {
  const [query, offer] = listings
  const blank = { brand: '', part: '', title: '' }
  assert.deepEqual(rank(blank, [offer]), [])
  assert.deepEqual(rank(query, []), [])
  assert.deepEqual(rank(offer, [offer], 0), [])
  const hits = rank({ ...offer, title: '' }, [{ ...offer, sku: 'C' }, offer])
  assert.deepEqual(
    hits.map((r) => r.offer.sku),
    ['A', 'C'],
  )
  assert.deepEqual(hits[0].features, [0, 0, 1, 1, 0])
  assert.equal(normalize('  QAZAQ  ＳＯＮＹ Ёж Straße '), 'qazaq sony еж strasse')
})

test('Published ranking and purchase samples remain separate from the browser model', async () => {
  const { methods, audit } = await import('../docs/match-lab.js')
  assert.deepEqual(
    methods.map(([, count]) => count),
    [96, 88, 86, 66, 61],
  )
  assert.deepEqual(audit, [
    ['Confirmed', 56],
    ['Different', 6],
    ['Unresolved', 38],
  ])
  assert.equal(
    audit.reduce((n, [, count]) => n + count, 0),
    100,
  )
})
