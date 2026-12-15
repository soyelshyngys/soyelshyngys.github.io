import {startGroove} from './groove.js?v=e3b238998438'
import {tau,front} from './transmission.js?v=64a0c36fb55d'

// A continuously variable drive sound. The roller pulse rate follows chain
// travel. The hub has a second pulse train, audible only when the clutch slips.
export function trainerSound(ctx,output){
 const channels=[]
 const rate=24000
 let seed=465
 const noise=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2147483648-1)
 function loop(rateHz,cycles,fn){
   const data=ctx.createBuffer(1,Math.round(rate*cycles/rateHz),rate)
   const pcm=data.getChannelData(0)
   for(let i=0;i<pcm.length;i++){
     const phase=cycles*i/pcm.length
     pcm[i]=fn(phase,Math.floor(phase),(phase%1)/rateHz)
   }
   const source=ctx.createBufferSource(),level=ctx.createGain()
   source.buffer=data;source.loop=true;level.gain.value=0
   source.connect(level).connect(output);source.start()
   const channel={source,level}
   channels.push(channel)
   return (freq,amp)=>{
     source.playbackRate.setTargetAtTime(Math.max(.08,freq/rateHz),ctx.currentTime,.041)
     level.gain.setTargetAtTime(amp,ctx.currentTime,amp ? .028 : .061)
   }
 }
 const roller=loop(60,48,(phase,i,t)=>{
   const a=[.76,.98,.61,1.1,.81,.96][i%6]*(i===0?1.4:1)
   const strike=.62*noise()+.40*Math.sin(14830*t)+.29*Math.sin(27780*t)
   return a*strike*Math.exp(-t*690)+.12*noise()+.073*Math.sin(tau*phase)
 })
 const hub=loop(37,36,(phase,i,t)=>{
   const impact=.61*Math.sin(t*10280)+.47*noise()+.25*Math.sin(t*21910)
   return impact*(i%3===0?1:.66)*Math.exp(-t*618)
 })
 let low=0
 const fan=loop(98,98,(x,i,t)=>{
   low=low*.83+.17*noise()
   return .18*Math.sin(tau*x)+.081*Math.sin(2*tau*x)+low*Math.min(1,x,98-x)
 })
 return {
   set({speed=0,omega=0,ratchet=0}={}){
     const drive=Math.abs(speed)*front.teeth/tau,buzz=ratchet*16/tau
     roller(drive,Math.min(.155,Math.sqrt(drive)*.018))
     hub(buzz,Math.min(.115,Math.sqrt(buzz)*.018))
     fan(31+omega*3.35,Math.min(.103,omega*.0042))
   },
   stop(){for(const {source} of channels)source.stop()}
 }
}

function readPreference(key){
 try{return localStorage.getItem(key)!=='off'}catch{return true}
}
function remember(key,value){
 try{localStorage.setItem(key,value?'on':'off')}catch{}
}

export function createSound(report,signal){
 let music=readPreference('astana-music'),mechanical=readPreference('astana-chain')
 let ctx,mix,musicBus,track,mechanism,sample,paused=false,ducked=false
 let lastDrive={},rolling=false
 function state(){
   const running=!paused&&ctx?.state==='running'
   return {running,music,mechanical,sample:running&&music?sample:null}
 }
 const update=()=>report(state())
 function setup(){
   if(ctx&&ctx.state!=='closed')return
   const Hardware=window.AudioContext||window.webkitAudioContext
   if(!Hardware)return
   ctx=new Hardware()
   mix=ctx.createGain();mix.gain.value=.92
   musicBus=ctx.createGain();musicBus.gain.value=.28;musicBus.connect(mix)
   sample=signal(ctx,mix)
   ctx.addEventListener('statechange',update)
 }
 function start(){
   if(paused||document.hidden)return
   try{
     setup()
     if(!ctx)return
     if(ctx.state!=='running')ctx.resume().catch(update)
     if(music&&!track)track=startGroove(ctx,musicBus)
     if(ctx.state==='running')update()
   }catch{update()}
 }
 function musicLevel(){
   if(ctx)musicBus.gain.setTargetAtTime(ducked ? .012 : rolling&&mechanical ? .115 : .28,ctx.currentTime,.19)
 }
 function drive(values){
   lastDrive=values
   const audible=mechanical&&!paused&&(Math.abs(values.speed)>.012||values.omega>.02)
   if(audible!==rolling){
     rolling=audible
     musicLevel()
     if(rolling&&ctx&&!mechanism)mechanism=trainerSound(ctx,mix)
     if(!rolling)mechanism?.set()
   }
   if(rolling)mechanism?.set(values)
 }
 // A suspended playback request stays pending until a real user gesture.
 function unlock(e){
   if(paused||document.hidden||(!music&&!rolling)||ctx?.state==='running'||e.target.closest?.('[data-action="sound"]'))return
   start()
 }
 for(const name of ['pointerdown','touchend','keydown','click'])document.addEventListener(name,unlock,{capture:true,passive:true})
 function visibility(){
   if(!ctx){if(music)start();return}
   if(paused||document.hidden){
     mechanism?.set()
     ctx.suspend().catch(()=>{})
   }else if(music||rolling)start()
 }
 document.addEventListener('visibilitychange',visibility)
 window.addEventListener('pagehide',()=>{if(ctx?.state==='running')ctx.suspend().catch(()=>{})})
 window.addEventListener('pageshow',visibility)
 return {
   duck(on){ducked=on;musicLevel()},
   begin(){if(music)start();update()},
   refresh:update,
   changeMusic(){
     if(music&&ctx?.state!=='running')start()
     else{
       music=!music
       remember('astana-music',music)
       if(music)start()
       else {track?.stop();track=null}
     }
     update()
     return state()
   },
   changeChain(){
     mechanical=!mechanical;remember('astana-chain',mechanical)
     if(mechanical)start()
     drive(lastDrive);update()
   },
   pause(value){if(value!==paused){paused=value;visibility();update()}},
   engage(){if(mechanical)start()},
   drive,
   // Short piano notes are played only on an explicit key press. Leave the
   // backing track's saved preference and its separate gain untouched.
   note(frequency){
     if(paused||document.hidden)return
     start()
     if(!ctx)return
     const now=ctx.currentTime
     for(const [multiple,level,tail] of [[1,.093,.88],[2.004,.034,.43],[3.99,.016,.12],[10.4,.006,.028]]){
       const source=ctx.createOscillator(),gain=ctx.createGain()
       source.frequency.value=frequency*multiple
       gain.gain.setValueAtTime(0,now)
       gain.gain.linearRampToValueAtTime(level,now+.005)
       gain.gain.exponentialRampToValueAtTime(.0001,now+tail)
       source.connect(gain).connect(mix)
       source.start(now);source.stop(now+tail+.005)
     }
   },
   disk(){
     if(!ctx||!music||ctx.state!=='running')return
     for(const [offset,freq] of [[0,660],[.039,236],[.096,148]]){
       const at=ctx.currentTime+offset
       const click=ctx.createOscillator(),env=ctx.createGain()
       click.type='triangle';click.frequency.setValueAtTime(freq,at)
       click.frequency.exponentialRampToValueAtTime(64,at+.036)
       env.gain.setValueAtTime(.16,at);env.gain.exponentialRampToValueAtTime(.0001,at+.049)
       click.connect(env).connect(mix);click.start(at);click.stop(at+.05)
     }
   }
 }
}
