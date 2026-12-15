import {mainRows,navigation,dials} from './keys.js?v=14a9acd2c36c'
import {page, heightAt} from './journal.js?v=f73f943dc861'
import {pageInk} from './ink.js?v=d969555a3960'
import * as THREE from './lib/three.module.min.js'
import { RoundedBoxGeometry } from './lib/RoundedBoxGeometry.js'

// Tabletop objects are drafted in millimetres, and scaled to metres as a unit.
const PI=Math.PI, half=PI/2, tau=PI*2, vec=(...v)=>new THREE.Vector3(...v)
const paint=(color,roughness=.64,metalness=0,more={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...more})
const warmMetal=()=>paint(0xc59a54,.28,.64)
function part(parent,shape,mat,x=0,y=0,z=0){
  const obj=shape ? new THREE.Mesh(shape,mat) : new THREE.Group()
  obj.position.set(x,y,z)
  if(parent) parent.add(obj)
  return obj
}
const group=(p,x,y,z)=>part(p,null,null,x,y,z)
function start(label){
  const g=group()
  g.name=label
  g.scale.setScalar(.001)
  return g
}
const block=(p,m,x,y,z,w,h,d,r=1,segments=2)=>part(p,new RoundedBoxGeometry(w,h,d,segments,r),m,x,y,z)
function round(p,m,x,y,z,r,h,rb=r,steps=40){
  return part(p,new THREE.CylinderGeometry(r,rb,h,steps),m,x,y,z)
}
function rod(p,m,x,y,z,r,len,rb=r) {
  const o=round(p,m,x,y,z,r,len,rb,32)
  o.rotation.z=-half
  return o
}
function tube(p,m,points,r,n=24){
  const path=new THREE.CatmullRomCurve3(points.map(a=>vec(...a)))
  return part(p,new THREE.TubeGeometry(path,n,r,10,false),m)
}
function texture(w,h,draw) {
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d')
  c.lineCap='round';c.lineJoin='round'
  draw(c,w,h)
  const t=new THREE.CanvasTexture(canvas)
  t.colorSpace=THREE.SRGBColorSpace
  t.anisotropy=4
  return t
}
function noise(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
// Red holds the stipple height, green the local roughness. Mip filtering
// blends this down to a satin finish at the main room's viewing distance.
function stipple(){
  const size=128,data=new Uint8Array(size*size*2),rng=noise(4120)
  for(let i=0;i<data.length;i+=2){
    const grain=rng()+rng()-1
    data[i]=128+grain*120
    data[i+1]=218-grain*24+(rng()-.5)*22
  }
  const tile=new THREE.DataTexture(data,size,size,THREE.RGFormat)
  tile.wrapS=tile.wrapT=THREE.RepeatWrapping
  tile.magFilter=THREE.LinearFilter
  tile.minFilter=THREE.LinearMipmapLinearFilter
  tile.generateMipmaps=true
  tile.needsUpdate=true
  return tile
}
const grain=stipple()
export function satin(color,roughness,metalness=0,bumpScale=.12){
  return paint(color,roughness,metalness,{bumpMap:grain,roughnessMap:grain,bumpScale})
}
function speckle(c,w,h,col,n,size,seed=2003){
  const rnd=noise(seed)
  c.fillStyle=col
  for(let i=0;i<n;i++){
    c.beginPath()
    c.arc(rnd()*w,rnd()*h,.25+rnd()**3*size,0,tau)
    c.fill()
  }
}

function foreEdge(){
  const paper=texture(512,128,(c,w,h)=>{
    const rng=noise(1734)
    c.fillStyle='#d7b789';c.fillRect(0,0,w,h)
    for(let j=0;j<21;j++){
      const y=j*6.25
      c.fillStyle='rgba(117,73,35,'+(.19+rng()*.5)+')'
      c.fillRect(0,y,w,1+rng()*1.9)
      c.fillStyle='rgba(255,244,213,'+(.38+rng()*.36)+')'
      c.fillRect(0,y+3,w,1+rng()*2)
    }
    const shade=c.createLinearGradient(0,0,0,h)
    shade.addColorStop(0,'#fff5d687');shade.addColorStop(.14,'#ffedc400')
    shade.addColorStop(.72,'#61320a00');shade.addColorStop(1,'#41261290')
    c.fillStyle=shade;c.fillRect(0,0,w,h)
    speckle(c,w,h,'#52220b2f',1100,.7)
  })
  return paint(0xffffff,.88,0,{map:paper})
}

// Thick, splayed book block with a curved valley at the sewn binding.
export function makeNotebook(){
  const p=start('Work journal'),leaves=[]
  const leather=paint(0x39241c,.59), trim=paint(0x301b17,.5)
  block(p,leather,0,2.4,0,332,4.8,235,2)
  block(p,trim,0,2,0,12,3.5,246,1.4)
  const ribbon=block(p,paint(0x943c22,.77),7,4.7,120,9,1.4,30,.5)
  ribbon.rotation.order='YXZ';ribbon.rotation.y=.17;ribbon.rotation.x=.21
  const paper=foreEdge()
  const height=heightAt
  for(const sign of [-1,1]){
    for(let i=0;i<6;i++){
      const width=page.width+3.4-i*.62, depth=229.8-i*.83
      const geometry=new THREE.BoxGeometry(width,2,depth,42,1,2)
      // Distribute segments along the horizontal axis to make the spine soft.
      const att=geometry.getAttribute('position')
      for(let j=0;j<att.count;j++){
        const x=att.getX(j),u=.5+sign*x/width
        const f=(i+(att.getY(j)>0?1:0))/6
        const z=att.getZ(j)
        const bend=Math.max(0,Math.abs(z)-depth/2+5)*Math.max(0,1-(1-u)*width/8)
        const edge=Math.max(0,Math.abs(z)-depth*.5+1)
        const wave=.16*edge*Math.sin(u*21+i*.8)
        att.setXYZ(j,x-sign*.68*bend,4.55+f*(12.5+height(u)),z+wave)
      }
      geometry.computeVertexNormals()
      part(p,geometry,paper,sign*width/2,0,0)
    }
    // Dense upper signature includes the visible fore edge.
    const w=page.width,d=page.depth,h=1.25
    const top=new THREE.BoxGeometry(w,h,d,72,1,44)
    const pos=top.getAttribute('position')
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i)
      const u=.5+sign*x/w
      const corner=Math.max(0,Math.abs(z)-d/2+6)
      pos.setXYZ(i,x-sign*Math.max(0,1-(1-u)*w/7)*corner*.68, pos.getY(i)+height(u),z)
    }
    top.computeVertexNormals()
    const small=globalThis.matchMedia?.('(pointer:coarse), (max-width: 600px)').matches
    const map=texture(small?1000:1500,small?1400:2100,()=>{})
    map.anisotropy=8
    const ink=paint(0xedd3ab,.98,0,{map})
    leaves.push(map)
    const uv=top.getAttribute('uv'),normal=top.getAttribute('normal')
    for(let j=0;j<uv.count;j++){
      if(normal.getY(j)<.5)uv.setXY(j,.7,.98)
    }
    const shell=part(p,top,ink,sign*w/2,18-h/2,0)
    shell.name=sign===1?'Journal notes':'Work index'
  }
  // A wire clip hugs the slightly curved outer corner and wraps around the first few sheets.
  const metal=paint(0xba8a50,.30,.74)
  const wire=[[11,-2,13],[10,-2,-1],[9,1,-2],[9,1,18],[9.8,1,22],[13.2,1,23.5],
    [16.8,1,22],[17.1,1,18],[15.8,1,-1],[15.2,-1,-2],[14,-2,0],[14,-2,21]]
  const path=[]
  for(let j=1;j<wire.length;j++){
    const [x,y,z]=wire[j-1], [a,b,c]=wire[j]
    const n=Math.ceil(Math.hypot(a-x,b-y,c-z)/3)
    for(let i=0;i<n;i++){
      const u=(x+(a-x)*i/n)*.9
      path.push([u-page.width,18+height(1-u/page.width)+(y+(b-y)*i/n)*.7,z+(c-z)*i/n-112.5])
    }
  }
  tube(p,metal,path,.51,64)
  const dark=paint(0x171921,.22,.24),gold=warmMetal()
  const pen=group(p,81,37.6,75)
  pen.rotation.y=.186;pen.scale.setScalar(.927)
  // Taper and roll the barrel edges to catch the lamp's specular strip.
  const turned=(mat,section)=>{
    const shape=new THREE.LatheGeometry(section.map(([x,r])=>new THREE.Vector2(r,x)),30)
    part(pen,shape,mat).rotation.z=-half
  }
  turned(dark,[[-58,0],[-58,5],[-57,5.7],[-49,5.8],[-34,5.6],[-25,5.82],[8,6],[8.8,6.42],[62,6.45],[67,6],[70,4.5],[70,0]])
  turned(gold,[[-74.5,0],[-74,.78],[-72.3,1.05],[-59,5.46],[-57,5.65]])
  for(const x of [-53,-50,8,11.4,65.4])rod(pen,gold,x,0,0,x<0?6.02:x>60?6.46:6.7,x===8?2.4:1.12)
  turned(gold,[[67.8,5.98],[69.5,5.12],[70.9,3.35],[71.4,0]])
  tube(pen,gold,[[63,5,1],[60,7.7,1],[55,8,1],[24,7.4,1],[21,6.8,1]],1,10)
  // The pen's soft contact shadow is already on the page, including the tapered nib.
  pen.traverse(node=>{if(node.isMesh)node.userData.inkShadow=true})
  p.writeEntry=(index)=>{
    leaves.forEach((t,i)=>{
      pageInk(t.image,i===1,index)
      t.needsUpdate=true
    })
  }
  // The desk shadow baker needs only geometry, never font or canvas rasterization.
  if(document.fonts)p.writeEntry(0)
  return p
}

