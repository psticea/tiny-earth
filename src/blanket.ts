import * as T from 'three'
import type { Surface } from './surface.ts'
import { earth } from './world.ts'

const {lerp,smoothstep}=T.MathUtils
const {sin,cos,PI}=Math
const down=new T.Vector3(0,-1,0)

type Bow={
  model:T.Group, body:T.Object3D, head:T.Object3D, pack:T.Object3D, straps:T.Object3D, tailBase:T.Object3D, tail:T.Object3D[],
  limbs:{side:number,arm:T.Object3D,leg:T.Object3D,ear:T.Object3D}[],
}

function quilt() {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#be536d'
  ctx.fillRect(0,0,256,256)
  ctx.fillStyle='#ffe2bd'
  ctx.fillRect(5,5,246,246)
  for (let i=0;i<6;i++) for (let j=0;j<6;j++) {
    ctx.fillStyle=['#f8b6ae','#ed8b96','#d96982'][i%2+j%2]
    ctx.fillRect(8+40*i,8+40*j,40,40)
  }
  ctx.strokeStyle='#ffe4c9'
  ctx.lineWidth=2
  ctx.setLineDash([5,3])
  for (let i=-6;i<=6;i++) {
    const x=Math.max(0,i)*40, y=Math.max(0,-i)*40
    ctx.moveTo(8+x,8+y)
    ctx.lineTo(248-y,248-x)
    ctx.moveTo(248-x,8+y)
    ctx.lineTo(8+y,248-x)
  }
  ctx.stroke()
  const shade=ctx.createRadialGradient(128,144,18,128,144,82)
  shade.addColorStop(0,'#6f29498c')
  shade.addColorStop(1,'#6f294900')
  ctx.fillStyle=shade
  ctx.fillRect(0,0,256,256)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const cloth=new T.Mesh(new T.PlaneGeometry(1,1,26,28),
    new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:1,transparent:true}))
  cloth.receiveShadow=true
  cloth.frustumCulled=false
  return {cloth,map}
}

