import * as T from 'three'
import { blend, cord, exportModel, joint, oval, part, sewn, soft } from './models.mjs'

const { abs, sin, cos, PI } = Math
const tau = 2*PI
const sides = [-1,1]
const steps = n => Array.from({length:n+1},(_,i)=>i/n)
const ivory = '#fff4d9', shadow = '#624138', brass = '#e8a144'

// Turn a painted profile on the wheel. Low exponents give dressed masonry.
function turn(root,x,z,rows,count=16,power=1,depth=1) {
  return sewn(root,rows,count,([y,r],a)=>[x+r*soft(sin(a),power),y,z+depth*r*soft(cos(a),power)],
    ([,,c],a)=>blend(c,shadow,.043*(1+cos(4*a+.6))))
}

function slab(root,c,x,y,z,w,h,d,b=.009,taper=0) {
  b=Math.min(b,h*.35,w*.22,d*.22)
  const rows=[[0,b,0],[0,b*.84,1],[b,0,1],[h-b,0,1],[h,b*.84,1],[h,b,0]]
  const n=h<.05 || Math.max(w,d)<.24 ? 8 : 12
  const mesh=sewn(root,rows,n,([v,i,r],a)=>{
    const q=Math.floor((a+.001)*2/PI)*PI/2, arc=q+(a-q)*n/(n-4)
    const bevel=(s,f)=>r*((s/2-b-v/h*taper)*Math.sign(f(q+PI/4))+(b-i)*f(arc))
    return [bevel(w,sin),v,bevel(d,cos)]
  },([v])=>blend(c,shadow,.28*(1-v/h)))
  mesh.position.set(x,y,z)
  return mesh
}

