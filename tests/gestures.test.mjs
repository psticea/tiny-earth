import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, Group, Quaternion, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Gestures } from '../src/gestures.ts'
import { digging } from '../src/digging.ts'
import { frame, normal } from '../src/travel.ts'
import { oceanBearing } from '../src/mouse.ts'
import { earth, encounters, homes } from '../src/world.ts'
import { snowPlay } from '../src/snow-play.ts'
import { studyLabel } from '../src/facts.ts'

test('only contact with a still-reachable patch can reveal a find, with no ordinary pit or sound',()=>{
  for (const name of ['mouse','stripes','digger']) {
    const world=new Group(), impacts=[],sounds=[]
    const ground={sample:()=>({depth:0,elevation:.1,material:'sand'})}
    const action=digging(world,ground,(...cue)=>sounds.push(cue),(spot,material)=>{
      impacts.push([spot,material])
      return true
    })
    const count=world.children.length
    const gestures=new Gestures()
    gestures.select(name)
    const spot=normal(26,10), pose=frame(24,10,0)
    function tick(dt,at=pose) {
      action.update(at,Math.PI,gestures,dt,gestures.age+dt,true,false)
      gestures.update(dt,true,false,false,0)
    }
    action.start(spot,name)
    gestures.dig()
    tick(.39)
    tick(.02,frame(22,10,0))
    assert.equal(gestures.current,undefined)
    assert.equal(impacts.length,0)
    action.start(spot,name)
    gestures.dig()
    tick(.39)
    assert.equal(impacts.length,0)
    tick(.02)
    tick(1.4)
    assert.deepEqual(impacts,[[spot,'sand']])
    assert.deepEqual(sounds,[])
    assert.equal(world.children.length,count)
  }
})

test('every encounter and city home has a name, location and 20–30 word fact in both languages',()=>{
  const seen=new Set()
  for (const site of [...encounters,...homes]) for (const language of ['en','ro']) {
    const {name}=site
    const [title,description,location]=studyLabel(site,language)
    if ('city' in site) assert.match(location,/^.+, .+$/,`${name}: missing ${language} city or country`)
    assert.ok(title.trim() && description.trim(),`${name}: missing ${language} text`)
    assert.ok(location.trim(),`${name}: missing ${language} location`)
    const key=`${language}:${name}:${location}`
    assert.ok(!seen.has(key),`${name}: repeated ${language} location ${location}`)
    seen.add(key)
    const words=description.trim().split(/\s+/).length
    assert.ok(words>=20 && words<=30,`${name}: ${language} has ${words} words, expected 20–30`)
  }
})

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

test('snow play leaves room for the first warm-up and long-rest stretch, but never gives Digger mouse poses',()=>{
  for (const explorer of ['mouse','stripes','digger']) {
    const gestures=new Gestures()
    gestures.select(explorer)
    const seen=[]
    for (let i=0;i<600;i++) {
      gestures.update(.1,true,false,true,0,'antarctica',0,undefined,()=>'angel')
      if (gestures.current && gestures.current!==seen.at(-1)) seen.push(gestures.current)
    }
    assert.deepEqual(seen,explorer==='digger' ? ['angel'] : ['warm','angel','stretch'])
  }
})

async function snowScene(name) {
  const bytes=await readFile(`public/${name}.glb`)
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  const world=new Group(), model=new Group(), sounds=[]
  model.position.y=earth.radius
  model.add(scene)
  const play=snowPlay(model,world,{sample:()=>({elevation:0})},material=>sounds.push(material))
  const tick=(p,reduced=false)=>play.update(new Quaternion(),.016,true,p,Math.PI,name==='digger',reduced)
  const mesh=world.children[0]
  const joint=id=>scene.getObjectByName(id)
  const coverage=()=>mesh.geometry.attributes.color.array.filter((value,i)=>i%4===3 && value>.15).length
  return {model,play,tick,mesh,coverage,joint,sounds}
}

