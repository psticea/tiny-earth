import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mkdir, writeFile } from 'node:fs/promises'

// The Three exporter uses the browser FileReader API even for binary-only GLBs.
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: .94 })
function joint(parent, name, x = 0, y = 0, z = 0) {
  const group = new T.Group()
  group.name = name
  group.position.set(x, y, z)
  parent?.add(group)
  return group
}
function part(parent, shape, color, x, y, z) {
  const mesh = new T.Mesh(shape, cloth)
  const position = shape.attributes.position
  const colors = new Uint8Array(position.count * 3)
  const tint = new T.Color()
  for (let i = 0; i < position.count; i++) {
    tint.set(typeof color === 'function' ? color(i) : color)
    colors[3*i] = Math.round(255 * tint.r)
    colors[3*i+1] = Math.round(255 * tint.g)
    colors[3*i+2] = Math.round(255 * tint.b)
  }
  shape.setAttribute('color', new T.BufferAttribute(colors, 3, true))
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}
function oval(parent, color, x, y, z, w, h, d, segments = 12) {
  const shape = new T.SphereGeometry(1, segments, Math.max(6, segments * .625 | 0))
  return part(parent, shape.scale(w,h,d), color, x,y,z)
}
function cord(parent, color, radius, points, steps = 8) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
  return part(parent, new T.TubeGeometry(curve, steps, radius, 5), color, 0,0,0)
}
const {sin, cos, PI} = Math
const blend = (a,b,t) => new T.Color(a).lerp(new T.Color(b),T.MathUtils.clamp(t,0,1))
const soft = (x, power) => Math.sign(x) * Math.abs(x)**power

// A recessed iris, painted lower rim and two points of reflected sky. Keep
// the lid pivot at the centre so blinking doesn't move the eye off the face.
export function storyEye(head,side,x,y,z,r,yaw,rim) {
  const eye=joint(head,`Eye${side}`,side*x,y,z)
  eye.rotation.set(-.12,side*yaw,0,'YXZ')
  sewn(eye,[[1.29,-.56],[1.27,-.12],[1.11,.08],[1,.12],[.95,.24],
    [.82,.37],[.71,.45],[.59,.51],[.37,.57],[0,.59]],18,
  ([w,d],a)=>[r*w*sin(a),-r*w*1.09*cos(a),r*d],([w],a)=>{
    if (w>1) return blend('#392738',rim,.5+.43*cos(a))
    if (w>.59) return blend('#281c25','#c47738',(.48+.46*cos(a))*(w<.95 ? 1 : .22))
    return '#201823'
  })
  oval(eye,'#fff7e6',-.28*r,.33*r,.564*r,.253*r,.253*r,.084*r,8)
  oval(eye,'#ffdf9e',.27*r,-.42*r,.514*r,.106*r,.106*r,.06*r,6)
}

// Sweep closed sections along a profile, sharing the seam for smooth fabric normals.
function sewn(parent, rows, count, point, color) {
  const vertices = [], indices = []
  rows.forEach((row,j) => {
    for (let i=0;i<count;i++) {
      vertices.push(...point(row,i*2*PI/count,j))
      if (!j) continue
      const a = j*count+i, b = j*count+(i+1)%count
      indices.push(a-count,b-count,a, b-count,b,a)
    }
  })
  const shape = new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  return part(parent,shape,typeof color === 'function'
    ? i => color(rows[Math.floor(i/count)],(i%count)*2*PI/count,Math.floor(i/count))
    : color,0,0,0)
}

const linen = '#ead2b9', thread = '#4d302b', gold = '#ce8838', coral = '#ff9969'
const denim = '#507fa7', piping = '#8ab4cc', stitch = '#e8b579'

