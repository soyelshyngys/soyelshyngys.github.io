import * as T from './lib/three.module.min.js'
import {projects} from './projects.js?v=1f33b6dfbc14'
import {makeDisk,makeDrive} from './disk-models.js?v=5fef78ad8821'
import {put,ink,quad,texture,cord,pbr,pi} from './materials.js?v=548ed6a9738c'

const x=-.78,z=.16,slot=.059
const positions=[[-1.077,.631,.111],[-.954,.645,-.058],[-.83,.614,.069],[-.707,.641,-.112],[-.58,.611,-.045]]
const ramp=(q,a,b)=>T.MathUtils.smootherstep(q,a,b)
const lerp=T.MathUtils.lerp

// Every reversal samples the same path. In the final stretch, the leading
// edge is parallel to the drive and the disk travels on its Z axis alone.
export function poseDisk(obj,i,t,lift=0){
 const [px,pz,yaw]=positions[i]
 const raise=ramp(t,0,.34),align=ramp(t,.22,.724),feed=ramp(t,.743,.993)
 const high=raise-align
 const hover=lift*(1-raise)
 obj.position.set(lerp(px,x,align),.00194+(slot-.00194)*align+.149*high+.014*hover,
   lerp(pz,z+.158,align)-.111*feed)
 obj.rotation.set(.54*high+.11*hover,yaw*(1-align),-.128*high,'YXZ')
}
export function diskStation(table,register){
 const {root,led}=makeDrive()
 put(table,root,x,0,z)
 cord(root,pbr(0x212127,.58),[[.066,.04,-.1],[.072,.018,-.136],[.134,.008,-.15],[.197,.007,-.136],[.226,.008,-.091]],.003)
 register('drive',root)
 const shadow=texture(128,128,c=>{
   for(let i=0;i<18;i++){
     c.fillStyle='rgba(16,8,9,.075)'
     c.fillRect(2+i,2+i,124-i*2,124-i*2)
   }
 })
 const disks=projects.map((p,i)=>{
   const item=put(table,makeDisk(p,i))
   register('disk-'+i,item)
   const shade=quad(table,ink(0xffffff,{map:shadow,transparent:true,depthWrite:false}),0,.00022,0,.106,.110)
   return {item,shade,lift:0}
 })
 let wanted=-1,current=-1,hover=-1,progress=0,delay=0,loaded=-1
 function paint(dt,reduce){
   for(const [i,d] of disks.entries()){
     const t=i===current?progress:0
     const target=(i===hover&&wanted<0&&current<0)?1:0
     d.lift=reduce?0:lerp(d.lift,target,1-Math.exp(-dt*21))
     poseDisk(d.item,i,t,d.lift)
     const pos=d.item.position,alt=pos.y-.00194
     d.shade.position.set(pos.x+alt*.15,.00022,pos.z+alt*.09)
     d.shade.rotation.set(-pi/2,d.item.rotation.y,0,'YXZ')
     d.shade.scale.setScalar(1+alt*3.55)
     d.shade.material.opacity=(1-ramp(t,.57,.76))*.66/(1+alt*52)
   }
   led.color.setHex(current<0?0x679466:progress===1?0xb9ff8b:Math.floor(progress*16)%2?0xffac3b:0xde6330)
 }
 paint(0,true)
 return {
   disks,root,
   hover(i){hover=i},
   choose(i,wait=0){if(i===wanted)return;wanted=i;delay=wait;hover=-1},
   get busy(){return current!==wanted||loaded!==wanted},
   get loaded(){return loaded},
   get progress(){return progress},
   update(dt,reduce){
     if(reduce){
       current=wanted;progress=current<0?0:1;delay=0
     }else if(delay>0)delay-=dt
     else if(current!==wanted&&current!==-1){
       progress=Math.max(0,progress-dt/.86)
       if(!progress)current=-1
     }else if(wanted!==-1){
       current=wanted
       progress=Math.min(1,progress+dt/1.53)
     }
     loaded=progress===1?current:-1
     paint(dt,reduce)
   }
 }
}
