import * as T from 'three'
import { earth } from './world.ts'
import { snowPrint } from './moment-art.ts'
import type { Surface } from './surface.ts'
import type { DigSound } from './digging.ts'

const {smoothstep,lerp}=T.MathUtils
const up=new T.Vector3(0,1,0)
const down=new T.Vector3(0,-1,0)

export type MouseRig={
  body:T.Object3D, head:T.Object3D, tailBase:T.Object3D, pack:T.Object3D, straps:T.Object3D,
  limbs:{arm:T.Object3D,leg:T.Object3D,ear:T.Object3D,side:number}[],
}

function hold(t:number,a:number,b:number,c:number,d:number) {
  return smoothstep(t,a,b)*(1-smoothstep(t,c,d))
}

function sweep(t:number,striped:boolean,side:number) {
  const u=t-(side===1 ? .009 : 0)
  if (striped) return hold(u,.328,.466,.492,.617)
  return .91*hold(u,.324,.392,.4,.479)+hold(u,.48,.559,.566,.655)
}

function scrape(t:number,reduced:boolean) {
  const arc=reduced ? .28 : .79
  return hold(t,.12,.215,.43,.55)*(.62+arc*smoothstep(t,.215,.43))
    -hold(t,.5,.59,.805,.93)*(.62+arc*smoothstep(t,.59,.805))
}

