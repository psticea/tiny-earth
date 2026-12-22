import { CatmullRomCurve3, MathUtils, Vector3 } from 'three'
import { joint, oval, cord, sewn, blend, exportModel, storyEye } from './models.mjs'

const { cos, sin, abs, PI } = Math
const { smoothstep } = MathUtils
const sides = [-1,1]
const umber = '#422931', cream = '#ffedca', ink = '#231c25'

// Section measurements: station, centre, half width, half height/depth, lateral offset.
// Round the profile between stations without smoothing out the painted markings.
function skin(parent, rows, dye, upright = false, n = 24, steps = 2) {
  const rings = []
  for (let i=0;i<rows.length-1;i++) {
    const p=rows[Math.max(0,i-1)], a=rows[i], b=rows[i+1], q=rows[Math.min(i+2,rows.length-1)]
    for (let j=0;j<steps;j++) {
      const t=j/steps, u=1-t
      rings.push(a.map((v,k)=>v+(b[k]-v)*t*t*(3-2*t)+.5*t*u*((b[k]-p[k])*u-(q[k]-v)*t)))
    }
  }
  rings.push(rows.at(-1))
  const point=([v,c,w,h,x=0],a)=>upright
    ? [x+w*sin(a),v,c+h*cos(a)] : [x+w*sin(a),c-h*cos(a),v]
  return sewn(parent,rings,n,point,typeof dye==='function' ? (row,a)=>dye(...point(row,a),a) : dye)
}

// Parallel transport keeps the changing cross-section smooth around curved tips.
function taper(parent, points, dye, n = 10, steps = points.length*2) {
  const path=new CatmullRomCurve3(points.map(([x,y,z])=>new Vector3(x,y,z)))
  const { normals, binormals }=path.computeFrenetFrames(steps,false)
  const rows=Array.from({length:steps+1},(_,i)=>{
    const t=i/steps, v=path.getUtoTmapping(t)*(points.length-1), j=Math.min(points.length-2,Math.floor(v))
    const r=MathUtils.lerp(points[j][3],points[j+1][3],v-j)
    return {p:path.getPointAt(t),u:normals[i],v:binormals[i],r,t}
  })
  return sewn(parent,rows,n,({p,u,v,r},a)=>
    p.clone().addScaledVector(u,r*cos(a)).addScaledVector(v,r*sin(a)).toArray(),
  typeof dye==='function' ? ({t},a)=>dye(t,a) : dye)
}

function eyes(head,x,y,z,size,yaw) {
  for (const s of sides) {
    oval(head,ink,s*x,y,z,size,size*1.1,size*.65,12).rotation.y=s*yaw
    oval(head,cream,s*x+size*(s*.53*sin(yaw)-.17*cos(yaw)),
      y+.35*size,z+size*(.53*cos(yaw)+s*.17*sin(yaw)),size*.23,size*.23,size*.23,6)
  }
}

function legs(root, front, x, z, h, r, coat, paw = false) {
  for (const s of sides) {
    const offset=z+s*.021
    const pivot=paw && s===1 ? joint(root,'Paw',x,h,offset) : root
    const bend=front ? 0 : 1
    skin(pivot,[
      [0,.46,0,0],[.005,.46,.86,1.23],[.066,.41,1,1.3],[.122,.09,.81,.95],
      [.19,0,.64,.74],[.33,-.14-.34*bend,.69,.79],[.43,-.12-.36*bend,.82,.89],
      [.56,-.09+.53*bend,.81,1.12],[.74,.09+.95*bend,1.25,1.76],
      [.94,.12+.39*bend,1.55,2.02],[1.18,0,1.25,1.54],[1.27,0,0,0],
    ].map(([y,c,w,d])=>[h*y,r*c,r*w,r*d]),
    (x,y,z,a)=>blend(umber,coat(y/h,a),smoothstep(y/h,.065,.14)),true,14)
      .position.set(pivot===root ? s*x : 0,pivot===root ? 0 : -h,pivot===root ? offset : 0)
  }
}

