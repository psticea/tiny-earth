import { CatmullRomCurve3, MathUtils, PlaneGeometry, Vector3 } from 'three'
import { blend, cord, exportModel, joint, oval, part, sewn } from './models.mjs'

const { sin, cos, PI } = Math
const { smoothstep } = MathUtils
const sides = [-1,1]
const coffee='#54332d', chestnut='#98603c', honey='#ca9056', oat='#ecc289'

// The same section curve guides the plumage and the long, loose locks on top.
// Each station is [z, centre y, width radius, height radius].
function plumage(parent, rows, count, dye) {
  const curve=new CatmullRomCurve3(rows.map(([z,y,w])=>new Vector3(z,y,w)))
  const depth=new CatmullRomCurve3(rows.map(([z,y,,h])=>new Vector3(z,y,h)))
  function surface(t,a,r=0) {
    const {x:z,y,z:w}=curve.getPoint(t)
    return [(w+r)*sin(a),y-(depth.getPoint(t).z+r)*cos(a),z]
  }
  const rings=Array.from({length:2*rows.length-1},(_,i)=>i/(2*rows.length-2))
  sewn(parent,rings,count,(t,a)=>surface(t,a),dye)

  // Tuck the roots under the next row; lift and lighten just the tips.
  return (start,end,angle,sweep,width,lift,light) => {
    const feather=new PlaneGeometry(1,1,4,6)
    const colors=[]
    for (let i=0;i<35;i++) {
      const u=1-Math.floor(i/5)/6, v=(i%5-2)/2
      const t=start+(end-start)*u
      const a=angle+sweep*(1-u)**1.45+width*v*(.28+.72*sin(PI*u))
      const r=lift*(1.29*sin(PI*u)**.64-1.05*v*v-.28-.39*u)
      feather.attributes.position.setXYZ(i,...surface(t,a,r))
      colors.push(blend(dye(t,a),light,(1-u)*(.63-.4*v*v)))
    }
    feather.computeVertexNormals()
    part(parent,feather,i=>colors[i],0,0,0)
  }
}

function body(back) {
  const lock=plumage(back,[
    [-.63,-.056,0,0],[-.619,-.049,.11,.096],[-.579,-.031,.199,.184],
    [-.509,-.011,.283,.266],[-.417,.011,.343,.32],[-.31,.027,.378,.352],
    [-.192,.035,.387,.36],[-.066,.038,.37,.351],[.054,.044,.338,.323],
    [.156,.057,.298,.288],[.24,.081,.26,.263],[.318,.108,.226,.242],
    [.383,.136,.194,.22],[.443,.153,.15,.163],[.518,.164,0,0],
  ],44,(t,a)=>{
    const streak=.142*sin(12*a+8*t)+.105*cos(17*a-6*t)
    const mantle=blend(coffee,chestnut,.59-.26*cos(a)+streak)
    return blend(mantle,honey,smoothstep(t+.22*cos(a)+.38*streak,.52,1.15)*.84)
  })
  for (let j=0;j<5;j++) {
    for (let i=-6;i<=6;i++) {
      const k=i+11*j
      const a=PI+.307*i+.147*(j%2)+.035*sin(k*7)
      const t=.09+j*.124+.034*sin(2.3*k)+.022*cos(a)
      lock(t,t+.244+.029*cos(k),a,-.26*sin(a),.169,.017+.004*sin(k*5),
        [chestnut,honey,'#6a402e','#b47948'][Math.abs(k)%4])
    }
  }
}