function face(head) {
  // One continuous cheek-to-snout surface. Sections run from the nape to the nose.
  const muzzle = [
    [-.118,.09,0,0],[-.113,.09,.039,.05],[-.09,.09,.077,.093],
    [-.05,.087,.107,.126],[0,.082,.117,.139],[.05,.076,.112,.136],
    [.09,.068,.102,.117],[.112,.062,.094,.1],[.14,.056,.082,.08],
    [.166,.052,.068,.063],[.19,.05,.053,.049],[.21,.051,.04,.036],
    [.225,.055,.027,.025],[.236,.057,.012,.013],[.239,.057,.001,.001],
  ]
  sewn(head,muzzle,32,([z,y,w,h],a)=>[w*sin(a),y-h*cos(a),z],
    ([z],a) => blend(linen,'#c29879',.23*(1+cos(a)) + (z<.09 ? .15 : 0)))
  for (const a of [0,PI]) {
    cord(head,'#c09a7f',.0016,muzzle.slice(5,14).map(([z,y,w,h])=>[0,y-h*cos(a),z]),16)
  }
  oval(head,thread,0,.061,.236,.021,.02,.017,16)
  cord(head,thread,.0026,[[0,.054,.25],[0,.037,.231],[0,.019,.214]])
  for (const s of [-1,1]) {
    const ear = joint(head,`Ear${s}`,s*.096,.183,-.01)
    ear.rotation.y = s*.38
    const layers = [
      [0,-.039,linen],[.04,-.035,linen],[.07,-.021,linen],[.083,-.005,'#dfb99e'],
      [.084,.006,linen],[.077,.021,linen],[.065,.028,'#f2d1b8'],
      [.054,.024,'#e7b1a0'],[.045,.015,'#d99686'],[.026,.007,'#dd9c8b'],[0,.006,'#eab4a0'],
    ]
    sewn(ear,layers,24,([r,z],a)=>[s*.059+r*sin(a),.009-r*1.03*cos(a),z],row=>row[2])
    oval(head,thread,s*.082,.114,.11,.0095,.013,.009,12)
    oval(head,'#fff4da',s*.086,.119,.116,.0028,.003,.003,6)
    cord(head,thread,.0033,[[0,.019,.214],[s*.018,.02,.211],[s*.036,.024,.205],[s*.053,.037,.19]])
  }
}

// Small flat embroidered flowers follow the cloth rather than floating beads.
function flower(parent,x,y,z,angle,r) {
  const shape = new T.CircleGeometry(r,20)
  const p = shape.attributes.position
  for (let i=1;i<p.count;i++) {
    const petal = 1-.38*(i%4===1 ? 1 : 0)
    p.setXY(i,p.getX(i)*petal,p.getY(i)*petal)
  }
  const motif = part(parent,shape,i=>i ? '#fff0c9' : '#d25f39',x,y,z)
  motif.rotation.y=angle
  return motif
}

function headband(head) {
  const band = joint(head,'Scarf',0,.133,-.005)
  band.rotation.x = -.56
  const wrap = [
    [-.029,.102,coral],[-.036,.123,'#d76748'],[-.032,.132,'#ffd39f'],
    [-.022,.134,coral],[0,.135,'#ffa273'],[.019,.134,coral],[.025,.132,'#ea764e'],
    [.03,.134,'#ffcb9d'],[.036,.127,coral],[.031,.103,coral],
  ]
  sewn(band,wrap,40,([y,r],a)=>[r*sin(a),y,r*cos(a)*1.08],row=>row[2])
  for(let i=0;i<20;i++) {
    const a=i*PI/10
    flower(band,.136*sin(a),.008*(i%2?1:-1),.147*cos(a),a,.014)
  }
  const knot = joint(head,'Knot',-.024,.225,.061)
  oval(knot,'#ffae7d',0,0,0,.037,.034,.038,16)
  cord(knot,'#ffe0ad',.003,[[-.021,-.022,.014],[-.011,.008,.037],[.011,.031,.009]])
  // Gather the fabric at the knot, then open out the ends with a sewn, wavy edge.
  for (const [angle,length,tilt] of [[-.34,.112,-.46],[1.31,.114,-.16]]) {
    const rows = [[0,.012,.009],[.3,.025,.014],[.65,.034,.015],[.95,.039,.012],[1,.038,.011],[1.01,.033,0]]
    const ribbon = sewn(knot,rows,20,([t,w,d],a)=>[
      w*sin(a),t*length+.009*t*t*sin(a),d*soft(cos(a),.48)+.006*t*cos(6*sin(a))],
    ([t],a)=>t>=1 || Math.abs(sin(a))>.98 ? '#ffd6a4' : coral)
    ribbon.rotation.set(tilt,0,angle,'ZXY')
    for (const side of [-1,1]) for (const [x,t] of [[.006,.47],[-.015,.79],[.013,.85]]) {
      const point = new T.Vector3(x,t*length,side*.015+.006*t*cos(6*x/.034)).applyEuler(ribbon.rotation)
      const motif=flower(knot,point.x,point.y,point.z,0,.01)
      motif.quaternion.copy(ribbon.quaternion)
      if (side<0) motif.rotateY(PI)
    }
  }
}

