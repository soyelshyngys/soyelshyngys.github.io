import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {projects} from '../docs/projects.js'
import {entries} from '../docs/journal.js'
import {reading} from './reading.mjs'
import {program} from '../docs/lab.js'
import {command} from '../docs/shell.js'
import {pages} from '../docs/field-notes.js'
import {rounds} from '../docs/match-lab.js'
import {voxel} from '../docs/scan-lab.js'
import {levels,revision} from '../docs/previews.js'
import {preview} from '../docs/surfaces.js'
import {sunDirection} from '../docs/atmosphere.js'
import {tracks} from '../docs/egypt.js'
import {split,timeSections} from '../docs/race-data.js'

test('Five disks have paired journal entries and demo URLs across the reader, paper and Terminal',()=>{
 for(const [index,project] of projects.entries()){
   assert.ok(entries.some(item=>item.id===project.id))
   assert.equal(pages[project.id].route.length,3)
   for(const mode of ['try','notes']){
     const hash='#'+mode+'-'+project.id
     const link=program(hash)
     assert.ok(reading.includes('href="'+hash+'"'))
     assert.equal(link.project.id,project.id)
     assert.equal(link.notes,mode==='notes')
     assert.equal('#'+command(mode+' '+(index+1)).action,hash)
     assert.equal('#'+command(mode+' '+project.id).action,hash)
   }
 }
 for(const bad of ['#try-','try-snowfall','#try-constructor','#notes-unknown','#notes-1','#try-matcher/'])assert.equal(program(bad),null)
})

test('The teaching phantom has a finite central mask, separate from background and scan values',()=>{
 assert.ok(voxel(.37,-.19,0)>256)
 for(const z of [-.9,-.4,.4,.9])assert.ok(voxel(.37,-.19,z)<256)
 for(let x=-1;x<=1;x+=.05)for(let y=-1;y<=1;y+=.05){
   const gray=voxel(x,y,0)
   assert.ok(Number.isFinite(gray)&&gray>=0&&gray<512)
   if(gray>=256)assert.ok(x>.16&&x<.58&&y>-.43&&y<.04)
 }
})

test('Public retail examples include both a ranking error and a purchase veto',()=>{
 const hits=field=>rounds.filter(r=>r[field]===r.answer).length
 assert.equal(rounds.length,4)
 assert.equal(hits('model'),3)
 assert.equal(hits('words'),0)
 assert.equal(rounds.filter(r=>r.buy).length,1)
 for(const r of rounds){
   assert.ok(r.items[r.model][2]>r.items[1-r.model][2])
   if(r.buy)assert.equal(r.model,r.answer)
 }
 assert.ok(rounds.some(r=>r.model===r.answer&&!r.buy))
})

test('Starter textures resolve with a cache revision and leave full-size files available',()=>{
 const root=new URL('../docs/assets/',import.meta.url)
 const hash=createHash('sha256')
 for(const name of levels){
   const small=readFileSync(new URL('preview/'+name,root))
   assert.ok(small.length>0&&small.length<statSync(new URL(name,root)).size,name)
   hash.update(small)
   assert.equal(preview('./assets/'+name+'?v=abcd'),'./assets/preview/'+name+'?v='+revision)
 }
 assert.equal(hash.digest('hex').slice(0,12),revision)
 assert.equal(preview('./assets/oak-normal.webp'),'./assets/oak-normal.webp')
})
test('Solar direction follows the live clock and caches close samples',()=>{
 const frame=time=>sunDirection({time,daylight:1,elevation:16})
 assert.deepEqual(frame('10:01'),frame('10:09'))
 assert.ok(frame('09:00')[0]<frame('15:00')[0])
})
test('Displayed Sharm splits come only from the three public activity segments',()=>{
 const segments=timeSections(tracks).filter(segment=>segment.points)
 assert.equal(segments.length,3)
 for(const {duration} of segments){
   assert.ok(reading.includes(split(duration)))
   assert.ok(command('70.3').text.includes(split(duration)))
 }
})
