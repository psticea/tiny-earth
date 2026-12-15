import * as T from 'three'
import { earth, homes, type ModelName } from './world.ts'

// The GLBs bake colour but not UVs. Work in each joint's own coordinates so
// the paint moves with the cloth, blinking eyes and instanced branches.
const thread = /* glsl */ `
  vec2 uv;
  float cloth;
  if (onPack) {
    uv = vec2(.5+p.x*4., (p.y-.018-.95*p.x*p.x)*9.8);
    cloth = 1.-smoothstep(-.065,-.046,p.z);
  } else {
    uv = vec2(.5+atan(p.x,p.z/.81)*.795775, (p.y-.008)*10.5);
    cloth = smoothstep(.05,.17,col.b-col.r);
  }
  vec4 stitch = texture2D(paintMap,uv);
  col = mix(col,stitch.rgb,cloth*stitch.a);
`

const flowers = /* glsl */ `
  // A warm throat and a pale rolled lip on each of the five cupped petals.
  float tip = smoothstep(-.08,.78,n.y+.3*n.z);
  float vein = 1.-smoothstep(.04,.32,abs(n.x));
  if (col.g>col.r) {
    col *= .76+.39*tip;
    col += vec3(.16,.18,.046)*vein;
  } else if (col.b>.08) {
    col *= mix(vec3(.81,.44,.34),vec3(1.02,1.06,1.08),tip);
    col += vec3(.14,.055,.012)*tip;
  } else {
    col *= .83+.3*tip;
  }
`

const grain = /* glsl */ `
  float seam = 128.*uv.x+1.7*sin(13.*uv.y+6.*uv.x)+.61*sin(27.*uv.y-14.*uv.x);
  float ring = sin(seam+.68*sin(seam));
  col *= 1.+.21*ring+.09*sin(seam*1.78);
`

const grove = /* glsl */ `
  float grainFade = 1.-smoothstep(.013,.033,length(fwidth(p)));
  if (col.g>col.r || col.b>col.g) {
    vec3 w = n*n;
    w *= w;
    w /= max(.001,w.x+w.y+w.z);
    vec3 q = p*2.35;
    float leaf = texture2D(paintMap,q.zy).r*w.x + texture2D(paintMap,q.xz).r*w.y
               + texture2D(paintMap,q.xy).r*w.z - .502;
    col *= 1.+leaf*1.46;
    col += vec3(.18,.16,.034)*max(0.,leaf);
  } else {
    vec2 uv = vec2(p.x+.61*p.z,p.y)*1.35;
    amount *= grainFade;
    ${grain}
  }
`

const architecture = /* glsl */ `
  amount *= 1.-smoothstep(.018,.047,length(fwidth(p)));
  vec2 uv = vec2(abs(n.x)>abs(n.z) ? p.z : p.x,p.y);
  float patina = sin(17.*p.x+21.*p.z+sin(44.*p.y))*sin(31.*p.y-5.*p.z);
  bool pitched = roof>0. && p.y>.31 && n.y>.09 && (col.b>col.r || roof==2. && p.y>.73);
  if (pitched) {
    if (roof==3.) {
      // Standing seams, rather than tiles, on the folded metal roofs.
      col *= 1.+.16*cos(72.*uv.x)+.105*patina;
    } else {
      vec2 row = uv*vec2(15.,24.);
      vec2 tile = fract(row+vec2(.5*floor(row.y),0.))-.5;
      float lap = tile.y-.58*tile.x*tile.x;
      float edge = min(.5-abs(tile.x),abs(lap+.43));
      col *= .76+.29*smoothstep(.01,.13,edge)+.18*cos(5.*lap)+.12*patina;
    }
  } else if (col.r<timberLimit && col.r>col.g*1.75 && col.g<.21) {
    ${grain}
  } else if (col.r>col.b && col.r>.12 && col.g>.07) {
    // Broken mortar, a worn lower lip, and broad water stains across courses.
    vec2 block = (abs(n.y)>.81 ? p.xz : uv)*vec2(7.,15.)+.049*patina;
    vec2 stone = fract(block+vec2(.5*floor(block.y),0.));
    float joint = min(.5-abs(stone.x-.5),.5-abs(stone.y-.5));
    float chip = sin(81.*p.x+117.*p.y+63.*p.z)*sin(93.*p.y-58.*p.z);
    float mortar = (1.-smoothstep(.005,.087,joint))*(.64+.35*chip);
    col *= 1.+.084*patina+.081*chip-.34*mortar;
    col += vec3(.042,.029,.016)*(1.-smoothstep(.02,.12,abs(stone.y-.16)));
  }
`

// Eye centre, radius and yaw for pairs baked into a single head mesh. Newer
// animals have independently posed Eye joints, including their own catchlight.
const eyes: Record<string,[number,number,number,number,number]> = {
  ElephantHead:[.175,-.017,.197,.019,.93], PandaHead:[.113,.007,.227,.021,.58],
  Joey:[.042,.068,.049,.011,.4], RooHead:[.082,.013,.065,.016,1],
  PenguinHead:[.107,.14,.119,.014,.87], Dolphin:[.236,.014,.903,.027,1.23],
  LlamaHead:[.083,.018,.078,.014,.92], BisonHead:[.174,.012,.226,.022,1.05],
  SlothHead:[.119,.018,.19,.024,.52], DeerHead:[.076,.009,.076,.014,.99],
  FoxHead:[.105,.012,.147,.023,.8], TurtleHead:[.207,.191,.638,.047,.99],
  Glide:[.094,.014,.141,.0115,.94], Sounding:[.104,.009,.211,.0105,1.38],
}

