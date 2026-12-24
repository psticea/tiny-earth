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

const linen = '#e5d0bb', thread = '#55382a', gold = '#c68537', peach = '#ffdfc1'
const denim = '#608db1', piping = '#85a9bf', stitch = '#d7a26c'

function feltEar(head,s) {
  const ear=joint(head,`Ear${s}`,s*.078,.16,-.046)
  ear.rotation.y=s*.16
  // A shallow pinch where the two layers of felt are caught in the head seam.
  const layers=[[0,-.021],[.52,-.02],[.82,-.017],[.95,-.012],[1,-.004],
    [1,.004],[.96,.011],[.81,.017],[.61,.018],[.4,.017],[.21,.016],[0,.016]]
  function gather(u,v) {
    return Math.exp(-(((u+.65)/.39)**2+((v-.24*u+.025)/.23)**2))
  }
  sewn(ear,layers,48,([r,z],a)=>{
    const u=s*r*sin(a), v=-r*cos(a)
    return [s*(.073+.082*u-.009*v*v),.023+.077*v+.009*u-.005*u*v,
      z+.012*v*v+.008*u*v-.019*gather(u,v)]
  },([r,z],a)=>blend('#ecd6c6','#a37561',.09+.2*(1-r)+
    (z>0 ? .42 : .22)*gather(s*r*sin(a),-r*cos(a))))
}

function face(head) {
  // One continuous cheek-to-snout surface. Sections run from the nape to the nose.
  const muzzle = [
    [-.125,.09,0,0],[-.117,.09,.043,.054],[-.096,.09,.077,.096],
    [-.064,.088,.099,.122],[-.024,.084,.111,.138],[.016,.08,.114,.142],
    [.054,.076,.11,.133],[.078,.072,.104,.12],[.108,.066,.092,.099],
    [.14,.06,.078,.078],[.17,.055,.065,.061],[.197,.055,.054,.049],
    [.218,.056,.044,.039],[.234,.058,.03,.028],[.244,.06,.016,.016],[.247,.061,0,0],
  ]
  sewn(head,muzzle,48,([z,y,w,h],a)=>[w*sin(a),y-h*cos(a),z],
    ([z],a) => blend(linen,'#bd8c72',.12*(1+cos(a))+.17*Math.exp(-(((z-.106)/.044)**2))))
  for (const a of [0,PI]) {
    const seam=muzzle.slice(1,-1).map(([z,y,,h])=>[0,y-h*cos(a),z])
    cord(head,'#bc9c84',.0014,seam,28)
    for (let i=1;i<seam.length;i++) {
      const [,y,z]=seam[i-1], [,v,w]=seam[i]
      const dash=oval(head,'#f5e1cb',0,(y+v)/2,(z+w)/2,.0018,.0018,.005,6)
      dash.rotation.x=-Math.atan2(v-y,w-z)
    }
  }
  sewn(head,[[.23,.012],[.235,.019],[.244,.02],[.253,.017],[.259,.01],[.26,0]],28,
    ([z,r],a)=>[r*sin(a),.067-r*cos(a),z],
    (_,a)=>blend('#442b21','#906346',.37+.23*cos(11*a)-.19*cos(a)))
  cord(head,thread,.0015,[[0,.054,.25],[0,.039,.235],[0,.021,.222]])
  for (const s of [-1,1]) {
    feltEar(head,s)
    const eye=oval(head,thread,s*.102,.104,.078,.007,.0105,.0045,14)
    eye.rotation.y=s*1.22
    oval(head,'#a77954',s*.105,.108,.08,.0017,.003,.0017,6)
    cord(head,thread,.0025,[[0,.021,.222],[s*.015,.022,.221],[s*.028,.026,.218],[s*.04,.034,.212]])
    oval(head,thread,s*.04,.034,.212,.0025,.0026,.0025,6)
  }
}

