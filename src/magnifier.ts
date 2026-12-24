import * as T from 'three'
import type { Surface } from './surface.ts'
import { earth } from './world.ts'

const {lerp,smoothstep}=T.MathUtils
type MouseRig={
  body:T.Object3D, head:T.Object3D, pack:T.Object3D,
  limbs:{side:number,arm:T.Object3D,ear:T.Object3D,leg:T.Object3D}[],
}

function painted(draw:(c:CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const c=canvas.getContext('2d')!
  c.translate(64,64)
  c.lineCap=c.lineJoin='round'
  draw(c)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}))
  sprite.raycast=()=>{}
  return sprite
}

function glass() {
  const lens=painted(c=>{
    c.beginPath()
    c.arc(0,0,55,0,2*Math.PI)
    c.fillStyle='#c3fffc51'
    c.fill()
    c.strokeStyle='#173f43'
    c.lineWidth=16
    c.stroke()
    c.strokeStyle='#48b8af'
    c.lineWidth=7
    c.stroke()
    c.beginPath()
    c.arc(0,0,40,3.56,4.43)
    c.moveTo(37,15)
    c.arc(0,0,40,.38,.65)
    c.strokeStyle='#f5ffff'
    c.lineWidth=6
    c.stroke()
  })
  const lid=painted(c=>{
    c.beginPath()
    c.arc(0,0,63,0,2*Math.PI)
    c.fillStyle='#f0d3b1'
    c.fill()
    c.strokeStyle='#513428'
    c.lineWidth=10
    c.stroke(new Path2D('M-41 -6 Q0 27 41 -6 M-28 4 L-36 13 M-14 9 L-18 19'))
  })
  const eye=painted(c=>{
    function spot(x:number,y:number,r:number,color:string) {
      c.beginPath()
      c.arc(x,y,r,0,2*Math.PI)
      c.fillStyle=color
      c.fill()
    }
    spot(0,0,62,'#fff0ce')
    spot(0,0,48,'#77412c')
    spot(0,-4,39,'#341d1c')
    spot(-14,-20,14,'#fffef4')
    spot(17,10,6,'#ffe4ad')
  })
  const leaf=painted(c=>{
    const shape=new Path2D('M-30 35 Q-55 -28 46 -49 Q58 40 -30 35Z')
    c.lineWidth=9
    c.strokeStyle='#84381e'
    c.fillStyle='#ff842e'
    c.fill(shape)
    c.stroke(shape)
    c.stroke(new Path2D('M-46 52 L-28 33'))
    c.lineWidth=6
    c.strokeStyle='#ffe487'
    c.stroke(new Path2D('M-29 34 L28 -29 M-12 15 L-16 -10 M2 1 L25 3'))
  })
  const handle=new T.Mesh(new T.CapsuleGeometry(.023,1,4,12),new T.MeshStandardMaterial({color:0xce482c}))
  const props=new T.Group()
  props.add(handle,leaf,lens,lid,eye)
  lens.renderOrder=1
  lid.renderOrder=2
  eye.renderOrder=3
  return {props,lens,lid,eye,leaf,handle}
}

