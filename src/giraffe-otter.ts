import * as T from 'three'

type Pose = (elapsed:number,time:number,variant:number,reduced:boolean,attention:number)=>void
const { sin, cos, max }=Math
const { smoothstep, lerp }=T.MathUtils

function hold(t:number,start:number,peak:number,release:number,end:number) {
  return smoothstep(t,start,peak)-smoothstep(t,release,end)
}

export function plainsSeaReaction(name:'giraffe'|'otter',model:T.Group):Pose {
  const joints:{node:T.Object3D,from:T.Object3D}[]=[]
  function joint(id:string) {
    const node=model.getObjectByName(id)
    if (!node) throw new Error(`Missing ${name} joint: ${id}`)
    joints.push({node,from:new T.Object3D()})
    return node
  }
  const pair=(id:string)=>[joint(id+'-1'),joint(id+'1')]
  const eyes=pair('Eye')
  function blink(time:number,rest:number) {
    const closed=max(hold(time%5.64,3.16,3.25,3.29,3.41),rest)
    for (const eye of eyes) eye.scale.y=1-.93*closed
  }
  let pose:Pose, bend:number[]|undefined, priorBend=0
  if (name==='giraffe') {
    const neck=joint('GiraffeNeck'), head=joint('GiraffeHead'), jaw=joint('Jaw')
    const ears=pair('GiraffeEar'), tail=joint('GiraffeTail'), leaves=joint('Acacia')
    const curve=neck.children.find(node=>node instanceof T.Mesh)!.morphTargetInfluences!
    bend=curve
    const radius=.625-.09, arc=.352/.625
    pose=(t,time,variant,reduced,attention)=>{
      const first=variant%2===0, motion=reduced ? .32 : 1
      const alert=motion*hold(t,0,.145,.18,.34)
      const reach=first ? motion*hold(t,.035,.59,.71,1.65) : 0
      const bite=first ? hold(t,.44,.55,.57,.64)+hold(t,.72,.825,.842,.94)+
        hold(t,1.065,1.178,1.205,1.301) : 0
      const chew=first ? hold(t,.55,.636,1.22,1.51) : 0
      const lift=first ? 0 : motion*hold(t,0,.46,1.34,1.96)
      const flick=first ? 0 : motion*(hold(t,.363,.597,.628,.847)+hold(t,.901,1.1,1.14,1.46))
      const glance=(.39*attention+motion*.071*sin(time*.87))*(1-reach)
      // The neck mesh curves about a .625 radius. Follow its last ring
      // as it bends, counter-rotating the head so the muzzle leads the bite.
      curve[0]=reach
      neck.rotation.set(.412*reach-.187*lift+.014*motion*sin(1.67*time),.21*glance,0,'YXZ')
      head.position.set(0,lerp(.352,radius*sin(arc),reach),lerp(.09,.625-radius*cos(arc),reach))
      head.rotation.set(.16*reach-.288*lift-.117*alert+.024*motion*cos(time*1.54)
        +motion*.077*bite,glance+.075*chew,.081*lift-.048*reach,'YXZ')
      jaw.rotation.x=(reduced ? .084 : .17)*bite
      jaw.position.x=.008*sin(17*t)*motion*chew
      leaves.scale.setScalar(.001+chew*(1-.31*smoothstep(t,.85,.975)-.33*smoothstep(t,1.18,1.31)))
      leaves.rotation.set(-.19-.29*bite,.22*sin(15*t)*motion,.14)
      blink(time,.74*chew*(1-bite))
      tail.rotation.z=motion*(.17*sin(1.6*time)+.21*reach-.38*flick)
      for (let i=0;i<2;i++) {
        const s=i*2-1
        ears[i].rotation.set(.17*attention-.24*alert+.47*flick,
          .39*glance+s*(.081*sin(2*time+i)*motion+.28*flick),
          s*(-1.13+.36*lift-.82*flick+.16*alert-.11*reach))
      }
    }
  } else {
    const body=joint('Float'), head=joint('OtterHead'), shell=joint('Scallop'), tail=joint('OtterTail')
    const paws=pair('OtterPaw'), feet=pair('Flipper'), whiskers=pair('Whiskers')
    const grip=new T.Vector3(), cheek=new T.Vector3(), rest=new T.Vector3()
    const reach=Math.hypot(.077,.241,.211)
    pose=(t,time,variant,reduced,attention)=>{
      const first=variant%2===0, motion=reduced ? .28 : 1
      const perk=motion*hold(t,0,.147,.21,.46)
      const show=first ? motion*hold(t,0,.39,1.37,1.91) : 0
      const turn=first ? motion*(hold(t,.053,.519,.544,1.146)-hold(t,.544,1.146,1.2,1.807)) : 0
      const roll=first ? 0 : motion*(hold(t,0,.62,.71,1.483)-.26*hold(t,1.04,1.479,1.54,2))
      const groom=first ? 0 : hold(t,.164,.69,1.348,1.96)
      const sweep=first ? 0 : motion*(hold(t,.698,.963,.984,1.137)+hold(t,1.137,1.336,1.403,1.68))
      const look=.43*attention*(1-.9*groom-.74*show)
      body.rotation.set(motion*.03*sin(1.65*time)+.061*show,.046*attention,
        .592*roll+.045*motion*sin(1.41*time))
      body.position.y=motion*.01*sin(1.93*time)+.012*roll
      head.rotation.set(-.58+.032*sin(1.87*time)*motion+.39*show-.15*perk+.11*groom,
        look+.13*turn+.055*sin(time*1.08)*motion,-.245*roll-.065*turn,'YXZ')
      // One paw tips up as the other draws back. Leave the shell cupped on
      // the belly when both paws come up to comb the whiskers.
      shell.position.set(.013*turn,.257+.052*show-.038*groom,.102-.067*show+.023*groom)
      shell.rotation.set(-.94+.62*show-.325*groom,.91*turn,.253*turn,'YXZ')
      blink(time,.92*groom)
      tail.rotation.y=motion*.147*sin(1.42*time)+.224*roll
      for (let i=0;i<2;i++) {
        const s=i*2-1
        feet[i].rotation.set(motion*.064*sin(2.14*time+i*3)+s*.19*roll-.072*perk,s*.078*show,0)
        // Track both moving contact points in body space. Slide the shoulder
        // into the coat rather than shrinking or stretching the paw.
        grip.set(s*.102,.026,-.022).applyQuaternion(shell.quaternion).add(shell.position)
        cheek.set(s*(.121+.132*sweep),-.026,.293).applyQuaternion(head.quaternion).add(head.position)
        grip.lerp(cheek,groom)
        grip.y+=.076*sin(Math.PI*groom)
        const paw=paws[i]
        paw.position.set(s*.179,.013,-.143)
        paw.position.lerp(grip,1-reach/paw.position.distanceTo(grip))
        paw.quaternion.setFromUnitVectors(rest.set(-s*.077,.241,.211).normalize(),
          grip.sub(paw.position).normalize())
        whiskers[i].rotation.set(0,-s*.315*sweep,s*(-.29*sweep+.037*sin(3.28*time)*motion))
      }
    }
  }

  let last=2, previous=-1, blending=false
  return (elapsed,time,variant,reduced,attention)=>{
    const t=Math.min(2,elapsed)
    if (last<2 && (t<last || variant!==previous)) {
      for (const {node,from} of joints) {
        from.position.copy(node.position)
        from.quaternion.copy(node.quaternion)
        from.scale.copy(node.scale)
      }
      if (bend) priorBend=bend[0]
      blending=true
    }
    pose(t,reduced ? 0 : time,variant,reduced,attention)
    if (t>=.18) blending=false
    if (blending) {
      const weight=1-smoothstep(t,0,.18)
      for (const {node,from} of joints) {
        node.position.lerp(from.position,weight)
        node.quaternion.slerp(from.quaternion,weight)
        node.scale.lerp(from.scale,weight)
      }
      if (bend) bend[0]=lerp(bend[0],priorBend,weight)
    }
    last=t
    previous=variant
  }
}