function llama() {
  const root=joint(null,'Llama')
  const fleece='#fff4d9', tan='#bc673b', honey='#e39659'
  const wool=(x,y,z,a)=>blend('#ddb693',fleece,.64+.21*cos(5*a+z*19)+.19*sin(y*95+2*a))
  skin(root,[
    [-.337,.397,0,0],[-.316,.392,.085,.109],[-.267,.394,.138,.154],
    [-.181,.398,.157,.169],[-.06,.389,.162,.156],[.083,.39,.155,.159],
    [.181,.398,.141,.17],[.252,.415,.109,.145],[.307,.431,0,0],
  ],(x,y,z,a)=>{
    const saddle=z-.06*sin(18*y)-.03*sin(7*a)+.56*(.39-y)
    return blend(wool(x,y,z,a),blend(tan,honey,.54-.36*cos(a)),1-smoothstep(saddle,-.135,-.034))
  },false,36,4)
  for (const fore of [false,true]) {
    legs(root,fore,.08,fore?.173:-.207,.38,.034,
      (t,a)=>blend('#ebc9a3',fleece,.49+.23*cos(a)+.2*sin(19*t)))
  }
  const plume=joint(root,'Plume',0,.468,-.289)
  skin(plume,[[-.122,-.1,0,0],[-.105,-.086,.034,.047],[-.064,-.021,.049,.059],
    [-.029,.004,.044,.052],[.024,0,.029,.03]],(x,y,z)=>blend(fleece,honey,smoothstep(z,-.1,-.06)),false,16)
  const neck=joint(root,'LlamaNeck',0,.445,.198)
  skin(neck,[
    [-.121,.014,0,0],[-.078,.012,.1,.069],[.009,.013,.118,.109],
    [.099,.049,.106,.106],[.196,.073,.082,.086],[.29,.082,.077,.082],
    [.362,.087,.082,.079],[.411,.093,0,0],
  ],(x,y,z,a)=>blend(wool(x,y,z,a),honey,smoothstep(-cos(a),.59,.91)*smoothstep(y,.15,.32)),true,28,3)
  const head=joint(neck,'LlamaHead',0,.35,.094)
  skin(head,[
    [-.098,.007,0,0],[-.078,.013,.073,.079],[-.012,.013,.104,.101],
    [.043,.008,.101,.093],[.077,-.004,.087,.08],[.109,-.02,.067,.058],
    [.145,-.032,.063,.051],[.173,-.033,.051,.037],[.184,-.032,0,0],
  ],(x,y,z,a)=>blend(wool(x,y,z,a),tan,
    smoothstep(abs(x)+.27*y,.043,.068)*smoothstep(y,-.044,-.002)),false,32,3)
  eyes(head,.083,.018,.078,.014,.92)
  oval(head,'#70433c',0,-.019,.176,.034,.016,.015)
  cord(head,umber,.0028,[[0,-.024,.19],[0,-.036,.184],[0,-.051,.177]],4)
  const jaw=joint(head,'Chew',0,-.062,.114)
  oval(jaw,'#ebcca9',0,-.008,.021,.049,.022,.04)
  for (const s of sides) {
    cord(head,umber,.003,[[0,-.051,.18],[.025*s,-.053,.176],[.042*s,-.046,.169]],5)
    const ear=joint(head,`LlamaEar${s}`,s*.059,.072,-.025)
    skin(ear,[
      [-.016,0,0,0,0],[.024,-.007,.024,.022,.016*s],[.073,-.021,.03,.016,.035*s],
      [.113,-.013,.019,.011,.031*s],[.14,.002,0,0,.018*s],
    ],(x,y,z,a)=>blend(blend(honey,umber,smoothstep(y,.096,.14)),'#f3b69d',
      smoothstep(cos(a),.25,.68)*smoothstep(y,0,.034)),true,18,3)
  }
  for (let i=-1;i<=1;i++) {
    oval(head,fleece,i*.039,.092-.014*abs(i),.041,.044,.029,.045,12).rotation.z=-.38*i
  }
  const grass=joint(jaw,'Grass',.022,.007,.059)
  for (let i=0;i<3;i++) {
    taper(grass,[
      [0,0,0,.006],[.043,.025*i-.021,.022,.008],[.097+.018*i,.048*i-.064,.026,0],
    ],i===1 ? '#7da635' : '#b9cb46',6)
  }
  grass.scale.setScalar(.001)
  return root
}

