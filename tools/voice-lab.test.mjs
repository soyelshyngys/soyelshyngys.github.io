import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {samples,transcript} from '../docs/voice-lab.js'
import {clips} from '../docs/voice-cases.js'

test('All three Kazakh exercises have a local clip and waveform',()=>{
  assert.equal(samples.length,3)
  assert.deepEqual(clips.map(c=>c.id),['snow','run','train'])
  for(const clip of clips){
    const data=readFileSync(new URL('../docs/assets/voice/'+clip.id+'.mp3',import.meta.url))
    assert.ok(data.length>6000 && data.length<40000)
    assert.ok(clip.duration>1 && clip.duration<5)
    assert.equal(clip.peaks.length,88)
    assert.ok(clip.peaks.every(n=>Number.isInteger(n)&&n>=0&&n<=99))
    assert.equal(Math.max(...clip.peaks),99)
  }
})

test('Exercise error rate counts substituted words and can be corrected or undone',()=>{
  assert.deepEqual(samples.map(s=>transcript(s).rate),[50,50,33])
  for(const sample of samples){
    const fixed=new Set()
    let state=transcript(sample,fixed)
    const changes=Object.keys(sample.mistakes).map(Number)
    assert.equal(state.count,changes.length)
    for(const index of changes){
      assert.notEqual(state.words[index].word,state.words[index].shown)
      fixed.add(index)
      state=transcript(sample,fixed)
      assert.equal(state.count,changes.length-fixed.size)
    }
    assert.equal(state.rate,0)
    assert.equal(state.words.map(w=>w.shown).join(' '),sample.line)
    fixed.delete(changes[0])
    assert.equal(transcript(sample,fixed).count,1)
  }
})
