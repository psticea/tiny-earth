import * as T from 'three'

type Place = 'taj'|'liberty'|'fuji'|'colosseum'|'bridge'|'sugarloaf'|'victoria'|'petra'|'uluru'
type Reaction = (elapsed:number,time:number,variant:number,reduced:boolean,attention:number,night:number)=>void
type Animate = (elapsed:number,time:number,variant:number,reduced:boolean,power:number,clock:number,night:number)=>void
const {sin,cos,PI} = Math
const {smoothstep,lerp} = T.MathUtils
const cycle = (x:number) => x-Math.floor(x)
const fade = (age:number) => (.31+.69*smoothstep(age,0,.21))*(1-smoothstep(age,1.46,2))

const puff = new T.SphereGeometry(1,10,8)
const ripple = new T.RingGeometry(.83,1,24).rotateX(-PI/2)

// One draw per particle family. Decorations cannot enlarge the landmark's hit area.
function pool(parent:T.Object3D,count:number,material:T.Material,geometry:T.BufferGeometry=puff) {
  const mesh = new T.InstancedMesh(geometry,material,count)
  // Footings are measured after rigging, before the first frame.
  mesh.count = 0
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.raycast = () => {}
  mesh.visible = false
  mesh.frustumCulled = false
  parent.add(mesh)
  const transform = new T.Object3D()
  return {
    mesh,
    show(n:number) {
      mesh.visible = n>0
      mesh.count = n
      if (n) mesh.instanceMatrix.needsUpdate = true
    },
    set(i:number,x:number,y:number,z:number,w:number,h=w,d=w,roll=0,tilt=0) {
      transform.position.set(x,y,z)
      transform.scale.set(w,h,d)
      transform.rotation.set(tilt,0,roll)
      transform.updateMatrix()
      mesh.setMatrixAt(i,transform.matrix)
    },
  }
}

function petals(model:T.Group,poolside:boolean):Animate {
  const colors = ['#ff5d80','#ffb1c6','#ec3469','#ff83aa']
  const limit = poolside ? 19 : 32
  const flowers = pool(model,limit,new T.MeshBasicMaterial())
  for(let i=0;i<limit;i++) flowers.mesh.setColorAt(i,new T.Color(colors[i%4]))
  const rings = poolside ? pool(model,3,new T.MeshBasicMaterial({
    color:'#fffbe1',transparent:true,depthWrite:false,opacity:.92,
  }),ripple) : null
  return (age,_,variant,reduced,level,clock) => {
    const n = age>=2 ? 0 : reduced ? 6 : limit
    flowers.show(n)
    rings?.show(!n ? 0 : reduced ? 1 : 3)
    if (!n) return
    const phase = reduced ? .69+.128*age : clock
    for(let i=0;i<n;i++) {
      const t = cycle(i*.618+phase*.58)
      const a = phase*4+i*2.4
      const r = level*((poolside ? .027 : .034)+.006*sin(9*i))
      if (poolside) {
        if (i<14) {
          const lift = i%4===0 ? .107*sin(PI*t) : .007
          flowers.set(i,.111*sin(a),.159+lift,.268+.303*t,r,r*.39,r*.73,.42*sin(a),a)
        } else {
          // A few loose petals catch the air and curl past the far minarets.
          const u = smoothstep(phase%2,.074+(i-14)*.102,1.62+(i-14)*.086)
          const side = i%2 ? 1 : -1
          flowers.set(i,side*(.102+.484*sin(PI*u)),.17+.594*sin(PI*u*.859),
            .472-u*1.12,r,r*.5,r*.89,a,a)
        }
      } else {
        const side = i%2 ? 1 : -1
        const x = (t-.5)*1.43
        const y = .69+.096*sin(a)+.26*cos(i*7.4)+.218*sin(PI*t)
        flowers.set(i,x,y,side*(.325+.108*sin(a*.74)),r*1.31,r*.38,r*.95,a,a*1.7)
      }
    }
    if (rings) for(let i=0;i<rings.mesh.count;i++) {
      const t=cycle(phase*.83+i/3)
      const r=.139*level*sin(PI*t)**.5
      rings.set(i,.01*sin(variant),.157,.312+.205*t,r,1,.71*r)
    }
  }
}

