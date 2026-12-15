import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { tracks } from '../docs/egypt.js'
import { paths } from '../docs/ultra-track.js'
import {
  clock,
  split,
  position as locate,
  pace,
  gap,
  timeSections,
  distanceSections,
} from '../docs/race-data.js'
import { command } from '../docs/shell.js'

const stages = timeSections(tracks)
const finish = stages.at(-1).end
const position = (cursor, sections = stages) => locate(cursor, sections)

test('Race day uses elapsed time and separates the gaps between files', () => {
  assert.deepEqual(
    stages.map((s) => s.id),
    ['swim', 't1', 'bike', 't2', 'run'],
  )
  assert.deepEqual(
    stages.map((s) => split(s.duration)),
    ['47:57', '09:41', '3:42:13', '05:15', '2:45:53'],
  )
  assert.equal(clock(finish), '7:30:59')
  assert.equal(finish, 27059)
  assert.equal(position(-1).time, 0)
  assert.equal(position(1e6).time, finish)
  for (const [i, s] of stages.entries()) {
    assert.equal(position(s.start).stage, s)
    if (i) assert.equal(position(s.start - 0.001).stage, stages[i - 1])
    assert.equal(position(s.start).elapsed, 0)
    if (i % 2) {
      const middle = position(s.start + s.duration / 2)
      for (const k of ['distance', 'speed', 'x', 'altitude']) assert.equal(middle[k], undefined)
    }
  }
  assert.deepEqual(command('race'), { action: 'replay' })
  assert.deepEqual(command('ultra'), { action: 'ultra' })
})

test('Scrubbing interpolates positions, marks all 32 long gaps and omits pace in gaps', () => {
  let gaps = 0
  const expected = [1960, 91210, 22240]
  for (const [i, leg] of tracks.entries()) {
    const p = leg.points
    assert.equal(p.at(-1)[3], expected[i])
    for (let j = 1; j < p.length; j++) {
      const a = p[j - 1]
      const b = p[j]
      const mid = position(leg.offset + (a[0] + b[0]) / 2)
      assert.equal(mid.x, (a[1] + b[1]) / 2)
      assert.equal(mid.y, (a[2] + b[2]) / 2)
      assert.equal(mid.distance, (a[3] + b[3]) / 2)
      assert.equal(mid.altitude, i === 0 ? null : (a[4] + b[4]) / 2)
      assert.equal(mid.estimated, gap(a, b))
      if (gap(a, b)) {
        gaps++
        assert.equal(mid.speed, null)
      }
    }
  }
  assert.equal(gaps, 32)
  assert.equal(pace('bike', 6), '21.6')
  assert.equal(pace('swim', 0.5), '3:20')
  assert.equal(pace('run', 2.5), '6:40')
  assert.equal(pace('swim', null), '—')
})

test('The ultra advances only by recorded metres with no jump distance, timestamps or pace', () => {
  const legs = distanceSections(paths)
  assert.equal(legs.length, 18)
  assert.equal(legs.at(-1).end, 99216)
  for (const [i, leg] of legs.entries()) {
    assert.ok(leg.metres > 0)
    assert.equal(leg.start, i ? legs[i - 1].end : 0)
    const start = position(leg.start, legs)
    assert.equal(start.stage, leg)
    assert.equal(start.x, 0)
    assert.equal(start.y, 0)
    for (const value of [leg.start, leg.start + leg.metres * 0.5, leg.end - 0.01]) {
      const fix = position(value, legs)
      assert.ok(Math.abs(fix.distance - value) < 0.001)
      assert.ok(Number.isFinite(fix.altitude))
      assert.equal(fix.estimated, false)
      assert.equal(fix.speed, null)
    }
  }
})

test('The public modules contain only integer local geometry, relative progress and elevation', () => {
  for (const [file, key, values] of [
    ['egypt', 'tracks', tracks],
    ['ultra-track', 'paths', paths],
  ]) {
    const source = readFileSync(new URL('../docs/' + file + '.js', import.meta.url), 'utf8')
    const lines = source.trim().split('\n')
    assert.match(lines.shift(), /^\/\/ Generated with tools\//)
    assert.deepEqual(JSON.parse(lines.join('').replace('export const ' + key + '=', '')), values)
    assert.doesNotMatch(
      source,
      /\b(?:lat|lon|hr|cad|atemp|gpx|device|creator)\b|\d{4}-\d\d-\d\d|activity_\d+/i,
    )
    assert.ok(source.length < 80000)
  }
  for (const leg of tracks) assert.deepEqual(Object.keys(leg).sort(), ['id', 'offset', 'points'])
  for (const [i, rows] of [...tracks.map((t) => t.points), ...paths].entries()) {
    const grid = [3, 20, 8][i] || 10
    assert.deepEqual(rows[0].slice(0, 3), [0, 0, 0])
    for (const [j, row] of rows.entries()) {
      assert.equal(row.length, i < 3 ? 5 : 4)
      assert.ok(!j || row[0] > rows[j - 1][0])
      assert.ok(row.every((v) => Number.isInteger(v) || v === null))
      assert.ok(row[1] % grid === 0 && row[2] % grid === 0)
    }
  }
})
