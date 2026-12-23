import * as T from 'three'
import { earth } from './world.ts'
import { normal } from './travel.ts'
import { isAutumnTree } from './autumn.ts'
import { momentProps, snowPrint } from './moment-art.ts'
import type { Gestures, QuietMoment } from './gestures.ts'
import type { Surface } from './surface.ts'

const {lerp,smoothstep}=T.MathUtils
const woods=earth.woods.filter(isAutumnTree).map(tree=>normal(tree.lat,tree.lon))
const trees=earth.woods.map(tree=>normal(tree.lat,tree.lon))
const reach=Math.cos(.48/earth.radius)
const clearance=Math.cos(.35/earth.radius)

// Only probe at a quiet stop. A cold peak isn't a snowfield, and an
// ocean view doesn't necessarily put a sandy patch within reach.
export function momentSite(ground:Pick<Surface,'sample'>,pose:T.Quaternion,spot:T.Vector3):QuietMoment|undefined {
  const center=new T.Vector3(0,1,0).applyQuaternion(pose)
  const here=ground.sample(center)
  if (here.depth) return
  const probe=new T.Vector3()
  function sample(x:number,z:number) {
    return ground.sample(probe.set(x,earth.radius,z).normalize().applyQuaternion(pose))
  }
  if (Math.abs(center.y)>.95 || here.elevation>.43) {
    for (let i=0;i<12;i++) {
      const angle=i*Math.PI/6
      const patch=sample(.52*Math.cos(angle),.52*Math.sin(angle)-.2)
      if (patch.depth || Math.abs(patch.elevation-here.elevation)>.075) return
    }
    return 'angel'
  }
  if (woods.some(tree=>tree.dot(center)>=reach)) return 'leaf'
  if (here.elevation>.16 || Math.abs(center.y)>.84) return
  for (const side of [1,-1]) {
    const patch=sample(side*.38,.12)
    if (!patch.beach || Math.abs(patch.elevation-here.elevation)>.075) continue
    if (trees.some(tree=>tree.dot(probe)>clearance)) continue
    for (let i=0;i<8;i++) {
      const angle=i*Math.PI/4
      if (sample(.38*side+.55*Math.cos(angle),.12+.55*Math.sin(angle)).depth>.76) {
        spot.set(.38*side,earth.radius+patch.elevation+.065,.12)
        return 'shell'
      }
    }
  }
}

type MouseRig={
  body:T.Object3D, head:T.Object3D, tailBase:T.Object3D,
  limbs:{arm:T.Object3D,leg:T.Object3D,ear:T.Object3D,side:number}[],
}

function windowAt(t:number,a:number,b:number,c:number,d:number) {
  return smoothstep(t,a,b)*(1-smoothstep(t,c,d))
}

