import { CatmullRomCurve3, ConeGeometry, ExtrudeGeometry, Path, Shape, Vector3 } from 'three'
import { blend, cord, exportModel, joint, oval, part, sewn } from './models.mjs'

const {sin,cos,PI}=Math
const ivory='#ffedc0', ochre='#c38042', cream='#fff7d9'

function bone(parent,a,b,r) {
  cord(parent,ivory,r,[a,b],3)
  for (const end of [a,b]) oval(parent,cream,...end,1.33*r,1.2*r,1.28*r,7)
}

function skull(parent) {
  // Cut the eye socket, opening in front of the eye and nostril right through the skull.
  const outline=new Shape()
  outline.moveTo(-.26,-.057)
  outline.bezierCurveTo(-.29,.11,-.15,.09,-.061,.16)
  outline.bezierCurveTo(.095,.272,.247,.146,.205,-.018)
  outline.lineTo(.152,-.122)
  outline.quadraticCurveTo(.04,-.038,-.26,-.057)
  for (const [x,y,w,h,angle] of [[.071,.072,.078,.083,-.24],[-.084,.041,.039,.058,-.6],[-.197,.016,.024,.019,0]]) {
    const socket=new Path()
    socket.absellipse(x,y,w,h,0,2*PI,false,angle)
    outline.holes.push(socket)
  }
  const shape=new ExtrudeGeometry(outline,{depth:.076,steps:1,curveSegments:7,
    bevelThickness:.012,bevelSize:.01,bevelSegments:2})
  part(parent,shape,i=>blend(ochre,cream,.49+shape.attributes.normal.getZ(i)*.55),0,0,-.03)
  cord(parent,ivory,.027,[[-.235,-.181,.018],[-.105,-.192,.018],[.048,-.161,.018],[.15,-.091,.018]])
  for (let i=0;i<6;i++) {
    const x=-.221+.052*i
    part(parent,new ConeGeometry(.024,.061-i*.003,7),cream,x,-.081,.024).rotation.z=PI+.17
    if (i<5) part(parent,new ConeGeometry(.018,.041,7),ivory,x+.028,-.158+.002*i*i,.023)
  }
}

function skeleton(root) {
  const bones=joint(root,'Skeleton',0,.336,0)
  bones.rotation.x=-1.17
  const head=joint(bones,'Skull',-.571,.156,.014)
  head.rotation.z=.086
  skull(head)
  const spine=new CatmullRomCurve3([
    [-.45,.123,0],[-.32,.1,0],[-.22,.188,0],[.05,.215,0],[.279,.154,0],
    [.52,.082,0],[.746,.144,0],[.834,.272,0],[.786,.365,0],
  ].map(p=>new Vector3(...p)))
  for(let i=0;i<25;i++) {
    const t=i/24, p=spine.getPointAt(t), tangent=spine.getTangentAt(t)
    const r=.046*(1-.77*Math.max(0,(t-.55)/.45))
    const link=oval(bones,i%2 ? ivory : cream,p.x,p.y,0,.041,r,r,8)
    link.rotation.z=Math.atan2(tangent.y,tangent.x)
    if (i>3 && i<18) {
      part(bones,new ConeGeometry(r*.42,r*1.52,6),ivory,p.x,p.y+r,0).rotation.z=-.3
    }
  }
  for(let i=0;i<6;i++) {
    const x=-.245+.075*i, h=.26-.018*(i-2)**2
    const top=.19-.04*(i-2)**2/9
    cord(bones,cream,.019,[[x,top,.008],[x-.012,top-h*.43,.088],
      [x+.039,top-h*.9,.078],[x+.078,top-h,.045]],7)
  }
  for (const side of [-1,1]) {
    const z=.044+side*.035, x=.22+.062*side
    const knee=[x+side*.111,-.114,z], ankle=[x+.148+side*.122,-.277,z]
    const toe=[x+.094+side*.122,-.405,z]
    bone(bones,[x,.126,z],knee,.036)
    bone(bones,knee,ankle,.028)
    bone(bones,ankle,toe,.022)
    for (let j=-1;j<=1;j++) cord(bones,cream,.012,[toe,[toe[0]-.091,toe[1]+.034*j,z+.018]],2)
    const elbow=[-.27+.042*side,-.078,z], wrist=[-.36+.061*side,-.175,z]
    bone(bones,[-.259,.107,z],elbow,.022)
    bone(bones,elbow,wrist,.017)
    for (const d of [-1,1]) cord(bones,cream,.01,[wrist,[wrist[0]-.05,-.217+.022*d,z]],2)
  }
  oval(bones,ivory,.22,.12,.055,.117,.062,.045).rotation.z=-.43
}

