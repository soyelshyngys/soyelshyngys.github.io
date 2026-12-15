import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3, PerspectiveCamera, Raycaster } from '../docs/lib/three.module.min.js'
import { tracks } from '../docs/egypt.js'
import { clock } from '../docs/race-data.js'
import { tau } from '../docs/transmission.js'
import { loadEquipment } from './equipment.mjs'

const root = await loadEquipment(new Scene())
root.updateMatrixWorld(true)
const { sharm } = await import('../docs/bike-computer.js')
const { setup } = await import('../docs/bike.js')
const { ride, computer, sync } = root.drive

test('The computer profile, GPS length and split match the public Sharm replay', () => {
  const points = tracks.find((track) => track.id === 'bike').points
  const [duration, , , metres] = points.at(-1)
  assert.equal(sharm.distance, (metres / 1000).toFixed(2) + ' km')
  assert.equal(sharm.split, clock(duration))
  const profile = Array.from(
    { length: 61 },
    (_, i) => points.find((row) => row[3] >= (metres * i) / 60)[4],
  )
  assert.deepEqual(sharm.profile, profile)
})

test('The handlebar display faces the rider, with no geometry obstructing the LCD', () => {
  const { screen } = computer
  assert.equal(screen.userData.action, 'bike')
  assert.equal(screen.parent.name, 'Cycling computer')
  const camera = new PerspectiveCamera(41, 1, 0.015, 60)
  camera.position.set(1.475, 1.205, -0.666)
  camera.lookAt(1.579, 1.022, -0.65)
  camera.updateMatrixWorld()
  const corners = screen.geometry.attributes.position
  for (let i = 0; i < corners.count; i++) {
    const p = screen.localToWorld(
      new Vector3().fromBufferAttribute(corners, i).multiplyScalar(0.999),
    )
    const ray = new Raycaster(camera.position, p.clone().sub(camera.position).normalize())
    assert.equal(ray.intersectObject(root, true)[0].object, screen)
    p.project(camera)
    assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y)) < 1)
  }
})

test('The cadence readout follows reverse motion while the odometer and badge only advance forward', () => {
  const map = computer.screen.material.map
  const version = map.version
  sync()
  assert.equal(map.version, version)
  ride.grab(0)
  for (let i = 1; i <= 32; i++) {
    ride.roll(-tau / 4, i * 200)
    ride.step(0.2, i * 200)
    sync()
  }
  assert.equal(computer.rpm, ride.rpm)
  assert.ok(computer.rpm > 0)
  assert.equal(computer.metres, 0)
  assert.equal(computer.unlocked, false)
  ride.release(6400, true)
  ride.toggle()
  for (let i = 1; i <= 420; i++) {
    ride.step(1 / 60, 6400 + (1000 * i) / 60)
    sync()
    assert.equal(computer.unlocked, ride.turns >= 15)
  }
  assert.equal(computer.rpm, 73)
  assert.ok(computer.unlocked)
  assert.ok(computer.metres > 45)
  assert.equal(computer.metres, Math.floor(ride.flywheel * setup.height))
  ride.toggle()
  const before = computer.metres
  for (let i = 0; i < 30; i++) {
    ride.step(1 / 60, 13400 + (1000 * i) / 60)
    sync()
  }
  assert.equal(computer.rpm, 0)
  assert.ok(computer.metres > before)
  ride.stop()
})
