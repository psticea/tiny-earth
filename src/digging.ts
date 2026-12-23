// Hold a patch to discover what comes up. The ring invites a steady touch;
// follow the load to see how a second scoop changes the same patch, or try
// another surface. Short taps still travel, steering puts everything down.
import * as T from 'three'
import { earth, type Explorer } from './world.ts'
import type { DigMaterial, Surface } from './surface.ts'
import type { Gestures } from './gestures.ts'
import { digApproach } from './travel.ts'
import { hollows, hollowLifetime } from './hollows.ts'
import { fallingLoad } from './falling-load.ts'

const {smoothstep,lerp,clamp}=T.MathUtils
const up=new T.Vector3(0,1,0)
export type DigSound=(material:DigMaterial,pouring:boolean,spot:T.Vector3)=>void
export type DigImpact=(spot:T.Vector3,material:DigMaterial)=>boolean
export type DigPose={
  age:number, reach:number, lift:number, swing:number, tip:number, distance:number, surface:number, water:boolean
  parkUntil?:number
}

export function digging(world:T.Group,ground:Pick<Surface,'sample'>,sound:DigSound,impact?:DigImpact) {
  const pits=hollows(world,ground)
  const load=fallingLoad(world,ground)
  const local=new T.Vector3(),origin=new T.Vector3(),destination=new T.Vector3()
  const inverse=new T.Quaternion()
  let action:{spot:T.Vector3,material:DigMaterial,explorer:Explorer}|undefined
  let hollow:ReturnType<typeof pits.cut>
  let touched=false, tipped=false, revealed=false
  function start(spot:T.Vector3,explorer:Explorer) {
    action={spot,explorer,material:ground.sample(spot).material}
    touched=tipped=revealed=false
    hollow=undefined
  }
  function update(pose:T.Quaternion,yaw:number,gestures:Gestures,dt:number,time:number,following:boolean,moving:boolean) {
    load.hide()
    if (!following || moving || gestures.current!=='dig') action=undefined
    const age=gestures.age+dt
    if (!action) {
      pits.update(time,undefined,0,following)
      return
    }
    const {spot,material,explorer}=action
    const sample=ground.sample(spot)
    if (!touched && age>=.4) {
      if (sample.material!==material || !digApproach(pose,spot,ground.sample,explorer,true)) {
        gestures.interrupt()
        action=undefined
        pits.update(time,undefined,0,following)
        return
      }
      touched=true
      revealed=impact?.(spot,material) ?? false
      if (!revealed) {
        if (material!=='water') hollow=pits.cut(spot,pose,yaw,material,time-age+.4)
        sound(material,false,spot)
      }
    }
    if (!tipped && age>=1.24 && !revealed) {
      tipped=true
      sound(material,true,hollow?.pile ?? spot)
    }
    pits.update(time,hollow,smoothstep(age,1.24,1.64),following)
    inverse.copy(pose).invert()
    origin.copy(spot).multiplyScalar(earth.radius+sample.elevation).applyQuaternion(inverse)
    const drop=hollow?.pile ?? spot
    destination.copy(drop).multiplyScalar(earth.radius+ground.sample(drop).elevation+.008).applyQuaternion(inverse)
    local.copy(destination).applyAxisAngle(up,-yaw)
    const angle=hollow ? clamp(Math.atan2(local.x,local.z),-.91,.91) : 0
    destination.y+=hollow ? .058+.054*hollow.heap : 0
    const release=1-smoothstep(age,1.53,1.88)
    return {
      age,water:material==='water',reach:smoothstep(age,0,.4)*release,
      parkUntil:hollow && tipped ? hollow.start+hollowLifetime : undefined,
      lift:smoothstep(age,.5,.88)*release,
      swing:angle*smoothstep(age,.75,1.13)*release,
      tip:smoothstep(age,1.04,1.31)*release,
      distance:Math.hypot(origin.x,origin.z),surface:origin.y,
    }
  }
  function show(pose:T.Quaternion,dig:DigPose,reduced:boolean,hand:T.Object3D,other?:T.Object3D) {
    if (!action || !touched) return
    load.draw(pose,dig.age,action.material,origin,destination,reduced,hand,other)
  }
  function state() {
    if (action) return {material:action.material,touched,tipped,level:hollow?.level ?? 0,heap:hollow?.heap ?? 0}
  }
  return {start,update,show,state}
}

const target=new T.Vector3(), inverseBody=new T.Matrix4()
// Both sewn arms point down their local -Y axis. Solve for each mitten in
// the tilted body's frame so the handful stays between them, even afloat.
export function scoopPaws(dig:DigPose,model:T.Group,body:T.Object3D,head:T.Object3D,
  limbs:{side:number,arm:T.Object3D,leg:T.Object3D,ear:T.Object3D}[],floating:number,reduced:boolean) {
  const {age,reach,lift,swing,tip,distance,surface}=dig
  const kneel=(reach-.76*lift)*(1-floating)
  const dip=reach-lift
  const scrape=smoothstep(age,.38,.57)
  body.position.y-=.146*kneel
  model.position.y+=.11*floating*lift
  body.rotation.x=lerp(body.rotation.x,.82-.52*lift-.63*floating*(1-lift)+.1*tip,reach)
  body.rotation.y=swing
  body.rotation.z=-.16*swing
  head.rotation.x=lerp(head.rotation.x,-.24+.42*lift+.14*tip,reach)
  head.rotation.y=lerp(head.rotation.y,.17*swing,reach)
  body.updateMatrix()
  inverseBody.copy(body.matrix).invert()
  const waterline=surface-model.position.y
  const raised=Math.max(reduced ? .31 : .405,waterline+(reduced ? .195 : .3))
  const height=lerp(waterline+.02,raised,lift)-.069*tip
  for (const {side,arm,leg,ear} of limbs) {
    leg.rotation.x+=1.24*kneel
    leg.position.y-=.15*kneel
    ear.rotation.x+=.31*dip-.18*lift
    const spread=.102-.047*scrape+.041*tip
    target.set(side*spread,height,lerp(distance+.025-.09*scrape,.337+.038*tip,lift))
      .applyAxisAngle(up,swing).applyMatrix4(inverseBody).sub(arm.position)
    const length=target.length()
    arm.rotation.x=lerp(arm.rotation.x,Math.atan2(-target.z,-target.y),reach)
    arm.rotation.z=lerp(arm.rotation.z,Math.asin(clamp(target.x/length,-1,1)),reach)
    arm.scale.y=lerp(arm.scale.y,clamp(length/.25,.79,1.54),reach)
  }
}