// Radial sections run from the inside of the cup out to the touch surface.
// The last coordinate is ambient occlusion in the grooves and cloth recess.
function earSection(profile,steps,soft=false){
  const g=new THREE.LatheGeometry(profile.map(([x,r])=>new THREE.Vector2(r,x)),steps)
  const {position,uv}=g.attributes,colors=new Float32Array(position.count*3)
  for(let i=0;i<position.count;i++){
    const j=i%profile.length,u=uv.getX(i),a=tau*u
    let [x,r,shade=1]=profile[j]
    if(soft){
      // The cover gathers at the retaining lip and on the inner wall. Let
      // the creases die away across the smooth face of the memory foam.
      const tension=THREE.MathUtils.smoothstep(x,-35,-13)
      const phase=25*a+2*Math.sin(6*a)+1.4*Math.cos(9*a)+.085*x
      const fold=(.5+.5*Math.cos(phase))**4*tension
      r+=(r<30?1:-1)*(.66*fold+.2*Math.sin(17*a)*tension)
      x+=.26*Math.sin(8*a)+.16*Math.cos(11*a)
      shade*=1-.23*fold
    }
    // The opening is taller than a scaled copy of the outside ellipse.
    const ry=soft?r*1.03+8.4:r*1.22
    position.setXYZ(i,ry*Math.sin(a),x,r*Math.cos(a))
    colors.fill(shade,i*3,i*3+3)
    if(soft)uv.setXY(i,u*5,j/(profile.length-1))
    else{
      const reach=(r+Math.max(0,16-x))/48
      uv.setXY(i,reach*Math.sin(a),reach*Math.cos(a))
    }
  }
  g.setAttribute('color',new THREE.BufferAttribute(colors,3))
  g.computeVertexNormals()
  // Match the normals on the two sides of the texture wrap.
  const normal=g.attributes.normal
  if(!soft)for(let i=0;i<normal.count;i+=profile.length){
    normal.setXYZ(i,0,-1,0)
    normal.setXYZ(i+profile.length-1,0,1,0)
  }
  for(let i=0;i<profile.length;i++){
    const last=i+steps*profile.length
    const n=vec().fromBufferAttribute(normal,i).add(vec().fromBufferAttribute(normal,last)).normalize()
    normal.setXYZ(i,n.x,n.y,n.z);normal.setXYZ(last,n.x,n.y,n.z)
  }
  return g.rotateZ(-half)
}

