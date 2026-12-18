import * as T from 'three'

type Animal = 'elephant' | 'panda' | 'kangaroo' | 'penguin' | 'dolphin'
type Pose = (elapsed: number, time: number, variant: number, reduced: boolean, attention: number) => void
const { sin, cos, PI } = Math
const { clamp, smootherstep } = T.MathUtils

function pulse(t: number, start: number, peak: number, end: number) {
  return smootherstep(t,start,peak) - smootherstep(t,peak,end)
}

function splash(model: T.Group) {
  // Stay at the waterline as the dolphin dives through the spray.
  const ring = new T.Mesh(new T.RingGeometry(.925,1,36).rotateX(-PI/2),
    new T.MeshBasicMaterial({color:0xfff8db,transparent:true,depthWrite:false}))
  ring.position.set(0,.37,1.06)
  const drops = new T.InstancedMesh(new T.SphereGeometry(1,8,6),
    new T.MeshBasicMaterial({color:0xb9fcff}),10)
  drops.frustumCulled = false
  drops.raycast = ring.raycast = () => {}
  const matrix = new T.Matrix4()
  return (t: number) => {
    const age = t - 1.07
    if (age <= 0 || t >= 2) {
      if (ring.parent) model.remove(ring,drops)
      return
    }
    if (!ring.parent) model.add(ring,drops)
    drops.visible = age < .66
    ring.scale.setScalar(.24 + age*1.55)
    ring.material.opacity = .92*(1-age/.93)
    if (!drops.visible) return
    for (let i=0;i<drops.count;i++) {
      const a = 2*PI*i/drops.count
      const u = Math.min(1,age/(.66-.14*(i%3)))
      const r = .21+u*(.86+.2*cos(3*a))
      const size = (.072+.019*sin(3*a))*(1-u*u)
      matrix.makeScale(size,size*1.45,size)
        .setPosition(r*sin(a),.36+4*u*(1-u)*(.64+.23*cos(5*a)),1.06+r*cos(a))
      drops.setMatrixAt(i,matrix)
    }
    drops.instanceMatrix.needsUpdate = true
  }
}

