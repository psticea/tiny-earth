import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Vector3 } from 'three'
import sharp from 'sharp'
import { terrain } from '../src/surface.ts'
import { frame, Journey, jump, normal } from '../src/travel.ts'
import { animals, homes, earth, encounters, encounterId, footprints, hiddenDiscoveries, landmarks } from '../src/world.ts'
import { placeAt } from '../src/geography.ts'
import { nightAt, sunlight } from '../src/daylight.ts'
import { momentSite } from '../src/landscape-gestures.ts'

const { data, info } = await sharp(`public/${earth.assets.surface}`).ensureAlpha().raw().toBuffer({resolveWithObject:true})
const { sample, positions } = terrain(data,info.width,info.height)

test('scoops read painted terrain at the target, including both banks, ice and the snow line',()=>{
  for (const [material,points] of Object.entries({
    soil:[[-1.87,-63.65],[51.7,8],[18.58021,31.170822],[18.58021,32.670822]],
    water:[[-3.871856,-63.653809],[18.58021,31.920822],[0,-145]],
    sand:[[24,10],[43,104],[20,-155.5]],
    gravel:[[28,82.75]],
    snow:[[90,0],[-90,0],[28,87],[-43.6,170.2]],
  })) for (const [lat,lon] of points) assert.equal(sample(normal(lat,lon)).material,material,`${lat},${lon}`)
})

test('explorer moments need level snow, reachable beach sand or a nearby autumn tree',()=>{
  const site=(lat,lon)=>momentSite({sample},frame(lat,lon,0),new Vector3())
  assert.equal(site(85,30),'angel')
  assert.equal(site(27,87),undefined) // Steep Himalayan ridge.
  assert.equal(site(37.5,-74.5),'shell')
  assert.equal(site(-13.75,141.5),undefined) // A palm would hide the crab.
  assert.equal(site(-32,27),undefined) // Ocean view, no sand within reach.
  assert.equal(site(20,-155.5),undefined) // No room on the islet.
  assert.equal(site(47.1,-73),'leaf')
  assert.equal(site(34,-86),'leaf')
  assert.equal(site(46,-73),undefined)
})

test('offline place names follow land, oceans and the longitude seam', async ()=>{
  const places=JSON.parse(await readFile('public/places.json','utf8'))
  const countries=new Set(places.labels.map(([name])=>name))
  for (const name of ['Romania','Ghana','Uganda','United Kingdom','South Sudan','New Zealand',
      'Laos','Croatia','Togo','Sri Lanka']) {
    assert.ok(countries.has(name),`Missing ${name}`)
  }
  for (const name of ['Costa Rica','Bosnia and Herzegovina','Slovakia','Dominican Republic','Estonia']) {
    assert.ok(!countries.has(name),`${name} is below 55,000 km²`)
  }
  assert.equal(placeAt(places,43.86,18.41),'Bosnia and Herzegovina')
  for (const [name,lat,lon] of places.labels) assert.equal(placeAt(places,lat,lon),name)
  for (const [lat,lon,name] of [[48.86,2.29,'France'],[35,105,'China'],[-15,-54,'Brazil'],
      [-25,125,'Australia'],[39,-98,'United States'],[25,3,'Algeria'],[-90,0,'Antarctica'],
      [90,0,'Arctic Ocean'],[0,-31,'Atlantic Ocean'],[-20,75,'Indian Ocean'],
      [0,180,'Pacific Ocean'],[0,-180,'Pacific Ocean'],[-62,24,'Southern Ocean']]) {
    assert.equal(placeAt(places,lat,lon),name)
  }
})

