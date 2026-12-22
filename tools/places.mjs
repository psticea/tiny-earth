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

// A single shared apex keeps the normals defined where a surface narrows to a point.
function fan(root,rim,tip,edge,center) {
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([...rim,tip].flat(),3))
  g.setIndex(rim.slice(1).flatMap((_,i)=>[i,i+1,rim.length]))
  g.computeVertexNormals()
  part(root,g,i=>i===rim.length ? center : edge,0,0,0)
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
  const marble='#fff7e8', shade='#c3a48c', blue='#315269', jade='#46847b'
  island(root,.586,.63,['#8e5546','#c07052','#ffda9f','#a4b84d'],.46,.006)
  slab(root,'#d5946e',0,.107,-.143,1.084,.058,.825,.02)
  slab(root,marble,0,.16,-.143,1.096,.037,.837)
  // The chamfered corners have their own two-storey niches.
  const body=[[.193,.314,shade],[.211,.314,ivory],[.329,.314,marble],[.336,.318,shade],
    [.344,.318,ivory],[.351,.314,marble],[.48,.314,marble],[.49,.321,shade],
    [.501,.325,ivory],[.51,.32,brass],[.522,.32,marble]]
  const outline=[[-.75,1],[.75,1],[1,.75],[1,-.75],[.75,-1],[-.75,-1],[-1,-.75],[-1,.75],[-.75,1]]
  patch(root,outline,body,([x,z],[y,r])=>[r*x,y,-.134+r*z],(_,row)=>row[2])
  fan(root,outline.map(([x,z])=>[.32*x,.522,-.134+.32*z]),[0,.523,-.134],marble,ivory)
  const profile=[[1,0],[1,.55],[.967,.655],[.885,.744],[.75,.82],[.55,.889],[.28,.95],
    [0,1],[-.28,.95],[-.55,.889],[-.75,.82],[-.885,.744],[-.967,.655],[-1,.55],[-1,0]]
  for(let j=0;j<4;j++) {
    const angle=j*PI/2, s=sin(angle), c=cos(angle)
    const at=(x,y,z)=>[x*c+z*s,y,-.134+z*c-x*s]
    const panel=(color,x,y,d,w,h,b)=>slab(root,color,...at(x,y,d),w,h,b,.003).rotation.y=angle
    panel(marble,0,.197,.321,.264,.35,.064)
    panel(shade,0,.539,.321,.277,.009,.076)
    panel(ivory,0,.547,.321,.278,.01,.077)
    function arch(dx,base,d,w,h,layers,corner=false) {
      const point=([u,v],[r,z])=>{
        const x=dx+w*u*r, y=base+h*v*r
        return corner ? at((d+z+x)*Math.SQRT1_2,y,(d+z-x)*Math.SQRT1_2) : at(x,y,d+z)
      }
      const edge=layers.at(-2), center=layers.at(-1)
      patch(root,profile,layers.slice(0,-1),point,(_,row)=>row[2])
      fan(root,profile.map(p=>point(p,edge)),point([0,0],center),edge[2],center[2])
    }
    const niche=[[1.03,0,shade],[.946,.004,ivory],[.848,.005,jade],[.8,.002,blue],[0,.002,'#6b99a2']]
    // A pale vault set inside the dark outline of the great iwan, with two smaller portals within.
    arch(0,.198,.355,.103,.286,[[1.05,.001,brass],[1,.002,blue],[.974,.003,blue],
      [.957,.005,ivory],[.908,.006,marble],[.894,.005,shade],[.77,.001,'#7c7374'],[0,.001,'#e9caaa']])
    arch(0,.198,.358,.052,.134,niche)
    arch(0,.345,.358,.05,.091,niche)
    panel(ivory,0,.331,.361,.155,.01,.009)
    panel(blue,0,.521,.355,.235,.006,.004)
    for(const y of [.21,.355]) arch(0,y,.389,.046,.119,niche,true)
    for(const side of sides) {
      for(const y of [.21,.355]) arch(side*.182,y,.315,.043,.119,niche)
      panel(blue,side*.116,.199,.355,.006,.323,.004)
      panel(jade,side*.018,.354,.364,.005,.055,.005)
      const [x,,z]=at(side*.13,0,.349)
      turn(root,x,z,[[.197,.01,shade],[.526,.01,marble],[.54,.013,brass],
        [.558,.009,ivory],[.566,.012,ivory],[.586,0,brass]],8)
      sewn(root,[[.017,0,shade],[.013,.003,jade],[.006,.004,ivory],[0,.004,brass]],20,
        ([r,d],a)=>at(side*.082+r*sin(a)*(1+.18*cos(5*a)),.475-r*cos(a)*(1+.18*cos(5*a)),.355+d),
        row=>row[2])
    }
  }
  function dome(x,z,y,w,h,n) {
    const rows=[[0,.82,shade],[.052,.89,ivory],[.071,.825,shade],[.169,.825,marble],
      [.189,.874,shade],[.201,.857,ivory],[.216,.781,shade],[.268,.886,'#ebd5bc'],
      [.35,.978,ivory],[.432,1,marble],[.506,.966,marble],[.579,.884,marble],[.65,.739,marble],
      [.715,.515,marble],[.768,.289,marble],[.803,.169,shade],[.829,.073,ivory],
      [.841,.096,brass],[.864,.084,brass],[.885,.043,shadow],[.9,.059,brass],[.922,.044,brass],[1,0,brass]]
    turn(root,x,z,rows.map(([v,r,c])=>[y+v*h,r*w,c]),n)
  }
  dome(0,-.134,.513,.211,.487,40)
  sewn(root,[[.764,.318,shade],[.787,.252,ivory],[.823,.127,'#ffda89'],[.834,.067,brass]],48,
    ([v,r],a,i)=>{
      const k=i===0 ? .064*cos(12*a) : 0
      return [.211*(r+k)*sin(a),.513+.487*(v-.244*k),-.134+.211*(r+k)*cos(a)]
    },row=>row[2])
  cord(root,brass,.005,[[-.027,.98,-.134],[-.017,.963,-.134],[0,.958,-.134],[.017,.963,-.134],[.027,.98,-.134]],10)
  function pavilion(x,z,y,w,h) {
    for(let i=0;i<8;i++) {
      const a=i*PI/4
      turn(root,x+w*.7*sin(a),z+w*.7*cos(a),[[y,w*.14,shade],[y+h*.82,w*.108,ivory],[y+h,w*.19,marble]],6)
    }
    dome(x,z,y+h-.003,w,1.65*w,12)
  }
  for(const s of sides) for(const t of sides) {
    const x=s*.464, z=-.143+t*.343
    pavilion(s*.203,-.134+t*.203,.519,.072,.074)
    const rows=[[.196,.06,shade],[.224,.054,ivory]]
    for(let i=0;i<3;i++) {
      const r=.045-i*.004, y=.23+.133*i
      rows.push([y,r,marble],[y+.1,r-.005,marble],[y+.111,r+.009,shade],
        [y+.122,r+.01,ivory],[y+.132,r+.008,brass])
    }
    turn(root,x,z,[...rows,[.633,.045,ivory],[.634,0,shade]],12)
    pavilion(x,z,.631,.049,.058)
  }
  slab(root,'#fbdfa4',0,.119,.417,.356,.022,.377)
  slab(root,'#237e9d',0,.132,.417,.319,.015,.36)
  slab(root,'#65d9d6',0,.14,.417,.298,.012,.337)
  for(const s of sides) {
    cord(root,'#f3e3af',.008,[[s*.153,.153,.248],[s*.153,.153,.59]],1)
    for(const z of [.353,.512]) {
      slab(root,'#efc686',s*.329,.115,z,.313,.016,.153)
      slab(root,'#628435',s*.329,.128,z,.277,.026,.12,.009)
      slab(root,'#a4bf48',s*.35,.147,z,.185,.011,.09)
    }
    for(let i=0;i<4;i++) {
      const x=.216*s,z=.31+i*.08
      turn(root,x,z,[[.15,.01,shadow],[.185,.01,shadow],[.189,.029,'#2b583f'],
        [.234,.031,'#377351'],[.294,.021,'#519559'],[.34,0,'#a7c557']],9)
    }
  }
  for(const z of [.32,.412,.504]) turn(root,0,z,[[.149,.024,blue],[.155,.022,ivory],
    [.158,.009,jade],[.177,.005,'#bdfff4'],[.182,0,ivory]],8)
  return root
}

