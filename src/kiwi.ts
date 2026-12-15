import * as T from 'three'

const { sin, PI } = Math
const { smoothstep } = T.MathUtils

function hold(t: number, start: number, peak: number, release: number, end: number) {
  return smoothstep(t,start,peak)-smoothstep(t,release,end)
}

export function kiwiReaction(model: T.Group) {
  const joints: {node: T.Object3D, from: T.Object3D}[]=[]
  function joint(name: string) {
    const node=model.getObjectByName(name)
    if (!node) throw new Error(`Missing kiwi joint: ${name}`)
    joints.push({node,from:new T.Object3D()})
    return node
  }
  const back=joint('KiwiBack'), head=joint('KiwiHead')
  const eyes=[joint('Eye-1'),joint('Eye1')]
  const legs=[joint('KiwiLeg-1'),joint('KiwiLeg1')]
  let last=2, previous=-1, blending=false

  return (elapsed: number, time: number, variant: number, reduced: boolean, attention: number) => {
    const t=Math.min(2,elapsed)
    if (last<2 && (t<last || variant!==previous)) {
      for (const {node,from} of joints) {
        from.position.copy(node.position)
        from.quaternion.copy(node.quaternion)
        from.scale.copy(node.scale)
      }
      blending=true
    }
    last=t
    previous=variant

    const first=variant%2===0, motion=reduced ? .3 : 1
    const perk=hold(t,0,.13,.14,.33)
    // Hold the tip at ground level, with a short second dab before looking up.
    const probe=first ? hold(t,.13,.52,.91,1.29)-.19*hold(t,.58,.7,.71,.83) : 0
    const dip=probe*motion
    const look=first ? hold(t,.97,1.34,1.57,2)*motion : 0
    const left=first ? 0 : hold(t,.09,.27,.29,.45)*motion
    const right=first ? 0 : hold(t,.46,.64,.66,.82)*motion
    const bob=left+right, sway=left-right
    const fluff=first ? 0 : hold(t,.94,1.21,1.49,1.94)*motion
    const shake=reduced ? 0 : fluff*sin(25*(t-1.16))
    const breath=.011*sin(2.1*time)*(1-probe)*motion
    const blink=Math.max(hold(time%5.31,3.1,3.18,3.21,3.31),.86*fluff)

    back.position.set(.042*sway,.52-.04*dip+.027*bob+.018*look,.053*bob+.027*fluff)
    back.rotation.set(.165*dip-.054*look+.036*bob,.066*shake,.083*sway+.063*shake)
    back.scale.set(1+.135*fluff,1+breath+.113*fluff,1+.043*fluff)
    head.scale.set(1/back.scale.x,1/back.scale.y,1/back.scale.z)
    head.rotation.set(
      .241*dip-.385*look-.11*perk*motion-.068*bob+.027*sin(1.32*time)*(1-probe)*motion,
      (.44*attention+.084*sin(.87*time)*motion)*(1-probe)+.088*sway-.116*shake,
      .145*look+.074*fluff-.089*shake,'YXZ')
    for (let i=0;i<2;i++) {
      const lift=i===0 ? left : right
      eyes[i].scale.y=1-.94*blink
      legs[i].position.y=.088*lift
      legs[i].position.z=-.067+.031*(2*i-1)+.093*lift
      legs[i].rotation.x=-.175*lift
    }

    // Re-taps start from the pose actually on screen, even mid-blend.
    if (t>=.18) blending=false
    if (blending) {
      const weight=1-smoothstep(t,0,.18)
      for (const {node,from} of joints) {
        node.position.lerp(from.position,weight)
        node.quaternion.slerp(from.quaternion,weight)
        node.scale.lerp(from.scale,weight)
      }
    }
  }
}
