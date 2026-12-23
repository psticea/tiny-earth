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

function impression(digger:boolean) {
  return painting(256,c=>{
    c.translate(128,128)
    c.scale(1.93,1.93)
    c.translate(0,24)
    const shape=new Path2D()
    for (const side of [-1,1]) {
      const wing=new Path2D(digger
        ? 'M3 -27 Q3 -50 12 -53 Q28 -58 30 -46 Q47 -50 45 -33 Q60 -30 52 -16 Q61 -1 43 2 Q29 4 24 -11 Q20 -21 3 -27Z'
        : 'M10 -36 L28 -58 Q41 -62 47 -40 Q52 -18 38 -8 Q31 -5 10 -27Z')
      shape.addPath(wing,new DOMMatrix().scale(side,1))
    }
    if (!digger) {
      shape.addPath(new Path2D('M-14 -5 Q-24 -43 0 -48 Q24 -43 14 -5 L29 17 Q22 33 0 32 Q-22 33 -29 17Z'))
      for (const [x,y,r] of [[0,-51,17],[-13,-64,9],[13,-64,9]]) {
        shape.moveTo(x+r,y)
        shape.arc(x,y,r,0,2*Math.PI)
      }
    }
    c.filter='blur(1px)'
    c.lineWidth=6
    c.strokeStyle='#fffef6'
    c.stroke(shape)
    c.lineWidth=2
    c.strokeStyle='#8cabc1'
    c.stroke(shape)
    c.fillStyle='#c7deed'
    c.fill(shape)
    c.clip(shape)
    c.translate(0,4)
    c.lineWidth=6
    c.strokeStyle='#97b6d0'
    c.stroke(shape)
    c.lineWidth=1.6
    c.strokeStyle='#ebf9ff'
    for (const side of [-1,1]) {
      c.save()
      c.scale(side,1)
      for (const r of [27,34,41]) {
        c.beginPath()
        c.arc(digger ? 0 : 6,digger ? -1 : -37,digger ? r+7 : r,-1.15,digger ? -.19 : .53)
        c.stroke()
      }
      c.restore()
    }
  })
}

// Drape a single impression on the terrain at contact, never on the moving rig.
export function snowPrint(world:T.Group,ground:Pick<Surface,'sample'>) {
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1,24,24),new T.MeshBasicMaterial({
    map:impression(false),transparent:true,depthWrite:false,vertexColors:true,
  }))
  const angel=mesh.material.map, wings=impression(true)
  const {position,uv}=mesh.geometry.attributes
  const color=new T.BufferAttribute(new Float32Array(position.count*4).fill(1),4)
  mesh.geometry.setAttribute('color',color)
  mesh.visible=false
  mesh.raycast=()=>{}
  world.add(mesh)
  let age=Infinity, stamping=false
  const point=new T.Vector3()
  return (pose:T.Quaternion,p:number,digger:boolean,dt:number,following:boolean,reduced:boolean)=>{
    if (!following) age=Infinity
    if (!p) stamping=false
    if (!stamping && p>.22 && p<.8) {
      stamping=true
      age=0
      mesh.material.map=digger ? wings : angel
      for (let i=0;i<position.count;i++) {
        point.set((uv.getX(i)-.5)*1.33,earth.radius,(.5-uv.getY(i))*1.33-.24).normalize().applyQuaternion(pose)
        point.multiplyScalar(earth.radius+ground.sample(point).elevation+.008)
        position.setXYZ(i,point.x,point.y,point.z)
      }
      position.needsUpdate=true
      mesh.geometry.computeBoundingSphere()
    } else age+=dt
    // Digger sweeps left, then right. Only reveal snow the blade has crossed.
    if (stamping && (p<.71 || age===0)) {
      for (let i=0;i<position.count;i++) {
        const x=uv.getX(i)-.5
        const crossed=(x<0 ? .22 : .51)+Math.abs(x)*.32
        color.setW(i,digger && !reduced ? smoothstep(p,crossed,crossed+.043) : 1)
      }
      color.needsUpdate=true
    }
    mesh.visible=age<10
    if (mesh.visible) mesh.material.opacity=.87*smoothstep(age,0,.66)*(1-smoothstep(age,4,10))
  }
}