function gesture(name: Animal, model: T.Group, sprayTarget:T.Group): Pose {
  function joint(id: string) {
    const node = model.getObjectByName(id)
    if (!node) throw new Error(`Missing ${name} joint: ${id}`)
    return node
  }
  function weights(id: string) {
    const skin = joint(id).getObjectByProperty('isMesh',true)
    if (!(skin instanceof T.Mesh) || !skin.morphTargetInfluences) throw new Error(`Missing ${id} bends`)
    return skin.morphTargetInfluences
  }
  switch (name) {
    case 'elephant': {
      const trunk = joint('Trunk'), bend = weights('Trunk')
      const skin=trunk.getObjectByProperty('isMesh',true)
      if (!(skin instanceof T.Mesh)) throw new Error('Missing elephant trunk')
      const tip=new T.Vector3(), aim=new T.Vector3(), drop=new T.Vector3()
      const head = joint('ElephantHead'), brush = joint('Brush')
      const left = joint('Fan-1'), right = joint('Fan1')
      const spray=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:0xa3eeff}),18)
      spray.visible=false
      spray.raycast=()=>{}
      spray.frustumCulled=false
      model.add(spray)
      const matrix=new T.Matrix4()
      return (t,time,variant,reduced,attention) => {
        const lift = (smootherstep(t,0,.74)-smootherstep(t,1.18,2))*(variant===2 ? 1.1 : 1)
        const curl = 3*(lift + (1-lift)*(.055+.048*sin(time*1.6)))
        for (let i=0;i<bend.length;i++) bend[i] = Math.max(0,1-Math.abs(curl-i-1))
        trunk.rotation.z = .14*sin(time*1.31) + .16*lift
        head.rotation.set(.024*sin(time*1.04)-(variant===2?.38:.18)*lift,.075*sin(time*.79)+attention*.32,.04*lift)
        const spraying=variant===1 && t>.42 && t<1.75
        if (spraying && !spray.visible) {
          // Aim once at the shoulders or cab so the explorer can leave the arc.
          sprayTarget.getWorldPosition(aim)
          model.worldToLocal(aim)
        }
        spray.visible=spraying
        if (spray.visible) {
          // The final ring of the bent trunk closes at the centre of the tip.
          skin.getVertexPosition(skin.geometry.attributes.position.count-1,tip)
          model.worldToLocal(skin.localToWorld(tip))
          spray.count=reduced?5:18
          for (let i=0;i<spray.count;i++) {
            const age=clamp((t-.42-i*.035)/.71,0,1)
            drop.lerpVectors(tip,aim,age)
            drop.y+=(reduced ? .25 : .85+.12*cos(i*4))*sin(PI*age)
            drop.x+=.31*age*sin(i*2.4)
            drop.z+=.31*age*cos(i*2.4)
            const r=.035*sin(PI*age)**.6
            matrix.makeScale(r,r*1.38,r).setPosition(drop)
            spray.setMatrixAt(i,matrix)
          }
          spray.instanceMatrix.needsUpdate=true
        }
        const fan=reduced ? .12 : .43
        left.rotation.y = .06*sin(time*1.21)+fan*pulse(t,.03,.58,1.71)
        right.rotation.y = -.06*sin(time*1.21+.34)-fan*pulse(t,.1,.67,1.8)
        brush.rotation.z = .2*sin(time*1.96)+.37*lift
      }
    }
    case 'panda': {
      const paw = joint('Wave'), head = joint('PandaHead'), resting = joint('RestingArm')
      const bamboo = joint('Bamboo')
      return (t,time,variant,reduced,attention) => {
        const amount = smootherstep(t,0,.56)-smootherstep(t,1.41,2)
        const wave = variant===0 ? amount : 0
        const nibble = variant===1 ? amount : 0
        const roll = variant===2 ? amount : 0
        bamboo.scale.setScalar(.0001+nibble)
        bamboo.visible=nibble>0
        bamboo.position.y=.5+.063*nibble+.014*sin(18*t)
        bamboo.rotation.z=-.35+.093*cos(12*t)
        model.rotation.x=-(reduced?.4:1.39)*roll
        model.position.z=.28*roll
        model.position.y=.41*sin(-model.rotation.x)
        const sway = sin(3.4*PI*(t-.53))
        paw.rotation.set(-.22*wave-.93*nibble-.72*roll,.22*wave*sway,wave*(2.29+.29*sway))
        head.rotation.set(.04*cos(time*1.32)-.07*wave+nibble*(.146+.067*sin(18*t)),
          (.15*sin(time*.86)+attention*.5)*(1-nibble)+.14*wave,.16*wave)
        resting.rotation.set(-.79*nibble-.84*roll,0,-.018*sin(time*1.95))
      }
    }
    case 'kangaroo': {
      const head = joint('RooHead')
      const dust=new T.InstancedMesh(new T.SphereGeometry(1,8,5),
        new T.MeshBasicMaterial({color:0xf4bf88,transparent:true,opacity:.68,depthWrite:false}),7)
      dust.frustumCulled=false
      dust.raycast=()=>{}
      model.add(dust)
      const puff=new T.Matrix4()
      const tail = joint('RooTail')
      const legs = [joint('Hock-1'),joint('Hock1')]
      const arms = [joint('RooArm-1'),joint('RooArm1')]
      const ears = [joint('RooEar-1'),joint('RooEar1')]
      const joey=joint('Joey')
      return (elapsed,time,variant,reduced,attention) => {
        const t = variant===0 ? elapsed : 2
        const scratch = variant===1 ? pulse(elapsed,0,.55,2) : 0
        const peek = variant===2 ? pulse(elapsed,0,.7,2) : 0
        joey.visible=peek>0
        joey.scale.setScalar(.0001+peek)
        joey.rotation.y=.41*sin(5*elapsed)
        const u = clamp((t-.29)/.86,0,1)
        const hop = 4*u*(1-u)*(reduced?.4:1)
        const age=clamp((t-1.14)/.61,0,1)
        dust.visible=age>0 && age<1 && !reduced
        if (dust.visible) {
          for (let i=0;i<dust.count;i++) {
            const r=(.07+.045*cos(i*3))*sin(age*PI)
            const spread=.16+age*.42
            puff.makeScale(r*1.3,r*.62,r).setPosition(spread*cos(i*2.4),.03+age*.15,spread*sin(i*2.4))
            dust.setMatrixAt(i,puff)
          }
          dust.instanceMatrix.needsUpdate=true
        }
        const crouch = pulse(t,0,.202,.36) + pulse(t,1.11,1.26,1.71)
        const push = pulse(t,.29,.464,.81)
        model.scale.y = 1-.08*crouch
        model.position.y = hop*.78
        model.rotation.x = -.14*sin(2*PI*u)
        tail.rotation.x = .3*push + .14*hop
        head.rotation.set(.038*sin(time*1.7) + .24*crouch - .12*hop+.58*peek,.17*sin(time*1.24)+.45*attention,-scratch*.4)
        for (let i=0;i<2;i++) {
          legs[i].rotation.x = .91*push - .23*pulse(t,.701,.94,1.15)
          arms[i].rotation.x = -.09*sin(time*1.66+i) - .49*hop + .24*crouch
          if (i===1) arms[i].rotation.x -= scratch*(2.7+.19*sin(elapsed*19))
          ears[i].rotation.set(-.065*sin(time*2+i) - .47*push + .22*pulse(t,1.18,1.45,2),
            .24*sin(time*1.77+3*i),0)
        }
      }
    }
    case 'penguin': {
      const head = joint('PenguinHead'), left = joint('Wing-1'), right = joint('Wing1')
      return (t,time,variant,reduced,attention) => {
        const amount=smootherstep(t,0,.48) - smootherstep(t,1.27,2)
        const dive = variant===0 ? amount : 0
        const waddle=variant===1 ? amount : 0
        const flap=variant===2 ? amount : 0
        model.rotation.z=.19*waddle*sin(t*14)
        const angle = 1.51*dive
        model.rotation.x = angle
        // Roll from the toes to the breast, keeping the beak clear of the ice.
        model.position.y = .23*sin(angle) - .023*sin(2*angle) + .012*(1-cos(angle))
        model.position.z = (reduced?.25:1)*(variant===0 ? .88*(smootherstep(t,.08,1.22)-smootherstep(t,1.27,2)) : .48*waddle)
        model.position.x = .1*waddle*attention
        head.rotation.set(-1.42*dive+.04*sin(time*2),(.29*sin(time*1.13)+.41*attention)*(1-dive),0)
        const spread = dive*(1.06+.11*sin(11*t)) + flap*(.72+.52*sin(16*t))
        left.rotation.set(.31*dive,0,-spread-.04*sin(time*2.8))
        right.rotation.set(.31*dive,0,spread+.04*sin(time*2.8+.41))
      }
    }
    case 'dolphin': {
      const dolphin = joint('Dolphin'), flex = weights('Spine')
      const left = joint('Flipper-1'), right = joint('Flipper1')
      const level = dolphin.position.y
      const spray = splash(model)
      return (elapsed,time,variant,reduced,attention) => {
        const t=variant===0 ? elapsed : 2
        const swim=variant===2 ? pulse(elapsed,0,1.1,2) : 0
        const spin=variant===1 ? pulse(elapsed,0,.91,2) : 0
        const u = clamp((t-.18)/1.19,0,1)
        const leap = 4*u*(1-u)
        const dive = pulse(t,.74,1.24,1.71)
        const dip = .21*pulse(t,0,.169,.33) + .47*pulse(t,1.28,1.49,2)
        const stroke = .44*sin(time*3.1)*(1-leap)+.72*leap*cos(2*PI*u)
        flex[0] = Math.max(0,-stroke)
        flex[1] = Math.max(0,stroke)
        dolphin.position.y = level + .056 + .049*sin(time*3.1-1) + (reduced?.55:1.29)*leap - dip + .54*spin
        dolphin.position.z = -.5*pulse(t,0,.25,.84) + .58*pulse(t,.84,1.29,2) + .48*swim
        dolphin.position.x = .22*swim*attention
        const pitch = -.1-.043*cos(time*3.1) - .78*pulse(t,0,.373,.8) + 1.09*dive
        const roll = variant===1 && !reduced ? 2*PI*smootherstep(elapsed,.1,1.8) : .4*spin
        dolphin.rotation.set(pitch,.11*sin(time*.92)+.12*attention,.055*sin(time*1.86)+.21*leap+roll)
        left.rotation.z = .14*sin(time*3.1-.4)+.25*leap
        right.rotation.z = -left.rotation.z
        spray(t)
      }
    }
  }
}