function bison() {
  const root=joint(null,'Bison')
  const auburn='#aa6844', brown='#6b3c2c', dark='#402731'
  const mane=(x,y,z,a)=>blend(dark,'#985b39',.33+.15*sin(17*a+z*7)+.43*y-.22*cos(a))
  skin(root,[
    [-.788,.531,0,0],[-.749,.54,.129,.15],[-.65,.535,.205,.214],
    [-.48,.498,.244,.238],[-.266,.5,.27,.25],[-.092,.543,.275,.271],[.197,.577,.184,.213],
  ],(x,y,z,a)=>blend(brown,auburn,.44-.29*cos(a)+.16*sin(11*z)),false,28)
  const cape=joint(root,'Mantle',0,.556,.127)
  skin(cape,[
    [-.411,.085,0,0],[-.34,.034,.205,.237],[-.268,.01,.275,.305],
    [-.148,.026,.319,.351],[.004,.059,.331,.383],[.134,.053,.314,.358],
    [.274,.018,.287,.302],[.385,.008,.19,.21],[.43,.019,0,0],
  ],mane,false,54,3)
  legs(root,false,.136,-.534,.516,.057,(t,a)=>blend(dark,auburn,.18+.63*t+.11*cos(a)))
  legs(root,true,.172,.209,.491,.067,(t,a)=>blend(dark,brown,.26+.34*t+.14*cos(a)),true)
  const tail=joint(root,'BisonTail',0,.639,-.735)
  taper(tail,[[0,0,0,.026],[0,-.106,-.072,.022],[.019,-.268,-.091,.017],
    [.026,-.34,-.097,.041],[.021,-.43,-.099,0]],t=>blend(brown,dark,smoothstep(t,.54,.7)))
  const head=joint(cape,'BisonHead',0,.011,.358)
  skin(head,[
    [-.154,.031,0,0],[-.103,.023,.157,.174],[.007,.038,.228,.237],
    [.117,.016,.234,.242],[.193,-.012,.199,.215],[.245,-.052,.166,.166],
    [.304,-.114,.129,.108],[.372,-.135,.107,.08],[.396,-.136,0,0],
  ],(x,y,z,a)=>blend(mane(x,y,z,a),'#97654e',smoothstep(z,.22,.34)),false,32,3)
  skin(head,[[-.367,.217,0,0],[-.309,.209,.066,.058],[-.245,.195,.093,.083],
    [-.146,.148,.137,.126],[-.044,.127,0,0]],mane,true,18)
  // Overlapping windswept locks follow the forehead down between the horns.
  for(let i=-3;i<=3;i++) {
    const x=.05*i,y=.182-.01*i*i,z=.196-.006*i*i
    const lock=skin(head,[[-.061+.024*sin(4*i),.058,0,0,.038],[-.01,.042,.046,.042,.018],
      [.041,.01,.054,.069,0],[.088,-.042,.049,.073,-.012],[.097,-.108,0,0,-.018]],
    (x,y,z,a)=>blend('#542e29','#bb7844',.32+2*y+.17*cos(a)+.12*cos(5*a+i)),true,16)
    lock.position.set(x,y,z)
  }
  oval(head,'#50353a',0,-.131,.358,.136,.082,.067,18)
  for (const s of sides) {
    storyEye(head,s,.174,.012,.226,.031,1.05,'#d89c6a')
    oval(head,ink,s*.073,-.124,.413,.025,.015,.009,10).rotation.set(0,s*.4,s*.5)
    oval(head,brown,s*.236,.065,-.019,.107,.047,.037).rotation.z=-s*.29
    taper(head,[
      [.177*s,.139,.089,.061],[.264*s,.143,.125,.058],[.335*s,.174,.143,.046],
      [.367*s,.235,.144,.031],[.362*s,.304,.154,.017],[.337*s,.356,.17,0],
    ],t=>blend('#ac8360',cream,smoothstep(t,.03,.63)),14,18)
    for (let i=0;i<7;i++) {
      const z=-.205+i*.076, reach=.3-.032*(i-3)**2/9
      taper(cape,[[s*(reach-.075),.206,z,.03],[s*reach,.07,z-.014,.056],
        [s*reach,-.104,z-.035,.055],[s*(reach-.047),-.204,z-.079,.042],
        [s*(reach-.083),-.274+.036*cos(4*i),z-.12,0]],
      (t,a)=>blend('#985435',dark,.27+.59*t-.13*cos(4*a+i)))
    }
  }
  return root
}

