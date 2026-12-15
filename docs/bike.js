import * as T from './lib/three.module.min.js'
import {bikeComputer} from './bike-computer.js?v=e455fa112940'
import {mountDrive} from './crank.js?v=7dfe62fffd60'
import {makeRacers} from './racer.js?v=9525a9d154f4'
import {detailBike,hydration} from './finishes.js?v=c62a830346ca'
import {binary,model} from './studio.js?v=4f3d2c1b5221'
import {pi,put,mesh,box,cylinder,cord,quad,ring,pbr,texture,generator} from './materials.js?v=548ed6a9738c'

export const setup={x:1.183,z:-.708,yaw:-.145,axle:-.4902,height:.33688,mat:.006}
export async function equipment(read=binary,loadImage=url=>new T.ImageLoader().loadAsync(url)){
 const image=read===binary?loadImage('./assets/racer-side.webp?v=5d9f53ee8f20'):undefined
 return Promise.all([model('./assets/chassis.bin?v=cd8d8f63b578',read),image])
}

function mat(parent){
 const grain=texture(1024,512,(c,w,h)=>{
   const image=c.createImageData(w,h),rng=generator(121)
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const k=(y*w+x)*4,n=43+(rng()-.5)*16+3*Math.sin(y*pi*.89)
     image.data[k]=n;image.data[k+1]=n+2;image.data[k+2]=n+7;image.data[k+3]=255
   }
   c.putImageData(image,0,0)
   c.strokeStyle='#17161c';c.lineWidth=3;c.strokeRect(7,7,w-14,h-14)
   c.lineWidth=1.1;c.strokeStyle='#777984';c.setLineDash([2,2]);c.strokeRect(8,8,w-16,h-16)
   c.fillStyle='#df5d19';c.fillRect(934,485,61,5)
 })
 const material=pbr(0xffffff,.86,0,{map:grain,bumpMap:grain,bumpScale:.00028})
 const m=box(parent,material,.069,setup.mat/2,0,1.778,setup.mat,.85,.0029)
 m.name='Trainer mat'
 // Top-down registration lets the same room shadow map continue across the mat.
 const pos=m.geometry.attributes.position,uv=m.geometry.attributes.uv
 for(let i=0;i<pos.count;i++)uv.setXY(i,.5+pos.getX(i)/1.778,.5-pos.getZ(i)/.85)
 return m
}

function trainer(root){
 const base=put(root,new T.Group(),setup.axle,setup.mat,0),y=setup.height
 base.name='Direct drive smart trainer'
 const rubber=pbr(0x101115,.83,0),abs=pbr(0x282a2d,.46,.07),steel=pbr(0x959798,.25,.86)
 const graphite=pbr(0x292b32,.34,.64),black=pbr(0x14151a,.37,.43),orange=pbr(0xff5c15,.31,.29)
 const axle=(m,x,y,z,r,d,seg=60)=>{
   const o=mesh(base,new T.CylinderGeometry(r,r,d,seg),m,x,y,z)
   o.rotation.x=pi/2;return o
 }
 const bolt=(x,y,z)=>{
   axle(steel,x,y,z,.0046,.003,12)
   axle(rubber,x,y,z+.0018,.0023,.0007,6)
 }
 // The trainer is cantilevered behind the dropouts.
 axle(steel,0,y,.002,.009,.16)
 axle(orange,0,y,-.064,.023,.032)
 axle(black,0,y,-.089,.052,.022)
 const fly=[-.148,.206,-.143]
 const [x0,y0,z0]=fly
 const belt=new T.Shape()
 belt.moveTo(.062,.345);belt.bezierCurveTo(.056,.409,-.015,.423,-.055,.384)
 belt.lineTo(-.248,.31);belt.bezierCurveTo(-.386,.19,-.233,-.017,-.066,.074)
 belt.lineTo(.03,.18);belt.lineTo(.062,.345)
 const body=mesh(base,new T.ExtrudeGeometry(belt,{depth:.054,bevelSize:.005,bevelThickness:.006,bevelSegments:5,curveSegments:24}),abs,0,0,-.144)
 body.name='Belt housing'
 axle(black,x0,y0,z0,.153,.097,96)
 axle(abs,x0,y0,-.085,.144,.02,96)
 ring(base,graphite,x0,y0,-.075,.137,.0044)
 axle(rubber,x0,y0,-.073,.128,.006,88)
 const wheel=put(base,new T.Group(),x0,y0,-.069)
 wheel.name='Flywheel'
 const slat=new T.InstancedMesh(new T.BoxGeometry(.03,.004,.004),pbr(0x585c66,.32,.52),40)
 slat.userData.imported=true
 const dummy=new T.Object3D()
 for(let i=0;i<40;i++){
   const a=i*2*pi/40
   dummy.position.set(.109*Math.cos(a),.109*Math.sin(a),-.001)
   dummy.rotation.z=a+.29;dummy.updateMatrix()
   slat.setMatrixAt(i,dummy.matrix)
   slat.setColorAt(i,new T.Color(i===0||i===1?0xffae81:0xffffff))
 }
 wheel.add(slat)
 const dot=box(wheel,orange,.108,0,.001,.017,.004,.002)
 dot.userData.imported=dot.userData.inkShadow=true
 axle(abs,x0,y0,-.068,.094,.01)
 ring(base,orange,x0,y0,-.063,.09,.0027)
 // A machined lip frames the moving cooling fins.
 for(const [radius,depth] of [[.127,-.069],[.085,-.063]]){
   mesh(base,new T.TorusGeometry(radius,.0011,6,64),steel,x0,y0,depth)
 }
 for(let i=0;i<6;i++)bolt(x0+.134*Math.cos(i*pi/3),y0+.134*Math.sin(i*pi/3),-.069)
 axle(graphite,0,y,-.078,.05,.009)
 for(const x of [-.105,.112]){
   box(base,black,x,.029,-.021,.051,.05,x<0?.635:.456,.007)
   for(const s of [-1,1]){
     const z=s*(x<0?.317:.235)-.021
     box(base,rubber,x,.027,z,.089,.054,.064,.01)
     box(base,orange,x,.052,z,.056,.002,.006,.0008)
     mesh(base,new T.CylinderGeometry(.013,.014,.005,24),graphite,x,.055,z)
     mesh(base,new T.CylinderGeometry(.009,.009,.004,6),steel,x,.058,z)
     mesh(base,new T.CylinderGeometry(.004,.004,.001,6),rubber,x,.0603,z)
   }
 }
 for(const [x,angle] of [[.06,.29],[-.042,-.45]]){
   box(base,graphite,x,.171,-.125,.05,.303,.047,.009).rotation.z=angle
   bolt(x,.057,-.099)
 }
 box(base,abs,-.014,.066,-.119,.25,.068,.079,.014)
 const mark=texture(512,174,(c,w,h)=>{
   c.fillStyle='#f8f7f3';c.font='italic 900 130px Arial, sans-serif';c.textAlign='center'
   c.fillText('ZWIFT',w/2,132,485)
 })
 quad(base,pbr(0xffffff,.49,0,{map:mark,alphaTest:.45}),x0,y0,-.062,.151,.051)
 const led=mesh(base,new T.SphereGeometry(.0027,12,6),pbr(0x6ae9fe,.24,0,{emissive:0x409dff,emissiveIntensity:2}),-.192,.073,-.072)
 led.name='Bluetooth indicator'
 // Low voltage lead drops to the mat and runs back to the window sill.
 cord(base,rubber,[[-.108,.088,-.168],[-.066,.049,-.24],[-.038,.007,-.313],[-.12,.004,-.38],[-.196,.002,-.455],[-.26,-.003,-.635],[-.37,-.003,-.819]],.0028)
}

