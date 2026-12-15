import { MathUtils } from 'three'
import { blend, cord, exportModel, joint, oval, sewn, soft } from './models.mjs'

const { sin, cos, PI } = Math
const { smoothstep } = MathUtils
const sides=[-1,1]
const chestnut='#a4512d', copper='#d57b40', maple='#efb774', cocoa='#63332a', ink='#281b23'

function coat(parent,rows,shade) {
  sewn(parent,rows,28,([y,z,w,d],a)=>[w*sin(a),y,z+d*cos(a)],([y],a)=>{
    const grain=.069*cos(13*a+11*y)+.07*sin(9*a-8*y)
    return shade(y,cos(a),grain)
  })
}

function body(back) {
  coat(back,[
    [.018,-.12,0,0],[.027,-.12,.18,.212],[.062,-.126,.264,.302],
    [.123,-.119,.327,.361],[.205,-.108,.352,.388],[.292,-.094,.347,.381],
    [.384,-.07,.314,.348],[.47,-.039,.268,.302],[.554,-.012,.217,.234],
    [.628,.023,.147,.164],[.678,.044,0,0],
  ],(y,front,grain)=>{
    const fur=blend('#733729',chestnut,.35+y+grain+.3*front)
    return blend(fur,maple,smoothstep(front+grain*.5,.69,1)*.86)
  })
}

function foot(root,s) {
  oval(root,'#91462b',s*.261,.181,-.062,.154,.174,.213,14).rotation.x=-.35
  const foot=sewn(root,[
    [-.111,.07,0,0],[-.083,.068,.058,.05],[0,.061,.092,.061],
    [.088,.053,.105,.053],[.15,.049,.111,.049],[.197,.044,.099,.042],
    [.22,.04,.074,.031],[.228,.04,0,0],
  ],16,([z,y,w,h],a)=>{
    const toe=smoothstep(z,.1,.21)*cos(10*sin(a))
    return [w*sin(a),y-h*cos(a)+.005*toe,z+.012*toe]
  },([z],a)=>blend('#502c26','#a35b3e',.28-.22*cos(a)+.17*cos(10*sin(a))+z))
  foot.position.set(s*.24,0,.108)
  foot.rotation.y=.29*s
}

function eye(head,s) {
  const eye=joint(head,`Eye${s}`,s*.168,.127,.295)
  eye.rotation.y=s*.52
  eye.rotation.x=-.12
  sewn(eye,[
    [.072,-.034],[.069,-.007],[.062,.005],[.054,.009],
    [.052,.013],[.045,.021],[.038,.025],[.026,.029],[0,.031],
  ],16,([r,z],a)=>[r*sin(a),-1.08*r*cos(a),z],([r],a)=>{
    if (r>=.054) return blend(cocoa,maple,.48+.42*cos(a))
    return r===.045 ? blend(ink,'#bf6c34',.51+.47*cos(a)) : ink
  })
  oval(eye,'#fff9ec',-.013,.017,.029,.013,.013,.006,7)
  oval(eye,'#ffefc6',.017,-.016,.028,.005,.005,.004,5)
}

function face(head) {
  coat(head,[
    [-.19,.067,0,0],[-.176,.079,.137,.14],[-.146,.084,.217,.207],
    [-.096,.085,.276,.252],[-.032,.077,.314,.275],[.034,.067,.322,.283],
    [.096,.058,.308,.283],[.157,.052,.291,.273],[.211,.045,.263,.246],
    [.26,.039,.218,.204],[.301,.035,.157,.153],[.326,.032,.09,.09],[.337,.03,0,0],
  ],(y,front,grain)=>{
    const fur=blend('#843923',copper,.43+.55*y+.14*front+grain)
    return blend(fur,maple,.84*smoothstep(.45*front-2.4*y+.42*grain,.18,.76))
  })
  for (const s of sides) {
    const ear=sewn(head,[
      [0,-.05,cocoa],[.054,-.038,cocoa],[.082,-.012,chestnut],[.084,.011,copper],
      [.074,.03,'#da8750'],[.059,.035,cocoa],[.048,.025,'#7e3930'],[0,.015,'#eb8f67'],
    ],16,([r,z],a)=>[r*sin(a),-r*cos(a),z],row=>row[2])
    ear.position.set(s*.228,.275,.015)
    ear.rotation.y=.41*s
    eye(head,s)
  }

  // Two soft, swept tips break the silhouette between the ears.
  for (const [x,h] of [[-.035,.062],[.032,.044]]) {
    sewn(head,[0,.35,.62,.84,1],10,(t,a)=>[
      x+.057*t*t+.059*(1-t*t)*sin(a),.297+h*t,.071+.062*(1-t)*cos(a)-.046*t,
    ],t=>blend('#a9512c','#de8a46',t))
  }

  oval(head,'#492225',0,-.077,.345,.111,.061,.045,12)
  for (const s of sides) {
    sewn(head,[
      [-.163,0,0],[-.163,.022,.012],[-.159,.03,.017],[-.145,.031,.019],
      [-.07,.033,.02],[-.05,.03,.016],[-.04,0,0],
    ],10,([y,w,d],a)=>[s*.038+w*soft(sin(a),.52),y,.388+d*soft(cos(a),.46)+.08*y],
      ([y])=>blend('#fff7d7','#d49556',smoothstep(y,-.126,-.056)))
    const cheek=oval(head,'#f5c584',.087*s,-.008,.315,.125,.094,.105,14)
    cheek.rotation.z=.11*s
    cord(head,cocoa,.007,[[s*.033,-.08,.38],[s*.087,-.091,.36],
      [s*.136,-.081,.347],[s*.16,-.063,.345]],7)
    for (const [x,y,z] of [[.112,.003,.417],[.152,-.014,.402],[.117,-.032,.411]]) {
      oval(head,'#a45632',s*x,y,z,.009,.009,.009,5)
    }
  }
  sewn(head,[
    [.376,.064,0,0],[.391,.064,.071,.047],[.419,.063,.077,.048],
    [.443,.064,.063,.038],[.455,.067,.037,.022],[.46,.068,0,0],
  ],16,([z,y,w,h],a)=>[w*sin(a)*(1-.23*cos(a)),y-h*cos(a),z],
    ([z],a)=>blend(ink,'#684033',.38-.33*cos(a)-.18*smoothstep(z,.42,.46)))
}

