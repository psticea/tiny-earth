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

function patch(root, columns, rows, point, color, peak=false) {
  const vertices = [], indices = []
  for(let j=0;j<rows.length;j++) for(let i=0;i<columns.length;i++) {
    if(peak && j===rows.length-1 && i) {
      const k=j*columns.length
      indices.push(k-columns.length+i-1,k-columns.length+i,k)
      continue
    }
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

// Lay out a small building in local coordinates without adding a runtime joint.
function place(root,x,y,z,angle,build) {
  const frame = new T.Group()
  build(frame)
  frame.position.set(x,y,z)
  frame.rotation.y=angle
  frame.updateMatrix()
  for(const mesh of [...frame.children]) {
    mesh.applyMatrix4(frame.matrix)
    root.add(mesh)
  }
}

function evergreen(root,x,y,z,h) {
  part(root,new T.CylinderGeometry(h*.046,h*.063,h*.35,7),'#724735',x,y+h*.134,z)
  sewn(root,[[.16,0],[.21,.294],[.49,.151],[.455,.242],[.709,.104],[.662,.178],[1,0]],9,
    ([v,r],a)=>[x+h*r*sin(a),y+h*v,z+h*r*cos(a)],
    ([v,r])=>blend('#255445','#9dbd46',.79*v+r*.52))
}

function giza() {
  const root = joint(null,'Giza')
  bank(root,0,0,.748,.532,[[0,0,'#a56842'],[0,.88,'#ae7142'],[.045,.98,'#d69b5c'],
    [.095,1,'#e4ac64'],[.13,.95,'#f9cc81'],[.145,.75,'#f2bc72'],[.15,0,'#b36e44']],.52,.026)
  function pyramid(x,z,w,h,count,angle,quarry,detail) {
    // Keep the four planes unbroken. Suggest stone courses in colour, not steps.
    for(let side=0;side<4;side++) {
      const a=angle+side*PI/2
      const face=(u,v,lift=0)=>{
        const r=w*.5*(1-v)
        return [x+u*r*cos(a)+(r+lift)*sin(a),.125+h*v,z-u*r*sin(a)+(r+lift)*cos(a)]
      }
      const rows=[[0,.4]]
      for(let i=1;i<count;i++) {
        rows.push([(i-.13)/count,.22+.31*i/count],[i/count,.052+.30*i/count])
      }
      rows.push([1,.69])
      const shade=blend(quarry,'#a45131',[.02,.3,.15,.06][side])
      patch(root,[-1,-.95,0,.95,1],rows,(u,[v])=>face(u,v),
        (u,[,sun])=>blend(shade,'#ffde92',sun+(abs(u)===1 ? .19 : 0)),true)
      for(let i=1;i<count-2;i++) {
        const u=.62*sin(8*i+side), span=.067/(1-i/count)
        patch(root,[u-span,u+span],[(i+.08)/count,(i+.86)/count],
          (p,v)=>face(p,v,.002),()=>blend(shade,'#ffe6a3',i%3 ? .4 : .08))
      }
      // Khafre still wears a mantle of smooth, light limestone near the summit.
      if(detail==='casing') patch(root,steps(8).map(t=>t*2-1),[0,.08,1],
        (u,t)=>face(u,1-(1-t)*(.24+.035*cos(10*u+side)),.004*(1-t)),
        (_,t)=>blend('#ffdf9f','#fffae4',.26+.68*t),true)
      if(detail==='entrance' && side===0) {
        patch(root,[-.083,.083],[.23,.306],(u,v)=>face(u,v,.005),()=>'#743b26')
        for(const s of [-1,1]) {
          cord(root,'#ffde96',.014,[face(.13*s,.285,.008),face(0,.334,.008)],1)
        }
      }
    }
  }
  pyramid(-.084,-.058,.808,.875,15,.039,'#db954c','entrance')
  pyramid(.398,.008,.546,.663,11,.075,'#d58240','casing')
  pyramid(-.49,.069,.352,.412,8,.091,'#c97a40')

  // The recumbent lion looks along the edge of the plateau, clear of the sand reveal.
  place(root,-.195,.133,.375,1.37,lion=>{
    stone(lion,'#cb8448',0,-.009,0,.183,.046,.443,.016,.007)
    oval(lion,'#df9953',0,.068,-.072,.083,.062,.14)
    oval(lion,'#eaac62',0,.089,.042,.079,.092,.086)
    for(const s of [-1,1]) {
      oval(lion,'#f7bd74',s*.049,.054,.125,.034,.03,.094,10)
      oval(lion,'#edaa61',s*.05,.074,-.132,.038,.056,.064,10)
    }
    sewn(lion,[[.094,.061,.046],[.123,.096,.052],[.179,.085,.055],[.219,.096,.056],
      [.248,.066,.06],[.26,.041,.047],[.263,0,0]],16,
    ([y,w,d],a)=>[w*soft(sin(a),.6),y,.036+d*cos(a)],
    ([y])=>y===.219 || y===.123 ? '#b66937' : '#f9c874')
    oval(lion,'#ffce81',0,.188,.085,.058,.064,.047)
    cord(lion,'#b96a36',.008,[[-.056,.22,.092],[0,.225,.128],[.056,.22,.092]],6)
    for(const s of [-1,1]) {
      oval(lion,'#653c31',s*.023,.198,.128,.011,.005,.004,8)
      oval(lion,'#f8be69',s*.058,.181,.089,.009,.014,.009,8)
    }
    oval(lion,'#eaa253',0,.18,.132,.008,.012,.006,8)
    oval(lion,'#914b2a',0,.159,.126,.015,.003,.003,8)
  })
  for(const [x,z,s] of [[-.58,-.22,1],[-.61,-.12,.6],[-.44,-.3,.75],
    [.49,-.286,.98],[.565,-.208,.6],[.33,.38,.7],[.396,.382,.55]]) {
    oval(root,'#e8ac61',x,.128,z,.072*s,.058*s,.068*s,8)
  }
  for(let i=0;i<3;i++) {
    cord(root,'#ffe5a0',.006,[[.085,.152,.376+i*.034],[.204,.153,.349+i*.029],[.315,.144,.37+i*.03]],7)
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
  for(let i=0;i<30;i++) {
    patch(root,[(i+.03)/30,(i+.5)/30,(i+.96)/30],[.064,-.064],
      (t,z)=>at(t,-.007,z).slice(0,3),()=>i%2 ? '#d0ac82' : '#c19971')
  }
  for(let i=0;i<20;i++) for(const s of [-1,1]) {
    const [x,y,z,a] = at((i+.5)/20,.03,s*.083)
    stone(root,cream,x,y,z,.053,.054,.045,.006,0,a)
    stone(root,'#906b52',x+s*.023*sin(a),y+.009,z+s*.023*cos(a),.014,.027,.005,.002,0,a)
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
      const arch=steps(10).map(t=>[.056*cos(PI*t),.024+.056*sin(PI*t)])
      cord(root,cream,.01,[[.056,-.072],...arch,[-.056,-.072]].map(([u,v])=>{
        const d=.167-.1*v
        return [u*cos(b)+d*sin(b),v,d*cos(b)-u*sin(b)]
      }),14)
      stone(root,'#ffdb91',.159*sin(b),.071,.159*cos(b),.032,.026,.023,.004,0,b)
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
      for(const q of [-1,1]) {
        cord(root,'#81a789',.01,[[s*.189,.345,q*.189],[s*.139,.354,q*.139],
          [s*.084,.378,q*.074],[s*.058,.415,0]],6)
      }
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
  for(const tree of [[-.495,.183,.279,.173],[-.422,.18,.327,.114],
    [.277,.216,.268,.183],[.378,.2,.316,.124],[.137,.362,-.301,.169]]) evergreen(root,...tree)
  for(const [i,t] of [.038,.257,.365,.48,.567,.817,.94].entries()) {
    for(const side of [-1,1]) {
      const [x,y,z] = at(t,.086,side*.127)
      joint(root,`Lantern${i}${side===1?'A':'B'}`,x,y,z)
      cord(root,shadow,.006,[at(t,.022,side*.082).slice(0,3),at(t,.145,side*.082).slice(0,3),
        [x,y+.055,z]],4)
      oval(root,'#db4320',x,y,z,.036,.045,.036,8)
      for(const s of [-1,1]) oval(root,'#fbb348',x,y+.042*s,z,.019,.009,.019,6)
      oval(root,'#bd4327',x,y-.065,z,.009,.023,.009,6)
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
  for(const tree of [[-.55,.688,.072,.219],[-.478,.687,.151,.152],
    [.493,.5,.21,.208],[.545,.435,.216,.158],[-.421,.341,.314,.152],
    [.414,.786,-.307,.172],[-.448,.857,-.435,.122]]) evergreen(root,...tree)

  // One continuous ribbon: outlet, plunge pool, accelerating fall, rounded lip, inlet.
  const brink = u=>-.02+.214*u*u+.011*sin(8*u)
  const fall = (u,f)=>[u*(.393-.043*f),.768-.735*f*f,
    brink(u)+.119*f+.009*sin(37*u+2*f)+.005*sin(69*u-f)]
  // Keep the motion paths in the same coordinates as the folds of the curtain.
  root.userData.streams=steps(15).map(t=>steps(6).map(f=>
    fall((t-.5)*1.65,f).map(c=>Number(c.toFixed(4)))))
  const curtain = steps(12).reverse().map(f=>[f,blend('#dcfff2','#39bfc4',sin(PI*f))])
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
  // Broken white crests bend round the Horseshoe before the water drops.
  for(const [u,width,setback] of [[-.61,.26,.044],[-.16,.13,.035],[.39,.41,.04],
    [.11,.26,.17],[-.52,.15,.247],[.58,.075,.308]]) {
    patch(root,steps(14),[-1,1],(t,s)=>{
      const v=u+width*(2*t-1), r=setback+.013*sin(8*t)+s*(.001+.008*sin(PI*t))
      const [x,y,z]=water(v,[-r])
      return [x,y+.009,z]
    },(_,s)=>s>0 ? '#f1fffa' : '#97ebe3')
  }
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
  // Huayna Picchu's crag leans out of a lower, forested saddle. Bare granite
  // follows the vertical flutes rather than colouring each peak in stripes.
  for(const [x,z,w,h,lean] of [[-.423,-.148,.194,.602,.039],[.355,-.108,.236,.666,.103],
    [.106,-.179,.217,.818,.097],[.002,-.159,.315,1,-.091]]) {
    const rows = [[.126,1,0],[.316,1,0],[h*.66,.778,.27],[h*.72,.63,.73],
      [h*.84,.476,.94],[h*.882,.384,1.14],[h*.957,.272,1],[h*.985,.151,.79],[h,0,.77]]
    sewn(root,rows,40,([y,r,bend],a)=>{
      const lobe=1+.128*sin(6*a+2*y)+.108*cos(9*a+y)+.071*cos(15*a)
      return [x+lean*bend+w*r*sin(a)*lobe,y-.017*r*sin(4*a+y),z+w*r*.714*cos(a)*lobe]
    },([y],a)=>{
      const rock=blend('#3c5946','#988975',.42+.43*cos(9*a+y))
      const green=blend('#376443','#a5bc4d',y/h)
      return blend(rock,green,.26+.48*sin(6*a+2*y)+.87*(y/h)**10)
    })
  }

  // Fold the retaining walls around the ridge, leaving a grassy plaza at
  // the top. The short flight of steps follows the kink in each front wall.
  for(let i=0;i<6;i++) {
    const y=.216+.054*i, x=.006+.013*i, z=.464-.047*i
    const rim=[[-.47+.042*i,z-.037],[-.19+.02*i,z+.012],[x,z],[.23,z-.031],
      [.439-.026*i,z-.042],[.646-.049*i,.187],[.664-.05*i,-.091],
      [.485-.02*i,-.349+.028*i],[.263,-.444+.025*i],[-.286,-.434+.036*i],
      [-.556+.045*i,-.303+.034*i],[-.658+.048*i,-.057],[-.609+.043*i,.241-.023*i]]
    sewn(root,[[y-.071,1,'#695647'],[y-.022,.993,'#c1ab86'],[y-.013,.991,'#8a8646'],
      [y,.976,'#cad861'],[y,.911,'#91b643'],[y,0,'#759340']],rim.length,
    ([v,r],a)=>{
      const [u,w]=rim[Math.round(a*rim.length/(2*PI))]
      return [r*u,v,r*w]
    },([,,c],a)=>blend(c,'#63523c',.09*(1+sin(6*a+i))))
    stone(root,'#b09878',x,y-.051,z+.016,.093,.034,.042,.005,0,.119)
    stone(root,'#ecd199',x+.006,y-.026,z-.008,.092,.031,.042,.005,0,.119)
  }

  const ashlar='#d3b992', sun='#f2d5a3'
  function hall(x,y,z,a,w,d,h,bays,thatched=false) {
    place(root,x,y,z,a,room=>{
      const sill=bays===1 ? 0 : .034, lintel=h-.023, bay=w/bays
      stone(room,'#95795c',0,-.115,0,w+.007,.123,d+.007,.005)
      stone(room,'#604939',0,.004,0,w-.032,.007,d-.033,.002)
      stone(room,'#87705e',0,0,-d/2+.012,w,h-.012,.027,.005,.004)
      stone(room,sun,0,h-.017,-d/2+.012,w,.018,.028,.004)
      if(sill) stone(room,ashlar,0,0,d/2-.012,w,sill,.026,.004)
      // Skew just the inner edges of the jambs for Inca trapezoidal openings.
      for(let i=0;i<=bays;i++) {
        const u=-w/2+i*bay, opening=Math.min(.064,.57*bay)
        const panel=new T.BoxGeometry(1,1,1,1,4,1)
        const pos=panel.attributes.position
        for(let k=0;k<pos.count;k++) {
          const s=Math.sign(pos.getX(k)), top=pos.getY(k)+.5
          const outer=(i===0 && s<0) || (i===bays && s>0)
          pos.setXYZ(k,u+s*(outer ? 0 : (bay-opening)*.5+.009*top),
            sill+top*(lintel-sill),.029*pos.getZ(k))
        }
        panel.computeVertexNormals()
        part(room,panel,k=>{
          const course=Math.round(4*(pos.getY(k)-sill)/(lintel-sill))
          return blend(ashlar,'#8e715d',course===2 ? .43 : .08*((course+i)%3))
        },0,0,d/2-.012)
      }
      stone(room,sun,0,lintel,d/2-.012,w+.005,.024,.034,.005)
      for(const s of [-1,1]) {
        const end=s*(w/2-.012)
        stone(room,ashlar,end,0,0,.026,h-.003,d-.04,.004)
        if(bays===3) {
          stone(room,sun,end,h-.006,-.008,.029,.024,d-.051,.004)
          stone(room,ashlar,end,h+.016,-.026,.028,.021,d-.092,.004)
        }
        if(bays!==3) {
          const triangle=new T.Shape()
          triangle.moveTo(-d/2,0).lineTo(d/2,0).lineTo(0,d*.53).closePath()
          const gable=new T.ExtrudeGeometry(triangle,{depth:.023,bevelEnabled:false})
          part(room,gable,sun,end-.0115,h-.006,0).rotation.y=PI/2
        }
        if(thatched) {
          const roof=new T.BoxGeometry(w+.043,.023,d*.9)
          part(room,roof,'#d79442',0,h+d*.205,s*d*.303).rotation.x=s*.81
          for(let i=-2;i<=2;i++) cord(room,'#f6bd5d',.004,[[i*w*.209,h+d*.59,0],
            [i*w*.209,h-d*.081,s*d*.61]],1)
        }
      }
      if(thatched) stone(room,'#f6be60',0,h+d*.505,0,w+.051,.025,.025,.006)
    })
  }
  hall(-.243,.484,.025,.305,.203,.141,.119,1,true)
  hall(.226,.484,.036,-.257,.264,.131,.145,3)
  hall(-.457,.379,.115,.666,.164,.103,.102,1)
  hall(.487,.379,.062,-.925,.153,.115,.124,1)
  hall(.255,.433,-.32,2.912,.171,.113,.106,2)
  hall(-.268,.379,-.317,-2.92,.192,.114,.119,1,true)
  for(const [x,y,z,w,a] of [[-.115,.485,.162,.184,.07],[-.193,.485,.116,.109,1.5],
    [.356,.43,.164,.133,-.49],[.425,.378,.213,.132,.241],
    [-.31,.379,.258,.152,.34],[-.398,.326,.319,.114,.073]]) {
    stone(root,ashlar,x,y-.011,z,w,.063,.042,.006,.004,a)
    stone(root,sun,x+.019*cos(a),y+.049,z-.019*sin(a),w-.046,.023,.038,.005,0,a)
  }
  return root
}

function sydney() {
  const root=joint(null,'Sydney')
  const ivory='#fff8e2', tile='#a7c8cd', brass='#ecae63'
  stone(root,'#894e40',0,0,0,1.43,.135,.843,.055)
  stone(root,'#dd9366',0,.082,0,1.501,.068,.91,.026)
  stone(root,'#ffce85',0,.14,0,1.463,.027,.874)
  stone(root,'#305568',-.043,.159,0,1.291,.091,.758)
  stone(root,'#fac684',-.043,.221,0,1.346,.043,.793)
  for(const s of [-1,1]) {
    for(let i=0;i<=14;i++) {
      const x=-.658+i*.088
      stone(root,'#e49d6e',x,.164,s*.38,.021,.06,.022,.004)
      if(i<14) stone(root,'#71adb4',x+.044,.172,s*.38,.062,.013,.006,.002)
    }
    for(let i=0;i<5;i++) stone(root,'#ffd99f',.268,.032+i*.027,s*(.489-i*.013),
      .424,.028,.049,.005)
  }
  // A wide processional stair between the two returns of the sandstone podium.
  for(let i=0;i<6;i++) {
    stone(root,'#fbd59e',.724-i*.021,.161+i*.017,0,.044,.021,.589,.004)
  }
  for(const s of [-1,1]) {
    const cheek=stone(root,'#d28652',.672,.158,s*.315,.18,.045,.047,.007)
    cheek.rotation.z=-.64
  }
  // Slice each shell along its keel. The outer flanks wrap a fan of glass mullions.
  function sail(x,z,w,h,d,dir) {
    const foot=.258
    function shell(u,v) {
      const t = abs(v)
      const rib = .007*sin(PI*t*3)**2*sin(u*PI)
      const arch=.65*sin(u*1.52)**.72+.35*u
      return [x+dir*w*u*(1-.33*t**1.34),foot+h*arch*(1-.994*t**1.54)-rib,
        z+d*v*(.23+.77*sin(u*1.66))]
    }
    const span=steps(24).map(t=>dir*(2*t-1))
    patch(root,span,steps(12),(v,u)=>shell(u,v),
      (v,u)=>blend(tile,ivory,.39+.41*u+.18*cos(PI*v*6)-.14*abs(v)))
    function glass(v,t) {
      const [x1,y1,z1] = shell(1,v)
      return [x1-dir*w*.158*(1-t)*(1-v*v),foot+(y1-foot)*t,z1]
    }
    patch(root,span.slice().reverse(),[0,.29,.46,.61,.91,1],glass,(v,t)=>{
      const gleam=.46+.41*cos(10*v-3*t)
      return blend('#163449','#7ec8d0',t===.46 ? gleam : .44*(1-t))
    })
    for(const v of [-.75,-.5,-.25,0,.25,.5,.75]) {
      cord(root,brass,.005,[glass(v,0),glass(v,1)],1)
    }
    for(const t of [.29,.61]) {
      cord(root,'#ac815d',.004,span.map(v=>glass(v,t)),24)
    }
    cord(root,ivory,.012,span.map(v=>shell(1,v)),24)
    for(const v of [-2/3,-1/3,0,1/3,2/3]) {
      cord(root,ivory,.008,steps(12).map(u=>shell(u,v)),12)
    }
  }
  sail(-.661,-.149,.548,.725,.214,1)
  sail(-.349,-.149,.5,.526,.217,1)
  sail(.655,-.149,.413,.408,.203,-1)
  sail(-.559,.19,.487,.519,.178,1)
  sail(-.287,.19,.466,.397,.175,1)
  sail(.591,.19,.301,.288,.146,-1)
  return root
}

await exportModel('giza',giza)
await exportModel('wall',wall)
await exportModel('niagara',niagara)
await exportModel('machu',machu)
await exportModel('sydney',sydney)
