import * as T from 'three'
import { earth } from './world.ts'
import type { Surface } from './surface.ts'
import { shoal } from './shoal.ts'

const { smoothstep, lerp, damp }=T.MathUtils
const { sin, cos, PI }=Math
const up=new T.Vector3(0,1,0)
const spacing=.054, lifetime=1.42
const capacity=36

// A pair of curved brush strokes per station, with a translucent trough and
// broken crest. The two trails share one draw even through a hairpin.
function crests(world:T.Group) {
  const plane=new T.PlaneGeometry(2,2).rotateX(-PI/2)
  const ink=new T.InstancedBufferAttribute(new Float32Array(capacity*2*4),4)
  plane.setAttribute('ink',ink)
  const mesh=new T.InstancedMesh(plane,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 ink;
      varying vec4 brush;
      varying vec2 p;
      void main(){
        brush=ink;
        p=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec4 brush;
      varying vec2 p;
      void main(){
        float x=p.x*brush.y+.52*p.y*p.y;
        float wash=1.-smoothstep(.04,1.,x*x+p.y*p.y);
        float foam=brush.z;
        float ridge=1.-smoothstep(.02,.28+.09*foam,abs(x-.12));
        vec2 bead=vec2(x+.38+.17*sin(brush.w),p.y-.24*cos(brush.w));
        float fleck=1.-smoothstep(.09,.27,length(bead));
        float white=max(ridge,fleck*foam);
        vec3 tint=mix(vec3(.35,.78,.81),vec3(.97,1.,.96),white);
        gl_FragColor=vec4(tint,brush.x*wash*(.29+.71*white));
      }`,
  }),capacity*2)
  mesh.frustumCulled=false
  mesh.raycast=()=>{}
  mesh.visible=false
  world.add(mesh)
  const matrix=new T.Matrix4(), tilt=new T.Quaternion(), scale=new T.Vector3()
  function stroke(point:T.Vector3,frame:T.Quaternion,side:number,angle:number,width:number,length:number,
    opacity:number,foam:number,phase:number) {
    tilt.setFromAxisAngle(up,-side*angle).premultiply(frame)
    matrix.compose(point,tilt,scale.set(width,1,length))
    mesh.setMatrixAt(mesh.count,matrix)
    ink.setXYZW(mesh.count++,opacity,side,foam,phase)
  }
  return {mesh,ink,stroke}
}

export function waterTrails(world:T.Group,ground:Pick<Surface,'sample'>) {
  const {mesh,ink,stroke}=crests(world)
  const school=shoal(world,ground)
  const spray=new T.InstancedMesh(new T.SphereGeometry(1,7,5),
    new T.MeshBasicMaterial({color:0xdffff8,transparent:true,depthWrite:false}),8)
  spray.frustumCulled=false
  spray.raycast=()=>{}
  spray.visible=false
  world.add(spray)
  const matrix=new T.Matrix4(), point=new T.Vector3(), scale=new T.Vector3(), forward=new T.Vector3()
  const entry=new T.Quaternion(), last=new T.Quaternion(), frame=new T.Quaternion()
  const pool=Array.from({length:capacity},()=>({
    pose:new T.Quaternion(),born:-Infinity,phase:0,turn:0,swim:0,x:0,z:0,drift:0,
  }))
  let next=0, remainder=0, splash=-Infinity, splashWidth=0, bend=0, wet=false, ready=false
  function reset() {
    for (const mark of pool) mark.born=-Infinity
    splash=-Infinity
    bend=remainder=0
    ready=wet=mesh.visible=spray.visible=false
    school.reset()
  }
  function update(pose:T.Quaternion,yaw:number,distance:number,dt:number,time:number,reduced:boolean,
    here:ReturnType<Surface['sample']>,night:number,step:number,axle?:T.Vector3) {
    frame.setFromAxisAngle(up,yaw).premultiply(pose)
    const moving=distance>0 && here.depth>.025
    if (moving && ready && !wet && !reduced && time-splash>.55) {
      entry.copy(frame)
      splash=time
      splashWidth=axle ? .28 : .16
    }
    if (here.depth<.01) wet=false
    else if (here.depth>.025) wet=true
    if (reduced) splash=-Infinity
    const age=(time-splash)/.44
    spray.visible=age<1
    if (spray.visible) {
      spray.material.opacity=.91*(1-smoothstep(age,.54,1))*(1-.55*night)
      spray.count=0
      for (let i=0;i<spray.instanceMatrix.count;i++) {
        const side=i%2 ? 1 : -1, wave=sin(PI*age)
        const r=.012+.01*(.5+.5*cos(4*i))
        const spread=splashWidth+age*(.17+.17*sin(i*2.4)**2)
        point.set(side*spread,earth.radius,.18+.15*cos(i*4)+age*.13).normalize().applyQuaternion(entry)
        const {depth,elevation}=ground.sample(point)
        if (depth<=.01) continue
        point.multiplyScalar(earth.radius+elevation+.013+wave*(.09+.13*sin(i*3.7)**2))
        spray.setMatrixAt(spray.count++,matrix.compose(point,entry,scale.set(r,r*(1+.68*wave),r)))
      }
      spray.instanceMatrix.needsUpdate=true
    }

    // Resample by path length, not frame count. Save the actual heading on the
    // sphere so that a later camera turn cannot drag the tail along with it.
    if (moving && ready) {
      const right=point.set(1,0,0).applyQuaternion(last)
      const turn=right.dot(forward.set(0,0,1).applyQuaternion(frame))
      bend=damp(bend,T.MathUtils.clamp(turn/Math.max(.01,4*dt),-1,1),9,dt)
      remainder=Math.min(remainder+distance,spacing*capacity)
      while (remainder>=spacing) {
        remainder-=spacing
        const u=1-remainder/distance
        const mark=pool[next++%capacity]
        mark.pose.slerpQuaternions(last,frame,u)
        mark.born=time-(1-u)*dt
        mark.phase=step-remainder*2*PI/.36
        mark.turn=bend
        mark.swim=here.swim
        mark.x=axle?.x ?? 0
        mark.z=axle?.z ?? 0
        mark.drift=0
      }
    } else {
      bend=remainder=0
    }
    last.copy(frame)
    ready=true
    school.update(frame,moving && here.swim>.6 ? distance : 0,dt,reduced,night)
    mesh.count=0
    for (const mark of pool) {
      const age=time-mark.born, digger=mark.x>0
      const u=age/(reduced ? .83 : lerp(.68,lifetime,mark.swim))
      if (u>=1) continue
      if (!moving && !reduced) mark.drift=damp(mark.drift,.18,4,dt)
      const fan=reduced ? .17 : digger ? .32 : lerp(.28,.5,mark.swim)
      for (const side of [-1,1]) {
        const outer=reduced ? 0 : -side*mark.turn
        const phase=digger ? 18*mark.born+side : mark.phase+2*mark.born*mark.swim
        const push=reduced ? .55 : (.5+.5*side*sin(phase))**2
        const start=digger ? mark.x : .16
        const x=start+fan*u*(1.2-.2*u)*(1+.39*outer)+.045*push
        const z=mark.z+.055+mark.drift+.056*u
        point.set(side*x,earth.radius,z).normalize().applyQuaternion(mark.pose)
        const {depth,elevation}=ground.sample(point)
        if (depth<=.015) continue
        point.multiplyScalar(earth.radius+elevation+.009)
        const strength=digger ? .57 : lerp(.95,.52,mark.swim)
        const opacity=(reduced ? .22 : strength)*(1-.65*night)*(1-smoothstep(u,.22,1))*
          (.29+.71*push)*(1+.28*outer)*smoothstep(depth,.015,.1)
        stroke(point,mark.pose,side,fan+.14*outer,.087+.048*push+.028*u,
          .082+.052*push+.044*u,opacity,digger && !reduced ? 1 : 0,mark.born*35+side)
      }
    }
    mesh.visible=mesh.count>0
    if (mesh.visible) ink.needsUpdate=mesh.instanceMatrix.needsUpdate=true
  }
  return {update,reset}
}
