import * as T from 'three'

type Species = 'llama' | 'bison' | 'sloth' | 'reindeer' | 'fennec' | 'turtle'
type Pose = (elapsed: number, time: number, variant: number, reduced: boolean, attention: number) => void
const { sin, cos, PI } = Math
const { smoothstep } = T.MathUtils

function lift(t: number, peak: number, release: number, end = 2) {
  return smoothstep(t,0,peak)-smoothstep(t,release,end)
}

// One small reusable batch per emitter, never counted as part of the tap target.
function particles(model: T.Group, water = false) {
  const material = water
    ? new T.MeshPhongMaterial({ color:0xb7f6ff, specular:0xffffff, shininess:16, transparent:true, depthWrite:false })
    : new T.MeshBasicMaterial({ color:0xf5d09a, transparent:true, depthWrite:false })
  const batch = new T.InstancedMesh(new T.SphereGeometry(1,8,6),material,10)
  batch.raycast = () => {}
  batch.frustumCulled = false
  const matrix = new T.Matrix4()
  return (t: number, reduced: boolean, kind: 'paw' | 'shake' | 'dig' | 'trail' | 'blow' | 'rise') => {
    const start = kind==='paw' ? .49 : kind==='rise' ? .75 : .15
    if (t<=start || t>=2) {
      if (batch.parent) model.remove(batch)
      return
    }
    if (!batch.parent) model.add(batch)
    batch.count = reduced ? 4 : 10
    material.opacity = (water ? .78 : .57)*lift(t,.34,1.52)
    for (let i=0;i<batch.count;i++) {
      const a = 2.4*i, side = i%2 ? 1 : -1
      const born = start+(water ? i/batch.count : (i%2)*.66+.19*i/batch.count)
      const age = T.MathUtils.clamp((t-born)/(water ? .78 : .59),0,1)
      const radius = ((water ? .061 : .077)+.014*sin(a))*sin(PI*age)
      let x, y, z
      if (water) {
        const scatter = kind==='blow' ? .17 : .31
        x = scatter*sin(a+age)+.043*cos(10*age)+(kind==='rise' ? .44 : 0)
        y = .35+.98*age+(kind==='blow' ? .27 : 0)
        z = 1.36+scatter*cos(a)-(kind==='trail' ? i*.12 : 0)
      } else if (kind==='shake') {
        x = side*(.18+age*.37)
        y = .71+.23*sin(a)+age*.27
        z = .11+.31*cos(a)+.15*age
      } else {
        const paw = kind==='paw'
        x = (paw ? .27 : side*.145)+.12*cos(a)+side*age*.32
        y = .012+age*(1-age)*(.77+.31*sin(a))
        z = (paw ? .37 : .29)-age*(.37+.17*cos(a))
      }
      matrix.makeScale(radius,radius*(water ? 1 : .84),radius).setPosition(x,y,z)
      batch.setMatrixAt(i,matrix)
    }
    batch.instanceMatrix.needsUpdate = true
  }
}

