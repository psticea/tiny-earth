import * as T from 'three'
import { blend, exportModel, joint, oval, part, sewn, soft } from './models.mjs'

const { sin,cos,PI,abs }=Math
const tau=2*PI, sides=[-1,1]
const range=n=>Array.from({length:n},(_,i)=>i)
const umber='#613d38', cream='#fff0bd', gold='#f7b545'

// A section follows a rounded rectangle, with extra samples across each flat
// face for painted stone and for fitting the bottom courses into the terrain.
export function masonry(parent,x,z,w,d,rows,round=.02,steps=1) {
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

export function block(parent,c,x,y,z,w,h,d,b=.008) {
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
      // The nine stepped faces carry recessed panels beside the serpent rails.
      for(let i=0;i<9;i++) {
        const rim=.86-i*.064
        const count=Math.max(1,Math.round((rim-.286)/.096))
        for(let j=0;j<count;j++) {
          const w=(rim-.291)/count
          const center=s*(.271+(j+.5)*w)
          panel(face,[-1,1],[[0,shade],[.032,earth],[.042,limestone]],
            (u,[v])=>[center+u*w*.375,.089+.079*i+v,rim-.004-.24*v],(_,row)=>row[1])
        }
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
    trim(school,cobalt,0,h+.004,.042,span+.014,.017,.32)
    // Crown the gateway with a band of eight-pointed tile stars.
    trim(school,ink,0,h-.008,.212,span+.04,.044,.012)
    for(let j=-5;j<=5;j++) rosette(school,j*span/11,h-.008,.22,.019,8)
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
        const x=t*(span/2+.018+(i+.5)*dx)
        iwan(school,x,y,.106,dx-.005,.17,false)
        trim(school,cobalt,x,y,.11,dx,.012,.025)
        rosette(school,x,y+.14,.12,.014,6)
      }
      minaret(school,t*w/2,s ? s<0 ? .841 : .799 : .537,s ? .056 : .045)
      block(school,tile,t*span/2,.103,.154,.024,h-.115,.093)
      rosette(school,t*span*.265,.103+(h-.112)*.731,.211,span*.105,8)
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
  bird.scale.setScalar(.78)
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

  function stupa(x,y,z,w,h) {
    const rows=[[0,1,shade],[.09,1,ash],[.14,.9,warm],[.21,.84,shade],
      [.29,.8,ash],[.53,.69,ash],[.67,.56,'#b5a19a'],[.75,.31,ash],
      [.76,.31,shade],[.8,.34,warm],[.84,.17,stone],[.98,.119,stone],[1,0,warm]]
    sewn(root,rows,12,([v,r],a)=>[x+w*r*sin(a),y+h*v,z+w*r*cos(a)],
      ([,,c],a)=>blend(c,shade,.09*(1+cos(4*a))))
    // Diamond openings in the sloping skirts of the small lattice bells.
    for(let j=0;j<6;j++) {
      const a=j*tau/6
      panel(root,[0,1],[0,1],(u,k)=>{
        const t=a+(u-k)*.36,v=.436+(u+k-1)*.164
        const r=w*(.82-(v-.29)*.46)
        return [x+r*sin(t),y+h*v,z+r*cos(t)]
      },()=>'#383442')
    }
  }
  // Three concentric round terraces rising above the square galleries.
  const steps=[[.67,.46,16,.084,.136],[.497,.518,12,.079,.148],[.346,.576,8,.07,.154]]
  const terrace=[]
  for(const [r,y] of steps) {
    terrace.push([y-.068,r-.01,shade],[y-.019,r,ash],[y-.009,r,warm],[y,r-.01,stone],
      [y,r-.157,shade])
  }
  sewn(root,terrace,36,([y,r],a)=>[r*sin(a),y,r*cos(a)],row=>row[2])
  // One unpierced bell rises clear of the smaller, darker lattice stupas.
  const crown=[[.56,.189,shade],[.598,.189,ash],[.616,.182,warm],
    [.629,.159,shade],[.65,.17,stone],[.665,.168,'#f2ce98'],[.674,.152,stone],
    [.704,.148,warm],[.762,.135,'#dbb585'],[.8,.11,'#e5bf91'],[.824,.075,warm],
    [.83,.05,shade],[.837,.052,stone],[.84,0,stone]]
  sewn(root,crown,32,([y,r],a)=>[r*sin(a),y,r*cos(a)],
    ([,,c],a)=>blend(c,shade,.04*(1+cos(8*a))))
  block(root,stone,0,.83,0,.115,.039,.115)
  block(root,'#f3ce91',0,.865,0,.133,.02,.133)
  sewn(root,[[.884,.046,shade],[.914,.041,stone],[.973,.023,warm],[1,0,cream]],16,
    ([y,r],a)=>[r*sin(a),y,r*cos(a)],row=>row[2])
  const perches=[1,4,6]
  for(const [r,y,n,w,h] of steps) {
    for(let j=0;j<n;j++) {
      const a=(j+.5)*tau/n,x=(r-.091)*sin(a),z=(r-.091)*cos(a)
      stupa(x,y,z,w,h)
      if(n===8 && perches.includes(j)) myna(root,perches.indexOf(j),x,y+h,z)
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
    for(const s of sides) {
      for(let i=0;i<4;i++) {
        const x=s*(.237+.108*i)
        trim(face,shade,x,.298,.77,.078,.087,.02)
        trim(face,stone,x,.343,.775,.094,.014,.036)
        rosette(face,x,.301,.784,.029,6)
      }
    }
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
    },([y,,,c],a)=>{
      const shadow=.41*groove(a,y)+.11*cos(3*a+phase)+.057*sin(a*7+y*4)-.22*y**5
      const seam=.5+.5*cos(13*a+.4*sin(y*8)+phase)
      return blend(blend(c,slate,shadow),glow,.34*y*seam**4)
    })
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
  const wisp=joint(root,'Wisp',-.13,.75,.122)
  for(const [x,y,z,w,h] of [[-.29,-.041,-.039,.172,.036],[-.149,-.013,0,.173,.068],
    [-.024,.006,.024,.132,.095],[.084,-.016,0,.161,.067],[.244,-.023,-.02,.191,.04],
    [.331,-.056,-.038,.151,.019],[-.028,-.05,.047,.259,.035]]) {
    oval(wisp,'#fff9ec',x,y,z,w,h*.69,h*1.24,14)
  }
  return root
}

function trim(parent,color,x,y,z,w,h,d) {
  return part(parent,new T.BoxGeometry(w,h,d),color,x,y,z)
}

function gastown() {
  const root=joint(null,'Gastown'), dials=joint(root,'Dials')
  const iron='#244044',patina='#36736b',brass='#d78d38',shine='#ffdc79',glass='#397588'
  const courses=[
    [0,.157,iron],[.092,.157,patina],[.106,.143,brass],[.117,.13,iron],
    [.198,.122,iron],[.217,.135,brass],[.226,.135,shine],[.236,.117,iron],
    [.557,.117,iron],[.574,.138,brass],[.584,.138,shine],[.597,.127,iron],
    [.81,.127,patina],[.822,.152,brass],[.834,.152,shine],[.84,.15,iron],
    [.852,.157,patina],[.864,.133,patina],[.882,.09,iron],[.91,.046,patina],[.91,0,brass],
  ]
  masonry(root,0,0,.314,.314,courses.map(([y,r,c])=>[y,.157-r,c]),.018)
  fourFaces(root,face=>{
    // Brass drive wheels and the chain of lifting weights behind the glass.
    trim(face,glass,0,.396,.118,.167,.304,.008)
    for(const s of sides) {
      trim(face,brass,.094*s,.402,.118,.014,.323,.015)
      trim(face,shine,.061*s,.399,.125,.006,.292,.005)
      trim(face,patina,.107*s,.704,.13,.018,.22,.016)
      for(const y of [.611,.797]) oval(face,shine,.106*s,y,.14,.012,.012,.009,6)
    }
    for(const [x,y,r] of [[-.023,.489,.044],[.029,.433,.026],[0,.317,.04]]) {
      part(face,new T.TorusGeometry(r,.008,4,12),brass,x,y,.127)
      for(let i=0;i<3;i++) trim(face,shine,x,y,.128,.007,r*2,.006).rotation.z=i*PI/3
      for(let i=0;i<12;i++) {
        const angle=i*PI/6
        trim(face,brass,x+r*sin(angle),y+r*cos(angle),.128,.008,.023,.008).rotation.z=-angle
      }
      oval(face,iron,x,y,.132,.011,.011,.006,8)
    }
    trim(face,brass,0,.391,.126,.008,.129,.006)
    trim(face,brass,0,.162,.127,.132,.048,.009)
    trim(face,iron,0,.163,.133,.114,.035,.006)
    for(const x of [-.061,.061]) {
      for(let i=0;i<5;i++) oval(face,shine,x,.355+.036*i,.126,.012,.012,.012,6)
    }
    for(const i of [-1,0,1]) trim(face,shine,0,.163+i*.008,.138,i?.066:.09,.003,.003)
    part(face,new T.TorusGeometry(.099,.013,6,32),brass,0,.704,.136)
    for(let i=0;i<12;i++) {
      const a=i*PI/6
      trim(face,iron,.076*sin(a),.704+.076*cos(a),.146,.008,i%3 ? .014 : .023,.005).rotation.z=-a
    }
    for(const [a,len] of [[-1.04,.052],[.91,.069]]) {
      trim(face,iron,len*sin(a)/2,.704+len*cos(a)/2,.15,.012,len,.007).rotation.z=-a
    }
    oval(face,brass,0,.704,.155,.012,.012,.009,8)
  })
  fourFaces(dials,face=>part(face,new T.CircleGeometry(.096,32),cream,0,.704,.142))
  const pipes=[[0,0,1],[-.105,.105,.95],[.105,-.105,.933],[.105,.105,.968],[-.105,-.105,.943]]
  for(const [x,z,y] of pipes) {
    const r=x ? .019 : .032
    sewn(root,[[.852,.89,brass],[y-.043,.9,shine],[y-.041,.85,iron],[y-.033,.91,iron],
      [y-.032,.96,brass],[y-.01,1,brass],[y-.009,1.19,shine],[y,1.19,shine],[y,.68,iron],[y-.013,0,iron]],
      12,([h,k],a)=>[x+r*k*sin(a),h,z+r*k*cos(a)],([,,c])=>c)
  }
  root.userData.whistles=pipes.slice(1)
  return root
}

function peles() {
  const root=joint(null,'Peles'), panes=joint(root,'Windows')
  const ivory='#fff3d5', plaster='#efca99',wood='#82412b',walnut='#49262b'
  const slate='#343a53',tile='#636b83',brick='#b44e36',stone='#b99574',glass='#30506c'
  function beam(x,y,z,dx,dy,w=.017) {
    trim(root,wood,x+dx/2,y+dy/2,z,w,Math.hypot(dx,dy),.018).rotation.z=-Math.atan2(dx,dy)
  }
  function window(x,y,z,w,h,side=0) {
    const pane=trim(panes,glass,x,y,z,w,h,.009)
    pane.rotation.y=side
    const sill=trim(root,walnut,x,y-h/2,z,w+.014,.013,.017)
    sill.rotation.y=side
  }
  function roof(x,z,w,d,y,h,peak,parent=root) {
    const rows=[[0,1,walnut],[.055,1,slate],[.14,.87,tile],[.82,.18,slate],[.94,.11,tile],[1,0,slate]]
    sewn(parent,rows,16,([v,r],a)=>[x+(w*r+peak*(1-r))*.5*soft(sin(a),.105),y+h*v,
      z+d*r*.5*soft(cos(a),.105)],([,,c],a)=>blend(c,slate,.28*(1-cos(4*a))))
  }
  function turret(x,z,rows,n=16) {
    sewn(root,rows,n,([y,r],a)=>[x+r*sin(a),y,z+r*cos(a)],
      ([,,c],a)=>blend(c,walnut,.065*(1+cos(8*a))))
  }
  // Projecting oriels have a carved apron and a little cross-gabled roof.
  function bay(x,z,y,w,h) {
    trim(root,walnut,x,y+h*.52,z-.05,w,h,.114)
    for(let i=-1;i<=1;i++) window(x+i*w*.306,y+h*.54,z+.01,w*.219,h*.58)
    for(const s of sides) {
      trim(root,wood,x+s*.44*w,y+h*.44,z+.016,.015,h*1.12,.021)
      beam(x+s*w*.5,y+h,z+.016,-s*w*.5,w*.54,.02)
      beam(x+s*w*.41,y-.006,z-.01,-s*w*.21,-.039,.021)
    }
    panel(root,[-1,1],[0,1],(u,v)=>[x+w*.5*u*(1-v),y+h+v*w*.54,z+.006],()=>ivory)
    beam(x,y+h,z+.016,0,w*.48,.016)
    trim(root,brick,x,y+.006,z,w+.015,.02,.036)
    trim(root,wood,x,y+h,z,w+.023,.017,.045)
    for(const s of sides) {
      const panel=trim(root,tile,x+s*w*.277,y+h+w*.251,z-.074,w*.83,.019,.196)
      panel.rotation.z=-s*.83
    }
  }
  // Long stepped garden frontage; the west wing sits lower than the ballroom.
  block(root,stone,0,0,0,1.434,.111,.613,.051)
  block(root,ivory,0,.104,0,1.416,.029,.61)
  block(root,ivory,.083,.121,-.038,1.032,.254,.407)
  roof(.083,-.038,1.107,.485,.374,.184,.838)
  block(root,plaster,-.53,.116,-.047,.313,.159,.319)
  roof(-.524,-.047,.371,.38,.27,.141,.159)
  bay(-.547,.145,.181,.152,.109)
  for(const s of sides) trim(root,wood,-.535,.193,s*.166-.047,.31,.014,.022)
  for(const q of [-1,0,1]) window(-.69,.223,q*.087-.048,.039,.055,PI/2)
  for(const s of sides) {
    const z=-.038+s*.208
    for(const y of [.247,.365]) trim(root,walnut,.083,y,z,1.052,.024,.024)
    for(let i=-4;i<=4;i++) {
      const x=.083+i*.113
      window(x,.197,z+s*.005,.055,.069)
      window(x,.311,z+s*.005,.056,.071)
      beam(x+.054,.254,z,0,.118)
      beam(x-.052,.259,z,.03,.1,.012)
      beam(x+.052,.259,z,-.03,.1,.012)
    }
    for(const z of [-.159,-.035,.089]) {
      window(.083+.52*s,.208,z,.05,.075,PI/2)
      window(.083+.52*s,.313,z,.052,.06,PI/2)
    }
  }
  for(const x of [-.549,-.479,-.058,.373]) {
    const y=x<-.4 ? .394 : .525
    trim(root,brick,x,y,-.129,.041,.119,.053)
    trim(root,plaster,x,y+.059,-.129,.054,.019,.067)
  }
  for(const x of [-.367,.045,.267,.492]) {
    trim(root,wood,x,.434,-.213,.103,.089,.101)
    window(x,.437,-.267,.058,.06)
    roof(x,-.213,.151,.144,.477,.079,0)
  }
  bay(.048,.255,.259,.186,.192)
  bay(.443,.23,.254,.153,.155)
  for(const x of [-.375,-.109,.17]) bay(x,.184,.366,.109,.069)
  // The pale cylindrical stair tower sits just behind the square clock tower.
  turret(-.084,-.12,[[.31,.072,plaster],[.595,.071,ivory],[.605,.081,plaster],
    [.624,.081,walnut],[.652,.055,'#66918a'],[.668,.046,cream],[.719,.046,ivory],
    [.732,.053,slate],[.764,.044,'#72a99a'],[.788,.012,slate],[.813,0,gold]])
  // The eastern oriel: timber trusses under a curved, open lantern and needle.
  const east=.251
  turret(east,.176,[[.11,.094,stone],[.189,.09,ivory],[.301,.09,ivory],[.32,.1,plaster],
    [.335,.1,wood],[.345,.093,ivory],[.471,.093,ivory],[.483,.107,walnut],[.517,.107,wood],
    [.529,.105,walnut],[.608,.108,wood],[.62,.12,walnut],[.64,.12,tile],
    [.691,.086,slate],[.734,.048,tile],[.765,.041,tile],[.773,.051,walnut],
    [.805,.046,wood],[.816,.053,slate],[.842,.032,tile],[.947,.007,slate],[.957,0,gold]],8)
  for(let i=0;i<8;i++) {
    const a=(i+.5)*PI/4
    for(const [y,r,w,h] of [[.565,.101,.047,.064],[.793,.046,.019,.033]]) {
      window(east+r*sin(a),y,.176+r*cos(a),w,h,a)
    }
    trim(root,wood,east+.093*sin(a),.408,.176+.093*cos(a),.013,.128,.013)
  }
  for(const s of sides) beam(east+s*.047,.349,.261,-s*.047,.122,.014)
  rosette(root,east,.253,.27,.041,8)
  // Stone balustrades and a dark, recessed doorway at the garden steps.
  for(const [start,end] of [[-.68,-.337],[-.115,.61]]) {
    trim(root,plaster,(start+end)/2,.192,.293,end-start,.017,.027)
    for(let i=0;i<=(end-start)/.044;i++) {
      trim(root,ivory,start+i*.044,.154,.293,.016,.065,.02)
    }
  }
  trim(root,walnut,-.224,.202,.239,.091,.13,.012)
  oval(root,wood,-.224,.259,.238,.046,.04,.012,10)
  for(let i=0;i<3;i++) trim(root,plaster,-.224,.077+i*.022,.358-i*.034,.195,.031,.068)
  turret(.59,-.139,[[.12,.079,stone],[.399,.078,ivory],[.41,.093,plaster],
    [.433,.091,wood],[.447,.106,slate],[.465,.095,tile],[.723,.01,slate],[.74,0,gold]])

  const x=-.224
  block(root,ivory,x,.125,.124,.22,.515,.215)
  for(const [y,w,c] of [[.318,.236,plaster],[.491,.247,plaster],[.51,.26,walnut],[.641,.266,wood],[.661,.287,walnut]]) {
    trim(root,c,x,y,.124,w,.018,w)
  }
  for(const s of sides) {
    for(const t of sides) {
      trim(root,wood,x+.113*s,.58,.124+.114*t,.019,.136,.022)
      trim(root,plaster,x+.098*s,.393,.124+.101*t,.021,.209,.023)
      window(x+s*.089,.579,.124+.116*t,.04,.095)
      window(x+s*.116,.579,.124+.089*t,.04,.095,PI/2)
    }
    window(x+s*.039,.371,.235,.047,.082)
    for(let i=0;i<5;i++) trim(root,plaster,x+s*.098,.315+i*.034,.23,.032,.016,.022)
  }
  rosette(root,x,.455,.238,.04,9)
  for(let i=0;i<4;i++) {
    const a=i*PI/2
    const dial=part(root,new T.CircleGeometry(.048,24),slate,x+.122*sin(a),.576,.124+.122*cos(a))
    dial.rotation.y=a
    part(root,new T.TorusGeometry(.049,.007,5,24),gold,...dial.position.toArray()).rotation.y=a
    for(const [angle,length] of [[-.92,.029],[.71,.04]]) {
      const hand=trim(root,cream,0,0,0,.008,length,.007)
      hand.rotation.set(0,a,angle,'YXZ')
      hand.position.copy(dial.position)
      hand.translateZ(.005)
      hand.translateY(length/2)
    }
  }
  // A little music-box gallery slides out from under the tower's helm.
  const ballroom=joint(root,'Ballroom',x,.669,.124)
  const glasswork=joint(ballroom,'BallroomPanes')
  for(const y of [.012,.276]) trim(ballroom,walnut,0,y,0,.35,.024,.35)
  for(const s of sides) {
    for(const t of sides) {
      trim(ballroom,wood,.157*s,.14,.157*t,.025,.265,.025)
      trim(glasswork,glass,.077*s,.143,.153*t,.144,.24,.009)
      trim(glasswork,glass,.153*s,.143,.077*t,.009,.24,.144)
    }
    trim(ballroom,wood,0,.143,.157*s,.012,.244,.017)
    trim(ballroom,wood,.157*s,.143,0,.017,.244,.012)
  }
  const helm=joint(root,'Helm')
  roof(x,.124,.303,.303,.669,.203,0,helm)
  for(const s of sides) for(const t of sides) {
    const u=x+s*.091,v=.124+t*.091
    trim(helm,plaster,u,.702,v,.047,.09,.047)
    roof(u,v,.066,.066,.747,.052,0,helm)
  }
  trim(helm,walnut,x,.851,.124,.049,.058,.049)
  roof(x,.124,.079,.079,.874,.086,0,helm)
  const mast=joint(helm,'Mast',x,.916,.124)
  trim(mast,wood,0,.04,0,.012,.08,.012)
  oval(mast,gold,0,.07,0,.014,.014,.014,8)
  const flag=joint(helm,'Tricolour',x,.972,.124)
  for(const [i,c] of ['#134ac2','#ffcf1b','#ea2939'].entries()) {
    part(flag,new T.PlaneGeometry(.16,.32,5,2),c,.08+.16*i,-.16,0)
  }

  return root
}

if (import.meta.main) {
  for(const [id,build] of Object.entries({castillo,registan,borobudur,torres,gastown,peles})) {
    if (!process.argv[2] || process.argv[2]===id) await exportModel(id,build)
  }
}
