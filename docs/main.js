import {createSound} from './sound.js?v=38a31f6bfae0'
import {typingKey} from './keys.js?v=f91054d59663'
import {siteName,person,contact,training} from './profile.js?v=58dee4a46148'
import {cv} from './journal.js?v=68cb46ef4ca6'
import {projects,measures} from './projects.js?v=4dc8da8e103d'
import {program,labWindow} from './lab.js?v=0774ffcf3d46'
const $=s=>document.querySelector(s)
const all=s=>Array.from(document.querySelectorAll(s))
const link=(text,url)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+text+'</a>'
const title=(name,desc)=>'<div class="feature"><h2>'+name+'</h2>'+(desc?'<p>'+desc+'</p>':'')+'</div>'
const entry=(topic,name,desc,ref='')=>'<section><span class="meta">'+topic+'</span><h3>'+name+'</h3><p>'+desc+'</p>'+ref+'</section>'
const listen='<div class="ride-actions listen"><button data-action="sound" aria-pressed="false">Play music</button><button data-action="desktop">soyelOS</button></div>'
const content={
 keys:['Keyboard',title('Play along','Tap a key or slide across a row. Play A S D F G H J K for an octave, or tap a dial for a chord.')+
   '<div class="key-strip"><select id="key-row" aria-label="Keyboard row"></select><output id="key-readout">A♭ major</output></div>'+
   '<div id="notes" role="group" aria-label="Play a note"></div>'+listen],
 phones:['Headphones',title('River Lights','A lo-fi loop in A flat at 98 beats per minute. Your browser plays the keys, guitar and percussion. Switch to the keyboard and join in.')+listen],
 work:['Projects'],book:['Notebook'],watch:['Sports watch'],desktop:['soyelOS'],replay:['Race replay'],ultra:['100 km route'],
 ...Object.fromEntries(Object.entries(training).map(([id,[category,name,desc]])=>[id,[category,title(name,desc)]])),
 snow:['Astana Airport',title('Snow at the next check?','Every half hour, Astana Airport files a weather report. I used eight winters of those reports to predict whether the next one would mention snow.')+
 entry('The last winter','One station or two?','I expected observations from the city to help. Across 5,145 forecasts, the airport alone did better.','<button class="load-weather" data-action="disk-'+projects.findIndex(p=>p.id==='snowfall')+'">Load the snowfall disk</button>')],
 contact:[person.location,title('Coffee?','I’m Shyngys, an engineer, triathlete and ultrarunner. '+contact)+
 '<div class="contact-links">'+person.profiles.map(([text,url])=>link(text==='LinkedIn'?'Message me on LinkedIn':text,url)).join('')+
 '<a href="'+cv.url+'" download="'+cv.file+'">Download CV · PDF</a></div>']
}
let skies
const reader=$('#reader'),detail=$('#detail'),marks=$('#markers'),world=$('#world'),canvas=$('#room')
let engine,failed=false,markers=true,lit=true,view='',timeout
let notebook,starting=false
const loading=$('#loading'),progress=$('#load-progress')
reader.hidden=true
document.body.classList.remove('booting')
function notify(msg){
 clearTimeout(timeout);$('#status').textContent=msg
 timeout=setTimeout(()=>$('#status').textContent='',2000)
}
// A short oscilloscope trace of the actual mix, sampled without new
// buffers per frame. Use the same time window at every device sample rate.
function monitorSignal(ctx,master){
 const analyser=ctx.createAnalyser()
 const bars=new Float32Array(145)
 const span=Math.round(ctx.sampleRate*.036)
 const lead=Math.ceil(ctx.sampleRate*.012)
 analyser.fftSize=2**Math.ceil(Math.log2(span+lead+1))
 const data=new Float32Array(analyser.fftSize)
 master.connect(analyser).connect(ctx.destination)
 return function sample(){
   analyser.getFloatTimeDomainData(data)
   // Start on a rising zero crossing so sustained notes hold their shape.
   let start=data.length-span-1
   const limit=start-lead
   while(start>limit && !(data[start-1]<=0 && data[start]>0))start--
   for(let i=0;i<bars.length;i++){
     const index=start+Math.round(i*span/(bars.length-1))
     bars[i]=Math.tanh(data[index]*26)
   }
   return bars
 }
}
function refreshAudio({running,music,mechanical,sample}){
 const active=Boolean(running&&music)
 engine?.music(active,sample)
 const label=active?'Mute music':'Play music'
 all('[data-action=sound]').forEach(b=>{
   b.setAttribute('aria-pressed',String(active))
   b.title=label+' · River Lights'
   b.setAttribute('aria-label',label)
 })
 $('#soundlabel').textContent=active?'Music on':'Music off'
 $('#os-tape button').textContent=label
 const listenButton=$('.listen [data-action=sound]')
 if(listenButton)listenButton.textContent=label
 $('#markers [data-action=sound] span').textContent=label
 $('#markers [data-action=sound]').setAttribute('aria-label','Headphones, '+label)
 const chain=$('[data-action=chain]')
 if(chain){
   chain.setAttribute('aria-pressed',String(mechanical))
   chain.textContent=mechanical?'Chain on':'Chain off'
 }
}
const audio=createSound(refreshAudio,monitorSignal)
const hideHelp=()=>$('#drag').style.opacity='0'
const archive=$('#project-room'),picker=$('#disk-picker'),story=$('#disk-story')
let activeProject=-1,opener
const choices=projects.map((p,i)=>{
 const b=document.createElement('button')
 b.type='button';b.dataset.project=i
 b.setAttribute('aria-keyshortcuts',String(i+1))
 b.style.setProperty('--accent',p.accent)
 b.innerHTML='<i aria-hidden="true"></i><span>'+p.name+'</span><kbd aria-hidden="true">'+(i+1)+'</kbd>'
 const mark=()=>engine?.hoverDisk(i)
 const clear=()=>engine?.hoverDisk(-1)
 b.addEventListener('mouseenter',mark);b.addEventListener('mouseleave',clear)
 b.addEventListener('focus',mark);b.addEventListener('blur',clear)
 $('#disk-list').append(b)
 return b
})
function onDisk(index){
 if(view!=='work')return
 if(index<0||activeProject!==index)return
 const p=projects[index]
 audio.disk()
 picker.hidden=true;story.hidden=false
 $('#case-detail').innerHTML='<span class="meta">'+p.name+' / '+p.topic+'</span><h2>'+p.question+'</h2><div class="try-links"><a href="#try-'+p.id+'">'+p.cta+'</a><a href="#notes-'+p.id+'">Journal</a></div><p>'+p.story+'</p><p>'+p.result+'</p><span class="sr">'+measures(p)+'</span><div class="project-links">'+link(p.source,p.url)+'<button class="copy-link" data-action="share"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 13 4-4m-5 1 5-5a4 4 0 0 1 6 6l-3 3m-2 0-5 5a4 4 0 0 1-6-6l3-3"/></svg><span aria-live="polite">Copy link</span></button></div>'
 archive.style.setProperty('--accent',p.accent)
 $('#disk-panel').scrollTop=0
 $('[data-action=eject]').focus({preventScroll:true})
}
function selectProject(index,approach=false){
 if(!engine||view!=='work')return
 const previous=activeProject
 activeProject=index
 picker.hidden=false;story.hidden=true
 $('#disk-panel').scrollTop=0
 $('#motor').textContent=index<0?'':'Loading '+projects[index].disk+'…'
 choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)))
 if(index<0&&previous>=0){audio.disk();choices[previous].focus({preventScroll:true})}
 else if(index>=0)choices[index].focus({preventScroll:true})
 engine.project(index,approach)
}
const rideControls='<section id="trainer" aria-label="Interactive bike trainer">'+
 '<div id="cadence"><span id="stroke">Drag a pedal</span><b><span id="rpm">0</span> RPM</b></div>'+
 '<div class="ride-actions"><button data-action="spin" aria-pressed="false">Spin pedals</button>'+
 '<button data-action="zoom-bike" aria-pressed="false">Chain view</button>'+
 '<button data-action="chain" aria-label="Chain sound" aria-pressed="true">Chain on</button></div>'+
 '<button class="bike-display" data-action="computer-bike" aria-pressed="false">Handlebar computer ↗</button></section>'
