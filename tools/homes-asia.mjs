import { blend, cord, exportModel, joint, oval, sewn } from './models.mjs'
import { patch, slab, turn } from './places.mjs'

const { sin, cos, PI } = Math
const sides = [-1,1]
const ivory='#fff1cb', gold='#f9b144', ink='#392e39', glass='#537681'

// Work in the plane of each facade with positive relief facing out of the wall.
function facade(x,y,z,a=0) {
  return (u,v,d=0)=>[x+u*cos(a)+d*sin(a),y+v,z+d*cos(a)-u*sin(a)]
}

function panel(root,at,color,x,y,w,h,d) {
  patch(root,sides,sides,(u,v)=>at(x+u*w/2,y+v*h/2,d),(_,v)=>blend(color,ink,v<0?.18:0))
}

function pot(root,x,y,z,k) {
  const rows=[[0,.052,'#843b30'],[.06,.068,'#fa8560'],[.064,.078,'#a53729'],
    [.082,.078,'#ffaf70'],[.084,.061,'#bf523c'],[.077,0,'#553134']]
  turn(root,x,z,rows.map(([v,r,c])=>[y+v*k,r*k,c]),10)
}

function crown(root,x,y,z,r,h,tint,shade='#195849') {
  sewn(root,[-1,-.67,-.23,.34,.78,1],8,(v,a)=>{
    const width=r*Math.sqrt(1-v*v)*(1+.1*sin(3*a+2*v))
    return [x+width*sin(a),y+h*v,z+width*cos(a)]
  },(v,a)=>blend(shade,tint,.58+.52*v+.1*sin(a)))
}

