import { joint, oval, cord, sewn, blend, exportModel, storyEye } from './models.mjs'
import { MathUtils } from 'three'

const { sin, cos, abs, PI } = Math
const { smoothstep } = MathUtils
const sides = [-1,1]
const ink = '#29252a', ivory = '#fff0d3'

// Interpolate the measurements between anatomical landmarks, keeping each
// cross-section editable instead of building a chain of overlapping spheres.
function sample(rows, steps) {
  const result = []
  for (let j=0; j<rows.length-1; j++) {
    const p = rows[Math.max(j-1,0)], a = rows[j], b = rows[j+1], q = rows[Math.min(j+2,rows.length-1)]
    for (let k=0; k<steps; k++) {
      const t = k/steps
      result.push(a.map((x,i) => x + .5*t*(b[i]-p[i] + t*(2*p[i]-5*x+4*b[i]-q[i] +
        t*(3*(x-b[i])+q[i]-p[i])))))
    }
  }
  return [...result,rows.at(-1)]
}

// Longitudinal: [z, centre Y, half width, half height, offset X].
// Upright:     [y, centre Z, half width, half depth, offset X].
function loft(parent, rows, coat, upright = false, count = 32, steps = 3) {
  const section = ([v,c,w,h,x=0],a) => upright
    ? [x+w*sin(a),v,c+h*cos(a)] : [x+w*sin(a),c-h*cos(a),v]
  return sewn(parent,sample(rows,steps),count,section,typeof coat === 'function'
    ? (row,a) => coat(...section(row,a),a) : coat)
}

function eye(parent, side, x, y, z, r, yaw) {
  const a = side*yaw
  oval(parent,'#251d22',side*x,y,z,r*1.1,r,r*.69,16).rotation.y=a
  oval(parent,'#ffefd2',side*x+r*(.55*sin(a)-.2*cos(a)),y+r*.34,
    z+r*(.55*cos(a)+.2*sin(a)),r*.22,r*.22,r*.22,8)
}

// Bake several full-length bends into a single skin, including the changing
// normals. The runtime only has to set the weights of the glTF morph targets.
function bends(mesh, poses) {
  const geometry = mesh.geometry
  const morph = geometry.morphAttributes
  morph.position = []
  morph.normal = []
  for (const pose of poses) {
    const shape = geometry.clone()
    const points = shape.attributes.position
    for (let i=0; i<points.count; i++) {
      points.setXYZ(i,...pose(points.getX(i),points.getY(i),points.getZ(i),i))
    }
    shape.computeVertexNormals()
    morph.position.push(points)
    morph.normal.push(shape.attributes.normal)
  }
}

function trunk(head) {
  const nose = joint(head,'Trunk',0,-.011,.239)
  const count = 20, rings = 42
  function sweep(lift) {
    let y=0, z=0
    const rows = []
    for (let i=0;i<=rings;i++) {
      const t=i/rings
      const a=.91*(1-smoothstep(t,0,.31)) + 2.29*smoothstep(t,.61,1)
        + lift*(1.53*smoothstep(t,0,.46)+.97*smoothstep(t,.31,.96))
      if (i) {
        y-=.743*cos(a)/rings
        z+=.743*sin(a)/rings
      }
      const r = .048+.08*(1-t)**2+.007*smoothstep(t,.88,1)
      rows.push([y,z,r*(1+.037*cos(i*PI)),a])
    }
    const a = rows.at(-1)[3]
    for (const [d,r] of [[.012,.049],[.016,.04],[.011,.027],[-.005,.017],[-.011,0]]) {
      rows.push([y-d*cos(a),z+d*sin(a),r,a])
    }
    return rows
  }
  const ring = ([y,z,r,a],v) => [r*sin(v),y-r*cos(v)*sin(a),z-r*cos(v)*cos(a)]
  const skin = sewn(nose,sweep(0),count,ring,([,,r],a,i) => {
    if (i>rings) return r<.03 ? '#473248' : '#cb9690'
    return blend('#555675','#a3b1ce',.57+.155*cos(i*PI)-.22*cos(a))
  })
  bends(skin,[.35,.7,1].map(lift => {
    const rows = sweep(lift)
    return (x,y,z,i) => ring(rows[Math.floor(i/count)],2*PI*(i%count)/count)
  }))
}

