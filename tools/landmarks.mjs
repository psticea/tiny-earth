import * as T from 'three'
import { joint, part, oval, cord, sewn, blend, soft, exportModel } from './models.mjs'

const { sin, cos, PI, abs } = Math
const steps = n => Array.from({ length: n + 1 }, (_, i) => i/n)

// A continuous, bevelled stone course. Keep the long faces flat between the corners.
function stone(root, color, x,y,z, w,h,d, radius = .014, taper = 0, rotation = 0) {
  const b = Math.min(radius,h*.36,w*.22,d*.22)
  const rows = [[0,0,0],[0,b*.85,1],[b,0,1],[h-b,0,1],[h,b*.85,1],[h,0,0]]
  const count = Math.max(w,d)<.16 ? 8 : 12
  const mesh = sewn(root,rows,count,([v,inset,r],a)=>{
    const quadrant = Math.floor(a/(PI/2)+.001)
    const arc = (a-quadrant*PI/2)*count/(count-4)+quadrant*PI/2
    const corner = quadrant*PI/2+PI/4
    const edge = b+taper*v/h
    return [r*((w/2-edge)*Math.sign(sin(corner))+(b-inset)*sin(arc)),v,
      r*((d/2-edge)*Math.sign(cos(corner))+(b-inset)*cos(arc))]
  },([v])=>blend(color,'#604030',.28*(1-v/h)))
  mesh.position.set(x,y,z)
  mesh.rotation.y = rotation
  return mesh
}