export function landscapeGestures(model:T.Group,world:T.Group,ground:Surface,gestures:Gestures) {
  const {prop,visitor,shellMap,leafMap}=momentProps(model)
  const print=snowPrint(world,ground)
  const spot=new T.Vector3()
  // The open hem is normally seen from above. Close it in matching cotton
  // when Stripes is lying down and the camera can see its underside.
  const lining=new T.Mesh(new T.SphereGeometry(1,24,12),new T.MeshStandardMaterial({color:0xffedcd}))
  lining.scale.set(.186,.049,.15)
  lining.position.y=.044
  let angel=0, shell=0, crab=0, leaf=0, side=1, poseWeight=0, lift=0
  function update(pose:T.Quaternion,yaw:number,dt:number,following:boolean,digger:boolean,reduced:boolean) {
    angel=gestures.progress('angel')
    shell=gestures.progress('shell')
    crab=gestures.progress('crab')
    leaf=gestures.progress('leaf')
    const p=angel || shell || crab || leaf
    print(pose,angel,digger,dt,following,reduced)
    prop.visible=visitor.visible=lining.visible=false
    if (!p) return
    side=shell || crab ? Math.sign(spot.x) : Math.sin(yaw)>=0 ? 1 : -1
    poseWeight=windowAt(p,0,.23,.78,1)
    lift=windowAt(shell,.23,.44,.63,.81)
    const inspection=digger ? (crab ? 1.85 : 1.26) : (leaf ? .43 : -.28)
    const facing=angel ? (digger ? Math.PI : 0) : side*inspection
    const delta=Math.atan2(Math.sin(facing-yaw),Math.cos(facing-yaw))
    model.rotation.y+=delta*poseWeight*(reduced ? .11 : 1)
    if (reduced && !digger && Math.cos(yaw)<0) side=-side
    if (angel && digger && !reduced) {
      const sweep=smoothstep(angel,.22,.4)-2*smoothstep(angel,.4,.67)+smoothstep(angel,.67,.84)
      model.rotation.y+=1.27*sweep
    }
  }

  function accent(joint:T.Object3D,digger:boolean,reduced:boolean) {
    const p=shell || crab || leaf
    prop.visible=true
    prop.material.map=leaf ? leafMap : shellMap
    prop.material.opacity=windowAt(p,.01,.14,.87,1)
    prop.scale.setScalar(leaf ? .235 : .207)
    if (digger) prop.position.set(0,.043,.105)
    else prop.position.set(0,-.252,0)
    joint.localToWorld(prop.position)
    if (leaf) {
      const down=1-smoothstep(p,.02,.39), away=smoothstep(p,.65,1)
      const drift=reduced ? 0 : down+away
      prop.position.x+=side*(drift*.13*Math.sin(p*18)+away*(reduced ? 0 : .31))
      prop.position.y+=(digger ? .022 : .082)+(reduced ? 0 : .66*down-.55*away)
      prop.material.rotation=side*(.33+drift*Math.sin(p*14))
    } else {
      if (!digger) {
        prop.position.y+=.021
        prop.position.z+=.059
        prop.position.x+=side*.029
      }
      // With reduced motion, fade in at the paw or scoop instead of
      // carrying the shell across the screen from a different heading.
      if (shell && reduced) prop.material.opacity=windowAt(shell,.24,.38,.71,.85)
      const carry=reduced ? 1 : windowAt(shell,.23,.28,.76,.81)
      prop.position.lerp(spot,crab ? 1 : 1-carry)
      prop.material.rotation=side*(.18-lift*(digger ? .73 : .38))
    }
    model.worldToLocal(prop.position)
    if (crab) {
      const peek=windowAt(crab,.27,.44,.67,.81)
      visitor.visible=peek>0
      visitor.position.copy(spot)
      visitor.position.x+=side*.107*peek
      visitor.position.y+=.047*peek
      visitor.position.z+=.045
      model.worldToLocal(visitor.position)
      visitor.material.rotation=reduced ? 0 : .14*Math.sin(crab*25)
      visitor.scale.setScalar(.218*peek)
    }
  }

  function mouse({body,head,tailBase,limbs}:MouseRig,striped:boolean,reduced:boolean) {
    if (angel) {
      const lie=windowAt(angel,.08,.3,.74,.97)
      const beat=smoothstep(angel,.28,.75)*(striped ? 2 : 4)*Math.PI
      const sweep=.5-.5*Math.cos(beat)
      if (striped && !reduced && lie>0) {
        if (!lining.parent) body.add(lining)
        lining.visible=true
      }
      body.position.y=lerp(body.position.y,reduced ? .2 : .128,lie)
      body.rotation.x-=lie*(reduced ? .12 : 1.5)
      head.rotation.x+=lie*(reduced ? -.12 : .61)
      head.rotation.y=lerp(head.rotation.y,striped ? -.13 : .085,lie)
      if (!reduced) tailBase.position.y-=.15*lie
      for (const {side,arm,leg,ear} of limbs) {
        const spread=reduced ? .76 : .61+1.59*sweep
        arm.rotation.z=lerp(arm.rotation.z,side*spread,lie)
        ear.rotation.x+=.26*lie
        if (!reduced) {
          arm.rotation.y=side*.33*lie
          leg.position.y=lerp(leg.position.y,.135,lie)
          leg.position.z-=.038*lie
          leg.rotation.x-=1.15*lie
          leg.rotation.z=side*(.07+.79*sweep)*lie
        }
      }
      return
    }
    if (!shell && !crab && !leaf) return
    const p=shell || crab || leaf
    const hold=striped ? windowAt(p,.32,.52,.66,.86) : windowAt(p,.26,.42,.58,.77)
    const bend=poseWeight*(1-lift)*(leaf ? 0 : crab ? .52 : 1)
    const strength=reduced ? .24 : 1
    body.position.y-=.16*bend*strength
    body.rotation.z-=side*strength*(.31*bend+(striped ? .13 : .04)*hold)
    head.rotation.x+=.45*bend*strength-.13*hold+(leaf ? .26*hold : 0)
    head.rotation.y=lerp(head.rotation.y,side*(leaf ? .65 : .34+.74*bend),poseWeight*strength)
    head.rotation.z-=side*hold*(striped ? .36 : .22)
    for (const limb of limbs) {
      const {arm,leg,ear}=limb
      leg.rotation.x-=1.13*bend*strength
      leg.position.y-=.13*bend*strength
      if (limb.side===side) {
        const catchLeaf=windowAt(leaf,.09,.36,.67,.91)
        const angle=leaf ? .7+1.4*catchLeaf-.49*hold : crab ? .97-.33*hold : .95+2.02*lift
        arm.rotation.z=lerp(arm.rotation.z,side*(reduced ? .75+.35*hold : angle),poseWeight)
        arm.rotation.x=lerp(arm.rotation.x,leaf ? -.76 : .16*lift,poseWeight)
        arm.scale.y+=.23*poseWeight-.22*lift
        ear.rotation.x-=hold*(striped ? .25 : .42)
        accent(arm,false,reduced)
      } else {
        arm.rotation.z-=side*(striped ? .13 : .46)*poseWeight*strength
        arm.rotation.x-=hold*(striped ? 1.42 : .57)*strength
      }
    }
  }

  function digger(boom:T.Object3D,scoop:T.Object3D,reduced:boolean) {
    if (!angel && !shell && !crab && !leaf) return
    const strength=reduced ? .28 : 1
    const tip=windowAt(leaf,.55,.73,.78,.95)
    const raise=leaf ? .78*poseWeight : crab ? .38*poseWeight : 1.23*lift-.13*poseWeight
    boom.rotation.x=-raise*strength
    scoop.rotation.x=(.69*raise+.7*tip-.41*windowAt(shell,.44,.54,.59,.68))*strength
    if (!angel) accent(scoop,true,reduced)
  }
  return {update,mouse,digger,site:(pose:T.Quaternion)=>momentSite(ground,pose,spot)}
}
