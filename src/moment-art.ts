import * as T from 'three'
import { earth } from './world.ts'
import type { Surface } from './surface.ts'

const {smoothstep}=T.MathUtils

function painting(size:number,draw:(c:CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const c=canvas.getContext('2d')!
  c.lineCap=c.lineJoin='round'
  draw(c)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

function shell(c:CanvasRenderingContext2D) {
  c.lineWidth=6
  c.strokeStyle='#773543'
  c.fillStyle='#ed7961'
  const shape=new Path2D('M17 86 C1 62 12 19 51 14 Q91 6 103 52 Q109 72 121 88 Q105 117 71 106 Q32 121 17 86Z')
  c.fill(shape)
  c.stroke(shape)
  c.fillStyle='#ffe9b1'
  c.fill(new Path2D('M17 66 Q12 26 52 18 Q76 15 91 37 Q53 14 34 48 Q24 67 45 83 Q25 83 17 66Z'))
  c.strokeStyle='#9d4052'
  c.stroke(new Path2D('M96 77 C83 109 40 99 34 72 C24 30 82 23 81 58 C80 81 51 76 56 59'))
  c.strokeStyle='#fff4cd'
  c.stroke(new Path2D('M86 44 C100 86 56 94 45 69 M66 53 Q52 49 48 62 M102 66 L84 96 M108 80 L99 97'))
}

function crab(c:CanvasRenderingContext2D) {
  c.lineWidth=6
  c.strokeStyle='#842941'
  c.fillStyle='#ff492f'
  for (const side of [-1,1]) {
    c.save()
    c.translate(64,68)
    c.scale(side,1)
    const claw=new Path2D('M10 11 Q20 8 33 -7 Q24 -25 43 -36 L43 -21 L56 -30 Q68 -9 45 1 L25 20Z')
    c.fill(claw)
    c.stroke(claw)
    c.stroke(new Path2D('M13 6 L14 -21 M22 13 Q42 12 45 26 M18 18 Q31 23 32 31'))
    c.restore()
  }
  c.beginPath()
  c.ellipse(64,77,29,18,0,0,Math.PI*2)
  c.fill()
  c.stroke()
  for (const x of [49,79]) {
    c.beginPath()
    c.arc(x,47,11,0,Math.PI*2)
    c.fillStyle='#fffaef'
    c.fill()
    c.stroke()
    c.beginPath()
    c.arc(x-3,47,5,0,Math.PI*2)
    c.fillStyle='#332039'
    c.fill()
  }
}

function leaf(c:CanvasRenderingContext2D) {
  const shape=new Path2D('M58 96 L18 85 L24 73 L6 46 L34 50 L34 24 L47 31 L64 5 L79 33 L95 24 L92 53 L120 46 L105 70 L111 80 L71 97Z')
  c.lineWidth=6
  c.strokeStyle='#83331f'
  c.fillStyle='#ff731a'
  c.fill(shape)
  c.stroke(shape)
  c.fillStyle='#d93721'
  c.fill(new Path2D('M64 12 L77 38 L91 30 L89 58 L113 51 L100 69 L106 78 L65 94Z'))
  c.stroke(new Path2D('M62 93 L56 120'))
  c.strokeStyle='#ffdc62'
  c.stroke(new Path2D('M64 33 L63 94 M30 64 L63 84 L94 62'))
}

export function momentProps(model:T.Group) {
  const shellMap=painting(128,shell), leafMap=painting(128,leaf)
  function sprite(map:T.Texture) {
    const item=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}))
    item.visible=false
    item.raycast=()=>{}
    model.add(item)
    return item
  }
  const prop=sprite(shellMap), visitor=sprite(painting(128,crab))
  visitor.renderOrder=1
  return {prop,visitor,shellMap,leafMap}
}

