import * as T from 'three'
import { earth } from './world.ts'
import type { Surface } from './surface.ts'

const { sin, cos }=Math
const { smoothstep }=T.MathUtils
const up=new T.Vector3(0,1,0)

// One small school under the painted surface, not a tappable encounter. The
// forked tails and silver backs distinguish it from the gold leaping fish.
export function shoal(world:T.Group,ground:Pick<Surface,'sample'>) {
  const shape=new T.Shape()
  shape.moveTo(0,.083)
  shape.bezierCurveTo(.045,.066,.035,.012,.009,-.042)
  shape.lineTo(.039,-.094)
  shape.quadraticCurveTo(0,-.063,-.039,-.094)
  shape.lineTo(-.009,-.042)
  shape.bezierCurveTo(-.035,.012,-.045,.066,0,.083)
  const geometry=new T.ShapeGeometry(shape,6).rotateX(Math.PI/2)
  const position=geometry.attributes.position
  const colors=[]
  for (let i=0;i<position.count;i++) {
    const tail=position.getZ(i)<-.04
    const light=position.getX(i)<0
    colors.push(...(tail ? [.36,.72,.57] : light ? [.64,.99,.93] : [.007,.07,.14]))
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const fish=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
  }),4)
  fish.frustumCulled=false
  fish.raycast=()=>{}
  fish.visible=false
  world.add(fish)
  const origin=new T.Quaternion(), rotation=new T.Quaternion()
  const center=new T.Vector3(), point=new T.Vector3(), forward=new T.Vector3()
  const matrix=new T.Matrix4(), size=new T.Vector3()
  let age=0, flight=0, travel=0, gap=.12
  function reset() {
    fish.visible=false
    age=flight=travel=0
    gap=.12
  }
  function update(frame:T.Quaternion,distance:number,dt:number,reduced:boolean,night:number) {
    if (reduced || night>.65) {
      reset()
      return
    }
    if (!age) {
      if (!distance || (gap-=distance)>0) return
      gap=1
      origin.copy(frame)
      center.set(0,earth.radius,1.02).normalize().applyQuaternion(origin)
      if (ground.sample(center).depth<.65) return
      travel=flight=0
    }
    age+=dt
    // Measure the approach to this particular shoal, not time on the stick.
    const range=point.copy(up).applyQuaternion(frame).distanceTo(center)*earth.radius
    if (!flight && distance && range<.74) {
      forward.set(0,0,1).applyQuaternion(frame)
      if (forward.dot(center)>0) flight=.001
    }
    if (flight) {
      flight+=dt
      travel=Math.min(.95,travel+distance)
    }
    if (flight>2.65 || (!flight && age>3.8) || range>2.6) {
      age=0
      fish.visible=false
      return
    }
    fish.count=0
    fish.material.opacity=.79*(1-night)*smoothstep(age,0,.3)*
      (1-(flight ? smoothstep(flight,1.8,2.65) : smoothstep(age,2.9,3.8)))
    for (let i=0;i<4;i++) {
      const side=i%2 ? 1 : -1
      const t=Math.max(0,flight-i*.036)
      const split=smoothstep(t,0,.44), returnHome=smoothstep(t,.62,1.72)
      const dart=split-returnHome
      const x=side*(.092+.063*(i>>1)+(.46+.04*i)*dart)+.043*sin(age*2+i)
      const z=1.02+.15*cos(i*4)+.047*cos(age*2.6+i)-.43*split-1.04*smoothstep(t,.3,1.45)+.93*travel
      point.set(x,earth.radius,z).normalize().applyQuaternion(origin)
      const {depth,elevation}=ground.sample(point)
      if (depth<.4) continue
      point.multiplyScalar(earth.radius+elevation+.005)
      const bearing=side*(1.35*split+1.44*smoothstep(t,.2,.82)+2.98*returnHome)
      rotation.setFromAxisAngle(up,bearing+.14*sin(age*14+i*2)).premultiply(origin)
      size.setScalar((1-.07*i)*smoothstep(depth,.4,.56))
      fish.setMatrixAt(fish.count++,matrix.compose(point,rotation,size))
    }
    fish.visible=fish.count>0
    if (fish.visible) fish.instanceMatrix.needsUpdate=true
  }
  return {update,reset}
}
