// Brush past a trunk or tap a crown to discover what grows there. Recognizing
// the silhouettes lets a child predict the next surprise; there's no score or end.
import * as T from 'three'
import { earth, type Explorer, type Tree } from './world.ts'
import type { Surface } from './surface.ts'
import { regionAt } from './regions.ts'

const {smoothstep,clamp,lerp}=T.MathUtils
const {sin,cos,PI}=Math

export type TreeTarget = {
  family:Tree
  origin:T.Vector3
  up:T.Vector3
  height:number
  crown:T.Vector3
  snowy:boolean
}

type Bend = { axis:T.Vector3, start:number, digger:boolean, angle:number }

// Just the upward-facing needles catch snow. Share the painted mesh across
// all snowy pines; warmer conifers keep their original green boughs.
export function frost(geometry:T.BufferGeometry) {
  const copy=geometry.clone()
  const {normal,position,color}=copy.attributes
  const paint=new T.Color(), ice=new T.Color(0xe1f5ff)
  for (let i=0;i<color.count;i++) {
    if (color.getX(i)>color.getY(i)) continue
    const dust=smoothstep(normal.getY(i),.36,.82)*smoothstep(position.getY(i),.14,.57)
    paint.fromBufferAttribute(color,i).lerp(ice,dust*.92)
    color.setXYZ(i,paint.r,paint.g,paint.b)
  }
  return copy
}

export function woodland(world:T.Group,ground:Pick<Surface,'sample'>) {
  const trees=new Map<T.Matrix4,TreeTarget>()
  const touching=new Set<TreeTarget>()
  const bends=new Map<TreeTarget,Bend>()
  const previous=new T.Vector3(), step=new T.Vector3(), offset=new T.Vector3()
  const right=new T.Vector3(), shakeAxis=new T.Vector3(), rotation=new T.Matrix4()
  const direction=new T.Vector3(), trunk=new T.Vector3()
  const effects=treeEffects(world,ground)
  let time=0, reduced=false, disturbances=0
  let shake:TreeTarget|undefined, shakeAt=0

  function add(root:T.Matrix4,family:Tree,lat:number,lon:number) {
    const origin=new T.Vector3().setFromMatrixPosition(root)
    const elevation=origin.length()-earth.radius
    const snowy=family==='conifer' && (lat>=60 || elevation>.39 || regionAt(lat,lon,0,elevation)==='taiga')
    trees.set(root,{family,origin,up:origin.clone().normalize(),height:root.getMaxScaleOnAxis(),crown:new T.Vector3(),snowy})
    return snowy
  }

  function disturb(tree:TreeTarget,tap:boolean) {
    const m=world.matrix.elements
    const side=tree.origin.dot(right.set(m[0],m[4],m[8]))>0 ? -1 : 1
    right.projectOnPlane(tree.up).normalize()
    if (tap) {
      shakeAxis.crossVectors(tree.up,right).normalize()
      effects.drop(tree,right,side,time)
    }
    if (++disturbances%4===0) effects.fly(tree,right,side,time)
  }

  function tap(tree:TreeTarget) {
    shake=tree
    shakeAt=time
    disturb(tree,true)
  }

  function update(now:number,position:T.Vector3,overview:number,explorer:Explorer,still:boolean,lowPower:boolean) {
    time=now
    reduced=still
    if (overview>0) {
      touching.clear()
      bends.clear()
      shake=undefined
      effects.clear()
      previous.setScalar(0)
      return
    }
    if (shake && time-shakeAt>.72) shake=undefined
    for (const [tree,bend] of bends) if (time-bend.start>1.65) bends.delete(tree)
    step.subVectors(position,previous).multiplyScalar(earth.radius)
    const distance=step.length()
    if (previous.lengthSq() && distance>1e-7) {
      step.divideScalar(distance)
      const digger=explorer==='digger'
      const release=digger ? .55 : .32
      // Sweep the body and scoop along actual travel, including a route's last
      // step. Compare on the sphere so high ground doesn't mask contact.
      for (const tree of trees.values()) {
        offset.subVectors(tree.up,previous).multiplyScalar(earth.radius)
        if (touching.has(tree)) {
          if (offset.lengthSq()<=release**2) continue
          touching.delete(tree)
        }
        const along=offset.dot(step)
        if (along<0) continue
        offset.addScaledVector(step,-along)
        const reach=.195**2-offset.lengthSq()
        if (reach<0 || along>distance+(digger ? .28 : .035)+Math.sqrt(reach)) continue
        touching.add(tree)
        // A glancing pass also pushes the tree out to the side. Leave room for
        // the crown on an uphill approach without lifting the hinge.
        direction.copy(step).addScaledVector(offset,3.2).projectOnPlane(tree.up).normalize()
        const axis=new T.Vector3().crossVectors(tree.up,direction)
        let angle=.35
        if (digger) {
          const ahead=direction.multiplyScalar(tree.height).add(tree.origin).normalize()
          const rise=earth.radius+ground.sample(ahead).elevation-tree.origin.length()
          angle=1.08-clamp(Math.atan2(rise,tree.height),0,.66)
        }
        bends.set(tree,{axis,start:time,digger,angle})
        disturb(tree,false)
      }
    }
    previous.copy(position)
    effects.update(time,reduced,lowPower)
  }

  function pose(root:T.Matrix4,bent:T.Matrix4) {
    const tree=trees.get(root)!
    const bend=bends.get(tree)
    if (bend) {
      const age=time-bend.start
      const lift=smoothstep(age,0,bend.digger ? .28 : .18)*(1-smoothstep(age,.54,1.65))
      const wobble=Math.max(0,age-.28)
      const settle=bend.digger ? .14*sin(wobble*22)*Math.exp(-5*wobble) : 0
      const angle=lift*(reduced ? .09 : bend.angle-settle)
      // Keep the crown's lower branches above the ground as the trunk tips.
      const flex=Math.max(0,angle-.38)
      bent.premultiply(rotation.makeRotationAxis(bend.axis,angle-flex)).setPosition(tree.origin)
      if (flex) {
        trunk.setFromMatrixColumn(bent,1).applyAxisAngle(bend.axis,flex)
        trunk.toArray(bent.elements,4)
      }
    }
    if (shake===tree) {
      const age=time-shakeAt
      const angle=reduced ? .055*sin(PI*age/.72) : .19*sin(24*age)*(1-smoothstep(age,.04,.72))
      bent.premultiply(rotation.makeRotationAxis(shakeAxis,angle)).setPosition(tree.origin)
    }
    tree.crown.set(tree.family==='palm' ? .115 : 0,tree.family==='palm' ? .8 : .65,0).applyMatrix4(bent)
    return tree
  }
  return {add,pose,tap,update}
}

