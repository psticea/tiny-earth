import * as T from 'three'

type Landmark = 'giza' | 'wall' | 'niagara' | 'machu' | 'sydney'
type Reaction = (elapsed: number, time: number) => void
const { sin, cos, PI } = Math
const { smoothstep } = T.MathUtils

function particles(parent: T.Object3D, count: number, material: T.Material, detail = 8) {
  const mesh = new T.InstancedMesh(new T.SphereGeometry(1,detail,6),material,count)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.raycast = () => {}
  mesh.visible = false
  parent.add(mesh)
  const matrix = new T.Matrix4()
  return {
    mesh,
    place(i: number, x: number, y: number, z: number, w: number, h=w, d=w) {
      mesh.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z))
    },
    show(visible: boolean) {
      mesh.visible = visible
      if (visible) mesh.instanceMatrix.needsUpdate = true
    },
  }
}

function sand(model: T.Group): Reaction {
  const carving=new T.Group()
  const stone=new T.Mesh(new T.BoxGeometry(.34,.23,.045),new T.MeshStandardMaterial({color:0xffcf83}))
  const ink=new T.MeshStandardMaterial({color:0x975131})
  const eye=new T.Mesh(new T.TorusGeometry(.077,.012,6,24),ink)
  eye.scale.set(1.55,.66,1)
  eye.position.z=.028
  const pupil=new T.Mesh(new T.SphereGeometry(.03,10,8),ink)
  pupil.position.z=.025
  carving.add(stone,eye,pupil)
  model.add(carving)
  const grains = particles(model,104,new T.MeshBasicMaterial(),6)
  for (let i=0;i<grains.mesh.count;i++) grains.mesh.setColorAt(i,new T.Color(['#fff3be','#ffcf6e','#f6a144'][i%3]))
  return (elapsed) => {
    const rise=smoothstep(elapsed,.1,.64)*(1-smoothstep(elapsed,1.55,2))
    carving.visible=rise>0
    carving.position.set(.08,.075+.21*rise,.53)
    carving.rotation.x=-.4
    grains.show(elapsed<2)
    if (elapsed>=2) return
    const burst = smoothstep(elapsed,0,.12)*(1-smoothstep(elapsed,1.55,2))
    for (let i=0;i<grains.mesh.count;i++) {
      const tail = i/grains.mesh.count
      const angle = 5.6*elapsed-5.3*tail
      const curl = 15*tail+elapsed*7
      const r = 1+.054*sin(curl)+.026*cos(37*i)
      const size = burst*(.022+.008*cos(i*17))*(1-.69*tail)
      grains.place(i,.798*r*sin(angle),.184+.178*(1-tail)+.062*cos(curl)+.024*sin(i*3),
        .56*r*cos(angle),size)
    }
  }
}

