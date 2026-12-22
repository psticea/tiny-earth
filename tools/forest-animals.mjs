import { CatmullRomCurve3, MathUtils, Vector3 } from 'three'
import { joint, sewn, cord, oval, blend, soft, exportModel } from './models.mjs'

const { sin, cos, abs, PI } = Math
const { smoothstep } = MathUtils
const sides = [-1, 1]
const ink = '#201b24', ivory = '#fff5de'

// Round each pattern twice, keeping the end caps. A section measures station,
// centre, width and thickness radii, then optional side offset.
function fur(parent, rows, dye, upright = false, n = 20, passes = 1) {
  for (let k=0;k<passes;k++) {
    const rings = [rows[0]]
    for (let i=1;i<rows.length;i++) {
      const a=rows[i-1], b=rows[i]
      for (const t of [.25,.75]) rings.push(a.map((v,j)=>v+(b[j]-v)*t))
    }
    rings.push(rows.at(-1))
    rows=rings
  }
  const point = ([v,c,w,d,x=0],a) => upright
    ? [x+w*sin(a),v,c+d*cos(a)] : [x+w*sin(a),c-d*cos(a),v]
  return sewn(parent,rows,n,point,typeof dye==='function' ? (row,a)=>dye(...point(row,a),a) : dye)
}

// Convex, dark-rimmed eyes with a brighter lower iris and one sewn catchlight.
function eyes(head,x,y,z,r,yaw,iris) {
  for (const s of sides) {
    const eye=joint(head,`Eye${s}`,s*x,y,z)
    eye.rotation.y=s*yaw
    sewn(eye,[[0,-.8],[.86,-.54],[1,0],[.94,.28],[.89,.34],[.72,.52],[.65,.55],[.45,.63],[0,.67]],
      18,([w,d],a)=>[r*w*sin(a),-r*w*1.03*cos(a),r*d],
      ([w],a)=>w>.9 || w<.7 ? ink : blend(ink,iris,.73+.27*cos(a)))
    oval(eye,'#fffef4',-.24*r,.32*r,.59*r,.267*r,.267*r,.17*r,8)
  }
}

function nose(head,y,z,r) {
  sewn(head,[[0,-.61],[.72,-.47],[1,-.23],[1,.09],[.83,.3],[.57,.43],[0,.51]],20,
    ([w,d],a)=>[w*r*soft(sin(a),.8)*(1-.22*cos(a)),y-w*r*.59*soft(cos(a),.86),z+d*r],
    ([w,d],a)=>blend('#251c24','#64515a',(.35+.22*w-.46*cos(a))*smoothstep(d,-.47,.19)))
  for (const s of sides) {
    oval(head,'#17151d',s*.54*r,y+.01*r,z+.387*r,.224*r,.14*r,.081*r,10)
      .rotation.set(0,s*.42,-s*.34)
  }
}

