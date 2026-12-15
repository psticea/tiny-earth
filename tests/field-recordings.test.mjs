import test from 'node:test'
import assert from 'node:assert/strict'
import { fieldRecordings, habitat } from '../src/field-recordings.ts'

test('recorded birds follow daylight over the Amazon and surf stays out of rivers and deep water',()=>{
  assert.equal(habitat('amazon',.15,.04,0,false),'rainforest')
  assert.equal(habitat('amazon',.15,.04,1,false),undefined)
  assert.equal(habitat('meadows',.15,.04,0,false),undefined)
  assert.equal(habitat('ocean',1,0,0,true),undefined)
  assert.equal(habitat('islands',.2,0,1,true),'surf')
  assert.equal(habitat('himalayas',0,.29,1,false),'mountain')
})

test('late decodes stay silent until a fresh visit; takes alternate and quiet stops playback',async t=>{
  const starts=[], stops=[]
  const node=()=>({
    connect:next=>next, disconnect(){},
    delayTime:{}, frequency:{}, playbackRate:{},
    gain:{cancelScheduledValues(){},setValueAtTime(){},setTargetAtTime(){}},
    start:(_,offset)=>starts.push(offset), stop:time=>stops.push(time),
  })
  const context={
    currentTime:0, createGain:node, createDelay:node, createBiquadFilter:node, createBufferSource:node,
    decodeAudioData:async()=>({}),
  }
  const request=t.mock.method(globalThis,'fetch',async()=>new Response('audio'))
  const fields=fieldRecordings(context,node())
  fields.mix(undefined)
  assert.equal(request.mock.callCount(),0)
  fields.mix('surf')
  fields.mix('surf')
  fields.quiet()
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(starts,[])
  context.currentTime=10
  fields.mix('surf')
  for (const time of [12,13,20,42]) {
    context.currentTime=time
    fields.mix('surf')
  }
  assert.equal(request.mock.callCount(),1)
  assert.equal(starts.length,2)
  assert.notEqual(starts[0],starts[1])
  fields.quiet()
  assert.equal(stops.at(-1),context.currentTime)
})
