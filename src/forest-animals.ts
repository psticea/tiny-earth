import * as T from 'three'

type Species = 'bear' | 'lemur' | 'beaver'
type Pose = (elapsed: number, time: number, variant: number, reduced: boolean, attention: number) => void
const { sin, cos, PI } = Math
const { smoothstep, clamp } = T.MathUtils

function hold(t: number, start: number, peak: number, release: number, end: number) {
  return smoothstep(t,start,peak)-smoothstep(t,release,end)
}

// A handful of dry leaves at each landing; not part of the animal's hit area.
function leafLitter(model: T.Group) {
  const leaves=new T.InstancedMesh(new T.SphereGeometry(1,6,4),
    new T.MeshStandardMaterial({color:0xefbc60,roughness:1}),6)
  const matrix=new T.Matrix4(), size=new T.Vector3()
  leaves.frustumCulled=false
  leaves.raycast=()=>{}
  return (t: number) => {
    const first=t<1.57
    const age=t-(first ? .81 : 1.57)
    if (age<=0 || age>=.42) {
      if (leaves.parent) model.remove(leaves)
      return
    }
    if (!leaves.parent) model.add(leaves)
    for (let i=0;i<leaves.count;i++) {
      const u=clamp(age/(.354+.064*sin(i)),0,1), a=i*2.4
      const r=.034*sin(u*PI), d=.161+u*.22
      matrix.makeRotationY(a+4*u).scale(size.set(r,.26*r,1.42*r))
        .setPosition((first ? .35 : 0)+d*cos(a),.008+u*(1-u)*(.39+.17*cos(i)),d*sin(a))
      leaves.setMatrixAt(i,matrix)
    }
    leaves.instanceMatrix.needsUpdate=true
  }
}