function sloth() {
  // The back feet remain hooked over the same branch when the hands let go.
  const root=joint(null,'Sloth')
  const swing=joint(root,'Swing',0,.95,0)
  const body=joint(swing,'SlothBody',0,-.95,0)
  const dark='#503035', tawny='#d39a60', sand='#f1c287'
  const coat=(x,y,z,a)=>blend(dark,tawny,.57+.17*cos(a)+.112*cos(11*a+3*sin(y*9))+.11*sin(y*12))
  const cuff=(x,y,z,a)=>blend(coat(x,y,z,a),cream,smoothstep(y+.013*sin(5*a),.42,.62))
  skin(body,[
    [0,-.015,0,0],[.028,-.021,.134,.124],[.128,-.037,.238,.2],
    [.317,-.057,.279,.245],[.514,-.093,.271,.243],[.65,-.139,.215,.195],
    [.719,-.124,.101,.101],[.74,-.121,0,0],
  ],coat,true,28,3)
  function hook(parent,x,y,z,dir) {
    for (let i=-1;i<=1;i++) {
      taper(parent,[
        [x+i*.043,y-.056,z+dir*.071,.021],[x+i*.042,y+.012,z+dir*.069,.019],
        [x+i*.041,y+.056,z+.023*dir,.017],[x+i*.038,y+.052,z-.037*dir,.015],
        [x+i*.034,y+.016,z-.063*dir,.01],[x+i*.032,y-.015,z-.069*dir,0],
      ],t=>blend('#bd8552','#fff6d7',smoothstep(t,0,.38)),9,12)
    }
  }
  for (const s of sides) {
    skin(body,[
      [.424,-.118,0,0,.183*s],[.556,-.153,.131,.128,.183*s],
      [.694,-.182,.127,.119,.209*s],[.802,-.151,.101,.098,.201*s],
      [.886,-.092,.072,.068,.159*s],[.939,-.071,.058,.041,.144*s],
      [.973,-.058,0,0,.142*s],
    ],(x,y,z,a)=>cuff(x,y-.302,z,a),true,18,3)
    hook(body,s*.144,.95,0,-1)
    const hand=joint(body,`Reach${s}`,s*.208,.302,.05)
    skin(hand,[
      [-.12,-.03,0,0,0],[-.083,-.014,.1,.099,.016*s],[0,.026,.117,.119,.036*s],
      [.181,.067,.097,.11,.144*s],[.306,.103,.09,.094,.179*s],
      [.458,.069,.081,.08,.168*s],[.573,.037,.069,.068,.154*s],
      [.637,.017,.063,.045,.15*s],[.668,.011,0,0,.15*s],
    ],cuff,true,18,3)
    hook(hand,s*.15,.648,-.05,1)
    // Overlapping locks hang from the elbows and curl in under the belly.
    for (let i=0;i<3;i++) {
      const x=s*(.203-.05*i), y=.28-.052*i
      taper(hand,[[x,y+.11,.096,.021],[x,y,.153,.045],
        [x-.029*s,y-.088,.15,.03],[x-.042*s,y-.121,.131,0]],
      (t,a)=>blend('#8f583d',tawny,.51+.16*sin(a)+.26*t))
      const u=.055+i*.068
      taper(body,[[u*s,.245,.118,.023],[u*s,.159,.129-i*.022,.061],
        [(u-.022)*s,.082,.101-i*.026,.04],[(u-.058)*s,.023+.009*i,.046,0]],
      (t,a)=>blend('#784632',tawny,.49+.24*cos(a)+.18*t))
    }
  }
  const head=joint(body,'SlothHead',0,.388,.194)
  skin(head,[
    [-.221,.001,0,0],[-.143,.008,.216,.183],[-.048,.016,.265,.235],
    [.056,.015,.258,.219],[.112,.013,.232,.191],[.162,0,.182,.156],
    [.194,-.018,.117,.105],[.214,-.026,.071,.068],[.225,-.021,0,0],
  ],(x,y,z,a)=>{
    const u=abs(x), stripe=abs(y+.53*u-.066)
    const face=blend(sand,cream,.35-.38*cos(a))
    const mask=blend(face,dark,smoothstep(u,.056,.099)*(1-smoothstep(stripe,.035,.077)))
    const edge=z+.032*sin(5*a)-.033*cos(2*a)
    return blend(coat(x,y,z,a),mask,smoothstep(edge,.031,.101))
  },false,56,5)
  oval(head,'#3e2930',0,.006,.222,.056,.036,.031,16)
  oval(head,'#b58265',-.015,.024,.247,.014,.006,.004,10)
  for (const s of sides) {
    storyEye(head,s,.119,.017,.191,.032,.52,'#a76d48')
    cord(head,umber,.01,[[0,-.081,.217],[s*.041,-.076,.216],
      [s*.074,-.061,.212],[s*.09,-.039,.207]],9)
    oval(head,umber,s*.09,-.039,.207,.011,.012,.009,8)
  }
  return root
}

