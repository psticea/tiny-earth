import * as T from 'three'
import { unzlibSync } from 'fflate'
import { earth } from './world.ts'
import { shapeLandscape } from './landscape.ts'
import { materialShader } from './materials.ts'

const { radius } = earth
const { smoothstep, clamp } = T.MathUtils
export type DigMaterial = 'water' | 'soil' | 'sand' | 'snow' | 'gravel'

export function terrain(bytes: Uint8ClampedArray, width: number, height: number) {
  function channel(u: number, v: number, offset: number) {
    const x = u * width - .5, y = clamp(v * height - .5, 0, height - 1)
    const i = Math.floor(x), j = Math.floor(y)
    const a = ((i + width) % width + j * width) * 4 + offset
    const b = ((i + 1) % width + j * width) * 4 + offset
    const next = j === height - 1 ? 0 : width * 4
    return T.MathUtils.lerp(T.MathUtils.lerp(bytes[a], bytes[b], x-i),
      T.MathUtils.lerp(bytes[a+next], bytes[b+next], x-i), y-j) / 255
  }

  const columns = width / 3, rows = height / 3
  const geometry = new T.SphereGeometry(1, columns, rows, -Math.PI / 2)
  const positions = geometry.attributes.position
  const heights = new Float32Array(positions.count)
  const vertex = new T.Vector3()
  let peak = 0
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const u = i / columns, v = j / rows
      const k = j * (columns + 1) + i
      const land = smoothstep(channel(u, v, 0), 100/255, .95)
      heights[k] = land * (.035 + channel(u, v, 1))
      peak = Math.max(peak,heights[k])
    }
  }
  if (!peak) throw new Error('Empty terrain height map')
  for (let k = 0; k < heights.length; k++) heights[k] *= earth.summit / peak
  const groundCover=shapeLandscape(heights,columns,rows)
  geometry.setAttribute('groundCover',new T.BufferAttribute(groundCover,3))
  for (let k = 0; k < heights.length; k++) {
    vertex.fromBufferAttribute(positions, k).multiplyScalar(radius + heights[k])
    positions.setXYZ(k, vertex.x, vertex.y, vertex.z)
  }
  geometry.computeVertexNormals()
  const normals = geometry.attributes.normal
  for (let j = 0; j <= rows; j++) {
    const k = j * (columns + 1)
    if (j===0 || j===rows) {
      for (let i=0;i<=columns;i++) normals.setXYZ(k+i,0,j===0 ? 1 : -1,0)
      continue
    }
    vertex.fromBufferAttribute(normals, k).add(new T.Vector3().fromBufferAttribute(normals, k + columns)).normalize()
    for (const index of [k, k+columns]) normals.setXYZ(index,vertex.x,vertex.y,vertex.z)
  }

  // Match SphereGeometry's NW-SE diagonal, rather than sampling a different
  // smooth surface for feet and props between the displaced vertices.
  function sample(n: T.Vector3) {
    const u = .5 + Math.atan2(n.x, n.z) / (2 * Math.PI)
    const v = Math.acos(clamp(n.y, -1, 1)) / Math.PI
    const i = Math.min(columns - 1, Math.floor(u * columns))
    const j = Math.min(rows - 1, Math.floor(v * rows))
    const x = u * columns - i, y = v * rows - j
    const k = j * (columns + 1) + i
    const a=1-Math.max(x,y), b=Math.min(x,y), c=Math.abs(x-y)
    const next=k+columns+2, mid=k+(x>y?1:columns+1)
    const elevation = a*heights[k]+b*heights[next]+c*heights[mid]
    const channelMask=a*groundCover[3*k]+b*groundCover[3*next]+c*groundCover[3*mid]
    const dry=a*groundCover[3*k+1]+b*groundCover[3*next+1]+c*groundCover[3*mid+1]
    const shore = Math.max(channel(u,v,0),dry)
    const bank=1-channel(u,v,3), biome=channel(u,v,2)
    const river = Math.max(smoothstep(channelMask,.24,.68),smoothstep(bank, .16, .44))
    const depth = Math.max(.15 * river, 1 - shore * 2.55)
    const muddy=!depth && shore>.72 && elevation<.36 && biome<.87 && Math.max(bank,channelMask*.5)>.012
    // Midpoints of the fragment shader's painted ice, rock and beach blends.
    const bare=a*groundCover[3*k+2]+b*groundCover[3*next+2]+c*groundCover[3*mid+2]
    const material:DigMaterial = depth ? 'water'
      : bare<.5 && (elevation>.4 || n.y>.945 || n.y<-.855 || biome>.915) ? 'snow'
      : muddy ? 'soil'
      : elevation>.27 && bare<.5 ? 'gravel'
      : shore<.615 || biome>.43 ? 'sand' : 'soil'
    return {
      elevation, material,
      depth,
      river,
      swim: smoothstep(depth, .46, .76),
      muddy,
      beach: !depth && !muddy && shore<.76 && elevation<.2 && Math.abs(n.y)<.84,
      soft: shore < .72 || elevation > .37 || biome > .46 || bank>.015,
    }
  }
  return { geometry, sample, columns, rows, positions }
}

