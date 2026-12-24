import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { unzlibSync } from 'fflate'
import { Journey, digApproach, frame, jump, normal } from './travel.ts'
import { earth, encounterId, encounters, homes, landmarks, type Encounter, type ModelName } from './world.ts'
import { controls, type Target } from './input.ts'
import { surface } from './surface.ts'
import { rig } from './mouse.ts'
import { populate } from './props.ts'
import { sound } from './sound.ts'
import { regionAt } from './regions.ts'
import { settings, zooms } from './settings.ts'
import { frameCamera } from './camera.ts'
import { geography } from './geography.ts'
import { daylight } from './daylight.ts'
import { appActions } from './app-actions.ts'
import { setupLanguage, t } from './language.ts'
import { closeDetail } from './close-detail.ts'
import { discoveryReaction, santaReaction } from './discoveries.ts'
import { besideFossil, fossil, hiddenReaction } from './hidden.ts'
import { placeReaction } from './places.ts'
import { studyView } from './study.ts'
import { studyBook } from './study-book.ts'

const host = document.querySelector('main')!
const cover = document.querySelector<HTMLElement>('#opening')!
const canvas = document.querySelector('canvas')!
const button = document.querySelector<HTMLButtonElement>('#globe')!
const pin = document.querySelector<HTMLElement>('#pin')!
const marker = document.querySelector<HTMLElement>('#destination')!
const mute = document.querySelector<HTMLButtonElement>('#mute')!
const { radius } = earth
const pose = new T.Quaternion()
const overview = new T.Quaternion()
let latitude = 0
let longitude = 0
const up = new T.Vector3(0, 1, 0)
const point = new T.Vector3()
const inverse = new T.Quaternion()
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(46, 1, 0.08, 150)
const world = new T.Group()
const journey = new Journey()
let magnification = 1
let exploreZoom = 1
const sun = new T.DirectionalLight(0xffedd0, 2.25)
sun.target.position.set(0,radius,0)
sun.position.set(-6, radius+9, 3)
sun.castShadow = true
sun.shadow.mapSize.set(768,768)
sun.shadow.radius = 3
sun.shadow.bias = -.0006
sun.shadow.normalBias = .006
Object.assign(sun.shadow.camera, { left:-3,right:3,top:3,bottom:-3,near:5,far:16 })
sun.shadow.camera.updateProjectionMatrix()
const sky = new T.HemisphereLight(0xfff9ed, 0x92b1c0, 1.8)
scene.add(world, sun, sun.target, sky)
let zoom = 0
let wide = false
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

function randomStart() {
  const key='tiny-earth:recent-starts'
  let recent:number[]=[]
  try {
    const saved=localStorage.getItem(key)
    if (saved) recent=saved.split(',').slice(-10).map(Number)
  } catch { /* Private browsing: all starts are available. */ }
  const available=[...earth.starts.keys()].filter(index=>!recent.includes(index))
  const index=available[Math.floor(Math.random()*available.length)]
  try { localStorage.setItem(key,[...recent.slice(-9),index].join(',')) } catch { /* History is optional. */ }
  const [lat,lon]=earth.starts[index]
  return frame(lat,lon,0)
}

function centerGlobe() {
  magnification = 1
  const p = point.copy(up).applyQuaternion(pose)
  latitude = T.MathUtils.radToDeg(Math.asin(T.MathUtils.clamp(p.y, -1, 1))) * .49
  longitude = T.MathUtils.radToDeg(Math.atan2(p.x, p.z))
  overview.copy(frame(latitude, longitude, 0))
}

function toggle() {
  if (zoom !== 0 && zoom !== 1) return
  wide = !wide
  if (wide) centerGlobe()
  button.setAttribute('aria-pressed', String(wide))
}

function rotate(dx: number, dy: number) {
  // Match the surface speed near the center of the globe, keeping north up.
  const degrees = 180 / (Math.PI * Math.min(canvas.clientWidth,canvas.clientHeight) * .44 * magnification)
  longitude = (longitude - dx * degrees) % 360
  latitude = T.MathUtils.clamp(latitude + dy * degrees,-90,90)
  overview.copy(frame(latitude,longitude,0))
}