function dhaka() {
  const root=joint(null,'Dhaka'), panes=joint(root,'Windows')
  const rose='#ff9975', clay='#d4604e', lime='#ffdda1', jade='#227e75', teal='#184953'
  slab(root,rose,0,0,-.12,1.08,.696,.92,.031)
  slab(root,clay,0,0,-.12,1.096,.133,.935,.024)
  slab(root,lime,0,.382,-.12,1.115,.034,.95)
  slab(root,ivory,0,.684,-.12,1.15,.039,.987)
  slab(root,'#e8986a',0,.719,-.12,1.084,.012,.922)

  // Deep green reveals inside limewashed arches. The fanlight is part of the pane.
  const arch=[[1,0],[1,.62],[.94,.77],[.72,.89],[.38,.97],[0,1],
    [-.38,.97],[-.72,.89],[-.94,.77],[-1,.62],[-1,0],[1,0]]
  function window(at,w,h,door=false) {
    patch(root,arch,[[1,.001,clay],[.93,.018,ivory],[.8,.022,lime],[.73,.011,teal]],
      ([u,v],[r,d])=>at(w*u*r/2,h*(.5+(v-.5)*r),d),(_,row)=>row[2])
    patch(panes,sides,arch.slice(0,5),(s,[u,v])=>at(w*s*u*.38,h*(.5+(v-.5)*.78),.01),()=>glass)
    if (door) {
      panel(root,at,jade,0,h*.33,w*.756,h*.66,.014)
      for(const s of sides) {
        panel(root,at,teal,s*w*.184,h*.355,w*.25,h*.473,.015)
        panel(root,at,jade,s*w*.184,h*.355,w*.192,h*.41,.016)
        oval(root,gold,...at(s*.024,.138,.022),.011,.011,.008,6)
      }
    }
    for(const [y,b,r,c] of [[.59,.41,.009,teal],[.09,.51,.013,ivory]]) {
      cord(root,c,r,[at(-w*b,h*y,.02),at(w*b,h*y,.02)],1)
    }
    cord(root,teal,.007,[at(0,h*.11,.017),at(0,h*.88,.017)],1)
  }
  for(const y of [.142,.446]) {
    for(const x of [-.343,0,.343]) window(facade(x,y,-.58,PI),.206,.208)
    for(const s of sides) for(const z of [-.361,.054]) {
      const stair=s>0 && z>0
      window(facade((stair?.547:.54)*s,y,z,s*PI/2),.212,.204)
    }
    for(const x of [-.34,.045]) window(facade(x,y-.028,.34),.226,.252)
  }

  // A pierced diamond jali: clip two families of diagonal ribs to the opening.
  function jali(at,w,h,n) {
    const pitch=w/n
    for(const s of sides) for(let i=0;i<n+Math.ceil(h/pitch);i++) {
      const x=i*pitch
      const lo=Math.max(0,x-w), hi=Math.min(x,h)
      if (hi<=lo) continue
      patch(root,[-.008,0,.008],[lo,hi],(v,y)=>at(s*(x-y-w/2)+v,y,v===0?.007:0),
        (v,y)=>blend(v===0?ivory:lime,clay,.26*(1-y/h)))
    }
  }

  // Offset stair bay with a tall two-storey street entrance and a projecting chajja.
  const bay=.399
  slab(root,clay,bay,0,.206,.296,.846,.582,.024)
  slab(root,lime,bay,.391,.209,.326,.037,.606)
  slab(root,ivory,bay,.795,.209,.331,.047,.609)
  slab(root,jade,bay,.83,.218,.3965,.057,.671,.018,.042)
  slab(root,'#72b3a4',bay,.876,.218,.307,.023,.585,.01)
  window(facade(bay,.085,.497),.246,.286,true)
  slab(root,'#cf805d',bay,0,.534,.266,.121,.134,.014)
  slab(root,lime,bay,.116,.515,.239,.029,.106)
  panel(root,facade(bay,.42,.497),teal,0,.186,.223,.317,.003)
  jali(facade(bay,.449,.513),.203,.31,4)
  for(const s of sides) slab(root,ivory,bay+.111*s,.44,.51,.025,.333,.037)
  for(const y of [.432,.759]) slab(root,lime,bay,y,.513,.257,.023,.048)
  window(facade(.547,.516,.342,PI/2),.163,.208)

  // Shaded gallery with two cusped spans above an openwork balustrade.
  slab(root,clay,-.156,.363,.438,.829,.047,.31)
  slab(root,ivory,-.156,.39,.44,.848,.032,.312)
  slab(root,teal,-.156,.677,.449,.8485,.036,.329)
  slab(root,'#5fb6a0',-.156,.702,.449,.847,.028,.328,.01,.018)
  for(const x of [-.54,-.156,.228]) {
    turn(root,x,.541,[[.36,.044,clay],[.423,.032,ivory],[.503,.031,lime],[.524,.023,ivory],
      [.615,.021,lime],[.649,.039,ivory],[.68,.039,ivory]],8,.57)
    if(x<-.2 || x>.2) {
      slab(root,lime,x,0,.486,.046,.373,.05)
      cord(root,rose,.031,[[x,.34,.33],[x,.366,.538]],1)
    }
  }
  for(const x of [-.348,.036]) {
    const scallop=[[0,1],[.2,.959],[.36,.78],[.49,.79],[.66,.695],[.724,.52],
      [.84,.499],[.94,.398],[1,.05]]
    const span=[...scallop.slice(1).reverse().map(([u,v])=>[-u,v]),...scallop]
    patch(root,span,[[0,.553,clay],[0,.569,lime],[.18,.573,ivory],[1,.569,rose]],
      ([u,v],[t,z])=>[x+.184*u,.574+.109*(v+(1-v)*t),z],(_,row)=>row[2])
    jali(facade(x,.417,.553),.35,.09,6)
  }
  slab(root,ivory,-.156,.503,.557,.806,.022,.049)
  slab(root,jade,-.156,.519,.558,.809,.013,.051)
  const silk='#e84061'
  patch(root,[-1,-.7,-.39,0,.43,.74,1],[[.421,.593,gold],[.434,.595,silk],[.442,.595,gold],
    [.453,.594,silk],[.527,.59,silk],[.54,.58,silk],[.54,.544,silk],[.528,.521,silk],[.47,.52,silk]],
    (t,[y,z])=>[-.285+t*.073,y+.004*t,z+.006*sin(8*t)],(t,[,,c])=>blend(c,ink,.14*(1+cos(8*t))))
  for(const s of sides) {
    const x=-.156+s*.384
    jali(facade(x,.418,.441,s*PI/2),.171,.092,3)
    slab(root,ivory,x,.504,.45,.042,.024,.22)
  }

  // A roof terrace of clay pots, a small fruit tree and flowering shrubs.
  for(const s of sides) {
    slab(root,rose,s*.526,.717,-.119,.042,.067,.928)
    slab(root,lime,s*.526,.773,-.119,.054,.018,.949)
    slab(root,rose,0,.717,-.119+s*.45,1.08,.067,.042)
    slab(root,ivory,0,.774,-.119+s*.45,1.102,.018,.056)
  }
  for(const [x,z,k] of [[-.345,-.326,1.52],[-.36,.105,1.04],[-.087,.19,.82],[.298,-.378,1.15],[.066,-.399,.83]]) {
    oval(root,'#bf7055',x,.731,z,k*.095,.004,k*.086,8)
    pot(root,x,.732,z,k)
    const y=.732+k*.075
    if (k>1.4) {
      cord(root,'#79503b',.017,[[x,y,z],[x+.031,y+.094,z],[x-.023,y+.134,z]],3)
      crown(root,x-.037,.949,z,.121,.091,'#98c63f')
      crown(root,x+.083,.952,z+.028,.097,.077,'#b4d543')
      crown(root,x,.992,z-.06,.098,.088,'#d2dd59')
      for(const [u,v,d] of [[-.108,.975,.092],[.046,.935,.115],[.105,.981,-.069]]) {
        oval(root,gold,x+u,v,z+d,.026,.029,.026,6)
      }
    } else {
      for(const s of sides) crown(root,x+s*.036*k,y+.025*k,z,.055*k,(s<0?.068:.095)*k,s<0?'#93c345':'#bed848')
      for(const s of sides) crown(root,x+s*.034,y+(.071+s*.018)*k,z+.035,.035,.031,s<0?'#ff748c':'#ffbc52','#d62f40')
    }
  }
  // Compress the storeys a little to keep the terrace legible at globe scale.
  root.traverse(mesh=>{
    if(!mesh.isMesh) return
    mesh.position.y*=.885
    mesh.scale.y=.885
  })
  return root
}

