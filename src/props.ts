import * as T from 'three'
import { earth, type Encounter, type Tree } from './world.ts'
import { frame, normal } from './travel.ts'
import type { Surface } from './surface.ts'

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

function towerReaction(tower: T.Group) {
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
  return (elapsed: number) => {
    spark.visible=elapsed>1.15 && elapsed<2.2
    if (spark.visible) {
      const r=.052*Math.sin(Math.PI*(elapsed-1.15)/1.05)
      spark.scale.set(r,r*1.63,r)
      spark.rotation.y=elapsed*4
    }
    lamps.visible = elapsed < 2.2
    if (!lamps.visible) return
    for (let i=0; i<33; i++) {
      const level = Math.floor(i/4)/8
      const a = Math.PI*(i%4)*.5 + Math.PI/4
      const r = .153*(1-level)**2+.011
      const age = elapsed-level*1.12
      const pulse = Math.sin(Math.PI*T.MathUtils.clamp(age/1.08,0,1))
      const size = pulse*(.012+.005*Math.sin(age*22+i)) + (i===32 ? pulse*.012 : 0)
      matrix.makeScale(size,size,size).setPosition(r*Math.sin(a),.025+level*.46,r*Math.cos(a))
      lamps.setMatrixAt(i,matrix)
    }
    lamps.instanceMatrix.needsUpdate = true
  }
}

type Reaction = (elapsed:number,time:number,variant:number,reduced:boolean,attention:number) => void
type Site = {
  anchor: T.Group
  model: T.Group
  update: Reaction
  elapsed: number
  height: number
  variant: number
  attention: number
}

// Extend the rounded rim of each landmark down to the sampled hillside.
// A flat cylinder leaves a visible gap on steep slopes in the Andes.
function footing(anchor:T.Group, model:T.Group, ground:Surface, color:number) {
  // Ignore particle bounds and overhangs; fit only the bottom of the GLB.
  const base=new T.Box3()
  const point=new T.Vector3()
  model.updateMatrixWorld()
  model.traverse(node=>{
    if (!(node instanceof T.Mesh) || node instanceof T.InstancedMesh || node.geometry.type!=='BufferGeometry') return
    const vertices=node.geometry.attributes.position
    for(let i=0;i<vertices.count;i++) {
      point.fromBufferAttribute(vertices,i).applyMatrix4(node.matrixWorld)
      if(point.y<.095) base.expandByPoint(point)
    }
  })
  if (base.isEmpty()) throw new Error('Landmark has no ground contact')
  const rings = 6, sides = 48
  const shape = new T.CylinderGeometry(1,1,1,sides,rings,true)
  const p = shape.attributes.position
  const n = new T.Vector3()
  const colors: number[] = []
  const tint = new T.Color(color)
  for (let i=0;i<p.count;i++) {
    const a = (i%(sides+1))*2*Math.PI/sides
    const t = Math.floor(i/(sides+1))/rings
    const x = Math.sin(a), z = Math.cos(a)
    const extent = .79 + .14*t + .032*Math.cos(7*a)*t
    const dx = (base.max.x-base.min.x)*.5*extent*Math.sign(x)*Math.abs(x)**.78
    const dz = (base.max.z-base.min.z)*.5*extent*Math.sign(z)*Math.abs(z)**.78
    n.set(dx,0,dz).multiply(anchor.scale).applyQuaternion(anchor.quaternion).add(anchor.position).normalize()
    const bottom = earth.radius + ground.sample(n).elevation - anchor.position.length() - .11
    p.setXYZ(i,dx,T.MathUtils.lerp(.035,Math.min(-.07,bottom),t),dz)
    const light = .94-.44*t+.065*Math.cos(a*9)+.06*Math.sin(16*t+a*3)
    colors.push(tint.r*light,tint.g*light,tint.b*light)
  }
  shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  shape.computeVertexNormals()
  return new T.Mesh(shape,new T.MeshStandardMaterial({vertexColors:true,roughness:1}))
}

