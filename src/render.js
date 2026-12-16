import { T, V, clamp, sin, cos } from './geom.js';
import panorama from '../art/panorama.webp';

export const W = {
  cut: { value: 0 },
  time: { value: 0 },
  pano: { value: null },
  dusk: { value: 0 },
  dark: { value: 0 },
  litP: { value: V() },
  litC: { value: V() },
  sparkP: { value: V() },
  sparkC: { value: V() },
  burst: { value: 0 },
  zoom: { value: 0 },
  wound: { value: 0 },
  flash: { value: 0 },
  mono: { value: 0 },
  freeze: { value: 0 },
  beat: { value: 0 },
  ember: { value: 0 },
  fracture: { value: 0 },
  tempo: { value: 0 },
  refraction: { value: 0 },
  pulse: { value: V() },
  sceneZ: { value: 0 },
};
export const uniforms = `
uniform sampler2D pano;
uniform float time,dusk,dark,sceneZ,cut,freeze,ember;
uniform vec3 litP,litC,sparkP,sparkC;
const float PI=3.14159265359;
const vec3 SUN=vec3(-0.46077,0.06595,-0.88506);
vec2 skyuv(vec3 d){return vec2(.5+atan(d.x,-d.z)*.15915494,.5+asin(clamp(d.y,-1.,1.))*.318309886);}
vec3 grade(vec3 x){
 vec3 h=mix(x,vec3(x.r*.59+x.b*.05,x.g*.385,x.b*.86),dusk);
 h=mix(h,vec3(.126,.384,.67)*dot(x,vec3(.299,.51,.19)),freeze*.91);
 return mix(h,vec3(x.r*.91+x.g*.452,x.g*.288,x.b*.329),ember);
}
vec3 mist(vec3 rgb,vec3 rel){
 float r=length(rel);vec3 d=rel/max(.001,r);
 float k=smoothstep(7.,153.,r);
 k=max(k,clamp((r-11.)*.004,0.,.6));
 float f=pow(max(dot(d,SUN),0.),7.);
 vec3 fog=grade(mix(vec3(.16,.338,.64),vec3(1.06,.65,.46),f));
 return mix(rgb,fog*(1.-dark*.92),k*.958);
}
vec3 localLight(vec3 L,vec3 energy,vec3 N,vec3 V){float r=max(.0001,dot(L,L));vec3 d=L*inversesqrt(r);float a=.18+.74*max(dot(d,N),0.)+pow(max(dot(normalize(V+d),N),.0),25.)*1.7;return a*energy/(1.+r*.69);}
float hash12(vec2 v){vec3 p=fract(vec3(v.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
`;
const modelVert = `attribute vec3 tint,coat;
varying vec3 wP,wN,vColor,vCoat,localP;
void main(){
 localP=position;vec4 p=vec4(position,1.);vec3 n=normal;
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
 #endif
 p=modelMatrix*p;wP=p.xyz;wN=normalize(mat3(modelMatrix)*n);vColor=tint;vCoat=coat;
 gl_Position=projectionMatrix*viewMatrix*p;
}`;
const modelFrag =
  uniforms +
  `
varying vec3 wP,wN,vColor,vCoat,localP;
uniform float injured,actor,ghost,celestial;uniform vec3 dye;
void main(){
 if(cut>.0&&actor<.1&&length(wP-cameraPosition)<cut)discard;
 if(actor>.1&&actor<.613&&length(wP-cameraPosition)<2.027)discard;
 vec3 N=normalize(wN)*(gl_FrontFacing?1.:-1.);
 vec3 V=normalize(cameraPosition-wP), R=reflect(-V,N);
 float nv=clamp(dot(N,V),0.,1.);float F=pow(1.-nv,3.8);
 float m=vCoat.x,rough=max(.05,vCoat.y);vec3 albedo=vColor*dye;
 vec3 x=vec3(0.);
 if(vCoat.z>.05){
  x=albedo*(vCoat.z+F*.24)*(1.-dark*(1.-actor)*.82);
 }else{
  vec3 key=normalize(vec3(-.6,.74,-.49));
  vec3 fill=normalize(vec3(.76,.38,.61));
  float nl=dot(N,key);
  vec3 light=mix(vec3(.105,.16,.255),vec3(.47,.67,.95),N.y*.5+.5);
  light+=vec3(1.52,1.04,.725)*max(.0,nl)+vec3(.17,.39,.67)*max(dot(N,fill),0.);
  light+=vec3(.35,.23,.17)*max(.0,-N.y)*smoothstep(.2,1.,abs(N.x));
  vec3 base=albedo*light*(1.-m*.78);
  vec3 spec=mix(vec3(.052),albedo,m);
  vec3 fres=spec*(1.-F)+vec3(.99)*F;
  vec3 env=textureLod(pano,skyuv(R),1.7+rough*6.6).rgb;
  env=mix(env,vec3(.047,.082,.135)*(1.+R.y*.73),smoothstep(-.02,.37,-R.y));
  env+=vec3(.94,.77,.5)*(.54*(1.-smoothstep(.0,.31,abs(R.y)))*(.51+.45*sin(13.*R.z+9.*R.x)));
  env+=vec3(.33,.7,1.)*pow(max(0.,R.y),6.)*.97;
  float rim=pow(max(.0,dot(-V,normalize(vec3(.7,.4,-.79)))),3.);
  float sh=2./(rough*rough+.006);
  env+=vec3(1.,.85,.53)*(8.*pow(max(dot(R,key),0.),sh)+2.5*pow(max(0.,dot(R,SUN)),sh*.67));
  env+=vec3(.36,.88,1.)*pow(max(dot(R,fill),0.),sh*1.3)*3.2;
  env+=vec3(1.,.64,.38)*.63*pow(max(.0,1.-abs(R.y-.45)),24.);
  x=base*.66+fres*env*(.78-rough*.39)+vec3(.24,.62,1.2)*F*(.14+rim*.44)+vec3(.7,.35,.11)*F*max(.0,nl);
  x=mix(grade(x),x,actor*.75)*(1.-dark*(.952-actor*.52));
  vec3 gl=localLight(litP-wP,litC,N,V)+localLight(sparkP-wP,sparkC,N,V);
  x+=gl*(.13+albedo*.30+F*.15);
 }
 if(celestial>.1&&vCoat.z<.01){
  vec3 p=localP;float a=atan(p.y,abs(p.x));
  float caustic=.5+.24*sin(11.*p.z+3.*sin(p.x*3.3+p.y*6.0+time*.85))+.24*cos(8.*a+sin(p.z*6.2+time*.45)*2.-time*.94);
  float caustic2=abs(sin(11.*a+7.*p.z+1.52*sin(p.z*8.2+time*.72)+time*1.71));
  float stripe=1.-smoothstep(.005,.17,abs(caustic2-.44));
  vec3 water=mix(vec3(.005,.029,.223),vec3(.005,.41,.7),caustic);
  x=x*(.45+.37*caustic)+water*(.55+.19*p.y)+vec3(.07,.55,.83)*stripe*(.035+.264*pow(caustic,4.));
  x+=vec3(.5,1.2,1.4)*pow(1.-nv,1.98)*.63+vec3(.08,.14,.26)*pow(max(0.,.3+a),1.71);
 }
 if(celestial>1.5){x=vec3(1.17*x.b+.367*x.r,.735*x.g+.162*x.b,.072*x.b+.087*x.r);}
 if(actor>.99)x+=vec3(.06,.68,1.46)*pow(1.-nv,2.)*freeze;
 x=mix(x,vec3(.357,1.22,1.82),ghost*clamp(F+.098,.0,1.));
 x=mix(x,vec3(1.63,.86,.64),injured*.504)+vec3(.37,.21,.01)*F*injured;
 gl_FragColor=vec4(mist(x,wP-cameraPosition),1.);
}`;
export function coat(actor = 0) {
  return new T.ShaderMaterial({
    vertexShader: modelVert,
    fragmentShader: modelFrag,
    side: T.DoubleSide,
    uniforms: {
      ...W,
      injured: { value: 0 },
      actor: { value: actor },
      celestial: { value: 0 },
      ghost: { value: 0 },
      dye: { value: V(1, 1, 1) },
    },
  });
}
export const standard = coat(0);
const screenV = `varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const first = `varying vec2 uv0;uniform vec2 texel;uniform sampler2D src;uniform float pre;
void main(){vec2 v=texel*.67;vec4 s=(texture2D(src,uv0+v)+texture2D(src,uv0-v)+texture2D(src,uv0+vec2(-v.x,v.y))+texture2D(src,uv0+vec2(v.x,-v.y)))*.25;
float l=max(max(s.x,s.y),s.z);vec3 p=min(s.xyz,vec3(9.));p*=mix(1.,.87*smoothstep(.67,1.7,l)+.09*smoothstep(.38,1.2,l),pre);gl_FragColor=vec4(p,1.);}`;
const blur = `varying vec2 uv0;uniform sampler2D src;uniform vec2 texel;void main(){vec2 a=1.384615*texel,b=3.230769*texel;
vec3 s=texture2D(src,uv0).rgb*.227027;
s+=(texture2D(src,uv0-a).rgb+texture2D(src,uv0+a).rgb)*.316216;
s+=(texture2D(src,uv0-b).rgb+texture2D(src,uv0+b).rgb)*.070270;gl_FragColor=vec4(s,1.);}`;
const compose = `varying vec2 uv0;
uniform sampler2D src,bloomA,bloomB,bloomC,bloomD;uniform vec2 texel;
uniform float time,burst,zoom,wound,flash,mono,freeze,ember,fracture,tempo,refraction,beat;
vec3 tonemap(vec3 col){col=max(col,vec3(.0));return min(col,vec3(.68))+vec3(.32)*(1.-exp(-max(vec3(0.),col-.68)*2.8));}
float rand(vec2 p){vec3 b=fract(p.xyx*.1031);b+=dot(b,b.yzx+33.33);return fract((b.x+b.y)*b.z);}
void main(){vec2 p=uv0-.5;float r=dot(p,p);vec2 uv=uv0;float f=smoothstep(.0,.52,r);

 vec2 normal=vec2(.347,.938); float slice=dot(p,normal)+.03;
 float edge=fracture*.025;
 if(fracture>.001){uv+=sign(slice)*vec2(.91,-.49)*edge;}
 vec2 iso=p*vec2(texel.y/texel.x,1.);float d=length(iso);
 if(refraction>.001){
  float offset=d-refraction*.85;
  uv+=p*.097*(1.-smoothstep(.0,.139,abs(offset)))*(1.-refraction);
 }
 vec2 dr=(.0018+.016*burst+freeze*.004)*p*f;
 vec3 c=texture2D(src,uv).rgb;
 c.r=texture2D(src,uv-dr).r;c.b=texture2D(src,uv+dr).b;
 if(zoom>.001){vec3 d=vec3(0.);for(int i=1;i<=6;i++){d+=texture2D(src,uv-p*(.024*float(i)*zoom*clamp(r*5.,.0,1.))).rgb;}c=mix(c,d/6.,min(.82,zoom));}
 vec3 b=texture2D(bloomA,uv).xyz*.36+texture2D(bloomB,uv).xyz*.39+texture2D(bloomC,uv).xyz*.48+texture2D(bloomD,uv).xyz*.56;
 c+=b*.31;
 c*=1.-r*.43-f*.12;

 if(beat>.001){
   float k=smoothstep(.019,.38,r);
   float focusLines=smoothstep(.86,1.,rand(vec2(floor(atan(iso.x,iso.y)*97.),1.1)));
   float luma=dot(c,vec3(.23,.67,.1));
   c=mix(c,vec3(1.,.789,.423)*luma*.46,beat*k*.87);
   c+=beat*vec3(.974,.616,.144)*(.197*f+focusLines*k*.46);
 }
 if(freeze>.001||burst>.001){
  float ang=atan(iso.y,iso.x);
  float spoke=floor(ang*149.);
  float jitter=rand(vec2(spoke,35.1));
  float trails=smoothstep(.22,.84,d)*smoothstep(.66,1.,jitter)*smoothstep(.1,1.,fract(d*1.45+jitter-tempo*(.41+2.8*burst)));
  c*=1.-smoothstep(.145,.59,r)*freeze*.561;
  c+=vec3(.089,.579,.894)*(freeze*(.096*f+trails*1.141)+burst*trails*.892);
 }
 if(fracture>.001){
  float crack=pow(max(0.,1.-abs(slice)*12.),4.)*.52+2.*(1.-smoothstep(.002,.007,abs(slice)));
  c=mix(c,c*vec3(.36,.05,.681),.41*fracture)+fracture*(vec3(1.56,.66,2.1)*crack);
 }
 c=tonemap(c*.935);
 c=mix( vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.07);
 c=mix(c,vec3(.79,.91,1.)-vec3(.72,.27,.13)*clamp(vec3(length(c)*1.8),0.,1.),mono);
 c+=vec3(.92,.012,.021)*wound*f+vec3(.87,.94,1.)*flash;
 vec3 s=pow(max(vec3(.0001),c-.002),vec3(.485));
 s+=(rand(gl_FragCoord.xy+fract(time*.118))-.5)*.011;gl_FragColor=vec4(s,1.);
}`;
export async function createRenderer(canvas) {
  const gl = new T.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  gl.autoClear = true;
  gl.setClearColor(0x446582);
  gl.info.autoReset = false;
  const isHDR =
    gl.extensions.has('EXT_color_buffer_float') || gl.extensions.has('EXT_color_buffer_half_float');
  const type = isHDR ? T.HalfFloatType : T.UnsignedByteType;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(49, 1, 0.075, 530);
  const tex = await new T.TextureLoader().loadAsync(panorama);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  W.pano.value = tex;
  const sky = new T.Mesh(
    new T.SphereGeometry(20, 36, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthTest: false,
      depthWrite: false,
      uniforms: W,
      vertexShader: `varying vec3 wD;void main(){wD=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w*.999;}`,
      fragmentShader:
        uniforms +
        `varying vec3 wD;void main(){vec3 d=normalize(wD);vec3 col=textureLod(pano,skyuv(d),0.).rgb;
 float s=dot(d,SUN);col+=vec3(1.3,.87,.4)*(pow(max(0.,s),360.)*.42+pow(max(0.,s),2460.)*1.85);
 col=grade(col)*vec3(.885,.936,1.)*(1.-dark*.977);
 float st=hash12(floor(skyuv(d)*vec2(1450.,865.)));
 vec2 pt=fract(skyuv(d)*vec2(1450.,865.))-.5;
 float lum=pow(max(0.,1.-length(pt)*2.),2.15)*step(.991,st);
 col+=lum*(.13+dark*.49+dusk*.24)*vec3(.53,.86,1.37)*smoothstep(-.024,.28,d.y);gl_FragColor=vec4(col,1.);}`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -200;
  scene.add(sky);
  const target = new T.WebGLRenderTarget(1, 1, { type, depthBuffer: true, samples: 2 });
  const fs = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const make = (f) =>
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      vertexShader: screenV,
      fragmentShader: f,
      uniforms: {
        ...W,
        src: { value: null },
        texel: { value: new T.Vector2() },
        pre: { value: 0 },
        bloomA: { value: null },
        bloomB: { value: null },
        bloomC: { value: null },
        bloomD: { value: null },
      },
    });
  const down = make(first),
    gaussian = make(blur),
    merge = make(compose);
  const pass = new T.Mesh(new T.PlaneGeometry(2, 2), down);
  pass.frustumCulled = false;
  fs.add(pass);
  const chain = Array.from({ length: 4 }, () =>
    [0, 1].map(() => new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false })),
  );
  let high = true,
    scale = 1,
    width = 1,
    height = 1;
  function resize(hi = high, q = scale) {
    high = hi;
    scale = q;
    let w = innerWidth,
      h = innerHeight;
    let ds =
      Math.min(
        devicePixelRatio || 1,
        Math.sqrt((hi ? 2400000 : 920000) / (w * h)),
        (hi ? 2200 : 1350) / Math.max(w, h),
      ) * q;
    width = Math.max(2, 2 * Math.round((w * ds) / 2));
    height = Math.max(2, 2 * Math.round((h * ds) / 2));
    gl.setSize(width, height, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    let nSamples = hi ? 2 : 0;
    if (target.samples !== nSamples) {
      target.dispose();
      target.samples = nSamples;
    }
    target.setSize(width, height);
    for (let k = 0; k < chain.length; k++) {
      let size = (hi ? 2 : 3) * 2 ** k;
      for (let u of chain[k]) u.setSize(Math.ceil(width / size), Math.ceil(height / size));
      merge.uniforms['bloom' + 'ABCD'[k]].value = chain[k][0].texture;
    }
    merge.uniforms.texel.value.set(1 / width, 1 / height);
  }
  resize();
  function step(src, mat, t, x = 1, y = 1) {
    pass.material = mat;
    mat.uniforms.src.value = src.texture;
    mat.uniforms.texel.value.set(x / src.width, y / src.height);
    gl.setRenderTarget(t);
    gl.render(fs, ortho);
  }
  function render() {
    gl.info.reset();
    gl.setRenderTarget(target);
    gl.render(scene, cam);
    let src = target;
    for (let i = 0; i < chain.length; i++) {
      let [u, v] = chain[i];
      down.uniforms.pre.value = i ? 0 : 1;
      step(src, down, u);
      if (high || i !== 0) {
        step(u, gaussian, v, 1, 0);
        step(v, gaussian, u, 0, 1);
      }
      src = u;
    }
    step(target, merge, null);
  }
  return {
    scene,
    cam,
    gl,
    resize,
    render,
    isHDR,
    get stats() {
      return [width, height, gl.info.render.calls, gl.info.render.triangles];
    },
  };
}
