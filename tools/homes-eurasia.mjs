import { blend, cord, exportModel, joint, oval, sewn } from './models.mjs'
import { patch, slab, turn } from './places.mjs'

const { PI, sin, cos } = Math
const sides = [-1,1]
const cream = '#ffe8b6', glass = '#537681', walnut = '#613434', gold = '#efa746'

// Local coordinates on a wall, including the angled faces of the bay.
const face = (x,z,a=0) => (u,y,d=0) => [x+u*cos(a)+d*sin(a),y,z-u*sin(a)+d*cos(a)]
const panel = (root,at,c,x,y,w,h,d) => patch(root,[-w/2,w/2],[0,h],
  (u,v)=>at(x+u,y+v,d),()=>c)

function moscow() {
  const root=joint(null,'Moscow'), windows=joint(root,'Windows')
  const brick='#d66545', russet='#973e33', stone='#ffbc82'
  const metal='#388982', patina='#6fb7a6', edge='#24515b'
  const center=-.07, front=.28, back=-.42
  slab(root,'#975248',0,0,center,1.246,.147,.72,.022)
  slab(root,brick,0,.136,center,1.228,.507,.7,.022)
  for(const [y,h,r,c] of [[.126,.024,.017,stone],[.293,.019,.011,stone],
    [.462,.012,.008,'#f79059'],[.604,.033,.019,russet],[.623,.031,.034,cream]]) {
    slab(root,c,0,y,center,1.228+2*r,h,.7+2*r)
  }

  // Curved brick lintels and a little inset behind each stone reveal.
  function window(at,x,y,w,arch) {
    const top=arch ? [[1,.76],[.73,.93],[0,1],[-.73,.93],[-1,.76]] : [[1,1],[-1,1]]
    const outline=[[-1,-1],[1,-1],...top,[-1,-1]]
    patch(root,outline,[[.016,.001,russet],[.011,.015,arch?cream:stone],
      [0,.015,cream],[-.002,.007,walnut]],
    ([u,v],[r,z])=>at(x+u*(w+r),y+v*(.054+r),z),(_,row)=>row[2])
    patch(windows,top,[1,0],([u,v],t)=>at(x+w*u,y+.054*(t*(v+1)-1),.006),()=>glass)
    panel(root,at,cream,x,y+.012,w*2,.008,.01)
    if(arch) panel(root,at,stone,x,y-.054,.006,.068,.011)
    panel(root,at,cream,x,y-.068,2*w+.042,.009,.017)
  }
  for(let i=0;i<3;i++) {
    const y=.219+i*.163
    for(const x of [.021,.251,.481]) {
      if(i || x!==.251) window(face(0,front),x,y,.046,i===2)
    }
    for(const x of [-.488,-.244,0,.244,.488]) window(face(0,back,PI),x,y,.047,i===2)
    for(const s of sides) {
      const wall=face(s*.614,center,s*PI/2)
      for(const x of [-.148,.148]) window(wall,x,y,.048,i===2)
    }
  }
  for(const s of sides) for(const z of [back,front]) {
    slab(root,'#ee8151',s*.582,.151,z,.048,.463,.026)
    for(let j=0;j<5;j++) slab(root,stone,s*.582,.515+j*.021,z,.057,.011,.035)
  }
  for(const s of sides) {
    const wall=face(s*.614,center,s*PI/2)
    for(const x of [-.26,0,.26]) for(let j=0;j<3;j++) {
      panel(root,wall,j%2?'#f58b56':'#b64b37',x+.021*(j%2),.351+.023*j,.058,.018,.003)
    }
  }
  for(const [x,z] of [[-.502,front],[.139,front],[.356,back],[-.368,back]]) {
    const wall=face(x,z,z===front?0:PI)
    for(let i=0;i<3;i++) for(let j=0;j<3;j++) {
      panel(root,wall,j%2?'#b94c35':'#ef8451',.015*(j%2),.18+.163*i+.022*j,.057,.016,.003)
    }
  }

  // A rounded hip with a kick at the eaves. Follow the same fold with raised seams.
  const roof=[[.645,.656,.388,edge],[.652,.681,.4,edge],[.673,.681,.4,patina],
    [.682,.66,.382,edge],[.835,.552,.267,metal],[.861,.53,.244,patina],
    [.935,.383,.023,metal],[.943,.369,.012,patina],[.945,0,0,metal]]
  const corners=[[-.8,1],[.8,1],[.977,.976],[1,.86],[1,-.86],[.977,-.976],[.8,-1],
    [-.8,-1],[-.977,-.976],[-1,-.86],[-1,.86],[-.977,.976]]
  sewn(root,roof,corners.length,([y,w,d],a)=>{
    const [x,z]=corners[Math.round(a*corners.length/(2*PI))]
    return [x*w,y,center+z*d]
  },row=>row[3])
  for(const s of sides) {
    for(const k of [-.79,-.4,0,.4,.79]) {
      cord(root,'#61ac9e',.005,roof.slice(2,-1).map(([y,w,d])=>[k*w,y+.002,center+s*(d+.002)]),12)
    }
    cord(root,patina,.006,roof.slice(2,-1).map(([y,w])=>[s*(w+.002),y+.002,center]),12)
  }
  cord(root,patina,.011,[[-.372,.943,center],[.372,.943,center]],1)
  for(const x of [-.446,.421]) {
    const z=center-.068
    slab(root,brick,x,.791,z,.101,.185,.104)
    slab(root,stone,x,.947,z,.125,.028,.124)
    slab(root,russet,x,.972,z,.113,.028,.115)
    panel(root,(u,y,d)=>[x+u,1.001,z-y],walnut,0,-.028,.058,.056,0)
  }

  // Barrel hooded dormers nest into the steep section of the roof.
  function dormer(x,s) {
    const at=face(x,center+s*.385,s===1?0:PI)
    const curve=[[-1,0],[-1,.79],[-.87,1.29],[-.5,1.66],[0,1.79],
      [.5,1.66],[.87,1.29],[1,.79],[1,0]]
    patch(root,curve,[[.001,0,stone],[.072,0,cream],[.082,.019,patina],
      [.089,.014,metal],[.086,-.179,edge]],
    ([u,v],[r,z])=>at(u*r,.681+v*r,z),(_,row)=>row[2])
    patch(windows,curve.slice(1,-1),[0,1],([u,v],t)=>at(u*.049,.7+.055*v*t,.004),()=>glass)
    panel(root,at,cream,0,.734,.097,.009,.007)
  }
  for(const x of [.09,.404]) dormer(x,1)
  for(const x of [-.307,0,.307]) dormer(x,-1)

  // Projecting three-sided oriel carried on a flared base, with its own metal cap.
  const bx=-.29, bz=.2666
  const bay=[[0,.176,russet],[.131,.176,stone],[.146,.172,cream],[.159,.17,brick],
    [.289,.17,brick],[.299,.185,stone],[.312,.184,cream],[.32,.174,russet],
    [.46,.174,brick],[.463,.181,stone],[.475,.178,stone],[.478,.174,russet],
    [.61,.174,brick],[.621,.189,stone],[.636,.193,cream],[.654,.198,cream],
    [.666,.209,edge],[.684,.209,patina],[.695,.189,edge],[.718,.167,metal],
    [.858,.084,metal],[.889,.058,patina],[.937,.021,metal],[.953,0,edge]]
  const section=[[-.36,1],[.36,1],[.45,.96],[.96,.45],[1,.36],[1,-.36],
    [.96,-.45],[.45,-.96],[.36,-1],[-.36,-1],[-.45,-.96],[-.96,-.45],
    [-1,-.36],[-1,.36],[-.96,.45],[-.45,.96]]
  sewn(root,bay,section.length,([y,r],a)=>{
    const [x,z]=section[Math.round(a*8/PI)]
    return [bx+r*x,y,bz+r*z]
  },row=>row[2])
  for(const i of [-1,0,1]) {
    const a=i*PI/4
    for(let j=0;j<3;j++) {
      const r=j ? .174 : .17
      window(face(bx+r*sin(a),bz+r*cos(a),a),0,.219+j*.163,.045,j===2)
    }
  }
  oval(root,gold,bx,.95,bz,.028,.036,.028,8)
  const door=face(.251,front)
  slab(root,russet,.251,.092,.295,.177,.206,.05)
  panel(root,door,walnut,0,.124,.124,.154,.042)
  for(const s of sides) {
    panel(root,door,'#ac5232',s*.029,.138,.048,.083,.044)
    panel(windows,door,glass,s*.029,.232,.048,.034,.044)
    oval(root,gold,.251+s*.014,.191,.327,.007,.01,.005,6)
    cord(root,edge,.007,[door(s*.083,.23,.021),door(s*.083,.271,.055),
      door(s*.083,.287,.093)],3)
  }
  slab(root,stone,.251,.08,.345,.214,.045,.129)
  slab(root,metal,.251,.311,.275,.223,.028,.198).rotation.x=.232
  slab(root,patina,.251,.283,.367,.228,.026,.023)
  return root
}