function face(head) {
  const lock=plumage(head,[
    [-.164,.02,0,0],[-.125,.024,.114,.137],[-.059,.055,.181,.181],
    [.02,.081,.207,.205],[.102,.099,.203,.21],[.175,.101,.19,.2],
    [.238,.092,.162,.173],[.278,.078,.123,.137],[.31,.064,.078,.086],
    [.326,.056,0,0],
  ],32,(t,a)=>{
    const cheek=.075*sin(12*a-7*t)+.07*cos(7*a+5*t)
    const brow=blend(coffee,'#aa7146',.64-.26*cos(a)+cheek)
    return blend(brow,blend(honey,oat,t),smoothstep(cos(a)+cheek,-.17,.89)*.93)
  })
  for (let i=-5;i<=5;i++) {
    const a=PI+.32*i
    lock(.15+.036*sin(4*i),.51,a,-.21*sin(a),.172,.008,i%2 ? honey : chestnut)
  }

  for (const s of sides) {
    const eye=joint(head,`Eye${s}`,s*.131,.115,.254)
    eye.rotation.y=s*.9
    const ink='#1d1721'
    sewn(eye,[[0,-.036],[.05,-.014],[.046,0],[.038,.006],[.037,.009],
      [.032,.016],[.026,.019],[.022,.021],[0,.024]],20,
      ([w,d],a)=>[w*sin(a),-w*cos(a),d],
      ([w],a)=>w>=.038 ? blend(chestnut,oat,.54+.35*cos(a))
        : w===.032 ? blend(ink,'#ac6337',.58+.39*cos(a)) : ink)
    oval(eye,'#fff9e4',-.009,.011,.021,.009,.009,.005,8)
    oval(eye,'#ffe5bb',.01,-.014,.019,.0035,.0035,.003,6)
  }
}

function bill(head) {
  // A pale, slightly downcurved bill with a dark cutting edge and nostrils
  // near the tip, rather than at the base as on most other birds.
  const rows=[
    [.273,.088,.044,.049],[.314,.06,.059,.062],[.35,.036,.049,.05],
    [.402,-.005,.039,.039],[.506,-.093,.03,.031],[.61,-.183,.024,.027],
    [.674,-.248,.021,.024],[.712,-.292,.018,.023],[.732,-.317,.012,.015],
    [.737,-.327,0,0],
  ]
  sewn(head,rows,20,([z,y,w,h],a)=>[w*sin(a),y-h*cos(a),z],
    ([z],a)=>blend('#bd7550','#fff0b8',.48+.36*smoothstep(z,.29,.48)-.25*cos(a)))
  for (const s of sides) {
    cord(head,'#a76641',.003,rows.slice(0,-1).map(([z,y,w,h])=>[s*w,y-.1*h,z]),13)
    oval(head,'#986043',s*.017,-.284,.703,.004,.0048,.011,8).rotation.x=.9
    for (let i=0;i<3;i++) {
      cord(head,'#cf9965',.0027,[[s*.058,.051,.304],[s*.084,.049-.019*i,.345],
        [s*(.134-.012*i),.047-.038*i,.386+.018*i]],5)
    }
  }
}

function leg(root,s) {
  const foot=joint(root,`KiwiLeg${s}`,s*.158,0,-.067+.031*s)
  const bark='#774936', amber='#d39a63'
  oval(foot,'#784832',0,.313,-.027,.092,.129,.111,16).rotation.x=.5
  sewn(foot,[
    [0,.012,.022,.045],[.013,.016,.051,.071],[.046,.009,.059,.068],
    [.077,-.003,.049,.055],[.118,-.036,.04,.04],[.18,-.081,.047,.046],
    [.2,-.081,.053,.046],[.239,-.06,.049,.051],[.296,-.021,.068,.078],
    [.344,.005,.09,.113],[.421,.022,.084,.094],
  ],16,([y,z,w,d],a)=>[w*sin(a),y,z+d*cos(a)],
    ([y],a)=>blend(bark,amber,.24+.32*cos(a)+.17*sin(82*y)-smoothstep(y,.17,.26)))
  for (const i of [-1,0,1,2]) {
    const rear=i===2, length=rear ? .108 : i ? .204 : .248
    const toe=sewn(foot,[
      [0,.035,.032,.03],[.26,.031,.032,.031],[.43,.023,.025,.023],
      [.63,.025,.024,.025],[.76,.021,.018,.019],[.84,.024,.016,.016],
      [.93,.021,.012,.011],[1,.008,0,0],
    ],9,([t,y,w,h],a)=>[w*sin(a),y-h*cos(a),t*length],
      ([t],a)=>t>=.84 ? blend('#95694c','#ecd39c',.56-.38*cos(a))
        : blend(bark,amber,.46-.36*cos(a)+.13*sin(23*t)))
    toe.rotation.y=rear ? PI-.24*s : .635*i+.105*s
  }
}

await exportModel('kiwi',()=>{
  const root=joint(null,'Kiwi')
  const back=joint(root,'KiwiBack',0,.52,0)
  const head=joint(back,'KiwiHead',0,.17,.317)
  body(back)
  face(head)
  bill(head)
  for (const s of sides) leg(root,s)
  return root
})
