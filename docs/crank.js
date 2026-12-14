import * as T from './lib/three.module.min.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'
import {put,mesh,box,pbr,cord} from './materials.js?v=548ed6a9738c'
import {path,front,lower,upper,rear,pitch,tau,arm,createRide} from './transmission.js?v=64a0c36fb55d'

const alloy=pbr(0xd4d8d9,.32,.72),steel=pbr(0x787e87,.32,.62),black=pbr(0x161a20,.34,.42)
const forged=pbr(0x434955,.31,.52),grip=pbr(0x0e0f14,.59,.09)
const coral=pbr(0xff7045,.4,.15)
const group=(p,x=0,y=0,z=0)=>put(p,new T.Group(),x,y,z)
const axle=(p,m,x,y,z,r,d,n=32)=>mesh(p,new T.CylinderGeometry(r,r,d,n),m,x,y,z).rotateX(Math.PI/2)
function torus(p,m,x,y,z,r,width){
 return mesh(p,new T.TorusGeometry(r,width,6,64),m,x,y,z)
}
function screw(p,x,y,z,s=1){
 axle(p,alloy,x,y,z,.005,.002,20)
 axle(p,black,x,y,z+s*.0012,.00295,.001,6)
}
// Merge only within a rigid body. Scene batching must leave all rotation axes intact.
function finish(root,mobile=true){
 const pools=new Map()
 root.updateMatrixWorld(true)
 for(const m of [...root.children]){
   if(!m.isMesh||m.isInstancedMesh)continue
   if(!pools.has(m.material))pools.set(m.material,[])
   const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
   pools.get(m.material).push(geo.applyMatrix4(m.matrix))
   m.removeFromParent()
 }
 for(const [material,items] of pools){
   const m=mesh(root,mergeGeometries(items),material,0,0,0)
   m.userData.imported=true;m.userData.inkShadow=mobile
   m.castShadow=!mobile
 }
}
function extrude(outline,d){
 return new T.ExtrudeGeometry(outline,{depth:d,curveSegments:4,bevelEnabled:false}).translate(0,0,-d/2)
}
// Give a large ring a round edge without subdividing every tiny relief hole.
function circle(path,x,y,r,reverse=false){
 const n=r>.04?64:r>.01?16:8
 path.moveTo(x+r,y)
 for(let i=1;i<n;i++){
   const a=(reverse?-tau:tau)*i/n
   path.lineTo(x+r*Math.cos(a),y+r*Math.sin(a))
 }
 path.closePath()
}
function cut(shape,x,y,r){
 const hole=new T.Path()
 circle(hole,x,y,r,true);shape.holes.push(hole)
}
function cog(parent,mat,n,z,inside,phase=0,holes=false){
 const rim=new T.Shape(),r=pitch*n/tau
 const polar=(angle,r)=>[r*Math.cos(angle),r*Math.sin(angle)]
 for(let i=0;i<n;i++){
   for(const [part,offset] of [[0,-.0034],[.23,-.0026],[.36,.0027],[.62,.0027],[.77,-.0026]]){
     const xy=polar(tau*(i+part)/n,r+offset)
     if(i===0&&!part)rim.moveTo(...xy)
     else rim.lineTo(...xy)
   }
 }
 rim.closePath()
 cut(rim,0,0,inside)
 if(holes){
   const span=(inside+r-.004)*.5
   // Leave metal between neighbouring holes on the largest cassette cogs.
   const radius=Math.min((r-inside-.005)*.36,span*.26)
   for(let i=0;i<10;i++)cut(rim,...polar(i*tau/10,span),radius)
 }
 const gear=mesh(parent,extrude(rim,.0018),mat,0,0,z)
 gear.rotation.z=phase
}
function rod(p,m,x,y,xx,yy,z,d,h){
 const obj=box(p,m,(x+xx)*.5,(y+yy)*.5,z,Math.hypot(xx-x,yy-y),h,d,d<.002?0:Math.min(d*.34,.003))
 obj.rotation.z=Math.atan2(yy-y,xx-x)
}
function pedal(root,sign){
 const p=group(root,sign*arm,0,sign*.1125)
 p.name=sign===1?'Drive side pedal':'Far pedal'
 axle(p,alloy,0,0,-.017*sign,.007,.048)
 axle(p,forged,0,0,0,.011,.058)
 axle(p,steel,0,0,.03*sign,.0085,.004,8)
 // Open-sided pedal with grippy serrated rails and an anodized leading edge.
 for(const s of [-1,1]){
   box(p,black,s*.034,0,0,.015,.018,.068,.004)
   box(p,s===1?coral:steel,s*.0417,0,0,.0014,.009,.048,.0006)
   box(p,forged,0,0,s*.029,.071,.014,.011,.003)
   box(p,steel,0,0,s*.0346,.064,.003,.0008)
   for(let j=-2;j<=2;j++){
     mesh(p,new T.CylinderGeometry(.0018,.0025,.0036,6),alloy,s*.034,.009,.012*j)
   }
 }
 screw(p,.028,0,.0342)
 finish(p)
 return p
}
function crankset(root){
 const rotor=group(root,front.x,front.y)
 rotor.name='Crankset'
 const {r,z}=front
 axle(rotor,steel,0,0,0,.0146,.161)
 cog(rotor,steel,34,.044,.055,0,true)
 cog(rotor,alloy,front.teeth,z,r-.011,front.enter)
 const disc=new T.Shape()
 circle(disc,0,0,r-.0053);cut(disc,0,0,r-.0245)
 // The cutouts go all the way through the spider, inside the toothed band.
 for(let i=0;i<24;i++)cut(disc,.0802*Math.cos(i*tau/24),.0802*Math.sin(i*tau/24),.0036)
 mesh(rotor,extrude(disc,.004),forged,0,0,z+.001)
 torus(rotor,steel,0,0,z+.003,.088,.00115)
 torus(rotor,alloy,0,0,z+.003,.0733,.00065)
 for(let i=0;i<4;i++){
   const a=i*tau/4+.74,x=Math.cos(a),y=Math.sin(a)
   rod(rotor,black,.009*x,.009*y,.08*x-.014*y,.08*y+.014*x,z+.001,.01,.024)
   rod(rotor,forged,.028*x-.004*y,.028*y+.004*x,.076*x+.02*y,.076*y-.02*x,z+.002,.008,.015)
   axle(rotor,black,x*.066,y*.066,z+.002,.010,.012)
   screw(rotor,x*.066,y*.066,z+.009)
 }
 const pedals=[]
 for(const s of [1,-1]){
   const plate=.073*s
   axle(rotor,black,0,0,.058*s,.027,.02)
   const a=new T.Shape()
   a.moveTo(-.003,.021)
   a.bezierCurveTo(.046,.019,.117,.012,.172,.012)
   a.bezierCurveTo(.19,.011,.19,-.012,.172,-.012)
   a.bezierCurveTo(.126,-.014,.066,-.013,0,-.023)
   a.bezierCurveTo(-.026,-.023,-.031,.019,-.003,.021)
   const armShape=new T.ExtrudeGeometry(a,{depth:.014,curveSegments:10,bevelSize:.0016,bevelThickness:.002,bevelSegments:3})
   const beam=mesh(rotor,armShape.translate(0,0,-.007),forged,0,0,plate)
   beam.rotation.z=s===1?0:Math.PI
   rod(rotor,steel,.026*s,.011*s,.153*s,.007*s,plate+.0091*s,.0012,.0016)
   for(let j=0;j<3;j++){
     const x=(.136-j*.007)*s
     rod(rotor,j===0?coral:alloy,x,-.008*s,x+.004*s,.003*s,plate+.0092*s,.00075,.0034)
   }
   rod(rotor,black,.029*s,-.006*s,.119*s,-.004*s,plate+.0091*s,.0015,.006)
   axle(rotor,black,0,0,.082*s,.016,.005)
   torus(rotor,steel,0,0,.0845*s,.012,.001)
   axle(rotor,steel,0,0,.085*s,.006,.001,6)
   screw(rotor,s*arm,0,.063*s,-s)
   pedals.push(pedal(rotor,s))
 }
 finish(rotor)
 return {rotor,pedals}
}
function frontGuide(guide){
 // The two stamped plates flank the chain on its approach to the big ring.
 // Keep the outer wall inside the swept face of the crank arm (z = 64 mm).
 const plate=new T.Shape()
 plate.moveTo(-.164,.375)
 plate.lineTo(-.158,.362)
 plate.quadraticCurveTo(-.118,.376,-.084,.374)
 plate.lineTo(-.074,.379)
 plate.lineTo(-.083,.39)
 plate.quadraticCurveTo(-.128,.397,-.164,.375)
 const slot=new T.Path()
 slot.moveTo(-.148,.373)
 slot.quadraticCurveTo(-.124,.386,-.096,.386)
 slot.lineTo(-.098,.38)
 slot.quadraticCurveTo(-.124,.38,-.148,.37)
 slot.closePath();plate.holes.push(slot)
 const cage=new T.ExtrudeGeometry(plate,{depth:.001,curveSegments:7,bevelSize:.0005,bevelThickness:.0004,bevelSegments:2}).translate(0,0,-.0005)
 mesh(guide,cage,steel,0,0,.039)
 mesh(guide,cage,steel,0,0,.059)
 rod(guide,black,-.16,.363,-.149,.367,.049,.021,.004)
 box(guide,forged,-.109,.392,.049,.024,.009,.021,.0015)
 mesh(guide,new T.CylinderGeometry(.0208,.0208,.017,24),black,-.13,.421,0).rotation.z=.258
 box(guide,black,-.13,.421,.026,.026,.019,.022,.003).rotation.z=.258
 for(const x of [-.138,-.122]){
   rod(guide,forged,x,.421,x+.013,.397,.039,.014,.01)
   axle(guide,black,x,.421,.042,.006,.011,16)
   screw(guide,x,.421,.048)
 }
 axle(guide,steel,-.117,.398,.044,.008,.021,16)
 screw(guide,-.117,.398,.055)
 cord(guide,steel,[[-.109,.337,.019],[-.125,.382,.024],[-.141,.424,.032]],.001)
}
function derailleur(root){
 const rearGear=group(root,rear.x,rear.y,rear.z)
 rearGear.name='Eleven-speed cassette'
 const cogs=[27,25,23,21,19,18,17,16,15,13,11]
 cogs.forEach((n,i)=>{
   const z=(i-6)*.00385
   cog(rearGear,i%2?alloy:steel,n,z,.012,i===6?rear.enter+rear.start/rear.r:i*.3,i<6)
   axle(rearGear,steel,0,0,z,.014,.0039)
 })
 finish(rearGear)
 const guide=group(root)
 frontGuide(guide)
 const idlers=[lower,upper].map(g=>{
   const p=group(root,g.x,g.y,g.z)
   p.name='Jockey wheel'
   cog(p,steel,g.teeth,0,.007,g.enter+g.sign*g.start/g.r,true)
   axle(p,black,0,0,0,.009,.006)
   finish(p)
   for(const s of [-1,1])axle(guide,black,g.x,g.y,g.z+.006*s,.009,.004)
   screw(guide,g.x,g.y,g.z+.0085)
   return p
 })
 for(const s of [-1,1]){
   const z=lower.z+.006*s
   rod(guide,forged,lower.x,lower.y,upper.x,upper.y,z,.003,.014)
   rod(guide,steel,lower.x+.005,lower.y+.009,upper.x,upper.y-.01,z+.0016,.0007,.002)
 }
 axle(guide,black,rear.x,rear.y,.078,.014,.008)
 axle(guide,steel,rear.x,rear.y,.083,.01,.003,12)
 axle(guide,black,rear.x,rear.y,.085,.005,.002,6)
 axle(guide,black,rear.x,rear.y-.018,.066,.011,.017)
 screw(guide,rear.x,rear.y-.018,.076)
 // Twin links and pivot pins form the rear derailleur's parallelogram.
 for(const dy of [-.008,.008]){
   rod(guide,forged,rear.x,rear.y-.022+dy,upper.x+.017,upper.y+.021+dy,.066,.014,.011)
 }
 rod(guide,steel,upper.x+.017,upper.y+.021,upper.x,upper.y,.06,.017,.018)
 axle(guide,black,upper.x+.017,upper.y+.021,.065,.013,.021,20)
 screw(guide,upper.x+.017,upper.y+.021,.076)
 axle(guide,black,upper.x,upper.y,.053,.013,.014)
 screw(guide,upper.x,upper.y,.062)
 cord(guide,grip,[[-.313,.325,.045],[-.417,.338,.061],[-.508,.355,.092],[-.545,.314,.089],[-.493,.271,.069],[-.45,.289,.067]],.0025)
 rod(guide,steel,-.472,.276,-.453,.287,.067,.009,.009)
 rod(guide,black,-.468,.278,-.46,.283,.067,.011,.011)
 finish(guide,false)
 return [rearGear,...idlers]
}