export function snowPlay(model:T.Group,world:T.Group,ground:Pick<Surface,'sample'>,sound:DigSound) {
  const print=snowPrint(world,ground)
  const pose=new T.Quaternion(), point=new T.Vector3(), target=new T.Vector3()
  const home=new T.Vector3(), rotation=new T.Quaternion(), turn=new T.Quaternion()
  const armAngle=new T.Euler(), legAngle=new T.Euler()
  const inverse=new T.Matrix4()
  // Close the open underside of Stripes' hem when she reclines.
  const lining=new T.Mesh(new T.SphereGeometry(1,24,12),new T.MeshStandardMaterial({color:0xffedcd}))
  lining.scale.set(.183,.051,.151)
  lining.position.y=.049
  let gear:MouseRig|undefined, strapsVisible=true
  let p=0, before=0, heading=0, started=false

  function restore() {
    if (gear) {
      gear.pack.position.copy(home)
      gear.pack.quaternion.copy(rotation)
      gear.straps.visible=strapsVisible
      gear=undefined
    }
    lining.visible=false
  }

  function update(frame:T.Quaternion,dt:number,following:boolean,progress:number,yaw:number,driving:boolean,reduced:boolean) {
    print.update(dt,following)
    before=p
    p=progress
    if (!p) {
      if (before) restore()
      started=false
      return
    }
    pose.copy(frame)
    const facing=driving ? Math.PI : 0
    const delta=Math.atan2(Math.sin(facing-yaw),Math.cos(facing-yaw))
    heading=reduced ? yaw : yaw+delta*hold(p,0,.123,.89,1)
    model.rotation.y=heading+(driving ? scrape(p,reduced) : 0)
  }

  // Subdivide a slow frame along the same arcs as the joints. Never draw a
  // chord between sweeps, or finish a stroke after steering interrupted it.
  function stroke(from:number,to:number,yaw:number,touch:(t:number)=>void) {
    if (p<from || before>=to) return
    if (!started) {
      print.start(pose,yaw)
      started=true
    }
    const a=Math.max(before,from), b=Math.min(p,to)
    const count=Math.ceil((b-a)*240)
    for (let i=0;i<count;i++) touch(lerp(a,b,(i+1)/count))
  }
  function crunch(at:number) {
    if (before<at && p>=at && p-at<.08) sound('snow',false,point.copy(up).applyQuaternion(pose))
  }
  function height(x:number,z:number,yaw:number) {
    point.set(x,earth.radius,z).applyAxisAngle(up,yaw).normalize().applyQuaternion(pose)
    const radius=earth.radius+ground.sample(point).elevation
    return Math.sqrt(radius*radius-x*x-z*z)-model.position.y
  }

  function stow(rig:MouseRig,striped:boolean,amount:number) {
    const {body,pack,straps}=rig
    if (!gear) {
      gear=rig
      strapsVisible=straps.visible
      home.copy(pack.position)
      rotation.copy(pack.quaternion)
    }
    straps.visible=strapsVisible && amount<.08
    const scale=body.parent!.scale.x
    const x=striped ? -.495 : .505, z=.078
    const y=height(x,z,heading)/scale+(striped ? .077 : .098)
    // The joint stays on the rig. Invert the rocking torso so the gear
    // rests in the snow instead of following the shoulder underground.
    body.updateMatrix()
    inverse.copy(body.matrix).invert()
    target.set(x/scale,y,z/scale).applyMatrix4(inverse)
    pack.position.lerpVectors(home,target,amount)
    pack.position.z-=.095*Math.sin(Math.PI*amount)
    turn.copy(body.quaternion).invert()
    pack.quaternion.setFromAxisAngle(up,striped ? -2.87 : 1.42).premultiply(turn).slerp(rotation,1-amount)
  }

  function mouse(rig:MouseRig,striped:boolean,reduced:boolean) {
    const {body,head,limbs,tailBase}=rig
    const sit=hold(p,.098,.214,.862,.965)
    const lie=hold(p,reduced ? .169 : .198,.301,.68,reduced ? .818 : .797)
    const aside=hold(p,.088,.195,.856,.95)
    const admire=hold(p,.744,.785,.811,.852)
    const brush=hold(p,.792,.836,.851,.897)
    const side=striped ? -1 : 1
    const carry=hold(p,.059,.132,.19,.25)+hold(p,.856,.899,.94,.987)
    const strength=reduced ? .36 : 1
    const scale=body.parent!.scale.x
    const resting=.112+height(0,-.36,heading)/scale
    const contact=hold(p,.265,.315,.678,.756)
    if (striped && lie>.15) {
      if (!lining.parent) body.add(lining)
      lining.visible=true
    } else lining.visible=false
    body.position.y=lerp(lerp(body.position.y,.067,sit),resting,lie)
    body.rotation.x=lerp(body.rotation.x,-.12,sit)-1.441*lie
    body.rotation.y+=side*.69*admire*strength
    body.rotation.z-=side*.24*carry*strength
    head.rotation.x+=.635*lie+.19*carry+.55*admire+.16*brush
    head.rotation.y=lerp(head.rotation.y,side*(.56*carry+1.23*admire-.09*lie),sit)
    head.rotation.z+=side*strength*(.13*admire-.084*brush)
    tailBase.position.y=lerp(tailBase.position.y,.05,sit)
    tailBase.rotation.x=lerp(tailBase.rotation.x,.51,sit)
    stow(rig,striped,aside)
    const fold=1.39*sit+.05*lie
    for (const limb of limbs) {
      const {arm,ear,leg}=limb
      const reach=side===limb.side ? carry : 0
      const wipe=brush*(limb.side===side ? 1 : .95)
      arm.rotation.x=lerp(arm.rotation.x,-.24*wipe,sit)
      arm.rotation.z=lerp(arm.rotation.z,limb.side*(.48+2.48*wipe),sit)
      arm.scale.y+=.31*wipe
      if (reach) {
        target.subVectors(rig.pack.position,arm.position)
        target.y+=striped ? .075 : .04
        arm.scale.y=lerp(arm.scale.y,T.MathUtils.clamp(target.length()/.245,.85,1.32),reach)
        arm.quaternion.slerp(turn.setFromUnitVectors(down,target.normalize()),reach)
      }
      ear.rotation.x+=.19*lie-.39*wipe
      leg.position.y+=.257*(Math.cos(fold)-1)+.038*Math.sin(fold)
      leg.rotation.x-=fold
    }

    function limbsAt(t:number,pressure?:number) {
      for (const {side,arm,leg} of limbs) {
        const wave=sweep(t,striped,side)*(reduced ? .57 : 1)
        const heel=sweep(t-.012,striped,-side)*(reduced ? .56 : 1)
        const wiggle=striped && !reduced && side===1 ? hold(t,.606,.624,.658,.675)*Math.sin((t-.61)*165) : 0
        const angle=.49+1.97*wave
        const spread=.09+.94*heel+.09*wiggle
        // Let the paw skim the surface even as its arm passes horizontal.
        armAngle.set(0,side*Math.asin(.34/Math.sin(angle)),side*angle)
        legAngle.set(-1.44-.107*wiggle,0,side*spread)
        if (pressure===undefined) {
          arm.rotation.z=lerp(arm.rotation.z,armAngle.z,contact)
          arm.rotation.y=lerp(arm.rotation.y,armAngle.y,contact)
          leg.rotation.z=legAngle.z*contact
          leg.rotation.x=lerp(leg.rotation.x,legAngle.x,contact)
          leg.position.y-=.03*(1-Math.cos(spread))*contact
          if (reduced || t<.322 || t>.674) continue
          if (Math.abs(wave-sweep(t-.006,striped,side))>.012) {
            point.set(0,-.25,0).applyEuler(armAngle).add(arm.position)
            print.powder(point.x*scale,-point.y*scale,t*19,side)
          }
          if (Math.abs(heel-sweep(t-.018,striped,-side))>.012 || Math.abs(wiggle)>.18) {
            point.set(0,-.225,0).applyEuler(legAngle).add(leg.position)
            print.powder(point.x*scale,point.z*scale,t*22,side)
          }
          continue
        }
        for (const reach of [.105,.174,.244]) {
          point.set(0,-reach,0).applyEuler(armAngle).add(arm.position)
          print.press(point.x*scale,-point.y*scale,.054,pressure*(reach>.2 ? 1 : .74))
        }
        for (const reach of [.115,.17,.225]) {
          point.set(0,-reach,0).applyEuler(legAngle).add(leg.position)
          print.press(point.x*scale,point.z*scale,.05,pressure*(reach>.2 ? .98 : .68))
        }
      }
    }

    function trace(t:number) {
      const shoulders=smoothstep(t,.285,.304), weight=smoothstep(t,.301,.322)
      print.press(0,-.34*scale,.142*scale,shoulders)
      if (!weight) return
      print.press(0,-.529*scale,.124*scale,weight*.91)
      print.press(0,-.182*scale,.139*scale,weight*.83)
      print.press(0,-.066*scale,.163*scale,weight*.84)
      for (const {side} of limbs) {
        print.press(side*.146*scale,-.619*scale,.078*scale,weight*.64)
      }
      limbsAt(t,weight*(striped || t>.48 ? 1 : .79))
    }
    stroke(.285,.678,heading,trace)
    limbsAt(p)
    crunch(.303)
    crunch(striped ? .403 : .37)
    crunch(striped ? .568 : .523)
    print.finish()
  }

  function digger(boom:T.Object3D,scoop:T.Object3D,reduced:boolean) {
    const down=hold(p,.154,.215,.43,.489)+hold(p,.534,.59,.805,.862)
    const raise=hold(p,.01,.13,.88,1)
    const strength=reduced ? .38 : 1
    const yaw=heading-Math.PI
    const floor=height(0,.41,model.rotation.y)
    // Solve the bite from the actual tooth height, including chassis pitch.
    const rest=boom.rotation.x, curl=scoop.rotation.x
    boom.rotation.x=0
    scoop.rotation.x=0
    scoop.localToWorld(point.set(0,-.093,.158))
    const bite=T.MathUtils.clamp((point.y-model.position.y-floor)/.425,-.14,.3)
    boom.rotation.x=bite
    const reach=model.worldToLocal(scoop.localToWorld(point.set(0,-.093,.158))).z
    boom.rotation.x=lerp(lerp(rest,-.51*strength,raise),bite,down)
    scoop.rotation.x=lerp(curl,.36*strength,raise)*(1-down)
    function trace(t:number) {
      const side=t<.5 ? 1 : -1
      const angle=Math.PI+scrape(t,reduced)
      const u=smoothstep(t,side===1 ? .215 : .59,side===1 ? .43 : .805)
      for (let j=-2;j<=2;j++) {
        point.set(j*.081,0,reach).applyAxisAngle(up,angle)
        print.press(point.x,point.z,.053,.91)
      }
      point.set(side*.216,0,reach).applyAxisAngle(up,angle)
      print.press(point.x,point.z,.082,.4+.6*u,true)
    }
    stroke(.215,.43,yaw,trace)
    stroke(.59,.805,yaw,trace)
    if (!reduced && down===1) {
      const side=p<.5 ? 1 : -1
      point.set(side*.208,0,reach).applyAxisAngle(up,Math.PI+scrape(p,reduced))
      print.powder(point.x,point.z,p*15,-side)
    }
    crunch(.22)
    crunch(.595)
    print.finish()
  }
  return {update,mouse,digger,restore}
}
