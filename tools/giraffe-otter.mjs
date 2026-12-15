import { BufferGeometry, Float32BufferAttribute, MathUtils } from 'three'
import { blend, cord, exportModel, joint, oval, part, sewn, soft } from './models.mjs'

const { sin, cos, abs, PI } = Math
const { smoothstep, lerp } = MathUtils
const sides=[-1,1], ink='#261b26', linen='#fff0cc', honey='#ffc263', mahogany='#733228'

function eyes(head,x,y,z,r,yaw,pitch) {
  for (const s of sides) {
    const eye=joint(head,`Eye${s}`,s*x,y,z)
    eye.rotation.set(pitch,s*yaw,0,'YXZ')
    sewn(eye,[[1.25,-.69],[1.16,-.06],[1,.08],[.89,.24],[.8,.37],[.66,.45],[.42,.51],[0,.55]],
      18,([w,d],a)=>[w*r*sin(a),-1.1*w*r*cos(a),r*d],
      ([w],a)=>w>1 ? blend('#653628','#ffdb9c',.51+.41*cos(a)) :
        w===.8 ? blend(ink,'#bb6f37',.52+.46*cos(a)) : ink)
    oval(eye,'#fffefa',-.24*r,.31*r,.51*r,.26*r,.26*r,.113*r,8)
    oval(eye,linen,.34*r,-.38*r,.5*r,.093*r,.093*r,.065*r,6)
  }
}

// Each irregular spot and the lines around it share a single curved skin.
// The seams between cells are welded, including across the back of the neck.
function patches(parent,profile,columns,rows,color) {
  const positions=[], colors=[], indices=[], seam=new Map()
  function vertex(u,v,shade) {
    const a=u*2*PI/columns
    const p=profile(v/rows,a)
    positions.push(...p)
    colors.push(color(p,a,shade))
    return colors.length-1
  }
  function boundary(i,j) {
    i=(i+columns)%columns
    const a=2*PI*i/columns
    const u=i+.15*cos(PI*j)+.112*cos(a*2+j*3.7)
    const v=j+(j===0 || j===rows ? 0 : .168*sin(2*a+2.87*j)+.061*cos(a+3*j))
    const key=Math.round(3*j)*3*columns+Math.round(3*i)
    if (!seam.has(key)) seam.set(key,vertex(u,v,0))
    return [u,v,seam.get(key)]
  }
  for (let j=0;j<rows;j++) for (let i=0;i<columns;i++) {
    const u=i+.5, v=j+.5, phase=2.4*i+5.17*j
    const shade=.9+.093*cos(phase)
    const center=vertex(u,v,shade)
    const outer=[]
    for (const [x,y,dx,dy] of [[i,j,1,0],[i+1,j,0,1],[i+1,j+1,-1,0],[i,j+1,0,-1]]) {
      for (let k=0;k<3;k++) {
        const [a,b,index]=boundary(Math.round(3*x+dx*k)/3,Math.round(3*y+dy*k)/3)
        outer.push([i===columns-1 && a<.5 ? a+columns : a,b,index])
      }
    }
    const edge=outer.map(([a,b],k)=>{
      const r=(k%3===0 ? .67 : .86)+.075*cos(phase+4.3*k)
      return vertex(lerp(u,a,r),lerp(v,b,r),shade+.05*sin(k))
    })
    for (let k=0;k<outer.length;k++) {
      const n=(k+1)%outer.length
      indices.push(center,edge[k],edge[n], edge[k],outer[k][2],edge[n], edge[n],outer[k][2],outer[n][2])
    }
  }
  const shape=new BufferGeometry()
  shape.setAttribute('position',new Float32BufferAttribute(positions,3))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  return part(parent,shape,i=>colors[i],0,0,0)
}

