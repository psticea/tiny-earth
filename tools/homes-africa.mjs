import { blend, cord, exportModel, joint, oval } from './models.mjs'
import { patch, slab, turn } from './places.mjs'

const { cos, sin, PI } = Math
const sides = [-1,1], steps = n => Array.from({length:n+1},(_,i)=>i/n)
const cream = '#fff0c9', gold = '#ffbb49', glass = '#345d6c'

function lagos() {
  const root=joint(null,'Lagos'), panes=joint(root,'Windows')
  const melon='#fa9171', peach='#ffbe81', wine='#8d3a39', lagoon='#146569'
  const z=-.064
  slab(root,wine,0,0,z,1.244,.15,.808,.026)
  slab(root,melon,0,.116,z,1.21,.298,.772,.021)
  slab(root,peach,0,.407,z,1.21,.315,.772,.021)
  for(const [y,c,h,w] of [[.118,cream,.032,1.24],[.388,wine,.026,1.249],
    [.409,cream,.034,1.266],[.688,wine,.035,1.25],[.707,cream,.043,1.29]]) {
    slab(root,c,0,y,z,w,h,w-.438)
  }

  // The fanlights, reveal and stucco hood all follow the same rounded arch.
  function bay(x,y,d,a,door=false) {
    const at=(u,v,r)=>[(x+u)*cos(a)+(d+r)*sin(a),y+v,z+(d+r)*cos(a)-(x+u)*sin(a)]
    const w=door ? .083 : .062, h=door ? .141 : .102
    const arc=steps(6).map(t=>PI*t)
    patch(panes,arc,[0,1],(t,i)=>at(-w*cos(t),i ? h+w*sin(t) : door ? h-.004 : 0,.008),()=>glass)
    const outline=[[-1,0],...arc.map(t=>[-cos(t),h+w*sin(t)]),[1,0]]
    patch(root,outline,[[0,.011,wine],[.008,.023,'#e39c6f'],[.025,.026,cream],[.033,.001,cream]],
      ([u,v],[b,r])=>at(u*(w+b),v+b*Math.max(0,v-h)/w,r),(_,row)=>row[2])
    patch(root,[-1,1],[[-.019,0],[-.016,.037],[.003,.039],[.006,0]],
      (s,[v,r])=>at(s*(w+.035),v,r),(_,row)=>row[0]<0 ? '#ffda99' : cream)
    if(door) {
      const bar=(c,u,v,r,width,height,depth)=>slab(root,c,...at(u,v,r),width,height,depth).rotation.y=a
      bar(lagoon,0,0,.011,2*w,h,.012)
      for(const s of sides) {
        bar('#359594',s*.041,.018,.019,.054,.106,.012)
        oval(root,gold,...at(s*.015,.076,.029),.009,.009,.009,6)
      }
    }
  }
  for(const a of [0,PI,PI/2,-PI/2]) for(const upper of [false,true]) {
    const long=a===0 || a===PI
    for(const x of long ? [-.47,-.229,0,.229,.47] : [-.235,0,.235]) {
      const door=long && x===0 && (!upper || !a)
      bay(x,(upper ? .451 : .15)+(door ? 0 : .047),long ? .386 : .605,a,door)
    }
  }
  for(const s of sides) for(const t of sides) {
    slab(root,cream,s*.579,.144,z+t*.361,.073,.56,.073,.013)
  }

  // Recess the entry under a deep, painted gallery with turned balusters.
  slab(root,'#dc7959',0,.01,.395,.393,.117,.262,.017)
  slab(root,cream,0,.11,.377,.32,.044,.169)
  slab(root,'#ee9066',0,.01,-.479,.283,.135,.106)
  slab(root,lagoon,0,.384,.398,.797,.047,.262,.018)
  slab(root,cream,0,.425,.398,.807,.025,.268)
  for(const s of sides) {
    turn(root,s*.337,.46,[[.018,.046,wine],[.131,.046,melon],[.152,.051,cream],
      [.168,.034,cream],[.34,.029,cream],[.355,.044,peach],[.379,.05,cream],[.395,.05,cream]],8,.55)
    slab(root,lagoon,s*.377,.554,.413,.029,.023,.223)
    slab(root,cream,s*.349,.448,.314,.046,.255,.046)
  }
  function spindle(x,d) {
    turn(root,x,d,[[.445,.016,lagoon],[.461,.022,'#348886'],[.501,.011,lagoon],
      [.516,.017,'#4aa798'],[.56,.012,lagoon]],6)
  }
  for(const t of steps(12)) spindle((t-.5)*.754,.506)
  for(const s of sides) for(const d of [.366,.433]) spindle(.377*s,d)
  slab(root,lagoon,0,.55,.506,.796,.031,.043)

  // A shallow hipped roof, with broad painted seams on each of the four planes.
  const w=.667, d=.454, ridge=.222
  for(const s of sides) {
    for(const end of [false,true]) {
      patch(root,steps(end ? 24 : 48),[0,.06,.92,.999],(t,v)=>{
        const u=2*t-1, x=w*(1-v)+ridge*v
        return [s*x*(end ? 1 : u),.738+.193*v,z+s*d*(1-v)*(end ? -u : 1)]
      },(t,v)=>blend('#a93936','#fa8453',.52+.31*cos(t*PI*(end ? 12 : 24))+.18*v))
    }
    for(const k of sides) cord(root,'#fa945a',.019,[[s*w,.738,z+k*d],[s*ridge,.931,z]],1)
  }
  slab(root,wine,0,.726,z,1.34,.025,.913)
  slab(root,'#ff9959',0,.917,z,.486,.036,.046)

  // A curving parapet with a sunburst cartouche and paired scrolls.
  const crown=[[0,.982],[.045,.98],[.093,.962],[.14,.928],[.178,.88],
    [.207,.834],[.25,.815],[.294,.823],[.33,.846],[.36,.844],[.384,.819],[.393,.788]]
  const line=[...crown.slice(1).reverse().map(([x,y])=>[-x,y]),...crown]
  patch(root,line,[[0,.381,melon],[.85,.381,melon],[.9,.392,cream],[1,.384,cream],
    [1,.304,cream],[.9,.291,peach],[0,.291,melon]],([x,y],[v,r])=>[x,.726+(y-.726)*v,r],(_,row)=>row[2])
  cord(root,cream,.018,line.map(([x,y])=>[x,y,.384]),32)
  oval(root,cream,0,.85,.39,.104,.104,.026,14)
  oval(root,lagoon,0,.85,.406,.077,.077,.021,14)
  for(const t of steps(8).slice(1)) {
    const a=t*2*PI
    oval(root,gold,.042*sin(a),.85+.042*cos(a),.425,.011,.025,.009,6).rotation.z=-a
  }
  oval(root,cream,0,.85,.432,.023,.023,.012,8)
  for(const s of sides) {
    oval(root,cream,s*.336,.794,.389,.053,.051,.02,10)
    oval(root,wine,s*.336,.794,.402,.025,.024,.012,8)
    turn(root,s*.582,.295,[[.738,.044,wine],[.772,.046,cream],[.782,.023,cream],
      [.814,.04,peach],[.839,.028,cream],[.866,.001,gold]],10)
  }
  return root
}

