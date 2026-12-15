import { seededRandom } from './random.js'
import * as T from './lib/three.module.min.js'

// A single draw call for dust. The light column is defined in room space
// so motes catch the sun near the glass and the lamp over the desk.
export function daylight(scene, sky, small) {
  const random = seededRandom(203)
  const count = small ? 175 : 350
  const data = new Float32Array(count * 3)
  for (let i = 0; i < data.length; i += 3) {
    data[i] = random() * 3.35 - 1.6
    data[i + 1] = random() * 2.19 + 0.18
    data[i + 2] = random() * 1.94 - 1.22
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(data, 3))
  const material = new T.ShaderMaterial({
    uniforms: sky,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
    uniform float clock,day,lamp,cloud,dusk,heightPx;
    varying vec3 tint;
    void main(){
      float seed=position.y*21.+position.x*17.;
      vec3 p=position;
      p.x+=.047*sin(seed+.46*clock);
      p.y+=.05*sin(seed+.31*clock);
      p.z+=.037*cos(seed+.41*clock);
      float column=1.-smoothstep(.32,1.36,abs(p.x+.28*p.z-.34));
      float sun=column*(day+.45*dusk)*(1.-.82*cloud);
      float bulb=lamp*(1.-smoothstep(.12,.77,distance(p,vec3(-1.,1.04,.22))));
      vec4 eye=modelViewMatrix*vec4(p,1.);
      float visible=smoothstep(.42,1.7,-eye.z);
      tint=vec3(1.,.80,.5)*(.27*sun+.36*bulb)*(.55+.45*sin(seed+clock*.7))*visible;
      gl_Position=projectionMatrix*eye;
      gl_PointSize=clamp(heightPx*.005/max(.6,-eye.z),1.7,5.);
    }`,
    fragmentShader: `
    varying vec3 tint;
    void main(){
      float d=length(gl_PointCoord-.5);
      gl_FragColor=vec4(tint,1.-smoothstep(.03,.48,d));
    }`,
  })
  const points = new T.Points(geo, material)
  points.name = 'Studio dust'
  scene.add(points)
  return points
}
