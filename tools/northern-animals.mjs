import { CatmullRomCurve3, MathUtils, Vector3 } from 'three'
import { blend, cord, exportModel, joint, oval, sewn, soft } from './models.mjs'

const { abs, cos, exp, PI, sin } = Math
const { smoothstep } = MathUtils
const sides = [-1, 1]
const coffee = '#492c30', ink = '#211923', ivory = '#fff5d9'

// Smooth a pattern between measured sections, including any extra dye or curl data.
function sample(pattern, steps = 2) {
  const rows = []
  for (let i=0;i<pattern.length-1;i++) {
    const p=pattern[Math.max(0,i-1)], a=pattern[i], b=pattern[i+1], q=pattern[Math.min(i+2,pattern.length-1)]
    for (let j=0;j<steps;j++) {
      const t=j/steps, u=1-t
      rows.push(a.map((v,k)=>v+t*t*(1+2*u)*(b[k]-v)+.5*t*u*(u*(b[k]-p[k])-t*(q[k]-v))))
    }
  }
  return [...rows,pattern.at(-1)]
}

// Sections along the nose or up the leg: station, centre, two radii, side offset.
function shape(parent, pattern, dye, upright=false, count=20) {
  const point=([v,c,w,h,x=0],a)=>upright
    ? [x+w*sin(a),v,c+h*cos(a)] : [x+w*sin(a),c-h*cos(a),v]
  return sewn(parent,sample(pattern),count,point,typeof dye==='function'
    ? (row,a)=>dye(...point(row,a),a) : dye)
}

function eyes(head,x,y,z,r,yaw,lashes=false) {
  for (const s of sides) {
    const eye=joint(head,`Eye${s}`,s*x,y,z)
    eye.rotation.y=s*yaw
    sewn(eye,[[0,-.6],[.9,-.38],[1,.03],[.9,.36],[.8,.43],[.64,.56],[.59,.6],[0,.7]],16,
      ([w,d],a)=>[r*w*sin(a),-r*w*1.06*cos(a),r*d],
      ([w],a)=>w>.84 || w<.61 ? ink : blend(ink,'#c5783d',.56+.43*cos(a)))
    oval(eye,ivory,-.21*r,.31*r,.64*r,.255*r,.255*r,.146*r,7)
    if (lashes) {
      cord(eye,ink,.137*r,[[-.65,.64,.24],[.04,.94,.15],[.91,.62,.04],[1.41,.84,-.13]]
        .map(([x,y,z])=>[s*r*x,r*y,r*z]),7)
    }
  }
}

// Musk oxen carry broad, fluted horn bosses across the forehead. Flatten
// the roots, then round out the sections as they sweep down past the ears.
function horn(head,s) {
  const path=new CatmullRomCurve3([
    [.004,.219,.109],[.06,.223,.105],[.155,.203,.081],[.241,.142,.059],
    [.294,.049,.065],[.329,-.018,.105],[.371,-.029,.168],[.398,.022,.211],[.398,.082,.219],
  ].map(([x,y,z])=>new Vector3(x*s,y,z)))
  const { normals, binormals }=path.computeFrenetFrames(32,false)
  const rows=normals.map((u,i)=>{
    const t=i/32, p=path.getPointAt(t), v=binormals[i]
    const r=(.037+.043*(1-smoothstep(t,.06,.65)))*(1-smoothstep(t,.74,1)**1.7)
    const taper=.53+.47*smoothstep(t,0,.093)
    return {p,u,v,t,r:r*taper}
  })
  rows.unshift({...rows[0],r:0})
  sewn(head,rows,16,({p,u,v,t,r},a)=>{
    const d=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a))
    d.z*=1+.76*(1-smoothstep(t,.1,.47))
    d.y*=.73+.27*smoothstep(t,.1,.37)
    return d.multiplyScalar(r).add(p).toArray()
  },({t},a)=>{
    const ridge=.068*cos(t*PI*28+a)
    return blend(blend('#aa7753','#ffe6af',.52+.34*sin(PI*t)+ridge),'#634446',smoothstep(t,.73,.99))
  })
}

