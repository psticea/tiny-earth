import * as T from 'three'
import { earth } from './world.ts'
import type { Gestures } from './gestures.ts'
import type { Surface } from './surface.ts'
import type { DigPose } from './digging.ts'

const { smoothstep, clamp, damp }=T.MathUtils
const up=new T.Vector3(0,1,0)

// Match the painted roof lamps and rear lenses on the wooden body.
function lamps(body:T.Object3D) {
  const pixels=new Uint8Array(32*32*4)
  for (let i=0;i<32*32;i++) {
    const r=Math.hypot(i%32-15.5,Math.floor(i/32)-15.5)/16
    pixels.set([255,255,255,255*(1-smoothstep(r,.19,.33)*.62-smoothstep(r,.25,1)*.38)],4*i)
  }
  const map=new T.DataTexture(pixels,32,32)
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  const front=new T.SpriteMaterial({map,color:0xfff4b6,depthWrite:false})
  const rear=new T.SpriteMaterial({map,color:0xff2412,depthWrite:false})
  const lights=new T.Group()
  for (const side of [-1,1]) {
    const head=new T.Sprite(front), tail=new T.Sprite(rear)
    head.position.set(side*.138,.416,.085)
    tail.position.set(side*.105,.216,-.323)
    head.scale.setScalar(.16)
    tail.scale.setScalar(.19)
    lights.add(head,tail)
  }
  body.add(lights)
  return (night:number)=>{
    lights.visible=night>0
    front.opacity=rear.opacity=night
  }
}

export function bindDigger(model:T.Group, ground:Pick<Surface,'sample'>) {
  model.scale.setScalar(earth.diggerHeight)
  function joint(name:string) {
    const node=model.getObjectByName(name)
    if (!node) throw new Error(`Missing digger joint: ${name}`)
    return node
  }
  const body=joint('Digger'), boom=joint('Boom'), scoop=joint('Scoop')
  const light=lamps(body)
  const wheels=['-1Rear','1Rear','-1Front','1Front'].map(id=>{
    const hub=joint(`Wheel${id}`)
    return {hub,ring:joint(`Float${id}`),x:hub.position.x,z:hub.position.z}
  })
  const probe=new T.Vector3()
  let inflation=0, rotation=0, parkUntil=-Infinity

  function drive(pose:T.Quaternion,yaw:number,distance:number,dt:number,time:number,
    reduced:boolean,here:ReturnType<Surface['sample']>,gestures:Gestures,glance:number,dig?:DigPose) {
    const water=smoothstep(here.depth,.025,.46)
    inflation=reduced || !dt ? water : damp(inflation,water,10,dt)
    rotation=(rotation+distance/(.12+.02*inflation))%(2*Math.PI)
    for (const {hub,ring,x} of wheels) {
      hub.position.x=x*(1+.24*inflation)
      hub.rotation.x=rotation
      ring.scale.setScalar(.6+.4*inflation)
      ring.visible=inflation>.01
    }
    const action=gestures.current
    const p=action ? gestures.progress(action) : 0
    const pulse=smoothstep(p,0,.28)*(1-smoothstep(p,.69,1))
    const strength=reduced ? .26 : 1-.35*inflation
    const sway=reduced ? 0 : Math.sin(p*Math.PI*4)
    const lift=action==='scoop' || action==='waveBack'
    const rock=action==='waddle' || action==='shake'
    const wheelie=action==='wheelie' ? .55*pulse*strength : 0
    const spin=action==='spin' && !reduced ? 2*Math.PI*smoothstep(p,.06,.94) : 0
    // Nudge the rim, then turn the teeth out of the way until the shell closes.
    const aside=action==='nudge' ? (Math.sin(yaw)>0 ? 1 : -1)*smoothstep(p,.08,.25)*(1-smoothstep(p,.83,1)) : 0
    const turn=spin+strength*((lift || action==='wheelie' ? 1.05 : 0)*pulse+.34*glance)+1.05*aside

    // Rest the chassis on the two axles, not just the ground under its centre.
    function floor(x:number,z:number) {
      probe.set(x,earth.radius,z).applyAxisAngle(up,yaw+turn).normalize().applyQuaternion(pose)
      return ground.sample(probe).elevation
    }
    const [left,right,frontLeft,frontRight]=wheels
    const rearL=floor(left.x,left.z), rearR=floor(right.x,right.z)
    const frontL=floor(frontLeft.x,frontLeft.z), frontR=floor(frontRight.x,frontRight.z)
    const pitch=clamp(Math.atan2(rearL+rearR-frontL-frontR,2*(frontLeft.z-left.z)),-.6,.6)
    const roll=clamp(Math.atan2(rearR+frontR-rearL-frontL,2*(right.x-left.x)),-.6,.6)
    const base=Math.max(here.elevation,(rearL+rearR+frontL+frontR)/4)
    const bob=reduced ? 0 : .011*inflation*Math.sin(time*3)
    model.position.y=base-here.elevation-.066*water+bob-left.z*Math.sin(wheelie)
    model.rotation.set(pitch-wheelie,turn,roll+(rock ? .17*sway*pulse*strength : 0),'YXZ')

    const rise=clamp((floor(0,.43)-base+.43*Math.sin(pitch)-.035)*3,0,.75)
    const reach=lift ? 1.34 : action==='cheer' ? 1.22 : action==='clap' ? .73+.38*sway : .62
    // Keep the empty bucket above the hollow so a second hold hits the ground.
    if (dig?.parkUntil!==undefined) parkUntil=dig.parkUntil
    else if (distance || (action && !dig) || water) parkUntil=Math.min(parkUntil,time-dt)
    const parked=.92*(1-smoothstep(time,parkUntil,parkUntil+.32))
    const rest=Math.max(rise,.29*inflation,parked)
    boom.rotation.y=0
    if (dig) {
      const {age,reach,lift,swing,tip,surface,water}=dig
      const floor=surface-earth.radius-here.elevation-model.position.y
      const bite=clamp((.05-floor-.42*pitch)/.42,-.7,.48)
      const curl=smoothstep(age,.42,.65)*(1-smoothstep(age,1.05,1.27))
      model.rotation.y+=.42*swing
      const raise=reduced ? .78 : water ? 1.19 : .97
      boom.rotation.set(-rest*(1-reach)+bite*(reach-lift)-raise*lift,.58*swing,0,'YXZ')
      scoop.rotation.x=.71*rest*(1-reach)-.25*curl+(raise-.06)*lift+(water ? .76 : 1.04)*tip
      return
    }
    if (action==='nudge') {
      const dip=strength*smoothstep(p,0,.09)*(1-smoothstep(p,.1,.21))
      boom.rotation.x=-rest+.14*dip
      scoop.rotation.x=.71*rest+.15*dip
      return
    }
    if (action==='brush') {
      const bite=smoothstep(p,.14,.39)*(1-smoothstep(p,.46,.66))
      const lift=smoothstep(p,.46,.72)*(1-smoothstep(p,.73,1))
      boom.rotation.x=-rise+.14*bite-(reduced ? .16 : .64)*lift
      scoop.rotation.x=.71*rise+.15*bite-(reduced ? .08 : .32)*lift
      return
    }
    const raise=Math.max(rest,reach*pulse*(reduced ? .53 : 1))
    boom.rotation.x=-raise
    scoop.rotation.x=.71*raise-(lift ? .38*sway*pulse : 0)
  }
  return {model,body,wheels,boom,scoop,drive,light}
}