function giraffeLeg(root,s,front) {
  const x=s*.063, z=(front ? .104 : -.136)+s*(front ? .018 : -.017)
  const hoof=sewn(root,[
    [0,0,0,.013],[0,.029,.038,.013],[.004,.032,.041,.013],
    [.018,.031,.038,.011],[.032,.024,.026,.004],[.036,.018,.02,0],
  ],16,([y,w,d,c],a)=>[w*soft(sin(a),.83),y,c+d*soft(cos(a),.81)],
    ([y],a)=>blend(ink,'#ab6043',.18+15*y-.35*cos(a)**38))
  hoof.position.set(x,0,z)
  const hock=front ? -.002 : -.025
  sewn(root,[
    [.026,0,.02,0],[.037,0,.023,0],[.052,-.005,.021,0],[.07,-.006,.018,0],
    [.14,hock,.019,0],[.169,hock,.023,0],[.182,hock,.026,0],[.201,hock,.024,0],
    [.218,hock,.022,0],[.252,hock*.59,.023,0],
  ],14,([y,c,r],a)=>[x+r*sin(a),y,z+c+r*cos(a)],
    ([y],a)=>blend('#e09a51',linen,.7+.12*cos(a)-.44*cos(y*33)))
  patches(root,(t,a)=>{
    const w=(.022+(front ? .02 : .032)*smoothstep(t,.05,.76))*(1-smoothstep(t,.82,1))
    const d=w*(1.14+.21*sin(PI*t))
    const c=hock*(1-t)+(front ? -.008 : .015)*sin(PI*t)
    return [x*(1-.15*t)+w*sin(a),.214+.227*t,z+c+d*cos(a)]
  },3,4,([,y],a,dye)=>blend(blend(linen,honey,smoothstep(y,.21,.34)),mahogany,
    dye*smoothstep(y,.21,.301)*(.86+.1*sin(a))))
}

function giraffeHead(head) {
  sewn(head,[
    [-.072,.001,0,0],[-.067,0,.035,.035],[-.05,.003,.062,.061],
    [-.022,.007,.079,.076],[.011,.004,.084,.079],[.037,0,.079,.074],
    [.063,-.003,.069,.06],[.087,-.011,.059,.046],[.105,-.015,.055,.04],
    [.121,-.018,.056,.036],[.138,-.018,.055,.034],[.153,-.019,.047,.029],
    [.162,-.02,.029,.021],[.166,-.021,0,0],
  ],28,([z,y,w,h],a)=>[w*sin(a),y-h*cos(a),z],([z],a)=>{
    const fur=blend('#d4772c',honey,.5+.4*sin(3*a)**2-.26*cos(a))
    const velvet=blend('#c4744b','#ffe0ad',.72-.14*cos(a)+.18*sin(a*4))
    return blend(fur,velvet,smoothstep(z+.021*cos(a),.074,.117))
  })
  eyes(head,.066,.019,.06,.0175,.93,-.17)
  const jaw=joint(head,'Jaw',0,-.045,.066)
  oval(jaw,'#683028',0,-.002,.052,.048,.017,.042,16)
  oval(jaw,'#ffdda9',0,-.012,.042,.051,.019,.049,18)
  for (const s of sides) {
    const nostril=oval(head,'#75392e',s*.03,-.009,.158,.0078,.012,.004,10)
    nostril.rotation.set(-.46,s*.54,-s*.58)
    cord(head,'#65322b',.0027,[[0,-.045,.146],[s*.025,-.048,.149],
      [s*.042,-.043,.14],[s*.053,-.028,.122]],8)
    cord(head,'#864325',.0034,[[s*.044,.045,.063],[s*.057,.048,.054],[s*.07,.04,.045]],6)
    for (let k=0;k<2;k++) {
      cord(head,ink,.0019,[[s*.076,.026+k*.005,.055],[s*.085,.029+k*.007,.049],
        [s*.092,.034+k*.008,.04+k*.008]],4)
    }
    for (const [x,y,z,r] of [[.081,.002,.019,.012],[.077,-.019,.012,.009],[.074,.02,-.022,.015]]) {
      oval(head,'#b35a29',s*x,y,z,.004,r,r,8).rotation.y=-s*.16
    }
    const ear=joint(head,`GiraffeEar${s}`,s*.057,.047,-.022)
    ear.rotation.z=-s*1.13
    sewn(ear,[
      [-.01,.011],[.007,.019],[.026,.029],[.05,.034],[.072,.03],[.089,.02],[.101,.006],[.102,0],
    ],20,([y,w],a)=>[w*sin(a),y,w*(.46*cos(a)-.6*Math.max(0,cos(a))**5)-.15*y],
    ([y],a)=>blend(blend(honey,linen,.33+.6*sin(a)**4),'#c16948',
      smoothstep(cos(a),.37,.84)*smoothstep(y,0,.037)))
    sewn(head,[
      [.055,.019,honey],[.073,.018,honey],[.09,.013,'#d98236'],[.109,.012,'#ac5429'],
      [.117,.018,mahogany],[.126,.019,mahogany],[.135,.014,mahogany],[.139,0,'#a5512e'],
    ],14,([y,w],a)=>[s*(.025+.17*y)+w*sin(a),y,-.01-.16*y+w*cos(a)],
    ([,,shade],a)=>blend(shade,'#4d2526',.12+.12*sin(6*a)))
  }
  for (const s of [-1,0,1]) {
    sewn(head,[[0,.016],[.012,.017],[.025,.013],[.036,.006],[.04,0]],10,
      ([t,r],a)=>[s*.016+r*sin(a)+t*.31,.066+t-.008*s*s,.015+r*cos(a)-t*.59],
      ([t])=>blend(mahogany,'#b65a2a',t*22))
  }
  const sprig=joint(jaw,'Acacia',0,0,.083)
  cord(sprig,'#8c9e32',.003,[[0,0,0],[.018,.008,.027],[.037,.004,.065]],5)
  for (const [x,z,angle] of [[.008,.016,-.72],[.016,.031,1.43],[.026,.045,.35]]) {
    const leaf=sewn(sprig,[[0,0],[.02,.016],[.038,.018],[.056,.011],[.069,0]],10,
      ([u,r],a)=>[r*sin(a),-r*.32*cos(a)+u*.26-6*u*u,u],
      ([u],a)=>blend('#568627','#d3ec50',.31+u*4+.42*cos(a)**8))
    leaf.position.set(x,.006,z)
    leaf.rotation.y=angle
  }
  sprig.scale.setScalar(.001)
}

