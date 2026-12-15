// Frozen output from marketplace-product-matcher/data/evaluation.json,
// scenarios 0, 1, 3 and 5. Scores rank candidates, they are not probabilities.
// Every offer is fictional. The audit in the journal is a separate study.
export const rounds=[
 {query:'FableRelay FR-510 outdoor bridge, five radios',spec:'5 GHz · new · 5 units',
  items:[['FableRelay FR-520 outdoor bridge, five radios','5 GHz · new · 5 units',1.01],['Outdoor wireless bridge FR-510 by FableRelay, single unit','5 GHz · new · 1 unit',2.93]],
  words:0,model:1,answer:1,buy:false,why:'The ranker rescued the right model number. Buying the top offer would still leave you four radios short.'},
 {query:'ClearFern CF-24D1, 24-inch IPS monitor',spec:'IPS panel · new · 1 unit',
  items:[['ClearFern desktop display CF-24D1','24-inch IPS · new · 1 unit',2.80],['ClearFern CF-24D2, 24-inch VA monitor','24-inch VA · new · 1 unit',.84]],
  words:1,model:0,answer:0,buy:true,why:'“Desktop display” shares fewer words with the order. The model, panel and all the purchase fields agree.'},
 {query:'LanternPeak LP-S8 8-port managed network switch',spec:'8 PoE ports · new · 1 unit',
  items:[['LP-S8 network switch (refurbished)','8 PoE ports · refurbished',2.87],['LanternPeak LP-S8R 8-port managed network switch','8 PoE ports · new',1.04]],
  words:1,model:0,answer:0,buy:false,why:'One extra letter changes the model. The correct LP-S8 is refurbished and the order is for new hardware.'},
 {query:'MintHarbor studio headphones silver',spec:'Silver · closed back',
  items:[['MintHarbor studio headphones silver N8','Silver · open back',2.19],['MintHarbor N7 reference headset nickel','Silver · closed back',1.55]],
  words:0,model:0,answer:1,buy:false,why:'Both systems chose the N8. Without a model code in the query, the shared words won. The labeled match was the closed-back N7.'}
]
const letter=i=>'AB'[i]
export function mount(root){
 let round=0,score=0
 const show=()=>{
   const item=rounds[round]
   root.innerHTML=`<div class="lab-tag">Catalog check / 0${round+1} of 04 · ${score} correct</div>
   <h2 class="lab-title">Which listing has the same model?</h2>
   <div class="order-slip"><span>Order #0${round+1}</span><strong>${item.query}</strong>${item.spec}</div>
   <div class="match-options">${item.items.map(([name,spec],i)=>`<button data-pick="${i}"><strong>${letter(i)}</strong><span>${name}<small>${spec}</small></span></button>`).join('')}</div>
   <div aria-live="polite" class="match-result"><p class="lab-copy">Pick A or B. Then check whether you’d actually buy it. These are fictional listings from the public demo.</p></div>`
   const buttons=[...root.querySelectorAll('[data-pick]')]
   buttons.forEach((button,i)=>button.onclick=()=>{
     const hit=i===item.answer
     if(hit)score++
     buttons.forEach((b,j)=>{
       b.disabled=true
       b.dataset.correct=j===item.answer
       b.querySelector('small').textContent+=' · Score '+item.items[j][2].toFixed(2)
     })
     const last=round===rounds.length-1
     root.querySelector('.match-result').innerHTML=`<div class="lab-result"><b>${hit?'Got it.':'The match was '+letter(item.answer)+'.'}</b> Keywords → ${letter(item.words)} · Ranker → ${letter(item.model)} · ${item.buy?'Approve':'Review'}<br>${item.why}</div>
       <div class="lab-actions"><button class="lab-primary">${last?'Play again':'Next order →'}</button><span>${last?'You '+score+'/4 · Ranker 3/4 · Keywords 0/4':'Recorded ranker scores · higher wins'}</span></div>`
     const next=root.querySelector('.match-result button')
     next.onclick=()=>{round=last?0:round+1;if(last)score=0;show()}
     next.focus({preventScroll:true})
     if(next.getBoundingClientRect().bottom>root.getBoundingClientRect().bottom)next.scrollIntoView({block:'nearest'})
   })
   root.scrollTop=0
   if(round>0)buttons[0].focus({preventScroll:true})
 }
 show()
}
