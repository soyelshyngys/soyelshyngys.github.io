import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../docs/lib/three.module.min.js'

const gradient = { addColorStop() {} }
const context = new Proxy(
  {
    createRadialGradient: () => gradient,
    createLinearGradient: () => gradient,
    measureText: (s) => ({ width: s.length * 44 }),
  },
  { get: (o, k) => o[k] ?? (() => {}) },
)
globalThis.document = { createElement: () => ({ getContext: () => context }) }
const { diskStation, poseDisk } = await import('../docs/disks.js')
const station = diskStation(new T.Group(), (key, object) => {
  object.userData.action = key
})

test('Five labeled disks rest above the tabletop with no overlap', () => {
  const bounds = station.disks.map(({ item }, i) => {
    assert.equal(item.userData.action, 'disk-' + i)
    const box = new T.Box3().setFromObject(item, true)
    assert(box.min.y >= 0 && box.min.y < 0.001)
    return box
  })
  assert.equal(bounds.length, 5)
  for (const [i, a] of bounds.entries()) {
    for (const b of bounds.slice(i + 1)) assert(!a.intersectsBox(b))
  }
})

test('All five paths clear the table and line up before the shutter enters the actual drive slot', () => {
  const disk = new T.Object3D()
  for (let i = 0; i < 5; i++) {
    for (let t = 0; t <= 150; t++) {
      poseDisk(disk, i, t / 150)
      disk.updateMatrix()
      for (const x of [-0.045, 0.045]) {
        for (const y of [-0.0018, 0.0018]) {
          for (const z of [-0.047, 0.047]) {
            const point = new T.Vector3(x, y, z).applyMatrix4(disk.matrix)
            assert(point.y > 0)
            point.sub(station.root.position)
            if (point.z <= 0.1005) {
              assert(Math.abs(point.x) < 0.049)
              assert(Math.abs(point.y - 0.059) < 0.0045)
              assert(point.z > -0.0195)
            }
          }
        }
      }
    }
    assert(disk.position.z - station.root.position.z + 0.047 < 0.1005)
  }
})

test('Switches, cancellations, and reduced motion never leave a second disk in the drive', () => {
  function advance(n) {
    for (let i = 0; i < n; i++) {
      station.update(1 / 60, false)
      assert(station.disks.filter(({ item }) => item.position.z < 0.4).length <= 1)
    }
  }

  station.choose(0)
  advance(96)
  assert.equal(station.loaded, 0)
  station.choose(3, 0.45)
  advance(75)
  station.choose(2)
  advance(100)
  assert.equal(station.loaded, 2)
  station.choose(4)
  advance(90)
  station.choose(-1)
  advance(90)
  assert.equal(station.loaded, -1)
  assert.equal(station.busy, false)
  for (const i of [4, 0, 2, 1, 3, -1]) {
    station.choose(i, 0.51)
    station.update(0, true)
    assert.equal(station.loaded, i)
    assert.equal(station.busy, false)
  }
})
