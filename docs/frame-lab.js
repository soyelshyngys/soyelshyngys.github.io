// FrameBench v0.3 historical validation examples, paraphrased. Data from KlingAI
// Research, VideoGen-RewardBench (Apache 2.0). See the credits linked below.
// Each score is total win + half-tie credit against 11 other generators,
// from judgments.v1.json. The sketches never represent particular generators.
export const takes=[
 {food:'Chinese',shots:['Steamed dumplings','Noodle soup'],kling:2.5,minimax:11},
 {food:'Western',shots:['Blueberry pancakes','Spaghetti'],kling:11,minimax:10}
]
const pct=n=>(100*n/11).toFixed(1).replace(/\.0$/,'')+'%'

export function outcome(scene){
 const change=scene.minimax-scene.kling
 return {
   fixed:pct(scene.kling),routed:pct(scene.minimax),
   verdict:'The switch '+(change>0?'helped':'hurt')+' by '+(100*Math.abs(change)/11).toFixed(1)+' points.'
 }
}

// Exact two-model slice of FrameBench historical.v1.json for these briefs.
// Each disjoint group = [sum(idf²), sum(idf × (MiniMax − Kling) coefficient)].
// All active terms occur once. Removing the opening phrase drops seven
// features, with no new bigrams. “Western” is outside the fitted vocabulary.
export function forecast(food,closeUp){
 const common=[125.21867346058761,2.617956520579595]
 const opening=[72.82341266187234,3.3000252680471744]
 const chinese=[25.502947465550545,-.26723962172563853]
 const groups=[common]
 if(closeUp)groups.push(opening)
 if(food==='Chinese')groups.push(chinese)
 const norm=Math.sqrt(groups.reduce((n,[square])=>n+square,0))
 const margin=groups.reduce((n,[,dot])=>n+dot,0)/norm-.2820660797919248
 return 1/(1+Math.exp(-margin))
}

