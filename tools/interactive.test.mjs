import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../docs/lib/three.module.min.js'
import { readModel, loadEquipment } from './equipment.mjs'
import { command } from '../docs/shell.js'
import { projects, measures } from '../docs/projects.js'
import { chronograph, duration } from '../docs/stopwatch.js'
import { bindKeys, pitch, typingKey, dials } from '../docs/keys.js'

test('The project terminal uses the real disks and only accepts known commands', () => {
  for (const [i, p] of projects.entries()) {
    assert.ok(command('ls').text.includes(p.id))
    assert.deepEqual(command(' open   ' + p.id.toUpperCase() + ' '), { action: 'disk-' + i })
    assert.deepEqual(command('open ' + (i + 1)), { action: 'disk-' + i })
    assert.ok(command('cat ' + p.id).text.includes(measures(p)))
  }
  for (const input of [
    'open -1',
    'open 6',
    'cat',
    'open __proto__',
    'constructor',
    '<svg onload=alert(1)>',
  ]) {
    assert.deepEqual(Object.keys(command(input)), ['text'])
  }
  assert.match(command('weather', 'Unavailable').text, /Unavailable/)
  assert.equal(command('run').run, true)
  assert.deepEqual(command('keys'), { action: 'keys' })
})

test('Stopwatch measures elapsed time and lap splits independent of rendering or pauses', () => {
  const timer = chronograph()
  assert.equal(duration(timer.elapsed(2000)), '00:00.0')
  timer.toggle(2000)
  timer.lap(4150)
  timer.toggle(6800)
  assert.equal(timer.elapsed(84000), 4800)
  timer.lap(90000)
  assert.equal(timer.count, 1)
  timer.toggle(92000)
  timer.lap(92500)
  assert.deepEqual(timer.laps, [
    { lap: 2, split: 3150, total: 5300 },
    { lap: 1, split: 2150, total: 2150 },
  ])
  assert.equal(duration(timer.elapsed(149024)), '01:01.8')
  assert.equal(duration(3600000), '60:00.0')
  for (let i = 1; i < 30; i++) timer.lap(149024 + i * 1234)
  assert.equal(timer.laps.length, 8)
  assert.equal(timer.laps[0].lap, 31)
  timer.reset()
  assert.ok(!timer.running && !timer.count && !timer.laps.length)
  assert.equal(timer.elapsed(160000), 0)
})

test('The watch and its fallback sit flat within the desk edge, clear of the notebook', async () => {
  const setup = new T.Scene()
  await loadEquipment(setup)
  const { watchModel } = await import('../docs/watch.js')
  const { furniture } = await import('../docs/desk.js')
  const asset = await watchModel(readModel)
  const mats = new Set()
  asset.traverse((m) => {
    if (m.isMesh) mats.add(m.material.name)
  })
  assert.ok(mats.has('Brushed titanium') && mats.has('Vermilion'))
  for (const model of [asset, null]) {
    const desk = new T.Scene()
    const { wrist, book } = furniture(desk, () => {}, undefined, undefined, undefined, model)
    desk.updateMatrixWorld(true)
    const box = new T.Box3().setFromObject(wrist.watch, true)
    assert.ok(Math.abs(box.min.y - 0.735) < 1e-5)
    assert.ok(box.max.x < 0.207 && box.max.z < 0.7785 && box.min.z > 0.34)
    assert.ok(!box.intersectsBox(new T.Box3().setFromObject(book, true)))
  }
})

