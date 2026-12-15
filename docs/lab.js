import {projects} from './projects.js?v=4dc8da8e103d'

// One program per disk. A direct URL also works without a WebGL context.
const programs={
 tumour:()=>import('./scan-lab.js?v=ebe604e5394f'),
 matcher:()=>import('./match-lab.js?v=fbb98d623124'),
 snowfall:()=>import('./snow-lab.js?v=81b1ddc31a3a'),
 whisper:()=>import('./voice-lab.js?v=c12093e90e9b'),
 framebench:()=>import('./frame-lab.js?v=8a6e50f63c68')
}
const styles={
 snowfall:'./snow-lab.css?v=a5c7abd0ff40',whisper:'./voice-lab.css?v=3e394dffa6c3',framebench:'./frame-lab.css?v=c7e346da4683'
}
function style(href){
 if(!href||document.querySelector('link[href="'+href+'"]'))return
 const link=document.createElement('link')
 link.rel='stylesheet';link.href=href
 document.head.append(link)
}
export function program(hash){
 const match=/^#(try|notes)-([a-z]+)$/.exec(hash)
 if(!match||!Object.hasOwn(programs,match[2]))return null
 return {notes:match[1]==='notes',project:projects.find(p=>p.id===match[2])}
}

export function labWindow(dialog,{weather,duck,back,change}){
 let cleanup,load=0
 function clear(){
   ++load
   cleanup?.()
   cleanup=null
   duck(false)
   weather(null)
 }
 function close(){
   if(!dialog.open)return
   clear()
   dialog.close()
   dialog.replaceChildren()
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();back()})
 dialog.addEventListener('click',e=>{
   const button=e.target.closest('[data-panel]')
   if(!button)return
   const tab=button.dataset.panel
   if(tab==='exit')back()
   else if(button.getAttribute('aria-pressed')!=='true')change('#'+tab+'-'+dialog.dataset.disk)
 })
 async function open({project:p,notes},windowView){
   clear()
   const serial=load
   if(!notes)style(styles[p.id])
   const split=p.id==='snowfall'&&!notes
   dialog.className=split?'forecast '+(windowView?'room-sky':'flat-sky'):''
   dialog.dataset.disk=p.id
   dialog.style.setProperty('--accent',p.accent)
   dialog.innerHTML=`<div class="lab-screen">
     <div class="lab-bar"><strong id="lab-name">${p.name}</strong><button data-panel="exit" aria-label="Close project">×</button></div>
     <div class="lab-tabs"><button data-panel="try" aria-pressed="${!notes}">Demo</button><button data-panel="notes" aria-pressed="${notes}">Journal</button>
       <a href="${p.url}" rel="noopener noreferrer" target="_blank">Source ↗</a></div>
     <div class="lab-body" tabindex="0" aria-label="${notes?'Engineering journal':'Interactive demo'}"><p role="status">Opening disk…</p></div>
   </div>${split?'<span id="lab-weather"></span>':''}`
   if(!dialog.open)dialog.showModal()
   dialog.querySelector('[aria-pressed=true]').focus({preventScroll:true})
   const body=dialog.querySelector('.lab-body')
   try{
     const app=await (notes?import('./field-notes.js?v=e203d7198ba1'):programs[p.id]())
     if(serial!==load)return
     body.replaceChildren()
     cleanup=app.mount(body,{project:p,duck,weather:report=>{
       if(serial!==load||!split)return
       dialog.dataset.sky=report.mode
       dialog.querySelector('#lab-weather').textContent=report.caption+' · Astana'
       if(windowView)weather(report)
     }})
   }catch(error){
     if(serial!==load)return
     console.error(error)
     body.innerHTML='<p role="alert">Couldn’t open this disk. Check the connection or try the source above.</p><button>Try again</button>'
     body.querySelector('button').onclick=()=>open({project:p,notes},windowView)
   }
 }
 return {open,close}
}