function lanterns(model: T.Group): Reaction {
  const wall = model.getObjectByName('Wall')!
  const anchors = wall.children.filter(node=>node.name.startsWith('Lantern'))
  const lights = particles(wall,anchors.length,new T.MeshBasicMaterial({color:'#fffaa1'}))
  const glow = particles(wall,anchors.length,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying float strength;
      void main(){
        strength = max(0.,(normalMatrix * normal).z);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
      }`,
    fragmentShader:`varying float strength;
      void main(){ gl_FragColor = vec4(1.,.54,.13,.83*pow(strength,3.)); }`,
  }),12)
  return elapsed => {
    lights.show(elapsed<2)
    glow.show(elapsed<2)
    if (elapsed>=2) return
    for (let i=0;i<anchors.length;i++) {
      const {x,y,z} = anchors[i].position
      const age = elapsed-Math.floor(i/2)*.174
      const pulse = smoothstep(age,0,.125)*(1-smoothstep(age,.47,.95))
      const r = .035*pulse
      lights.place(i,x,y,z,r,r*1.17,r)
      glow.place(i,x,y,z,2.2*r)
    }
  }
}

// Face the player from either side of the globe, without changing the local anchor.
function faceCamera(parent: T.Group, mesh: T.Mesh, lift: number) {
  const point = new T.Vector3()
  const orientation = new T.Quaternion()
  const toward = new T.Vector3()
  mesh.visible = false
  mesh.raycast = () => {}
  mesh.onBeforeRender = (_,__,camera) => {
    point.copy(mesh.position).applyMatrix4(parent.matrixWorld)
    toward.setFromMatrixColumn(camera.matrixWorld,2)
    point.addScaledVector(toward,lift)
    orientation.setFromRotationMatrix(camera.matrixWorld).multiply(mesh.quaternion)
    mesh.matrixWorld.compose(point,orientation,mesh.scale)
  }
  parent.add(mesh)
}

function rainbow(model: T.Group): Reaction {
  const paths = model.getObjectByName('Niagara')!.userData.streams as number[][][]
  const currents = paths.map(path=>new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p))))
  const stream = particles(model,currents.length+4,new T.MeshBasicMaterial({
    color:0xecfffc,transparent:true,opacity:.72,depthWrite:false,
  }))
  const spray = particles(model,18,new T.MeshBasicMaterial({color:'#e6ffff'}))
  const mist = particles(model,10,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying float haze;
      void main(){
        haze=max(0.,normalize(normalMatrix*normal).z);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying float haze;
      void main(){gl_FragColor=vec4(.87,1.,1.,.49*haze*haze);}`,
  }),12)
  const ripples = Array.from({length:2},()=>{
    const shape = new T.RingGeometry(.915,1,32,1,PI,PI).rotateX(-PI/2)
    const ring = new T.Mesh(shape,new T.MeshBasicMaterial({color:'#d8fffa',transparent:true,depthWrite:false}))
    ring.position.set(0,.036,.125)
    ring.raycast = () => {}
    model.add(ring)
    return ring
  })
  const colors = ['#a378eb','#71a4fc','#65e6ce','#ffe882','#ffac59','#ff7369']
  const bands = new T.RingGeometry(.35,.512,48,colors.length-1,0,PI)
  const tint = new T.BufferAttribute(new Float32Array(bands.attributes.position.count*4),4)
  for (let i=0;i<tint.count;i++) {
    const band = Math.floor(i/49)
    const c = new T.Color(colors[band])
    const soft = band===0 || band===colors.length-1 ? .2 : 1
    tint.setXYZW(i,c.r,c.g,c.b,soft*smoothstep(Math.min(i%49,48-i%49),0,6))
  }
  bands.setAttribute('color',tint)
  const arc = new T.Mesh(bands,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
  faceCamera(model,arc,.49)
  const drop = new T.Object3D()
  const tangent = new T.Vector3()
  const up = new T.Vector3(0,1,0)
  let previous=Infinity, carry=0, pulse=0
  return (elapsed,time) => {
    if (elapsed<previous) carry=pulse
    previous=elapsed
    pulse=(carry+(1-carry)*smoothstep(elapsed,0,.48))*(1-smoothstep(elapsed,1.37,2))
    stream.show(true)
    for(let i=0;i<currents.length;i++) {
      const f=(time*(1.37+.14*sin(i))+i*.619)%1
      currents[i].getPoint(f,drop.position)
      currents[i].getPoint(Math.min(1,f+.015),tangent).sub(drop.position).normalize()
      drop.quaternion.setFromUnitVectors(up,tangent)
      drop.position.z+=.008
      const r=(.009+.004*pulse)*sin(PI*f)
      drop.scale.set(r,r*(3+7*f),r)
      drop.updateMatrix()
      stream.mesh.setMatrixAt(i,drop.matrix)
    }
    for(let i=0;i<4;i++){
      const f=(time*.89+i*.39)%1
      const r=.009*sin(PI*f)
      stream.place(currents.length+i,(i-1.5)*.136,.804,-.439+.35*f,r,.006,r*6)
    }
    spray.show(true)
    mist.show(true)
    for (let i=0;i<18;i++) {
      const f=(time*1.57+i*.618)%1, u=.78*sin(i*2.4)
      const z=.104+.214*u*u
      const rise=sin(PI*f)
      spray.place(i,.35*u*(1-.23*f),.06+(.064+pulse*.181)*rise*(.8+.2*cos(i)),
        z+f*(.091+.088*pulse),(.01+.009*pulse)*rise)
      if (i<10) {
        const drift=(time*.63+i*.38)%1
        const r=(.079+.048*pulse)*sin(PI*drift)
        mist.place(i,.34*u*(1-drift*.33),.064+drift*(.166+.25*pulse),z+.07*drift,r,r*1.35,r)
      }
    }
    for(let i=0;i<ripples.length;i++) {
      const t=(time*.94+i*.5)%1
      const ring=ripples[i]
      ring.scale.set(.102+.221*t,1,.038+(.286+.041*pulse)*t)
      ring.material.opacity=(.44+.45*pulse)*sin(PI*t)
    }
    arc.visible = elapsed<2
    if (!arc.visible) return
    const scale=model.parent?.scale
    arc.position.set(0,.09+.118*pulse,.166)
    arc.scale.set((scale?.x ?? 1)*(.43+.61*pulse),(scale?.y ?? 1)*(.18+.96*pulse),1)
    arc.material.opacity=.93*Math.sqrt(pulse)
  }
}

