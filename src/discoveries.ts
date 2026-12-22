import * as T from 'three'
import { reprise, type Cue, type Reaction } from './reprise.ts'

type Discovery = 'castillo'|'registan'|'borobudur'|'torres'|'gastown'|'peles'
type Gesture = (age:number,cue:Cue,reduced:boolean,night:number)=>void
const {sin,cos,PI}=Math
const {lerp,smoothstep}=T.MathUtils

// Work in the stone's own coordinates so the painted light follows the carved
// relief, even when the lower courses have been fitted to a hillside.
export function paint(group:T.Object3D,key:string,fragment:string) {
  const state={value:new T.Vector3()}
  const pattern={value:new T.Vector2()}
  const material=new T.MeshStandardMaterial({roughness:.94,vertexColors:true})
  material.customProgramCacheKey=()=>key
  material.onBeforeCompile=shader=>{
    shader.uniforms.gesture=state
    shader.uniforms.pattern=pattern
    shader.vertexShader='varying vec3 stone;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        stone=position;`)
    shader.fragmentShader='varying vec3 stone; uniform vec3 gesture; uniform vec2 pattern;\n'+shader.fragmentShader
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float power=gesture.x, phase=gesture.y, night=gesture.z;
        ${fragment}`)
  }
  for(const child of group.children) if(child instanceof T.Mesh) child.material=material
  return (power:number,phase:number,night:number,second=0,third=0)=>{
    state.value.set(power,phase,night)
    pattern.value.set(second,third)
  }
}

function serpent(model:T.Group):Gesture {
  const state=paint(model.getObjectByName('Castillo')!,'castillo',`
    if (power>0.) {
      // Unfold all four staircases, measuring downhill along the balustrade.
      vec2 p=abs(stone.z)>abs(stone.x) ? stone.xz : vec2(-stone.z,stone.x);
      float across=p.x*sign(p.y), down=(abs(p.y)-.36)*1.52;
      float path=smoothstep(-.04,.02,down)*(1.-smoothstep(.97,1.08,down));
      // Climb the opposite rail, then trace matching shadows on both.
      down=mix(down,1.-down,pattern.x);
      across=mix(across,-across,pattern.x);
      across=mix(across,-abs(across),pattern.y);
      float behind=phase-down;
      float spine=across+.199+.038*sin(24.*max(0.,behind)+3.*phase);
      float feathers=1.-abs(2.*fract(7.*behind+spine*2.)-1.);
      float body=abs(spine)-(.042+.068*feathers*feathers);
      float tail=smoothstep(.01,.09,behind)*(1.-smoothstep(.36,.68,behind));
      float head=length(vec2(spine,behind*.79))-.085;
      float shadow=max(tail*(1.-smoothstep(-.012,.008,body)),1.-smoothstep(-.009,.009,head));
      float eye=1.-smoothstep(.009,.021,length(vec2(abs(spine)-.04,behind+.019)));
      shadow*=1.-eye;
      float sun=(1.-smoothstep(.08,.22,abs(across+.199)))*path*power;
      totalEmissiveRadiance+=vec3(.41,.21,.035)*sun*(1.-shadow+eye);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.044,.021,.061),path*shadow*power);
    }`)
  return (_,{power,phase,second,third},reduced,night)=>{
    state(power,reduced ? .77 : .075+.932*phase,night,second,third)
  }
}

function tiles(model:T.Group):Gesture {
  const schools=['UlughBeg','TilyaKori','SherDor'].map(name=>paint(model.getObjectByName(name)!,'registan',`
    float glazed=smoothstep(-.02,.068,diffuseColor.b-diffuseColor.r);
    totalEmissiveRadiance+=night*glazed*vec3(.006,.049,.079);
    if (power>0.) {
      float delay=mix(stone.x*.42+stone.y*.19,.83-stone.y*.85,pattern.y);
      float arrival=phase-delay;
      float crest=1.-smoothstep(.036,.33,abs(arrival));
      float wake=1.-smoothstep(.08,.38,abs(arrival-.23));
      float ripple=max(crest,.73*wake)*power;
      vec3 enamel=mix(vec3(.003,.059,.79),vec3(.008,.89,.72),crest);
      totalEmissiveRadiance+=ripple*enamel*(.08+.61*glazed);
      diffuseColor.rgb=mix(diffuseColor.rgb,enamel,.52*glazed*ripple);
    }`))
  return (age,{power,phase,second,third},reduced,night)=>{
    for(let i=0;i<schools.length;i++) {
      const order=lerp(i,i===1 ? 1.5 : 0,second)
      const arrival=lerp(phase*1.53-.03-order*.54,phase*1.32-.16,third)
      const echo=smoothstep(age,1.38,1.59)*(1-smoothstep(age,1.59,1.93))
      const still=.13+second*(i===1 ? -.34 : .21)
      schools[i](power*(reduced ? .58 : 1),reduced ? still : lerp(arrival,.14,.41*echo),night,second,third)
    }
  }
}

function flight(model:T.Group):Gesture {
  const flock=[0,1,2].map(i=>{
    const bird=model.getObjectByName(`Bird${i}`)!
    bird.traverse(child=>{ child.raycast=()=>{} })
    const start=bird.position.clone()
    const wings=['L','R'].map(s=>model.getObjectByName(`Wing${i}${s}`)!)
    return {bird,wings,start,angle:Math.atan2(start.x,start.z)}
  })
  let turns=0,from=0,to=1
  return (age,{power,restart,second,third},reduced)=>{
    if(restart) {
      from=turns
      to=Math.floor(turns+.38)+1
    }
    turns=age>=2 || reduced ? 0 : lerp(from,to,smoothstep(age,.045,1.94))
    const lap=turns*PI*2
    for(let i=0;i<flock.length;i++) {
      const {bird,wings,angle,start}=flock[i]
      const a=angle+lap
      const lift=power*(reduced ? .16 : 1)
      const beat=reduced ? 0 : sin(5*lap+i*1.3)
      const r=.255+lift*(.339+.086*cos(a+i)+.2*third)
      const height=.437+.082*i+.051*sin(2*a)-.016*beat
      const climb=second*(.19+.21*i)+third*(i===1 ? .45 : -.08)
      const spread=third*lift
      bird.position.set(lerp(r*sin(a),.88*(i-1),spread),start.y+lift*(height+climb),r*cos(a))
      bird.rotation.set(.1*lift*sin(lap),a+PI/2,.31*lift,'YXZ')
      for(let j=0;j<2;j++) {
        const side=j ? 1 : -1
        wings[j].rotation.y=side*(.62-.54*lift)
        wings[j].rotation.z=side*(-.38+lift*(.56+.78*beat))
      }
    }
  }
}

function softMist() {
  const mist=new T.MeshBasicMaterial({color:'#fff9ec',transparent:true,depthWrite:false})
  mist.onBeforeCompile=shader=>{
    shader.vertexShader='varying float veil;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      veil=max(0.,normalize(normalMatrix*normal).z);`)
    shader.fragmentShader='varying float veil;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.a*=veil*veil;`)
  }
  return mist
}

