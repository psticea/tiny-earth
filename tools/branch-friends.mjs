import { MathUtils } from 'three'
import { blend, cord, exportModel, joint, oval, sewn, soft, sprig, storyEye } from './models.mjs'

const {sin,cos,PI,abs}=Math
const sides=[-1,1], ink='#222030', bone='#fff6de', amber='#ffad24'

// Rounded cross sections from the nape to the nose.
function coat(parent,rows,dye,power=1,n=28) {
  return sewn(parent,rows,n,([z,y,w,h],a)=>[w*soft(sin(a),power),y-h*soft(cos(a),power),z],dye)
}

function puffin() {
  const root=joint(null,'Puffin'), body=joint(root,'Plumage',0,.36,0)
  const navy='#182033', slate='#43526a', coral='#f64e20'
  coat(body,[
    [-.389,-.135,0,0],[-.34,-.114,.128,.102],[-.27,-.071,.193,.167],
    [-.18,-.033,.229,.211],[-.09,.008,.252,.255],[0,.041,.253,.289],
    [.09,.065,.242,.304],[.17,.079,.209,.263],[.24,.082,.153,.192],
    [.284,.071,.084,.113],[.3,.064,0,0],
  ],([z],a)=>blend(blend(navy,slate,.33+.14*cos(9*a)),bone,
    MathUtils.smoothstep(cos(a)+1.77*z,-.3,-.13)),1,38)
  for (const s of sides) {
    oval(body,navy,s*.047,-.116,-.349,.088,.033,.167).rotation.x=-.19
    const wing=joint(body,`Wing${s}`,s*.207,.158,.008)
    oval(wing,navy,0,-.096,-.146,.067,.159,.251,18).rotation.x=-.59
    for(let i=0;i<6;i++) {
      const feather=oval(wing,blend(slate,navy,i/6),s*(.044-.005*i),-.098-.028*i,
        -.239+.027*i,.025,.046,.215-.012*i,10)
      feather.rotation.x=-.41-.074*i
    }
    const foot=joint(root,`Web${s}`,s*.118,0,.006)
    foot.rotation.y=s*.24
    oval(foot,coral,0,.112,-.045,.044,.108,.038).rotation.x=-.48
    // A scalloped web with three raised toes.
    sewn(foot,[[0,.034,.052],[.018,.049,.057],[.032,.039,.049],[.041,0,0]],30,
      ([y,h,w],a)=>{
        const fan=1+.48*cos(a), scallop=.021*cos(8*a)
        return [2*w*fan*sin(a),y,.068+h*(2.71+scallop*16)*cos(a)]
      },([y])=>blend('#dd4019',amber,y*19))
    for(const i of [-1,0,1]) {
      const toe=oval(foot,'#ff7a19',i*.05,.029,.091,.026,.024,i?.121:.144,10)
      toe.rotation.y=i*.41
      oval(foot,navy,i*.099,.022,i?.191:.227,.012,.011,.021,8).rotation.y=i*.41
    }
  }
  const head=joint(body,'PuffinHead',0,.335,.073)
  oval(head,navy,0,.046,0,.259,.253,.247,32)
  for(const s of sides) {
    const cheek=oval(head,'#fff7e5',s*.121,.038,.088,.146,.18,.184,22)
    cheek.rotation.set(.09,s*.27,-s*.25)
    oval(head,navy,s*.176,.084,.249,.056,.064,.021,16).rotation.y=s*.58
    cord(head,navy,.011,[[s*.181,.06,.26],[s*.194,.023,.249],[s*.201,.004,.239]],5)
    storyEye(head,s,.188,.084,.262,.037,.59,coral)
    oval(head,amber,s*.103,-.018,.236,.034,.035,.033)
  }
  // In breeding plumage the tall bill has a blue base and curved yellow ridges.
  const bill=[
    [.192,.023,.099,.107,amber],[.236,.035,.108,.139,amber],[.248,.036,.108,.14,'#ffd151'],
    [.254,.035,.103,.136,'#384867'],[.312,.027,.092,.121,'#506586'],
    [.317,.025,.094,.121,amber],[.329,.023,.094,.12,amber],[.338,.019,.089,.114,coral],
    [.384,-.001,.078,.098,coral],[.39,-.003,.08,.097,'#ffba29'],
    [.399,-.007,.077,.093,amber],[.407,-.011,.073,.09,coral],
    [.461,-.041,.053,.065,coral],[.494,-.064,.032,.042,coral],[.512,-.092,0,0,'#d2331f'],
  ]
  sewn(head,bill,22,([z,y,w,h],a)=>[w*sin(a),y-h*cos(a),z-.23*h*cos(a)**2],
    ([,,,,c],a)=>blend(c,'#872233',.27*cos(a)))
  for(const s of sides) {
    cord(head,'#8a3228',.005,[[s*.105,-.02,.247],[s*.094,-.045,.323],
      [s*.077,-.065,.392],[s*.053,-.077,.464],[s*.016,-.089,.505]],10)
  }
  const catchFish=joint(head,'Catch',0,-.052,.365)
  catchFish.scale.setScalar(.001)
  for(const i of [-1,0,1]) {
    const fish=joint(catchFish,`SandEel${i}`,0,-.009*i,.054*i)
    fish.rotation.y=i*.092
    const size=1-.14*i
    sewn(fish,[[-.222,0],[-.205,.021],[-.179,.027],[-.11,.026],[0,.023],[.104,.018],[.167,.009],[.21,.027]],9,
      ([u,r],a)=>[size*u,-r*sin(a)-2.58*u*u,r*cos(a)],
      (_,a)=>blend('#267199','#e3f8eb',.55+.47*sin(a)))
    oval(fish,ink,-.19*size,-.084,.021,.009,.009,.009,6)
  }
  return root
}

