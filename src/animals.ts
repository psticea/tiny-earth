import * as T from 'three'

type Animal = 'elephant' | 'panda' | 'kangaroo' | 'penguin' | 'dolphin'
type Pose = (elapsed: number, time: number) => void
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

function gesture(name: Animal, model: T.Group): Pose {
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
      const head = joint('ElephantHead'), brush = joint('Brush')
      const left = joint('Fan-1'), right = joint('Fan1')
      return (t,time) => {
        const lift = smootherstep(t,0,.89)-smootherstep(t,1.04,2)
        const curl = 3*(lift + (1-lift)*(.055+.048*sin(time*1.6)))
        for (let i=0;i<bend.length;i++) bend[i] = Math.max(0,1-Math.abs(curl-i-1))
        trunk.rotation.z = .14*sin(time*1.31) + .16*lift
        head.rotation.set(.024*sin(time*1.04)-.18*lift,.075*sin(time*.79),.04*lift)
        left.rotation.y = .09*sin(time*1.21)+.29*pulse(t,.03,.58,1.71)
        right.rotation.y = -.09*sin(time*1.21+.34)-.29*pulse(t,.1,.67,1.8)
        brush.rotation.z = .2*sin(time*1.96)+.37*lift
      }
    }
    case 'panda': {
      const paw = joint('Wave'), head = joint('PandaHead'), resting = joint('RestingArm')
      return (t,time) => {
        const wave = smootherstep(t,0,.56)-smootherstep(t,1.41,2)
        const sway = sin(3.4*PI*(t-.53))
        paw.rotation.set(-.22*wave,.22*wave*sway,wave*(2.29+.29*sway))
        head.rotation.set(.04*cos(time*1.32)-.07*wave,.15*sin(time*.86)+.14*wave,.16*wave)
        resting.rotation.z = -.018*sin(time*1.95)
      }
    }
    case 'kangaroo': {
      const head = joint('RooHead')
      const tail = joint('RooTail')
      const legs = [joint('Hock-1'),joint('Hock1')]
      const arms = [joint('RooArm-1'),joint('RooArm1')]
      const ears = [joint('RooEar-1'),joint('RooEar1')]
      return (t,time) => {
        const u = clamp((t-.29)/.86,0,1)
        const hop = 4*u*(1-u)
        const crouch = pulse(t,0,.202,.36) + pulse(t,1.11,1.26,1.71)
        const push = pulse(t,.29,.464,.81)
        model.scale.y = 1-.08*crouch
        model.position.y = hop*.78
        model.rotation.x = -.14*sin(2*PI*u)
        tail.rotation.x = .3*push + .14*hop
        head.rotation.set(.038*sin(time*1.7) + .24*crouch - .12*hop,.17*sin(time*1.24),0)
        for (let i=0;i<2;i++) {
          legs[i].rotation.x = .91*push - .23*pulse(t,.701,.94,1.15)
          arms[i].rotation.x = -.09*sin(time*1.66+i) - .49*hop + .24*crouch
          ears[i].rotation.set(-.065*sin(time*2+i) - .47*push + .22*pulse(t,1.18,1.45,2),
            .24*sin(time*1.77+3*i),0)
        }
      }
    }
    case 'penguin': {
      const head = joint('PenguinHead'), left = joint('Wing-1'), right = joint('Wing1')
      return (t,time) => {
        const dive = smootherstep(t,0,.48) - smootherstep(t,1.27,2)
        const angle = 1.51*dive
        model.rotation.x = angle
        // Roll from the toes to the breast, keeping the beak clear of the ice.
        model.position.y = .23*sin(angle) - .023*sin(2*angle) + .012*(1-cos(angle))
        model.position.z = .88*(smootherstep(t,.08,1.22)-smootherstep(t,1.27,2))
        head.rotation.set(-1.42*dive+.04*sin(time*2),.29*sin(time*1.13)*(1-dive),0)
        const spread = dive*(1.06+.11*sin(11*t))
        left.rotation.set(.31*dive,0,-spread-.04*sin(time*2.8))
        right.rotation.set(.31*dive,0,spread+.04*sin(time*2.8+.41))
      }
    }
    case 'dolphin': {
      const dolphin = joint('Dolphin'), flex = weights('Spine')
      const left = joint('Flipper-1'), right = joint('Flipper1')
      const level = dolphin.position.y
      const spray = splash(model)
      return (t,time) => {
        const u = clamp((t-.18)/1.19,0,1)
        const leap = 4*u*(1-u)
        const dive = pulse(t,.74,1.24,1.71)
        const dip = .21*pulse(t,0,.169,.33) + .47*pulse(t,1.28,1.49,2)
        const stroke = .44*sin(time*3.1)*(1-leap)+.72*leap*cos(2*PI*u)
        flex[0] = Math.max(0,-stroke)
        flex[1] = Math.max(0,stroke)
        dolphin.position.y = level + .056 + .049*sin(time*3.1-1) + 1.29*leap - dip
        dolphin.position.z = -.5*pulse(t,0,.25,.84) + .58*pulse(t,.84,1.29,2)
        const pitch = -.1-.043*cos(time*3.1) - .78*pulse(t,0,.373,.8) + 1.09*dive
        dolphin.rotation.set(pitch,.11*sin(time*.92),.055*sin(time*1.86)+.21*leap)
        left.rotation.z = .14*sin(time*3.1-.4)+.25*leap
        right.rotation.z = -left.rotation.z
        spray(t)
      }
    }
  }
}

export function animalReaction(name: Animal, model: T.Group): Pose {
  const pose = gesture(name,model)
  // Blend from the exact interrupted pose on a rapid second tap.
  const joints: { node: T.Object3D, from: T.Object3D }[] = []
  const bends: { weights: number[], from: number[] }[] = []
  model.traverse(node => {
    if (!(node instanceof T.Mesh)) joints.push({node,from:new T.Object3D()})
    else if (node.morphTargetInfluences) bends.push({weights:node.morphTargetInfluences,from:[]})
  })
  let last = 2, restarting = false
  return (elapsed,time) => {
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
    pose(t,time)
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
