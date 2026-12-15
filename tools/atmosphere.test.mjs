import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from '../docs/lib/three.module.min.js'
import { previews, atmosphere, lightValues, lights } from '../docs/atmosphere.js'
import { skyMode } from '../docs/sky-controls.js'

test('Only the five preview names are accepted, and the normal room defaults to live', () => {
  const html = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8')
  assert.deepEqual(
    [...html.matchAll(/data-sky="(\w+)"/g)].map((m) => m[1]),
    ['live', ...Object.keys(previews)],
  )
  for (const id of Object.keys(previews)) assert.equal(skyMode('?room=1&sky=' + id), id)
  for (const value of ['', '?sky=live', '?sky=constructor', '?sky=wrong']) {
    assert.equal(skyMode(value), 'live')
  }
})

test('An interrupted sky transition settles at the last choice and preserves the dimmer', () => {
  const sky = atmosphere(previews.day)
  const u = sky.uniforms
  u.lamp.value = 0
  sky.set(previews.rain)
  assert.ok(sky.update(0.1, false))
  assert.ok(u.rain.value > 0 && u.rain.value < 0.86)
  assert.ok(u.day.value > 0 && u.day.value < 1)
  sky.set(previews.snow)
  for (let i = 0; i < 200; i++) sky.update(1 / 60, false)
  assert.equal(sky.update(1 / 60, false), false)
  for (const [key, value] of Object.entries(lightValues(previews.snow))) {
    assert.equal(u[key].value, value)
  }
  assert.equal(u.lamp.value, 0)
  sky.set(previews.dusk)
  assert.equal(sky.update(0.001, true), false)
  assert.equal(u.snow.value, 0)
  assert.equal(u.dusk.value, 1)
})

test('Window light and indoor lights keep fixed shadow positions across day and night', () => {
  const scene = new T.Scene()
  const renderer = {}
  const shine = lights(scene, renderer, true)
  const shadows = scene.children.filter((n) => n.castShadow)
  assert.equal(shadows.length, 2)
  const poses = shadows.map((n) => n.position.clone())
  const sun = shadows.find((n) => n.position.z < 0)
  shine(atmosphere(previews.night).uniforms)
  const night = sun.intensity
  shine(atmosphere(previews.day).uniforms)
  assert.ok(sun.intensity > night)
  assert.ok(renderer.toneMappingExposure > 0)
  shadows.forEach((n, i) => {
    assert.deepEqual(n.position, poses[i])
    assert.ok(n.shadow.mapSize.x <= 1024)
  })
})

test('Panoramas load on demand and glass transmits direct sunlight', async (t) => {
  const previous = globalThis.document
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }),
    }),
  }
  t.after(() => {
    globalThis.document = previous
  })
  const { panoramas, cityWindow } = await import('../docs/window.js')
  const requests = []
  t.mock.method(T.TextureLoader.prototype, 'loadAsync', async (path) => {
    requests.push(path)
    if (path.includes('dusk') && requests.length === 2) throw new Error('offline')
    return new T.Texture()
  })
  const photos = panoramas({ load: () => new T.Texture() })
  await photos.prepare(previews.night)
  assert.equal(requests.length, 0)
  await Promise.all([photos.prepare(previews.day), photos.prepare(previews.day)])
  assert.equal(requests.length, 1)
  assert.match(requests[0], /astana-day/)
  await photos.prepare(previews.dusk)
  assert.equal(photos.uniforms.afterglow.value, photos.uniforms.blueHour.value)
  await photos.prepare(previews.dusk)
  assert.notEqual(photos.uniforms.afterglow.value, photos.uniforms.blueHour.value)
  const scene = new T.Scene()
  const sky = atmosphere(previews.snow)
  const advance = cityWindow(scene, () => {}, sky.uniforms, photos.uniforms)
  assert.ok(scene.children.every((n) => !n.castShadow))
  const flakes = scene.children.find((o) => o.isPoints)
  advance(0.04)
  assert.ok(flakes.visible)
  const { fall, drift } = flakes.material.uniforms
  const last = [fall.value, drift.value]
  advance(0)
  assert.deepEqual([fall.value, drift.value], last)
  sky.set(previews.night)
  sky.update(0.01, true)
  advance(0.04)
  assert.equal(flakes.visible, false)
})
