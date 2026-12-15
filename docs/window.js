import { seededRandom } from './random.js'
import * as T from './lib/three.module.min.js'
import { quad, put } from './materials.js'

// The panoramas are display-referred. Grade them together in sRGB, independent
// of the camera exposure used by the physically lit objects in the room.
const cityShader = `
 varying vec2 coord;
 uniform sampler2D blueHour,midday,afterglow;
 uniform float day,dusk,cloud,rain,snow,clock,aurora;
 float lane(float offset,float cars,float pace){
   vec2 q=vec2(fract(cars+pace*clock)-.5, offset);
   return exp(-dot(q*q,vec2(215.,110000.)));
 }
 void main(){
   vec2 uv=clamp(coord,0.,1.);
   vec3 dark=texture2D(blueHour,coord).rgb;
   vec3 bright=texture2D(midday,coord).rgb;
   float y=1.-uv.y;
   float x=uv.x;
   // Soften just the highlights at night, preserving the tower's lattice.
   vec3 spill=texture2D(blueHour,coord,3.2).rgb;
   dark=dark*vec3(.87,.87,.91)+max(spill-.36,0.)*vec3(.29,.22,.15);
   dark=mix(dark,texture2D(afterglow,coord).rgb,dusk*(1.-cloud*.72));
   float road=y-(.682+x*(.49-.11*x));
   if(abs(road)<.065&&x<.92){
     dark+=lane(road+.016,8.*x,-.185)*vec3(.48,.15,.04);
     dark+=lane(road-.014,11.*x,.23)*vec3(.37,.43,.5);
   }
   float sun=smoothstep(.27,.9,day);
   vec3 rgb=mix(dark,bright,sun);
   float sky=smoothstep(.07,.28,rgb.b-rgb.r)*(1.-smoothstep(.32,.56,y));
   // Cloud cover softens both the horizon and the contrast of a clear sky.
   float grey=dot(rgb,vec3(.23,.65,.12));
   vec3 haze=mix(vec3(.125,.16,.245),vec3(.76,.80,.87),day);
   rgb=mix(rgb,vec3(grey)*vec3(.94,1.,1.06),cloud*(.21+.54*sky));
   rgb=mix(rgb,haze,clamp(cloud*(.058+.48*sky)+.19*snow+.115*rain,0.,.72));
   if(aurora>.5){
     float u=x*14.+.14*clock;
     float base=.26+.06*sin(u)+.032*cos(2.3*u+.1*clock);
     float top=base-y+.016*sin(9.*u);
     float curtain=smoothstep(-.012,.038,top)*exp(-10.*max(top,0.));
     float ripples=.67+.18*sin(25.*u-13.*y)+.10*cos(67.*u+42.*y);
     vec3 ribbon=mix(vec3(.12,1.,.67),vec3(.78,.32,1.),smoothstep(.03,.18,top));
     float horizon=1.-smoothstep(.30,.49,y);
     rgb=mix(rgb,dark*vec3(.45,.62,.73),horizon)+ribbon*ripples*curtain*horizon;
   }
   gl_FragColor=vec4(rgb,1.);
 }`

// A thin reflective layer on the actual glazing, with drops fixed to the
// window in world coordinates. No extra render target or mirrored scene.
const glassShader = `
 varying vec3 panel;
 uniform float lamp,day,rain,clock;
 float hash(vec2 p){
   vec3 t=fract(p.xyx*vec3(.1031,.103,.0973));
   t+=dot(t,t.yzx+33.33);
   return fract((t.x+t.y)*t.z);
 }
 vec2 drops(vec2 uv,float size){
   vec2 p=uv*size;
   vec2 id=floor(p);
   float rng=hash(id);
   vec2 q=fract(p)-.5-.72*(vec2(rng,hash(id+7.))-.5);
   q.y*=.87;
   float r=length(q)/(.046+.09*rng);
   float body=1.-smoothstep(.57,1.,r);
   float edge=1.-smoothstep(.04,.35,abs(r-.76));
   return vec2(body,edge*clamp(-q.y*16.,.0,1.))*smoothstep(.25,.46,rng);
 }
 void main(){
   vec3 ray=normalize(panel-cameraPosition);
   vec3 center=vec3(-.98,.989,-3.451);
   vec3 normal=normalize(vec3(-.571,.724,-.39));
   float t=dot(center-cameraPosition,normal)/max(.001,dot(ray,normal));
   float r=abs(length(cameraPosition+ray*t-center)-.146);
   float reflection=(exp(-r*130.)*.54+exp(-r*21.)*.18)*lamp*(1.-day*.76);
   float edge=min(min(panel.y-.218,2.46-panel.y),1.725-abs(panel.x));
   float fog=exp(-max(edge,0.)*8.)*(.073+rain*.2)+.022+.12*pow(max(0.,1.+ray.z),3.);
   vec3 col=mix(vec3(.54,.67,.84),vec3(1.,.78,.51),clamp(reflection*6.,0.,1.));
   float alpha=fog+reflection*.36;
   if(rain>.01){
     vec2 water=drops(panel.xy,17.)+drops(panel.xy,31.);
     vec2 run=panel.xy+vec2(0.,clock*.071);
     water+=drops(vec2(run.x*1.1,run.y*.47),9.);
     col=mix(col,mix(vec3(.026,.063,.145),vec3(.88,.94,1.),water.y),min(1.,water.x*2.+water.y));
     alpha+=rain*(water.x*.36+water.y*.42);
   }
   gl_FragColor=vec4(col,clamp(alpha,0.,1.));
 }`