function giraffe() {
  const root=joint(null,'Giraffe')
  patches(root,(t,a)=>{
    const r=sin(PI*t)**.87
    return [.112*r*sin(a),.431+.022*sin((t-.5)*PI)-.118*r*cos(a),-.015-.208*cos(PI*t)]
  },9,7,([,y],a,dye)=>blend(blend(honey,linen,smoothstep(cos(a),.43,.96)),
    '#84301c',dye*(1-smoothstep(cos(a),.68,.97))*(.95+.05*cos(16*y))))
  for (const s of sides) for (const fore of [false,true]) giraffeLeg(root,s,fore)
  const tail=joint(root,'GiraffeTail',0,.436,-.202)
  cord(tail,'#e79845',.009,[[0,0,0],[.02,-.032,-.046],[.031,-.119,-.049],[.049,-.192,-.063]],10)
  sewn(tail,[[-.246,0],[-.228,.014],[-.206,.019],[-.19,.017],[-.174,.008],[-.167,0]],
    12,([y,r],a)=>[.037-.24*(y+.22)+r*sin(a)+.03*smoothstep(-y,.21,.25),y,-.066+r*cos(a)],
    ([y],a)=>blend('#4c2325','#99482a',.37+.24*cos(5*a)+.1*sin(y*54)))
  const neck=joint(root,'GiraffeNeck',0,.489,.098)
  patches(neck,(t,a)=>{
    const r=(.045+.046*(1-t)**2)*(.41+.59*smoothstep(t,0,.16))
    return [r*sin(a),-.045+.41*t,.09*t+.002*sin(PI*t)+r*1.14*cos(a)]
  },6,7,([,y],a,dye)=>blend(blend(honey,'#ffe6a9',.53+.45*cos(a)), '#91391e',
    dye*(1-.91*smoothstep(cos(a),.66,.97))*(.91+.08*sin(14*y))))
  const mane=Array.from({length:39},(_,i)=>i/38)
  sewn(neck,mane,10,(t,a)=>{
    const z=.09*t-(.045+.046*(1-t)**2)*1.14
    const r=(.022+.004*sin(PI*t*16))*smoothstep(t,.04,.23)
    return [.015*sin(a),-.045+.41*t,z-.009+r*cos(a)]
  },(t,a)=>blend('#53222a','#a34922',.55+.35*sin(PI*t*16+.49*cos(a))))
  // Bend the spots and the mane along the same circular arc as the skull.
  for (const mesh of neck.children) {
    const curved=mesh.geometry.clone(), p=curved.attributes.position
    for (let i=0;i<p.count;i++) {
      const y=p.getY(i), z=p.getZ(i)
      const a=Math.max(y,0)*1.6, r=.625-z
      if (y>0) p.setXYZ(i,p.getX(i),r*sin(a),.625-r*cos(a))
    }
    curved.computeVertexNormals()
    for (const key of ['position','normal']) mesh.geometry.morphAttributes[key]=[curved.attributes[key]]
  }
  giraffeHead(joint(neck,'GiraffeHead',0,.352,.09))
  return root
}

