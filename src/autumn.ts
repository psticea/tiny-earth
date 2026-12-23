import * as T from 'three'
import { earth } from './world.ts'
import { normal } from './travel.ts'
import type { Surface } from './surface.ts'

export function isAutumnTree({family,lat,lon}: {family:string,lat:number,lon:number}) {
  return (family==='oak' || family==='birch') && lon < -60 && lat>=30 && lat<=52
}

// Fold the two halves along a pale midrib. The little stems rest on the soil.
function leafShape() {
  const leaf=new T.BufferGeometry()
  leaf.setAttribute('position',new T.Float32BufferAttribute([
    0,.08,-.39, -.29,.04,-.08, -.22,0,.19, 0,.01,.57,
    .22,.05,.19, .29,0,-.08, 0,.14,.02, -.04,0,-.61, .02,0,-.62,
  ],3))
  leaf.setIndex([0,1,6, 1,2,6, 2,3,6, 3,4,6, 4,5,6, 5,0,6, 7,8,6])
  leaf.setAttribute('color',new T.Float32BufferAttribute([
    .6,.44,.28, .75,.65,.53, .8,.69,.56, 1,1,1,
    1,.98,.88, 1,.9,.72, 1,1,1, .36,.26,.18, .36,.26,.18,
  ],3))
  leaf.computeVertexNormals()
  return leaf
}

export function fallenLeaves(world:T.Group, ground:Pick<Surface,'sample'>) {
  const up=new T.Vector3(0,1,0)
  const leaves:{root:T.Vector3,end:T.Vector3,start:number,spin:number,size:number,color:T.Color}[]=[]
  const palette=[0xe07724,0xffbf37,0xd34d1e,0xff9d2a].map(c=>new T.Color(c))
  for (const tree of earth.woods.filter(isAutumnTree)) {
    const centre=normal(tree.lat,tree.lon)
    const axis=new T.Vector3().crossVectors(up,centre).normalize()
    for (let i=0;i<12;i++) {
      axis.applyAxisAngle(centre,2.4)
      const n=centre.clone().applyAxisAngle(axis,(.13+.105*(i%3)+.045*Math.sin(i))/earth.radius)
      const {depth,elevation}=ground.sample(n)
      if (depth) continue
      const root=n.multiplyScalar(earth.radius+elevation+.007)
      leaves.push({root,end:root.clone(),start:-Infinity,spin:i*2.4,size:.081+.016*Math.cos(i),color:palette[i%4]})
    }
  }
  const mesh=new T.InstancedMesh(leafShape(),new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:1,
  }),leaves.length)
  mesh.name='Fallen leaves'
  mesh.frustumCulled=false
  mesh.raycast=()=>{}
  world.add(mesh)
  const leaf=new T.Object3D(), point=new T.Vector3(), away=new T.Vector3()
  return (position:T.Vector3,time:number,wide:boolean,reduced:boolean,distance:number,driving:boolean,across:T.Vector3)=>{
    if (wide && !mesh.visible) return
    let count=0
    for (const item of leaves) {
      const {root,end,spin,size}=item
      const range=point.copy(position).multiplyScalar(root.length()).distanceTo(root)
      if (wide || range>2.5) {
        item.start=-Infinity
        end.copy(root)
        continue
      }
      if (distance && item.start===-Infinity && range<(driving ? .28 : .16)) {
        away.subVectors(root,point).normalize().addScaledVector(across,across.dot(root)<0 ? -1.7 : 1.7).normalize()
        end.copy(root).addScaledVector(away,(reduced ? .065 : .29)+.03*Math.sin(spin)).normalize()
        const landing=ground.sample(end)
        if (landing.depth) end.copy(root)
        else end.multiplyScalar(earth.radius+landing.elevation+.007)
        item.start=time
      }
      const t=T.MathUtils.clamp((time-item.start)/.58,0,1)
      const arc=reduced ? 0 : 4*t*(1-t)
      leaf.position.lerpVectors(root,end,1-(1-t)**2)
      point.copy(leaf.position).normalize()
      leaf.position.addScaledVector(point,arc*(.15+.05*Math.cos(spin)))
      leaf.quaternion.setFromUnitVectors(up,point)
      leaf.rotateY(spin+(item.start===-Infinity || reduced ? 0 : t*2.8))
      leaf.rotateX(arc*Math.cos(spin+6*t))
      leaf.scale.setScalar(size*(1-T.MathUtils.smoothstep(range,1.7,2.5)))
      leaf.updateMatrix()
      mesh.setColorAt(count,item.color)
      mesh.setMatrixAt(count++,leaf.matrix)
    }
    mesh.visible=count>0
    mesh.count=count
    if (count) mesh.instanceMatrix.needsUpdate=mesh.instanceColor!.needsUpdate=true
  }
}