function kinshasa() {
  const root=joint(null,'Kinshasa'), panes=joint(root,'Windows')
  const maize='#ffd569', brick='#bd513c', cocoa='#703d36', teal='#127773'
  const zinc='#62aabd', deep='#234658'

  // Offset the two rooms to tuck a shaded veranda into the elbow of the house.
  slab(root,brick,0,0,.059,1.386,.196,1.144,.036)
  slab(root,'#ffad5a',0,.16,.059,1.396,.048,1.154,.016)
  slab(root,brick,.013,0,.685,.411,.099,.181,.022)
  slab(root,'#ff9144',.013,.091,.657,.36,.061,.129)
  // Fold two long sheets over the rooms, with louvres in the high-side step.
  function wing(left,right,a,b,ribs) {
    const slope=x=>a+(b-a)*(x-left)/(right-left)
    const high=a<b, near=high ? .43 : .055
    const front=high ? .534 : .297, back=-.573
    const start=high ? -.68 : -.21, end=high ? -.2 : .679
    const room=slab(root,high ? maize : '#d98242',(start+end)/2,.193,
      (near-.482)/2,end-start,.6,near+.482,.021)
    const p=room.geometry.attributes.position
    for(let i=0;i<p.count;i++) {
      const x=room.position.x+p.getX(i)
      p.setY(i,p.getY(i)*(slope(x)-.024-room.position.y)/.6)
    }
    room.geometry.computeVertexNormals()
    const folds=steps(4*ribs)
    const color=t=>blend(deep,high ? '#79becb' : zinc,.84+.29*cos(t*ribs*2*PI))
    const depth=t=>front+(back-front)*t
    const metal=(x,t)=>[x,slope(x)+.004*cos(t*ribs*2*PI),depth(t)]
    patch(root,[left,right],folds,metal,(_,t)=>color(t))
    patch(root,[right,left],[0,1],(x,t)=>[x,slope(x)-.041,depth(t)],()=>deep)
    for(const s of sides) {
      const x=s<0 ? left : right
      patch(root,folds,s<0 ? [1,0] : [0,1],(t,v)=>[x,v ? metal(x,t)[1] : slope(x)-.041,depth(t)],
        (_,v)=>v ? zinc : deep)
      patch(root,s>0 ? [left,right] : [right,left],[[-.041,0,deep],[-.037,.009,'#e89a4b'],
        [-.014,.011,cream],[-.009,0,cream],[.004,0,zinc]],
      (u,[h,d])=>[u,slope(u)+h,(s>0 ? front : back)+s*d],(_,row)=>row[2])
    }
  }
  wing(-.262,.789,.824,.658,13)
  wing(-.789,-.123,.73,.996,16)
  slab(root,teal,-.19,.807,-.027,.04,.116,.828)
  patch(panes,[.36,-.414],[.822,.91],(z,y)=>[-.167,y,z],()=>glass)
  for(const y of [.838,.88]) slab(root,zinc,-.16,y,-.027,.036,.017,.799)

  // A wood frame, slim sunshade and jalousie blades above the glass.
  function window(x,y,z,w,h,a) {
    const at=(u,v,r)=>[x+u*cos(a)+r*sin(a),y+v,z+r*cos(a)-u*sin(a)]
    const bar=(c,u,v,r,width,height,depth)=>slab(root,c,...at(u,v,r),width,height,depth).rotation.y=a
    bar(cream,0,-.029,.008,w+.066,h+.064,.045)
    bar(teal,0,-.013,.024,w+.03,h+.029,.036)
    patch(panes,[-.5,.5],[0,1],(u,v)=>at(u*w,v*h,.045),()=>glass)
    bar(cream,0,0,.05,.018,h,.013)
    for(const v of [.69,.87,1.05]) {
      patch(root,[-.5,.5],[[0,.076],[.033,.046]],(u,[b,r])=>at(u*(w+.016),v*h+b,r),
        (_,row)=>row[0] ? '#237971' : '#78c2a4')
    }
    bar(brick,0,-.034,.032,w+.086,.029,.102)
  }
  window(-.44,.357,.43,.304,.252,0)
  window(.425,.32,.055,.292,.203,0)
  window(.675,.331,-.217,.334,.194,PI/2)
  for(const z of [-.246,.187]) window(-.681,.336,z,.275,.209,-PI/2)
  for(const x of [-.435,.015,.446]) window(x,.323,-.482,.259,.195,PI)

  slab(root,cocoa,.01,.204,.06,.337,.447,.056)
  slab(root,'#f45c32',.01,.209,.091,.259,.396,.035)
  for(const y of [.239,.425]) slab(root,'#ff9241',.01,y,.108,.199,.148,.018)
  oval(root,gold,.099,.39,.128,.022,.021,.022,8)
  slab(root,cream,-.178,.204,.266,.048,.582,.06)
  slab(root,teal,.641,.196,.238,.06,.465,.072)

  // A woven runner leads from the sunny steps into the shade.
  slab(root,teal,.011,.206,.418,.298,.013,.378)
  for(let j=0;j<4;j++) {
    patch(root,steps(4),[0,1],(t,r)=>[.011+.276*(t-.5),.22,.569-j*.086-.031*r-.032*cos(4*PI*t)],
      ()=>j%2 ? gold : cream)
  }

  // Cast openwork blocks with alternating leaf-shaped holes, wrapping the corner.
  function screen(x,z,a,n) {
    const at=(u,v,r)=>[x+u*cos(a)+r*sin(a),v,z+r*cos(a)-u*sin(a)]
    const ring=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0]]
    const profile=[[1,.025,maize],[.91,.031,cream],[.8,.03,cream],
      [.76,.012,brick],[.76,-.024,'#573741'],[1,-.024,maize]]
    for(let i=0;i<n;i++) for(let j=0;j<3;j++) {
      const tilt=(i+j)%2 ? 1 : -1
      patch(root,ring,profile,([u,v],[k,r])=>{
        const f=k>.8 ? k : k/(u*v===-tilt ? 2.48 : 1)
        return at(.15*i+.075*u*f,.278+.142*j+.071*v*f,r)
      },(_,row)=>row[2])
    }
    slab(root,cream,...at(.075*(n-1),.629,0),.15*n+.032,.032,.082).rotation.y=a
  }
  screen(.269,.585,0,3)
  screen(.641,.484,PI/2,2)
  for(const x of [.191,.642]) slab(root,cream,x,.201,.583,.031,.443,.062)

  // A clay pot of broad, folding leaves and bright red flower spikes.
  const x=-.284,z=.547
  turn(root,x,z,[[.206,.061,cocoa],[.299,.097,brick],[.306,.099,gold],
    [.322,.104,gold],[.331,.106,brick],[.349,.089,'#ff8852'],[.337,.001,cocoa]],12)
  for(let i=0;i<8;i++) {
    const a=2.4*i, reach=.203-.018*i
    const leaf=(u,t)=>{
      const w=u*(.003+.056*sin(PI*t)), d=reach*t
      return [x+d*sin(a)+w*cos(a),.332+(.081+.025*i)*t+.06*sin(PI*t)-.37*Math.abs(w),
        z+d*cos(a)-w*sin(a)]
    }
    const tint=(u,t)=>blend('#126552',i%2 ? '#bad949' : '#69b749',.23+.72*t-.17*Math.abs(u))
    patch(root,[1,0,-1],steps(7),leaf,tint)
    patch(root,[-1,1],steps(7),leaf,tint)
  }
  for(const s of sides) {
    const h=.564+.031*s
    cord(root,teal,.008,[[x,.335,z],[x+.05*s,h,z+.03]],1)
    for(let i=0;i<3;i++) {
      const tilt=i%2 ? 1 : -1
      oval(root,i===2 ? '#ff913b' : '#ff472c',x+.05*s-.016*tilt,h-.044+.033*i,z+.03,
        .022,.045,.026,7).rotation.z=tilt*.62
    }
  }
  return root
}

if(import.meta.main) {
  await exportModel('lagos',lagos)
  await exportModel('kinshasa',kinshasa)
}
