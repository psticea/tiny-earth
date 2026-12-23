import * as T from 'three'
import { earth } from './world.ts'
import type { Surface } from './surface.ts'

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
  const stain=new T.InstancedBufferAttribute(new Float32Array(capacity),1)
  tread.setAttribute('born',born)
  tread.setAttribute('stain',stain)
  const clock={value:0}
  const tracks=new T.InstancedMesh(tread,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock},
    vertexShader:`attribute float born, stain; uniform float clock; varying vec4 ink;
      void main() {
        ink=mix(vec4(.29,.18,.11,.5),vec4(.36,.18,.075,.96),stain);
        ink.a*=1.-smoothstep(.6,5.,clock-born);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec4 ink;
      void main(){ gl_FragColor=ink; }`,
  }),capacity)
  tracks.count=0
  tracks.frustumCulled=false
  tracks.raycast=()=>{}
  world.add(tracks)
  const matrix=new T.Matrix4(), last=new T.Quaternion(), normal=new T.Vector3()
  let next=0, remainder=0, lastPrint=-Infinity
  function roll(pose:T.Quaternion,yaw:number,distance:number,time:number,mud=0) {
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
          stain.setX(next,mud)
          next=(next+1)%capacity
          tracks.count=Math.min(capacity,tracks.count+1)
          lastPrint=time
        }
      }
      if (lastPrint===time) stain.needsUpdate=born.needsUpdate=tracks.instanceMatrix.needsUpdate=true
    }
    last.copy(pose)
  }

  function update(time:number) {
    clock.value=time
    tracks.visible=time-lastPrint<5
  }
  return {roll,update}
}
