import { blend, cord, exportModel, joint, sewn, soft } from './models.mjs'
import { patch, slab, turn } from './places.mjs'

const { PI, sin, cos, abs } = Math
const sides = [-1,1]
const snow='#fffdf0', ice='#b6d9ed', cream='#ffeabc', gold='#ffb438'
const cranberry='#ad2536', scarlet='#ff3937', wood='#854330', toast='#cc7543'
const spruce='#17615e', teal='#28a28c'
const chimney = [.19,1.94,-.09]

function puff(parent,c,x,y,z,w,h,d,n=8) {
  const steps=Math.ceil(n*.6)
  const rows=Array.from({length:steps+1},(_,i)=>PI*i/steps)
  const ball=sewn(parent,rows,n,(t,a)=>[w*sin(t)*sin(a),-h*cos(t),d*sin(t)*cos(a)],c)
  ball.position.set(x,y,z)
  return ball
}

function cabin(root,windows) {
  slab(root,wood,0,.08,0,1.93,.19,1.54,.05)
  slab(root,'#df3936',0,.24,0,1.84,.71,1.46,.035)
  for(const s of sides) {
    patch(root,[-1,-.5,0,.5,1],[0,1],(x,t)=>[s*.92*x,.9+t*(.62-.57*abs(x)),s*.73],
      (_,t)=>t?cranberry:'#e73f35')
    for(const z of sides) slab(root,toast,s*.883,.19,z*.698,.134,.81,.135,.023)
    // A garland follows the gable, below the overhanging snow.
    const eaves=x=>[x,1.499-.62*Math.abs(x),s*.844]
    cord(root,spruce,.042,[-1,-.58,-.16,0,.16,.58,1].map(eaves),20)
    for(let i=-4;i<=4;i++) {
      const [x,y,z]=eaves(.224*i)
      puff(root,i%2 ? gold : scarlet,x,y-.029,z+s*.034,.055,.059,.055,8)
    }
    for(let i=0;i<7;i++) {
      const z=(i-3)*.248
      const h=.124+.086*cos(i*2.4+s)
      turn(root,1.102*s,z,[[.948-h,0,ice],[.931,.038,ice],[1.052,.055,snow]],7)
    }
  }

  // A single recessed arch pattern, with only the amber glass on the lighting joint.
  for(let i=0;i<4;i++) {
    const angle=i*PI/2
    function at(x,y,d) {
      const z=(i%2?.92:.73)+d
      return [x*cos(angle)+z*sin(angle),y,z*cos(angle)-x*sin(angle)]
    }
    function arch(x,y,w,h,door=false) {
      const arc=[[-1,-1],[1,-1],[1,.27],[.9,.63],[.55,.91],[0,1],[-.55,.91],[-.9,.63],[-1,.27]]
      const frame=[ [.066,-.006,wood],[.057,.034,toast],[.035,.052,cream],
        [.012,.054,cream],[0,.031,wood] ]
      sewn(root,frame,arc.length,([r,d],a)=>{
        const [u,v]=arc[Math.round(a*arc.length/(2*PI))]
        return at(x+u*(w+r),y+v*(h+r),d)
      },row=>row[2])
      patch(door?root:windows,arc.slice(2),[1,0],([u,v],t)=>at(x+u*w,y+h*(t*(1+v)-1),.03),
        (_,t)=>door ? t?teal:spruce : t?'#fff179':'#ff9822')
      if(door) {
        const wreath = Array.from({length:13},(_,j)=>at(x+.115*sin(j*PI/6),y+.112+.115*cos(j*PI/6),.073))
        cord(root,'#123f34',.043,wreath,15)
        for(const s of sides) {
          puff(root,scarlet,...at(x+s*.04,y+.206,.115),.056,.041,.034,6)
          puff(root,gold,...at(x+s*.093,y+.056,.109),.023,.023,.023,6)
        }
        puff(root,gold,...at(x+.142,y-.089,.07),.042,.042,.042)
        slab(root,toast,0,.1,.868,.641,.084,.29,.029)
      } else {
        for(const v of [true,false]) {
          cord(root,wood,.019,sides.map(s=>at(x+(v?0:s*w),y+(v?s*h:0),.045)),1)
        }
        slab(root,snow,...at(x,y-h-.072,.06),2*w+.15,.054,.131,.019).rotation.y=angle
      }
    }
    if(!i) arch(0,.504,.215,.344,true)
    if(i===2) arch(0,.553,.337,.225)
    else for(const s of sides) arch(s*(i?.307:.569),.557,i?.167:.134,.187)
    if(i%2===0) {
      sewn(root,[[.174,0,wood],[.161,.041,gold],[.124,.044,cream],[.117,.016,wood]],16,
        ([r,d],a)=>at(r*sin(a),1.177-r*cos(a),d),row=>row[2])
      sewn(windows,[.117,0],16,(r,a)=>at(r*sin(a),1.177-r*cos(a),.019),'#ffd756')
      for(const s of sides) {
        cord(root,wood,.016,[at(-.084,1.177+s*.084,.031),at(.084,1.177-s*.084,.031)],1)
      }
    }
  }
}

