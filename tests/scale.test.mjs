import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, Group, Matrix4, Mesh, PerspectiveCamera, Quaternion, Raycaster, SphereGeometry, Vector2, Vector3 } from 'three'
import sharp from 'sharp'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { animals, earth, footprints, homes, landmarks } from '../src/world.ts'
import { animalReaction } from '../src/animals.ts'
import { wildlifeReaction } from '../src/wildlife.ts'
import { branchReaction } from '../src/branch-friends.ts'
import { frame, normal } from '../src/travel.ts'
import { terrain } from '../src/surface.ts'
import { santaReaction } from '../src/discoveries.ts'
import { frameCamera, skyHeight } from '../src/camera.ts'
import { zooms } from '../src/settings.ts'
import { populate } from '../src/props.ts'
import { woodland } from '../src/trees.ts'
import { addUnderstory } from '../src/understory.ts'
import { bindDigger } from '../src/digger.ts'
import { diggerMarks } from '../src/digger-marks.ts'
import { groundContact } from '../src/ground-contact.ts'
import { fallenLeaves, isAutumnTree } from '../src/autumn.ts'
import { hollows } from '../src/hollows.ts'
import { Gestures } from '../src/gestures.ts'

test('Explore keeps the mouse centered below the horizon without enlarging her, including after Globe',()=>{
  const base=earth.radius+.07
  const ray=new Raycaster()
  for (const aspect of [393/852,16/9]) {
    const camera=new PerspectiveCamera(46,aspect,.08,150)
    for (const [level,sky,maxHeight] of [['wide',.30,.115],['normal',.25,.15],['close',.20,.21],['detail',.15,.27]]) {
      frameCamera(camera,base,zooms[level],0,1)
      const middle=new Vector3(0,base+.5,0).project(camera)
      assert.ok(Math.abs(middle.x)<.001 && Math.abs(middle.y+.2)<.01,level)
      const feet=new Vector3(0,base,0).project(camera)
      const top=new Vector3(0,base+1,0).project(camera)
      assert.ok((feet.y-top.y)/-2<=maxHeight,level)
      // Rays just above and below the target must straddle the lowland sphere.
      for(const delta of [-.01,.01]) {
        ray.setFromCamera(new Vector2(0,1-2*(sky+delta)),camera)
        assert.equal(ray.ray.distanceToPoint(new Vector3())<base,delta>0,level)
      }
      assert.ok(Math.abs(skyHeight(camera)-sky)<.02,level)
      frameCamera(camera,base,zooms[level],1,1)
      const globe=new Vector3().project(camera)
      assert.ok(Math.hypot(globe.x,globe.y)<.001)
    }
  }
})

async function loadModel(asset) {
  const bytes=await readFile(`public/${earth.assets[asset]}`)
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  return scene
}

test('Digger rolls on land, widens its wheels to float and lifts the empty scoop',async()=>{
  const model=await loadModel('digger')
  const {drive,wheels,scoop}=bindDigger(model,{sample:()=>({elevation:0})})
  const gestures=new Gestures()
  gestures.select('digger')
  const tick=(depth,distance=0)=>drive(new Quaternion(),0,distance,1,0,false,{elevation:0,depth},gestures,0)
  const bounds=()=>new Box3().setFromObject(model,true)
  tick(0)
  const land=bounds()
  assert.ok(Math.abs(land.max.y-.5)<1e-5 && Math.abs(land.min.y)<1e-5)
  tick(.15,.12)
  const shallows=bounds()
  tick(1)
  const sea=bounds()
  assert.ok(land.max.x<shallows.max.x && shallows.max.x<sea.max.x)
  assert.ok(sea.min.y<0 && sea.max.y>.4 && new Box3().setFromObject(scoop,true).min.y>0)
  for (const {hub} of wheels) assert.ok(hub.rotation.x>0 && hub.rotation.x<=1)
  tick(0)
  assert.ok(Math.abs(bounds().max.x-land.max.x)<.001)
  const low=scoop.getWorldPosition(new Vector3()).y
  gestures.hello()
  gestures.update(.8,true,false,false,0)
  tick(0)
  assert.ok(scoop.getWorldPosition(new Vector3()).y>low+.2)
})