function mantle(body) {
  const wool=joint(body,'Wool')
  // Heavy guard hairs part into wavy locks at the hem, shorter over the socks.
  const pattern=[
    [.25,0,0,-.113],[.223,.247,.501,-.113],[.18,.303,.632,-.111],
    [.164,.326,.615,-.107],[.205,.346,.651,-.104],[.303,.357,.685,-.097],
    [.465,.358,.703,-.084],[.609,.354,.694,-.076],[.746,.323,.653,-.068],
    [.842,.271,.582,-.058],[.899,.194,.465,-.039],[.933,.11,.311,.017],
    [.946,.047,.146,.098],[.948,0,0,.11],
  ]
  const curl=(y,a)=>18*a+1.03*sin(7*a+.8)+.71*sin(11*y+3*a)+.31*sin(27*y-6*a)
  const fleece=sewn(wool,sample(pattern),104,([y,w,d,z],a)=>{
    const u=soft(cos(a),.78), v=soft(sin(a),.85)
    const fall=1-smoothstep(y,.21,.81), top=smoothstep(y,.67,.96)
    const groove=cos(curl(y,a))
    const r=1+fall*(.054*groove+.024*sin(10*a+13*y))+.01*cos(8*a-17*y)
    const along=z+d*r*u
    const shoulder=top*(.064*sin(5.2*along+.18)+.016*cos(10*along))
    const hem=.043*cos(5*a+.8)+.012*sin(11*a)-.033*groove+.027
    return [w*r*v,y-.6+shoulder+fall**3*hem*(w/.36),along]
  },([y,w,d,z],a)=>{
    const strand=cos(curl(y,a)), along=z+d*soft(cos(a),.78)
    const shade=.32+.263*strand+.105*sin(7*a+3*y)+.28*smoothstep(y,.17,.91)
    const guard=blend('#352636','#93614a',shade)
    const saddle=smoothstep(y-.69*along**2+.036*strand+.027*cos(7*a),.671,.91)
    return blend(guard,'#dec19b',saddle*.94)
  })
  // Give the tips inertia independently of the animal rolling its shoulders.
  const geometry=fleece.geometry, bent=geometry.clone(), points=bent.attributes.position
  for (let i=0;i<points.count;i++) {
    const y=points.getY(i), z=points.getZ(i)
    const wave=(1-smoothstep(y,-.44,.1))**2
    points.setX(i,points.getX(i)+wave*(.112+.032*sin(10*z)))
    points.setZ(i,z+wave*.039*sin(14*z))
  }
  bent.computeVertexNormals()
  geometry.morphAttributes.position=[points]
  geometry.morphAttributes.normal=[bent.attributes.normal]
}