function poseFor(name: Species, model: T.Group): Pose {
  function joint(id: string) {
    const node = model.getObjectByName(id)
    if (!node) throw new Error(`Missing ${name} joint: ${id}`)
    return node
  }
  const pair = (id: string) => [joint(id+'-1'),joint(id+'1')]
  switch (name) {
    case 'llama': {
      const neck=joint('LlamaNeck'), head=joint('LlamaHead'), ears=pair('LlamaEar')
      const jaw=joint('Chew'), grass=joint('Grass'), tail=joint('Plume')
      return (t,time,variant,reduced,attention) => {
        const motion = reduced ? .48 : 1, action = variant%3
        const tilt = action===0 ? motion*(lift(t,.41,.88,1.42)-.48*lift(t-1.07,.4,.46,.93)) : 0
        const sniff = action===1 ? lift(t,.54,1.29)*motion : 0
        const chew = action===2 ? lift(t,.29,1.48) : 0
        const nibble = chew*sin(16*t)
        neck.rotation.set(.49*sniff+.05*chew+.018*sin(time*1.55),.13*attention,-.12*tilt)
        head.rotation.set(.036*sin(time*1.87)-.31*sniff+.111*sniff*cos(16*t)+.067*nibble,
          .26*attention+.098*sin(time*.86)+.16*tilt,-.5*tilt+.09*chew)
        ears[0].rotation.set(.13*cos(time*1.14)+.38*tilt,.34*sniff,.24*tilt)
        ears[1].rotation.set(.12*sin(time*1.21)-.32*tilt,-.34*sniff,.19*tilt)
        jaw.rotation.set(.2*(chew+nibble),.16*nibble,0)
        grass.scale.setScalar(.001+chew*(1.19-.68*smoothstep(t,.47,1.67)))
        grass.rotation.z = .31*nibble
        tail.rotation.y = .21*sin(time*1.7)+.4*sniff
      }
    }
    case 'bison': {
      const cape=joint('Mantle'), head=joint('BisonHead'), leg=joint('Paw'), tail=joint('BisonTail')
      const dust=particles(model)
      return (t,time,variant,reduced,attention) => {
        const paw = variant%2===0, motion = reduced ? .45 : 1
        const act = lift(t,.24,1.41)*motion
        const shake = paw ? 0 : act*sin(16*t)
        const reach = paw ? motion*(lift(t,.32,.34,.72)+lift(t-.66,.32,.34,.72)) : 0
        cape.rotation.set(.013*cos(1.81*time)+.09*reach,.13*shake,.18*shake)
        head.rotation.set(.044*sin(1.52*time)+.14*reach,.19*attention+.065*sin(.8*time)+.31*shake,
          -.14*shake+.11*reach)
        leg.rotation.set(-.72*reach,0,.32*reach)
        leg.position.y = .491+.038*reach
        tail.rotation.z = .18*sin(1.2*time)+.55*act*sin(8*t)
        dust(t,reduced,paw?'paw':'shake')
      }
    }
    case 'sloth': {
      const swing=joint('Swing'), head=joint('SlothHead'), hands=pair('Reach')
      return (t,time,variant,reduced,attention) => {
        const motion = reduced ? .39 : 1, action = variant%3
        const rock = action===0 ? motion*lift(t,.26,1.38)*sin(4.55*t+.15) : 0
        const wave = action===1 ? lift(t,.48,1.52) : 0
        const hang = action===2 ? lift(t,.78,1.23) : 0
        swing.rotation.x = .032*sin(time*1.34)+.52*rock
        head.position.y = .388-.119*hang
        head.rotation.set(-.31+.05*sin(time*.99)-.32*rock,.31*attention+.12*sin(time*.69),
          -.14-.18*wave+(reduced ? .72 : 3.1)*hang,'YXZ')
        for (let i=0;i<2;i++) {
          const s = i*2-1
          const hello = i===1 ? wave : 0
          hands[i].rotation.set(.28*hang+.45*hello,-s*(.58*hang+.23*hello),
            -s*(1.62*hang+hello*(.81+motion*.32*sin(8*t))),'YZX')
        }
      }
    }
    case 'reindeer': {
      const neck=joint('DeerNeck'), head=joint('DeerHead'), ears=pair('DeerEar')
      return (t,time,variant,reduced,attention) => {
        const shake = variant%2===0
        const toss = shake ? lift(t,.26,1.29)*(reduced ? .36 : 1) : 0
        const graze = shake ? 0 : lift(t,.67,1.32)
        neck.rotation.set(.024*sin(time*1.62)*(1-graze)+1.817*graze-.17*toss,
          .14*attention+.19*toss*sin(t*13),.11*toss*cos(t*13))
        head.rotation.set(.041*cos(time*1.16)-.69*graze+.08*graze*sin(14*t)+.13*toss*cos(12*t),
          .19*attention+.085*sin(.94*time)+.48*toss*sin(13*t+.47)+.18*graze*sin(t*8),
          .17*toss*cos(13*t))
        ears[0].rotation.x = .12*sin(time*1.34)+.48*toss*sin(12.7*t)
        ears[1].rotation.x = .12*cos(time*1.28)-.48*toss*sin(12.7*t)
      }
    }
    case 'fennec': {
      const body=joint('FoxBody'), head=joint('FoxHead'), ears=pair('Listen')
      const front=pair('Dig'), back=pair('Haunch'), tail=joint('FoxTail')
      const fur=tail.getObjectByProperty('isMesh',true) as T.Mesh
      const sand=particles(model)
      return (t,time,variant,reduced,attention) => {
        const action = variant%3, motion = reduced ? .5 : 1
        const swivel = action===0 ? lift(t,.28,1.36) : 0
        const dig = action===1 ? lift(t,.33,1.37) : 0
        const curl = action===2 ? lift(t,.72,1.24) : 0
        const turn = swivel*(.86*attention+.21*sin(7*t)*motion)
        const crouch = .14*curl+.044*dig
        body.position.y = .312-crouch
        body.rotation.x = .24*dig
        head.position.y = .176-.113*curl
        head.rotation.set(.036*sin(time*1.9)+dig*(.27+.09*sin(t*15)*motion)+.39*curl,
          (.31*attention+.11*sin(.89*time)+.43*turn)*(1-curl)-1.54*curl,
          .21*swivel*cos(6*t)*motion-.15*curl,'YXZ')
        tail.rotation.y = .064*sin(time*1.83)*(1-curl)+.26*dig*sin(7*t)*motion
        fur.morphTargetInfluences![0] = curl
        for (let i=0;i<2;i++) {
          const s = i*2-1, stroke = s*dig*motion
          ears[i].rotation.set(.056*cos(time*1.67+i)-.38*swivel-.73*curl-.28*dig,
            s*(.15-.68*swivel)+turn+.13*attention,
            s*(.23*swivel+.19*motion*swivel*sin(8*t+i)+.037*sin(time*2+i)))
          front[i].position.y = .29-crouch-.012*dig+.04*stroke*sin(15*t)
          front[i].scale.y = 1-(crouch+.041*dig)/.29
          front[i].rotation.x = -.34*dig+.67*stroke*cos(15*t)
          back[i].position.y = .29-.14*curl
          back[i].scale.y = 1-.14*curl/.29
        }
        sand(action===1 ? t : 2,reduced,'dig')
      }
    }
    case 'turtle': {
      const body=joint('Swim'), head=joint('TurtleHead'), fins=pair('Paddle'), feet=pair('Steer')
      const bubbles=particles(model,true)
      return (t,time,variant,reduced,attention) => {
        const action = variant%3, motion = reduced ? .54 : 1
        const dip = action===0 ? lift(t,.72,1.14) : 0
        const blow = action===1 ? lift(t,.42,1.43) : 0
        const rise = action===2 ? lift(t,.39,.54,1.16) : 0
        const swim = action===2 ? lift(t,.98,1.25)*motion : 0
        const stroke = .16*sin(2.15*time)+.43*(dip+swim)*sin(9*t)*motion
        const depth = reduced ? .88 : 1
        body.position.set(.54*swim,.438+.044*sin(time*2.15)-depth*(.86*dip+.79*rise)+.14*swim,.24*swim-.26*dip)
        body.rotation.set(.033*cos(time*2.15)+motion*(.27*dip*sin(t*3)-.21*swim-.085*blow),
          .072*sin(time*.92)+.19*swim,.058*sin(time*1.45)+.2*swim*sin(t*3))
        head.rotation.set(-.044*cos(time*1.76)-.41*blow+.14*dip,.27*attention+.105*sin(time*.9),0)
        for (let i=0;i<2;i++) {
          const s = i*2-1
          fins[i].rotation.set(-.32*stroke,-s*.52*stroke,s*stroke)
          feet[i].rotation.y = s*(.12*cos(time*2.15)+.14*swim)
        }
        bubbles(t,reduced,action===0?'trail':action===1?'blow':'rise')
      }
    }
  }
}