export function makeHeadphones(){
  const p=start('Sony WH-1000XM6')
  const rubber=satin(0x202025,.79),seam=paint(0x08090a,.9)
  const shell=satin(0x303034,.59,0,.052),swivel=satin(0x55545b,.4,.64,.048)
  const copper=paint(0xb78658,.34,.73)
  const leather=satin(0x272529,.69,0,.19),moulding=satin(0x323236,.58,0,.047)
  leather.vertexColors=moulding.vertexColors=true
  const pad=earSection([
    [-11,24,.12],[-14,21,.15],[-21,20,.24],[-28,20.5,.47],[-32,22,.76],
    [-34.7,25,.96],[-35.7,29],[-35.5,34],[-34,39],[-31,42.5],[-28,43.9],
    [-26.7,44.1,.82],[-26,43.5,.32],[-25.2,44.35,.77],[-22,44.7],[-15,44.2],
    [-12.5,43.4,.75],[-10.8,42,.36],[-10,36,.18]
  ],88,true)
  const cup=earSection([
    [-11,0,.2],[-11,41,.25],[-10.7,43.7,.36],[-9.8,44.5,.66],[-8.2,45],
    [5,45],[9,44.5],[11.6,43.7],[12.7,42.8,.75],[12.95,41.4,.19],
    [13.6,41.35,.1],[14,42.4,.5],[15.6,42.85],[18,42.2],[20,40.6],
    [21.7,37],[23.4,29],[24.1,16],[24.3,0]
  ],52)
  round(p,seam,0,1.6,0,58,3)
  round(p,shell,0,5.3,0,57,5.2,58)
  round(p,rubber,0,8.2,0,54,1,56.9)
  round(p,swivel,0,135,0,5.6,254)
  round(p,copper,0,11,0,7,4)
  const set=group(p,0,0,0)
  set.rotation.y=.65
  block(set,rubber,0,253,0,38,11,48,5)

  // Sweep the leather headband around the stand. A recessed welt separates
  // the rounded crown from the softer underside, which tapers at the sliders.
  const bandSection=[[64,0],[64.8,-7],[66.7,-11],[69,-12.7],[71,-13],
    [71.7,-12.4,.28],[72.5,-13.3,.8],[75,-12.9],[77.5,-11],[78.8,-7],[79.2,0]]
  bandSection.push(...bandSection.slice(0,-1).reverse().map(([r,z,c])=>[r,-z,c]))
  const band=new THREE.LatheGeometry(bandSection.map(([r,z])=>new THREE.Vector2(r,z)),48,-1.47,2.94)
  const {position,uv}=band.attributes,tones=new Float32Array(uv.count*3)
  for(let i=0;i<position.count;i++){
    const [r,z,c=1]=bandSection[i%bandSection.length]
    const u=uv.getX(i),t=(u-.5)*2.94,end=THREE.MathUtils.smoothstep(Math.abs(t),.95,1.47)
    const radius=r+(77-r)*end*.35
    position.setXYZ(i,radius*Math.sin(t),z*(1-.12*end),radius*Math.cos(t))
    tones.fill(c,i*3,i*3+3)
    uv.setX(i,u*4)
  }
  band.setAttribute('color',new THREE.BufferAttribute(tones,3))
  band.computeVertexNormals()
  part(set,band,leather,0,194,0).rotation.x=-half
  const logo=texture(384,104,c=>{
    c.fillStyle='#e5b98a';c.textAlign='center';c.font='bold 93px Georgia, serif';c.fillText('SONY',192,85)
  })
  const type=paint(0xffffff,.42,.06,{map:logo,alphaTest:.23})
  for(const side of [-1,1]){
    const bridge=group(set,side*74.5,185,0)
    bridge.rotation.z=side*.04
    block(bridge,swivel,0,6,0,6.4,23,17,2,1)
    block(bridge,rubber,0,16,0,10,4.6,23.5,2)
    block(bridge,shell,0,-4,0,11.6,19,24,4)
    block(bridge,seam,0,-12,0,10.8,1.3,23,.6,1)
    const label=part(bridge,new THREE.PlaneGeometry(18,4.9),type,side*5.86,-3,0)
    label.rotation.y=side*half
    // Hinge pin across the slider and a short swivelling neck into the cup.
    for(const [m,r,length] of [[swivel,4.7,23],[rubber,3.6,23.5],[copper,1.4,23.8]]){
      round(bridge,m,0,-12,0,r,length,r,16).rotation.x=half
    }
    const neck=group(bridge,0,-18,-1.5)
    neck.rotation.x=.24
    round(neck,rubber,0,0,0,5.9,13,6.4,24)
    round(neck,copper,0,-2,0,6.4,1.05,6.4,24)
    round(neck,shell,0,-5,0,7.1,4,8,24)
    const ear=group(set,side*61,110,0)
    ear.rotation.z=-.24
    ear.rotation.x=-.13
    ear.rotation.y=side*.13
    if(side<0)ear.rotation.y+=PI
    part(ear,cup,moulding)
    part(ear,pad,leather)
    const cloth=rod(ear,seam,-12,0,0,26,3)
    cloth.scale.x=1.48

    // Mount each control normal to the local surface of the elliptical rim.
    const rim=(x,a)=>{
      const mount=group(ear,x,54.9*Math.sin(a),45*Math.cos(a))
      mount.rotation.x=-Math.atan2(Math.sin(a)/1.22,Math.cos(a))
      return mount
    }
    for(const a of [.88,2.26,-.11,PI+.11]){
      const mic=rim(5,a)
      block(mic,seam,0,0,-.36,2.2,8,1.2,.6,1)
    }
    if(side<0){
      const nc=rim(-1,PI+.54),power=rim(-1,PI+.93),jack=rim(-1,PI+1.39)
      block(nc,seam,0,0,-.25,6.6,14,1.6,.8,1)
      block(nc,shell,0,0,.48,5.6,12.8,2,1,1)
      for(const [m,r,z] of [[seam,4.5,0],[shell,3.8,1]]){
        round(power,m,0,0,z,r,1.4,r,20).rotation.x=half
      }
      for(const [m,r,z] of [[swivel,3.3,0],[seam,2.4,.34]]){
        round(jack,m,0,0,z,r,.8,r,20).rotation.x=half
      }
    }else{
      const usb=rim(-1,-1.24)
      block(usb,swivel,0,0,-.2,5.1,11,1.45,.7,1)
      block(usb,seam,0,0,.12,4.1,10,1.1,.55,1)
      block(usb,rubber,0,0,.55,1.1,7,.5,.23,1)
    }
  }
  return p
}

