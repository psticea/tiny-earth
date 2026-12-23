import type { Vector3 } from 'three'
import { earth } from './world.ts'

// Share the broad open-water light with the rig, not the terrain or camera.
export function swellAt(n:Vector3,time:number) {
  return Math.sin(earth.radius*(-1.7*n.x+2.4*n.y+1.9*n.z)+time*1.12)
}

export const materialShader = /* glsl */ `
  uniform sampler2D brushMap;
  uniform sampler2D tidePool;
  uniform float closeStrength;
  uniform float pullback;

  vec3 paintedSurface(vec3 col, vec3 p, vec4 atlasData, float altitude,
                      float detail, float sand, float ice, float time, float river) {
    // Skip the three filtered reads together as the camera pulls out to the globe.
    float reach = 1.-smoothstep(16.,22.,length(cameraPosition)-pullback);
    if (reach <= 0.) return col;
    float range = length(eye)-pullback;
    reach *= detail * (1.-smoothstep(7.2,10.8,range));
    float coast = atlasData.r;
    float aa = fwidth(coast);
    float stream = smoothstep(.13,.25,river);
    float water = max(stream,1.-smoothstep(.38,.43,coast));
    float swell = sin(dot(p,vec3(-4.,6.,5.)) + time*.83);
    float lap = sin(dot(p,vec3(8.,5.,-9.)) + time*1.67 + swell*1.4);

    // Planet-local projections have no longitude cut or pole. Only the water
    // drifts; freeze the substrate in the shallows where pebbles show through.
    vec3 uvw = p*.31 + vec3(swell,lap,-swell)*.009*(1.-smoothstep(.03,.17,coast));
    vec3 w = normalize(p);
    w *= w;
    w *= w;
    w *= w;
    w /= w.x+w.y+w.z;
    vec4 paint = texture2D(brushMap,uvw.zy+.27)*w.x
               + texture2D(brushMap,uvw.xz+.53)*w.y
               + texture2D(brushMap,uvw.xy)*w.z;
    if (paint.r == 0.) return col;
    vec3 stroke = 2.*(paint.rgb-vec3(128./255.));

    float rock = max(smoothstep(.19,.32,altitude),smoothstep(.65,.73,atlasData.b));
    vec3 soil = mix(vec3(.17,.142,.067)*stroke.g,vec3(.16,.15,.14)*stroke.b,rock);
    soil = mix(soil,vec3(.105,.14,.15)*stroke.r,sand);
    float drift = .73*stroke.r + .27*stroke.b;
    soil = mix(soil,vec3(.19,.15,.067)*min(0.,drift)+vec3(.063,.09,.14)*max(0.,drift),ice);
    float bank = smoothstep(.004,.052,river)*(1.-stream)*(1.-ice)*smoothstep(.67,.75,coast);
    vec3 ground = mix(col,vec3(.51,.325,.19)+.08*stroke.g,.82*bank);
    ground += (soil + bank*.12*stroke.b)*(1.-water);

    // Add finer, differently oriented marks only when a pixel resolves them.
    // Keep the original pool light, beach wash and river colours untouched.
    float nearLand=(1.-smoothstep(.005,.02,length(fwidth(p))))*
      smoothstep(.55,.82,coast)*(1.-smoothstep(.025,.14,river));
    if (nearLand>0.) {
      vec3 q=p*.83+vec3(.39,.11,.57);
      vec3 fine=texture2D(brushMap,q.yz).rgb*w.x
               +texture2D(brushMap,q.zx).rgb*w.y
               +texture2D(brushMap,q.yx).rgb*w.z;
      fine=2.*(fine-vec3(128./255.));
      float grain=mix(mix(fine.g,fine.b,rock),fine.r,sand);
      vec3 pigment=mix(vec3(.126,.14,.064),vec3(.14,.128,.11),max(sand,rock));
      vec3 marks=soil*.37+grain*pigment;
      ground+=nearLand*mix(marks,.065*fine.r*vec3(.84,.88,1.),ice);
    }

    // A translucent tongue of water runs over the darker wet strip. Keep it
    // tied to the atlas's sea level; filter its broken rim across steep banks.
    float shore = smoothstep(.326,.375,coast)*(1.-smoothstep(.5,.675,coast))*(1.-stream)*(1.-ice);
    float edge = coast-(.428+.047*lap+.014*swell+.024*stroke.b);
    float wash = 1.-smoothstep(-.043-.42*aa,.063+.42*aa,edge);
    vec3 wet = mix(vec3(.79,.59,.406),vec3(.94,.73,.5),smoothstep(.45,.63,coast));
    vec3 glass = mix(vec3(.49,.835,.81),vec3(.78,.83,.69),smoothstep(.36,.455,coast));
    vec3 beach = mix(wet,glass,wash)+.082*stroke.r+.13*stroke.b;
    float foam = (1.-smoothstep(.009,.044+.46*aa,abs(edge))) * min(1.,.087/max(.001,aa));
    beach = mix(beach,vec3(.996,1.,.925),foam*(.8+.14*swell+.18*stroke.g));
    ground = mix(ground,beach,shore);

    // The shell beds stay fixed to the sea floor, under the drifting glints.
    if (closeStrength>0. && coast>.055 && coast<.38) {
      float clear = smoothstep(.055,.17,coast)*(1.-smoothstep(.30,.38,coast))*(1.-stream)*(1.-ice);
      vec3 bed = p*.69;
      vec4 shells = texture2D(tidePool,bed.zy+.18)*w.x
                  + texture2D(tidePool,bed.xz+.39)*w.y
                  + texture2D(tidePool,bed.xy)*w.z;
      float nearness = 1.-smoothstep(6.9,8.65,range);
      ground += (shells.rgb-ground*shells.a)*closeStrength*nearness*clear*(.54+.05*lap);
    }
    float shelf = smoothstep(.13,.31,coast)*(1.-.38*stream);
    float roll = sin(dot(p,vec3(-1.7,2.4,1.9))+time*1.12);
    ground += (1.-smoothstep(.035,.2,coast))*vec3(.025,.055,.051)*roll;
    float pool = (paint.a-.56)*(.15+.076*lap);
    vec2 sunUV = (cameraPosition-eye).xz + vec2(.74,.52);
    float sun = 1.-smoothstep(.03,1.33,dot(sunUV,sunUV));
    float ripple = sin(dot(p,vec3(17.,-13.,27.))+time*1.5+2.7*swell);
    float glint = sun*smoothstep(-.25,.99,ripple)*smoothstep(-.6,.92,lap)*smoothstep(.52,.9,paint.a);
    float lace = smoothstep(.58,.99,abs(.56*ripple+.44*lap))*(1.-stream);
    ground += water*(1.-shore)*(vec3(.76,1.,.92)*(shelf*(pool+.136*stroke.b+.096*lace)+.09*pool)
              + vec3(1.,.94,.73)*glint*.27);
    return mix(col,ground,reach);
  }
`