function reindeer() {
  const root=joint(null,'Reindeer')
  const hide='#986046', back='#613b32', pale='#edd2ad'
  skin(root,[
    [-.429,.392,0,0],[-.394,.403,.093,.121],[-.312,.401,.144,.154],
    [-.183,.384,.156,.151],[-.052,.369,.158,.146],[.083,.376,.153,.166],
    [.19,.39,.134,.168],[.266,.389,.105,.124],[.304,.382,0,0],
  ],(x,y,z,a)=>{
    const fur=blend(hide,back,.21-.38*cos(a)+.062*sin(z*48+8*a)+.13*cos(10*a))
    return blend(fur,pale,Math.max(smoothstep(cos(a),.52,.86),1-smoothstep(z,-.416,-.358)))
  },false,26,3)
  oval(root,cream,0,.454,-.403,.045,.068,.043).rotation.x=.44
  for (const fore of [false,true]) {
    legs(root,fore,.084,fore?.174:-.29,.379,.033,(t,a)=>
      blend(t<.24?pale:back,hide,.18+.65*smoothstep(t,.5,.96)+.14*cos(a)))
  }
  const neck=joint(root,'DeerNeck',0,.436,.192)
  skin(neck,[
    [-.197,.054,0,0],[-.146,.04,.088,.109],[-.043,.008,.134,.155],
    [.039,.009,.136,.166],[.121,.062,.11,.125],[.198,.111,.081,.091],
    [.267,.138,.077,.077],[.309,.143,0,0],
  ],(x,y,z,a)=>blend(hide,blend(pale,cream,.37+.34*cos(a)+.11*sin(7*a+y*32)),
    smoothstep(cos(a)+.12*sin(y*29),-.48,.22)),true,22,3)
  const head=joint(neck,'DeerHead',0,.24,.143)
  for(let i=-2;i<=2;i++) {
    const x=i*.042, edge=abs(i)
    taper(neck,[[x*.74,.18,.105,.018],[x,.115,.166-.015*edge,.041],
      [x*1.11,.038,.166-.014*edge,.035],[x*1.04,-.103+.041*edge,.167-.017*edge,0]],
    (t,a)=>blend('#d9b88d',cream,.66+.25*cos(a)+.09*sin(5*t+i)))
  }
  skin(head,[
    [-.096,0,0,0],[-.065,.009,.067,.074],[-.015,.008,.093,.104],
    [.035,0,.089,.099],[.079,-.012,.077,.081],[.129,-.042,.059,.063],
    [.18,-.065,.055,.049],[.209,-.068,.049,.037],[.224,-.067,0,0],
  ],(x,y,z,a)=>{
    const stripe=smoothstep(cos(a),.38,.71)
    const blaze=1-smoothstep(abs(x),.014,.045)
    const frost=Math.max(stripe,.76*blaze*smoothstep(y,-.034,.024)*smoothstep(z,.01,.069))
    return blend(blend(back,hide,.45+.31*sin(17*z)+.14*cos(5*a)),pale,frost)
  },false,26,3)
  oval(head,'#443039',0,-.057,.21,.054,.034,.029,14)
  for (const s of sides) {
    storyEye(head,s,.076,.009,.076,.021,.99,'#ffc984')
    oval(head,ink,s*.027,-.049,.232,.009,.006,.005,8).rotation.y=s*.41
    cord(head,umber,.003,[[0,-.094,.215],[s*.033,-.093,.21],[s*.048,-.084,.196]],5)
    const ear=joint(head,`DeerEar${s}`,s*.071,.042,-.027)
    skin(ear,[[0,0,0,0,0],[.03,-.011,.033,.018,s*.021],[.071,-.016,.037,.016,s*.05],
      [.11,-.022,.023,.012,s*.079],[.128,-.017,0,0,s*.092]],
    (x,y,z,a)=>blend(back,pale,smoothstep(cos(a),.1,.57)),true,14)
    const horn=(points,steps)=>taper(head,points.map(([x,y,z,r])=>[x*s,y,z,r]),
      t=>blend('#966044','#ffdfac',.21+.77*t),9,steps)
    horn([[.048,.064,0,.019],[.083,.138,-.016,.019],[.146,.194,-.093,.019],
      [.205,.237,-.122,.017],[.242,.294,-.087,.016],[.231,.337,-.019,.012],
      [.189,.36,.012,0]],18)
    horn([[.074,.125,-.012,.014],[.097,.147,.052,.015],[.113,.154,.112,.017],
      [.102,.187,.144,0]],9)
    horn([[.1,.151,.082,.012],[.074,.155,.113,.009],[.06,.176,.137,0]],6)
    horn([[.123,.174,-.068,.013],[.131,.227,-.053,.01],[.123,.259,-.025,0]],7)
    horn([[.218,.255,-.116,.014],[.249,.299,-.15,.012],[.26,.35,-.141,0]],8)
    horn([[.243,.307,-.076,.013],[.279,.34,-.059,.011],[.283,.371,-.019,0]],7)
  }
  return root
}

