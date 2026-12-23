import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Group, PerspectiveCamera, Matrix4, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { discoveryReaction, santaReaction } from '../src/discoveries.ts'
import { hiddenReaction, uncovered } from '../src/hidden.ts'
import { heritageReaction } from '../src/heritage.ts'
import { landmarkReaction } from '../src/landmarks.ts'
import { placeReaction } from '../src/places.ts'
import { populate } from '../src/props.ts'
import { earth, hiddenDiscoveries } from '../src/world.ts'

async function load(name) {
  const bytes=await readFile(`public/${earth.assets[name]}`)
  return (await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene
}

test('hidden discoveries open for Study without disturbing the clue, blend repeats and settle',async()=>{
  for (const site of hiddenDiscoveries) {
    const model=await load(site.name)
    const react=hiddenReaction(site.name,model)
    const fossil=site.name==='fossil'
    const find=fossil ? 'Skeleton' : 'Pearl'
    const pose=()=>fossil ? model.getObjectByName('Drift').scale.y : model.getObjectByName('Lid').rotation.x
    const subject=model.getObjectByName(find)
    const rest=pose()
    assert.ok(uncovered(model,site.name).getObjectByName(find).visible)
    assert.ok(!subject.visible)
    const bone=model.getObjectByName('Skull')?.getWorldPosition(new Vector3())
    for (const reduced of [false,true]) {
      react(.37,.37,0,reduced,0,0)
      const interrupted=pose()
      assert.notEqual(interrupted,rest)
      react(0,.37,1,reduced,0,0)
      assert.equal(pose(),interrupted)
      react(1,1.37,1,reduced,0,0)
      assert.ok(subject.visible)
      if (fossil) assert.deepEqual(model.getObjectByName('Skull').getWorldPosition(new Vector3()),bone)
      else assert.ok(model.getObjectByName('Visitors').visible && pose()<-1)
      react(3,3.37,1,reduced,0,0)
      assert.equal(pose(),rest)
      assert.ok(!subject.visible)
    }
  }
})

test('visitors and blooms return to rest after each landmark reaction, including reduced motion',async()=>{
  for(const [name,detail,variant] of [['djenne','Swallow2',1],['monument','Whirl',0],
    ['monument','Eagle',1],['angkor','Lotus2',0],['angkor','Butterfly2',2]]) {
    const model=await load(name)
    const react=heritageReaction(name,model)
    const node=model.getObjectByName(detail)
    for(const reduced of [false,true]) {
      react(Infinity,0,0,reduced,0,0)
      const rest=node.position.clone(), size=node.scale.clone()
      react(1.25,0,variant,reduced,0,0)
      assert.ok(node.visible && (node.position.y>rest.y || node.scale.x>size.x),detail)
      react(2.1,0,variant,reduced,0,0)
      assert.ok(!node.visible || (node.position.equals(rest) && node.scale.equals(size)),detail)
    }
  }
})

test('Santa keeps the parcel in his mitten, puts it away to bow and waves again',async()=>{
  const model=await load('santa')
  const react=santaReaction(model,new PerspectiveCamera())
  const gift=model.getObjectByName('Present'), arm=model.getObjectByName('Mitten')
  const head=model.getObjectByName('SantaHead')
  react(.84,0,0,false,0,0)
  assert.ok(!gift.visible)
  react(.84,0,1,false,0,0)
  assert.ok(gift.visible && gift.parent===arm)
  const pose=gift.scale.x
  react(0,0,2,false,0,0)
  assert.equal(gift.scale.x,pose)
  react(.95,0,2,false,0,0)
  assert.ok(!gift.visible && head.rotation.x>.3)
  react(.6,0,3,false,0,0)
  const start=arm.rotation.z
  react(.84,0,3,false,0,0)
  assert.ok(Math.abs(arm.rotation.z-start)>.3 && !gift.visible)
})

test('Peleș opens the warm gallery for a dance, holding the pose with reduced motion',async()=>{
  const model=await load('peles')
  const react=discoveryReaction('peles',model)
  const flag=model.getObjectByName('Tricolour'), room=model.getObjectByName('Ballroom')
  const beat=model.getObjectByName('BallroomPanes').children[0].material.uniforms.beat
  react(.9,0,0,false,0,0)
  assert.ok(flag.visible && !room.visible)
  for(const reduced of [false,true]) {
    react(.75,0,1,reduced,0,1)
    assert.ok(!flag.visible && room.visible)
    const start=beat.value
    react(1.06,0,1,reduced,0,1)
    assert.equal(start===beat.value,reduced)
    react(.95,0,2,reduced,0,1)
    assert.ok(flag.visible && !room.visible)
  }
})

test('Niagara adds a fainter, higher rainbow only on the third visit',async()=>{
  const model=await load('niagara')
  const react=landmarkReaction('niagara',model)
  const arcs=()=>model.children.filter(node=>node.visible && node.geometry?.type==='RingGeometry' && node.material.vertexColors)
  for(const tap of [0,1,2,3]) {
    react(1,0,tap,false,0,0)
    const visible=arcs()
    assert.equal(visible.length,tap===2 ? 2 : 1)
    if (tap===2) {
      const [inner,outer]=visible.sort((a,b)=>a.scale.y-b.scale.y)
      assert.ok(outer.scale.y>inner.scale.y && outer.material.opacity>0 && outer.material.opacity<inner.material.opacity)
    }
    react(2,0,tap,false,0,0)
    assert.equal(arcs().length,0)
  }
})

test('a mid-trip Sugarloaf tap reverses from the current point on the cable',async()=>{
  const model=await load('sugarloaf')
  const react=placeReaction('sugarloaf',model)
  const cabin=model.getObjectByName('Cabin')
  react(1,0,0,false,0,0)
  const here=cabin.position.clone()
  react(0,0,1,false,0,0)
  assert.ok(here.distanceTo(cabin.position)<1e-6)
  react(1,0,1,false,0,0)
  assert.ok(cabin.position.x<here.x)
})

test('the Paris lights climb by day and echo back down at night',async()=>{
  const model=await load('tower')
  const world=new Group()
  new Group().add(world)
  const props=populate(world,{sample:()=>({elevation:0})},model,new Group())
  const react=props.sites.get(earth.tower).update
  const bulbs=model.getObjectByName('Tower').children.find(o=>o.isInstancedMesh)
  function radius(age,night) {
    react(age,0,0,false,0,night)
    const matrix=new Matrix4()
    bulbs.getMatrixAt(0,matrix)
    return matrix.getMaxScaleOnAxis()
  }
  assert.ok(radius(.45,0)>radius(1.7,0))
  assert.ok(radius(1.7,1)>radius(2.3,1)*2)
  const effects=model.getObjectByName('Tower').children.filter(o=>o.isInstancedMesh && o!==bulbs)
  for(const reduced of [false,true]) {
    for(const [tap,shape] of [[0,undefined],[1,'SphereGeometry'],[2,'OctahedronGeometry'],[3,undefined]]) {
      react(.91,0,tap,reduced,0,0)
      assert.deepEqual(effects.filter(o=>o.visible).map(o=>o.geometry.type),shape ? [shape] : [])
      react(2.4,0,tap,reduced,0,0)
      assert.ok(effects.every(o=>!o.visible))
    }
  }
})