function roof(root) {
  // Sweep two blankets over the ridge. Vary the drop of the snowy hem at both
  // the gables and the eaves so the drifts look different from every side.
  const rows=[[-1.17,0],[-1.154,.69],[-1.115,.96],[-1.05,1],[-.89,1],[-.73,1],
    [-.55,1],[-.39,1],[-.23,1],[-.114,1],[0,1],[.114,1],[.23,1],[.39,1],
    [.55,1],[.73,1],[.89,1],[1.05,1],[1.115,.96],[1.154,.69],[1.17,0]]
  for(const drift of [false,true]) {
    sewn(root,rows,28,([u,r],a)=>{
      const x=u*(drift?1:.983)
      const y=1.573-.69*(Math.hypot(x,.108)-.108)+.055*x**4
      const z=r*soft(cos(a),.32)*(drift?.946:.902)
      const fold=.04*sin(x*14+z*4)+.024*cos(21*z-x*4)
      const drop=drift ? (.039+fold)*Math.max(abs(z),abs(x*.8))**6 : 0
      return [x,y+(drift?.095:-.036)-r*soft(sin(a),.57)*(drift?.131:.091)-drop,z]
    },(_,a)=>drift ? blend(snow,ice,.47+.51*sin(a)) : sin(a)>.35 ? wood : cos(2*a)>.92 ? toast : spruce)
  }
  const [x,lip,z]=chimney
  turn(root,x,z,[[1.19,.297,wood],[1.71,.303,cranberry],[1.752,.319,toast],[1.78,.319,wood],
    [1.793,.376,wood],[1.82,.399,cranberry],[1.893,.396,'#e35139'],[1.915,.387,ice],
    [lip,.359,snow],[lip,.302,snow],[1.913,.286,wood],[1.829,.281,'#39252b'],[1.823,0,'#231b26']],20,.55)
}

function garden(root) {
  sewn(root,[[0,0,ice],[0,.92,ice],[.042,1,'#94c5dc'],[.1,.972,ice],
    [.138,.868,snow],[.14,0,snow]],40,([y,r],a)=>{
    const drift=r*(1+.024*cos(7*a)+.015*sin(12*a)+.115*Math.max(0,cos(a-.83))**16)
    return [1.44*drift*soft(sin(a),.69),y,1.144*drift*soft(cos(a),.69)]
  },row=>row[2])
  for(const [x,z,h] of [[-1.213,.31,1.22],[1.193,-.404,.91]]) {
    const rows=[[.069,.083,wood],[.181,.08,wood]]
    for(let i=0;i<3;i++) {
      const r=(.298-.053*i)*h, y=.19+i*.221*h
      rows.push([y,r*.37,spruce],[y+.018,r*.96,spruce],[y+.07,r,teal],
        [y+.14,r*.76,teal],[y+.149,r*.85,ice],[y+.185,r*.85,snow],
        [y+(i===2?.427:.342)*h,i===2?0:.022,snow])
    }
    sewn(root,rows,12,([y,r],a)=>[x+r*sin(a),y+r*.089*cos(5*a),z+r*cos(a)],row=>row[2])
  }
  const x=1.241,z=.826
  turn(root,x,z,[[.047,.112,spruce],[.175,.099,teal],[.204,.075,gold],
    [.22,.063,cream],[.843,.063,cream],[.859,.088,gold],[.907,.082,wood]],12)
  // One continuous peppermint ribbon follows the pole.
  patch(root,[-1,1],Array.from({length:37},(_,i)=>i*PI/6),(s,a)=>{
    return [x+.067*sin(a),.262+.545*a/(6*PI)-s*.047,z+.067*cos(a)]
  },()=>scarlet)
  puff(root,gold,x,.987,z,.139,.144,.139,12)
  puff(root,snow,x,1.087,z,.114,.062,.114,10)
}