function liberty() {
  const root=joint(null,'Liberty')
  const mint='#76c8a5', copper='#409e8e', dark='#226d69', cream='#e8bb83'
  island(root,.417,.353,sea,.89)
  // Star fort and rusticated pedestal.
  sewn(root,[[.101,1,'#795344'],[.15,1,'#ad7c61'],[.164,.97,'#f5c695'],[.165,0,'#9eb550']],44,
    ([y,r],a)=>[.3*r*sin(a)*(1+.114*cos(11*a)),y,.28*r*cos(a)*(1+.114*cos(11*a))],row=>row[2])
  const light='#ffdfad', stone='#b88668'
  for(const [y,w,h,b,c] of [[.161,.367,.022,.003,stone],[.182,.35,.014,.012,light],
    [.195,.313,.049,.013,cream],[.243,.318,.012,.001,light],[.254,.293,.044,.019,cream],
    [.297,.267,.011,0,light],[.307,.218,.036,0,'#805848'],[.342,.264,.01,0,stone],
    [.351,.285,.013,0,light],[.363,.236,.018,.009,'#6b8e79']]) {
    slab(root,c,0,y,0,w,h,w,.004,b)
  }
  for(let i=0;i<4;i++) {
    const a=i*PI/2
    const front=(c,x,y,z,w,h,d)=>slab(root,c,x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a),w,h,d,.002).rotation.y=a
    front('#553d39',0,.193,.156,.066,.042,.009)
    front(light,0,.229,.161,.109,.009,.019)
    for(const s of sides) {
      front(cream,s*.042,.192,.162,.013,.038,.016)
      front(stone,s*.117,.196,.155,.032,.046,.014)
      front(light,s*.108,.305,.109,.031,.04,.031)
      for(const x of [.022,.065]) front(cream,s*x,.306,.118,.014,.039,.018)
      for(let j=0;j<3;j++) front(stone,s*(.038+j*.034),.26,.144,.014,.012,.006)
    }
  }
  for(let i=0;i<3;i++) slab(root,i%2 ? cream : light,0,.163+i*.009,.206-.011*i,.105,.012,.059,.002)
  // A shifted hip and one bent knee carry the gathering folds.
  const dress=[[.372,.114,0],[.383,.125,0],[.404,.12,0],[.438,.107,.003],
    [.495,.102,.009],[.53,.096,.014],[.558,.087,.01],[.59,.082,.004],
    [.615,.078,0],[.645,.088,0],[.677,.109,0],[.698,.102,0],[.71,.067,0],[.715,0,0]]
  const pleat=(y,a)=>sin(9*a+sin(7*y+a)+4*y)+.47*cos(15*a-4*y)
  sewn(root,dress,56,([y,r,x],a)=>{
    const k=r*(1+.1*pleat(y,a))
    return [x+k*sin(a),y,.79*k*cos(a)+.026*Math.exp(-((y-.505)**2)*605)*cos(a-.42)**9]
  },([y],a)=>blend(dark,mint,.42+.34*pleat(y,a)+.8*(y-.45)))
  // Sweeping mantle from the raised shoulder, gathered above the bent knee.
  const folds=[[0,dark],[.07,copper],[.11,mint],[.25,dark],[.41,mint],[.6,copper],[.7,mint],[.84,copper],[.93,mint],[1,dark]]
  patch(root,steps(22),folds,(u,[t])=>{
    const a=(u-.47)*3.57
    const r=.102+.008*cos(7*PI*t)+.009*sin(a)
    return [r*sin(a),.469+.16*t+.106*(u-.42)**2+.118*(1-u)**2+.033*sin(PI*t)*u,
      .95*r*cos(a)+.006]
  },(_,row)=>row[1])
  cord(root,mint,.014,[[-.097,.72,-.007],[-.078,.688,.063],[-.044,.658,.082],
    [.014,.637,.087],[.084,.65,.032]],12)
  // Raised right arm, torch cup and separately lightable flame.
  cord(root,mint,.031,[[-.068,.674,0],[-.118,.74,.007],[-.14,.843,.012]],9)
  cord(root,copper,.049,[[-.057,.662,0],[-.108,.705,0],[-.112,.757,.006]],6)
  cord(root,mint,.015,[[-.065,.721,.019],[-.113,.727,.047],[-.153,.741,.022]],7)
  oval(root,mint,-.141,.838,.01,.035,.043,.032,12)
  for(let j=0;j<3;j++) oval(root,mint,-.139,.828+j*.012,.036,.023,.008,.011,8)
  turn(root,-.141,.01,[[.788,.012,dark],[.862,.016,copper],[.868,.031,mint],[.876,.042,copper],
    [.88,.049,mint],[.884,.033,dark],[.898,.028,brass],[.906,.037,copper],[.911,0,brass]],16)
  for(let j=0;j<12;j++) {
    const a=j*PI/6
    turn(root,-.141+.044*sin(a),.01+.044*cos(a),[[.877,.004,dark],[.899,.003,mint]],5)
  }
  turn(root,-.141,.01,[[.896,.047,dark],[.899,.048,mint],[.902,.046,mint],[.902,.041,copper]],24)
  const flame=joint(root,'Flame',-.141,.91,.01)
  sewn(flame,[[0,.011,0],[.012,.032,0],[.037,.036,.002],[.058,.024,.009],
    [.072,.014,-.002],[.085,.007,-.004],[.09,0,.002]],16,([y,r,x],a)=>[x+r*sin(a),y,r*cos(a)],
    ([y],a)=>blend('#ff851a','#fff48a',y*9+.24*sin(3*a)))
  // Tablet held against the folds of the left sleeve.
  oval(root,copper,.095,.621,0,.055,.086,.055)
  cord(root,mint,.029,[[.112,.575,.022],[.124,.589,.064],[.107,.621,.102]],8)
  const tablet=(c,x,y,z,w,h,d)=>slab(root,c,.072+x*cos(.24)+y*sin(.24),.557+y*cos(.24)-x*sin(.24),z,w,h,d,.004).rotation.z=-.24
  tablet(dark,0,0,.087,.091,.154,.036)
  tablet('#93cdab',0,.009,.106,.078,.135,.008)
  for(const [y,w] of [[.115,.046],[.102,.022],[.084,.056],[.071,.044]]) tablet(copper,0,y,.111,w,.005,.004)
  oval(root,mint,.124,.616,.108,.031,.021,.016)
  oval(root,copper,0,.715,.004,.035,.051,.035)
  oval(root,dark,0,.763,-.021,.077,.078,.065,16)
  oval(root,copper,0,.739,-.069,.051,.045,.032,12)
  const face=[[.697,0,.046],[.702,.024,.041],[.717,.044,.032],[.741,.06,.021],
    [.762,.066,.016],[.784,.067,.014],[.804,.062,.012],[.814,0,.014]]
  sewn(root,face,28,([y,r,z],a)=>[r*sin(a),y,z+.969*r*soft(cos(a),.7)],
    ([y],a)=>blend(copper,'#98dabb',.33+.58*cos(a)+.15*sin(42*y)))
  oval(root,'#82cfa7',0,.745,.08,.007,.014,.008,10)
  for(const s of sides) {
    oval(root,'#173e43',s*.025,.759,.078,.008,.011,.005,12)
    oval(root,'#e7fff4',s*.023,.763,.082,.0027,.003,.002,7)
    cord(root,dark,.0034,[[s*.013,.776,.079],[s*.026,.779,.076],[s*.037,.776,.071]],5)
    cord(root,copper,.014,[[0,.801,.063],[s*.039,.793,.062],[s*.061,.772,.044],
      [s*.064,.739,.017],[s*.041,.714,-.037]],11)
    cord(root,mint,.006,[[0,.8,.073],[s*.035,.791,.074],[s*.055,.781,.061],[s*.071,.747,.021]],9)
  }
  cord(root,dark,.0027,[[-.015,.728,.073],[0,.724,.077],[.015,.728,.073]],6)
  turn(root,0,0,[[.791,.077,copper],[.797,.088,mint],[.801,.083,mint],[.803,.081,dark],
    [.821,.08,'#184e53'],[.823,.087,mint],[.828,.086,mint],[.837,.074,copper],[.852,.052,copper],[.86,0,mint]],32)
  for(let i=0;i<25;i++) {
    const a=tau*(i+.5)/25
    turn(root,.081*sin(a),.081*cos(a),[[.799,.005,copper],[.818,.004,mint],[.824,.008,mint]],6)
  }
  for(let i=-3;i<=3;i++) {
    const a=.497*i
    const ray=part(root,new T.ConeGeometry(.016,.088,6),mint,.104*sin(a),.802+.104*cos(a),-.043)
    ray.rotation.set(-.31,0,-a,'ZXY')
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
  sewn(root,[[1,.12,'#c0c36d'],[.96,.126,'#9adbd3'],[.89,.127,'#5bbabf'],[.6,.128,'#388ba7'],[0,.128,'#387498']],36,
    ([r,y],a)=>[.046+.341*r*sin(a),y,.46+.113*r*cos(a)*(1+.09*cos(6*a))],row=>row[2])
  for(const s of sides) {
    turn(root,.18+s*.086,.47,[[.125,.041,'#b9eee0'],[.13,.037,'#85d2ce'],[.13,.023,'#2f3c48'],
      [.181,.019,'#272939'],[.186,.018,'#e26036'],[.371,.012,'#d85331']],10)
  }
  cord(root,'#eda849',.005,[[.097,.283,.476],[.18,.26,.476],[.263,.283,.476]],9)
  for(const i of [-1,0,1]) slab(root,ivory,.18+i*.045,.234+.008*abs(i),.476,.011,.029,.006,.001).rotation.z=.22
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
  const count=22
  const at=(u,y,r)=>[r*sin(tau*u/count),y,.833*r*cos(tau*u/count)]
  const block=(c,u,y,r,w,h,d)=>slab(root,c,...at(u,y,r),w,h,d,.004).rotation.y=
    Math.atan2(.833*sin(tau*u/count),cos(tau*u/count))
  const tiers=[[0,count],[1.5,19.5],[5.5,16.5],[7.5,14.5]]
  // Each opening is a continuous arch with a rounded reveal and dark inner soffit.
  const arch=[[-.36,0],[-.36,.119],[-.333,.143],[-.256,.164],[-.138,.178],[0,.183],
    [.138,.178],[.256,.164],[.333,.143],[.36,.119],[.36,0]]
  for(let i=0;i<count;i++) {
    for(let level=0;level<3;level++) {
      if(i<tiers[level][0] || i>tiers[level][1]) continue
      const y=.119+.232*level, r=.553-.011*level
      const tint=blend(clay,limestone,.27+.22*sin(7*i+4*level))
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
        },(_,t)=>front ? (t ? tint : limestone) : (t ? shadow : clay))
      }
      block(limestone,i,y+.174,r-.003,.024,.032,.017)
      const [x,,z]=at(i+.5,y,r-.005)
      const cap=.016+.002*level
      turn(root,x,z,[[y,.019,clay],[y+.019,.019,limestone],[y+.025,.014,sun],[y+.032,.012,clay],
        [y+.168,.011,limestone],[y+.173,.014,clay],[y+.189,cap,sun],[y+.202,cap,limestone]],8)
      if (level===2 && i>=tiers[3][0] && i<=tiers[3][1]) {
        block(limestone,i,y+.226,r-.059,.16,.13,.108)
        block(sun,i+.5,y+.231,r-.006,.022,.117,.023)
        if(i%2) block('#774732',i,y+.263,r-.001,.042,.051,.016)
        for(const t of [-.27,0,.27]) block(sun,i+t,.906,r,.019,.024,.02)
      }
    }
  }
  // Broken outer wall, moulded ledges and shrinking tiers down to the arena.
  function course(from,to,rows) {
    patch(root,steps(Math.ceil((to-from)*4)),rows,(t,[y,r])=>at(from+(to-from)*t,y,r),(_,row)=>row[2])
  }
  for(let i=0;i<4;i++) {
    const y=.319+i*.232,r=.548-i*.011
    const [from,to]=tiers[i]
    if(i===3) {
      course(from,to,[[.919,.526,clay],[.943,.541,sun],[.987,.541,limestone],
        [1,.525,sun],[1,.421,sun],[.987,.417,clay],[.915,.417,shadow]])
    } else {
      course(from,to,[[y,.434,shadow],[y,r,clay],[y+.012,r+.018,sun],
        [y+.025,r+.018,limestone],[y+.032,r,sun],[y+.032,.431,limestone],[y,.431,shadow]])
    }
    if(i===0) continue
    // Exposed brick cores under missing travertine, stepping down on both torn edges.
    for(const s of sides) {
      const edge=s<0 ? from : to, base=y-.2
      block(clay,edge,base,.476,.043,i===3 ? .181 : .232,.122)
      for(let j=0;j<6;j++) {
        const height=(i===3 ? .164 : .22)*(1-j/6)**1.4
        block(j%2 ? '#bf7047' : '#d08652',edge+s*(.17+.246*j),base,.48,
          .039+.006*cos(j),height,.092+.02*sin(4*j+i))
      }
    }
  }
  const seats=[]
  for(let i=0;i<5;i++) {
    const y=.122+i*.059, r=.239+i*.039
    seats.push([y,r,shadow],[y+.045,r,clay],[y+.053,r+.011,sun],[y+.059,r+.039,limestone])
  }
  seats.push([.119,.437,shadow])
  course(0,count,seats.reverse())
  for(let i=0;i<10;i++) {
    const stair=[]
    for(let j=0;j<10;j++) {
      const y=.18+j*.0295, r=.237+j*.0195
      stair.push([y-.031,r,shadow],[y,r,clay],[y,r+.0195,'#db9b67'])
    }
    course(i*2.2-.19,i*2.2+.19,stair.reverse())
  }
  // A partial arena floor leaves the spine and side passages of the hypogeum visible.
  turn(root,0,0,[[.116,.24,shadow],[.136,.24,'#834835'],[.136,0,'#5a3128']],44,1,.833)
  for(const s of sides) {
    for(const z of [.031,.101]) slab(root,limestone,0,.132,z*s,z>.1 ? .41 : .478,.04,.017,.003)
    for(let i=-3;i<=3;i++) {
      const x=i*.053, d=.833*Math.sqrt(.238**2-x*x)-.035
      slab(root,i%2 ? clay : limestone,x,.132,s*(.035+d*.5),.017,.033,d,.003)
    }
  }
  course(-9,-2,[[.132,.239,shadow],[.181,.239,sun]])
  fan(root,steps(28).map(t=>at(-9+7*t,.181,.239)),[0,.181,0],sun,'#e09a5b')
  for(const u of [-9,-2]) patch(root,u===-9 ? [0,.239] : [.239,0],[.135,.181],
    (r,y)=>at(u,y,r),()=>clay)
  return root
}

