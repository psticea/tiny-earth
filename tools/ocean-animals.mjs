import { MathUtils, Vector3, CatmullRomCurve3 } from 'three'
import { joint, sewn, oval, cord, blend, soft, exportModel } from './models.mjs'

const { abs, cos, sin, PI, sqrt } = Math
const { smoothstep, lerp } = MathUtils
const sides = [-1,1]
const ink = '#1c2133', shell = '#fff6e1', pearl = '#e7efea'

// Measurements are in sea-level world units, before exportModel normalizes the rig.
function stations(rows, steps = 2) {
  const result = []
  for (let i=0; i<rows.length-1; i++) {
    const a=rows[Math.max(0,i-1)], b=rows[i], c=rows[i+1], d=rows[Math.min(i+2,rows.length-1)]
    for (let j=0; j<steps; j++) {
      const t=j/steps
      result.push(b.map((v,k)=>v+t*.5*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k])))))
    }
  }
  return [...result,rows.at(-1)]
}

function bend(mesh, ...poses) {
  const geo=mesh.geometry
  const frames=poses.map(pose=>{
    const frame=geo.clone(), v=frame.attributes.position
    for (let i=0;i<v.count;i++) v.setXYZ(i,...pose(v.getX(i),v.getY(i),v.getZ(i)))
    frame.computeVertexNormals()
    return frame.attributes
  })
  geo.morphAttributes.position=frames.map(frame=>frame.position)
  geo.morphAttributes.normal=frames.map(frame=>frame.normal)
}

function eye(head, s, x, y, z, r, angle) {
  const a=s*angle
  oval(head,'#43536a',s*x,y,z,1.46*r,1.25*r,.68*r).rotation.y=a
  oval(head,'#251c28',s*x+.36*r*sin(a),y,z+.36*r*cos(a),r,r,.67*r).rotation.y=a
  oval(head,shell,s*x+r*(.96*sin(a)-.29*cos(a)),y+.32*r,
    z+r*(.96*cos(a)+.29*sin(a)),.24*r,.24*r,.19*r,8)
}

function dorsal(body, rows, shade) {
  return sewn(body,stations(rows),14,([y,z,w,d],a)=>[w*sin(a),y,z+d*cos(a)],
    (row,a,j)=>blend(ink,shade,.25+.32*cos(a)+.4*j/(rows.length*2)))
}

