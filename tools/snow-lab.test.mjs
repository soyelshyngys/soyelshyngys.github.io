import test from 'node:test'
import assert from 'node:assert/strict'
import {cases,report,mount} from '../docs/snow-lab.js'

test('Saved UACC issue times are local and every revealed endpoint is exactly 30 minutes later',()=>{
 assert.equal(new Set(cases.map(c=>report(c).caption)).size,6)
 for(const c of cases){
   const start=report(c),end=report(c,true)
   const at=r=>Date.parse(r.date+'T'+r.time+':00+05:00')
   assert.equal(end.mode==='snow',c.snow)
   assert.equal(start.time,c.time)
   assert.equal(start.snow,false)
   assert.equal(at(end)-at(start),1_800_000)
 }
 assert.deepEqual(cases.map(c=>report(c).mode),['night','dusk','day','day','dusk','night'])
 assert.equal(report(cases[0],true).caption,'15 Dec 2025 · 20:30')
})

function setup(){
 const select=new EventTarget(),panel=new EventTarget(),score={},reports=[]
 const root={querySelector:s=>({select,'.snow-panel':panel,'.snow-top span':score})[s]}
 panel.querySelector=()=>({focus(){}})
 const cleanup=mount(root,{weather:w=>reports.push(w)})
 function choose(i){
   select.selectedIndex=i
   select.dispatchEvent(new Event('change'))
 }
 panel.closest=()=>panel
 function click(name,value=''){
   panel.hasAttribute=key=>key==='data-'+name
   panel.dataset={[name]:value}
   panel.dispatchEvent(new Event('click'))
 }
 return {choose,click,cleanup,panel,reports,score}
}

test('The quiz replays the saved model decisions, including misses and false alarms',()=>{
 // alert_boosting_airport, alert_boosting_airport_city, snow_onset from
 // soyelshyngys/astana-snowfall-nowcast astana_winter/results/test_predictions.csv.gz
 const expected=['111','100','001','000','110','101']
 const {click,panel,score,cleanup}=setup()
 assert.match(panel.innerHTML,/−11°C/)
 for(const [i,row] of cases.entries()){
   assert.doesNotMatch(panel.innerHTML,/snow-model/)
   click('pick',row.snow?'snow':'dry')
   const decisions=Array.from(panel.innerHTML.matchAll(/<b>(No alert|Alert)<\/b>/g),m=>Number(m[1]==='Alert'))
   assert.equal(decisions.join('')+Number(row.snow),expected[i])
   if(!i){
     assert.match(panel.innerHTML,/28.65%/)
     assert.match(panel.innerHTML,/33.43%/)
   }
   if(i===5){
     assert.match(panel.innerHTML,/Play again/)
     assert.equal(score.textContent,'6 / 6 right')
   }
   click('next')
 }
 assert.match(panel.innerHTML,/−11°C/)
 assert.equal(score.textContent,'1 of 6')
 cleanup()
})

test('Revisiting an answer keeps its outcome and never counts twice. Closing releases the listeners',()=>{
 const {choose,click,score,reports,cleanup}=setup()
 click('pick','dry')
 assert.equal(reports.at(-1).mode,'snow')
 choose(3)
 assert.equal(reports.at(-1).mode,'day')
 choose(0)
 assert.equal(reports.at(-1).mode,'snow')
 assert.equal(score.textContent,'0 / 1 right')
 cleanup()
 const count=reports.length
 choose(1)
 click('next')
 assert.equal(reports.length,count)
})
