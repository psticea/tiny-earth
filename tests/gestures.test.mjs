import test from 'node:test'
import assert from 'node:assert/strict'
import { Gestures } from '../src/gestures.ts'

test('a long rest has one stretch, with quiet space after the strap adjustment',()=>{
  const gestures=new Gestures()
  const seen=[]
  let previous
  for (let i=0;i<600;i++) {
    gestures.update(.1,true,false,false,0)
    if (gestures.current && gestures.current!==previous) seen.push(gestures.current)
    previous=gestures.current
  }
  assert.deepEqual(seen,['strap','stretch'])
  gestures.update(.1,true,true,false,0)
  gestures.update(30,false,false,false,0)
  gestures.update(.1,true,false,false,0)
  assert.equal(gestures.current,undefined)
})

test('warming paws needs another warm spell, even after a stop or an interrupted gesture',()=>{
  const gestures=new Gestures()
  const pause=()=>gestures.update(2.2,true,false,true,0)
  pause()
  assert.equal(gestures.current,'warm')
  gestures.update(.1,true,true,true,0)
  pause()
  assert.equal(gestures.current,undefined)
  gestures.update(7,true,true,false,0)
  pause()
  assert.equal(gestures.current,'warm')
})

test('the water pat happens once while afloat and a greeting never stacks or locks movement',()=>{
  const gestures=new Gestures()
  gestures.update(5.1,true,false,false,1)
  assert.equal(gestures.current,'pat')
  assert.equal(gestures.hello(),0)
  gestures.update(.5,true,true,false,1)
  assert.equal(gestures.hello(),undefined)
  assert.ok(gestures.progress('hello')>0)
  gestures.update(1.3,true,true,false,1)
  assert.equal(gestures.current,undefined)
  gestures.update(5.1,true,false,false,1)
  assert.equal(gestures.current,'pat')
  gestures.update(.1,true,true,false,1)
  assert.equal(gestures.current,undefined)
})

test('each completed tap gets a different greeting, even while travelling',()=>{
  const gestures=new Gestures()
  for (const [i,expected] of ['hello','peek','twirl','hello'].entries()) {
    assert.equal(gestures.hello(),i%3)
    gestures.update(.4,true,true,false,1)
    assert.equal(gestures.current,expected)
    assert.equal(gestures.hello(),undefined)
    gestures.update(2,true,true,false,1)
    assert.equal(gestures.current,undefined)
  }
})
