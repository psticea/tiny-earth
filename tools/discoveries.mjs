import * as T from 'three'
import { blend, exportModel, joint, oval, part, sewn, soft } from './models.mjs'

const { sin,cos,PI,abs }=Math
const tau=2*PI, sides=[-1,1]
const range=n=>Array.from({length:n},(_,i)=>i)
const umber='#613d38', cream='#fff0bd', gold='#f7b545'

// A section follows a rounded rectangle, with extra samples across each flat
// face for painted stone and for fitting the bottom courses into the terrain.
function masonry(parent,x,z,w,d,rows,round=.02,steps=1) {
  const arc=Math.max(w,d)<.32 ? 1 : 2
  return sewn(parent,rows,4*(steps+arc),([y,cut],a)=>{
    if(cut===w/2) return [x,y,z]
    const i=Math.round(a*(steps+arc)*4/tau)
    const q=Math.floor(i/(steps+arc))*PI/2, j=i%(steps+arc)
    const r=Math.min(round,w/2-cut,d/2-cut)
    const t=q+Math.min(j,arc)*PI/(2*arc)
    const u=w/2-cut-r, v=d/2-cut-r
    const f=j<=arc ? 0 : 2*(j-arc)/steps
    return [x+u*(Math.sign(sin(q+PI/4))-f*sin(q))+r*sin(t),y,
      z+v*(Math.sign(cos(q+PI/4))-f*cos(q))+r*cos(t)]
  },([,,c],a)=>blend(c,umber,.047*(1+cos(11*a+rows[0][0]*47))))
}

function block(parent,c,x,y,z,w,h,d,b=.008) {
  b=Math.min(b,w*.2,h*.24,d*.2)
  return masonry(parent,x,z,w,d,[[y,b,blend(c,umber,.48)],[y+b,0,blend(c,umber,.26)],
    [y+h-b,0,c],[y+h,b,c],[y+h,w/2,c]],b)
}