function elephant() {
  const root = joint(null,'Elephant')
  const hide = (x,y,z,a) => blend('#535573','#a3b4ce',
    .26+.36*y-.28*cos(a)+.037*sin(32*z+14*y))
  // Sloping rump, saddle in the back and tall shoulder ridge of a bush elephant.
  loft(root,[
    [-.775,.619,0,0],[-.748,.606,.136,.164],[-.67,.606,.238,.272],[-.535,.612,.3,.315],
    [-.385,.594,.329,.313],[-.166,.573,.342,.296],[.018,.581,.329,.308],
    [.172,.625,.292,.323],[.292,.645,.265,.302],[.411,.636,.177,.207],[.479,.645,0,0],
  ],hide,false,36)
  const tail=joint(root,'Brush',0,.713,-.725)
  cord(tail,'#6a6981',.016,[[0,0,0],[.02,-.145,-.084],[.014,-.34,-.096],[.035,-.458,-.118]],16)
  loft(tail,[[-.593,-.153,0,0,.061],[-.532,-.134,.026,.019,.044],
    [-.49,-.123,.027,.02,.038],[-.43,-.116,0,0,.033]],'#4a4044',true,14)
  for (const s of sides) {
    for (const front of [false,true]) {
      const z = (front ? .235 : -.485) + s*(front ? .033 : -.047)
      const leg = loft(root,[
        [0,.016,0,0],[.003,.016,.095,.112],[.023,.016,.111,.126],
        [.069,.011,.111,.117],[.14,0,.096,.103],[.204,-.005,.096,.103],
        [.248,-.011,.102,.114],[.314,front?-.018:.018,.099,.119],
        [.408,front?-.023:.033,.122,.147],[.522,front?-.01:.012,.14,.184],
        [.63,0,.117,.148],[.724,0,0,0],
      ],(x,y,z,a)=>blend('#50516f','#9eafcd',.4+.16*cos(a)+.36*y+.073*cos(y*77)),true,20,2)
      leg.position.set(s*.164,0,z)
      for (const a of [-.88,-.295,.295,.88]) {
        const nail=oval(root,'#cdb8a0',s*.164+.108*sin(a),.033,z+.016+.122*cos(a),.028,.024,.008,9)
        nail.rotation.y=a
      }
    }
  }
  const head=joint(root,'ElephantHead',0,.724,.425)
  loft(head,[
    [-.249,.025,0,0],[-.21,.036,.159,.166],[-.143,.043,.225,.22],
    [-.064,.029,.266,.255],[.046,.015,.276,.264],[.137,.008,.258,.251],
    [.211,.004,.208,.222],[.262,.014,.144,.152],[.294,.01,.061,.073],[.3,0,0,0],
  ],(x,y,z,a)=>{
    const blue=blend('#595977','#b1c0db',.56+.37*y-.23*cos(a))
    const cheek=((abs(x)-.207)/.063)**2+((y+.082)/.052)**2
    return blend(blue,'#fb9f8d',.47*(1-smoothstep(cheek,.12,1.7))*smoothstep(z,.09,.18))
  },false,52,4)
  for(const i of [-1,0,1]) {
    loft(head,[[.227,0,.031,.04,0],[.268,-.01,.034,.044,.008],
      [.299-.014*abs(i),-.032,.022,.027,.021],[.316-.017*abs(i),-.06,0,0,.05]],
    (x,y)=>blend('#62617e','#8f9ebb',.2+(.31-y)*7),true,12,2).position.set(.042*i,0,.036)
  }
  for (const s of sides) {
    const ear=joint(head,`Fan${s}`,s*.152,.014,-.046)
    // Turn the rim back around a warm, cupped inner ear. The outer edge
    // narrows into the lobe rather than lying flat against the flank.
    sewn(ear,sample([
      [-.379,.136,0],[-.337,.155,.074],[-.263,.191,.122],[-.176,.212,.159],
      [-.095,.236,.173],[-.028,.232,.207],[.072,.216,.23],[.153,.195,.213],
      [.216,.164,.161],[.245,.147,.081],[.25,.125,0],
    ],3),40,([y,x,r],a)=>{
      const v=x+s*r*sin(a), face=cos(a)
      const fold=.062*smoothstep(y,.13,.24)+.005*sin(y*27+7*v)
      return [s*v,y,fold-.43*v+.066*sin(v*8+1.4*y)+r*(.32*face-.33*Math.max(0,face)**5)]
    },([y,x,r],a)=>{
      const u=s*sin(a), v=x+r*u
      const edge=blend('#555373','#b6c5db',.5+.8*y+.19*u+.12*cos(a))
      const rose=blend('#935a73','#edada2',.38+.23*u+.19*sin(7*v)+.05*cos(16*y-8*v))
      return blend(edge,rose,smoothstep(cos(a),.46,.69)*smoothstep(r,.072,.124))
    })
    storyEye(head,s,.184,.008,.232,.036,.83,'#d6b29b')
    cord(head,'#57536b',.008,[[s*.145,.079,.255],[s*.179,.087,.224],[s*.207,.066,.201]])
    cord(head,'#4c425b',.006,[[s*.078,-.153,.222],[s*.124,-.147,.218],[s*.163,-.119,.209]])
    loft(head,[
      [.12,-.121,.046,.046,s*.121],[.19,-.159,.044,.046,s*.135],
      [.259,-.185,.036,.039,s*.149],[.344,-.202,.029,.03,s*.166],
      [.409,-.19,.022,.022,s*.176],[.465,-.161,.013,.013,s*.185],[.48,-.146,0,0,s*.187],
    ],(x,y,z,a)=>blend('#c99055',ivory,.71+1.2*(z-.24)-.17*cos(a)),false,18)
  }
  trunk(head)
  return root
}

