import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

export async function loadEquipment(scene) {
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
  globalThis.self = globalThis
  globalThis.createImageBitmap = async () => ({ width: 8, height: 8, close: noop })
  const { equipment, installEquipment } = await import('../docs/bike.js')
  const models = await equipment(readModel)
  return installEquipment(
    scene,
    (key, root) =>
      root.traverse((o) => {
        o.userData.action = key
      }),
    models,
  )
}

export async function readModel(url) {
  const file = readFileSync(new URL('../docs/' + url, import.meta.url))
  const data = file[0] === 31 ? gunzipSync(file) : file
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.length)
}
