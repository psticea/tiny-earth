import * as T from 'three'
import type { Mouse } from './world.ts'

const linen = /* glsl */ `
  vec3 weave = clothPoint * 640.;
  vec3 fiber = sin(weave) * (1. - smoothstep(2., 4., fwidth(weave)));
  diffuseColor.rgb *= 1. + .042 * dot(fiber, vec3(1.));
`

// Blend the three projections in joint space so the weave follows each moving limb.
const cloth = /* glsl */ `
  vec3 w = clothNormal * clothNormal;
  w *= w;
  w /= max(.001,w.x+w.y+w.z);
  vec3 p = clothPoint * 3.6;
  vec3 yarn = texture2D(loom,p.zy).rgb*w.x + texture2D(loom,p.xz).rgb*w.y
            + texture2D(loom,p.xy).rgb*w.z - .502;
  float denim = smoothstep(.06,.24,diffuseColor.b-diffuseColor.r);
  float thread = mix(.97*yarn.r,1.55*yarn.g,denim);
  diffuseColor.rgb *= 1. + (felt ? 1.2*yarn.b : thread);
`

const print = /* glsl */ `
  vec2 uv = knot ? clothPoint.xy*vec2(8.,16.) :
    vec2(atan(clothPoint.x,clothPoint.z/1.08)*1.114085,clothPoint.y*14.);
  vec4 ink = texture2D(scarf,uv+.5);
  diffuseColor.rgb *= mix(vec3(1.),ink.rgb,ink.a);
`

export function dressMouse(model:T.Group,name:Mouse) {
  const loader=new T.TextureLoader()
  const materials=new Map<string,T.Material>()
  function tile(url:URL) {
    const map=loader.load(url.href)
    map.wrapS=map.wrapT=T.RepeatWrapping
    return map
  }
  const loom=name==='mouse' && tile(new URL('./cloth.png',import.meta.url))
  const scarf=name==='mouse' && tile(new URL('./embroidery.svg',import.meta.url))
  if (scarf) scarf.colorSpace=T.SRGBColorSpace
  model.traverse(node=>{
    if (!(node instanceof T.Mesh)) return
    const part=node.parent!.name
    const printed=part==='Scarf' || part==='Knot'
    const kind=printed ? part : part.startsWith('Ear') ? 'felt' : 'weave'
    const existing=materials.get(kind)
    if (existing) {
      node.material=existing
      return
    }
    const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.96})
    fabric.customProgramCacheKey=()=>`${name}:${printed ? 'print' : 'plain'}`
    fabric.onBeforeCompile=shader=>{
      const varyings='varying vec3 clothPoint, clothNormal;\n'
      shader.vertexShader=varyings+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        clothPoint=position;
        clothNormal=normal;`)
      if (loom) {
        shader.uniforms.loom={value:loom}
        shader.uniforms.felt={value:kind==='felt'}
      }
      if (printed) {
        shader.uniforms.scarf={value:scarf}
        shader.uniforms.knot={value:part==='Knot'}
      }
      shader.fragmentShader=varyings+`
        uniform sampler2D loom, scarf;
        uniform bool felt, knot;
      `+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        ${loom ? cloth : linen}
        ${printed ? print : ''}`)
    }
    materials.set(kind,fabric)
    node.material=fabric
  })
}
