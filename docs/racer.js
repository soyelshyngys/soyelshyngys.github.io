import * as T from './lib/three.module.min.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'
import {pbr,texture,generator,mesh} from './materials.js?v=548ed6a9738c'

// Last and tooling. X, Y are profile measurements in the supplied 962 x 630
// side view, Z is transverse. Fit a 304 mm outsole and loft the sections.
const {sin,cos,PI:pi,sqrt}=Math
const {lerp,smoothstep,clamp}=T.MathUtils
const profile=pts=>x=>{
 let k=0
 while(k<pts.length-2 && pts[k+1][0]<x)k++
 const [a,b]=pts[k],[c,d]=pts[k+1]
 const [p,q]=pts[k-1]||pts[k],[r,s]=pts[k+2]||pts[k+1]
 const u=clamp((x-a)/(c-a),0,1)
 const m=(d-b)*(b-q)>0?(d-q)/(c-p):0
 const n=(s-d)*(d-b)>0?(s-b)/(r-a):0
 return lerp(b,d,u*u*(3-2*u))+(c-a)*u*(1-u)*(m*(1-u)-n*u)
}
const sole=profile([[11,385],[31,427],[64,472],[112,501],[176,515],[258,518],[375,514],[434,514],[586,524],[682,525],[732,518],[809,494],[890,451],[924,417],[937,384],[940,354]])
const rim=profile([[11,385],[23,367],[53,356],[76,337],[92,335],[158,306],[223,321],[289,340],[343,328],[392,341],[499,372],[609,393],[697,394],[783,390],[847,381],[900,363],[916,356],[940,354]])
const split=profile([[11,385],[30,378],[114,411],[236,448],[376,412],[471,437],[619,475],[718,453],[827,412],[912,359],[940,354]])
const width=profile([[11,0],[22,44],[60,91],[129,131],[220,144],[348,139],[447,128],[540,144],[672,172],[748,173],[818,162],[892,120],[927,75],[940,0]])
const center=profile([[11,7],[240,8],[446,13],[670,0],[819,-15],[940,-33]])
const shaft=profile([[87,0],[99,49],[132,87],[185,109],[262,116],[425,110],[494,117],[621,143],[732,157],[827,142],[889,103],[924,58],[935,0]])
const edge=profile([[87,120],[122,128],[160,164],[205,207],[263,226],[313,213],[364,163],[400,148],[432,182],[486,204],[544,230],[607,252],[669,272],[704,279],[749,281],[882,289],[915,299],[935,356]])
const gap=profile([[87,0],[126,57],[202,83],[302,84],[374,78],[444,64],[541,61],[626,55],[699,44],[733,0]])
const crown=profile([[325,172],[383,98],[425,117],[470,140],[504,171],[547,203],[616,230],[669,250],[705,262],[733,280]])
const heel=x=>30*(1-smoothstep(x,87,198))
const point=(x,y,z)=>new T.Vector3(x-475,525-y,z+center(x))
function textile(){
 const random=generator(461)
 const cloth=texture(256,256,(c,w,h)=>{
   const tile=c.createImageData(w,h)
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const a=2*pi*x/8,b=2*pi*y/16
     const k=(y*w+x)*4,t=141+54*cos(a+.9*sin(b))+39*cos(2*b-a)+32*(random()-.5)
     tile.data[k]=tile.data[k+1]=tile.data[k+2]=t
     tile.data[k+3]=255
   }
   c.putImageData(tile,0,0)
 })
 cloth.colorSpace=T.NoColorSpace
 cloth.wrapS=cloth.wrapT=T.RepeatWrapping
 return cloth
}

