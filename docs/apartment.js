import * as T from './lib/three.module.min.js'
import {pi,put,mesh,pbr,ink,box,quad,texture,fade,generator} from './materials.js?v=548ed6a9738c'
import {installEquipment} from './bike.js?v=cf93c2c50f3c'
import {medalAndGoggles,books} from './details.js?v=4d4b571b995e'

function surface(loader,name,color=false,repeats=1){
 const t=loader.load('./assets/'+name+'.webp')
 if(color)t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeats,repeats)
 t.anisotropy=8
 return t
}

// Sample visibility in world coordinates, so the mat, boards and joints all
// share the same contact shadows at the scanned soles, trainer and front tire.
function ground(scene,station,loader,carpet){
 const shadow=loader.load('./assets/ground.webp?v=a8bd8f7defe0')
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
     shader.vertexShader='varying vec2 floorPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\nfloorPos=(modelMatrix*vec4(position,1.0)).xz;')
     shader.fragmentShader='varying vec2 floorPos;uniform sampler2D groundAO;\n'+shader.fragmentShader
       .replace('#include <opaque_fragment>',`
         vec4 vis=texture2D(groundAO,vec2(.5+floorPos.x/4.8,(1.4-floorPos.y)/3.));
         float wallAO=smoothstep(.0,.6,min(floorPos.y+1.51,2.4-abs(floorPos.x)));
         float ambient=0.045+.955*pow(vis.r,1.65);
         vec3 fill=vec3(.30)+vis.a*vec3(.17,.25,.38)+vis.b*vec3(.34,.30,.22)+vis.g*vec3(.19,.15,.10);
         outgoingLight*=ambient*fill*mix(.3,1.,wallAO);
         #include <opaque_fragment>`)
   }
 }
}

function glazing(scene,loader,register){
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
 const sky=loader.load('./assets/astana.webp')
 sky.colorSpace=T.SRGBColorSpace
 sky.wrapS=T.MirroredRepeatWrapping;sky.wrapT=T.ClampToEdgeWrapping
 sky.offset.set(-1.5,-1);sky.repeat.set(4,3)
 const skyline=quad(scene,ink(0xe2e6ff,{map:sky}),.012,-.934,-12,69.6,29.38)
 skyline.name='city';register('snow',skyline)
 // A Fresnel layer and an analytic reflection of the actual luminous ring.
 // Intersect the eye ray with the lamp plane mirrored across the window.
 const glow={value:1}
 const glass=new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{lamp:glow},
   vertexShader:`varying vec3 panel;
      void main(){vec4 world=modelMatrix*vec4(position,1.);panel=world.xyz;
      gl_Position=projectionMatrix*viewMatrix*world;}`,
   fragmentShader:`varying vec3 panel;uniform float lamp;
      void main(){
        vec3 ray=normalize(panel-cameraPosition);
        vec3 center=vec3(-.98,.989,-3.451);
        vec3 normal=normalize(vec3(-.571,.724,-.39));
        float d=dot(ray,normal);
        float t=dot(center-cameraPosition,normal)/max(.001,d);
        float r=abs(length(cameraPosition+ray*t-center)-.146);
        float reflection=(exp(-r*120.)*.63+exp(-r*21.)*.17)*lamp;
        float edge=min(min(panel.y-.218,2.46-panel.y),1.725-abs(panel.x));
        float fog=exp(-max(edge,0.)*8.)*.085+.032+.12*pow(1.+ray.z,3.);
        gl_FragColor=vec4(mix(vec3(.54,.67,.84),vec3(1.,.78,.51),clamp(reflection*6.,0.,1.)),fog+reflection*.32);
      }`
 })
 const pane=quad(scene,glass,0,1.36,-1.608,3.45,2.26);pane.renderOrder=2
 return glow
}

export function buildRoom(scene,register,loader,models,carpet){
 const glow=glazing(scene,loader,register)
 books(scene)
 medalAndGoggles(scene,register)
 const station=installEquipment(scene,register,models)
 ground(scene,station,loader,carpet)
 const random=generator(713),n=1840,geom=new T.BufferGeometry(),points=new Float32Array(n*3),speed=new Float32Array(n)
 for(let i=0;i<n;i++){
   points[i*3]=random()*11-5.5;points[i*3+1]=random()*6-1.5;points[i*3+2]=-1.77-random()*6;speed[i]=random()*.24+.12
 }
 geom.setAttribute('position',new T.BufferAttribute(points,3))
 const flakes=new T.Points(geom,new T.PointsMaterial({size:.02,color:0xdee8ff,transparent:true,opacity:.66,map:fade,depthWrite:false,blending:T.AdditiveBlending}))
 scene.add(flakes)
 return {drive:station.drive,glow,snow(time,dt){
   for(let i=0;i<n;i++){
      points[i*3+1]-=dt*speed[i]
      if(points[i*3+1]<-1.5)points[i*3+1]+=6
      points[i*3]+=dt*(.044+.035*Math.sin(time*1.31+i*.23))
      if(points[i*3]>5.5)points[i*3]-=11
   }
   geom.attributes.position.needsUpdate=true
 }}
}