// Feather translucent spray, fog and torchlight to nothing at the silhouette.
function haze(root:T.Group,n:number,color:string) {
  const strength = {value:1}
  const material = new T.ShaderMaterial({
    uniforms:{ tint:{value:new T.Color(color)}, strength },
    transparent:true,depthWrite:false,
    vertexShader:`varying float facing;
      void main(){
        facing = max(0.,normalize(normalMatrix * normal).z);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
      }`,
    fragmentShader:`varying float facing;
      uniform vec3 tint;
      uniform float strength;
      void main(){
        gl_FragColor = vec4(tint,strength*pow(facing,2.5));
        #include <colorspace_fragment>
      }`,
  })
  return {...pool(root,n,material),strength}
}

function torch(model:T.Group):Animate {
  const flame = model.getObjectByName('Flame')!
  const fire = flame.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
  fire.material = fire.material.clone()
  fire.material.emissive.set('#ffbc27')
  const aura = haze(model,1,'#ffb627')
  const sparks = pool(model,11,new T.MeshBasicMaterial({color:'#fff49f'}))
  return (_,time,_variant,reduced,f,clock,night) => {
    const flicker = reduced ? 0 : .035*sin(time*4.1)+.045*sin(time*6)
    flame.scale.setScalar(1+f*(reduced ? .25 : .95)+flicker)
    fire.material.emissiveIntensity = .16+f*1.57+flicker+night*.7
    sparks.show(f ? reduced ? 3 : 11 : 0)
    aura.show(f || night ? 1 : 0)
    if (!f && !night) return
    aura.strength.value = .68*f+.28*night
    aura.set(0,-.141,.977,.01,.26,.249,.26)
    for(let i=0;i<sparks.mesh.count;i++) {
      const t = cycle((reduced ? .14 : clock)*.921+i*.61)
      const r = .041+.167*t
      sparks.set(i,-.141+r*sin(i*2.4),.957+t*.323,.01+r*cos(i*2.4),.021*f*sin(PI*t))
    }
  }
}

