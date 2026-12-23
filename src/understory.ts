import * as T from 'three'
import { earth, encounters, homes } from './world.ts'
import { normal } from './travel.ts'
import type { Surface } from './surface.ts'
import { regionAt } from './regions.ts'
import { fallenLeaves } from './autumn.ts'

const { radius } = earth
const up = new T.Vector3(0,1,0)
const near = Math.cos(2.5/radius), far = Math.cos(3.8/radius)

type Patch = { n: T.Vector3, matrix: T.Matrix4, color: T.Color, push?: T.Vector3 }

export function addUnderstory(world: T.Group, ground: Surface, model: T.Group) {
  const last = new T.Vector3()
  // Use the local soil line of each patch, not the gallery's unit-height wrapper.
  function batch(name: string, wet = false) {
    const part = model.getObjectByName(name)?.children[0]
    if (!(part instanceof T.Mesh) || !(part.material instanceof T.Material)) throw new Error(`Missing understory patch: ${name}`)
    // Let moving shallows and foam show through the submerged stones.
    const material = wet ? new T.MeshBasicMaterial({
      vertexColors:true, color:0x81dbdf, opacity:.3, depthWrite:false,
    }) : part.material.clone()
    // Fade each patch at the culling boundary without moving its vertices.
    material.transparent=true
    material.onBeforeCompile=shader=>{
      shader.uniforms.explorerNormal={value:last}
      const varying='varying float patchOpacity;\n'
      shader.vertexShader=varying+'uniform vec3 explorerNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        patchOpacity=smoothstep(${far},${near},dot(normalize(instanceMatrix[3].xyz),explorerNormal));`)
      shader.fragmentShader=varying+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        diffuseColor.a*=patchOpacity;`)
    }
    const mesh = new T.InstancedMesh(part.geometry,material,128)
    mesh.name = wet ? 'Submerged' : name
    mesh.frustumCulled = false
    mesh.visible = false
    world.add(mesh)
    return { mesh, patches: [] as Patch[] }
  }
  const grass = batch('Tuft'), gravel = batch('Pebbles'), stones = batch('Pebbles',true)
  const moss = batch('Moss'), mushrooms = batch('Mushrooms'), rock = batch('Outcrop')
  const beds = [grass,gravel,stones,moss,mushrooms,rock]
  const leaves=fallenLeaves(world,ground)
  const clearings = [...encounters,...homes].map(site => ({
    center: normal(site.lat,site.lon),
    limit: Math.cos(('clearance' in site ? site.clearance : .38)/radius),
  }))
  for (const [lat,lon] of earth.meadows) clearings.push({center:normal(lat,lon),limit:Math.cos(.16/radius)})

  const east = new T.Vector3(), south = new T.Vector3(), slope = new T.Vector3()
  const rotation = new T.Quaternion(), turn = new T.Quaternion()
  const point = new T.Vector3(), scale = new T.Vector3()
  function plant(bed: typeof grass, n: T.Vector3, elevation: number, size: number, angle: number, tint = 0xffffff) {
    if (clearings.some(({center,limit}) => center.dot(n)>limit)) return
    east.crossVectors(up,n).normalize()
    south.crossVectors(east,n)
    // Fit the little clusters to a patch of hillside their own size.
    const base = radius + elevation - .002
    for (const axis of [east,south]) {
      axis.multiplyScalar(size*.55).addScaledVector(n,base).normalize()
      axis.multiplyScalar(radius + ground.sample(axis).elevation - .002).addScaledVector(n,-base)
    }
    slope.crossVectors(south,east).normalize()
    rotation.setFromUnitVectors(up,slope).multiply(turn.setFromAxisAngle(up,angle))
    const matrix = new T.Matrix4().compose(point.copy(n).multiplyScalar(base),rotation,scale.setScalar(size))
    bed.patches.push({n,matrix,color:new T.Color(tint)})
  }

  // Jitter equal-area points once. Nothing teleports to follow the camera.
  let seed = 2803
  function random() {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0
    return seed / 4294967296
  }
  const count = 4200
  for (let i=0;i<count;i++) {
    const lat = T.MathUtils.radToDeg(Math.asin((i+.5)*2/count-1)) + random()*1.8-.9
    if (lat < -56 || lat > 66 || (lat>58 && i%3)) continue
    const lon = (i*137.508+random()*2)%360-180
    const n = normal(lat,lon)
    const { depth, elevation, soft } = ground.sample(n)
    const region = regionAt(lat,lon,depth,elevation)
    const angle = random()*Math.PI*2
    const size = .046 + random()*.048
    if (depth>0) {
      if (depth<.43) plant(stones,n,elevation,size*1.27,angle)
    } else if (elevation>.34) {
      if (elevation<.81 && i%3) plant(rock,n,elevation,size*1.55,angle)
    } else if ((soft && region!=='savanna') || elevation>.26 || random()<.2) {
      if (!soft || random()<.28) plant(gravel,n,elevation,size,angle)
    } else {
      const tint=region==='savanna' ? 0xffd96e : random()<.5 ? 0xa5dc8b : 0x85c77b
      plant(grass,n,elevation,size*1.52,angle,tint)
      if (size>.073) {
        // Twin tufts can part to either side of a passing explorer.
        const partner=normal(lat,lon-.83/Math.cos(T.MathUtils.degToRad(lat)))
        const soil=ground.sample(partner)
        if (!soil.depth && !soil.soft && soil.elevation<.26) plant(grass,partner,soil.elevation,size*1.26,angle+1,tint)
      }
    }
  }
  for (const tree of earth.woods) {
    if (['acacia','baobab','palm'].includes(tree.family)) continue
    const n = normal(tree.lat,tree.lon)
    const angle = random()*Math.PI*2
    east.crossVectors(up,n).normalize()
    n.applyAxisAngle(east.applyAxisAngle(n,angle),(.11+random()*.12)/radius)
    const { elevation, depth, soft } = ground.sample(n)
    if (!depth && !soft && elevation<.28) {
      const fungi = random()<.19
      plant(fungi ? mushrooms : moss,n,elevation, fungi ? .083 : .088+.016*Math.sin(angle),angle)
    }
  }

  const matrix = new T.Matrix4()
  const breeze = new T.Vector3(), previous=new T.Vector3(), across=new T.Vector3()
  let lastTime=0
  return (position: T.Vector3, time: number, wide: boolean, reduced: boolean, distance=0, driving=false, lowPower=false) => {
    const dt=time-lastTime
    lastTime=time
    if (distance) across.crossVectors(previous,position).normalize()
    previous.copy(position)
    leaves(position,time,wide,reduced,distance,driving,across)
    if (wide) {
      if (!last.lengthSq()) return
      for (const {mesh} of beds) mesh.visible = false
      for (const patch of grass.patches) patch.push?.setScalar(0)
      last.set(0,0,0)
      return
    }
    const changed = last.distanceToSquared(position) > (.06/radius)**2
    if (changed) last.copy(position)
    const wind = reduced || lowPower ? 0 : Math.sin(time*.73+position.x*5)*.55+.38
    breeze.set(1,0,0).applyQuaternion(rotation.copy(world.quaternion).invert()).multiplyScalar(wind)
    for (const bed of beds) {
      if (!changed && bed!==grass) continue
      const {mesh,patches} = bed
      let used = 0
      for (const patch of patches) {
        const {n,matrix:base,color}=patch
        if (n.dot(last)<=far) continue
        matrix.copy(base)
        if (bed===grass) {
          const reach=driving ? .32 : .2
          const range=position.distanceTo(n)*radius
          if (distance && range<reach) {
            // Shear just the upright axis, away from the line of travel. Roots stay put.
            const pressure=1-T.MathUtils.smoothstep(range,reach*.46,reach)
            const push=patch.push??=new T.Vector3()
            if (pressure>push.length()) push.copy(across).multiplyScalar((across.dot(n)<0 ? -1 : 1)*pressure)
          } else if (patch.push) {
            patch.push.multiplyScalar(Math.exp(-dt*6))
            if (patch.push.lengthSq()<.000001) patch.push=undefined
          }
          const blade=point.setFromMatrixColumn(base,1)
          const size=blade.length()
          if (wind) blade.addScaledVector(breeze,size*(.24+.1*Math.sin(time*2.4-radius*(n.x*3+n.z))))
          if (patch.push) {
            const flex=reduced ? .34 : 1
            blade.multiplyScalar(1-.64*patch.push.length()*flex).addScaledVector(patch.push,size*flex)
          }
          matrix.elements[4]=blade.x
          matrix.elements[5]=blade.y
          matrix.elements[6]=blade.z
        }
        mesh.setMatrixAt(used,matrix)
        if (changed) mesh.setColorAt(used,color)
        if (++used===mesh.instanceMatrix.count) break
      }
      mesh.visible = used>0
      mesh.count = used
      mesh.instanceMatrix.needsUpdate = true
      if (changed && mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
}