function panda() {
  const root=joint(null,'Panda')
  const bamboo=joint(root,'Bamboo',0,.5,.405)
  cord(bamboo,'#75a734',.022,[[-.35,-.18,0],[0,0,0],[.28,.14,0]])
  for(const s of sides) {
    oval(bamboo,'#a7c849',s*.20,.11*s+.045,0,.102,.032,.018,10).rotation.z=s*.93
    oval(bamboo,'#ced870',s*.115,.06*s,0,.012,.026,.025,8).rotation.z=.45
  }
  const dark='#292733', light='#544f51', white='#fff2d8', shade='#d2baa0'
  const black = (x,y,z,a) => blend(dark,light,.34+.23*cos(a)+.2*y)
  loft(root,[
    [0,-.11,0,0],[.009,-.107,.178,.189],[.043,-.11,.274,.269],
    [.135,-.098,.336,.315],[.248,-.067,.351,.345],[.365,-.043,.336,.324],
    [.462,-.029,.322,.298],[.565,-.014,.317,.254],[.648,.017,.28,.217],
    [.72,.027,.204,.165],[.777,.029,0,0],
  ],(x,y,z,a)=>{
    const coat=blend(shade,white,.53+.72*y+.09*cos(a))
    const shoulder=.412-.063*cos(a)+.036*cos(2*a)+.008*sin(a*9)
    return blend(coat,black(x,y,z,a),smoothstep(y,shoulder-.026,shoulder+.012))
  },true,44,4)
  oval(root,shade,0,.122,-.395,.081,.069,.058,20)
  const head=joint(root,'PandaHead',0,.741,.092)
  loft(head,[
    [-.248,.002,0,0],[-.205,.006,.156,.158],[-.095,.006,.254,.209],
    [.008,-.005,.288,.232],[.081,-.011,.28,.222],[.145,-.026,.25,.194],
    [.194,-.039,.192,.154],[.222,-.053,.128,.112],[.258,-.071,.092,.072],
    [.301,-.063,.066,.042],[.315,-.052,0,0],
  ],(x,y,z,a)=>{
    const u = abs(x)-.125
    const patch=((u+.46*y)/.085)**2+((y+.011-.32*u)/.111)**2
    const coat=blend(shade,white,.68-.31*cos(a)+.12*sin(6*z))
    const mask=blend('#252432','#574044',.4-.6*y+.085*cos(5*a))
    return blend(coat,mask,(1-smoothstep(patch,.72,1.02))*smoothstep(z,.044,.119))
  },false,78,5)
  loft(head,[
    [-.092,.292,0,0],[-.079,.299,.026,.016],[-.055,.303,.049,.024],
    [-.04,.302,.052,.022],[-.031,.295,.039,.015],[-.026,.294,0,0],
  ],ink,true,22)
  cord(head,ink,.004,[[0,-.084,.313],[0,-.108,.297],[0,-.123,.286]],5)
  for (const s of sides) {
    const ear=oval(head,dark,s*.208,.162,-.047,.091,.093,.058,24)
    ear.rotation.set(-.12,s*.42,-s*.29)
    oval(head,light,s*.22,.174,-.019,.061,.064,.038,16).rotation.y=s*.46
    storyEye(head,s,.114,.014,.223,.036,.56,'#c89b74')
    oval(head,'#ffbd9f',s*.186,-.076,.143,.035,.017,.014,12).rotation.y=s*.83
    cord(head,ink,.005,[[0,-.123,.286],[s*.035,-.121,.282],[s*.067,-.105,.269]],6)
    // Haunch, heel and foot follow one bent taper, with the soles facing out.
    const leg=loft(root,[
      [-.21,.144,0,0],[-.13,.152,.108,.129],[.008,.166,.149,.165],[.124,.162,.146,.16],
      [.211,.136,.13,.133],[.293,.105,.103,.103],[.365,.116,.106,.114],
      [.41,.142,.106,.138],[.45,.165,.076,.101],[.47,.17,0,0],
    ],(x,y,z,a)=>blend(black(x,y,z,a),shade,1-smoothstep(z,-.16,.12)),false,24)
    leg.position.x=s*.22
    leg.rotation.y=s*.17
    const sole = oval(root,'#65575b',s*.292,.144,.453,.061,.062,.013,18)
    sole.rotation.y=s*.17
    for (let j=-1;j<=1;j++) {
      oval(root,'#76635e',s*(.295+.04*j),.222-.011*abs(j),.451-.007*j,.016,.02,.011,10)
    }
    const arm=joint(root,s===1?'Wave':'RestingArm',s*.232,.544,.082)
    const forearm=loft(arm,[
      [-.39,.169,0,0,-s*.092],[-.362,.17,.066,.05,-s*.086],
      [-.314,.156,.084,.079,-s*.063],[-.247,.114,.088,.096,-s*.02],
      [-.176,.079,.096,.106,s*.009],[-.094,.036,.105,.127,s*.024],
      [.006,-.01,.105,.135,0],[.077,-.032,.072,.084,-s*.029],[.099,-.042,0,0,-s*.051],
    ],black,true,22)
    forearm.rotation.x=-.14
    oval(arm,'#625158',-s*.06,-.288,.277,.051,.044,.014,14).rotation.x=.2
    for (const x of [-.039,0,.039]) {
      oval(arm,'#796568',x-s*.08,-.338,.263,.015,.018,.01,10)
    }
  }
  return root
}