// Write the scalloped keycaps directly into one indexed mesh. Each row has
// its own pitch. The silkscreen follows the dished surface down to its centre.
function keycaps(assembly,keys){
  const atlas=texture(2048,716,(c,w,h)=>{
    c.fillStyle='#1a1a1f';c.fillRect(0,0,w,h)
    c.scale(w/430,h/150);c.translate(215,75)
    c.textAlign='center';c.textBaseline='middle'
    const shifted={'1':'!','2':'@','3':'#','4':'$','5':'%','6':'^','7':'&','8':'*','9':'(','0':')',
      '−':'_','=':'+','[':'{',']':'}',';':':','’':'"','/':'?',',':'<','.':'>','~':'~','|':'|'}
    for(const {key,x,z,width,depth,tint} of keys){
      c.fillStyle=tint
      c.fillRect(x-width/2-.7,z-depth/2-.8,width+1.4,depth+1.6)
      if(key==='_')continue
      c.fillStyle='#fff6df'
      if(shifted[key]){
        c.font='500 3.85px Arial, sans-serif'
        c.fillText(shifted[key],x,z-2.8)
        c.font='500 4.5px Arial, sans-serif'
        c.fillText(key==='~'?'`':key==='|'?'\\':key,x,z+2.3)
      }else{
        c.font='500 '+(key.length>3?3.8:key.length>1?4.3:5.25)+'px Arial, sans-serif'
        c.fillText(key,x,z)
      }
    }
  })
  atlas.anisotropy=8
  const positions=[],normals=[],uv=[],grainUV=[],tones=[],indices=[]
  const sections=[]
  const n=vec()
  for(const {key,id,x,z,width,depth,row} of keys){
    const high=[16,15.4,14.4,13.95,14.1,14.7][row]
    const slope=[-.08,-.1,-.07,-.03,.015,.052][row]
    const dish=key==='_'?0:.78
    // Four rings form the skirt and a rolled shoulder. Each edge has
    // seven samples, including the flat transition onto each corner.
    const start=positions.length/3
    for(const [inset,level,up,tone] of [[0,4.3,.13,.24],[1.12,-1.4,.19,.72],[1.55,-.38,.72,.95],[2.34,0,1,1]]){
      const a=width/2-inset,b=depth/2-inset,corner=1.25-.26*inset
      for(const side of [1,-1]){
        for(let j=-3;j<=3;j++){
          const edge=Math.abs(j)===3
          const dx=side*(edge?Math.sign(j)*a:j*(a-corner)/2)
          const dz=side*(edge?b-corner:b)
          const y=level>0?level:high+level+slope*dz+dish*(dx/a)**2
          positions.push(x+dx,y,z+dz)
          const lateral=Math.sqrt(1-up*up)*(edge?Math.SQRT1_2:1)
          n.set((edge?Math.sign(dx)*lateral:0)-up*2*dish*dx/(a*a),up,side*lateral-slope*up).normalize()
          normals.push(n.x,n.y,n.z)
          uv.push(.5+(x+dx)/430,.5-(z+dz)/150)
          // Unwrap the skirt independently so its grain stays the same
          // size as the top, even on the narrow sides of the spacebar.
          const drop=Math.max(0,high-y)
          grainUV.push((dx+drop*dx/a)/24,(dz+drop*dz/b)/24)
          tones.push(tone,tone,tone)
        }
      }
    }
    for(let k=start;k<start+42;k++){
      const next=(k-start)%14===13?k-13:k+1
      indices.push(k,next,k+14,next,next+14,k+14)
    }
    const top=start+42
    for(let j=0;j<6;j++){
      const front=top+j,back=top+13-j
      indices.push(front,front+1,back,back,front+1,back-1)
    }
    sections.push({key,id,start,end:positions.length/3,triangles:indices.length/3})
  }
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3))
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  geometry.setAttribute('uv1',new THREE.Float32BufferAttribute(grainUV,2))
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(tones,3))
  geometry.setIndex(indices)
  const plastic=grain.clone()
  plastic.channel=1
  const caps=paint(0xffffff,.65,0,{map:atlas,bumpMap:plastic,bumpScale:.08,roughnessMap:plastic,vertexColors:true})
  const keybed=part(assembly,geometry,caps)
  keybed.name='Sculpted keycaps'
  keybed.userData.sections=sections
}