test('opposite hemispheres exchange daylight and all latitudes get a night', ()=>{
  const sun = new Vector3()
  assert.equal(nightAt(sun,normal(0,180)),0)
  for (const lat of [-90,-60,0,60,90]) {
    for (let lon=-180;lon<180;lon+=30) {
      const spot=normal(lat,lon)
      const phases=Array.from({length:48},(_,i)=>nightAt(sunlight(sun,i/48),spot))
      assert.equal(Math.min(...phases),0)
      assert.equal(Math.max(...phases),1)
      assert.equal(nightAt(sunlight(sun,1),spot).toFixed(5),phases[0].toFixed(5))
    }
  }
})

test('homes sit on dry ground in their own countries and globe jumps land beside them',async ()=>{
  const places=JSON.parse(await readFile('public/places.json','utf8'))
  const countries={mexico:'Mexico',buenosaires:'Argentina',lagos:'Nigeria',kinshasa:'DR Congo',
    moscow:'Russia',tehran:'Iran',dhaka:'Bangladesh',shanghai:'China'}
  assert.deepEqual(homes.map(site=>site.name).sort(),Object.keys(countries).sort())
  for (const site of homes) {
    assert.equal(placeAt(places,site.lat,site.lon),countries[site.name])
    const center=normal(site.lat,site.lon)
    assert.equal(sample(center).depth,0,site.city)
    const pose=frame(site.lat-3,site.lon,0)
    jump(pose,center)
    const landing=new Vector3(0,1,0).applyQuaternion(pose)
    assert.ok(Math.abs(landing.angleTo(center)*earth.radius-site.clearance)<1e-6,site.city)
    for (const other of homes) {
      if (other===site) continue
      assert.ok(center.angleTo(normal(other.lat,other.lon))*earth.radius>2,site.city)
    }
  }
})

test('all groves and encounters are on the correct surface and within scale', () => {
  assert.ok(earth.woods.length>=120 && earth.woods.length<=160)
  assert.equal(earth.meadows.length,27)
  assert.equal(new Set(animals.map(a=>a.id)).size,29)
  assert.equal(new Set(animals.map(a=>a.name)).size,24)
  assert.equal(new Set(landmarks.map(a=>a.name)).size,25)
  assert.equal(new Set(encounters.map(encounterId)).size,56)
  for (const name of ['panda','elephant','kangaroo','penguin','dolphin']) {
    const pair = animals.filter(a=>a.name===name)
    assert.equal(pair.length,2)
    assert.ok(normal(pair[0].lat,pair[0].lon).angleTo(normal(pair[1].lat,pair[1].lon))*earth.radius > .8)
  }
  assert.equal(new Set(earth.woods.map(tree=>tree.family==='cherry'?'oak':tree.family)).size,9)
  for (const site of [...earth.woods,...animals,...landmarks]) {
    const {depth} = sample(normal(site.lat,site.lon))
    if ('immersion' in site) assert.ok(depth>.76)
    else assert.equal(depth,0,`${site.name??site.family} is offshore at ${site.lat}, ${site.lon}`)
    if (site.family) assert.ok(site.height >= .25 && site.height <= .5)
  }
  assert.equal(sample(normal(90,0)).depth,0)
  assert.equal(sample(normal(-90,0)).depth,0)
  for (const [lat,lon] of earth.meadows) {
    assert.equal(sample(normal(lat,lon)).depth,0,`flowers underwater at ${lat}, ${lon}`)
  }
})

test('the Gobi dune and Bahrain oyster have clear, dry and shallow sites respectively',async()=>{
  const places=JSON.parse(await readFile('public/places.json','utf8'))
  for (const site of hiddenDiscoveries) {
    const center=normal(site.lat,site.lon)
    const {depth,swim}=sample(center)
    assert.equal(swim,0)
    if (site.name==='oyster') {
      assert.equal(placeAt(places,site.lat,site.lon),'Persian Gulf')
      assert.ok(depth>0 && depth<.46)
    } else {
      assert.equal(placeAt(places,site.lat,site.lon),'Mongolia')
      assert.equal(depth,0)
    }
    for (let bearing=0;bearing<360;bearing+=5) {
      const pose=frame(site.lat,site.lon,bearing)
      const edge=new Vector3(0,1,0).applyAxisAngle(new Vector3(1,0,0),(site.clearance+.01)/earth.radius).applyQuaternion(pose)
      jump(pose,edge)
      assert.ok(new Vector3(0,1,0).applyQuaternion(pose).distanceTo(edge)<1e-7,`${site.name} obstructed at ${bearing}`)
    }
  }
})