const tau=Math.PI*2
// Original tabletop motion studies. Paint the detailed static layers once,
// then composite the moving props at 24 fps in a 480 × 216 viewfinder.
function study(canvas,western,overhead){
 const ctx=canvas.getContext('2d')
 const plate=document.createElement('canvas')
 plate.width=canvas.width
 plate.height=canvas.height
 let c=plate.getContext('2d')
 const near=(x,y,r,draw)=>{
   c.save()
   c.translate(x,y)
   c.rotate(r)
   draw()
   c.restore()
 }
 function path(d,fill,stroke,width=1){
   const p=typeof d==='string'?new Path2D(d):d
   if(fill){c.fillStyle=fill;c.fill(p)}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
 }
 function oval(x,y,w,h,fill,stroke,width){
   const shape=new Path2D()
   shape.ellipse(x,y,w,h,0,0,tau)
   path(shape,fill,stroke,width)
 }
 function rect(x,y,w,h,color){
   c.fillStyle=color
   c.fillRect(x,y,w,h)
 }
 function gradient(x,y,w,h,...stops){
   const value=c.createLinearGradient(x,y,x+w,y+h)
   stops.forEach((color,i)=>value.addColorStop(i/(stops.length-1),color))
   return value
 }
 const pearl='#fff7d6',ink='#24223c',shade='#32112e50'
 const scallion=(x,y)=>oval(x,y,4,2.4,'#145441','#bed553',2)
 function berry(x,y,s){
   near(x,y,0,()=>{
     oval(2,5,s,s,shade)
     oval(0,0,s,s,gradient(-s,-s,1.3*s,1.5*s,'#9bc5ea','#4d538f',ink))
     path('M-5 -3L-2 -4L0 -7L1 -4L4 -3L1 -2L0 0L-2 -2Z',ink)
     oval(-4,-6,2,1,'#dfe4ff')
   })
 }
 function dumpling(x,y,angle){
   near(x,y,angle,()=>{
     path('M-39 7Q-28 -23 3 -21Q32 -20 40 8Q4 31 -39 7Z',
       gradient(0,-12,1,32,pearl,'#ffd894','#df8654'),'#964229',1.3)
     for(let i=-3;i<=3;i++){
       near(i*9,-19+i*i*1.3,i*.17,()=>{
         path('M-7 12Q-8 -6 0 -4L5 -2Q-3 2 3 19',pearl,'#d98d50',1.3)
       })
     }
   })
 }
 function base(){
   rect(-60,-60,600,336,overhead?'#114a54':'#943338')
   near(95,82,.36,()=>{
     rect(-260,-260,280,560,overhead?'#e79361':'#f9c576')
     for(let n=-260;n<260;n+=14){
       rect(n,-250,1,580,'#fff8c42e')
       rect(-260,n,310,1,'#fff8c43f')
     }
     rect(-7,-270,5,580,pearl)
   })
   // Saucers, a glass of tea and a striped cloth at the edge of frame.
   for(const [x,y,r] of [[421,21,52],[31,196,81]]){
     oval(x+9,y+16,r,r*.83,shade)
     oval(x,y+5,r,r*.83,'#ceb5a0')
     oval(x,y,r,r*.83,pearl)
     oval(x,y,r-6,r*.83-5,null,'#356088',2)
     oval(x,y,r-13,r*.83-12,gradient(-20,y-27,0,55,'#481524','#b53622','#e77a1c'))
     oval(x-15,y-13,10,3,'#ffebbf9a')
   }
   near(446,145,-.88,()=>{
     rect(-136,-16,272,32,shade)
     for(const y of [-14,2]){
       rect(-126,y,269,9,ink)
       rect(-126,y,269,2,'#ee9160')
       rect(57,y,6,9,'#ffbc51')
     }
   })
   oval(255,156,179,103,shade)
   oval(246,155,167,98,shade)
 }
 function side(){
   if(western){
     oval(237,140,176,96,'#bcc6be')
     oval(237,133,176,96,pearl)
     oval(237,133,163,86,null,'#308f95',4)
     oval(237,151,135,64,shade)
     for(let i=0;i<4;i++){
       const y=139-i*23,x=234+5*Math.cos(i*3)
       oval(x,y+14,124,52,gradient(x-113,0,242,12,'#f9a543','#ffd283','#cd6429','#7d3123'))
       oval(x,y,124,52,gradient(x-114,y-2,166,43,'#ffe894','#ee9833','#bd4d18'),'#ffcb76',3)
     }
     path('M140 67Q231 17 322 67Q328 99 302 101V147Q297 162 291 147V121Q280 106 255 116V155Q246 175 241 154V117Q191 111 140 67Z','#a43c19bb')
     path('M245 121L245 148M295 118L295 140M211 104L227 108',null,'#ffbf5a',3)
     path('M182 61L229 45L267 61V73L223 87L182 74Z','#e99925')
     path('M182 61L229 45L267 61L223 77Z','#ffeb90',pearl,2)
     for(const [x,y] of [[179,84],[159,78],[285,53],[315,143],[157,178],[136,173]])berry(x,y,11)
   }else{
     const wood=gradient(80,0,313,0,'#da742a','#ffcc80','#ef943d','#863526')
     for(const y of [148,126,102]){
       oval(233,y,160,92,wood,'#8b3723',2)
     }
     for(const x of [111,129,321,339])rect(x,x<160?169:171,7,43,'#8d311a66')
     oval(233,89,160,92,'#ffc672','#8c4226',2)
     oval(233,89,147,83,'#92462b','#e68938',3)
     oval(233,97,137,74,'#4e6a39')
     for(let i=-3;i<=3;i++)path('M233 165Q'+(233+i*52)+' 95 '+(233+i*36)+' 46',null,'#91a144',3)
     for(const [x,y,a] of [[169,61,-.47],[291,60,.4],[134,110,-.8],[323,112,.83],[201,139,-.14],[269,139,.18]]){
       oval(x,y+8,36,16,shade)
       dumpling(x,y,a)
     }
     for(let i=0;i<21;i++)scallion(226+Math.cos(i*4)*112,95+Math.sin(i*7)*46)
   }
 }
 function bowl(){
   near(240,108,0,()=>{
     oval(0,7,151,151,'#d8c5ae')
     oval(0,0,151,151,pearl)
     oval(0,0,145,145,null,'#357888',3)
     for(let i=0;i<52;i++)near(0,0,tau*i/52,()=>path('M-6 141L0 131L6 141Z','#267588'))
     oval(0,0,125,125,western?'#a3271f':'#763222','#eb9841',3)
     for(let i=0;i<29;i++){
       near(0,0,i*2.4,()=>{
         const r=111-2.85*i
         oval(0,7,r,r*.72,null,'#c0531b',8)
         oval(0,7,r,r*.72,null,i%2?'#ffdc78':'#ffb33a',4)
       })
     }
     if(western){
       for(const [x,y] of [[-80,19],[-4,64],[59,-48],[36,17],[-40,-58]]){
         oval(x,y+7,25,24,'#851d11')
         oval(x,y,25,24,gradient(x-16,y-17,30,30,'#ff9447','#d63e1c','#a9200c'))
         oval(x-8,y-12,7,3,'#ffbc77')
       }
     }else{
       for(const [x,y,a] of [[17,57,.38],[-67,-37,-.8]]){
         near(x,y,a,()=>{
           oval(0,4,45,30,shade)
           oval(0,0,45,30,pearl)
           oval(-6,0,23,22,'#eb6d22','#ffbd21',4)
           oval(-12,-11,9,4,'#ffdf70')
         })
       }
     }
     for(let i=0;i<6;i++)near(0,0,i*1.09,()=>{
       const y=i%2?69:0
       path('M0 '+y+'q-28 18 0 46q30 -16 0 -46','#227052')
       rect(-1,y+6,2,38,'#93bd54')
     })
     for(let i=0;i<75;i++){
       const x=Math.cos(i*7)*112*Math.sin(i)
       const y=Math.sin(i*7)*109*Math.sin(i)
       if(western)rect(x,y,6,2.7,pearl)
       else scallion(x,y)
     }
   })
 }
 c.scale(canvas.width/480,canvas.height/216)
 c.lineJoin='round'
 base()
 if(overhead)bowl()
 else side()
 rect(0,0,480,216,gradient(0,0,480,216,'#fff9ae50','#ffdc7408','#4e0b2d52'))
 c=ctx
 return phase=>{
   c.save()
   c.scale(canvas.width/480,canvas.height/216)
   c.translate(240,108)
   const wave=Math.cos(phase)
   const zoom=overhead?1.14+.03*wave:1.09+.055*wave
   c.scale(zoom,zoom)
   if(overhead)c.rotate(.055*Math.sin(phase))
   c.translate(-240,-108)
   c.drawImage(plate,0,0,480,216)
   if(overhead){
     // Drifting steam, with sesame or grated cheese falling into the bowl.
     for(let i=0;i<20;i++){
       const t=(phase/tau*2+i*.37)%1
       c.globalAlpha=Math.sin(t*Math.PI)
       near(238+86*Math.cos(i*14)+12*Math.sin(i+t*5),t*184-17,i+t*4,()=>{
         oval(3,4,5,2,shade)
         oval(0,0,5,2,pearl)
       })
     }
     c.globalAlpha=1
   }else if(western){
     for(let i=0;i<4;i++){
       const t=(phase/tau+i*.18)%1
       const x=108+261*t
       const y=170-68*Math.abs(Math.sin(t*Math.PI*2))*(1-t)-290*(t-.53)**2
       oval(x,175,10,4,shade)
       near(x,y-260*(2*t-1)**8,10*t,()=>berry(0,0,12))
     }
   }else{
     const lift=(1-wave)*33
     oval(232,91,37-lift*.21,13-lift*.1,shade)
     near(232+lift*.35,77-lift,-lift*.003,()=>{
       path('M22 3L168 -141',null,ink,8)
       dumpling(0,0,0)
       path('M-18 8L144 -148',null,ink,9)
       path('M-19 7L143 -149',null,'#de8d4e',2)
     })
   }
   if(!western||overhead)for(let i=0;i<5;i++){
     const t=(phase/tau*2+i*.41)%1
     near(123+i*49,164-t*140,.14*Math.sin(phase+i),()=>{
       c.globalAlpha=.33*Math.sin(Math.PI*t)
       path('M0 0Q-19 -22 0 -39T1 -85Q13 -61 5 -41T0 0',pearl)
     })
   }
   c.restore()
 }
}

