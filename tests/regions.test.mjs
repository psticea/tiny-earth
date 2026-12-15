import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera } from 'three'
import { regionAt } from '../src/regions.ts'
import { regionalVisitors } from '../src/regional-visitors.ts'
import { frame } from '../src/travel.ts'
import { earth } from '../src/world.ts'

test('taiga stays inland below the Arctic, and the Southern Ocean needs open water', () => {
  for (const [lat,lon] of [[56,-102],[60,92]]) {
    assert.equal(regionAt(lat,lon,0,.08),'taiga')
    assert.notEqual(regionAt(lat,lon,.15,.08),'taiga')
    assert.notEqual(regionAt(lat,lon,0,.45),'taiga')
    assert.equal(regionAt(66,lon,0,.08),'arctic')
  }
  assert.equal(regionAt(54,13,0,.05),'meadows')
  assert.equal(regionAt(-61,-135,1,0),'southern')
  assert.notEqual(regionAt(-61,-135,.32,0),'southern')
  assert.equal(regionAt(-64,-135,1,0),'antarctica')
  assert.equal(regionAt(-48,-135,1,0),'ocean')
})

function scene(lat,lon,depth,zoom=1) {
  const world = new Group()
  world.quaternion.copy(frame(lat,lon,0)).invert()
  const camera = new PerspectiveCamera(46,393/852,.08,150)
  camera.zoom=zoom
  camera.updateProjectionMatrix()
  camera.position.set(0,earth.radius+4.5,4.6)
  camera.lookAt(0,earth.radius+.32,-.76)
  camera.updateMatrixWorld()
  const ground = {sample:()=>({depth,elevation:0})}
  return {world, ...regionalVisitors({world,camera,ground})}
}

test('one cone waits for a tree, bounces once and stops rolling', () => {
  const {world,draw} = scene(56,-102,0)
  const frames = []
  const art = {width:390,pine:(_root,_tip,cone,floor,_size,spin)=>frames.push({x:cone.x,spin,gap:floor.y-cone.y})}
  const tick = time=>draw(art,'taiga',{time},time,1)
  tick(1)
  assert.equal(frames.length,0)
  const tree = new Group()
  tree.name = 'conifer'
  world.add(tree)
  for (let i=0;i<300;i++) tick(2+i/20)
  const airborne = frames.map(f=>f.gap > frames.at(-1).gap+2)
  const contact = airborne.indexOf(false)
  assert.ok(contact>0)
  const hops = airborne.filter((up,i)=>i>0 && !airborne[i-1] && up)
  assert.equal(hops.length,1)
  assert.notEqual(frames.at(-1).x,frames[contact].x)
  assert.deepEqual(frames.at(-1),frames.at(-20))
})

test('a flight yields to a reaction without resuming or repeating immediately', () => {
  const {draw} = scene(-61,-135,1)
  const birds = []
  const art = {width:390,albatross:(bird,shadow,scale,bank,u,alpha)=>{
    if (alpha) birds.push({y:bird.y,shadow:shadow.y})
  }}
  const tick = (time,options={})=>draw(art,'southern',{time,wind:1,...options},time,1)
  tick(1,{reduced:true})
  tick(2,{reduced:true})
  assert.equal(birds.length,0)
  tick(3)
  tick(5)
  assert.ok(birds[0].shadow>birds[0].y)
  tick(5.1,{active:true})
  for (let time=6;time<20;time++) tick(time)
  assert.equal(birds.length,1)
})

test('wide zoom keeps a visible seabird and a readable nearby cone on low-power phones',()=>{
  for (const [lat,lon,depth,region] of [[-61,-135,1,'southern'],[56,-102,0,'taiga']]) {
    const {world,draw}=scene(lat,lon,depth,.76)
    const tree=new Group()
    tree.name='conifer'
    world.add(tree)
    let strongest=0
    const art={width:390,
      pine:(_root,_tip,_cone,_floor,size,_spin,_lift,opacity)=>{strongest=Math.max(strongest,size*opacity)},
      albatross:(_bird,_sea,size,_bank,_progress,opacity)=>{strongest=Math.max(strongest,Math.abs(size)*opacity)},
    }
    for(let i=0;i<55;i++) draw(art,region,{time:i/10,lowPower:true,wind:.2},i/10,1)
    assert.ok(strongest>.5,`${region} visitor was too small or faint at wide zoom: ${strongest}`)
  }
})