export function forestReaction(name: Species, model: T.Group): Pose {
  const joints: {node: T.Object3D, from: T.Object3D}[]=[]
  function joint(id: string) {
    const node=model.getObjectByName(id)
    if (!node) throw new Error(`Missing ${name} joint: ${id}`)
    joints.push({node,from:new T.Object3D()})
    return node
  }
  const pair=(id: string)=>[joint(id+'-1'),joint(id+'1')]
  const head=joint(name==='bear' ? 'BearHead' : name==='beaver' ? 'BeaverHead' : 'LemurHead')
  const eyes=pair('Eye')
  function blink(time: number, rest: number) {
    const idle=hold(time%5.73,3.1,3.19,3.226,3.348)
    for (const eye of eyes) eye.scale.y=1-.93*Math.max(idle,rest)
  }
  const bends: {values: number[], from: number}[]=[]
  let pose: Pose
  if (name==='beaver') {
    const back=joint('BeaverBack'), arms=joint('BeaverArms'), tail=joint('Paddle')
    pose=(t,time,variant,reduced,attention)=>{
      const nibble=variant%2===0, motion=reduced ? .27 : 1
      const perk=hold(t,0,.14,.16,.34)*motion
      const lift=nibble ? hold(t,.09,.49,1.14,1.61) : 0
      const bite=nibble ? hold(t,.44,.62,.66,.84)+hold(t,.85,1.02,1.06,1.28) : 0
      const pat=nibble ? 0 : hold(t,.03,.47,.53,.75)+.18*hold(t,.75,.87,.88,.99)
      const thump=nibble ? 0 : hold(t,.6,.75,.77,1.01)
      const look=nibble ? hold(t,1.22,1.53,1.61,2) : hold(t,.81,1.18,1.52,2)
      const breath=reduced ? 0 : .011*sin(time*2.27)
      blink(time,reduced ? 0 : Math.max(.6*bite,thump))
      back.scale.y=1+breath+motion*(.047*look-.074*thump+.024*pat)
      tail.rotation.x=motion*(.79*pat-.029*thump)
      // Bring the paws and twig up together; centre the teeth over the bark.
      arms.position.z=.095+motion*(.029*lift-.012*bite)
      arms.rotation.x=motion*(-.269*lift-.027*bite+.081*thump-.076*perk)
      head.rotation.set(
        motion*(.028*sin(1.7*time)*(1-lift)-.13*perk-.146*lift+.214*bite-.39*look+.16*thump),
        (.39*attention+.078*sin(.94*time)*motion)*(1-lift),
        motion*(.15*look-.083*pat+.026*bite),'YXZ')
    }
  } else if (name==='bear') {
    const ears=pair('BearEar'), arms=pair('BearArm')
    const body=joint('BearBack'), nose=joint('Snuffle')
    const elbows=pair('BearElbow'), paws=pair('BearPaw')
    pose=(t,time,variant,reduced,attention)=>{
      const first=variant%2===0, motion=reduced ? .45 : 1
      const rise=first ? hold(t,.059,.676,1.259,1.85)*motion : 0
      const sniff=first ? motion*(hold(t,.57,.74,.77,.943)+hold(t,.96,1.14,1.17,1.38)) : 0
      const rub=first ? 0 : hold(t,0,.52,1.398,2)
      const stroke=rub*motion*cos(12.08*(t-.69))
      const perk=hold(t,0,.173,1.55,2)
      const breath=.012*sin(time*1.78)
      // Rotate around the haunches; the hind feet never leave the clearing.
      body.position.z=-.445-.098*rise
      body.rotation.x=-.723*rise
      body.scale.y=1+breath+.041*sniff
      blink(time,rub*.83)
      head.rotation.set(.352*rise-.134*sniff-.076*perk+.026*sin(1.41*time)+.386*rub-.067*stroke,
        (.315*attention+.069*sin(.83*time))*(1-rub)+.269*rub+.127*rise*sin(5*t),
        -.156*rub+.058*stroke+.054*rise,'YXZ')
      nose.scale.setScalar(1+.113*sniff)
      nose.position.y=-.005+.015*sniff
      for (let i=0;i<2;i++) {
        const s=2*i-1, reach=i===1 ? rub : 0, sweep=i===1 ? stroke : 0
        ears[i].rotation.set(.067*sin(1.74*time+i)-.253*perk-.097*sniff,
          .39*s+.27*attention,s*(.066*perk-.16*sniff))
        arms[i].scale.y=1-.896*breath
        arms[i].rotation.set(.822*rise-.845*reach-.12*sweep,0,s*.143*rise+.187*reach)
        elbows[i].rotation.set(-.44*rise-.686*reach+.022*sweep,0,0)
        paws[i].rotation.x=.32*reach+(.48+.12*s)*rise
      }
    }
  } else {
    const ears=pair('LemurEar'), arms=pair('LemurArm')
    const hip=joint('Spring'), spine=joint('LemurSpine'), tail=joint('Rings')
    const feet=pair('LemurFoot'), hands=pair('LemurHand')
    for (const leg of pair('LemurLeg')) {
      const mesh=leg.getObjectByProperty('isMesh',true) as T.Mesh
      bends.push({values:mesh.morphTargetInfluences!,from:0})
    }
    const leaves=leafLitter(model)
    pose=(t,time,variant,reduced,attention)=>{
      const first=variant%2===0, motion=reduced ? .36 : 1
      const u=first ? clamp((t-.23)/.58,0,1) : 0
      const v=first ? clamp((t-1.08)/.49,0,1) : 0
      const jump=motion*4*(u*(1-u)+.73*v*(1-v))
      const bank=motion*(sin(PI*u)-sin(PI*v))
      const crouch=first ? motion*(hold(t,0,.146,.155,.23)+hold(t,.81,.912,.957,1.08)
        +.72*hold(t,1.57,1.683,1.691,1.914)) : 0
      const sit=first ? 0 : hold(t,0,.501,1.47,2)
      const bask=first ? 0 : hold(t,.215,.77,1.27,1.83)
      const alert=hold(t,0,.14,1.69,2)
      const dip=.061*crouch, breath=.01*sin(2.17*time)
      blink(time,bask)
      hip.position.set(.35*motion*(u-v),.342+.262*jump-.157*sit-dip,-.177)
      hip.rotation.z=-.191*bank
      spine.rotation.x=-.94*sit+.056*crouch-.108*jump
      spine.scale.y=1+breath
      head.rotation.set(.041*sin(1.66*time)-.15*alert+.91*sit-.286*bask+.126*jump,
        (.44*attention+.117*sin(.96*time))*(1-.7*bask)+.377*bank,.218*bank-.092*bask,'YXZ')
      tail.rotation.set(.079*cos(1.24*time)+.104*sit-.13*jump+.19*motion*(u-v),.073*sin(1.6*time)+.17*bask,
        .083*sin(time*1.39)+.59*Math.max(bank,0)+.336*motion*(u-v)-.104*bask)
      for (let i=0;i<2;i++) {
        const s=i*2-1
        ears[i].rotation.set(.062*sin(2*time+i)-.224*alert+.37*jump,.47*s+.23*attention,-s*.16*bask)
        bends[i].values[0]=sit+dip/.157+.46*jump
        feet[i].position.y=-.342+.157*sit+dip+.072*jump
        feet[i].rotation.x=.57*jump+.188*s*bank
        arms[i].rotation.set(.94*sit-.401*jump,-s*.32*bask,
          s*((reduced ? 1.35 : 1.852)*bask+.32*jump+.239*sit)+.17*bank,'XZY')
        arms[i].scale.y=1-dip/.389-.674*breath
        hands[i].rotation.set(.471*jump+.85*bask,s*.59*bask,-s*.16*bask)
      }
      leaves(first && !reduced ? t : 2)
    }
  }

  // Interrupt from the currently displayed pose, even mid-blend.
  let last=2, previous=-1, blending=false
  return (elapsed,time,variant,reduced,attention)=>{
    const t=Math.min(2,elapsed)
    if (last<2 && (t<last || variant!==previous)) {
      for (const {node,from} of joints) {
        from.position.copy(node.position)
        from.quaternion.copy(node.quaternion)
        from.scale.copy(node.scale)
      }
      for (const bend of bends) bend.from=bend.values[0]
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
      for (const {values,from} of bends) values[0]=T.MathUtils.lerp(values[0],from,weight)
    }
    previous=variant
    last=t
  }
}
