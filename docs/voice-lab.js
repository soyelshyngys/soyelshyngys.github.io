import {clips} from './voice-cases.js?v=b73b796cc224'

// Authored substitutions, separate from the evaluation of the published model.
export const samples=[
  {name:'Snow',line:'Бүгін Астанада қар жауады.',english:'It will snow in Astana today.',mistakes:{0:'Бугін',2:'кар'}},
  {name:'River run',line:'Таңертең өзен бойымен жүгіремін.',english:'I run along the river in the morning.',mistakes:{0:'Танертең',1:'озен'}},
  {name:'By train',line:'Астанаға пойызбен жеттік.',english:'We reached Astana by train.',mistakes:{0:'Астанага'}}
]
export function transcript(sample,fixed=new Set()){
  const words=sample.line.split(' ').map((word,i)=>({
    word,shown:fixed.has(i)?word:sample.mistakes[i]??word
  }))
  const count=words.filter(({word,shown})=>word!==shown).length
  return {words,count,rate:Math.round(count*100/words.length)}
}

export function mount(root,{duck}){
  root.innerHTML=`<section class="voice-lab">
    <div class="lab-tag">Kazakh · Listening exercise</div>
    <h2 class="lab-title">One letter, one word error</h2>
    <div class="lab-actions">${samples.map((s,i)=>`<button data-clip="${i}">0${i+1} ${s.name}</button>`).join('')}</div>
    <div class="voice-tape">
      <button class="lab-primary">Play</button>
      <div class="voice-track"><div aria-hidden="true"></div><input aria-label="Seek in recording" type="range" min="0" step="0.01" value="0"></div>
      <span class="voice-time" aria-hidden="true"></span>
    </div>
    <div class="voice-compare">
      <div><div class="lab-tag">Reference</div><p lang="kk"></p><span></span></div>
      <div><div class="lab-tag"></div>
        <div class="voice-words" lang="kk"></div><div role="status"></div>
      </div>
    </div>
    <div class="voice-foot">Synthetic speech from <a target="_blank" rel="noopener noreferrer" href="https://huggingface.co/rhasspy/piper-voices/blob/main/kk/kk_KZ/iseke/x_low/MODEL_CARD">Piper Iseke</a> (<a target="_blank" rel="noopener noreferrer" href="https://github.com/IS2AI/Kazakh_TTS">IS2AI</a>, <a target="_blank" rel="noopener noreferrer" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>). Errors written for this exercise.</div>
    <div class="lab-result"><b>35.5% → 6.8%</b> word error rate after fine-tuning Whisper on Kazakh. Measured separately on 30 hours of test audio.</div>
  </section>`
  const get=sel=>root.querySelector(sel)
  const play=get('.voice-tape button'),track=get('.voice-track div'),seek=get('input')
  const status=get('[role=status]'),words=get('.voice-words'),label=words.previousElementSibling
  const buttons=[...root.querySelectorAll('[data-clip]')]
  const audio=new Audio()
  let sample,frame,closed=false
  const fixed=new Set()
  function draw(){
    seek.value=audio.currentTime
    const played=Math.min(100,100*audio.currentTime/seek.max)+'%'
    track.style.setProperty('--played',played)
    for(const stop of track.querySelectorAll('stop'))stop.setAttribute('offset',played)
    seek.setAttribute('aria-valuetext',audio.currentTime.toFixed(1)+' seconds')
    get('.voice-time').textContent=audio.currentTime.toFixed(1)+' / '+Number(seek.max).toFixed(1)+'s'
  }
  function tick(){
    draw()
    if(!audio.paused)frame=requestAnimationFrame(tick)
  }
  function stop(){
    cancelAnimationFrame(frame)
    duck(false)
    play.textContent=audio.ended?'Replay':'Play'
    draw()
  }
  function update(){
    const state=transcript(sample,fixed)
    status.textContent=`${state.count} of ${state.words.length} words wrong · ${state.rate}% word error rate`
    label.textContent=state.count?'Tap to fix the underlined words':'Tap a correction to undo it'
    if(!state.count)status.textContent='Exact match · 0% word error rate'
    state.words.forEach(({shown,word},i)=>{
      const node=words.children[i]
      node.textContent=shown
      if(node.tagName==='BUTTON'){
        node.setAttribute('aria-pressed',String(word===shown))
        node.title=word===shown?'Undo correction':'Correct this word'
      }
    })
  }
  function load(i){
    audio.pause()
    sample=samples[i]
    const clip=clips[i]
    audio.src=new URL('./assets/voice/'+clip.id+'.mp3',import.meta.url)
    seek.max=clip.duration
    track.innerHTML=`<svg viewBox="0 0 ${clip.peaks.length*3} 100" preserveAspectRatio="none">
      <defs><linearGradient id="voice-fill"><stop stop-color="var(--accent)"/><stop stop-color="#9196b2"/></linearGradient></defs>
      <path fill="url(#voice-fill)" d="${clip.peaks.map((n,i)=>{
        const h=Math.max(4,n)
        return 'M'+i*3+' '+(50-h/2)+'h2v'+h+'h-2Z'
      }).join('')}"/></svg>`
    stop()
    buttons.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
    get('.voice-compare p').textContent=sample.line
    get('.voice-compare span').textContent=sample.english
    fixed.clear()
    words.replaceChildren(...transcript(sample).words.map(({shown,word},index)=>{
      const node=document.createElement(shown===word?'span':'button')
      if(shown!==word)node.onclick=()=>{
        if(fixed.has(index))fixed.delete(index)
        else fixed.add(index)
        update()
      }
      return node
    }))
    update()
  }
  buttons.forEach((el,i)=>el.onclick=()=>load(i))
  seek.oninput=()=>{audio.currentTime=Number(seek.value);draw()}
  audio.onloadedmetadata=()=>{if(Number.isFinite(audio.duration))seek.max=audio.duration;draw()}
  audio.onplaying=()=>{
    if(closed||audio.paused)return
    duck(true)
    play.textContent='Pause'
    cancelAnimationFrame(frame)
    tick()
  }
  audio.onpause=audio.onended=stop
  play.onclick=async()=>{
    if(!audio.paused){audio.pause();return}
    try{await audio.play()}catch(error){
      if(closed||error.name==='AbortError')return
      stop()
      status.textContent='Couldn’t play audio. You can still compare the words.'
    }
  }
  load(0)
  return ()=>{
    closed=true
    audio.onpause=audio.onended=audio.onplaying=audio.onloadedmetadata=null
    audio.pause()
    stop()
    audio.removeAttribute('src')
    audio.load()
  }
}
