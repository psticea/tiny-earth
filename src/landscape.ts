import { MathUtils, Vector3 } from 'three'
import { frame, normal } from './travel.ts'
import { animals, earth, homes, landmarks } from './world.ts'

const { smoothstep, lerp } = MathUtils
const { radius } = earth

// Sculpt in the same east/south tangent coordinates used to orient the GLBs.
// The water mask and land height are interpolated on the same triangles.
export function shapeLandscape(heights: Float32Array, columns: number, rows: number) {
  const relief = new Float32Array(heights.length * 3)
  const local = new Vector3()
  const stride = columns+1
  // Southern Alps follow the South Island diagonally. Taper to the existing
  // shoreline instead of widening the island or covering Cook Strait.
  for (let j=Math.floor(131*rows/180);j<=137*rows/180;j++) {
    const lat=90-j*180/rows
    for (let i=Math.floor(346*columns/360);i<=355*columns/360;i++) {
      const k=j*stride+i
      const lon=i*360/columns-180
      const across=lon-(170.4+1.24*(lat+43.65))
      const along=lat+43.65
      const crest=.25+.14*Math.exp(-along*along/.85)+.035*Math.cos(along*5)
      heights[k]+=crest*Math.exp(-across*across/.94-along*along/5)*smoothstep(heights[k],.005,.05)
    }
  }
  // Ease the soil under buildings and animal clearings without extending the coast.
  for (const site of [...animals,...homes]) {
    const house='city' in site
    if (!house && !['elephant','bison','bear','kiwi','beaver','muskox','camel','giraffe','puffin','orangutan','capybara'].includes(site.name)) continue
    const size=house ? site.clearance-.15 : site.height
    const u=Math.round((site.lon+180)/360*columns), v=Math.round((90-site.lat)/180*rows)
    const base=heights[v*stride+u]
    const inverse=frame(site.lat,site.lon,-site.rotation).invert()
    const extent=Math.ceil(size*1.5*rows/(Math.PI*radius))
    const dx=Math.ceil(extent/Math.cos(MathUtils.degToRad(site.lat)))
    for (let j=v-extent;j<=v+extent;j++) {
      for (let i=u-dx;i<=u+dx;i++) {
        const k=j*stride+i
        if (heights[k]===0) continue
        local.copy(normal(90-j/rows*180,i/columns*360-180)).applyQuaternion(inverse).multiplyScalar(radius)
        const {x,z}=local
        const falloff=1-smoothstep(Math.hypot(house ? x : x*1.5,z)/size,house ? .96 : .7,1.36)
        heights[k]=lerp(heights[k],base+(x*x+z*z)/(2*radius),falloff*smoothstep(heights[k],0,.018))
      }
    }
  }
  for (const site of landmarks) {
    const {lat,lon,name,clearance} = site
    // The cottage sits directly on the flat sea ice. Don't paint a land bank across the pole.
    if (name==='tower'||name==='santa') continue
    const fall=name==='niagara'||name==='victoria'
    const coastal=name==='liberty'||name==='sugarloaf'||name==='bridge'||name==='sydney'
    const volcanic=name==='fuji'||name==='uluru'||name==='machu'||name==='torres'
    const narrow=name==='torres'||name==='borobudur'||name==='castillo'||name==='colosseum'||name==='gastown'||name==='angkor'
    const inverse=frame(lat,lon,-site.rotation).invert()
    const u=(lon+180)/360*columns, v=(90-lat)/180*rows
    const center=Math.round(v)*stride+Math.round(u)
    const floor=fall ? .035 : coastal ? .006 : Math.min(heights[center],volcanic ? .21 : .16)
    const range=fall?2.55:clearance+.45
    const dy=Math.ceil(rows*range/Math.PI/radius)+1
    const dx=Math.ceil(dy/Math.cos(MathUtils.degToRad(lat)))
    for(let j=Math.floor(v)-dy;j<=Math.ceil(v)+dy;j++) {
      for(let i=Math.floor(u)-dx;i<=Math.ceil(u)+dx;i++) {
        const k=j*stride+i
        local.copy(normal(90-j/rows*180,i/columns*360-180)).applyQuaternion(inverse).multiplyScalar(radius)
        const {x,z}=local
        const d=Math.hypot(x,z)
        if (d>=range) continue
        const waviness=.04*Math.sin(13*x+5*z)*Math.cos(9*z)
        const curvature=(x*x+z*z)/(2*radius)
        if (!fall) {
          // Bring earth up to the model's edge, then feather into the slope.
          const r=d/(clearance-.12)
          const influence=(1-smoothstep(r+waviness,.72,1.4))*(narrow ? smoothstep(heights[k],0,.022) : 1)
          const rim=smoothstep(r,.06,.68)*(1-smoothstep(r,.8,1.35))
          const lift=site.rise*(coastal ? 0 : volcanic ? .126 : .09)
          const bank=lift*rim*(1+waviness*3)
          heights[k]=lerp(heights[k],floor+curvature+bank,influence)
          if (name==='bridge') {
            // A real opening between the two banks, not a blue plinth.
            const shore=smoothstep(Math.abs(x)+waviness,.32,.54)*(1-smoothstep(d,.48,.86))
              *(1-smoothstep(Math.abs(z),.09,.35))
            heights[k]+=shore*.125
            relief[k*3+1]=shore
            relief[k*3]=smoothstep(d,.045,.18)*(1-smoothstep(Math.abs(x),.28,.38))*(1-smoothstep(Math.abs(z),.31,.5))
          } else if (name==='sydney') {
            const wharf=1-smoothstep(Math.max(Math.abs(x)/.49,Math.abs(z)/.3)+waviness,.76,1.13)
            heights[k]+=wharf*.034
            relief[k*3+1]=wharf*.86
          }
          if (!coastal && !narrow) relief[k*3+1]=Math.max(relief[k*3+1],influence)
          relief[k*3+2]=Math.max(relief[k*3+2],influence)
          continue
        }
        const north=name==='niagara'
        const crest=north ? .25 : .22
        const reach=north?1.32:1.8
        const upstream=z<0
        const along=Math.max(0,Math.abs(z)-crest)
        const bend=(north ? -.25 : .24)*Math.sin(along*3.7)*Math.min(1,along*2)
        const centerline=upstream ? bend : -bend
        const lateral=Math.abs(x-centerline)
        const halfWidth=(north ? .185 : .158)+.02*Math.sin(9*z)+.04*smoothstep(along,.48,.9)
        const bank=smoothstep(lateral,halfWidth*.8,halfWidth+.15)
        const edge=1-smoothstep(along,reach-.42,reach)
        const poolX=north ? -.2 : .26
        const poolZ=(reach+crest-.3)*(upstream?-1:1)
        const pool=Math.hypot((x-(upstream?-poolX:poolX))*.82,z-poolZ)
        const basin=1-smoothstep(pool+waviness,.19,.35)
        const water=Math.max(basin,(1-smoothstep(lateral,halfWidth-.052,halfWidth+.063))*edge)*
          smoothstep(Math.abs(z),.055,.19)
        const plateau=1-smoothstep(-z,reach+crest+.02,reach+crest+.47)
        const ledge=1-smoothstep(z,-crest+.035,-.105)
        const ridge=1-smoothstep(lateral+waviness,halfWidth+.11,1.05)
        const rise=ledge*plateau*Math.max(ridge,1-smoothstep(pool,.25,.56))
        const valley=1-smoothstep(lateral+waviness,.24,.66)
        const mass=1-smoothstep(d,.15,.85)
        const flow=upstream ? rise : valley*edge
        const base=lerp(heights[k],floor+.012+(upstream ? .021 : -.009)*along,Math.max(mass,flow,water))
        const cliffs=bank*(.1+waviness)*ridge*edge*smoothstep(d,.09,.31)
        heights[k]=Math.min(.96,base+site.rise*(rise*.80+cliffs))
        relief[k*3]=water
        const watershed=(1-smoothstep(lateral,.84,1.24))*(1-smoothstep(along,reach+.12,reach+.4))
        relief[k*3+1]=Math.max(flow,mass,water,watershed)
        relief[k*3+2]=Math.max(rise,water,cliffs*4)
      }
    }
  }
  return relief
}
