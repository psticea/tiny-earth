import * as T from 'three'
import { earth, type Encounter, type Explorer, type Mouse } from './world.ts'
import type { Surface } from './surface.ts'
import type { Region } from './regions.ts'
import { Gestures } from './gestures.ts'
import { kissCue, pawCue } from './mouse-cues.ts'
import { dressMouse } from './fabric.ts'
import { bindDigger } from './digger.ts'
import { diggerMarks } from './digger-marks.ts'
import { waterTrails } from './water.ts'
import { swellAt } from './materials.ts'
import { groundContact, pawPrint } from './ground-contact.ts'
import { digging, scoopPaws, type DigImpact, type DigSound } from './digging.ts'
import { landscapeGestures } from './landscape-gestures.ts'
import { picnicBlanket } from './blanket.ts'
import { magnifyingGlass } from './magnifier.ts'

const { lerp, damp, smoothstep } = T.MathUtils
const up = new T.Vector3(0,1,0)

function breath() {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=48
  const ctx=canvas.getContext('2d')!
  const cloud=ctx.createRadialGradient(24,24,0,24,24,24)
  cloud.addColorStop(0,'#ffffff')
  cloud.addColorStop(.55,'#f4fcffab')
  cloud.addColorStop(1,'#eefaff00')
  ctx.fillStyle=cloud
  ctx.fillRect(0,0,48,48)
  const mist=new T.Sprite(new T.SpriteMaterial({ map:new T.CanvasTexture(canvas),color:0xd9f6ff,depthWrite:false }))
  mist.visible=false
  return mist
}

function pulse(p:number) {
  return smoothstep(p,0,.25)*(1-smoothstep(p,.68,1))
}

// Look for a shore in reach of a head turn. A river, narrow channel or
// inland viewpoint with distant water isn't an ocean view.
export function oceanBearing(ground:Pick<Surface,'sample'>,pose:T.Quaternion,yaw:number) {
  const point=new T.Vector3()
  // A tiny island can be dry under her feet but not under her seated body.
  for (let i=0;i<8;i++) {
    const angle=yaw+i*Math.PI/4
    point.set(.18*Math.sin(angle),earth.radius,.18*Math.cos(angle)).normalize().applyQuaternion(pose)
    if (ground.sample(point).depth>0) return
  }
  for (const offset of [0,-.65,.65,-1.3,1.3,-1.8,1.8]) {
    const angle=yaw+offset
    const depth=(distance:number)=>ground.sample(point.set(
      Math.sin(angle)*distance,earth.radius,Math.cos(angle)*distance).normalize().applyQuaternion(pose)).depth
    if (depth(.54)>.25 && depth(1.15)>.76) return offset
  }
}

function tracks(world: T.Group) {
  const ring = new T.RingGeometry(.95,1,36).rotateX(-Math.PI / 2)
  const print = new T.CircleGeometry(1,12).rotateX(-Math.PI / 2)
  const paw = pawPrint()
  const pool = Array.from({length: 24}, () => {
    const mesh = new T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>(print, new T.MeshBasicMaterial({ transparent:true, depthWrite:false }))
    mesh.visible = false
    world.add(mesh)
    return { mesh, age: 0, small: false, opacity:0 }
  })
  let next = 0
  return {
    leave(pose: T.Quaternion, offset: T.Vector3, yaw: number, ripple: boolean, wet: boolean, small=false, mud=0) {
      const mark = pool[next++ % pool.length]
      mark.age = 0
      mark.small = small
      const { mesh } = mark
      mesh.geometry = ripple ? ring : mud ? paw : print
      mesh.material.opacity = mark.opacity = ripple ? .88 : mud ? .91*mud : .53
      if (ripple) mesh.scale.setScalar(small ? .057 : .13)
      else if (mud) mesh.scale.setScalar(1)
      else mesh.scale.set(.036,1,.061)
      mesh.material.color.set(ripple ? 0xfffcec : mud ? 0x633317 : wet ? 0x225f6a : 0x925e39)
      mesh.position.copy(offset).applyQuaternion(pose)
      mesh.quaternion.copy(pose)
      mesh.rotateY(yaw)
      mesh.visible = true
    },
    update(dt: number,moving:boolean) {
      for (const mark of pool) {
        const { mesh } = mark
        if (!mesh.visible) continue
        const ripple = mesh.geometry === ring
        mark.age += dt*(moving && ripple && !mark.small ? 4 : 1)
        const u = mark.age / (ripple ? 1.2 : 3)
        mesh.visible = u < 1
        mesh.material.opacity = mark.opacity * (1-u)
        if (ripple) mesh.scale.setScalar(mark.small ? .057+u*.24 : .13+u*.38)
      }
    },
  }
}

