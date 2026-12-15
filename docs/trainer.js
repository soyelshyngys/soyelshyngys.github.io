import * as T from './lib/three.module.min.js'
import { angleDelta, front, arm } from './transmission.js'

// Project each pedal independently. Its drag plane stays at the spindle depth,
// even when the camera has been orbited or the rider drags outside the bike.
export function bindTrainer(drive, camera, sound, reduce) {
  const { root, pedals, ride, sync } = drive
  const cue = document.querySelector('#pedal-cue')
  const ray = new T.Raycaster()
  const point = new T.Vector3()
  const local = new T.Vector3()
  const ndc = new T.Vector2()
  const world = new T.Matrix4()
  const normal = new T.Vector3(0, 0, 1)
  const refs = []
  const origin = new T.Vector3(front.x, front.y, 0)
  let active = false
  let drag = null
  let touched = false
  let lastRPM = -1
  let lastState = null
  let needsRender = false
  let rpm
  let spin
  let cam
  let readout
  let stroke

  function refresh(frame) {
    if (!active) return
    if (rpm && lastRPM !== ride.rpm) {
      lastRPM = ride.rpm
      rpm.textContent = lastRPM
      readout.style.setProperty('--relative', Math.min(1, lastRPM / 120))
    }
    if (spin && lastState !== ride.spinning) {
      lastState = ride.spinning
      spin.setAttribute('aria-pressed', String(lastState))
      spin.textContent = lastState ? 'Stop' : 'Spin pedals'
    }
    if (frame && stroke) {
      const label =
        frame.speed < -0.25
          ? 'Backpedaling'
          : frame.speed > 0.25
            ? 'Cadence'
            : frame.ratchet > 0.6
              ? 'Coasting'
              : 'Drag a pedal'
      if (stroke.textContent !== label) stroke.textContent = label
    }
  }

  function show(inBike) {
    active = inBike
    drag = null
    touched = false
    cue.hidden = true
    if (inBike) {
      rpm = document.querySelector('#rpm')
      stroke = document.querySelector('#stroke')
      readout = document.querySelector('#cadence')
      spin = document.querySelector('[data-action=spin]')
      cam = document.querySelector('[data-action=zoom-bike]')
      lastRPM = lastState = null
      refresh()
    } else {
      ride.stop()
      sound.drive({ speed: 0, omega: 0, ratchet: 0 })
    }
  }

  function project(w, h) {
    root.updateWorldMatrix(true, false)
    world.copy(root.matrixWorld).invert()
    pedals.forEach((p, i) => {
      p.getWorldPosition(point)
      const ref = (refs[i] ??= { plane: new T.Plane() })
      ref.z = local.copy(point).applyMatrix4(world).z
      ref.plane.set(normal, -ref.z).applyMatrix4(root.matrixWorld)
      point.project(camera)
      ref.x = ((1 + point.x) * w) / 2
      ref.y = ((1 - point.y) * h) / 2
      ref.visible = point.z >= -1 && point.z <= 1
      point.set(front.x, front.y, ref.z).applyMatrix4(root.matrixWorld).project(camera)
      ref.radius = Math.hypot(ref.x - ((1 + point.x) * w) / 2, ref.y - ((1 - point.y) * h) / 2)
    })
    const p = refs[0]
    cue.hidden = !active || !!drag || touched || ride.spinning || !p.visible || !p.radius
    if (!cue.hidden) {
      const size = Math.max(32, Math.min(78, p.radius * 0.75))
      cue.style.width = size + 'px'
      cue.style.transform = 'translate3d(' + p.x + 'px,' + p.y + 'px,0) translate(-50%,-50%)'
    }
  }

  function locate(e, inRoom) {
    if (!active && !inRoom) return null
    let best = Infinity
    let result = null
    for (const p of refs) {
      const dist = Math.hypot(e.clientX - p.x, e.clientY - p.y)
      if (p.visible && dist < best && dist < Math.max(inRoom ? 15 : 29, p.radius * 0.38)) {
        best = dist
        result = p
      }
    }
    return result
  }

  function angle(e, ref) {
    ndc.set((2 * e.clientX) / window.innerWidth - 1, 1 - (2 * e.clientY) / window.innerHeight)
    ray.setFromCamera(ndc, camera)
    if (!ray.ray.intersectPlane(ref.plane, point)) return null
    point.applyMatrix4(world).sub(origin)
    if (Math.hypot(point.x, point.y) < arm * 0.11) return null
    return Math.atan2(point.y, point.x)
  }

  function grab(e, inRoom) {
    const ref = locate(e, inRoom)
    if (!ref) return false
    const a = angle(e, ref)
    if (a === null) return false
    drag = { ref, angle: a, id: e.pointerId, started: false }
    cue.hidden = true
    return true
  }

  function move(e) {
    if (!drag || e.pointerId !== drag.id) return
    const a = angle(e, drag.ref)
    if (a === null) return
    if (!drag.started) {
      sound.engage()
      ride.grab(e.timeStamp - 16)
      drag.started = touched = true
    }
    ride.roll(angleDelta(a, drag.angle), e.timeStamp)
    drag.angle = a
    sync()
    refresh()
    needsRender = true
  }

  function end(e, cancelled) {
    if (!drag) return
    const moved = drag.started
    if (moved) ride.release(e.timeStamp, cancelled || reduce.matches)
    drag = null
    if (!moved && !cancelled && active) spinPedals()
    needsRender = true
  }

  function spinPedals() {
    sound.engage()
    touched = true
    cue.hidden = true
    ride.toggle()
    refresh()
    needsRender = true
  }

  function update(dt, now) {
    const moving = ride.active || needsRender
    if (moving) {
      const frame = ride.step(dt, now)
      sync()
      refresh(frame)
      sound.drive(frame)
      needsRender = false
    }
    return moving
  }

  return {
    show,
    project,
    locate,
    grab,
    move,
    end,
    spinPedals,
    update,
    get active() {
      return ride.active || needsRender
    },
    closeup(on) {
      if (cam) {
        cam.setAttribute('aria-pressed', String(on))
        cam.textContent = on ? 'Full bike' : 'Chain view'
      }
      touched = false
    },
  }
}