function capybara() {
  const root=joint(null,'Capybara'), back=joint(root,'Back',0,.382,0)
  const bark='#60382e', caramel='#c3874e', wheat='#e9b470'
  const fur=([z],a)=>blend(bark,caramel,.58-.3*cos(a)+.09*sin(17*a+14*z)+.058*cos(8*a-31*z))
  coat(back,[
    [-.627,.02,0,0],[-.606,.01,.116,.136],[-.545,0,.218,.234],[-.443,0,.29,.301],
    [-.293,.006,.324,.33],[-.12,0,.335,.322],[.039,0,.329,.304],[.186,.013,.317,.293],
    [.302,.045,.283,.271],[.403,.083,.209,.213],[.479,.116,.09,.127],[.51,.137,0,0],
  ],fur,.89,42)
  for(const s of sides) {
    for(const z of [-.33,.227]) {
      oval(root,'#945836',s*.2,.227,z,.111,.189,.132,16)
      oval(root,bark,s*.199,.084,z+.046,.086,.084,.114)
      for(let j=-1;j<=1;j++) oval(root,'#52342d',s*.2+j*.041,.042,z+.124,.03,.036,.075,9).rotation.y=j*.23
    }
    for(let i=0;i<25;i++) {
      const z=-.396+.025*i,y=.128+.07*sin(i*7)+.046*sin(i*31)
      const x=.33-.247*(z+.11)**2-1.27*y*y
      oval(back,i%3?'#ae6c38':'#d39553',s*x,y,z,.013,.008,.044,8).rotation.x=-.37
    }
  }
  const head=joint(back,'CapyHead',0,.124,.29)
  coat(head,[
    [-.1,.025,0,0],[-.07,.061,.161,.163],[0,.073,.221,.228],[.104,.079,.248,.249],
    [.227,.07,.257,.242],[.315,.057,.241,.222],[.393,.034,.224,.197],
    [.469,.019,.209,.172],[.53,.01,.181,.153],[.559,.012,.133,.12],[.575,.011,0,0],
  ],([z],a)=>blend(fur([z],a),bark,MathUtils.smoothstep(z,.32,.56)*.91),.7,36)
  for(const s of sides) {
    const ear=joint(head,`Ear${s}`,s*.18,.234,.055)
    ear.rotation.y=.55*s
    oval(ear,bark,0,.03,0,.064,.079,.041,14).rotation.z=-s*.25
    oval(ear,'#db9868',0,.033,.017,.048,.061,.03).rotation.z=-s*.25
    oval(ear,'#834439',0,.034,.023,.035,.045,.031)
    storyEye(head,s,.233,.168,.302,.043,1.10,wheat)
    oval(head,'#432629',s*.097,.079,.55,.046,.034,.024).rotation.y=.35*s
    oval(head,ink,s*.096,.081,.57,.026,.018,.009).rotation.y=.35*s
    cord(head,'#41262a',.007,[[0,-.067,.569],[s*.067,-.074,.56],[s*.129,-.064,.544],[s*.159,-.05,.531]])
    for(const k of [-1,0,1]) {
      cord(head,'#e4b586',.0028,[[s*.139,-.019+.022*k,.536],[s*.22,-.017+.041*k,.554],
        [s*(.298+.013*k),-.055+.065*k,.534]],5)
    }
  }
  cord(head,'#48252a',.005,[[0,.032,.576],[0,-.04,.574],[0,-.069,.566]],4)
  const jaw=joint(head,'Jaw',0,-.094,.34)
  oval(jaw,'#885239',0,-.002,.057,.174,.085,.156,18)
  const grass=joint(jaw,'Grass',-.034,.019,.211)
  grass.scale.setScalar(.001)
  for(let i=0;i<5;i++) {
    const blade=oval(grass,i%2?'#65932c':'#aacc3b',-.121,.052-.05*i,.036+i*.022,.018,.023,.176,9)
    blade.rotation.set(0,-1.23+i*.124,-.44+i*.294,'ZXY')
  }
  const bird=joint(back,'Perch',0,.329,-.255)
  bird.rotation.y=-.57
  for(const s of sides) {
    cord(bird,bark,.009,[[s*.036,.064,.009],[s*.033,.003,0],[s*.033,0,.034]],4)
    oval(bird,'#216382',s*.026,.091,-.114,.033,.019,.105,9).rotation.x=.31
    const wing=joint(bird,`Flutter${s}`,s*.061,.137,0)
    oval(wing,'#2497a1',0,-.019,-.03,.033,.064,.119).rotation.x=-.38
    oval(wing,'#75d4c4',s*.017,-.003,-.019,.018,.03,.078).rotation.x=-.32
  }
  oval(bird,'#ffbe3b',0,.097,.005,.085,.084,.115,16)
  oval(bird,'#2b8d98',0,.18,.066,.077,.075,.077,16)
  oval(bird,bone,0,.154,.103,.069,.044,.05)
  oval(bird,'#e87929',0,.17,.15,.029,.019,.057)
  for(const s of sides) {
    oval(bird,ink,s*.054,.195,.118,.016,.017,.015,9)
    oval(bird,bone,s*.055,.2,.131,.005,.005,.004,6)
  }
  return root
}