// Sweep light through the original carvings, including the inner reveals. Only
// the uniforms change during a reaction; no mesh copies or dynamic GPU uploads.
function painted(model:T.Group,name:'colosseum'|'petra'|'uluru'):Animate {
  const state = {value:new T.Vector3()}
  const lamps = {value:0}
  const paint = {
    colosseum:`float band = 1. - smoothstep(.07,.31,abs(p.x - mix(-.69,.69,phase)));
      totalEmissiveRadiance += vec3(1.,.54,.095)*band*power*smoothstep(.08,.18,p.y);`,
    petra:`float front = length(vec2(p.x*.86,p.y-.34));
      float blush = (1. - smoothstep(phase-.09,phase+.07,front))*power;
      blush *= .38 + .62*smoothstep(.06,.15,p.z);
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(1.,.095,.235)*(.12+.96*diffuseColor.r),blush*.84);
      totalEmissiveRadiance += vec3(.37,.033,.055)*blush*diffuseColor.r;`,
    uluru:`float streak = sin(19.*p.y - wave*5. + 2.5*sin(15.*p.x+wave*3.+8.*p.z));
      totalEmissiveRadiance += vec3(.26,.155,.064)*(.5+.5*streak)*power*smoothstep(.22,.83,p.y);`,
  }[name]
  const material = new T.MeshStandardMaterial({roughness:.94,vertexColors:true})
  material.customProgramCacheKey = () => name
  material.onBeforeCompile = shader => {
    shader.uniforms.reaction = state
    shader.uniforms.lamps = lamps
    shader.vertexShader = `varying vec3 placePoint; uniform vec3 reaction;\n`+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        placePoint = transformed;
        ${name==='uluru' ? `float bend = reaction.x*smoothstep(.39,.89,position.y);
          transformed.x += .023*bend*sin(31.*position.y-9.*reaction.z);
          transformed.y += .019*bend*sin(23.*position.x+18.*position.z+7.*reaction.z);` : ''}`)
    shader.fragmentShader = `varying vec3 placePoint; uniform vec3 reaction; uniform float lamps;\n`+shader.fragmentShader
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        ${name==='colosseum' ? `float inner = 1.-smoothstep(.431,.54,length(placePoint.xz*vec2(1.,1.2)));
          totalEmissiveRadiance += lamps*vec3(.48,.18,.025)*inner*smoothstep(.1,.18,placePoint.y);` : ''}
        if (reaction.x > .0) {
          vec3 p = placePoint;
          float power = reaction.x, phase = reaction.y, wave = reaction.z;
          ${paint}
        }`)
  }
  model.traverse(o => {
    if (o instanceof T.Mesh && (name!=='uluru' || o.parent?.name==='Sandstone')) o.material=material
  })
  const heat = name==='uluru' ? haze(model,9,'#ffdb8c') : null
  let previous = -1, from = 0
  return (age,_,variant,reduced,power,clock,night) => {
    lamps.value = night
    const reverse = name==='colosseum' && variant%2===1
    if (age<2 && previous!==variant) {
      from = state.value.x ? state.value.y : reverse ? .92 : .08
      previous = variant
    }
    let phase = lerp(from,reverse ? .08 : .92,smoothstep(age,0,1.86))
    if (name==='petra') phase = lerp(from,.2+.81*smoothstep(age,0,1.38),smoothstep(age,0,.31))
    if (reduced) phase = name==='petra' ? .73 : .5
    state.value.set(power*(reduced ? .72 : 1),phase,reduced || age>=2 ? 0 : clock)
    if (!heat) return
    heat.show(age<2 ? reduced ? 3 : 9 : 0)
    heat.strength.value = .41*state.value.x
    for(let i=0;i<heat.mesh.count;i++) {
      const t=cycle(state.value.z*.69+i*.618)
      const side=(i%2 ? 1 : -1)
      heat.set(i,.438*sin(i*2.4)+.056*sin(t*8),.826+.385*t,side*.17,.109,.18,.094)
    }
  }
}

function crossing(model:T.Group,bridge:boolean):Animate {
  const car = model.getObjectByName(bridge ? 'Boat' : 'Cabin')!
  const fog = bridge ? haze(model,12,'#f8fff6') : null
  if (bridge) {
    car.visible = false
    car.traverse(o => { o.raycast = () => {} })
  }
  let last = -1, start = 0, position = 0
  return (age,time,variant,reduced,part) => {
    if (last!==variant && age<2) {
      // Reverse from the actual position, even on an interrupted trip.
      start = position
      last = variant
    }
    position = lerp(start,last<0 || last%2 ? 0 : 1,smoothstep(age,0,1.92))
    const sway = reduced ? 0 : sin(time*2.32)
    if (!fog) {
      const t = .08+.84*position
      car.position.set(-.394+.753*t,.517+.462*t-.044*sin(PI*t),.226)
      car.rotation.x = .073*sway
      car.rotation.z = reduced || age>=2 ? 0 : .13*part*sin(age*6)
      return
    }
    const z = (position-.5)*(reduced ? .32 : .549)
    car.visible = age<2
    car.position.set(.057*sin(z*4),.119+.008*sway,z)
    car.rotation.y = (last%2 ? PI : 0)+.18
    car.scale.setScalar(.72+.28*part)
    fog.strength.value = .9-.32*part
    fog.show(reduced ? 6 : 12)
    for(let i=0;i<fog.mesh.count;i++) {
      const s = i%2 ? 1 : -1
      const x = s*(.048+.095*(Math.floor(i/2)%3)+part*(reduced ? .18 : .367))
      const r = (.262+.037*cos(i*2.4))*(1-.19*part)
      fog.set(i,x,.232+.021*sin(6*i)+.012*sway,(i%4<2 ? -.169 : .169),r,r*.537,r*.79)
    }
  }
}

