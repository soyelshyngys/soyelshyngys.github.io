import * as THREE from './lib/three.module.min.js'

// Desktop-only finish. Geometry tools can instantiate it without a DOM or texture loader.
export function walnut(loader) {
  const surface = new THREE.MeshStandardMaterial({
    name: 'Black walnut, satin oil finish',
    color: 0x815036,
    roughness: 0.48,
    metalness: 0,
  })
  if (!loader) return surface
  const load = (file, onLoad) => {
    const map = loader.load('./assets/' + file, onLoad)
    map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping
    map.anisotropy = 8
    return map
  }
  load('walnut.webp', (map) => {
    map.colorSpace = THREE.SRGBColorSpace
    surface.color.setHex(0xffffff)
    surface.map = map
    surface.needsUpdate = true
  })
  load('walnut-grain.webp', (map) => {
    surface.bumpMap = surface.roughnessMap = map
    surface.roughness = 0.75
    surface.bumpScale = 0.00032
    surface.needsUpdate = true
  })
  return surface
}
