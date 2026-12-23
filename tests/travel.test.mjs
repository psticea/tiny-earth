import assert from 'node:assert/strict'
import test from 'node:test'
import { Quaternion, Vector3 } from 'three'
import { digApproach, frame, Journey, jump, normal, travel } from '../src/travel.ts'
import { animals, earth, encounters, encounterId, footprints, hiddenDiscoveries, homes, landmarks } from '../src/world.ts'
import { besideFossil, fossil } from '../src/hidden.ts'

for (const fps of [24, 60, 120]) {
  test(`equator, date line and both poles at ${fps} fps`, () => {
    for (const heading of [0, 90]) {
      // Cross both poles along a meridian clear of solid encounters.
      const longitude = heading ? 90 : -15
      const pose = frame(0, longitude, heading)
      const start = pose.clone()
      const quarter = Math.PI * 20 / 4 / 0.84
      let seconds = 0
      for (let i = 1; i <= 4; i++) {
        while (seconds < i * quarter) {
          const before = pose.clone()
          const dt = Math.min(1 / fps, i * quarter - seconds)
          travel(pose, 0, 1, dt)
          assert.ok(before.angleTo(pose) <= 0.084 * dt + 1e-7)
          seconds += dt
        }
        const expected = heading ? normal(0, longitude + i * 90) : normal(i * 90, longitude)
        assert.ok(new Vector3(0, 1, 0).applyQuaternion(pose).distanceTo(expected) < 1e-9)
      }
      assert.ok(start.angleTo(pose) < 1e-7)
      assert.ok(Math.abs(seconds - 74.8) < 0.01)
    }
  })
}

test('a diagonal drag is capped, reversible and stops on release', () => {
  const pose = frame(51, -30, 165)
  const start = pose.clone()
  assert.equal(travel(pose, 1, 1, 1), 0.84)
  assert.equal(travel(pose, 0, 0, 50), 0)
  assert.ok(Math.abs(start.angleTo(pose) - 0.084) < 1e-9)
  travel(pose, -1, -1, 1)
  assert.ok(start.angleTo(pose) < 1e-7)
})

const tower = normal(earth.tower.lat,earth.tower.lon)
const location = pose => new Vector3(0,1,0).applyQuaternion(pose)
const clearance = pose => location(pose).angleTo(tower) * earth.radius

test('Digger only approaches nearby dry ground with a clear path and yields to steering',()=>{
  const pose=frame(24,10,0)
  const spot=normal(30,10)
  const land=()=>({depth:0,swim:0})
  const stop=digApproach(pose,spot,land)
  assert.ok(Math.abs(stop.angleTo(spot)*earth.radius-.49)<.001)
  assert.equal(digApproach(pose,normal(33,10),land),undefined)
  assert.equal(digApproach(pose,spot,n=>({depth:n.y>.44 && n.y<.46 ? .1 : 0})),undefined)
  assert.equal(digApproach(frame(earth.tower.lat-5,earth.tower.lon,0),tower,land),undefined)
  const path=new Journey()
  path.walkTo(pose,stop,spot)
  path.step(pose,.1,land,'digger')
  assert.equal(path.digTarget,spot)
  path.steer(1,0)
  assert.equal(path.digTarget,undefined)
})

test('a water scoop never takes a step from the bank, in shallows or afloat',()=>{
  const pose=frame(0,-145,0)
  for (const explorer of ['mouse','stripes','digger']) for (const depth of [0,.15,1]) {
    const water=n=>({depth:n.y>.02 ? .15 : depth,swim:0})
    const spot=normal(2.4,-145)
    const stop=digApproach(pose,spot,water,explorer)
    assert.ok(stop.distanceTo(location(pose))<1e-9)
    assert.equal(digApproach(pose,normal(4,-145),water,explorer),undefined)
    const journey=new Journey()
    journey.walkTo(pose,stop,spot)
    assert.equal(journey.destination,undefined)
    assert.equal(journey.step(pose,1,water,explorer),0)
    assert.equal(journey.bump,undefined)
  }
})

test('a dig cannot finish out of reach and canceling one never clears an ordinary route',()=>{
  const pose=frame(24,10,0), spot=normal(30,10)
  const land=()=>({depth:0,swim:0})
  const journey=new Journey()
  for (const explorer of ['mouse','stripes','digger']) {
    const stop=digApproach(pose,spot,land,explorer)
    assert.equal(digApproach(pose,spot,land,explorer,true),undefined)
    journey.walkTo(pose,stop,spot)
    journey.cancelDig()
    assert.equal(journey.moving,false)
    journey.walkTo(pose,spot)
    journey.cancelDig()
    assert.equal(journey.moving,true)
  }
})