export function makeKeyboard(){
  const p=start('Graphite mechanical keyboard')
  const base=satin(0x424146,.46,.64,.07),recess=paint(0x101113,.83)
  block(p,recess,0,3,0,426,6,146,2)
  block(p,base,0,9,0,430,13,150,4)
  const assembly=group(p,0,18,0)
  assembly.rotation.x=.025
  block(assembly,base,0,-3.6,0,429,6,149,2.4)
  block(assembly,recess,0,-.7,0,422,2.4,142,1.1)
  const keys=[],pitch=22.1
  function keyRow(layout,start,z,row){
    let x=start
    for(const {id,key,units} of layout){
      const w=units*pitch
      if(key){
        const tint=key==='esc'||key==='enter'?'#cd7539':(!row||units>1||key.length>1?'#30313a':'#4b4c52')
        keys.push({key,id,x:x+w/2,z,width:w-1.65,depth:row?20:17,row,tint})
      }
      x+=w
    }
  }
  mainRows.forEach((layout,i)=>keyRow(layout,-203.8,i===0?-59:-56+i*22.4,i))
  navigation.forEach((layout,i)=>keyRow(layout,137,-33.6+i*22.4,i+1))
  keycaps(assembly,keys)

  // Exposed switches sit on the tilted plate, below the lip of every cap.
  // The scene batches these shared parts by material and click action.
  const nylon=paint(0x393a42,.63),stem=paint(0xae633c,.61)
  const housing=new THREE.BoxGeometry(15.4,2.2,15.4),slider=new THREE.BoxGeometry(10,3.7,10)
  const corners=housing.attributes.position
  for(let i=0;i<corners.count;i++){
    if(corners.getY(i)>0)corners.setXYZ(i,corners.getX(i)*.86,corners.getY(i),corners.getZ(i)*.86)
  }
  housing.computeVertexNormals()
  for(const {key,x,z,width} of keys){
    part(assembly,housing,nylon,x,1.55,z)
    part(assembly,slider,stem,x,4.42,z)
    if(width>40){
      const span=key==='_'?54:13.5
      for(const side of [-1,1])part(assembly,slider,nylon,x+side*span,3.4,z).scale.y=1.65
    }
    // The two tactile ridges sit above the keybed and can be hit first.
    if(key==='F'||key==='J'){
      const ridge=block(assembly,nylon,x,13.95,z+5,5.5,.85,1.25,.38,1)
      ridge.userData.control=key
    }
  }
  // Scallops cut into the edges of the three rotary controls.
  const gold=warmMetal(),dial=new THREE.CylinderGeometry(7.95,7.95,11.9,56,1,true).toNonIndexed()
  const rim=dial.attributes.position
  for(let i=0;i<rim.count;i++){
    if(Math.round(56*dial.attributes.uv.getX(i))%2){
      rim.setXYZ(i,rim.getX(i)*.94,rim.getY(i),rim.getZ(i)*.94)
    }
  }
  dial.computeVertexNormals()
  for(const [i,id] of dials.entries()){
    const knob=group(assembly,145+20*i,0,-58)
    knob.userData.control=id
    part(knob,dial,recess,0,6.44,0)
    round(knob,base,0,13.1,0,7.5,1.6,8,28)
    block(knob,gold,0,14,-4.5,1.6,.4,4.8,.2,1)
  }
  // Keep these moving details out of the static room batch.
  for(const item of assembly.children){
    if(!item.userData.control)continue
    item.traverse(child=>{
      if(!child.isMesh)return
      child.userData.imported=true
      child.userData.keyId=item.userData.control
    })
  }
  return p
}