function backpack(body) {
  const pack = joint(body,'Pack',0,.215,-.127)
  // Rounded gussets with diamond tufting baked into the surface and its shading.
  function quilt(y,z,w,h,d,shade,light,flap) {
    // Redistribute samples over the front and back instead of crowding the edges.
    const spread = a => Math.atan2(soft(sin(a),1.9),soft(cos(a),1.9))
    const rows = Array.from({length:25},(_,i)=>spread(i*PI/24-PI/2))
    function panel(t,a) {
      a=spread(a)
      const x=w*soft(sin(a)*cos(t),.45), v=h*soft(sin(t),.45)
      const fold = Math.abs(sin((v+x)*41)*sin((v-x)*41))
      return [x,v+(flap ? .02*(x/w)**2 : 0),soft(cos(a)*cos(t),.45)*(d+.012*fold),fold]
    }
    sewn(pack,rows,48,(t,a)=>panel(t,a).slice(0,3),
      (t,a)=>blend(shade,light,.22+.78*panel(t,a)[3]**.6)).position.set(0,y,z)
  }
  quilt(0,0,.126,.125,.057,'#b35959','#ffad9f',false)
  quilt(.064,-.032,.13,.069,.047,'#c66a67','#ffc4b0',true)
  cord(pack,'#ffc1ac',.0035,[[-.129,.041,-.054],[-.113,.023,-.066],[-.07,.014,-.074],[0,.007,-.077],
    [.07,.014,-.074],[.113,.023,-.066],[.129,.041,-.054]],24)
  cord(pack,'#bd6b61',.009,[[-.039,.118,0],[-.03,.157,0],[.03,.157,0],[.039,.118,0]],12)
  oval(pack,'#c27050',0,-.01,-.077,.018,.05,.008)
  oval(pack,'#ffce72',0,-.034,-.085,.014,.014,.006)
  oval(pack,'#ae6033',0,-.034,-.091,.006,.006,.002,8)
  for (const s of [-1,1]) {
    cord(pack,'#f5a096',.004,[[s*.095,-.1,-.029],[s*.116,-.065,-.042],[s*.116,-.01,-.043],[s*.105,.052,-.039]],12)
    const strap = [[s*.113,.151,-.109],[s*.12,.299,-.114],[s*.102,.376,-.074],
      [s*.096,.381,.012],[s*.114,.331,.042],[s*.123,.276,.013],[s*.116,.24,-.095]]
    cord(body,gold,.014,strap,18)
    cord(body,'#f8c568',.004,strap.map(([x,y,z])=>[x+s*.012,y,z]),18)
  }
}

