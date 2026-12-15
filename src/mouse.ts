import * as T from 'three'
import { earth } from './world.ts'
import type { Surface } from './surface.ts'

const { lerp, damp } = T.MathUtils
const up = new T.Vector3(0,1,0)

function tracks(world: T.Group) {
  const ring = new T.RingGeometry(.95,1,36).rotateX(-Math.PI / 2)
  const print = new T.CircleGeometry(1,12).rotateX(-Math.PI / 2)
  const pool = Array.from({length: 24}, () => {
    const mesh = new T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>(print, new T.MeshBasicMaterial({ transparent:true, depthWrite:false }))
    mesh.visible = false
    world.add(mesh)
    return { mesh, age: 0 }
  })
  let next = 0
  return {
    leave(pose: T.Quaternion, offset: T.Vector3, yaw: number, ripple: boolean, wet: boolean) {
      const mark = pool[next++ % pool.length]
      mark.age = 0
      const { mesh } = mark
      mesh.geometry = ripple ? ring : print
      mesh.material.color.set(ripple ? 0xfffcec : wet ? 0x225f6a : 0x925e39)
      mesh.position.copy(offset).applyQuaternion(pose)
      mesh.quaternion.copy(pose)
      mesh.rotateY(yaw)
      mesh.visible = true
    },
    update(dt: number) {
      for (const mark of pool) {
        const { mesh } = mark
        if (!mesh.visible) continue
        mark.age += dt
        const ripple = mesh.geometry === ring
        const u = mark.age / (ripple ? 1.2 : 3)
        mesh.visible = u < 1
        mesh.material.opacity = (ripple ? .88 : .53) * (1-u)
        if (ripple) mesh.scale.setScalar(.13 + u*.38)
        else mesh.scale.set(.036,1,.061)
      }
    },
  }
}

export function rig(model: T.Group, world: T.Group, ground: Surface) {
  const fabric = new T.MeshStandardMaterial({ vertexColors:true, roughness:.96 })
  fabric.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 weave;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nweave = position * 390.;')
    shader.fragmentShader = 'varying vec3 weave;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      vec3 fiber = sin(weave) * (1. - smoothstep(2., 4., fwidth(weave)));
      diffuseColor.rgb *= 1. + .09 * dot(fiber, vec3(1.));`)
  }
  model.traverse(child => { if (child instanceof T.Mesh) child.material = fabric })
  function joint(name: string) {
    const group = model.getObjectByName(name)
    if (!group) throw new Error(`Missing mouse joint: ${name}`)
    return group
  }
  const limbs = [-1,1].map(side => ({
    side, arm: joint(`Arm${side}`), leg: joint(`Leg${side}`), ear: joint(`Ear${side}`),
  }))
  const body = joint('Body'), head = joint('Head'), pack = joint('Pack'), knot = joint('Knot')
  const tail = Array.from({length:6},(_,i)=>joint(`Tail${i}`))
  const marks = tracks(world)
  const foot = new T.Vector3(), normal = new T.Vector3()
  let yaw = 2.28, target = yaw, step = 0, wake = 0, wet = 0, stride = 0, floating = 0
  function reset() {
    wet = wake = stride = step = 0
    floating = 0
  }
  function animate(pose: T.Quaternion, move: T.Vector2, distance: number, dt: number, time: number) {
    const here = ground.sample(normal.copy(up).applyQuaternion(pose))
    const mode = here.swim > .5 ? 'swim' : distance ? 'walk' : 'idle'
    if (move.lengthSq()) target = Math.atan2(move.x,-move.y)
    const turn = Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw))
    yaw += turn * (1 - Math.exp(-dt*15))
    stride = damp(stride,distance ? 1 : 0,16,dt)
    floating = damp(floating,here.swim,19,dt)
    const previous = step
    step += distance * 2 * Math.PI / .36
    const walk = stride*(1-floating)
    const bob = Math.sin(time*3)
    const bounce = Math.abs(Math.cos(step))*walk
    const y = earth.radius + here.elevation
    const wading = Math.min(.39,here.depth*.82)
    model.position.y = y - lerp(wading,.47 - .025*bob,floating)
    model.rotation.y = yaw
    body.position.y = .22 + bounce*.018 + .006*bob
    body.rotation.x = floating*.55 + walk*.08
    head.rotation.x = -.04 - floating*.5 + .035*bob
    head.rotation.y = .17*Math.sin(time*1.7) - .28*(1-stride)
    pack.position.y = .215 + .014*bounce
    knot.rotation.z = .13*Math.sin(step*2)*walk + .05*bob
    tail.forEach((link,i) => {
      link.rotation.x = i===0 ? -.59+floating*.7 : .088
      link.rotation.y = .095*Math.sin(step-i*.75)*stride + .06*Math.cos(time*2-i*.4) - .075*turn
    })
    if (here.depth > .025) wet = 1
    else wet = Math.max(0,wet-distance)
    wake -= dt
    if (here.depth > .025 && wake <= 0 && (distance || mode === 'swim')) {
      marks.leave(pose,foot.set(0,y+.008,0),yaw,true,false)
      wake = distance ? lerp(.33,.17,floating) : .8
    }
    for (const { side, arm, leg, ear } of limbs) {
      const swing = Math.sin(step)*side
      arm.rotation.x = swing*.51*walk + floating*(.55+.65*Math.sin(step+time*2)*side)
      arm.rotation.z = side*(.45+.72*floating)
      ear.rotation.x = .08*bob + side*.12*bounce
      const advance = Math.asin(swing) * (.18 / Math.PI) * walk
      foot.set(side*.046,earth.radius,advance).applyAxisAngle(up,yaw)
      const contact = ground.sample(normal.copy(foot).normalize().applyQuaternion(pose))
      const lift = Math.max(0,Math.cos(step)*side)*.055*walk
      const floor = contact.elevation - Math.min(.39,contact.depth*.82)
      const offset = T.MathUtils.clamp(floor-here.elevation+wading,-.095,.095)
      leg.position.y = .257 + offset*(1-floating) + lift
      leg.position.z = advance
      leg.rotation.x = floating*(1.05+.28*swing)
      if (mode === 'walk' && !contact.depth && (contact.soft || wet) && Math.cos(previous)*side > 0 && Math.cos(step)*side <= 0) {
        foot.y += contact.elevation+.008
        marks.leave(pose,foot,yaw,false,wet>0)
      }
    }
    marks.update(dt)
    return here
  }
  return Object.assign(animate,{reset,faceForward(){target=Math.PI}})
}