const watchControls='<div class="stopwatch"><h2>Stopwatch</h2>'+
 '<output role="timer" id="timer-value" aria-label="Elapsed time">00:00.0</output>'+
 '<div class="ride-actions"><button data-action="timer-toggle" id="timer-start">Start</button>'+
 '<button data-action="timer-lap" id="timer-lap">Lap</button><button data-action="timer-reset" id="timer-reset">Reset</button></div>'+
 '<p>Tap the watch to start or pause. The timer keeps running while you explore the room.</p>'+
 '<ol id="laps" aria-label="Last eight splits" aria-live="polite"></ol></div>'
const sport={bike:'Bike',run:'Run',race:'Race day',watch:'Watch'}
const medalControls='<div class="ride-actions race-controls"><button data-action="replay">Replay race</button>'+
 '<button data-action="flip" aria-pressed="false">Turn medal</button></div>'
function sportPanel(action){
 const tabs=Object.entries(sport).map(([key,name])=>'<button data-action="'+key+'" aria-pressed="'+(key===action)+'">'+name+'</button>').join('')
 const controls={bike:rideControls,race:medalControls,run:'<div class="ride-actions race-controls"><button data-action="ultra">Replay 100 km</button></div>'}
 const panel=action==='watch'?watchControls:controls[action]+content[action][1]
 return '<div class="sports" role="group" aria-label="Training views">'+tabs+'</div>'+panel
}
async function shareProject(){
 const button=$('.copy-link')
 const url=new URL(document.querySelector('link[rel=canonical]').href)
 url.hash=location.hash
 const label=button.querySelector('span')
 try{
   await navigator.clipboard.writeText(url.href)
   label.textContent='Copied'
   setTimeout(()=>{label.textContent='Copy link'},2200)
 }catch{
   const field=document.createElement('input')
   field.readOnly=true;field.value=url.href;field.setAttribute('aria-label','Project URL')
   button.parentElement.append(field);button.hidden=true;field.select()
 }
}
function perform(action){
 if(action==='aurora'){
   const active=engine.aurora()
   notify(active?'Northern lights · Look out the window':'Back to the Astana sky')
   const readout=$('#key-readout')
   if(readout)readout.textContent=active?'✦ Northern lights':'Astana sky'
   return
 }
 if(action==='drive')action='work'
 if(action==='eject'&&view==='work')return selectProject(-1)
 if(action.startsWith('disk-')){
   const approach=view!=='work'
   if(approach)perform('work')
   return selectProject(Number(action.slice(5)),approach)
 }
 if(action==='next-project'&&view==='work')return selectProject((activeProject+1)%projects.length)
 if(action==='share')return shareProject()
 if(action==='sound'){
   const {music}=audio.changeMusic()
   if(!view){
     hideHelp()
     notify(music?'River Lights · Lo-fi':'Music off')
   }
   return
 }
 if(action==='spin')return engine?.spin()
 if(view==='race'&&action==='flip'){
   const button=$('[data-action=flip]')
   const back=engine.flip()
   button.setAttribute('aria-pressed',String(back))
   button.textContent=back?'Show front':'Turn medal'
   return
 }
 if(view==='watch'&&action.startsWith('timer-'))return engine.timer(action.slice(6))
 if(action==='computer-bike'||action==='zoom-bike')return engine?.focusBike(action==='computer-bike')
 if(action==='chain')return audio.changeChain()
 if(action==='lamp'){
   lit=!lit;engine?.illuminate(lit)
   const btn=$('#markers [data-action=lamp]')
   btn.setAttribute('aria-pressed',String(lit))
   btn.querySelector('span').textContent=lit?'Dim lamp':'Brighten lamp'
   btn.setAttribute('aria-label',btn.querySelector('span').textContent)
   return
 }
 if(action==='marks'){
   markers=!markers;marks.hidden=!markers
   $('#marklabel').textContent=markers?'Hide points':'Show points'
   const toggle=$('[data-action=marks]')
   toggle.setAttribute('aria-pressed',String(markers));toggle.title=$('#marklabel').textContent
   return
 }
 if(action==='reset'){notify('');engine?.recenter();return}
 if(action==='reader'||action==='home'){
   const text=action==='reader'
   if(failed&&!text){history.replaceState(null,'',location.pathname+location.search);location.reload();return}
   if(view==='book')notebook.hide()
   if(!view&&text&&reader.hidden)opener=document.activeElement
   archive.hidden=detail.hidden=true
   view='';activeProject=-1
   document.body.classList.remove('focus','studying')
   reader.hidden=!text;world.hidden=text;world.inert=text||!engine;marks.hidden=text||!markers||!engine
   loading.hidden=text||!!engine
   skies?.active(!text)
   audio.pause(text)
   if(engine&&!failed)engine.setView('')
   if(text){
     reader.scrollTop=0
     if(failed)$('#reader header button').textContent='Retry 3D'
     $('.unavailable').hidden=!failed
     $('.unavailable').textContent='3D unavailable'
     reader.focus({preventScroll:true})
   }else{
     if(opener?.isConnected&&!opener.closest('[hidden],[inert]'))opener.focus({preventScroll:true})
     opener=null
   }
   return
 }
 if(!content[action]||!engine||action===view)return
 if(!view)opener=document.activeElement
 archive.hidden=true;activeProject=-1
 const switchingSport=sport[view]&&sport[action]
 if(view==='book'){
   notebook.hide();world.inert=false;document.body.classList.remove('studying')
 }
 view=action
 if(['desktop','replay','ultra'].includes(action)){
   world.inert=false;detail.hidden=true;marks.hidden=true
   document.body.classList.add('focus')
   engine.setView(action)
   return
 }
 if(action==='work'){
   world.inert=false;detail.hidden=true;marks.hidden=true
   document.body.classList.add('focus')
   archive.hidden=false;story.hidden=true;picker.hidden=false
   engine.setView('work');selectProject(-1)
   $('.room-return').focus({preventScroll:true})
   return
 }
 if(action==='book'){
   notebook.open()
   document.body.classList.add('focus','studying')
   world.inert=true;detail.hidden=true;marks.hidden=true
   engine?.setView('book')
   return
 }
 $('#category').textContent=content[action][0]
 const studio=['keys','phones'].includes(action)
 const switches=studio?'<div class="sports" role="group" aria-label="Music views"><button data-action="keys" aria-pressed="'+(action==='keys')+'">Keyboard</button><button data-action="phones" aria-pressed="'+(action==='phones')+'">Headphones</button></div>':''
 $('#copy').innerHTML=sport[action]?sportPanel(action):switches+content[action][1]
 $('#copy h2').id='section-title'
 audio.refresh()
 document.body.classList.add('focus')
 detail.hidden=false;detail.scrollTop=0;marks.hidden=true
 engine?.setView(action)
 const focus=action==='keys'?canvas:switchingSport?$('.sports [aria-pressed=true]'):$('.back')
 focus.focus({preventScroll:true})
}
// Keep a single history entry for each visit to a section. Switching disks
// or training views updates the link without making Back retrace each click.
const routes={'#notebook':'book','#triathlon':'bike','#running':'run','#race':'race','#watch':'watch',
 '#window':'snow','#contact':'contact','#reader':'reader','#projects':'work','#desktop':'desktop','#replay':'replay',
 '#keyboard':'keys','#headphones':'phones','#ultra':'ultra',
 ...Object.fromEntries(projects.map((p,i)=>['#'+p.id,'disk-'+i]))}