function pass(model:T.Group):Gesture {
  const tips=paint(model.getObjectByName('Torres')!,'torres',`
    totalEmissiveRadiance+=power*vec3(.48,.28,.126)*smoothstep(.68,.93,stone.y);`)
  const cloud=model.getObjectByName('Wisp')!
  const mist=softMist()
  for(const child of cloud.children) if(child instanceof T.Mesh) {
    child.material=mist
    child.castShadow=false
    child.raycast=()=>{}
  }
  return (_,{power,phase,second,third},reduced,night)=>{
    const through=reduced ? .18*(second+third) : smoothstep(phase,0,.82)
    const drift=power*through
    cloud.position.set(-.13+(.453-.39*second-.86*third)*drift,.75+(-.147+.62*second-.31*third)*drift,
      .122+(-.351+.43*third)*drift)
    cloud.scale.set(1-(.47-.8*third)*drift,1-.26*drift,1)
    mist.opacity=(.92-.24*night)*(1-power*(reduced ? .93-.5*(second+third) : .21+(.79-.75*(second+third))*through))
    tips(power,phase,night)
  }
}

function steam(model:T.Group):Gesture {
  const clock=model.getObjectByName('Gastown')!
  const pipes=clock.userData.whistles as number[][]
  const light=paint(model.getObjectByName('Dials')!,'gastown',`
    totalEmissiveRadiance+=vec3(.96,.57,.17)*(.36*night+power);`)
  const mist=softMist()
  const puffs=new T.InstancedMesh(new T.SphereGeometry(1,12,8),mist,pipes.length*5)
  puffs.visible=false
  puffs.instanceMatrix.setUsage(T.DynamicDrawUsage)
  puffs.frustumCulled=false
  puffs.raycast=()=>{}
  clock.add(puffs)
  const matrix=new T.Matrix4()
  const from=puffs.instanceMatrix.array.slice()
  let continuing=false
  return (age,{power,second,third,restart,blend},reduced,night)=>{
    light(power,0,night)
    if(restart) {
      continuing=puffs.visible
      if(continuing) from.set(puffs.instanceMatrix.array)
    }
    puffs.visible=power>0
    if (!puffs.visible) return
    mist.opacity=power*(reduced ? .64 : .94)
    for(const [i,[x,z,y]] of pipes.entries()) {
      for(let j=0;j<5;j++) {
        const t=reduced ? .39 : T.MathUtils.clamp((age-i*.32-j*.045)/.84,0,1)
        const r=(.107-.015*j)*sin(PI*t)**.65
        const curl=6*t+.93*j
        const dx=x*(1+(1.48+2.9*second)*t)+.091*sin(curl)*t
        const dz=z*(1+(1.15+2.9*second)*t)+.082*cos(curl)*t
        const angle=third*PI*1.43*t
        const index=i*5+j
        matrix.makeScale(r,r*1.09,r).setPosition(dx*cos(angle)-dz*sin(angle),
          y+(.51+.23*third-.16*second)*t+.036*sin(j*3),dz*cos(angle)+dx*sin(angle))
        if(continuing && blend<1) {
          for(const k of [0,5,10,12,13,14]) {
            matrix.elements[k]=lerp(from[index*16+k],matrix.elements[k],blend)
          }
        }
        puffs.setMatrixAt(index,matrix)
      }
    }
    puffs.instanceMatrix.needsUpdate=true
  }
}