test('Digger stamps paired treads along the slope and its raised soil fades without moving the ground',()=>{
  const world=new Group()
  let depth=0
  const ground={sample:n=>({depth,elevation:.1+.4*n.x})}
  const marks=diggerMarks(world,ground)
  const start=frame(0,0,0), end=frame(2,0,0)
  marks.roll(start,Math.PI,0,0)
  marks.roll(end,Math.PI,.35,.4)
  marks.update(.4)
  const [treads]=world.children
  assert.equal(treads.count,8)
  const matrix=new Matrix4()
  function print(i) {
    treads.getMatrixAt(i,matrix)
    return new Vector3().setFromMatrixPosition(matrix)
  }
  assert.ok(Math.abs(print(0).distanceTo(print(1))-.36)<.01)
  assert.ok(Math.abs(print(0).length()-print(1).length())>.01)
  assert.ok(print(6).y>print(0).y)
  marks.roll(end,0,0,.5)
  const pits=hollows(world,ground)
  const spot=normal(4,0)
  const dig=pits.cut(spot,end,Math.PI,'soil',.5)
  pits.update(1,dig,1,true)
  marks.update(1)
  const pile=world.children[1]
  assert.ok(pile.visible && pile.material.opacity===1)
  const {color,position}=pile.geometry.attributes
  const heights=[]
  for (let i=0;i<position.count;i++) {
    const point=new Vector3().fromBufferAttribute(position,i)
    if (color.getW(i)>.9) heights.push(point.length()-earth.radius-ground.sample(point.normalize()).elevation)
  }
  assert.ok(heights.length>100 && heights.length<position.count*.7)
  assert.ok(Math.max(...heights)>.1 && Math.min(...heights)<.01)
  const center=dig.pile.clone()
  const peaks=[]
  for (const level of [2,3,3]) {
    const next=pits.cut(normal(4.1,.1),end,-.8,'soil',2)
    assert.equal(next,dig)
    assert.equal(next.level,level)
    assert.deepEqual(next.pile,center)
    pits.update(2.5,next,1,true)
    const point=new Vector3()
    let peak=0
    for (let i=0;i<position.count;i++) {
      point.fromBufferAttribute(position,i)
      peak=Math.max(peak,point.length()-earth.radius-ground.sample(point.normalize()).elevation)
    }
    peaks.push(peak)
  }
  assert.ok(peaks[0]>Math.max(...heights) && peaks[1]>peaks[0])
  assert.equal(peaks[2],peaks[1])
  assert.equal(world.children.length,2)
  depth=1
  marks.roll(start,0,.35,2)
  assert.equal(treads.count,8)
  marks.update(8)
  pits.update(8,undefined,0,true)
  assert.ok(!treads.visible && pile.material.opacity>0 && pile.material.opacity<1)
  pits.update(15,undefined,0,true)
  assert.ok(!pile.visible)
})

test('mud stains both treads, stays while resting, wears with distance and washes off in shallows',()=>{
  const world=new Group()
  const dry={depth:0,elevation:0,muddy:false}
  const ground={sample:n=>({...dry,muddy:n.y>.005 && n.y<.01})}
  const mud=groundContact(world,ground,[],[])
  const treads=new Group()
  const marks=diggerMarks(treads,ground)
  const start=frame(0,0,0), end=frame(1,0,0)
  mud.update(start,0,0,0,dry,true,false)
  marks.roll(start,0,0,0)
  // One long frame crosses the narrow bank with neither endpoint in mud.
  const stain=mud.update(end,0,.175,.2,dry,true,false)
  assert.equal(stain,1)
  assert.ok(world.children[0].visible)
  marks.roll(end,0,.175,.2,stain)
  const track=treads.children[0].geometry.attributes.stain
  assert.equal(track.getX(0),1)
  assert.equal(track.getX(1),1)
  assert.equal(mud.update(end,0,0,20,dry,true,false),1)
  assert.ok(!world.children[0].visible)
  const faded=mud.update(end,0,.9,21,dry,true,false)
  assert.ok(faded>0 && faded<1)
  assert.equal(mud.update(end,0,.9,22,dry,true,false),0)
  assert.equal(mud.update(end,0,.1,23,{...dry,muddy:true},false,true),1)
  assert.ok(!world.children[0].visible)
  assert.equal(mud.update(end,0,.03,24,{...dry,depth:.025},false,false),0)
  assert.equal(track.getX(0),1)
})

