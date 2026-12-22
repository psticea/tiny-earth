import { blend, cord, exportModel, joint, oval, sewn, soft, sprig } from './models.mjs'
import { block, masonry } from './discoveries.mjs'

const {sin,cos,PI,abs}=Math
const range=n=>Array.from({length:n},(_,i)=>i)
const sides=[-1,1], umber='#53322e', ivory='#fff0c2'

// Bake the stone and wood but leave the visitors articulated.
function bird(parent,name,x,y,z,size,eagle=false) {
  const body=joint(parent,name,x,y,z)
  body.scale.setScalar(size)
  const dark=eagle?'#4d2d28':'#353046'
  oval(body,dark,0,.034,0,.041,.037,.082,10)
  oval(body,eagle?'#df9d48':ivory,0,.049,.064,.028,.026,.031,9)
  oval(body,umber,0,.045,.093,.014,.009,.026,7)
  oval(body,dark,0,.048,-.08,.037,.011,.054,8).rotation.x=.2
  for(const s of sides) {
    const wing=joint(body,`${name}Wing${s}`,s*.024,.048,0)
    const span=eagle?.29:.135
    sewn(wing,[[0,.041],[.31,.062],[.55,.057],[.85,.038],[1,0]],9,
      ([u,w],a)=>[s*u*span,.04*sin(PI*u)-s*w*.25*sin(a),w*cos(a)-.061*u*u],
      ([u])=>blend(dark,eagle?'#ab622a':'#6b7488',.67*sin(u*PI)))
    wing.rotation.z=eagle?s*.16:-s*.25
    if(!eagle) wing.rotation.y=s*1.2
    if(eagle) for(let i=0;i<5;i++) {
      oval(wing,i%2?'#542f29':'#6d4233',s*.241,.018,-.012-i*.023,.098-.009*i,.011,.016,8)
        .rotation.y=s*(.26*i-.22)
    }
  }
  return body
}

function djenne() {
  const root=joint(null,'Djenne'), doors=joint(root,'Doorways')
  const adobe='#db975d', sun='#f2ba78', earth='#995034', shade='#b16741'
  const wood='#64352a'
  function clay(x,z,w,d,h,cap=false) {
    // Tapered banks of hand-smoothed earth, with alternating sun and shade.
    const rows=range(12).map(i=>[i*h/12,Math.min(w,d)*i*.016,i%3?adobe:'#d59059'])
    const r=Math.min(w,d)*.18
    rows.push([h-.014,r,sun],[h,r+.012,sun],[h+.003,w/2,adobe])
    const wall=masonry(root,x,z,w,d,rows,Math.min(.046,w*.29),w>.4?12:3)
    const p=wall.geometry.attributes.position
    for(let i=0;i<p.count;i++) {
      const a=p.getX(i),b=p.getY(i),c=p.getZ(i)
      p.setXYZ(i,a+.0035*sin(27*b+21*c),b*(1+.006*sin(34*a+18*c)),c+.004*sin(23*a-27*b))
    }
    wall.geometry.computeVertexNormals()
    if(cap) {
      sewn(root,[[h-.024,.047],[h+.014,.04],[h+.066,.022],[h+.094,.014],[h+.101,0]],12,
        ([y,r],a)=>[x+r*sin(a),y,z+r*cos(a)],([y])=>blend(adobe,sun,8*(y-h)))
      oval(root,ivory,x,h+.107,z,.014,.023,.014,9)
    }
  }
  function pole(x,y,z,length=.129) {
    sewn(root,[[0,.013],[length-.006,.014],[length,.013],[length,0]],7,
      ([t,r],a)=>[x+r*sin(a),y-r*cos(a)+.06*t,z+t],
      ([t],a)=>t===length?'#cc9157':blend(wood,'#955431',.33-.33*cos(a)))
  }
  clay(0,-.025,1.52,.652,.437)
  for(const s of sides) {
    clay(0,s*.281,1.58,.12,.503)
    for(let i=-7;i<=7;i++) {
      const x=i*.1
      sewn(root,[[.48,.037],[.519,.032],[.565,.014],[.574,0]],9,
        ([y,r],a)=>[x+r*sin(a),y,s*.281+r*cos(a)],adobe)
    }
    for(let i=-3;i<=3;i++) {
      const z=i*.104
      clay(.748*s,z,.124,.099,i%3===0?.56:.49)
      if (i<3) {
        block(doors,umber,.749*s,.164,z+.052,.026,.199,.055)
        for(const y of [.283,.389,.462]) {
          oval(root,wood,.81*s,y,z,.069,.012,.012,8).rotation.z=s*.07
        }
      }
    }
  }
  for(let i=-6;i<=6;i++) {
    const x=i*.122
    if (i%4===0) {
      const h=i?.791:.87, w=i?.223:.245
      clay(x,.329,w,.288,h,true)
      for(let k=0;k<5;k++) {
        const y=.309+k*.102
        for(const j of [-1,0,1]) pole(x+.055*j,y,.415-k*.008,.138)
        for(const s of sides) oval(root,wood,x+s*(w*.5-.005),y,.35,.089,.01,.01,8)
      }
      for(const s of sides) {
        block(root,shade,x+s*.051,h-.079,.444,.027,.058,.012)
        oval(root,wood,x+s*.052,h-.049,.449,.014,.02,.009,8)
      }
    } else {
      clay(x,.351,.069,.148,.55+(i%2?.009:.072))
      for(const y of [.313,.411,.497]) pole(x,y,.391,.103)
    }
    const rear=i*.117
    clay(rear,-.326,.084,.109,i%2?.54:.456)
    for(const y of [.326,.432]) oval(root,wood,rear,y,-.394,.009,.01,.075,7)
    if(i===6) continue
    const center=x+.061
    block(doors,umber,center,.098,.351,.08,.22,.032)
    oval(doors,'#75402d',center,.314,.351,.04,.042,.018,10)
    block(doors,'#57302a',rear+.058,.109,-.343,.07,.167,.023)
  }
  for(const s of sides) {
    for(let i=0;i<6;i++) block(root,i%2?adobe:'#ce8250',s*.246,.019*i,.54-.027*i,.197,.104,.058)
    for(const k of sides) {
      const x=s*.246+.112*k
      block(root,shade,x,0,.451,.035,.21,.215)
      oval(root,adobe,x,.202,.451,.023,.037,.116,9).rotation.x=.54
    }
  }
  for(const [i,x] of [-.488,0,.488].entries()) bird(root,`Swallow${i}`,x,.72,.477,.69)
  return root
}