test('Rome does not bridge the Italian seas or erase the heel, toe and islands',()=>{
  for (const [lat,lon] of [[41.89,12.49],[40.1,18.14],[38.4,16],[37.6,14.1],[39.2,9.1]]) {
    assert.equal(sample(normal(lat,lon)).depth,0,`missing Italian land at ${lat},${lon}`)
  }
  for (const [lat,lon] of [[41,11],[43,15],[40,13],[44,13],[41.25,9.8]]) {
    assert.ok(sample(normal(lat,lon)).depth>.05,`filled coast at ${lat},${lon}`)
  }
})

test('New Zealand has a walkable alpine ridge across Cook Strait from the kiwi',()=>{
  const kiwi=animals.find(site=>site.name==='kiwi')
  assert.ok(kiwi.lat>-41 && kiwi.lon>174 && !sample(normal(kiwi.lat,kiwi.lon)).depth)
  assert.ok(sample(normal(-41.22,174.5)).depth>0)
  assert.ok(sample(normal(-43.6,170.2)).elevation>.4)
  assert.ok(earth.woods.some(tree=>tree.family==='fern' && tree.lat<-41 && tree.lon>166))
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

test('only the dry banks take mud, not water, desert sand, ice or inland grass',()=>{
  for (const [lat,lon] of [[-3.187,-63.594],[18.436,32.63]]) {
    const bank=sample(normal(lat,lon))
    assert.ok(bank.muddy && !bank.depth)
  }
  for (const [lat,lon] of [[-3.87,-63.65],[0,-145],[24,10],[77,20],[51,8]]) {
    assert.equal(sample(normal(lat,lon)).muddy,false)
  }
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
})

test('all 100 starts are spread out and leave north-facing Digger on clear dry ground',async ()=>{
  const places=JSON.parse(await readFile('public/places.json','utf8'))
  const regions=new Set()
  const starts=[]
  assert.equal(earth.starts.length,100)
  for (const [lat,lon] of earth.starts) {
    const pose=frame(lat,lon,0)
    const center=new Vector3(0,1,0).applyQuaternion(pose)
    const region=placeAt(places,lat,lon)
    const location=`${region} (${lat}, ${lon})`
    assert.equal(placeAt(places,Math.asin(center.y)*180/Math.PI,Math.atan2(center.x,center.z)*180/Math.PI),region,location)
    assert.ok(places.ro[region] && !region.includes('Ocean'),location)
    regions.add(region)
    assert.ok(starts.every(other=>center.angleTo(other)*earth.radius>1.3),location)
    starts.push(center)
    for (const site of [...earth.woods,...homes,...encounters]) {
      const profile=footprints[site.name]
      const clearance=site.family ? .55 : site.clearance!==undefined ? site.clearance+.25
        : .45+site.height*Math.max(profile.front,profile.rear)
      assert.ok(center.angleTo(normal(site.lat,site.lon))*earth.radius>clearance,`${location}: ${site.name??site.family}`)
    }
    // Include both wheel tracks and the full reach of the lowered scoop.
    const {elevation}=sample(center)
    const point=new Vector3()
    for (let x=-22;x<=22;x++) for (let z=-47;z<=22;z++) {
      const ground=sample(point.set(x/100,earth.radius,z/100).normalize().applyQuaternion(pose))
      assert.equal(ground.depth,0,location)
      assert.ok(Math.abs(ground.elevation-elevation)<.1,location)
    }
  }
  assert.ok(regions.size>=45)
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