export function picnicBlanket(model:T.Group,ground:Surface) {
  const point=new T.Vector3(), paw=new T.Vector3(), inverse=new T.Matrix4()
  const heading=new T.Quaternion(), lastHeading=new T.Quaternion(), rotation=new T.Quaternion()
  const home=new T.Vector3()
  let blanket:ReturnType<typeof quilt> | undefined
  let active=false, near=1
  let lastAngle=-1, lastEnd=0

  function floor(x:number,z:number) {
    const r=model.position.y
    point.set(x,r,z).normalize().applyQuaternion(heading)
    return earth.radius+ground.sample(point).elevation-r-(x*x+z*z)/(2*r)+.012
  }

  function aim(arm:T.Object3D,weight:number) {
    paw.sub(arm.position)
    arm.scale.y=lerp(arm.scale.y,paw.length()/.245,weight)
    arm.quaternion.slerp(rotation.setFromUnitVectors(down,paw.normalize()),weight)
  }

  function restore(pack:T.Object3D) {
    pack.position.copy(home)
    pack.rotation.set(0,0,0)
    pack.scale.setScalar(1)
  }

  return (mouse:Bow,pose:T.Quaternion,p:number,reduced:boolean)=>{
    const {body,head,pack,straps,limbs,tailBase,tail}=mouse
    if (!p || p>=1) {
      if (!active) return
      active=false
      if (blanket) blanket.cloth.visible=false
      mouse.model.rotation.y=0
      body.scale.y=1
      pack.visible=true
      straps.visible=true
      restore(pack)
      return
    }
    if (!blanket) {
      blanket=quilt()
      model.add(blanket.cloth)
    }
    const {cloth,map}=blanket
    const yaw=model.rotation.y
    if (!active) {
      active=true
      lastAngle=-1
      home.copy(pack.position)
      near=sin(yaw)>=0 ? -1 : 1
    }
    const ease=(a:number,b:number)=>smoothstep(p,a,b)
    const hold=(a:number,b:number,c:number,d:number)=>ease(a,b)*(1-ease(c,d))
    const turn=reduced ? hold(0,.27,.73,1) : hold(0,.12,.9,1)
    const delta=-near*(reduced ? 1.55 : 1.25)-yaw
    // Pivot the outfit, never the player or the camera, so both toes and the near paw read.
    mouse.model.rotation.y=cloth.rotation.y=Math.atan2(sin(delta),cos(delta))*turn
    heading.copy(pose).multiply(model.quaternion).multiply(cloth.quaternion)

    const lay=hold(.015,.12,.9,.99)
    const open=hold(.12,.245,.795,.9)
    const sit=hold(.205,.315,.73,.815)
    const look=hold(.435,.52,.63,.69)
    const pat=hold(.49,.57,.596,.665)
    const again=hold(.625,.688,.745,.796)
    const curl=hold(.385,.47,.538,.575)+again
    const surprise=reduced ? 0 : hold(.664,.7,.715,.76)
    const flick=reduced ? 0 : hold(.096,.154,.205,.25)
    const grip=reduced ? 0 : hold(0,.045,.119,.157)+hold(.874,.899,.945,1)
    const lift=reduced ? 0 : hold(.135,.172,.19,.225)+hold(.815,.84,.858,.888)
    const bend=reduced ? 0 : lay*(1-open)
    const strength=reduced ? .43 : 1

    body.scale.y=1-.14*sit
    body.position.y=lerp(body.position.y,.083,sit)-.06*bend+.086*lift
    body.rotation.x+=(-.3+.3*look+.33*pat-.09*surprise)*sit-.23*bend+.26*flick
    body.rotation.z-=near*(.17*pat+.18*bend)
    head.rotation.x+=strength*(-.13*sit+.53*look+.31*again-.18*surprise+.15*bend)
    head.rotation.y=lerp(head.rotation.y,near*(.33+.37*look+.46*again+.57*bend),turn)
    head.rotation.z+=near*strength*(.12*sit-.27*look+.25*surprise)
    tailBase.position.y=lerp(tailBase.position.y,.085,sit)+.11*lift
    tailBase.rotation.x+=.57*lay
    for (const link of tail) {
      link.rotation.x+=.08*sit
      link.rotation.y+=near*.23*lay
    }

    // The actual roll travels along the hem. Its radius winds down as fabric pays out.
    const edge=-.35+.83*open
    const radius=.096*Math.sqrt(1-open)
    const width=reduced ? .38 : .2+.18*hold(.06,.17,.858,.965)
    pack.visible=reduced ? !sit : open<1
    straps.visible=reduced ? !sit : p<=.04 || p>=.966
    body.updateMatrix()
    inverse.copy(body.matrix).invert()
    if (reduced) restore(pack)
    else if (pack.visible) {
      paw.set(near*.071*sin(PI*lay),floor(0,edge)+radius,edge).applyMatrix4(inverse)
      pack.position.copy(home).lerp(paw,lay)
      pack.quaternion.copy(body.quaternion).invert().slerp(rotation.identity(),1-lay)
      pack.rotateX(11*open)
      pack.scale.set(width/.2,radius/.096,radius/.096)
    }

    cloth.visible=reduced ? sit>0 : open>0
    cloth.material.opacity=reduced ? sit : 1
    const end=reduced ? .48 : edge
    const angle=curl*(reduced ? 2.8 : 3.95)
    // At rest only Bow moves; keep the stitched surface fixed against the terrain.
    if (cloth.visible && (end!==lastEnd || angle!==lastAngle || !heading.equals(lastHeading))) {
      lastEnd=end
      lastAngle=angle
      lastHeading.copy(heading)
      map.repeat.y=reduced ? 1 : open
      map.offset.y=1-map.repeat.y
      const {position,uv}=cloth.geometry.attributes
      for (let i=0;i<position.count;i++) {
        const u=uv.getX(i), v=uv.getY(i)
        let x=(2*u-1)*width, z=lerp(end,-.35,v)
        // Bend only the triangle beyond a diagonal crease, preserving its arc length.
        const d=.36-(width-near*x)*.6-(end-z)*.8
        let h=0
        if (angle && d>0) {
          const r=.36/angle, a=d/r, back=d-r*sin(a)
          x-=near*.6*back
          z-=.8*back
          h=r*(1-cos(a))
        }
        position.setXYZ(i,x,floor(x,z)+h,z)
      }
      position.needsUpdate=true
      cloth.geometry.computeVertexNormals()
    }

    for (const {side,arm,ear,leg} of limbs) {
      const front=side===near
      ear.rotation.x+=strength*(.3*look-.41*surprise+.34*flick)
      leg.rotation.x-=1.42*sit+.41*lift
      leg.rotation.z=side*.22*sit
      leg.position.y=leg.position.y*cos(1.42*sit)+(floor(side*.095,.24)+.043)*sin(1.42*sit)+.18*lift
      leg.position.z+=.025*sit
      arm.rotation.x-=1.31*flick
      arm.rotation.z+=side*(.45*bend+.91*flick)
      if (grip) {
        paw.set(side*width*.77,.047,.057).add(pack.position)
        aim(arm,grip)
      }
      if (!sit) continue
      const reach=front ? hold(.453,.531,.601,.671) : 0
      const x=side*(.219+.007*reach), z=-.21+.5*reach+(front ? 0 : .15*pat)
      const y=floor(x,z)+.029+(reach-(front ? pat : 0))*(reduced ? .18 : .253)
      paw.set(x,y,z).applyMatrix4(inverse)
      aim(arm,sit)
    }
  }
}