export function wildlifeReaction(name: Species, model: T.Group): Pose {
  const pose = poseFor(name,model)
  const eyes=[model.getObjectByName('Eye-1'),model.getObjectByName('Eye1')]
  const joints: { node: T.Object3D, from: T.Object3D }[] = []
  const bends: { values: number[], from: number[] }[] = []
  model.traverse(node=>{
    if (node instanceof T.Mesh) {
      const values = node.morphTargetInfluences
      if (values) bends.push({values,from:values.slice()})
    } else joints.push({node,from:new T.Object3D()})
  })
  let last=2, previous=-1, blending=false
  return (elapsed,time,variant,reduced,attention) => {
    const t = Math.min(2,elapsed)
    if (last<2 && (t<last || variant!==previous)) {
      for (const {node,from} of joints) {
        from.position.copy(node.position)
        from.quaternion.copy(node.quaternion)
        from.scale.copy(node.scale)
      }
      for (const {values,from} of bends) {
        for (let i=0;i<values.length;i++) from[i]=values[i]
      }
      blending=true
    }
    pose(t,time,variant,reduced,attention)
    const blink=reduced ? 0 : lift(time%5.63-3,.09,.12,.22)
    const curl=name==='fennec' && variant%3===2 ? lift(t,.72,1.24) : 0
    for(const eye of eyes) if (eye) eye.scale.y=1-.94*Math.max(blink,curl)
    if (t>=.18) blending=false
    if (blending) {
      const weight = 1-smoothstep(t,0,.18)
      for (const {node,from} of joints) {
        node.position.lerp(from.position,weight)
        node.quaternion.slerp(from.quaternion,weight)
        node.scale.lerp(from.scale,weight)
      }
      for (const {values,from} of bends) {
        for (let i=0;i<values.length;i++) values[i]=T.MathUtils.lerp(values[i],from[i],weight)
      }
    }
    previous=variant
    last=t
  }
}
