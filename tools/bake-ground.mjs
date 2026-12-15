// Offline visibility bake. Each channel stores the fraction of light that reaches
// the floor from a different emitter, using the very same geometry as the site.
import { studio } from '../docs/studio.js'
import { loadEquipment, readModel } from './equipment.mjs'
import { saveLightmap } from './lightmap.mjs'
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads'
import * as THREE from '../docs/lib/three.module.min.js'

const width = 2048
const height = 1280
const n = width * height
const phi = Math.PI * (3 - Math.sqrt(5))
const left = -2.4
const back = -1.6
const unit = width / 4.8

async function geometry() {
  const noop = () => {}
  const scene = new THREE.Scene()
  await loadEquipment(scene)
  const { furniture } = await import('../docs/desk.js')
  const { books } = await import('../docs/details.js')
  scene.add((await studio(readModel)).getObjectByName('Studio'))
  books(scene)
  furniture(scene, noop)
  scene.updateMatrixWorld(true)
  const result = []
  const point = new THREE.Vector3()
  for (const root of scene.children) {
    root.traverse((m) => {
      if (!m.isMesh || m.isInstancedMesh || m.material.transparent || m.material.alphaTest > 0) {
        return
      }
      const bounds = new THREE.Box3().setFromObject(m)
      if (bounds.min.y > 0.53 || m.name === 'Trainer mat' || m.material.name === 'Knotted wool') {
        return
      }
      const role = m.userData.action || 'scene'
      const pos = m.geometry.attributes.position
      const xyz = new Float32Array(pos.count * 3)
      for (let j = 0; j < pos.count; j++) {
        point.fromBufferAttribute(pos, j).applyMatrix4(m.matrixWorld)
        point.y = Math.max(0, point.y - (role === 'bike' ? 0.006 : 0))
        point.toArray(xyz, 3 * j)
      }
      const index = m.geometry.index?.array || Uint32Array.from({ length: pos.count }, (_, j) => j)
      result.push({ xyz, index })
    })
  }
  return result
}

function bake({ models, channel }) {
  const count = [108, 64, 64, 80][channel]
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
      lx = -0.984 + Math.cos(t) * 0.133
      ly = 0.996 + Math.sin(t) * 0.11
      lz = 0.262
    } else if (channel === 2) {
      lx = 1.85 + 0.65 * Math.cos(t) * Math.sqrt(s)
      ly = 2.47
      lz = 0.54 + 0.65 * Math.sin(t) * Math.sqrt(s)
    } else {
      lx = -1.75 + 3.45 * s
      ly = 0.24 + 2.06 * ((k * 0.618034) % 1)
      lz = -1.65
    }
    mask.fill(0)
    for (const { xyz, xy, index } of models) {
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
  console.log('Casting from', models.length, 'room parts')
  saveLightmap(
    'ground',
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
