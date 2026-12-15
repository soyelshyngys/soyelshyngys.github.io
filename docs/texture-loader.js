import * as T from './lib/three.module.min.js'
import { levels, revision } from './previews.js'

// Load only the mip levels visible from across the room. A closer camera
// promotes the relevant maps in place, keeping material/shader identities.
const file = (url) => url.split('/').pop().split('?')[0]

export function preview(url) {
  const name = file(url)
  return levels.has(name) ? './assets/preview/' + name + '?v=' + revision : url
}

const texturesByView = {
  run: ['ground', 'racer-side'],
  bike: ['ground'],
  watch: ['desk-light', 'walnut'],
  snow: ['astana', 'astana-dusk', 'astana-day'],
  book: ['walnut', 'desk-light'],
  work: ['walnut', 'desk-light'],
  keys: ['walnut', 'walnut-grain', 'desk-light'],
  contact: ['walnut', 'walnut-grain', 'desk-light'],
  phones: ['walnut', 'desk-light'],
}

export function createTextureLoader(manager, dirty) {
  const textures = new Map()
  const requests = new Map()
  const images = new T.ImageLoader()

  function track(url, texture) {
    const name = file(url)
    if (levels.has(name)) {
      if (!textures.has(name)) textures.set(name, { url, maps: [] })
      textures.get(name).maps.push(texture)
    }
    return texture
  }

  class PreviewLoader extends T.TextureLoader {
    load(url, ...args) {
      return track(url, super.load(preview(url), ...args))
    }
  }

  function focus(key) {
    if (navigator.connection?.saveData) return
    for (const prefix of texturesByView[key] || []) {
      const name = prefix + '.webp'
      const entry = textures.get(name)
      if (!entry || requests.has(name)) continue
      requests.set(
        name,
        images
          .loadAsync(entry.url)
          .then((image) => {
            for (const texture of entry.maps) {
              texture.image = image
              texture.needsUpdate = true
            }
            dirty()
          })
          .catch(() => requests.delete(name)),
      )
    }
  }

  return { loader: new PreviewLoader(manager), variants: new PreviewLoader(), track, focus }
}
