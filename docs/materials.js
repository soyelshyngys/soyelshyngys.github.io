import * as T from './lib/three.module.min.js'
import {RoundedBoxGeometry} from './lib/RoundedBoxGeometry.js'

export const pi=Math.PI
export const v=(...args)=>new T.Vector3(...args)
export const pbr=(color,roughness=.55,metalness=.08,rest={})=>new T.MeshStandardMaterial({color,roughness,metalness,...rest})
export const ink=(color,extra={})=>new T.MeshBasicMaterial({color,toneMapped:false,...extra})
export function put(parent,object,x=0,y=0,z=0){
  parent.add(object);object.position.set(x,y,z);return object
}
export function mesh(parent,geo,mat,x,y,z){
  const obj=put(parent,new T.Mesh(geo,mat),x,y,z)
  if(!mat.isMeshBasicMaterial){obj.castShadow=true;obj.receiveShadow=true}
  return obj
}
export const box=(p,m,x,y,z,w,h,d,r=0)=>mesh(p,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)
export const cylinder=(p,m,x,y,z,r,h,b=r)=>mesh(p,new T.CylinderGeometry(r,b,h,48),m,x,y,z)
export const ring=(p,m,x,y,z,r,t)=>mesh(p,new T.TorusGeometry(r,t,12,80),m,x,y,z)
export const quad=(p,m,x,y,z,w,h)=>mesh(p,new T.PlaneGeometry(w,h),m,x,y,z)
export function cord(p,m,xyz,r){
  const curve=new T.CatmullRomCurve3(xyz.map(a=>v(...a)))
  return mesh(p,new T.TubeGeometry(curve,Math.max(20,xyz.length*5),r,7,false),m)
}
export function texture(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
  return t
}
export function generator(seed){
 return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
}
const R=generator(8542)
export function timber(color=0xffffff,repeat=1) {
  const map=texture(1536,768,(ctx,w,h)=>{
    const im=ctx.createImageData(w,h),data=im.data
    const noise=Float32Array.from({length:512*512},()=>R()-.5)
    function n(x,y){
      const i=Math.floor(x),j=Math.floor(y),s=x-i,t=y-j,a=(j&511)*512,b=((j+1)&511)*512,k=i&511,l=(i+1)&511
      return (noise[a+k]*(1-s)+noise[a+l]*s)*(1-t)+(noise[b+k]*(1-s)+noise[b+l]*s)*t
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const g=y+18*n(x*.002,y*.009)+4*n(x*.007,y*.015)+1.3*n(x*.007,y*.07)+n(x*.05,y*.5)
      const band=(g+5*n(x*.001,g*.022))*.32
      const k=4*(y*w+x)
      const lum=28*n(x*.003,g*.016)+24*n(x*.004,g*.22)+15*n(x*.011,g*.66)+9*n(x*.02,g*2)+15*(R()-.5)-Math.pow(.5+.5*Math.cos(band),7)*12+4*Math.sin(band*2)
      const plank=y%153.6<1?-22:((y/153.6|0)%3-1)*5
      data[k]=134+lum+plank;data[k+1]=76+lum*.76+plank;data[k+2]=45+lum*.56+plank*.6;data[k+3]=255
    }
    ctx.putImageData(im,0,0)
  })
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(repeat,repeat)
  return pbr(color,.59,.022,{map,bumpMap:map,bumpScale:.00045})
}
export const fade=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [o,a] of [[0,1],[.25,.88],[.5,.46],[.75,.1],[1,0]])g.addColorStop(o,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
})
export function shade(parent,x,y,z,w,h,opacity=.75){
  const s=quad(parent,ink(0x100911,{map:fade,transparent:true,opacity,depthWrite:false}),x,y+.001,z,w,h)
  s.rotation.x=-pi/2;s.renderOrder=1;return s
}
export function glow(parent,x,y,z,size,color,opacity){
  const s=put(parent,new T.Sprite(new T.SpriteMaterial({map:fade,color,transparent:true,opacity,blending:T.AdditiveBlending,toneMapped:false,depthWrite:false})),x,y,z)
  s.scale.setScalar(size);return s
}
