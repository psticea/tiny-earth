import { blend, cord, exportModel, joint, oval, sewn, sprig } from './models.mjs'

const { sin, cos, PI } = Math
const rows = Array.from({length:10}, (_,i) => i * PI / 9)
const radial = (a,r,y) => [r*sin(a),y,r*cos(a)]

// Carry a cool shadow around the underside of each scalloped mass of leaves.
function leaves(root, [x,y,z], w,h,d, shade,light, phase) {
  const ripple = (t,a) => sin(4*a+phase)*sin(2*t+phase) + .54*cos(6*a+3*t+phase)
  return sewn(root,rows,16,(t,a) => {
    const lobe = ripple(t,a)
    const span = sin(t)*(1+.077*lobe)
    return [x+w*span*sin(a),y+h*(.119*span*lobe-cos(t)),z+d*span*cos(a)]
  },(t,a) => blend(shade,light,.46-.43*cos(t)+.078*ripple(t,a)))
}

function stem(root,profile,color) {
  sewn(root,profile,16,([y,r,x=0],a) => {
    const radius = r*(1+.046*sin(6*a+3*y))
    return [x+radius*sin(a),y,radius*cos(a)]
  },([y],a) => color(y,a))
}

function birch() {
  const root = joint(null,'SilverBirch')
  const profile = Array.from({length:33},(_,i) => {
    const y = i/48
    return [y,.037-.029*y+.019*Math.exp(-25*y),.016*sin(9*y)]
  })
  stem(root,profile,(y,a) => {
    const scar = sin(y*68+.25*sin(3*a))+.47*cos(a*2-y*23)
    return blend('#4e4241','#fff7df',scar>1.03 ? .04 : .82+.15*cos(3*a))
  })
  for (let i=0;i<6;i++) {
    const a = i*2.4, y = .48+.058*i
    const end = radial(a,.158-.012*i,y+.073)
    const start = y-.21
    cord(root,'#dcd3b8',.013,[[.016*sin(9*start),start,0],radial(a,.076,y-.112),end],5)
    leaves(root,end,.109,.136,.104,'#487240',i%2 ? '#b8d765' : '#d1d654',a)
    for(const s of [-1,1]) {
      const angle=a+s*.42
      const twig=radial(angle,.222-.012*i,y-.044)
      cord(root,'#715640',.007,[end,radial(angle,.204-.012*i,y+.039),twig],5)
      sprig(root,twig,angle,.095,.039,.166,'#82a93d','#c9de5e')
    }
  }
  leaves(root,[0,.834,0],.129,.174,.132,'#679241','#d5e476',.2)
  return root
}

function acacia() {
  const root = joint(null,'UmbrellaThorn')
  stem(root,[[0,.082],[.08,.055],[.24,.047,-.022],[.39,.042,.017],[.59,.03,-.02],[.82,.017]],
    (y,a) => blend('#64392f','#be8052',.35+.2*cos(3*a-y*5)))
  for (let i=0;i<7;i++) {
    const a = i*2*PI/7, y = .743+.041*sin(3*a+.7)
    const fork = radial(a,.29,y-.18), tip = radial(a,.428,y)
    cord(root,'#855036',.029,[[.012,.37,0],radial(a,.11,.454),fork,tip],7)
    cord(root,'#905b3e',.016,[fork,radial(a+.24,.3,y-.059),radial(a+.26,.34,y)],5)
    const sun=i%2 ? '#b9c555' : '#b1ba48'
    leaves(root,tip,.244,.081,.227,'#485c32',sun,a)
    leaves(root,radial(a+.32,.476,y+.038),.192,.075,.192,'#587239',sun,a+.8)
    sprig(root,radial(a,.588,y+.024),a,.123,.04,.072,'#7e9135','#d6d85c')
  }
  for (let i=0;i<3;i++) {
    const a = i*2.1
    const top = radial(a,.164,.847+.021*cos(a))
    cord(root,'#835037',.019,[[-.018,.55,0],radial(a,.126,.68),top],5)
    leaves(root,top,.304,.092,.294,'#506433','#c1cc58',a)
    sprig(root,radial(a,.264,top[1]+.065),a,.122,.045,.065,'#8aa337','#e1df64')
  }
  return root
}