function pinafore(body) {
  const rows = [
    [-.022,0,denim],[-.022,.18,'#345678'],[-.021,.188,'#38709b'],[-.014,.189,piping],
    [.005,.183,'#6796b7'],[.011,.1815,'#3b6686'],[.016,.18,denim],[.046,.169,'#5485ac'],
    [.09,.151,denim],[.15,.131,denim],[.215,.115,'#4a789e'],[.28,.103,denim],
    [.312,.099,denim],[.317,.097,piping],[.315,.089,denim],[.3,.001,denim],
  ]
  function skirt([y,w],a) {
    const flare = Math.max(0,(w-.098)/.091)
    const r=w+flare*(.008*sin(6*a+.45)+.003*cos(9*a))
    return [r*sin(a),y+.006*flare*sin(3*a)-.013*Math.max(0,y/.317)**4*cos(a)**6,r*.81*cos(a)]
  }
  sewn(body,rows,48,skirt,([y,w,shade],a)=>blend(shade,'#304f76',.12*(1-sin(6*a+.45))))
  for (const a of [0,PI]) {
    cord(body,'#345474',.0023,rows.slice(2,14).map(row=>skirt(row,a)),20)
    cord(body,'#94b3c6',.0017,rows.slice(2,14).map(row=>skirt(row,a+.037)),20)
  }
  for (let i=0;i<48;i++) {
    cord(body,stitch,.0019,[0,.37,.74].map(t=>skirt([.011,.1825],(i+t)*PI/24)),2)
  }
  for (const s of [-1,1]) {
    cord(body,denim,.012,[[s*.057,.296,.062],[s*.076,.363,.053],[s*.083,.38,.003],[s*.07,.357,-.07]],12)
    oval(body,stitch,s*.057,.3,.074,.007,.007,.004,8)
  }
}

function check(parent,rows,count) {
  const colors=['#fff0d9','#ffb598','#de7b70']
  sewn(parent,rows,count,([y,r],a)=>[r*sin(a),y,r*cos(a)],
    (row,a,j)=>colors[Number(Math.cos(a*count/4)>.5)+Number(j%4===1)])
}

function mouse() {
  const root = joint(null,'Mouse')
  const body = joint(root,'Body',0,.22,0)
  const head = joint(body,'Head',0,.445,.01)
  face(head)
  headband(head)
  backpack(body)
  pinafore(body)
  check(body,[[.29,.076],[.302,.085],[.312,.085],[.322,.085],[.332,.081],[.342,.076],
    [.352,.074],[.362,.072],[.372,.071],[.382,.071],[.392,.071],[.402,.071],[.412,.071],[.422,.07],[.432,.06]],48)
  for (const s of [-1,1]) {
    const arm=joint(body,`Arm${s}`,s*.116,.345,0)
    arm.rotation.z=s*.45
    oval(arm,linen,0,-.199,0,.033,.069,.034,16)
    const sleeve=Array.from({length:21},(_,i)=>[-.171+.009*i,.035+.004*sin(i*PI/20)])
    check(arm,[[-.175,.029],...sleeve,[.019,.031],[.027,.02],[.03,.001]],24)
    const leg=joint(root,`Leg${s}`,s*.046,.257,0)
    const foot=[[-.257,0,0,.03],[-.253,.017,.03,.029],[-.242,.029,.053,.025],[-.223,.036,.064,.023],
      [-.208,.037,.061,.021],[-.194,.036,.049,.012],[-.179,.035,.041,.005],[-.155,.035,.038,0],
      [-.101,.036,.039,0],[-.03,.037,.04,0],[.01,.033,.036,0],[.025,.001,.001,0]]
    sewn(leg,foot,16,([y,w,d,z],a)=>[w*sin(a),y,z+d*cos(a)],
      ([y])=>blend(linen,'#b48a71',Math.max(0,1+y*7)))
    cord(leg,'#cda88d',.0018,foot.slice(1,-1).map(([y,w,d,z])=>[0,y,z-d]),16)
  }
  let tail = joint(root,'Tail',0,.255,-.093)
  for(let i=0;i<6;i++) {
    tail = joint(tail,`Tail${i}`,0,0,i?-.067:0)
    sewn(tail,[-.071,-.067,-.061,0,.004],8,(z,a)=>{
      const r = (.0105-.0008*i+.012*z)*(i===5 && z===-.071 ? .02 : 1)
      return [r*sin(a),-r*cos(a),z]
    },'#e2aa98')
  }
  return root
}

