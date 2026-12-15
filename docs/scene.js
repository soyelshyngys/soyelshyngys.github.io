import {daylight} from './daylight.js?v=f7f22278f5bb'
import {bindKeys} from './keys.js?v=f91054d59663'
import {bindComputer} from './computer.js?v=169fe1541b45'
import {surfaces,preview} from './surfaces.js?v=3707f4518d72'
import {watchModel} from './watch.js?v=b6d73d349cce'
import {studio,installStudio} from './studio.js?v=4f3d2c1b5221'
import {bindTrainer} from './trainer.js?v=1396f97aade9'
import * as T from './lib/three.module.min.js'
import {HDRLoader} from './lib/HDRLoader.js'
import {equipment} from './bike.js?v=65844e2315bf'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'
import {panoramas} from './window.js?v=df37265aeb2a'
import {atmosphere,lights,previews} from './atmosphere.js?v=bb087dafbb1d'
import {v} from './materials.js?v=548ed6a9738c'
import {page} from './journal.js?v=48e173560cc9'
import {projects} from './projects.js?v=b5f56f8e02fb'
import {furniture} from './desk.js?v=533f8d2a8704'
import {buildRoom} from './apartment.js?v=fab6cca859e3'

// Merge stationary pieces only when their material, object action and vertex layout agree.
function batch(scene){
 const groups=new Map()
 scene.updateMatrixWorld(true)
 scene.traverse(item=>{
   if(!item.isMesh || item.isInstancedMesh || !item.material.isMeshStandardMaterial || item.material.transparent)return
   if(item.userData.architecture){item.receiveShadow=true;item.castShadow=false;return}
   item.receiveShadow=true;item.castShadow=!item.userData.inkShadow
   if(item.userData.imported)return
   const key=[item.material.id,item.userData.action,item.castShadow,...Object.keys(item.geometry.attributes)].join('/')
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(item)
 })
 for(const items of groups.values()){
   if(items.length<3)continue
   const geometries=items.map(item=>{
     const geo=item.geometry.index?item.geometry.toNonIndexed():item.geometry.clone()
     return geo.applyMatrix4(item.matrixWorld)
   })
   const geometry=mergeGeometries(geometries)
   if(!geometry)continue
   const combined=new T.Mesh(geometry,items[0].material)
   combined.userData.action=items[0].userData.action
   combined.receiveShadow=true;combined.castShadow=items[0].castShadow
   for(const obj of items)obj.removeFromParent()
   scene.add(combined)
 }
}