test('reach includes vertical drop and an approach cannot place the bucket over a cliff',()=>{
  const pose=frame(24,10,0), spot=normal(30,10)
  const slope=n=>({depth:0,elevation:n.angleTo(spot)*earth.radius*.65})
  const stop=digApproach(pose,spot,slope)
  assert.ok(stop && slope(stop).elevation<=.27)
  jump(pose,stop)
  assert.ok(digApproach(pose,spot,slope,'digger',true))
  const cliff=n=>({depth:0,elevation:n.angleTo(spot)>.012 ? .6 : 0})
  assert.equal(digApproach(pose,spot,cliff),undefined)
})

test('Digger travels 15% faster at any depth and can finish a mouse route without overshooting',()=>{
  for (const swim of [0,.5,1]) {
    const sample=()=>({swim})
    const expected=.84*(1+.3*swim)
    const path=new Journey()
    const pose=frame(0,-145,0)
    path.steer(1,1)
    assert.ok(Math.abs(path.step(pose,1,sample,'digger')-1.15*expected)<1e-8)
    const goal=normal(8,-145)
    path.walkTo(pose,goal)
    assert.ok(Math.abs(path.step(pose,.1,sample,'stripes')-.1*expected)<1e-8)
    assert.ok(Math.abs(path.step(pose,.1,sample,'digger')-.115*expected)<1e-8)
    path.step(pose,3,sample,'digger')
    assert.ok(!path.moving && location(pose).distanceTo(goal)<.0005)
  }
})

test('tap travel detours around Paris, stops on arrival, and supports replacing or cancelling a route', () => {
  const path = new Journey()
  const land = () => ({swim:0})
  const pose = frame(earth.tower.lat-5,earth.tower.lon,0)
  const goal = normal(earth.tower.lat+5,earth.tower.lon)
  path.walkTo(pose,goal)
  for (let i=0;i<150 && path.moving;i++) {
    assert.ok(path.step(pose,.05,land)<=.042001)
    assert.ok(clearance(pose)>=earth.tower.clearance-1e-7)
  }
  assert.ok(!path.moving && location(pose).distanceTo(goal)<.001)
  path.walkTo(pose,tower)
  path.walkTo(pose,normal(earth.tower.lat+7,earth.tower.lon))
  path.step(pose,.1,land)
  assert.ok(clearance(pose)>.9)
  path.steer(0,0)
  assert.equal(path.step(pose,1,land),0)
})

test('a long frame cannot carry her through the tower and she can back away', () => {
  const pose = frame(earth.tower.lat-7,earth.tower.lon,0)
  const initial = clearance(pose)
  const moved = travel(pose,0,1,3)
  assert.ok(Math.abs(clearance(pose)-earth.tower.clearance) < 1e-7)
  assert.ok(Math.abs(moved - (initial-earth.tower.clearance)) < 1e-7)
  assert.equal(travel(pose,0,1,1),0)
  travel(pose,0,-1,.25)
  assert.ok(clearance(pose) > earth.tower.clearance+.2)
})

test('glancing drags slide along the footprint without entering it', () => {
  const pose = frame(earth.tower.lat-5,earth.tower.lon,0)
  const start = pose.clone()
  for (let i=0; i<60; i++) {
    travel(pose,.48,1,1/60)
    assert.ok(clearance(pose) >= earth.tower.clearance-1e-8)
  }
  assert.ok(location(pose).applyQuaternion(start.invert()).x * earth.radius > .42)
})

test('digging only reveals the fossil in the strip of bare sand beside it',()=>{
  for (const [distance,beside] of [[0,false],[.47,false],[.56,true],[.7,true],[.85,false]]) {
    const point=normal(fossil.lat+distance/earth.radius*180/Math.PI,fossil.lon)
    assert.equal(besideFossil(point),beside)
  }
})

test('after landing at the fossil each explorer can scoop alongside it, not through it',()=>{
  const pose=frame(fossil.lat-4,fossil.lon,0)
  jump(pose,normal(fossil.lat,fossil.lon))
  const beside=new Vector3(-.38,earth.radius,0).normalize().applyQuaternion(pose)
  const wallSide=new Vector3(.38,earth.radius,0).normalize().applyQuaternion(pose)
  const across=normal(fossil.lat+.62/earth.radius*180/Math.PI,fossil.lon)
  const sand=()=>({depth:0,elevation:.11})
  assert.ok(besideFossil(beside) && besideFossil(across))
  for (const explorer of ['mouse','stripes','digger']) {
    assert.ok(digApproach(pose,beside,sand,explorer,true),explorer)
    assert.equal(digApproach(pose,wallSide,sand,explorer),undefined)
    assert.equal(digApproach(pose,across,sand,explorer),undefined)
  }
})