function orangutan() {
  const root=joint(null,'Borneo')
  const rust='#952f13', apricot='#ff8f31', ginger='#db5116', skin='#643730'
  const wood='#73412b', moss='#3a763d', lime='#aed64b'
  sewn(root,[[0,.107,-.362],[.04,.075,-.365],[.15,.062,-.388],[.39,.048,-.43],
    [.58,.045,-.404],[.75,.036,-.433],[.94,.016,-.374]],13,
    ([y,r,x],a)=>[x+r*sin(a),y,-.128+r*cos(a)],([y],a)=>blend(wood,'#ac7844',.38+.31*sin(5*a+y*11)))
  for(const i of [-1,0,1]) {
    cord(root,wood,.031,[[-.376,.109,-.128],[-.364+.053*i,.047,-.08],[-.33+.106*i,.026,.042]],6)
    sprig(root,[-.334,.054,-.029],.9*i,.153,.042,.067,moss,lime)
  }
  cord(root,wood,.035,[[-.418,.682,-.131],[-.28,.825,-.03],[-.112,.814,0],[.099,.85,-.02],[.302,.858,0],[.45,.932,.022]],17)
  for(const s of sides) {
    cord(root,wood,.022,[[s*.198,.837,0],[s*.309,.863,.072],[s*.408,s===1?.932:.885,.152]],7)
    sprig(root,[s*.408,s===1?.932:.885,.152],s*.59,.118,.032,.084,moss,lime)
  }
  cord(root,wood,.021,[[-.398,.416,-.116],[-.36,.6,.13],[-.408,.73,.195]],8)
  cord(root,wood,.019,[[.06,.847,-.017],[.188,.94,-.072],[.255,1,-.126]],7)
  for(const [x,y,z,ang] of [[-.38,.925,-.13,1.1],[-.32,.85,-.035,-.69],[-.41,.723,.193,.59],
    [.397,.91,.013,1.48],[.401,.91,.013,-1.5],[.25,.995,-.123,.4],[.21,.974,-.09,-1.17]]) {
    sprig(root,[x,y,z],ang,.194,.064,.099,moss,lime)
    sprig(root,[x,y+.013,z],ang+.51,.131,.041,.019,'#609b36','#d3df5f')
  }
  for(const i of [-1,0,1]) {
    const x=-.398+i*.042,y=.604+i*.037,z=.225+i*.021
    cord(root,moss,.005,[[-.407,.732,.191],[x,y+.048,z],[x,y,z]],5)
    oval(root,i===0?'#ffb224':'#f8761c',x,y,z,.042,.052,.044)
    oval(root,'#ffdc66',x-.015,y+.021,z+.033,.01,.015,.007,7)
  }
  const fur=([y],a)=>blend(rust,apricot,.52+.17*sin(11*a+y*16)+.12*cos(a*7-y*11)+y)
  function lock(parent,x,y,z,l,w,slant,shade=ginger) {
    const mesh=sewn(parent,[[-1,0],[-.72,.56],[-.3,.93],[0,1],[.43,.73],[.57,0]],12,
      ([t,r],a)=>[w*r*sin(a),l*t,w*(r*cos(a)+.36*t*t)],
      ([t],a)=>blend(shade,apricot,.24-.27*t+.17*cos(a*3)))
    mesh.position.set(x,y,z)
    mesh.rotation.z=slant
  }
  const body=joint(root,'Swing',0,.405,.049)
  oval(body,rust,0,-.021,0,.177,.205,.148,24)
  oval(body,'#ad401e',0,-.023,.046,.149,.167,.125,20)
  for(let i=0;i<19;i++) {
    const a=2*PI*i/19
    lock(body,.155*sin(a),.015+.029*sin(i*5),.123*cos(a),.13+.029*cos(4*i),.046,.26*sin(a)+.115*cos(i*11),rust)
  }
  const head=joint(body,'ApeHead',0,.164,.067)
  oval(head,ginger,0,.016,0,.18,.177,.161,24)
  for(const s of sides) {
    for(let i=0;i<6;i++) {
      const a=i*.42
      lock(head,s*(.161-.012*cos(a)),.06-.025*i,.096*cos(a),.106,.044,s*(.28-.08*i))
    }
    oval(head,skin,s*.177,-.004,.081,.039,.051,.03)
    oval(head,'#c57449',s*.179,-.002,.094,.027,.036,.025)
    oval(head,skin,s*.056,.028,.105,.093,.105,.061,18)
    storyEye(head,s,.066,.035,.163,.033,.23,'#ecaf74')
    cord(head,'#a15b3b',.013,[[s*.016,.082,.157],[s*.065,.099,.155],[s*.115,.08,.133]],8)
    for(let i=0;i<3;i++) lock(head,s*(.02+.039*i),.153-.012*i,.044,.065-.007*i,.039,2.66-s*i*.16)
    const leg=joint(body,`Leg${s}`,s*.098,-.124,0)
    oval(leg,ginger,s*.027,-.028,.055,.075,.082,.122,16).rotation.x=-.44
    oval(leg,rust,s*.011,-.093,.128,.057,.094,.057,14).rotation.z=-s*.31
    oval(leg,skin,0,-.148,.146,.062,.062,.046)
    for(let i=0;i<4;i++) oval(leg,'#91513b',s*(.028*i-.044),-.118,.18,.017,.048,.019,8).rotation.z=-s*.21
    const arm=joint(root,`Arm${s}`,s*.131,.483,.03)
    arm.rotation.z=-s*.31
    sewn(arm,[[0,.058],[.053,.076],[.142,.063],[.195,.053],[.252,.059],[.32,.049],[.36,.037]],21,
      ([y,r],a)=>[r*sin(a),y,r*cos(a)-.038*sin(PI*y/.36)],fur)
    for(let i=0;i<6;i++) lock(arm,s*.048,.073+i*.041,.029*sin(i*4)-.019,.069,.03,.25*s,rust)
    const hand=joint(root,`Hand${s}`,s*.246,s===1?.854:.824,0)
    oval(hand,skin,0,-.019,.014,.051,.053,.04)
    for(let i=-1.5;i<2;i++) {
      cord(hand,'#814635',.012,[[i*.022,-.031,.033],[i*.022,.022,.041],
        [i*.022,.045,.008],[i*.022,.024,-.033]],7)
    }
    oval(hand,skin,-s*.044,-.015,.033,.023,.016,.04)
  }
  oval(head,'#b87250',0,-.056,.162,.111,.077,.067,22)
  oval(head,'#854833',0,-.005,.197,.058,.032,.031,16)
  for(const s of sides) oval(head,'#382126',s*.021,-.008,.222,.013,.008,.008,9).rotation.z=s*.39
  cord(head,'#4b2726',.005,[[-.073,-.055,.21],[-.042,-.07,.223],[0,-.074,.228],
    [.042,-.07,.223],[.073,-.055,.21]],12)
  const leaf=joint(root,'Parasol',-.235,.77,.19)
  leaf.scale.setScalar(.001)
  cord(leaf,moss,.011,[[0,0,0],[-.035,.19,-.024],[.018,.298,-.047],[.15,.36,-.1],[.296,.362,-.161],[.473,.296,-.234]],17)
  const rows=Array.from({length:19},(_,i)=>i/18)
  const blade=sewn(leaf,rows,18,(t,a)=>{
    const w=sin(PI*t)**.68
    return [.565*t,.172+.092*w-.102*t*t+w*(.019*cos(a)-.096*abs(sin(a))),.25*w*sin(a)]
  },(t,a)=>blend('#237442','#badd43',.46+.23*cos(a)+.19*cos(36*t+3*abs(sin(a)))))
  blade.position.set(.018,.126,-.047)
  blade.rotation.y=.39
  for(const s of sides) for(let i=1;i<=4;i++) {
    const t=.152*i
    const vein=cord(leaf,'#acd64f',.004,[[.565*t,.191+.092*sin(PI*t)**.68-.102*t*t,0],
      [.565*t+.07,.147+.092*sin(PI*(t+.12))**.68-.102*(t+.12)**2,.093*s],
      [.565*t+.128,.099-.102*(t+.22)**2+.092*sin(PI*(t+.22))**.68,.197*s*sin(PI*(t+.22))**.68]],7)
    vein.position.copy(blade.position)
    vein.rotation.copy(blade.rotation)
  }
  return root
}

for(const [name,build] of Object.entries({puffin,orangutan,capybara})) {
  if (!process.argv[2] || process.argv[2]===name) await exportModel(name,build)
}