export async function createRoom(canvas,activate,notebook,onDisk,sound,initialSky,progress=()=>{}){
 const small=matchMedia('(pointer:coarse), (max-width: 600px)').matches
 const reader=document.getElementById('reader'),lab=document.getElementById('lab')
 const scene=new T.Scene()
 const render=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 const camera=new T.PerspectiveCamera(43,1,.015,60)
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 scene.background=new T.Color(0x122744)
 render.toneMapping=T.ACESFilmicToneMapping;render.toneMappingExposure=1.04
 render.shadowMap.enabled=true;render.shadowMap.type=T.PCFShadowMap;render.shadowMap.autoUpdate=false;render.shadowMap.needsUpdate=true
 let pending=true
 const manager=new T.LoadingManager(()=>ready(),(_,done,total)=>progress(63+Math.floor(30*done/total)))
 const maps=surfaces(manager,()=>{pending=true})
 const models=equipment(undefined,async url=>{
   const image=await new T.ImageLoader().loadAsync(preview(url))
   return maps.track(url,new T.Texture(image))
 })
 const decor=studio().catch(error=>{console.warn('Using the basic room',error);return null})
 const hdr=new HDRLoader().loadAsync(preview('./assets/studio.hdr')).catch(()=>null)
 const sky=atmosphere(initialSky)
 const illuminate=lights(scene,render,small)
 function register(key,...roots){
   for(const root of roots)root.traverse(node=>{if(node.isMesh)node.userData.action=key})
 }
 let ready
 const waiting=new Promise(resolve=>ready=resolve)
 const {loader}=maps
 // Draw into canvas textures only after the same handwriting is available on every OS.
 const typefaces=['600 64px Caveat','900 condensed 150px Archivo','64px VT323','16px "Courier Prime"']
 const [gear,environment,asset]=await Promise.all([models,hdr,decor,...typefaces.map(font=>document.fonts.load(font).catch(()=>{}))])
 progress(55)
 if(environment){
   environment.mapping=T.EquirectangularReflectionMapping
   const pmrem=new T.PMREMGenerator(render)
   scene.environment=pmrem.fromEquirectangular(environment).texture
   scene.environmentRotation.y=.73
   environment.dispose();pmrem.dispose()
 }
 const photos=panoramas(loader,()=>{pending=true},maps.variants)
 const firstLight=photos.prepare(initialSky)
 const {orbit:housing,carpet}=installStudio(scene,asset,loader,sky.uniforms)
 const {animate,shine,steam,showProject,book,station,wrist,panel,keybed}=furniture(scene,register,loader,housing,sky.uniforms)
 const keys=bindKeys(keybed,sound,reduce,()=>activate('aurora'))
 const computer=bindComputer(panel,activate)
 const {precipitation,drive}=buildRoom(scene,register,loader,gear,carpet,sky.uniforms,photos.uniforms)
 const {medallion}=scene.getObjectByName('Race keepsakes').userData
 const motes=daylight(scene,sky.uniforms,small)
 let reverse=false
 const trainer=bindTrainer(drive,camera,sound,reduce)
 let closeBike=false,headUnit=false
 batch(scene)
 const hits=[]
 scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.material.transparent)hits.push(o)})
 const ray=new T.Raycaster(),mouse=new T.Vector2()
 function hit(e){
   mouse.set(e.clientX/window.innerWidth*2-1,1-e.clientY/window.innerHeight*2)
   ray.setFromCamera(mouse,camera)
   const result=ray.intersectObjects(hits,false)[0]
   if(view==='keys'&&result){
     if(result.object===keybed)return keys.hit(result.faceIndex)
     if(result.object.userData.keyId)return 'note-'+result.object.userData.keyId
   }
   return result?.object.userData.action
 }
 const anchors={
   desktop:[-.14,.946,.18],drive:[-.781,.794,.261],book:[-.281,.772,.57],bike:[1.203,.539,-.66],run:[1.053,.094,-.012],
   lamp:[-.983,.984,.24],sound:[.091,.934,.328],snow:[2.136,.345,-12],
   contact:[-1.084,.854,.443],race:[1.864,1.277,-1.464],watch:[.076,.753,.552],keys:[-.527,.77,.334]
 }
 const points=[...document.querySelectorAll('#markers button')].map(el=>[el,v(...anchors[el.dataset.action])])
 let w=0,h=0,a=1,mobile=false,view='',light=1,amount=1,signal=null,zoom=1,pan=0,tilt=0
 let paused=false,selected=-1,entry=0,displayed=-1
 const projectPane=document.getElementById('disk-panel')
 const hoverLabel=document.getElementById('over-disk')
 let hovered=-1
 const base=v(),target=v(),eye=v(),aim=v(),scratch=v()
 let training=false,forecasting=false,fov=43,desired=43,offX=0,offY=0,ox=0,oy=0
 const constrain=T.MathUtils.clamp
 function framing(){
   if(forecasting){
     const stacked=w<=760||a<=1
     target.set(anchors.snow[0],anchors.snow[1],-12)
     base.set(.34,1.48,-.27)
     desired=stacked?Math.min(76,34/a):46
     ox=stacked?0:Math.min(w*.26,310)
     oy=stacked?h*.33:0
     return
   }
   const phone=a<.81
   const reach=constrain(1.73/a,1,1.43)
   let left=0,up=0
   if(view==='book'){
     // A short landscape screen can scroll over the real book at reading size.
     const height=Math.max(h,Math.min(612,Math.round(w*1.5)))
     const side=notebook.layout(w<690||a<.84,height-h)
     target.set(side*page.width/2,30,1.6).applyMatrix4(book.matrixWorld)
     // Angle down along the spine. Keep just a hint of perspective at the fore edge.
     const yaw=book.rotation.y-.027
     base.copy(target).add(scratch.set(Math.sin(yaw)*.058,.51,Math.cos(yaw)*.058))
     const unit=book.scale.x
     const reserve=Math.min(78,height*.14)
     const extent=Math.max(page.depth*unit*h/(height*.972-reserve),page.width*unit*(side?1.096:2.178)/a)
     desired=T.MathUtils.radToDeg(2*Math.atan(extent/(2*base.distanceTo(target))))
     ox=0;oy=reserve*.29-(height-h)/2
     return
   }
   if(view==='desktop'){
     panel.getWorldPosition(target)
     base.set(0,0,.84).applyMatrix4(panel.matrixWorld)
     const {width,height}=panel.geometry.parameters
     const span=Math.max(width/(a*.92),height/.86)
     desired=T.MathUtils.radToDeg(2*Math.atan(span/(2*base.distanceTo(target))))
     ox=oy=0
     return
   }
   if(view==='work'){
     const watching=displayed>=0&&displayed===selected
     // Keep the scenery in perspective. The adjacent list reserves horizontal
     // space on desktop, and vertical space below the screen on phones.
     const rect=projectPane.getBoundingClientRect()
     const stack=rect.width>=w*.94
     const width=stack?w:w-rect.width
     const height=stack?Math.max(110,rect.top-38):h-57
     const feed=watching?0:T.MathUtils.smootherstep(station.progress,.32,.78)
     const extent=watching?(stack?.913:.962):T.MathUtils.lerp(.856,.48,feed)
     const visibleHeight=Math.max(extent*h/width,(watching?.552:.55-feed*.25)*h/height)
     if(watching){
       base.set(-.338,1.119,1.125)
       target.set(-.444,1.096,.129)
     }else{
       base.set(-.829+.049*feed,1.31-.333*feed,1.075-.213*feed)
       target.set(-.829+.049*feed,.763+feed*.047,.465-.16*feed)
     }
     const distance=base.distanceTo(target)
     const dist=Math.max(distance,visibleHeight*.62)
     if(dist>distance)base.sub(target).setLength(dist).add(target)
     desired=T.MathUtils.radToDeg(2*Math.atan(visibleHeight/(2*dist)))
     ox=(w-width)/2;oy=stack?(h-rect.top-38)/2:-10
     return
   }
   if(!view&&phone&&training){
     base.set(1.12,1.27,2.51)
     target.set(1.24,.82,-.47)
     desired=constrain(2*Math.atan(1.05/(a*3.15))*180/Math.PI,45,86)
   }else if(!view){
     const extra=constrain((.69-a)/.22,0,1)
     base.set(phone?-.543-.102*extra:.096,phone?1.451:1.36,phone?2.53+.286*extra:2.5+(reach-1)*.53)
     target.set(phone?-.472-.031*extra:-.014,phone?1.02:.864,0)
     desired=phone?Math.min(67,Math.max(55,2*Math.atan(.598/(a*2.15))*180/Math.PI)):Math.min(55,Math.max(39,44*reach**.60))
   }else{
     const [from,to,visibleWidth]={
       contact:[[-.806,1.127,.855],[-1.076,.801,.448],.41],
       bike:headUnit?[[1.475,1.205,-.666],[1.579,1.022,-.650],.190]:closeBike?[[1.082,.466,.212],[.937,.28,-.626],.849]:[[1.365,.656,1.547],[1.241,.491,-.674],2.004],
       run:[[1.22,.263,.535],[1.066,.074,-.065],.527],
       watch:[[.066,.924,.634],[.076,.751,.552],.136],
       keys:[[-.407,1.093,.578],[-.44,.763,.334],.501],
       phones:[[-.04,1.004,.68],[.092,.89,.23],.467],
       race:[[1.86,1.32,-.87],[1.866,1.282,-1.415],mobile?constrain(a*.445,.267,.375):.36],
       snow:[[.386,1.44,-.282],[anchors.snow[0],phone?1.96:-.02,-12],10.7],
     }[view]
     base.fromArray(from);target.fromArray(to)
     const drawerWidth=mobile?0:Math.min(468,Math.max(342,w*.365))+32
     left=drawerWidth/2
     up=mobile?h*.205:0
     const sport=['bike','race','run','watch'].includes(view)
     const mobileWidth=view==='keys'?1.04:sport?.84:.74
     const roomWidth=Math.min((w-drawerWidth)/h,mobile?mobileWidth:sport?1.56:2.12)
     // Pull back on narrow screens before the lens hits its field-of-view
     // limit. Otherwise Esc and the arrows fall outside a portrait phone.
     if(view==='keys'){
       const distance=visibleWidth/(2*roomWidth*Math.tan(38*Math.PI/180))
       if(base.distanceTo(target)<distance)base.sub(target).setLength(distance).add(target)
     }
     desired=T.MathUtils.radToDeg(2*Math.atan(visibleWidth/(2*base.distanceTo(target)*roomWidth)))
     desired=constrain(desired,28,86)
   }
   ox=left;oy=up
   if(view==='snow'){
     target.x+=pan*3;target.y+=tilt*5
   }else if(view){
     const offset=scratch.copy(base).sub(target)
     offset.applyAxisAngle(_up,pan*(view==="race"?.31:.68))
     offset.y+=tilt*Math.min(base.distanceTo(target),1.32)
     base.copy(target).add(offset)
   }else{
     const dist=base.distanceTo(target)
     const t=pan*dist
     base.x+=t*.33;target.x+=t
     target.y+=tilt*dist
   }
   desired=constrain(desired/zoom,18,93)
 }
 const _up=v(0,1,0)
 function resize(){
   w=window.innerWidth;h=window.innerHeight;a=w/h;mobile=window.matchMedia('(max-width: 760px), (max-aspect-ratio: 1/1)').matches
   const city=scene.getObjectByName('city')
   // In portrait, keep the tower in the open pane as the camera moves left.
   const shift=a<.81?.91:0
   city.position.set(.012+shift,-.934+(a<.81?2.1:0),-12)
   anchors.snow[0]=2.136+shift
   anchors.snow[1]=city.position.y+1.279
   points.find(([el])=>el.dataset.action==='snow')[1].fromArray(anchors.snow)
   render.setPixelRatio(Math.min(window.devicePixelRatio||1,small?1.6:1.85,Math.sqrt((small?1500000:3250000)/(w*h))))
   render.setSize(w,h,false)
   if(displayed>=0)showProject(projects[displayed],w<820)
   framing();pending=true
 }
 const roomLabel=canvas.getAttribute('aria-label'),fingers=new Map()
 let watchRequest
 function focusWatch(){
   if(watchRequest)return
   watchRequest=watchModel().then(full=>{
     const previous=wrist.upgrade(full)
     previous.traverse(mesh=>{
       const i=hits.indexOf(mesh)
       if(i>=0)hits.splice(i,1)
     })
     register('watch',full)
     full.traverse(mesh=>{
       if(!mesh.isMesh)return
       mesh.receiveShadow=mesh.castShadow=true
       hits.push(mesh)
     })
     full.updateWorldMatrix(true,true)
     render.shadowMap.needsUpdate=pending=true
   }).catch(()=>{watchRequest=null})
 }
 function setView(next){
   maps.focus(next)
   if(next==='watch')focusWatch()
   const replay=next==='replay'||next==='ultra'?next:''
   if(replay)next='desktop'
   reverse=false
   if(next!=='work'){
     station.choose(-1)
     selected=displayed=-1
     showProject(null)
   }
   hoverDisk(-1)
   headUnit=closeBike=false
   trainer.show(next==='bike')
   wrist.show(next==='watch')
   fingers.clear()
   keys.show(next==='keys')
   canvas.setAttribute('aria-label',next==='keys'?'Musical keyboard. Play notes with letters, numbers and arrows. Tab to choose a row. Escape returns to the room.':roomLabel)
   canvas.tabIndex=next==='desktop'?-1:0
   computer.show(next==='desktop',replay)
   trainer.closeup(false)
   view=next;pan=tilt=0;zoom=1;framing();pending=true;canvas.style.cursor='grab'
 }
 function zone(right){
   training=right
   for(const button of document.querySelectorAll('[data-zone]'))button.setAttribute('aria-pressed',String(training===(button.dataset.zone==='training')))
   pan=tilt=0;zoom=1;framing();pending=true
 }
 function recenter(){
   sky.uniforms.aurora.value=0
   if(!view)zone(false)
   else setView(view)
 }
 function hoverDisk(i){
   hovered=i
   station.hover(i)
   hoverLabel.hidden=i<0||selected!==-1
   if(!hoverLabel.hidden)hoverLabel.textContent=projects[i].name
 }
 function drawHover(){
   if(hoverLabel.hidden||hovered<0)return
   station.disks[hovered].item.getWorldPosition(scratch).project(camera)
   hoverLabel.style.left=constrain((scratch.x*.5+.5)*w,88,w-88)+'px'
   hoverLabel.style.top=constrain((.5-scratch.y*.5)*h-24,35,h-55)+'px'
 }
 new ResizeObserver(()=>{if(view==='work'){framing();pending=true}}).observe(projectPane)
 notebook.onScroll(()=>{if(view==='book')pending=true})
 window.addEventListener('resize',resize)
 resize()
 eye.copy(base);aim.copy(target);fov=desired
 let down=null
 function orbit(dx,dy){
   if(view==='work'||view==='desktop')return
   pan=constrain(pan-dx/w*(view?1.9:1.13),view?-.85:-.51,view?.85:.72)
   tilt=constrain(tilt+dy/h*.6,view?-.23:-.22,view?.31:.286)
   framing();pending=true
 }
 function magnify(d){
   if(view==='work'||view==='desktop')return
   zoom=constrain(zoom*d,.88,view?1.68:1.54);framing();pending=true
 }
 canvas.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey)return;e.preventDefault();magnify(Math.exp(-e.deltaY*.0013))},{passive:false})
 canvas.addEventListener('pointerleave',()=>hoverDisk(-1))
 canvas.addEventListener('pointerdown',e=>{
   hoverDisk(-1)
   if(view==='keys'&&e.button===0){
     const action=hit(e)
     if(action?.startsWith('note-')){
       canvas.setPointerCapture(e.pointerId)
       fingers.set(e.pointerId,action)
       keys.play(action.slice(5))
       return
     }
   }
   if(!e.isPrimary||e.button!==0)return
   canvas.setPointerCapture(e.pointerId)
   down={startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,moved:false,id:e.pointerId,pedal:trainer.grab(e,!view)}
   canvas.style.cursor='grabbing'
 })
 canvas.addEventListener('pointermove',e=>{
   if(fingers.has(e.pointerId)){
     const action=hit(e)
     if(action?.startsWith('note-')&&action!==fingers.get(e.pointerId)){
       fingers.set(e.pointerId,action)
       keys.play(action.slice(5))
     }
     return
   }
   if(!down){
     if(e.pointerType==='mouse'){
       if(trainer.locate(e,!view)){canvas.style.cursor='grab';return}
       const key=hit(e)
       canvas.style.cursor=key?'pointer':view==='work'?'default':'grab'
       const index=(!view||view==='work')&&key?.startsWith('disk-')?Number(key.slice(5)):-1
       if(index!==hovered)hoverDisk(index)
     }
     return
   }
   if(down.id!==e.pointerId)return
   const dx=e.clientX-down.x,dy=e.clientY-down.y
   if(!down.moved && Math.hypot(dx,dy)<4)return
   down.moved=true;down.x=e.clientX;down.y=e.clientY
   if(down.pedal)trainer.move(e)
   else orbit(dx,dy)
 })
 canvas.addEventListener('pointerup',e=>{
   if(fingers.delete(e.pointerId))return
   if(!down || e.pointerId!==down.id)return
   const {moved:drag,pedal,startX,startY}=down;down=null;canvas.style.cursor='grab'
   if(pedal){
     trainer.end(e,false)
     if(!drag&&!view)activate('bike')
     return
   }
   if(drag&&!view&&a<.81&&e.pointerType!=='mouse'){
     const dx=e.clientX-startX,dy=e.clientY-startY
     if(Math.abs(dx)>w*.16&&Math.abs(dx)>1.35*Math.abs(dy))zone(dx<0)
   }
   if(!drag) {
     const key=hit(e)
     if((!view||view==='work')&&key?.startsWith('disk-'))activate(key)
     else if(view==='work'){
       if(key==='drive'&&selected!==-1)activate('eject')
       else if(key==='work'&&displayed>=0)activate('try-'+projects[displayed].id)
       else if(!key&&selected===-1)activate('home')
     }else if(view){
       if(view==='race'&&key==='race')activate('flip')
       else if(view==='keys'&&key?.startsWith('note-'))return
       else if(view==='watch'&&key==='watch')activate('timer-toggle')
       else if(['run','bike','race','watch'].includes(view)&&['run','bike','race','watch'].includes(key))activate(key)
       else if(key==='lamp'||key==='sound')activate(key)
       else if(key!==view)activate('home')
     }
     else if(key)activate(key==='work'?'desktop':key)
   }
 })
 function cancel(e){
   fingers.delete(e.pointerId)
   if(!down||e.pointerId!==down.id)return
   if(down.pedal)trainer.end(e,true)
   down=null;canvas.style.cursor='grab'
 }
 canvas.addEventListener('pointercancel',cancel)
 canvas.addEventListener('lostpointercapture',cancel)
 canvas.addEventListener('keydown',e=>{
   if(view==='keys')return
   const key=e.key
   if(key.startsWith('Arrow')){
      e.preventDefault();orbit(key==='ArrowRight'?-w/10:key==='ArrowLeft'?w/10:0,key==='ArrowUp'?h/9:key==='ArrowDown'?-h/9:0)
   }else if(key==='+'||key==='=')magnify(1.12)
   else if(key==='-')magnify(.89)
   else if(key==='0'||key==='Home')recenter()
 })
 function placeMarks(){
   for(const [el,pos] of points){
     const p=scratch.copy(pos).project(camera),x=(p.x*.5+.5)*w,y=(.5-p.y*.5)*h
     const gone=x<8||x>w-8||y<58||y>h-62||p.z>1||p.z<0
     el.hidden=gone
     if(!gone)el.style.transform='translate3d('+constrain(Math.round(x),22,w-22)+'px,'+Math.round(y)+'px,0) translate(-50%,-50%)'
   }
 }
 let last=0,elapsed=0
 function frame(now){
   if(paused||!reader.hidden||(lab.open&&!forecasting))return
   const updatingWatch=(!view||view==='watch')&&wrist.tick(now,view==='watch')
   const playing=keys.update(now)
   if((reduce.matches||view==='book'||view==='desktop')&&!pending&&!station.busy&&!trainer.active&&!updatingWatch&&!playing)return
   if(!pending&&!trainer.active&&!station.busy&&!updatingWatch&&!playing&&now-last<1000/(small?24:35))return
   const dt=Math.min(.075,(now-last)/1000)
   last=now
   const lifting=medallion.update(dt,view==='race',reverse,reduce.matches)
   const turning=trainer.update(dt,now)
   const moving=station.busy
   if(moving||view==='work'||!view)station.update(dt,reduce.matches)
   if(view==='work'&&(moving||station.loaded!==displayed)){
     if(station.loaded!==displayed){
       displayed=station.loaded
       showProject(projects[displayed],w<820)
       if(displayed>=0)onDisk(displayed)
     }
     framing();pending=true
   }
   const k=reduce.matches?1:1-Math.exp(-dt*(view==='work'&&displayed>=0?4.85:5.6))
   const adjusting=pending
   if(pending){
     eye.lerp(base,k);aim.lerp(target,k);fov+=(desired-fov)*k
     offX+=(ox-offX)*k;offY+=(oy-offY)*k;amount+=(light-amount)*k
     camera.position.copy(eye);camera.lookAt(aim)
     camera.fov=fov;camera.setViewOffset(w,h,offX,offY+(view==='book'?notebook.scroll():0),w,h)
     camera.updateMatrixWorld()
     if(view==='book')notebook.project(book,camera,w,h)
     else if(view==='desktop')computer.project(camera,w,h)
     else placeMarks()
     const changing=sky.update(dt,reduce.matches)
     sky.uniforms.lamp.value=amount
     illuminate(sky.uniforms)
     // The close-up camera adapts to the shaded page with the lamp off.
     if(view==='book')render.toneMappingExposure+=.58*(1.-amount)*(1.-sky.uniforms.day.value)
     shine(amount)
     const delta=eye.distanceTo(base)+aim.distanceTo(target)+Math.abs(fov-desired)+Math.abs(offX-ox)+Math.abs(offY-oy)+Math.abs(amount-light)
     pending=lifting||changing||delta>.0007
   }
   const step=reduce.matches?0:dt
   elapsed+=step
   sky.uniforms.clock.value=elapsed
   sky.uniforms.heightPx.value=canvas.height
   motes.visible=!reduce.matches&&!view
   precipitation(step)
   animate(elapsed,reduce.matches||view==='work'?null:signal?.())
   if(adjusting||turning)trainer.project(w,h)
   drawHover()
   steam.update(elapsed,canvas.height,amount,!reduce.matches)
   render.render(scene,camera)
 }
 document.addEventListener('visibilitychange',()=>{paused=document.hidden;pending=true})
 reduce.addEventListener('change',()=>{pending=true})
 let request=0
 async function changeSky(snapshot){
   const sequence=++request
   await photos.prepare(snapshot)
   if(sequence!==request)return
   sky.set(snapshot)
   pending=true
 }
 await Promise.all([waiting,firstLight])
 progress(96)
 render.shadowMap.needsUpdate=true
 frame(performance.now())
 render.setAnimationLoop(frame)
 return {zone,setView,recenter,sky:changeSky,illuminate(on){light=Number(on);pending=true},music(on,sample){signal=on?sample:null;pending=true},
   aurora(){
     const lights=sky.uniforms.aurora
     lights.value=1-lights.value;pending=true
     return !!lights.value
   },
   forecast(report,current){
     forecasting=!!report
     let preview=previews[report?.mode]||current
     const hour=parseInt(report?.time,10)
     if(report?.mode==='snow'&&hour>=7&&hour<20)preview={...preview,daylight:.58}
     changeSky(preview)
     framing();pending=true
   },
   readEntry(index){
     if(index!==entry){entry=index;book.writeEntry(index)}
     framing();pending=true
   },
   spin:trainer.spinPedals,
   timer:wrist.control,
   flip(){reverse=!reverse;pending=true;return reverse},
   play:keys.play,
   focusBike(display){
     headUnit=display&&!headUnit
     closeBike=!display&&!closeBike
     const button=document.querySelector('[data-action=computer-bike]')
     button.setAttribute('aria-pressed',String(headUnit))
     button.textContent=headUnit?'← Full bike':'Handlebar computer ↗'
     pan=tilt=0;zoom=1;trainer.closeup(closeBike)
     framing();pending=true
   },
   hoverDisk,
   project(index,approach=false){
     selected=index;hoverDisk(-1)
     if(index>=0&&index===station.loaded&&displayed===index)onDisk(index)
     station.choose(index,approach?.51:displayed>=0?.46:0)
     framing();pending=true
   },magnify}
}