function shanghai() {
  const root=joint(null,'Shanghai'), panes=joint(root,'Windows')
  const brick='#c65942', coral='#ed8361', ash='#a78f84', stone='#ffebcd'
  const slate='#364359', tile='#63758a', lacquer='#822932', red='#f63e31'
  const ridge=-.22
  slab(root,brick,0,0,ridge,1.122,.723,.844,.021)
  slab(root,ash,0,0,ridge,1.146,.139,.867,.017)
  slab(root,stone,0,.367,ridge,1.143,.028,.864)
  slab(root,coral,0,.639,ridge,1.144,.038,.87)
  slab(root,stone,0,.673,ridge,1.176,.038,.89)

  function window(at,w,h) {
    const arch=[[1,0],[1,.91],[.65,.971],[0,1],[-.65,.971],[-1,.91],[-1,0],[1,0]]
    patch(root,arch,[[1.1,.001,coral],[1,.015,stone],[.865,.018,stone],[.8,.012,ink],[.73,.014,ink]],
      ([u,v],[r,d])=>at(w*u*r/2,h*(.5+r*(v-.5)),d),(_,row)=>row[2])
    patch(panes,sides,arch.slice(0,3),
      (s,[u,v])=>at(w*.39*u*s,h*(.5+.78*(v-.5)),.01),()=>glass)
    panel(root,at,ink,0,.487*h,w*.068,.764*h,.015)
    panel(root,at,ink,0,.62*h,w*.82,.061*h,.016)
    patch(root,sides,[[-.008,.021],[.01,.021],[.01,0]],(s,[v,d])=>at(w*.555*s,v,d),()=>ash)
  }
  for(const s of sides) {
    for(const x of [-.352,0,.352]) {
      const z=ridge+s*.422
      window(facade(x,.431,z,s<0?PI:0),.225,.196)
      if (x||s<0) window(facade(x,.153,z,s<0?PI:0),.202,.186)
    }
    for(const z of [-.415,-.021]) for(const y of [.153,.431]) {
      window(facade(s*.561,y,z,s*PI/2),.197,.19)
    }
    // Gable eyes and the two brick string courses below them.
    const gable=facade(.561*s,.691,ridge,s*PI/2)
    patch(root,[-1,0,1],[0,1],(u,v)=>gable(u*.454,(.277-.245*Math.abs(u))*v),(_,v)=>v?coral:brick)
    const ring=Array.from({length:17},(_,i)=>i*PI/8)
    patch(root,ring,[[.063,0,ash],[.058,.017,stone],[.043,.019,stone],[.039,.012,ink],[.001,.012,ink]],
      (a,[r,d])=>gable(r*cos(a),.087+r*sin(a),d),(_,row)=>row[2])
    for(const t of [-1,0,1]) panel(root,gable,coral,0,.087+t*.018,.068,.008,.014)
    for(const t of sides) for(let i=0;i<7;i++) {
      panel(root,facade(.561*s,0,ridge,s*PI/2),i===3?stone:coral,t*.357,.161+i*.076,
        i%2?.079:.111,.06,.002)
    }
  }

  // Curved pan tiles overlap down both slopes; roll the last course under the eaves.
  const cols=Array.from({length:43},(_,i)=>i)
  const courses=[[0,0],[.18,0],[.22,-.008],[.42,0],[.46,-.008],[.67,0],
    [.71,-.008],[.96,0],[1,-.007],[1,-.032],[.95,-.043],[0,-.04]]
  for(const s of sides) {
    const roof=(x,t,d)=>[x,.957-.351*t+.099*t*t+d,ridge+s*.53*t]
    patch(root,cols,courses,(i,[t,d])=>roof(-s*(i-21)*.029,
      t,d+.016*cos(i*PI*2/3)*(d<-.03?.42:1)),
    (i,[t,d])=>d<-.03?ink:blend(slate,tile,.41+.36*cos(i*PI*2/3)+.11*sin(i*.95)+d*28+t*.135))
    for(const end of sides) {
      const verge=[0,.21,.42,.63,.84,1].map(t=>roof(end*.609,t,.001))
      cord(root,slate,.019,verge,6)
      cord(root,stone,.019,verge.map(([x,y,z])=>[x*.986,y-.032,z]),6)
      patch(root,[-1,-.5,0,.5,1],[-.05,.011],(u,d)=>roof(end*.609,.5-u*s*end*.5,d),()=>slate)
    }
  }
  cord(root,slate,.041,[[-.646,.953,ridge],[.646,.953,ridge]],1)
  cord(root,tile,.023,[[-.656,.977,ridge],[.656,.977,ridge]],1)
  slab(root,brick,.31,.766,-.441,.132,.202,.128)
  slab(root,stone,.31,.937,-.441,.148,.029,.144)
  slab(root,slate,.31,.966,-.441,.169,.023,.165)
  slab(root,ink,.31,.988,-.441,.103,.007,.089)

  // Washing hung from two short poles out over the back lane.
  for(const s of sides) cord(root,ink,.009,[[.314*s,.419,-.64],[.314*s,.433,-.743]],1)
  cord(root,ash,.006,[[-.314,.433,-.733],[0,.408,-.733],[.314,.433,-.733]],6)
  for(const [x,h,color] of [[-.194,.121,'#71bcb2'],[0,.093,ivory],[.179,.143,'#f8aa86']]) {
    patch(root,[-1,-.6,-.25,.2,.62,1],[0,.1,.19,.8,1],(u,t)=>{
      const v=x-.074*u
      return [v,.409+.248*v*v-h*(1-t),-.733-.012*cos(u*6)*(1-t)]
    },(u,t)=>blend(t===.1?ivory:color,ink,.1*(1+cos(u*6))))
  }

  // The family entrance looks into a little paved skywell behind the street gate.
  slab(root,'#c3aba0',0,.009,.427,1.096,.105,.484)
  slab(root,lacquer,0,.096,.202,.271,.26,.055)
  slab(root,slate,0,.376,.259,.569,.029,.157,.009)
  for(const z of [.297,.439,.581]) {
    patch(root,sides,sides,(s,t)=>[s*.144,.115,z-t*.066],()=>stone)
  }
  for(const s of sides) {
    panel(panes,facade(.062*s,.274,.23),glass,0,0,.096,.103,.002)
    slab(root,brick,.529*s,0,.43,.069,.343,.51)
    slab(root,stone,.529*s,.328,.431,.079,.029,.533)
    slab(root,slate,.529*s,.353,.431,.114,.032,.551,.012,.008)
    slab(root,brick,.375*s,0,.655,.376,.35,.081)
    slab(root,ash,.375*s,0,.655,.388,.143,.096)
    slab(root,stone,.375*s,.331,.655,.388,.028,.102)
    slab(root,slate,.375*s,.356,.655,.424,.04,.134,.014,.011)
    const x=.19*s
    cord(root,ink,.005,[[x,.389,.303],[x,.335,.303]],1)
    turn(root,x,.303,[[.207,0,gold],[.213,.018,gold],[.239,.015,lacquer],[.254,.043,red],
      [.282,.056,red],[.313,.047,'#ff7945'],[.33,.025,red],[.34,.026,gold],[.34,0,ink]],10)
  }
  pot(root,-.385,.113,.411,1.22)
  crown(root,-.385,.287,.418,.113,.099,'#8bba4a')
  crown(root,-.333,.343,.38,.073,.085,'#bae75c')
  for(const s of sides) crown(root,-.327+s*.067,.338,.467,.037,.034,'#ffb9a6','#e55466')

  // Shikumen: black double doors with paired brass rings and dressed stone jambs.
  slab(root,ink,0,.088,.66,.355,.306,.089)
  slab(root,ash,0,.011,.6865,.426,.11,.138)
  slab(root,stone,0,.115,.692,.37,.023,.096)
  for(const s of sides) {
    const x=s*.184
    slab(root,ash,x,0,.652,.086,.413,.131)
    slab(root,stone,x,.119,.702,.063,.273,.059)
    slab(root,stone,x,.09,.704,.079,.073,.072)
    slab(root,stone,x,.354,.7,.085,.058,.085)
    slab(root,slate,s*.075,.139,.703,.132,.223,.016)
    panel(root,facade(s*.075,.247,.713),ink,0,0,.107,.198,.001)
    panel(root,facade(s*.121,.262,.715),red,0,0,.02,.147,.001)
    oval(root,gold,s*.039,.281,.72,.014,.014,.007,6)
    const ring=Array.from({length:9},(_,i)=>[s*.039+.016*cos(i*PI/4),.261+.018*sin(i*PI/4),.724])
    cord(root,gold,.005,ring,8)
  }
  slab(root,ash,0,.384,.658,.487,.042,.147)
  slab(root,stone,0,.416,.658,.527,.025,.163)
  const pediment=facade(0,.432,.717)
  for(const t of sides) {
    patch(root,sides,[[0,.241],[.074,.18],[.126,.09],[.149,.006]],
      (s,[y,w])=>pediment(s*w*t,y,-.025+t*.022),()=>ash)
  }
  for(const s of sides) {
    const scroll=[[.145,.031],[.163,.047],[.156,.061],[.129,.061],[.116,.043],
      [.126,.017],[.165,.014],[.195,.038],[.207,.059],[.264,.066]]
    cord(root,stone,.015,scroll.map(([x,y])=>pediment(x*s,y,.001)),13)
    const rake=[[.259,.018],[.186,.083],[.095,.128],[-.004,.159]]
    cord(root,stone,.025,rake.map(([x,y])=>pediment(x*s,y,.001)),6)
    cord(root,ash,.03,rake.map(([x,y])=>pediment(x*s,y,-.045)),6)
  }
  oval(root,stone,...pediment(0,.066,.001),.064,.063,.024,10)
  oval(root,coral,...pediment(0,.066,.02),.041,.042,.017,8)
  return root
}

if(import.meta.main) {
  await exportModel('dhaka',dhaka)
  await exportModel('shanghai',shanghai)
}