function tower() {
  const root = joint(null,'Tower')
  const iron = '#945637', trim = '#de9355', bronze = '#b97448', glint = '#ffcc80'
  const levels = [[0,.109],[.063,.08],[.126,.059],[.188,.042],[.25,.027],[.322,.017],[.404,.009]]
  const deck = (w,h,y,color,x=0,z=0) => part(root,new T.BoxGeometry(w,h,w),color,x,y,z)
  for(const x of [-1,1]) for(const z of [-1,1]){
    cord(root,iron,.009,levels.map(([y,r])=>[x*r,y,z*r]),16)
    cord(root,trim,.003,levels.map(([y,r])=>[x*(r+.005),y,z*(r+.005)]),16)
    deck(.037,.017,.005,'#d69969',x*.109,z*.109)
    deck(.035,.005,.016,'#ffca8e',x*.109,z*.109)
  }
  // Keep the opening under the first balcony clear; brace the tapering upper bays.
  const bays = [[.133,.057],[.17,.047],[.207,.037],[.247,.0275],[.285,.0215],
    [.322,.017],[.361,.013],[.403,.009]]
  for(const side of [-1,1]) for(const swap of [false,true]) {
    const map = ([x,y,z]) => swap ? [side*z,y,x] : [x,y,side*z]
    const beam = (color,r,points,n=1) => cord(root,color,r,points.map(map),n)
    const arch=[[-.091,.02],[-.069,.064],[-.04,.087],[0,.095],[.04,.087],[.069,.064],[.091,.02]]
    beam(iron,.007,arch.map(([x,y])=>[x,y,.11-y*.42]),18)
    beam(trim,.003,arch.map(([x,y])=>[x,y+.005,.114-y*.42]),18)
    for (const s of [-1,1]) {
      beam(bronze,.003,[[s*.04,.087,.074],[s*.046,.118,.062]])
      beam(trim,.003,[[s*.068,.067,.082],[s*.018,.118,.062]])
      // Diagonal lower trusses and the lift rails inside the open legs.
      beam(iron,.0031,[[s*.084,.016,.106],[s*.05,.12,.062]])
      for(let i=0;i<4;i++) {
        const y=.017+.024*i
        const leg=(height,outer)=>[s*((outer?.112:.09)-height*(outer?.42:.34)),height,.109-height*.41]
        beam(bronze,.0022,[leg(y,true),leg(y+.024,false)])
        beam(glint,.0018,[leg(y,false),leg(y+.024,true)])
      }
    }
    for (let i=1;i<bays.length;i++) {
      const [y,r]=bays[i-1], [h,s]=bays[i]
      const width=i<4 ? .0034 : .0026
      beam(iron,width,[[-r,y,r],[s,h,s]])
      beam(bronze,width,[[r,y,r],[-s,h,s]])
      beam(trim,width,[[-s,h,s],[s,h,s]])
    }
    for(const [y,w,n] of [[.126,.078,9],[.214,.05,6]]) {
      for(let i=0;i<=n;i++) {
        const x=w*(i*2/n-1)
        beam(trim,.002,[[x,y+.005,w],[x,y+.017,w]])
      }
      beam(glint,.0018,[[-w,y+.017,w],[w,y+.017,w]])
    }
  }
  for(const [y,w] of [[.126,.156],[.214,.101],[.405,.052]]) {
    deck(w-.01,.006,y-.009,bronze)
    deck(w,.011,y,iron)
    deck(w+.004,.004,y+.006,trim)
    deck(w+.001,.002,y-.005,glint)
    for (const s of [-1,1]) for(let i=-2;i<=2;i++) {
      const inset=i*w*.177
      for (const swap of [false,true]) {
        const x=swap ? s*w*.504 : inset, z=swap ? inset : s*w*.504
        part(root,new T.BoxGeometry(swap?.002:w*.14,.005,swap?w*.14:.002),
          '#594047',x,y,z)
      }
    }
  }
  part(root,new T.CylinderGeometry(.004,.014,.085,10),iron,0,.446,0)
  deck(.031,.016,.421,bronze)
  deck(.034,.004,.43,trim)
  oval(root,glint,0,.483,0,.009,.009,.009)
  return root
}

// A folded spray at the edge of a crown. Bake the blades into the parent
// mesh so a grove still takes just one draw call.
export function sprig(parent,[x,y,z],angle,len,width,drop,shade,light) {
  for (const i of [-1,0,1]) {
    const leaf=sewn(parent,[[0,0],[.34,.92],[.62,1],[.84,.6],[1,0]],6,
      ([t,r],a)=>[-width*r*sin(a),r*width*(.26*cos(a)-.31*Math.abs(sin(a)))+
        t*(len*.49-t*drop),len*t*(1-.18*Math.abs(i))],
      ([t],a)=>blend(shade,light,.21+.57*t+.21*cos(a)))
    leaf.rotation.set(0,angle+.76*i,.53*i,'YXZ')
    leaf.position.set(x,y,z)
  }
}

