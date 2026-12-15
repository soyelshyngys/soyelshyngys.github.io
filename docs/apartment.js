import * as T from './lib/three.module.min.js'
import { keepsakes } from './keepsake.js'
import { cityWindow } from './window.js'
import { pbr, box } from './materials.js'
import { installEquipment } from './bike.js'
import { medalAndGoggles, books } from './details.js'

function surface(loader, name, color = false, repeats = 1) {
  const t = loader.load('./assets/' + name + '.webp')
  if (color) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(repeats, repeats)
  t.anisotropy = 8
  return t
}

// Sample visibility in world coordinates, so the mat, boards and joints all
// share the same contact shadows at the scanned soles, trainer and front tire.
function ground(scene, station, loader, carpet, sky) {
  const shadow = loader.load('./assets/ground.webp?v=77de7f841e71')
  shadow.anisotropy = 8
  const oak = surface(loader, 'oak', true, 2.7)
  const oakNormal = surface(loader, 'oak-normal', false, 2.7)
  const arm = surface(loader, 'oak-arm', false, 2.7)
  const floor = pbr(0xc7a890, 1.13, 0, {
    map: oak,
    normalMap: oakNormal,
    normalScale: new T.Vector2(0.65, 0.65),
    roughnessMap: arm,
  })
  const base = box(scene, floor, 0, -0.045, 0.2, 6.2, 0.09, 6)
  base.userData.architecture = true
  base.name = 'Oak floor'
  for (const mat of [floor, station.getObjectByName('Trainer mat').material, carpet].filter(
    Boolean,
  )) {
    mat.customProgramCacheKey = () => 'studio-irradiance'
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.groundAO = { value: shadow }
      shader.uniforms.sunlight = sky.day
      shader.uniforms.clouds = sky.cloud
      shader.uniforms.sunset = sky.dusk
      shader.vertexShader =
        'varying vec2 floorPos;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nfloorPos=(modelMatrix*vec4(position,1.0)).xz;',
        )
      shader.fragmentShader =
        'varying vec2 floorPos;uniform sampler2D groundAO; uniform float sunlight, clouds, sunset;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
         vec4 vis=texture2D(groundAO,vec2(.5+floorPos.x/4.8,(1.4-floorPos.y)/3.));
         float wallAO=smoothstep(.0,.6,min(floorPos.y+1.51,2.4-abs(floorPos.x)));
         float ambient=0.045+.955*pow(vis.r,1.65);
         vec3 fill=vec3(.30)+vis.a*vec3(.17,.25,.38)+vis.b*vec3(.34,.30,.22)+vis.g*vec3(.19,.15,.10);
         // The satin boards catch a broad reflection of the window.
         vec2 ray=(floorPos-cameraPosition.xz)/max(.12,cameraPosition.y);
         float atWindow=-(1.55+floorPos.y)/min(-.01,ray.y);
         float paneX=floorPos.x+atWindow*ray.x;
         float pane=(1.-smoothstep(1.,1.51,abs(paneX)))*smoothstep(-.1,.62,atWindow)
                   *(1.-smoothstep(1.86,2.85,atWindow));
         vec3 tint=mix(vec3(.23,.43,.98),vec3(.71,.85,1.),sunlight);
         tint=mix(tint,vec3(1.,.47,.18),sunset*(1.-clouds));
         outgoingLight+=tint*(.026+.063*sunlight)*pane*vis.a*(1.-roughnessFactor);
         outgoingLight*=ambient*fill*mix(.3,1.,wallAO);
         #include <opaque_fragment>`,
        )
    }
  }
}

function glazing(scene, loader) {
  const frame = pbr(0x29282a, 0.33, 0.53)
  const seal = pbr(0x101319, 0.74, 0)
  const bead = pbr(0x988477, 0.26, 0.77)
  const wall = pbr(0x745f50, 0.89, 0.01, {
    map: surface(loader, 'plaster', true, 1.55),
    normalMap: surface(loader, 'plaster-normal', false, 1.55),
    normalScale: new T.Vector2(0.37, 0.37),
  })
  const oak = pbr(0x684236, 0.47, 0.025, { map: surface(loader, 'oak', true, 1.3) })
  for (const x of [-2.81, 2.84]) {
    box(scene, wall, x, 1.414, 0.17, 0.91, 2.84, 3.51).userData.architecture = true
    const edge = x < 0 ? -2.34 : 2.37
    box(scene, oak, edge, 0.061, 0.17, 0.045, 0.122, 3.51, 0.004)
    box(scene, bead, edge, 0.117, 0.17, 0.047, 0.003, 3.51)
  }
  box(scene, wall, 0, 2.815, -0.1, 6, 0.2, 6).userData.architecture = true
  box(scene, frame, 0, 0.098, -1.62, 4.56, 0.196, 0.232)
  box(scene, oak, 0, 0.202, -1.58, 4.51, 0.034, 0.33, 0.006)
  box(scene, seal, 0, 0.173, -1.462, 4.51, 0.026, 0.041, 0.003)
  box(scene, frame, 0, 2.59, -1.62, 4.5, 0.25, 0.16)
  box(scene, wall, 2.38, 1.35, -1.611, 1.34, 2.71, 0.191)
  box(scene, oak, 2.34, 0.056, -1.487, 1.26, 0.105, 0.034, 0.005)
  box(scene, bead, 2.35, 0.113, -1.486, 1.245, 0.003, 0.036)
  box(scene, wall, -2.342, 1.35, -1.62, 1.207, 2.71, 0.191)
  for (const x of [-1.737, -0.93, 0.057, 1.318, 1.72]) {
    box(scene, seal, x, 1.348, -1.593, 0.069, 2.29, 0.038, 0.003)
    box(scene, frame, x, 1.348, -1.558, 0.052, 2.29, 0.106, 0.004)
    box(scene, bead, x - 0.021, 1.348, -1.504, 0.0018, 2.28, 0.002)
    box(scene, seal, x + 0.017, 1.348, -1.504, 0.003, 2.28, 0.002)
    box(scene, frame, x, 0.245, -1.554, 0.062, 0.068, 0.12, 0.003)
  }
  for (const y of [0.233, 2.456]) {
    box(scene, frame, 0, y, -1.565, 3.45, 0.042, 0.107, 0.003)
    box(scene, seal, 0, y, -1.507, 3.46, 0.008, 0.01)
  }
}

export function buildRoom(scene, register, loader, models, carpet, sky, photos) {
  glazing(scene, loader)
  const precipitation = cityWindow(scene, register, sky, photos)
  books(scene)
  medalAndGoggles(scene, register)
  keepsakes(scene, register)
  const station = installEquipment(scene, register, models)
  ground(scene, station, loader, carpet, sky)
  return { drive: station.drive, precipitation }
}
