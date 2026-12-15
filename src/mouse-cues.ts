import * as T from 'three'

const { smoothstep } = T.MathUtils

// A single painted accent, like the breath puff. The wings and notched
// petal share the colours of the meadow and cherry-canopy weather art.
function accent(butterfly: boolean) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=96
  const c=canvas.getContext('2d')!
  c.translate(48,48)
  c.lineWidth=4
  c.strokeStyle=butterfly ? '#653559' : '#b94e70'
  c.fillStyle=butterfly ? '#ff9227' : '#ff95b4'
  if (butterfly) {
    for (const side of [-1,1]) {
      c.save()
      c.scale(side,1)
      c.beginPath()
      c.moveTo(0,10)
      c.bezierCurveTo(6,-39,57,-43,36,-4)
      c.quadraticCurveTo(32,3,24,6)
      c.bezierCurveTo(45,20,12,40,0,10)
      c.stroke()
      c.fill()
      c.fillStyle='#fff4b2'
      c.beginPath()
      c.ellipse(21,-10,6,11,.76,0,2*Math.PI)
      c.ellipse(17,15,5,5,0,0,2*Math.PI)
      c.fill()
      c.restore()
    }
    c.fillStyle='#60384a'
    c.beginPath()
    c.ellipse(0,4,5,18,0,0,2*Math.PI)
    c.fill()
  } else {
    c.beginPath()
    c.moveTo(0,39)
    c.bezierCurveTo(-53,2,-23,-53,-3,-28)
    c.quadraticCurveTo(17,-52,27,-19)
    c.quadraticCurveTo(35,15,0,39)
    c.stroke()
    c.fill()
    c.fillStyle='#fff0ec'
    c.beginPath()
    c.ellipse(1,6,6,22,.22,0,2*Math.PI)
    c.fill()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

export function pawCue(model:T.Group) {
  const petal=accent(false), wings=accent(true)
  const cue=new T.Sprite(new T.SpriteMaterial({map:petal,depthWrite:false}))
  cue.visible=false
  cue.raycast=()=>{}
  model.add(cue)
  return (arm:T.Object3D, blossom:number, butterfly:number, direction:number, reduced:boolean) => {
    const t=blossom || butterfly
    cue.visible=t>0
    if (!cue.visible) return
    // Work from the animated paw tip, but drift across the screen like
    // the other scenery, even when the mouse is turned in profile.
    arm.localToWorld(cue.position.set(0,-.244,0))
    const approach=1-smoothstep(t,0,.38), leave=smoothstep(t,.68,1)
    const drift=reduced ? 0 : approach+leave
    cue.position.x+=direction*drift*(.32+.065*Math.sin(t*16))
    cue.position.y+=.066+drift*(blossom && leave ? -.36 : .34)
    model.worldToLocal(cue.position)
    cue.material.opacity=smoothstep(t,0,.15)*(1-smoothstep(t,.82,1))
    cue.material.map=butterfly ? wings : petal
    cue.material.rotation=butterfly ? -.28*direction*drift : .48+drift*Math.sin(t*11)
    const flutter=reduced ? 1 : .84+(.13+.22*drift)*Math.sin(t*35)
    if (butterfly) cue.scale.set(.2*flutter,.18,1)
    else cue.scale.setScalar(.13)
  }
}

export function kissCue(model:T.Group) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=96
  const c=canvas.getContext('2d')!
  c.fillStyle='#e74c58'
  c.strokeStyle='#ffefc6'
  c.lineWidth=6
  c.beginPath()
  c.moveTo(48,86)
  c.bezierCurveTo(-36,30,31,-13,48,25)
  c.bezierCurveTo(65,-13,132,30,48,86)
  c.stroke()
  c.fill()
  c.strokeStyle='#ffaf99'
  c.lineCap='round'
  c.beginPath()
  c.arc(29,34,10,3.44,4.86)
  c.stroke()
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const heart=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}))
  heart.visible=false
  heart.raycast=()=>{}
  model.add(heart)
  return (head:T.Object3D,t:number,side:number,reduced:boolean)=>{
    heart.visible=t>.33 && t<.98
    if (!heart.visible) return
    const u=smoothstep(t,.33,.98)
    head.localToWorld(heart.position.set(0,.046,.282))
    heart.position.y+=.042+(reduced?.11:.43)*u
    heart.position.x+=side*(reduced?.085:.26*u)
    model.worldToLocal(heart.position)
    heart.material.opacity=1-smoothstep(t,.71,.98)
    heart.material.rotation=side*(.16-.27*u)
    heart.scale.setScalar(.18*smoothstep(t,.33,.48))
  }
}
