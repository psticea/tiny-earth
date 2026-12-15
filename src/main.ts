import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { unzlibSync } from 'fflate'
import { Journey, frame, jump, normal } from './travel.ts'
import { animals, earth, encounterId, encounters, homes, landmarks, type Encounter, type ModelName } from './world.ts'
import { controls } from './input.ts'
import { surface } from './surface.ts'
import { rig } from './mouse.ts'
import { populate } from './props.ts'
import { sound } from './sound.ts'
import { regionAt } from './regions.ts'
import { settings, zooms } from './settings.ts'
import { geography } from './geography.ts'
import { daylight } from './daylight.ts'
import { appActions } from './app-actions.ts'
import { setupLanguage, t } from './language.ts'
import { closeDetail } from './close-detail.ts'
import { discoveryReaction, santaReaction } from './discoveries.ts'
import { placeReaction } from './places.ts'

const canvas = document.querySelector('canvas')!
const button = document.querySelector<HTMLButtonElement>('#globe')!
const pin = document.querySelector<HTMLElement>('#pin')!
const marker = document.querySelector<HTMLElement>('#destination')!
const mute = document.querySelector<HTMLButtonElement>('#mute')!
const { radius, start } = earth
const pose = frame(start.lat, start.lon, start.heading)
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

function toggle() {
  if (zoom !== 0 && zoom !== 1) return
  wide = !wide
  if (wide) {
    magnification = 1
    const p = point.copy(up).applyQuaternion(pose)
    latitude = T.MathUtils.radToDeg(Math.asin(T.MathUtils.clamp(p.y, -1, 1))) * .49
    longitude = T.MathUtils.radToDeg(Math.atan2(p.x, p.z))
    overview.copy(frame(latitude, longitude, 0))
  }
  button.setAttribute('aria-pressed', String(wide))
}

function rotate(dx: number, dy: number) {
  // Match the surface speed near the center of the globe, keeping north up.
  const degrees = 180 / (Math.PI * Math.min(canvas.clientWidth,canvas.clientHeight) * .44 * magnification)
  longitude = (longitude - dx * degrees) % 360
  latitude = T.MathUtils.clamp(latitude + dy * degrees,-90,90)
  overview.copy(frame(latitude,longitude,0))
}

function project(lens:number) {
  camera.zoom=lens
  // Frame the mouse to the left on narrow screens so the destination still fits.
  const detail=T.MathUtils.smoothstep(lens,zooms.close,zooms.detail)
  const shift=detail*T.MathUtils.clamp(.3-camera.aspect*.35,0,.16)
  if (shift) camera.setViewOffset(camera.aspect,1,shift*camera.aspect,0,camera.aspect,1)
  else camera.clearViewOffset()
}