function bridge() {
  const root=joint(null,'Bridge')
  const red='#d03f26', shade='#983327', orange='#fa7240', cream='#ffce83'
  island(root,.798,.376,sea,.78,.018)
  slab(root,shade,0,.389,0,1.532,.015,.218,.004)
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
    slab(root,shade,.664*s,.331,0,.094,.062,.22,.006)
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
    // Open web of the deck stiffening truss between the anchorages.
    for(let i=0;i<34;i++) {
      const x=(i-17)*.042
      cord(root,red,.005,[[x,i%2 ? .393 : .352,z],[x+.042,i%2 ? .352 : .393,z]],1)
    }
    cord(root,red,.013,[[-.77,.424,z],[.77,.424,z]],1)
    for(const y of [.352,.395]) cord(root,orange,.007,[[-.76,y,z],[.76,y,z]],1)
    slab(root,cream,0,.415,s*.087,1.536,.003,.004)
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
  for(const s of sides) {
    for(const z of [-.035,.021,.074]) slab(boat,ivory,s*.052,.087,z,.008,.033,.008)
    cord(boat,ivory,.008,[[0,.007,.142],[s*.086,.01,.015],[s*.128,.006,-.133]],7)
  }
  return root
}

function sugarloaf() {
  const root=joint(null,'Sugarloaf')
  island(root,.702,.459,sea,.73,.028)
  const foliage=['#175648','#337745','#70a83d','#acd14c']
  // The bare, streaked face sweeps down into the bay. The forest climbs higher
  // in the saddle and on the sheltered side than on the seaward granite.
  function morro(x,z,w,h,lean,main=false) {
    const rows=[[.049,.91,'#4c5658'],[.121,1.03,'#5c6462'],[.15,1.02,'#9e9180'],
      [.191,.961,'#c3ac83'],[.236,.89,'#aa9b84'],[.294,.839,'#af9d85'],[.375,.791,'#bfb29d'],
      [.488,.741,'#ccbaa0'],[.607,.689,'#d4c3a6'],[.718,.633,'#c9b9a1'],[.793,.574,'#dac5a3'],
      [.86,.513,'#e1cda7'],[.918,.42,'#cfb78e'],[.96,.333,'#aaaf69'],[.987,.227,foliage[2]],[1,0,foliage[1]]]
    const surface=([v,r],a)=>{
      const u=a+.22*v+.051*sin(5*a+2*v)
      const k=w*r*(1+.059*sin(3*u)+.022*cos(8*u)+.015*sin(15*u-v))
      const y=.115+(h-.115)*(v-.115)/.885
      return [x+lean*v+k*sin(a),y+.013*r*cos(5*a+v),z+k*.88*cos(a)-.048*v]
    }
    const canopy=a=>main ? .215-.138*cos(a*2)+.079*sin(3*a+.5) : .61+.19*sin(3*a)+.067*cos(8*a)
    sewn(root,rows,main ? 64 : 32,surface,([v,,c],a)=>{
      const u=a+.19*v+.027*sin(6*a+7*v)
      const grain=.09*(1+sin(11*u))+.31*cos(5*u-.68)**10+.17*sin(19*u+v)**6
      const wet=blend(c,'#424756',grain*(.8+.2*cos(11*v+3*u)))
      const green=blend(foliage[0],foliage[2],.64+.17*sin(9*u)+.2*sin(17*v))
      return blend(wet,green,T.MathUtils.smoothstep(canopy(a)-v,-.055,.045))
    })
    const trees=main ? 23 : w>.25 ? 17 : 9
    for(let i=0;i<trees;i++) {
      const a=i*tau/trees
      const v=canopy(a)-.045
      if(v<.19 || (!main && cos(a)>.61 && v>.62)) continue
      const j=rows.findIndex(row=>row[0]>v)
      const [lo,r]=rows[j-1], [hi,end]=rows[j]
      const [tx,ty,tz]=surface([v,T.MathUtils.lerp(r,end,(v-lo)/(hi-lo))],a)
      const size=w*(.169+.038*cos(7*i))
      oval(root,foliage[i%3],tx,ty,tz,size,size*.79,size,8)
      if(i%3) oval(root,foliage[2+i%2],tx-.017,ty+size*.47,tz,size*.76,size*.54,size*.79,7)
    }
  }
  morro(-.348,-.023,.307,.451,-.045)
  morro(.274,-.055,.37,.918,.076,true)
  morro(-.057,-.17,.195,.364,-.054)
  // A pair of wind-bent palms mark the low, forested Urca shore.
  for(const [x,z,h] of [[-.543,.131,.246],[-.461,.194,.179]]) {
    oval(root,'#bfb189',x,.122,z,.084,.06,.069,9)
    oval(root,foliage[2],x-.012,.156,z-.022,.065,.039,.061,9)
    cord(root,'#805737',.014,[[x,.096,z],[x-.026,.123+h*.5,z],[x-.047,.123+h,z]],6)
    for(let i=0;i<7;i++) {
      const a=i*2.4, length=h*(.413+.093*sin(a*3))
      sewn(root,steps(5),5,(v,b)=>{
        const r=.027*sin(v*PI)**.65
        return [x-.047+length*v*sin(a)+r*cos(a)*cos(b),
          .123+h+length*(1.79*v-2.03*v*v)+.36*r*sin(b),z+length*v*cos(a)-r*sin(a)*cos(b)]
      },v=>blend(foliage[1],foliage[3],v))
    }
  }
  for(const [x,y] of [[-.394,.437],[.359,.899]]) {
    slab(root,'#b67842',x,y-.041,-.008,.199,.066,.275)
    slab(root,'#ffebc0',x,y+.017,.032,.166,.067,.169)
    slab(root,'#225268',x,y+.042,.034,.171,.034,.174)
    slab(root,'#ea5624',x,y+.075,.034,.209,.026,.207)
  }
  const cable=t=>[-.394+.753*t,.517+.462*t-.044*sin(PI*t),.226]
  for(const [x,y] of [[-.394,.517],[.359,.979]]) {
    cord(root,'#384854',.009,[[x,y,.102],[x,y,.237]],1)
    for(const s of sides) {
      cord(root,'#fcd78f',.009,[[x+s*.061,y-.05,.115],[x+s*.029,y,.219],[x,y,.226]],2)
      slab(root,ivory,x+s*.045,y-.041,.124,.011,.047,.011)
    }
  }
  cord(root,'#263845',.009,steps(14).map(cable),16)
  cord(root,'#435963',.005,steps(14).map(t=>{
    const [x,y,z]=cable(t)
    return [x,y-.009*sin(PI*t),z-.036]
  }),16)
  const car=joint(root,'Cabin',...cable(.08))
  const steel='#2a4351'
  for(const s of sides) {
    cord(car,steel,.007,[[.011*s,0,0],[.033*s,-.063,0]],1)
    const wheel=part(car,new T.CylinderGeometry(.013,.013,.046,10),steel,.018*s,.009*s,-.015)
    wheel.rotation.x=PI/2
    oval(car,'#ffbc36',.018*s,.009*s,.01,.007,.007,.003,8)
  }
  // The Bondinho has panoramic wraparound windows and a flared, bright skirt.
  const body=[[-.202,0,steel],[-.202,.69,steel],[-.196,.78,'#c3491d'],[-.177,.95,'#ff8c0d'],
    [-.16,.987,'#ffbe13'],[-.156,1,ivory],[-.149,1,ivory],[-.146,1,'#103246'],[-.104,.966,'#146588'],
    [-.089,.94,'#71c8d8'],[-.085,.927,steel],[-.082,.948,ivory],[-.075,1,ivory],
    [-.068,.949,'#ffac1f'],[-.061,.668,'#ffdb5b'],[-.06,0,steel]]
  const shell=(r,y,a)=>[.105*r*soft(sin(a),.64),y,.072*r*soft(cos(a),.64)]
  sewn(car,body,32,([y,r],a)=>shell(r,y,a),([,,c],a)=>blend(c,steel,.19*cos(4*a+.3)**4))
  for(let i=0;i<12;i++) {
    const a=i*PI/6
    cord(car,ivory,.004,[shell(.999,-.154,a),shell(.94,-.079,a)],1)
  }
  return root
}