const chocolate='#4f2926', coffee='#85432d', caramel='#c78952', oat='#f5d19a'

function otterFace(head) {
  head.rotation.x=-.58
  sewn(head,[
    [-.19,.018,0,0],[-.176,.021,.087,.077],[-.151,.027,.155,.129],
    [-.106,.027,.205,.177],[-.05,.024,.239,.206],[.014,.015,.253,.212],
    [.072,.003,.249,.201],[.118,-.007,.229,.18],[.158,-.016,.197,.15],
    [.186,-.024,.158,.118],[.203,-.028,.112,.075],[.213,-.03,0,0],
  ],36,([z,y,w,h],a)=>[w*sin(a),y-h*cos(a),z],([z],a)=>{
    const streak=.082*sin(16*a-19*z)+.063*sin(11*a+28*z)
    const cheeks=blend(caramel,oat,.52+.31*cos(a)+streak)
    return blend(coffee,cheeks,.11+.92*smoothstep(z+streak*.27-.052*cos(3*a),-.162,.116))
  })
  for (const s of sides) {
    const ear=sewn(head,[
      [0,-.047,coffee],[.046,-.035,coffee],[.063,-.012,coffee],[.065,.008,caramel],
      [.057,.026,oat],[.049,.031,caramel],[.039,.026,chocolate],[.025,.014,chocolate],[0,.01,'#b96141'],
    ],20,([r,z],a)=>[1.02*r*sin(a),-r*cos(a),z],row=>row[2])
    ear.position.set(s*.213,.091,-.029)
    ear.rotation.y=s*.59
    cord(head,'#965433',.007,[[s*.091,.122,.149],[s*.122,.13,.119],[s*.161,.117,.103]],7)
  }
  eyes(head,.147,.048,.173,.036,.624,-.26)
  oval(head,'#62302a',0,-.089,.195,.103,.039,.042,16)
  oval(head,'#f7d4a3',0,-.107,.188,.102,.037,.047,16)
  for (const s of sides) {
    const pad=oval(head,'#ffe5bd',s*.076,-.046,.2,.103,.071,.07,22)
    pad.rotation.y=s*.32
    cord(head,'#633325',.005,[[0,-.072,.251],[s*.031,-.094,.242],
      [s*.074,-.109,.224],[s*.111,-.101,.206],[s*.13,-.083,.196]],9)
    const whiskers=joint(head,`Whiskers${s}`,s*.103,-.054,.248)
    for (let k=-1;k<=1;k++) {
      const x=.012*(1-k*k), y=.022*k
      oval(whiskers,'#985b3d',s*x,y,.006,.008,.008,.008,7)
      sewn(whiskers,[0,.16,.36,.58,.76,.91,1],7,(t,a)=>{
        const r=.0046*(1-.89*t*t)
        return [s*(x+t*(.24-.024*k*k)),y+.029*sin(t*PI)+.071*t*k+r*sin(a),
          .006+t*.038-.113*t*t-s*r*cos(a)]
      },t=>blend('#dcaa70','#fff6da',.28+t))
    }
  }
  // A wide, rounded triangular nose, with the nostrils tucked under the rim.
  sewn(head,[
    [.22,0,0],[.237,.061,.037],[.26,.076,.045],[.279,.072,.041],
    [.292,.054,.03],[.299,.028,.017],[.301,0,0],
  ],24,([z,w,h],a)=>[w*soft(sin(a),.8)*(1-.25*cos(a)),-.006-h*soft(cos(a),.77),z],
    ([z],a)=>blend(ink,'#755154',.26-.34*cos(a)-.12*smoothstep(z,.27,.3)))
  for (const s of sides) {
    oval(head,ink,s*.038,-.014,.292,.015,.009,.006,9).rotation.set(0,s*.52,s*-.38)
  }
}