export function makeMouse(){
  const p=start('Satin black mouse')
  const base=satin(0x141518,.81),body=satin(0x303036,.52,0,.15),steel=paint(0x6b6b70,.32,.76)
  const shape=(mat,start,end,n)=>{
    const w=32,rs=42,attr=[],uv=[],faces=[]
    for(let i=0;i<=n;i++){
      const a=start+(end-start)*i/n
      const r=Math.cos(a),y=8+Math.sin(a)*32
      for(let j=0;j<=rs;j++){
        const t=j/rs*tau, x=Math.cos(t),z=Math.sin(t)
        const curve=t=>Math.sign(t)*Math.pow(Math.abs(t),.77)
        attr.push(curve(x)*w*(1+.05*z)*r,
            Math.max(0,y+(y-8)*(.28*z*r)),
            curve(z)*59*r+9*(1-r))
        uv.push(3*j/rs,i/n)
        if(i<n && j<rs){
          const k=i*(rs+1)+j
          faces.push(k,k+rs+1,k+1, k+rs+1,k+rs+2,k+1)
        }
      }
    }
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(attr,3))
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
    g.setIndex(faces);g.computeVertexNormals();part(p,g,mat)
  }
  shape(base,-.21,.105,6)
  shape(body,.105,half,21)
  block(p,base,0,2,0,54,4,83,2)
  const wheel=rod(p,steel,0,26,-26,7,6)
  wheel.scale.x=1.05
  for(let i=-2;i<=2;i++)rod(p,base,i*1.28,26,-26,7.4,.48)
  tube(p,base,[[0,11,-58.7],[0,18,-53],[0,24,-44],[0,29,-33],[0,33,-22],[0,38,-8]],.45,16)
  return p
}