function victoria() {
  const root=joint(null,'Victoria')
  const foam='#e5fff2', basalt='#514651'
  // The basalt shelf ends just behind the curtain. Its back is buried in the upstream slope.
  sewn(root,[[0,.449,.041],[.16,.457,.001],[.38,.449,-.04],[.65,.452,-.084],
    [.725,.454,-.099],[.763,.452,-.119],[.784,.448,-.141],[.787,0,-.23]],48,
  ([y,w,front],a)=>{
    const v=(1+soft(cos(a),.32))*.5
    return [w*soft(sin(a),.36),y,-.36+v*(front+.36+.012*cos(a*13+y))
      +(1-v)*.014*cos(a*18+3*y)*(1-y)]
  },([y],a)=>blend(basalt,'#997050',.3+.2*sin(11*a+y)+.28*sin(y*15)))

  // A transverse chasm between the brink and the opposing headlands. Only
  // the narrow outlet between the two rocky spurs continues downstream.
  const bank=[[.368,0,0],[.339,.083,.113],[.296,.176,.246],[.241,.288,.324],
    [.206,.308,.353],[.16,.345,.378],[.121,.313,.332],[.088,.267,.291],
    [.039,.283,.337],[.006,.448,.473],[-.028,.672,.661],[-.061,.812,.807],
    [-.084,.865,.836],[-.123,.887,.862],[-.162,.899,.876],[-.201,.893,.924],
    [-.234,.871,1],[-.267,.864,.982],[-.31,.858,.94],[-.346,.836,.893],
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
      const inlet=T.MathUtils.smoothstep(-z,.2,.36)
      const toe=T.MathUtils.smoothstep(z,.058,.243)
      const edge=T.MathUtils.lerp(.401-.169*inlet,.154+.026*s,toe)
      const width=T.MathUtils.lerp(edge,.53-.071*inlet-.083*toe,(x-.172)/.358)
        +.008*furrow*sin(PI*v)
      const cliff=T.MathUtils.smoothstep(z,.02,.121)*(1-T.MathUtils.smoothstep(z,.16,.286))
      return [s*width,h*(v+.038*furrow*v*(1-v)),
        z+.021*sin(22*x+s+v*3)*Math.min(1,8*(.38-abs(z)))+.044*cliff*(1-v)]
    },([x,v,c],[z])=>{
      const bankColor=v>.85 && z>-.044 ? blend(c,'#936c4e',.31+.27*sin(z*37+s*2)) : c
      return blend(bankColor,v>.89 ? '#45652f' : '#49343e',
        .141*(1+sin(31*z+v*4+s))+.135*cos(14*x+42*z)**4)
    })
  }

  // One surface from the incoming river, over the changing lip and into the shallows.
  // Roll the level ends just below the terrain to seal the waterline at both banks.
  const river=joint(root,'Zambezi')
  const flow=[[.36,0,.221,'#357787',0],[.36,.025,.22,'#60cacc',0],[.304,.025,.23,'#55c3c6',0],
    [.245,.026,.259,'#3799a9',.12],[.179,.03,.369,'#429fae',.24],
    [.136,.034,.411,'#95ded4',.53],[.103,.057,.438,foam,.74],
    [.077,.116,.446,'#b3e9e1',.91],[.048,.249,.443,'#68bfd1',1],
    [.018,.41,.445,'#8dd8de',1],[-.004,.55,.448,'#c1ede6',1],
    [-.022,.666,.448,'#b0ebdf',1],[-.042,.731,.448,'#e1fff6',1],
    [-.063,.767,.446,foam,.95],[-.096,.792,.449,'#c4efdf',.81],
    [-.143,.8,.441,'#79d8c7',.49],[-.216,.8,.42,'#58c8bc',.24],
    [-.287,.8,.358,'#48b7b4',.12],[-.36,.8,.28,'#53c0bc',0],[-.36,.77,.28,'#308888',0]]
  const stream=(t,[z,y,w,,k])=>[(2*t-1)*w,y+.006*k*sin(34*t),
    z+k*(.018*sin(19*t+y)+.012*cos(37*t)+.006*sin(101*t+y))]
  patch(river,steps(128),flow,stream,(t,[z,y,,c,k])=>{
    const water=blend(c,'#20799c',k*(.147+.12*sin(69*t+y)+.32*cos(17*t+y)**6))
    const braid=sin(44*t+.69*sin(18*t+y)+.16*cos(5*y+t))**8
    const froth=.5+.5*sin(97*t+4*y+1.3*sin(48*t+13*z))
    return blend(water,foam,k*(.97*braid+.59*froth**4))
  })
  // The islands sit on projections of the basalt cliff, not on the water.
  for(const [x,w,depth,h] of [[-.294,.061,.109,.856],[.097,.089,.137,.894],[.331,.034,.077,.833]]) {
    const rows=[[.03,1.08,-.015,basalt],[.16,1.24,-.013,'#4b3e4b'],[.29,.97,-.04,'#664f49'],
      [.48,.702,-.066,'#794e3f'],[.63,.69,-.087,'#584044'],[.72,.765,-.098,'#876048'],
      [.81,.781,-.111,'#613e3a'],[.887,.93,-.112,'#9e784e'],[.927,1,-.113,'#674d43'],
      [.961,.952,-.116,'#69883d'],[.987,.753,-.11,'#aabd4d'],[1,0,-.11,'#92aa48']]
    sewn(root,rows,19,([v,r,z],a)=>{
      const k=r*(1+.086*sin(5*a+v)+.06*cos(3*a+3*v))
      const setback=x<0 ? .061 : x>.25 ? .092 : 0
      return [x+w*k*soft(sin(a),.74)+.052*sin(6*v+5*x)*r*(1-v),v*h,
        z+depth*k*soft(cos(a),.72)-setback*(1-T.MathUtils.smoothstep(v,.61,.97))]
    },([,,,c],a)=>blend(c,basalt,.154*(1+cos(5*a))))
    for(let i=0;i<6;i++) {
      const a=i*2.4, r=w*(.44+.111*cos(i))
      oval(root,['#376740','#66913e','#96be41'][i%3],x+w*.49*sin(a),h-.012+.007*sin(i),
        -.11+depth*.38*cos(a),r,r*.91,r*1.34,8)
    }
  }
  for(let i=0;i<21;i++) {
    const t=.104+.792*(i+.48)/21
    const [x,,z]=stream(t,flow[6])
    const r=.045+.013*cos(i*4)+.009*sin(i)
    const lift=r*(1.31+.29*sin(i))
    oval(root,i%2 ? '#b4e9e3' : '#c6f5e7',x,Math.max(.066,lift+.001),z,r,lift,r,8)
    oval(root,foam,x,.046,z+.033,r*1.14,r*.59,r*.95,8)
  }
  // Spalled blocks interrupt the wider ledge and carry the wet banks down into the pool.
  for(const [x,z,w,d,h] of [[-.315,.169,.119,.084,.311],[.343,.147,.098,.075,.374],
    [.35,.204,.098,.114,.345],[-.234,.263,.105,.084,.246],[.222,.299,.069,.066,.178],
    [-.169,.324,.053,.044,.114],[-.451,-.074,.058,.084,.868],[.451,-.091,.058,.063,.853]]) {
    const rows=[[0,1,basalt],[.32,.965,'#5b514f'],[.64,.836,'#786055'],[.843,.764,'#9b7050'],
      [.929,.665,'#705d45'],[.973,.573,h>.2 ? '#748d3e' : '#a6845b'],[1,0,h>.2 ? '#a5b84c' : '#bea477']]
    sewn(root,rows,14,([v,r],a)=>{
      const radius=r*(1+.084*cos(a*5+v))
      return [x+w*radius*sin(a),v*h,z+d*radius*cos(a)-v*.035]
    },([,,c],a)=>blend(c,basalt,.19*(1+sin(a*5+x))))
  }
  for(const [x,y,z,r] of [[.446,.925,-.223,.063],[-.451,.881,-.157,.068],
    [.449,.845,-.102,.059],[-.298,.318,.17,.083],[.341,.356,.159,.074]]) {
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
  function relief(x,y,z,h) {
    turn(treasury,x,z,[[y,.21*h,ochre],[y+.1*h,.22*h,rose],[y+.5*h,.119*h,apricot],
      [y+.73*h,.185*h,rose],[y+.787*h,.086*h,apricot]],10,1,.53)
    oval(treasury,'#ed9c69',x,y+.897*h,z,.117*h,.132*h,.099*h,8)
    for(const s of sides) oval(treasury,rose,x+.172*s*h,y+.63*h,z-.002,.063*h,.183*h,.078*h,8).rotation.z=s*.68
  }
  for(const s of sides) {
    for(const [x,y,w,h] of [[.239,.206,.128,.219],[.213,.575,.164,.17]]) {
      slab(treasury,shade,x*s,y,.14,w,h,.032)
      slab(treasury,'#b66149',x*s,y+.012,.157,w*.69,h-.025,.013)
      relief(s*x,y+.021,.168,h-.045)
    }
    slab(treasury,rose,s*.083,.201,.155,.023,.189,.052)
    slab(treasury,ochre,s*.116,.2,.144,.027,.22,.035)
  }
  slab(treasury,dark,0,.197,.143,.143,.196,.013)
  slab(treasury,'#3a2430',0,.197,.151,.117,.179,.009)
  slab(treasury,rose,0,.382,.162,.177,.021,.048)
  slab(treasury,apricot,0,.401,.172,.196,.011,.048)
  function column(x,y,z,h,r) {
    const rows=[[0,1.3,shade],[.04,1.32,apricot],[.083,.94,rose],[.116,1,apricot],[.143,.82,rose],
      [.817,.74,'#efa477'],[.84,.95,ochre],[.906,1.22,apricot],[.962,1,rose],[1,1.39,apricot]]
    turn(treasury,x,z,rows.map(([v,k,c])=>[y+h*v,r*k,c]),16)
    slab(treasury,apricot,x,y+h-.007,z,r*2.7,.009,r*2.7,.002)
    for(const s of sides) oval(treasury,'#ffb57d',x+s*r*.77,y+.907*h,z+r*.82,
      r*.44,r*.42,r*.36,7)
  }
  for(const s of sides) {
    for(const x of [.113,.197,.283]) column(s*x,.204,x>.2 ? .195 : .23,.225,.029)
    for(const x of [.145,.282]) column(s*x,.57,.212,.174,.026)
  }
  for(const [y,w,h,c] of [[.426,.643,.019,rose],[.444,.66,.009,apricot],
    [.453,.647,.013,ochre],[.465,.668,.009,apricot],[.534,.622,.021,ochre],
    [.553,.645,.011,rose],[.563,.652,.013,apricot]]) slab(treasury,c,0,y,.171,w,h,.147,.003)
  slab(treasury,rose,0,.425,.208,.468,.04,.134,.003)
  slab(treasury,apricot,0,.463,.211,.502,.012,.153,.002)
  for(let i=-6;i<=6;i++) slab(treasury,apricot,.034*i,.451,.277,.014,.012,.012,.002)
  // Pediment below, broken pediment either side of the round temple above.
  fan(treasury,[[-.242,.474,.267],[.242,.474,.267]],[0,.537,.267],'#b85b43',ochre)
  for(const s of sides) {
    slab(treasury,rose,.215*s,.743,.179,.196,.04,.146)
    slab(treasury,apricot,.119*s,.505,.218,.258,.014,.146,.002).rotation.z=-s*.248
    oval(treasury,rose,s*.061,.495,.269,.046,.011,.012,8).rotation.z=-s*.164
    slab(treasury,apricot,.216*s,.828,.184,.226,.019,.152,.003).rotation.z=-s*.45
    slab(treasury,apricot,.215*s,.779,.184,.205,.013,.151,.002)
    fan(treasury,sides.map(t=>[s*.216+t*.095,.783,.237]),[s*.121,.875,.237],ochre,rose)
    patch(treasury,s>0 ? [.05,.237] : [.237,.05],[.783,.875],(z,y)=>[s*.121,y,z],z=>z>.1 ? rose : shade)
    slab(treasury,rose,s*.296,.785,.168,.037,.109,.038,.003,.014)
    column(s*.056,.571,.249,.177,.021)
    column(s*.093,.571,.19,.177,.019)
  }
  oval(treasury,apricot,0,.499,.273,.023,.02,.016,12)
  relief(0,.588,.245,.131)
  turn(treasury,0,.181,[[.569,.085,shade],[.585,.086,rose],[.595,.07,shade],[.643,.071,ochre],
    [.74,.072,shade],[.748,.106,rose],[.76,.107,ochre],[.766,.113,apricot],[.779,.113,apricot],
    [.784,.101,ochre],[.846,.03,rose],[.851,.035,apricot],[.86,.033,rose],
    [.865,.014,ochre],[.878,.025,rose],[.892,.031,apricot],[.904,.028,rose],
    [.911,.016,ochre],[.916,.022,apricot],[.922,.012,rose],[.933,0,apricot]],24)
  for(const [x,y,r] of [[-.31,.126,.04],[-.375,.123,.062],[.344,.114,.047],[.406,.098,.035]]) {
    oval(root,rose,x,y,.247,r,r*.71,r*.88,8)
  }
  return root
}