function otterLimbs(body,s) {
  const foot=joint(body,`Flipper${s}`,s*.11,0,.426)
  sewn(foot,[
    [-.082,-.023,0,0],[-.038,-.013,.081,.069],[.018,.002,.093,.075],
    [.072,.011,.082,.062],[.125,.028,.067,.048],[.158,.044,.07,.04],
    [.196,.064,.084,.034],[.246,.098,.092,.036],[.282,.129,.084,.034],
    [.305,.146,.066,.026],[.316,.152,.047,.012],[.32,.156,0,0],
  ],32,([z,y,w,h],a)=>{
    const x=sin(a)
    const toes=smoothstep(z,.16,.3)*cos(14.3*x)
    return [s*.27*z+x*w,y-h*cos(a)+.007*toes,z+.011*toes+.024*x*s]
  },([z],a)=>blend(chocolate,coffee,.68+.18*cos(14.3*sin(a))-.27*cos(a)-.44*smoothstep(z,.16,.3)))
  const arm=joint(body,`OtterPaw${s}`,s*.179,.013,-.143)
  sewn(arm,[
    [-.055,0,0,0],[0,.003,.068,0],[.046,.03,.077,.045],[.091,.039,.075,.095],
    [.131,.023,.066,.143],[.161,-.004,.062,.173],[.19,-.039,.065,.197],
    [.22,-.066,.065,.21],[.251,-.075,.052,.217],[.269,-.076,.031,.218],[.273,-.076,0,.218],
  ],18,([y,x,r,z],a)=>[s*x+r*sin(a),y,z+1.08*r*cos(a)],
    ([y],a)=>blend(blend(coffee,caramel,.26+.22*sin(a*s)),chocolate,smoothstep(y,.13,.24)))
  for (let k=-1;k<=1;k++) {
    const finger=oval(arm,'#673629',s*(-.077+.006*k),.252-.008*k*k,.217+.031*k,
      .037,.033,.022,10)
    finger.rotation.z=s*.47
  }
}

function scallop(body) {
  const shell=joint(body,'Scallop',0,.257,.102)
  shell.rotation.x=-.94
  // Two valves meet along a fluted lip; the ribs fan out from the narrow hinge.
  const rows=Array.from({length:21},(_,k)=>k/20)
  sewn(shell,rows,44,(t,a)=>{
    const u=(a<=PI/2 ? a : a<=1.5*PI ? PI-a : a-2*PI)*2/PI
    const rib=cos(10*PI*u)
    const w=.029+.109*sin(t*PI*.72)
    const h=.029*sin(PI*t)**.72*(1+.24*rib)
    return [w*u,-.103+t*(.235-.08*u*u+.005*rib),h*soft(cos(a),.35)]
  },(t,a)=>{
    const rib=cos(20*a)
    const blush=blend('#cb4427','#ff9b57',.46+.46*rib)
    return blend(blush,'#fff4bc',.12+.1*rib+.79*smoothstep(t,.69,.97)+.43*(1-smoothstep(t,0,.23)))
  })
}

function otter() {
  const root=joint(null,'Otter')
  const body=joint(root,'Float')
  sewn(body,[
    [-.574,.08,0,0],[-.537,.072,.096,.102],[-.461,.057,.159,.143],
    [-.375,.041,.198,.159],[-.298,.025,.214,.174],[-.173,.012,.228,.186],
    [-.048,0,.234,.194],[.083,0,.241,.2],[.204,-.008,.233,.192],
    [.311,-.018,.209,.175],[.408,-.027,.177,.142],[.494,-.046,.12,.092],[.539,-.055,0,0],
  ],36,([z,y,w,h],a)=>[w*sin(a),y-h*cos(a),z],([z],a)=>{
    const streak=.07*cos(14*a-8*z)+.046*sin(11*a+9*z)
    const bib=smoothstep(-cos(a)+streak,.44,1)*(1-smoothstep(z,-.26,.22))
    return blend(blend(chocolate,coffee,.51+streak-.43*cos(a)),caramel,bib)
  })
  const tail=joint(body,'OtterTail',0,-.068,.402)
  sewn(tail,[
    [0,0,.099,.077,0],[.1,-.024,.089,.06,-.014],[.2,-.047,.069,.047,-.041],
    [.29,-.048,.056,.036,-.077],[.38,-.031,.041,.028,-.12],
    [.456,.009,.026,.019,-.174],[.487,.028,.014,.01,-.207],[.497,.034,0,0,-.223],
  ],18,([z,y,w,h,x],a)=>[x+w*sin(a),y-h*cos(a),z],([z],a)=>blend(chocolate,coffee,.62-.27*cos(a)-z))
  otterFace(joint(body,'OtterHead',0,.15,-.422))
  for (const s of sides) otterLimbs(body,s)
  scallop(body)
  return root
}

await exportModel('giraffe',giraffe)
await exportModel('otter',otter)