const face = /* glsl */ `
  float side = eye.x==0. ? 1. : sign(p.x);
  vec3 at = (vec3(side*p.x,p.yz)-eye.xyz)/eye.w;
  vec2 gaze = vec2(dot(at.xz,across),at.y);
  float forward = dot(at.xz,vec2(-across.y,across.x));
  float d = length(gaze);
  float iris = smoothstep(.40,.77,d)*(1.-smoothstep(.76,.98,d))*(1.-smoothstep(-.63,.21,at.y));
  float glint = 1.-smoothstep(.20,.45,length(gaze-vec2(-.23*side,.34)));
  vec3 shine = mix(col+vec3(.30,.107,.024)*iris,vec3(1.,.96,.81),glint);
  col = mix(col,shine,smoothstep(.03,.38,forward)*(1.-smoothstep(1.1,1.45,forward)));
  if (eye.x>0.) {
    float cheek = 1.-smoothstep(.32,1.6,length((gaze-vec2(.41,-1.8))*vec2(.7,1.25)));
    float brow = 1.-smoothstep(.06,.29,abs(gaze.y-1.59+.29*gaze.x*gaze.x));
    float skin = 1.-smoothstep(.42,1.64,abs(forward));
    col = mix(col,vec3(.93,.30,.19),.22*cheek*skin);
    col *= 1.-.48*brow*skin*(1.-smoothstep(.74,1.29,abs(gaze.x)));
  }
`

const brushes = { thread, flowers, grove, architecture, face }
const trees = new Set<ModelName>(earth.woods.map(tree=>tree.family))
const buildings = new Set(['Giza','Wall','Machu','Colosseum','Treasury','Castillo','Borobudur',
  'Taj','UlughBeg','TilyaKori','SherDor','Peles','Cottage'])

export function closeDetail() {
  const strength = {value:0}
  const maps = new Map<string,T.Texture>()
  function texture(kind:'grove'|'thread') {
    let map = maps.get(kind)
    if (!map) {
      const url = kind==='grove' ? new URL('./leaves.svg',import.meta.url) : new URL('./embroidery.svg',import.meta.url)
      map = new T.TextureLoader().load(url.href)
      map.wrapS = T.RepeatWrapping
      if (kind==='grove') map.wrapT = T.RepeatWrapping
      else map.colorSpace = T.SRGBColorSpace
      maps.set(kind,map)
    }
    return map
  }

  function apply(name:ModelName, model:T.Group) {
    const house = homes.some(home=>home.name===name)
    model.traverse(node=>{
      if (!(node instanceof T.Mesh) || !(node.material instanceof T.MeshStandardMaterial)
          || !node.geometry.attributes.color) return
      const part = node.parent!.name
      const single = part==='Eye1' || part==='Eye-1'
      let kind:keyof typeof brushes
      if (name==='mouse' && (part==='Body' || part==='Pack')) kind='thread'
      else if (name==='flowers') kind='flowers'
      else if (trees.has(name)) kind='grove'
      else if (single || eyes[part]) kind='face'
      else if (buildings.has(part) || house && part!=='Windows') kind='architecture'
      else return

      // Isolate painted joints from siblings sharing the original material.
      // Preserve the rig's weave and any existing landmark reaction uniforms.
      const source = node.material
      const material = node.material = source.clone()
      material.customProgramCacheKey = ()=>`${source.customProgramCacheKey()}:close:${kind}`
      material.onBeforeCompile = (shader,renderer)=>{
        source.onBeforeCompile(shader,renderer)
        shader.uniforms.closeStrength=strength
        if (kind==='grove' || kind==='thread') shader.uniforms.paintMap={value:texture(kind)}
        if (kind==='thread') shader.uniforms.onPack={value:part==='Pack'}
        if (kind==='face') {
          const [x,y,z,r,yaw]=single ? [0,0,0,node.geometry.boundingBox.max.x*.85,0] : eyes[part]
          shader.uniforms.eye={value:new T.Vector4(x,y,z,r)}
          shader.uniforms.across={value:new T.Vector2(Math.cos(yaw),-Math.sin(yaw))}
        }
        if (kind==='architecture') {
          shader.uniforms.roof={value:name==='moscow'||name==='kinshasa' ? 3
            : name==='lagos' ? 2 : name==='shanghai'||name==='peles' ? 1 : 0}
          // Only the cottage's bright red siding is timber; leave brickwork alone.
          shader.uniforms.timberLimit={value:name==='santa' ? 1 : house || name==='peles' ? .31 : 0}
        }
        const varying = 'varying vec3 brushPoint, brushNormal;\n'
        shader.vertexShader = varying+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          brushPoint=position;
          brushNormal=normal;`)
        shader.fragmentShader = varying+`
          uniform float closeStrength, roof, timberLimit;
          uniform bool onPack;
          uniform sampler2D paintMap;
          uniform vec4 eye;
          uniform vec2 across;
        `+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          if (closeStrength>0.) {
            float amount = closeStrength*(1.-smoothstep(6.9,8.65,length(vViewPosition)));
            vec3 p = brushPoint, n = brushNormal, col = diffuseColor.rgb;
            ${brushes[kind]}
            diffuseColor.rgb = mix(diffuseColor.rgb,col,amount);
          }`)
      }
    })
  }
  return {apply, strength, update(amount:number) { strength.value=amount }}
}