function monument() {
  const root=joint(null,'Monument')
  const sand='#e6a05d', brick='#a73c27', scarlet='#d05931', plum='#78342e'
  function outcrop(x,z,w,d,h,rows,phase,detail) {
    const edge=a=>1+.052*sin(5*a+phase)+.026*sin(9*a)+.017*cos(13*a+phase)
    sewn(root,rows,detail,([t,r],a)=>{
      const groove=.053*cos(13*a+phase+t*.7)+.029*sin(21*a+2*t)
      const k=r*(edge(a)+groove)
      return [x+w*(k*soft(sin(a),.59)+.034*t),h*t*(1+.009*sin(4*a+t+phase)),
        z+d*k*soft(cos(a),.64)]
    },([t,,c],a)=>blend(c,plum,.14+.096*sin(8*a+phase)+.11*cos(13*a+phase+t*.7)+.094*sin(21*a+2*t)))
  }
  const land=[[0,.91,brick],[.06,1,sand],[.121,.94,sand],[.15,.78,'#e48545'],[.168,.42,scarlet],[.167,0,sand]]
  outcrop(0,0,.978,.532,1,land,.25,56)
  const layers=[
    [.055,1.14,brick],[.154,1.07,'#c4502d'],[.19,.98,'#fa9853'],[.24,.84,'#e27638'],
    [.277,.77,scarlet],[.29,.738,'#ffab61'],[.316,.68,'#cd5327'],[.407,.52,scarlet],
    [.42,.52,'#8c3527'],[.441,.54,'#ce5327'],[.468,.54,'#ff9551'],[.482,.49,brick],
    [.52,.48,'#aa3821'],[.56,.46,'#c8492c'],[.589,.468,'#e6763b'],[.603,.46,brick],
    [.656,.443,'#d65c30'],[.682,.439,'#e67137'],[.7,.436,'#f3854a'],[.712,.43,brick],
    [.842,.406,scarlet],[.88,.395,'#e67841'],[.893,.409,'#973323'],[.907,.418,'#ec7739'],
    [.944,.418,brick],[.951,.434,'#fa8b46'],[.982,.437,scarlet],[1,.4,'#ffab62'],[1,0,'#e17a42'],
  ]
  for(const s of sides) {
    const h=s<0?1:.883, x=s*.609
    outcrop(x,.051,.349,.295,h,layers,s*2.1,40)
    // Erosion has left a narrow thumb across a deep cleft in each Mitten.
    outcrop(x-s*.247,.15,.121,.137,h*.814,layers,1.3+s,23)
    outcrop(x-s*.146,.127,.234,.195,h*.556,layers,2.3+s,23)
  }
  outcrop(.003,-.276,.382,.217,.649,layers,5,44)
  for(let i=0;i<19;i++) {
    const x=.94*sin(i*5.37),z=.402*cos(i*5.37)
    oval(root,i%2?'#d87234':'#c85529',x,.141,z,.046+.024*cos(2*i),.039,.051,8)
    if(i%4===0) sprig(root,[x,.151,z],i,.077,.021,.019,'#656e38','#c0ac42')
  }
  bird(root,'Eagle',0,.54,0,.001,true)
  const dust=joint(root,'Whirl',0,.32,.429)
  dust.scale.setScalar(.001)
  for(let i=0;i<5;i++) {
    const trail=range(12).map(k=>{
      const t=i*.16+.198*k/11,a=22*t,r=.038+.136*t
      return [r*sin(a),t*.54-.14,r*cos(a)]
    })
    cord(dust,i%2?'#ffde97':'#ffd276',.008+i*.0022,trail,14)
    for(const k of [0,3,6,10]) {
      const [x,y,z]=trail[k]
      oval(dust,i%3?ivory:sand,1.27*x,y+.042,1.27*z,.014,.011,.016,6)
    }
  }
  return root
}