function santa(root) {
  const santa=joint(root,'Santa',...chimney)
  sewn(santa,[[-.117,.17],[-.065,.265],[.075,.285],[.235,.298],[.33,.242],[.4,0]],16,
    ([y,r],a)=>[r*sin(a),y,.88*r*cos(a)],([y])=>blend(cranberry,scarlet,y*4))
  cord(santa,scarlet,.106,[[-.19,.249,0],[-.324,.194,.131],[-.298,.111,.257]],6)
  puff(santa,cream,-.294,.132,.257,.129,.089,.101)
  puff(santa,spruce,-.271,.088,.343,.119,.087,.116,10)

  // The raised arm swings in the XY plane, positive Z toward his hat.
  const arm=joint(santa,'Mitten',.249,.239,.033)
  cord(arm,scarlet,.1,[[0,0,0],[.157,.045,.043],[.249,.179,.096]],7)
  puff(arm,snow,.237,.158,.089,.125,.072,.124,10).rotation.z=-.536
  puff(arm,spruce,.291,.271,.12,.11,.145,.096,12).rotation.z=-.386
  puff(arm,teal,.2,.276,.166,.063,.09,.064).rotation.z=.49

  // The parcel stays on the palm, with the ribbon crossing both faces.
  const gift=joint(arm,'Present',.358,.354,.174)
  slab(gift,'#009e99',0,0,0,.505,.302,.404,.035)
  slab(gift,'#37d2be',0,.279,0,.546,.095,.441,.023)
  slab(gift,gold,0,.002,0,.105,.381,.456,.012)
  slab(gift,gold,0,.002,0,.557,.38,.091,.012)
  for(const s of sides) {
    cord(gift,'#ffce4a',.031,[[0,.389,0],[s*.139,.494,0],[s*.176,.423,0],[0,.396,0]],10)
  }
  puff(gift,scarlet,0,.405,.019,.062,.053,.057,10)

  const headStart=santa.children.length
  const skin='#ffbb83', pink='#ff7059', ink='#321f2a'
  puff(santa,'#f5dfca',0,-.025,-.069,.389,.302,.327,16)
  puff(santa,skin,0,.02,.048,.366,.291,.312,20)
  sewn(santa,[[-.464,.001,.153],[-.443,.114,.158],[-.382,.223,.154],
    [-.297,.317,.117],[-.19,.379,.085],[-.116,.385,.065],[-.062,.353,.058],[.014,.29,.018]],
  24,([y,r,z],a)=>{
    const lobe=1+.038*cos(8*a+y*3)
    return [r*lobe*sin(a),y+.031*sin(a)**2,z+.84*r*lobe*cos(a)]
  },([y],a)=>blend(ice,snow,.72+.18*cos(8*a+y*3)+y*.78))
  patch(santa,[-1,-.8,-.55,-.3,0,.3,.55,.8,1],[0,.29,.34,1],(u,v)=>[
    .117*u,-.132-(.129-.101*v)*(1-u*u),.433+.013*v-.024*u*u],
  (u,v)=>v<.32 && abs(u)<.8 ? pink : ink)
  for(const s of sides) {
    puff(santa,skin,s*.354,-.015,.027,.057,.081,.072)
    puff(santa,snow,s*.325,-.088,.126,.075,.121,.107,10)
    puff(santa,pink,s*.226,-.055,.285,.081,.054,.033,10).rotation.y=s*.63
    puff(santa,ink,s*.133,.037,.339,.041,.057,.033,12)
    puff(santa,snow,s*.128-.007,.056,.369,.014,.016,.01,6)
    cord(santa,snow,.024,[[s*.084,.112,.332],[s*.143,.135,.306],[s*.202,.118,.28]],5)
    puff(santa,snow,s*.103,-.105,.409,.139,.057,.063,12).rotation.z=s*.17
  }
  puff(santa,'#ff8861',0,-.056,.385,.092,.077,.085,14)

  // Pinch the crown and fold its tip over the left edge of the fur band.
  sewn(santa,[[.166,.384,0],[.257,.393,-.014],[.354,.346,-.041],
    [.448,.271,-.105],[.523,.185,-.195],[.551,.111,-.304],[.546,.069,-.381],[.491,0,-.461]],
  20,([y,r,x],a)=>[x+r*sin(a),y-r*x*2.9*sin(a),r*.94*cos(a)],
  (_,a)=>blend('#da1731',scarlet,.59+.24*cos(a)+.105*sin(5*a)))
  sewn(santa,[[.145,.328],[.142,.391],[.166,.418],[.218,.426],[.264,.409],[.28,.353]],
    24,([y,r],a)=>[r*sin(a),y+.027*sin(a)+.012*cos(6*a),.96*r*cos(a)],
    ([y])=>blend('#e4dfdb',snow,(y-.142)*12))
  puff(santa,snow,-.464,.455,0,.131,.136,.132,12)
  const axis=santa.up.clone().set(1,0,0)
  const pieces=santa.children.slice(headStart)
  const head=joint(santa,'SantaHead',0,.318,0)
  for(const mesh of pieces) {
    mesh.rotateOnWorldAxis(axis,-.35)
    mesh.position.applyAxisAngle(axis,-.35)
    mesh.position.y+=.552-head.position.y
    head.add(mesh)
  }
}

await exportModel('santa',()=>{
  const root=joint(null,'Cottage')
  cabin(root,joint(root,'Windows'))
  roof(root)
  garden(root)
  santa(root)
  return root
})
