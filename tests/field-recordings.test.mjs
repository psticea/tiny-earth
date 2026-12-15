import test from 'node:test'
import assert from 'node:assert/strict'
import { fieldRecordings, habitat } from '../src/field-recordings.ts'

test('recorded birds follow daylight over the Amazon and surf stays out of rivers and deep water',()=>{
  assert.equal(habitat('amazon',.15,.04,0,false),'rainforest')
  assert.equal(habitat('amazon',.15,.04,1,false),undefined)
  assert.equal(habitat('meadows',.15,.04,0,false),undefined)
  assert.equal(habitat('ocean',1,0,0,true),undefined)
  assert.equal(habitat('islands',.2,0,1,true),undefined)
  assert.equal(habitat('islands',.06,0,1,true),'surf')
  assert.equal(habitat('himalayas',0,.29,1,false),'mountain')
})

test('surf plays once per settled visit and quick shoreline crossings cannot restart it',async t=>{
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
  const visit=(time,place)=>{
    context.currentTime=time
    fields.mix(place)
  }
  visit(12,'surf')
  assert.deepEqual(starts,[])
  visit(14,'surf')
  visit(16,undefined)
  visit(17,'surf')
  visit(30,'surf')
  assert.deepEqual(starts,[0])
  visit(80,'surf')
  visit(180,'surf')
  assert.equal(starts.length,2)
  visit(181,undefined)
  visit(182,'surf')
  visit(186,'surf')
  assert.equal(request.mock.callCount(),1)
  assert.deepEqual(starts,[0,6.5,0])
  fields.quiet()
  assert.equal(stops.at(-1),context.currentTime)
})