function manta() {
  const root=joint(null,'Manta'), body=joint(root,'Glide')
  const indigo='#213056', cobalt='#476894', silver='#b5d4de'
  // One unbroken disc: distance from spine, camber, leading and trailing edges, thickness.
  const half=[
    [0,.002,.148,-.159,.052],[.028,.002,.149,-.147,.05],[.052,.003,.15,-.126,.045],
    [.073,.006,.147,-.118,.04],[.087,.006,.137,-.115,.037],[.1,.005,.12,-.112,.033],
    [.124,.003,.113,-.105,.028],[.151,.002,.104,-.094,.024],[.184,.005,.09,-.084,.02],
    [.217,.014,.073,-.078,.017],[.254,.032,.051,-.078,.014],[.29,.056,.022,-.088,.011],
    [.32,.079,-.007,-.105,.009],[.346,.105,-.041,-.12,.007],[.363,.122,-.075,-.127,.006],
    [.373,.131,-.1,-.13,.004],[.376,.135,-.119,-.127,.002],[.375,.136,-.125,-.125,0],
  ]
  const rows=stations([...half.slice(1).reverse().map(([x,...row])=>[-x,...row]),...half])
  function disc([x,y,front,rear,h],a) {
    const f=cos(a), tip=smoothstep(abs(x),.1,.36)
    const chord=lerp(rear,front,.5+.5*soft(f,.88))
    const crown=lerp(.56+.48*f,.85+.23*f,tip)
    return [x,y-h*sin(a)*crown+.009*f*tip,chord]
  }
  const skin=sewn(joint(body,'Mantle'),rows,38,disc,(row,a)=>{
    const [x,,z]=disc(row,a), w=abs(x)
    const edge=smoothstep(abs(cos(a)),.88,1)
    // Two angular white shoulder blazes, separated by the dark T of M. birostris.
    const bib=smoothstep(w,.022,.045)*(1-smoothstep(w,.115,.226))*
      smoothstep(z+.5*w,.016,.09)*(1-smoothstep(z+.21*w,.092,.125))
    const wash=.12+.39*edge+.085*cos(36*z+24*w)+.34*smoothstep(w,.18,.38)
    const dapples=smoothstep(sin(133*w+17*z)+cos(93*z-26*w),1.26,1.99)
    const back=blend(blend(indigo,cobalt,wash),silver,.89*bib+.24*dapples)
    const underside=blend(shell,silver,.08+.54*smoothstep(w,.151,.317))
    const hem=.09+.48*edge+.36*smoothstep(w,.255,.39)
    return blend(back,underside,smoothstep(sin(a),hem-.1,hem+.16))
  })
  bend(skin,(x,y,z)=>{
    const reach=smoothstep(abs(x),.112,.43)
    return [x+Math.sign(x)*.026*reach,y-reach*(.184-.13*z),z+.019*reach]
  })
  dorsal(body,[[.001,-.123,.018,.046],[.022,-.129,.012,.03],
    [.045,-.148,.006,.016],[.057,-.166,0,0]],cobalt)

  const tail=joint(body,'Whip',0,0,-.133)
  const path=new CatmullRomCurve3([[0,0,0],[.012,.008,-.048],[.028,.009,-.108],
    [.025,.002,-.158],[-.006,-.018,-.217],[-.038,-.064,-.255],[-.043,-.124,-.274]]
    .map(p=>new Vector3(...p)))
  sewn(tail,Array.from({length:24},(_,i)=>i/23),10,(t,a)=>{
    const p=path.getPoint(t), r=.013*(1-t)**4+.004*(1-t**8)
    return [p.x+r*sin(a),p.y+r*cos(a),p.z-r*cos(a)*t**3]
  },(t,a)=>blend(indigo,cobalt,.33+.21*cos(a)+.37*t))
  for (const s of sides) {
    const horn=joint(body,`Cephalic${s}`,s*.065,.002,.127)
    // Rolled, pale-lined feeding fins bordering the terminal mouth.
    sewn(horn,stations([[0,0,0,.029,.019],[.023,.001,.002,.024,.019],
      [.049,-.002,.009,.021,.014],[.069,-.01,.019,.018,.011],
      [.083,-.018,.029,.012,.008],[.09,-.024,.034,0,0]]),20,
      ([z,x,y,w,h],a)=>[s*x+w*sin(a),y-h*cos(a)+.54*s*w*sin(a),z],
      ([z],a)=>blend(indigo,pearl,smoothstep(-s*sin(a)-.6*cos(a)+z*3,.05,.69)))
    oval(body,indigo,s*.084,.01,.131,.022,.022,.02)
    eye(body,s,.094,.014,.141,.0115,.94)
    sewn(body,stations([[-.167,.001,0,0,.039],[-.15,0,.011,.005,.034],
      [-.119,0,.023,.011,.029],[-.097,0,0,0,.017]]),12,
      ([z,y,w,h,x],a)=>[s*x+w*sin(a),y-h*cos(a),z],indigo)
    // Follow the actual disc surface for the gill slits and identifying belly spots.
    for (let i=0;i<5;i++) {
      const gills=[]
      for (const row of rows) {
        const [x,,front,rear]=row
        if (s*x<.012 || s*x>.085-i*.004) continue
        const z=.091-.021*i-.24*abs(x)+.006*sin(52*abs(x))
        const a=Math.acos(soft((2*z-front-rear)/(front-rear),1/.88))
        gills.push(disc(row,a))
      }
      cord(body,'#557289',.0019,gills,7)
    }
    for (const [i,a,r] of [[1,2.13,.006],[2,2.4,.004],[4,2.18,.007],[6,2.38,.005],[7,2.18,.003]]) {
      const [px,py,pz]=disc(rows[(rows.length>>1)+s*i],a+s*.07)
      oval(body,indigo,px,py,pz,r,.0016,r*1.22,8)
    }
  }
  oval(body,ink,0,.002,.147,.055,.011,.007,20)
  cord(body,silver,.0035,[[-.049,.001,.148],[-.028,-.008,.15],[0,-.01,.151],
    [.028,-.008,.15],[.049,.001,.148]],14)
  return root
}