// Keep a shallow relief in the frame of the snowfield, not the explorer.
// Later passes can compress an earlier lip, but never fill a track back in.
export function snowPrint(world:T.Group,ground:Pick<Surface,'sample'>) {
  const n=88, step=.015, half=n*step/2, back=half+.2
  const geometry=new T.PlaneGeometry(1,1,n,n)
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({transparent:true,depthWrite:false,vertexColors:true}))
  const {position}=geometry.attributes
  const color=new T.BufferAttribute(new Float32Array(position.count*4),4)
  geometry.setAttribute('color',color)
  const floor=new Float32Array(position.count), grain=new Float32Array(position.count)
  const cut=new Float32Array(position.count), lip=new Float32Array(position.count)
  mesh.receiveShadow=true
  mesh.visible=false
  mesh.raycast=()=>{}
  world.add(mesh)
  const spray=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshStandardMaterial({color:0xfffdf5}),24)
  spray.frustumCulled=spray.visible=false
  spray.raycast=()=>{}
  mesh.add(spray)
  const dot=new T.Matrix4()
  let age=Infinity, changed=false
  const point=new T.Vector3()
  function start(pose:T.Quaternion,yaw:number) {
    mesh.quaternion.copy(pose)
    mesh.rotateY(yaw)
    cut.fill(0)
    lip.fill(0)
    for (let i=0;i<position.count;i++) {
      const x=i%(n+1)*step-half,z=Math.floor(i/(n+1))*step-back
      point.set(x,earth.radius,z).normalize().applyQuaternion(mesh.quaternion)
      const radius=earth.radius+ground.sample(point).elevation
      floor[i]=Math.sqrt(radius*radius-x*x-z*z)+.005
      grain[i]=Math.sin(x*65+z*32)*Math.cos(z*74-x*21)
      position.setXYZ(i,x,floor[i],z)
    }
    geometry.computeBoundingSphere()
    changed=true
  }
  function press(x:number,z:number,r:number,weight:number,mound=false) {
    const cx=(x+half)/step, cz=(z+back)/step, span=(r+.045)/step
    for (let row=Math.max(0,Math.ceil(cz-span));row<=Math.min(n,cz+span);row++) {
      for (let col=Math.max(0,Math.ceil(cx-span));col<=Math.min(n,cx+span);col++) {
        const i=row*(n+1)+col
        const d=Math.sqrt((row-cz)**2+(col-cx)**2)*step+.006*grain[i]
        const depth=weight*(1-smoothstep(d,r*.42,r+.012))
        const ridge=mound ? depth*3 : weight*(1-smoothstep(Math.abs(d-r-.01),0,.035))
        if (ridge>lip[i]+.001) {lip[i]=ridge; changed=true}
        if (!mound && depth>cut[i]+.001) {cut[i]=depth; changed=true}
      }
    }
  }
  function powder(x:number,z:number,phase:number,side:number) {
    const i=Math.round((z+back)/step)*(n+1)+Math.round((x+half)/step)
    for (let j=0;j<6 && spray.count<24;j++) {
      const t=(phase+.37*j)%1, r=(.006+.004*Math.sin(j*7))*(1-t*t)
      const dx=side*(.035+t*.105)+.022*Math.cos(j*4)
      const dz=.054*Math.sin(j*9+t)
      dot.makeScale(r,r*.8,r).setPosition(x+dx,floor[i]+.32*t*(1-t),z+dz)
      spray.setMatrixAt(spray.count++,dot)
    }
  }
  function update(dt:number,following:boolean) {
    spray.visible=false
    spray.count=0
    age=following ? age+dt : Infinity
    mesh.visible=age<10
    if (mesh.visible) mesh.material.opacity=1-smoothstep(age,4,10)
  }
  function finish() {
    if (spray.count) spray.visible=spray.instanceMatrix.needsUpdate=true
    if (!changed) return
    changed=false
    age=0
    mesh.visible=true
    mesh.material.opacity=1
    for (let i=0;i<position.count;i++) {
      const depth=cut[i], rim=lip[i]*(1-smoothstep(depth,0,.36))
      const rise=.021*rim*(1+.32*grain[i])
      position.setY(i,floor[i]+rise+.009*(1-depth))
      const shade=1+.045*grain[i]
      color.setXYZW(i,(.86-.51*depth)*shade,(.9-.39*depth)*shade,(.97-.29*depth)*shade,
        Math.min(.87,.76*depth+.88*rim))
    }
    position.needsUpdate=color.needsUpdate=true
    geometry.computeVertexNormals()
  }
  return {start,press,powder,update,finish}
}