function angkor() {
  const root=joint(null,'Angkor')
  const shadow='#504238', base='#947556', stone='#c1996e', trim='#efd098', moss='#5d7240'
  const jade='#166340', green='#95bf48'
  const pad=(x,y,z,w,h,d,c=stone)=>block(root,c,x,y,z,w,h,d)
  function tower(x,y,z,h,w) {
    // Khmer prasats: square sanctuary, receding carved storeys and a fluted bud.
    const rows=[[0,1,shadow],[.05,1,trim],[.08,.89,base],[.27,.86,stone],[.28,1,shadow],[.32,1,trim]]
    for(let i=0;i<5;i++) {
      const t=.32+i*.108,r=.93-.048*i-.014*i*i
      rows.push([t,r*.85,shadow],[t+.021,r,trim],[t+.056,r*.934,stone],[t+.089,r*.87,base])
    }
    rows.push([.864,.37,stone],[.93,.205,trim],[.956,.226,base],[1,0,trim])
    sewn(root,rows,32,([t,r],a)=>{
      const k=w*r*(1+.125*cos(8*a)),e=t<.33?.45:.71
      return [x+k*soft(sin(a),e),y+h*t,z+k*soft(cos(a),e)]
    },([,,c],a)=>blend(c,shadow,.26-.24*cos(8*a)))
    for(const s of sides) {
      for(const k of sides) {
        const p=x+s*.695*w,q=z+k*.695*w
        sewn(root,[[.234,.215],[.36,.219],[.46,.209],[.49,.24],[.623,.115],[.69,0]],8,
          ([t,r],a)=>[p+w*(r*sin(a)-s*(t-.3)*.53),y+t*h,q+w*(r*cos(a)-k*(t-.3)*.53)],
          ([t])=>t>.45?trim:stone)
      }
      pad(x,y,z+s*w*.961,w*.72,h*.204,.024,shadow)
      pad(x,y+h*.211,z+s*w*.951,w*.947,.016,.037,trim)
      pad(x+s*w*.957,y,z,.024,h*.205,w*.68,shadow)
      for(const k of sides) {
        pad(x+k*w*.392,y,z+s*w*.965,.014,h*.206,.029,trim)
        pad(x+s*w*.965,y,z+k*w*.392,.029,h*.206,.014,trim)
      }
    }
  }
  function gallery(x,z,length,y,side=false) {
    const wall=(u,v,h,w,d,c)=>pad(x+(side?0:u),y+v,z+(side?u:0),side?d:w,h,side?w:d,c)
    wall(0,0,.113,length,.068,shadow)
    const n=Math.ceil(length/.071)
    for(let j=0;j<=n;j++) {
      const u=(j/n-.5)*length
      wall(u,0,.118,.024,.127,stone)
      wall(u,.082,.023,.042,.137,trim)
    }
    wall(0,.105,.019,length+.035,.15,trim)
    for(let j=0;j<4;j++) wall(0,.124+.015*j,.017,length+.045-.008*j,.138-.032*j,j%2?base:'#806046')
  }
  masonry(root,0,-.164,1.539,.868,[[0,.006,moss],[.155,.018,base],[.166,.024,trim],
    [.18,.04,base],[.202,.035,stone],[.205,.77,moss]],.041,6)
  pad(0,.201,-.162,.91,.077,.584)
  pad(0,.276,-.162,.814,.028,.531,trim)
  pad(0,.303,-.162,.772,.077,.494,base)
  pad(0,.379,-.162,.791,.028,.524,trim)
  for(const s of sides) {
    gallery(0,-.158+s*.349,1.29,.206)
    gallery(s*.65,-.158,.679,.206,true)
    for(const k of sides) {
      tower(.32*s,.405,-.158+k*.208,k===1?.43:.465,.109)
      pad(.651*s,.201,-.158+k*.351,.15,.164,.156)
      pad(.651*s,.363,-.158+k*.351,.18,.028,.174,trim)
      pad(.651*s,.39,-.158+k*.351,.129,.04,.129,base)
      pad(.651*s,.428,-.158+k*.351,.083,.033,.084)
    }
  }
  tower(0,.405,-.158,.627,.147)
  for(const s of sides) {
    pad(0,.18,-.158+s*.415,.239,.197,.113)
    pad(0,.18,-.158+s*.478,.089,.137,.021,shadow)
    for(const k of sides) pad(k*.05,.18,-.158+s*.487,.018,.145,.032,trim)
    pad(0,.317,-.158+s*.487,.138,.019,.03,trim)
    for(let i=0;i<5;i++) pad(0,.362+.023*i,-.158+s*.421,.28-.046*i,.027,.174-.016*i,i%2?base:trim)
  }
  for(let i=0;i<7;i++) pad(0,.148+i*.015,.425-.018*i,.224,.016,.033,i%2?base:trim)
  // The pond's bands are broken, upside-down silhouettes, not a second temple.
  const water=joint(root,'Pool')
  sewn(root,[[0,.95],[.143,.99],[.171,1],[.183,1.012],[.186,.97]],64,
    ([y,r],a)=>[.717*r*soft(sin(a),.59),y,.577+.262*r*soft(cos(a),.66)],
    ([y],a)=>blend('#534333','#88ae45',4.9*y+.18*sin(11*a)))
  sewn(water,range(30),100,(j,a)=>{
    const r=1-j/29
    return [.717*r*soft(sin(a),.59),.192-.018*r*r,.577+.262*r*soft(cos(a),.66)]
  },(j,a)=>{
    const r=1-j/29,z=.262*r*soft(cos(a),.66), x=.717*r*soft(sin(a),.59)+.019*cos(z*109)
    const depth=.06+z*.43
    const tower=abs(x)<.109-.33*z&&z<.216||abs(abs(x)-.294)<.094-.33*z&&z<.135
    if(r>.96) return '#6a923e'
    const sky=blend('#308a94','#98e3d2',.62+.13*cos(109*z+3*x)+depth)
    return blend(sky,'#265968',tower||z<-.094?.86:.05)
  })
  for(const s of sides) {
    for(let i=0;i<6;i++) {
      const x=s*(.658+.089*sin(2*i)),z=-.472+i*.207
      oval(root,blend(moss,green,i/6),x,.161,z,.131,.079,.154,10)
      sprig(root,[x,.203,z],i,.118,.046,.047,jade,green)
    }
    for(const [x,z,h] of [[s*.783,-.196,.374],[s*.758,.278,.282]]) {
      cord(root,'#835430',.019,[[x,.087,z],[x+.023*s,h*.71+.107,z],[x,.146+h,z]],8)
      for(let i=0;i<3;i++) sprig(root,[x,h+.146,z],i*2.1,.17,.035,.162,jade,green)
    }
  }
  for(const [i,x] of [-.448,-.263,.378].entries()) {
    const z=i===1?.705:.55
    oval(water,'#4f9350',x,.203,z,.107,.009,.072,12)
    const bloom=joint(water,`Lotus${i}`,x,.206,z)
    for(let k=0;k<9;k++) {
      const a=k*PI*2/9
      const petal=oval(bloom,k%2?'#ff83a8':'#ffd6d1',.047*sin(a),.029,.047*cos(a),.031,.017,.051,9)
      petal.rotation.set(-.45,a,0,'YXZ')
    }
    oval(bloom,'#ffb42b',0,.038,0,.034,.029,.034,9)
    bloom.scale.set(.4,1.52,.4)
    const fly=joint(root,`Butterfly${i}`,x,.31,z)
    fly.scale.setScalar(.001)
    for(const s of sides) {
      const wing=joint(fly,`Butterfly${i}Wing${s}`)
      oval(wing,i%2?'#ff9827':'#3293ed',.05*s,.012,.043,.056,.013,.067,10)
      oval(wing,i%2?'#ffe853':'#38e4e3',.039*s,.012,-.025,.036,.012,.046,9)
      oval(wing,ivory,.062*s,.023,.062,.018,.006,.019,7)
    }
  }
  return root
}

for(const [name,build] of Object.entries({djenne,monument,angkor})) {
  if (!process.argv[2] || process.argv[2]===name) await exportModel(name,build)
}
