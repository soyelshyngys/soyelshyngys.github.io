import {test} from 'node:test'
import assert from 'node:assert/strict'
import {takes,outcome,forecast} from '../docs/frame-lab.js'

test('Archived restaurant cases use win and half-tie credit across eleven opponents',()=>{
 assert.deepEqual(takes.map(outcome),[
   {fixed:'22.7%',routed:'100%',verdict:'The switch helped by 77.3 points.'},
   {fixed:'100%',routed:'90.9%',verdict:'The switch hurt by 9.1 points.'}
 ])
})

// Golden values from FrameBench public historical.mjs predict() + probability()
// on historical.v1.json examples, with and without the first four words.
test('The smaller two-model projection matches the full TF-IDF forecast',()=>{
 for(const [food,full,short] of [['Chinese',.5239501635005415,.4773677581012902],['Western',.5345602732015147,.4879739504456236]]){
   assert.ok(Math.abs(forecast(food,true)-full)<1e-12)
   assert.ok(Math.abs(forecast(food,false)-short)<1e-12)
 }
})
