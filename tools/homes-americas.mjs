import * as T from 'three'
import { blend, cord, exportModel, joint, oval, part, sewn } from './models.mjs'
import { patch, slab, turn } from './places.mjs'

const { PI, sin, cos } = Math
const cream='#ffedc6', glass='#537681', brass='#ffc05e', clay='#c66442'
const sides=[-1,1]
const steps=n=>Array.from({length:n+1},(_,i)=>i)

// Roll the stucco around the corners, over the coping and down the inside
// of the parapet. The last courses paint the shadow on the roof terrace.
function courses(root,x,z,w,d,rows) {
  patch(root,steps(16),rows,(i,[y,inset])=>{
    const q=Math.floor(i/4)*PI/2, a=q+i%4*PI/6
    const r=Math.min(.034,w/6,d/6)
    const edge=(size,f)=>(size/2-r-inset)*Math.sign(f(q+PI/4))+r*f(a)
    return [x+edge(w,sin),y,z+edge(d,cos)]
  },(i,[,,color])=>blend(color,'#623342',.029*(1+sin(2.4*i))))
}

// Coordinates in the plane of a facade, with positive depth facing out.
function face(x,z,a=0) {
  return (u,y,v)=>[x+u*cos(a)+v*sin(a),y,z-u*sin(a)+v*cos(a)]
}

function leaf(root,x,y,z,w,h,d,color,tilt=0) {
  const bud=sewn(root,steps(5),7,(j,a)=>{
    const t=PI*j/5
    return [w*sin(t)*sin(a),-h*cos(t),d*sin(t)*cos(a)]
  },(j,a)=>blend('#284737',color,.28+.15*j+.08*sin(3*a)))
  bud.position.set(x,y,z)
  bud.rotation.z=tilt
}

function pot(root,x,y,z,r) {
  turn(root,x,z,[[0,.65,'#7e392e'],[1,.92,clay],[1.06,1,'#a34231'],
    [1.28,1,'#ff9b61'],[1.3,.81,clay],[1.19,.7,'#643331'],[1.19,0,'#552c30']]
    .map(([v,w,c])=>[y+v*r,w*r,c]),10)
}