function kangaroo() {
  const root=joint(null,'Kangaroo')
  const tan='#bc6138', rust='#8d4631', honey='#e69854', sand='#ffe3ae', brown='#56332b'
  const coat=(x,y,z,a)=>blend(tan,honey,.45+.28*cos(a)+.21*y)
  oval(root,sand,0,.301,.128,.126,.103,.071,16)
  const joey=joint(root,'Joey',0,.376,.206)
  oval(joey,honey,0,.046,0,.078,.083,.066,16)
  oval(joey,sand,0,.03,.051,.051,.037,.041)
  oval(joey,brown,0,.042,.09,.021,.013,.01)
  for(const side of sides) {
    oval(joey,honey,side*.048,.14,-.018,.022,.066,.017).rotation.z=-side*.36
    eye(joey,side,.042,.068,.049,.011,.4)
  }
  loft(root,[
    [.082,-.119,0,0],[.122,-.094,.108,.113],[.203,-.083,.156,.192],
    [.287,-.051,.175,.214],[.36,-.018,.158,.196],[.441,.035,.13,.155],
    [.521,.085,.114,.128],[.575,.116,.109,.117],[.644,.149,.079,.086],
    [.722,.181,.068,.076],[.79,.197,.058,.064],[.817,.199,0,0],
  ],(x,y,z,a)=>blend(coat(x,y,z,a),sand,smoothstep(cos(a),.57,.83)),true,36)
  const tail=joint(root,'RooTail',0,.246,-.175)
  loft(tail,[
    [-.872,-.17,0,0,-.083],[-.836,-.184,.016,.015,-.079],[-.757,-.204,.029,.025,-.068],
    [-.602,-.207,.043,.038,-.04],[-.431,-.178,.061,.054,-.016],
    [-.26,-.122,.083,.074,0],[-.105,-.046,.105,.109,0],[.008,.01,.123,.133,0],[.12,.031,.07,.07,0],
  ],(x,y,z,a)=>blend(blend(rust,honey,smoothstep(z,-.87,-.59)),sand,smoothstep(cos(a),.47,.95)),
  false,24)
  const head=joint(root,'RooHead',0,.789,.224)
  loft(head,[
    [-.128,.002,0,0],[-.103,.004,.062,.066],[-.063,.003,.097,.094],
    [-.012,.006,.109,.105],[.033,.003,.099,.098],[.072,-.009,.083,.076],
    [.112,-.024,.061,.054],[.161,-.039,.049,.041],[.198,-.042,.041,.034],[.218,-.042,0,0],
  ],(x,y,z,a)=>{
    const stripe=y+.012+.37*z
    const mask=blend(tan,brown,smoothstep(z,-.025,.058)*(1-smoothstep(stripe,.022,.046)))
    return blend(mask,sand,Math.max(smoothstep(cos(a),.37,.72),
      (1-smoothstep(abs(stripe),.008,.022))*smoothstep(z,-.024,.047)))
  },false,36)
  oval(head,brown,0,-.035,.211,.037,.025,.022,18)
  for (const s of sides) {
    storyEye(head,s,.082,.013,.065,.023,1,'#ffcb88')
    cord(head,brown,.003,[[0,-.066,.207],[s*.021,-.069,.196],[s*.039,-.065,.169]],6)
    const ear=joint(head,`RooEar${s}`,s*.044,.061,-.045)
    loft(ear,[
      [-.013,0,0,0,0],[.029,-.008,.028,.023,s*.009],[.092,-.032,.042,.026,s*.034],
      [.142,-.059,.033,.016,s*.056],[.182,-.077,.016,.008,s*.067],[.199,-.087,0,0,s*.072],
    ],(x,y,z,a)=>{
      const edge = blend(honey,brown,smoothstep(y,.141,.196))
      return blend(edge,rust,smoothstep(cos(a),.39,.66)*smoothstep(y,.025,.061))
    },true,20)
    const haunch=loft(root,[
      [-.251,.271,0,0],[-.204,.284,.068,.105],[-.134,.286,.103,.146],
      [-.034,.273,.119,.157],[.064,.254,.099,.141],[.144,.243,.068,.099],[.187,.258,0,0],
    ],(x,y,z,a)=>blend(rust,honey,.43+.58*y-.24*cos(a)),false,26)
    haunch.position.x=s*.122
    const shin=loft(root,[
      [-.192,.068,0,0],[-.153,.071,.045,.048],[-.068,.113,.048,.06],
      [.033,.174,.061,.073],[.105,.223,.073,.075],[.141,.249,.059,.061],[.161,.26,0,0],
    ],coat,false,18)
    shin.position.x=s*.137
    const foot=joint(root,`Hock${s}`,s*.136,.066,-.136)
    loft(foot,[
      [-.054,.001,0,0],[-.028,-.009,.042,.05],[.028,-.019,.049,.047],
      [.153,-.026,.042,.04],[.273,-.029,.045,.037],[.359,-.03,.053,.034],
      [.419,-.031,.039,.025],[.464,-.035,0,0],
    ],(x,y,z,a)=>blend(coat(x,y,z,a),brown,smoothstep(z,.297,.423)),false,18).rotation.y=s*.082
    const arm=joint(root,`RooArm${s}`,s*.09,.55,.158)
    loft(arm,[
      [-.229,.138,0,0,-s*.041],[-.205,.14,.027,.022,-s*.035],[-.166,.132,.032,.028,-s*.025],
      [-.146,.111,.026,.036,-s*.01],[-.134,.061,.03,.051,s*.002],[-.114,.016,.036,.048,s*.011],
      [-.091,-.012,.04,.041,s*.018],[-.038,-.01,.043,.046,s*.01],[.011,0,.041,.044,0],
      [.042,0,.023,.023,-s*.005],[.049,0,0,0,-s*.01],
    ],(x,y,z,a)=>blend(brown,coat(x,y,z,a),smoothstep(y,-.199,-.143)),true,16)
  }
  return root
}

