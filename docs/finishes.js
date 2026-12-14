import * as T from './lib/three.module.min.js'
import {pi,put,mesh,pbr,cord,box,cylinder} from './materials.js?v=548ed6a9738c'

// Apply the finishes in physical bike coordinates, independently of any
// quantization transforms, while keeping the artist's original frame and wheels.
export function detailBike(model,bike){
 bike.updateWorldMatrix(true,false)
 const inverse=bike.matrixWorld.clone().invert()
 // Two yarns over, two under. Fade the bundles before they become subpixel
 // so the carbon doesn't shimmer when the camera pulls back into the room.
 const twill=`
   float carbonTwill(vec2 p){
     vec2 yarn=vec2(p.x+p.y,p.x-p.y)*227.;
     vec2 span=fwidth(yarn);
     float visible=1.-smoothstep(.32,.97,max(span.x,span.y));
     float warp=step(2.,mod(floor(yarn.x)+floor(yarn.y),4.));
     float arc=sin(3.14159*fract(mix(yarn.x,yarn.y,warp)));
     return visible*((.48+.52*arc)*(.85+.30*warp)-.81);
   }
 `
 const paint=`
   vec2 axis=normalize(vec2(.915,1.));
   vec2 down=paintPoint.xy-vec2(.123,.52);
   vec2 tube=vec2(dot(down,axis),dot(down,vec2(-axis.y,axis.x)));
   float x=paintPoint.x, y=paintPoint.y;
   float facet=pow(max(0.,normalize(vNormal).z),2.);
   float weave=carbonTwill(paintPoint.xy+paintPoint.z*vec2(.3,-.6));
   vec3 pearl=mix(vec3(.65,.758,.806),vec3(.99,.947,.857),facet);
   vec3 carbon=vec3(.024,.033,.048)*(1.+.94*weave);
   float line=tube.x-.25*tube.y;
   vec3 finish=pearl;
   if(y<.424+.105*x||x<-.236&&y<.445)finish=carbon;
   if(x<-.236&&abs(y-.451)<.002)finish=vec3(.96,.106,.03);
   if(x<-.184&&y>.784)finish=carbon;
   if(abs(tube.y)<.044&&line>-.171&&line<.192){
      if(line<-.129)finish=carbon;
      if(abs(line+.121)<.008||abs(line-.158)<.002)finish=vec3(.98,.093,.026);
      if(abs(line+.102)<.0035)finish=vec3(.91,.53,.16);
      if(tube.y<-.018&&line>-.103&&line<.153)finish=carbon;
   }
   if(y<.50&&x>.385)finish=y<.425?carbon:pearl;
   if(abs(y-.435)<.006&&x>.385)finish=vec3(.97,.098,.025);
   diffuseColor.rgb=finish;`
 const rim=`
   vec2 hub=paintPoint.xy-vec2(.49018,.34288);
   float radius=length(hub);
   float theta=atan(hub.y,hub.x);
   float delta=max(.0005,fwidth(radius)*.7);
   float weave=carbonTwill(vec2(.28*theta,radius));
   vec3 carbon=vec3(.029,.036,.043)*(1.+weave);
   float track=smoothstep(.292-delta,.292+delta,radius);
   float edge=1.-smoothstep(.0008-delta,.0008+delta,abs(radius-.292));
   float tick=abs(abs(theta-.41)-.041);
   float marks=(1.-smoothstep(.008,.014,tick))*smoothstep(.271,.274,radius);
   carbon=mix(carbon,vec3(.91,.49,.127),marks);
   diffuseColor.rgb=mix(carbon,vec3(.072,.076,.08),track)+.19*edge;`
 const sidewall=`
   float radius=length(paintPoint.xy-vec2(.49018,.34288));
   float edge=max(.0005,fwidth(radius)*.65);
   if(paintPoint.x>.12){
     float skin=smoothstep(.306-edge,.306+edge,radius)*(1.-smoothstep(.321-edge,.321+edge,radius));
     float bead=1.-smoothstep(.0008-edge,.0008+edge,abs(radius-.308));
     float rib=1.-smoothstep(.0007-edge,.0007+edge,abs(radius-.324));
     vec3 gum=mix(vec3(.17,.074,.029),vec3(.355,.184,.084),smoothstep(.305,.318,radius));
     diffuseColor.rgb=mix(diffuseColor.rgb,gum*(1.-.48*bead),skin)+.023*rib;
     if(radius<.253)diffuseColor.rgb=vec3(.041,.049,.064);
     if(radius>.253&&radius<.261)diffuseColor.rgb=vec3(.28,.29,.31);
   }`
 const tape=`
   float turn=(paintPoint.x+.48*paintPoint.y+.22*abs(paintPoint.z))*65.;
   float delta=fwidth(turn);
   float overlap=1.-smoothstep(.023,.055+delta*.5,abs(fract(turn)-.5));
   diffuseColor.rgb=vec3(.022,.026,.034)*(1.-.57*overlap*(1.-smoothstep(.18,.55,delta)));`
 model.traverse(o=>{
   if(!o.isMesh)return
   o.userData.imported=true
   let m=o.material
   if(m.map)m.map.anisotropy=8
   if(m.name==='Black_Carbon_Fibre_Material'||m.name==='Forks_Material'){
     m=o.material=new T.MeshPhysicalMaterial({name:m.name,color:0xe3e9ea,metalness:.32,roughness:.26,clearcoat:1,clearcoatRoughness:.17,side:m.side})
   }
   if(m.name==='Black_Shiny_Aluminum'){m.color.setHex(0xffffff);m.envMapIntensity=1.7}
   if(m.name==='Material'){m.color.setHex(0xb3a78f);m.metalness=.71}
   const patch={Black_Carbon_Fibre_Material:paint,Forks_Material:paint,Tire_Material:sidewall,Rim_Material:rim,Foam_Material:tape}[m.name]
   if(!patch)return
   m.customProgramCacheKey=()=>'race-'+m.name
   m.onBeforeCompile=s=>{
     s.uniforms.bikeInverse={value:inverse}
     s.vertexShader='uniform mat4 bikeInverse; varying vec3 paintPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\npaintPoint=(bikeInverse * modelMatrix * vec4(position,1.)).xyz;')
     s.fragmentShader='varying vec3 paintPoint;\n'+twill+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+patch)
   }
 })
}