function uluru() {
  const root=joint(null,'Uluru')
  island(root,.794,.519,sand,.74,.028)
  const cliff=joint(root,'Sandstone')
  // Sweep over the long spine, from the steep western bluff to the low eastern toe.
  // Each station sets summit height, half-depth and the offset of the watershed.
  const spine=[[-.741,.083,.035,-.032],[-.715,.243,.112,-.037],[-.687,.314,.16,-.044],
    [-.652,.602,.227,-.047],[-.616,.743,.286,-.051],[-.562,.842,.341,-.047],
    [-.473,.91,.388,-.038],[-.37,.932,.418,-.02],[-.276,.971,.436,.002],
    [-.19,.97,.418,.022],[-.072,.994,.405,.028],[.08,.978,.428,.017],
    [.16,.94,.441,.003],[.23,.931,.443,-.008],[.328,.944,.418,-.026],
    [.418,.897,.393,-.034],[.493,.791,.355,-.03],[.557,.627,.306,-.01],
    [.616,.405,.239,.006],[.684,.288,.156,.014],[.722,.185,.092,.014],[.752,.081,.026,.01]]
  const sections=spine.slice(1).flatMap((end,i)=>{
    const start=spine[i], count=Math.ceil((end[0]-start[0])/.016)
    return steps(count).slice(i ? 1 : 0).map(t=>start.map((v,j)=>T.MathUtils.lerp(v,end[j],t)))
  })
  const flank=[[0,.92,'#8b3232'],[.056,1,'#a63d2f'],[.119,.99,'#cc5731'],[.185,.94,'#be472e'],
    [.27,.902,'#b8482f'],[.38,.86,'#d3542d'],[.52,.826,'#d95128'],[.625,.8,'#ce502f'],
    [.714,.765,'#de5b2c'],[.81,.721,'#e45e2b'],[.878,.664,'#eb672f'],[.925,.564,'#ed7034'],
    [.963,.451,'#f78342'],[.981,.318,'#f88742'],[.995,.159,'#ed7838']]
  const profile=[...flank,[1,0,'#f97e39'],...flank.map(([v,d,c])=>[v,-d,c]).reverse()]
  // Incisions follow individual runoff paths. Some fork; others end at shallow caves.
  const bell=t=>Math.exp(-t*t)
  const relief=([x,h,w,z],[v,d,c])=>{
    const u=x-.04*v+.009*sin(17*x+6*v)
    const wall=T.MathUtils.smoothstep(abs(d),.26,.8)
    const channel=d>0 ? .86*bell((u+.402)/.034)+.46*bell((u+.328-.064*v)/.021)
      +.68*bell((u+.121+.044*v)/.027)*v+.83*bell((u-.205+.092*v)/.046)
      +.4*bell((u-.244)/.018)+.67*bell((u-.446-.07*v)/.029)
      : .81*bell((u+.245)/.058)+.61*bell((u-.06-.075*v)/.028)+.86*bell((u-.356)/.043)
    const hollow=bell((v-.195)/.127)*(bell((x+.21)/.086)+.84*bell((x-.356)/.06))
    const wear=wall*(channel+.95*hollow)
    const grain=sin(17*x+3*d+2*v)+.54*cos(41*x-5*d+3*v)+.32*sin(68*x+6*v)
    const layer=.5+.5*sin(32*v+6*x+grain)
    const out=d*(1+.026*grain-.17*wear+.012*layer)
    const summit=h+.013*grain-.042*channel*wall
    return {point:[x,.08+(summit-.08)*v,z+w*out],
      color:blend(c,'#682332',.71*wear+.095*layer+.038*grain)}
  }
  patch(cliff,sections,profile,(s,p)=>relief(s,p).point,(s,p)=>relief(s,p).color)
  for(const [x,z] of [[-.42,.369],[.489,.337]]) {
    for(const s of sides) {
      cord(root,'#684534',.009,[[x,.119,z],[x,.174,z],[x+s*.037,.213,z+.016*s]],4)
      oval(root,'#54643c',x+s*.036,.208,z+.016*s,.055,.027,.04,9)
    }
    oval(root,'#87944c',x-.01,.23,z,.053,.034,.038,9)
  }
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

export { slab, turn, patch }

if (import.meta.main) {
  for (const [name,create] of Object.entries({taj,liberty,fuji,colosseum,bridge,sugarloaf,victoria,petra,uluru})) {
    await exportModel(name,create)
  }
}