export async function surface(closeStrength={value:0},pullback={value:0}) {
  const loader = new T.TextureLoader()
  const [atlas, ink] = await Promise.all([loader.loadAsync(earth.assets.surface),loader.loadAsync('map.png')])
  ink.wrapS = T.RepeatWrapping
  atlas.wrapS = T.RepeatWrapping
  const { width, height } = atlas.image
  const ctx = document.createElement('canvas').getContext('2d')!
  ctx.canvas.width = width
  ctx.canvas.height = height
  ctx.drawImage(atlas.image, 0, 0)
  const { geometry, sample, columns, rows, positions } = terrain(ctx.getImageData(0,0,width,height).data,width,height)
  const vertex = new T.Vector3()

  const time = { value: 0 }
  const borders = { value: 0 }
  const solar = { value: new T.Vector3() }
  const headlights = { value: new T.Vector3() }
  const mountainMist = { value: 0 }
  const brushMap={value:new T.Texture()}
  const tidePool={value:new T.Texture()}
  const linework={value:new T.DataTexture()}
  async function loadBorders() {
    const response=await fetch('borders.zlib')
    if (!response.ok) throw new Error(`Could not load borders: ${response.status}`)
    const data=new Float32Array(unzlibSync(new Uint8Array(await response.arrayBuffer())).buffer)
    const texture=new T.DataTexture(data,720,data.length/(720*4),T.RGBAFormat,T.FloatType)
    texture.needsUpdate=true
    linework.value=texture
  }
  async function loadMaterials() {
    const [brush,pool]=await Promise.all([
      loader.loadAsync('materials.webp'),
      loader.loadAsync(new URL('./tidepool.svg',import.meta.url).href),
      loadBorders().catch(error=>console.warn('Using overview borders',error)),
    ])
    for (const map of [brush,pool]) map.wrapS=map.wrapT=T.RepeatWrapping
    pool.premultiplyAlpha=true
    brushMap.value=brush
    tidePool.value=pool
  }
  const material = new T.ShaderMaterial({
    lights: true,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.lights), atlas: { value: atlas }, time, brushMap,
      ink: { value: ink }, borders, solar, headlights, mountainMist, closeStrength, pullback, tidePool, linework },
    vertexShader: `
      #include <common>
      #include <shadowmap_pars_vertex>
      attribute vec3 groundCover;
      varying vec3 contact;
      varying vec2 st;
      varying vec3 p, n, eye;
      void main() {
        st = uv;
        contact = groundCover;
        p = position;
        n = mat3(modelMatrix) * normal;
        vec3 transformedNormal = normalMatrix * normal;
        vec4 worldPosition = modelMatrix * vec4(position, 1.);
        eye = cameraPosition - worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
        #include <shadowmap_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <packing>
      #include <shadowmap_pars_fragment>
      uniform bool receiveShadow;
      #include <shadowmask_pars_fragment>
      varying vec3 contact;
      varying vec2 st;
      varying vec3 p, n, eye;
      uniform sampler2D atlas;
      uniform sampler2D ink;
      uniform highp sampler2D linework;
      uniform float borders;
      uniform vec3 solar;
      uniform vec3 headlights;
      uniform float mountainMist;
      uniform mat4 modelMatrix;
      uniform float time;
      float hash(vec3 x) {
        x = fract(x * .1031);
        x += dot(x, x.yzx + 33.33);
        return fract((x.x + x.y) * x.z);
      }
      float noise(vec3 x) {
        vec3 a = floor(x), b = fract(x);
        b = b*b*(3.-2.*b);
        vec3 s = vec3(1,0,0);
        return mix(mix(mix(hash(a),hash(a+s.xyy),b.x),mix(hash(a+s.yxy),hash(a+s.xxy),b.x),b.y),
          mix(mix(hash(a+s.yyx),hash(a+s.xyx),b.x),mix(hash(a+s.yxx),hash(a+s.xxx),b.x),b.y),b.z);
      }
      ${materialShader}
      // Project the nearest paths into pixel space. Stroke width stays even
      // on hills and at high latitudes, independently of the atlas resolution.
      vec2 boundaryInk(vec2 uv) {
        vec2 coarse=texture2D(ink,uv).rg;
        int columns=textureSize(linework,0).x;
        vec2 cell=vec2(uv.x,(1.-uv.y)*.5)*float(columns);
        mat2 jacobian=mat2(dFdx(cell),dFdy(cell));
        float stepSize=max(length(jacobian[0]),length(jacobian[1]));
        float blend=1.-smoothstep(.11,.19,stepSize);
        if (columns<=1 || blend<=0. || abs(determinant(jacobian))<1e-9) return coarse;
        ivec2 tile=clamp(ivec2(cell),ivec2(0),ivec2(columns-1,columns/2-1));
        ivec3 list=ivec3(texelFetch(linework,tile,0).xyz);
        vec2 dist2=vec2(100.);
        mat2 toPixel=inverse(jacobian);
        for (int i=0;i<list.z;i++) {
          int k=list.x+i;
          vec4 edge=texelFetch(linework,ivec2(k%columns,k/columns),0);
          vec2 a=toPixel*(edge.xy-cell), d=toPixel*(edge.zw-edge.xy);
          vec2 delta=a+d*clamp(-dot(a,d)/max(.00001,dot(d,d)),0.,1.);
          float square=dot(delta,delta);
          if (i<list.y) dist2.x=min(dist2.x,square);
          else dist2.y=min(dist2.y,square);
        }
        vec2 width=vec2(.93,1.53)+vec2(.52,.78)*(1.-smoothstep(.028,.11,stepSize));
        vec2 stroke=1.-smoothstep(width-.68,width+.68,sqrt(dist2));
        return mix(coarse,stroke,blend);
      }
      void main() {
        vec4 map = texture2D(atlas,st);
        map.r=max(map.r,contact.g);
        map.a=min(map.a,1.-.5*contact.r);
        float pigment = noise(p*3.7);
        float detail = 1.-smoothstep(.014,.065,length(fwidth(p)));
        float tooth = (noise(p*32.)-.5)*detail;
        float depth = max(0., 1.-map.r*2.55);
        float coast = map.r + tooth*.024;
        float altitude = length(p) - ${radius.toFixed(2)};
        vec3 land = mix(vec3(.12,.42,.32),vec3(.73,.81,.44),smoothstep(.045,.29,map.b+.042*(pigment-.5)));
        land = mix(land,vec3(.96,.78,.52),smoothstep(.32,.49,map.b));
        land = mix(land,vec3(.87,.54,.32),smoothstep(.53,.65,map.b));
        land = mix(land,vec3(.73,.64,.52),smoothstep(.65,.72,map.b));
        land = mix(land,vec3(.64,.72,.60),smoothstep(.85,.93,normalize(p).y+.02*(pigment-.5)));
        vec2 savanna = (st-vec2(.602,.49))*vec2(37.,19.);
        float grass = 1.-smoothstep(.51,1.16,length(savanna)+.23*(pigment-.5));
        float breeze = sin(dot(p,vec3(17.,2.,8.))+time*1.6+pigment*9.);
        land = mix(land,vec3(.855,.727,.35)+.07*(pigment-.5)+.024*breeze,grass*.79);
        land = mix(land, vec3(.61,.57,.64),smoothstep(.205,.345,altitude)*(1.-.77*contact.b));
        float ice = max(smoothstep(.36,.445,altitude+.045*tooth), smoothstep(.91,.98,abs(normalize(p).y)));
        ice = max(ice,1.-smoothstep(-.87,-.84,normalize(p).y));
        ice = max(ice,smoothstep(.87,.96,map.b));
        ice *= 1.-contact.b;
        land = mix(land,vec3(.99,.975,.91),ice);
        float beach = 1.-smoothstep(.44,.79,coast);
        float sand = max(beach,smoothstep(.37,.5,map.b)*(1.-smoothstep(.65,.76,map.b)))
          * (1.-ice) * (1.-smoothstep(.20,.33,altitude));
        float wind = dot(p,vec3(6.,23.,-11.))+pigment*4.5;
        float ridges = sin(wind+.52*sin(wind))+.29*sin(wind*2.+tooth);
        vec3 sandColor = mix(vec3(.91,.70,.45),vec3(1.,.89,.66),smoothstep(.44,.66,coast));
        land = mix(land,mix(sandColor,vec3(.77,.92,1.),ice),beach);
        land += .055*(pigment-.5)+.032*tooth;
        land += sand*(.04*ridges*detail+.046*tooth)*vec3(.55,.87,1.);
        float wave = sin(dot(p,vec3(11.,18.,22.))+time*1.2+pigment*12.);
        vec3 sea = mix(vec3(.48,.85,.83),vec3(.12,.64,.73),smoothstep(0.,.39,depth));
        sea = mix(sea,vec3(.075,.355,.595),smoothstep(.31,1.,depth));
        sea += .015*wave*detail + .067*(pigment-.5);
        sea += .10*detail*smoothstep(.91,1.,wave)*smoothstep(.64,.78,pigment+tooth*.16);
        float foam = 1.-smoothstep(.0,.045,abs(coast-.372-.012*wave));
        sea = mix(sea,vec3(.99,1.,.96),foam*.35*detail);
        float bank = 1.-map.a;
        float current = sin(time*2.3+pigment*5.+dot(p,vec3(-16.,-23.,12.)));
        vec3 stream = mix(vec3(.37,.83,.77),vec3(.055,.55,.68),smoothstep(.16,.47,bank));
        stream += .135*smoothstep(.81,1.,current)*detail*(.5+tooth);
        land = mix(land,vec3(.44,.68,.38),.72*smoothstep(.006,.095,bank));
        land = mix(land,stream,smoothstep(.13,.25,bank));
        float gorge = smoothstep(.035,.31,contact.r);
        land = mix(land,vec3(.33,.55,.26),.69*gorge*(1.-smoothstep(.27,.57,contact.r)));
        vec3 channel = mix(vec3(.36,.79,.75),vec3(.105,.56,.65),smoothstep(.27,.97,contact.r));
        channel += .025*current*detail+.067*(pigment-.5);
        land = mix(land,channel,smoothstep(.28,.54,contact.r));
        vec3 col = mix(sea,land,smoothstep(.38,.43,coast));
        col=paintedSurface(col,p,map,altitude,detail,sand,ice,time,bank);
        vec3 norm = normalize(mix(n,normalize(cameraPosition-eye),smoothstep(.993,.999,abs(normalize(p).y))));
        float light = dot(norm,normalize(vec3(-.62,.84,.25)));
        col *= mix(vec3(.54,.62,.76),vec3(1.08,1.04,.99),smoothstep(-.35,1.,light));
        col *= mix(vec3(.64,.72,.81),vec3(1.),getShadowMask());
        float shade = smoothstep(.58,.87,noise(p*.91+vec3(time*.033,0.,0.)));
        col *= 1.-.07*shade;
        float rim = 1.-max(0.,dot(normalize(eye),norm));
        col = mix(col,vec3(.89,.94,.92),.58*rim*rim);
        float night = 0.;
        if (dot(solar,solar) > .5) {
          float sun = dot(normalize(p),solar);
          night = 1.-smoothstep(-.22,.18,sun);
          float dusk = 1.-smoothstep(.0,.31,abs(sun));
          col = mix(col, col*vec3(.28,.38,.62)+vec3(.035,.05,.115),night);
          col += vec3(.15,.058,.014)*dusk;
          // The explorer stays above the origin in Explore. Light the actual
          // painted surface, including waves, without adding scene-wide lights.
          if (headlights.z > 0.) {
            vec2 offset = (cameraPosition-eye).xz;
            float ahead = dot(offset,headlights.xy);
            float side = abs(dot(offset,vec2(-headlights.y,headlights.x)));
            float reach = smoothstep(.19,.48,ahead)*(1.-smoothstep(.6,2.35,ahead));
            float width = .14+.36*max(ahead,0.);
            float beam = 1.-smoothstep(.06,1.,abs(side-.14)/width);
            col += (col+vec3(.32,.23,.08))*vec3(1.12,.95,.44)*beam*reach*headlights.z;
          }
        }
        // Shade only terrain seen through the cloud layer. Peaks and the
        // separately rendered explorer, trees and landmarks stay in front.
        if (mountainMist > 0. && altitude < .64 && coast > .38) {
          vec3 ray = normalize(eye) * mat3(modelMatrix);
          float b = dot(p,ray);
          float r = ${radius.toFixed(2)} + .64;
          vec3 cloud = p + ray * (sqrt(max(0.,b*b + r*r - dot(p,p))) - b);
          float range = length((cameraPosition-eye).xz);
          float veil = smoothstep(.65,1.45,range)*(1.-smoothstep(2.3,4.,range))
                     * (1.-smoothstep(.35,.64,altitude))*smoothstep(.38,.65,coast);
          vec3 q = cloud*vec3(1.6,3.6,1.45) + vec3(0.,0.,time*.075);
          float billow = .63*noise(q)+.26*noise(q*2.5+time*.024)+.11*noise(q*6.);
          float density = smoothstep(.39,.73,billow);
          vec3 tint = mix(vec3(.94,.96,1.),vec3(.49,.58,.76),night);
          col = mix(col,tint,.53*mountainMist*veil*density);
        }
        if (borders > 0.) {
          vec2 print = boundaryInk(st);
          float landInk = smoothstep(.38,.48,map.r);
          float coastInk = 1.-smoothstep(.0,.12,abs(map.r-.405));
          float line = max(.55*coastInk,landInk*max(.76*print.r,.94*print.g));
          vec3 stroke = mix(vec3(.24,.19,.16),vec3(.99,.88,.63),night);
          col = mix(col,stroke,min(line,.95)*borders);
        }
        gl_FragColor = vec4(col,1.);
      }`,
  })
  // Cull whole patches outside the phone frustum without duplicating the
  // shared positions or introducing different normals at patch boundaries.
  const mesh = new T.Group()
  const patches: {piece:T.Mesh, near:T.BufferAttribute, far:T.BufferAttribute}[] = []
  const index = geometry.getIndex()!
  const span = 32
  for (let row = 0; row < rows; row += span) {
    for (let col = 0; col < columns; col += span) {
      const indices = []
      for (let y = row; y < row+span; y++) {
        const count = y === 0 || y === rows-1 ? 3 : 6
        const start = Math.max(0, (y*6-3)*columns) + col*count
        for (let i = start; i < start+span*count; i++) indices.push(index.getX(i))
      }
      const tile = new T.BufferGeometry()
      for (const key of ['position','uv','normal','groundCover']) tile.setAttribute(key,geometry.attributes[key])
      tile.setIndex(indices)
      const center = new T.Vector3().fromBufferAttribute(positions,(row+span/2)*(columns+1)+col+span/2)
      let size = 0
      for (const i of indices) size = Math.max(size,vertex.fromBufferAttribute(positions,i).distanceTo(center))
      tile.boundingSphere = new T.Sphere(center,size)
      const piece = new T.Mesh(tile,material)
      piece.receiveShadow = true
      const coarse = []
      for (let j = row; j < row+span; j+=2) {
        for (let i = col; i < col+span; i+=2) {
          const b = j*(columns+1)+i, c = b+2*(columns+1)
          if (j !== 0) coarse.push(b+2,b,c+2)
          if (j !== rows-2) coarse.push(b,c,c+2)
        }
      }
      patches.push({piece,near:tile.getIndex()!,far:new T.Uint32BufferAttribute(coarse,1)})
      mesh.add(piece)
    }
  }
  function cull(eye: T.Vector3, wide: boolean, lowPower: boolean) {
    // A summit can be visible beyond the sea-level horizon.
    const limit = Math.acos(radius/eye.length()) + Math.acos(radius/(radius+earth.summit))
    for (const {piece,near,far} of patches) {
      const {center,radius: extent} = piece.geometry.boundingSphere!
      piece.visible = center.angleTo(eye) <= limit + Math.asin(extent/radius)
      piece.geometry.setIndex(wide ? far : near)
      piece.receiveShadow = !wide && !lowPower
    }
  }
  return { mesh, sample, time, cull, loadMaterials, borders, solar, headlights, mountainMist }
}

export type Surface = Awaited<ReturnType<typeof surface>>
