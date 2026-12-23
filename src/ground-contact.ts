import * as T from 'three'
import { earth } from './world.ts'
import type { Surface } from './surface.ts'

const up=new T.Vector3(0,1,0)
const carry=1.45

// Stain only the soles and rubber, in joint space so the flecks turn with the wheels.
function coat(joint:T.Object3D,wheel:boolean,amount:{value:number}) {
  for (const mesh of joint.children) {
    if (!(mesh instanceof T.Mesh)) continue
    const source:T.Material=mesh.material
    const material=mesh.material=source.clone()
    material.customProgramCacheKey=()=>`${source.customProgramCacheKey()}:mud:${wheel}`
    material.onBeforeCompile=(shader,renderer)=>{
      source.onBeforeCompile(shader,renderer)
      shader.uniforms.mud=amount
      shader.vertexShader='varying vec3 treadPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        treadPoint=position;`)
      shader.fragmentShader='uniform float mud; varying vec3 treadPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        if (mud>0.) {
          float flecks=sin(dot(treadPoint,vec3(87.,48.,123.)))*cos(dot(treadPoint,vec3(42.,120.,-65.)));
          float edge=${wheel ? 'length(treadPoint.yz)-.102' : '-treadPoint.y-.209'};
          float coat=smoothstep(-.005,.008,edge+.023*flecks);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.265,.106,.038)*(1.+.48*flecks),coat*mud);
        }`)
    }
  }
}

type Ground=ReturnType<Surface['sample']>

export function groundContact(world:T.Group,ground:Pick<Surface,'sample'>,
  paws:{leg:T.Object3D}[],wheels:{hub:T.Object3D}[]) {
  const amount={value:0}
  for (const {leg} of paws) coat(leg,false,amount)
  for (const {hub} of wheels) coat(hub,true,amount)
  const drops=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshStandardMaterial({color:0x935128}),8)
  drops.visible=drops.frustumCulled=false
  drops.raycast=()=>{}
  world.add(drops)
  const dot=new T.Matrix4(), point=new T.Vector3()
  const previous=new T.Vector3(), current=new T.Vector3()
  let remaining=0, splash=-Infinity, onBank=false
  function reset() {
    remaining=amount.value=0
    splash=-Infinity
    onBank=drops.visible=false
    previous.setScalar(0)
  }
  function update(pose:T.Quaternion,yaw:number,distance:number,time:number,here:Ground,driving:boolean,reduced:boolean) {
    current.copy(up).applyQuaternion(pose)
    let bank=here.muddy
    // A bank can be much narrower than a stride. Don't skip it on a slow frame.
    if (distance && !bank && !here.depth && previous.lengthSq()) {
      const steps=Math.ceil(Math.min(2,distance)/.035)
      for (let i=1;i<steps;i++) {
        const crossed=ground.sample(point.lerpVectors(current,previous,i/steps).normalize())
        if (crossed.depth) {
          remaining=0
          break
        }
        if (crossed.muddy) {
          bank=true
          break
        }
      }
    }
    previous.copy(current)
    if (here.depth) {
      remaining=0
      splash=-Infinity
    } else if (distance && bank) {
      if (!onBank && time-splash>.38) {
        splash=time
        drops.position.copy(current).multiplyScalar(earth.radius+here.elevation)
        drops.quaternion.copy(pose)
        drops.rotateY(yaw)
      }
      remaining=carry
    } else remaining=Math.max(0,remaining-distance)
    if (distance || !bank) onBank=bank
    amount.value=T.MathUtils.smoothstep(remaining,0,carry*.8)
    const t=(time-splash)/.37
    drops.visible=!reduced && t<1
    if (drops.visible) {
      for (let i=0;i<drops.count;i++) {
        const r=(.014+.007*Math.cos(i*4))*(1-t*t)
        const x=(driving ? .2 : .068)+t*(.15+.06*Math.cos(i*2))
        const h=.022+4*t*(1-t)*(.115+.05*Math.sin(i*4))
        dot.makeScale(r,r*1.3,r).setPosition(i%2 ? x : -x,h,(driving ? -.16 : 0)+.084*Math.sin(i)-t*.07)
        drops.setMatrixAt(i,dot)
      }
      drops.instanceMatrix.needsUpdate=true
    }
    return amount.value
  }
  return {update,reset,get onBank(){return onBank}}
}

export function pawPrint() {
  const pads=[]
  for (const [x,z,r] of [[0,-.015,.037],[-.032,.026,.014],[0,.039,.016],[.032,.026,.014]]) {
    const pad=new T.Shape()
    pad.absellipse(x,-z,r,r*1.14,0,Math.PI*2,false,0)
    pads.push(pad)
  }
  return new T.ShapeGeometry(pads,6).rotateX(-Math.PI/2)
}