test('Every triangle on each of the 84 caps plays its own key, then returns to rest', async () => {
  if (!globalThis.document) await loadEquipment(new T.Scene())
  const { makeKeyboard } = await import('../docs/keyboard-model.js')
  const bed = makeKeyboard().getObjectByName('Sculpted keycaps')
  const notes = []
  const motion = { matches: false }
  const keys = bindKeys(bed, { note: (v) => notes.push(v) }, motion)
  const { position: pos, color } = bed.geometry.attributes
  const resting = pos.array.slice()
  const tones = color.array.slice()
  const sections = bed.userData.sections
  assert.equal(sections.length, 84)
  assert.equal(new Set(sections.map((k) => k.id)).size, 84)
  let triangle = 0
  for (const part of sections) {
    while (triangle < part.triangles) assert.equal(keys.hit(triangle++), 'note-' + part.id)
    assert.ok(Number.isFinite(pitch(part.id)) && pitch(part.id) > 0)
    keys.play(part.id)
    keys.update(performance.now())
    assert.deepEqual(notes.splice(0), [pitch(part.id)])
    for (const other of sections) {
      assert.equal(pos.getY(other.start) < resting[other.start * 3 + 1], part === other, part.id)
    }
    keys.update(performance.now() + 500)
    assert.deepEqual(pos.array, resting)
    assert.deepEqual(color.array, tones)
  }
  assert.equal(triangle * 3, bed.geometry.index.count)
  assert.equal(keys.hit(triangle), 'keys')
  assert.equal(keys.hit(-1), 'keys')
  assert.equal(pitch('A'), pitch('Z') * 2)
  assert.equal(pitch('K'), pitch('A') * 2)
  assert.equal(pitch('K'), pitch('Q'))
  assert.equal(pitch('unknown'), undefined)
  const shifts = sections.filter((k) => k.key === 'shift')
  assert.equal(shifts.length, 2)
  for (const part of shifts) keys.play(part.id)
  for (const part of shifts) assert.ok(pos.getY(part.start) < resting[part.start * 3 + 1])
  keys.show(false)
  assert.deepEqual(pos.array, resting)
  motion.matches = true
  keys.play('A')
  keys.update(performance.now())
  assert.deepEqual(pos.array, resting)
  assert.notDeepEqual(color.array, tones)
  keys.show(false)
  assert.deepEqual(color.array, tones)
})

test('The tactile bars travel with F and J, and each rotary control sounds a triad', async () => {
  if (!globalThis.document) await loadEquipment(new T.Scene())
  const { makeKeyboard } = await import('../docs/keyboard-model.js')
  const bed = makeKeyboard().getObjectByName('Sculpted keycaps')
  const notes = []
  const keys = bindKeys(bed, { note: (hz) => notes.push(hz) }, { matches: false })
  for (const id of ['F', 'J', ...dials]) {
    const item = bed.parent.children.find((o) => o.userData.control === id)
    item.traverse((o) => {
      if (o.isMesh) assert.equal(o.userData.keyId, id)
    })
    const y = item.position.y
    keys.play(id)
    assert.ok(item.position.y < y)
    assert.equal(notes[0], pitch(id))
    assert.equal(new Set(notes).size, dials.includes(id) ? 3 : 1)
    notes.length = 0
    keys.update(performance.now() + 500)
    assert.equal(item.position.y, y)
    assert.ok(item.rotation.y === 0)
  }
})

test('Physical keys preserve browser shortcuts and native navigation', () => {
  for (const [code, id] of Object.entries({
    KeyA: 'A',
    Digit0: '0',
    Enter: 'enter',
    ShiftRight: 'shift-right',
    Comma: ',',
    Space: '_',
    ArrowDown: '↓',
    Backspace: 'back',
    Home: 'home',
    Backslash: '|',
  })) {
    assert.equal(typingKey({ code }), id)
    assert.ok(pitch(id))
  }
  for (const code of ['F5', 'Tab', 'Escape', 'MetaLeft']) {
    assert.equal(typingKey({ code }), undefined)
  }
  for (const guard of ['metaKey', 'ctrlKey', 'altKey', 'isComposing', 'defaultPrevented']) {
    assert.equal(typingKey({ code: 'KeyR', [guard]: true }), undefined)
  }
  const target = { closest: (selector) => selector.includes('button') }
  assert.equal(typingKey({ code: 'Enter', target }), undefined)
  assert.equal(typingKey({ code: 'Space', target }), undefined)
})