function gorge(model:T.Group):Animate {
  const river = model.getObjectByName('Zambezi')!.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
  const current = {value:0}
  river.material = river.material.clone()
  river.material.onBeforeCompile = shader => {
    shader.uniforms.current = current
    // Distance along the sheet increases downstream on all three faces.
    shader.vertexShader = 'varying vec2 stream;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      stream = vec2(position.x,1.35*position.z-position.y);`)
    shader.fragmentShader = 'varying vec2 stream; uniform float current;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float wave = stream.y*18. - current*11.;
        float braid = stream.x*94. + .68*sin(stream.y*6. + stream.x*25.);
        float foam = smoothstep(-.42,1.,sin(wave + 3.2*sin(stream.x*17.)))*(.5+.5*cos(braid));
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.85,.99,.93),.36*foam);`)
  }
  const mist = haze(model,10,'#def8f3')
  const spray = pool(model,12,new T.MeshBasicMaterial({color:'#d0f7ef'}))
  const ripples = pool(model,3,new T.MeshBasicMaterial({
    color:'#dbfff4',transparent:true,opacity:.62,depthWrite:false,
  }),ripple)
  return (_,time,_variant,reduced,power) => {
    const clock = reduced ? 0 : time
    current.value = clock
    spray.show(reduced ? 0 : 12)
    for(let i=0;i<spray.mesh.count;i++) {
      const t = cycle(clock*1.38+i*.61)
      const arc = sin(t*PI)
      const r = (.008+.006*power)*arc
      spray.set(i,.192*sin(i*5.8),.048+arc*(.089+.124*power+.03*cos(i)),.089+.124*t,r,r*1.39,r)
    }
    ripples.show(reduced ? 0 : 3)
    for(let i=0;i<ripples.mesh.count;i++) {
      const t = cycle(.74*clock+i/3)
      const radius = (.076+.033*power)*sin(t*PI)**.6
      ripples.set(i,(i-1)*.119,.038-.009*t,.177+.121*t,radius,1,radius*.58)
    }
    mist.strength.value = .126+.246*power
    mist.show(reduced ? 5 : 10)
    for(let i=0;i<mist.mesh.count;i++) {
      const t = cycle(clock*.42+i*.619)
      const y = .092+t*(.176+power*(reduced ? .41 : 1.02))
      const r = (.117+.163*power)*sin(PI*t)**.55
      mist.set(i,(.203+.093*power)*sin(i*2.4)+.044*sin(5*t),y,.139+.042*sin(i),r*1.16,r,r*.81)
    }
  }
}

function rig(name:Place,model:T.Group):Animate {
  switch(name) {
    case 'taj': case 'fuji': return petals(model,name==='taj')
    case 'liberty': return torch(model)
    case 'colosseum': case 'petra': case 'uluru': return painted(model,name)
    case 'bridge': case 'sugarloaf': return crossing(model,name==='bridge')
    case 'victoria': return gorge(model)
  }
}

export function placeReaction(name:Place,model:T.Group):Reaction {
  const animate = rig(name,model)
  let previous = Infinity, offset = 0, carry = 0, power = 0
  return (age,time,variant,reduced,_attention,night) => {
    // Retain the moving particles and brightness through a rapid re-tap.
    if (age<previous) {
      offset = previous<2 ? previous+offset : 0
      carry = power
    }
    previous = age
    power = Math.max(fade(age),carry*(1-smoothstep(age,0,.27)))
    animate(age,time,variant,reduced,power,age+offset,night)
  }
}