function fittings(bike){
 const aluminum=pbr(0xb6bec4,.25,.75),carbon=pbr(0x20252c,.39,.44)
 // Centre each adjuster on the joint between the brake housing and bare wire.
 const up=new T.Vector3(0,1,0)
 for(const [joint,axis] of [
   [[.38,.714,.047],[-.25,1,-.08]],
   [[-.269,.673,.047],[.89,1,-.24]]
 ]){
   const barrel=put(bike,new T.Group(),...joint)
   barrel.quaternion.setFromUnitVectors(up,new T.Vector3(...axis).normalize())
   mesh(barrel,new T.CylinderGeometry(.004,.006,.009,16),carbon,0,.008,0)
   mesh(barrel,new T.CylinderGeometry(.006,.006,.008,12),aluminum,0,0,0)
   mesh(barrel,new T.CylinderGeometry(.0065,.0065,.002,6),carbon,0,-.003,0)
 }
 const hub=put(bike,new T.Group(),.49018,.34288,0)
 for(const [z,r,depth,n,m] of [[.057,.012,.009,24,carbon],[.063,.009,.004,12,aluminum],[.066,.005,.003,6,carbon]]){
   mesh(hub,new T.CylinderGeometry(r,r,depth,n),m,0,0,z).rotation.x=pi/2
 }
 // Place the valve between neighbouring spokes, on the rim's alignment marks.
 const valve=put(hub,new T.Group())
 valve.rotation.z=.41-pi/2
 cylinder(valve,pbr(0xbba478,.26,.68),0,.246,0,.0031,.027)
 mesh(valve,new T.CylinderGeometry(.0055,.0055,.004,8),aluminum,0,.255,0)
 cylinder(valve,carbon,0,.232,0,.0042,.012)
}

export function installEquipment(scene,register,[model,shoe]){
 const root=put(scene,new T.Group(),setup.x,0,setup.z)
 root.rotation.y=setup.yaw;root.name='Training area'
 const bike=put(root,new T.Group(),0,0,0)
 mat(bike);trainer(bike)
 // The source's axle centres are at z = 3.281 and -2.846. The right side
 // of the frame faces the room and the tyre sits on the mat.
 const mount=put(bike,new T.Group(),.03481,setup.mat+.00563,0)
 mount.rotation.y=-pi/2;mount.scale.setScalar(.16)
 mount.add(model)
 model.name='Carbon aero road bike'
 detailBike(model,bike)
 hydration(bike)
 fittings(bike)
 root.drive=mountDrive(bike)
 const {sync}=root.drive
 root.drive.computer=bikeComputer(bike,root.drive,setup.height)
 root.drive.sync=()=>{sync();root.drive.computer.sync()}
 register('bike',bike)
 const pair=makeRacers(shoe)
 pair.name='Running shoes'
 pair.traverse(o=>{if(o.isMesh)o.userData.imported=true})
 root.add(pair);register('run',pair)
 return root
}
