// Each row starts one octave higher, in the same key as River Lights.
export function pitch(letter){
 const rows=['ZXCVBNM','ASDFGHJKL','QWERTYUIOP']
 for(const [octave,row] of rows.entries()){
   const index=row.indexOf(letter)
   if(index<0||letter.length!==1)continue
   const semitones=[0,2,4,5,7,9,11][index%7]+12*(octave+Math.floor(index/7))
   return 440*2**((semitones-25)/12)
 }
}

export function bindKeys(mesh,sound,reduce){
 const {position,color}=mesh.geometry.attributes
 const resting=position.array.slice(),tones=color.array.slice()
 const sections=mesh.userData.sections,buttons=new Map(),playing=new Map()
 // All caps share one draw call. A press edits just the vertices of that cap.
 function press(part,level){
   for(let i=part.start;i<part.end;i++){
     position.setY(i,resting[3*i+1]-(reduce.matches?0:3.1*level))
     const base=tones[3*i]
     color.setXYZ(i,base*(1+level*5),base*(1+level*1.8),base*(1-level*.36))
   }
   position.needsUpdate=color.needsUpdate=true
   buttons.get(part.key)?.classList.toggle('struck',level>0)
 }
 function show(visible){
   for(const part of playing.keys())press(part,0)
   playing.clear();buttons.clear()
   if(visible)for(const btn of document.querySelectorAll('#notes button'))buttons.set(btn.dataset.note,btn)
 }
 function play(letter){
   const part=sections.find(k=>k.key===letter),hz=pitch(letter)
   if(!part||!hz)return
   sound.note(hz)
   playing.set(part,performance.now())
 }
 function hit(triangle){
   const letter=sections.find(k=>triangle<k.triangles)?.key
   return letter&&pitch(letter)?'note-'+letter:'keys'
 }
 function update(now){
   if(!playing.size)return false
   for(const [part,start] of playing){
     const level=Math.min(1,Math.max(0,(195-(now-start))/100))
     press(part,level)
     if(!level)playing.delete(part)
   }
   return true
 }
 return {hit,play,show,update}
}