export function mount(root){
 root.innerHTML=`<div class="frame-lab">
   <h2 class="lab-title">Which shot fits the brief?</h2>
   <div class="lab-actions">
     <span>Restaurant table, close-up</span>
     <select aria-label="Choose a cuisine">${takes.map(({food},i)=>`<option value="${i}">${food} cuisine</option>`).join('')}</select>
     <button data-motion></button>
   </div>
   <div class="frame-pair">${['A','B'].map(letter=>`<button data-shot="${letter}" aria-pressed="false">
     <canvas width="768" height="346" aria-hidden="true"></canvas><span></span>
   </button>`).join('')}</div>
   <p class="frame-caption">Illustrations drawn for this demo. Your vote stays in this tab.</p>
   <div aria-live="polite" data-result></div>
 </div>`
 const select=root.querySelector('select')
 const play=root.querySelector('[data-motion]')
 const result=root.querySelector('[data-result]')
 const buttons=[...root.querySelectorAll('[data-shot]')]
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let playing=!reduced.matches
 let animation,draw=[],elapsed=0,previous=null,visible=true
 function paint(){
   draw.forEach(render=>render(tau*(elapsed%5400)/5400))
 }
 function tick(now){
   const delta=now-previous
   if(delta>=1000/24){
     elapsed+=Math.min(delta,100)
     previous=now
     paint()
   }
   animation=requestAnimationFrame(tick)
 }
 function toggle(on){
   cancelAnimationFrame(animation)
   playing=on
   play.textContent=on?'Ⅱ Pause':'▶ Play'
   if(playing&&visible){
     previous=performance.now()
     animation=requestAnimationFrame(tick)
   }
 }
 function load(){
   const index=Number(select.value)
   elapsed=0
   draw=buttons.map((button,i)=>{
     button.setAttribute('aria-pressed','false')
     button.querySelector('span').textContent=button.dataset.shot+' · '+takes[index].shots[i]
     return study(button.querySelector('canvas'),index===1,i===1)
   })
   paint()
   result.textContent='Pick A or B to see how the router answered the same brief.'
 }
 const seen=new Set()
 function pick(button){
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
   const index=Number(select.value)
   const {food}=takes[index]
   seen.add(index)
   const {fixed,routed,verdict}=outcome(takes[index])
   const other=1-index
   result.innerHTML=`<div class="frame-report lab-result">
     <div class="lab-tag">Archived videos · ${food} cuisine</div>
     You picked ${button.dataset.shot}. In the original study, my TF-IDF router switched from Kling 1.5 to MiniMax. <b>${verdict}</b>
     <div class="frame-details"><div>
     <div class="frame-bars">${[['Kling 1.5',fixed],['MiniMax',routed]].map(([name,score])=>`<div>${name}<i style="--score:${score}"></i><strong>${score}</strong></div>`).join('')}</div>
     <small>Credit against 11 opponents, with half a point for a tie. <a href="https://soyelshyngys.github.io/FrameBench/sources.txt" target="_blank" rel="noopener noreferrer">VideoGen-RewardBench ↗</a></small>
     </div><div class="frame-what">
       <div class="lab-tag">Head-to-head forecast</div>
       <label><input type="checkbox" checked> Include “close up shot of”</label>
       <output></output>
     </div></div>
     ${seen.size===2?'<p>MiniMax won once. The router picked it twice. Its vocabulary left out “Western”.</p>':''}
     <button>Try ${takes[other].food} cuisine →</button>
   </div>`
   const opening=result.querySelector('input')
   function predict(){
     const p=forecast(food,opening.checked)
     const pick=p>.5?'MiniMax':'Kling 1.5'
     const share=(100*Math.max(p,1-p)).toFixed(1)
     result.querySelector('output').textContent=pick+' at '+share+'%. '+(opening.checked?
       'Untick to test a shorter prompt.':'The pick flipped. No clips were judged for this edit.')
   }
   opening.onchange=predict
   predict()
   result.querySelector('button').onclick=()=>{
     select.value=String(other)
     load()
     select.focus({preventScroll:true})
     root.scrollTop=0
   }
   result.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'})
 }
 buttons.forEach(button=>button.onclick=()=>pick(button))
 select.onchange=load
 play.onclick=()=>toggle(!playing)
 const preference=()=>{if(reduced.matches)toggle(false)}
 const viewport=new IntersectionObserver(([entry])=>{
   if(visible===entry.isIntersecting)return
   visible=entry.isIntersecting
   toggle(playing)
 },{root})
 viewport.observe(root.querySelector('.frame-pair'))
 reduced.addEventListener('change',preference)
 load()
 toggle(playing)
 return ()=>{
   cancelAnimationFrame(animation)
   playing=false
   viewport.disconnect()
   reduced.removeEventListener('change',preference)
   draw=[]
 }
}
