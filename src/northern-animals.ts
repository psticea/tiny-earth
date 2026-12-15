import * as T from 'three'

type Pose = (elapsed: number, time: number, variant: number, reduced: boolean, attention: number) => void
const { sin, cos, PI } = Math
const { smoothstep } = T.MathUtils

function hold(t: number, start: number, peak: number, release: number, end: number) {
  return smoothstep(t,start,peak)-smoothstep(t,release,end)
}

export function northernReaction(name: 'muskox'|'camel', model: T.Group): Pose {
  const joints: {node: T.Object3D, from: T.Object3D}[]=[]
  function joint(id: string) {
    const node=model.getObjectByName(id)
    if (!node) throw new Error(`Missing ${name} joint: ${id}`)
    joints.push({node,from:new T.Object3D()})
    return node
  }
  const eyes=[joint('Eye-1'),joint('Eye1')]
  const ears=[joint('Ear-1'),joint('Ear1')]
  function blink(time: number, rest: number) {
    const close=Math.max(rest,hold(time%5.87,3.25,3.337,3.386,3.52))
    for (const eye of eyes) eye.scale.y=1-.93*close
  }
  let pose: Pose
  let fringe: number[] | undefined
  if (name==='muskox') {
    const body=joint('Shoulders'), head=joint('OxHead')
    const wool=model.getObjectByName('Wool')!.getObjectByProperty('isMesh',true) as T.Mesh
    const hair=fringe=wool.morphTargetInfluences!
    pose=(t,time,variant,reduced,attention)=>{
      const first=variant%2===0, motion=reduced ? .3 : 1
      const perk=hold(t,0,.14,.16,.39)
      const fluff=first ? hold(t,.05,.35,1.14,1.75) : 0
      const shake=reduced ? 0 : fluff*(1-smoothstep(t,.86,1.63))
      const phase=2*PI*(t-.33)/.46, roll=shake*cos(phase)
      const nose=first ? 0 : hold(t,.11,.72,1.16,1.61)
      const search=nose*sin(2*PI*(t-.73)/.81)
      const look=first ? hold(t,1.19,1.54,1.64,2) : hold(t,1.26,1.6,1.74,2)
      const breath=reduced ? 0 : .01*sin(time*1.68)
      blink(time,.83*fluff+.57*nose)
      body.scale.set(1+.064*fluff*motion,1+breath+.043*fluff*motion,1)
      body.rotation.set(0,.041*roll,.114*roll)
      hair[0]=-.84*shake*cos(phase-1.15)
      // Slide the poll forward as it dips so the muzzle clears the chest.
      head.position.set(0,.008-.09*nose*motion,.501+.142*nose*motion)
      head.rotation.set(
        motion*((.025*sin(time*1.32)-.12*perk-.23*look-.085*fluff)*(1-nose)+.75*nose+.016*search),
        (.29*attention+.048*sin(time*.92)*motion)*(1-nose)+.225*motion*search-.085*roll,
        -.193*shake*cos(phase-.58)+.13*motion*look,'YXZ')
      for (let i=0;i<2;i++) {
        const side=2*i-1
        ears[i].rotation.set(.189*motion*fluff,.28*attention,
          side*motion*(.077*sin(2*time+i)+.28*perk+.21*look)+.29*shake*sin(phase-.28))
      }
    }
  } else {
    const body=joint('Barrel'), neck=joint('Neck'), head=joint('CamelHead')
    const jaw=joint('Jaw'), tail=joint('Tail')
    pose=(t,time,variant,reduced,attention)=>{
      const first=variant%2===0, motion=reduced ? .32 : 1
      const perk=hold(t,0,.145,.16,.36)
      const lift=first ? hold(t,.052,.51,1.5,2) : 0
      const chew=first ? hold(t,.37,.54,1.48,1.67) : 0
      const phase=(t-.7)*PI*5
      const bite=chew*(1-cos(phase))*.5
      const listen=first ? 0 : hold(t,.014,.45,1.4,2)
      const wave=first ? 0 : hold(t,.11,.54,1.18,1.92)
      const swish=-wave*cos((t-.55)*PI/.62)
      const breath=reduced ? 0 : sin(time*1.89)
      blink(time,first ? .73*hold(t,.52,.67,.74,.91) : 0)
      body.scale.y=1+.009*breath+.035*lift*motion
      neck.rotation.set(motion*(.014*breath-.202*lift+.097*listen+.027*bite),
        .115*attention,-.075*listen*motion)
      head.rotation.set(motion*(.025*sin(1.61*time)-.12*perk-.064*lift+.063*bite-.11*listen),
        .35*attention+motion*(.061*sin(time*.82)+.27*listen-.078*chew*sin(phase)),
        motion*(-.145*listen+.071*chew*sin(phase-.6)),'YXZ')
      jaw.position.x=.014*chew*sin(phase)*motion
      jaw.rotation.set(.109*bite*motion,.081*chew*sin(phase)*motion,0)
      tail.rotation.set(motion*(.038+.219*wave),0,motion*(.081*sin(time*1.17)+.63*swish))
      for (let i=0;i<2;i++) {
        const side=2*i-1, u=t-i*.24
        const flick=first ? 0 : hold(u,0,.18,.22,.38)+.56*hold(u,.85,1,1.05,1.22)
        ears[i].rotation.set(motion*(-.41*flick+.069*sin(2.18*time+i)),.29*attention,
          side*(-.37+motion*(.195*perk+.15*lift-.914*flick)))
      }
    }
  }

  // Capture the displayed pose, including any unfinished blend from a rapid tap.
  let last=2, previous=-1, blending=false, curl=0
  return (elapsed,time,variant,reduced,attention)=>{
    const t=Math.min(2,elapsed)
    if (last<2 && (t<last || variant!==previous)) {
      for (const {node,from} of joints) {
        from.position.copy(node.position)
        from.quaternion.copy(node.quaternion)
        from.scale.copy(node.scale)
      }
      if (fringe) curl=fringe[0]
      blending=true
    }
    pose(t,time,variant,reduced,attention)
    if (t>=.18) blending=false
    if (blending) {
      const weight=1-smoothstep(t,0,.18)
      for (const {node,from} of joints) {
        node.position.lerp(from.position,weight)
        node.quaternion.slerp(from.quaternion,weight)
        node.scale.lerp(from.scale,weight)
      }
      if (fringe) fringe[0]=T.MathUtils.lerp(fringe[0],curl,weight)
    }
    previous=variant
    last=t
  }
}