// Project the dance only on the two panes facing the visitor. In an oblique
// view the neighbouring windows stay lit without showing a second couple.
function ballroom(model:T.Group) {
  const room=model.getObjectByName('Ballroom')!
  const helm=model.getObjectByName('Helm')!
  const panes=model.getObjectByName('BallroomPanes')!
  const beat={value:0}
  const glass=new T.ShaderMaterial({
    uniforms:{beat},
    vertexShader:`varying vec3 pane;
      varying vec2 viewXZ;
      void main() {
        pane=position;
        viewXZ=vec2(modelViewMatrix[0].z,modelViewMatrix[2].z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 pane;
      varying vec2 viewXZ;
      uniform float beat;
      float limb(vec2 p,vec2 a,vec2 b) {
        vec2 d=b-a;
        return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-.093;
      }
      void main() {
        bool side=abs(viewXZ.x)>abs(viewXZ.y);
        float face=side ? pane.x*sign(viewXZ.x) : pane.z*sign(viewXZ.y);
        float across=side ? pane.z : pane.x;
        vec2 p=vec2(abs(across)-.077,pane.y-.143)/.113;
        float s=sign(across), sway=beat*s;
        p.x+=sway*(.1+.1*p.y);
        p.y-=.115*sway;
        float head=length(p-vec2(0.,.5))-.222;
        float width=s<0. ? .19 : .18-.54*min(0.,p.y);
        float body=max(abs(p.x)-width,abs(p.y)-.32);
        float arms=min(limb(p,vec2(0.,.17),vec2(-.49,.41+.21*beat)),
                       limb(p,vec2(0.,.17),vec2(.46,.23-.36*sway)));
        float legs=min(limb(p,vec2(0.,-.2),vec2(-.22,-.78)),
                       limb(p,vec2(.06,-.2),vec2(.36,-.54-.15*sway)));
        float shape=min(min(head,body),min(arms,legs));
        float ink=face>.15 ? 1.-smoothstep(-.04,.04,shape) : 0.;
        vec3 amber=mix(vec3(1.,.38,.045),vec3(1.,.88,.41),pane.y*3.7);
        gl_FragColor=vec4(mix(amber,vec3(.034,.01,.045),ink),1.);
        #include <colorspace_fragment>
      }`,
  })
  room.traverse(node=>{
    node.raycast=()=>{}
    if(node instanceof T.Mesh && node.parent===panes) {
      node.material=glass
      node.castShadow=false
    }
  })
  return (open:number,sway:number)=>{
    room.visible=open>.001
    room.scale.y=open
    helm.position.y=.284*open
    beat.value=sway
  }
}

