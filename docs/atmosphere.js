import * as T from './lib/three.module.min.js'

// A preview never changes the clock, cached weather or the visitor's lamp setting.
export const previews={
 day:{daylight:1,twilight:0},
 dusk:{daylight:.27,twilight:1},
 night:{daylight:0,twilight:0},
 rain:{daylight:.06,twilight:0,weather:{rain:.86,cloud:1,wind:5}},
 snow:{daylight:0,twilight:0,weather:{snow:.92,cloud:.58,wind:2.6}}
}
export function lightValues({daylight,twilight,weather}){
 const {rain=0,snow=0,wind=0,cloud=0}=weather||{}
 return {day:daylight,dusk:twilight,cloud,rain,snow,wind}
}

// One set of uniforms drives the panorama, glass, particles and reflected light.
// Smooth changes in weather separately from the faster camera and lamp controls.
export function atmosphere(initial){
 let goal=lightValues(initial)
 const fields=Object.keys(goal)
 const uniforms=Object.fromEntries(fields.map(key=>[key,{value:goal[key]}]))
 uniforms.clock={value:0}
 uniforms.aurora={value:0}
 uniforms.solar={value:sunDirection(initial)}
 uniforms.lamp={value:1}
 uniforms.heightPx={value:1}
 return {uniforms,
   set(snapshot){goal=lightValues(snapshot);uniforms.solar.value=sunDirection(snapshot)},
   update(dt,instant){
     let moving=false
     const k=instant?1:1-Math.exp(-dt*3.25)
     for(const key of fields){
       const current=uniforms[key],delta=goal[key]-current.value
       if(instant||Math.abs(delta)<.001)current.value=goal[key]
       else{current.value+=delta*k;moving=true}
     }
     return moving
   }
 }
}

// Approximate the light entering the studio as the sun crosses the window.
// Step the direction at 10-minute intervals, keeping the shadow maps cached
// across camera motion and sky interpolation.
export function sunDirection(snapshot){
 const [hour,minute]=(snapshot.time||'12:00').split(':').map(Number)
 const azimuth=(hour+Math.floor(minute/10)/6-12.5)*Math.PI/12
 const x=snapshot.time ? .88+1.48*Math.sin(azimuth)*snapshot.daylight : .88
 const y=Number.isFinite(snapshot.elevation)?1.15+Math.min(2.7,Math.max(0,Math.round(snapshot.elevation/2)*.092)):2.1
 return [x,y]
}
export function lights(scene,renderer,small){
 const add=(light,...pos)=>{
   light.position.set(...pos)
   scene.add(light)
   return light
 }
 const fill=add(new T.HemisphereLight(0xadcfff,0x895943),0,1,0)
 const key=add(new T.DirectionalLight(0xffdaad),-1.73,2.585,1.242)
 scene.add(key.target);key.target.position.set(0,.53,-.13)
 key.castShadow=true
 Object.assign(key.shadow.camera,{left:-2.6,right:2.6,top:2.5,bottom:-2.5,near:.15,far:9})
 key.shadow.mapSize.setScalar(small?1024:2048);key.shadow.normalBias=.002;key.shadow.bias=-.00017;key.shadow.radius=4
 const sun=add(new T.DirectionalLight(),.88,2.1,-3.9)
 // A second static shadow map lets the actual frame, curtains, monitor and
 // trainer shape the daylight. Only the intensity changes from moment to moment.
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-2.56,right:2.56,top:2.82,bottom:-1.5,near:.1,far:9})
 sun.shadow.mapSize.setScalar(small?1024:2048)
 sun.shadow.normalBias=.0028;sun.shadow.bias=-.00026;sun.shadow.radius=5
 const monitor=add(new T.PointLight(0x70afff,.44,1.85,1.52),-.404,1.04,.279)
 const medal=add(new T.PointLight(0xffb676,.87,3.7,1.63),1.916,1.72,.063)
 const rim=add(new T.SpotLight(0xffdebb,3.55,4,.57,.82,1.65),1.92,2.48,.51)
 scene.add(rim.target);rim.target.position.set(1.32,.22,-.44)
 const bounce=add(new T.SpotLight(0xd1dfff,1.9,2.35,.56,.79,1.7),.645,.642,.36)
 scene.add(bounce.target);bounce.target.position.set(.924,.29,-.63)
 const color=hex=>new T.Color(hex)
 const moon=color(0x779eff),sky=color(0xfff2d8),amber=color(0xff9752),grey=color(0xc2d8f1)
 const cold=color(0x86aff7),blue=color(0xc0e0ff),rose=color(0xfbc0a0)
 return ({day,dusk,cloud,lamp,solar})=>{
   if(solar&&(sun.position.x!==solar.value[0]||sun.position.y!==solar.value[1])){
     sun.position.set(...solar.value,-3.9)
     renderer.shadowMap.needsUpdate=true
   }
   const d=day.value,c=cloud.value,l=lamp.value,t=dusk.value*(1-.7*c)
   const sunlit=d*(1-.64*c)
   sun.color.copy(moon).lerp(sky,d).lerp(amber,t).lerp(grey,c*d)
   sun.intensity=1.08+2.8*sunlit+.89*t
   fill.color.copy(cold).lerp(blue,d).lerp(rose,t*.65)
   fill.intensity=.24+.78*d+.26*t
   key.intensity=.14+l*.57+.38*d
   key.color.setHex(0xffce98).lerp(sky,d)
   monitor.intensity=.55-.35*d
   medal.intensity=.73-.43*d
   rim.intensity=3.26-1.77*d
   bounce.intensity=1.58-.54*d
   scene.environmentIntensity=.29+.17*l+.32*d+.09*t
   renderer.toneMappingExposure=1.045-.12*sunlit
 }
}
