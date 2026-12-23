import * as T from 'three'
import { reprise, type Reaction } from './reprise.ts'
import { normal } from './travel.ts'
import { earth, hiddenDiscoveries, type HiddenDiscovery } from './world.ts'

const {sin,cos,PI}=Math
const {smoothstep}=T.MathUtils
export const [fossil]=hiddenDiscoveries
const dune=normal(fossil.lat,fossil.lon)

// The digging approach already rejects spots inside a solid. Only the narrow
// apron of bare sand outside the dune can substitute for tapping the bone.
export function besideFossil(spot:T.Vector3) {
  const distance=spot.angleTo(dune)*earth.radius
  return distance>=fossil.clearance && distance<=fossil.clearance+.23
}

function shellPose(model:T.Group) {
  const lid=model.getObjectByName('Lid')!
  const pearl=model.getObjectByName('Pearl')!
  return (open:number)=>{
    lid.rotation.x=-1.28*open
    pearl.position.y=lid.position.y+.042*open
    pearl.visible=open>.035
  }
}

// Pose a copy even if the child held the clue before its very first tap.
export function uncovered(model:T.Group,name:HiddenDiscovery['name']) {
  const copy=model.clone()
  if (name==='fossil') {
    copy.getObjectByName('Drift')!.visible=false
    copy.getObjectByName('WeatheredBone')!.visible=false
    copy.getObjectByName('Skeleton')!.visible=true
  } else {
    copy.getObjectByName('Visitors')!.visible=false
    shellPose(copy)(1)
  }
  return copy
}

function sands(model:T.Group):Reaction {
  const drift=model.getObjectByName('Drift')!
  const bones=model.getObjectByName('Skeleton')!
  const dust=new T.InstancedMesh(new T.IcosahedronGeometry(1),
    new T.MeshStandardMaterial({color:'#ffd17c'}),36)
  dust.frustumCulled=false
  dust.raycast=()=>{}
  drift.parent!.add(dust)
  const matrix=new T.Matrix4()
  const sample=reprise(.68,.072,2.96)
  return (age,_time,variant,reduced)=>{
    const {power,second,third}=sample(age,variant)
    bones.visible=power>0
    drift.visible=power<1
    drift.scale.set(1-.24*power,1-.96*power,1-.17*power)
    drift.position.x=.22*power*(1-2*second)
    drift.position.z=.16*power*third
    dust.visible=!reduced && power>0 && power<1
    if (!dust.visible) return
    const returnWind=age>2
    for (let i=0;i<dust.count;i++) {
      const t=(power+i*.137)%1
      const x=(t-.5)*2.23*(1-2*second)
      const z=.58*sin(i*1.75)
      const height=(1-power)*(.61-.22*z)+.1+.28*sin(t*PI)*(.5+.5*cos(i*7))
      const r=(.012+.009*sin(i*3))*sin(PI*t)*sin(PI*power)
      matrix.makeScale(r*(returnWind?2.6:1.4),r,r).setPosition(x,height,z)
      dust.setMatrixAt(i,matrix)
    }
    dust.instanceMatrix.needsUpdate=true
  }
}

function oyster(model:T.Group):Reaction {
  const pose=shellPose(model)
  const visitors=model.getObjectByName('Visitors')!
  const fish=visitors.children
  visitors.traverse(node=>{node.raycast=()=>{}})
  const pearl=new T.MeshStandardMaterial({vertexColors:true,roughness:.22,emissive:'#ffe1c9',emissiveIntensity:.26})
  model.getObjectByName('Pearl')!.traverse(node=>{ if (node instanceof T.Mesh) node.material=pearl })
  const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,12,8),
    new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`varying vec3 n; void main(){
        n=normalize(normalMatrix*normal);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
      fragmentShader:`varying vec3 n; void main(){
        float rim=pow(1.-abs(n.z),1.4);
        float light=1.-smoothstep(.12,.37,length(n.xy-vec2(-.4,.51)));
        gl_FragColor=vec4(.56+light+rim,1.,1.,.19+.82*rim+.82*light);
      }`,
    }),8)
  const shine=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{power:{value:0},phase:{value:0}},
    vertexShader:`varying vec2 p; void main(){
      p=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 p; uniform float power,phase; void main(){
      float r=length(p),a=atan(p.y,p.x);
      float wave=.5+.5*cos(32.*r+.59*sin(a*6.+phase)-phase*2.);
      float gleam=pow(wave,4.)*(.52+.48*sin(5.*a-phase));
      gl_FragColor=vec4(.84,1.,.93,power*(.39+.6*gleam)*(1.-smoothstep(.42,1.,r)));
    }`,
  }))
  shine.position.y=.088
  shine.scale.setScalar(4)
  shine.raycast=bubbles.raycast=()=>{}
  bubbles.frustumCulled=false
  visitors.parent!.add(bubbles,shine)
  const matrix=new T.Matrix4()
  const sample=reprise(.57,.08,2.94)
  return (age,time,variant,reduced)=>{
    const {power,second,third}=sample(age,variant)
    pose(power)
    const phase=reduced ? 0 : time*2.8
    shine.visible=visitors.visible=power>0
    shine.material.uniforms.power.value=power
    shine.material.uniforms.phase.value=phase
    if (visitors.visible) for (let i=0;i<fish.length;i++) {
      const side=i===1 ? -1 : 1
      const a=phase+i*2
      // The narrow north-west end of the Gulf bends away from the hinge.
      const travel=reduced ? 0 : 1-power
      const r=.88+.46*travel+.033*cos(a)
      const z=i===1 ? -.076-.26*travel : (i-1)*.239+.052+.034*second-.041*third
      fish[i].position.set(side*r,-.02+.027*sin(a),z)
      fish[i].rotation.set(.45,side===1 ? -z*.61 : PI-.33,.13*cos(a),'YXZ')
      fish[i].scale.setScalar((i===2 ? .72 : .92)*smoothstep(power,.12,.84))
    }
    bubbles.count=reduced ? 3 : power ? 8 : 4
    for (let i=0;i<bubbles.count;i++) {
      const t=((reduced ? .16 : time*.48)+i*.273)%1
      const r=(.051+.022*cos(i*4.8))*sin(PI*t)*(i>=4 ? power : 1)
      const x=(i%2 ? -.39 : .42)+.107*sin(t*5+i)
      matrix.makeScale(r,r,r).setPosition(x,.36+t*1.08,.11+.27*cos(i*2.3))
      bubbles.setMatrixAt(i,matrix)
    }
    bubbles.instanceMatrix.needsUpdate=true
  }
}

export function hiddenReaction(name:HiddenDiscovery['name'],model:T.Group) {
  const react=name==='fossil' ? sands(model) : oyster(model)
  react(Infinity,0,0,false,0,0)
  return react
}