function welcome(model:T.Group):Gesture {
  const light=paint(model.getObjectByName('Windows')!,'peles',`
    float floorHeight=mix(stone.y,.68-stone.y,pattern.y);
    float lit=power*smoothstep(floorHeight-.12,floorHeight+.04,phase);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.49,.035),lit);
    totalEmissiveRadiance+=vec3(1.,.52,.075)*(lit+.29*night);`)
  const mast=model.getObjectByName('Mast')!
  const flag=model.getObjectByName('Tricolour')!
  const cloth=flag.children[0]
  if (!(cloth instanceof T.Mesh)) throw new Error('Missing Peleș flag')
  cloth.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true})
  cloth.raycast=()=>{}
  cloth.castShadow=false
  const vertices=cloth.geometry.attributes.position
  const top=flag.position.y
  const dance=ballroom(model)
  return (_,{power,phase,second,third,clock},reduced,night)=>{
    light(power,reduced ? 1 : .15+phase,night,second,third)
    dance(second*power,reduced ? .36 : sin(clock*9.52))
    const raise=(reduced ? 1 : smoothstep(phase,.06,.44))*power*(1-second)
    const spread=(reduced ? 1 : smoothstep(phase,.14,.56))*power*(1-second)
    mast.scale.y=1+4.5*raise
    flag.visible=power>0 && spread>0
    if (!flag.visible) return
    flag.position.y=top+.36*raise
    flag.rotation.y=third*(reduced ? -.65 : -.72+.74*sin(clock*5))
    flag.scale.set(spread,raise,spread)
    cloth.material.opacity=power
    for(let i=0;i<vertices.count;i++) {
      const x=vertices.getX(i)
      vertices.setZ(i,(.14+.22*third)*x*sin(18*x-(reduced ? 0 : 7*clock)))
    }
    vertices.needsUpdate=true
  }
}

export function santaReaction(model:T.Group,camera:T.Camera):Reaction {
  const cottage=model.getObjectByName('Cottage')!
  const santa=model.getObjectByName('Santa')!
  const mitten=model.getObjectByName('Mitten')!
  const gift=model.getObjectByName('Present')!
  const head=model.getObjectByName('SantaHead')!
  gift.traverse(node=>{ node.raycast=()=>{} })
  const light=paint(model.getObjectByName('Windows')!,'santa',`
    totalEmissiveRadiance+=vec3(1.,.57,.12)*(.26*night+power);`)
  const eye=new T.Vector3()
  const lip=santa.position.y
  const sample=reprise(.29,.24)
  let lift=0, from=0, startAngle=0, startNod=0, startGift=0
  return (age,_time,tap,reduced,_attention,night)=>{
    const {restart,blend,power}=sample(age,tap)
    if (restart) {
      from=lift
      startAngle=mitten.rotation.z
      startNod=head.rotation.x
      startGift=gift.visible && lift>0 ? gift.scale.x : 0
    }
    const fade=1-smoothstep(age,1.57,2)
    light(power,0,night)
    const up=smoothstep(age,.04,.57)
    lift=lerp(from,1,up)*fade
    // Raycasting checks individual meshes, not their parents' visibility.
    const visible=lift>0
    if (santa.visible!==visible) santa.traverse(node=>{ node.visible=visible })
    if (!visible) return
    // The house stays put, but Santa greets visitors from any approach.
    cottage.worldToLocal(eye.copy(camera.position)).sub(santa.position)
    santa.rotation.y=Math.atan2(eye.x,eye.z)
    santa.scale.setScalar(.18+.98*lift)
    santa.position.y=lip-.24*(1-lift)
    const wave=reduced ? .14 : -.105+.345*sin((age-.52)*PI*5.2)
    const nod=reduced ? .18 : .56*sin(PI*smoothstep(age,.45,1.56))
    const angle=tap%3===0 ? wave : tap%3===1 ? -.16 : -.97
    mitten.rotation.z=lerp(startAngle,angle*lift,blend)
    head.rotation.x=lerp(startNod,tap%3===2 ? nod*lift : 0,blend)
    head.rotation.z=-.47*head.rotation.x
    const reveal=tap%3===1 ? smoothstep(age,.18,.55)*fade : 0
    const parcel=lerp(startGift,reveal,blend)
    gift.visible=parcel>0
    gift.scale.setScalar(parcel)
    gift.rotation.z=-mitten.rotation.z
  }
}

export function discoveryReaction(name:Discovery,model:T.Group):Reaction {
  const animate={castillo:serpent,registan:tiles,borobudur:flight,torres:pass,gastown:steam,peles:welcome}[name](model)
  const sample=name==='borobudur' ? reprise(.35,.033) : reprise(.17,.22)
  return (age,_time,tap,reduced,_attention,night)=>{
    animate(age,sample(age,tap),reduced,night)
  }
}
