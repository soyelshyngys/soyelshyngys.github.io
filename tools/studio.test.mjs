import test from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import * as T from '../docs/lib/three.module.min.js'
import { studio, installStudio } from '../docs/studio.js'
import { readModel, loadEquipment } from './equipment.mjs'

const scene = new T.Scene()
await loadEquipment(scene) // Also supplies the canvas stub for procedural props.
const { furniture } = await import('../docs/desk.js')
const asset = await studio(readModel)
const loader = { load: () => new T.Texture() }
const { orbit, carpet } = installStudio(scene, asset, loader)
const light = furniture(
  scene,
  (key, ...items) => {
    for (const item of items) {
      item.traverse((node) => {
        if (node.isMesh) node.userData.action = key
      })
    }
  },
  undefined,
  orbit,
)
scene.updateMatrixWorld(true)

test('The scene module loads and the simplified room still works without the studio model', async () => {
  assert.equal(typeof (await import('../docs/scene.js')).createRoom, 'function')
  const fallback = new T.Scene()
  assert.deepEqual(installStudio(fallback, null, loader), {})
  const desk = furniture(fallback, () => {})
  desk.shine(0)
  assert.ok(fallback.children.length)
})

test('Cycles light, normals and UVs survive export on every studio surface', () => {
  const materials = new Set()
  let count = 0
  for (const root of [orbit, scene.getObjectByName('Studio')]) {
    root.traverse((mesh) => {
      if (!mesh.isMesh) return
      count++
      const { material, geometry } = mesh
      materials.add(material.name)
      const { color, normal, position, uv } = geometry.attributes
      assert.ok(material.vertexColors && mesh.userData.imported)
      assert.equal(color.count, position.count)
      assert.equal(normal.count, position.count)
      assert.equal(uv.count, position.count)
      for (let i = 0; i < color.count; i++) {
        assert.ok(color.getX(i) > 0 && color.getX(i) <= 1)
        assert.equal(color.getW(i), 1)
      }
    })
  }
  assert.ok(count <= 14)
  for (const surface of ['Petrol linen', 'Walnut veneer', 'Knotted wool', 'Brushed brass']) {
    assert.ok(materials.has(surface))
  }
  const bytes = ['studio.bin', 'kilim.webp'].reduce(
    (sum, file) => sum + statSync(new URL('../docs/assets/' + file, import.meta.url)).size,
    0,
  )
  assert.ok(bytes < 1024 * 1024)
})

test('The imported lamp sits on the desk and still toggles its live emitters', () => {
  const bounds = new T.Box3().setFromObject(orbit, true)
  assert.ok(Math.abs(bounds.min.y - 0.735) < 0.0001)
  assert.ok(Math.abs(bounds.min.x + 1.141) < 0.0001)
  orbit.traverse((n) => {
    if (n.isMesh) assert.equal(n.userData.action, 'lamp')
  })
  const points = orbit.parent.children.filter((n) => n.isPointLight)
  assert.equal(points.length, 2)
  light.shine(0)
  assert.ok(points.every((p) => p.intensity === 0))
  light.shine(1)
  assert.ok(points.every((p) => p.intensity > 0))
})

test('The rug clears the trainer, and drapes leave a clear sightline to the medal and tower', () => {
  const interior = scene.getObjectByName('Studio')
  const rug = interior.children.find((m) => m.material === carpet)
  const bounds = new T.Box3().setFromObject(rug, true)
  assert.ok(bounds.min.y > 0 && bounds.max.y < 0.006)
  const mat = new T.Box3().setFromObject(scene.getObjectByName('Trainer mat'), true)
  assert.ok(bounds.max.x < mat.min.x)
  const eye = new T.Vector3(0.096, 1.36, 2.5)
  for (const point of [
    [1.866, 1.272, -1.46],
    [1.78, 1.272, -1.46],
    [2.136, 0.345, -12],
  ]) {
    const direction = new T.Vector3(...point).sub(eye)
    const ray = new T.Raycaster(eye, direction.clone().normalize(), 0, direction.length())
    assert.equal(ray.intersectObject(interior, true).length, 0)
  }
})