test('autumn leaves scatter on contact, settle, and reset without leaving a trail elsewhere',()=>{
  const world=new Group()
  const update=fallenLeaves(world,{sample:()=>({depth:0,elevation:0})})
  const across=new Vector3(0,1,0)
  const leaves=(...args)=>update(...args,across)
  const batch=world.children[0]
  const tree=earth.woods.find(isAutumnTree)
  const matrix=new Matrix4()
  const first=()=>{
    batch.getMatrixAt(0,matrix)
    return new Vector3().setFromMatrixPosition(matrix)
  }
  leaves(normal(tree.lat,tree.lon),0,false,false,0,false)
  assert.ok(batch.visible)
  const home=first()
  across.projectOnPlane(home).normalize()
  const near=home.clone().normalize().applyAxisAngle(new Vector3(1,0,0),.007)
  leaves(near,.1,false,false,0,false)
  assert.ok(first().equals(home))
  leaves(near,.2,false,false,.05,false)
  leaves(near,.49,false,false,.05,false)
  assert.ok(first().length()>earth.radius+.05)
  leaves(near,1,false,false,0,false)
  assert.ok(first().distanceTo(home)>.14 && first().length()<earth.radius+.01)
  leaves(normal(49.8,13),2,false,false,.1,false)
  assert.ok(!batch.visible)
  leaves(near,3,false,true,0,true)
  assert.ok(first().equals(home))
  leaves(near,3.1,false,true,.1,true)
  leaves(near,3.39,false,true,.1,true)
  assert.ok(first().length()<earth.radius+.01 && first().distanceTo(home)<.1)
})

