// Hand-built room props. Scene units are metres. Custom surface grids keep
// the goggle seals, ribbon folds and leaves smooth at close viewing distances.
import * as T from './lib/three.module.min.js'
import {v,pi,put,mesh,pbr,ink,box,cylinder,quad,cord,ring,texture,generator} from './materials.js?v=548ed6a9738c'
const tau=pi*2, {sin,cos}=Math
function grid(parent,mat,n,m,at){
 const g=new T.PlaneGeometry(1,1,n,m)
 const {position,uv}=g.attributes
 for(let i=0;i<position.count;i++){
   const [x,y,z]=at(uv.getX(i),uv.getY(i))
   position.setXYZ(i,x,y,z)
 }
 g.computeVertexNormals()
 return mesh(parent,g,mat,0,0,0)
}
function disc(p,m,x,y,z,r,h){
 const d=cylinder(p,m,x,y,z,r,h)
 d.rotation.x=pi/2
 return d
}
function grain(c,w,h,count,seed){
 const random=generator(seed)
 for(let i=0;i<count;i++){
   c.fillStyle=random()<.5?'#fff0db33':'#1b080c45'
   c.fillRect(random()*w,random()*h,1+random()*1.32,.6+random())
 }
}
function rimText(c,text,step,y){
 for(let i=0;i<text.length;i++){
   c.save();c.rotate((i-(text.length-1)/2)*step)
   c.fillText(text[i],0,y);c.restore()
 }
}
function coin(){
 // A recessed blue enamel field with raised cast lettering and pyramid relief.
 const face=texture(768,768,(c,w,h)=>{
   c.translate(w/2,h/2)
   const wash=c.createLinearGradient(30,-355,-10,340)
   wash.addColorStop(0,'#244763');wash.addColorStop(.64,'#112639');wash.addColorStop(1,'#152737')
   c.fillStyle=wash;c.fillRect(-384,-384,768,768)
   const circle=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
   const sun=c.createLinearGradient(0,-103,0,64)
   sun.addColorStop(0,'#ffcc61');sun.addColorStop(1,'#e45724')
   circle(46,1,104,sun)
   for(let i=0;i<32;i++){
     c.save();c.translate(46,1);c.rotate(tau*i/32)
     c.fillStyle='#ffbd64';c.fillRect(114,-2,i%2?23:38,4);c.restore()
   }
   for(const [x,y,d] of [[-58,-82,218],[107,-32,173],[-173,36,97]]){
     c.fillStyle='#ffda86';c.beginPath();c.moveTo(x,y);c.lineTo(x-d,y+d);c.lineTo(x+1,y+d);c.fill()
     c.fillStyle='#bc6d32';c.beginPath();c.moveTo(x,y);c.lineTo(x-1,y+d);c.lineTo(x+d,y+d);c.fill()
     for(let j=18;j<d;j+=16){
       c.fillStyle='#733b1f4a';c.fillRect(x-j,y+j,j*2,2)
     }
   }
   c.strokeStyle='#5ac4c9';c.lineWidth=6
   for(let j=0;j<2;j++){
     c.beginPath()
     for(let x=-248+j*12;x<248-j*12;x+=3)c.lineTo(x,149+j*14+sin(x/14)*5)
     c.stroke()
   }
   const gold=c.createLinearGradient(-160,-315,48,324)
   for(const [at,col] of [[0,'#ffe7a5'],[.36,'#ffcc72'],[.59,'#fff4cc'],[1,'#f5bc62']])gold.addColorStop(at,col)
   c.textAlign='center';c.fillStyle=gold
   c.shadowColor='#03080d';c.shadowOffsetY=4;c.shadowBlur=3
   c.font='900 67px Arial,sans-serif';c.fillText('70.3',0,-174)
   c.font='bold 71px Arial,sans-serif';c.fillText('EGYPT',0,239)
   c.font='bold 45px Arial,sans-serif';c.fillText('2026',0,290)
   c.font='900 48px Arial,sans-serif'
   rimText(c,'IRONMAN',.154,-299);rimText(c,'FINISHER',-.143,343)
   c.shadowColor='transparent'
   for(let j=0;j<2;j++)for(let i=-5;i<=5;i++){
     const a=i*.115+j*pi
     circle(cos(a)*325,sin(a)*325,i===0?9:4.3,'#efbe6c')
   }
   c.translate(-384,-384);grain(c,w,h,15000,527)
 })
 return pbr(0xffffff,.33,.42,{map:face,bumpMap:face,bumpScale:.00042,envMapIntensity:1.7})
}
function reverse(){
 // Dark, recessed cuts in brushed brass. Distances are the nominal courses.
 const stamp=texture(768,768,(c,w,h)=>{
   const brass=c.createLinearGradient(0,74,695,580)
   for(const [at,col] of [[0,'#b77638'],[.34,'#ffde94'],[.68,'#d7974d'],[1,'#ffe6a9']])brass.addColorStop(at,col)
   c.fillStyle=brass;c.fillRect(0,0,w,h)
   const rnd=generator(199)
   for(let i=0;i<2200;i++){
     c.fillStyle=i%2?'#fff6df18':'#632b1214'
     c.fillRect(rnd()*960-192,rnd()*h,28+rnd()*220,.75)
   }
   grain(c,w,h,13000,128)
   c.translate(384,384)
   c.strokeStyle=c.fillStyle='#252325';c.lineCap=c.lineJoin='round'
   c.shadowColor='#fff2c4';c.shadowOffsetY=2
   function line(weight,x,y,...points){
     c.beginPath();c.moveTo(x,y);c.lineWidth=weight
     for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
     c.stroke()
   }
   function circle(x,y,r,weight){
     c.beginPath();c.arc(x,y,r,0,tau)
     if(weight){c.lineWidth=weight;c.stroke()}else c.fill()
   }
   circle(0,0,346,4);circle(0,0,278,4)
   for(const side of [-1,1])for(let j=-6;j<=11;j++){
     c.save();c.rotate(side*(j*.089+.13))
     line(4,294*side,0,(j%3?308:327)*side,0)
     c.restore()
   }
   c.textAlign='center';c.font='bold 48px Arial,sans-serif'
   rimText(c,'IRONMAN 70.3',.136,-294);rimText(c,'EGYPT',-.158,330)
   c.font='900 55px Arial,sans-serif';c.fillText('FINISHER',0,-145)
   line(4,-177,-119,177,-119)
   // Three cut pictograms share a baseline above their course lengths.
   circle(-141,-42,13)
   line(14,-211,-15,-168,-44,-206,-75,-228,-57)
   for(const y of [-6,15]){
     c.beginPath();c.lineWidth=8
     for(let i=-54;i<=54;i++)c.lineTo(-175+i,y+6*cos(i*pi/18))
     c.stroke()
   }
   circle(-39,-4,24,7);circle(39,-4,24,7);circle(16,-78,12)
   line(12,3,-61,-20,-39,3,-23,-5,13)
   line(10,3,-61,20,-39,31,-39)
   line(7,39,-4,26,-36)
   circle(198,-81,13)
   line(16,185,-49,166,-22,202,-11,218,16)
   line(14,166,-22,150,7,122,-4)
   line(11,148,-45,166,-62,205,-35,224,-51)
   for(const x of [-88,88])line(3,x,-69,x,107)
   for(const [x,leg,km] of [[-175,'SWIM','1.9'],[0,'BIKE','90'],[175,'RUN','21.1']]){
     c.font='bold 32px Arial,sans-serif';c.fillText(leg,x,63)
     c.font='900 44px Arial,sans-serif';c.fillText(km+' km',x,115,134)
   }
   // Echo the sun and Red Sea on the enamel side.
   for(let j=-4;j<=4;j++){
     c.save();c.translate(0,213);c.rotate(j*pi/8)
     line(5,0,-42,0,j%2?-54:-64);c.restore()
   }
   c.beginPath();c.arc(0,213,31,pi,tau);c.fill()
   line(6,-86,229,86,229);line(5,-52,244,52,244)
 })
 return pbr(0xffffff,.43,.54,{map:stamp,bumpMap:stamp,bumpScale:.00034,envMapIntensity:1.37})
}
function lanyard(){
 const ribbon=texture(192,1536,(c,w,h)=>{
   c.fillStyle='#172d45';c.fillRect(0,0,w,h)
   for(const x of [6,w-30]){
     c.fillStyle='#dd4a33';c.fillRect(x,0,24,h)
     c.fillStyle='#fcce82';c.fillRect(x+10,0,4,h)
   }
   c.save();c.translate(w/2,h/2);c.rotate(-pi/2);c.textAlign='center'
   c.font='900 88px Arial,sans-serif';c.fillStyle='#fcf0dc'
   c.fillText('IRONMAN  70.3',-260,31)
   c.fillStyle='#ffad64';c.fillText('EGYPT',323,31)
   for(const x of [536,574,612]){
     c.beginPath();c.moveTo(x-33,-46);c.lineTo(x+6,-46);c.lineTo(x+28,45);c.lineTo(x-12,45);c.fill()
   }
   c.restore()
   for(let y=0;y<h;y+=4){
     c.fillStyle='#05030746';c.fillRect(0,y,w,1)
     c.fillStyle='#fff0e332';c.fillRect(0,y+1,w,1)
   }
   for(let x=0;x<w;x+=7){c.fillStyle='#ecdfcd26';c.fillRect(x,0,1,h)}
 })
 return pbr(0xffffff,.86,0,{map:ribbon,bumpMap:ribbon,bumpScale:.00007,side:T.DoubleSide})
}
function goggles(parent,rubber,brass){
 const seal=pbr(0x2b3641,.36,.14)
 // A curved polar lens with a wider temple than nose. Color bands simulate
 // mirrored multilayer coatings. Real environment reflections follow the eye.
 const coat=texture(512,256,(c,w,h)=>{
   const g=c.createLinearGradient(6,0,45,h)
   for(const [x,col] of [[0,'#1b3456'],[.14,'#37719d'],[.31,'#39ebf1'],[.42,'#0693d5'],[.61,'#224693'],[.88,'#50296c'],[1,'#812958']])g.addColorStop(x,col)
   c.fillStyle=g;c.fillRect(0,0,w,h)
 })
 const mirror=pbr(0xffffff,.115,.6,{map:coat,envMapIntensity:2.55})
 const set=put(parent,new T.Group(),.154,-.039,.007)
 set.rotation.z=.078
 for(const s of [-1,1]){
   const lens=put(set,new T.Group(),s*.034,0,0)
   lens.rotation.set(-.08,s*.23,s*.117)
   const lensPoint=(u,k,z)=>{
     const a=u*tau, b=1-.075*s*cos(a)+.044*sin(a*2)*s
     return [.0305*k*cos(a)*b,.0204*k*sin(a)*(1+.14*s*cos(a)),z]
   }
   // Sweep the cross section of the gasket and the sculpted outer shroud.
   const rim=(mat,shape)=>grid(lens,mat,40,shape.length-1,(u,t)=>{
     const [k,z]=shape[Math.round(t*(shape.length-1))]
     return lensPoint(1-u,k,z)
   })
   rim(seal,[[.95,.006],[1.16,.001],[1.2,-.003],[1.19,-.005],[1.10,-.006],[.88,-.003],[.82,.004]])
   rim(rubber,[[.81,.023],[.93,.021],[1.03,.014],[1.07,.008],[1.06,.004],[.93,.001]])
   rim(brass,[[.817,.0237],[.859,.0233],[.894,.02225]])
   const pane=grid(lens,mirror,40,9,(u,t)=>lensPoint(u,.835*(1-t),.023+.007*t*(2-t)))
   const {position,uv}=pane.geometry.attributes
   for(let j=0;j<position.count;j++)uv.setXY(j,.5+position.getX(j)/.056,.5+position.getY(j)/.037)
   box(lens,rubber,.031*s,0,.012,.016,.012,.007,.002)
   box(lens,seal,.0375*s,0,.013,.005,.014,.008,.002)
   disc(lens,brass,.031*s,0,.016,.0016,.001)
   // Split elastic loop from buckle to spring-loaded wall peg.
   for(const j of [-1,1]){
     const band=cord(parent,rubber,[
       [.154+.071*s,-.037+.005*s,.013],[.154+.071*s,-.018+.005*s,.016],
       [.154+(.056+j*.008)*s,.032,.013],[.154+(.034+j*.006)*s,.100,.016],
       [.154+.012*s,.151,.017+j*.004],[.154+.007*s,.160,.017+j*.004],[.154,.162,.017+j*.004]
     ],.0021)
     band.name='Split silicone head strap'
   }
   box(parent,seal,.154+.069*s,-.011+.005*s,.016,.008,.013,.008,.002).rotation.z=.20*s
 }
 cord(set,rubber,[[-.010,0,.021],[-.006,.002,.025],[0,.004,.028],[.006,.002,.025],[.010,0,.021]],.0032)
}
function medallion(group,brass,bronze,contact){
 // The ribbon pivots at the wall peg. Only the disc turns on the swivel
 // under the buckle, so the lanyard keeps its printed side facing out.
 const peg=put(group,new T.Group(),0,.258,.015)
 const strap=lanyard()
 for(const s of [-1,1])grid(peg,strap,8,32,(u,t)=>{
   const width=.032*(1-.18*Math.pow(t,5))
   const x=(u-.5)*width+s*.022*sin(t*pi)*(1+t*.29)+s*.007*t
   const y=.018+.246*t+.003*(u-.5)*s*sin(t*pi)
   const z=.013+.006*sin(t*5+s)*sin(t*pi)+.003*sin(pi*u)+s*.0033
   return [x,y-.258,z-.015]
 })
 const clasp=put(peg,new T.Group(),0,-.242,0)
 box(clasp,brass,0,.002,.003,.040,.004,.005,.001)
 for(const x of [-.018,.018])box(clasp,brass,x,.006,0,.004,.012,.007,.001)
 box(clasp,brass,0,.010,-.004,.040,.004,.005,.001)
 cylinder(clasp,bronze,0,-.003,0,.004,.011)
 cylinder(clasp,brass,0,-.003,0,.005,.002)
 const medal=put(clasp,new T.Group(),0,-.068,0)
 medal.name='Finisher medal'
 medal.rotation.z=.036
 disc(medal,bronze,0,0,0,.06155,.008)
 // A reeded edge catches the light as the two faces pass through profile.
 grid(medal,bronze,384,1,(u,t)=>{
   const a=u*tau,r=.062+.00022*cos(96*a)
   return [r*cos(a),r*sin(a),.0066*(t-.5)]
 })
 for(const s of [1,-1]){
   ring(medal,brass,0,0,s*.0034,.060,.0024)
   ring(medal,bronze,0,0,s*.0046,.0545,.00067)
   const face=mesh(medal,new T.CircleGeometry(.058,88),s>0?coin():reverse(),0,0,s*.00426)
   if(s<0)face.rotation.y=pi
 }
 peg.traverse(o=>{
   if(o.isMesh)o.userData.imported=o.userData.inkShadow=true
 })
 let lift=0,turn=0
 return {update(dt,inspecting,flip,reduced){
   const nextLift=inspecting?1:0,nextTurn=inspecting&&flip?1:0
   if((lift===nextLift&&turn===nextTurn)||(!reduced&&dt<=0))return false
   const approach=(value,target,step)=>reduced?target:value+T.MathUtils.clamp(target-value,-step,step)
   lift=approach(lift,nextLift,dt*1.7)
   turn=approach(turn,nextTurn,dt*1.95)
   const reach=T.MathUtils.smoothstep(lift,0,1)
   peg.rotation.x=-.244*reach
   clasp.rotation.x=.169*reach
   // Keep enough clearance for the rim, even on a quick open/flip/close.
   medal.rotation.y=pi*T.MathUtils.smoothstep(turn,0,1)*T.MathUtils.smoothstep(reach,.39,.85)-.012*reach
   medal.rotation.z=.036*(1-reach)
   contact.material.opacity=1-.94*reach
   return true
 }}
}
export function medalAndGoggles(scene,register){
 const group=put(scene,new T.Group(),1.866,1.344,-1.49)
 group.name='Race keepsakes';group.scale.setScalar(1.39)
 const bronze=pbr(0xc18449,.315,.76,{envMapIntensity:1.65})
 const brass=pbr(0xf3c276,.23,.81,{envMapIntensity:1.75})
 const rubber=pbr(0x101621,.48,.08)
 for(const [x,y] of [[0,.258],[.154,.152]]){
   disc(group,bronze,x,y,-.016,.017,.005)
   disc(group,rubber,x,y,.004,.008,.041)
   disc(group,brass,x,y,.026,.012,.006)
   disc(group,bronze,x,y,.029,.0089,.0018)
   disc(group,rubber,x,y,.030,.002,.001)
 }
 goggles(group,rubber,brass)
 // Keep the hooks and goggles in contact when the medal lifts off the wall.
 wallShadow(group,false)
 group.userData.medallion=medallion(group,brass,bronze,wallShadow(group,true))
 register('race',group)
}
function wallShadow(group,movable){
 const map=texture(384,512,(c,w,h)=>{
   c.scale(w/.36,h/.48);c.translate(.101,.305);c.scale(1,-1)
   c.fillStyle=c.strokeStyle='#120b07'
   c.lineCap='round'
   for(const [blur,alpha] of [[23,.35],[10,.29],[6,.19]]){
     c.save();c.shadowOffsetX=420;c.shadowOffsetY=3;c.shadowColor='#160901';c.shadowBlur=blur
     c.globalAlpha=alpha;c.translate(-420*.36/w,0)
     for(const [x,y,r] of movable?[[0,-.052,.063]]:[[.154,.152,.018],[0,.258,.018]]){
       c.beginPath();c.arc(x,y,r,0,tau);c.fill()
     }
     if(!movable){c.beginPath();c.ellipse(.154,-.04,.067,.024,0,0,tau);c.fill()}
     for(const s of [-1,1]){
       c.lineWidth=movable?.033:.006;c.beginPath()
       if(movable){c.moveTo(s*.007,.255);c.quadraticCurveTo(s*.045,.155,0,.016)}
       else{c.moveTo(.154,.157);c.lineTo(.154+s*.067,-.035)}
       c.stroke()
     }
     c.restore()
   }
 })
 const ao=quad(group,ink(0xffffff,{map,transparent:true,depthWrite:false}),.079,.065,-.0176,.36,.48)
 ao.renderOrder=1
 return ao
}