function bear() {
  const root=joint(null,'Bear')
  const body=joint(root,'BearBack',0,.527,-.445)
  const brown='#66362c', dark='#40232b', gold='#ce8042', toast='#a35230'
  // Dye the barrel and the moving legs in the same resting coordinates.
  const coat=(x,y,z)=>blend(brown,toast,.52+.63*y+.087*sin(23*x+14*z)+.073*cos(24*y-17*z))
  function pelt(x,y,z) {
    const ridge=smoothstep(y+.033*sin(32*x+z*13),-.12,.35)*smoothstep(z,.18,.75)
    const guardHair=.12*cos(26*x+4*cos(z*7))+.08*sin(23*x-24*z)
    const base=blend(dark,coat(x,y,z),smoothstep(y,-.424,-.123))
    return blend(base,gold,ridge*(.8+guardHair))
  }
  // The high, grizzled shoulder ridge dips into the neck well before the skull.
  fur(body,[
    [-.382,.015,0,0],[-.369,.013,.134,.148],[-.285,.013,.258,.258],
    [-.112,.009,.324,.328],[.127,-.002,.341,.321],[.312,.001,.335,.301],
    [.485,.042,.348,.341],[.631,.084,.357,.375],[.759,.078,.318,.358],
    [.891,.062,.268,.301],[1.017,.073,.205,.222],[1.116,.102,0,0],
  ],pelt,false,36,2)
  fur(body,[[-.453,.024,0,0],[-.446,.027,.069,.075],[-.387,.04,.088,.087],
    [-.317,.055,.061,.068],[-.303,.066,0,0]],coat,false,16)

  const head=joint(body,'BearHead',0,.112,.964)
  const sand='#f4bf7c'
  fur(head,[
    [-.174,.043,0,0],[-.143,.046,.136,.151],[-.062,.052,.223,.218],
    [.042,.051,.253,.223],[.132,.032,.222,.198],[.185,.008,.18,.154],
    [.221,-.016,.132,.112],[.278,-.031,.116,.098],[.335,-.034,.112,.091],
    [.375,-.029,.089,.077],[.394,-.012,.059,.049],[.4,-.01,0,0],
  ],(x,y,z,a)=>{
    const brow=Math.exp(-(((abs(x)-.127)/.064)**2+((y-.136)/.033)**2))
    const face=blend(coat(x,y,z),gold,.3-.29*cos(a)+.56*brow)
    const cheek=smoothstep(z+.061*cos(a)-.31*abs(x),.115,.228)
    const bridge=smoothstep(z-.65*abs(x),.113,.224)*smoothstep(y,-.098,-.024)
    return blend(face,blend('#c17c4f',sand,.83-.28*cos(a)),Math.max(cheek,bridge))
  },false,36,2)
  eyes(head,.138,.077,.192,.044,.57,'#df863e')
  const snout=joint(head,'Snuffle',0,-.005,.384)
  nose(snout,0,0,.085)
  cord(head,dark,.005,[[0,-.027,.407],[0,-.051,.396],[0,-.072,.389]],4)
  for (const s of sides) {
    cord(head,dark,.007,[[0,-.072,.389],[s*.031,-.078,.384],
      [s*.069,-.074,.372],[s*.089,-.059,.363],[s*.102,-.038,.346]],9)
    for(const [x,y,z] of [[.057,-.038,.39],[.074,-.023,.381],[.082,-.046,.374]]) {
      oval(head,'#a05a38',s*x,y,z,.006,.006,.006,7)
    }
    const ear=joint(head,`BearEar${s}`,s*.153,.184,-.031)
    sewn(ear,[[0,-.058],[.67,-.052],[.92,-.029],[1,.006],[.91,.03],[.76,.04],
      [.61,.035],[.49,.017],[.34,.008],[0,.006]],22,
      ([r,d],a)=>[.021*s+.082*r*sin(a),.052-.09*r*cos(a),d],
      ([r,d],a)=>d<0 ? toast : r>.64 ? blend(toast,gold,.61-.34*cos(a)) : blend(dark,'#db8162',.55+.31*cos(a)))
    ear.rotation.y=.39*s
  }

  function foot(parent,front) {
    fur(parent,[
      [0,.041,0,0],[0,.042,.083,.111],[.016,.047,.107,.132],
      [.057,.047,.113,.131],[.102,.027,.104,.111],[.146,-.005,.09,.087],
      [.185,-.016,0,0],
    ],(x,y,z,a)=>blend(dark,brown,.09+.52*smoothstep(z,.021,.133)+.08*cos(5*a)),true)
    for (let i=-2;i<=2;i++) {
      const x=.038*i, z=.158-.007*i*i
      oval(parent,'#63392f',x,.043,z,.031,.039,.042,9)
      oval(parent,'#93684c',x,.04,z+.035,.011,.01,.017,7)
      if (front) oval(parent,'#39202a',x,.008,z-.007,.018,.007,.021,7)
    }
    if (front) oval(parent,'#39202a',0,.008,.052,.068,.008,.065,10)
  }
  for (const s of sides) {
    const hind=joint(root,`BearHip${s}`,s*.178,0,-.458+s*.029)
    fur(hind,[
      [.058,.006,0,0],[.115,-.009,.109,.12],[.228,-.064,.108,.119],
      [.297,-.055,.117,.161],[.386,-.002,.134,.191],[.493,.024,.138,.196],
      [.617,.001,.117,.165],[.705,-.018,.074,.106],[.762,-.021,0,0],
    ],(x,y,z)=>pelt(x+hind.position.x,y-body.position.y,z+hind.position.z-body.position.z),true,22,2)
    foot(hind,false)
    const shoulder=joint(body,`BearArm${s}`,s*.19,.061,.692+s*.032)
    fur(shoulder,[
      [-.356,-.045,0,0],[-.323,-.048,.088,.096],[-.245,-.042,.12,.136],
      [-.099,-.014,.14,.165],[.061,.011,.134,.163],[.157,.007,.105,.126],
      [.206,0,0,0],
    ],(x,y,z)=>pelt(x+shoulder.position.x,y+shoulder.position.y,z+shoulder.position.z),true,22,2)
    const elbow=joint(shoulder,`BearElbow${s}`,0,-.237,-.04)
    fur(elbow,[
      [-.306,.043,0,0],[-.275,.044,.089,.09],[-.201,.032,.097,.104],
      [-.107,.008,.112,.121],[-.012,0,.121,.135],[.069,.002,.108,.108],[.12,0,0,0],
    ],(x,y,z)=>pelt(x+shoulder.position.x,y+shoulder.position.y+elbow.position.y,
      z+shoulder.position.z+elbow.position.z),true)
    foot(joint(elbow,`BearPaw${s}`,0,-.351,.04),true)
  }
  return root
}