function headband(head) {
  const band = joint(head,'Scarf',0,.131,-.01)
  band.rotation.x = -.59
  const wrap = [
    [-.03,.096,peach],[-.039,.115,'#bc6945'],[-.035,.123,'#fff1d8'],
    [-.024,.125,peach],[-.012,.123,'#eba273'],[-.009,.127,'#fff3dc'],
    [.005,.126,peach],[.023,.12,'#ffd8bb'],[.028,.121,'#fff3dc'],
    [.034,.116,'#e99a68'],[.036,.094,peach],
  ]
  sewn(band,wrap,64,([y,r],a)=>{
    const crease=.005*sin(3*a+24*y)+.002*sin(7*a-.7)
    const radius=r+.003*sin(5*a+18*y)
    return [radius*sin(a),y+crease,radius*cos(a)*1.08]
  },row=>row[2])
  const knot = joint(head,'Knot',-.022,.217,.077)
  oval(knot,'#eaa478',0,-.016,-.009,.041,.023,.03,16)
  oval(knot,'#ffdbb3',0,0,0,.037,.03,.036,20)
  cord(knot,'#fff0d8',.005,[[-.024,-.02,.018],[-.018,.004,.031],[.005,.026,.014],[.019,.022,-.009]])
  // Gather the fabric at the knot, then open out the ends with a sewn, wavy edge.
  for (const [angle,length,tilt] of [[-.32,.119,-.43],[2.17,.144,-.27]]) {
    const rows = [[0,.012,.009],[.21,.024,.014],[.43,.032,.014],[.67,.036,.012],
      [.9,.037,.009],[.98,.037,.008],[1,.036,.007],[1.01,.035,0]]
    const ribbon = sewn(knot,rows,28,([t,w,d],a)=>[
      w*sin(a),t*length+.008*t*t*sin(a),d*soft(cos(a),.48)+.008*t*cos(6*sin(a)+3*t)+.013*sin(PI*t)],
    ([t],a)=>t>=1 || Math.abs(sin(a))>.98 ? '#fff4d8' : peach)
    ribbon.rotation.set(tilt,0,angle,'ZXY')
  }
}

function bedroll(body) {
  const pack = joint(body,'Pack',0,.294,-.168)
  const straps = joint(body,'Straps')
  const quilt=(x,a)=>Math.abs(sin(PI*x/.098+3*a)*sin(PI*x/.098-3*a))
  const rows=Array.from({length:49},(_,i)=>(i-24)*.196/24)
  function roll(x,a) {
    const cinch=Math.exp(-(((Math.abs(x)-.126)/.016)**2))
    const r=.091+.009*quilt(x,a)-.009*cinch+.002*sin(a*5+13*x)
    return [x,r*sin(a),-r*cos(a)]
  }
  sewn(pack,rows,72,roll,(x,a)=>blend('#bd7173','#f4b1a7',.21+.79*quilt(x,a)**.38))
  cord(pack,'#f8c5b6',.004,rows.map(x=>roll(x,-.58)),48)
  for (const s of [-1,1]) {
    for(let i=0;i<32;i++) {
      const x=(i-15.5)*.196/16
      for(let j=-1;j<=2;j++) {
        const a=PI*(j+s*x/.098)/3
        if(a<-.53 || a>1.85) continue
        const dash=oval(pack,'#f9bcb0',...roll(x,a),.0047,.0018,.0018,6)
        dash.rotation.set(a,0,s*.76)
      }
    }
    // The lining winds into the centre, visible past either shoulder in profile.
    oval(pack,'#ad6468',s*.19,0,0,.012,.096,.096,24)
    const spiral=Array.from({length:81},(_,i)=>{
      const a=(i-80)*PI/16-.58, r=.009+.001*i+.003*sin(a*3)
      return [s*(.195+.003*sin(3*a)),r*sin(a),-r*cos(a)]
    })
    cord(pack,'#e79994',.013,spiral,80)
    cord(pack,'#ffc4af',.0025,spiral.map(([x,y,z])=>[x+s*.012,y,z]),80)
    const belt=Array.from({length:49},(_,i)=>[s*.126,.094*sin(i*PI/24),-.094*cos(i*PI/24)])
    cord(pack,gold,.009,belt,48)
    const strap = [[s*.115,.364,-.134],[s*.091,.374,-.056],[s*.082,.377,.016],
      [s*.09,.343,.05],[s*.102,.284,.043],[s*.111,.244,-.051],[s*.115,.238,-.125]]
    cord(straps,gold,.012,strap,22)
    for (const edge of [-1,1]) {
      cord(pack,'#f3bb63',.0025,belt.map(([x,y,z])=>[x+.007*edge,y,z]),48)
      cord(straps,'#f4b958',.0027,strap.map(([x,y,z])=>[x+.008*edge,y,z]),22)
    }
  }
}

