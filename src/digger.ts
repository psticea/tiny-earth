import * as T from 'three'
import { earth } from './world.ts'
import type { Gestures } from './gestures.ts'
import type { Surface } from './surface.ts'

const { smoothstep, clamp, damp }=T.MathUtils
const up=new T.Vector3(0,1,0)

export function bindDigger(model:T.Group, ground:Pick<Surface,'sample'>) {
  model.scale.setScalar(earth.diggerHeight)
  function joint(name:string) {
    const node=model.getObjectByName(name)
    if (!node) throw new Error(`Missing digger joint: ${name}`)
    return node
  }
  const body=joint('Digger'), boom=joint('Boom'), scoop=joint('Scoop')
  const wheels=['-1Rear','1Rear','-1Front','1Front'].map(id=>{
    const hub=joint(`Wheel${id}`)
    return {hub,ring:joint(`Float${id}`),x:hub.position.x,z:hub.position.z}
  })
  const probe=new T.Vector3()
  let inflation=0, rotation=0

  function drive(pose:T.Quaternion,yaw:number,distance:number,dt:number,time:number,
    reduced:boolean,here:ReturnType<Surface['sample']>,gestures:Gestures,glance:number) {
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
    const turn=spin+strength*((lift || action==='wheelie' ? 1.05 : 0)*pulse+.34*glance)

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
    const raise=Math.max(rise,.29*inflation,reach*pulse*(reduced ? .53 : 1))
    boom.rotation.x=-raise
    scoop.rotation.x=.71*raise-(lift ? .38*sway*pulse : 0)
  }
  return {model,body,wheels,scoop,drive}
}
