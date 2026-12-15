// Procedural axial teaching phantom. The mask comes from its analytic shape,
// never a patient, a trained model, or a prediction about a visitor.
export function voxel(x,y,z){
 const {sin,cos,hypot,abs,atan2}=Math
 const dx=abs(x+.012*sin(y*8)),r=hypot(dx/.79,(y+.04)/.92,z)
 const angle=atan2(y,dx)
 if(r>1.01)return 0
 if(r>.917)return r<.95?12:65+100*sin((r-.95)*52)
 const warp=.034*sin(16*y+z*4)+.019*cos(24*x)
 const a=dx+warp,b=y+.025*cos(11*a+z*6)
 const folds=sin(angle*24+sin(r*23)+z*5)+.55*sin(a*39+sin(b*14))+.35*cos(b*56+sin(a*20))
 let tissue=100+17*cos(r*29+folds*1.6)+11*sin(a*34)*cos(b*25)
 if(r>.56&&folds>1.2-(r-.56))tissue=45
 if(r>.83+.03*folds||dx<.009+Math.max(0,r-.72)*.14)tissue=16
 if(hypot((dx-.092-.07*cos(y*12))/.052,(y+.035)/.29,z/.32)<1)tissue=25
 const lesion=hypot((x-.37+.016*cos(y*55))/.17,(y+.19+.015*sin(x*46))/.20,z/.32)
 if(lesion<1.32)tissue+=52*(1.32-lesion)
 if(lesion<1)return 256+175+38*sin(lesion*8)+13*cos(x*42)
 return tissue
}

export function mount(root,{project}){
 root.innerHTML=`<div class="scan-grid">
 <div><div class="scan-frame"><canvas width="384" height="384" role="img" aria-label="Illustrated axial slice with a highlighted region"></canvas><span>R</span><span>L</span></div>
 <label class="scan-range">Slice <input type="range" min="1" max="41" value="21"><output></output></label></div>
 <div><div class="lab-tag">Teaching phantom / synthetic MRI</div><h2 class="lab-title">What reaches the model?</h2>
 <p class="lab-copy">Move through the slices, hide the mask, then compare the three ways I framed the input.</p>
 <div class="lab-actions"><button class="mask" aria-pressed="true">Mask on</button><button class="centre">Recenter</button></div>
 <div class="scan-results"><div class="lab-tag">Study · mean AUROC · 199 cases</div>
 ${project.rows.map(([name,value,label],i)=>`<button data-view="${i}" aria-pressed="${i===0}"><span>${name}</span><i style="width:${100*value}%"></i>${label}</button>`).join('')}</div>
 <p class="lab-copy" role="status"></p></div></div>`
 const canvas=root.querySelector('canvas'),range=root.querySelector('input')
 const ctx=canvas.getContext('2d'),size=canvas.width,mask=root.querySelector('.mask')
 const buffer=ctx.createImageData(size,size),views=[...root.querySelectorAll('[data-view]')]
 const notes=['The full scan preserves context. The small bright region occupies only a few pixels after resizing.','Each square frames local detail. A patch can miss the wider shape of the region.','A predicted mask sets the crop in the study. Here the shape is drawn into the phantom. The numbers are study averages.']
 let view=0,marked=true
 function draw(){
   const z=(range.value-21)/22,crop=view===2
   const scale=crop?.36:1.05
   let seed=314159
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){
     const x=(i/size*2-1)*scale+(crop?.37:0),y=(j/size*2-1)*scale-(crop?.19:0)
     const raw=voxel(x,y,z),on=raw>=256&&marked
     seed=(Math.imul(1664525,seed)+1013904223)>>>0
     const value=(raw%256)+(raw?22*(seed/4294967296-.5):0)
     const k=(j*size+i)*4
     buffer.data[k]=on?250:value*.95
     buffer.data[k+1]=on?value*.54:value
     buffer.data[k+2]=on?value*.33:value*1.07
     buffer.data[k+3]=255
   }
   ctx.putImageData(buffer,0,0)
   ctx.strokeStyle='#ffa181';ctx.lineWidth=2;ctx.setLineDash([6,4])
   if(view===1)for(const [x,y] of [[62,87],[218,114],[142,235]])ctx.strokeRect(x,y,80,80)
   if(!view&&marked)ctx.strokeRect(194,92,132,132)
   root.querySelector('output').textContent=range.value+' / 41'
   canvas.setAttribute('aria-label',project.rows[view][0]+', slice '+range.value+'. '+(Math.abs(z)>=.32?'Region outside slice.':marked?'Region marked in orange.':'Mask hidden.'))
   mask.setAttribute('aria-pressed',marked)
   mask.textContent=marked?'Mask on':'Mask off'
   views.forEach((button,i)=>button.setAttribute('aria-pressed',view===i))
   root.querySelector('[role=status]').textContent=notes[view]
 }
 let frame
 range.oninput=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
 views.forEach((button,i)=>button.onclick=()=>{view=i;draw()})
 mask.onclick=()=>{marked=!marked;draw()}
 root.querySelector('.centre').onclick=()=>{range.value=21;draw()}
 draw()
 return ()=>cancelAnimationFrame(frame)
}