function muskox() {
  const root=joint(null,'Muskox')
  const body=joint(root,'Shoulders',0,.6,0)
  mantle(body)
  for (const s of sides) for (const front of [false,true]) {
    const foot=shape(root,[
      [0,.022,0,0],[.003,.022,.073,.095],[.032,.02,.083,.096],
      [.066,.014,.078,.08],[.076,.006,.067,.067],[.139,-.009,.062,.068],
      [.21,front?0:-.03,.071,.082],[.292,.002,.092,.113],[.407,0,.115,.133],[.529,0,0,0],
    ],(x,y,z,a)=>{
      if (y<.07) return blend('#322637','#74504a',.27+.37*cos(a)-.56*smoothstep(cos(a),.96,1))
      return blend('#dfbf98','#533332',.09+.85*smoothstep(y+.017*cos(5*a),.14,.26))
    },true,18)
    foot.position.set(s*.167,0,(front ? .298 : -.49)+s*(front ? .033 : -.034))
  }
  const head=joint(body,'OxHead',0,.008,.501)
  shape(head,[
    [-.193,.024,0,0],[-.152,.032,.155,.17],[-.061,.021,.234,.232],
    [.046,.006,.259,.252],[.143,-.014,.238,.248],[.213,-.047,.204,.209],
    [.27,-.097,.169,.16],[.325,-.144,.149,.13],[.389,-.177,.141,.117],
    [.444,-.19,.11,.088],[.467,-.187,0,0],
  ],(x,y,z,a)=>{
    const strand=.11*sin(11*a+14*z)+.068*sin(19*a-11*y)
    const base=blend('#3a2631','#a26946',.42-.18*cos(a)+strand)
    const bridge=smoothstep(z+.058*cos(a)-.55*abs(x),.235,.35)
    const brow=smoothstep(y+.28*z+.13*strand,.088,.153)*smoothstep(z,.107,.209)
    return blend(base,'#f0cc9f',Math.max(.91*bridge,.54*brow))
  },false,36)
  eyes(head,.166,.009,.236,.038,.81)
  for (let i=-2;i<=2;i++) {
    const x=i*.051, y=.094+.016*sin(1.9*i), z=.234-.008*i*i
    shape(head,[
      [y,z+.009,0,0,x-.023],[y+.035,z,.042,.029,x-.006],
      [.186,z-.046,.047,.039,x],[.221,z-.097,0,0,x+.014],
    ],(x,y,z,a)=>blend('#86503d','#d5965c',.51+.14*cos(a)+.17*sin(2*i)),true,14)
  }
  shape(head,[
    [.37,-.168,0,0],[.395,-.169,.119,.078],[.435,-.178,.143,.081],
    [.473,-.179,.119,.066],[.493,-.174,.074,.05],[.503,-.174,0,0],
  ],(x,y,z,a)=>blend('#362533','#85605d',.46-.32*cos(a)),false,24)
  for (const s of sides) {
    horn(head,s)
    oval(head,ink,.075*s,-.162,.491,.03,.018,.01,12).rotation.set(-.18,s*.46,s*.38)
    cord(head,coffee,.006,[[0,-.258,.458],[s*.044,-.26,.452],
      [s*.085,-.25,.44],[s*.122,-.224,.422]])
    const ear=joint(head,`Ear${s}`,s*.213,.063,-.052)
    sewn(ear,[[0,-.034],[.8,-.031],[1,0],[.86,.027],[.65,.031],[.49,.014],[0,.009]],16,
      ([r,d],a)=>[s*.079+.106*r*sin(a),.019-.053*r*cos(a),d],
      ([r,d])=>d<0 ? '#634039' : r>.55 ? '#c79a70' : '#984f42')
    for (let i=0;i<3;i++) {
      const h=.29+.053*sin(i*2), x=s*(.205-.027*i), z=.037+i*.067
      shape(head,[
        [-h,z-.051,0,0,x],[-h+.076,z-.025,.044,.057,x+s*.014],
        [-.093,z,.066,.081,x],[.001,z,0,0,x*.83],
      ],(x,y,z,a)=>blend('#452d36','#956145',.39+.19*cos(a)+.74*y),true,12)
    }
  }
  return root
}

function camelCoat(y) {
  return blend('#f7d396','#d7823b',smoothstep(y,-.177,.021))
}

function camelBack(body) {
  // Broad, rounded crowns rise from the same surface as the saddle.
  const rows=sample([
    [-.478,.012,0,0],[-.454,.012,.082,.095],[-.399,.008,.137,.146],
    [-.308,.006,.168,.166],[-.22,.001,.178,.177],[-.114,-.009,.18,.173],
    [-.012,-.015,.176,.173],[.092,-.012,.166,.17],[.189,-.008,.155,.164],
    [.263,-.014,.121,.137],[.307,-.018,.075,.089],[.332,-.009,0,0],
  ],5)
  const dome=t=>exp(-(.62*t*t+.38*t**4))
  const crest=z=>.231*dome((z+.261)/.106)+.252*dome((z-.055)/.104)
  sewn(body,rows,40,([z,c,w,h],a)=>{
    const rise=smoothstep(-cos(a),.04,1)
    const lift=crest(z)*rise**1.32
    return [(w-.048*lift)*sin(a),c-h*cos(a)+lift,z-.07*lift]
  },([z,c,,h],a)=>{
    const ridge=smoothstep(-cos(a)+.034*sin(61*z+4*a),.64,1)
    const tuft=.08*sin(89*z+5*a)+.06*cos(47*z-7*a)
    return blend(camelCoat(c-h*cos(a)),'#86412c',ridge*(.22+2.7*crest(z)+tuft))
  })
}

