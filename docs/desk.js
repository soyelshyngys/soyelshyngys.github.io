import {sportsWatch} from './watch.js?v=64adbb303d27'
import {desktop,warmCoffee} from './surface.js?v=e31425c7c47e'
import {drawProject,drawWallpaper} from './monitor.js?v=a2395b816419'
import {diskStation} from './disks.js?v=fab3150ff9fa'
import * as T from './lib/three.module.min.js'
import {pi,put,mesh,pbr,ink,box,cylinder,quad,cord,ring,texture,glow,fade} from './materials.js?v=548ed6a9738c'
import {makeHeadphones,makeKeyboard,makeMouse,makeNotebook,makeCoffee,satin} from './props.js?v=6c30c08e8a8b'

const dark=pbr(0x14151a,.4,.35),brass=pbr(0xb88251,.3,.76)
function display(parent){
  const monitor=put(parent,new T.Group(),-.447,0,.107)
  const rim=satin(0x68656a,.34,.86,.055)
  const housing=satin(0x1b1c21,.59,.15,.09)
  monitor.rotation.y=.11
  box(monitor,housing,0,.008,0,.342,.016,.183,.007)
  box(monitor,rim,0,.006,0,.345,.005,.184,.002)
  box(monitor,housing,0,.16,-.033,.068,.302,.03,.009)
  box(monitor,rim,0,.358,0,.856,.49,.027,.011)
  box(monitor,housing,0,.358,.01,.854,.488,.023,.01)
  box(monitor,housing,0,.334,-.025,.47,.3,.035,.016)
  mesh(monitor,new T.SphereGeometry(.0016),ink('#cef6e2'),.38,.118,.022)
  cord(monitor,dark,[[0,.235,-.048],[.007,.129,-.066],[.018,.05,-.07],[.069,.01,-.088],[.166,.005,-.123],[.211,-.149,-.144]],.004)
  const screenMap=texture(1792,984,drawWallpaper)
  const panel=quad(monitor,ink(0xffffff,{map:screenMap}),0,.361,.0222,.837,.46)
  const bars=put(monitor,new T.InstancedMesh(new T.PlaneGeometry(.00175,1),ink('#ffce94'),145),0,.17,.0227)
  const aura=quad(monitor,ink(0xe36f4a,{map:fade,transparent:true,blending:T.AdditiveBlending,opacity:.29,depthWrite:false}),0,.17,.0223,.74,.95)
  aura.scale.y=.17
  const dummy=new T.Object3D()
  let caseMap,loaded=null
  function showProject(project,compact=false){
    loaded=project
    if(project){
      caseMap??=texture(1792,984,()=>{})
      drawProject(caseMap.image,project,compact)
      caseMap.needsUpdate=true
    }
    panel.material.map=project?caseMap:screenMap
    bars.visible=aura.visible=false
  }
  function animate(t,samples){
    bars.visible=aura.visible=!loaded&&!!samples
    if(!bars.visible)return
    for(let i=0;i<145;i++){
      const q=i/144
      dummy.position.x=(q-.5)*.79
      dummy.scale.y=.0016+Math.abs(samples[i])*.077
      dummy.updateMatrix();bars.setMatrixAt(i,dummy.matrix)
    }
    bars.instanceMatrix.needsUpdate=true
  }
  animate(0,false)
  return {monitor,panel,animate,showProject}
}
function orbitLamp(parent,orbit){
  const lamp=put(parent,new T.Group(),-1.024,0,.209)
  if(orbit){
    // The static housing was exported in world units, including desk height.
    lamp.attach(orbit)
  }else{
    cylinder(lamp,dark,0,.014,0,.117,.023,.118)
    cylinder(lamp,brass,0,.026,0,.108,.002)
    cylinder(lamp,dark,0,.028,0,.106,.004)
    cylinder(lamp,brass,.066,.033,.05,.013,.008)
    cord(lamp,dark,[[0,.02,0],[0,.11,0],[.014,.178,.001],[.045,.23,0]],.0095)
  }
  const head=put(lamp,new T.Group(),.044,.254,0)
  head.rotation.order='ZXY';head.rotation.z=.666;head.rotation.x=-1.17
  if(!orbit)ring(head,brass,0,0,0,.148,.009)
  const strip=ink(0xfff5d9)
  ring(head,strip,0,0,.004,.144,.007)
  ring(head,strip,0,0,-.004,.144,.006)
  const halo=glow(lamp,.039,.255,.028,.68,0xffa44e,.37)
  const bloom=[]
  for(let j=0;j<18;j++){
    const a=j/9*pi
    bloom.push(glow(head,Math.cos(a)*.144,Math.sin(a)*.144,.011,.172,0xffa13a,.17))
  }
  const light=put(lamp,new T.PointLight(0xffb36f,.72,2,1.6),.065,.288,.026)
  const pool=put(lamp,new T.PointLight(0xffb66a,.31,1.25,1.8),.21,.285,.235)
  const bright=new T.Color(0xfff7d8),low=new T.Color(0x483732)
  return {lamp,shine(amount){
    light.intensity=.67*amount;pool.intensity=.28*amount
    halo.material.opacity=amount*.4;strip.color.copy(low).lerp(bright,amount)
    for (const flare of bloom)flare.material.opacity=.19*amount
  }}
}
export function furniture(scene,register,loader,orbit,sky,watchModel){
 const table=put(scene,new T.Group(),0,.735,0)
 desktop(table,loader,sky)
 for (const x of [-1.209,.153]) {
   for(const z of [.036,.701])box(table,dark,x,-.395,z,.046,.68,.055,.007)
   box(table,dark,x,-.699,.366,.046,.06,.7,.006)
 }
 const {monitor,panel,animate,showProject}=display(table),{lamp,shine}=orbitLamp(table,orbit)
 const wrist=sportsWatch(table,watchModel)
 register('watch',wrist.watch)
 const phones=put(table,makeHeadphones(),.092,0,.23)
 phones.scale.multiplyScalar(1.16)
 const book=put(table,makeNotebook(),-.264,0,.608)
 book.scale.multiplyScalar(1.16);book.rotation.y=.075
 const kb=put(table,makeKeyboard(),-.44,0,.334);kb.rotation.y=.045
 const mouse=put(table,makeMouse(),-.119,0,.322);mouse.rotation.y=-.13
 const mug=put(table,makeCoffee(),-1.084,0,.443)
 mug.scale.multiplyScalar(1.23)
 const station=diskStation(table,register)
 const steam=warmCoffee(table)
 register('work',monitor,mouse)
 register('keys',kb)
 register('lamp',lamp);register('sound',phones);register('book',book);register('contact',mug)
 return {animate,shine,showProject,steam,book,station,wrist,panel,keybed:kb.getObjectByName('Sculpted keycaps')}
}
