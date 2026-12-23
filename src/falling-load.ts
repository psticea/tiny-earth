import * as T from 'three'
import { earth } from './world.ts'
import type { DigMaterial, Surface } from './surface.ts'
import { grains } from './hollows.ts'

const {smoothstep,lerp}=T.MathUtils

export function fallingLoad(world:T.Group,ground:Pick<Surface,'sample'>) {
  const bits=new T.InstancedMesh(new T.SphereGeometry(1,10,7),new T.MeshStandardMaterial({roughness:.82}),110)
  bits.frustumCulled=false
  bits.raycast=()=>{}
  const rings=[0,1].map(()=>{
    const geo=new T.RingGeometry(.93,1,40).rotateX(-Math.PI/2)
    geo.setAttribute('color',new T.BufferAttribute(new Float32Array(82*4),4))
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
    mesh.raycast=()=>{}
    mesh.frustumCulled=false
    return mesh
  })
  const matrix=new T.Matrix4(), color=new T.Color(), point=new T.Vector3()
  const center=new T.Vector3(),lip=new T.Vector3()
  function hide() {
    bits.visible=rings[0].visible=rings[1].visible=false
  }
  hide()
  world.add(bits,...rings)

  function bead(tint:number,x:number,y:number,z:number,w:number,h=w,d=w,tilt=0) {
    matrix.makeRotationZ(tilt).scale(point.set(w,h,d)).setPosition(x,y,z)
    bits.setColorAt(bits.count,color.set(tint))
    bits.setMatrixAt(bits.count++,matrix)
  }
  function ripple(pose:T.Quaternion,at:T.Vector3,u:number,index:number,reduced:boolean) {
    if (u<0 || u>=1) return
    const mesh=rings[index]
    const {position,color}=mesh.geometry.attributes
    const r=.05+(reduced ? .19 : .34)*u
    for (let i=0;i<position.count;i++) {
      const angle=i%41*Math.PI/20, radius=r+(i<41 ? 0 : .015-.008*u)
      point.set(at.x+radius*Math.cos(angle),at.y,at.z-radius*Math.sin(angle)).normalize().applyQuaternion(pose)
      const {depth,elevation}=ground.sample(point)
      point.multiplyScalar(earth.radius+elevation+.009)
      position.setXYZ(i,point.x,point.y,point.z)
      color.setXYZW(i,.79,1,1,depth ? 1 : 0)
    }
    position.needsUpdate=color.needsUpdate=true
    mesh.material.opacity=.94*(1-u)
    mesh.visible=true
  }
  function draw(pose:T.Quaternion,age:number,material:DigMaterial,origin:T.Vector3,dest:T.Vector3,
    reduced:boolean,hand:T.Object3D,other?:T.Object3D) {
    if (age>1.88) return
    bits.quaternion.copy(pose)
    bits.count=0
    const [dark,mid,light]=grains[material]
    const water=material==='water', sand=material==='sand', snow=material==='snow'
    const size=other ? .72 : 1
    const fill=smoothstep(age,.4,.59)*(1-smoothstep(age,1.1,1.49))
    // Read the actual moving joints after posing, rather than launching a
    // separate effect from a guessed point in front of the explorer.
    if (other) {
      hand.localToWorld(center.set(0,-.246,0))
      center.lerp(other.localToWorld(point.set(0,-.246,0)),.5)
      lip.copy(center)
      center.y+=.036
    } else {
      hand.localToWorld(center.set(0,-.055+.057*fill,.073))
      hand.localToWorld(lip.set(0,-.065,.152))
      center.lerp(lip,smoothstep(age,1.12,1.49))
    }
    if (fill>0) {
      const r=size*Math.sqrt(fill)
      const wide=other ? .079 : .152
      const yaw=other ? Math.atan2(center.x,center.z) : Math.atan2(lip.x-center.x,lip.z-center.z)
      for (let i=-3;i<=3;i++) {
        const side=wide*i*.27*Math.sqrt(fill)
        const x=center.x+side*Math.cos(yaw), z=center.z-side*Math.sin(yaw)
        const h=(water ? .06 : .098)-Math.abs(i)*.011
        bead(snow ? 0xe3f5ff : mid,x,center.y,z,.078*r,h*r,.078*r)
        const bump=(.035+.012*Math.cos(i*5))*r
        if (!water || i===-2 || i===1) {
          bead(light,x+.016*r*Math.sin(i*4),center.y+h*r*.76,z+.021*r*Math.cos(i*4),
            bump,(water ? .009 : snow ? .043 : .022)*r,bump*.83)
        }
      }
      if (material==='soil') for (let i=-2;i<=2;i++) {
        bead(i%2 ? 0x639021 : 0xabc943,center.x+i*.019*r,center.y+.123*r,center.z+.051*r,.014*r,.076*r,.013*r,-i*.42)
        bead(0xd9a261,center.x+i*.024*r,center.y-.073*r,center.z+.057*r,.006*r,.071*r,.006*r,i*.26)
      }
    }
    const scatter=reduced ? 4 : 11
    function splash(at:T.Vector3,t:number) {
      for (let i=0;i<scatter;i++) {
        const u=(t-(i%4)*.023)/.3
        if (u<=0 || u>=1) continue
        const a=i*2.4, dist=(.06+.14*u)*(reduced ? .55 : 1)
        const h=Math.sin(Math.PI*u)*(.065+.03*(i%3))*(reduced ? .45 : 1)
        const r=(.019+.004*(i%3))*(1-u*u)
        bead(i%2 ? mid : light,at.x+Math.cos(a)*dist,at.y+h,at.z+Math.sin(a)*dist,r,r*(water ? 1.6 : .9),r,a)
      }
    }
    splash(origin,age-.4)
    if (water) {
      if (age<1.24) ripple(pose,origin,(age-.4)/.72,0,reduced)
      else {
        splash(dest,age-1.24)
        ripple(pose,dest,(age-1.24)/.64,0,reduced)
        ripple(pose,dest,(age-1.41)/.47,1,reduced)
      }
    }
    const count=water || sand ? 64 : reduced ? 12 : 36
    for (let i=0;i<count;i++) {
      const a=i*2.4
      const u=(age-1.08-.385*i/count)/(snow ? .236 : .17)
      if (u<=0 || u>=(material==='gravel' ? 1.64 : 1)) continue
      const fall=Math.min(1,u)
      const roll=Math.max(0,u-1)
      if (water) {
        const arc=Math.sin(Math.PI*fall)*(reduced ? .025 : .074)
        const x=lerp(lip.x,dest.x,fall)+arc*dest.x
        const z=lerp(lip.z,dest.z,fall)+arc*dest.z
        const y=lerp(lip.y,dest.y,fall*fall)
        const r=(.042-.014*fall)*size
        bead(mid,x,y,z,r,r*1.36,r)
        if (i%9<6) bead(light,x-.57*r,y+.43*r,z+.52*r,.36*r,.75*r,.37*r)
        continue
      }
      const spread=(sand ? .013+.024*fall : .02+.037*fall)+roll*.12
      const x=lerp(lip.x,dest.x,fall)+spread*Math.sin(a)
      const z=lerp(lip.z,dest.z,fall)+spread*Math.cos(a)
      const y=lerp(lip.y,dest.y,fall*(.42+.58*fall))-.14*roll
      const r=(sand ? .012 : snow ? .042 : .026)*size*(1+.21*Math.sin(13*i))*(1-1.5*roll)
      const tint=i%3===0 || snow && i%3===2 ? light : i%3===1 || sand ? mid : dark
      bead(tint,x,y,z,r,r*(sand ? 1.55 : .85),r,a)
    }
    bits.visible=bits.count>0
    bits.instanceMatrix.needsUpdate=true
    if (bits.instanceColor) bits.instanceColor.needsUpdate=true
  }
  return {draw,hide}
}