function fossil() {
  const root=joint(null,'Gobi')
  const bed=joint(root,'Sandstone')
  const waves=a=>1+.041*sin(3*a+.8)+.032*cos(5*a)+.014*sin(9*a)
  sewn(bed,[[0,0],[.94,0],[1,.056],[.96,.117],[.88,.222],[.8,.264],[.58,.27],[.28,.27],[0,.27]],48,
    ([r,h],a)=>[r*1.085*sin(a)*waves(a),h-Math.min(h*.89,r*.287)*cos(a),r*.72*cos(a)*waves(a)],
    ([r,h],a)=>blend(h<.18?'#ad522c':'#9d4c2b',h<.23?'#f2a44d':'#cf7440',.36+.23*sin(a*6+7*r)+.14*sin(a*11)))
  for (let i=0;i<29;i++) {
    const a=i*17*PI/24, w=.022+.016*cos(i*14), r=.88*waves(a)
    oval(bed,i%3 ? '#edac57':'#ffc97a',sin(a)*1.085*r,.222*(1-.89*cos(a)),cos(a)*.72*r,w*1.46,w*.8,w,6)
  }
  skeleton(root)
  const clue=joint(root,'WeatheredBone',0,0,-.372)
  cord(clue,ivory,.079,[[-.46,.325,0],[-.328,.835,.082],[-.072,.976,.177],[.213,.96,.199],[.355,.88,.186]],16)
  for (const s of [-1,1]) oval(clue,cream,.364+.047*s,.888+.055*s,.186,.093,.094,.097)
  const drift=joint(root,'Drift')
  sewn(drift,[[0,0],[1,0],[1.04,.074],[.96,.223],[.895,.402],[.81,.56],
    [.72,.642],[.57,.694],[.42,.727],[.29,.739],[.12,.766],[0,.764]],56,
    ([r,h],a)=>{
      const ridge=.045*sin(a*3+3*r)+.014*cos(7*a-4*r)
      return [1.076*r*sin(a)*waves(a),.88*h+Math.min(1,h*5)*r*(ridge-.15*cos(a)),.731*r*cos(a)*waves(a)]
    },([r,h],a)=>blend('#b75a27','#ffdc87',.24+.69*h+r*(.23*sin(4*a+11*r)+.11*cos(8*a-39*r))))
  for (let i=0;i<42;i++) {
    const a=i*2.4, w=.009+.006*sin(i*12), r=.96+.04*cos(i*9)
    oval(drift,i%2 ? '#fcce70':'#d28134',sin(a)*1.076*r*waves(a),.168-.14*r*cos(a),cos(a)*.731*r*waves(a),w*1.6,w,w,6)
  }
  return root
}

function valve(parent,side) {
  // Sweep from the outer crown around the wavy lip and back along the nacre.
  const rows=[[0,.296],[.14,.29],[.29,.274],[.43,.243],[.57,.21],[.67,.172],
    [.77,.139],[.86,.103],[.94,.068],[.986,.043],[1,.02],[.992,.005],[.95,0],
    [.908,.017],[.831,.036],[.72,.071],[.56,.115],[.33,.166],[.16,.184],[0,.19]]
  if (side>0) rows.reverse()
  sewn(parent,rows,96,([r,h],a)=>{
    const ridge=cos(12*a+.26*sin(a*3)), irregular=.032*sin(3*a+.3)+.022*cos(5*a)
    const wave=1+r*(irregular+.022*ridge)
    const length=.53*r*cos(a)*wave
    return [.632*r*sin(a)*wave*(1+.38*length),side*(h+.026*ridge*r*sin(PI*h/.36)),.52+length]
  },([r,h],a,i)=>{
    const row=side<0?i:rows.length-1-i
    const rib=cos(12*a+.26*sin(a*3))
    if (row>=12) {
      const light=blend('#e69cd1','#fff1ce',.5+.42*sin(a*3+3*r))
      return blend('#64d1d0',light,.55+.36*cos(a*4-5*r)+.12*rib)
    }
    if (row>=9) return row===9 ? '#ebae78' : row===11 ? '#ffdc9b' : '#fff4cf'
    const shell=blend('#392358','#b567a7',.39+.34*rib+.14*sin(3*a))
    return blend(shell,'#ffb29a',(.45+.5*rib)*(.21+.5*r)+(row===6?.155:0))
  })
}

function fish(parent,i) {
  const fish=joint(parent,`Fish${i}`)
  const amber=i!==1, ink='#20223f'
  const fins=amber ? '#fc703b' : '#123d83'
  const belly=amber ? '#ffcf39' : '#4ff1dd'
  sewn(fish,[[-.19,0],[-.16,.033],[-.11,.072],[-.075,.085],[-.05,.09],[-.02,.092],
    [.02,.089],[.046,.079],[.082,.063],[.14,.027],[.187,.012],[.196,0]],12,
    ([x,r],a)=>[x,-r*cos(a),-.64*r*sin(a)],([x],a)=>x===-.075||x===.046 ? cream : blend(fins,belly,.59+.37*cos(a)))
  for (const s of [-1,1]) {
    oval(fish,fins,.223,.039*s,0,.083,.032,.015,8).rotation.z=.56*s
    oval(fish,ink,-.108,.019,s*.042,.022,.024,.011,8)
    oval(fish,cream,-.116,.027,s*.051,.008,.008,.005,6)
  }
  oval(fish,fins,.018,.08,0,.073,.027,.021,8).rotation.z=-.27
}

function oyster() {
  const root=joint(null,'Bahrain')
  for (const side of [-1,1]) valve(joint(root,side===1?'Lid':'Cup',0,.296,-.52),side)
  const pearl=joint(root,'Pearl',0,.296,.038)
  sewn(pearl,Array.from({length:21},(_,i)=>PI*i/20),32,
    (t,a)=>[.216*sin(t)*sin(a),-.216*cos(t),.216*sin(t)*cos(a)],
    (t,a)=>blend('#ffbcdd','#fffde9',.65-.45*cos(t)+.18*cos(3*a)*sin(t)))
  const visitors=joint(root,'Visitors',0,.18,0)
  for (let i=0;i<3;i++) fish(visitors,i)
  return root
}

await exportModel('fossil',fossil)
await exportModel('oyster',oyster)
