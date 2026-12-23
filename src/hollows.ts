import * as T from 'three'
import { earth } from './world.ts'
import { clearDigSpot } from './travel.ts'
import type { DigMaterial, Surface } from './surface.ts'

const {smoothstep,lerp}=T.MathUtils
const {radius}=earth
const up=new T.Vector3(0,1,0)
type Dry=Exclude<DigMaterial,'water'>
export const hollowLifetime=12
export const grains={
  soil:[0x432315,0x884625,0xd18b50],
  sand:[0x7e431d,0xe39a35,0xffdf88],
  snow:[0x3868a0,0xa9d8f3,0xfffdf2],
  gravel:[0x373044,0x817584,0xc1b7af],
  water:[0x057baf,0x27c9ed,0xd6ffff],
}

function patch() {
  const geometry=new T.PlaneGeometry(1,1,44,28)
  const count=geometry.attributes.position.count
  geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(count*4),4))
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false}))
  mesh.raycast=()=>{}
  return {mesh,spot:new T.Vector3(),pile:new T.Vector3(),material:'soil' as Dry,
    start:-Infinity,level:0,cut:0,heap:0,fromCut:0,fromHeap:0,
    floor:new Float32Array(count*3),mask:new Float32Array(count),
    cutRadius:new Float32Array(count),heapRadius:new Float32Array(count)}
}
type Patch=ReturnType<typeof patch>

