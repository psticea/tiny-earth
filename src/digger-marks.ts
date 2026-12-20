import * as T from 'three'
import { earth } from './world.ts'
import type { Surface } from './surface.ts'

const {smoothstep}=T.MathUtils
const up=new T.Vector3(0,1,0)

export function diggerMarks(world:T.Group,ground:Pick<Surface,'sample'>) {
  const point=new T.Vector3(), right=new T.Vector3(), forward=new T.Vector3()
  const frame=new T.Quaternion(), turn=new T.Quaternion()
  function surface(out:T.Vector3,x:number,z:number) {
    out.set(x,earth.radius,z).normalize().applyQuaternion(frame)
    const {depth,elevation}=ground.sample(out)
    out.multiplyScalar(earth.radius+elevation+.006)
    return !depth
  }

  // One draw for both wheels. Stamp by distance rather than frame rate, and
  // fit each little chevron to its own patch of hillside.
  const capacity=144, spacing=.074
  const tread=new T.PlaneGeometry(.096,.038,2,1).rotateX(-Math.PI/2)
  for (const i of [1,4]) tread.attributes.position.setZ(i,tread.attributes.position.getZ(i)+.016)
  const born=new T.InstancedBufferAttribute(new Float32Array(capacity),1)
  tread.setAttribute('born',born)
  const clock={value:0}
  const tracks=new T.InstancedMesh(tread,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock},
    vertexShader:`attribute float born; uniform float clock; varying float opacity;
      void main() {
        opacity=.5*(1.-smoothstep(.6,5.,clock-born));
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying float opacity;
      void main(){ gl_FragColor=vec4(.29,.18,.11,opacity); }`,
  }),capacity)
  tracks.count=0
  tracks.frustumCulled=false
  tracks.raycast=()=>{}
  world.add(tracks)
  const matrix=new T.Matrix4(), last=new T.Quaternion(), normal=new T.Vector3()
  let next=0, remainder=0, lastPrint=-Infinity
  function roll(pose:T.Quaternion,yaw:number,distance:number,time:number) {
    if (!distance) remainder=0
    else {
      remainder=Math.min(remainder+distance,spacing*capacity/2)
      while (remainder>=spacing) {
        remainder-=spacing
        frame.slerpQuaternions(last,pose,1-remainder/distance).multiply(turn.setFromAxisAngle(up,yaw))
        for (const x of [-.178,.178]) {
          if (!surface(point,x,-.17) || !surface(right,x+.048,-.17) || !surface(forward,x,-.14)) continue
          right.sub(point).divideScalar(.048)
          forward.sub(point).divideScalar(.03)
          matrix.makeBasis(right,normal.crossVectors(forward,right).normalize(),forward).setPosition(point)
          tracks.setMatrixAt(next,matrix)
          born.setX(next,time)
          next=(next+1)%capacity
          tracks.count=Math.min(capacity,tracks.count+1)
          lastPrint=time
        }
      }
      if (lastPrint===time) born.needsUpdate=tracks.instanceMatrix.needsUpdate=true
    }
    last.copy(pose)
  }

  // A shaded hollow with a raised rim and a rounded heap, draped over the
  // terrain once at impact. Neither the height map nor collision data changes.
  const pits:{mesh:T.Mesh<T.PlaneGeometry,T.MeshStandardMaterial>,start:number}[]=[]
  function dig(spot:T.Vector3,pose:T.Quaternion,yaw:number,time:number) {
    let patch=pits.find(p=>!p.mesh.visible)
    if (!patch && pits.length<8) {
      const geometry=new T.PlaneGeometry(1,1,34,20)
      geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(geometry.attributes.position.count*4),4))
      const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false}))
      mesh.raycast=()=>{}
      world.add(mesh)
      patch={mesh,start:time}
      pits.push(patch)
    }
    patch??=pits.reduce((a,b)=>a.start<b.start ? a : b)
    patch.start=time
    patch.mesh.visible=true
    frame.copy(pose).multiply(turn.setFromAxisAngle(up,yaw))
    frame.premultiply(turn.setFromUnitVectors(point.copy(up).applyQuaternion(pose),spot))
    const geometry=patch.mesh.geometry
    const {position,uv,color}=geometry.attributes
    const soil=new T.Color(0x995630), sand=new T.Color(0xe2a363), shade=new T.Color(0x48291f)
    const tint=new T.Color()
    const side=surface(point,.29,0) ? 1 : -1
    for(let i=0;i<position.count;i++) {
      const x=(uv.getX(i)-.5)*.72+side*.11, z=(.5-uv.getY(i))*.42
      const dry=surface(point,x,z)
      const grain=Math.sin(x*65+z*21)*Math.cos(z*39-x*16)
      const rim=Math.hypot(x/.21,z/.155)+grain*.055
      const pile=Math.hypot((x-side*.295)/.15,(z+.02)/.127)+grain*.094
      const mound=1-smoothstep(pile,.08,1)
      const lip=smoothstep(rim,.59,.86)*(1-smoothstep(rim,.86,1.08))
      point.setLength(point.length()+.115*mound+.023*lip)
      position.setXYZ(i,point.x,point.y,point.z)
      tint.copy(shade).lerp(soil,smoothstep(rim,.23,.8)).lerp(sand,.74*lip+.36*mound+.1*grain)
      color.setXYZW(i,tint.r,tint.g,tint.b,dry ? 1-smoothstep(Math.min(rim,pile),.91,1.12) : 0)
    }
    position.needsUpdate=color.needsUpdate=true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
  }
  function update(time:number) {
    clock.value=time
    tracks.visible=time-lastPrint<5
    for (const {mesh,start} of pits) {
      const age=time-start
      mesh.visible=age<12
      mesh.material.opacity=smoothstep(age,0,.19)*(1-smoothstep(age,4,12))
    }
  }
  return {roll,dig,update}
}
