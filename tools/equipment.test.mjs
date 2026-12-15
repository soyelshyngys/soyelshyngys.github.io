import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Box3, Matrix4, Vector3 } from '../docs/lib/three.module.min.js'
import { arm, front, path, pitch, ratio, tau } from '../docs/transmission.js'
import { loadEquipment } from './equipment.mjs'

const root = await loadEquipment(new Scene())
root.updateMatrixWorld(true)
const bounds = (obj) => new Box3().setFromObject(obj, true)

test('The ASICS racers are mirrored, wearable-sized and resting on the floor', () => {
  const pair = root.getObjectByName('Running shoes').children
  assert.equal(pair.length, 2)
  const [left, right] = ['Left', 'Right'].map((side) => root.getObjectByName(side + ' ASICS racer'))
  assert.ok(left.matrixWorld.determinant() * right.matrixWorld.determinant() < 0)
  for (const part of ['Knitted upper', 'Sculpted midsole', 'Woven laces']) {
    const a = left.getObjectByName(part)
    const b = right.getObjectByName(part)
    assert.equal(a.geometry, b.geometry)
    assert.equal(a.material, b.material)
    assert.equal(a.userData.action, 'run')
    assert.equal(b.userData.action, 'run')
  }
  for (const shoe of pair) {
    const box = bounds(shoe)
    assert.ok(Math.abs(box.min.y) < 0.001)
    assert.ok(box.max.y > 0.13 && box.max.y < 0.15)
    assert.ok(box.max.x - box.min.x > 0.28 && box.max.x - box.min.x < 0.31)
    let triangles = 0
    shoe.traverse((m) => {
      if (m.isMesh) triangles += (m.geometry.index ?? m.geometry.attributes.position).count / 3
    })
    assert.ok(triangles > 60000)
  }
})

test('The road bike rests on the mat with the rear wheel removed', () => {
  const bike = root.getObjectByName('Carbon aero road bike')
  const mat = bounds(root.getObjectByName('Trainer mat'))
  const frame = bounds(bike)
  assert.ok(Math.abs(frame.min.y - mat.max.y) < 0.001)
  assert.ok(frame.min.x > mat.min.x && frame.max.x < mat.max.x)
  const trainer = root.getObjectByName('Direct drive smart trainer')
  assert.equal(trainer.userData.action, 'bike')
  const axle = trainer.matrixWorld.elements[12]
  assert.ok(Math.abs(frame.min.x - axle) < 0.1)
  assert.ok(frame.max.x - axle > 1.2)
  assert.ok(root.getObjectByName('Bidon'))
})

test('Turning the crank carries the pedals, chain plates, pins and cassette together', () => {
  const { ride, rotor, pedals, sync } = root.drive
  const pins = root.getObjectByName('Chain pins')
  const plates = root.getObjectByName('Moving side plates')
  const cassette = root.getObjectByName('Eleven-speed cassette')
  const instance = (mesh, i) => {
    const matrix = new Matrix4()
    mesh.getMatrixAt(i, matrix)
    return new Vector3().setFromMatrixPosition(matrix)
  }
  assert.equal(pins.count, path.count)
  assert.equal(plates.count, path.count)
  const original = ride.angle
  const before = instance(pins, front.teeth)
  ride.grab(0)
  for (let i = 1; i <= 4; i++) {
    ride.roll(tau / 4, i * 250)
    sync()
    assert.ok(Math.abs(rotor.rotation.z + ride.angle) < 1e-8)
    assert.ok(Math.abs(cassette.rotation.z + ride.angle * ratio) < 1e-8)
    for (const [side, pedal] of pedals.entries()) {
      const pos = root.drive.root.worldToLocal(pedal.getWorldPosition(new Vector3()))
      const r = side ? -arm : arm
      assert.ok(Math.abs(pos.x - front.x - r * Math.cos(ride.angle)) < 1e-8)
      assert.ok(Math.abs(pos.y - front.y + r * Math.sin(ride.angle)) < 1e-8)
      assert.ok(Math.abs(pedal.rotation.z + rotor.rotation.z) < 1e-8)
    }
    for (let j = 0; j < path.count; j++) {
      const a = instance(pins, j)
      const b = instance(pins, (j + 1) % path.count)
      assert.ok(a.distanceTo(path.sample(ride.angle * front.r + j * pitch, new Vector3())) < 1e-6)
      assert.ok(instance(plates, j).distanceTo(a.lerp(b, 0.5)) < 1e-6)
      const plate = new Matrix4()
      plates.getMatrixAt(j, plate)
      assert.ok(new Vector3().setFromMatrixColumn(plate, 2).normalize().z > 0.995)
    }
  }
  assert.ok(Math.abs(ride.angle - original - tau) < 1e-8)
  assert.ok(instance(pins, 0).distanceTo(before) < 1e-6)
  ride.stop()
})