function foam(){
  return texture(512,512,(c,w,h)=>{
    c.translate(w/2,h/2)
    const crema=c.createRadialGradient(-30,16,0,0,0,256)
    for(const [pos,color] of [[0,'#9a4921'],[.46,'#ad5624'],[.77,'#b75e24'],[.87,'#cc7d36'],[.94,'#ae5d24'],[.985,'#623015'],[1,'#422011']])crema.addColorStop(pos,color)
    c.fillStyle=crema;c.fillRect(-256,-256,w,h)
    const rng=noise(103)
    // Thin concentric traces of crema caught at the meniscus.
    for(let i=0;i<120;i++){
      const r=137+rng()*95,a=rng()*tau
      c.strokeStyle=i%4?'#6d2e1023':'#ffdc9e67'
      c.lineWidth=.8+rng()*3
      c.beginPath();c.arc(0,1,r,a,a+.12+.92*rng());c.stroke()
    }
    c.rotate(-.44)
    const milk=c.createRadialGradient(-8,-6,0,0,0,204)
    milk.addColorStop(0,'#fff6df');milk.addColorStop(.61,'#fff2d7');milk.addColorStop(1,'#e4b375')
    const widths=[159,177,179,170,151,131,110,86]
    for(let i=0;i<widths.length;i++){
      const y=167-i*31
      for(const side of [-1,1]){
        const rad=widths[i]+rng()*5
        const base=y+side*3*Math.cos(i),rise=142-i*7
        c.save();c.scale(side,1)
        c.beginPath();c.moveTo(1,base)
        c.bezierCurveTo(rad*.29,base-30,rad+10,base-24,rad,base-rise)
        c.bezierCurveTo(rad*.79,base-50,rad*.33,base-71,2,base-22)
        c.closePath();c.lineWidth=4;c.strokeStyle='#cc813c';c.stroke()
        c.fillStyle=milk;c.fill()
        c.lineWidth=1.5;c.strokeStyle='#fff2d0be'
        c.beginPath();c.moveTo(10,base-1)
        c.bezierCurveTo(rad*.35,base-31,rad+1,base-28,rad+5,base-rise+17)
        c.stroke();c.restore()
      }
    }
    c.fillStyle=milk
    c.beginPath();c.moveTo(0,-76)
    c.bezierCurveTo(-117,-146,-36,-210,0,-161)
    c.bezierCurveTo(38,-210,112,-133,0,-76)
    c.fill()
    c.beginPath();c.moveTo(2,202)
    c.quadraticCurveTo(-13,78,-6,-140)
    c.quadraticCurveTo(16,-110,2,202)
    c.fill()
    for(let i=0;i<950;i++){
      const a=tau*rng(),r=202+43*Math.sqrt(rng())
      const x=r*Math.cos(a),y=r*Math.sin(a),size=.6+rng()**5*3.5
      c.beginPath();c.arc(x,y,size,0,tau)
      c.fillStyle='#7234138b';c.fill();c.strokeStyle='#ffd39a94';c.lineWidth=.9;c.stroke()
    }
    c.translate(-w/2,-h/2)
    speckle(c,w,h,'#fff3d82e',2400,1.35,708)
    speckle(c,w,h,'#79361238',1600,.82,429)
  })
}

