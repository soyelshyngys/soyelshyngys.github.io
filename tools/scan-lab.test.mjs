import { test } from 'node:test'
import assert from 'node:assert/strict'
import { runs } from '../docs/scan-data.js'
import { outcomes } from '../docs/scan-lab.js'
import { projects } from '../docs/projects.js'

test('MRI export contains only the nine AUROCs and aggregate counts at fixed thresholds', () => {
  assert.deepEqual(Object.keys(runs), ['42', '43', '44'])
  for (const models of Object.values(runs)) {
    assert.equal(models.length, 3)
    for (const model of models) {
      assert.deepEqual(Object.keys(model), ['auc', 'counts'])
      assert.ok(Number.isFinite(model.auc) && model.auc >= 0 && model.auc <= 1)
      assert.equal(model.counts.length, 101)
      assert.deepEqual(model.counts[0], [100, 99])
      model.counts.forEach((row, step) => {
        assert.equal(row.length, 2)
        row.forEach((n, j) => {
          assert.ok(Number.isInteger(n) && n >= 0)
          if (step) assert.ok(n <= model.counts[step - 1][j])
        })
      })
    }
  }
})

test('Mean AUROC across the real runs reproduces the disk metrics', () => {
  const { rows } = projects.find((p) => p.id === 'tumour')
  rows.forEach(([, value], i) => {
    const mean = Object.values(runs).reduce((sum, models) => sum + models[i].auc, 0) / 3
    assert.equal(mean.toFixed(3), value.toFixed(3))
  })
})

test('Cutoff uses an inclusive comparison and preserves both class totals', () => {
  assert.deepEqual(outcomes(42, 2, 50), {
    hits: 85,
    alarms: 23,
    misses: 15,
    correctLow: 76,
    auc: 0.89737374,
  })
  assert.equal(outcomes(42, 0, 50).alarms, 99)
  assert.equal(outcomes(44, 1, 50).hits, 67)
  assert.equal(outcomes(43, 2, 100).hits, 1)
  for (const seed of [42, 43, 44]) {
    for (const model of [0, 1, 2]) {
      for (let step = 0; step <= 100; step++) {
        const out = outcomes(seed, model, step)
        assert.equal(out.hits + out.misses, 100)
        assert.equal(out.alarms + out.correctLow, 99)
        assert.equal(out.auc, runs[seed][model].auc)
      }
    }
  }
  assert.throws(() => outcomes(41, 2, 50), RangeError)
  assert.throws(() => outcomes(42, 2, -1), RangeError)
})