function chain(root){
 // Link centres follow the route by arc length. Orient each pair of plates
 // along the chord between adjacent pins, including the lateral chainline.
 const shape=new T.Shape(),a=pitch*.5,b=.00383
 shape.moveTo(-a,b)
 shape.bezierCurveTo(-.003,b,.002,.001,a,b)
 shape.absarc(a,0,b,Math.PI/2,-Math.PI/2,true)
 shape.bezierCurveTo(.002,-.001,-.003,-b,-a,-b)
 shape.absarc(-a,0,b,-Math.PI/2,Math.PI/2,true)
 const leaf=extrude(shape,.00082)
 const pair=mergeGeometries([leaf.clone().translate(0,0,.00228),leaf.clone().translate(0,0,-.00228)])
 const pins=new T.CylinderGeometry(.00182,.00182,.0081,9).rotateX(Math.PI/2)
 // Rivet centres share the roller transforms to avoid an extra draw call.
 const rollers=mergeGeometries([
   new T.CylinderGeometry(.0032,.0032,.0041,8),
   new T.CylinderGeometry(.00095,.00095,.0084,6)
 ]).rotateX(Math.PI/2)
 function repeat(geo,mat,name){
   const m=new T.InstancedMesh(geo,mat,path.count)
   m.name=name;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.userData.imported=true;m.userData.inkShadow=true
   root.add(m);return m
 }
 const plates=repeat(pair,pbr(0xffffff,.32,.48),'Moving side plates')
 const studs=repeat(pins,black,'Chain pins'),drums=repeat(rollers,alloy,'Rollers')
 for(let i=0;i<path.count;i++){
   plates.setColorAt(i,new T.Color(i===2||i===58?0xffaf37:i%2?0xe3e4e4:0x939ba0))
 }
 const matrix=new T.Matrix4(),v=new T.Vector3(),w=new T.Vector3(),mid=new T.Vector3()
 const across=new T.Vector3(),normal=new T.Vector3(),scale=new T.Vector3()
 return distance=>{
   path.sample(distance,v)
   for(let i=0;i<path.count;i++){
     path.sample(distance+(i+1)*pitch,w)
     studs.setMatrixAt(i,matrix.makeTranslation(v.x,v.y,v.z));drums.setMatrixAt(i,matrix)
     mid.lerpVectors(v,w,.5)
     v.subVectors(w,v)
     scale.set(v.length()/pitch,1,i%2?1.38:1)
     // Preserve the plate face on the return run, including where the chain
     // crosses sideways between the crank and the narrower rear chainline.
     across.set(-v.y,v.x,0).normalize()
     normal.crossVectors(v.normalize(),across)
     plates.setMatrixAt(i,matrix.makeBasis(v,across,normal).scale(scale).setPosition(mid))
     v.copy(w)
   }
   studs.instanceMatrix.needsUpdate=drums.instanceMatrix.needsUpdate=plates.instanceMatrix.needsUpdate=true
 }
}

export function mountDrive(bike){
 const root=group(bike)
 root.name='Transmission'
 const ride=createRide()
 const {rotor,pedals}=crankset(root)
 const train=derailleur(root)
 const moveChain=chain(root)
 const fly=bike.getObjectByName('Flywheel')
 let lastAngle=null
 function sync(){
   if(fly)fly.rotation.z=-ride.flywheel
   if(ride.angle===lastAngle)return
   lastAngle=ride.angle
   rotor.rotation.z=-ride.angle
   for(const p of pedals)p.rotation.z=ride.angle
   const distance=ride.angle*front.r
   ;[rear,lower,upper].forEach((g,i)=>{train[i].rotation.z=-g.sign*distance/g.r})
   moveChain(distance)
   root.updateWorldMatrix(true,true)
 }
 sync()
 return {ride,root,rotor,pedals,sync}
}