function panel(parent,columns,rows,point,color) {
  const p=[],index=[],n=columns.length
  for(const row of rows) for(const u of columns) {
    const i=p.length/3
    if(i>=n && i%n) index.push(i-n-1,i-n,i-1,i-n,i,i-1)
    p.push(...point(u,row))
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setIndex(index)
  g.computeVertexNormals()
  return part(parent,g,i=>color(columns[i%n],rows[Math.floor(i/n)]),0,0,0)
}

// Repeat a carved face around a cardinal axis, baking it into one static mesh.
function fourFaces(parent,build) {
  const face=new T.Group()
  build(face)
  for(const mesh of face.children) {
    mesh.updateMatrix()
    for(let i=0;i<4;i++) {
      const g=mesh.geometry.clone().applyMatrix4(mesh.matrix).rotateY(i*PI/2)
      parent.add(new T.Mesh(g,mesh.material))
    }
  }
}

function stairs(parent,w,run,rise,n,stone,shade) {
  const rows=[]
  for(let i=0;i<n;i++) {
    const y=rise*i/n,z=run(i/n)
    rows.push([y,z,shade],[y+rise/n-.004,z-.002,stone],[y+rise/n,z-.007,stone])
  }
  rows.push([rise,run(1),stone])
  panel(parent,[-w,w],rows,(x,[y,z])=>[x,y,z],(_,row)=>row[2])
}

function castillo() {
  const root=joint(null,'Castillo')
  const honey='#eeba74', limestone='#ffdf9e',shade='#a76943',earth='#905039'
  const terrace=[]
  for(let i=0;i<9;i++) {
    const y=i===0 ? 0 : .064+.079*i, top=.143+.079*i
    const r=i*.064
    terrace.push([y,r,shade],[top-.028,r+.019,honey],[top-.022,r+.016,shade],
      [top-.016,r+.011,honey],[top-.005,r+.011,limestone],[top,r+.019,limestone],
      [top,r+.06,shade])
  }
  terrace.push([.775,.86,honey])
  masonry(root,0,0,1.72,1.72,terrace,.041,5)

  fourFaces(root,face=>{
    const run=t=>1.003-.652*t
    stairs(face,.172,run,.775,25,'#fcd291','#9a5c42')
    // Sloping balustrades end in a pair of open-jawed feathered serpents.
    for(const s of sides) {
      const x=.218*s
      const rail=[[-.057,-.181,shade],[-.057,-.009,honey],[-.047,0,cream],
        [.047,0,cream],[.057,-.009,honey],[.057,-.181,shade]]
      panel(face,rail,range(16),([u,z],i)=>[x+u,.797*i/15,run(i/15)+z+.026],
        ([,,c],i)=>blend(c,shade,i%3===2 ? .12 : 0))
      block(face,shade,x,0,.943,.128,.117,.155,.019)
      block(face,limestone,x,.092,.972,.138,.028,.176,.013)
      block(face,umber,x,.118,.99,.112,.042,.102)
      block(face,honey,x,.147,.967,.137,.049,.193,.017)
      block(face,limestone,x,.185,.929,.138,.032,.105,.014)
      for(const t of sides) {
        oval(face,'#235657',x+.065*t,.177,.954,.009,.017,.016,6)
        oval(face,cream,x+.044*t,.145,1.038,.013,.023,.011,6)
        oval(face,earth,x+.038*t,.176,1.06,.011,.008,.006,6)
      }
    }
    // Recessed, three-bay sanctuary behind a pair of stone columns.
    block(face,'#583632',0,.776,.231,.244,.143,.029)
    for(const s of sides) {
      block(face,limestone,s*.178,.774,.206,.115,.154,.107,.012)
      block(face,honey,s*.046,.778,.251,.031,.141,.032,.007)
      block(face,shade,s*.046,.902,.251,.042,.018,.044)
      for(const u of [-1,0,1]) {
        block(face,honey,s*(.139+u*.044),.937,.247,.026,.032,.017)
      }
    }
  })
  block(root,honey,0,.774,0,.422,.154,.422)
  block(root,limestone,0,.916,0,.536,.024,.536)
  block(root,shade,0,.937,0,.49,.037,.49)
  block(root,cream,0,.968,0,.527,.032,.527)
  return root
}

const cobalt='#195797',ink='#172956',tile='#19bdb6',azure='#63dbe2'

// Each row turns from the tiled spandrels into the vault of the iwan.
function iwan(parent,x,y,z,w,h,large) {
  const arc=[[1,0],[1,.49],[.96,.61],[.85,.72],[.64,.82],[.35,.91],[0,1],
    [-.35,.91],[-.64,.82],[-.85,.72],[-.96,.61],[-1,.49],[-1,0]]
  const profile=large ? [[1,0,0,cream],[.978,0,.005,cobalt],[.903,0,.007,tile],
    [.866,0,.007,cream],[.843,0,.007,cobalt],[.797,1,.008,cobalt],[.77,1,.011,azure],
    [.724,1,.014,tile],[.702,1,.013,cream],[.681,1,.009,ink],[.66,1,-.021,cobalt],
    [.578,1,-.052,ink],[.27,1,-.058,'#21497b'],[0,1,-.058,ink]] :
    [[1,0,0,'#e8ac67'],[.88,1,.006,azure],[.76,1,.005,cobalt],[.66,1,-.017,ink],[0,1,-.019,'#244973']]
  panel(parent,arc,profile,([u,v],[r,curve,d])=>{
    const a=curve ? u : T.MathUtils.clamp(u*1.5,-1,1)
    const b=curve ? v : Math.min(1,v*1.4)
    return [x+w*r*a/2,y+h*r*b,z+d]
  },([u,v],[,,,c])=>blend(c,ink,.19*(1-v)+.08*cos(15*u)))
}

function rosette(parent,x,y,z,r,n) {
  const rays=range(n*2+1)
  panel(parent,rays,[[1,gold],[.57,cream],[0,tile]],(i,[k])=>{
    const d=(i%2 ? .62 : 1)*r*k
    return [x+d*cos(i*PI/n),y+d*sin(i*PI/n),z+.004*(1-k)]
  },(_,row)=>row[1])
}

function registan() {
  const root=joint(null,'Registan')
  const ochre='#efac63',sun='#ffdb91'
  function dome(parent,x,z,y,w,h,n) {
    const rows=[[0,.87,ochre],[.12,.88,cobalt],[.31,.84,tile],[.34,.9,cream],[.37,.92,ink],
      [.43,.98,tile],[.54,1,tile],[.69,.89,azure],[.8,.67,tile],[.88,.32,azure],
      [.9,.117,gold],[.94,.117,gold],[1,0,gold]]
    sewn(parent,rows,n,([v,r],a)=>{
      const k=w*r*(1+(v>.37 ? .049*cos(n*a/2) : 0))
      return [x+k*sin(a),y+h*v,z+k*cos(a)]
    },([v,,c],a)=>blend(c,cobalt,v>.37 ? .22*(1-cos(n*a/2)) : .04))
  }
  function minaret(parent,x,h,r) {
    const rows=[[0,1.23,umber],[.16,1.2,ochre],[.19,1.21,cream],[.21,1.07,cobalt],
      [.32,1.02,tile],[.34,1.04,cream],[.36,1,ochre],[.59,.91,ochre],[.61,.92,tile],
      [.64,.9,cobalt],[.66,.89,cream],[.68,.88,ochre],[.8,.79,sun],[.81,.82,cobalt],
      [.86,1.16,tile],[.88,1.18,cream],[.91,1.06,ink],[.95,1,tile],[.98,1.07,cream],[1,0,gold]]
    sewn(parent,rows,10,([v,k],a)=>[x+r*k*sin(a),v*h,.083+r*k*cos(a)],
      ([v,,c],a)=>blend(c,cobalt,(v===.59 || v===.36) ? .46*(1+cos(5*a+v*14)) : 0))
  }
  // Tilya-Kori faces the square; the flanking schools lean out a little
  // so both rows of arches remain legible from the approach.
  for(const s of [-1,0,1]) {
    const school=joint(root,['UlughBeg','TilyaKori','SherDor'][s+1],s*.877,0,s ? .196 : -.635)
    school.rotation.y=-s
    const w=s ? 1.144 : 1.566, h=s ? .732 : .776
    const span=s ? .489 : .562
    block(school,ochre,0,0,-.018,w,.46,.202,.017)
    block(school,sun,0,.445,-.015,w+.012,.029,.228)
    block(school,cobalt,0,.404,-.018,w,.037,.212)
    block(school,ochre,0,0,.015,span+.024,h,.234,.019)
    block(school,cobalt,0,h-.032,.038,span+.026,.027,.323)
    block(school,sun,0,h-.011,.039,span+.037,.025,.342)
    iwan(school,0,.103,.197,span,h-.112,true)
    iwan(school,0,.108,.163,.18,.229,false)
    const rear=new T.Group()
    for(const j of range(7)) iwan(rear,(j-3)*w/7,.14,.143,.76*w/7,.218,false)
    iwan(rear,0,.474,.129,span*.47,.203,false)
    for(const mesh of [...rear.children]) school.add(mesh.rotateY(PI))
    for(const t of sides) {
      const n=s ? 2 : 3
      const dx=(w-span-.046)/(2*n)
      for(let i=0;i<n;i++) for(const y of [.103,.275]) {
        iwan(school,t*(span/2+.018+(i+.5)*dx),y,.106,dx-.005,.17,false)
      }
      minaret(school,t*w/2,s ? s<0 ? .841 : .799 : .537,s ? .056 : .045)
      block(school,tile,t*span/2,.103,.154,.024,h-.115,.093)
      rosette(school,t*span*.265,.103+(h-.112)*.731,.207,span*.105,8)
      for(let i=0;i<7;i++) rosette(school,t*span*.464,.156+i*.075,.207,.013,4)
      if(s===1) dome(school,t*.39,-.012,.456,.137,.277,24)
    }
    if(!s) {
      block(school,ochre,-.451,0,-.154,.421,.586,.333,.03)
      dome(school,-.451,-.158,.539,.211,.461,40)
    }
  }
  return root
}

function myna(root,i,x,y,z) {
  const bird=joint(root,`Bird${i}`,x,y,z)
  bird.rotation.y=Math.atan2(x,z)+PI/2
  const white='#fff7df', indigo='#284260'
  oval(bird,white,0,.031,0,.039,.039,.077,8)
  oval(bird,white,0,.061,.048,.035,.035,.035,8)
  oval(bird,gold,0,.057,.081,.013,.009,.025,6)
  oval(bird,indigo,0,.037,-.073,.029,.009,.048,6).rotation.x=.21
  for(const s of sides) {
    oval(bird,ink,s*.026,.066,.061,.006,.006,.006,6)
    const wing=joint(bird,`Wing${i}${s<0?'L':'R'}`,s*.021,.047,.006)
    const feathers=[[0,.012,.043,white],[.038,.015,.061,white],[.084,.012,.052,white],
      [.106,.009,.036,indigo],[.157,0,0,indigo]]
    sewn(wing,feathers,6,([d,h,r],a)=>[s*d,.016*sin(20*d)-s*h*sin(a),r*cos(a)-.62*d],
      ([,,,c])=>c)
    wing.rotation.y=s*.62
    wing.rotation.z=-s*.38
  }
}

function borobudur() {
  const root=joint(null,'Borobudur')
  const ash='#96837d',warm='#cfaa88',shade='#554c55',moss='#838556',stone='#c89b71'
  // Six dressed square galleries with double returns at the corners.
  const corners=[[0,1],[.52,1],[.71,1],[.75,.98],[.75,.886],[.783,.86],[.836,.86],
    [.86,.836],[.86,.783],[.886,.75],[.98,.75],[1,.71],[1,.52]]
  const perimeter=[]
  for(let i=0;i<6;i++) {
    const r=.92-i*.054,y=i ? .094+.061*i : 0,top=.155+.061*i
    perimeter.push([y,r,shade],[top-.022,r-.007,i===1 ? moss : ash],[top-.016,r,shade],
      [top-.007,r,stone],[top,r-.009,warm],[top,r-.049,ash])
  }
  sewn(root,perimeter,corners.length*4,([y,r],a)=>{
    const i=Math.round(a*4*corners.length/tau)
    const [u,v]=corners[i%corners.length],q=Math.floor(i/corners.length)*PI/2
    return [r*(u*cos(q)+v*sin(q)),y,r*(v*cos(q)-u*sin(q))]
  },([,,c],a)=>blend(c,shade,.16*(1+cos(16*a+.2))))

  function stupa(x,y,z,w,h,central=false) {
    const rows=[[0,1,shade],[.066,.99,warm],[.099,.89,shade],[.178,.905,stone],
      [.217,.801,ash],[.403,.711,ash],[.509,.573,warm],[.567,.341,stone],
      [.62,.301,shade],[.65,.235,warm],[.924,.112,stone],[1,0,warm]]
    if(central) rows.splice(5,6,[.297,.79,stone],[.38,.752,warm],[.458,.679,warm],
      [.52,.537,warm],[.562,.329,ash],[.615,.34,stone],[.635,.315,warm],
      [.657,.197,shade],[.693,.17,warm],[.901,.106,stone])
    sewn(root,rows,central ? 28 : 8,([v,r],a)=>[x+w*r*sin(a),y+h*v,z+w*r*cos(a)],
      ([,,c],a)=>blend(c,shade,.11*(1+cos(4*a))))
    if(central) return
    // Diamond openings in the sloping skirts of the small lattice bells.
    for(let j=0;j<6;j++) {
      const a=j*tau/6
      panel(root,[0,1],[0,1],(u,k)=>{
        const t=a+(u-k)*.294,v=.351+(u+k-1)*.111
        const r=w*(.831-(v-.217)*.59)
        return [x+r*sin(t),y+h*v,z+r*cos(t)]
      },()=>shade)
    }
  }
  // Three concentric round terraces rising above the square galleries.
  const steps=[[.67,.46,16],[.497,.524,12],[.346,.59,8]]
  const terrace=[]
  for(const [r,y] of steps) {
    terrace.push([y-.068,r-.01,shade],[y-.019,r,ash],[y-.009,r,warm],[y,r-.01,stone],
      [y,r-.157,shade])
  }
  sewn(root,terrace,36,([y,r],a)=>[r*sin(a),y,r*cos(a)],row=>row[2])
  stupa(0,.581,0,.191,.419,true)
  for(const [r,y,n] of steps) {
    for(let j=0;j<n;j++) {
      const a=(j+.5)*tau/n,x=(r-.091)*sin(a),z=(r-.091)*cos(a)
      stupa(x,y,z,.091,.216)
      if(n===8 && [0,3,6].includes(j)) myna(root,j/3,x,y+.216,z)
    }
  }
  fourFaces(root,face=>{
    stairs(face,.096,t=>1.004-.355*t,.462,16,warm,shade)
    for(const s of sides) {
      panel(face,[[-.026,-.14],[-.026,0],[.026,0],[.026,-.14]],range(8),
        ([u,d],i)=>[s*.12+u,.482*i/7,1.037-.366*i/7+d],([,d])=>d ? shade : warm)
    }
    // A corbelled gateway frames each flight at the gallery wall.
    block(face,shade,0,.182,.833,.16,.172,.038)
    for(const s of sides) block(face,stone,s*.094,.169,.854,.047,.217,.081)
    block(face,ash,0,.347,.847,.257,.041,.115)
    block(face,warm,0,.384,.843,.218,.036,.102)
    block(face,ash,0,.415,.835,.139,.047,.089)
    block(face,stone,0,.46,.829,.078,.054,.076)
  })
  return root
}

function torres() {
  const root=joint(null,'Torres')
  const slate='#56566c',violet='#928293',granite='#c89c90',glow='#f9c89e',snow='#fff5df'
  // Each tower follows its own broken ridgeline. Narrow, near-vertical
  // fissures carry the cool shadow color down into the buttresses below.
  function spire(x,z,d,rows,phase) {
    const groove=(a,y)=>{
      const t=a+.046*sin(8*y+phase)+phase
      return .73*sin(6*t+1.3)**10+.5*cos(9*t-1)**14+.74*sin(3*t)**6
    }
    sewn(root,rows,60,([y,r,shift],a)=>{
      const k=r*(1-.182*groove(a,y)+.099*cos(3*a+phase)+.065*sin(5*a+y+phase))
      const ledge=r*(.38*sin(3*a+phase+4*y)+.24*cos(7*a+phase))
      return [x+shift+k*soft(sin(a),.76),y+y*ledge,z+k*d*soft(cos(a),.71)]
    },([y,,,c],a)=>blend(c,slate,.41*groove(a,y)+.11*cos(3*a+phase)+.057*sin(a*7+y*4)-.22*y**5))
  }
  spire(-.355,-.01,.97,[[0,.292,-.061,slate],[.237,.266,-.049,violet],[.324,.205,-.025,slate],
    [.412,.157,-.014,granite],[.506,.144,-.007,violet],[.546,.112,.001,granite],
    [.674,.104,.017,granite],[.727,.086,.021,glow],[.811,.061,.034,glow],
    [.849,.037,.048,snow],[.872,.009,.058,snow],[.884,0,.059,snow]],.13)
  spire(-.024,-.076,.84,[[0,.327,-.016,slate],[.275,.312,-.019,violet],[.387,.246,-.015,slate],
    [.471,.193,.013,granite],[.59,.171,.026,violet],[.692,.151,.011,granite],
    [.756,.132,.004,granite],[.829,.122,.005,glow],[.854,.095,-.013,granite],
    [.928,.088,-.016,glow],[.955,.058,-.026,glow],[.982,.033,-.052,snow],
    [.991,.012,-.061,snow],[1,0,-.062,snow]],2.15)
  spire(.342,.012,.91,[[0,.279,.036,slate],[.227,.265,.04,violet],[.36,.226,.021,slate],
    [.498,.166,.011,granite],[.56,.142,.014,violet],[.595,.121,-.013,granite],
    [.66,.116,-.009,granite],[.724,.101,-.01,glow],[.75,.081,-.026,granite],
    [.812,.071,-.019,glow],[.86,.038,-.017,glow],[.898,.022,-.033,snow],
    [.913,0,-.039,snow]],4.72)

  // Interleaved aprons of scree and glacial snow, not a flat mountain base.
  function ridge(x,z,w,d,h,lean,phase) {
    const rows=[[0,1,'#555661'],[.29,.937,'#77717c'],[.43,.819,'#aca0a3'],[.58,.732,violet],
      [.669,.68,slate],[.741,.579,'#abb1cc'],[.788,.523,snow],[.818,.477,'#c3c4d0'],
      [.864,.369,violet],[.959,.147,granite],[1,0,glow]]
    const g=a=>.27*sin(5*a+phase)+.44*cos(3*a+phase)+.18*sin(9*a+.2)
    sewn(root,rows,32,([t,r],a)=>{
      const k=r*(.94+.135*g(a))
      const drape=.35*sin(4*a+phase)**6*(1-abs(t-.68))
      return [x+lean*t+w*k*sin(a),h*t*(1+r*(.34*g(a)-drape)),z+d*k*cos(a)]
    },([t,,c],a)=>blend(c,slate,.27*(1-g(a))+(t>.73 && t<.83 ? .31*sin(5*a+phase) : 0)))
  }
  ridge(-.035,-.032,.746,.337,.429,-.049,1)
  for(const s of sides) {
    ridge(-.516,.057*s,.226,.19,.439,.079,2+s)
    ridge(-.162,.136*s,.298,.211,.535,-.038,4+s)
    ridge(.185,.126*s,.24,.193,.428,.026,7+s)
    ridge(.503,.058*s,.221,.208,.357,-.093,5+s)
    ridge(-.36,.162*s,.247,.143,.33,.011,9+s)
    ridge(.347,.153*s,.164,.169,.31,.024,11+s)
  }
  const wisp=joint(root,'Wisp',-.13,.822,.122)
  for(const [x,y,z,w,h] of [[-.29,-.041,-.039,.172,.036],[-.149,-.013,0,.173,.068],
    [-.024,.006,.024,.132,.095],[.084,-.016,0,.161,.067],[.244,-.023,-.02,.191,.04],
    [.331,-.056,-.038,.151,.019],[-.028,-.05,.047,.259,.035]]) {
    oval(wisp,'#fff9ec',x,y,z,w,h,h*1.36,14)
  }
  return root
}

for(const [id,build] of Object.entries({castillo,registan,borobudur,torres})) await exportModel(id,build)
