import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import sharp from 'sharp'
import { terrain } from '../src/surface.ts'
import { frame, Journey, normal } from '../src/travel.ts'
import { animals, earth, landmarks } from '../src/world.ts'

const { data, info } = await sharp(`public/${earth.assets.surface}`).ensureAlpha().raw().toBuffer({resolveWithObject:true})
const { sample, positions } = terrain(data,info.width,info.height)

test('all groves and encounters are on the correct surface and within scale', () => {
  assert.ok(earth.woods.length>=120 && earth.woods.length<=160)
  assert.equal(earth.meadows.length,27)
  assert.equal(new Set(animals.map(a=>a.id)).size,16)
  assert.equal(new Set(animals.map(a=>a.name)).size,11)
  assert.equal(new Set(landmarks.map(a=>a.name)).size,15)
  for (const name of ['panda','elephant','kangaroo','penguin','dolphin']) {
    const pair = animals.filter(a=>a.name===name)
    assert.equal(pair.length,2)
    assert.ok(normal(pair[0].lat,pair[0].lon).angleTo(normal(pair[1].lat,pair[1].lon))*earth.radius > .8)
  }
  assert.equal(new Set(earth.woods.map(tree=>tree.family==='cherry'?'oak':tree.family)).size,8)
  for (const site of [...earth.woods,...animals,...landmarks]) {
    const {depth} = sample(normal(site.lat,site.lon))
    if (site.name === 'dolphin'||site.name==='turtle') assert.ok(depth>.76)
    else assert.equal(depth,0,`${site.name??site.family} is offshore at ${site.lat}, ${site.lon}`)
    if ('height' in site) {
      assert.ok(site.height >= .25 && site.height <= (site.family ? .5 : .45))
    }
  }
  assert.equal(sample(normal(90,0)).depth,0)
  assert.equal(sample(normal(-90,0)).depth,0)
  for (const [lat,lon] of earth.meadows) {
    assert.equal(sample(normal(lat,lon)).depth,0,`flowers underwater at ${lat}, ${lon}`)
  }
})

test('the Amazon and Nile are shallow channels that follow land elevation', () => {
  for (const [lat,lon,bankLat,bankLon] of [[-3.871856,-63.653809,-1.87,-63.65],[18.58021,31.920822,18.58,29.92]]) {
    const river = sample(normal(lat,lon))
    assert.ok(river.river>.8 && river.depth>0 && river.elevation>0)
    assert.equal(river.swim,0)
    assert.equal(sample(normal(bankLat,bankLon)).river,0)
  }
  assert.ok(sample(normal(-.15,-51.05)).river > .8)
})

for (const site of landmarks.filter(s=>s.name==='niagara'||s.name==='victoria')) {
  test(`${site.name} links a raised headwater to a wadeable channel outside the solid`,()=>{
    const rotation=frame(site.lat,site.lon,-site.rotation)
    const center=sample(normal(site.lat,site.lon))
    const upstream=sample(new Vector3(0,10,-.37).normalize().applyQuaternion(rotation))
    assert.ok(Math.abs(upstream.elevation-center.elevation-.80*site.rise)<.04 && upstream.depth>.09)
    for (let z=.24; z<1.23; z+=.035) {
      const along=Math.max(0,z-(site.name==='niagara'?.25:.22))
      const x=(site.name==='niagara'?.25:-.24)*Math.sin(along*3.7)*Math.min(1,along*2)
      const water=sample(new Vector3(x,10,z).normalize().applyQuaternion(rotation))
      assert.ok(water.depth>.06 && water.swim===0 && water.elevation<center.elevation+.07,`${site.name}: ${z}`)
    }
  })
}

test('lakes and the North Sea shelf are wadeable, open ocean supports swimming', () => {
  for (const [lat,lon] of [[47.7,-87],[-1,33],[55,4],[42,51]]) {
    const {depth,swim} = sample(normal(lat,lon))
    assert.ok(depth > 0 && depth < .46, `depth at ${lat},${lon}: ${depth}`)
    assert.equal(swim,0)
  }
  for (const [lat,lon] of [[0,-145],[0,-25],[0,85]]) {
    assert.equal(sample(normal(lat,lon)).swim,1)
  }
  assert.equal(sample(normal(earth.start.lat,earth.start.lon)).depth,0)
})

test('manual and tap travel get a 30% boost only in deep water', () => {
  for (const [lat,lon,speed] of [[0,-145,1.092],[55,4,.84],[24,13,.84]]) {
    for (const fps of [15,60,120]) {
      const pose=frame(lat,lon,90)
      const start=pose.clone()
      const trip=new Journey()
      trip.steer(0,1)
      for (let i=0;i<fps/3;i++) trip.step(pose,1/fps,sample)
      assert.ok(Math.abs(start.angleTo(pose)*earth.radius-speed/3)<1e-7)
      trip.walkTo(pose,normal(lat,lon))
      assert.ok(Math.abs(trip.step(pose,.2,sample)-speed*.2)<1e-7)
      trip.step(pose,.5,sample)
      assert.ok(!trip.moving && start.angleTo(pose)<.001)
    }
  }
})

test('the mixed-depth equatorial lap is frame-rate independent', () => {
  const times=[]
  for (const fps of [24,60,120]) {
    const pose=frame(0,0,90)
    const start=pose.clone()
    const route=new Journey()
    route.steer(0,1)
    let distance=0, seconds=0
    const lap=20*Math.PI
    while (distance<lap && seconds<75) {
      const advance=route.step(pose,1/fps,sample)
      distance+=advance
      seconds+=1/fps
      if (distance>=lap) seconds-=(distance-lap)/advance/fps
    }
    assert.ok(start.angleTo(pose)<.005 && seconds>57.5 && seconds<74.8)
    times.push(seconds)
  }
  assert.ok(Math.max(...times)-Math.min(...times)<.01)
})

test('highest actual mesh vertex is one mouse above sea level in the Himalayas', () => {
  const point = new Vector3()
  const summit = new Vector3()
  for (let i=0; i<positions.count; i++) {
    point.fromBufferAttribute(positions,i)
    if (point.lengthSq() > summit.lengthSq()) summit.copy(point)
  }
  assert.ok(Math.abs(summit.length()-earth.radius-1)<1e-5)
  summit.normalize()
  assert.ok(summit.angleTo(normal(28,87)) < .04)
  assert.ok(Math.abs(sample(summit).elevation-1)<1e-5)
  const alps = sample(normal(46.5,8)).elevation
  assert.ok(alps>.35 && alps<1)
})