export function populate(world: T.Group, ground: Surface, tower: T.Group, oak: T.Group) {
  const contact = shadow(.45)
  world.parent!.add(contact)
  const sites = new Map<Encounter,Site>()
  const forests: { batch: T.InstancedMesh, matrices: T.Matrix4[] }[] = []

  function place(object: T.Object3D, lat: number, lon: number) {
    const n = normal(lat,lon)
    object.position.copy(n).multiplyScalar(earth.radius + ground.sample(n).elevation)
    object.quaternion.setFromUnitVectors(up,n)
  }

  function plant(family: Tree | 'flowers', model: T.Group) {
    model.updateMatrixWorld()
    const plants = family === 'flowers'
      ? earth.meadows.map(([lat,lon,height])=>({lat,lon,height}))
      : earth.woods.filter(t => t.family === family)
    const transform = new T.Object3D()
    const roots = plants.map(({lat,lon,height}) => {
      place(transform,lat,lon)
      transform.rotateY(lon)
      if (family === 'flowers') transform.translateY(-.008)
      transform.scale.setScalar(height)
      transform.updateMatrix()
      return transform.matrix.clone()
    })
    model.traverse(source => {
      if (!(source instanceof T.Mesh)) return
      const batch = new T.InstancedMesh(source.geometry,source.material,plants.length)
      batch.name = family
      batch.frustumCulled = false
      const matrices = roots.map(root => root.clone().multiply(source.matrixWorld))
      forests.push({batch,matrices})
      world.add(batch)
    })
  }

  function addEncounter(site: Encounter, model: T.Group, update: Reaction) {
    const anchor = new T.Group()
    place(anchor,site.lat,site.lon)
    if (site.name !== 'tower') anchor.quaternion.copy(frame(site.lat,site.lon,0))
    anchor.rotateY(T.MathUtils.degToRad(site.rotation))
    const scale = 'height' in site ? site.height : 1
    anchor.scale.setScalar(scale)
    if ('width' in site) anchor.scale.set(site.width,1,site.depth)
    if (site.name === 'dolphin' || site.name === 'turtle') anchor.translateY(-.35*scale)
    else if (site.name==='sloth') {
      anchor.translateY(.06)
      const branch=new T.CatmullRomCurve3([
        new T.Vector3(-1.1,.34,0),new T.Vector3(-.78,.8,.01),
        new T.Vector3(-.35,.94,0),new T.Vector3(.43,.95,0),new T.Vector3(.67,.99,.04),
      ])
      anchor.add(new T.Mesh(new T.TubeGeometry(branch,12,.058,7),new T.MeshStandardMaterial({color:0x80513a})))
    }
    else anchor.add(shadow(site.name === 'tower' ? .62 : 1.2))
    if ('clearance' in site && site.name !== 'tower' && site.name!=='bridge') {
      const color = { giza:0xd7a269, wall:0x777e4c, niagara:0x528e94, machu:0x938460, sydney:0x926748 }
      const baseColor = { ...color, taj:0xc09b70, liberty:0x847361, fuji:0x63785e, colosseum:0xb78955,
        sugarloaf:0x77735a, victoria:0x526955, petra:0xbf7054, uluru:0xb95636 }
      anchor.add(footing(anchor,model,ground,baseColor[site.name]))
    }
    anchor.add(model)
    world.add(anchor)
    sites.set(site,{ anchor, model, update, elapsed: Infinity, height: scale, variant:-1, attention:0 })
  }

  plant('oak',oak)
  addEncounter(earth.tower,tower,towerReaction(tower))
  const center = new T.Vector3()
  const point = new T.Vector3()
  const ray = new T.Raycaster()
  const ndc = new T.Vector2()
  const projection = new T.Matrix4()
  const frustum = new T.Frustum()
  const treeBounds = new T.Sphere(new T.Vector3(),.6)
  const player = new T.Vector3(), observer = new T.Vector3()
  const local = new T.Quaternion()
  const bent = new T.Matrix4()
  const tilt = new T.Matrix4()
  const volume = new T.Sphere()

  function hit(camera: T.Camera, canvas: HTMLCanvasElement, x: number, y: number) {
    const bounds = canvas.getBoundingClientRect()
    ndc.set(2*(x-bounds.left)/bounds.width-1,1-2*(y-bounds.top)/bounds.height)
    ray.setFromCamera(ndc,camera)
    const limit = ray.intersectObject(ground.mesh)[0]?.distance ?? Infinity
    let nearest = limit
    let picked: Encounter | undefined
    let padding = Infinity
    for (const [site,{anchor,model,height}] of sites) {
      if (!anchor.visible || anchor.getWorldPosition(center).distanceToSquared(contact.position)>2.8**2) continue
      const direct = ray.intersectObject(model).find(hit => hit.object.visible)
      if (direct && direct.distance < nearest) {
        nearest = direct.distance
        picked = site
      }
      if (nearest < limit) continue
      // Keep thin latticework and small animals easy to tap through the gaps.
      for (let i=1;i<=7;i++) {
        center.set(0,i/8,0).applyMatrix4(anchor.matrixWorld)
        if (center.distanceTo(camera.position) > limit + .18*height) continue
        point.copy(center).project(camera)
        const delta = Math.max(Math.abs(point.x-ndc.x)*bounds.width,Math.abs(point.y-ndc.y)*bounds.height)/2
        if (delta < 22 && delta < padding) {
          picked = site
          padding = delta
        }
      }
    }
    return picked
  }

  function update(dt: number,time: number,camera: T.Camera,eye: T.Vector3,wide: boolean,
    position:T.Vector3, wind:number, reduced:boolean) {
    world.updateMatrix()
    player.copy(position).multiplyScalar(earth.radius)
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(world.matrix)
    frustum.setFromProjectionMatrix(projection)
    const front = point.copy(eye).normalize()
    const horizon = Math.cos(Math.acos(earth.radius / eye.length()) + .67)
    for (const {batch,matrices} of forests) {
      if (wide && batch.name === 'flowers') {
        batch.visible = false
        continue
      }
      let count = 0
      for (const matrix of matrices) {
        const origin = treeBounds.center.setFromMatrixPosition(matrix)
        if (front.dot(origin) < earth.radius*horizon || !frustum.intersectsSphere(treeBounds)) continue
        const distance=origin.distanceTo(player)
        const angle=batch.name==='flowers' ? .86*(1-T.MathUtils.smoothstep(distance,.09,.35)) :
          wind*.027*Math.sin(time*1.65+origin.x*5+origin.z)
        if (!reduced && !wide && distance<3.5) {
          batch.setMatrixAt(count++,bent.copy(matrix).multiply(tilt.makeRotationZ(angle)))
        } else batch.setMatrixAt(count++,matrix)
      }
      batch.count = count
      batch.visible = count > 0
      batch.castShadow = !wide && batch.name !== 'flowers'
      batch.instanceMatrix.needsUpdate = true
    }
    for (const [location,site] of sites) {
      site.elapsed += dt
      const anchor = site.anchor
      volume.center.copy(anchor.position)
      volume.radius=site.height*2
      anchor.visible = anchor.position.dot(front) > earth.radius*horizon && frustum.intersectsSphere(volume)
      if (!anchor.visible) continue
      observer.copy(player).sub(anchor.position).applyQuaternion(local.copy(anchor.quaternion).invert())
      const interest=1-T.MathUtils.smoothstep(observer.length(),.55,1.9)
      const turn=T.MathUtils.clamp(Math.atan2(observer.x,observer.z),-1,1)
      site.attention=T.MathUtils.damp(site.attention,interest*turn,4,dt)
      site.update(site.elapsed,reduced?0:time + 20 + location.lon*.1,Math.max(0,site.variant),reduced,site.attention)
    }
  }

  return {
    contact, addEncounter, plant, hit, update, sites,
    explore(site: Encounter) {
      const target = sites.get(site)
      if (!target) throw new Error('Encounter is not loaded')
      target.elapsed = 0
      target.variant++
      return target.variant
    },
  }
}