function lemurTail(hip) {
  const tail=joint(hip,'Rings',0,.025,-.117)
  const path=new CatmullRomCurve3([
    [0,0,0],[.025,.011,-.195],[.061,.129,-.334],[.075,.311,-.339],
    [.121,.513,-.283],[.229,.634,-.23],[.379,.658,-.245],[.473,.605,-.287],
  ].map(p=>new Vector3(...p)))
  // Closely spaced stations at the edge of each band keep the rings crisp
  // without UVs, seams or a stack of separate cylinders.
  const bands=25
  const rows=[]
  for (let i=0;i<bands;i++) {
    for (const f of [.075,.5,.925]) {
      const t=(i+f)/bands, tangent=path.getTangentAt(t)
      const normal=new Vector3(1,0,0).cross(tangent).normalize()
      const across=tangent.cross(normal)
      const r=(.048+.016*sin(t*PI))*Math.sqrt(1-(Math.max(0,t-.942)/.058)**2)
      rows.push({p:path.getPointAt(t),normal,across,r,i})
    }
  }
  rows.push({...rows.at(-1),r:0,p:path.getPointAt(1)})
  sewn(tail,rows,16,({p,normal,across,r},a)=>
    p.clone().addScaledVector(normal,r*cos(a)).addScaledVector(across,r*sin(a)).toArray(),
    ({i},a)=>i%2 ? blend('#d1c5b5',ivory,.6+.34*sin(a)) : blend(ink,'#514750',.25+.18*sin(a)))
}

