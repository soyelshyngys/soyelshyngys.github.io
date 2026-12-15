import * as T from './lib/three.module.min.js'
import {keepsakes} from './keepsake.js?v=1671685219de'
import {cityWindow} from './window.js?v=df37265aeb2a'
import {pbr,box} from './materials.js?v=548ed6a9738c'
import {installEquipment} from './bike.js?v=65844e2315bf'
import {medalAndGoggles,books} from './details.js?v=caa67ea826cc'

function surface(loader,name,color=false,repeats=1){
 const t=loader.load('./assets/'+name+'.webp')
 if(color)t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeats,repeats)
 t.anisotropy=8
 return t
}

// Sample visibility in world coordinates, so the mat, boards and joints all
// share the same contact shadows at the scanned soles, trainer and front tire.
function ground(scene,station,loader,carpet,sky){
 const shadow=loader.load('./assets/ground.webp?v=77de7f841e71')
 shadow.anisotropy=8
 const oak=surface(loader,'oak',true,2.7)
 const oakNormal=surface(loader,'oak-normal',false,2.7)
 const arm=surface(loader,'oak-arm',false,2.7)
 const floor=pbr(0xc7a890,1.13,0,{map:oak,normalMap:oakNormal,normalScale:new T.Vector2(.65,.65),roughnessMap:arm})
 const base=box(scene,floor,0,-.045,.2,6.2,.09,6)
 base.userData.architecture=true;base.name='Oak floor'
 for(const mat of [floor,station.getObjectByName('Trainer mat').material,carpet].filter(Boolean)){
   mat.customProgramCacheKey=()=>'studio-irradiance'
   mat.onBeforeCompile=shader=>{
     shader.uniforms.groundAO={value:shadow}
     shader.uniforms.sunlight=sky.day
     shader.uniforms.clouds=sky.cloud
     shader.uniforms.sunset=sky.dusk
     shader.vertexShader='varying vec2 floorPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\nfloorPos=(modelMatrix*vec4(position,1.0)).xz;')
     shader.fragmentShader='varying vec2 floorPos;uniform sampler2D groundAO; uniform float sunlight, clouds, sunset;\n'+shader.fragmentShader
       .replace('#include <opaque_fragment>',`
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
         #include <opaque_fragment>`)
   }
 }
}

function glazing(scene,loader){
 const frame=pbr(0x29282a,.33,.53),seal=pbr(0x101319,.74,0)
 const bead=pbr(0x988477,.26,.77)
 const wall=pbr(0x745f50,.89,.01,{map:surface(loader,'plaster',true,1.55),normalMap:surface(loader,'plaster-normal',false,1.55),normalScale:new T.Vector2(.37,.37)})
 const oak=pbr(0x684236,.47,.025,{map:surface(loader,'oak',true,1.3)})
 for(const x of [-2.81,2.84]){
   box(scene,wall,x,1.414,.17,.91,2.84,3.51).userData.architecture=true
   const edge=x<0?-2.34:2.37
   box(scene,oak,edge,.061,.17,.045,.122,3.51,.004)
   box(scene,bead,edge,.117,.17,.047,.003,3.51)
 }
 box(scene,wall,0,2.815,-.1,6,.2,6).userData.architecture=true
 box(scene,frame,0,.098,-1.62,4.56,.196,.232)
 box(scene,oak,0,.202,-1.58,4.51,.034,.33,.006)
 box(scene,seal,0,.173,-1.462,4.51,.026,.041,.003)
 box(scene,frame,0,2.59,-1.62,4.5,.25,.16)
 box(scene,wall,2.38,1.35,-1.611,1.34,2.71,.191)
 box(scene,oak,2.34,.056,-1.487,1.26,.105,.034,.005)
 box(scene,bead,2.35,.113,-1.486,1.245,.003,.036)
 box(scene,wall,-2.342,1.35,-1.62,1.207,2.71,.191)
 for(const x of [-1.737,-.93,.057,1.318,1.72]){
   box(scene,seal,x,1.348,-1.593,.069,2.29,.038,.003)
   box(scene,frame,x,1.348,-1.558,.052,2.29,.106,.004)
   box(scene,bead,x-.021,1.348,-1.504,.0018,2.28,.002)
   box(scene,seal,x+.017,1.348,-1.504,.003,2.28,.002)
   box(scene,frame,x,.245,-1.554,.062,.068,.12,.003)
 }
 for(const y of [.233,2.456]){
   box(scene,frame,0,y,-1.565,3.45,.042,.107,.003)
   box(scene,seal,0,y,-1.507,3.46,.008,.01)
 }
}

export function buildRoom(scene,register,loader,models,carpet,sky,photos){
 glazing(scene,loader)
 const precipitation=cityWindow(scene,register,sky,photos)
 books(scene)
 medalAndGoggles(scene,register)
 keepsakes(scene,register)
 const station=installEquipment(scene,register,models)
 ground(scene,station,loader,carpet,sky)
 return {drive:station.drive,precipitation}
}