// One local shower or fruit and one independent bird, shared by the whole forest.
function treeEffects(world:T.Group,ground:Pick<Surface,'sample'>) {
  const branch=new T.Group(), flight=new T.Group()
  const nut=new T.Group(), bird=new T.Group()
  const ball=new T.SphereGeometry(1,14,10)
  function oval(parent:T.Group,color:number,x:number,y:number,z:number,w:number,h:number,d:number) {
    const mesh=new T.Mesh(ball,new T.MeshStandardMaterial({color}))
    mesh.position.set(x,y,z)
    mesh.scale.set(w,h,d)
    parent.add(mesh)
    return mesh
  }
  const seed=oval(nut,0xe79836,0,0,0,1,1.22,1)
  const cap=oval(nut,0x673724,0,.65,0,1.15,.61,1.15)
  const stem=oval(nut,0x74442a,.09,1.36,0,.17,.42,.17)
  stem.rotation.z=-.36
  const eyes=[-.39,.39,0].map((x,i)=>oval(nut,0x452318,x,i===2 ? -.32 : .27,.87,.155,.155,.11))
  const spray=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshStandardMaterial(),15)
  const particle=new T.Object3D()
  spray.frustumCulled=false
  branch.add(nut,spray)

  oval(bird,0xffb044,0,0,0,.066,.047,.041)
  oval(bird,0x3288be,.048,.038,0,.043,.043,.04)
  oval(bird,0x162947,.068,.048,.033,.009,.009,.009)
  oval(bird,0xff982f,.093,.032,0,.026,.011,.013)
  oval(bird,0x236095,-.073,.015,0,.048,.012,.027).rotation.z=-.39
  const wing=oval(bird,0x2776af,0,0,.03,.066,.03,.014)
  flight.add(bird)
  world.add(branch,flight)
  const matrix=new T.Matrix4(), forward=new T.Vector3(), point=new T.Vector3()
  let released=0, airborne=0, height=0, side=1, palm=false, snow=false, petals=false
  function clear() {
    branch.visible=flight.visible=false
  }
  clear()
  function place(group:T.Group,tree:TreeTarget,right:T.Vector3) {
    group.visible=true
    group.position.copy(tree.origin)
    group.quaternion.setFromRotationMatrix(matrix.makeBasis(right,tree.up,forward.crossVectors(right,tree.up)))
  }
  function fly(tree:TreeTarget,right:T.Vector3,direction:number,now:number) {
    place(flight,tree,right)
    flight.position.copy(tree.crown)
    flight.scale.x=direction
    airborne=now
  }
  function drop(tree:TreeTarget,right:T.Vector3,direction:number,now:number) {
    place(branch,tree,right)
    released=now
    side=direction
    height=tree.height
    palm=tree.family==='palm'
    snow=tree.snowy
    petals=tree.family==='cherry'
    nut.visible=palm || tree.family==='oak'
    spray.visible=!nut.visible
    if (nut.visible) {
      seed.material.color.setHex(palm ? 0x9e572c : 0xe79836)
      seed.scale.y=palm ? 1.06 : 1.22
      cap.visible=stem.visible=!palm
      for (const eye of eyes) eye.visible=palm
    } else {
      const colors=(snow ? [0xfffefa,0xd6f2ff] : petals ? [0xffbdd9,0xff4684] : [0xc4db47,0x61ae46]).map(c=>new T.Color(c))
      for (let i=0;i<spray.instanceMatrix.count;i++) spray.setColorAt(i,colors[i%2])
      spray.instanceColor!.needsUpdate=true
    }
  }
  function fruit(age:number,reduced:boolean) {
    const fall=clamp(age/.54,0,1), roll=1-(1-clamp((age-.54)/1.05,0,1))**2
    const bounce=age<.54 || palm || reduced ? 0 : .13*Math.abs(sin((age-.54)*9))*Math.exp(-3*(age-.54))
    const radius=palm ? .067 : .052
    const x=side*(height*(palm ? .13 : .36)+(reduced ? .1 : .10*fall+roll*(palm ? .37 : .14)))
    const z=height*.35+.075
    point.set(x,0,z).applyQuaternion(branch.quaternion).add(branch.position).normalize()
    const surface=earth.radius+ground.sample(point).elevation+radius
    const floor=Math.sqrt(surface*surface-x*x-z*z)-branch.position.length()
    nut.position.set(x,lerp(height*(palm ? .78 : .63),floor,reduced ? 1 : fall*fall)+bounce,z)
    nut.rotation.z=-side*(reduced ? .38 : .24+fall*.56+roll*(palm ? 5.6 : 1.15))
    nut.scale.setScalar(radius*(1-smoothstep(age,1.58,1.95)))
  }
  function shower(age:number,reduced:boolean,lowPower:boolean) {
    spray.count=reduced ? 5 : lowPower ? 7 : snow || petals ? 15 : 8
    for (let i=0;i<spray.count;i++) {
      const u=clamp((age-i%4*.07)/(snow ? .99+.29*sin(i*11) : petals ? 1.42 : .91),0,1)
      const phase=i*2.4, drift=reduced ? .42 : u
      const a=phase+drift*(petals ? 4.6 : .9)
      const r=height*(.34+drift*(snow ? .36 : .82)+.12*cos(i*7))
      const size=(snow ? .022 : .039)*(1+.18*sin(phase))*(1-smoothstep(u,.65,1))*smoothstep(u,0,.09)
      particle.position.set(r*cos(a)+drift*.065,height*(.78+.18*sin(i*5)-.71*drift**2),r*sin(a)+.09)
      particle.rotation.set(a,phase,a*1.7)
      particle.scale.set(size,size*(snow ? .94 : .54),size*(snow ? .86 : .27))
      particle.updateMatrix()
      spray.setMatrixAt(i,particle.matrix)
    }
    spray.instanceMatrix.needsUpdate=true
  }
  function update(now:number,reduced:boolean,lowPower:boolean) {
    if (branch.visible) {
      const age=now-released
      if (age>=1.95) branch.visible=false
      else if (nut.visible) fruit(age,reduced)
      else shower(age,reduced,lowPower)
    }
    if (flight.visible) {
      const u=clamp((now-airborne)/1.45,0,1)
      flight.visible=u<1
      bird.position.set(reduced ? .18 : .04+.98*u,reduced ? .21 : .09+.77*u+.05*sin(12*u),.06)
      bird.scale.setScalar(smoothstep(u,0,.1)*(1-smoothstep(u,.72,1)))
      wing.rotation.z=reduced ? -.42 : -.31+.85*sin(37*u)
      wing.position.set(-.047*cos(wing.rotation.z),-.047*sin(wing.rotation.z),.037)
    }
  }
  return {drop,fly,update,clear}
}