function penguin() {
  const root=joint(null,'Penguin')
  const midnight='#202737', ocean='#435472', snow='#fff5e1', amber='#ffab3f', bloodOrange='#e5782c'
  loft(root,[
    [.028,-.056,0,0],[.045,-.052,.103,.104],[.078,-.041,.154,.158],
    [.166,-.018,.193,.192],[.315,-.003,.223,.221],[.451,.007,.22,.214],
    [.561,.012,.199,.194],[.643,.009,.174,.169],[.708,.004,.143,.133],
    [.77,.009,.112,.104],[.833,.017,.081,.072],[.854,.02,0,0],
  ],(x,y,z,a)=>{
    const bib = blend(snow,amber,smoothstep(y,.507,.742))
    const back = blend(midnight,ocean,.29+.45*y-.13*cos(a))
    const seam = .21+.39*smoothstep(y,.518,.741)-.18*smoothstep(y,.7,.84)
    return blend(back,bib,smoothstep(cos(a),seam-.056,seam+.051))
  },true,48,3)
  loft(root,[[-.344,.021,0,0],[-.299,.029,.079,.022],[-.191,.081,.137,.069],
    [-.087,.143,.129,.087],[.013,.193,0,0]],midnight,false,24)
  const head=joint(root,'PenguinHead',0,.739,.016)
  loft(head,[
    [-.053,-.003,0,0],[-.018,-.007,.103,.114],[.041,-.005,.134,.134],
    [.119,.017,.148,.147],[.183,.028,.129,.132],[.228,.026,.088,.092],
    [.249,.023,.051,.051],[.257,.021,0,0],
  ],(x,y,z,a)=>{
    const patch = ((z+.034+.34*y)/.049)**2 + ((y-.048)/.105)**2
    const yellow=blend(amber,bloodOrange,smoothstep(y,.047,.152))
    const crown=blend(midnight,ocean,.19+.5*y+.21*sin(4*a)**2)
    return blend(crown,yellow,(1-smoothstep(patch,.55,1.52))*smoothstep(abs(x),.061,.099))
  },true,52,4)
  loft(head,[
    [.095,.106,.049,.052],[.148,.11,.055,.046],[.195,.111,.046,.037],
    [.244,.105,.035,.027],[.279,.097,.023,.02],[.301,.085,.012,.012],[.31,.076,0,0],
  ],(x,y,z,a)=>blend('#523137',blend('#dc6228','#ffbd51',.51-.46*cos(a)),
    smoothstep(abs(cos(a)-.23),.02,.23)*smoothstep(z,.126,.155)),false,28)
  for (const s of sides) {
    storyEye(head,s,.098,.144,.128,.028,.76,'#ffca76')
    cord(head,'#ffdfa1',.008,[[s*.064,.182,.137],[s*.091,.193,.119],
      [s*.116,.186,.091],[s*.133,.168,.049]],9)
    const wing=joint(root,`Wing${s}`,s*.159,.62,.012)
    loft(wing,[
      [-.471,-.126,0,0,s*.138],[-.433,-.111,.013,.041,s*.146],
      [-.33,-.071,.025,.069,s*.149],[-.21,-.034,.038,.094,s*.118],
      [-.09,-.001,.044,.092,s*.071],[-.014,.008,.04,.074,s*.025],
      [.041,.009,.028,.039,-s*.004],[.064,.005,0,0,-s*.019],
    ],(x,y,z,a)=>blend(midnight,snow,smoothstep(-s*sin(a),.22,.62)),true,22)
    const foot=loft(root,[
      [-.069,.047,0,0],[.013,.052,.053,.052],[.107,.038,.068,.038],
      [.188,.025,.081,.025],[.226,.024,.061,.017],[.243,.02,0,0],
    ],(x,y,z)=>blend('#954b39',amber,smoothstep(z,.02,.21)),false,24)
    foot.rotation.y=s*.31
    foot.position.x=s*.083
    for (const x of [-.05,0,.05]) {
      oval(root,'#d46b2a',s*.15+x,.023,.215-s*x*.3,.016,.013,.035,10).rotation.y=s*.33
    }
  }
  return root
}

