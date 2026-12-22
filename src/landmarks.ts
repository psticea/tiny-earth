import * as T from 'three'
import { haze } from './places.ts'
import { reprise, type Reaction } from './reprise.ts'

type Landmark = 'giza' | 'wall' | 'niagara' | 'machu' | 'sydney'
const { sin, cos, PI } = Math
const { smoothstep, lerp } = T.MathUtils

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
  carving.traverse(node=>{ node.raycast=()=>{} })
  model.add(carving)
  const grains = particles(model,104,new T.MeshBasicMaterial(),6)
  for (let i=0;i<grains.mesh.count;i++) grains.mesh.setColorAt(i,new T.Color(['#fff3be','#ffcf6e','#f6a144'][i%3]))
  const sample=reprise(.54,0)
  return (elapsed,_,tap,reduced) => {
    const {clock,second,third,power:rise}=sample(elapsed,tap)
    carving.visible=rise>0
    carving.position.set(.08,.075+.21*rise,.53)
    carving.rotation.x=-.4
    grains.show(elapsed<2)
    if (elapsed>=2) return
    const t=reduced ? .7 : clock
    const blink=1-.93*second*Math.max(0,cos((t-1)*6))**6
    eye.scale.y=.66*blink
    pupil.scale.y=blink
    const burst = Math.sqrt(rise)
    for (let i=0;i<grains.mesh.count;i++) {
      const tail = i/grains.mesh.count
      const angle = 5.6*t-5.3*tail+second*(i%2)*PI
      const curl = 15*tail+t*7
      const r = 1+.054*sin(curl)+.026*cos(37*i)-.32*third
      const size = burst*(.022+.008*cos(i*17))*(1-(.69-.35*second)*tail)
      const lift=second*(1-tail)*.39+third*(.61+.19*cos(angle))
      grains.place(i,.798*r*sin(angle),.184+.178*(1-tail)+.062*cos(curl)+.024*sin(i*3)+lift,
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
  const sample=reprise()
  const levels=new Float32Array(anchors.length), from=levels.slice()
  return (elapsed,_,tap,reduced) => {
    const {restart,blend,power}=sample(elapsed,tap)
    if(restart) from.set(levels)
    lights.show(elapsed<2)
    glow.show(elapsed<2)
    if (elapsed>=2) {
      levels.fill(0)
      return
    }
    for (let i=0;i<anchors.length;i++) {
      const {x,y,z} = anchors[i].position
      const pair=Math.floor(i/2), distance=Math.abs(pair-3)
      const delay=tap%3===0 ? pair : tap%3===1 ? distance*2 : 6-distance*2
      const age = elapsed-delay*.174
      const pulse = reduced ? power*(1-.067*delay) : smoothstep(age,0,.125)*(1-smoothstep(age,.47,.95))
      levels[i]=lerp(from[i],pulse,blend)
      const r = .042*levels[i]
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
  const offset={x:0}
  mesh.visible = false
  mesh.raycast = () => {}
  mesh.onBeforeRender = (_,__,camera) => {
    point.copy(mesh.position).applyMatrix4(parent.matrixWorld)
    toward.setFromMatrixColumn(camera.matrixWorld,2)
    point.addScaledVector(toward,lift).addScaledVector(toward.setFromMatrixColumn(camera.matrixWorld,0),offset.x)
    orientation.setFromRotationMatrix(camera.matrixWorld).multiply(mesh.quaternion)
    mesh.matrixWorld.compose(point,orientation,mesh.scale)
  }
  parent.add(mesh)
  return offset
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
    ring.position.set(0,.036,.115)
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
  const echo = new T.Mesh(new T.RingGeometry(.409,.512,48,colors.length-1,0,PI),arc.material.clone())
  echo.geometry.setAttribute('color',tint.clone())
  faceCamera(model,echo,.49)
  const outer=echo.geometry.attributes.color
  for(let i=0;i<tint.count;i++) {
    const j=(colors.length-1-Math.floor(i/49))*49+i%49
    outer.setXYZ(i,tint.getX(j),tint.getY(j),tint.getZ(j))
  }
  const drop = new T.Object3D()
  const tangent = new T.Vector3()
  const up = new T.Vector3(0,1,0)
  const sample=reprise(.48,0)
  return (elapsed,time,tap,reduced) => {
    const {power:pulse,second,third,phase}=sample(elapsed,tap)
    stream.show(true)
    for(let i=0;i<currents.length;i++) {
      const f=(time*(1.37+.14*sin(i))+i*.619)%1
      currents[i].getPoint(f,drop.position)
      currents[i].getPoint(Math.min(1,f+.015),tangent).sub(drop.position).normalize()
      drop.quaternion.setFromUnitVectors(up,tangent)
      drop.position.x*=.981
      drop.position.z+=.007
      const r=(.009+.004*pulse)*sin(PI*f)
      drop.scale.set(r,r*(3+7*f),r)
      drop.updateMatrix()
      stream.mesh.setMatrixAt(i,drop.matrix)
    }
    for(let i=0;i<4;i++){
      const f=(time*.89+i*.39)%1
      const r=.009*sin(PI*f)
      stream.place(currents.length+i,(i-1.5)*(.132+.065*f),.804,-.446+.311*f,r,.006,r*6)
    }
    spray.show(true)
    mist.show(true)
    for (let i=0;i<18;i++) {
      const f=(time*1.57+i*.618)%1
      const path=paths[(i*7+1)%paths.length]
      const [x,,z]=path[path.length-1]
      const rise=sin(PI*f)
      spray.place(i,x*(.96-.24*f),.06+(.064+pulse*.181)*rise*(.8+.2*cos(i)),
        z+.033+f*(.091+.088*pulse),(.01+.009*pulse)*rise)
      if (i<10) {
        const drift=(time*.63+i*.38)%1
        const r=(.079+.048*pulse)*sin(PI*drift)
        mist.place(i,x*(.97-drift*.26),.064+drift*(.166+.25*pulse),z+.037+.07*drift,r,r*1.35,r)
      }
    }
    for(let i=0;i<ripples.length;i++) {
      const t=(time*.94+i*.5)%1
      const ring=ripples[i]
      ring.scale.set(.102+.221*t,1,.038+(.286+.041*pulse)*t)
      ring.material.opacity=(.44+.45*pulse)*sin(PI*t)
    }
    arc.visible = elapsed<2
    echo.visible = arc.visible && third>0
    if (!arc.visible) return
    const scale=model.parent?.scale
    const rise=reduced ? 1 : pulse
    arc.position.set(0,.09+.224*rise,.166)
    arc.scale.set((scale?.x ?? 1)*(.43+.61*rise),(scale?.y ?? 1)*(.18+.96*rise),1)
    arc.material.opacity=.93*Math.sqrt(pulse)
    // Paint the second visit's bow from one bank to the other. The next
    // visit adds a thinner-looking, reversed spectrum above the first.
    const sweep=reduced ? 1.15 : 1.44*phase
    arc.rotation.z=second*(reduced ? .15 : .21*(1-2*phase))
    for(let i=0;i<tint.count;i++) {
      const u=i%49/48
      tint.setW(i,outer.getW(i)*(1-second*smoothstep(u,sweep-.06,sweep+.08)))
    }
    tint.needsUpdate=true
    if(echo.visible) {
      echo.position.copy(arc.position)
      echo.scale.set(arc.scale.x*1.52,arc.scale.y*1.6,1)
      echo.material.opacity=.59*third*arc.material.opacity*(reduced ? 1 : smoothstep(phase,.07,.34))
    }
  }
}

function clouds(model: T.Group): Reaction {
  const mist = haze(model,16,'#fffdf5')
  mist.show(16)
  const sample=reprise(.52,0)
  return (elapsed,time,tap,reduced,_,night) => {
    const {power:part,second,third}=sample(elapsed,tap)
    mist.strength.value=(.42-.24*night)*(1-.67*part)
    for (let i=0;i<16;i++) {
      const side = i%2 ? -1 : 1
      const j = Math.floor(i/2)%4
      const front = i<8
      const size = (.065+.022*sin(j*2))*(1-part*(reduced ? .84 : .55-.29*second-.24*third))
      const travel=part*(reduced ? .15 : 1)
      const x=side*((front ? .422 : .246)+j*.078+(.22-.19*second-.135*third)*travel)
      const lift=.08+second*(.39+.038*j)-third*.153
      mist.set(i,x,(front ? .257 : .496)+.016*sin(time*1.8+side)+lift*travel+.016*sin(i*4),
        front ? .314-.034*j : -.361,size*1.45,size*.68,size*.89)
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
  const score=[note,new T.Mesh(note.geometry,note.material.clone()),new T.Mesh(note.geometry,note.material.clone())]
  const offsets=score.map(n=>faceCamera(model,n,.185))
  const sample=reprise(.24,0)
  return (elapsed,_,tap,reduced) => {
    const {power,phase,clock,second,third}=sample(elapsed,tap)
    const count=second+2*third
    for(const [i,n] of score.entries()) {
      const strength=i===0 ? 1 : i===1 ? second+third : third
      n.visible=power*strength>0
      if(!n.visible) continue
      const t=reduced ? 1 : Math.max(0,phase*2-i*.30)
      const sway=reduced ? 0 : clock*4
      offsets[i].x=(model.parent?.scale.y ?? 1)*(.39*(i-count*.5)-.089+.122*sin(sway))
      n.position.y=.892+.387*t
      n.rotation.z = -.192+.197*cos(sway*1.5+i)
      n.scale.setScalar((model.parent?.scale.y ?? 1)*(.88-.096*count+.06*sin(sway*2)))
      n.material.opacity = power*strength*(reduced ? 1 : smoothstep(t,0,.14))
    }
  }
}

export function landmarkReaction(name: Landmark, model: T.Group): Reaction {
  return {giza:sand,wall:lanterns,niagara:rainbow,machu:clouds,sydney:music}[name](model)
}
