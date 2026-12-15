import * as T from 'three'

type Pose = (elapsed:number, time:number, variant:number, reduced:boolean, attention:number) => void
const { sin, cos, PI } = Math
const { smoothstep, clamp } = T.MathUtils

function lift(t:number, start:number, peak:number, release:number, end=2) {
  return smoothstep(t,start,peak)-smoothstep(t,release,end)
}

// Keep the wake on the sea, not on the rolling body. Local sculpture units are
// world units; the GLB normalization sits above this joint and below the anchor.
function wake(root:T.Object3D, ray:boolean) {
  const level=ray ? -.017 : .002
  // A broken meniscus on either side of the animal keeps even the nearly flat
  // disc in contact with opaque water. Fade it as the animal dives or banks.
  const foam=new T.RingGeometry(.92,1,48).rotateX(-PI/2)
  const colors=[]
  for (let i=0;i<foam.attributes.position.count;i++) {
    const a=2*PI*(i%49)/48
    colors.push(.69,.94,1,clamp(cos(2*a)+.36*sin(7*a),0,1))
  }
  foam.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  const seam=new T.Mesh(foam,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
  seam.scale.set(ray ? .149 : .118,1,ray ? .168 : .34)
  seam.position.set(0,level+.002,ray ? 0 : .082)
  seam.raycast=()=>{}
  root.add(seam)
  const ripple=new T.Mesh(new T.RingGeometry(.933,1,40).rotateX(-PI/2),
    new T.MeshBasicMaterial({ color:0xcff9ef, transparent:true, depthWrite:false }))
  ripple.raycast=()=>{}
  return (age:number, x:number, z:number, reduced:boolean, body:T.Object3D, contact:number) => {
    seam.position.set(body.position.x,level+.002,body.position.z+(ray ? 0 : .082))
    seam.rotation.y=body.rotation.y
    seam.material.opacity=.53*contact
    seam.visible=contact>.01
    if (age<=0 || age>=1) {
      if (ripple.parent) root.remove(ripple)
      return
    }
    if (!ripple.parent) root.add(ripple)
    const r=.077+age*(reduced ? .112 : .22)
    ripple.position.set(x,level+.003,z)
    ripple.scale.set(r,1,r*.8)
    ripple.material.opacity=.72*lift(age,0,.14,.27,1)
  }
}

function breath(root:T.Object3D) {
  const mist=new T.InstancedMesh(new T.SphereGeometry(1,8,6),
    new T.MeshBasicMaterial({color:0xe1faff, transparent:true, depthWrite:false}),24)
  mist.frustumCulled=false
  mist.raycast=()=>{}
  const matrix=new T.Matrix4(), tilt=new T.Matrix4(), source=new T.Vector3()
  return (t:number, body:T.Object3D, reduced:boolean) => {
    if (t<=.43 || t>=1.56) {
      if (mist.parent) root.remove(mist)
      return
    }
    if (!mist.parent) root.add(mist)
    source.set(0,.121,.224).applyQuaternion(body.quaternion).add(body.position)
    mist.count=reduced ? 8 : 24
    mist.material.opacity=.38*lift(t,.43,.55,.84,1.56)
    for (let i=0;i<mist.count;i++) {
      if (i<2) {
        const jet=lift(t,.43,.67,.79,1.16)
        const h=(reduced ? .067 : .124)*jet, r=.014*jet
        matrix.makeScale(r,h,r).premultiply(tilt.makeRotationZ(i ? .12 : -.12))
          .setPosition(source.x+(i ? -1 : 1)*(.007+.12*h),source.y+h,source.z-.009)
        mist.setMatrixAt(i,matrix)
        continue
      }
      const u=clamp((t-.43-i*.48/mist.count)/.65,0,1), a=2.4*i
      const bead=i%3===2
      const height=(reduced ? .15 : .266)*(.9+.21*sin(a))
      const reach=(bead ? .155 : .124)*u*(reduced ? .53 : 1)
      const size=(bead ? .011 : .015+.052*u)*sin(PI*u)
      const rise=bead ? 4.7*u*(.9-u) : 1-(1-u)**3
      matrix.makeScale(size,size*(bead ? 1.4 : 1.67-.92*u),size).setPosition(
        source.x+reach*sin(a),source.y+height*rise,source.z+reach*cos(a)-u*.038)
      mist.setMatrixAt(i,matrix)
    }
    mist.instanceMatrix.needsUpdate=true
  }
}

export function oceanReaction(name:'manta'|'whale', model:T.Group): Pose {
  function joint(id:string) {
    const node=model.getObjectByName(id)
    if (!node) throw new Error(`Missing ${name} joint: ${id}`)
    return node
  }
  const joints:{node:T.Object3D, from:T.Object3D}[]=[]
  const bends:{weights:number[], from:number[]}[]=[]
  model.traverse(node=>{
    if (!(node instanceof T.Mesh)) joints.push({node,from:new T.Object3D()})
    else if (node.morphTargetInfluences) {
      const weights=node.morphTargetInfluences
      bends.push({weights,from:weights.slice()})
    }
  })
  let pose:Pose
  if (name==='manta') {
    const body=joint('Glide'), tail=joint('Whip')
    const first=joint('Cephalic-1'), second=joint('Cephalic1')
    const ripple=wake(joint('Manta'),true)
    let side=1
    pose=(t,time,variant,reduced,attention)=>{
      const motion=reduced ? .46 : 1
      if (t===2 || t<last || variant!==previous) side=attention<0 ? -1 : 1
      const bank=variant%2===0
      const roll=bank ? lift(t,0,.72,.82,1.44) : 0
      const turn=bank ? 0 : lift(t,0,.49,.71,1.43)
      const arc=bank ? 0 : lift(t,.16,.97,1.17)
      const dip=bank ? 0 : lift(t,.18,.72,1.03,1.74)
      const pass=lift(t,0,1.04,1.13)*motion
      const stroke=sin(time*1.96)
      body.position.set(side*(.069*arc-.048*roll)*motion,
        .004*stroke+motion*(.013*roll-.078*dip),.074*pass)
      body.rotation.set(-.023-.016*stroke+motion*(.23*turn-.36*roll-.19*arc),
        .068*sin(.94*time)+.16*attention+motion*(side*(.72*arc-.98*roll)+.43*attention*roll),
        .034*cos(time*1.51)+side*motion*(1.42*roll-.53*turn),'YXZ')
      bends[0].weights[0]=.105+.105*stroke+motion*(.72*roll+.78*turn+.33*dip)
      tail.rotation.set(.08*cos(time*1.96)-.26*pass,side*(.52*roll-.48*arc)+.15*sin(time*1.55),0)
      first.rotation.x=second.rotation.x=-.1*stroke-.21*pass
      first.rotation.y=second.rotation.y=.19*attention
      ripple((t-(bank ? 1.06 : .48))/.92,side*(bank ? -.07 : .09),.042,reduced,
        body,1-Math.max(dip,roll,turn))
    }
  } else {
    const body=joint('Sounding'), left=joint('Pectoral-1'), right=joint('Pectoral1')
    const root=joint('Humpback'), ripple=wake(root,false), spout=breath(root)
    pose=(t,time,variant,reduced,attention)=>{
      const motion=reduced ? .53 : 1
      const dive=variant%2===0
      const arch=dive ? lift(t,0,.31,.34,.71) : 0
      const tail=dive ? lift(t,.22,.88,.96,1.5) : 0
      const sink=dive ? lift(t,.4,1.34,1.38) : 0
      const surface=dive ? 0 : lift(t,0,.46,.81)
      const drift=sin(time*1.63)
      body.position.set(0,.004*drift+.042*arch-.237*sink*motion+.029*surface,
        motion*(.075*tail+.037*surface))
      body.rotation.set(.009*drift+motion*(.16*arch+1.13*tail-.127*surface),
        .043*sin(time*.77)+.136*attention+.34*tail*motion,
        .026*cos(time*1.06)+motion*(.41*tail-.136*surface),'YXZ')
      const stroke=(.083*drift-.87*arch+.77*tail-.34*surface)*motion
      for (const {weights} of bends) {
        weights[0]=Math.max(0,-stroke)
        weights[1]=Math.max(0,stroke)
      }
      const sweep=.036*sin(time*1.63-.4)+motion*(-.17*arch-.61*tail+.13*surface)
      left.rotation.set(-.73*tail*motion,0,-sweep)
      right.rotation.set(-.73*tail*motion,0,sweep)
      ripple((t-(dive ? 1.1 : .42))/.9,0,dive ? -.17 : .21,reduced,body,1-Math.max(sink,tail))
      spout(dive ? 2 : t,body,reduced)
    }
  }

  // Repeated taps interrupt even a dive. Blend both the rig and the continuous
  // skin from their current pose without retaining a queue of previous gestures.
  let last=2, previous=-1, blending=false
  return (elapsed,time,variant,reduced,attention)=>{
    const t=Math.min(2,elapsed)
    if (last<2 && (t<last || variant!==previous)) {
      for (const {node,from} of joints) {
        from.position.copy(node.position)
        from.quaternion.copy(node.quaternion)
      }
      for (const {weights,from} of bends) {
        for (let i=0;i<weights.length;i++) from[i]=weights[i]
      }
      blending=true
    }
    pose(t,time,variant,reduced,attention)
    if (t>=.2) blending=false
    if (blending) {
      const keep=1-smoothstep(t,0,.2)
      for (const {node,from} of joints) {
        node.position.lerp(from.position,keep)
        node.quaternion.slerp(from.quaternion,keep)
      }
      for (const {weights,from} of bends) {
        for (let i=0;i<weights.length;i++) weights[i]=T.MathUtils.lerp(weights[i],from[i],keep)
      }
    }
    last=t
    previous=variant
  }
}