export function hydration(bike){
 const cage=put(bike,new T.Group(),-.046,.461,0)
 cage.rotation.z=-.741
 const graphite=pbr(0x191c21,.3,.38),cap=pbr(0x24252a,.55,0)
 const matte=pbr(0x37444b,.43,.18),accent=pbr(0x19a9b9,.38,.12)
 const profile=[[0,.001],[.028,.001],[.034,.003],[.036,.008],[.036,.012],[.035,.014],[.036,.016],
   [.036,.118],[.035,.123],[.032,.128],[.031,.135],[.031,.143],[.034,.147],[.035,.151],[.035,.169],[.031,.174],[.023,.176],[0,.176]]
 const vessel=mesh(cage,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),56),matte)
 vessel.name='Bidon'
 cylinder(cage,cap,0,.183,0,.028,.017,.034)
 cylinder(cage,accent,0,.175,0,.034,.003)
 cylinder(cage,graphite,0,.195,0,.009,.011)
 cylinder(cage,cap,0,.203,0,.011,.006)
 for(let i=0;i<22;i++){
   const a=i*2*pi/22
   mesh(cage,new T.CylinderGeometry(.0012,.0012,.01,8),graphite,.0315*Math.cos(a),.182,.0315*Math.sin(a))
 }
 for(let i=0;i<3;i++)mesh(cage,new T.TorusGeometry(.036,.0011,6,48),i===0?accent:cap,0,.1+i*.005,0).rotation.x=pi/2
 box(cage,graphite,.046,.063,0,.021,.132,.016,.003)
 box(cage,graphite,.013,-.002,0,.068,.006,.021,.002)
 for(const s of [-1,1]){
   cord(cage,graphite,[[.038,.009,0],[.029,.019,.026*s],[0,.034,.039*s],[-.03,.067,.025*s],[-.039,.094,0]],.0034)
   cord(cage,graphite,[[.04,.118,0],[.027,.108,.028*s],[.008,.09,.038*s],[-.03,.067,.025*s]],.0034)
 }
}