function pinafore(body) {
  const rows = [
    [-.033,0,denim],[-.033,.176,'#345678'],[-.032,.183,'#426888'],[-.029,.184,piping],
    [-.013,.18,denim],[-.004,.177,'#486e92'],[.001,.177,denim],[.039,.167,'#6994b5'],
    [.068,.155,'#5682a4'],[.104,.147,denim],[.173,.124,'#6993b4'],[.236,.106,denim],
    [.287,.101,'#5885a6'],[.313,.099,denim],[.316,.097,piping],[.314,.089,denim],[.3,.001,denim],
  ]
  function skirt([y,w],a) {
    const flare = Math.max(0,(w-.098)/.091)
    const r=w+flare*(.007*sin(6*a+5*y)+.003*cos(9*a))+.002*cos(2*a+22*y)
    return [r*sin(a),y+.005*flare*sin(3*a)-.011*Math.max(0,y/.316)**4*cos(a)**6,r*.81*cos(a)]
  }
  sewn(body,rows,72,skirt,([y,w,shade],a)=>blend(shade,'#304f76',.14*(1-sin(6*a+5*y))))
  for (const a of [0,PI]) {
    const seam=rows.slice(2,15).map(row=>skirt(row,a+.022*sin(18*row[0])))
    cord(body,'#395b76',.0025,seam,28)
    const curve=new T.CatmullRomCurve3(seam.map(p=>new T.Vector3(...p)))
    for (let i=0;i<23;i++) {
      const points=[0,.4,.78].map(t=>curve.getPointAt((i+t)/23).toArray())
      cord(body,stitch,.0015,points.map(([x,y,z])=>[x+.002,y,z+.0018*cos(a)]),2)
    }
  }
  for (let i=0;i<72;i++) {
    cord(body,stitch,.0017,[0,.4,.8].map(t=>skirt([-.004,.1785],(i+t)*PI/36)),2)
  }
  for (const s of [-1,1]) {
    cord(body,denim,.011,[[s*.055,.299,.062],[s*.07,.336,.052],[s*.079,.366,.003],[s*.063,.292,-.063]],16)
  }
}

function check(parent,bottom,top,bands,around,radius) {
  const colors=['#fff0de','#f4b49b','#e3816e']
  const rows=[]
  for(let i=0;i<bands;i++) for(const f of [0,.32,.43,.89]) rows.push((i+f)/bands)
  rows.push(1)
  sewn(parent,rows,around*8,(t,a)=>{
    const r=radius(t)
    return [r*sin(a),bottom+t*(top-bottom)+.001*sin(a*3),r*cos(a)]
  },(_,a,j)=>colors[Number(cos(a*around)>.1)+Number(j%4<2)])
}

function mouse() {
  const root = joint(null,'Mouse')
  const body = joint(root,'Body',0,.22,0)
  const head = joint(body,'Head',0,.445,.01)
  face(head)
  headband(head)
  bedroll(body)
  pinafore(body)
  check(body,.282,.437,6,16,t=>.072-.012*t**8)
  for (const s of [-1,1]) {
    const arm=joint(body,`Arm${s}`,s*.116,.345,0)
    arm.rotation.z=s*.45
    sewn(arm,[[-.269,0],[-.265,.017],[-.255,.029],[-.241,.033],[-.202,.034],[-.148,.032]],
      20,([y,r],a)=>[r*sin(a),y,r*cos(a)],linen)
    check(arm,-.178,.034,7,8,t=>.037+.003*sin(t*PI)-.036*t**19)
    oval(arm,'#f0aa93',0,-.177,0,.0375,.003,.0375,20)
  }
  walkingParts(root)
  for(const s of [-1,1]) {
    cord(root.getObjectByName(`Leg${s}`),'#cfb39c',.0018,[[0,-.252,.059],[0,-.242,.078],
      [0,-.223,.087],[0,-.208,.082],[0,-.194,.061],[0,-.179,.046],[0,-.155,.038],[0,-.04,.04]],22)
  }
  const tail=root.getObjectByName('Tail')
  tail.rotation.x=-.41
  tail.scale.setScalar(.78)
  for(let i=1;i<6;i++) root.getObjectByName(`Tail${i}`).rotation.x=-.14
  return root
}

export function walkingParts(root,fabric=linen) {
  for (const s of [-1,1]) {
    const leg=joint(root,`Leg${s}`,s*.046,.257,0)
    const foot=[[-.257,0,0,.03],[-.253,.017,.03,.029],[-.242,.029,.053,.025],[-.223,.036,.064,.023],
      [-.208,.037,.061,.021],[-.194,.036,.049,.012],[-.179,.035,.041,.005],[-.155,.035,.038,0],
      [-.101,.036,.039,0],[-.03,.037,.04,0],[.01,.033,.036,0],[.025,.001,.001,0]]
    sewn(leg,foot,16,([y,w,d,z],a)=>[w*sin(a),y,z+d*cos(a)],
      ([y])=>blend(fabric,'#b48a71',Math.max(0,1+y*7)))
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