test('a snow angel grows from contact, with grounded gear and a frozen partial print on steering',async()=>{
  for (const name of ['mouse','stripes']) {
    const {play,tick,mesh,coverage,joint,sounds}=await snowScene(name)
    const pack=joint('Pack'), straps=joint('Straps'), home=pack.position.clone(), rotation=pack.quaternion.clone()
    const limbs=[-1,1].map(side=>({side,arm:joint(`Arm${side}`),leg:joint(`Leg${side}`),ear:joint(`Ear${side}`)}))
    const body=joint('Body'), head=joint('Head'), tailBase=joint('Tail')
    function pose(p) {
      tick(p)
      body.rotation.set(0,0,0)
      for (const {arm,leg} of limbs) {
        arm.scale.y=1
        leg.position.y=.257
        leg.rotation.set(0,0,0)
      }
      play.mouse({body,head,tailBase,pack,straps,limbs},name==='stripes',false)
    }
    pose(.21)
    assert.equal(mesh.visible,false)
    assert.equal(straps.visible,false)
    const beside=pack.getWorldPosition(new Vector3())
    assert.ok(Math.abs(new Box3().setFromObject(pack,true).min.y-earth.radius)<.03)
    pose(.291)
    const shoulders=coverage()
    assert.ok(shoulders>0)
    pose(.36)
    assert.ok(beside.distanceTo(pack.getWorldPosition(new Vector3()))<1e-6)
    assert.deepEqual(sounds,['snow'])
    const partial=coverage()
    assert.ok(partial>shoulders)
    const cut=mesh.geometry.attributes.position.array.slice()
    tick(0)
    assert.deepEqual(pack.position,home)
    assert.ok(pack.quaternion.angleTo(rotation)<1e-6 && straps.visible)
    assert.deepEqual(mesh.geometry.attributes.position.array,cut)
    let open=false, sweeps=0
    const wiggle=[]
    for (let i=30;i<=68;i++) {
      pose(i/100)
      const {arm,leg}=limbs[1]
      if (!open && arm.rotation.z>2) {sweeps++; open=true}
      if (arm.rotation.z<1) open=false
      if (i>=62 && i<=66) wiggle.push(leg.rotation.x)
    }
    assert.equal(sweeps,name==='mouse' ? 2 : 1)
    assert.equal(Math.max(...wiggle)-Math.min(...wiggle)>.08,name==='stripes')
    assert.ok(coverage()>partial)
    tick(0)
    assert.ok(straps.visible && pack.position.equals(home))
  }
})

test('Digger lifts between tracks and never carves the other side after an interruption',async()=>{
  const {model,play,tick,mesh,coverage,joint}=await snowScene('digger')
  model.children[0].scale.setScalar(earth.diggerHeight)
  function scrape(p,reduced=false) {
    tick(p,reduced)
    play.digger(joint('Boom'),joint('Scoop'),reduced)
  }
  scrape(.33)
  const partial=coverage()
  tick(0)
  assert.ok(partial>0 && coverage()===partial)
  scrape(.455)
  const first=coverage()
  assert.ok(first>partial)
  scrape(.53)
  assert.equal(coverage(),first)
  scrape(.83)
  assert.ok(coverage()>first*1.8)
  tick(0)
  scrape(.32,true)
  assert.equal(mesh.children[0].visible,false)
})

test('shells are occasional, can be occupied, and yield to steering, encounters and greetings',()=>{
  const gestures=new Gestures()
  const stop=()=>gestures.update(3.3,true,false,false,0,'islands',0,()=>.5,()=>'shell')
  stop()
  assert.equal(gestures.current,'shell')
  gestures.update(.1,true,true,false,0)
  assert.equal(gestures.current,undefined)
  stop()
  assert.equal(gestures.current,'sit')
  gestures.update(40,true,true,false,0)
  stop()
  assert.equal(gestures.current,'shell')
  gestures.respond('santa',0)
  assert.equal(gestures.current,'waveBack')
  gestures.update(40,true,true,false,0)
  stop()
  assert.equal(gestures.current,'crab')
  gestures.hello()
  assert.equal(gestures.current,'hello')
})

