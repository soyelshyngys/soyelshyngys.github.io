// Coordinates in the fitted bike frame. Positive travel is a clockwise turn
// seen from the drive side. One crank revolution advances exactly 48 links.
export const tau = Math.PI * 2

export const pitch = 0.0127

export const arm = 0.1725

export const wrap = (v, range) => v - range * Math.floor(v / range)

function gear(x, y, z, teeth, sign = 1) {
  return { x, y, z, teeth, sign, r: (pitch * teeth) / tau }
}

function route(y) {
  const gears = [
    gear(-0.0885, 0.2852, 0.0526, 48),
    gear(-0.4921, y, 0.0386, 11),
    gear(-0.463, 0.2747, 0.0386, 11, -1),
    gear(-0.4902, 0.34288, 0.0386, 17),
  ]
  // External tangents for sprockets with the same rotation, internal for
  // the two jockey wheels and the rear cog. Store both lines and arcs.
  gears.forEach((g, i) => {
    const b = gears[(i + 1) % gears.length]
    const dx = b.x - g.x
    const dy = b.y - g.y
    const phi = Math.atan2(dy, dx) + Math.asin((b.sign * b.r - g.sign * g.r) / Math.hypot(dx, dy))
    g.out = phi + (g.sign * Math.PI) / 2
    b.enter = phi + (b.sign * Math.PI) / 2
  })
  let length = 0
  const parts = []
  gears.forEach((g, i) => {
    const b = gears[(i + 1) % gears.length]
    const start = length
    g.start = start
    length += wrap((g.enter - g.out) * g.sign, tau) * g.r
    parts.push({ arc: g, start, end: length })
    const x = g.x + g.r * Math.cos(g.out)
    const y = g.y + g.r * Math.sin(g.out)
    const vx = b.x + b.r * Math.cos(b.enter) - x
    const vy = b.y + b.r * Math.sin(b.enter) - y
    const vz = b.z - g.z
    const from = length
    length += Math.hypot(vx, vy, vz)
    parts.push({ start: from, end: length, x, y, z: g.z, vx, vy, vz })
  })
  return { gears, parts, length }
}

function loop() {
  // Position the sprung lower pulley so an even number of inner/outer plates
  // closes the loop with no seam or accumulated phase error.
  const count = 2 * Math.round(route(0.1887).length / (pitch * 2))
  let low = 0.165
  let high = 0.214
  for (let i = 0; i < 36; i++) {
    const mid = (low + high) / 2
    if (route(mid).length > count * pitch) low = mid
    else high = mid
  }
  const { gears, parts, length } = route((low + high) / 2)

  function sample(distance, out) {
    const s = wrap(distance, length)
    for (const p of parts) {
      if (s > p.end) continue
      const d = s - p.start
      if (p.arc) {
        const g = p.arc
        const a = g.enter - (g.sign * d) / g.r
        return out.set(g.x + g.r * Math.cos(a), g.y + g.r * Math.sin(a), g.z)
      }
      const t = d / (p.end - p.start)
      return out.set(p.x + p.vx * t, p.y + p.vy * t, p.z + p.vz * t)
    }
  }

  return { gears, length, count, sample }
}

export const path = loop()

export const [front, lower, upper, rear] = path.gears

export const ratio = front.teeth / rear.teeth

export const angleDelta = (before, after) =>
  Math.atan2(Math.sin(after - before), Math.cos(after - before))

export function createRide() {
  let angle = 0.68
  let speed = 0
  let fly = 0
  let omega = 0
  let turns = 0
  let lastMove = 0
  let hold = false
  let powered = false

  function rotate(delta) {
    angle += delta
    turns += Math.abs(delta) / tau
  }

  return {
    get angle() {
      return angle
    },
    get turns() {
      return turns
    },
    get rpm() {
      return Math.round((Math.abs(speed) * 60) / tau)
    },
    get flywheel() {
      return fly
    },
    get spinning() {
      return powered
    },
    get holding() {
      return hold
    },
    get active() {
      return hold || powered || omega > 0 || speed !== 0
    },
    grab(now) {
      powered = false
      hold = true
      lastMove = now
      speed = 0
    },
    roll(delta, now) {
      if (!hold || !Number.isFinite(delta)) return
      const dt = Math.max(6, now - lastMove) * 0.001
      lastMove = now
      rotate(delta)
      const v = Math.max(-16, Math.min(16, delta / dt))
      speed += (v - speed) * (1 - Math.exp(-dt * 27))
    },
    release(now, reduce = false) {
      if (!hold) return
      if (reduce || now - lastMove > 110) speed = 0
      hold = false
    },
    toggle() {
      powered = !powered
      hold = false
      if (!powered) speed = 0
    },
    stop() {
      powered = hold = false
      omega = speed = 0
    },
    step(dt, now) {
      if (hold) {
        if (now - lastMove > 85) speed *= Math.exp(-dt * 27)
      } else {
        if (powered) speed += (tau * 1.22 - speed) * (1 - Math.exp(-dt * 4.8))
        else {
          speed = Math.sign(speed) * Math.max(0, Math.abs(speed) * Math.exp(-dt * 2.65) - dt * 0.69)
        }
        rotate(speed * dt)
      }
      // A one-way clutch lets the flywheel overrun the crank or freewheel backwards.
      omega = Math.max(0, speed * ratio, omega * Math.exp(-dt * 1.06) - dt * 1.2)
      fly += omega * dt
      return { speed, omega, ratchet: Math.max(0, omega - speed * ratio) }
    },
  }
}
