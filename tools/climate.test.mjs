import test from 'node:test'
import assert from 'node:assert/strict'
import { climateAt, weatherAt, watchClimate } from '../docs/climate.js'

const noon = Date.parse('2026-12-21T07:15Z')
const minute = 60000
const reading = {
  time: noon / 1000,
  temperature_2m: -13.2,
  weather_code: 73,
  cloud_cover: 87,
  wind_speed_10m: 3.2,
}

test('Astana daylight follows the season and local sunrise independently of the viewer', () => {
  const summer = climateAt(new Date('2026-06-21T07:15Z'))
  const winter = climateAt(noon)
  assert.equal(winter.time, '12:15')
  assert.equal(winter.daylight, 1)
  assert.equal(winter.twilight, 0)
  assert.ok(Math.abs(winter.elevation - 15.45) < 0.25 && Math.abs(summer.elevation - 62.32) < 0.25)
  const dawn = climateAt(new Date('2026-12-21T03:15Z'))
  assert.ok(dawn.twilight > 0.95 && dawn.daylight > 0 && dawn.daylight < 0.5)
  const night = climateAt(new Date('2026-12-21T19:00Z'))
  assert.equal(night.time, '00:00')
  assert.equal(night.daylight, 0)
  assert.equal(night.twilight, 0)
  assert.equal(night.weather, null)
})

test('Weather effects follow condition codes, including dry winter nights and freezing rain', () => {
  const snow = weatherAt(reading, noon)
  assert.deepEqual(snow, {
    temperature: -13,
    label: 'Snow',
    cloud: 0.87,
    rain: 0,
    snow: 0.65,
    wind: 3.2,
    observedAt: noon,
  })
  const rain = weatherAt({ ...reading, weather_code: 66 }, noon)
  assert.ok(rain.rain > 0 && rain.snow === 0)
  const clear = weatherAt({ ...reading, weather_code: 0 }, noon)
  assert.ok(clear.rain === 0 && clear.snow === 0)
})

test('Missing, unknown, invalid, future and stale weather resolves to no reading', () => {
  for (const change of [
    { temperature_2m: null },
    { time: NaN },
    { wind_speed_10m: -1 },
    { cloud_cover: 101 },
    { weather_code: 42 },
  ]) {
    assert.equal(weatherAt({ ...reading, ...change }, noon), null)
  }
  assert.equal(weatherAt(null, noon), null)
  assert.equal(weatherAt(reading, noon + 30 * minute), null)
  assert.equal(weatherAt(reading, noon - 5 * minute), null)
})

// A simulated tab keeps the tests offline and exercises the real async watcher.
function browser(t, fetch) {
  const tab = new EventTarget()
  const session = new Map()
  const timers = new Map()
  const saved = {}
  for (const [key, value] of Object.entries({
    document: tab,
    fetch,
    sessionStorage: {
      getItem: (k) => session.get(k) ?? null,
      setItem: (k, v) => session.set(k, v),
    },
    setTimeout: (fn, ms) => {
      timers.set(fn, ms)
      return fn
    },
    clearTimeout: (fn) => timers.delete(fn),
  })) {
    saved[key] = globalThis[key]
    globalThis[key] = value
  }
  t.after(() => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete globalThis[k]
      else globalThis[k] = v
    }
  })
  let now = noon
  t.mock.method(Date, 'now', () => now)
  return {
    timers,
    visit(t, hidden = false) {
      now = t
      tab.hidden = hidden
      tab.dispatchEvent(new Event('visibilitychange'))
    },
  }
}

const settled = () => new Promise((resolve) => setImmediate(resolve))

test('One fixed-city request refreshes the room, survives reload, and expires after failed updates', async (t) => {
  let calls = 0
  const tab = browser(t, async (url, options) => {
    calls++
    assert.equal(new URL(url).searchParams.get('latitude'), '51.13')
    assert.equal(options.referrerPolicy, 'no-referrer')
    assert.equal(options.credentials, 'omit')
    return { ok: calls === 1, json: async () => ({ current: reading }) }
  })
  let value
  const stop = watchClimate((snapshot) => (value = snapshot))
  assert.equal(value.weather, null)
  await settled()
  assert.equal(value.weather.label, 'Snow')
  stop()
  const close = watchClimate((snapshot) => (value = snapshot))
  assert.equal(value.weather.label, 'Snow')
  assert.equal(calls, 1)
  tab.visit(noon + 16 * minute, true)
  assert.equal(calls, 1)
  tab.visit(noon + 16 * minute)
  await settled()
  assert.equal(calls, 2)
  assert.equal(value.weather.label, 'Snow')
  tab.visit(noon + 30 * minute)
  assert.equal(value.weather, null)
  assert.equal(value.time, '12:45')
  close()
  assert.equal(tab.timers.size, 0)
})

test('A stalled request aborts while the local clock remains available', async (t) => {
  let active
  let value
  const tab = browser(
    t,
    (_, options) =>
      new Promise((_, reject) => {
        active = options.signal
        active.addEventListener('abort', () => reject(active.reason))
      }),
  )
  const close = watchClimate((snapshot) => (value = snapshot))
  const [abort] = [...tab.timers].find(([, ms]) => ms === 5000)
  abort()
  await settled()
  assert.equal(active.aborted, true)
  tab.visit(noon + minute)
  assert.equal(value.time, '12:16')
  assert.equal(value.weather, null)
  close()
  assert.equal(tab.timers.size, 0)
})
