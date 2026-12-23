import { MathUtils, Vector3 } from 'three'
import { normal } from '../../src/travel.ts'
import { landmarks } from '../../src/world.ts'

function before(shader, marker, code) {
  if (!shader.includes(marker)) throw new Error(`Ridge air: missing ${marker}`)
  return shader.replace(marker, code + '\n' + marker)
}

export function apply({ ground, world }) {
  const surface = ground.mesh.children[0].material
  const clock = landmarks.find(site => site.name === 'gastown')
  const harbour = normal(clock.lat, clock.lon)
  const up = new Vector3()
  // Explore keeps the player at +Y. Taper at the observer, not at each
  // mountain: the farthest ridge shouldn't turn vivid again at a region edge.
  const ridgeAir = {
    get value() {
      if (ground.solar.value.lengthSq() > .5) return 0
      const alignment = up.copy(harbour).applyQuaternion(world.quaternion).y
      return MathUtils.smoothstep(alignment, .962, .984)
        * MathUtils.smoothstep(surface.uniforms.pullback.value, 4, 5.9)
    },
  }
  const uniform = 'uniform float ridgeAir;\n'
  surface.uniforms.ridgeAir = ridgeAir
  surface.fragmentShader = uniform + before(surface.fragmentShader, 'float night = 0.;', `
    float inland = smoothstep(.58,.82,coast) * (1.-smoothstep(.01,.13,bank));
    float air = ridgeAir * inland;
    float rock = smoothstep(.19,.34,altitude);
    // Cool the lavender half-tones and snow margins, leaving the sunlit caps ivory.
    float shoulder = rock * (1.-smoothstep(.65,1.,ice)) * (1.-.58*smoothstep(.4,.95,light));
    col = mix(col,vec3(.51,.57,.72),.43*air*shoulder);
    float back = smoothstep(13.65,17.5,length(eye));
    col = mix(col,vec3(.57,.79,.82),.29*air*back*(1.-ice));
  `)

  for (const batch of world.children) {
    if (!batch.isInstancedMesh || batch.name !== 'conifer') continue
    const source = batch.material
    const pine = batch.material = source.clone()
    pine.customProgramCacheKey = () => `${source.customProgramCacheKey()}:ridge-air`
    pine.onBeforeCompile = (shader, renderer) => {
      source.onBeforeCompile(shader, renderer)
      shader.uniforms.ridgeAir = ridgeAir
      // Standard materials still carry linear RGB here, unlike the painted ground.
      shader.fragmentShader = uniform + before(shader.fragmentShader, '#include <opaque_fragment>', `
        float back = smoothstep(13.65,17.5,length(vViewPosition));
        outgoingLight = mix(outgoingLight,vec3(.25,.49,.57),.14*ridgeAir*back);
      `)
    }
  }
}