function oak() {
  const root = joint(null,'Oak')
  sewn(root,[[-.02,.099,0],[.04,.071,0],[.12,.055,.013],[.22,.053,.005],[.32,.045,-.03],[.55,.023,.03]],14,
    ([y,r,x],a)=>[x+r*sin(a),y,r*cos(a)],([y],a)=>blend('#613a32','#b27a48',.45+.21*sin(a*4+8*y)-.35*y))
  for(let i=0;i<5;i++) {
    const a=i*2.4, x=.23*sin(a), z=.23*cos(a)
    cord(root,'#805133',.026,[[.005,.209,0],[x*.62,.335,z*.62],[x,.493,z]],5)
    cord(root,'#976142',.015,[[x*.62,.335,z*.62],[x*.84+.34*z,.41,z*.84-.34*x],[x+z*.56,.536,z-x*.56]],4)
  }
  for(let i=0;i<11;i++) {
    const a=i*2.4, top=i===10, high=i>=6
    const h=top ? .81 : high ? .7+.061*sin(a) : .529+.059*sin(4*a)
    const r=top ? .042 : high ? .149 : .217+.017*sin(6*a)
    const w=top ? .191 : high ? .191 : .184+.03*cos(a)
    const rows=Array.from({length:10},(_,j)=>j*PI/9)
    const green=high ? '#b2cb54' : i%2 ? '#81ad45' : '#95b84e'
    const bump=(t,b)=>sin(4*b+a)*sin(3*t+a)+.6*cos(7*b-4*t+a)
    sewn(root,rows,16,(t,b)=>{
      const d=w*sin(t)*(1+.102*bump(t,b))
      return [r*sin(a)+d*sin(b),h-(top ? .19 : high ? .16 : .133)*cos(t)+.022*sin(t)*bump(t,b),r*cos(a)+d*cos(b)]
    },(t,b)=>blend('#224c3b',green,.39-.39*cos(t)+.125*bump(t,b)+.065*sin(a)))
    const edge=r+w*.74
    sprig(root,[edge*sin(a),h+.053,edge*cos(a)],a,.109,.038,.102,'#4e8238','#c8d950')
    if (high) sprig(root,[r*sin(a),h+(top?.163:.136),r*cos(a)],a+.47,.105,.044,.054,'#82ae34','#d0dc64')
  }
  return root
}
export { joint, part, oval, cord, sewn, blend, soft }

export async function exportModel(name, create) {
  await mkdir('public', { recursive: true })
  const root = create()
  // Bake static parts into one vertex-colored mesh per moving joint.
  const groups = []
  root.traverse(node => { if(node.isGroup) groups.push(node) })
  for (const group of groups) {
    const parts = group.children.filter(child=>child.isMesh)
    if (!parts.length) continue
    const merged = mergeGeometries(parts.map(mesh=>{
      mesh.updateMatrix()
      const geometry = mesh.geometry.deleteAttribute('uv').applyMatrix4(mesh.matrix)
      geometry.normalizeNormals()
      if (!geometry.index) geometry.setIndex(Array.from({length:geometry.attributes.position.count},(_,i)=>i))
      return geometry
    }))
    group.remove(...parts)
    group.add(new T.Mesh(merged,cloth))
  }
  if (name !== 'oak') {
    const bounds = new T.Box3().setFromObject(root,true)
    const scale = 1 / (bounds.max.y - bounds.min.y)
    const width = name === 'tower' ? .78 * scale : scale
    root.scale.set(width,scale,width)
    root.position.y = -bounds.min.y * scale
  }
  const bytes = await new GLTFExporter().parseAsync(root, {binary:true})
  await writeFile(`public/${name}.glb`,new Uint8Array(bytes))
}

if (import.meta.main) {
  for (const [name,create] of Object.entries({mouse,tower,oak})) await exportModel(name,create)
}