function twig(arms) {
  for (const s of sides) {
    sewn(arms,[
      [.016,.005,.208,.066],[.088,-.034,.238,.081],[.185,-.104,.242,.073],
      [.25,-.128,.22,.066],[.301,-.13,.192,.071],[.338,-.119,.177,.072],
      [.382,-.098,.17,.063],[.41,-.079,.168,.044],[.421,-.074,.168,0],
    ],14,([z,y,x,r],a)=>[s*x+r*sin(a),y-r*cos(a),z],
      ([z],a)=>blend(chestnut,cocoa,smoothstep(z,.17,.34)+.15*cos(a)))
    for (const offset of [-1,0,1]) {
      oval(arms,'#7b402d',s*.172+.034*offset,-.066,.39,.024,.045,.031,7).rotation.x=-.55
    }
  }
  const stick=joint(arms,'Sprig',0,-.102,.356)
  stick.rotation.z=.073
  sewn(stick,[
    [-.363,0],[-.362,.027],[-.356,.033],[-.29,.035],[-.23,.029],[-.085,.03],
    [.085,.029],[.218,.027],[.27,.028],[.308,.021],[.377,.017],[.402,0],
  ],10,([x,r],a)=>[x,.018*sin(13*x)*smoothstep(Math.abs(x),.17,.32)+r*sin(a),-r*cos(a)],
    ([x],a)=>x<-.358 ? '#ffd592' : blend('#96512b','#e39b4f',.47+.31*sin(a)+.19*sin(4*a)))
  cord(stick,'#a46331',.013,[[.256,0,0],[.31,.032,-.012],[.348,.094,-.021]],4)
  for (const [x,y,angle,color] of [[.311,.039,-.44,'#86bd3d'],[.36,-.012,-1.83,'#57a33d']]) {
    const leaf=sewn(stick,[[0,0],[.25,.038],[.53,.05],[.78,.034],[1,0]],8,
      ([t,w],a)=>[w*sin(a),.16*t,.34*w*cos(a)+.059*t*t],
      ([t],a)=>blend(color,'#dbed61',.28*t+.43*cos(a)**8))
    leaf.position.set(x,y,-.015)
    leaf.rotation.z=angle
  }
}

function paddle(tail) {
  // More samples across the top than the underside, with interlocking
  // diamonds pressed into the paddle rather than separate scale meshes.
  const rows=Array.from({length:29},(_,i)=>i/28)
  function profile(t,a) {
    const top=a>=PI/3 && a<=5*PI/3
    const u=top ? (1-a/PI)*1.5 : sin(1.5*(a>PI ? a-2*PI : a))
    const w=(.085+.16*sin(PI*t)**.77)*smoothstep(t,0,.11)**.36
    const relief=top ? Math.abs(sin(PI*(2*u+3.5*t))*sin(PI*(2*u-3.5*t))) : 0
    const h=(.045+.036*t**6+.011*relief)*smoothstep(t,0,.12)**.4
    return [u*w,-.058*(1-t*t)+(top ? 1 : -1)*h*(1-u*u)**.46,.805*(t-1),relief]
  }
  sewn(tail,rows,24,(t,a)=>profile(t,a).slice(0,3),
    (t,a)=>blend('#44272a','#9b624c',.16+.66*profile(t,a)[3]-.14*cos(a)))
}

await exportModel('beaver',()=>{
  const root=joint(null,'Beaver')
  const back=joint(root,'BeaverBack')
  body(back)
  for (const s of sides) foot(root,s)
  face(joint(back,'BeaverHead',0,.635,.105))
  twig(joint(back,'BeaverArms',0,.418,.095))
  paddle(joint(root,'Paddle',0,.124,-.347))
  return root
})
