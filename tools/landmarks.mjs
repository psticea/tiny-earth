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
  const strata = '#555569', shale = '#747182', wet = '#38485a', moss = '#749c41'
  const smooth = T.MathUtils.smoothstep
  // Sweep two different escarpments down to the gravel, rather than enclosing the pool.
  const section = [[.304,0,wet],[.316,.32,wet],[.327,.66,strata],[.316,.86,shale],
    [.33,.92,'#858276'],[.352,.969,moss],[.393,1,'#adbf55'],[.465,.978,'#93ad48'],
    [.492,.939,'#658137'],[.503,.891,'#7f7e6e'],[.489,.836,strata],[.494,.763,'#484352'],
    [.539,.738,'#9d9a7b'],[.55,.703,shale],[.535,.608,strata],[.546,.568,wet],
    [.597,.551,'#87904e'],[.613,.504,'#756e69'],[.594,.42,strata],[.636,.36,'#888578'],
    [.625,.254,strata],[.663,.216,moss],[.68,.178,'#66666a'],[.69,0,wet]]
  for(const side of [-1,1]) {
    const rim = (t,[x,y])=>{
      const z = -.489+.963*t
      const erosion = sin(z*17+side*2)+.54*cos(31*z+side)+.39*sin(55*z+8*y)
      const shoulder = smooth(x,.4,.7)
      const ledge = .872+.034*erosion-.037*side+.018*sin(13*x+4*z)
      const toe = smooth(z+.09*shoulder,.112+side*.037,.464+side*.02)
      const height = ledge*(1-toe)+.053*toe
      return [side*(x+.015*erosion+.017*sin(10*z+side*3)-shoulder*(.007+.115*toe)),
        height*y,z+.022*sin(10*x+side*2+z*7)*sin(PI*t)]
    }
    const rows = steps(32)
    patch(root,side<0 ? rows.reverse() : rows,section,rim,
      (t,[x,,c])=>blend(c,'#343749',.13+.113*sin(22*t+side+x*6)))
    for(const t of [0,1]) {
      const contour=section.map(row=>{
        const [x,y] = rim(t,row)
        return new T.Vector2(t ? x : -x,y)
      })
      const end=new T.ShapeGeometry(new T.Shape(contour))
      part(root,end,strata,0,0,rim(t,section[0])[2]).rotation.y=t ? 0 : PI
    }
  }
  // The back of the ledge is buried by the upstream terrain, not a second waterfall.
  patch(root,steps(26).reverse(),[[0,wet],[.22,strata],[.29,shale],[.37,wet],
    [.56,strata],[.68,shale],[.744,'#438499'],[.795,'#70c6cc'],[.8,'#55b6bf']],(u,[y])=>
    [.72*(u-.5),y,-.47+.021*sin(9*u+3*y)*sin(y*PI/.8)],(u,[,c])=>c)

  function outcrop(x,z,w,d,h,grass) {
    const top = grass ? moss : '#918e86', lean = -.21*w*Math.sign(x)
    const seam = h*(.41+.115*cos(23*z))
    bank(root,x,z,w,d,[[0,1,wet],[seam*.74,.933,strata],[seam*.81,.965,shale],
      [seam,.871,'#484253'],[seam+.072*h,.978,'#8c837c'],[h*.711,.867,strata,lean*.34],
      [h*.763,.816,'#454657',lean*.39],[h*.802,.877,shale,lean*.52],
      [h*.86,.83,top,lean*.72],[h*.924,.729,grass?'#99b74c':'#868487',lean],
      [h*.99,.366,top,lean],[h,0,top,lean]],.84,.068)
  }
  for (const row of [[-.53,-.262,.133,.175,1,true],[.537,-.083,.153,.175,.932,true],
    [-.531,.099,.161,.153,.706,true],[.516,.219,.145,.145,.46,true],
    [-.44,.313,.118,.12,.351,true],[-.564,.29,.122,.097,.224,false],
    [.398,.373,.095,.101,.164,false],[-.331,.404,.086,.069,.091,false],
    [.308,.422,.045,.043,.057,false]]) outcrop(...row)

  // One continuous ribbon: outlet, plunge pool, accelerating fall, rounded lip, inlet.
  const brink = u=>-.02+.214*u*u+.011*sin(8*u)
  const fall = (u,f)=>[u*(.393-.043*f),.768-.735*f*f,
    brink(u)+.119*f+.009*sin(37*u+2*f)+.005*sin(69*u-f)]
  // Keep the motion paths in the same coordinates as the folds of the curtain.
  root.userData.streams=steps(15).map(t=>steps(6).map(f=>
    fall((t-.5)*1.65,f).map(c=>Number(c.toFixed(4)))))
  const curtain = steps(12).reverse().map(f=>[f,blend('#cdf8eb','#68d3da',sin(PI*f))])
  const flow = [[.5,'#55b6bf'],[.455,'#5bc6c9'],[.369,'#429fb7'],[.306,'#65cdd3'],
    ...curtain,[-.018,'#b1eee9'],[-.064,'#78ddd6'],[-.189,'#4cbbc2'],[-.47,'#55b6bf']]
  function water(u,row) {
    const [v] = row
    if (row===flow[0] || row===flow.at(-1)) return [.36*u,v>0 ? .025 : .8,v]
    if (curtain.includes(row)) return fall(u,v)
    if (v>0) return [.376*u,.025+(v<.31 ? .006 : 0),v+.116*u*u*(.5-v)/.194]
    const t = (v+.47)/.47
    return [(.36+.033*t)*u,.8-.016*t**7+.004*sin(36*u)*t,v+brink(u)*t]
  }
  patch(root,steps(64).map(t=>t*2-1),flow,water,(u,[,c])=>
    blend(c,'#207da2',.145*(1+sin(37*u)+.52*cos(71*u))*(1-abs(u)**4)+.12*abs(u)))
  for(let i=0;i<13;i++) {
    const u=(i-6)*.149+.03*sin(i)
    const path = steps(8).map(t=>{
      const [x,y,z] = fall(u,t*(.23+.17*(1+sin(7*i))))
      return [x,y,z+.004]
    })
    cord(root,i%3 ? '#a8e9e4' : '#f0fff8',.0045+.002*cos(2*i),path,9)
  }
  for(let i=0;i<17;i++) {
    const u=(i-8)/9, [x,y,z]=fall(u,1)
    const r=.042+.014*(1+sin(i*4.2))-.017*abs(u)
    oval(root,i%2 ? '#b9e5ea' : '#e5fbf7',x,y+.03,z+.009,r,.86*r,r*1.2,9)
    oval(root,'#f1fffa',x+.012,y+.009,z+.057,r*.794,r*.43,r*.9,8)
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