// The lateral print follows the shell. At the toe and instep the screen
// print gives way to the dyed upper. A separate UV set follows the knit.
function finish(photo,weave,foam){
 const mat=pbr(0xffffff,foam?.61:.84,0,{map:photo,side:T.DoubleSide,vertexColors:true})
 if(!photo){mat.color.setHex(foam?0xff7056:0x232266);return mat}
 mat.customProgramCacheKey=()=>'race-shoe-'+foam
 mat.onBeforeCompile=s=>{
   s.uniforms.fabric={value:weave}
   s.vertexShader='attribute vec3 knit; varying vec3 printUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nprintUV=knit;')
   s.fragmentShader='uniform sampler2D fabric; varying vec3 printUV;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     vec2 sampleAt=vMapUv;
     // Restore the small midsole legend when the toe faces screen left.
     vec2 lab=vec2(962.*sampleAt.x,630.*(1.-sampleAt.y));
     if(${foam?'true':'false'} && abs(lab.x-638.)<40. && abs(lab.y-423.)<12.)sampleAt.x=(1276.-lab.x)/962.;
     vec3 pigment=texture2D(map,sampleAt).rgb;
     float thread=texture2D(fabric,printUV.xy).r;
     float detail=1.+(thread-.55)*${foam?'.14':'.65'};
     diffuseColor.rgb*=detail*mix(vec3(.011,.012,.12),pigment,printUV.z);
   `)
 }
 return mat
}
function buildShoe(image){
 const shoe=new T.Group(),parts=new Map()
 const photo=image?.isTexture?image:image?new T.Texture(image):null
 if(photo){
   photo.needsUpdate=true;photo.colorSpace=T.SRGBColorSpace;photo.anisotropy=8
   photo.minFilter=T.LinearFilter
 }
 const weave=textile(),upper=finish(photo,weave,false),foam=finish(photo,weave,true)
 const soleInk=pbr(0x1e1c53,.73,0),rubber=pbr(0x139047,.83,0)
 const midnight=pbr(0x090821,.96,0,{side:T.DoubleSide})
 const trim=pbr(0x282681,.75,0),thread=pbr(0x5149b4,.8,0)
 const binding=pbr(0xff8262,.62,0),shell=pbr(0x25268a,.86,0,{map:weave,side:T.DoubleSide})
 const lace=pbr(0x474cc6,.68,0,{side:T.DoubleSide,map:weave,bumpMap:weave,bumpScale:.00024})
 const laceBack=pbr(0x232576,.78,0,{side:T.DoubleSide})
 function add(m,g){
   if(!parts.has(m))parts.set(m,[])
   parts.get(m).push(g)
 }
 function grid(mat,n,m,fn,sign=1){
   const xyz=[],uv=[],rgb=[],knit=[],faces=[]
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
     const [v,u=i/n,w=j/m,shade=1,f=1,a=0,b=0]=fn(i/n,j/m)
     xyz.push(v.x,v.y,v.z);uv.push(u,w)
     rgb.push(shade,shade,shade);knit.push(a,b,f)
     if(i<n&&j<m){
       const k=j*(n+1)+i,q=k+n+1
       if(sign===1)faces.push(k,k+1,q,k+1,q+1,q)
       else faces.push(k,q,k+1,q,q+1,k+1)
     }
   }
   const g=new T.BufferGeometry()
   const attrib=(name,arr,k)=>g.setAttribute(name,new T.Float32BufferAttribute(arr,k))
   attrib('position',xyz,3);attrib('uv',uv,2)
   if(mat===upper||mat===foam){attrib('color',rgb,3);attrib('knit',knit,3)}
   g.setIndex(faces);g.computeVertexNormals()
   add(mat,g)
 }
 function pipe(m,pts,r,div=pts.length*2){
   const track=new T.CatmullRomCurve3(pts)
   add(m,new T.TubeGeometry(track,div,r,7,false))
 }
 const along=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1)))
 // Stacked rocker. The outward heel flares and the two compression
 // ridges are modeled independently of the printed colour transition.
 const bands=[[0,.668],[.04,.788],[.1,.875],[.2,.953],[.36,1],[.52,.996],[.62,.99],[.73,.948],[.89,1],[.98,.969],[1,.929]]
 function section(x,k){
   const [t,b]=bands[k]
   const y=t<=.52?lerp(sole(x),split(x),t/.52):lerp(split(x),rim(x),(t-.52)/.48)
   const span=width(x)*(b+(k===7?.058*cos((x-214)/93):0))
   return [y,span]
 }
 for(const side of [1,-1]){
   grid(foam,172,bands.length-1,(u,t)=>{
     const x=11+929*u,[y,z]=section(x,Math.round(t*(bands.length-1)))
     const sx=clamp(x,25,912),sy=clamp(y,rim(sx)+5,sole(sx)-11)
     return [point(x,y,side*z),sx/962,1-sy/630,.72+.45*smoothstep(t,0,.4),1,x/81,y/81]
   },side)
 }
 grid(foam,172,6,(u,t)=>{
   const x=11+929*u,sx=clamp(x,31,905)
   return [point(x,rim(x),(.5-t)*1.858*width(x)),sx/962,1-(rim(sx)+7)/630,.85]
 })
 grid(soleInk,120,8,(u,t)=>{
   const x=11+929*u
   return [point(x,sole(x),(.5-t)*1.337*width(x))]
 },-1)
 for(const [start,end] of [[52,356],[563,930]]){
   grid(rubber,82,8,(u,v)=>{
     const x=lerp(start,end,u),y=sole(x)
     return [point(x,Math.min(y+1.2,525)-9*(2*v-1)**6,(v-.5)*width(x)*1.65)]
   })
 }
 const fit=(x,t,side)=>{
   const top=edge(x),a=t*pi*.5
   const X=x+heel(x)*sin(a)
   const H=lerp(rim(x)+4,top,sin(a))
   const W=gap(x)+(shaft(x)-gap(x))*cos(a)**.86+sin(t*pi)*shaft(x)*.099
   return {X,H,W,pt:point(X,H,side*W)}
 }
 for(const side of [1,-1]){
   grid(upper,168,31,(u,t)=>{
     const x=87+848*u,{X,H,pt}=fit(x,t,side)
     const sx=clamp(X,121,916)
     const sy=clamp(H,edge(sx)+12,rim(sx)-4)
     const stay=smoothstep(X,370,412)*(1-smoothstep(X,698,732))
     const fade=Math.max(smoothstep(t,.45,.94),stay*(1-smoothstep(H-edge(sx),32,51)))
     const shade=.84+.44*smoothstep(t,0,.32)-.15*smoothstep(t,.7,1)
     return [pt,sx/962,1-sy/630,shade,1-fade,x/71,t*2.91]
   },side)
   grid(midnight,130,8,(u,t)=>{
     const x=87+646*u
     return [point(x+heel(x),lerp(edge(x),rim(x)+8,t),side*gap(x)*(1-.28*sin(t*pi)))]
   },side)
   // The soft lining and its piping trace the ankle aperture.
   pipe(trim,along(65,u=>fit(87+646*u,1,side).pt),7.9,92)
   pipe(thread,along(50,u=>fit(91+603*u,.966,side).pt),1.55,82)
   pipe(shell,along(56,u=>fit(87+315*u,1,side).pt.clone().add(new T.Vector3(0,-14,-side*6))),11,60)
 }
 grid(midnight,34,8,(u,t)=>{
   const x=87+385*u
   return [point(x+heel(x),rim(x)-11,(1-2*t)*gap(x))]
 })
 // Floating padded tongue. The slight falloff at its edges leaves a shadow
 // under the upper binding instead of running the laces across a solid shoe.
 function tongue(x,q){
   const a=q*q
   const h=crown(x)+a*lerp(15,edge(x)-crown(x)+9,smoothstep(x,363,432))
   const w=gap(x)*(1.03-.34*(1-smoothstep(x,324,402)))
   return point(x,h,w*q)
 }
 grid(shell,84,20,(u,v)=>[tongue(325+408*u,1-v*2),u*5.85,v*1.59])
 for(const side of [-1,1]){
   pipe(trim,along(36,u=>tongue(327+375*u,side*.991)),4.8,52)
   pipe(thread,along(24,u=>tongue(340+128*u,side*.829)),1.48,28)
 }
 pipe(soleInk,along(27,v=>tongue(383,v*2-1)),3.72,32)
 pipe(pbr(0x36baaf,.56,.16),along(27,v=>tongue(400,v*1.68-.84)),2.8,32)
 // Embroidered keeper on the tongue with three narrow cross-stitches.
 const welt=pbr(0xc7cfef,.65,.12)
 for(let j=0;j<3;j++){
   pipe(welt,along(10,u=>tongue(409+5*j,lerp(-.28+j*.02,.26-j*.11,u))),1.54,12)
 }
 // Each coral loop passes under a separate flat lace. Its profile wraps
 // around the tongue with the top pass raised at every crossing.
 const eyes=[416,482,541,596,649,696]
 function ribbon(a,b,ha,hb,cross,layer){
   grid(layer?lace:laceBack,36,12,(u,v)=>{
     const a1=v*2*pi
     const pressure=sin(pi*u)
     const x=lerp(a,b,u)+9.45*cos(a1)+cross*3*pressure
     const side=lerp(ha,hb,u)
     const h=crown(x)+(edge(x)-crown(x)-2)*Math.pow(Math.abs(side),1.62)
     const y=h-7.3-(layer?9.4:1)*pressure+3*sin(a1)
     return [point(x,y,side*gap(x)),u*2,v*.36]
   },ha>0?1:-1)
 }
 for(const side of [-1,1]){
   for(let i=0;i<eyes.length;i++){
     const x=eyes[i],l=i===0?24:18
     const points=along(17,u=>{
       const x1=x+(u*2-1)*l
       const {pt}=fit(x1,.98-.275*sin(pi*u),side)
       pt.z+=side*2.9
       return pt
     })
     pipe(binding,points,3.9,20)
     pipe(soleInk,points.map(v=>v.clone().add(new T.Vector3(0,-2,side*-3.5))),4.7,20)
     if(i>0)ribbon(eyes[i-1],x,side,-side,side,side>0)
   }
 }
 ribbon(694,696,-1,1,0,true)
 ribbon(424,427,-1,1,0,true)
 // Keep both feet as independent, low-draw-call assemblies sharing the
 // same buffers. Three handles the winding of the mirrored last.
 for(const [mat,geos] of parts){
   const geometry=geos.length===1?geos[0]:mergeGeometries(geos)
   const node=mesh(shoe,geometry,mat,0,0,0)
   node.userData.imported=true
   node.name=mat===upper?'Knitted upper':mat===foam?'Sculpted midsole':mat===lace?'Woven laces':'Racer trim'
 }
 return shoe
}

export function makeRacers(image){
 const pair=new T.Group()
 pair.name='Running shoes'
 const right=buildShoe(image),left=right.clone()
 const scale=.304/929
 right.name='Right ASICS racer'
 right.position.set(-.049,0,.566)
 right.rotation.y=-2.681
 right.scale.setScalar(scale)
 left.name='Left ASICS racer'
 left.position.set(.017,0,.709)
 left.rotation.y=-2.539
 left.scale.set(scale,scale,-scale)
 pair.add(right,left)
 return pair
}