function mexico() {
  const root=joint(null,'Mexico'), windows=joint(root,'Windows')
  const pink='#e54e72', rose='#942e53', mango='#ffac38', blue='#23559b', jade='#128578'
  function wing(x,z,w,d,y,c,foot) {
    courses(root,x,z,w,d,[
      [0,0,foot],[.132,0,foot],[.143,0,c],[y-.14,0,c],[y-.067,0,blend(c,rose,.24)],
      [y-.061,-.014,foot],[y-.052,-.019,clay],[y-.012,-.019,'#fe955f'],
      [y,-.007,'#ffbf7c'],[y,.035,'#ffaf64'],[y-.01,.044,clay],[y-.054,.044,foot],
      [y-.056,.065,'#a0483c'],[y-.055,.101,'#e98a58'],
    ])
    slab(root,'#ed905b',x,y-.077,z,w-.13,.021,d-.13)
  }
  wing(-.446,0,.504,1.104,.71,pink,rose)
  wing(.242,.375,.888,.304,.615,mango,'#c75838')
  wing(.245,-.41,.906,.279,.517,'#f78646',rose)
  wing(-.436,-.304,.395,.387,.999,mango,'#d45135')
  slab(root,pink,.654,0,-.022,.071,.283,.51,.017)
  slab(root,'#ff9168',.654,.277,-.022,.094,.032,.512)
  slab(root,'#b35440',.218,0,-.022,.854,.115,.53)
  for(let i=0;i<8;i++) for(let j=0;j<5;j++) {
    const tile=part(root,new T.PlaneGeometry(.094,.094),(i+j)%2 ? '#f29451' : '#d67244',
      -.145+i*.101,.117,.173-j*.098)
    tile.rotation.x=-PI/2
  }

  // Talavera enamel diamonds set in cream grout.
  function tiles(x,y,z,a,w,n) {
    const at=face(x,z,a)
    slab(root,cream,x,y-.029,z,w,.058,.02).rotation.y=a
    for(let i=0;i<n;i++) {
      const u=w*((i+.5)/n-.5)
      const tile=part(root,new T.PlaneGeometry(.035,.035),i%3===1 ? jade : blue,...at(u,y,.012))
      tile.rotation.set(0,a,PI/4,'YXZ')
    }
  }
  tiles(-.446,.62,.555,0,.452,7)
  tiles(-.702,.62,0,-PI/2,1.03,17)
  tiles(.255,.526,.53,0,.838,13)
  tiles(.239,.429,-.552,PI,.817,13)
  tiles(-.436,.91,-.502,PI,.356,5)

  const square=[[1,-1],[1,1],[-1,1],[-1,-1],[1,-1]]
  function casitaWindow(x,y,z,a,w,h) {
    const at=face(x,z,a)
    patch(root,square,[[.034,-.004,rose],[.027,.022,cream],[.008,.026,cream],
      [0,.017,blue],[0,.006,'#283956']],([u,v],[r,b])=>at(u*(w/2+r),y+v*(h/2+r),b),
    (_,[,,c])=>c)
    part(windows,new T.PlaneGeometry(w,h),glass,...at(0,y,.007)).rotation.y=a
    for(const u of [-.22,.22]) {
      cord(root,blue,.009,[at(w*u,y-h/2,.018),at(w*u,y+h/2,.018)],1)
    }
    cord(root,blue,.008,[at(-w/2,y+.12*h,.018),at(w/2,y+.12*h,.018)],1)
    slab(root,blue,...at(0,y-h/2-.04,.024),w+.087,.04,.073).rotation.y=a
  }
  casitaWindow(-.446,.373,.552,0,.251,.229)
  casitaWindow(.488,.326,.527,0,.169,.152)
  for(const z of [-.302,.176]) casitaWindow(-.698,.368,z,-PI/2,.226,.199)
  casitaWindow(-.446,.378,-.552,PI,.212,.19)
  casitaWindow(-.436,.801,-.4975,PI,.172,.079)
  casitaWindow(-.436,.785,-.1105,0,.18,.09)
  for(const x of [.017,.464]) casitaWindow(x,.282,-.5495,PI,.196,.151)
  casitaWindow(.698,.293,-.41,PI/2,.133,.163)
  casitaWindow(.686,.332,.375,PI/2,.151,.156)
  casitaWindow(-.194,.37,-.035,PI/2,.268,.212)

  // Recessed double gate, flared blue reveal and two worn stone steps.
  const door=.092
  patch(root,[[1,0],[1,1],[-1,1],[-1,0]],[
    [.193,.487,.522,rose],[.186,.48,.584,blue],[.167,.46,.597,'#3979bc'],
    [.127,.434,.597,blue],[.119,.425,.583,'#153a74'],[.112,.42,.531,'#162f4b'],
  ],([u,v],[r,h,z])=>[door+u*r,.118+v*(h-.118),z],(_,[,,,c])=>c)
  for(const s of sides) {
    const x=door+s*.055
    slab(root,jade,x,.139,.536,.109,.281,.015)
    for(const y of [.175,.302]) slab(root,'#0b5f65',x,y,.545,.074,.093,.012)
    oval(root,brass,door+s*.023,.271,.556,.012,.015,.01,6)
  }
  slab(root,'#c48467',door,0,.553,.407,.124,.119,.019)
  slab(root,'#ffce87',door,.122,.563,.314,.035,.091)
  slab(root,blue,.005,.115,-.268,.20,.26,.029)
  slab(root,cream,.005,.38,-.268,.233,.028,.045)
  part(windows,new T.PlaneGeometry(.137,.115),glass,.005,.285,-.25)
  cord(root,blue,.009,[[.005,.224,-.244],[.005,.35,-.244]],1)

  // An orange tree inside the sunken court, and a rooftop nopal in clay.
  const tree=.359
  cord(root,'#814035',.029,[[tree,.111,0],[tree-.026,.292,0],[tree+.04,.49,.018]],4)
  for(const [x,y,z,r] of [[.22,.473,.013,.159],[.429,.449,-.056,.173],[.394,.548,.08,.141],
    [.294,.589,-.052,.136],[.505,.505,.044,.106]]) {
    leaf(root,x,y,z,r,r*.94,r,y>.51?'#a7c638':'#69a33c')
  }
  for(const [x,y,z] of [[.536,.545,-.119],[.472,.566,.176],[.2,.59,.126],[.394,.68,.021],[.574,.48,.085]]) {
    oval(root,'#ff9e1d',x,y,z,.035,.035,.035,6)
  }
  pot(root,-.557,.654,.142,.079)
  leaf(root,-.557,.819,.142,.059,.099,.04,'#5ea553')
  for(const s of sides) {
    leaf(root,-.557+s*.062,.853+s*.02,.143,.041,.076,.034,'#91bf49',-.48*s)
    oval(root,pink,-.557+s*.09,.92+s*.02,.143,.022,.025,.019,6)
  }
  // Bougainvillea spilling from a trough over the return wall.
  slab(root,clay,.498,.559,.362,.233,.072,.127,.024,-.009)
  for(const [x,y,z,r] of [[.417,.662,.357,.093],[.545,.661,.371,.089],
    [.617,.626,.401,.071],[.678,.59,.44,.061],[.691,.524,.46,.044]]) {
    leaf(root,x,y,z,r,r*.91,r,'#528839')
    for(const s of sides) {
      oval(root,s>0?'#ff6d82':'#d92460',x+.33*r*s,y+.48*r,z+r*.52*s,.65*r,.59*r,.63*r,7)
    }
  }
  return root
}

