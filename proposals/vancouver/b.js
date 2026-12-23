import { normal } from '../../src/travel.ts'
import { earth, landmarks } from '../../src/world.ts'

export function apply({ ground, world }) {
  const material = ground.mesh.children[0].material
  const hook = 'beach = mix(beach,vec3(.996,1.,.925),foam'
  if (ground.mesh.parent !== world || !material.fragmentShader.includes(hook)) {
    throw new Error('Vancouver inlet: expected the shared painted shore material')
  }

  const { lat, lon } = landmarks.find(site => site.name === 'gastown')
  const centre = normal(lat, lon).multiplyScalar(earth.radius).toArray().join(',')
  material.fragmentShader = material.fragmentShader.replace(hook, /* glsl */ `
    vec3 offset = p - vec3(${centre});
    float inlet = (1.-smoothstep(1.3,3.24,dot(offset,offset)))*(1.-stream)*(1.-ice);
    if (inlet > 0. && coast < .675) {
      // A coarser read of the same shore gives the wash room on steep banks.
      // Use it only for colour; the full-resolution water mask still wins.
      float nearby = textureLod(atlas,st,3.).r;
      float enclosed = smoothstep(.49,.72,nearby);
      float grain = stroke.b*.14 + (paint.a-.56)*.21;
      float shelfWash = smoothstep(.0,.31+grain,mix(coast,nearby,.48));
      vec3 jade = mix(vec3(.36,.81,.75),vec3(.27,.61,.60),enclosed);
      ground = mix(ground,jade,.54*inlet*water*shelfWash);
      beach = mix(beach,jade,.42*inlet*wash);
      float crest = smoothstep(-.09,.38,stroke.b+.26*lap);
      foam *= 1.-inlet*(.87-.54*crest*(1.-enclosed));
    }
    ${hook}`)
}