function bind(model:T.Group,name:Mouse) {
  dressMouse(model,name)
  function joint(id: string) {
    const node=model.getObjectByName(id)
    if (!node) throw new Error(`Missing ${name} joint: ${id}`)
    return node
  }
  const limbs = [-1,1].map(side => ({
    side, arm: joint(`Arm${side}`), leg: joint(`Leg${side}`), ear: joint(`Ear${side}`),
  }))
  const tail=Array.from({length:6},(_,i)=>joint(`Tail${i}`))
  const pack=joint('Pack')
  return {
    model,limbs,tail,body:joint('Body'),head:joint('Head'),pack,packY:pack.position.y,straps:joint('Straps'),tailBase:joint('Tail'),
    knot:name==='mouse' ? joint('Knot') : undefined,
    mirror:name==='stripes' ? joint('Mirror') : undefined,
  }
}

export function rig(model:T.Group, explorers:Record<Explorer,T.Group>, world:T.Group, ground:Surface,
  onDig:DigSound,onDigImpact?:DigImpact) {
  const outfits={mouse:bind(explorers.mouse,'mouse'),stripes:bind(explorers.stripes,'stripes'),
    digger:bindDigger(explorers.digger,ground)}
  let active:typeof outfits[Explorer]=outfits.mouse
  const accents=new T.Group()
  const sprayTarget=new T.Group()
  model.add(accents,sprayTarget)
  const cue=pawCue(accents)
  const kissHeart=kissCue(accents)
  const marks = tracks(world)
  const dirt=diggerMarks(world,ground)
  const water=waterTrails(world,ground)
  const contactEffects=groundContact(world,ground,[...outfits.mouse.limbs,...outfits.stripes.limbs],outfits.digger.wheels)
  const scoop=digging(world,ground,onDig,onDigImpact)
  const foot = new T.Vector3(), normal = new T.Vector3()
  let yaw = Math.PI, target = yaw, step = 0, wake = 0, wet = 0, stride = 0, floating = 0
  let snow=0, brushed=0, gaze=0, gazeTime=0, shake=0, swam=false, balance=0
  const gestures=new Gestures()
  const moments=landscapeGestures(model,world,ground,gestures,onDig)
  const picnic=picnicBlanket(model,ground)
  const magnify=magnifyingGlass(model,ground)
  const mist=breath()
  const yawn=new T.Mesh(new T.SphereGeometry(1,10,6),new T.MeshStandardMaterial({color:0x783c38}))
  yawn.position.set(0,.018,.217)
  yawn.rotation.x=.54
  yawn.visible=false
  let waveSide=1, patRings=0
  const tapPoint=new T.Vector3()
  const ray=new T.Raycaster(), pointer=new T.Vector2()
  function gearHit(camera:T.Camera,canvas:HTMLCanvasElement,x:number,y:number) {
    if ('wheels' in active || !active.pack.visible) return false
    const {pack,model}=active
    const rect=canvas.getBoundingClientRect()
    pointer.set(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height)
    // A projected pack can be hidden behind the mouse when she faces us.
    function frontPart() {
      ray.setFromCamera(pointer,camera)
      return ray.intersectObject(model).find(({object})=>object.visible && object.parent?.visible)?.object.parent
    }
    const part=frontPart()
    if (part===pack) return true
    if (part && part!==active.body) return false
    tapPoint.set(0,active===outfits.stripes ? .035 : 0,0).applyMatrix4(pack.matrixWorld).project(camera)
    if (Math.hypot((tapPoint.x-pointer.x)*rect.width/2,(tapPoint.y-pointer.y)*rect.height/2)>22) return false
    pointer.set(tapPoint.x,tapPoint.y)
    return frontPart()===pack
  }
  function hit(camera:T.Camera,canvas:HTMLCanvasElement,x:number,y:number) {
    const rect=canvas.getBoundingClientRect()
    function near(joint:T.Object3D, lift:number, radius:number, xOffset=0, zOffset=0) {
      tapPoint.set(xOffset,lift,zOffset).applyMatrix4(joint.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
      const pixels=rect.height*camera.projectionMatrix.elements[5]/(-2*tapPoint.z)
      tapPoint.applyMatrix4(camera.projectionMatrix)
      const dx=x-rect.left-(1+tapPoint.x)*rect.width/2
      const dy=y-rect.top-(1-tapPoint.y)*rect.height/2
      return Math.hypot(dx,dy)<=Math.max(22,pixels*radius)
    }
    if ('wheels' in active) {
      const {body,wheels,scoop}=active
      return near(body,.39,.18,0,-.052) || near(body,.22,.17,0,-.18) ||
        wheels.some(({hub})=>near(hub,0,.14)) || [-.105,.105].some(x=>near(scoop,0,.115,x,.087))
    }
    const {head,body,pack,limbs}=active
    return near(head,.1,.20) || near(body,.28,.18) || near(body,.12,.19) ||
      near(pack,0,.15) || limbs.some(({ear,side})=>near(ear,.02,.085,side*.07) ||
        (active===outfits.mouse && near(pack,0,.098,side*.114)))
  }
  function hello() {
    const variant=gestures.hello()
    if (variant===undefined) return
    waveSide=Math.sin(yaw)>0 ? -1 : 1
    gazeTime=0
    return variant
  }
  function dig(pose:T.Quaternion,spot:T.Vector3) {
    const local=foot.copy(spot).applyQuaternion(pose.clone().invert())
    target=Math.atan2(local.x,local.z)
    gazeTime=0
    scoop.start(spot,active===outfits.digger ? 'digger' : active===outfits.stripes ? 'stripes' : 'mouse')
    gestures.dig()
  }
  const powder = new T.InstancedMesh(new T.SphereGeometry(1,8,5),new T.MeshStandardMaterial({color:0xfff9ed}),14)
  powder.count=0
  powder.frustumCulled=false
  const flake = new T.Matrix4()
  powder.raycast=()=>{}
  function select(name:Explorer) {
    if (active===outfits[name] && active.model.parent===model) return
    moments.restore()
    brushed=0
    model.remove(active.model)
    contactEffects.reset()
    active=outfits[name]
    model.add(active.model)
    accents.visible=name!=='digger'
    sprayTarget.position.y=name==='digger' ? earth.diggerHeight*.88 : .72
    if ('wheels' in active) {
      swam=false
      shake=snow=0
    } else {
      active.head.add(mist,yawn)
      active.body.add(powder)
    }
    gestures.select(name)
    gazeTime=0
    patRings=0
  }
  function reset() {
    moments.restore()
    contactEffects.reset()
    wet = wake = stride = step = snow = brushed = gazeTime = shake = floating = 0
    water.reset()
    gestures.interrupt()
    swam=false
  }
  function lookAt(point:T.Vector3,name:Encounter['name'],variant:number) {
    gestures.respond(name,variant,Math.hypot(point.x,point.z)<.69)
    const bearing=Math.atan2(point.x,point.z)
    if (gestures.current==='brush' || gestures.current==='touch' || gestures.current==='nudge') {
      target=bearing
      gazeTime=0
      return
    }
    const delta=bearing-yaw
    gaze=T.MathUtils.clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-1,1)
    gazeTime=1.5
  }
  function animate(pose: T.Quaternion, move: T.Vector2, distance: number, dt: number, time: number,
    wind:number,reduced:boolean,following:boolean,region:Region,here:ReturnType<Surface['sample']>,night:number) {
    normal.copy(up).applyQuaternion(pose)
    const cold=!here.depth && (Math.abs(normal.y)>.91 || here.elevation>.39)
    // Holding the stick against an animal is contact, not a new step away.
    const moving=!!distance || (!!move.lengthSq() && !gestures.answering)
    const digging=scoop.update(pose,target,gestures,dt,time,following,moving)
    gestures.update(dt,following,moving,cold,here.depth,region,wind,
      ()=>oceanBearing(ground,pose,yaw),()=>moments.site(pose))
    const blanket=gestures.progress('blanket'), magnifier=gestures.progress('magnifier')
    // Restore the previous outfit before posing a new action or explorer.
    if (!blanket) picnic(outfits.mouse,pose,0,reduced)
    if (!magnifier) magnify(outfits.stripes,pose,0,reduced)
    gazeTime=following ? Math.max(0,gazeTime-dt) : 0
    const look=smoothstep(gazeTime,0,.45)*smoothstep(1.5-gazeTime,0,.15)
    if (move.lengthSq()) target = Math.atan2(move.x,-move.y)
    const turn = Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw))
    const previousYaw=yaw
    yaw += turn * (1 - Math.exp(-dt*15))
    floating = damp(floating,here.swim,19,dt)
    const y = earth.radius + here.elevation
    if (here.depth > .025) wet = 1
    else wet = Math.max(0,wet-distance)
    marks.update(dt,!!distance || !following || reduced)
    const mud=contactEffects.update(pose,yaw,distance,time,here,active===outfits.digger,reduced)
    dirt.roll(pose,yaw,following && active===outfits.digger && !here.depth ? distance : 0,time,mud)
    dirt.update(time)
    wake -= dt
    const patAge=gestures.progress('pat'), pat=pulse(patAge)
    if (!following) water.reset()
    if (distance) wake=1.4
    if (following && active!==outfits.digger && here.swim>.5 && wake <= 0 && !pat && !digging && !reduced) {
      marks.leave(pose,foot.set(0,y+.008,0),yaw,true,false)
      wake = .8
    }
    const swell=reduced ? 0 : here.swim*.019*swellAt(normal,time)
    ground.headlights.value.setScalar(0)
    model.rotation.y=yaw
    moments.update(pose,yaw,dt,following,'wheels' in active,reduced)
    if ('wheels' in active) {
      model.position.y=y+swell
      active.drive(pose,model.rotation.y,distance,dt,time,reduced,here,gestures,gaze*look,digging)
      moments.digger(active.boom,active.scoop,reduced)
      if (digging) scoop.show(pose,digging,reduced,active.scoop)
      active.light(night)
      const heading=model.rotation.y+active.model.rotation.y
      if (following) water.update(pose,heading,distance,dt,time,reduced,here,night,0,active.wheels[1].hub.position)
      ground.headlights.value.set(Math.sin(heading),Math.cos(heading),night)
      return here
    }
    const {body,head,pack,knot,tail,tailBase,limbs,mirror}=active
    const striped=active===outfits.stripes
    snow=damp(snow,cold?1:0,cold?.46:1.1,dt)
    if (here.swim>.65) swam=true
    if (swam && here.depth<.015) {swam=false; shake=.68}
    shake=Math.max(0,shake-dt)
    const dry=reduced || gestures.current ? 0 : Math.sin(shake*31)*Math.sin(shake*Math.PI/.68)
    const adjust=reduced ? 0 : pulse(gestures.progress('strap'))
    const waveAge=gestures.progress('hello'), wave=pulse(waveAge)
    const peekAge=gestures.progress('peek'), peek=pulse(peekAge)
    const hide=smoothstep(peekAge,.12,.32)*(1-smoothstep(peekAge,.44,.56))
    const reveal=smoothstep(peekAge,.44,.6)*(1-smoothstep(peekAge,.71,.96))
    const twirlAge=gestures.progress('twirl'), twirl=pulse(twirlAge)
    const spin=reduced ? 0 : smoothstep(twirlAge,.1,.85)
    const hop=reduced ? 0 : Math.sin(Math.PI*spin)**2
    const stretchAge=gestures.progress('stretch'), stretch=pulse(stretchAge)
    const warmAge=gestures.progress('warm'), warm=pulse(warmAge)
    const amplitude=reduced ? .3 : 1
    const kissAge=gestures.progress('kiss'), kiss=pulse(kissAge)
    const press=kiss*(1-smoothstep(kissAge,.32,.52))
    const mirrorAge=gestures.progress('mirror'), admire=pulse(mirrorAge)
    const glideAge=gestures.progress('glide'), glide=pulse(glideAge)
    const bank=glide*(reduced ? .12 : Math.sin(glideAge*4*Math.PI))*(1-.52*floating)
    const listen=pulse(gestures.progress('listen'))
    const mirrorSide=reduced ? waveSide : -waveSide
    const reply=pulse(gestures.progress('waveBack'))
    const point=pulse(gestures.progress('point'))
    const brush=gestures.progress('brush'), touch=gestures.progress('touch')
    const lean=pulse(brush || touch)
    const sweep=reduced ? 0 : Math.sin(brush*Math.PI*5)
    const clapAge=gestures.progress('clap'), clap=pulse(clapAge)
    const together=reduced ? 1 : .5-.5*Math.cos(6*Math.PI*clapAge)
    const cheer=pulse(gestures.progress('cheer'))
    const waddleAge=gestures.progress('waddle'), waddle=pulse(waddleAge)
    const rock=waddle*(reduced ? .22 : Math.sin(waddleAge*22))
    const sprayAge=gestures.progress('shake'), spray=pulse(sprayAge)
    const shiver=reduced ? 0 : spray*Math.sin(sprayAge*31)
    const blossom=gestures.progress('blossom'), butterfly=gestures.progress('butterfly')
    const reach=pulse(blossom || butterfly)
    const shield=pulse(gestures.progress('shield'))
    const sit=pulse(gestures.progress('sit'))
    const seaTurn=sit*gestures.seaBearing
    // In profile use the near shoulder so the raised paw clears her ears.
    const profile=Math.abs(Math.sin(previousYaw)), nearSide=Math.sin(previousYaw)>0 ? -1 : 1
    const back=Math.cos(previousYaw)<0
    const pawSide=back ? nearSide : -nearSide
    const windSide=profile>.5 ? nearSide : Math.cos(previousYaw)*wind>0 ? -1 : 1
    const replySide=profile>.5 ? nearSide : gaze>0 ? 1 : -1
    const mode = here.swim > .5 ? 'swim' : distance ? 'walk' : 'idle'
    stride = damp(stride,distance ? 1 : 0,16,dt)
    const previous = step
    step += distance * 2 * Math.PI / .36
    if (following) water.update(pose,yaw,distance,dt,time,reduced,here,night,step)
    const walk = stride*(1-floating)
    const bob = Math.sin(time*(striped ? 3.6 : 3))
    const bounce = Math.abs(Math.cos(step))*walk
    const wading = Math.min(.39,here.depth*.82)
    model.position.y = y+swell - lerp(wading,.47 - (reduced ? 0 : .009*bob),floating) +
      (.125*hop+.035*reveal*amplitude+(reduced ? 0 : .085*cheer))*(1-.8*floating)
    const turnToFriend=waveSide*Math.acos(Math.cos(yaw))
    const peekTurn=turnToFriend*peek
    model.rotation.y += waveSide*spin*2*Math.PI + peekTurn*(reduced ? .28 : .76)
      +turnToFriend*(.81*kiss+.73*admire)*(reduced ? .31 : 1)
    const glance=waveSide*Math.min(2.72,Math.acos(Math.cos(yaw)))
    const twist=wave*glance*(reduced ? .2 : .54) + peekTurn*.24
    body.position.y = .22 + bounce*.018 + .006*bob + .041*stretch*amplitude - .18*sit
    body.rotation.x = floating*(.55-.44*peek-.26*twirl) + walk*.08 + amplitude*(.08*warm-.09*stretch+.08*hide)
    body.rotation.y = twist-amplitude*(.82*warm+.67*stretch)
    body.rotation.z=.11*dry-.06*adjust-.08*waveSide*wave*amplitude+.09*reveal+.14*twirl*waveSide
    head.rotation.x = -.04 - floating*(.5-.42*peek-.25*twirl) + .035*bob +
      amplitude*(.24*warm+.18*pat-.39*stretch-.43*wave-.24*twirl) + .19*hide-.48*reveal
    const idleLook=lerp(.17*Math.sin(time*1.7)-.28*(1-stride)+.48*adjust,gaze*.83,look)+.24*dry
    head.rotation.y = lerp(lerp(idleLook,glance*.46,wave),.13*waveSide*reveal,peek)-amplitude*(.6*pat+.1*warm+.65*stretch)
    head.rotation.z = waveSide*(wave*.13-.19*reveal+.16*twirl)+amplitude*(.12*stretch-.13*warm)
    body.rotation.x+=.11*spray+.12*shield-.08*sit
    body.rotation.x+=.68*lean
    head.rotation.x-=.26*lean
    body.rotation.y+=.39*seaTurn+.28*shiver+.17*gaze*reply-.44*profile*pawSide*reach+
      .79*(1-profile)*windSide*(back ? 1 : -1)*shield
    body.rotation.z+=.23*rock+.13*shiver-.1*pawSide*reach*amplitude-.13*replySide*point
    body.rotation.y+=.35*gaze*point+.24*clap*nearSide
    head.rotation.x+=.26*spray+.23*shield+.29*reach-.18*reply-.09*sit-.31*point-.42*cheer+.14*clap*together
    head.rotation.y=lerp(head.rotation.y,.61*gestures.seaBearing,sit)
    head.rotation.y=lerp(head.rotation.y,pawSide*1.02,reach)+.24*shiver
    head.rotation.y=lerp(head.rotation.y,.27*windSide,shield)
    head.rotation.z+=.1*rock-.16*windSide*shield+.12*pawSide*reach
    if (striped) {
      const reflection=.21*Math.sin(11*mirrorAge)*amplitude
      body.rotation.z+=.19*bank+.17*nearSide*listen+.047*Math.sin(step)*walk*amplitude
      body.rotation.x+=.16*glide+.075*press
      head.rotation.y=lerp(head.rotation.y,0,kiss)
      head.rotation.y=lerp(head.rotation.y,mirrorSide*(reduced ? .92 : .49+reflection),admire)
      head.rotation.x+=-.38*kiss+.12*press-.3*glide-.15*listen-.26*admire
      head.rotation.z+=-.15*bank+.16*waveSide*admire+.33*nearSide*listen
    }
    const open=smoothstep(stretchAge,.12,.4)*(1-smoothstep(stretchAge,.57,.84))
    yawn.visible=open>0
    if (yawn.visible) yawn.scale.set(.019,.024*open,.01)
    const puff=smoothstep(warmAge,.3,.49)*(1-smoothstep(warmAge,.54,.86))
    mist.visible=!reduced && puff>0
    if (mist.visible) {
      mist.position.set(-.06*warmAge,.11+warmAge*.33,.22+warmAge*.38)
      mist.scale.setScalar(.13+.36*warmAge)
      mist.material.opacity=.88*puff
    }
    pack.position.y = active.packY + .014*bounce + .022*adjust
    if (knot) knot.rotation.z = .13*Math.sin(step*2)*walk + .05*bob + .27*wind - waveSide*.3*hop
    foot.set(0,earth.radius,.12).applyAxisAngle(up,yaw).normalize().applyQuaternion(pose)
    balance=damp(balance,T.MathUtils.smoothstep(Math.abs(ground.sample(foot).elevation-here.elevation),.03,.13),8,dt)
    tailBase.position.y=.255-.18*sit
    tailBase.rotation.x=(striped ? -.47 : .18)*(1-floating)+.36*sit
    tail.forEach((link,i) => {
      link.rotation.x = i===0 ? -.59+floating*.7+.42*sit : lerp(striped ? .088 : -.14,.088,floating)-.06*sit
      link.rotation.y = .095*Math.sin(step-i*.75)*stride + .06*Math.cos(time*2-i*.4) - .075*turn + waveSide*.24*hop
    })
    if (!patAge) patRings=0
    for (const { side, arm, leg, ear } of limbs) {
      const swing = Math.sin(step)*side
      arm.rotation.x = swing*.51*walk + floating*(.55+.65*Math.sin(step+time*2)*side) - (side===1?adjust*2.3:0)
      arm.rotation.y=0
      arm.rotation.z = side*(.45+.72*floating+.85*walk*balance+.15*dry)
      arm.scale.y=1+.37*hide
      if (striped) {
        arm.rotation.z+=side*(.14+.13*walk)
        if (kiss) {
          arm.rotation.x=lerp(arm.rotation.x,-1.48,kiss)
          arm.rotation.z=lerp(arm.rotation.z,side*1.09,kiss)
          arm.rotation.x=lerp(arm.rotation.x,-2.33,press)
          arm.rotation.z=lerp(arm.rotation.z,-side*.34,press)
          arm.scale.y+=.24*press
        }
        if (admire) {
          const holding=side===mirrorSide
          arm.rotation.x=lerp(arm.rotation.x,holding ? -1.74 : -2.41,admire)
          const spread=reduced ? 1.34 : .68
          arm.rotation.z=lerp(arm.rotation.z,side*(holding ? spread : -.39+.13*Math.sin(16*mirrorAge)*amplitude),admire)
        }
        if (glide) {
          arm.rotation.z=lerp(arm.rotation.z,side*1.59+.27*bank,glide)
          arm.rotation.x=lerp(arm.rotation.x,-.2,glide)
        }
        if (listen && side===nearSide) {
          arm.rotation.z=lerp(arm.rotation.z,side*2.71,listen)
          arm.rotation.x=lerp(arm.rotation.x,.34,listen)
          arm.scale.y+=.27*listen
        }
      }
      if (peek) {
        // Bring the paws up in front of her muzzle, then open to either side.
        arm.rotation.x=lerp(arm.rotation.x,-1.14,peek)
        arm.rotation.x=lerp(arm.rotation.x,-2.47,hide)
        arm.rotation.z=lerp(arm.rotation.z,-side*.17,peek)
        arm.rotation.z=lerp(arm.rotation.z,side*1.93,reveal)
      }
      if (twirl) {
        arm.rotation.x=lerp(arm.rotation.x,-.12,twirl)
        arm.rotation.z=lerp(arm.rotation.z,side*(1.69+.29*hop),twirl)
      }
      if (side===waveSide && wave) {
        arm.rotation.x=lerp(arm.rotation.x,-.17,wave)
        arm.rotation.z=lerp(arm.rotation.z,side*(2.32-.12*floating+amplitude*.29*Math.sin(21*waveAge)),wave)
      }
      if (reply && side===replySide) {
        arm.rotation.x=lerp(arm.rotation.x,(back ? 1 : -1)*.8*profile,reply)
        const sway=reduced ? 0 : .37*Math.sin((gestures.age-.62)*16)
        arm.rotation.z=lerp(arm.rotation.z,side*(2.18+sway),reply)
      }
      if (point && side===replySide) {
        arm.rotation.x=lerp(arm.rotation.x,-1.94,point)
        arm.rotation.z=lerp(arm.rotation.z,side*.83,point)
      }
      if (lean && (brush || side===nearSide)) {
        arm.rotation.x=lerp(arm.rotation.x,-1.42-.18*side*sweep,lean)
        arm.rotation.z=lerp(arm.rotation.z,side*.18+.38*sweep,lean)
        arm.scale.y+=.23*lean
      }
      if (clap) {
        arm.rotation.x=lerp(arm.rotation.x,-1.63,clap)
        arm.rotation.z=lerp(arm.rotation.z,side*(.92-1.35*together),clap)
      }
      if (cheer) {
        arm.rotation.x=lerp(arm.rotation.x,-.29,cheer)
        arm.rotation.z=lerp(arm.rotation.z,side*2.38,cheer)
      }
      if (waddle) arm.rotation.z=lerp(arm.rotation.z,side*1.09-.23*rock,waddle)
      if (spray) arm.rotation.z=lerp(arm.rotation.z,side*(.83+.46*amplitude)+.21*shiver,spray)
      if (reach && side===pawSide) {
        arm.rotation.x=lerp(arm.rotation.x,-2.13,reach)
        arm.rotation.z=lerp(arm.rotation.z,side*.88,reach)
        arm.scale.y+=.14*reach*amplitude
      }
      if (shield && side===windSide) {
        arm.rotation.x=lerp(arm.rotation.x,-2.5,shield)
        arm.rotation.z=lerp(arm.rotation.z,side*.23,shield)
        arm.scale.y+=.18*shield
      }
      if (sit) {
        arm.rotation.x=lerp(arm.rotation.x,-.88,sit)
        arm.rotation.z=lerp(arm.rotation.z,side*.28,sit)
      }
      if (stretch) {
        arm.rotation.z=lerp(arm.rotation.z,side*2.3,stretch*amplitude)
        arm.rotation.x=-.36*stretch*amplitude
      }
      if (warm) {
        arm.rotation.x=lerp(arm.rotation.x,-1.69,warm*amplitude)
        arm.rotation.z=lerp(arm.rotation.z,-side*.42,warm*amplitude)
      }
      if (pat && side===-1) {
        const dip=Math.cos((patAge-.34)*Math.PI*6)
        arm.rotation.x=lerp(arm.rotation.x,-.5,pat)
        arm.rotation.z=lerp(arm.rotation.z,-1.65+.44*dip*amplitude,pat)
        if (!reduced && patAge>=(patRings ? .67 : .34) && patRings<2) {
          arm.localToWorld(foot.set(0,-.24,0))
          foot.y=y+.008
          marks.leave(pose,foot,yaw,true,false,true)
          patRings++
          wake=.8
        }
      }
      ear.rotation.x = .08*bob + side*.12*bounce + .15*wind + side*.16*look + .34*warm-.18*stretch +
        amplitude*(.38*hide-.26*reveal+.28*hop+.28*spray+.35*side*shiver-.21*reach+.26*shield)
      if (striped) {
        ear.rotation.x*=.68
        ear.rotation.z=side*(.17*listen+.055*Math.sin(3*time+side)*amplitude+.09*kiss)
      }
      const advance = Math.asin(swing) * (.18 / Math.PI) * walk
      foot.set(side*.046,earth.radius,advance).applyAxisAngle(up,yaw)
      const contact = ground.sample(normal.copy(foot).normalize().applyQuaternion(pose))
      const lift = Math.max(0,Math.cos(step)*side)*.055*walk
      const floor = contact.elevation - Math.min(.39,contact.depth*.82)
      const offset = T.MathUtils.clamp(floor-here.elevation+wading,-.095,.095)
      const fold=1.42*sit
      leg.position.y = .257*Math.cos(fold)+.038*Math.sin(fold) + offset*(1-floating)*(1-sit) + lift +
        .055*Math.max(0,side*rock)*(1-floating)
      leg.position.z = advance
      leg.rotation.x = floating*(1.05+.28*swing)+.17*stretch*amplitude+(side===waveSide ? .65 : -.2)*hop-fold
      leg.rotation.z=0
      if (mode === 'walk' && !contact.depth && (contact.soft || wet || mud) && Math.cos(previous)*side > 0 && Math.cos(step)*side <= 0) {
        foot.y += contact.elevation+.008
        marks.leave(pose,foot,yaw,false,wet>0,false,mud)
      }
    }
    if (digging) {
      scoopPaws(digging,model,body,head,limbs,floating,reduced)
      scoop.show(pose,digging,reduced,limbs[0].arm,limbs[1].arm)
    } else moments.mouse(active,striped,reduced)
    if (mirror) {
      mirror.visible=admire>0
      if (mirror.visible) {
        const hand=limbs[mirrorSide===1 ? 1 : 0].arm
        hand.updateMatrix()
        mirror.position.set(0,-.244,0).applyMatrix4(hand.matrix)
        mirror.rotation.set(-.19,waveSide*(reduced ? .39 : .68+.19*Math.sin(11*mirrorAge)),-mirrorSide*.21)
        mirror.scale.setScalar(admire)
      }
    }
    if (blanket) picnic(outfits.mouse,pose,blanket,reduced)
    if (magnifier) magnify(outfits.stripes,pose,magnifier,reduced)
    powder.visible=snow>.04
    powder.count=powder.visible ? (pack.visible && !blanket ? powder.instanceMatrix.count : 8) : 0
    if (powder.visible) {
      head.updateMatrix()
      pack.updateMatrix()
      brushed=Math.max(brushed-dt*.32,smoothstep(gestures.progress('angel'),.818,.864))
      for (let i=0;i<powder.count;i++) {
        const r=snow*(.012+.005*Math.sin(i*3))*(i<8 ? 1-brushed : 1)
        const a=i*2.4
        flake.makeScale(r*1.6,r*.8,r)
        if (i<8) flake.setPosition(.068*Math.sin(a),.219+.012*Math.cos(a),.05*Math.cos(a)).premultiply(head.matrix)
        else flake.setPosition(.088*Math.sin(a),striped ? .15 : .094,.023*Math.cos(a)).premultiply(pack.matrix)
        powder.setMatrixAt(i,flake)
      }
      powder.instanceMatrix.needsUpdate=true
    }
    kissHeart(head,kissAge,-waveSide,reduced)
    cue(limbs[pawSide===1 ? 1 : 0].arm,blossom,butterfly,-nearSide,reduced)
    return here
  }
  return Object.assign(animate,{
    select,reset,lookAt,hit,gearHit,hello,dig,gestures,sprayTarget,contactEffects,digState:scoop.state,
    faceForward(){gestures.interrupt(); gazeTime=0; target=Math.PI},
    heading:()=>target,
    rotateView(angle:number) {
      yaw-=angle
      target-=angle
    },
  })
}