function current(){
 if(!reader.hidden)return 'reader'
 if(view==='work'&&activeProject>=0)return 'disk-'+activeProject
 return view||'home'
}
function updateTitle(){
 const name=!reader.hidden?'Quick view':view==='work'&&activeProject>=0?projects[activeProject].name:content[view]?.[0]
 document.title=name?name+' · '+siteName:siteName+' · '+person.name
}
function activate(action){
 if(program('#'+action)){
   history.pushState({fromDisk:true},'','#'+action)
   followLocation()
   return
 }
 const before=current()
 perform(action)
 if(before===current())return
 updateTitle()
 const hash=Object.keys(routes).find(key=>routes[key]===current())||''
 if(hash===location.hash)return
 const url=location.pathname+location.search+hash
 if(before==='home')history.pushState({fromRoom:true},'',url)
 else if(!hash&&history.state?.fromRoom)history.back()
 else history.replaceState(history.state,'',url)
 if(reader.hidden&&!engine&&!failed)startRoom()
}
const dialog=$('#lab')
let forecasting=false
const lab=labWindow(dialog,{
 duck:audio.duck,
 weather(report){
   if(!engine||(!report&&!forecasting))return
   forecasting=!!report
   document.body.classList.toggle('forecasting',forecasting)
   engine.forecast(report,skies.snapshot())
 },
 back(){
   if(history.state?.fromDisk)history.back()
   else{
     history.replaceState(null,'','#reader')
     followLocation()
   }
 },
 change(hash){history.replaceState(history.state,'',hash);followLocation()}
})
function followLocation(){
 const demo=program(location.hash)
 if(demo){
   if(!engine&&reader.hidden)perform('reader')
   lab.open(demo,!!engine&&view==='work'&&reader.hidden&&!failed)
   document.title=demo.project.name+' · '+(demo.notes?'Journal':'Demo')+' · '+siteName
   return
 }
 lab.close()
 const action=routes[location.hash]||'home'
 if(action==='reader'||failed){
   if(reader.hidden)perform('reader')
 }else{
   if(!reader.hidden)perform('home')
   if(!engine)startRoom()
   else if(action!==current()){
     if(view==='work'&&action==='work')selectProject(-1)
     else perform(action)
   }
 }
 updateTitle()
}
document.addEventListener('click',e=>{
 if(dialog.open)return
 const zone=e.target.closest('[data-zone]')
 if(zone)return engine?.zone(zone.dataset.zone==='training')
 const launch=e.target.closest('.try-links a,#study-notes')
 if(launch&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
   e.preventDefault()
   return activate(launch.dataset.study||launch.hash.slice(1))
 }
 const note=e.target.closest('button[data-note]')
 if(note&&view==='keys')return engine.play(note.dataset.note)
 const choice=e.target.closest('button[data-project]')
 if(choice)return activate('disk-'+choice.dataset.project)
 if(e.target.closest('#loading a')){e.preventDefault();return activate('reader')}
 const shortcut=e.target.closest('[data-scroll]')
 if(shortcut){
   const section=document.getElementById(shortcut.dataset.scroll)
   section.focus({preventScroll:true})
   section.scrollIntoView({block:'start'})
   return
 }
 const b=e.target.closest('button[data-action]')
 if(b)activate(b.dataset.action)
})
document.addEventListener('keydown',e=>{
 if(dialog.open)return
 if(!reader.hidden){if(e.key==='Escape'&&!failed)activate('home');return}
 if(view==='bike'&&e.code==='Space'&&e.target===canvas){e.preventDefault();if(!e.repeat)engine.spin()}
 if(view==='keys'){
   const id=typingKey(e)
   if(id){e.preventDefault();if(!e.repeat)engine.play(id);return}
 }
 if(e.key==='Escape')activate(view==='work'&&activeProject>=0?'eject':view==='replay'?'race':view==='ultra'?'run':'home')
 if(view==='work'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^[1-5]$/.test(e.key))activate('disk-'+(Number(e.key)-1))
})
canvas.addEventListener('pointerdown',hideHelp,{once:true})
function fallback(){
 failed=true;perform('reader');updateTitle()
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()})
window.addEventListener('hashchange',followLocation)
async function startRoom(){
 if(starting||engine||failed)return
 starting=true
 const poster=loading.querySelector('img')
 poster.src=poster.dataset.src
 audio.begin()
 try{
   // Only 3D visitors load Three, the notebook and high-resolution surfaces.
   const [{createRoom},{bindNotebook},{bindSky}]=await Promise.all([import('./scene.js?v=7be768d07b9c'),import('./notebook.js?v=76f4e717a995'),import('./sky-controls.js?v=d8ac9288bbe8')])
   progress.value=19
   notebook=bindNotebook(index=>engine?.readEntry(index),()=>activate('home'))
   skies=bindSky(snapshot=>{if(!forecasting)engine?.sky(snapshot)})
   if(!reader.hidden)skies.active(false)
   engine=await createRoom(canvas,activate,notebook,onDisk,audio,skies.snapshot(),value=>{progress.value=value})
   engine.sky(skies.snapshot())
   if(failed)return
   progress.value=100
   audio.refresh()
   loading.hidden=true;world.inert=!reader.hidden;marks.hidden=!markers||!reader.hidden
   followLocation()
   setTimeout(hideHelp,8500)
 }catch(error){
   console.error('Room initialization failed',error)
   fallback()
 }
}
followLocation()