function baobab() {
  const root = joint(null,'Baobab')
  stem(root,[[0,.226],[.05,.178],[.23,.153,.014],[.41,.14,.021],[.55,.109,.008],
    [.61,.091],[.65,.079],[.681,.038],[.69,0]],
  (y,a) => blend('#975642','#edb778',.27+.135*sin(5*a+6*y)+.1*cos(a*8)+.32*y))
  for (let i=0;i<6;i++) {
    const a = i*2.4, inner = i>3
    const fork = radial(a,inner ? .085 : .201,inner ? .757 : .635)
    const tip = radial(a,inner ? .136 : .288,inner ? .892 : .761+.048*cos(4*a))
    cord(root,'#ab6b46',inner ? .041 : .046,
      [[.013,.47,0],radial(a,inner ? .055 : .148,.56),fork,tip],8)
    const bud = radial(a+.435,inner ? .101 : .262,tip[1]+.07)
    cord(root,'#a36844',.024,[fork,radial(a+.324,.194,tip[1]-.024),bud],5)
    leaves(root,tip,.139,.104,.132,'#455829','#88ad3c',a)
    leaves(root,bud,.111,.087,.123,'#59682e','#b3bc41',a+1)
    sprig(root,bud,a,.147,.043,.053,'#95ac35','#d2dc5c')
  }
  return root
}

function eucalyptus() {
  const root = joint(null,'BlueGum')
  stem(root,[[0,.082],[.06,.053,-.014],[.19,.042,-.033],[.33,.035,.019],
    [.44,.031,.029],[.58,.026,-.026],[.69,.018,-.014],[.83,.012,.042]],
  (y,a) => blend('#ac7957','#ffe8c0',.62+.32*sin(3*a+y*7)+.17*cos(7*a-y*4)))
  for (let i=0;i<5;i++) {
    const a = 1.25+i*2.4, y = .487+i*.086
    const branch = radial(a,.243-.023*i,y)
    const base = i>2 ? [-.02,.57,0] : [.02,.33,0]
    cord(root,'#dcc09a',.021,[base,radial(a,.162,y-.12),branch],8)
    leaves(root,branch,.139,.127,.142,'#214d48',i%2 ? '#8db875' : '#68af91',a)
    for (const side of [-1,1]) {
      const end = radial(a+.38*side,.315-.024*i,y-.068)
      sprig(root,end,a+.49*side,.136,.033,.256,'#215853','#87c497')
    }
  }
  leaves(root,[.023,.882,0],.178,.132,.153,'#366957','#a0c78c',2)
  return root
}

function cherry() {
  const root = joint(null,'FloweringBroadleaf')
  stem(root,[[0,.094],[.084,.056],[.219,.053,-.037],[.31,.046],[.44,.036,.077],[.68,.02,.044]],
    (y,a) => blend('#593737','#a75d46',.4+.14*sin(3*a+7*y)))
  for (let i=0;i<10;i++) {
    const a = i*2.4, high = i>5
    const y = high ? .765+.039*cos(a) : .56+.09*cos(3*a+.4)
    const r = high ? .114 : .264
    const tip = radial(a,r,y)
    const start = high ? [.069,.443,0] : [-.025,.247,0]
    cord(root,'#77433a',.026,[start,radial(a-.18,r*.73,y-.157),tip],6)
    leaves(root,tip,.22,high ? .194 : .161,.204,'#b54867',high ? '#ffddd9' : '#ffadb7',a)
    for (const offset of [-.22,.21,.62]) {
      const b = a+offset
      const flower = sewn(root,[[-.034,0],[0,.048],[.018,.05],[.01,.019],[.01,.011],[.014,0]],25,
        ([v,r],c) => {
          const span = r*(1+.24*cos(5*c))
          return [span*sin(c),v+.16*r*cos(5*c),span*cos(c)]
        },([v,r]) => v>0 && r<.012 ? '#ffad3e' : v<.001 ? '#ed7994' : offset>0 ? '#ffe0e5' : '#fff4ea')
      const angle=offset>.5 ? .34 : 1.05+.34*sin(2*a+offset)
      flower.position.set(tip[0]+.21*sin(b)*sin(angle),y+(high?.19:.158)*cos(angle),tip[2]+.2*cos(b)*sin(angle))
      flower.rotation.set(angle,b,0,'YXZ')
    }
  }
  return root
}