function fennec() {
  const root=joint(null,'Fennec')
  const biscuit='#d88337', sand='#ffc164', ginger='#ac4927', soot='#43222b'
  const fur=(z,down)=>blend(blend(biscuit,sand,.37+.18*cos(8*z)+.26*down),cream,
    smoothstep(down+.34*smoothstep(z,.1,.29),.24,.58))
  const body=joint(root,'FoxBody',0,.312,0)
  skin(body,[
    [-.383,-.005,0,0],[-.342,.003,.105,.123],[-.263,.009,.138,.155],
    [-.131,.007,.132,.15],[.012,-.006,.138,.152],[.151,.002,.145,.176],
    [.247,.041,.121,.158],[.305,.052,.077,.107],[.326,.053,0,0],
  ],(x,y,z,a)=>fur(z,cos(a)),false,26,3)
  for (const s of sides) for (const front of [false,true]) {
    const leg=joint(root,front?`Dig${s}`:`Haunch${s}`,s*.084,.29,(front?.16:-.25)+s*.014)
    const h=front?0:1
    skin(leg,[
      [-.29,.027,0,0],[-.285,.027,.038,.065],[-.259,.028,.043,.067],
      [-.227,.006,.035,.044],[-.157,-.007-.044*h,.028,.034],[-.11,-.012-.019*h,.035,.042],
      [-.043,.003+.044*h,.046+.014*h,.06+.037*h],[.018,.002+.014*h,.05+.009*h,.077+.015*h],
      [.064,.003,.033,.052],[.084,0,0,0],
    ],(x,y,z)=>blend(cream,fur(z+leg.position.z,(.022-y)/.16),
      smoothstep(y,-.13,.02)),true,18)
  }
  const head=joint(body,'FoxHead',0,.176,.216)
  skin(head,[
    [-.154,0,0,0],[-.131,.008,.088,.097],[-.063,.012,.158,.147],
    [.012,.011,.184,.15],[.08,.002,.165,.128],[.139,-.009,.117,.098],
    [.183,-.025,.076,.064],[.237,-.031,.047,.04],[.263,-.025,0,0],
  ],(x,y,z,a)=>{
    const stripe=abs(abs(x)-.23+.85*z)
    const mask=smoothstep(z,.047,.13)*(1-smoothstep(stripe,.012,.049))
    const blaze=(1-smoothstep(abs(x),.009,.033))*smoothstep(z,.039,.194)
    const tint=blend(ginger,sand,.41-.13*cos(a)+.12*cos(7*a))
    const cheeks=smoothstep(cos(a)-2.1*z,-.37,-.09)
    return blend(blend(tint,soot,mask),cream,Math.max(cheeks,blaze))
  },false,44,4)
  oval(head,ink,0,-.02,.253,.041,.029,.023)
  for (const s of sides) {
    storyEye(head,s,.104,.019,.148,.035,.8,'#ecae69')
    for (let j=0;j<2;j++) cord(head,'#9d6140',.0025,[[.05*s,-.04+j*.012,.211],
      [.102*s,-.046+j*.017,.214],[.154*s,-.058+j*.03,.196]],5)
    cord(head,soot,.004,[[0,-.056,.249],[.03*s,-.061,.238],[.061*s,-.052,.199]],5)
    const ear=joint(head,`Listen${s}`,s*.089,.083,-.039)
    // Concave concha, thick pale rim and the little soot-coloured mark at the tip.
    const rows=[
      [0,.04,.039,.01],[.036,.077,.052,.023],[.058,.095,.058,.033],[.081,.111,.061,.044],
      [.135,.132,.065,.074],[.193,.139,.06,.107],[.25,.125,.053,.14],
      [.308,.092,.041,.168],[.361,.049,.029,.185],[.392,.021,.016,.186],[.401,0,0,.182],
    ]
    sewn(ear,rows,32,([y,w,d,c],a)=>{
      const u=cos(a)
      return [s*c+w*sin(a),y,d*(u-.99*Math.max(0,u)**4)-.18*y]
    },([y],a)=>{
      const v=smoothstep(y,.31,.397)
      const edge=blend(blend(biscuit,cream,smoothstep(cos(a),-.29,.35)),soot,v)
      return blend(edge,blend('#ae5150','#f3a583',y*3.1),smoothstep(cos(a),.44,.69)
        *smoothstep(y,.017,.084)*(1-smoothstep(y,.3,.376)))
    })
  }
  const tail=joint(body,'FoxTail',0,.021,-.291)
  const rows=[
    [0,.035],[.061,.042],[.148,.055],[.207,.067],[.311,.09],[.407,.113],
    [.548,.124],[.674,.109],[.746,.09],[.812,.069],[.87,.048],[.938,.027],[1,0],
  ]
  function brush(curl) {
    const path=new CatmullRomCurve3((curl ? [
      [0,0,0],[.183,-.048,-.087],[.303,-.053,.046],[.285,-.06,.326],
      [.146,-.059,.565],[-.073,-.08,.642],[-.28,-.082,.533],
    ] : [
      [0,0,0],[.074,-.035,-.12],[.226,-.122,-.164],[.376,-.164,-.089],
      [.445,-.152,.073],[.468,-.107,.232],[.484,-.036,.365],
    ]).map(p=>new Vector3(...p)))
    const samples=rows.flatMap(([t,r],i)=>i===0 ? [[t,r]] :
      [[(t+rows[i-1][0])/2,(r+rows[i-1][1])/2],[t,r]])
    const frames=path.computeFrenetFrames(100,false)
    return sewn(tail,samples,18,([t,r],a)=>{
      const i=Math.round(t*100)
      return path.getPointAt(t).addScaledVector(frames.normals[i],r*cos(a))
        .addScaledVector(frames.binormals[i],r*sin(a)).toArray()
    },([t],a)=>{
      const coat=blend(ginger,sand,.39+.26*sin(a)+.09*cos(7*a+8*t))
      const edge=t+.022*sin(6*a+9*t)
      const band=blend(coat,cream,.84*smoothstep(edge,.5,.69))
      return blend(band,soot,smoothstep(edge,.675,.763))
    })
  }
  const tailMesh=brush(false), curled=brush(true)
  tail.remove(curled)
  for (const key of ['position','normal']) {
    tailMesh.geometry.morphAttributes[key]=[curled.geometry.attributes[key]]
  }
  return root
}

