import * as T from './lib/three.module.min.js'
import { walnut } from './walnut.js'
import { box } from './materials.js'

export function buildDesktop(parent, loader, sky) {
  const finish = walnut(loader)
  const top = box(parent, finish, -0.55, -0.029, 0.378, 1.514, 0.058, 0.801, 0.012)
  const { uv, position } = top.geometry.attributes
  // Unfold the grain down the rim instead of squeezing a full slab onto each edge.
  for (let i = 0; i < uv.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const z = position.getZ(i)
    const edgeDepth = 0.029 - y
    const endGrain = 0.757 - Math.abs(x) < 0.4005 - Math.abs(z)
    uv.setXY(
      i,
      0.5 + (x + (endGrain ? Math.sign(x) * edgeDepth : 0)) / 1.514,
      0.5 - (z + (endGrain ? 0 : Math.sign(z) * edgeDepth)) / 0.801,
    )
  }
  if (!loader) return
  // RGB and A encode independent visibility from the room, ring, display, and window.
  const visibility = loader.load('./assets/desk-light.webp?v=e464252aa8ac')
  visibility.anisotropy = 8
  const addShadow = (chunk, light, occlusion) => {
    const call = chunk.split('\n').find((line) => line.includes('get' + light + 'LightInfo('))
    if (!call) return chunk
    return chunk.replace(call, call + '\n\t\tdirectLight.color *= ' + occlusion + ';')
  }
  finish.customProgramCacheKey = () => 'walnut-reflections-v2'
  finish.onBeforeCompile = (shader) => {
    shader.uniforms.lampPower = sky?.lamp || { value: 1 }
    shader.uniforms.daylight = sky?.day || { value: 0 }
    shader.uniforms.deskOcclusion = { value: visibility }
    shader.vertexShader =
      'varying vec3 deskCoords;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n deskCoords=vec3(0.5+position.x/1.514,0.5-position.z/0.801,smoothstep(0.017,0.029,position.y));',
      )
    let lighting = addShadow(
      T.ShaderChunk.lights_fragment_begin,
      'Point',
      'mix(0.055,1.0, mix(deskLight.g,deskLight.b,step(pointLight.color.r,pointLight.color.b)))',
    )
    lighting = addShadow(
      lighting,
      'Directional',
      'mix(0.10,1.0,mix(deskLight.r,deskLight.a,step(0.0,-inverseTransformDirection(directionalLight.direction,viewMatrix).z)))',
    )
    shader.fragmentShader =
      'uniform sampler2D deskOcclusion; uniform float lampPower,daylight; varying vec3 deskCoords;\n' +
      shader.fragmentShader
        .replace(
          '#include <lights_fragment_begin>',
          'vec4 deskLight=mix(vec4(1.0),texture2D(deskOcclusion,deskCoords.xy),deskCoords.z);\n' +
            lighting,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        // Intersect the reflected view with the emitter planes. Broaden both
        // highlights according to the roughness of the walnut below them.
        vec3 p=vec3((deskCoords.x-.5)*1.514-.55,.735,(.5-deskCoords.y)*.801+.378);
        vec3 reflected=normalize((p-cameraPosition)*vec3(1.,-1.,1.));
        vec3 lampAxis=vec3(-.566,.721,.39);
        vec3 delta=vec3(-.98,.989,.209)-p;
        float tilt=dot(lampAxis,reflected);
        float hit=dot(lampAxis,delta)/max(.02,tilt);
        float radius=abs(length(hit*reflected-delta)-.144);
        float sharp=1.-clamp(roughnessFactor,.05,.96);
        float brassHalo=exp(-radius*radius/(.004+.025*roughnessFactor))*smoothstep(.0,.3,tilt)*step(.0,hit);
        float monitorZ=.129-(p.x+.447)*.11;
        float distanceToScreen=(monitorZ-p.z)/min(-.01,reflected.z+.11*reflected.x);
        vec2 panelHit=p.xy+distanceToScreen*reflected.xy-vec2(-.447,1.096);
        vec2 blur=smoothstep(vec2(.24,.03),vec2(.56,.39),abs(panelHit));
        float screen=(1.-blur.x)*(1.-blur.y)*step(0.,distanceToScreen);
        vec3 accents=vec3(1.,.47,.16)*brassHalo*lampPower*deskLight.g*.205;
        accents+=vec3(.32,.43,1.)*screen*deskLight.b*.078;
        outgoingLight+=accents*sharp*deskCoords.z*(1.-.45*daylight);
        outgoingLight *= 0.085+0.915*pow(deskLight.r,1.26);
        #include <opaque_fragment>`,
        )
  }
}
