// Offline visibility bake. Each channel stores the fraction of light that reaches
// the desktop from a different emitter, using the very same geometry as the site.
import { studio } from '../docs/studio.js'
import { readModel } from './equipment.mjs'
import { saveLightmap } from './lightmap.mjs'
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads'
import * as THREE from '../docs/lib/three.module.min.js'

const width = 1536
const height = 814
const n = width * height
const phi = Math.PI * (3 - Math.sqrt(5))
const left = -1.307
const back = -0.0225
const unit = width / 1.514

async function geometry() {
  // No canvas implementation is needed to extract the shapes and their transforms.
  const noop = () => {}
  const gradient = { addColorStop: noop }
  const stub = new Proxy(
    {
      createLinearGradient: () => gradient,
      createRadialGradient: () => gradient,
      createImageData: () => ({ data: [] }),
      measureText: () => ({ width: 60 }),
    },
    { get: (s, k) => s[k] ?? noop },
  )
  globalThis.document = { createElement: () => ({ getContext: () => stub }) }
  const { furniture } = await import('../docs/desk.js')
  const { watchModel } = await import('../docs/watch.js')
  const scene = new THREE.Scene()
  const groups = []
  const housing = (await studio(readModel)).getObjectByName('Orbit')
  furniture(
    scene,
    (action, ...meshes) =>
      meshes.forEach((mesh, j) =>
        groups.push([action === 'work' && j === 0 ? 'screen' : action, mesh]),
      ),
    undefined,
    housing,
    undefined,
    await watchModel(readModel),
  )
  scene.updateMatrixWorld(true)
  const result = []
  const point = new THREE.Vector3()
  for (const [role, root] of groups) {
    root.traverse((m) => {
      if (
        m.userData.disk ||
        !m.isMesh ||
        m.isInstancedMesh ||
        m.material.transparent ||
        m.material.alphaTest > 0
      ) {
        return
      }
      const pos = m.geometry.attributes.position
      const xyz = new Float32Array(pos.count * 3)
      for (let j = 0; j < pos.count; j++) {
        point.fromBufferAttribute(pos, j).applyMatrix4(m.matrixWorld)
        point.y -= 0.735
        point.toArray(xyz, 3 * j)
      }
      const index = m.geometry.index?.array || Uint32Array.from({ length: pos.count }, (_, j) => j)
      result.push({ role, xyz, index })
    })
  }
  return result
}

function bake({ models, channel }) {
  const count = [192, 96, 96, 128][channel]
  const dark = new Uint16Array(n)
  const mask = new Uint8Array(n)
  for (const model of models) model.xy = new Float32Array((model.xyz.length / 3) * 2)

  function face(ax, ay, bx, by, cx, cy) {
    if (ay > by) {
      const x = ax
      const y = ay
      ax = bx
      ay = by
      bx = x
      by = y
    }
    if (by > cy) {
      const x = bx
      const y = by
      bx = cx
      by = cy
      cx = x
      cy = y
    }
    if (ay > by) {
      const x = ax
      const y = ay
      ax = bx
      ay = by
      bx = x
      by = y
    }
    if (
      ay >= height ||
      cy <= 0 ||
      cy === ay ||
      Math.max(ax, bx, cx) < 0 ||
      Math.min(ax, bx, cx) >= width
    ) {
      return
    }
    const ab = (bx - ax) / (by - ay)
    const ac = (cx - ax) / (cy - ay)
    const bc = (cx - bx) / (cy - by)
    const first = Math.max(0, Math.ceil(ay))
    const last = Math.min(height, Math.ceil(cy))
    for (let py = first; py < last; py++) {
      const u = ax + ac * (py - ay)
      const v = py < by ? ax + ab * (py - ay) : bx + bc * (py - by)
      const l = Math.max(0, Math.ceil(Math.min(u, v)))
      const r = Math.min(width, Math.ceil(Math.max(u, v)))
      if (r > l) mask.fill(1, width * py + l, width * py + r)
    }
  }

  for (let k = 0; k < count; k++) {
    const s = (k + 0.5) / count
    const t = phi * k
    let lx
    let ly
    let lz
    if (channel === 0) {
      const slope = Math.sqrt(s / (1 - s))
      lx = Math.cos(t) * slope
      ly = 0
      lz = Math.sin(t) * slope
    } else if (channel === 1) {
      const p = new THREE.Vector3(0.144 * Math.cos(t), 0.144 * Math.sin(t), 0)
      p.applyEuler(new THREE.Euler(-1.17, 0, 0.666, 'ZXY'))
      lx = -0.98 + p.x
      ly = 0.254 + p.y
      lz = 0.209 + p.z
    } else if (channel === 2) {
      lx = -0.447 + (s - 0.5) * 0.824
      ly = 0.148 + ((k * 0.618034) % 1) * 0.434
      lz = 0.13 - 0.11 * (lx + 0.447)
    } else {
      lx = -1.7 + 3.4 * s
      ly = 0.16 + 1.58 * ((k * 0.618034) % 1)
      lz = -1.6
    }
    mask.fill(0)
    for (const { xyz, xy, index, role } of models) {
      if (channel === 2 && role === 'screen') continue
      for (let j = 0, i = 0; j < xyz.length; j += 3, i += 2) {
        const x = xyz[j]
        const y = Math.max(0, xyz[j + 1])
        const z = xyz[j + 2]
        const q = channel === 0 ? y : y / Math.max(0.0001, ly - y)
        xy[i] = unit * (x - left + (channel === 0 ? -lx : x - lx) * q) - 0.5
        xy[i + 1] = unit * (z - back + (channel === 0 ? -lz : z - lz) * q) - 0.5
      }
      for (let j = 0; j < index.length; j += 3) {
        const a = index[j]
        const b = index[j + 1]
        const c = index[j + 2]
        if (channel !== 0 && Math.min(xyz[3 * a + 1], xyz[3 * b + 1], xyz[3 * c + 1]) >= ly) {
          continue
        }
        if (
          channel === 1 &&
          role === 'lamp' &&
          Math.max(xyz[3 * a + 1], xyz[3 * b + 1], xyz[3 * c + 1]) > 0.145
        ) {
          continue
        }
        face(xy[a * 2], xy[a * 2 + 1], xy[b * 2], xy[b * 2 + 1], xy[c * 2], xy[c * 2 + 1])
      }
    }
    for (let i = 0; i < n; i++) dark[i] += mask[i]
  }
  // Narrow separable filter to maintain detail at contact and soften distant penumbrae.
  const out = new Uint8Array(n)
  const tmp = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    tmp[i] =
      (dark[i] + dark[i - 1] + dark[i + 1] + dark[i - 2] * 0.5 + dark[i + 2] * 0.5) * 0.25 ||
      dark[i]
  }
  for (let i = 0; i < n; i++) {
    const b =
      (tmp[i] +
        tmp[i - width] +
        tmp[i + width] +
        tmp[i - 2 * width] * 0.5 +
        tmp[i + 2 * width] * 0.5) *
        0.25 || tmp[i]
    out[i] = Math.round(255 * (1 - b / count))
  }
  return out
}

if (isMainThread) {
  const models = await geometry()
  console.log('Casting from', models.length, 'desk parts')
  saveLightmap(
    'desk-light',
    width,
    height,
    await Promise.all(
      [0, 1, 2, 3].map(
        (channel) =>
          new Promise((resolve, reject) => {
            const w = new Worker(new URL(import.meta.url), { workerData: { models, channel } })
            w.on('message', resolve)
            w.on('error', reject)
          }),
      ),
    ),
  )
} else parentPort.postMessage(bake(workerData))
