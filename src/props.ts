import * as T from 'three'
import { earth, type Encounter, type Explorer, type Home, type StudySubject, type Tree } from './world.ts'
import { frost, woodland, type TreeTarget } from './trees.ts'
import { frame, normal } from './travel.ts'
import type { Surface } from './surface.ts'
import { nightAt } from './daylight.ts'
import { reprise, type Reaction } from './reprise.ts'
import { isAutumnTree } from './autumn.ts'

const up = new T.Vector3(0,1,0)
const spread = new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
function shadow(size: number) {
  const mesh = new T.Mesh(spread, new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `varying vec2 st; void main(){
      st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `varying vec2 st; void main(){
      gl_FragColor=vec4(.11,.16,.12,.36*(1.-smoothstep(.08,.5,length(st-.5))));
    }`,
  }))
  mesh.scale.set(size,1,size*.68)
  mesh.position.set(size*.09,.009,0)
  return mesh
}

function towerReaction(tower: T.Group): Reaction {
  const lamps = new T.InstancedMesh(new T.SphereGeometry(1,8,6),
    new T.MeshBasicMaterial({color:0xfff8a8}), 33)
  lamps.visible = false
  lamps.raycast = () => {}
  const lattice = tower.getObjectByName('Tower')
  if (!lattice) throw new Error('Missing tower lattice')
  lattice.add(lamps)
  const matrix = new T.Matrix4()
  const spark = new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xfff4a1}))
  spark.raycast=()=>{}
  spark.position.y=.49
  lattice.add(spark)
  const ribbon=new T.InstancedMesh(lamps.geometry,new T.MeshBasicMaterial(),54)
  const colours=[0x2871e8,0xfff9ee,0xef394f].map(c=>new T.Color(c))
  for(let i=0;i<ribbon.count;i++) ribbon.setColorAt(i,colours[i%3])
  const stars=new T.InstancedMesh(spark.geometry,spark.material,12)
  for(const mesh of [ribbon,stars]) {
    mesh.visible=false
    mesh.frustumCulled=false
    mesh.raycast=()=>{}
    lattice.add(mesh)
  }
  const sample=reprise(.22,.18,2.2)
  const size=new Float32Array(34), from=size.slice()
  const flash=(age:number)=>Math.sin(Math.PI*T.MathUtils.clamp(age/.88,0,1))
  return (elapsed,_time,variant,reduced,_attention,night) => {
    const {restart,blend,power,clock,second,third}=sample(elapsed,variant)
    if(restart) from.set(size)
    const pattern=variant%3
    const crown=T.MathUtils.clamp((elapsed-1.15)/1.05,0,1)
    size[33]=T.MathUtils.lerp(from[33],.052*Math.sin(Math.PI*crown),blend)
    spark.visible=pattern===0 && elapsed<2.2 && size[33]>.0001
    if (spark.visible) {
      const r=size[33]
      spark.scale.set(r,r*1.63,r)
      spark.rotation.y=reduced ? 0 : clock*4
    }
    // The two repeat visits change the outline as well as the lamp sequence.
    ribbon.visible=second*power>0
    if (ribbon.visible) {
      for(let i=0;i<ribbon.count;i++) {
        const u=Math.floor(i/3)/17, stripe=i%3-1
        const a=u*8.1+(reduced ? 0 : clock*3.1)
        const radius=.227-.14*u
        const r=.016*power*second
        matrix.makeScale(r,r,r).setPosition(radius*Math.sin(a),.075+.396*u+.025*stripe,radius*Math.cos(a))
        ribbon.setMatrixAt(i,matrix)
      }
      ribbon.instanceMatrix.needsUpdate=true
    }
    stars.visible=third*power>0
    if (stars.visible) {
      const open=reduced ? 1 : T.MathUtils.smoothstep(elapsed,0,.78)
      for(let i=0;i<stars.count;i++) {
        const angle=i*Math.PI/6+(reduced ? 0 : clock*.49)
        const radius=(i%2 ? .14 : .22)*open
        const r=third*power*(i%2 ? .016 : .024)
        matrix.makeScale(r,1.85*r,r).setPosition(radius*Math.sin(angle),.49+open*(i%2 ? .11 : .04),radius*Math.cos(angle))
        stars.setMatrixAt(i,matrix)
      }
      stars.instanceMatrix.needsUpdate=true
    }
    lamps.visible = elapsed < 2.2 || night > 0
    if (!lamps.visible) {
      size.fill(0)
      return
    }
    for (let i=0; i<33; i++) {
      const level = Math.floor(i/4)/8
      const a = Math.PI*(i%4)*.5 + Math.PI/4
      const r = .153*(1-level)**2+.011
      // Day: climb, fan out from the waist, meet in the middle. After dark
      // add a falling echo, a spiral chase, or alternating decks of light.
      const waist=Math.abs(level*2-1)
      const delay=pattern===0 ? level : pattern===1 ? waist : 1-waist
      const day=flash(elapsed-1.12*delay)
      const dusk=pattern===0 ? Math.max(flash(elapsed-.77*level),flash(elapsed-1.3+.55*level))
        : pattern===1 ? flash(elapsed-.55*level-.2*((i+Math.floor(i/4))%4))
        : flash(elapsed-.88*(Math.floor(i/4)%2)-.28*(1-level))
      const pulse=reduced ? power*(1-.6*delay)*(.76+.24*night*(i%2)) : T.MathUtils.lerp(day,dusk,night)
      const glow=pulse*(.014+(reduced ? 0 : .003*Math.sin(clock*15+i))+(i===32 ? .012 : 0))
      size[i]=T.MathUtils.lerp(from[i],glow,blend)
      const radius=.005*night+size[i]
      matrix.makeScale(radius,radius,radius).setPosition(r*Math.sin(a),.025+level*.46,r*Math.cos(a))
      lamps.setMatrixAt(i,matrix)
    }
    lamps.instanceMatrix.needsUpdate = true
  }
}

type Site = {
  anchor: T.Group
  model: T.Group
  update: Reaction
  elapsed: number
  height: number
  variant: number
  attention: number
}

// Warp only the buried portion of the original foundation, not the building,
// openings or moving parts. Each home and landmark has its own geometry.
function groundBase(anchor:T.Group,model:T.Group,ground:Surface,site:StudySubject) {
  const point=new T.Vector3(), n=new T.Vector3()
  const inverse=new T.Matrix4(), matrix=new T.Matrix4()
  const center=anchor.position.length()
  const house='city' in site
  const waterfall=site.name==='niagara'||site.name==='victoria'
  const water=site.name==='liberty'||site.name==='bridge'||site.name==='sugarloaf'||site.name==='colosseum'
  const irregular=site.name==='fuji'||site.name==='machu'||site.name==='uluru'||site.name==='wall'||site.name==='torres'
  model.updateMatrixWorld()
  model.traverse(node=>{
    if (node.parent?.name==='Boat' || node.parent?.name==='Cabin' || node.parent?.name==='Windows') return
    // Keep the reflecting pool level and the lotus pivots on its surface.
    if (node.parent?.name==='Pool' || node.parent?.parent?.name==='Pool') return
    if (!(node instanceof T.Mesh) || node instanceof T.InstancedMesh || node.geometry.type!=='BufferGeometry'
        || !node.geometry.attributes.color) return
    const geometry=node.geometry
    const vertices=geometry.attributes.position
    matrix.copy(node.matrixWorld)
    inverse.copy(matrix).invert()
    for(let i=0;i<vertices.count;i++) {
      point.fromBufferAttribute(vertices,i).applyMatrix4(matrix)
      if(point.y>.30) continue
      const x=point.x*anchor.scale.x,z=point.z*anchor.scale.z
      n.set(x,0,z).applyQuaternion(anchor.quaternion).add(anchor.position).normalize()
      const surface=earth.radius+ground.sample(n).elevation
      const floor=(Math.sqrt(Math.max(0,surface*surface-x*x-z*z))-center)/anchor.scale.y
      const amount=1-T.MathUtils.smoothstep(point.y,0,waterfall ? .023 : house ? .12 : .30)
      if (amount===0) continue
      const burial=waterfall ? .026 : water ? .16 : irregular ? .145 : house ? .055 : .102
      const slope=T.MathUtils.clamp(floor,-.7,waterfall?0:.1)
      const falloff=irregular ? .9+.12*Math.sin(point.x*9+point.z*13) : 1
      point.y+=amount*(slope-burial*falloff)
      if (water && point.y<.10) point.y-=.055*(1-T.MathUtils.smoothstep(point.y,.015,.10))
      point.applyMatrix4(inverse)
      vertices.setXYZ(i,point.x,point.y,point.z)
    }
    vertices.needsUpdate=true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    geometry.computeBoundingBox()
  })
}

export function populate(world: T.Group, ground: Surface, tower: T.Group, oak: T.Group) {
  const contact = shadow(.45)
  world.parent!.add(contact)
  const sites = new Map<Encounter,Site>()
  const trees=woodland(world,ground)
  const scenery: { batch: T.InstancedMesh, roots: T.Matrix4[], part: T.Matrix4, visible:TreeTarget[], tints?:T.Color[] }[] = []
  const houses=new Map<Home,{anchor:T.Group, model:T.Group, glass:T.MeshBasicMaterial}>()
  const daylight = new T.Color('#537681'), lamplight = new T.Color('#ffcf88')

  function place(object: T.Object3D, lat: number, lon: number) {
    const n = normal(lat,lon)
    object.position.copy(n).multiplyScalar(earth.radius + ground.sample(n).elevation)
    object.quaternion.setFromUnitVectors(up,n)
  }

  function addHome(site:Home, model:T.Group) {
    const anchor=new T.Group()
    place(anchor,site.lat,site.lon)
    anchor.quaternion.copy(frame(site.lat,site.lon,-site.rotation))
    anchor.scale.setScalar(site.scale)
    groundBase(anchor,model,ground,site)
    const panes=model.getObjectByName('Windows')
    if (!panes) throw new Error(`Missing windows in ${site.city}`)
    const glass=new T.MeshBasicMaterial({color:daylight})
    panes.traverse(child=>{
      if (child instanceof T.Mesh) {
        child.material=glass
        child.castShadow=false
      }
    })
    anchor.add(model)
    world.add(anchor)
    houses.set(site,{anchor,model,glass})
  }

  function addScenery(family: Tree | 'flowers', model: T.Group) {
    model.updateMatrixWorld()
    const locations = family === 'flowers'
      ? earth.meadows.map(([lat,lon,height])=>({lat,lon,height}))
      : earth.woods.filter(t => t.family === family)
    const transform = new T.Object3D()
    const tints=family==='oak' || family==='birch' ? locations.map(({lat,lon})=>
      isAutumnTree({family,lat,lon}) ? new T.Color(2.7,.58,.4) : new T.Color(1,1,1)) : undefined
    const roots:T.Matrix4[]=[], snowy:T.Matrix4[]=[]
    for (const site of locations) {
      const {lat,lon}=site
      place(transform,lat,lon)
      transform.rotateY(lon)
      if (family === 'flowers') transform.translateY(-.008)
      transform.scale.setScalar(site.height)
      transform.updateMatrix()
      const root=transform.matrix.clone()
      if (family!=='flowers' && trees.add(root,family,lat,lon)) snowy.push(root)
      else roots.push(root)
    }
    model.traverse(source => {
      if (!(source instanceof T.Mesh)) return
      for (const group of [snowy,roots]) {
        if (!group.length) continue
        const batch = new T.InstancedMesh(group===snowy ? frost(source.geometry) : source.geometry,source.material,group.length)
        batch.name = family
        batch.count = 0
        batch.frustumCulled = false
        scenery.push({batch,roots:group,part:source.matrixWorld.clone(),visible:[],tints})
        world.add(batch)
      }
    })
  }

  function addEncounter(site: Encounter, model: T.Group, update: Reaction) {
    const anchor = new T.Group()
    place(anchor,site.lat,site.lon)
    if (site.name !== 'tower') anchor.quaternion.copy(frame(site.lat,site.lon,0))
    anchor.rotateY(T.MathUtils.degToRad(site.rotation))
    if ('width' in site) anchor.scale.set(site.width,site.rise,site.depth)
    else anchor.scale.setScalar(site.height)
    if (site.name==='oyster') anchor.translateY(-.026)
    else if (site.name==='fossil') anchor.translateY(-.012)
    else if ('immersion' in site) anchor.translateY(-site.immersion*site.height)
    else if (site.name==='sloth') {
      anchor.translateY(.06)
      const branch=new T.CatmullRomCurve3([
        new T.Vector3(-1.1,.34,0),new T.Vector3(-.78,.8,.01),
        new T.Vector3(-.35,.94,0),new T.Vector3(.43,.95,0),new T.Vector3(.67,.99,.04),
      ])
      anchor.add(new T.Mesh(new T.TubeGeometry(branch,12,.058,7),new T.MeshStandardMaterial({color:0x80513a})))
    }
    else anchor.add(shadow(site.name === 'tower' ? .62 : 1.2))
    if ('clearance' in site && site.name!=='tower' && site.name!=='fossil' && site.name!=='oyster') groundBase(anchor,model,ground,site)
    anchor.add(model)
    world.add(anchor)
    sites.set(site,{ anchor, model, update, elapsed:Infinity, height:anchor.scale.y, variant:-1, attention:0 })
  }

  addScenery('oak',oak)
  addEncounter(earth.tower,tower,towerReaction(tower))
  const center = new T.Vector3()
  const point = new T.Vector3()
  const ray = new T.Raycaster()
  const sight = new T.Raycaster()
  const projected = new T.Vector2()
  const ndc = new T.Vector2()
  const projection = new T.Matrix4()
  const frustum = new T.Frustum()
  const treeBounds = new T.Sphere(new T.Vector3(),.6)
  const player = new T.Vector3(), observer = new T.Vector3()
  const local = new T.Quaternion()
  const bent = new T.Matrix4()
  const tilt = new T.Matrix4()
  const volume = new T.Sphere()
  const feedback = new T.Mesh(new T.RingGeometry(.86,1,48).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xffedaa,transparent:true,depthWrite:false,side:T.DoubleSide}))
  feedback.visible=false
  feedback.raycast=()=>{}
  world.add(feedback)
  let responding: Site | undefined

  function visibleHit(model:T.Group) {
    return ray.intersectObject(model).find(hit => {
      for(let node:T.Object3D|null=hit.object;node;node=node.parent) if (!node.visible) return false
      return true
    })
  }

  function hit(camera: T.Camera, canvas: HTMLCanvasElement, x: number, y: number, digging=false) {
    const bounds = canvas.getBoundingClientRect()
    ndc.set(2*(x-bounds.left)/bounds.width-1,1-2*(y-bounds.top)/bounds.height)
    ray.setFromCamera(ndc,camera)
    const surfaceHit=ray.intersectObject(ground.mesh)[0]
    let limit = surfaceHit?.distance ?? Infinity
    let home: Home | undefined
    for (const [site,{anchor,model}] of houses) {
      if (!anchor.visible) continue
      const direct=visibleHit(model)
      if (direct && direct.distance<limit) {
        home=site
        limit=direct.distance
      }
    }
    let nearest = limit
    let picked: Encounter | undefined
    let distant: Encounter | undefined
    let farLimit=limit
    let padding = Infinity
    function paddedHit() {
      point.copy(center).project(camera)
      const delta=Math.max(Math.abs(point.x-ndc.x)*bounds.width,Math.abs(point.y-ndc.y)*bounds.height)/2
      if (delta>22 || delta>=padding) return false
      sight.setFromCamera(projected.set(point.x,point.y),camera)
      const surface=sight.intersectObject(ground.mesh)[0]
      if (surface && surface.distance+.015<center.distanceTo(camera.position)) return false
      padding=delta
      return true
    }
    for (const [site,{anchor,model}] of sites) {
      if (!anchor.visible) continue
      const nearby=anchor.getWorldPosition(center).distanceToSquared(contact.position)<=2.8**2
      const direct = visibleHit(model)
      if (!nearby) {
        // A distant silhouette can be studied, but a short tap still means travel.
        if (direct && direct.distance<farLimit) {
          farLimit=direct.distance
          distant=site
        }
        continue
      }
      if (direct && direct.distance < nearest) {
        nearest = direct.distance
        picked = site
      }
      if (home || nearest < limit) continue
      // Keep thin latticework and small animals easy to tap through the gaps.
      for (let i=1;i<=7;i++) {
        center.set(0,i/8,0).applyMatrix4(anchor.matrixWorld)
        if (paddedHit()) picked=site
      }
    }
    const study=picked ?? distant ?? home
    if (study) return {tap:picked,study}
    let tree:TreeTarget|undefined
    for (const {batch,visible} of scenery) {
      if (!batch.visible || batch.name==='flowers' || !batch.count) continue
      batch.boundingSphere=null
      const direct=ray.intersectObject(batch,false)[0]
      if (direct && direct.instanceId!==undefined && direct.distance<nearest) {
        const target=visible[direct.instanceId]
        if (target.origin.distanceToSquared(player)<=2.8**2) {
          nearest=direct.distance
          tree=target
        }
      }
      if (nearest<limit) continue
      for (let i=0;i<batch.count;i++) {
        const target=visible[i]
        if (target.origin.distanceToSquared(player)>2.8**2) continue
        center.copy(target.crown).applyMatrix4(world.matrixWorld)
        if (paddedHit()) tree=target
      }
    }
    if (tree) return {tap:tree}
    let bare:T.Vector3 | undefined
    if (digging && surfaceHit && surfaceHit.point.distanceTo(contact.position)<1.6) {
      // Trees, flowers and ground cover aren't encounters, but a hold on their
      // silhouettes shouldn't dig into the ground behind them.
      const blocked=world.children.some(node=>{
        if (!(node instanceof T.InstancedMesh) || !node.visible) return false
        node.boundingSphere=null // visible instances change as the planet turns
        return ray.intersectObject(node,false)[0]?.distance<limit
      })
      if (!blocked) bare=surfaceHit.point
    }
    return {tap:picked,study,bare}
  }

  function update(dt: number,time: number,camera: T.Camera,eye: T.Vector3,overview: number,
    position:T.Vector3, wind:number, reduced:boolean,explorer:Explorer,lowPower:boolean) {
    const wide=overview>.5
    world.updateMatrix()
    trees.update(time,position,overview,explorer,reduced,lowPower)
    player.copy(position).multiplyScalar(earth.radius)
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(world.matrix)
    frustum.setFromProjectionMatrix(projection)
    const front = point.copy(eye).normalize()
    const horizon = Math.cos(Math.acos(earth.radius / eye.length()) + .67)
    for (const {anchor,glass} of houses.values()) {
      treeBounds.center.copy(anchor.position)
      anchor.visible=anchor.position.dot(front)>earth.radius*horizon && frustum.intersectsSphere(treeBounds)
      if (anchor.visible) glass.color.lerpColors(daylight,lamplight,nightAt(ground.solar.value,anchor.position))
    }
    for (const {batch,roots,part,visible,tints} of scenery) {
      if (wide && batch.name === 'flowers') {
        batch.visible = false
        continue
      }
      let count = 0
      for (let i=0;i<roots.length;i++) {
        const root=roots[i]
        const origin = treeBounds.center.setFromMatrixPosition(root)
        if (front.dot(origin) < earth.radius*horizon || !frustum.intersectsSphere(treeBounds)) continue
        bent.copy(root)
        const distance=origin.distanceTo(player)
        if (!reduced && !wide && distance<3.5) {
          const angle=batch.name==='flowers' ? .86*(1-T.MathUtils.smoothstep(distance,.09,.35)) :
            wind*.027*Math.sin(time*1.65+origin.x*5+origin.z)
          bent.multiply(tilt.makeRotationZ(angle))
        }
        if (tints) batch.setColorAt(count,tints[i])
        if (batch.name!=='flowers') visible[count]=trees.pose(root,bent)
        batch.setMatrixAt(count++,bent.multiply(part))
      }
      batch.count = count
      batch.visible = count > 0
      batch.castShadow = !wide && batch.name !== 'flowers'
      batch.instanceMatrix.needsUpdate = true
      if (batch.instanceColor) batch.instanceColor.needsUpdate=true
    }
    feedback.visible=false
    for (const [location,site] of sites) {
      site.elapsed += dt
      const anchor = site.anchor
      volume.center.copy(anchor.position)
      volume.radius=site.height*2
      anchor.visible = anchor.position.dot(front) > earth.radius*horizon && frustum.intersectsSphere(volume)
      if (!anchor.visible) continue
      if (responding===site && site.elapsed<.68 && !wide) {
        const progress=site.elapsed/.68
        const extent='clearance' in location ? location.clearance-.1 : site.height*.84
        feedback.visible=true
        feedback.position.copy(anchor.position).setLength(Math.max(earth.radius,anchor.position.length())+.028)
        feedback.quaternion.copy(anchor.quaternion)
        feedback.scale.setScalar(extent*(reduced?1:1+progress*.38))
        feedback.material.opacity=.84*(1-progress)
      }
      observer.copy(player).sub(anchor.position).applyQuaternion(local.copy(anchor.quaternion).invert())
      const interest=1-T.MathUtils.smoothstep(observer.length(),.55,1.9)
      const turn=T.MathUtils.clamp(Math.atan2(observer.x,observer.z),-1,1)
      site.attention=T.MathUtils.damp(site.attention,interest*turn,4,dt)
      site.update(site.elapsed,reduced?0:time + 20 + location.lon*.1,Math.max(0,site.variant),reduced,
        site.attention,nightAt(ground.solar.value,anchor.position))
    }
  }

  function studyTarget(site:StudySubject) {
    return 'city' in site ? houses.get(site) : sites.get(site)
  }
  return {
    contact, addEncounter, addScenery, addHome, hit, update, sites, studyTarget, tapTree:trees.tap,
    studyModel(site:StudySubject) {
      const target=studyTarget(site)
      if (!target) throw new Error(`Study model is not loaded: ${site.name}`)
      return target.model
    },
    explore(site: Encounter) {
      const target = sites.get(site)
      if (!target) throw new Error('Encounter is not loaded')
      responding=target
      target.elapsed = 0
      target.variant++
      return target.variant
    },
  }
}