export function animalReaction(name: Animal, model: T.Group, sprayTarget:T.Group): Pose {
  const pose = gesture(name,model,sprayTarget)
  const eyes=[model.getObjectByName('Eye-1'),model.getObjectByName('Eye1')]
  // Blend from the exact interrupted pose on a rapid second tap.
  const joints: { node: T.Object3D, from: T.Object3D }[] = []
  const bends: { weights: number[], from: number[] }[] = []
  model.traverse(node => {
    if (!(node instanceof T.Mesh)) joints.push({node,from:new T.Object3D()})
    else if (node.morphTargetInfluences) bends.push({weights:node.morphTargetInfluences,from:[]})
  })
  let last = 2, restarting = false
  return (elapsed,time,variant,reduced,attention) => {
    const t = Math.min(2,elapsed)
    if (t < last && last < 2) {
      restarting = true
      for (const bend of bends) bend.from = bend.weights.slice()
      for (const {node,from} of joints) {
        from.position.copy(node.position)
        from.quaternion.copy(node.quaternion)
        from.scale.copy(node.scale)
      }
    }
    pose(t,time,variant%3,reduced,attention)
    const blink=reduced ? 0 : pulse(time%5.37,3.1,3.21,3.32)
    for(const eye of eyes) if (eye) eye.scale.y=1-.94*blink
    if (t >= .17) restarting = false
    if (restarting) {
      const weight = 1-smootherstep(t,0,.17)
      for (const {weights,from} of bends) {
        for (let i=0;i<weights.length;i++) weights[i] = T.MathUtils.lerp(weights[i],from[i],weight)
      }
      for (const {node,from} of joints) {
        node.position.lerp(from.position,weight)
        node.quaternion.slerp(from.quaternion,weight)
        node.scale.lerp(from.scale,weight)
      }
    }
    last = t
  }
}
