import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../docs/lib/three.module.min.js'
import {readModel,loadEquipment} from './equipment.mjs'
import {command} from '../docs/shell.js'
import {projects,measures} from '../docs/projects.js'
import {chronograph,duration} from '../docs/stopwatch.js'
import {bindKeys,pitch} from '../docs/keys.js'

test('The project terminal uses the real disks and only accepts known commands',()=>{
 for(const [i,p] of projects.entries()){
   assert.ok(command('ls').text.includes(p.id))
   assert.deepEqual(command(' open   '+p.id.toUpperCase()+' '),{action:'disk-'+i})
   assert.deepEqual(command('open '+(i+1)),{action:'disk-'+i})
   assert.ok(command('cat '+p.id).text.includes(measures(p)))
 }
 for(const input of ['open -1','open 6','cat','open __proto__','constructor','<svg onload=alert(1)>']){
   assert.deepEqual(Object.keys(command(input)),['text'])
 }
 assert.match(command('weather','Unavailable').text,/Unavailable/)
 assert.equal(command('run').run,true)
 assert.deepEqual(command('keys'),{action:'keys'})
})

test('Stopwatch measures elapsed time and lap splits independent of rendering or pauses',()=>{
 const timer=chronograph()
 assert.equal(duration(timer.elapsed(2000)),'00:00.0')
 timer.toggle(2000)
 timer.lap(4150)
 timer.toggle(6800)
 assert.equal(timer.elapsed(84000),4800)
 timer.lap(90000)
 assert.equal(timer.count,1)
 timer.toggle(92000)
 timer.lap(92500)
 assert.deepEqual(timer.laps,[{lap:2,split:3150,total:5300},{lap:1,split:2150,total:2150}])
 assert.equal(duration(timer.elapsed(149024)),'01:01.8')
 assert.equal(duration(3600000),'60:00.0')
 for(let i=1;i<30;i++)timer.lap(149024+i*1234)
 assert.equal(timer.laps.length,8)
 assert.equal(timer.laps[0].lap,31)
 timer.reset()
 assert.ok(!timer.running&&!timer.count&&!timer.laps.length)
 assert.equal(timer.elapsed(160000),0)
})

test('The watch and its fallback sit flat within the desk edge, clear of the notebook',async()=>{
 const setup=new T.Scene()
 await loadEquipment(setup)
 const {watchModel}=await import('../docs/watch.js')
 const {furniture}=await import('../docs/desk.js')
 const asset=await watchModel(readModel)
 const mats=new Set()
 asset.traverse(m=>{if(m.isMesh)mats.add(m.material.name)})
 assert.ok(mats.has('Brushed titanium')&&mats.has('Vermilion'))
 for(const model of [asset,null]){
   const desk=new T.Scene()
   const {wrist,book}=furniture(desk,()=>{},undefined,undefined,undefined,model)
   desk.updateMatrixWorld(true)
   const box=new T.Box3().setFromObject(wrist.watch,true)
   assert.ok(Math.abs(box.min.y-.735)<1e-5)
   assert.ok(box.max.x<.207&&box.max.z<.7785&&box.min.z>.34)
   assert.ok(!box.intersectsBox(new T.Box3().setFromObject(book,true)))
 }
})

test('All 26 keycap hits map to a pitch and only the active key moves, returning to rest',async()=>{
 if(!globalThis.document)await loadEquipment(new T.Scene())
 const {makeKeyboard}=await import('../docs/props.js')
 const bed=makeKeyboard().getObjectByName('Sculpted keycaps')
 const notes=[],motion={matches:false}
 const keys=bindKeys(bed,{note:v=>notes.push(v)},motion)
 let triangle=0,found=0
 for(const part of bed.userData.sections){
   if(/^[A-Z]$/.test(part.key)){
     assert.equal(keys.hit(triangle),'note-'+part.key)
     assert.equal(keys.hit(part.triangles-1),'note-'+part.key)
     found++
   }
   triangle=part.triangles
 }
 assert.equal(found,26)
 assert.equal(triangle*3,bed.geometry.index.count)
 assert.equal(pitch('K'),pitch('A')*2)
 assert.equal(pitch('enter'),undefined)
 const pos=bed.geometry.attributes.position
 const resting=pos.array.slice(),a=bed.userData.sections.find(k=>k.key==='A')
 keys.play('A')
 keys.update(performance.now())
 assert.deepEqual(notes,[pitch('A')])
 assert.ok(pos.getY(a.start)<resting[a.start*3+1])
 assert.equal(pos.getY(a.end),resting[a.end*3+1])
 keys.update(performance.now()+500)
 assert.deepEqual(pos.array,resting)
 motion.matches=true
 keys.play('A')
 keys.update(performance.now())
 assert.deepEqual(pos.array,resting)
})
