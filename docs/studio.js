import { seededRandom } from './random.js'
import * as T from './lib/three.module.min.js'
import { GLTFLoader } from './lib/GLTFLoader.js'

export async function binary(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(url + ' unavailable')
  const data = await res.arrayBuffer()
  // Accept a gzip bundle and the same GLB already decoded by an HTTP intermediary.
  if (new Uint8Array(data, 0, 1)[0] !== 31) return data
  return new Response(
    new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer()
}

export async function model(url, read = binary) {
  const gltf = await new GLTFLoader().parseAsync(await read(url), '')
  return gltf.scene
}

export function studio(read) {
  return model('./assets/studio.bin?v=3ae2e9ee20fe', read)
}

// A single small tile supplies warp, weft and slubs at the scale of the folds.
function weave() {
  const n = 256
  const bytes = new Uint8Array(n * n)
  const random = seededRandom(4257)
  const noise = () => random() - 0.5
  const yarn = Array.from({ length: n }, () => noise() * 34)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const warp = Math.cos(x * Math.PI * 0.5) * 22
      const weft = Math.sin(y * Math.PI * 0.5) * 19
      bytes[y * n + x] = 128 + warp + weft + yarn[x] + yarn[y] + noise() * 36
    }
  }
  const tile = new T.DataTexture(bytes, n, n, T.RedFormat)
  tile.generateMipmaps = true
  tile.minFilter = T.LinearMipmapLinearFilter
  tile.magFilter = T.LinearFilter
  tile.wrapS = tile.wrapT = T.RepeatWrapping
  tile.repeat.set(1.5, 6)
  tile.needsUpdate = true
  return tile
}

// The meshes are in room coordinates. Keep the baked vertex light on the
// albedo while the HDR environment and the dimmer drive live highlights.
export function installStudio(scene, asset, loader, sky) {
  if (!asset) return {}
  const interior = asset.getObjectByName('Studio')
  const orbit = asset.getObjectByName('Orbit')
  let carpet
  const woodMap = (url) => {
    const map = loader.load(url)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 8
    return map
  }
  asset.traverse((m) => {
    if (!m.isMesh) return
    m.userData.imported = true
    const mat = m.material
    if (mat.name === 'Knotted wool') {
      carpet = mat
      mat.map = loader.load('./assets/kilim.webp?v=ee2c9c0b5b4c')
      mat.map.anisotropy = 8
      mat.map.colorSpace = T.SRGBColorSpace
      mat.bumpMap = mat.map
      mat.bumpScale = 0.00032
      m.userData.architecture = true
    } else if (mat.name === 'Walnut veneer') {
      mat.map = woodMap('./assets/walnut.webp?v=38071a7ad90a')
      mat.map.colorSpace = T.SRGBColorSpace
      mat.bumpMap = woodMap('./assets/walnut-grain.webp?v=ea9119d22048')
      mat.bumpScale = 0.00022
    } else if (mat.name === 'Petrol linen') {
      if (sky) {
        mat.onBeforeCompile = (shader) => {
          shader.uniforms.breeze = sky.wind
          shader.uniforms.phase = sky.clock
          shader.vertexShader =
            'uniform float breeze,phase;\n' +
            shader.vertexShader.replace(
              '#include <begin_vertex>',
              `
           #include <begin_vertex>
           vec3 hanging=(modelMatrix*vec4(position,1.)).xyz;
           float hem=1.-smoothstep(.15,1.12,hanging.y);
           float swing=sin(phase*.74+hanging.x*4.)+.38*sin(phase*1.31+hanging.x*18.);
           transformed.z+=swing*hem*hem*(.009+.001*min(breeze,10.));
         `,
            )
        }
      }
      mat.bumpMap = weave()
      mat.bumpScale = 0.00065
      mat.envMapIntensity = 0.65
      mat.side = T.DoubleSide
    }
  })
  scene.add(interior)
  return { orbit, carpet }
}