test('leaf catches do not queue, enter Globe or water, displace blossoms or block a dig',()=>{
  const gestures=new Gestures()
  const stop=(dt,following=true,depth=0,region='other')=>
    gestures.update(dt,following,false,false,depth,region,0,undefined,()=>'leaf')
  stop(3.3,true,0,'japan')
  assert.equal(gestures.current,'blossom')
  gestures.select('digger')
  stop(3.3,true,.1)
  assert.equal(gestures.current,undefined)
  stop(10,false)
  stop(12)
  assert.equal(gestures.current,undefined)
  stop(3.3,false)
  assert.equal(gestures.current,undefined)
  stop(3.3)
  assert.equal(gestures.current,'leaf')
  gestures.dig()
  assert.equal(gestures.current,'dig')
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

test('gear play never queues, advances a greeting or follows a mouse into Globe or a switch',()=>{
  const gestures=new Gestures()
  for (const [mouse,action] of [['mouse','blanket'],['stripes','magnifier']]) {
    gestures.select(mouse)
    gestures.useGear()
    gestures.update(.7,true,false,false,0)
    gestures.useGear()
    assert.equal(gestures.age,.7)
    assert.equal(gestures.current,action)
    gestures.update(.1,false,false,false,0)
    assert.equal(gestures.current,undefined)
    assert.equal(gestures.hello(),0)
    const greeting=gestures.current
    gestures.useGear()
    assert.equal(gestures.current,greeting)
    gestures.update(2.4,true,false,false,0)
    assert.equal(gestures.current,undefined)
    gestures.useGear()
    gestures.select('digger')
    gestures.useGear()
    assert.equal(gestures.current,undefined)
  }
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

test('Digger greets in motion and answers discoveries without inheriting mouse idle poses',()=>{
  const gestures=new Gestures()
  gestures.select('digger')
  for (const [cold,depth,region] of [[true,0,'arctic'],[false,1,'ocean'],[false,0,'meadows']]) {
    gestures.update(1,true,true,cold,depth,region)
    for (let i=0;i<20;i++) {
      gestures.update(1,true,false,cold,depth,region)
      assert.equal(gestures.current,undefined)
    }
  }
  for (const name of ['scoop','wheelie','spin']) {
    gestures.hello()
    gestures.update(.5,true,true,false,1)
    assert.equal(gestures.current,name)
    assert.equal(gestures.hello(),undefined)
    gestures.respond('peles',1)
    assert.equal(gestures.current,'clap')
    gestures.select('mouse')
    assert.equal(gestures.current,undefined)
    gestures.select('digger')
  }
})

test('switching mice interrupts the pose but preserves each greeting cycle and shared responses',()=>{
  const gestures=new Gestures()
  gestures.hello()
  gestures.select('stripes')
  assert.equal(gestures.current,undefined)
  gestures.update(5.1,true,false,false,0)
  assert.equal(gestures.current,'listen')
  for(const name of ['kiss','mirror','glide','kiss']) {
    gestures.hello()
    assert.equal(gestures.current,name)
    assert.equal(gestures.hello(),undefined)
    gestures.update(.5,true,true,false,1)
    assert.equal(gestures.current,name)
    gestures.update(2,true,true,false,1)
    assert.equal(gestures.current,undefined)
  }
  gestures.respond('santa',0)
  assert.equal(gestures.current,'waveBack')
  gestures.select('mouse')
  gestures.hello()
  assert.equal(gestures.current,'peek')
  gestures.select('stripes')
  gestures.hello()
  assert.equal(gestures.current,'mirror')
})

test('only the actual mitten, waddle and spray actions get an answer, independent of greetings',()=>{
  const gestures=new Gestures()
  gestures.update(5,true,false,false,0)
  for (const [site,action,answer] of [['santa',0,'waveBack'],['penguin',1,'waddle'],['elephant',1,'shake']]) {
    for (let variant=0;variant<6;variant++) {
      gestures.respond(site,variant)
      gestures.update(.25,true,false,false,0)
      const other=site==='santa' ? ['waveBack','clap','cheer'][variant%3] : undefined
      assert.equal(gestures.current,variant%3===action ? answer : other)
      assert.equal(gestures.progress(answer),0)
      gestures.update(.95,true,false,false,0)
      assert.equal(gestures.progress(answer)>0,variant%3===action)
    }
  }
  gestures.respond('penguin',1)
  gestures.respond('panda',1)
  assert.equal(gestures.current,undefined)
  gestures.respond('elephant',1)
  assert.equal(gestures.hello(),0)
  assert.equal(gestures.current,'hello')
})

test('successive landmark taps visibly change the mouse response without consuming greetings',()=>{
  const gestures=new Gestures()
  for(const [variant,name] of ['point','clap','cheer','point'].entries()) {
    gestures.respond('tower',variant)
    gestures.update(.7,true,false,false,0)
    assert.equal(gestures.current,name)
    assert.ok(gestures.progress(name)>0)
  }
  assert.equal(gestures.hello(),0)
})

test('regional pauses take priority over the strap adjustment, only on dry ground',()=>{
  for (const [region,wind,expected] of [['japan',.1,'blossom'],['meadows',.3,'butterfly'],
    ['sahara',.8,'shield'],['sahara',0],['amazon',.4]]) {
    const gestures=new Gestures()
    const seen=[]
    for (let i=0;i<450;i++) {
      gestures.update(.1,true,false,false,0,region,wind)
      if (gestures.current && gestures.current!==seen.at(-1)) seen.push(gestures.current)
    }
    assert.deepEqual(seen,[expected ?? 'strap','stretch'])
    gestures.update(.1,true,true,false,0)
    gestures.update(11,true,false,false,.05,region,wind)
    assert.equal(gestures.current,undefined)
  }
})

test('a slow frame keeps the quiet gap after a completed gesture, not a backlog',()=>{
  const gestures=new Gestures()
  gestures.update(4.2,true,false,false,0,'meadows')
  assert.equal(gestures.current,'butterfly')
  gestures.update(7,true,false,false,0,'meadows')
  assert.equal(gestures.current,undefined)
  gestures.update(6,true,false,false,0,'meadows')
  assert.equal(gestures.current,'stretch')
})

test('a missed discovery does not queue; steering and Globe cancel even during anticipation',()=>{
  const gestures=new Gestures()
  gestures.update(10,true,false,false,0,'meadows')
  gestures.respond('santa',0)
  gestures.update(.6,true,false,false,0,'meadows')
  assert.equal(gestures.current,'waveBack')
  gestures.update(1.5,true,false,false,0,'meadows')
  gestures.update(.5,true,false,false,0,'meadows')
  assert.equal(gestures.current,undefined)
  gestures.respond('elephant',1)
  gestures.update(.1,true,true,false,0)
  assert.equal(gestures.current,undefined)
  gestures.update(4,true,false,false,0,'japan')
  assert.equal(gestures.current,'blossom')
  gestures.update(50,false,false,false,0)
  gestures.update(.1,true,false,false,0,'japan')
  assert.equal(gestures.current,undefined)
})

test('sitting needs open water near a dry shore, and does not repeat after a short step',()=>{
  const pose=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),Math.PI/2)
  const view=sample=>oceanBearing({sample},pose,0)
  assert.equal(view(()=>({depth:.15})),undefined)
  assert.equal(view(n=>({depth:n.x>.01 ? 1 : 0})),undefined)
  assert.equal(view(n=>({depth:Math.hypot(n.x,n.y)>.09 ? 1 : 0})),undefined)
  assert.equal(view(n=>({depth:Math.hypot(n.x,n.y)>.09 ? 0 : 1})),undefined)
  const coast=()=>view(n=>({depth:n.x>.03 ? 1 : 0}))
  const gestures=new Gestures()
  const rest=depth=>gestures.update(4,true,false,false,depth,'islands',0,coast)
  rest(.01)
  assert.equal(gestures.current,undefined)
  gestures.update(.1,true,true,false,0)
  rest(0)
  assert.equal(gestures.current,'sit')
  assert.ok(gestures.seaBearing>0)
  gestures.update(.1,true,true,false,0)
  assert.equal(gestures.current,undefined)
  gestures.update(50,false,false,false,0)
  rest(0)
  assert.equal(gestures.current,undefined)
  gestures.update(36,true,true,false,0)
  rest(0)
  assert.equal(gestures.current,'sit')
})