// Drape once. Animate only the thickness and painted shadow of this little
// cross-section; the ground, ray tests and the traveller never see a height edit.
export function hollows(world:T.Group,ground:Pick<Surface,'sample'>) {
  const pool:Patch[]=[]
  const point=new T.Vector3(), axis=new T.Vector3(), across=new T.Vector3(), tint=new T.Color()
  const shade=new T.Color(), soil=new T.Color(), light=new T.Color()
  function fit(p:Patch,pose:T.Quaternion,yaw:number) {
    const {spot,pile,mesh,mask,floor}=p
    const right=new T.Vector3(1,0,0).applyAxisAngle(up,yaw).applyQuaternion(pose).projectOnPlane(spot).normalize()
    const back=new T.Vector3().crossVectors(spot,right)
    // Prefer the camera-facing side. Try the other shoulder on a bank or slope.
    const side=Math.sin(yaw)>0 ? -1 : 1
    const base=ground.sample(spot).elevation
    let best=-Infinity
    for (const angle of [.31,0,.66,-.36]) for (const sign of [side,-side]) {
      axis.copy(right).multiplyScalar(sign*Math.cos(angle)).addScaledVector(back,Math.sin(angle))
      point.copy(spot).multiplyScalar(radius).addScaledVector(axis,.325).normalize()
      const {depth,elevation}=ground.sample(point)
      if (depth || !clearDigSpot(point,.09)) continue
      const score=(clearDigSpot(point,.17) ? 1 : 0)-Math.abs(elevation-base)-Math.abs(angle-.31)*.2+(sign===side ? .07 : 0)
      if (score>best) {
        best=score
        pile.copy(point)
      }
    }
    if (best===-Infinity) return false
    axis.copy(pile).projectOnPlane(spot).normalize()
    across.crossVectors(axis,spot)
    const landing=ground.sample(pile).elevation
    const {uv}=mesh.geometry.attributes
    for (let i=0;i<uv.count;i++) {
      const x=uv.getX(i)*.88-.31,z=(.5-uv.getY(i))*.56
      point.copy(spot).multiplyScalar(radius).addScaledVector(axis,x).addScaledVector(across,z).normalize()
      const {depth,elevation}=ground.sample(point)
      mask[i]=!depth && clearDigSpot(point) ? 1 : 0
      // Measure across the actual slope, not its much shorter map projection.
      p.cutRadius[i]=Math.hypot(x,z*1.15,elevation-base)
      p.heapRadius[i]=Math.hypot(x-.325,z*1.08,elevation-landing)
      point.multiplyScalar(radius+elevation+.005).toArray(floor,i*3)
    }
    mesh.geometry.boundingSphere=new T.Sphere(spot.clone().multiplyScalar(radius+base),1.4)
    return true
  }
  function cut(spot:T.Vector3,pose:T.Quaternion,yaw:number,material:Dry,time:number) {
    let p=pool.find(p=>time-p.start<hollowLifetime && p.material===material && p.spot.distanceTo(spot)*radius<.205)
    if (!p) {
      p=pool.find(p=>time-p.start>=hollowLifetime)
      if (!p && pool.length<6) {
        p=patch()
        pool.push(p)
        world.add(p.mesh)
      }
      p??=pool.reduce((a,b)=>a.start<b.start ? a : b)
      p.spot.copy(spot)
      p.material=material
      p.level=p.cut=p.heap=0
      if (!fit(p,pose,yaw)) {
        p.start=-Infinity
        p.mesh.visible=false
        return
      }
    }
    p.start=time
    p.level=Math.min(3,p.level+1)
    p.fromCut=p.cut
    p.fromHeap=p.heap
    return p
  }
  function paint(p:Patch) {
    const {mesh,material,cut,heap,floor,mask}=p
    const colors=grains[material]
    shade.set(colors[0])
    soil.set(colors[1])
    light.set(colors[2])
    const {position,uv,color}=mesh.geometry.attributes
    for (let i=0;i<position.count;i++) {
      const x=uv.getX(i)*.88-.31,z=(.5-uv.getY(i))*.56
      const grain=Math.sin(x*64+z*31)*Math.cos(z*53-x*18)
      const crag=grain*(material==='gravel' ? .15 : material==='sand' ? .04 : .083)
      const r=p.cutRadius[i]/(.145+.037*cut)+crag+.034*Math.sin(z*31)
      const d=p.heapRadius[i]/(.121+.023*heap)+crag
      const lip=smoothstep(r,.68,.91)*(1-smoothstep(r,.91,1.12))
      const mound=1-smoothstep(d,.04,1)
      point.fromArray(floor,3*i)
      const rise=lip*(.021+.011*cut)+mound*(.058+.054*heap)*(1+crag)*Math.min(1,heap*5)
      point.setLength(point.length()+rise)
      position.setXYZ(i,point.x,point.y,point.z)
      const wall=smoothstep(r,.21+.12*cut,.78)
      tint.copy(shade).multiplyScalar(1.29-.26*cut).lerp(soil,wall)
        .lerp(light,.75*lip).lerp(shade,smoothstep(r,1,1.22))
        .lerp(soil,1-smoothstep(d,.58,1)).lerp(light,.69*mound).multiplyScalar(1+.17*grain)
      const alpha=Math.max(1-smoothstep(r,.89,1.15),(1-smoothstep(d,.79,1.18))*Math.min(1,heap*5))
      color.setXYZW(i,tint.r,tint.g,tint.b,mask[i]*alpha)
    }
    position.needsUpdate=color.needsUpdate=true
    mesh.geometry.computeVertexNormals()
  }
  function update(time:number,active:Patch|undefined,pour:number,following:boolean) {
    for (const p of pool) {
      const age=time-p.start
      p.mesh.visible=following && age<hollowLifetime
      if (!p.mesh.visible) continue
      const settle=1-smoothstep(age,5,hollowLifetime)
      p.mesh.material.opacity=smoothstep(age,0,.12)*settle
      const depth=lerp(p.fromCut,p.level,smoothstep(age,0,.24))*settle
      const heap=active===p ? lerp(p.fromHeap,p.level,pour) : Math.min(p.heap,p.level*settle)
      // Small steps during the long fade don't merit recomputing all normals.
      if (Math.abs(depth-p.cut)<.018 && Math.abs(heap-p.heap)<.018 && settle<1) continue
      if (depth===p.cut && p.heap===heap) continue
      p.cut=depth
      p.heap=heap
      paint(p)
    }
  }
  return {cut,update}
}