function dolphin() {
  const root=joint(null,'Dolphin')
  const back='#293d68', side='#64b7c9', silver='#b5eced', belly='#fff6e6'
  const spine=joint(root,'Spine')
  const skin=loft(spine,[
    [-1.29,-.047,0,0],[-1.232,-.045,.088,.044],[-1.131,-.035,.089,.074],
    [-.951,-.016,.091,.107],[-.744,.01,.121,.149],[-.536,.031,.167,.195],
    [-.303,.043,.219,.249],[-.076,.044,.263,.292],[.152,.033,.285,.327],
    [.359,.022,.302,.337],[.552,.024,.3,.336],[.743,.031,.287,.318],
    [.916,.037,.259,.294],[1.037,.027,.209,.241],[1.107,-.002,.162,.165],
    [1.151,-.052,.127,.098],[1.234,-.065,.115,.079],[1.364,-.04,.098,.07],
    [1.455,-.009,.072,.055],[1.492,.002,.041,.035],[1.504,.006,0,0],
  ],(x,y,z,a)=>{
    // Sweep up around the eye and over the haunch, above the resting waterline.
    const cheek=Math.exp(-(((z-.91)/.29)**2))
    const sweep=cos(a)+.32-.18*sin(4*z+.48)+.28*cheek-.43*smoothstep(z,1.04,1.23)
    const blue=blend(back,side,.23+.71*smoothstep(sweep,-.58,-.04))
    const band=blend(blue,silver,smoothstep(sweep,-.08,.13))
    return blend(band,belly,smoothstep(sweep,.18,.61))
  },false,44)
  // A continuous flex through the caudal peduncle drives the flukes vertically.
  const kick=sides.map(s=>(x,y,z)=>{
    const bend = smoothstep(-z,.08,1.48)
    return [x,y+s*.292*bend,z+.052*bend]
  })
  bends(skin,kick)
  loft(root,[
    [.194,-.118,.091,.37],[.302,-.091,.084,.33],[.387,-.103,.07,.246],
    [.476,-.147,.051,.166],[.555,-.202,.039,.115],[.616,-.273,.027,.08],
    [.661,-.346,.018,.052],[.676,-.389,.011,.028],[.679,-.415,0,0],
  ],(x,y,z,a)=>blend(back,side,.16*(1-smoothstep(y,.33,.59))+.7*smoothstep(cos(a),.59,1)),true,26)
  oval(root,'#243855',0,.342,.851,.041,.011,.025,16).rotation.x=.12
  for (const s of sides) {
    const fluke = loft(spine,[
      [-1.552,.004,0,0,s*.526],[-1.497,-.01,.068,.018,s*.468],
      [-1.423,-.026,.119,.029,s*.363],[-1.342,-.035,.217,.037,s*.244],
      [-1.281,-.043,.214,.047,s*.19],[-1.199,-.045,.146,.049,s*.14],
      [-1.136,-.043,.068,.037,s*.079],[-1.086,-.04,0,0,s*.044],
    ],(x,y,z,a)=>blend(blend(back,side,.37+.26*cos(a)),silver,
      .79*smoothstep(abs(x)-.46*z,1.016,1.19)),false,20,2)
    bends(fluke,kick)
    const fin=joint(root,`Flipper${s}`,s*.202,-.081,.567)
    loft(fin,[
      [-.548,-.196,0,0,s*.387],[-.507,-.197,.048,.014,s*.358],
      [-.413,-.189,.083,.026,s*.314],[-.286,-.161,.104,.038,s*.236],
      [-.123,-.102,.096,.051,s*.122],[.019,-.046,.074,.059,s*.029],
      [.123,-.025,0,0,-s*.027],
    ],(x,y,z,a)=>blend(blend(back,side,.31+.24*cos(a)),silver,
      smoothstep(s*sin(a),.56,1)*.91),false,20)
    storyEye(root,s,.257,.084,.914,.055,1.18,'#8dbbc2')
    cord(root,'#32304a',.012,[
      [s*.247,.005,.952],[s*.211,-.055,1.012],[s*.149,-.084,1.097],
      [s*.117,-.091,1.164],[s*.113,-.085,1.234],[s*.096,-.059,1.364],
      [s*.07,-.026,1.455],[s*.039,-.01,1.492],[0,-.005,1.503],
    ],22)
  }
  return root
}

await exportModel('elephant',elephant)
await exportModel('panda',panda)
await exportModel('kangaroo',kangaroo)
await exportModel('penguin',penguin)
await exportModel('dolphin',dolphin)