function clouds(model: T.Group): Reaction {
  const mist = particles(model,16,new T.MeshStandardMaterial({color:'#fffdf5',roughness:1}),12)
  mist.show(true)
  return (elapsed,time) => {
    const part = smoothstep(elapsed,0,.52)*(1-smoothstep(elapsed,1.37,2))
    for (let i=0;i<16;i++) {
      const side = i%2 ? -1 : 1
      const j = Math.floor(i/2)%4
      const size = (.121+.046*sin(j*2))*(1-part*.55)
      mist.place(i,side*(.074+j*.115*(1-.52*part)+.56*part),.376+.017*sin(time*1.8+side)+.08*part+.029*sin(i*4),
        i<8 ? .402 : -.405,size*1.26,size*.76,size*.89)
    }
    mist.mesh.instanceMatrix.needsUpdate = true
  }
}

function music(model: T.Group): Reaction {
  const shape = new T.Shape()
  shape.moveTo(.028,.04)
  shape.bezierCurveTo(-.044,.088,-.194,.017,-.167,-.063)
  shape.bezierCurveTo(-.142,-.147,.066,-.086,.066,.012)
  shape.lineTo(.066,.225)
  shape.bezierCurveTo(.118,.207,.156,.168,.135,.111)
  shape.bezierCurveTo(.223,.201,.108,.271,.066,.326)
  shape.lineTo(.028,.326)
  shape.closePath()
  const note = new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.017,bevelSize:.008,
    bevelThickness:.009,bevelSegments:2,curveSegments:9}),
    new T.MeshStandardMaterial({color:'#d44256',emissive:'#5d121d',roughness:.56,transparent:true}))
  faceCamera(model,note,.185)
  return elapsed => {
    note.visible = elapsed<2
    if (!note.visible) return
    note.position.set(-.089+.122*sin(elapsed*4),.892+.387*elapsed,0)
    note.rotation.z = -.192+.197*cos(elapsed*6)
    note.scale.setScalar((model.parent?.scale.y ?? 1)*smoothstep(elapsed,0,.24)*(.88+.08*sin(elapsed*8)))
    note.material.opacity = 1-smoothstep(elapsed,1.48,2)
  }
}

export function landmarkReaction(name: Landmark, model: T.Group): Reaction {
  return {giza:sand,wall:lanterns,niagara:rainbow,machu:clouds,sydney:music}[name](model)
}