test('models keep their footprints and immersion on approach and through the Globe transition',async()=>{
  const world=new Group()
  new Group().add(world)
  const oak=new Mesh()
  oak.position.y=.5
  const ground={sample:()=>({elevation:0}),solar:{value:new Vector3()}}
  const props=populate(world,ground,await loadModel('tower'),oak)
  const tree=earth.woods.find(t=>t.family==='oak')
  const {lat,lon}=tree
  const whale={...animals.find(a=>a.name==='whale'),lat,lon}
  const castle={...landmarks.find(l=>l.name==='peles'),lat,lon}
  const home={...homes[0],lat,lon}
  const house=await loadModel(home.name)
  props.addHome(home,house)
  for(const site of [whale,castle]) props.addEncounter(site,new Group(),()=>{})
  const camera=new PerspectiveCamera(46,1,.08,150)
  const root=normal(lat,lon).multiplyScalar(earth.radius)
  camera.position.copy(root).multiplyScalar(3)
  camera.lookAt(0,0,0)
  camera.updateMatrixWorld()
  const batch=world.getObjectByName('oak')
  const matrix=new Matrix4()
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} != ${b}`)
  for(const [distance,overview] of [[8,1],[8,.5],[8,0],[6,0],[3.475,0],[1,0]]) {
    const player=normal(lat+distance/earth.radius*180/Math.PI,lon)
    props.update(0,0,camera,camera.position,overview,player,0,true)
    const animal=props.sites.get(whale)
    near(animal.anchor.scale.y,whale.height)
    near(animal.anchor.position.length()+animal.height*whale.immersion,earth.radius)
    const building=props.sites.get(castle).anchor
    near(building.scale.x,castle.width)
    near(building.scale.y,castle.rise)
    near(building.scale.z,castle.depth)
    near(house.parent.scale.x,home.scale)
    near(house.parent.scale.z,home.scale)
    batch.getMatrixAt(0,matrix)
    near(matrix.getMaxScaleOnAxis(),tree.height)
    near(new Vector3(0,-.5,0).applyMatrix4(matrix).distanceTo(root),0)
  }
})

test('a pass bends one planted tree along travel, rearms on leaving and never bridges a Globe jump',()=>{
  const world=new Group()
  const trees=woodland(world,{sample:()=>({elevation:0})})
  const root=new Matrix4().makeScale(.4,.4,.4).setPosition(0,10.5,0)
  const other=root.clone().setPosition(0,10.5,.9)
  trees.add(root,'oak',90,0)
  trees.add(other,'oak',85,0)
  const bent=new Matrix4(), direction=new Vector3(), up=new Vector3(0,1,0)
  function step(time,x,explorer,overview=0,reduced=false) {
    trees.update(time,new Vector3(x,10,0).normalize(),overview,explorer,reduced,false)
    trees.pose(other,bent.copy(other))
    assert.ok(bent.equals(other))
    trees.pose(root,bent.copy(root))
    assert.ok(new Vector3().setFromMatrixPosition(bent).equals(new Vector3(0,10.5,0)))
    return direction.copy(up).transformDirection(bent).x
  }
  for(const explorer of ['mouse','stripes','digger']) {
    step(0,-.8,explorer,1)
    step(.1,-.8,explorer)
    step(.2,-.18,explorer)
    const lean=step(.48,-.16,explorer)
    assert.ok(explorer==='digger' ? lean>.75 : lean>.2 && lean<.5)
    assert.equal(step(2,.05,explorer),0)
    assert.equal(step(2.4,.1,explorer),0)
    step(3,.8,explorer)
    step(3.5,-.4,explorer)
    assert.ok(step(3.8,-.4,explorer)<-.2)
    assert.equal(step(4,-.4,explorer,1),0)
    step(5,.8,explorer)
    assert.equal(step(5.3,.8,explorer),0)
    step(6,.1,explorer,0,true)
    const slight=step(6.3,.1,explorer,0,true)
    assert.ok(slight<0 && slight>-.15)
  }
})

test('a small tree gets a 44px crown ahead of digging but behind a study subject',async()=>{
  const world=new Group()
  new Group().add(world)
  const ground={mesh:new Mesh(new SphereGeometry(earth.radius,96,64)),solar:{value:new Vector3()},sample:()=>({elevation:0})}
  world.add(ground.mesh)
  const props=populate(world,ground,await loadModel('tower'),await loadModel('oak'))
  const {lat,lon,height}=earth.woods.find(tree=>tree.family==='oak' && tree.lon===-94)
  const camera=new PerspectiveCamera(46,390/844,.08,150)
  frameCamera(camera,earth.radius,zooms.wide,0,1)
  const canvas={getBoundingClientRect:()=>({left:0,top:0,width:390,height:844})}
  const arrive=distance=>{
    const pose=frame(lat-distance,lon,0)
    world.quaternion.copy(pose).invert()
    props.contact.position.set(0,earth.radius,0)
    props.update(0,0,camera,camera.position.clone().applyQuaternion(pose),0,normal(lat-distance,lon),0,false,'digger',false)
    world.updateMatrixWorld()
    const point=normal(lat,lon).multiplyScalar(earth.radius+.65*height).applyQuaternion(world.quaternion).project(camera)
    return (dx=0,dy=0)=>props.hit(camera,canvas,(1+point.x)*195+dx,(1-point.y)*422+dy,true)
  }
  assert.equal(arrive(18)().tap,undefined)
  const hit=arrive(6)
  const tree=hit().tap
  assert.equal(tree.family,'oak')
  assert.ok(hit(60,40).bare)
  for (const x of [-21.99,21.99]) for (const y of [-21.99,21.99]) {
    assert.deepEqual(hit(x,y),{tap:tree})
  }
  props.tapTree(tree)
  const crown=tree.crown.clone()
  props.update(.06,.06,camera,camera.position.clone().applyQuaternion(frame(lat-6,lon,0)),0,normal(lat-6,lon),0,false,'digger',false)
  assert.ok(tree.crown.distanceTo(crown)>.02)
  const animal={...animals[0],lat,lon}
  props.addEncounter(animal,new Group(),()=>{})
  world.updateMatrixWorld()
  assert.deepEqual(hit(),{tap:animal,study:animal})
})

test('ground cover keeps its footprint as it fades into view',async()=>{
  const world=new Group()
  const ground={sample:()=>({depth:0,elevation:0,soft:false})}
  const update=addUnderstory(world,ground,await loadModel('understory'))
  const grass=world.getObjectByName('Tuft')
  const matrix=new Matrix4()
  const point=new Vector3()
  const start=normal(0,0)
  update(start,0,false,true)
  const patches=()=>{
    const result=[]
    for (let i=0;i<grass.count;i++) {
      grass.getMatrixAt(i,matrix)
      result.push(matrix.clone())
    }
    return result
  }
  const distant=patches().find(m=>point.setFromMatrixPosition(m).angleTo(start)*earth.radius>3)
  assert.ok(distant)
  update(point.setFromMatrixPosition(distant).normalize(),1,false,true)
  assert.ok(patches().some(m=>m.equals(distant)))
  const root=point.clone()
  const sameRoot=()=>patches().find(m=>point.setFromMatrixPosition(m).normalize().distanceTo(root)<1e-6)
  update(root.clone().applyAxisAngle(new Vector3(0,1,0),.01),1.1,false,false,0,false,true)
  update(root,1.2,false,false,.1,false,true)
  const bent=sameRoot()
  const tip=m=>new Vector3().setFromMatrixColumn(m,1)
  assert.ok(tip(bent).distanceTo(tip(distant))>.04)
  update(root,2.5,false,false,0,false,true)
  assert.ok(tip(sameRoot()).distanceTo(tip(distant))<.001)
})

test('all exported encounters are grounded and sized relative to the standing mouse', async () => {
  for (const asset of ['mouse','stripes',...landmarks.map(s=>s.name),...animals.map(s=>s.name)]) {
    const scene=await loadModel(asset)
    const bounds = new Box3().setFromObject(scene,true)
    assert.ok(Math.abs(bounds.min.y) < 1e-5, `${asset} must stand on the ground`)
    const obstacle = landmarks.find(s=>s.name===asset)
    const height = animals.find(s=>s.name===asset)?.height ?? obstacle?.rise ?? 1
    assert.ok(Math.abs(bounds.max.y*height - height) < 1e-5, `${asset} must be ${height} units tall`)
    if (obstacle) {
      let radius = 0
      const vertex = new Vector3()
      const scale = new Vector3(obstacle.width,obstacle.rise,obstacle.depth)
      const size = bounds.getSize(new Vector3()).multiply(scale)
      if (asset==='colosseum') {
        assert.ok(size.y<=.5 && size.x>size.y*1.6)
      }
      // A broad solid should not dominate the mouse in the elevated follow view.
      assert.ok(size.x*size.y*size.z<.38,`${asset} has an oversized envelope`)
      scene.traverse(mesh => {
        if (!mesh.isMesh) return
        const position = mesh.geometry.attributes.position
        for (let i=0;i<position.count;i++) {
          vertex.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld).multiply(scale)
          radius = Math.max(radius, Math.hypot(vertex.x,vertex.z))
        }
      })
      assert.ok(radius + .18 <= obstacle.clearance, `${asset} extends beyond its collision boundary`)
    }
  }
})

test('ears, paws, flippers and tails stay inside the solid footprint during gestures',async()=>{
  const point=new Vector3()
  for(const name of ['elephant','penguin','panda','kangaroo','fennec','sloth','reindeer','bison','puffin','orangutan','capybara']) {
    const model=await loadModel(name)
    const pose=['puffin','orangutan','capybara'].includes(name) ? branchReaction(name,model)
      : ['fennec','sloth','reindeer','bison'].includes(name)
      ? wildlifeReaction(name,model) : animalReaction(name,model,new Group())
    const {halfWidth,rear,front}=footprints[name]
    let reach=0
    for(const variant of [0,1,2]) {
      for(const age of [.375,.55,.7,.75,1.25,1.5,2]) {
        pose(age,age*2,variant,false,variant-1)
        model.updateMatrixWorld()
        model.traverseVisible(mesh=>{
          if (!mesh.isMesh || mesh.isInstancedMesh) return
          for(let i=0;i<mesh.geometry.attributes.position.count;i++) {
            mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld)
            const center=Math.max(halfWidth-rear,Math.min(front-halfWidth,point.z))
            reach=Math.max(reach,Math.hypot(point.x,point.z-center))
          }
        })
      }
    }
    assert.ok(reach<=halfWidth,`${name} extends ${reach-halfWidth} beyond its footprint`)
  }
})

test('fish, umbrella and grass only appear on the second response and settle before the next',async()=>{
  for(const [name,prop] of [['puffin','Catch'],['orangutan','Parasol'],['capybara','Grass']]) {
    const model=await loadModel(name)
    const pose=branchReaction(name,model), detail=model.getObjectByName(prop)
    for(const reduced of [false,true]) {
      for(const tap of [0,1,2,3,4]) {
        pose(1,1,tap,reduced,0)
        assert.equal(detail.visible,tap%3===1,name)
        if(detail.visible) assert.ok(detail.scale.x>.5,name)
        pose(2,2,tap,reduced,0)
        assert.ok(!detail.visible,name)
      }
    }
  }
})

test('Santa stays hidden until the cottage is tapped, faces either approach and waves without restarting below the roof',async()=>{
  const model=await loadModel('santa')
  const camera=new PerspectiveCamera()
  const santa=model.getObjectByName('Santa'), mitten=model.getObjectByName('Mitten')
  const react=santaReaction(model,camera)
  const visible=()=>santa.getObjectsByProperty('isMesh',true).some(mesh=>mesh.visible)
  react(Infinity,0,0,false,0,0)
  assert.ok(!visible())
  for(const side of [1,-1]) {
    camera.position.set(0,4,side*5)
    react(.6,0,0,false,0,0)
    assert.ok(visible())
    assert.ok(santa.getWorldDirection(new Vector3()).z*side>.98)
    const raised=mitten.rotation.z
    react(.84,0,0,false,0,0)
    assert.ok(Math.abs(mitten.rotation.z-raised)>.3)
    const top=new Box3().setFromObject(santa,true).max.y
    assert.ok(top>.95)
    react(0,0,1,false,0,0)
    assert.ok(visible())
    assert.ok(Math.abs(new Box3().setFromObject(santa,true).max.y-top)<.001)
    react(2.1,0,1,false,0,0)
    assert.ok(!visible())
  }
})

test('a visible city home can be studied but never becomes a tap target',async()=>{
  const world=new Group()
  new Group().add(world)
  const ground={mesh:new Group(),sample:()=>({elevation:0})}
  const props=populate(world,ground,await loadModel('tower'),new Mesh())
  const camera=new PerspectiveCamera(46,1,.08,150)
  const canvas={getBoundingClientRect:()=>({left:0,top:0,width:400,height:400})}
  const hit=()=>props.hit(camera,canvas,200,200)
  for (const home of homes) {
    const model=await loadModel(home.name)
    props.addHome(home,model)
    world.updateMatrixWorld()
    camera.position.copy(model.localToWorld(new Vector3(0,.5,3)))
    camera.lookAt(model.localToWorld(new Vector3(0,.5,0)))
    camera.updateMatrixWorld()
    props.contact.position.copy(model.parent.position)
    assert.deepEqual(hit(),{tap:undefined,study:home},home.city)
    assert.equal(props.studyModel(home),model)
    model.parent.visible=false
    assert.equal(hit().study,undefined,home.city)
  }
})

test('each city home has separate window glass, a dry footprint and enough clearance',async()=>{
  const {data,info}=await sharp(`public/${earth.assets.surface}`).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const {sample}=terrain(data,info.width,info.height)
  const models=new Set()
  for (const home of homes) {
    const file=earth.assets[home.name]
    assert.ok(!models.has(file),`duplicate home ${file}`)
    models.add(file)
    const scene=await loadModel(home.name)
    const bounds=new Box3().setFromObject(scene,true)
    assert.ok(Math.abs(bounds.min.y)<1e-5 && Math.abs(bounds.max.y-1)<1e-5,home.city)
    const glass=scene.getObjectByName('Windows')
    assert.ok(glass?.children.some(child=>child.isMesh),home.city)
    const rotation=frame(home.lat,home.lon,-home.rotation)
    const v=new Vector3()
    let reach=0
    scene.traverse(mesh=>{
      if (!mesh.isMesh) return
      const a=mesh.geometry.attributes.position
      for (let i=0;i<a.count;i++) {
        v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).multiplyScalar(home.scale)
        reach=Math.max(reach,Math.hypot(v.x,v.z))
        if (v.y>home.scale*.08) continue
        v.setY(earth.radius).applyQuaternion(rotation).normalize()
        assert.equal(sample(v).depth,0,`${home.city} extends over water`)
      }
    })
    assert.ok(reach+.18<=home.clearance,`${home.city} needs clearance ${reach+.18}`)
  }
})

test('coastal sites fit dry land except the seaward edge of the Colosseum', async ()=>{
  const {data,info}=await sharp(`public/${earth.assets.surface}`).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const {sample}=terrain(data,info.width,info.height)
  const coastal=[...landmarks,...animals].filter(s=>
    ['torres','borobudur','castillo','colosseum','gastown','peles','angkor','orangutan','puffin'].includes(s.name))
  for (const site of coastal) {
    const scene=await loadModel(site.name)
    scene.updateMatrixWorld()
    const rotation=frame(site.lat,site.lon,-site.rotation)
    const v=new Vector3()
    let feet=0,wet=0
    scene.traverse(mesh=>{
      if (!mesh.isMesh) return
      const a=mesh.geometry.attributes.position
      for (let i=0;i<a.count;i++) {
        v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld)
        if (v.y>.045) continue
        feet++
        v.set(v.x*(site.width??site.height),earth.radius,v.z*(site.depth??site.height)).applyQuaternion(rotation).normalize()
        if (sample(v).depth>0) wet++
      }
    })
    assert.ok(feet>0)
    if (site.name==='colosseum') assert.ok(wet>0 && wet<feet/2)
    else assert.equal(wet,0,`${site.name} foundation extends over water`)
  }
})

test('the four tower foundations stay on land at the Paris anchor', async () => {
  const {data,info} = await sharp(`public/${earth.assets.surface}`).raw().toBuffer({resolveWithObject:true})
  const {lat,lon,rotation} = earth.tower
  const up = new Vector3(0,1,0)
  const pose = new Quaternion().setFromUnitVectors(up,normal(lat,lon))
    .multiply(new Quaternion().setFromAxisAngle(up,rotation*Math.PI/180))
  const bytes = await readFile(`public/${earth.assets.tower}`)
  const {scene} = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  const size = new Box3().setFromObject(scene,true).max
  for (const x of [-size.x,size.x]) for (const z of [-size.z,size.z]) {
    const foot = new Vector3(x,earth.radius,z).applyQuaternion(pose).normalize()
    const col = Math.floor((.5+Math.atan2(foot.x,foot.z)/(2*Math.PI))*info.width)
    const row = Math.floor(Math.acos(foot.y)/Math.PI*info.height)
    assert.ok(data[(row*info.width+col)*info.channels] > 128, `foundation at ${x},${z} over water`)
  }
})
