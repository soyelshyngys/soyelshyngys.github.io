import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from '../docs/lib/three.module.min.js'
import { angleDelta, createRide, front, path, pitch, ratio, tau } from '../docs/transmission.js'

test('112 links close around four gears at half-inch pitch in either direction', () => {
  const pin = (s) => path.sample(s, new Vector3())
  assert.equal(path.count, 112)
  assert.equal(path.gears.length, 4)
  assert.equal(front.teeth, 48)
  assert.equal(pitch, 0.0127)
  assert.ok(Math.abs(path.length - path.count * pitch) < 1e-10)
  for (const gear of path.gears) {
    const center = new Vector3(gear.x, gear.y, gear.z)
    assert.ok(Math.abs(pin(gear.start).distanceTo(center) - gear.r) < 1e-10)
    assert.ok(Math.abs(tau * gear.r - gear.teeth * pitch) < 1e-10)
  }
  for (let i = -path.count; i < path.count; i++) {
    const s = i * pitch
    assert.ok(pin(s).distanceTo(pin(s + path.length)) < 1e-10)
    // At the smallest pulley the chord is slightly shorter than the arc.
    const length = pin(s).distanceTo(pin(s + pitch))
    assert.ok(length >= pitch * 0.986 && length <= pitch + 1e-10)
  }
})

test('A reverse drag across the angle seam clicks the ratchet without driving the trainer', () => {
  const ride = createRide()
  const start = ride.angle
  ride.grab(0)
  const delta = angleDelta(-Math.PI + 0.2, Math.PI - 0.2)
  assert.ok(Math.abs(delta + 0.4) < 1e-10)
  ride.roll(delta, 50)
  const frame = ride.step(0.05, 50)
  assert.ok(frame.speed < 0 && frame.ratchet > 0)
  assert.equal(ride.flywheel, 0)
  assert.equal(ride.angle, start + delta)
  ride.release(50, true)
  ride.step(0.05, 100)
  assert.equal(ride.active, false)
  assert.equal(ride.angle, start + delta)
})

test('A flick carries momentum, then the flywheel coasts past the stationary crank', () => {
  const ride = createRide()
  ride.grab(0)
  ride.roll(0.6, 60)
  const frame = ride.step(0.06, 60)
  assert.ok(frame.speed > 0)
  assert.equal(frame.omega, frame.speed * ratio)
  assert.equal(frame.ratchet, 0)
  const start = ride.angle
  ride.release(60)
  let coast = false
  for (let t = 80; t <= 5060; t += 20) {
    const fly = ride.flywheel
    const { speed, ratchet } = ride.step(0.02, t)
    if (speed === 0 && ratchet > 0) {
      assert.ok(ride.flywheel > fly)
      coast = true
    }
  }
  assert.ok(ride.angle > start && coast)
  assert.equal(ride.active, false)
})

test('Spin reaches the same cadence at 30 and 120 fps and can be interrupted by hand', () => {
  for (const fps of [30, 120]) {
    const ride = createRide()
    ride.toggle()
    for (let i = 1; i <= 2 * fps; i++) ride.step(1 / fps, (1000 * i) / fps)
    assert.equal(ride.rpm, 73)
    ride.grab(2000)
    assert.equal(ride.spinning, false)
    assert.equal(ride.rpm, 0)
    ride.stop()
    assert.equal(ride.active, false)
  }
})