function turtle() {
  const root=joint(null,'Turtle')
  const olive='#698041', deep='#33594a', amber='#ba9b49', pale='#ffe29f'
  const body=joint(root,'Swim',0,.438,0)
  const shell=joint(body,'Carapace',0,-.048,-.127)
  const dome=(x,z)=>.604*Math.sqrt(Math.max(0,1-x*x-z*z))
  const map=(x,z,y)=>[.884*x*(1+.118*z),y,z*1.081]
  const rings=[ [0,-.285],[.51,-.236],[.78,-.151],[.948,-.043],[1,.012],
    [.992,.067],[.955,.115],[.918,.164],[.899,.202],[.88,.263],[.788,.356],
    [.64,.453],[.5,.515],[.29,.573],[0,.592] ]
  sewn(shell,rings,40,([r,y],a)=>map(r*sin(a),r*cos(a),y),([r,y],a)=>{
    if (y<.06) return blend('#e0b969',pale,.61-.31*cos(11*a))
    return blend('#395846',amber,smoothstep(r,.86,.964)*(.53+.45*sin(10*a)))
  })
  // Each scute conforms to the same dome. Its inset coloured lip follows the
  // adjoining shield, so the shell still reads as a tessellation at toy scale.
  function scute(x,z,outline,color) {
    const border=[]
    for (let i=0;i<outline.length;i++) {
      const a=outline[i], b=outline[(i+1)%outline.length]
      for (const t of [.06,.5,.94]) border.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])
    }
    sewn(shell,[[.99,-.034],[.971,.019],[.864,.032],[.58,.041],[.28,.044],[0,.046]],
      border.length,([r,h],a)=>{
        const [u,v]=border[Math.round(a*border.length/(2*PI))%border.length]
        const px=x+(u-x)*r, pz=z+(v-z)*r
        return map(px,pz,h+dome(px,pz))
      },([r],a)=>blend(color,r>.87 ? '#f0ce75' : deep,r>.87 ? .65 : .23+.07*r*cos(5*a)+r*.25))
  }
  for (let j=-2;j<=2;j++) {
    const z=.342*j
    scute(0,z,[[0,z+.171],[.219,z+.171],[.344,z],[.219,z-.171],
      [-.219,z-.171],[-.344,z],[-.219,z+.171]],j%2?amber:'#a7a742')
  }
  for (const s of sides) {
    for (let j=-2;j<2;j++) {
      const z=.342*j, outer=v=>Math.sqrt(.768-v*v)
      const outline=[[.219,z+.171],[.344,z+.342],[outer(z+.342),z+.342],
        [outer(z+.171),z+.171],[outer(z),z],[.344,z]].map(([x,v])=>[x*s,v])
      scute(.55*s,z+.171,s===1?outline:outline.reverse(),j%2?olive:'#8f9a3f')
    }
  }
  const skinColor=(x,y,z,a)=>blend(blend(deep,olive,.45-.5*cos(a)),pale,smoothstep(cos(a),.18,.71))
  const head=joint(body,'TurtleHead',0,.007,.639)
  skin(head,[
    [-.26,0,0,0],[-.119,0,.208,.168],[.075,.013,.181,.155],[.221,.085,.187,.167],
    [.366,.144,.241,.222],[.509,.167,.249,.234],[.63,.146,.219,.201],
    [.715,.134,.17,.144],[.766,.126,.101,.097],[.796,.137,0,0],
  ],(x,y,z,a)=>{
    const scales=sin(27*z+4*sin(a*3))+.36*cos(12*a)
    return blend(skinColor(x,y,z,a),deep,.69*smoothstep(z,.26,.38)*smoothstep(scales,.02,.54))
  },false,32,3)
  eyes(head,.207,.191,.638,.047,.99)
  for (const s of sides) {
    oval(head,deep,s*.053,.194,.766,.017,.013,.012,8)
    cord(head,deep,.008,[[0,.097,.792],[s*.09,.09,.766],[s*.162,.108,.724],[s*.195,.126,.68]],7)
    for (const front of [true,false]) {
      const fin=joint(body,(front?'Paddle':'Steer')+s,s*(front ? .59 : .382),.028,front ? .385 : -.786)
      const profile=front ? [
        [-.867,-.131,0,0,.771],[-.795,-.121,.068,.029,.761],[-.57,-.057,.144,.046,.661],
        [-.33,-.006,.191,.074,.554],[-.074,.023,.242,.084,.391],
        [.116,.034,.251,.096,.248],[.234,.038,.131,.057,.222],[.269,.034,0,0,.217],
      ] : [
        [-.567,-.139,0,0,.271],[-.518,-.142,.114,.036,.257],[-.386,-.127,.19,.068,.201],
        [-.211,-.066,.169,.087,.111],[.038,0,.145,.092,0],[.143,0,0,0,0],
      ]
      skin(fin,profile.map(([z,y,w,h,x])=>[z,y,w,h,s*x]),(x,y,z,a)=>{
        const scale=cos(19*z)+cos(18*x+4*z)
        return blend(blend(olive,deep,smoothstep(scale,-.26,.77)),pale,smoothstep(cos(a),-.36,.33))
      },false,18,3)
    }
  }
  return root
}

for (const [name,create] of Object.entries({llama,bison,sloth,reindeer,fennec,turtle})) {
  await exportModel(name,create)
}
