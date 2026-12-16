import { T, V, pi, tau, clamp, sm, sin, cos, abs, max, sqrt, D, sample, group, xy } from './geom.js';
import { W } from './render.js';
export const CY = 0x23dcff,
  BL = 0x356dff,
  MINT = 0x33ffce,
  AM = 0xffad28,
  RD = 0xff1c46,
  PURP = 0xcf31ff,
  WT = 0xd6fbff;
const color = (x) => new T.Color(x);
const quad = new T.PlaneGeometry(2, 2),
  wave = new T.PlaneGeometry(1, 1, 96, 5),
  tube = new T.PlaneGeometry(1, 1, 42, 16);
const globalVS = `varying vec2 q;uniform float t,w,clock;uniform vec4 props;`;
const globalFS =
  globalVS +
  `uniform vec3 colour;uniform float alpha;const float PI=3.14159265359;float s1(float r){return clamp(r,0.,1.);}
 float band(float x,float n){return 1.-smoothstep(0.,n,abs(x));}
 float sat(float x){return clamp(x,0.,1.);}float hash(float x){return fract(sin(x*78.233)*43758.5453);}
 float noise(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);float n=i.x+i.y*57.;return mix(mix(hash(n),hash(n+1.),f.x),mix(hash(n+57.),hash(n+58.),f.x),f.y);}
 `;