// Each named group becomes one reusable, vertex-painted patch. Local zero is
// the soil line; the undersides of rocks, bulbs and stems extend into it.
function understory() {
  const root = joint(null,'Understory')
  const grass = joint(root,'Tuft',0,4.35)
  for (let i=0;i<5;i++) {
    const a = i*2.4, h = 1-.1*i
    const blade = sewn(grass,[[0,.08],[.18,.16],[.55,.125],[.88,.075],[1,0]],6,
      ([t,r],b) => [r*sin(b),h*t-.08,.074*r*cos(b)+.084*(i+.4)+(.16+.088*i)*t*t],
      ([t]) => blend('#9a913d','#fff8a0',t))
    blade.rotation.y = a
  }

  const stones = joint(root,'Pebbles',0,1.29)
  oval(stones,'#928380',-.21,.02,0,.61,.31,.41,10)
  oval(stones,'#cdb592',.41,.03,.27,.32,.22,.31,9)
  oval(stones,'#bb9d86',.59,0,-.26,.21,.138,.16,8)
  const moss = joint(root,'Moss',0,2.02)
  oval(moss,'#508849',-.19,0,0,.66,.232,.458,10)
  oval(moss,'#799f44',.34,.036,.15,.42,.149,.393,9)
  oval(moss,'#97b647',.08,.026,-.29,.354,.138,.32,8)
  for (const side of [-1,1]) {
    const leaf = oval(moss,side<0 ? '#e8b546' : '#d28439',side*.31,.22,side*.1,.128,.046,.267,8)
    leaf.rotation.set(.19,side*.94,-side*.24)
  }

  const fungi = joint(root,'Mushrooms',0,2.97)
  for (const [x,z,s] of [[-.22,0,1],[.29,.14,.66]]) {
    oval(fungi,'#fce4b9',x,.273*s,z,.128*s,.411*s,.128*s,8)
    sewn(fungi,[[.51,0],[.51,.28],[.566,.4],[.704,.36],[.88,.235],[.931,0]],10,
      ([y,r],a) => [x+s*r*sin(a),s*y,z+s*r*cos(a)],
      ([y]) => y<.54 ? '#f7cf95' : blend('#ad422c','#ff9944',(y-.55)*2.5))
  }
  const ridge = joint(root,'Outcrop',0,0)
  for (const [x,z,s] of [[-.31,0,.72],[.28,0,1],[.04,.45,.47]]) {
    sewn(ridge,[[-.59,.57],[.06,.65],[.22,.611],[.47,.51],[.54,.49],[.7,.32],[.77,.16],[.79,0]],12,
      ([y,r],a) => [x+s*(r*sin(a)+y*.22),s*(y+.19*r*cos(3*a+x)),z+s*r*cos(a)*.82],
      ([y],a) => {
        const stone = blend('#726b83','#cfc1cb',.46+.52*y+.08*cos(4*a))
        return blend(stone,'#fff9ed',(y+.12*sin(3*a+z)-.51)*6)
      })
  }
  return root
}

function fern() {
  const root=joint(null,'SilverFern')
  stem(root,[[0,.11],[.07,.078],[.39,.062,.012],[.49,.095],[.56,.074],[.61,0]],
    (y,a)=>blend('#533832','#bf8858',.33+.13*sin(7*a+43*y)+.18*cos(74*y)))
  for (let i=0;i<11;i++) {
    const angle=i*2.4, length=.68-i*.023, rise=.83+i*.089
    const height=t=>.55+length*t*(rise-1.06*t)
    const arc=t=>radial(angle,length*t,height(t))
    cord(root,'#adc862',.014,[arc(0),arc(.33),arc(.68),arc(.96)],9)
    for (let j=1;j<=8;j++) {
      const t=j/9, r=(.169-.005*i)*sin(t*PI)**.6
      for (const side of [-1,1]) {
        // Sweep paired pinnae along the bending rib, with a silver underside.
        const blade=sewn(root,[[0,0],[.24,.9],[.53,1],[.84,.62],[1,0]],6,([u,w],a)=>{
          const along=t+.15*u
          return [side*r*u,height(along)-.048*u*u+w*(.015*cos(a)-.022*sin(a)**2),
            length*along+side*.053*w*sin(a)]
        },([u],a)=>cos(a)<-.01 ? blend('#75a7a0','#d0ead7',u)
          : blend('#075247',i<6?'#65be76':'#a1d867',.17+.56*u+.21*cos(a)))
        blade.rotation.y=angle
      }
    }
  }
  const curl=Array.from({length:19},(_,i)=>{
    const a=i*.36,r=.119-.0046*i
    return [.04+r*sin(a),.936-r*cos(a),.025]
  })
  cord(root,'#c1d75b',.028,[[0,.55,0],[.006,.762,.022],...curl],30)
  return root
}

for (const [name,create] of Object.entries({birch,acacia,baobab,eucalyptus,cherry,understory,fern})) {
  await exportModel(name,create)
}