function tehran() {
  const root=joint(null,'Tehran'), windows=joint(root,'Windows')
  const ochre='#e7994e', sand='#ffd18b', umber='#a95030', tile='#147c8c', indigo='#214c69'
  const mint='#7ce3cc', brick='#ce7036'
  const arch=[[-1,0],[-1,.61],[-.943,.715],[-.8,.79],[-.59,.858],[-.31,.918],[0,1],
    [.31,.918],[.59,.858],[.8,.79],[.943,.715],[1,.61],[1,0]]

  // Rows of inset glazed lozenges between projecting courses of honey brick.
  function frieze(at,y,n,span) {
    panel(root,at,umber,0,y-.041,span,.082,.002)
    for(const s of sides) panel(root,at,s>0?sand:brick,0,y+s*.035-.006,span,.012,.008)
    for(let i=0;i<n;i++) {
      const x=span*((i+.5)/n-.5)
      patch(root,[-1,1],[-1,1],(u,v)=>at(x+.015*(u-v),y+.015*(u+v),.008),
        (u,v)=>i%2 ? blend(sand,cream,(u+v+2)/4) : blend(tile,indigo,(u+v+2)/4))
    }
  }

  // Shallow flat roofs have a rolled parapet and a recessed sunlit centre.
  function room(x,z,w,d,h,c) {
    slab(root,c,x,0,z,w,h-.065,d,.023)
    slab(root,sand,x,h-.096,z,w+.036,.035,d+.036,.012)
    const rim=[[h-.069,0,umber],[h-.016,0,ochre],[h,.009,sand],[h,.046,cream],
      [h-.01,.056,sand],[h-.051,.056,umber],[h-.054,.07,'#e7a564']]
    const corner=[[-1,1,1,0],[1,1,-1,0],[1,1,0,-1],[1,-1,0,1],[1,-1,-1,0],
      [-1,-1,1,0],[-1,-1,0,1],[-1,1,0,-1]]
    sewn(root,rim,8,([y,inset],a)=>{
      const [u,v,i,j]=corner[Math.round(a*4/PI)]
      return [x+u*(w/2-inset)+.018*i,y,z+v*(d/2-inset)+.018*j]
    },row=>row[2])
    slab(root,'#ffbf78',x,h-.072,z,w-.117,.018,d-.117,.008)
  }
  room(0,-.545,1.54,.482,.82,ochre)
  const porch=face(0,-.304)
  for(const s of sides) {
    const x=.592*s, end=s<0?.306:.43
    const h=s<0?.693:.628
    room(x,(end-.304)/2,.356,end+.304,h,s<0?'#ecaa61':ochre)
    frieze(face(x,end),h-.143,4,.305)
    frieze(face(s*.77,(end-.322)/2,s*PI/2),h-.143,s<0?7:8,end+.291)
  }
  slab(root,'#db9151',0,0,.214,1.493,.112,1.079,.018)
  for(const s of sides) {
    const z=s<0?.306:.43
    slab(root,ochre,.729*s,.006,(z+.738)/2,.081,.285,.738-z,.012)
    slab(root,sand,.729*s,.281,(z+.738)/2,.099,.037,.76-z)
  }
  slab(root,brick,0,0,.722,1.54,.22,.093,.013)
  slab(root,sand,0,.21,.722,1.56,.034,.107)
  frieze(face(-.207,.769),.161,12,1.049)

  // Timber lattice lights set into the shaded inner court.
  function light(at,x,y,w,h,trim) {
    patch(root,arch,[[-.006,.009,walnut],[.002,.018,trim],[.021,.017,sand],[.032,.002,umber]],
    ([u,v],[r,d])=>at(x+u*(w+r),y+v*(h+r),d),(_,row)=>row[2])
    patch(windows,arch.slice(1,-1),[0,1],([u,v],t)=>at(x+u*w,y+v*h*t,.007),()=>glass)
    panel(root,at,walnut,x,y+.57*h,2*w,.017,.014)
    panel(root,at,walnut,x,y,.013,h*.578,.014)
    panel(root,at,trim,x,y-.014,2*w+.044,.019,.017)
  }
  for(const s of sides) {
    const z=s<0?.306:.43
    light(face(s*.592,z),0,.18,.099,s<0?.296:.231,walnut)
    const inside=face(s*.414,.016,-s*PI/2)
    for(const x of [-.145,.145]) light(inside,x,.177,.082,.246,walnut)
    const outside=face(s*.77,.026,s*PI/2)
    for(const x of [-.152,.152]) light(outside,x,.232,.068,.179,tile)
    light(face(s*.77,-.536,s*PI/2),0,.251,.096,.295,walnut)
    frieze(face(s*.77,-.536,s*PI/2),.677,5,.413)
  }
  const rear=face(0,-.786,PI)
  frieze(rear,.677,18,1.49)
  for(const x of [-.577,-.253,0,.253,.577]) {
    light(rear,x,.221,.084,.32,walnut)
    panel(root,rear,sand,x,.171,.216,.029,.007)
  }
  for(const s of sides) {
    const side=face(s*.77,-.536,s*PI/2)
    for(const x of [-.18,.18]) for(let j=0;j<5;j++) {
      panel(root,side,j%2?brick:'#f6b563',x+.018*(j%2),.245+.039*j,.065,.029,.004)
    }
    for(const x of [.41,.705]) for(let j=0;j<10;j++) {
      panel(root,rear,j%2?brick:'#f9bb68',s*(x+.022*(j%2)),.201+.041*j,.063,.034,.004)
    }
  }

  // The porch is open all the way through the front wall. Bridge each side of
  // the pointed arch to the outer rectangle, then turn back into the recess.
  room(0,-.503,.692,.415,1,brick)
  const entry=face(0,-.113)
  const outer=[[-1,0],[-1,.62],[-1,.85],[-1,1],[-.59,1],[-.31,1],[0,1],
    [.31,1],[.59,1],[1,1],[1,.85],[1,.62],[1,0]]
  const surround=[[0,-.186,walnut],[0,-.008,umber],[.015,0,sand],[.024,.006,indigo],
    [.047,.006,tile],[.052,.003,cream],[.061,0,brick],[.083,0,ochre],[.083,-.186,brick]]
  patch(root,arch.map((p,i)=>i),surround,(i,[r,d])=>{
    const [u,v]=arch[i], [x,y]=outer[i]
    return r===.083 ? entry(.346*x,.21+.696*y,d) : entry(u*(.263+r),.21+v*(.596+r),d)
  },(_,row)=>row[2])
  slab(root,sand,0,.902,-.207,.728,.036,.228)
  slab(root,ochre,0,.934,-.207,.691,.065,.207)
  frieze(face(0,-.104),.962,8,.664)
  panel(root,porch,'#813d2d',0,.197,.55,.626,.014)
  for(const x of [-.157,0,.157]) light(face(0,-.279),x,.264,.055,.322,sand)
  slab(root,sand,0,.112,-.184,.71,.105,.318)
  slab(root,ochre,0,.11,.004,.61,.052,.083)
  for(const s of sides) {
    for(const r of [.034,.018]) {
      patch(root,[-1,1],[-1,1],(u,v)=>entry(s*.24+(u-v)*r,.821+(u+v)*r,.006-r*.1),
        (u,v)=>r>.03 ? blend(indigo,tile,(u+v+2)/4) : cream)
    }
    slab(root,'#c3743d',s*.306,.211,-.223,.081,.381,.203)
    for(const y of [.229,.526]) slab(root,sand,s*.304,y,-.118,.111,.04,.084)
  }

  // A low octagonal howz, a dark lip of tile and painted ripples.
  const pool=[[.111,.278,brick],[.134,.283,ochre],[.147,.272,cream],[.15,.247,cream],
    [.146,.24,tile],[.129,.235,indigo],[.13,.221,'#129eae'],[.132,.175,'#23cdce'],
    [.134,0,'#64e8da']]
  const bevel=[[-.59,1],[.59,1],[1,.59],[1,-.59],[.59,-1],[-.59,-1],[-1,-.59],[-1,.59]]
  sewn(root,pool,8,([y,r],a)=>{
    const [x,z]=bevel[Math.round(4*a/PI)]
    return [r*x,y,.348+r*z]
  },row=>row[2])
  for(const [x,z,w] of [[-.071,.25,.097],[.082,.427,.058],[.038,.469,.092]]) {
    cord(root,mint,.006,[[x-w/2,.134,z],[x,.136,z+.014],[x+w/2,.134,z]],4)
  }

  // A street door at one side keeps the view into the garden open.
  slab(root,ochre,.523,.004,.719,.389,.457,.122,.018)
  slab(root,sand,.523,.448,.719,.417,.043,.146)
  const gate=face(.523,.78)
  patch(root,arch.slice(1,-1),[0,1],([u,v],t)=>gate(u*.131,.078+v*.33*t,.009),
    (col,t)=>t?walnut:'#91452b')
  patch(root,arch,[[0,.011,walnut],[.012,.024,sand],[.034,.022,cream],[.042,.001,brick]],
    ([u,v],[r,z])=>gate(u*(.131+r),.078+v*(.33+r),z),(_,row)=>row[2])
  for(const s of sides) {
    panel(root,gate,'#ac5734',s*.059,.102,.101,.169,.013)
    oval(root,gold,.523+s*.032,.204,.796,.014,.016,.009,6)
  }
  turn(root,-.525,.483,[[.112,.115,umber],[.194,.132,brick],[.205,.137,sand],[.223,.121,walnut]],12)
  turn(root,-.525,.483,[[.194,.042,walnut],[.242,.078,'#234f41'],[.324,.123,'#306746'],
    [.475,.114,'#558544'],[.63,.071,'#779c42'],[.723,.031,'#94b447'],[.745,0,'#b9c454']],12)
  for(const s of sides) {
    const x=s*.333
    turn(root,x,.492,[[.111,.052,umber],[.182,.069,brick],[.19,.073,sand],[.204,.068,umber]],8)
    for(let i=-1;i<2;i++) {
      oval(root,i?'#769539':'#40683b',x+i*.042,.222,.492,.038,.073,.054,8).rotation.z=-.71*i
      oval(root,i?'#ff834d':'#fd5050',x+i*.046,.271-.031*i*i,.517,.031,.033,.036,6)
    }
  }
  return root
}

if (import.meta.main) {
  await exportModel('moscow',moscow)
  await exportModel('tehran',tehran)
}
