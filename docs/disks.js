import * as T from './lib/three.module.min.js'
import { projects } from './projects.js'
import { makeDisk, makeDrive } from './disk-models.js'
import { put, ink, quad, texture, cord, pbr, pi } from './materials.js'

const x = -0.78
const z = 0.16
const slot = 0.059
const positions = [
  [-1.077, 0.631, 0.111],
  [-0.954, 0.645, -0.058],
  [-0.83, 0.614, 0.069],
  [-0.707, 0.641, -0.112],
  [-0.58, 0.611, -0.045],
]
const ramp = (q, a, b) => T.MathUtils.smootherstep(q, a, b)
const lerp = T.MathUtils.lerp

// Every reversal samples the same path. In the final stretch, the leading
// edge is parallel to the drive and the disk travels on its Z axis alone.
export function poseDisk(obj, i, t, lift = 0) {
  const [px, pz, yaw] = positions[i]
  const raise = ramp(t, 0, 0.34)
  const align = ramp(t, 0.22, 0.724)
  const feed = ramp(t, 0.743, 0.993)
  const high = raise - align
  const hover = lift * (1 - raise)
  obj.position.set(
    lerp(px, x, align),
    0.00194 + (slot - 0.00194) * align + 0.149 * high + 0.014 * hover,
    lerp(pz, z + 0.158, align) - 0.111 * feed,
  )
  obj.rotation.set(0.54 * high + 0.11 * hover, yaw * (1 - align), -0.128 * high, 'YXZ')
}

export function diskStation(table, register) {
  const { root, led } = makeDrive()
  put(table, root, x, 0, z)
  cord(
    root,
    pbr(0x212127, 0.58),
    [
      [0.066, 0.04, -0.1],
      [0.072, 0.018, -0.136],
      [0.134, 0.008, -0.15],
      [0.197, 0.007, -0.136],
      [0.226, 0.008, -0.091],
    ],
    0.003,
  )
  register('drive', root)
  const shadow = texture(128, 128, (c) => {
    for (let i = 0; i < 18; i++) {
      c.fillStyle = 'rgba(16,8,9,.075)'
      c.fillRect(2 + i, 2 + i, 124 - i * 2, 124 - i * 2)
    }
  })
  const disks = projects.map((p, i) => {
    const item = put(table, makeDisk(p, i))
    register('disk-' + i, item)
    const shade = quad(
      table,
      ink(0xffffff, { map: shadow, transparent: true, depthWrite: false }),
      0,
      0.00022,
      0,
      0.106,
      0.11,
    )
    return { item, shade, lift: 0 }
  })
  let wanted = -1
  let current = -1
  let hover = -1
  let progress = 0
  let delay = 0
  let loaded = -1

  function paint(dt, reduce) {
    for (const [i, d] of disks.entries()) {
      const t = i === current ? progress : 0
      const target = i === hover && wanted < 0 && current < 0 ? 1 : 0
      d.lift = reduce ? 0 : lerp(d.lift, target, 1 - Math.exp(-dt * 21))
      poseDisk(d.item, i, t, d.lift)
      const pos = d.item.position
      const alt = pos.y - 0.00194
      d.shade.position.set(pos.x + alt * 0.15, 0.00022, pos.z + alt * 0.09)
      d.shade.rotation.set(-pi / 2, d.item.rotation.y, 0, 'YXZ')
      d.shade.scale.setScalar(1 + alt * 3.55)
      d.shade.material.opacity = ((1 - ramp(t, 0.57, 0.76)) * 0.66) / (1 + alt * 52)
    }
    led.color.setHex(
      current < 0
        ? 0x679466
        : progress === 1
          ? 0xb9ff8b
          : Math.floor(progress * 16) % 2
            ? 0xffac3b
            : 0xde6330,
    )
  }

  paint(0, true)
  return {
    disks,
    root,
    hover(i) {
      hover = i
    },
    choose(i, wait = 0) {
      if (i === wanted) return
      wanted = i
      delay = wait
      hover = -1
    },
    get busy() {
      return current !== wanted || loaded !== wanted
    },
    get loaded() {
      return loaded
    },
    get progress() {
      return progress
    },
    update(dt, reduce) {
      if (reduce) {
        current = wanted
        progress = current < 0 ? 0 : 1
        delay = 0
      } else if (delay > 0) delay -= dt
      else if (current !== wanted && current !== -1) {
        progress = Math.max(0, progress - dt / 0.86)
        if (!progress) current = -1
      } else if (wanted !== -1) {
        current = wanted
        progress = Math.min(1, progress + dt / 1.53)
      }
      loaded = progress === 1 ? current : -1
      paint(dt, reduce)
    },
  }
}