function buenosaires() {
  const root=joint(null,'BuenosAires'), windows=joint(root,'Windows')
  const plaster='#f9c98c', sandstone='#ce895e', green='#15625e', iron='#373449', wine='#893b36'
  // Present the street and the long patio together on approach.
  root.rotation.y=-.49
  const front=.729
  // Raised street salon, with projecting limestone courses and a high attic.
  courses(root,0,.504,.932,.45,[
    [0,0,sandstone],[.165,0,sandstone],[.174,-.012,cream],[.193,0,cream],
    [.2,0,plaster],[.611,0,plaster],[.646,0,sandstone],[.656,-.026,cream],
    [.679,-.02,cream],[.684,0,sandstone],[.734,0,plaster],[.742,-.035,sandstone],
    [.763,-.044,cream],[.789,-.039,cream],[.794,.007,plaster],[.855,.007,plaster],
    [.862,-.006,sandstone],[.89,-.011,cream],[.896,.041,cream],[.878,.048,plaster],
    [.761,.048,sandstone],[.762,.087,'#d7815d'],
  ])
  slab(root,'#d98764',0,.731,.503,.824,.03,.34)
  for(const s of sides) {
    slab(root,cream,s*.431,.183,front,.069,.46,.044)
    slab(root,cream,s*.431,.586,front,.091,.065,.072)
    // Small iron rose windows light the high front room from both ends.
    const angle=s*PI/2, at=face(s*.466,.504,angle)
    patch(root,steps(20),[[.136,-.004,sandstone],[.122,.019,cream],[.108,.025,cream],
      [.096,.018,green],[.09,.009,iron]],(i,[r,d])=>at(r*cos(i*PI/10),.443+r*sin(i*PI/10),d),
    (_,[,,c])=>c)
    part(windows,new T.CircleGeometry(.093,20),glass,...at(0,.443,.011)).rotation.y=angle
    for(let i=0;i<3;i++) {
      const u=.094*cos(i*PI/3), v=.094*sin(i*PI/3)
      cord(root,iron,.007,[at(-u,.443-v,.018),at(u,.443+v,.018)],1)
    }
    oval(root,brass,...at(0,.443,.02),.019,.021,.021,6)
  }
  for(let i=-6;i<=6;i++) slab(root,cream,i*.07,.7,front,.036,.05,.044)
  // Scroll crest rising out of the front parapet.
  const crest=[[-.292,.874],[-.207,.894],[-.143,.913],[-.095,.956],[-.046,.987],
    [0,1],[.046,.987],[.095,.956],[.143,.913],[.207,.894],[.292,.874]]
  patch(root,crest.reverse(),[[.858,.668,sandstone],[0,.668,plaster],[0,.747,cream],
    [-.018,.754,cream],[-.029,.737,sandstone],[.858,.739,plaster]],
  ([x,h],[v,z])=>[x,v>0?v:h+v,z],(_,[,,c])=>c)
  oval(root,sandstone,0,.904,.746,.048,.049,.018,10)
  oval(root,cream,0,.904,.76,.029,.03,.016,8)

  function opening(x,z,a,y,h,w,door=false) {
    const at=face(x,z,a), arch=[[1,0],[1,1],...steps(8).slice(1).map(i=>[cos(i*PI/8),1+sin(i*PI/8)]),[-1,0],[1,0]]
    const archPoint=([u,v],[r,d])=>at(u*(w+r),y+(v ? h+(v-1)*(w+r) : -r),d)
    patch(root,arch,[[.031,-.003,sandstone],[.022,.029,cream],[.008,.03,cream],
      [.001,.024,green],[-.002,.009,iron]],archPoint,(_,[,,c])=>c)
    const pane=door ? arch.slice(1,-2) : arch.slice(0,-1)
    const outline=pane.map(([u,v])=>new T.Vector2(u*w,v?h+(v-1)*w:0))
    part(windows,new T.ShapeGeometry(new T.Shape(outline)),glass,...at(0,y,.01)).rotation.y=a
    cord(root,iron,.009,[at(-w,y+h,.019),at(w,y+h,.019)],1)
    if(door) {
      for(const s of sides) {
        cord(root,iron,.006,[at(0,y+h,.021),at(s*w*.7,y+h+w*.7,.021)],1)
        const u=s*w*.5
        slab(root,wine,...at(u,y,.017),w-.004,h,.021).rotation.y=a
        for(const f of [.09,.49]) {
          slab(root,'#b76443',...at(u,y+h*f,.03),w*.71,h*.341,.014).rotation.y=a
        }
        oval(root,brass,...at(s*.018,y+h*.457,.044),.013,.016,.013,6)
      }
      return
    }
    cord(root,iron,.007,[at(0,y,.018),at(0,y+h,.018)],1)
    slab(root,cream,...at(0,y-.025,.025),w*2+.096,.034,.087).rotation.y=a
    for(const s of sides) {
      const u=s*(w+.026)
      slab(root,green,...at(u,y+.012,.041),.047,h-.01,.021).rotation.y=a-s*.37
      patch(root,sides,steps(14),(t,j)=>at(u+t*.018,y+.02+j*(h-.036)/14,.054+t*s*.007+j%2*.005),
        (_,j)=>j%2?'#61a88f':'#124749')
    }
    if(a===PI/2) {
      for(const s of sides) slab(root,green,...at(s*w/2,y,.019),w-.005,.067,.015).rotation.y=a
      oval(root,brass,...at(.016,y+.119,.028),.009,.013,.009,6)
      return
    }
    for(const v of [0,.114]) cord(root,iron,.009,[at(-w-.022,y+v,.064),at(w+.022,y+v,.064)],1)
    for(let i=-2;i<=2;i++) {
      const u=i*(w+.017)/2
      cord(root,iron,.006,[at(u,y,.064),at(u,y+.052,.08),at(u,y+.114,.064)],3)
    }
  }
  opening(-.296,front,0,.139,.364,.091,true)
  for(const x of [-.008,.264]) opening(x,front,0,.216,.29,.076)
  slab(root,'#dbab86',-.296,0,.75,.253,.15,.138)

  // Three French doors, one to each room, share a single checkerboard patio.
  slab(root,plaster,-.242,0,-.221,.441,.561,1.03,.024)
  slab(root,sandstone,.249,0,-.216,.55,.124,1.02)
  for(const z of [.102,-.228,-.563]) opening(-.0215,z,PI/2,.156,.264,.076)
  opening(-.212,-.736,PI,.18,.24,.08)
  for(let i=0;i<4;i++) for(let j=0;j<8;j++) {
    const x=.052+i*.121,z=.205-.121*j
    patch(root,[-1,1],[1,-1],(u,v)=>[x+.059*u,.127,z+.059*v],
      ()=>(i+j)%2 ? cream : '#b55340')
  }
  // Roll the canvas back over two bays, leaving only the iron gallery frame.
  slab(root,'#487371',-.244,.504,-.231,.51,.105,1.049).rotation.z=-.126
  patch(root,steps(24),[.295,-.757],(i,z)=>[-.5+i*.0215,.643-i*.0027+.009*(i%2),z],
    i=>i%2?'#83aca0':'#457272')
  for(const z of [.25,-.066,-.39,-.698]) {
    turn(root,.151,z,[[.12,.029,iron],[.179,.029,green],[.208,.014,green],
      [.429,.012,green],[.456,.024,iron],[.473,.024,green]],8)
    cord(root,green,.011,[[0,.53,z],[.151,.467,z]],1)
  }
  slab(root,green,.151,.458,-.218,.024,.025,.983)
  for(let j=0;j<5;j++) {
    patch(root,steps(8),[j,j+1],(i,t)=>[-.015+.024*i,.559-.092*(i/8)**2,.281-.071*t],
      i=>blend(j%2 ? cream : clay,'#ffba75',i/22))
  }
  slab(root,sandstone,.502,0,-.218,.048,.111,1.017)
  slab(root,plaster,.502,.106,-.218,.048,.083,1.017)
  slab(root,cream,.502,.185,-.218,.059,.024,1.017)
  // A potted jacaranda at the far end, with sprays of lilac above the coping.
  pot(root,.362,.127,-.566,.102)
  cord(root,'#774536',.028,[[.362,.234,-.566],[.331,.397,-.556],[.383,.586,-.553]],5)
  cord(root,'#8f5238',.017,[[.345,.442,-.556],[.423,.49,-.46],[.436,.535,-.422]],4)
  for(const [x,y,z,r] of [[.32,.566,-.62,.127],[.433,.544,-.485,.139],
    [.312,.605,-.427,.107],[.402,.655,-.572,.125]]) {
    oval(root,'#52894a',x,y,z,r,r*.73,r,10)
    for(const s of sides) {
      oval(root,s>0?'#b186ed':'#8c66ca',x+s*r*.38,y+r*.41,z-s*r*.38,
        r*.83,r*.59,r*.77,10).rotation.z=-s*.28
    }
    oval(root,'#d2a6f6',x+r*.13,y+r*.867,z+r*.15,r*.52,r*.35,r*.48,9)
  }
  // Red geraniums tucked into the street-side ironwork.
  slab(root,clay,.264,.24,.81,.167,.054,.059,.008,-.01)
  for(let i=-1;i<=1;i++) {
    const x=.264+i*.059
    leaf(root,x,.306,.812,.047,.039,.034,'#83aa3c')
    oval(root,i ? '#f04a46' : '#ff8071',x,.342-i*i*.012,.818,.032,.032,.035,7)
  }
  // Clerestories on the long wall and a little capped kitchen flue.
  slab(root,sandstone,-.454,0,-.215,.043,.158,1.023)
  slab(root,cream,-.457,.154,-.215,.05,.023,1.023)
  for(const z of [.089,-.236,-.557]) {
    slab(root,cream,-.464,.282,z,.033,.169,.238)
    slab(root,green,-.483,.3,z,.014,.126,.196)
    part(windows,new T.PlaneGeometry(.167,.097),glass,-.494,.362,z).rotation.y=-PI/2
    cord(root,green,.009,[[-.499,.302,z],[-.499,.431,z]],1)
  }
  slab(root,sandstone,-.399,.552,-.537,.118,.195,.14,.014)
  slab(root,cream,-.399,.733,-.537,.152,.034,.171)
  turn(root,-.399,-.537,[[.765,.053,wine],[.814,.047,clay],[.834,.056,'#e68153'],
    [.84,.033,wine],[.83,0,iron]],10)
  return root
}

if (import.meta.main) {
  await exportModel('mexico',mexico)
  await exportModel('buenosaires',buenosaires)
}