function camelLeg(root,s,front) {
  const x=s*.087, z=(front ? .181 : -.339)+s*(front ? .025 : .024)
  const leg=shape(root,[
    [0,.018,0,0],[.004,.019,.035,.055],[.022,.021,.044,.061],[.037,.018,.042,.052],
    [.057,-.005,.031,.03],[.092,-.019,.028,.029],[.141,-.019,.023,.024],
    [.215,front ? -.009 : -.046,.025,.029],[.241,front ? -.006 : -.052,.032,.035],
    [.265,front ? -.011 : -.045,.033,.035],[.31,front ? -.018 : -.02,.033,.043],
    [.376,front ? -.034 : .023,.046,.058],[.454,front ? -.026 : .037,.059,.079],
    [.526,front ? -.023 : .035,.057,.076],[.593,front ? -.022 : .026,.042,.052],[.633,0,0,0],
  ],(x,y,z,a)=>{
    const knee=exp(-(((y-.244)/.025)**2))*smoothstep(cos(a)*(front?1:-1),.35,.78)
    const shin=blend('#f2c285','#c47939',smoothstep(y,.16,.46)+.05*cos(5*a+31*y))
    const coat=blend(shin,camelCoat(y-.52),smoothstep(y,.29,.394))
    return blend(coat,'#79402d',Math.max(.78*knee,1-smoothstep(y,.026,.057)))
  },true,16)
  leg.position.set(x,0,z)
  for (const toe of sides) {
    oval(root,'#cb9967',x+toe*.018,.022,z+.074,.014,.014,.009,8).rotation.y=toe*.48
  }
}

function camelHead(neck) {
  const head=joint(neck,'CamelHead',0,.379,.196)
  shape(head,[
    [-.096,.002,0,0],[-.078,.008,.064,.068],[-.019,.006,.093,.1],
    [.034,.002,.099,.105],[.085,.001,.085,.087],[.121,-.006,.067,.064],
    [.158,-.021,.06,.05],[.195,-.028,.068,.05],[.23,-.037,.071,.044],
    [.257,-.04,.048,.035],[.269,-.047,0,0],
  ],(x,y,z,a)=>{
    const dapple=.045*cos(8*a+41*z)
    const brow=exp(-(((y-.063)/.022)**2+((z-.084)/.042)**2))
    const face=blend('#af522a','#ffbf66',.54-.19*cos(a)+dapple+.49*brow)
    const cheek=smoothstep(z-.27*abs(x)+.081*cos(a),.085,.178)
    return blend(face,'#ffe0a6',cheek)
  },false,28)
  eyes(head,.083,.023,.085,.024,.98,true)
  const jaw=joint(head,'Jaw',0,-.044,.081)
  shape(jaw,[
    [-.03,-.004,0,0],[-.006,-.014,.061,.035],[.055,-.03,.052,.025],
    [.114,-.041,.048,.025],[.146,-.043,.048,.026],[.17,-.041,.037,.02],[.179,-.04,0,0],
  ],(x,y,z,a)=>blend('#e9b576','#ffe1aa',.74-.21*cos(a)),false,22)
  // A Bactrian's soft beard travels with the chewing chin.
  for (let i=-1;i<=1;i++) {
    const x=.021*i
    shape(jaw,[
      [-.105+.016*abs(i),-.018,0,0,x],[-.076,.009,.015,.026,x],
      [-.047,.021,.022,.043,x],[-.017,.015,0,0,x],
    ],(x,y,z,a)=>blend('#8c462c','#d58c43',.69+.17*cos(a)+3*y),true,12)
  }
  for (const s of sides) {
    oval(head,'#efbf84',s*.025,-.056,.249,.038,.03,.022,14).rotation.y=s*.33
    oval(head,coffee,s*.048,-.026,.254,.018,.007,.006,12).rotation.set(-.44,s*.62,-s*.32)
    cord(head,coffee,.0044,[[0,-.078,.262],[s*.03,-.083,.251],
      [s*.052,-.076,.233],[s*.057,-.064,.211],[s*.065,-.045,.185]])
    const ear=joint(head,`Ear${s}`,s*.066,.064,-.026)
    sewn(ear,[[0,-.024],[.72,-.019],[1,-.004],[.95,.011],[.71,.019],[.6,.013],[.37,.002],[0,0]],18,
      ([r,d],a)=>[s*.015+.035*r*sin(a),.037-.055*r*cos(a),d-.013*r*cos(a)],
      ([r,d],a)=>d<0 ? '#bb7438' : r>.63 ? blend('#de9148','#ffdda1',.51-.39*cos(a)) : '#aa5c46')
    ear.rotation.z=-s*.37
  }
  cord(head,'#ac644a',.0033,[[0,-.038,.267],[0,-.058,.268],[0,-.078,.265]],5)
  for (let i=-1;i<=1;i++) {
    const h=.102-.009*abs(i), x=i*.029
    shape(head,[
      [-.035,h-.026,0,0,x],[-.002,h-.002,.024,.022,x],
      [.047,h+.014,.026,.026,x+.007],[.081,h,.019,.02,x+.016],
      [.099,h-.023,0,0,x+.03],
    ],(x,y,z,a)=>blend('#8a402f','#d37b35',.52-.29*cos(a)-.14*i),false,12)
  }
}