function patch(root,columns,rows,point,tint) {
  const vertices=[], indices=[]
  const n=columns.length
  for(const row of rows) for(const col of columns) {
    const i=vertices.length/3
    if (i>=n && i%n) indices.push(i-n-1,i-n,i-1,i-n,i,i-1)
    vertices.push(...point(col,row))
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return part(root,g,i=>tint(columns[i%n],rows[Math.floor(i/n)]),0,0,0)
}

function island(root,w,d,colors,power=.72,wave=.029) {
  const [shade,rim,lip,center]=colors
  sewn(root,[[0,0,shade],[0,.9,shade],[.035,.98,rim],[.074,1,rim],
    [.105,.96,lip],[.119,.86,lip],[.121,.64,center],[.12,0,center]],48,
  ([y,r],a)=>{
    const k=r*(1+wave*(sin(a*6)+.55*cos(a*9+.4)))
    return [w*k*soft(sin(a),power),y,d*k*soft(cos(a),power)]
  },([,,c],a)=>blend(c,shadow,.07*(1+sin(6*a))))
}
const sea=['#315d72','#48a6b4','#90e2d2','#43b7c3']
const grass=['#584842','#87634c','#adbf53','#718d41']
const sand=['#894333','#cd7142','#ffbc74','#ec9a5a']

function taj() {
  const root=joint(null,'Taj')
  const marble='#fff7e8', shade='#bea698', blue='#36778a'
  island(root,.586,.63,['#8e5546','#c07052','#ffda9f','#a4b84d'],.46,.006)
  slab(root,'#d5946e',0,.107,-.143,1.084,.058,.825,.02)
  slab(root,marble,0,.16,-.143,1.096,.037,.837)
  slab(root,marble,0,.184,-.134,.627,.312,.613,.078)
  slab(root,'#f5cd9d',0,.484,-.134,.655,.021,.637)
  slab(root,marble,0,.503,-.134,.648,.02,.637)
  // Recessed pointed portals, with a stepped sandstone and turquoise inlay.
  for(let j=0;j<4;j++) {
    const angle=j*PI/2, s=sin(angle), c=cos(angle)
    const at=(x,y,z)=>[x*c+z*s,y,-.134+z*c-x*s]
    slab(root,marble,...at(0,.197,.309),.284,.341,.067).rotation.y=angle
    slab(root,brass,...at(0,.527,.309),.296,.016,.08).rotation.y=angle
    function arch(dx,base,d,w,h,n) {
      const profile=[[-1,0],[-1,.58],[-.87,.75],[-.57,.88],[0,1],[.57,.88],[.87,.75],[1,.58],[1,0]]
      // Right to left around the top: the center of the arch faces out.
      patch(root,profile.slice().reverse(),n ? [[1.12,0,shade],[1,.005,ivory],[.9,.006,blue],
        [.84,.005,'#283e50'],[.6,.004,'#4a7074'],[0,.004,'#182f49']] :
        [[1,0,shade],[.82,.004,blue],[0,.004,'#244659']],
      ([u,v],[r,z])=>at(dx+w*u*r,base+h*v*r,d+z),(_,row)=>row[2])
    }
    arch(0,.198,.344,.107,.286,true)
    for(const side of sides) {
      for(const y of [.204,.349]) arch(side*.208,y,.316,.047,.121,false)
      cord(root,'#d59e5b',.006,[at(side*.131,.204,.343),at(side*.131,.529,.343)],1)
    }
  }
  function dome(x,z,y,w,h,n) {
    const rows=[[0,.81,shade],[.08,.86,ivory],[.14,.81,marble],[.22,.81,shade],[.24,.92,ivory],
      [.39,1,'#ead4bd'],[.54,.965,marble],[.66,.835,marble],[.75,.621,marble],
      [.823,.31,'#ffdf92'],[.854,.164,brass],[.88,.19,brass],[.9,.08,brass],[1,.012,brass]]
    turn(root,x,z,rows.map(([v,r,c])=>[y+v*h,r*w,c]),n)
  }
  dome(0,-.134,.513,.214,.487,32)
  for(const s of sides) for(const t of sides) {
    const x=s*.464, z=-.143+t*.343
    dome(s*.228,-.134+t*.218,.513,.076,.193,12)
    const rows=[[.196,.06,shade],[.224,.054,ivory]]
    for(let i=0;i<3;i++) {
      const r=.045-i*.004, y=.23+.133*i
      rows.push([y,r,marble],[y+.1,r-.005,marble],[y+.111,r+.009,shade],
        [y+.122,r+.01,ivory],[y+.132,r+.008,brass])
    }
    turn(root,x,z,[...rows,[.633,.034,blue],[.678,.032,blue]],12)
    dome(x,z,.675,.051,.114,12)
  }
  slab(root,'#fbdfa4',0,.119,.417,.356,.022,.377)
  slab(root,'#237e9d',0,.132,.417,.319,.015,.36)
  slab(root,'#65d9d6',0,.14,.417,.298,.012,.337)
  for(const s of sides) {
    cord(root,'#f3e3af',.008,[[s*.153,.153,.248],[s*.153,.153,.59]],1)
    for(let i=0;i<3;i++) {
      const x=(.27+.059*i)*s,z=.49-.078*i
      oval(root,'#4b7e45',x,.147,z,.047,.068,.052,8)
      oval(root,'#8caf44',x,.178,z,.037,.082,.04,8)
    }
  }
  return root
}

function liberty() {
  const root=joint(null,'Liberty')
  const mint='#76c8a5', copper='#409e8e', dark='#226d69', cream='#e8bb83'
  island(root,.417,.353,sea,.89)
  // Star fort and rusticated pedestal.
  sewn(root,[[.101,1,'#795344'],[.15,1,'#ad7c61'],[.164,.97,'#f5c695'],[.165,0,'#9eb550']],44,
    ([y,r],a)=>[.3*r*sin(a)*(1+.114*cos(11*a)),y,.28*r*cos(a)*(1+.114*cos(11*a))],row=>row[2])
  turn(root,0,0,[[.163,.191,shadow],[.186,.194,cream],[.197,.161,cream],[.228,.152,'#a46b54'],
    [.244,.163,cream],[.257,.161,'#ffd8a1'],[.264,.14,'#b88466'],[.337,.117,cream],
    [.348,.139,'#ad7e61'],[.363,.143,'#ffda98'],[.369,.117,shadow],[.38,.112,'#5c7e71'],
    [.382,0,dark]],20,.27)
  for(let i=0;i<4;i++) {
    const a=i*PI/2
    for(const x of [-.066,0,.066]) {
      const p=slab(root,'#7b5448',x*cos(a)+.134*sin(a),.265,.134*cos(a)-x*sin(a),.038,.053,.009)
      p.rotation.set(-.3,a,0,'YXZ')
    }
  }
  // A shifted hip and one bent knee carry the gathering folds.
  const dress=[[.372,.114,0],[.383,.125,0],[.404,.12,0],[.438,.107,.003],
    [.495,.102,.009],[.53,.096,.014],[.558,.087,.01],[.59,.082,.004],
    [.615,.078,0],[.645,.088,0],[.677,.109,0],[.698,.102,0],[.71,.067,0],[.715,0,0]]
  const pleat=(y,a)=>sin(10*a+sin(7*y+a)+2*y)+.47*cos(16*a-4*y)
  sewn(root,dress,48,([y,r,x],a)=>{
    const k=r*(1+.11*pleat(y,a))
    return [x+k*sin(a),y,.79*k*cos(a)+.025*Math.exp(-((y-.505)**2)*605)*cos(a-.42)**9]
  },([y],a)=>blend(dark,mint,.38+.37*pleat(y,a)+.62*(y-.45)))
  for(let i=0;i<4;i++) {
    const y=.713-.031*i
    cord(root,i%2 ? copper : mint,.011,[[-.089,y-.083,.014],[-.048,y-.1,.063],
      [.018,y-.068,.079],[.077,y,.046]],12)
  }
  // Raised right arm, torch cup and separately lightable flame.
  cord(root,mint,.031,[[-.068,.674,0],[-.118,.74,.007],[-.14,.843,.012]],9)
  cord(root,copper,.049,[[-.057,.662,0],[-.108,.705,0],[-.112,.757,.006]],6)
  cord(root,mint,.015,[[-.065,.721,.019],[-.113,.727,.047],[-.153,.741,.022]],7)
  oval(root,mint,-.141,.838,.01,.035,.043,.032,12)
  turn(root,-.141,.01,[[.788,.012,dark],[.867,.016,copper],[.873,.042,dark],
    [.889,.052,brass],[.901,.047,copper],[.908,.029,'#99603b'],[.911,0,brass]],16)
  const flame=joint(root,'Flame',-.141,.91,.01)
  sewn(flame,[[0,.011,0],[.012,.032,0],[.037,.036,.002],[.058,.024,.009],
    [.072,.014,-.002],[.085,.007,-.004],[.09,0,.002]],16,([y,r,x],a)=>[x+r*sin(a),y,r*cos(a)],
    ([y],a)=>blend('#ff851a','#fff48a',y*9+.24*sin(3*a)))
  // Tablet held against the folds of the left sleeve.
  oval(root,copper,.095,.621,0,.055,.086,.055)
  cord(root,mint,.029,[[.112,.575,.022],[.124,.589,.064],[.107,.621,.102]],8)
  slab(root,dark,.081,.558,.078,.091,.154,.036,.007).rotation.z=-.24
  slab(root,'#9ed2a0',.08,.569,.097,.08,.135,.008).rotation.z=-.24
  oval(root,mint,.124,.616,.108,.031,.021,.016)
  oval(root,copper,0,.718,.003,.034,.054,.029)
  oval(root,dark,0,.769,-.021,.079,.086,.065,16)
  oval(root,mint,0,.77,.015,.063,.072,.06,20)
  oval(root,copper,0,.758,.071,.009,.016,.011,8)
  for(const s of sides) {
    oval(root,dark,s*.025,.772,.07,.008,.009,.005,8)
    cord(root,copper,.013,[[s*.012,.81,.062],[s*.052,.793,.047],[s*.061,.732,.023]],9)
  }
  cord(root,dark,.003,[[-.014,.744,.066],[0,.741,.068],[.014,.744,.066]],5)
  turn(root,0,0,[[.795,.077,copper],[.801,.084,mint],[.817,.082,dark],
    [.822,.086,mint],[.835,.074,mint],[.852,.052,copper],[.86,0,mint]],24,1,.935)
  for(let i=-3;i<=3;i++) {
    const a=.47*i
    const ray=part(root,new T.ConeGeometry(.017,.074,8),mint,.108*sin(a),.81+.108*cos(a),-.009)
    ray.rotation.z=-a
  }
  return root
}

function fuji() {
  const root=joint(null,'Fuji')
  const ice='#dce9f6', snow='#fffaf1', dusk='#777fa6'
  island(root,.731,.614,grass,.9,.032)
  // Scalloped snowline follows the radial gullies up to a hollow summit.
  const rows=[[.042,.457,'#547742'],[.108,.592,'#577750'],[.144,.552,'#638661'],[.184,.504,'#497975'],
    [.233,.451,'#658994'],[.32,.381,'#656f98'],[.43,.311,dusk],[.545,.258,'#7c8cb3'],
    [.64,.218,dusk],[.666,.21,'#a2aed3'],[.685,.203,ice],[.78,.17,snow],[.87,.138,ice],
    [.947,.109,snow],[.971,.103,snow],[.977,.088,snow],[.963,.067,ice],[.923,.056,dusk],[.91,0,'#594e6a']]
  const gully=(a,y)=>.52*sin(11*a-y)+.37*sin(17*a+2*y)+.22*cos(25*a-.8)
  sewn(root,rows,96,([y,r],a)=>{
    const cut=gully(a,y)
    const notch=.023*(sin(5*a)+.52*cos(9*a))
    const line=(.11*cut+.046*sin(6*a)-.054*cos(7*a)**6)*Math.exp(-((y-.68)**2)*48)
    const radius=(r-.382*line)*(1+.097*cut+.059*cos(5*a))
    return [radius*sin(a),y+line+notch*y**8,.91*radius*cos(a)]
  },([y,,c],a)=>blend(c,y>.67 ? '#96b1d5' : '#304465',(.94-gully(a,y))*(y>.67?.15:.265)))
  // A red lakeside torii amid blossom-laden boughs.
  for(const s of sides) {
    turn(root,.18+s*.086,.47,[[.098,.014,shadow],[.164,.014,'#863b2d'],[.371,.012,'#d85331']],8)
  }
  slab(root,'#d34b2e',.18,.287,.47,.251,.02,.029)
  slab(root,'#963124',.18,.346,.47,.282,.024,.037)
  cord(root,'#303946',.017,[[.016,.383,.47],[.085,.366,.47],[.18,.364,.47],
    [.275,.366,.47],[.344,.383,.47]],12)
  slab(root,'#ffcf73',.18,.304,.492,.033,.046,.009)
  for(const [x,z,k] of [[-.33,.375,1],[-.45,.285,.75],[.49,.185,.65],[-.21,-.42,.74]]) {
    cord(root,shadow,.017,[[x,.114,z],[x-.02,.2,z],[x+.045,.298*k+.057,z]],6)
    for(let i=0;i<7;i++) {
      const a=i*2.4
      oval(root,['#db7586','#f997af','#ffc0c8'][i%3],x+.067*k*sin(a),
        .17+(.114+i*.014)*k,z+.061*k*cos(a),.076*k,.059*k,.069*k,9)
    }
  }
  return root
}

function colosseum() {
  const root=joint(null,'Colosseum')
  const clay='#c78454', limestone='#efb974', sun='#ffe2a6', shadow='#8f513a'
  island(root,.588,.493,['#8e5b42','#bc794c','#ffe0a1','#ce9052'],.96,.01)
  const count=14
  const at=(u,y,r)=>[r*sin(tau*u/count),y,.833*r*cos(tau*u/count)]
  const bays=[2,2,2,2,3,3,3,3,3,3,3,3,2,2]
  // Each opening is a continuous arch with a rounded reveal and dark inner soffit.
  const arch=[[-.36,0],[-.36,.107],[-.31,.143],[-.18,.171],[0,.183],
    [.18,.171],[.31,.143],[.36,.107],[.36,0]]
  for(let i=0;i<count;i++) {
    for(let level=0;level<bays[i];level++) {
      const y=.119+.232*level, r=.553-.011*level
      patch(root,arch,[[.431,shadow],[r-.014,clay],[r,sun],[r-.006,limestone]],([x,v],[d])=>{
        const k=d===r ? 1.063 : d===r-.006 ? 1.09 : 1
        return at(i+x*k,y+k*v,d)
      },(_,row)=>row[1])
      for(const front of [true,false]) {
        patch(root,front ? arch : arch.slice().reverse(),[0,1],([x,v],t)=>{
          const edge=abs(x)===.36 ? Math.sign(x)*.5 : x
          const k=front ? 1.09 : 1
          return at(i+T.MathUtils.lerp(x*k,edge,t),y+T.MathUtils.lerp(v*k,v===0 ? 0 : .207,t),
            front ? r-.006 : .431)
        },(_,t)=>front ? (t ? clay : limestone) : (t ? shadow : clay))
      }
      const [x,,z]=at(i+.5,y,r-.008)
      turn(root,x,z,[[y,.021,clay],[y+.021,.015,clay],
        [y+.184,.014,limestone],[y+.19,.022,sun],[y+.205,.022,limestone]],6)
      if (level===2 && i>=5 && i<11) {
        const block=slab(root,limestone,...at(i,y+.226,r-.047),.244,.128,.101,.009)
        block.rotation.y=tau*i/count
        slab(root,shadow,...at(i,y+.25,r),.053,.068,.014).rotation.y=tau*i/count
      }
    }
  }
  // Broken outer wall, moulded ledges and shrinking tiers down to the arena.
  function course(from,to,rows) {
    patch(root,steps((to-from)*4),rows,(t,[y,r])=>at(from+(to-from)*t,y,r),(_,row)=>row[2])
  }
  for(let i=0;i<4;i++) {
    const y=.319+i*.232,r=.548-i*.011
    if(i===3) {
      course(4.5,10.5,[[.919,.526,clay],[.943,.541,sun],[.987,.541,limestone],
        [1,.525,sun],[1,.421,sun],[.987,.417,clay],[.915,.417,shadow]])
    } else {
      course(i===2 ? 3.5 : 0,i===2 ? 11.5 : count,[[y,.434,shadow],[y,r,clay],[y+.012,r+.018,sun],
        [y+.025,r+.018,limestone],[y+.032,r,sun],[y+.032,.431,limestone],[y,.431,shadow]])
    }
  }
  for(const [u,y,h] of [[3.5,.579,.243],[11.5,.579,.243],[4.5,.812,.181],[10.5,.812,.181]]) {
    slab(root,limestone,...at(u,y,.483),.058,h,.124).rotation.y=u*tau/count
  }
  const seats=[]
  for(let i=0;i<5;i++) {
    const y=.116+i*.063, r=.207+i*.046
    seats.push([y,r,shadow],[y+.045,r,clay],[y+.053,r+.011,sun],[y+.062,r+.046,limestone])
  }
  course(0,count,seats.reverse())
  for(let i=0;i<8;i++) {
    const a=tau*i/8
    slab(root,'#c67d50',.32*sin(a),.24,.27*cos(a),.039,.023,.384,.005)
      .rotation.set(-.95,a,0,'YXZ')
  }
  return root
}

function bridge() {
  const root=joint(null,'Bridge')
  const red='#d03f26', shade='#983327', orange='#fa7240', cream='#ffce83'
  island(root,.798,.376,sea,.78,.018)
  slab(root,shade,0,.351,0,1.532,.052,.217,.014)
  slab(root,'#4d5b68',0,.397,0,1.56,.018,.219)
  for(let i=-7;i<=7;i++) slab(root,cream,i*.098,.416,0,.048,.003,.007)
  for(const s of sides) {
    const x=.383*s
    turn(root,x,0,[[.09,.111,'#6e635e'],[.151,.109,'#b99d79'],[.168,.106,'#ffe0a3'],
      [.178,.088,'#be8c62'],[.186,.085,'#f2c48e'],[.187,0,cream]],16,.36,1.89)
    for(const t of sides) {
      const z=.129*t
      slab(root,red,x,.182,z,.082,.789,.087,.009,.014)
      slab(root,orange,x,.933,z,.077,.052,.075)
      slab(root,cream,x,.981,z,.052,.019,.053)
      for(const sign of sides) cord(root,orange,.007,
        [[x+sign*.037,.198,z+t*.04],[x+sign*.022,.96,z+t*.032]],1)
    }
    for(const y of [.252,.432,.578,.738,.895]) {
      slab(root,shade,x,y,0,.059,.05,.233,.009)
      slab(root,orange,x,y+.038,0,.064,.012,.239)
    }
    // Splayed abutment emerges from the headland rather than floating over the tide.
    turn(root,.665*s,0,[[.037,.076,'#766251'],[.12,.118,'#ab7a53'],[.184,.115,'#ce945f'],
      [.268,.103,'#d7a26e'],[.297,.098,'#94a347'],[.33,.074,'#b6c44c'],[.354,.068,'#907658'],
      [.355,0,shadow]],20,.66,1.54)
    slab(root,orange,.71*s,.405,0,.069,.091,.251,.009,.014)
    const z=.123*s
    const sag=x=>abs(x)<.383 ? .511+.45*(x/.383)**2 : .961-1.88*(abs(x)-.383)+1.26*(abs(x)-.383)**2
    for(const t of sides) {
      cord(root,orange,.013,steps(12).map(u=>[t*.383*u,sag(.383*u),z]),14)
      cord(root,orange,.013,steps(6).map(u=>[t*(.383+.33*u),sag(.383+.33*u),z]),8)
    }
    for(let i=-11;i<=11;i++) {
      const x=i*.061
      if (abs(i)!==6) cord(root,red,.005,[[x,.423,z],[x,sag(x),z]],1)
    }
    cord(root,red,.013,[[-.77,.424,z],[.77,.424,z]],1)
    cord(root,orange,.007,[[-.76,.367,z],[.76,.367,z]],1)
  }
  for(const s of sides) {
    cord(root,'#c2ebe2',.007,[[-.31,.12,.241*s],[-.227,.123,.216*s],[-.165,.121,.235*s]],6)
    cord(root,'#91dfd2',.006,[[.102,.12,.19*s],[.185,.123,.195*s],[.231,.121,.215*s]],5)
  }
  const boat=joint(root,'Boat',0,.119,0)
  sewn(boat,[[-.013,.05,'#173852'],[.017,.069,'#1c4862'],[.052,.08,'#cc432d'],
    [.064,.079,ivory],[.067,0,ivory]],20,([y,r],a)=>[r*sin(a)*(1-.36*cos(a)),y,2.04*r*cos(a)],
    row=>row[2])
  slab(boat,ivory,0,.06,.019,.102,.063,.116)
  slab(boat,'#38879a',0,.087,.019,.106,.033,.12)
  slab(boat,'#ffb031',0,.118,.019,.124,.017,.133)
  turn(boat,0,-.063,[[.063,.023,red],[.147,.019,red],[.149,.021,shade],[.17,.021,shade],[.17,0,shade]],10)
  for(const s of sides) cord(boat,ivory,.008,[[0,.007,.142],[s*.086,.01,.015],[s*.128,.006,-.133]],7)
  return root
}

function sugarloaf() {
  const root=joint(null,'Sugarloaf')
  island(root,.702,.459,sea,.73,.028)
  const foliage=['#2f6045','#4d8344','#7ca741','#a7bf4c']
  // Rounded striations in the pale granite rise through the coastal forest.
  function morro(x,z,w,h,lean) {
    const rows=[[-.074,.815,'#926d49'],[.029,1.07,'#ded485'],[.144,1.036,foliage[0]],[.219,1,foliage[1]],
      [.266,.928,foliage[2]],[.317,.865,'#797752'],[.42,.811,'#998979'],[.6,.741,'#bea889'],
      [.75,.631,'#baad93'],[.822,.575,'#cfc19d'],[.879,.5,'#9e9a72'],
      [.912,.458,foliage[1]],[.939,.416,foliage[2]],[.971,.327,foliage[3]],[1,0,foliage[1]]]
    sewn(root,rows,w<.25 ? 16 : 36,([v,r],a)=>{
      const k=w*r*(1+.058*sin(a*6+v+x*4)+.039*sin(10*a+1.8*v))
      return [x+lean*v+k*sin(a),.115+(h-.115)*v+.02*r*cos(4*a+v),z+.86*k*cos(a)]
    },([v,,c],a)=>blend(c,v>.9 ? '#39603e' : '#47494a',
      .098*(1+sin(5*a+v-x*7))+.205*cos(7*a+v)**6))
    for(let i=0;i<(w<.25 ? 6 : 11);i++) {
      const a=2.4*i
      const r=w*(.28+.08*cos(i*4))
      oval(root,foliage[i%4],x+.845*w*sin(a),.178+.048*sin(i*4)+.082*h,z+.715*w*cos(a),r,r*1.15,r,8)
    }
  }
  morro(-.354,-.021,.321,.451,-.035)
  morro(.291,-.06,.354,.91,.055)
  morro(-.011,-.19,.202,.386,-.047)
  for(const [x,y] of [[-.394,.437],[.359,.899]]) {
    slab(root,'#d49a5b',x,y-.034,.046,.17,.063,.246)
    slab(root,'#ffebc0',x,y+.017,.073,.144,.067,.151)
    slab(root,'#31566b',x,y+.042,.076,.148,.034,.155)
    slab(root,'#d76034',x,y+.075,.071,.185,.026,.19)
  }
  const cable=t=>[-.394+.753*t,.517+.462*t-.044*sin(PI*t),.226]
  for(const [x,y] of [[-.394,.517],[.359,.979]]) {
    cord(root,'#384854',.009,[[x,y,.135],[x,y,.237]],1)
  }
  cord(root,'#394650',.008,steps(14).map(cable),16)
  const car=joint(root,'Cabin',...cable(.08))
  for(const s of sides) cord(car,'#4b463a',.009,[[0,0,0],[.035*s,-.063,0]],1)
  oval(car,'#51473c',0,0,0,.024,.018,.014,8)
  slab(car,'#ea412a',0,-.185,0,.172,.132,.129,.029)
  slab(car,'#214a65',0,-.139,0,.176,.079,.136,.023)
  slab(car,'#ffce61',0,-.073,0,.189,.023,.143)
  slab(car,ivory,0,-.141,0,.176,.012,.137)
  for(const x of [-.049,.049]) slab(car,ivory,x,-.141,0,.008,.071,.139)
  return root
}

function victoria() {
  const root=joint(null,'Victoria')
  const foam='#e5fff2', basalt='#514651'
  // The basalt shelf ends just behind the curtain. Its back is buried in the upstream slope.
  sewn(root,[[0,.35,.04],[.16,.355,-.009],[.38,.343,-.044],[.65,.342,-.091],
    [.725,.352,-.097],[.763,.351,-.119],[.784,.334,-.141],[.787,0,-.23]],48,
  ([y,w,front],a)=>{
    const v=(1+soft(cos(a),.32))*.5
    return [w*soft(sin(a),.36),y,-.36+v*(front+.36+.012*cos(a*13+y))
      +(1-v)*.014*cos(a*18+3*y)*(1-y)]
  },([y],a)=>blend(basalt,'#997050',.3+.2*sin(11*a+y)+.28*sin(y*15)))

  // Cross sections of two unequal, eroded banks, low and broad below the spray.
  // The wide toes meet the soil; the mossy crests climb towards opposite ends of the brink.
  const bank=[[.368,0,0],[.339,.035,.064],[.296,.096,.113],[.241,.137,.151],
    [.206,.146,.223],[.16,.234,.298],[.121,.36,.327],[.064,.487,.414],
    [.039,.473,.567],[.006,.582,.668],[-.028,.728,.745],[-.061,.855,.831],
    [-.084,.915,.87],[-.123,.941,.892],[-.162,.942,.91],[-.201,.931,.967],
    [-.234,.912,1],[-.267,.887,.996],[-.31,.862,.963],[-.346,.836,.893],
    [-.36,.82,.84],[-.379,.8,.815],[-.38,0,0]]
  const section=[[.172,0,basalt],[.188,.354,'#53434a'],[.225,.62,'#785749'],[.26,.798,'#59474a'],
    [.287,.892,'#967051'],[.305,.944,'#776349'],[.325,.978,'#688840'],[.35,1,'#a7b94e'],
    [.389,.998,'#a1b547'],[.411,.969,'#739344'],[.419,.87,'#61703c'],[.425,.835,'#ba875b'],
    [.422,.773,'#855c4a'],[.443,.662,'#6c5147'],[.457,.612,'#ae805c'],[.451,.557,'#855d51'],
    [.464,.47,'#785448'],[.479,.36,'#956a45'],[.482,.29,'#66564d'],[.495,.19,'#8b7953'],
    [.512,.12,'#7b8f3e'],[.526,.041,'#a1ae4d'],[.53,0,'#9d9956']]
  for(const s of sides) {
    patch(root,s>0 ? section : [...section].reverse(),bank,([x,v],[z,left,right])=>{
      const h=s>0 ? right : left
      const furrow=sin(36*z+3*v+s)+.56*sin(71*z+5*x)
      const inlet=T.MathUtils.smoothstep(-z,.27,.36)
      const toe=T.MathUtils.smoothstep(z,.036,.295)
      const edge=x+(.046*toe-.044*inlet)*(1-T.MathUtils.smoothstep(x,.337,.484))
      const width=edge-(.091*toe+.071*inlet)*T.MathUtils.smoothstep(x,.275,.53)+.009*furrow*sin(PI*v)
      return [s*width,h*(v+.038*furrow*v*(1-v)),
        z+.021*sin(22*x+s+v*3)*Math.min(1,8*(.38-abs(z)))]
    },([x,v,c],[z])=>{
      const bankColor=v>.85 && z>-.044 ? blend(c,'#936c4e',.7+.27*sin(z*37+s*2)) : c
      return blend(bankColor,v>.89 ? '#45652f' : '#49343e',
        .141*(1+sin(31*z+v*4+s))+.135*cos(14*x+42*z)**4)
    })
  }

  // One surface from the incoming river, over the changing lip and into the shallows.
  // Leave the terminal sections level and open for the terrain waterways.
  const river=joint(root,'Zambezi')
  const flow=[[.36,.025,.22,'#60cacc',0],[.304,.025,.23,'#55c3c6',0],
    [.245,.026,.259,'#4db4bf',.12],[.179,.03,.29,'#70d5cc',.24],
    [.136,.034,.319,'#a0e5d8',.53],[.103,.057,.332,foam,.74],
    [.077,.116,.335,'#99d9d9',.91],[.048,.249,.33,'#79c5cf',1],
    [.018,.41,.306,'#89d2db',1],[-.004,.55,.302,'#b1e5df',1],
    [-.022,.666,.297,'#a3e0dc',1],[-.042,.731,.296,'#ccf3e6',1],
    [-.063,.767,.293,foam,.95],[-.096,.792,.298,'#c4efdf',.81],
    [-.143,.8,.31,'#79d8c7',.49],[-.216,.8,.304,'#58c8bc',.24],
    [-.287,.8,.294,'#48b7b4',.12],[-.36,.8,.28,'#53c0bc',0]]
  const stream=(t,[z,y,w,,k])=>[(2*t-1)*w,y+.005*k*sin(34*t),
    z+k*(.022*sin(11*t+y)+.015*cos(37*t)+.006*sin(101*t+y))]
  patch(river,steps(64),flow,stream,(t,[,y,,c,k])=>blend(c,'#237d9c',
    k*(.124+.109*sin(69*t+y)+.192*cos(13*t+y)**6)))
  for(let i=0;i<15;i++) {
    const t=(i+.48)/15
    const [x,,z]=stream(t,flow[5])
    const r=.038+.009*cos(i*4)
    oval(root,i%2 ? '#b4e9e3' : '#c6f5e7',x,.064,z,r,r*(1.13+.21*sin(i)),r,8)
    oval(root,foam,x,.039,z+.039,r*1.14,r*.49,r*.95,8)
  }
  // Spalled blocks interrupt the wider ledge and carry the wet banks down into the pool.
  for(const [x,z,w,d,h] of [[-.258,.113,.094,.113,.242],[.262,.091,.083,.091,.205],
    [.35,.204,.098,.114,.21],[-.315,.263,.091,.074,.123],[.222,.282,.056,.053,.079],
    [-.213,.324,.052,.041,.058],[-.244,-.074,.079,.084,.842],[.225,-.091,.061,.063,.806]]) {
    const rows=[[0,1,basalt],[.32,.965,'#5b514f'],[.64,.836,'#786055'],[.843,.764,'#9b7050'],
      [.929,.665,'#705d45'],[.973,.573,h>.2 ? '#748d3e' : '#a6845b'],[1,0,h>.2 ? '#a5b84c' : '#bea477']]
    sewn(root,rows,14,([v,r],a)=>{
      const radius=r*(1+.084*cos(a*5+v))
      return [x+w*radius*sin(a),v*h,z+d*radius*cos(a)-v*.035]
    },([,,c],a)=>blend(c,basalt,.19*(1+sin(a*5+x))))
  }
  for(const [x,y,z,r] of [[.386,.94,-.245,.069],[-.37,.912,-.157,.083],
    [.337,.827,-.079,.063],[-.354,.171,.178,.087],[.336,.201,.179,.062]]) {
    for(let i=0;i<5;i++) {
      const a=2.4*i
      oval(root,['#527737','#799737','#a1b443'][i%3],x+r*.55*sin(a),y+.013*sin(4*i),
        z+r*.67*cos(a),r*.59,r*.49,r*.62,8)
    }
  }
  return root
}

function petra() {
  const root=joint(null,'Petra')
  const rose='#df845d', ochre='#cc6649', apricot='#ffbc7e', shade='#873f39', dark='#542e34'
  island(root,.537,.361,sand,.7,.018)
  // The bands turn continuously from the canyon into the carved front wall.
  function sandstone(x,z,w,d,h,power) {
    const rows=[[.063,.673,shade],[.152,.945,rose],[.241,.976,rose],[.367,.941,ochre],[.402,.92,'#b85140'],
      [.441,.954,rose],[.56,.956,'#e69c68'],[.637,.95,'#be5f43'],[.672,.91,ochre],
      [.797,.934,rose],[.871,.965,'#c26045'],[.907,.938,'#ab5345'],[.95,.888,rose],
      [.986,.833,'#ec9967'],[1,.71,'#ffb378'],[1,0,'#ed9463']]
    sewn(root,rows,w>.36 ? 32 : 18,([v,r],a)=>{
      const k=r*(1+.048*sin(5*a+v+12*x)+.036*cos(7*a+v))
      return [x+w*k*soft(sin(a),power),v*h+.011*r*sin(4*a+x)+.051*r*sin(a+v+x*3)*v,
        z+d*k*soft(cos(a),power)]
    },([,,c],a)=>blend(c,shade,.22*(1+cos(7*a+14*z))))
  }
  sandstone(0,-.117,.458,.203,.964,.391)
  for(const s of sides) {
    sandstone(.424*s,.023,.103,.237,.893-.041*s,.66)
    sandstone(.393*s,.198,.061,.076,.35+.104*s,.72)
  }
  const treasury=joint(root,'Treasury')
  slab(treasury,'#a24d3b',0,.136,.073,.666,.649,.132)
  for(let i=0;i<4;i++) {
    slab(treasury,i===3 ? apricot : rose,0,.114+i*.023,.214-i*.022,.616-i*.013,.026,.209)
  }
  for(const s of sides) {
    for(const y of [.201,.573]) {
      slab(treasury,shade,.218*s,y,.14,.141,.19,.032)
      slab(treasury,'#b76245',.218*s,y+.012,.157,.081,.159,.013)
    }
  }
  slab(treasury,rose,0,.196,.146,.195,.231,.051)
  slab(treasury,dark,0,.197,.173,.131,.206,.021)
  slab(treasury,apricot,0,.401,.185,.196,.022,.018)
  function column(x,y,z,h,r) {
    const rows=[[0,1.3,shade],[.04,1.32,apricot],[.083,.94,rose],[.116,1,apricot],[.143,.82,rose],
      [.817,.74,'#efa477'],[.84,.95,ochre],[.906,1.22,apricot],[.962,1,rose],[1,1.39,apricot]]
    turn(treasury,x,z,rows.map(([v,k,c])=>[y+h*v,r*k,c]),8)
  }
  for(const s of sides) {
    for(const x of [.124,.21,.287]) column(s*x,.204,.203,.225,.031)
    for(const x of [.166,.279]) column(s*x,.57,.188,.174,.026)
  }
  for(const [y,w,h,c] of [[.426,.651,.031,rose],[.455,.676,.017,apricot],
    [.525,.622,.031,ochre],[.552,.65,.024,apricot]]) slab(treasury,c,0,y,.171,w,h,.156)
  // Pediment below, broken pediment either side of the round temple above.
  for(const s of sides) {
    slab(treasury,rose,.219*s,.743,.17,.177,.037,.125)
    slab(treasury,apricot,.138*s,.492,.243,.304,.022,.039).rotation.z=-s*.243
    slab(treasury,apricot,.216*s,.806,.188,.209,.033,.139).rotation.z=-s*.531
    slab(treasury,apricot,.218*s,.776,.193,.194,.019,.131)
    column(s*.054,.571,.229,.177,.023)
    column(s*.087,.571,.183,.177,.02)
  }
  oval(treasury,apricot,0,.493,.211,.043,.028,.026,8)
  turn(treasury,0,.172,[[.569,.07,shade],[.643,.071,ochre],[.74,.072,shade],[.748,.106,rose],
    [.768,.109,apricot],[.777,.092,ochre],[.843,.025,rose],[.847,.031,apricot],
    [.861,.02,rose],[.887,.029,apricot],[.906,.017,rose],[.919,0,apricot]],16)
  for(const [x,y,r] of [[-.31,.126,.04],[-.375,.123,.062],[.344,.114,.047],[.406,.098,.035]]) {
    oval(root,rose,x,y,.247,r,r*.71,r*.88,8)
  }
  return root
}

function uluru() {
  const root=joint(null,'Uluru')
  island(root,.794,.519,sand,.74,.028)
  const cliff=joint(root,'Sandstone')
  // Water-worn vertical flutes are deeper at the foot and flatten out over the crown.
  const profile=[[.067,.793,'#933934'],[.138,1,'#a93f30'],[.19,.982,'#c85232'],[.234,.956,'#ca5734'],
    [.319,.903,'#b94f35'],[.483,.861,'#cd5433'],[.583,.84,'#e16a3a'],[.672,.818,'#d65c36'],
    [.73,.797,'#e06437'],[.808,.763,'#d8552c'],[.86,.727,'#df6937'],[.903,.675,'#ef753e'],
    [.938,.594,'#f78247'],[.958,.512,'#f79450'],[.968,.41,'#ef8342'],[.975,.254,'#ee8445'],
    [.982,.115,'#ee773d'],[.984,0,'#f98747']]
  const groove=(a,v)=>{
    const u=a+.07*v+.021*sin(3*a+6*v)
    return .08*(1+sin(11*u))+.29*sin(8*u+4)**6+.82*cos(5*u-.4)**12+.49*sin(13*u+4)**6
  }
  sewn(cliff,profile,112,([v,r],a)=>{
    const k=r*(1+.027*cos(6*a)+.043*sin(3*a)-.141*groove(a,v))
    const dip=r*(.082*sin(a+.68)+.042*cos(3*a+2)+.027*sin(6*a)+.038*groove(a,v))
    return [.739*k*soft(sin(a),.68)-.079*v,.096+(v-.096)*(1-dip),
      .448*k*soft(cos(a),.71)+.042*sin(a*3)*r]
  },([v,,c],a)=>blend(c,'#772f37',groove(a,v)*(.63-.28*v)+.067*cos(a*8+v)))
  for(let i=0;i<22;i++) {
    const a=tau*i/22
    const x=.696*soft(sin(a),.75),z=.46*soft(cos(a),.75)
    const r=.041+.024*cos(3*i)
    if(i%3) {
      oval(root,i%2 ? '#b24528' : '#d75d2e',x,.127,z,r,r*.61,r*.79,8)
    } else {
      for(let j=-1;j<2;j++) {
        oval(root,j ? '#808446' : '#acac4e',x+j*.036,.138,z,.029,.043,.026,8).rotation.z=-.59*j
      }
    }
  }
  return root
}

function cottage() {
  const root=joint(null,'Cottage')
  const glass=joint(root,'Windows')
  const plaster='#ffdfac', wood='#744134', tile='#b74936'
  slab(root,'#927768',0,0,0,.89,.2,.68,.032)
  slab(root,plaster,0,.165,0,.86,.47,.65,.035)
  sewn(root,[[.59,.42],[.63,.42],[.956,.02]],12,([y,w],a)=>
    [w*soft(sin(a),.13),y,.319*soft(cos(a),.13)],plaster)
  for (const s of sides) {
    const roof=slab(root,tile,s*.232,.736,0,.666,.096,.816,.03)
    roof.rotation.z=-s*.66
    for (const x of [-.252,.252]) {
      slab(root,wood,x,.277,s*.328,.193,.231,.047,.02)
      slab(glass,ivory,x,.302,s*.354,.143,.178,.015)
      slab(root,wood,x,.3,s*.365,.018,.18,.018)
      slab(root,'#c27e55',x,.268,s*.346,.213,.027,.081)
    }
    slab(root,wood,s*.432,.283,0,.04,.234,.22)
    slab(glass,ivory,s*.455,.306,0,.02,.183,.17)
    slab(root,wood,s*.47,.3,0,.012,.2,.019)
    slab(root,'#337167',0,.164,s*.33,.167,.312,.043,.027)
    oval(root,brass,.045,.302,s*.355,.019,.019,.014,8)
  }
  slab(root,'#db6943',0,.935,0,.124,.083,.835,.033)
  slab(root,'#96513c',.236,.74,-.17,.123,.29,.137,.018)
  slab(root,'#c87756',.236,1.008,-.17,.157,.063,.166,.016)
  return root
}

await exportModel('cottage',cottage)
await exportModel('taj',taj)
await exportModel('liberty',liberty)
await exportModel('fuji',fuji)
await exportModel('colosseum',colosseum)
await exportModel('bridge',bridge)
await exportModel('sugarloaf',sugarloaf)
await exportModel('victoria',victoria)
await exportModel('petra',petra)
await exportModel('uluru',uluru)
