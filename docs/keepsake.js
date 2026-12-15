import * as T from './lib/three.module.min.js'
import {put,pbr,texture,mesh,box,cord} from './materials.js?v=548ed6a9738c'
import {route} from './print-path.js?v=7d3fe68ba816'

function card(c,w,h){
 c.fillStyle='#efdfbd';c.fillRect(0,0,w,h)
 c.fillStyle='#162f42';c.fillRect(12,12,w-24,h-24)
 c.fillStyle='#f25c31';c.fillRect(34,34,85,9)
 c.font='900 condensed 143px Archivo'
 c.fillStyle='#ffedcf';c.fillText('100',31,172)
 c.font='900 condensed 55px Archivo'
 c.fillText('KM',225,172)
 c.font='34px VT323';c.fillText('ULTRA  /  2024',39,214)
 c.save();c.translate(314,31)
 c.strokeStyle='#74edd6';c.lineWidth=5;c.lineJoin=c.lineCap='round'
 c.stroke(new Path2D(route));c.restore()
 c.fillStyle='#ffc36d';c.font='600 44px Caveat';c.fillText('Shyngys Baizhan',37,270)
}

export function keepsakes(scene,register){
 if(typeof Path2D==='undefined')return
 const print=put(scene,new T.Group(),2.02,1.096,-1.508)
 print.name='100 km route print'
 print.rotation.z=-.047
 const paper=new T.PlaneGeometry(.351,.167,12,10),pos=paper.attributes.position
 for(let i=0;i<pos.count;i++){
   const low=(.083-pos.getY(i))/.167
   pos.setZ(i,.004*low*low+.005*Math.pow(pos.getX(i)/.176,4)*low)
 }
 paper.computeVertexNormals()
 mesh(print,paper,pbr(0xffffff,.84,0,{map:texture(656,312,card)}),0,0,0)
 const tape=pbr(0xe7bd79,.8,.03)
 for(const s of [-1,1])box(print,tape,s*.128,.08,.001,.053,.026,.001).rotation.z=s*.31
 register('ultra',print)

 // Power follows the trainer base to the wall, with slack above the mat.
 const cable=pbr(0x171824,.56,.16)
 cord(scene,cable,[[.628,.15,-.825],[.64,.043,-.91],[.62,.013,-1.035],[.54,.009,-1.18],[.43,.004,-1.23],[.27,.005,-1.287],[.16,.065,-1.42],[.16,.115,-1.442]],.0037)
 box(scene,cable,.16,.111,-1.455,.033,.034,.054,.006)
}