function oakBoard(){
 const random=generator(2041)
 const veneer=texture(768,384,(c,w,h)=>{
   const bg=c.createLinearGradient(0,0,0,h)
   bg.addColorStop(0,'#55372f');bg.addColorStop(.54,'#774838');bg.addColorStop(1,'#53382c')
   c.fillStyle=bg;c.fillRect(0,0,w,h)
   for(let i=0;i<1850;i++){
     const x=random()*w,y=random()*h
     c.lineWidth=random()*1.2+.45
     c.strokeStyle=random()>.55?'#2d18102d':'#eba26721'
     c.beginPath();c.moveTo(x,y)
     c.bezierCurveTo(x-150,y+sin(y/9)*7,x-400,y-3,x-w*random(),y+random()*3)
     c.stroke()
   }
   grain(c,w,h,21000,28)
 })
 return pbr(0xffffff,.48,.02,{map:veneer,bumpMap:veneer,bumpScale:.00016})
}
function editions(){
 const palette=[
   ['#173239','#dfbd73'],['#bbad8d','#211c1a'],['#3b2320','#dcc591'],['#a2492c','#f3dac1'],
   ['#24374a','#b9d2cf'],['#312c34','#dbb67e'],['#685344','#cfc7af'],['#84704a','#281d1a'],
   ['#25282d','#e5e1cf'],['#d7c9ac','#5a281a'],['#4a5343','#dbdcbb'],['#31414c','#daa558']
 ]
 const titles=['Pattern Recognition','Linear Algebra','Computer Systems','Deep Learning','Numerical Methods','The Silk Roads',
  'Signal Processing','Endurance','Machine Learning','Algorithms','The Art of Running','Astana',
  'Designing Data-Intensive Applications','Probability','Reinforcement Learning','Artificial Intelligence',
  'Neural Networks','Statistics','Speech Processing','Computer Vision','Physics','Kazakh Literature','Electronics','The Marathon']
 const random=generator(744)
 // A single atlas keeps different bindings in one batch.
 const bindings=texture(1536,1536,(c,w,h)=>{
   for(let j=0;j<24;j++){
     c.save();c.translate((j%12)*128,Math.floor(j/12)*768)
     const [cloth,foil]=palette[(j*5+Math.floor(j/12)*7)%12]
     c.fillStyle=cloth;c.fillRect(0,0,128,768)
     c.fillStyle=foil;c.fillRect(39,671,50,4)
     if(j%3===0){
       for(const y of [52,70,625,642])c.fillRect(12,y,104,4)
     }else if(j%3===1){
       c.fillStyle='#0d12174f';c.fillRect(0,40,128,274)
       c.fillStyle=foil;c.fillRect(17,311,94,4)
     }
     c.beginPath();c.arc(64,706,14,0,tau);c.strokeStyle=foil;c.lineWidth=3;c.stroke()
     c.save();c.translate(65,94);c.rotate(pi/2);c.textBaseline='middle'
     c.font=j%2?'700 43px Georgia,serif':'bold 44px Arial,sans-serif'
     c.fillText(titles[j],0,0,495);c.restore()
     const shadow=c.createLinearGradient(0,0,128,0)
     for(const [x,col] of [[0,'#160b09a9'],[.12,'#160b0914'],[.32,'#fff3c717'],[.65,'#40201003'],[.92,'#40201032'],[1,'#160b09ac']])shadow.addColorStop(x,col)
     c.fillStyle=shadow;c.fillRect(0,0,128,768)
     for(let k=0;k<160;k++){
       c.fillStyle=random()<.5?'#ffffff0d':'#0d010c21'
       c.fillRect(4+random()*120,random()*768,.67,225)
     }
     c.restore()
   }
   grain(c,w,h,41000,693)
 })
 return pbr(0xffffff,.65,.014,{map:bindings})
}
function bookBlock(shelf,cloth,pages,index,x,y,z,width,height,depth,tilt=0){
 const book=put(shelf,new T.Group(),x,y,z)
 book.rotation.z=tilt
 const w=width/2,h=height/2,d=depth/2
 box(book,pages,0,0,-.0015,width-.005,height-.008,depth-.005)
 const skin=(item,spine=false)=>{
   const {uv}=item.geometry.attributes
   for(let k=0;k<uv.count;k++){
     const u=spine?.02+uv.getX(k)*.96:.184
     const t=spine?.01+uv.getY(k)*.98:.965
     uv.setXY(k,((index%12)+u)/12,(1-Math.floor(index/12)+t)/2)
   }
 }
 for(const s of [-1,1])skin(box(book,cloth,s*(w-.0011),0,-.0006,.0021,height,depth))
 skin(grid(book,cloth,8,1,(u,t)=>[(u-.5)*width,(2*t-1)*h,d-.002+.004*sin(pi*u)]),true)
}
function ceramic(plant){
 const clay=texture(768,384,(c,w,h)=>{
   const rnd=generator(12)
   c.fillStyle='#b86843';c.fillRect(0,0,w,h)
   for(let i=0;i<440;i++){
     c.fillStyle=rnd()>.53?'#fbba7f24':'#68351b1e'
     c.fillRect(0,i*.88,w,rnd()*2)
   }
   grain(c,w,h,23600,11)
 })
 const pot=pbr(0xffffff,.84,0,{map:clay,bumpMap:clay,bumpScale:.00036})
 const taper=[[.06,0],[.07,.001],[.075,.004],[.076,.007],[.083,.052],[.095,.126],
    [.101,.128],[.104,.131],[.104,.155],[.103,.157],[.101,.159],[.095,.159],[.093,.157],[.093,.127]]
 const profile=points=>mesh(plant,new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),56),pot,0,0,0)
 profile(taper)
 cylinder(plant,pbr(0x261811,.97,.01),0,.138,0,.092,.009)
}
function foliage(plant){
 const random=generator(562)
 const leafMap=texture(384,512,(c,w,h)=>{
   const base=c.createLinearGradient(0,0,w,0)
   for(const [x,col] of [[0,'#526238'],[.35,'#6a7a36'],[.48,'#3f571d'],[.5,'#acc467'],[.53,'#637d2d'],[.85,'#708334'],[1,'#52642a']])base.addColorStop(x,col)
   c.fillStyle=base;c.fillRect(0,0,w,h)
   for(let j=0;j<24;j++)for(const side of [-1,1]){
     const y=50+21*j+5*random()
     c.lineWidth=1+random()*2;c.strokeStyle=j%3?'#cbd16c33':'#f8f2a65e'
     c.beginPath();c.moveTo(w/2,y)
     c.bezierCurveTo(w/2+side*71,y-89,w/2+side*132,y-20,w/2+side*202,y-124)
     c.stroke()
   }
   grain(c,w,h,8800,127)
 })
 const green=pbr(0xffffff,.53,0,{map:leafMap,bumpMap:leafMap,bumpScale:.00015,vertexColors:true,side:T.DoubleSide})
 const midrib=pbr(0x495326,.77,.015)
 const shades=[0xb2bc86,0x859871,0xf5e8a0,0xa8b595,0xd5dfab].map(col=>new T.Color(col))
 function leaf(parent,size,tint){
   const {geometry}=grid(parent,green,6,10,(u,t)=>{
     const side=(u*2-1),s=Math.abs(side)
     const radius=sin(pi*t)**.57*(1.18-.53*t)
     // Heart-shaped base, raised vein and natural droop at the pointed tip.
     return [size*side*radius*.4,size*(t-.18*s*radius*(1-t)),size*(-.43*t*t+.12*s*radius+.018*sin(18*t+side)*s)]
   })
   const pos=geometry.attributes.position
   const colors=new T.Float32BufferAttribute(new Float32Array(pos.count*3),3)
   for(let i=0;i<pos.count;i++){
     const k=.68+.32*geometry.attributes.uv.getY(i)
     colors.setXYZ(i,tint.r*k,tint.g*k,tint.b*k)
   }
   geometry.setAttribute('color',colors)
 }
 for(let j=0;j<9;j++){
   const path=[]
   const angle=[.15,.53,.92,1.48,1.88,2.11,2.36,.761,.99][j]
   const length=[.47,.75,.41,.55,.29,.33,.22,.286,.16][j]
   const n=Math.ceil(4+length*9)
   for(let i=0;i<=n;i++){
     const t=i/n,sweep=.08*sin(j*7+t*4)
     const spread=(.13+.33*length)*sin(1.91*t)
     const x=cos(angle+sweep)*spread+.014*sin(t*6+j)
     const y=.136+.153*sin(pi*t*.89)-length*t*t
     const z=sin(angle+sweep)*spread
     path.push([x,y,z])
     if(i<2)continue
     const side=i%2===0?1:-1
     const joint=put(plant,new T.Group(),x,y,z)
     joint.rotation.order='YXZ'
     joint.rotation.set(-.47+random()*.76,angle*.44+random()*1.4-1,side*(.53+t*1.98+random()*.44))
     leaf(joint,.078+random()*.058,shades[(i*2+j)%shades.length])
   }
   cord(plant,midrib,path,.0026)
 }
}
// The shelf and its contents are batched in world space. Use the shelf
// heights for soft occlusion under the boards and in the back corners.
const boards=[.14,.48,.85,1.22,1.62,1.98]
function shelfLight(mat){
 mat.customProgramCacheKey=()=>'shelf-occlusion'
 mat.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 shelfPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nshelfPos=(modelMatrix*vec4(position,1.)).xyz;')
   shader.fragmentShader='varying vec3 shelfPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     float heightGap=1.;
     ${boards.map(y=>'heightGap=min(heightGap,abs(shelfPos.y-'+y+'));').join('\n')}
     float sideGap=.345-abs(shelfPos.x+1.88);
     float inset=smoothstep(.0,.047,-.591-shelfPos.z);
     float depthLight=smoothstep(-.838,-.604,shelfPos.z);
     float gap=smoothstep(.015,.076,heightGap)*smoothstep(-.01,.07,sideGap);
     outgoingLight*=mix(1.,(.36+.64*depthLight)*(.31+.69*gap),inset);
     #include <opaque_fragment>`)
 }
}
export function books(scene){
 const shelf=put(scene,new T.Group(),-1.88,0,-.726)
 shelf.name='Walnut bookcase'
 const wood=oakBoard(),cloth=editions(),pages=pbr(0xd8cbac,.82,0)
 const backing=pbr(0x281815,.8,0)
 const random=generator(1193)
 for(const mat of [wood,cloth,pages])shelfLight(mat)
 for(const y of boards)box(shelf,wood,0,y,0,y===1.98?.75:.69,.031,.27,.0028)
 // The top bay is open on the window side for the trailing vine.
 box(shelf,wood,-.36,.98225,0,.03,1.9645,.27,.002)
 box(shelf,wood,.36,.81775,0,.03,1.6355,.27,.002)
 box(shelf,wood,.36,1.800,-.097,.03,.329,.053,.002)
 box(shelf,backing,0,1,-.137,.73,2,.026)
 let edition=0
 for(const [i,y] of boards.slice(0,-1).entries()){
   const floor=y+.0155
   let x=-.343
   if(i===1||i===3){
     let y0=floor
     for(let k=0;k<5;k++){
       const w=.028+random()*.014
       bookBlock(shelf,cloth,pages,edition++%24,x+.136+random()*.017,y0+w/2,.019,w,.256-k*.012,.185,pi/2)
       y0+=w
     }
     x=-.045
   }
   const end=i===4?.052:.333
   while(x<end-.04){
     const w=.026+random()*.028
     const h=.209+random()*.075
     const lean=(x+w+.065>=end&&x+w<end-.04)?-.127:0
     bookBlock(shelf,cloth,pages,edition++%24,x+w/2-(lean?h*.5*lean:0),floor+h/2,.006+random()*.015,w,h,.17+random()*.036,lean)
     x+=w+.0016+(lean?.041:0)
   }
 }
 // Run the grain along the long edge of the uprights.
 for(const board of shelf.children){
   if(board.material!==wood||board.geometry.parameters.height<.3)continue
   const {position,uv}=board.geometry.attributes
   for(let i=0;i<uv.count;i++){
     uv.setXY(i,.5+position.getY(i)*.5,.5+position.getZ(i)*2+position.getX(i))
   }
 }
 const plant=put(shelf,new T.Group(),.217,1.6355,.029)
 ceramic(plant);foliage(plant)
}