function lemur() {
  const root=joint(null,'Lemur')
  const hip=joint(root,'Spring',0,.342,-.177)
  const spine=joint(hip,'LemurSpine')
  const cream='#fff5e5', slate='#74686b', pearl='#d2c9bd', mask='#322933'
  const grey=(x,y,z,a)=>blend(slate,pearl,.53+.11*sin(9*a+26*z)+.09*cos(6*a-19*y))
  fur(spine,[
    [-.16,-.008,0,0],[-.127,-.007,.097,.126],[-.054,-.002,.151,.167],
    [.07,.024,.156,.176],[.191,.074,.132,.161],[.302,.145,.135,.157],
    [.379,.212,.109,.133],[.421,.268,.075,.107],[.454,.292,0,0],
  ],(x,y,z,a)=>{
    const back=blend(grey(x,y,z,a),'#af7955',smoothstep(-cos(a),.47,.99)*.79)
    return blend(back,cream,smoothstep(cos(a)+.064*cos(34*z),.28,.72))
  },false,32,2)
  const head=joint(spine,'LemurHead',0,.351,.441)
  fur(head,[
    [-.143,.009,0,0],[-.143,.009,.065,.067],[-.112,.018,.106,.107],[-.044,.021,.168,.147],
    [.021,.012,.18,.154],[.089,.001,.158,.129],[.134,-.006,.125,.102],
    [.157,-.022,.086,.077],[.189,-.035,.065,.058],[.228,-.042,.049,.04],
    [.247,-.033,.026,.021],[.25,-.031,0,0],
  ],(x,y,z,a)=>{
    const cap=blend(blend('#aaa09b',grey(x,y,z,a),smoothstep(z,-.143,-.07)),
      mask,smoothstep(y,.072,.17)*.66)
    const white=smoothstep(z-.5*y+.013*cos(6*a),-.025,.059)
    const patch=Math.hypot((abs(x)-.089+.33*(y-.024))/.075,(y-.022)/.085)
    const ring=(1-smoothstep(patch,.78,1.06))*smoothstep(z,.04,.084)
    const muzzle=smoothstep(z+.029*cos(a)-.34*abs(x),.159,.197)
    return blend(blend(cap,cream,white),mask,Math.max(ring,muzzle))
  },false,44,2)
  eyes(head,.084,.025,.143,.038,.47,'#ffb344')
  nose(head,-.029,.246,.044)
  for (const s of sides) {
    cord(head,ink,.0042,[[0,-.067,.238],[s*.021,-.07,.232],[s*.047,-.06,.217]],5)
    const ear=joint(head,`LemurEar${s}`,s*.128,.046,-.027)
    sewn(ear,[
      [-.032,.025,.023,0],[.019,.064,.041,.018],[.056,.066,.041,.032],
      [.091,.058,.035,.042],[.127,.045,.025,.051],[.15,.031,.017,.055],[.163,.017,.01,.056],[.168,0,0,.056],
    ],24,([y,w,d,c],a)=>[s*c+w*sin(a),y,d*(cos(a)-.85*Math.max(0,cos(a))**4)-.15*y],
    ([y],a)=>blend(cream,'#945e58',smoothstep(cos(a),.52,.79)*smoothstep(y,0,.04)*(1-smoothstep(y,.094,.149))))
    ear.rotation.y=.47*s
  }
  lemurTail(hip)
  for (const s of sides) {
    const leg=joint(hip,`LemurLeg${s}`,s*.107,0,0)
    function folded(sit) {
      return fur(leg,[
        [-.327+.157*sit,-.042,0,0,.024],
        [-.301+.153*sit,-.047,.035,.042,.023],
        [-.248+.134*sit,-.06+.035*sit,.043,.055,.021],
        [-.169+.1*sit,-.015+.051*sit,.055,.092,.029],
        [-.109+.085*sit,.061+.018*sit,.076,.107,.035+.01*sit],
        [-.058+.075*sit,.066+.021*sit,.083,.114,.022+.024*sit],
        [.025+.033*sit,.006+.043*sit,.081,.106,.019*sit],
        [.081+.021*sit,-.021+.039*sit,.066,.073,-.012],[.134,-.019+.036*sit,0,0,-.028],
      ].map(([y,z,w,d,x])=>[y,z,w,d,s*x]),
      (x,y,z,a)=>blend(grey(x,y,z,a),cream,(1-smoothstep(y,-.251,-.097))*.82),true,18)
    }
    const standing=folded(0), seated=folded(1)
    leg.remove(seated)
    for (const key of ['position','normal']) {
      standing.geometry.morphAttributes[key]=[seated.geometry.attributes[key]]
    }
    const foot=joint(hip,`LemurFoot${s}`,s*.13,-.342,-.045)
    fur(foot,[
      [-.046,.036,0,0],[-.037,.037,.035,.035],[.003,.032,.046,.037],
      [.054,.027,.046,.03],[.106,.023,.044,.022],[.134,.019,0,0],
    ],(x,y,z)=>blend(ivory,slate,smoothstep(z,.017,.138)),false,14)
    const arm=joint(spine,`LemurArm${s}`,s*.107,.166,.313)
    fur(arm,[
      [-.474,.055,0,0,.032],[-.449,.048,.028,.034,.033],
      [-.361,.018,.036,.041,.036],[-.268,-.026,.041,.044,.035],
      [-.196,-.045,.046,.048,.034],[-.138,-.023,.048,.06,.028],
      [-.031,.004,.061,.071,.004],[.041,.006,.057,.059,-.007],[.079,0,0,0,-.011],
    ].map(([y,z,w,d,x])=>[y,z,w,d,s*x]),
    (x,y,z,a)=>blend(grey(x,y,z,a),cream,.87-.75*smoothstep(y,-.25,.009)),true,16)
    const hand=joint(arm,`LemurHand${s}`,s*.033,-.464,.049)
    fur(hand,[[-.042,.026,0,0],[-.036,.023,.037,.022],[-.011,.012,.037,.028],
      [.018,.002,.032,.032],[.041,-.01,0,0]],'#b6a499',true,14)
    for (let i=-1.5;i<=1.5;i++) {
      const x=i*.019
      oval(hand,slate,x,-.032,.054,.011,.012,.042-.006*abs(i),8).rotation.x=.04
      oval(foot,slate,x,.014,.118,.013,.014,.041-.006*abs(i),8)
    }
    oval(hand,slate,-s*.034,-.023,.025,.011,.013,.025,8).rotation.y=-s*.61
  }
  return root
}

await exportModel('bear',bear)
await exportModel('lemur',lemur)