const flatVS = `void main(){q=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const faceVS = `void main(){q=2.*uv-1.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));gl_Position=projectionMatrix*p;}`;
const styles = {
  scar: [
    quad,
    flatVS,
    `
    float taper=max(0.,1.-q.x*q.x);float k=abs(q.y)/max(.02,taper);
    float f=band(k,.97)*.16+band(k,.274)*.552+band(k,.087)*1.374;
    f+=.66*band(k-.233,.018)*step(.32,noise(q*vec2(19.,8.)));
    vec3 c=colour*f+vec3(1.78)*band(k,.049)*taper;
    gl_FragColor=vec4(c*taper,alpha);`,
  ],
  glyph: [
    quad,
    flatVS,
    `
   float r=length(q),a=atan(q.y,q.x);float d=abs(fract(a*9.5493)-.5);
   float f=band(r-.861,.004)*1.46+.72*band(r-.874,.012)+.91*band(r-.731,.004)+.78*band(r-.935,.003);
   f+=band(d,.069)*(band(r-.793,.052)+band(r-.909,.018));
   float h=abs(fract(a*1.90986)-.5); float l=abs(fract((a+.19635)*1.27323954)-.5);
   f+=.76*band(h,.023)*band(r-.809,.172)+band(h+abs(r-.796)*.659,.073);
   f+=.83*band(abs(h)-.05+abs(r-.796)*.663,.012);
   f+=band(r-.617,.004)*step(.115,h)+.627*band(r-.651,.007)*step(.31,l);
   f+=.5*band(r-.573,.002)+.53*band(r-.955,.019)*step(.32,h);
   float hand=band(q.x,.006)*step(.083,q.y)*step(q.y,.716)+band(q.y+q.x*.477,.008)*step(.06,q.x)*step(q.x,.463);
   f+=props.x*(hand+band(r-.076,.011)+band(r-.098,.003)+.25*band(r-.25,.006));
   gl_FragColor=vec4(colour*(f+band(r-.85,.134)*.208),alpha);`,
  ],
  danger: [
    quad,
    flatVS,
    `
   float r=length(q),a=atan(q.y,q.x);float x=r-w;
   float edge=2.*band(x,.007)+.78*band(x,.019)+.52*band(x+.024,.003);
   float grid=.29*band(abs(fract(a*19.099)-.5)-fract(x*14.-clock*.89)*.5,.083);
   float stripes=.41*band(fract(x*13.-clock*.91),.19);
   gl_FragColor=vec4(colour*(edge+(grid+stripes+.139)*smoothstep(-.003,.023,x))*(1.-smoothstep(.98,1.,r)),alpha);`,
  ],
  jet: [
    tube,
    `void main(){q=uv;float a=6.283185*q.x;float r=.85+sin(q.y*16.-t*24.+a*3.)*.125;
    vec3 p=vec3(sin(a)*r,q.y,cos(a)*r);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    `float a=sin(18.85*q.x-16.*q.y+7.*t);float r=noise(vec2(q.x*64.+q.y*4.,q.y*6.-t*14.));
    float f=(.72+.97*r+.21*a)*(.58+pow(r,4.)*2.1);
    gl_FragColor=vec4(colour*f+vec3(.64,.87,1.)*pow(r,3.),alpha);`,
  ],
  orbit: [
    wave,
    `void main(){q=uv;float a=props.x*q.x+props.y;float r=props.z+(q.y-.5)*w;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(sin(a)*r,q.x,cos(a)*r,1.);}`,
    `float e=sin(q.x*PI);float h=band(q.y-.5,.5);gl_FragColor=vec4((colour*(h*1.81+.16)+vec3(.87)*pow(h,5.))*e,alpha);`,
  ],
  shadow: [quad, flatVS, `float f=max(.0,1.-dot(q,q));gl_FragColor=vec4(colour,alpha*f*f*f);`, true],
  glow: [
    quad,
    faceVS,
    `float d=length(q);float v=(1.-smoothstep(.0,1.,d));float e=pow(v,3.)*.53+pow(v,14.)*1.18;
    if(w>.0){e+=w*(band(q.x,.012)*(1.-abs(q.y))*.91+band(q.y,.017)*(1.-abs(q.x))*.86+band(q.y,.062)*v*.29);}
    gl_FragColor=vec4(colour*e,alpha);`,
  ],
  ring: [
    quad,
    flatVS,
    `float l=length(q);float a=atan(q.x,q.y);float r=l-.88;
    float v=(band(r,w)+band(r,w*3.)*.25)*1.23;
    if(props.x>0.){v+=.65*band(r+.062,.006)+.6*band(r+.136,.012)*(step(.36,fract(a*6.366+clock*.58)))+.6*band(r-.073,.006)*step(.1,sin(5.*a-clock*6.));}
    if(props.y>0.)v+=.63*band(r+.117,.006)+.2*band(r+.2,.024)+.4*pow(max(.0,l/.891),4.)*step(l,.89);
    if(props.z>0.)v+=.52*band(r-.04*sin(13.*a+time6)+.013*cos(34.*a),.05);
    gl_FragColor=vec4(colour*v,alpha);`.replace('time6', 'clock*6.'),
  ],
  lock: [
    quad,
    flatVS,
    `float l=length(q),a=atan(q.y,q.x)+clock*.392;float r=l-.83;
    float v=1.27*band(r,.019)+.67*band(r-.039,.01)+step(.85,cos(a*4.))*1.3*band(r-.093,.019);
    v+=.53*step(.4,cos(72.*a))*band(r+.076,.041);
    float x=abs(fract(1.91*a)-.5);v+=band(x*1.2-(l-.512)*2.33,.061)*step(.52,l)*step(l,.686);
    float b=band(abs(q.y),.023)*band(l-.82,.175)+band(abs(q.x),.023)*band(l-.82,.175);
    gl_FragColor=vec4(colour*(v+b),alpha);`,
  ],
  warn: [
    quad,
    flatVS,
    `float l=length(q);float a=atan(q.y,q.x);float r=l-.94;if(l>1.)discard;
    float v=band(r,.022)*2.+.54*band(r,.071)+.72*band(r+.067,.011)+.71*step(.5,sin(a*19.-clock*5.))*band(r+.116,.018);
    v+=band(l-.929*t,.017)*1.7+.2*band(l-.929*t,.121);
    v+=step(l,.94)*(.097+.12*t+pow(l,5.)*.24+.068*cos((l-clock)*23.));
    v+=.52*band(abs(q.x),.012)*band(r,.241)+.52*band(abs(q.y),.012)*band(r,.241);
    vec3 c=mix(colour,vec3(1.,.51,.12),smoothstep(.83,1.,t)*.47);
    gl_FragColor=vec4(c*v,alpha);`,
  ],
  warnline: [
    quad,
    flatVS,
    `float r=abs(q.x);float e=band(r-.924,.056)+.41*band(r-.89,.118)+band(r-t*.864,.044);
    float y=fract(q.y*5.6-clock*1.36);e+=band(y+.44*abs(q.x)-.755,.057)*.29+.14*t+.086;
    gl_FragColor=vec4(colour*e,alpha);`,
  ],
  blade: [
    wave,
    `void main(){q=uv;float d=q.x*2.-1.,k=max(.0,1.-d*d);float a=pow(k,.84);
  vec3 p=vec3(d,.164-.481*d*d-w*(1.-q.y)*a,-.18+.36*d*d+.237*(1.-q.y)*a);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    `float l=q.x*2.-1.,y=q.y;float h=pow(max(.0,1.-l*l),.363);float n=noise(vec2(q.x*14.+2.*clock,y*19.+sin(q.x*8.)-t*3.5));
    float mist=(.4+.91*n)*smoothstep(.0,.67,y);float line=band(y-.4,.027)*.39+band(y-.6,.073)*.5+band(y-.78,.122)*1.37+band(y-.9,.06)*1.06;
    vec3 c=colour*h*(.42*mist+line*1.08)+vec3(1.24,1.52,1.61)*band(y-.959,.109)*h;gl_FragColor=vec4(c,alpha);`,
  ],
  arc: [
    wave,
    `void main(){q=uv;float envelope=pow(max(0.,sin(q.x*3.141592)),.73);float r=1.-w*envelope*(1.-q.y);
    float a=(q.x-.5)*props.x+props.y;vec3 p=vec3(r*sin(a),r*cos(a),.065*sin(a*1.6)*envelope);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    `float y=q.y,x=q.x;float m=max(.0,sin(x*PI));float a=pow(m,.39)*smoothstep(.0,.75,y);float f=sin(y*39.+t*14.+x*14.+sin(x*21.));
    float k=.327+.119*f+band(y-.54,.027)*.45+band(y-.731,.069)*.3+band(y-.893,.074)*1.41;
    vec3 col=colour*vec3(.89,1.,1.18)*a*k+vec3(1.)*pow(m,.29)*band(y-.975,.084)*1.7;
    gl_FragColor=vec4(col,alpha);`,
  ],
  pillar: [
    tube,
    `void main(){q=uv;float a=q.x*6.2831853;float radius=1.-w*q.y;radius*=1.+props.x*.42*sin(6.*a+q.y*7.+t*7.)*sin(3.14159*q.y);
    vec3 p=vec3(sin(a)*radius,q.y,cos(a)*radius);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    `float l=abs(fract(q.x*8.-q.y*1.65-t*1.1)-.5);
    float v=.31+.49*noise(vec2(q.x*52.,q.y*4.-t*8.))+.25*noise(vec2(q.x*112.,q.y*9.-t*12.));
    v+=props.y*band(l,.062)*.6+props.z;
    float e=(1.-smoothstep(.68,1.,q.y))*(.61+.39*(1.-q.y))*(.36+.64*v);
    gl_FragColor=vec4(colour*e*e,alpha);`,
  ],
  tunnel: [
    tube,
    `void main(){q=uv;float a=q.x*6.2831853;float r=1.+q.y*.19;float y=1.7*q.y+.117*cos(3.*a+q.y+clock*4.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(r*sin(a),r*cos(a),y,1.);}`,
    `float v=noise(vec2(q.x*108.,q.y*5.-clock*12.));float b=smoothstep(.46,.91,v)*.65+.24;gl_FragColor=vec4(colour*b*(1.-q.y),alpha);`,
  ],
  ribbon: [
    null,
    `void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    `float a=smoothstep(.0,.92,q.x);float h=band(q.y-.5,.5);gl_FragColor=vec4((colour*(.54*h+.83*h*h)+vec3(.64)*pow(h,6.))*a,alpha);`,
  ],
  gleam: [
    quad,
    faceVS,
    `float r=length(q);float v=pow(max(.0,1.-r),2.);vec2 x=q;x.x*=.72;float i=pow(max(0.,1.-abs(x.y)*4.),6.3)*pow(1.-abs(q.x),1.71);gl_FragColor=vec4(colour*(.45*v+1.7*i),alpha);`,
  ],
};
export function effect(parent, key, hex = CY, opacity = 1, width = 0.025, props = [0, 0, 0, 0], geo = null) {
  const [g, vs, fs, sh] = styles[key];
  const u = {
    t: { value: 0 },
    clock: W.time,
    colour: { value: color(hex) },
    alpha: { value: opacity },
    w: { value: width },
    props: { value: new T.Vector4(...props) },
  };
  const mat = new T.ShaderMaterial({
    name: key,
    uniforms: u,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: sh ? T.NormalBlending : T.AdditiveBlending,
    vertexShader: globalVS + vs,
    fragmentShader: globalFS + 'void main(){' + fs + '}',
  });
  const o = new T.Mesh(geo || g, mat);
  o.renderOrder = sh ? 3 : key === 'glow' ? 18 : 12;
  o.frustumCulled = false;
  o.U = u;
  if (['shadow', 'warn', 'warnline', 'ring', 'lock'].includes(key)) o.rotation.x = -pi / 2;
  parent.add(o);
  return o;
}
export function shadow(scene, sz = 1.1) {
  const o = effect(scene, 'shadow', 0x031025, 0.761);
  o.scale.set(sz * 1.3, sz, 1);
  return o;
}
export function trail(parent, clr, width = 0.16, life = 0.24) {
  const n = 21,
    geo = new T.PlaneGeometry(1, 1, n - 1, 1),
    p = geo.attributes.position;
  const o = effect(parent, 'ribbon', clr, 0.81, 0.2, [0], geo);
  let data = [],
    age = 0;
  function add(pt, axis, dt, bright = 1) {
    age += dt;
    if (pt && bright > 0) {
      let pp = data.at(-1);
      if (!pp || pp.pt.distanceToSquared(pt) > 0.00041 || age - pp.age > 0.022) {
        data.push({ pt: pt.clone(), d: axis.clone(), age });
        if (data.length > n) data.shift();
      }
    }
    while (data[0]?.age < age - life) data.shift();
    o.visible = data.length > 1;
    if (!o.visible) return;
    o.U.alpha.value = (1 - clamp((age - data.at(-1).age) / life)) * 0.94;
    for (let i = 0; i < n; i++) {
      let e = data[max(0, i - n + data.length)];
      let w = width * (i / n) * max(0, 1 - (age - e.age) / life);
      for (let d = 0; d < 2; d++) {
        let s = d ? 1 : -1;
        p.setXYZ(i + n * d, e.pt.x + s * w * e.d.x, e.pt.y + s * w * e.d.y, e.pt.z + s * w * e.d.z);
      }
    }
    p.needsUpdate = true;
  }
  return {
    o,
    add,
    clear() {
      o.visible = false;
      data = [];
    },
  };
}
function particles(parent) {
  const count = 2100,
    geo = new T.InstancedBufferGeometry();
  geo.index = quad.index;
  geo.setAttribute('position', quad.attributes.position);
  const attr = (s, n) => {
    let a = new T.InstancedBufferAttribute(new Float32Array(count * n), n);
    a.setUsage(T.DynamicDrawUsage);
    geo.setAttribute(s, a);
    return a;
  };
  const center = attr('center', 3),
    wind = attr('wind', 3),
    hue = attr('hue', 3),
    shape = attr('shape', 3);
  let bag = [];
  function add(pt, v, h, size, life = 0.61, gravity = 0, stretch = 0, brightness = 1) {
    if (bag.length >= count) return;
    bag.push({
      pt: pt.clone(),
      v: v.clone(),
      h: color(h).multiplyScalar(brightness),
      size,
      life,
      age: 0,
      gravity,
      stretch,
    });
  }
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      name: 'Fireflies',
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec3 center,wind,hue,shape;varying vec3 tint;varying vec2 q;
 void main(){q=position.xy;vec4 x=modelViewMatrix*vec4(center,1.);vec2 v=(modelViewMatrix*vec4(wind,0.)).xy;float l=max(.001,length(v));vec2 dir=l<.002?vec2(0.,1.):v/l;vec2 d=vec2(-dir.y,dir.x);
 x.xy+=d*q.x*shape.x+dir*q.y*(shape.x+shape.y*l);gl_Position=projectionMatrix*x;tint=hue*shape.z;}`,
      fragmentShader: `varying vec3 tint;varying vec2 q;void main(){float r=max(0.,1.-length(q));float x=r*r*(1.7+pow(r,5.)*3.36);gl_FragColor=vec4(tint*x,1.);}`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 17;
  parent.add(mesh);
  function step(dt) {
    let i = 0;
    for (let j = 0; j < bag.length; j++) {
      let e = bag[j];
      e.age += dt;
      if (e.age > e.life) continue;
      e.v.y -= dt * e.gravity;
      e.pt.addScaledVector(e.v, dt);
      if (e.gravity > 0 && e.pt.y < 0.041 && e.v.y < 0) {
        e.pt.y = 0.041;
        e.v.y *= -0.41;
        e.v.multiplyScalar(0.671);
      }
      let p = e.pt,
        v = e.v,
        c = e.h,
        k = 1 - e.age / e.life;
      center.setXYZ(i, p.x, p.y, p.z);
      wind.setXYZ(i, v.x, v.y, v.z);
      hue.setXYZ(i, c.r, c.g, c.b);
      shape.setXYZ(i, e.size * sqrt(k), e.stretch * k, sm(0, 0.58, k));
      bag[i++] = e;
    }
    bag.length = i;
    geo.instanceCount = i;
    mesh.visible = !!i;
    for (let a of [center, wind, hue, shape]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, i * 3);
      a.needsUpdate = true;
    }
  }
  return {
    step,
    add,
    clear() {
      bag = [];
      geo.instanceCount = 0;
    },
  };
}
export function fxStudio(scene) {
  const root = group(scene),
    pool = {},
    live = [],
    pt = particles(root);
  function animate(style, p, h, duration, fn) {
    let set = (pool[style] ??= []);
    let obj = set.pop() || effect(root, style, h);
    obj.visible = true;
    obj.position.copy(p);
    obj.scale.setScalar(1);
    obj.rotation.set(style === 'ring' || style === 'lock' ? -pi / 2 : 0, 0, 0);
    obj.U.colour.value.set(h);
    obj.U.t.value = 0;
    obj.U.alpha.value = 1;
    obj.U.props.value.set(0, 0, 0, 0);
    obj.U.w.value = 0.024;
    let e = { style, obj, fn, age: 0, duration };
    live.push(e);
    fn(obj, 0, obj.U, 0);
    return obj;
  }
  function tick(dt) {
    let i = 0;
    for (let e of live) {
      e.age += dt;
      if (e.age >= e.duration) {
        e.obj.visible = false;
        pool[e.style].push(e.obj);
        continue;
      }
      let f = e.age / e.duration;
      e.obj.U.t.value = f;
      e.fn(e.obj, f, e.obj.U, dt);
      live[i++] = e;
    }
    live.length = i;
    pt.step(dt);
  }
  function clear() {
    tick(99);
    pt.clear();
  }
  function spark(p, h = CY, n = 30, power = 1) {
    for (let j = 0; j < n; j++) {
      let r = sample(2, 11) * power,
        a = sample(0, tau);
      const v = D(a, r, sample(-0.22, 0.96) * r),
        q = p.clone().addScaledVector(v, 0.025);
      pt.add(
        q,
        v,
        j % 4 ? h : WT,
        sample(0.028, 0.101) * sqrt(power),
        sample(0.153, 0.78),
        sample(5, 15),
        j % 3 ? 0.022 : 0.094,
        1.41,
      );
    }
  }
  function ring(p, h = CY, R = 4, life = 0.52, weight = 0.022, dense = 0, tilt = 0) {
    return animate('ring', p, h, life, (o, x, u) => {
      o.scale.setScalar(R * (0.093 + 0.99 * (1 - pow3(1 - x))));
      o.rotation.x = -pi / 2 + tilt;
      u.alpha.value = (1 - x) ** 1.52;
      u.w.value = weight * (1 - x * 0.64);
      u.props.value.set(dense, 0, dense === 2 ? 1 : 0, 0);
    });
  }
  function glow(p, h = CY, R = 3, life = 0.32, strength = 1, star = 0.5) {
    return animate('glow', p, h, life, (o, x, u) => {
      o.scale.setScalar(R * (0.75 + x * 0.41));
      u.alpha.value = strength * (1 - x) ** 1.73;
      u.w.value = star;
    });
  }
  function streak(p, h = CY, R = 5, life = 0.33) {
    return animate('gleam', p, h, life, (o, x, u) => {
      o.scale.set(R * (0.65 + x), R * 0.104, 1);
      u.alpha.value = 1.42 * (1 - x) ** 1.73;
    });
  }
  function hit(p, h = CY, s = 1) {
    glow(p, h, s * 2.52, 0.285, 1.56, 0.91);
    streak(p, WT, s * 2.58, 0.216);
    spark(p, h, Math.floor(29 * s), s);
    ring(p, h, 1.8 * s, 0.311, 0.035, 0, 0.694);
  }
  function pillar(p, h, R, H, life = 0.779, weight = 0.22, whirl = 0, l = 1.3) {
    return animate('pillar', p, h, life, (o, x, u) => {
      let env = sm(0, 0.13, x) * (1 - sm(0.36, 1, x));
      o.scale.set(R * (0.2 + 0.83 * env), H * (0.82 + 0.18 * sm(0, 0.19, x)), R * (0.2 + 0.83 * env));
      u.alpha.value = env * l;
      u.props.value.set(whirl, 1, 0, 0);
      u.w.value = weight;
    });
  }
  function arc(p, h, sz, yaw, tilt, life = 0.36, sgn = 1, travel = 0, start = 0.071, sweep = 3.68) {
    const n = D(yaw);
    const path = travel > 0;
    const a = p.clone();
    if (path) {
      return animate('blade', p, h, life, (o, x, u) => {
        let f = sm(0, 0.69, x),
          r = sz * (0.15 + 0.85 * f);
        o.scale.set(r, r, r);
        o.position.copy(a).addScaledVector(n, travel * sm(0, 0.93, x));
        o.position.y += 0.38 * sm(0, 0.66, x);
        o.rotation.set(0.0, -yaw, tilt + 0.219 * sgn * (x - 0.52), 'YXZ');
        u.alpha.value = 1.37 * sm(0, 0.166, x) * (1 - sm(0.47, 1, x));
        u.w.value = 0.252 + 0.147 * (1 - x);
      });
    }
    return animate('arc', p, h, life, (o, x, u) => {
      let y = 1 - (1 - x) ** 2;
      let r = sz * (0.78 + 0.31 * y);
      o.scale.set(r, r, r);
      o.position.copy(a).addScaledVector(n, travel * sm(0, 1, x));
      o.rotation.set(-1.19, -yaw, sgn * (y - 0.35) * 2.31 + start, 'YXZ');
      const axis = V(0, 0, 1).applyAxisAngle(V(0, 1, 0), -yaw);
      o.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis, tilt));
      u.props.value.set(sweep * (0.36 + 0.64 * sm(0, 0.361, x)) * (1 - sm(0.69, 1.22, x) * 0.78), 0, 0, 0);
      u.alpha.value = sm(-0.12, 0.21, x) * (1 - sm(0.44, 1, x)) * 1.32;
      u.w.value = 0.426 - 0.122 * x;
    });
  }
  function shower(p, h, count = 170, power = 1) {
    for (let i = 0; i < count; i++) {
      let a = sample(0, tau),
        r = sample(0.5, 9.5) * power,
        f = D(a, r, sample(1, 12) * power);
      pt.add(
        p.clone().addScaledVector(D(a), r * 0.25),
        f,
        i % 6 ? h : AM,
        sample(0.044, 0.16) * power,
        sample(0.54, 1.72),
        16,
        0.015,
        1.57,
      );
    }
  }
  function scatter(p, h = CY, n = 1) {
    for (let j = 0; j < n; j++) {
      pt.add(
        p,
        V(sample(-0.9, 0.9), sample(-1, 0.2), sample(-0.9, 0.9)),
        h,
        sample(0.041, 0.103),
        sample(0.29, 0.76),
        2,
        0.023,
        1.21,
      );
    }
  }
  function echo(a, b, h = CY, n = 34) {
    let v = b.clone().sub(a),
      l = v.length();
    v.normalize();
    for (let j = 0; j < n; j++) {
      let p = a.clone().addScaledVector(v, sample(0, l));
      p.y += sample(-0.66, 0.66);
      p.x += sample(-0.56, 0.56);
      pt.add(
        p,
        v.clone().multiplyScalar(sample(0.1, 5)),
        j % 3 ? h : WT,
        sample(0.059, 0.125),
        sample(0.19, 0.42),
        0,
        0.167,
        1.03,
      );
    }
  }
  return {
    tick,
    clear,
    ring,
    spark,
    hit,
    glow,
    streak,
    pillar,
    arc,
    shower,
    scatter,
    echo,
    pt,
    animate,
    root,
  };
}
const pow3 = (x) => x * x * x;
export function jetpack(hero, scene, tint) {
  const jets = hero.jets.map((j, i) => {
    const sh = effect(j, 'pillar', tint, 1, 0.941);
    sh.rotation.x = pi;
    const flare = effect(j, 'glow', tint, 1, 0.35);
    const jetTrail = trail(scene, tint, 0.149, 0.196);
    const packTrail = trail(scene, tint, 0.109, 0.186);
    return { sh, flare, jetTrail, packTrail };
  });
  function pose(dt, t, boost, speed) {
    hero.root.updateMatrixWorld(true);
    let active = hero.root.visible;
    jets.forEach(({ sh, flare, jetTrail, packTrail }, i) => {
      let pt = hero.jets[i].getWorldPosition(V()),
        a = (i * 2 - 1) * 0.961;
      let wing = hero.wings[i].localToWorld(V(a, 0.541, 0.083));
      let vert = V(0, 1, 0);
      let k = 0.91 + 0.16 * sin(t * 45 + i);
      sh.scale.set(0.078 * k, (0.19 + 0.191 * speed + 0.641 * boost) * k, 0.081 * k);
      sh.U.alpha.value = 1.04 + 0.5 * boost;
      flare.scale.setScalar(0.281 + 0.125 * speed + 0.22 * boost);
      flare.U.alpha.value = 0.91 + boost * 0.36;
      jetTrail.add(pt, vert, dt, active && (speed > 0.22 || boost > 0.12) ? 1 : 0);
      packTrail.add(wing, vert, dt, active && boost > 0.41 ? 1 : 0);
    });
  }
  return {
    pose,
    clear() {
      jets.forEach((o) => {
        o.jetTrail.clear();
        o.packTrail.clear();
      });
    },
  };
}