export function makeCoffee(){
  const p=start('Cappuccino')
  const cork=texture(768,768,(c,w,h)=>{
    c.fillStyle='#946239';c.fillRect(0,0,w,h)
    // A few scales of angular cork chips instead of high-contrast dots.
    const rng=noise(92)
    const palette=['#4a250da5','#f8c37f89','#e9ac6080','#683d19aa','#3c1c0d9a']
    for(let i=0;i<14500;i++){
      const x=rng()*w,y=rng()*h,r=1+6*rng()**2
      c.fillStyle=palette[i%palette.length]
      c.beginPath();c.moveTo(x-r,y);c.lineTo(x-r*.36,y+r*rng())
      c.lineTo(x+r,y+r*.7);c.lineTo(x+r*.84,y-r*.8)
      c.lineTo(x,y-r*rng());c.closePath();c.fill()
    }
    speckle(c,w,h,'#48251aa3',13000,1.4)
  })
  cork.wrapS=THREE.RepeatWrapping
  const coaster=paint(0xffffff,.8,0,{map:cork,bumpMap:cork,bumpScale:.12,vertexColors:true})
  const disc=round(p,coaster,0,5,0,60,9,61,72)
  const geo=disc.geometry,uv=geo.attributes.uv,norm=geo.attributes.normal
  const intensity=new Float32Array(uv.count*3)
  for(let i=0;i<uv.count;i++){
    const wall=Math.abs(norm.getY(i))<.5
    if(wall)uv.setXY(i,uv.getX(i)*3,.44+uv.getY(i)*.075)
    const v=wall?.65+.35*norm.getY(i):1
    intensity.set([v,v,v],i*3)
  }
  geo.setAttribute('color',new THREE.BufferAttribute(intensity,3))
  // Radial contact occlusion under the stoneware foot.
  const contact=new THREE.RingGeometry(35,60,72,5)
  const tones=[],pos=contact.attributes.position
  for(let i=0;i<pos.count;i++){
    const r=Math.hypot(pos.getX(i),pos.getY(i))
    const v=.18+.82*THREE.MathUtils.smoothstep(r,39,56)
    tones.push(v,v,v)
  }
  contact.setAttribute('color',new THREE.Float32BufferAttribute(tones,3))
  part(p,contact,coaster,0,9.57,0).rotation.x=-half
  round(p,paint(0x5b311a),0,.9,0,60,1.8,59,64)
  const glaze=texture(1024,352,(c,w,h)=>{
    const tone=c.createLinearGradient(0,0,0,h)
    for(const [pos,shade] of [[0,'#87502d'],[.037,'#ac7145'],[.068,'#d9bb92'],[.21,'#e4d0b4'],[.63,'#d6bda0'],[.84,'#c5a17e'],[.95,'#ae7b55'],[1,'#7d492c']])tone.addColorStop(pos,shade)
    c.fillStyle=tone;c.fillRect(0,0,w,h)
    speckle(c,w,h,'#fff7d644',5500,1.22,41)
    speckle(c,w,h,'#63361772',3700,1.26,42)
    speckle(c,w,h,'#452212bc',620,2.06,43)
    const rng=noise(579)
    for(let i=0;i<670;i++){
      c.fillStyle='#74361469'
      c.fillRect(rng()*w,10+rng()*8,1+rng()*3,rng()**4*9)
    }
  })
  const ceramic=paint(0xffffff,.3,0,{map:glaze,bumpMap:glaze,bumpScale:.025}),lip=paint(0x6e3c23,.29)
  const profile=[[0,9.61],[36,9.61],[38,9.61],[39,10.5],[41.5,13],[43.75,17.5],[45.3,24],[46,33],[46.5,70],[46,96],[46,100],[45.5,101.2],[44,102],[43,101.5],[42,100],[42,86],[0,86]]
  const cup=new THREE.LatheGeometry(profile.map(v=>new THREE.Vector2(...v)),72)
  // LatheGeometry assigns equal UV spans per profile segment. Use physical
  // height here so that each fired speckle retains its size on the tall wall.
  const cupUV=cup.attributes.uv
  for(let i=0;i<cupUV.count;i++)cupUV.setY(i,(cup.attributes.position.getY(i)-8)/96)
  part(p,cup,ceramic)
  const handle=tube(p,ceramic,[[-41,78,0],[-59,82,0],[-72,74,0],[-75,55,0],[-69,38,0],[-56,30,0],[-42,33,0]],6.5)
  const handleUV=handle.geometry.attributes.uv
  for(let i=0;i<handleUV.count;i++)handleUV.setXY(i,.33+handleUV.getX(i)*.413,.29+handleUV.getY(i)*.42)
  part(p,new THREE.TorusGeometry(44.2,1.42,10,80),lip,0,101,0).rotation.x=half
  const coffee=new THREE.RingGeometry(0,42.4,80,11)
  const vertices=coffee.attributes.position
  for(let i=0;i<vertices.count;i++){
    const r=Math.hypot(vertices.getX(i),vertices.getY(i))/42.4
    vertices.setZ(i,.46*(1-r*r)+1.15*r**18)
  }
  coffee.computeVertexNormals()
  part(p,coffee,paint(0xffffff,.51,0,{map:foam()}),0,95.8,0).rotation.x=-half
  return p
}