function precipitation(scene, uniforms) {
  const rng = seededRandom(714)
  const count = 3200
  const geom = new T.BufferGeometry()
  const data = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) data.set([rng(), rng(), rng()], 3 * i)
  geom.setAttribute('position', new T.BufferAttribute(data, 3))
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
     uniform float fall,drift,clock,rain,snow,heightPx;
     varying float opacity;
     void main(){
       float wet=smoothstep(.01,.17,rain);
       float seed=fract(position.x*53.78);
       float y=fract(position.y-fall*(.74+.47*seed));
       float x=fract(position.x+drift*(.56+seed*.4));
       float wobble=sin(1.6*clock+seed*143.+y*3.);
       vec3 world=vec3(12.*x-6.+.094*wobble*(1.-wet),7.*y-2.,-1.75-position.z*6.4);
       vec4 eye=viewMatrix*vec4(world,1.);
       gl_Position=projectionMatrix*eye;
       float scale=heightPx*projectionMatrix[1][1]/max(.1,-2.*eye.z);
       gl_PointSize=clamp(scale*mix(.015,.075,wet)*(.6+seed*.7),1.25,31.);
       opacity=(.25+.58*seed)*mix(.46,1.,min(1.,(rain+snow)*2.));
     }`,
    fragmentShader: `
     uniform float rain;
     varying float opacity;
     void main(){
       float wet=smoothstep(.01,.17,rain);
       vec2 q=gl_PointCoord*2.-1.;
       q.x+=.16*q.y*wet;
       q.x*=1.+wet*8.;
       float f=1.-smoothstep(.04,1.,dot(q,q));
       gl_FragColor=vec4(mix(vec3(1.),vec3(.72,.85,1.),wet),f*opacity*(1.-wet*.49));
     }`,
  })
  const particles = put(scene, new T.Points(geom, mat))
  particles.frustumCulled = false
  return (dt) => {
    const { rain, snow, fall, wind, drift } = uniforms
    const strength = Math.max(rain.value, snow.value)
    particles.visible = strength > 0.005
    if (!particles.visible) return
    geom.setDrawRange(0, Math.ceil(count * Math.sqrt(strength)))
    // Integrate speed so changing wind or snowfall never teleports particles.
    fall.value += (dt * (0.52 + 4.4 * rain.value)) / 7
    drift.value += (dt * (0.061 + Math.min(14, wind.value) * 0.125)) / 12
  }
}

// Skip unused panoramas on a normal visit. On a preview change, resolve the
// new photo before beginning the transition, including in reduced motion.
export function panoramas(loader, invalidate = () => {}, variants = new T.TextureLoader()) {
  const blueHour = { value: loader.load('./assets/astana.webp?v=2e962b54f597') }
  blueHour.value.wrapS = T.MirroredRepeatWrapping
  const midday = { value: blueHour.value }
  const afterglow = { value: blueHour.value }
  const cache = new Map()

  function load(slot, url) {
    if (cache.has(slot)) return cache.get(slot)
    const request = variants
      .loadAsync(url)
      .then((texture) => {
        texture.wrapS = T.MirroredRepeatWrapping
        slot.value = texture
        invalidate()
      })
      .catch(() => cache.delete(slot)) // Retry on the next selection or weather tick.
    cache.set(slot, request)
    return request
  }

  async function prepare({ daylight, twilight }) {
    const needed = []
    if (daylight > 0.27) needed.push(load(midday, './assets/astana-day.webp?v=4fa670c3b265'))
    if (twilight > 0) needed.push(load(afterglow, './assets/astana-dusk.webp?v=4c96f3611c4b'))
    if (!needed.length) return
    // A slow extra image must not hold the loading screen or dimmer hostage.
    // The base panorama remains valid until the image arrives.
    let timer
    const fallback = new Promise((resolve) => {
      timer = setTimeout(resolve, 1800)
    })
    await Promise.race([Promise.all(needed), fallback])
    clearTimeout(timer)
  }

  return { uniforms: { blueHour, midday, afterglow }, prepare }
}

export function cityWindow(scene, register, state, photos) {
  const uniforms = { ...state, ...photos, fall: { value: 0 }, drift: { value: 0 } }
  const skyline = quad(
    scene,
    new T.ShaderMaterial({
      uniforms,
      toneMapped: false,
      vertexShader: `varying vec2 coord;
     void main(){
       coord=(uv-.5)*vec2(4.,3.)+.5;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
      fragmentShader: cityShader,
    }),
    0.012,
    -0.934,
    -12,
    69.6,
    29.38,
  )
  skyline.castShadow = false
  skyline.name = 'city'
  register('snow', skyline)
  const glass = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `varying vec3 panel;
     void main(){
       vec4 world=modelMatrix*vec4(position,1.);
       panel=world.xyz;
       gl_Position=projectionMatrix*viewMatrix*world;
     }`,
    fragmentShader: glassShader,
  })
  const pane = quad(scene, glass, 0, 1.36, -1.608, 3.45, 2.26)
  pane.castShadow = false
  pane.renderOrder = 2
  return precipitation(scene, uniforms)
}