test('globe jumps reach the requested surface normal except inside a landmark or discovery', () => {
  const pose = new Quaternion()
  for (const destination of [normal(-20,179.9),normal(90,0),normal(32,-55)]) {
    jump(pose,destination)
    assert.ok(location(pose).distanceTo(destination) < 1e-8)
  }
  for (const site of [...landmarks,...hiddenDiscoveries]) {
    const anchor = normal(site.lat,site.lon)
    jump(pose,anchor)
    assert.ok(Math.abs(location(pose).angleTo(anchor)*earth.radius-site.clearance) < 1e-8)
  }
})

test('walking, swimming and jumping cannot put the mouse inside an animal', () => {
  for (const site of animals) {
    const center = normal(site.lat,site.lon)
    const pose = frame(site.lat,site.lon,-site.rotation)
    const before = new Vector3(1,0,0).applyQuaternion(pose)
    const margin=.2+footprints[site.name].halfWidth*site.height
    pose.multiply(new Quaternion().setFromAxisAngle(new Vector3(0,0,1),(margin+.1)/earth.radius))
    const open = pose.clone()
    jump(open,location(pose))
    assert.ok(open.angleTo(pose)<1e-7,`approach to ${site.id} is obstructed`)
    travel(pose,1,0,1.5)
    assert.ok(location(pose).dot(before)<0,`crossed ${site.id}`)
    const stop = location(pose).angleTo(center)*earth.radius
    assert.ok(Math.abs(stop-margin)<1e-6,`stopped ${stop} from ${site.id}`)
    travel(pose,-1,0,.15)
    assert.ok(location(pose).angleTo(center)*earth.radius > stop+.1,`stuck beside ${site.id}`)
    jump(pose,center)
    assert.ok(location(pose).angleTo(center)*earth.radius>.28,`landed inside ${site.id}`)
  }
})

function openApproach(site) {
  const radius=site.clearance ?? .2+footprints[site.name].halfWidth*site.height
  for (const sign of [1,-1]) {
    const pose=frame(site.lat,site.lon,-site.rotation)
    pose.multiply(new Quaternion().setFromAxisAngle(new Vector3(0,0,1),sign*(radius+.12)/earth.radius))
    const safe=pose.clone()
    jump(safe,location(pose))
    if (safe.angleTo(pose)<1e-7) return {sign,pose,radius}
  }
  assert.fail(`no safe approach to ${encounterId(site)}`)
}

test('contact triggers each encounter once until the explorer moves away',()=>{
  for (const site of encounters) {
    const journey=new Journey()
    const {sign,pose}=openApproach(site)
    const step=dt=>journey.step(pose,dt,()=>({swim:Number('immersion' in site)}))
    journey.steer(sign,0)
    step(.05)
    assert.equal(journey.bump,undefined)
    step(.2)
    assert.equal(journey.bump,site,encounterId(site))
    step(3)
    assert.equal(journey.bump,undefined)
    journey.steer(0,0)
    step(.2)
    journey.steer(sign,0)
    step(.1)
    assert.equal(journey.bump,undefined)
    journey.steer(-sign,0)
    step(.1)
    journey.steer(sign,0)
    step(.25)
    assert.equal(journey.bump,site)
  }
})

test('city homes stay quiet; jumps and planning do not trigger a landmark until actual travel',()=>{
  const journey=new Journey()
  const land=()=>({swim:0})
  for (const home of homes) {
    const pose=frame(home.lat-4,home.lon,0)
    journey.steer(0,1)
    journey.step(pose,1,land)
    assert.equal(journey.bump,undefined)
    assert.ok(Math.abs(location(pose).angleTo(normal(home.lat,home.lon))*earth.radius-home.clearance)<1e-6)
  }
  const point=normal(earth.tower.lat,earth.tower.lon)
  const start=frame(earth.tower.lat-6,earth.tower.lon,0)
  journey.walkTo(start,point)
  assert.equal(journey.bump,undefined)
  journey.step(start,1,land)
  assert.equal(journey.bump,earth.tower)
  journey.resetContact()
  jump(start,normal(landmarks[1].lat,landmarks[1].lon))
  journey.step(start,.2,land)
  assert.equal(journey.bump,undefined)
})

test('each encounter has an open approach and lets the mouse slide around its edge', () => {
  for (const site of encounters) {
    const {sign,pose,radius}=openApproach(site)
    const center=normal(site.lat,site.lon)
    const before=pose.clone()
    let closest=Infinity
    for(let i=0;i<40;i++){
      travel(pose,sign,.35,.02)
      closest=Math.min(closest,location(pose).angleTo(center)*earth.radius)
    }
    assert.ok(closest>=radius-1e-6 && closest<radius+.04,encounterId(site))
    assert.ok(location(pose).applyQuaternion(before.invert()).z<-.01,encounterId(site))
  }
})