function patch(root, columns, rows, point, color) {
  const vertices = [], indices = []
  for(let j=0;j<rows.length;j++) for(let i=0;i<columns.length;i++) {
    vertices.push(...point(columns[i],rows[j]))
    if (i && j) {
      const k=j*columns.length+i
      indices.push(k-columns.length-1,k-columns.length,k-1,k-columns.length,k,k-1)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return part(root,geometry,i=>color(columns[i%columns.length],rows[Math.floor(i/columns.length)]),0,0,0)
}

// Undercut the banks and graduate the shade up to a sunlit lip.
function bank(root, x,z, w,d, rows, round = .7, ripple = .045) {
  sewn(root,rows,32,([y,r,,offset=0],a)=>{
    const scale = r*(1+ripple*(sin(a*5+x*17)+.45*cos(a*9+z*9)))
    return [x+offset+w*scale*soft(sin(a),round),y,z+d*scale*soft(cos(a),round)]
  },([,,color],a)=>blend(color,'#775146',.048*(1+sin(5*a+x*17))))
}

function giza() {
  const root = joint(null,'Giza')
  bank(root,0,0,.748,.532,[[0,0,'#a56842'],[0,.88,'#ae7142'],[.045,.98,'#d69b5c'],
    [.095,1,'#e4ac64'],[.13,.95,'#f9cc81'],[.145,.75,'#f2bc72'],[.15,0,'#b36e44']],.52,.026)
  function pyramid(x,z,w,h,count,angle,quarry,cap) {
    const step = h/count
    for(let i=0;i<count;i++) {
      const size = w*(1-i/count)
      const color = i===count-1 ? cap : blend(quarry,'#ffe3a3',.04+.30*i/count+.06*sin(i*4))
      stone(root,color,x,.125+i*step,z,size,step+.003,size,.009,w/count*.385,angle)
      // A few offset blocks break up the long lines of dressed limestone.
      for(let j=0;j<2 && i<count-2;j++) {
        const a = angle+j*PI+i*PI/2
        const u = .23*sin(4*i+j)*size, v=size/2-.013
        const block = stone(root,blend(color,'#ffedb8',.22),x+u*cos(a)+v*sin(a),
          .128+i*step,z-u*sin(a)+v*cos(a),.075,step*.88,.024,.007)
        block.rotation.set(-Math.atan(.385*w/h),a,0,'YXZ')
      }
    }
    const tip=w/count*.33
    stone(root,cap,x,.125+h-.005,z,tip,.035,tip,.003,tip*.43,angle)
  }
  pyramid(-.075,-.089,.756,.845,11,.205,'#d5914c','#ffdf92')
  pyramid(.412,.138,.539,.593,8,-.16,'#de9e5e','#fff0c5')
  pyramid(-.519,.207,.373,.417,6,.12,'#c77b42','#f5c367')
  for(const [x,z,s] of [[-.58,-.22,1],[-.61,-.12,.6],[-.44,-.3,.75],
    [.49,-.286,.98],[.565,-.208,.6],[-.206,.38,.7],[-.12,.422,.55]]) {
    oval(root,'#e8ac61',x,.128,z,.072*s,.058*s,.068*s,8)
  }
  for(let i=0;i<3;i++) {
    cord(root,'#ffe5a0',.007,[[-.295,.145,.33+i*.04],[-.065,.151,.31+i*.035],[.115,.145,.35+i*.035]],7)
  }
  return root
}

function wall() {
  const root = joint(null,'Wall')
  const granite = '#bd9d7c', cream = '#ebc989', shadow = '#4f3933'
  bank(root,0,0,.718,.461,[[0,0,'#504638'],[0,.87,'#745840'],[.06,.97,'#816442'],
    [.112,1,'#65883e'],[.176,.9,'#a6b74c'],[.225,.68,'#899943'],[.24,0,'#647839']],.58)
  for (const [x,z,s] of [[-.493,-.062,.299],[.328,-.128,.36],[.547,.052,.226],
    [-.3,.188,.175],[-.072,-.258,.169]]) {
    bank(root,x,z,s*.85,s*.8,[[.11,.94,'#476138'],[.18,1,'#61873c'],
      [s+.04,.81,'#9eb743'],[s+.099,.42,'#afbc54'],[s+.12,0,'#c0c962']],.86)
  }
  const track = new T.CatmullRomCurve3([[-.633,.46,-.153],[-.485,.495,.023],
    [-.21,.385,.195],[.039,.424,.13],[.308,.57,-.132],[.525,.523,-.136],
    [.642,.42,.051]].map(p=>new T.Vector3(...p)))
  function at(t,y,z) {
    const p=track.getPointAt(t), a=track.getTangentAt(t)
    const angle=-Math.atan2(a.z,a.x)
    return [p.x+z*sin(angle),p.y+y,p.z+z*cos(angle),angle]
  }
  const profile = [
    [-.336,.125,'#70503e'],[-.17,.112,'#9e8062'],[-.156,.111,'#b69974'],
    [-.143,.11,'#9e8062'],[-.054,.097,granite],
    [-.046,.106,cream],[-.025,.106,granite],[-.018,.099,cream],
    [.036,.096,granite],[.04,.068,cream],[-.012,.064,'#8e6d52'],
  ]
  patch(root,steps(36),[...profile,...profile.slice().reverse().map(([y,z,c])=>[y,-z,c])],
    (t,[y,z])=>at(t,y,z).slice(0,3),(t,[,,c])=>blend(c,shadow,.12*(1+sin(9*t))))
  for(let i=0;i<20;i++) for(const s of [-1,1]) {
    const [x,y,z,a] = at((i+.5)/20,.03,s*.083)
    stone(root,cream,x,y,z,.053,.054,.045,.006,0,a)
  }
  for(const t of [0,1]) {
    const [x,y,z,a] = at(t,-.33,0)
    stone(root,granite,x,y,z,.022,.367,.223,.006,.004,a)
  }
  function watchtower(t,scale) {
    const [x,y,z,a] = at(t,-.045,0)
    const start=root.children.length
    stone(root,granite,0,-.34,0,.389,.473,.38,.017,.048)
    stone(root,'#85604c',0,.104,0,.321,.041,.319)
    stone(root,cream,0,.134,0,.341,.024,.341)
    stone(root,'#c5895a',0,.157,0,.279,.138,.279)
    for(let side=0;side<4;side++) {
      const b=side*PI/2
      for(const u of [-.071,.071]) {
        const dx=u*cos(b)+.141*sin(b), dz=.141*cos(b)-u*sin(b)
        stone(root,shadow,dx,.166,dz,.063,.067,.01,.004,0,b)
        oval(root,shadow,dx,.23,dz,.031,.031,.006,8).rotation.y=b
      }
      const gate = stone(root,shadow,.16*sin(b),-.069,.16*cos(b),.098,.097,.018,.004,0,b)
      gate.rotation.set(-.1,b,0,'YXZ')
      oval(root,shadow,.159*sin(b),.025,.159*cos(b),.049,.051,.009,10).rotation.y=b
      stone(root,'#893a28',.134*sin(b)+.134*cos(b),.15,.134*cos(b)-.134*sin(b),.024,.15,.024)
    }
    // Curled tile eaves: lift the four hip ridges above the bowed roofline.
    sewn(root,[[.274,0,0,shadow],[.282,.202,.038,'#513b36'],[.303,.206,.038,'#f0ac50'],
      [.32,.187,.034,'#45615b'],[.343,.122,.01,'#4b7264'],[.397,.044,0,'#364f52'],
      [.404,0,0,'#628777']],32,([v,r,lift],q)=>[r*soft(sin(q),.22),
      v+lift*sin(2*q)**4,r*soft(cos(q),.22)],([,,,c])=>c)
    cord(root,'#dea45a',.013,[[-.111,.453,0],[0,.398,0],[.111,.453,0]])
    for(const s of [-1,1]) {
      oval(root,'#ffc771',s*.108,.453,0,.017,.022,.017,8)
    }
    for(const node of root.children.slice(start)) {
      node.scale.multiplyScalar(scale)
      node.position.multiplyScalar(scale).applyAxisAngle(new T.Vector3(0,1,0),a)
      node.position.add(new T.Vector3(x,y,z))
      node.rotateOnWorldAxis(new T.Vector3(0,1,0),a)
    }
  }
  watchtower(.147,.8)
  watchtower(.687,1)
  for(const [i,t] of [.038,.257,.365,.48,.567,.817,.94].entries()) {
    for(const side of [-1,1]) {
      const [x,y,z] = at(t,.086,side*.127)
      joint(root,`Lantern${i}${side===1?'A':'B'}`,x,y,z)
      cord(root,shadow,.006,[at(t,.022,side*.082).slice(0,3),at(t,.145,side*.082).slice(0,3),
        [x,y+.055,z]],4)
      oval(root,'#db4320',x,y,z,.036,.045,.036,8)
      for(const s of [-1,1]) oval(root,'#fbb348',x,y+.042*s,z,.019,.009,.019,6)
    }
  }
  return root
}

function niagara() {
  const root=joint(null,'Niagara')
  const froth='#fff9e5'
  bank(root,0,0,.729,.515,[[0,0,'#495259'],[0,.894,'#526766'],[.053,.99,'#58888d'],
    [.086,1,'#50b9bf'],[.12,.933,'#72d7d3'],[.125,.53,'#3697b6'],[.126,0,'#377693']],.59,.022)
  for(const s of [-1,1]) for(let i=0;i<4;i++) {
    const x=s*(.56+.025*sin(2*i+s)), z=-.289+i*.184, h=.954-Math.max(0,i-1)**2*.104+.018*s*cos(i)
    bank(root,x,z,.137,.193,[[.09,1,'#4d5865'],[.23,.98,'#606479'],[h-.165,.92,'#93847d'],
      [h-.138,1,'#695d64'],[h-.079,.985,'#968679'],[h-.071,.988,'#755e58'],
      [h-.028,1,'#689243'],[h,.836,'#a5ba51'],[h+.017,0,'#bed367']],.61,.07)
  }
  // The curtain folds inward around the horseshoe, from green river to pale spray.
  const flow = [[.153,.119,'#77c9df'],[.255,.066,'#a3edf1'],[.42,.036,'#70cfd8'],
    [.676,.032,'#76d6dc'],[.839,.024,'#c5f7ef'],[.913,.003,'#abf1ef'],
    [.946,-.037,'#bafaf0'],[.958,-.092,'#74dad4']]
  const spillway = [...flow,[.953,-.15,'#58c4c2'],...flow.slice().reverse().map(([y,d,c])=>[y,-.34-d,c])]
  const cascade = (u,[y,d])=>{
    const a=(2*u-1)*1.31
    const ripple=.012*sin(61*u)+.008*sin(122*u+y)
    const front = [(.511-d*.22)*sin(a),y+.006*cos(41*u),.366-.308*cos(a)+d+ripple]
    return d>=-.092 ? front : [.531*sin(a),y-.012+.008*cos(26*u),d+.093+ripple*1.4]
  }
  patch(root,steps(64),spillway,cascade,(u,[y,,c])=>blend(c,'#267fa6',
    .34*(1-y*.61)*(.9+sin(61*u+.7)+.49*sin(142*u+y*4))))
  for(let i=0;i<17;i++) {
    const u=(i+.44+.234*cos(7*i))/17
    const thread = flow.slice(1+i%4,8).map(([y,d])=>cascade(u,[y,d+.01]))
    cord(root,i%3===0 ? '#ebfffa' : '#b7eeed',.007+.005*cos(3*i),thread,9)
  }
  for(let i=0;i<20;i++) {
    const [x,,z] = cascade(i/19,[.2,.097])
    const r=.059+.026*(1+sin(i*4.2))
    oval(root,i%2 ? '#c2edef' : froth,x,.166+.03*sin(2*i),z,r,r*1.3,r,9)
    oval(root,'#ebffff',x,.137,z+.042,r*.91,r*.4,r*.67,8)
    oval(root,i%2 ? '#b5ebee' : froth,x,.166+.043*sin(3*i),-.351,r,r*1.1,r,8)
    if (i%3===0) oval(root,froth,x,.27+r,z+.032,.019,.03,.019,7)
  }
  for(let i=0;i<3;i++) {
    const z=.315+i*.053
    cord(root,'#b6ebe2',.009,[[-.24,.125,z+.051],[0,.128,z],[.22,.125,z+.04]],9)
  }
  return root
}

function machu() {
  const root=joint(null,'Machu')
  bank(root,0,0,.727,.513,[[0,0,'#65554f'],[0,.844,'#655753'],[.078,.987,'#876e5d'],
    [.129,1,'#8b9944'],[.165,.936,'#b6be59'],[.169,0,'#799142']],.637,.039)
  for(const [x,z,w,h,lean] of [[-.409,-.111,.242,.645,.078],[.345,-.156,.27,.689,.068],
    [.016,-.145,.324,1,-.091]]) {
    const rows = [[.126,1,'#475b3f'],[.314,1,'#475b43'],[h*.69,.772,'#685f58',lean*.5],
      [h*.82,.55,'#877b64',lean],[h*.923,.376,'#687c3f',lean],[h*.979,.247,'#899e47',lean*.827],
      [h,0,'#a7ad52',lean*.8]]
    sewn(root,rows,30,([y,r,,offset=0],a)=>{
      const lobe = 1+.107*sin(6*a)+.083*cos(9*a+y)
      return [x+offset+w*r*sin(a)*lobe,y,z+w*r*.78*cos(a)*lobe]
    },([y,,c],a)=>blend(c,'#a0b549',.38*(1+sin(5*a+x*5+y))))
  }
  // Tiers of ashlar walls follow the contour of the green saddle.
  for(let i=0;i<3;i++) {
    const y=.201+.057*i
    bank(root,.024,-.238,.558-.055*i,.249-i*.042,[[y-.062,1,'#715444'],[y-.014,1,'#b49d75'],
      [y-.011,.994,'#8ba043'],[y,.954,'#b7c957'],[y,0,'#728b3d']],.47,.043)
  }
  for(let i=0;i<5;i++) {
    const x=-.024*sin(1.5*i), z=.114-.023*i
    const r=.664-.052*i, y=.21+i*.066
    bank(root,x,z,r,.354-i*.045,[[y-.069,1,'#78624d'],[y-.019,.998,'#b7a07d'],
      [y-.014,1,'#71843c'],[y,.974,'#c9ce65'],[y,.68,'#9fb342'],[y,0,'#79903d']],.416,.028)
    for(const s of [-1,1]) {
      const a = s===1 ? .09 : -.21
      stone(root,'#c1ab8a',.022+i*.014,y-.048,z+s*(.353-i*.045),.089,.039,.063,.006,0,a)
      stone(root,'#e6c890',.029+i*.014,y-.022,z+s*(.333-i*.045),.086,.031,.06,.006,0,a)
    }
  }
  for(const [x,z,y,w,h,a] of [[-.232,.061,.468,.222,.173,.22],[.228,.016,.468,.19,.12,-.08],
    [-.422,.116,.334,.104,.157,.42],[.43,.153,.333,.138,.151,-.377]]) {
    const start=root.children.length
    stone(root,'#c2a885',0,0,0,w,h*.674,.111,.009,.013)
    for(const s of [-1,1]) {
      stone(root,'#dfc099',s*(w/2-.019),.068,0,.037,h-.074,.106,.005,.006)
      stone(root,'#55483b',0,.01,s*.053,w*.284,h*.454,.011,.004,.004)
      stone(root,'#f3d29f',0,h*.49,s*.052,w*.459,.017,.018,.004)
    }
    for(const node of root.children.slice(start)) {
      node.position.applyAxisAngle(new T.Vector3(0,1,0),a).add(new T.Vector3(x,y,z))
      node.rotation.y=a
    }
  }
  return root
}

function sydney() {
  const root=joint(null,'Sydney')
  const ivory='#fff5d9', tile='#d4e8e5', brass='#d99853'
  stone(root,'#894e40',0,0,0,1.43,.135,.843,.055)
  stone(root,'#dd9366',0,.082,0,1.501,.068,.91,.026)
  stone(root,'#ffce85',0,.14,0,1.463,.027,.874)
  stone(root,'#b6684d',-.043,.159,0,1.291,.091,.758)
  stone(root,'#fac684',-.043,.221,0,1.346,.043,.793)
  for(const s of [-1,1]) {
    for(let i=0;i<12;i++) stone(root,'#975440',-.611+i*.103,.164,s*.378,.046,.052,.011,.004)
    for(let i=0;i<5;i++) stone(root,'#ffd99f',.281,.032+i*.027,s*(.489-i*.021),
      .421,.028,.049,.007)
  }
  // Slice each shell along its keel. The outer flanks wrap a fan of glass mullions.
  function sail(x,z,w,h,d,dir) {
    const foot=.258
    function shell(u,v) {
      const t = abs(v)
      const rib = .004*sin(PI*t*6)**2
      return [x+dir*w*(u-.33*t**1.34*u),foot+h*(sin(u*1.52)**.72*(1-.978*t**1.7))+rib,
        z+d*v*(.43+.57*sin(u*1.66))]
    }
    const span=steps(18).map(t=>dir*(2*t-1))
    patch(root,span,steps(12),(v,u)=>shell(u,v),
      (v,u)=>blend(tile,ivory,.19+.57*u+.24*cos(PI*v*6)))
    patch(root,span.slice().reverse(),[0,.42,.88,1],(v,t)=>{
      const [x1,y1,z1] = shell(1,v)
      return [x1-dir*w*.128*(1-t)*(1-v*v),foot+(y1-foot)*t,z1]
    },(_,t)=>blend('#477480','#172f45',t))
    for(const v of [-.75,-.5,-.25,0,.25,.5,.75]) {
      const [x1,y1,z1]=shell(1,v)
      cord(root,brass,.005,[[x1-dir*w*.128*(1-v*v),foot,z1],[x1,y1,z1]],1)
    }
    cord(root,ivory,.012,span.map(v=>shell(1,v)),24)
    for(const v of [-.666,-.333,0,.333,.666]) {
      cord(root,ivory,.006,steps(10).map(u=>shell(u,v)),11)
    }
  }
  sail(-.661,-.149,.548,.725,.214,1)
  sail(-.349,-.149,.534,.526,.217,1)
  sail(.655,-.149,.441,.408,.203,-1)
  sail(-.559,.19,.487,.519,.178,1)
  sail(-.287,.19,.512,.397,.175,1)
  sail(.591,.19,.338,.288,.146,-1)
  return root
}

await exportModel('giza',giza)
await exportModel('wall',wall)
await exportModel('niagara',niagara)
await exportModel('machu',machu)
await exportModel('sydney',sydney)