function whale() {
  const root=joint(null,'Humpback'), body=joint(root,'Sounding'), back=joint(body,'Baleen')
  const slate='#435571', blue='#71899d', glacier='#b4d2d7'
  const rows=stations([
    [-.414,.027,0,0],[-.394,.028,.03,.011],[-.362,.031,.037,.021],
    [-.325,.036,.029,.026],[-.284,.041,.031,.037],[-.231,.041,.038,.048],
    [-.177,.035,.047,.059],[-.123,.025,.061,.075],[-.065,.012,.079,.093],
    [-.001,.002,.093,.108],[.077,-.004,.103,.12],[.14,-.004,.108,.126],
    [.193,-.003,.106,.124],[.239,-.003,.102,.114],[.292,-.008,.096,.096],
    [.343,-.012,.087,.08],[.391,-.011,.072,.065],[.427,-.009,.053,.049],
    [.449,-.005,.029,.029],[.456,-.002,0,0],
  ],3)
  function shape([z,y,w,h],a) {
    const bow=smoothstep(z,.176,.39)
    const x=w*soft(sin(a),1-.21*bow)
    const ridge=.006*bow*(1-smoothstep(abs(x),0,.02))*(1-smoothstep(z,.4,.46))
    return [x,y-h*soft(cos(a),1-.25*bow)+ridge*Math.max(0,-cos(a)),z]
  }
  const hull=sewn(back,rows,32,shape,([z],a)=>{
    const fleck=.06*cos(53*z+8*a)+.05*sin(5*a-91*z)
    const cape=blend(slate,blue,.25-.33*cos(a)+fleck)
    const mask=.31-.24*sin(13*z-.95)-.12*cos(5*a+4*z)
    const throat=blend(glacier,shell,.5+.24*cos(a*16)+fleck)
    return blend(cape,throat,smoothstep(cos(a),mask,mask+.34))
  })
  // Bend from behind the shoulders, rotating the flukes as one broad foil
  // rather than stretching the narrow peduncle as the whale sounds.
  const flex=[-.59,.67].map(angle=>(x,y,z)=>{
    if (z>=0) return [x,y,z]
    const run=.33, part=Math.min(-z,run), a=angle*part/run
    return [x,y*cos(a)+run*(1-cos(a))/angle-(z+part)*sin(a),
      y*sin(a)-run*sin(a)/angle+(z+part)*cos(a)]
  })
  bend(hull,...flex)
  const fin=dorsal(back,[[.067,-.157,.019,.09],[.093,-.158,.016,.064],
    [.107,-.169,.013,.042],[.122,-.19,.009,.022],[.13,-.204,.005,.012],
    [.133,-.217,0,0]],blue)
  bend(fin,...flex)

  for (const s of sides) {
    const fluke=sewn(back,stations([
      [0,.028,-.31,-.388,.016],[.012,.028,-.312,-.411,.017],
      [.03,.028,-.316,-.427,.017],[.056,.029,-.318,-.436,.015],
      [.087,.031,-.321,-.444,.014],[.117,.036,-.334,-.451,.012],
      [.145,.043,-.358,-.465,.01],[.17,.054,-.388,-.48,.008],
      [.19,.068,-.423,-.493,.006],[.201,.078,-.458,-.5,.004],
      [.204,.083,-.488,-.499,.002],[.203,.084,-.499,-.499,0],
    ]),20,([x,y,front,rear,h],a)=>{
      const scallop=.0026*sin(259*x)*smoothstep(x,0,.02)*(1-smoothstep(x,.17,.2))
      return [s*x,y-s*h*sin(a)+.005*sin(PI*x/.204)*cos(a),lerp(rear+scallop,front,.5+.5*cos(a))]
    },([x],a)=>{
      const paint=smoothstep(x,.016,.055)*(1-smoothstep(x,.15,.201))
      const edge=cos(a)+.16*sin(97*x)+.13*sin(241*x+s)
      const patch=smoothstep(s*sin(a),-.38,.4)*smoothstep(edge,-1,-.38)
      return blend(blend(slate,blue,.51+.3*cos(a)),pearl,paint*patch+.63*smoothstep(-edge,.68,1.17))
    })
    bend(fluke,...flex)

    const arm=joint(body,`Pectoral${s}`,s*.076,-.008,.121)
    // Knobbed leading edge, long white paddle and a dark shoulder saddle.
    sewn(arm,stations([[0,0,.064,-.056,.028],[.03,.009,.047,-.079,.025],
      [.066,.019,.023,-.105,.022],[.105,.022,-.016,-.143,.019],
      [.142,.017,-.069,-.168,.016],[.174,.008,-.128,-.203,.013],
      [.196,-.004,-.174,-.232,.011],[.211,-.015,-.213,-.249,.008],
      [.218,-.023,-.251,-.256,.003],[.218,-.024,-.256,-.256,0]],5),16,
    ([x,y,front,rear,h],a)=>{
      const bumps=.004*cos(239*x)*smoothstep(x,.014,.06)*(1-smoothstep(x,.167,.218))
      return [s*x,y-s*h*sin(a)-.005*cos(a),lerp(rear,front+bumps,.5+.5*cos(a))]
    },([x],a)=>{
      const mask=x+.029*cos(a)+.014*sin(81*x+3*cos(a))+.049*s*sin(a)
      return blend(slate,blend(glacier,shell,.57+.32*cos(a)),smoothstep(mask,.02,.092))
    })
    eye(body,s,.104,.009,.211,.0105,1.38)
    const snout=rows.filter(([z])=>z>=.207)
    const lip=snout.map(row=>shape(row,s*(PI/2+.03+.31*sin((row[0]-.302)*15))))
    cord(body,ink,.0033,lip,23)
    for (let i=0;i<6;i++) {
      const groove=rows.filter(([z])=>z>.026+i*.019 && z<.453-i*.002)
        .map(row=>shape(row,s*(.095+.19*i)*(.84+.16*sin(10*row[0]))))
      cord(body,'#92aebd',.0017,groove,19)
    }
    for (const [rowIndex,angle] of [[41,.78],[44,.85],[47,.89],[50,.88],[53,.9],
      [43,.2],[46,.18],[49,.22],[52,.24],[55,.3]]) {
      const [x,y,z]=shape(rows[rowIndex],PI+s*angle)
      const r=(angle>.5 ? .008 : .006)*(1+.19*sin(rowIndex))
      oval(body,blend(slate,blue,.72+.24*sin(rowIndex+s)),x,y,z,r,r*.83,1.17*r,9)
    }
    oval(body,blue,s*.01,.115,.224,.014,.006,.022).rotation.x=.2
    const nostril=oval(body,ink,s*.009,.121,.224,.006,.002,.012)
    nostril.rotation.set(.21,s*.33,0)
  }
  return root
}

await exportModel('manta',manta)
await exportModel('whale',whale)