function aim(dt: number, elevation: number) {
  zoom = T.MathUtils.clamp(zoom + (wide ? 1 : -1) * dt / (reduced.matches ? .1 : .85), 0, 1)
  const t = T.MathUtils.smootherstep(zoom, 0, 1)
  const lens = T.MathUtils.lerp(exploreZoom,1,t)
  const detail=T.MathUtils.smoothstep(exploreZoom,zooms.close,zooms.detail)*(1-t)
  if (camera.zoom!==lens) project(lens)
  const halfHeight=Math.tan(T.MathUtils.degToRad(camera.fov/2))
  const angle = Math.atan(halfHeight * Math.min(1,camera.aspect) * .88 * magnification)
  const far = radius / Math.sin(angle)
  world.quaternion.copy(pose).invert()
    .slerp(inverse.copy(overview).invert(), T.MathUtils.smoothstep(t,.32,1))
  const base = radius + elevation
  camera.position.set(0, T.MathUtils.lerp(base + 4.5, far, t * t), 4.6 * (1 - t))
  camera.rotation.x = -Math.atan2(camera.position.y - (base + .32)*(1-t), camera.position.z + .76*(1-t))
  if (detail>0) {
    // Put the lowland tangent one sixth down the frame. Let hills break
    // the skyline naturally instead of tracking individual peaks.
    const horizon=Math.atan2(base+4.5,4.6)-Math.asin((radius+.07)/Math.hypot(base+4.5,4.6))
    const pitch=horizon+Math.atan(2/3*halfHeight/zooms.detail)
    camera.rotation.x-=detail*(pitch-Math.atan2(4.5-.32,4.6+.76))
  }
  camera.updateMatrixWorld()
  pin.hidden = t < .92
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
    project(camera.zoom)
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
      inspect(renderer, scene, camera, (await loader.loadAsync(`${name}.glb`)).scene)
      return
    }
  }
  const [ground, player, tower, oak, names, castle, arena] = await Promise.all([
    surface(close.strength),load('mouse'),load('tower'),load('oak'),geography(canvas,camera,pin),
    load('peles'),load('colosseum'),
  ])
  const audio=sound(mute)
  const options=settings()
  exploreZoom=options.exploreZoom()
  const illuminate=daylight(ground.solar.value,sun,sky)
  let weather: ReturnType<typeof import('./atmosphere.ts').atmosphere> | undefined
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
  let detail: ReturnType<typeof import('./understory.ts').addUnderstory> | undefined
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
  if (import.meta.env.DEV && check) {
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
    if (check === 'meadows') pose.copy(frame(51.7,8,178))
    const regions:Record<string,[number,number]> = {
      arctic:[77,20],antarctica:[-75,20],sahara:[24,10],savanna:[-8,34],
      himalayas:[28,87],islands:[20,-155.5],ocean:[0,-145],japan:[36,138.5],
      taiga:[56,-102], southern:[-61,-135],
      alpsnz:[-46.1,169.6],canopy:[-6.8,-68.4],shore:[-32,27],
    }
    if (Object.hasOwn(regions,check)) pose.copy(frame(...regions[check],0))
  }
  const animate = rig(player,world,ground)
  close.apply('mouse',player)
  const position = new T.Vector3()
  let reactionAge=Infinity
  const ray = new T.Raycaster()
  function choose(x: number, y: number) {
    // A tap can arrive before the next render after a drag or pinch.
    aim(0,height)
    world.updateMatrixWorld()
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),camera)
    const [hit] = ray.intersectObject(ground.mesh)
    if (!wide) {
      if (hit) journey.walkTo(pose,world.worldToLocal(hit.point))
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
  function explore(site: Encounter | 'mouse') {
    if (site==='mouse') {
      const greeting=animate.hello()
      if (greeting!==undefined) {
        audio.react('mouse',greeting)
        reactionAge=0
      }
      return
    }
    const entry=props.sites.get(site)
    if (!entry) return // Models load progressively after the opening scene.
    entry.anchor.getWorldPosition(point)
    const variant=props.explore(site)
    animate.lookAt(point,site.name,variant)
    audio.react(site.name,variant,point.project(camera).x)
    reactionAge=0
  }
  const updateControls = controls(canvas,button,journey,{
    mode: () => canMove() ? 'follow' : wide && zoom===1 ? 'overview' : 'transition',
    toggle, rotate, select:choose, explore, recenter,
    hit:(x,y) => animate.hit(camera,canvas,x,y) ? 'mouse' : props.hit(camera,canvas,x,y),
    stepZoom:options.stepZoom,
    zoom:factor=>{ magnification=T.MathUtils.clamp(magnification*factor,1,3.5) },
    look:dx=>{
      if (!dx) return
      remainingTurn=0
      pose.multiply(inverse.setFromAxisAngle(up,dx*Math.PI/canvas.clientWidth)).normalize()
      animate.faceForward()
    },
  })
  let previous = 0
  let height = 0
  let time = 0
  let sampleTime=0, samples=0
  document.addEventListener('visibilitychange', () => { previous = 0 })
  renderer.setAnimationLoop(now => {
    if (document.hidden) return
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
    const distance = following ? journey.step(pose,dt,ground.sample) : 0
    position.copy(up).applyQuaternion(pose)
    reactionAge+=dt
    const wind=reduced.matches?0:Math.sin(time*.73+position.x*5)*.55+.38
    const lat=T.MathUtils.radToDeg(Math.asin(T.MathUtils.clamp(position.y,-1,1)))
    const lon=T.MathUtils.radToDeg(Math.atan2(position.x,position.z))
    const here=ground.sample(position)
    const region=regionAt(lat,lon,here.depth,here.elevation)
    animate(pose,move,distance,dt,time,wind,reduced.matches,following,region,here)
    height = T.MathUtils.damp(height,here.elevation,6,dt)
    const lens=options.exploreZoom()
    exploreZoom=reduced.matches || Math.abs(lens-exploreZoom)<.001 ? lens : T.MathUtils.damp(exploreZoom,lens,10,dt)
    const t = aim(dt,height)
    close.update(T.MathUtils.smoothstep(camera.zoom,zooms.normal,zooms.close))
    if (following && journey.bump) explore(journey.bump)
    const night=illuminate(options.cycle(),dt,position,t)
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
    props.update(dt,time,camera,eye,t>.5,position,wind,reduced.matches)
    detail?.(position,time,t>.35,reduced.matches||lowPower)
    ground.time.value = reduced.matches ? 0 : time
    ground.cull(eye,t>.5,lowPower)
    renderer.render(scene, camera)
    names(world.quaternion,t,magnification,options.globe.names(),options.explore.names(),lat,lon)
    const state={...here,lat,lon,dt,time,distance,night,wide:wide||zoom>0,wind,lowPower,
      active:reactionAge<2.2,gesturing:!!animate.gestures.current,reduced:reduced.matches,moving:distance>0}
    audio.update(state)
    const moment=weather?.(state)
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
        facing: player.getWorldDirection(point).toArray(), gesture:animate.gestures.current ?? null,
        zoom, magnification, lens:camera.zoom, moving:journey.moving, height: (top-bottom)/2, depth: here.depth, swim: here.swim, river: here.river,
        elevation:here.elevation, targets,region,night,moment,lowPower,
      })
    }
  })

  // Let the Greek opening paint before loading distant encounters.
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
  const {atmosphere}=await import('./atmosphere.ts')
  weather=atmosphere(document.querySelector('main')!,{world,camera,ground,sites:props.sites})
  await Promise.all((['conifer','palm','canopy','flowers','birch','acacia','baobab','eucalyptus','cherry','fern'] as const).map(async family => {
    const tree=await load(family)
    close.apply(family,tree)
    props.addScenery(family,tree)
  }))
  const [{animalReaction},{wildlifeReaction},{landmarkReaction},{addUnderstory},bed,
    {forestReaction},{oceanReaction},{kiwiReaction},
    {northernReaction},{plainsSeaReaction}] = await Promise.all([
    import('./animals.ts'),import('./wildlife.ts'),import('./landmarks.ts'),import('./understory.ts'),load('understory'),
    import('./forest-animals.ts'),import('./ocean-animals.ts'),import('./kiwi.ts'),
    import('./northern-animals.ts'),import('./giraffe-otter.ts'),
  ])
  detail=addUnderstory(world,ground,bed)
  // Limit simultaneous decodes and reuse the same mesh data for each pair.
  const queue=[...new Set(animals.map(site=>site.name)),...landmarks.filter(site=>!props.sites.has(site)).map(site=>site.name),...homes.map(site=>site.name)]
  async function populateNext() {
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
            : species==='muskox'||species==='camel' ? northernReaction(species,model)
            : species==='giraffe'||species==='otter' ? plainsSeaReaction(species,model)
            : species==='bear'||species==='lemur'||species==='beaver' ? forestReaction(species,model)
            : species==='manta'||species==='whale' ? oceanReaction(species,model)
            : species==='elephant'||species==='panda'||species==='penguin'||species==='dolphin'||species==='kangaroo'
            ? animalReaction(species,model,player) : wildlifeReaction(species,model)
          close.apply(species,model)
          props.addEncounter(site,model,react)
        } else if (site.name!=='tower') {
          const id=site.name
          const react=id==='santa' ? santaReaction(source,camera)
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
  await Promise.all([populateNext(),populateNext(),populateNext(),ground.loadMaterials()])
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(error=>console.warn('Offline installation unavailable',error))
  }
}
// The browser can offer installation while the first scene is still loading.
setupLanguage()
appActions()
startGame().catch(error => {
  console.error(error)
  const output = document.querySelector('output')!
  output.hidden = false
  output.value = t(canvas.getContext('webgl2') ? 'loadError' : 'webgl')
})