export function magnifyingGlass(model:T.Group,ground:Surface) {
  const {props,lens,lid,eye,leaf,handle}=glass()
  const hand=new T.Vector3(), focus=new T.Vector3(), spot=new T.Vector3()
  const up=new T.Vector3(0,1,0)
  const tilt=new T.Euler(0,0,0,'YXZ')
  let side=1
  return ({body,head,pack,limbs}:MouseRig,pose:T.Quaternion,p:number,reduced:boolean)=>{
    if (!p) {
      if (props.parent) props.removeFromParent()
      return
    }
    const yaw=model.rotation.y
    if (!props.parent) {
      model.add(props)
      side=Math.sin(yaw)>=0 ? 1 : -1
      // Tuck the leaf closer on narrow shores and steep slopes.
      for (const [x,z] of [[.47,-.055],[.44,-.21],[.36,-.12],[.32,0]]) {
        const patch=ground.sample(spot.set(side*x,earth.radius,z).normalize().applyQuaternion(pose))
        spot.set(side*x,earth.radius+patch.elevation+.09,z)
        if (!patch.depth && Math.abs(spot.y-model.position.y-.09)<.1) break
      }
    }
    const at=(a:number,b:number)=>smoothstep(p,a,b)
    const rummage=at(0,.08)*(1-at(.15,.25))+at(.86,.94)*(1-at(.94,1))
    const draw=at(.14,.29)*(1-at(.83,.96))
    const bend=at(.23,.35)*(1-at(.46,.59))
    const look=at(.46,.62)*(1-at(.81,.92))
    const hold=at(.1,.34)*(1-at(.83,1))
    const squint=at(.71,.737)*(1-at(.751,.78))
    const wiggle=reduced ? 0 : rummage*Math.sin(88*p)
    const strength=reduced ? .3 : 1
    const angle=Math.acos(Math.cos(yaw))
    const profile=lerp(angle,1.32,reduced ? .4 : 1)
    const facing=reduced ? Math.min(profile,1.66) : 0
    model.rotation.y+=side*hold*(lerp(profile,facing,look)-angle)
    body.position.y-=.11*bend*strength
    body.rotation.x+=.23*bend*strength
    body.rotation.z+=side*(.14*rummage*strength+.04*wiggle)
    pack.position.y+=.028*rummage+.016*wiggle
    head.rotation.x+=.42*bend-.75*look+.12*rummage
    head.rotation.y=lerp(head.rotation.y,-side*.89,rummage)
    head.rotation.y=lerp(head.rotation.y,side*(1.18-profile),draw)
    head.rotation.y=lerp(head.rotation.y,side*((reduced ? .59 : .32)-facing),look)
    head.rotation.z+=side*(.12*bend-.19*look)*strength
    if (reduced) head.quaternion.setFromEuler(tilt.set(head.rotation.x,head.rotation.y,head.rotation.z))
    for (const limb of limbs) {
      const {arm,leg,ear}=limb
      leg.rotation.x-=.97*bend*strength
      leg.position.y-=.1*bend*strength
      ear.rotation.x+=.24*bend*strength-.12*look
      ear.rotation.z+=limb.side*.14*squint*strength
      if (limb.side===side) {
        arm.rotation.x-=(1.48*look+.43*bend)*strength
        arm.rotation.z+=side*(.6*bend-.35*look)*strength
        continue
      }
      arm.rotation.x=lerp(arm.rotation.x,2.08+.21*wiggle,rummage)
      arm.rotation.x=lerp(arm.rotation.x,-.98,draw)
      arm.rotation.x=lerp(arm.rotation.x,-2.04-.5*facing,look)
      arm.rotation.z=lerp(arm.rotation.z,side*.16,rummage)
      arm.rotation.z=lerp(arm.rotation.z,-side*.22,draw)
      arm.rotation.z-=side*((.43+.32*facing)*look+strength*1.09*(at(.14,.21)-at(.21,.31)+at(.8,.88)-at(.88,.96)))
      arm.localToWorld(hand.set(0,-.244,0))
    }

    // Work in the stationary camera frame so the leaf stays put as she turns.
    props.quaternion.copy(model.quaternion).invert()
    props.position.y=-model.position.y
    const show=at(.11,.21)*(1-at(.89,.96))
    const study=at(.28,.37)*(1-at(.44,.54))
    const reveal=at(.56,.63)*(1-at(.8,.87))
    leaf.position.copy(spot)
    leaf.scale.setScalar(.16+.075*study)
    leaf.material.opacity=at(.06,.18)*(1-at(.51,.65))
    leaf.visible=leaf.material.opacity>0
    lens.visible=handle.visible=show>0
    lid.visible=eye.visible=reveal>0
    if (!show) return
    const radius=.13*show
    lens.scale.setScalar(2*radius)
    lens.position.copy(hand)
    lens.position.x+=side*.24*draw*show
    lens.position.y+=show*(.18-.14*draw)
    lens.position.z+=show*(.13-.16*draw)
    focus.copy(spot)
    focus.y+=.23
    focus.z+=.22
    lens.position.lerp(focus,study)
    // Centre the comic enlargement on the embroidered eye, not the nose.
    head.localToWorld(focus.set(-side*.111,.105,.073))
    focus.y+=.106
    focus.z+=.106
    lens.position.lerp(focus,look)
    lid.position.copy(lens.position)
    lid.scale.setScalar(.19)
    lid.material.opacity=reveal
    eye.position.copy(lens.position)
    eye.scale.set(.19,.19-.173*squint,1)
    eye.material.opacity=reveal*(1-smoothstep(squint,.5,.95))
    focus.subVectors(lens.position,hand)
    const length=focus.length()
    const grip=Math.max(0,length-radius*.91)
    handle.quaternion.setFromUnitVectors(up,focus.normalize())
    handle.position.copy(hand).addScaledVector(focus,grip*.5-.013)
    handle.scale.set(show,grip+.026,show)
  }
}
