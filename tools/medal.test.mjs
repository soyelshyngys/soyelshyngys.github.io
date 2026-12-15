import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../docs/lib/three.module.min.js'

const gradient = () => ({ addColorStop() {} })
const context = new Proxy(
  { createRadialGradient: gradient, createLinearGradient: gradient },
  { get: (o, k) => o[k] ?? (() => {}) },
)
globalThis.document = { createElement: () => ({ getContext: () => context }) }
const { medalAndGoggles } = await import('../docs/details.js')

function setup() {
  const scene = new T.Scene()
  medalAndGoggles(scene, (key, root) =>
    root.traverse((o) => {
      if (o.isMesh) o.userData.action = key
    }),
  )
  scene.updateMatrixWorld(true)
  const { update } = scene.getObjectByName('Race keepsakes').userData.medallion
  const medal = scene.getObjectByName('Finisher medal')
  const rest = medal.matrixWorld.clone()
  const eye = new T.Vector3(1.86, 1.32, -0.87)
  const bounds = new T.Box3()
  const center = () => medal.getWorldPosition(new T.Vector3())

  function face() {
    const direction = center().sub(eye).normalize()
    const hit = new T.Raycaster(eye, direction).intersectObject(scene, true)[0].object
    assert.equal(hit.userData.action, 'race')
    assert.ok(hit.userData.imported && hit.material.map)
    return hit
  }

  function advance(open, back, frames = 60, reduced = false) {
    let changes = 0
    for (let i = 0; i < frames; i++) {
      if (update(reduced ? 0 : 1 / 60, open, back, reduced)) changes++
      scene.updateMatrixWorld(true)
      assert.ok(bounds.setFromObject(medal, true).min.z > -1.5155, 'rim hit the wall')
    }
    return changes
  }

  return { scene, medal, rest, center, face, advance }
}

test('The casting has open windows and both sculpted wings face the viewer', () => {
  const { medal } = setup()
  const plate = medal.getObjectByName('Enamel face')
  const ray = new T.Raycaster()

  function castAt(x, y) {
    const origin = plate.localToWorld(new T.Vector3(x - 320, 554 - y, 50))
    ray.set(origin, new T.Vector3(0, 0, -1).transformDirection(plate.matrixWorld))
    return ray.intersectObject(medal, true)[0]?.object.name
  }

  assert.equal(castAt(320, 390), undefined)
  assert.equal(castAt(320, 468), 'Enamel face')
  assert.equal(castAt(320, 696), 'Enamel face')
  for (const s of [-1, 1]) {
    assert.equal(castAt(320 + s * 76, 603), undefined)
    assert.equal(castAt(320 + s * 94, 518), 'Falcon relief')
  }
})

test('The ribbon stays threaded through the loop and anchored to the peg during a turn', () => {
  const { scene, medal, advance } = setup()
  const ribbon = scene.getObjectByName('Finisher ribbon')
  const { position, uv } = ribbon.geometry.attributes
  const at = (i) => new T.Vector3().fromBufferAttribute(position, i)
  const bottom = position.count - 1
  const top = at(0)
  assert.equal(uv.getY(bottom), 0)
  const fold = () => medal.worldToLocal(ribbon.localToWorld(at(bottom)))
  advance(true, false)
  const start = fold()
  for (let i = 0; i < 34; i++) {
    advance(true, true, 1)
    assert.ok(fold().distanceTo(start) < 1e-6)
    assert.ok(at(0).distanceTo(top) < 1e-6)
  }
  assert.ok(medal.rotation.y > 3)
})

test('The medal lifts, turns to a distinct clickable reverse, then returns to the wall', () => {
  const { medal, rest, center, face, advance } = setup()
  const front = face()
  const restZ = center().z
  assert.equal(advance(false, false, 1), 0)
  assert.ok(advance(true, false) > 1)
  assert.ok(center().z > restZ)
  assert.equal(face(), front)
  assert.ok(advance(true, true) > 1)
  assert.notEqual(face().material.map, front.material.map)
  assert.equal(advance(true, true, 1), 0)
  advance(true, false)
  assert.equal(face(), front)
  advance(true, true)
  advance(false, true)
  assert.ok(medal.matrixWorld.equals(rest))
  assert.equal(face(), front)
})

test('Interrupting a flip clears the wall and reduced motion settles in a single update', () => {
  const { medal, rest, face, advance } = setup()
  const front = face()
  advance(true, true, 20)
  assert.ok(!medal.matrixWorld.equals(rest))
  advance(false, false)
  assert.ok(medal.matrixWorld.equals(rest))
  advance(true, false)
  advance(true, true, 14)
  assert.equal(advance(true, true, 1, true), 1)
  assert.notEqual(face(), front)
  assert.equal(advance(true, true, 1, true), 0)
  assert.equal(advance(false, false, 1, true), 1)
  assert.ok(medal.matrixWorld.equals(rest))
  assert.equal(face(), front)
})