function camel() {
  const root=joint(null,'Camel')
  const body=joint(root,'Barrel',0,.52,0)
  camelBack(body)
  for (const s of sides) for (const front of [false,true]) camelLeg(root,s,front)
  const tail=joint(body,'Tail',0,.073,-.442)
  shape(tail,[
    [-.386,-.114,0,0,.036],[-.354,-.099,.023,.021,.025],[-.307,-.088,.03,.026,.016],
    [-.262,-.08,.02,.02,.008],[-.21,-.076,.013,.014,0],[-.127,-.068,.015,.017,0],
    [-.047,-.047,.021,.023,0],[.003,0,.027,.026,0],[.02,.016,0,0,0],
  ],(x,y,z,a)=>blend('#67332c','#e3a351',smoothstep(y+.013*cos(5*a),-.285,-.198)),true,16)

  const neck=joint(body,'Neck',0,-.008,.228)
  shape(neck,[
    [-.14,.029,0,0],[-.116,.065,.073,.083],[-.069,.081,.104,.132],
    [-.005,.102,.115,.166],[.06,.142,.111,.154],[.122,.18,.101,.129],
    [.184,.192,.088,.11],[.247,.18,.079,.093],[.317,.174,.071,.086],
    [.373,.186,.074,.089],[.421,.19,.053,.055],[.442,.195,0,0],
  ],(x,y,z,a)=>{
    const mane=smoothstep(-cos(a)+.046*sin(y*61+3*a),.57,.97)
    const throat=smoothstep(cos(a),.37,1)
    const neck=blend(blend('#d7823b','#f9cb85',throat),'#91482b',mane)
    return blend(camelCoat(y-.008),neck,smoothstep(y+.26*z,.025,.15))
  },true,28)
  for (let i=0;i<6;i++) {
    const y=.12+i*.05, z=.042+.011*i
    shape(neck,[
      [y-.068,z-.034,0,0],[y-.027,z-.015,.032,.029],
      [y+.024,z+.022,.043,.036],[y+.052,z+.043,0,0],
    ],(x,y,z,a)=>blend('#82402d','#b86831',.41+.27*sin(i*2)+.17*cos(a)),true,12)
  }
  camelHead(neck)
  return root
}

await exportModel('muskox',muskox)
await exportModel('camel',camel)