function aim(dt: number, elevation: number) {
  zoom = T.MathUtils.clamp(zoom + (wide ? 1 : -1) * dt / (reduced.matches ? .1 : .85), 0, 1)
  const t = T.MathUtils.smootherstep(zoom, 0, 1)
  world.quaternion.copy(pose).invert()
    .slerp(inverse.copy(overview).invert(), T.MathUtils.smoothstep(t,.32,1))
  const base = radius + elevation
  frameCamera(camera,base,exploreZoom,t,magnification)
  pin.hidden = host.inert || t < .92
  if (!pin.hidden) {
    point.copy(up).applyQuaternion(pose).applyQuaternion(world.quaternion)
    pin.hidden = point.dot(camera.position) <= base
    point.multiplyScalar(base).project(camera)
    pin.style.left = `${50 + 50 * point.x}%`
    pin.style.top = `${50 - 50 * point.y}%`
  }
  return t
}

async function startGame() {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  let lowPower=false
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    renderer.setPixelRatio(Math.min(devicePixelRatio, lowPower ? 1.25 : 2.25, Math.sqrt(1900000/(w*h))))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  new ResizeObserver(resize).observe(canvas)
  const loader = new GLTFLoader()
  const close=closeDetail()
  async function packedModel(file:string) {
    const url=`${file}.zlib`
    let response=await fetch(url)
    if (response.status>=500) {
      await new Promise(resolve=>setTimeout(resolve,450))
      response=await fetch(url,{cache:'reload'})
    }
    if (!response.ok) throw new Error(`Could not load ${file}: ${response.status}`)
    return loader.parseAsync(unzlibSync(new Uint8Array(await response.arrayBuffer())).buffer,'')
  }
  async function load(name: ModelName) {
    const file=earth.assets[name]
    const {scene:model}=await (import.meta.env.PROD ? packedModel(file) : loader.loadAsync(file))
    model.traverse(child => {
      if (child instanceof T.Mesh) child.castShadow = true
    })
    return model
  }
  const check = import.meta.env.DEV ? new URLSearchParams(location.search).get('check') : null
  if (import.meta.env.DEV) {
    const name = new URLSearchParams(location.search).get('viewer')
    if (name && /^[a-z]+$/.test(name)) {
      const { inspect } = await import('./viewer.ts')
      button.hidden = true
      const model=(await loader.loadAsync(`${name}.glb`)).scene
      if (name==='mouse' || name==='stripes') {
        const { dressMouse }=await import('./fabric.ts')
        dressMouse(model,name)
      }
      inspect(renderer, scene, camera, model)
      cover.remove()
      host.inert=false
      return
    }
  }
  const [ground, mouse, tower, oak, names, castle, arena, stripes, digger] = await Promise.all([
    surface(close.strength,close.pullback),load('mouse'),load('tower'),load('oak'),geography(canvas,camera,pin),
    load('peles'),load('colosseum'),load('stripes'),load('digger'),
  ])
  const player=new T.Group()
  const audio=sound(mute)
  const animate=rig(player,{mouse,stripes,digger},world,ground,(material,pouring,spot)=>{
    point.copy(spot).multiplyScalar(radius+ground.sample(spot).elevation).applyQuaternion(world.quaternion)
    audio.react(material,Number(pouring),point.project(camera).x)
    reactionAge=0
  },(spot,material)=>material==='sand' && revealFossil(spot))
  function cancelDig() {
    journey.cancelDig()
    if (animate.gestures.current==='dig') animate.gestures.interrupt()
  }
  const options=settings(name=>{
    cancelDig()
    animate.select(name)
  })
  exploreZoom=options.exploreZoom()
  const illuminate=daylight(ground.solar.value,sun,sky)
  world.add(ground.mesh)
  scene.add(player)
  close.apply('oak',oak)
  const props = populate(world,ground,tower,oak)
  for (const site of landmarks) {
    if (site.name!=='peles' && site.name!=='colosseum') continue
    const model=site.name==='peles' ? castle : arena
    const react=site.name==='peles' ? discoveryReaction(site.name,model) : placeReaction(site.name,model)
    close.apply(site.name,model)
    props.addEncounter(site,model,react)
  }
  function approach(site: Encounter) {
    const offset = 'clearance' in site ? Math.max(1.12,site.clearance+.58) : Math.max(1.02,site.height*2.15)
    const ocean='immersion' in site
    const axis=new T.Vector3(1,0,'sideView' in site ? site.sideView : .38).normalize()
    const candidate=new T.Quaternion()
    const back=new T.Quaternion()
    // Islands can have no dry approach at the preferred distance.
    const distances='distance' in site ? [site.distance,.76,.69,.61] : [offset,1.36,1.53,1.76,.94,.84]
    const bearings = [0,30,-30,60,-60,90,-90,120,-120,150,-150,180]
    if ('approach' in site) bearings.unshift(site.approach)
    for (const distance of distances) {
      back.setFromAxisAngle(axis,distance/radius)
      for (const bearing of bearings) {
        candidate.copy(frame(site.lat,site.lon,bearing)).multiply(back)
        const landing=ground.sample(point.copy(up).applyQuaternion(candidate))
        if (ocean ? landing.swim<=.95 : landing.depth>0) continue
        const clear=encounters.every(other=>other===site ||
          point.angleTo(normal(other.lat,other.lon))*radius>.76)
        if (!clear) continue
        const safe = candidate.clone()
        jump(safe,point)
        if (candidate.angleTo(safe)>.0001) continue
        pose.copy(safe)
        return
      }
    }
    console.warn(`No clear approach for ${encounterId(site)}`)
  }
  if (import.meta.env.DEV && check!==null && check!=='random') {
    pose.copy(frame(39.67,20.65,0))
    const destination = encounters.find(s => encounterId(s) === check)
    if (destination) approach(destination)
    const home=homes.find(site=>site.name===check)
    const bearing=Number(new URLSearchParams(location.search).get('bearing'))
    if (home) {
      pose.copy(frame(home.lat,home.lon,bearing-home.rotation))
      pose.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,.55).normalize(),1.1/radius))
    }
    if (destination && bearing) {
      pose.copy(frame(destination.lat,destination.lon,bearing))
      pose.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),1.65/radius))
    }
    if (check === 'amazon') pose.copy(frame(-3.871856,-63.653809,95))
    if (check === 'nile') pose.copy(frame(18.58021,31.920822,12))
    if (check === 'bank') pose.copy(frame(-3.871856,-63.653809,5))
    if (check === 'autumn') pose.copy(frame(33.69,-89.2,0))
    if (check === 'meadows') pose.copy(frame(51.7,8,178))
    const regions:Record<string,[number,number]> = {
      arctic:[77,20],antarctica:[-75,20],sahara:[24,10],savanna:[-8,34],
      himalayas:[28,87],islands:[20,-155.5],ocean:[0,-145],japan:[43.3,142.9],
      taiga:[56,-102], southern:[-61,-135],
      alpsnz:[-46.1,169.6],canopy:[-6.8,-68.4],shore:[-32,27],
    }
    if (Object.hasOwn(regions,check)) pose.copy(frame(...regions[check],0))
  } else pose.copy(randomStart())
  const position = up.clone().applyQuaternion(pose)
  let reactionAge=Infinity
  const ray = new T.Raycaster()
  function groundHit(x:number,y:number) {
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),camera)
    return ray.intersectObject(ground.mesh)[0]
  }
  function touchTurnRate(x:number,y:number) {
    // A turn sweeps the touched patch around the mouse. Project its radius
    // into CSS pixels; a swipe in the sky uses the distance to the horizon.
    const hit=groundHit(x,y)
    const patch=hit?.point ?? ray.ray.at(Math.sqrt(camera.position.lengthSq()-radius*radius),point)
    const orbit=Math.hypot(patch.x,patch.z)
    const depth=-point.copy(patch).applyMatrix4(camera.matrixWorldInverse).z
    const pixels=orbit*canvas.clientHeight*camera.projectionMatrix.elements[5]/(2*depth)
    // Near her feet the orbit collapses. Limit the turn to a quarter per screen.
    return 1/Math.max(pixels,canvas.clientWidth*2/Math.PI,canvas.clientHeight*.3)
  }
  function choose(x: number, y: number) {
    // A tap can arrive before the next render after a drag or pinch.
    aim(0,height)
    world.updateMatrixWorld()
    const hit=groundHit(x,y)
    if (!wide) {
      if (hit) {
        cancelDig()
        journey.walkTo(pose,world.worldToLocal(hit.point))
      }
      return
    }
    // A tiny model in overview is a destination, not a place to stand.
    const destination = [...props.sites].find(([,entry]) => {
      if (!entry.anchor.visible) return false
      const intersection = ray.intersectObject(entry.model).find(item=>item.object.visible)
      return intersection && (!hit || intersection.distance <= hit.distance)
    })
    if (destination) approach(destination[0])
    else if (hit) jump(pose,world.worldToLocal(hit.point))
    else return
    journey.resetContact()
    animate.reset()
    height = ground.sample(point.copy(up).applyQuaternion(pose)).elevation
    toggle()
  }
  const canMove = () => !wide && zoom === 0
  const { move } = journey
  const origin=new T.Vector2()
  let remainingTurn=0
  function recenter() {
    // Use the travel heading, not a temporary head turn or greeting pose.
    const heading=move.lengthSq() ? Math.atan2(move.x,-move.y) : animate.heading()
    remainingTurn=Math.atan2(Math.sin(heading-Math.PI),Math.cos(heading-Math.PI))
  }
  function turnBehind(dt:number) {
    if (!remainingTurn) return
    const angle=reduced.matches || Math.abs(remainingTurn)<.001
      ? remainingTurn : T.MathUtils.damp(0,remainingTurn,12,dt)
    remainingTurn-=angle
    pose.multiply(inverse.setFromAxisAngle(up,angle)).normalize()
    // Counter-rotate the rig and held input so the world heading stays fixed.
    animate.rotateView(angle)
    move.rotateAround(origin,-angle)
  }
  function revealFossil(spot:T.Vector3) {
    if (!besideFossil(spot) || !props.sites.has(fossil)) return false
    explore(fossil,true)
    book.reveal(fossil)
    return true
  }
  function explore(site:Target,digging=false) {
    if (!digging) cancelDig()
    if (site==='gear') {
      animate.gestures.useGear()
      return
    }
    if (site==='mouse') {
      const greeting=animate.hello()
      if (greeting!==undefined) {
        audio.react(options.explorer(),greeting)
        reactionAge=0
      }
      return
    }
    if ('family' in site) {
      animate.gestures.interrupt()
      props.tapTree(site)
      audio.react('rustle',0,point.copy(site.crown).applyMatrix4(world.matrixWorld).project(camera).x)
      reactionAge=0
      return
    }
    const entry=props.sites.get(site)
    if (!entry) return // Models load progressively after the opening scene.
    entry.anchor.getWorldPosition(point)
    const variant=props.explore(site)
    if (!digging) animate.lookAt(point,site.name,variant)
    audio.react(site.name,variant,point.project(camera).x)
    reactionAge=0
  }
  let previous = 0
  const playerHit=(x:number,y:number)=>animate.hit(camera,canvas,x,y)
  const book=studyBook(canvas,camera,props,playerHit)
  const study=studyView(paused=>{
    previous=0
    audio.pause(paused)
    if (paused) book.dismiss()
  })
  const updateControls = controls(canvas,button,journey,{
    mode: () => host.inert || study.active ? 'transition' : canMove() ? 'follow' : wide && zoom===1 ? 'overview' : 'transition',
    toggle, rotate, select:choose, explore, recenter, book, cancelDig,
    hit:(x,y)=>{
      if (playerHit(x,y)) {
        const gear=!journey.moving && !ground.sample(position).depth && animate.gearHit(camera,canvas,x,y)
        return {tap:gear ? 'gear' : 'mouse'}
      }
      const hit=props.hit(camera,canvas,x,y,!journey.moving)
      if (hit.tap || hit.study || !hit.bare) return hit
      const spot=world.worldToLocal(hit.bare).normalize()
      const stop=digApproach(pose,spot,ground.sample,options.explorer())
      if (!stop) return hit
      return {bare:spot,dig:()=>{
        cancelDig()
        animate.gestures.interrupt()
        journey.walkTo(pose,stop,spot)
      }}
    },
    inspect:site=>study.open(site,props.studyModel(site)),
    stepZoom:options.stepZoom,
    zoom:factor=>{ magnification=T.MathUtils.clamp(magnification*factor,1,3.5) },
    touchTurnRate,
    look:angle=>{
      if (!angle) return
      remainingTurn=0
      pose.multiply(inverse.setFromAxisAngle(up,angle)).normalize()
      animate.faceForward()
    },
  })
  let height = ground.sample(position).elevation
  let time = 0
  let sampleTime=0, samples=0
  document.addEventListener('visibilitychange', () => { previous = 0 })
  function render(now:number) {
    if (document.hidden || study.active) return
    const dt = previous ? (now - previous) / 1000 : 0
    previous = now
    time += dt
    if (!lowPower && time>2 && dt>0 && dt<.4) {
      sampleTime+=dt
      samples++
      if (sampleTime>2) {
        if (samples/sampleTime<28) {
          lowPower=true
          sun.castShadow=false
          renderer.shadowMap.enabled=false
          resize()
        }
        samples=sampleTime=0
      }
    }
    updateControls(dt)
    const following=canMove()
    if (following) turnBehind(dt)
    else remainingTurn=0
    const distance = following ? journey.step(pose,dt,ground.sample,options.explorer()) : 0
    position.copy(up).applyQuaternion(pose)
    reactionAge+=dt
    const wind=reduced.matches?0:Math.sin(time*.73+position.x*5)*.55+.38
    const lat=T.MathUtils.radToDeg(Math.asin(T.MathUtils.clamp(position.y,-1,1)))
    const lon=T.MathUtils.radToDeg(Math.atan2(position.x,position.z))
    const here=ground.sample(position)
    const region=regionAt(lat,lon,here.depth,here.elevation)
    height = T.MathUtils.damp(height,here.elevation,6,dt)
    const lens=options.exploreZoom()
    exploreZoom=reduced.matches || Math.abs(lens-exploreZoom)<.001 ? lens : T.MathUtils.damp(exploreZoom,lens,10,dt)
    const t = aim(dt,height)
    close.update(T.MathUtils.smoothstep(camera.zoom,zooms.normal,zooms.close),t)
    const night=illuminate(options.cycle(),dt,position,t)
    animate(pose,move,distance,dt,time,wind,reduced.matches,following,region,here,following ? night : 0)
    if (following && journey.bump) explore(journey.bump)
    if (journey.digTarget && !journey.moving) {
      const spot=journey.digTarget
      journey.digTarget=undefined
      if (following && digApproach(pose,spot,ground.sample,options.explorer(),true)) animate.dig(pose,spot)
    }
    ground.borders.value=T.MathUtils.lerp(options.explore.borders() ? .38 : 0,
      options.globe.borders() ? .83 : 0,t)
    const goal=journey.destination
    marker.hidden=!goal || !canMove()
    if (goal && !marker.hidden) {
      point.copy(goal).multiplyScalar(radius+ground.sample(goal).elevation+.012)
        .applyQuaternion(world.quaternion).project(camera)
      marker.style.left=`${50+50*point.x}%`
      marker.style.top=`${50-50*point.y}%`
    }
    player.visible = t < .32
    props.contact.visible = player.visible && here.depth < .08
    props.contact.position.y = radius + here.elevation + .009
    const eye = point.copy(camera.position).applyQuaternion(inverse.copy(world.quaternion).invert())
    props.update(dt,time,camera,eye,t,position,wind,reduced.matches,options.explorer(),lowPower)
    detail(position,time,t>.35,reduced.matches,distance,options.explorer()==='digger',lowPower)
    const mist=region==='himalayas' ? T.MathUtils.smoothstep(here.elevation,.19,.5)*(reactionAge<2.2 ? .2 : 1) : 0
    ground.mountainMist.value=following ? T.MathUtils.damp(ground.mountainMist.value,mist,4,dt) : 0
    if (ground.mountainMist.value<.001) ground.mountainMist.value=0
    ground.time.value = reduced.matches ? 0 : time
    ground.cull(eye,t>.5,lowPower)
    renderer.render(scene, camera)
    book.update(!host.inert && canMove())
    names(world.quaternion,t,magnification,!host.inert && options.globe.names(),options.explore.names(),lat,lon)
    const state={...here,muddy:animate.contactEffects.onBank,lat,lon,dt,time,distance,night,wide:wide||zoom>0,wind,lowPower,explorer:options.explorer(),
      active:reactionAge<2.2,gesturing:!!animate.gestures.current,reduced:reduced.matches,moving:distance>0}
    audio.update(state)
    const moment=weather(state)
    if (import.meta.env.DEV && check !== null) {
      const bounds = new T.Box3()
      player.traverseVisible(mesh=>{
        if (mesh instanceof T.Mesh && !(mesh instanceof T.InstancedMesh)) bounds.expandByObject(mesh,true)
      })
      const top = point.set(0,bounds.max.y,0).project(camera).y
      const bottom = point.set(0,bounds.min.y,0).project(camera).y
      const targets = []
      for (const [site,{anchor,height,elapsed,variant}] of props.sites) {
        point.set(0,.5,0).applyMatrix4(anchor.matrixWorld).project(camera)
        targets.push({name:encounterId(site), x:(1+point.x)*canvas.clientWidth/2, y:(1-point.y)*canvas.clientHeight/2,
          height, variant, active:elapsed<2})
      }
      canvas.dataset.frame = JSON.stringify({
        pose: pose.toArray(), world: world.quaternion.toArray(),
        facing: player.getWorldDirection(point).toArray(), mouse:options.explorer(), gesture:animate.gestures.current ?? null,
        zoom, magnification, lens:camera.zoom, moving:journey.moving, height: (top-bottom)/2, depth: here.depth, swim: here.swim, river: here.river,
        elevation:here.elevation, targets,region,night,moment,lowPower,
        dig:animate.gestures.current==='dig' ? {...animate.digState(),age:animate.gestures.age} : null,
      })
    }
  }

  const foliage=Promise.all((['conifer','palm','canopy','flowers','birch','acacia','baobab','eucalyptus','cherry','fern'] as const).map(async family => {
    const tree=await load(family)
    close.apply(family,tree)
    props.addScenery(family,tree)
  }))
  const [{animalReaction},{wildlifeReaction},{landmarkReaction},{addUnderstory},bed,
    {forestReaction},{oceanReaction},{kiwiReaction},
    {northernReaction},{plainsSeaReaction},{atmosphere},{branchReaction},{heritageReaction}] = await Promise.all([
    import('./animals.ts'),import('./wildlife.ts'),import('./landmarks.ts'),import('./understory.ts'),load('understory'),
    import('./forest-animals.ts'),import('./ocean-animals.ts'),import('./kiwi.ts'),
    import('./northern-animals.ts'),import('./giraffe-otter.ts'),import('./atmosphere.ts'),
    import('./branch-friends.ts'),import('./heritage.ts'),
    foliage,ground.loadMaterials(),
  ])
  const weather=atmosphere(host,{world,camera,ground,sites:props.sites})
  const detail=addUnderstory(world,ground,bed)
  // Prioritize the first view, including silhouettes that rise above the horizon.
  resize()
  aim(0,height)
  const frustum=new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const horizon=Math.acos(radius/camera.position.length())
  const opening=new Set<ModelName>()
  const distant=new Set<ModelName>()
  for (const site of [...encounters,...homes]) {
    if (!('city' in site) && props.sites.has(site)) continue
    const center=normal(site.lat,site.lon)
    const base=radius+ground.sample(center).elevation
    center.multiplyScalar(base).applyQuaternion(world.quaternion)
    const size='height' in site ? site.height : 'city' in site ? site.scale : site.rise
    const limit=horizon+Math.acos(radius/(base+size))+.04
    if (center.angleTo(camera.position)<=limit && frustum.intersectsSphere(new T.Sphere(center,size*2))) opening.add(site.name)
    else distant.add(site.name)
  }
  for (const name of opening) distant.delete(name)
  async function populateNext(queue:ModelName[]) {
    for (let name=queue.shift();name;name=queue.shift()) {
      const source=await load(name)
      const home=homes.find(site=>site.name===name)
      if (home) {
        close.apply(name,source)
        props.addHome(home,source)
        continue
      }
      for (const site of encounters.filter(site=>site.name===name)) {
        if ('height' in site) {
          const model = source.clone()
          const species=site.name
          const react=species==='kiwi' ? kiwiReaction(model)
            : species==='puffin'||species==='orangutan'||species==='capybara' ? branchReaction(species,model)
            : species==='muskox'||species==='camel' ? northernReaction(species,model)
            : species==='giraffe'||species==='otter' ? plainsSeaReaction(species,model)
            : species==='bear'||species==='lemur'||species==='beaver' ? forestReaction(species,model)
            : species==='manta'||species==='whale' ? oceanReaction(species,model)
            : species==='elephant'||species==='panda'||species==='penguin'||species==='dolphin'||species==='kangaroo'
            ? animalReaction(species,model,animate.sprayTarget) : wildlifeReaction(species,model)
          close.apply(species,model)
          props.addEncounter(site,model,react)
        } else if (site.name!=='tower') {
          const id=site.name
          const react=id==='fossil'||id==='oyster' ? hiddenReaction(id,source)
            : id==='santa' ? santaReaction(source,camera)
            : id==='djenne'||id==='monument'||id==='angkor' ? heritageReaction(id,source)
            : id==='giza'||id==='wall'||id==='sydney'||id==='machu'||id==='niagara'
            ? landmarkReaction(id,source)
            : id==='castillo'||id==='registan'||id==='borobudur'||id==='torres'||id==='gastown'||id==='peles'
            ? discoveryReaction(id,source) : placeReaction(id,source)
          close.apply(id,source)
          props.addEncounter(site,source,react)
        }
      }
    }
  }
  async function populateAll(names:Set<ModelName>,workers:number) {
    const queue=[...names]
    await Promise.all(Array.from({length:workers},()=>populateNext(queue)))
  }
  await populateAll(opening,3)
  // Warm the Explore shaders behind the still globe, before the first camera move.
  render(0)
  if (!reduced.matches) {
    centerGlobe()
    zoom=1
    render(0)
  }
  cover.remove()
  while (zoom>0) {
    const now=await new Promise<number>(resolve=>requestAnimationFrame(resolve))
    render(now)
  }
  host.inert=false
  renderer.setAnimationLoop(render)
  // Once playable, fill the browser's six request slots so the larger
  // distant collection can finish before offline installation.
  await populateAll(distant,6)
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(error=>console.warn('Offline installation unavailable',error))
  }
}
// The browser can offer installation while the first scene is still loading.
setupLanguage()
appActions()
startGame().catch(error => {
  console.error(error)
  cover.remove()
  host.inert=false
  const output = document.querySelector('output')!
  output.hidden = false
  output.value = t(canvas.getContext('webgl2') ? 'loadError' : 'webgl')
})
