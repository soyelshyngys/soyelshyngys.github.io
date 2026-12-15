import {projects} from './projects.js?v=b5f56f8e02fb'

// One program per disk. A direct URL also works without a WebGL context.
const programs={
 tumour:()=>import('./scan-lab.js?v=a054bb5d0193'),
 matcher:()=>import('./match-lab.js?v=ee16fe852955'),
 snowfall:()=>import('./snow-lab.js?v=e837141f9782'),
 whisper:()=>import('./voice-lab.js?v=155cbce6f649'),
 framebench:()=>import('./frame-lab.js?v=10d7548c34b2')
}
const styles={
 tumour:'./scan-lab.css?v=c61629ec302e', matcher:'./match-lab.css?v=37315e77379a',
 snowfall:'./snow-lab.css?v=b769063a16be',whisper:'./voice-lab.css?v=750e4b1ff30b',framebench:'./frame-lab.css?v=11a896615fdd'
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
 let current,suspended,load=0
 // Keep a visitor's edits and threshold while they consult the journal.
 // The microphone is always disposed on navigation, including tab changes.
 function clear(preserve=false){
   ++load
   if(preserve&&current?.mounted&&!current.notes){
     current.top=current.body.scrollTop
     suspended=current
   }else current?.dispose?.()
   if(!preserve){suspended?.dispose?.();suspended=null}
   current=null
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
   const sameDisk=dialog.dataset.disk===p.id&&p.id!=='whisper'
   clear(sameDisk&&(notes||!!suspended))
   const serial=load
   if(!notes)style(styles[p.id])
   if(!notes&&p.id==='whisper')style('./dictate.css?v=09b945d0e5aa')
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
   function present(report){
     dialog.dataset.sky=report.mode
     dialog.querySelector('#lab-weather').textContent=report.caption+' · Astana'
     if(windowView)weather(report)
   }
   if(!notes&&suspended){
     current=suspended;suspended=null
     body.replaceWith(current.body)
     current.body.scrollTop=current.top
     if(split&&current.report)present(current.report)
     return
   }
   const panel=current={body,notes}
   try{
     const [app,microphone]=await Promise.all([notes?import('./field-notes.js?v=56bbe0643649'):programs[p.id](),!notes&&p.id==='whisper'?import('./dictate.js?v=771c628ec125'):null])
     if(serial!==load)return
     body.replaceChildren()
     panel.dispose=app.mount(body,{project:p,duck,weather:report=>{
       panel.report=report
       if(panel===current&&split)present(report)
     }})
     if(microphone&&body.querySelector('[data-dictate]')){
       const stopDemo=panel.dispose
       const stopMic=microphone.mount(body.querySelector('[data-dictate]'),{duck})
       panel.dispose=()=>{stopMic();stopDemo?.()}
     }
     panel.mounted=true
   }catch(error){
     if(serial!==load)return
     console.error(error)
     body.innerHTML='<p role="alert">Couldn’t open this disk. Check the connection or try the source above.</p><button>Try again</button>'
     body.querySelector('button').onclick=()=>open({project:p,notes},windowView)
   }
 }
 return {open,close}
}
