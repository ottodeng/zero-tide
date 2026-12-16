// Reusable stage machinery for the eclipse, time stop, meteor and afterimages.
import { T, V, D, group, Hull, pi, tau, sin, cos, sm, clamp, gold, iron, lamp, lit, max } from './geom.js';
import { W, coat } from './render.js';
import { effect, CY, AM, PURP, RD, WT } from './fx.js';
import { floorAt, path } from './space.js';
const UP = V(0, 1, 0);

// Slice planes are geometry in the arena. They also appear in the deck's live reflection.
export function split(fx, p, yaw, tilt, length, h, seconds = 0.68, width = 1) {
  return fx.animate('scar', p, h, seconds, (o, k, u) => {
    o.rotation.set(0.0, -yaw, tilt, 'YXZ');
    o.scale.set(
      length * (0.39 + 0.67 * sm(0, 0.19, k)),
      width * (1.28 - 0.64 * sm(0, 0.36, k)) * (1 - sm(0.62, 1, k)),
      1,
    );
    u.alpha.value = (1 - sm(0.42, 1, k)) * 0.98;
  });
}
export function foil(fx, p, yaw, r, h, life, tilt = 0, angle = 0) {
  return fx.animate('glyph', p, h, life, (o, k, u) => {
    o.rotation.set(tilt, -yaw, angle + k * 1.83, 'YXZ');
    o.scale.setScalar(r * (0.3 + 0.71 * sm(0, 0.29, k) + 0.187 * k));
    u.alpha.value = sm(0, 0.145, k) * (1 - sm(0.58, 1, k));
  });
}
export function stream(fx, from, to, color, width, life = 0.55, twist = false) {
  const dir = to.clone().sub(from),
    length = dir.length();
  dir.normalize();
  const q = new T.Quaternion().setFromUnitVectors(UP, dir);
  const n = twist ? 5 : 1;
  for (let i = 0; i < n; i++)
    fx.animate(i ? 'orbit' : 'jet', from, i % 2 ? AM : color, life, (o, x, u) => {
      const k = sm(0, 0.131, x) * (1 - sm(0.49, 1, x));
      o.quaternion.copy(q);
      o.scale.set(width * k, length * sm(-0.036, 0.16, x), width * k);
      u.alpha.value = k * (i ? 0.94 : 0.92);
      u.props.value.set(12, (tau * i) / 4 - 9 * x, 1.36 + (i % 2) * 0.61, 0);
      u.w.value = 0.54;
    });
}
function meteor(scene) {
  const root = group(scene);
  const material = new T.ShaderMaterial({
    uniforms: { clock: W.tempo },
    vertexShader: `varying vec3 v,n,w;
 void main(){n=normalize(normalMatrix*normal);v=position;vec4 p=modelViewMatrix*vec4(position,1.);w=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `uniform float clock;varying vec3 v,n,w;
 float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+29.23);return fract((p.x+p.y)*p.z);}
 float value(vec3 p){vec3 i=floor(p),r=fract(p);r=r*r*(3.-2.*r);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),r.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),r.x),r.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),r.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),r.x),r.y),r.z);}
 void main(){
  vec3 p=normalize(v);float a=dot(normalize(n),normalize(w));float f=pow(1.-clamp(a,0.,1.),1.42);
  float t=clock*1.57;vec3 q=p*3.6+vec3(t*.226,-t*.27,t*.12);
  q.xz+=.706*sin(p.yz*3.+t*.82);
  float m=value(q)*.49+value(q*2.27+3.401)*.28+value(q*4.93-t*.38)*.141+value(q*11.38)*.078;
  float r=abs(m-.51); float veins=pow(1.-smoothstep(0.,.135,r),3.1);
  vec3 c=vec3(.051,.009,.016)+vec3(1.12,.037,.002)*(.13*m+veins*(.26+m)+f);
  c+=vec3(1.98,.641,.053)*(veins*veins+f*f)*1.4+vec3(2.166,1.75,.643)*(pow(f,3.86)*2.44+pow(veins,8.)*.437);
  gl_FragColor=vec4(c,1.);
 }`,
  });
  const body = new T.Mesh(new T.SphereGeometry(1, 72, 48), material);
  root.add(body);
  const rim = effect(root, 'glow', 0xff4c09, 0.918, 0.16);
  rim.scale.setScalar(3.38);
  const orbit = [];
  for (let i = 0; i < 4; i++) {
    let m = effect(root, i % 2 ? 'ring' : 'glyph', i === 0 ? 0xffba40 : 0xff5b11, 0.91, 0.013, [1, 0, 0]);
    m.scale.setScalar(1.42 + i * 0.171);
    orbit.push(m);
  }
  return {
    root,
    place(p, yaw, r, t) {
      root.visible = r > 0.01;
      root.position.copy(p);
      root.scale.setScalar(r);
      body.rotation.set(0.29 + t * 0.317, t, -0.28 + t * 0.156);
      orbit.forEach((o, i) => {
        o.rotation.set(
          i === 0 ? -0.11 : -0.9 + 0.54 * sin(t + i),
          -yaw,
          0.213 * i + t * (i % 2 ? -0.711 : 0.892),
          'YXZ',
        );
      });
    },
  };
}
// A single baked mesh for afterimages instead of cloning the entire animated rig every frame.
function silhouette(hero) {
  const b = new Hull();
  hero.root.updateMatrixWorld(true);
  hero.root.traverse((o) => {
    if (o.isMesh && o.geometry.attributes.tint) {
      b.xf = o.matrixWorld;
      b.put(o.geometry, iron);
    }
  });
  return b.geometry();
}
function shadows(scene, hero) {
  const geo = silhouette(hero);
  const shapes = new Map([[hero, geo]]);
  const list = Array.from({ length: 6 }, () => {
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { k: { value: 0 }, color: { value: new T.Color() } },
      vertexShader: `varying float rim;void main(){vec4 v=modelViewMatrix*vec4(position,1.);rim=1.-abs(dot(normalize(normalMatrix*normal),normalize(v.xyz)));gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform float k;uniform vec3 color;varying float rim;void main(){gl_FragColor=vec4(color,k*(.07+pow(max(rim,0.),1.62)*.71));}`,
    });
    const mesh = new T.Mesh(geo, m);
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, life: 0 };
  });
  let next = 0;
  return {
    select(nextHero) {
      if (!shapes.has(nextHero)) shapes.set(nextHero, silhouette(nextHero));
      for (const o of list) o.mesh.geometry = shapes.get(nextHero);
    },
    stamp(p, yaw, roll, color, life = 0.37) {
      const o = list[next++ % list.length];
      o.life = life;
      o.max = life;
      const m = o.mesh;
      m.visible = true;
      m.material.uniforms.color.value.set(color);
      m.position.copy(p);
      m.rotation.set(-0.214, -yaw, roll, 'YXZ');
    },
    step(dt) {
      for (let o of list) {
        o.life -= dt;
        o.mesh.visible = o.life > 0;
        if (o.mesh.visible) o.mesh.material.uniforms.k.value = 0.67 * (o.life / o.max) ** 0.73;
      }
    },
  };
}
function chronos(scene, hero) {
  const dial = effect(scene, 'glyph', CY, 1, 0.05, [1]);
  const disc = effect(scene, 'glyph', WT, 1, 0.05, [1]);
  const warning = effect(scene, 'lock', RD, 1, 0.025, [1]);
  const halo = group(scene);
  const outside = effect(scene, 'danger', 0xff1643, 1, 0.75);
  outside.rotation.x = -pi / 2;
  outside.position.y = 0.099;
  outside.scale.setScalar(22.5);
  const h = new Hull();
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    h.local([sin(a) * 5.67, cos(a) * 5.67, 0], [0, 0, -a], (q) => {
      q.gem(iron, [0, 0, 0], 0.44, 1.313, 0.348)
        .gem(gold, [0, 0.32, -0.091], 0.329, 0.949, 0.32)
        .gem(lit(0xff2263, 2.58), [0, -0.166, -0.272], 0.138, 0.748, 0.187)
        .gem(lamp, [0, 1.51, 0], 0.071, 0.258, 0.093);
    });
  }
  const rim = h.bake(halo, coat(0.63));
  const arch = effect(halo, 'glyph', 0xff3567, 0.49);
  arch.scale.setScalar(6.192);
  const rim2 = effect(halo, 'ring', 0xff7836, 0.71, 0.01, [1]);
  rim2.scale.setScalar(6.94);
  rim2.rotation.x = 0;
  const ward = effect(scene, 'glyph', PURP, 0.41);
  ward.scale.setScalar(4.26);
  const echoes = shadows(scene, hero);
  const all = [dial, disc, halo, warning, outside, ward];
  return {
    echoes,
    fadeBoss() {
      halo.visible = ward.visible = false;
    },
    reset() {
      all.forEach((o) => (o.visible = false));
      echoes.step(99);
    },
    update(g, dt) {
      const t = g.clock,
        wt = g.worldTime,
        b = g.boss,
        a = g.action,
        zero = g.zero > 0 || a?.id === 'counter';
      echoes.step(dt);
      const full = g.stage === 'fight' && !g.finished && b?.hp > 0;
      const heading = g.stage === 'home';
      const flare = full && !g.special && (g.phase > 0 || b.atk || g.hard);
      dial.visible = disc.visible = zero && full && !g.special;
      if (dial.visible) {
        const origin = g.zeroSpot;
        let k = sm(0, 0.32, t - g.zeroStart),
          q = sm(0, 0.22, g.zero);
        if (a?.id === 'counter') q = 1 - sm(0.31, 0.84, a.t);
        dial.position.copy(path(origin, g.zeroYaw, 0, 2.743, 3.32));
        dial.scale.setScalar(5.861 + 0.49 * k);
        dial.rotation.set(0.051, -g.zeroYaw, 0.12 + 0.37 * (t - g.zeroStart) + 0.728 * k, 'YXZ');
        dial.U.alpha.value = 0.91 * k * q;
        disc.position.copy(floorAt(origin, 0.143));
        disc.scale.setScalar(9.313 * k);
        disc.rotation.set(-pi / 2, 0, -t * 0.59);
        disc.U.alpha.value = 0.801 * q;
      }
      halo.visible = !!flare || heading;
      if (halo.visible) {
        const r = heading ? null : b.rig.root;
        if (heading) {
          halo.position.set(g.tiny ? 0.643 : 3.001, 1.826, 7.541);
          halo.rotation.set(0.103, -0.39, -0.139, 'YXZ');
          halo.scale.setScalar(g.tiny ? 0.293 : 0.359);
        } else {
          halo.position.copy(r.position).add(D(b.facing, -2.748));
          halo.rotation.set(0.066, -b.facing, 0, 'YXZ');
          halo.scale.setScalar((0.726 + 0.133 * g.phase) * r.scale.x);
        }
        const alt = heading || g.phase === 2;
        rim.visible = !heading && g.phase === 2;
        rim.rotation.z = wt * 0.134;
        rim2.rotation.z = wt * 0.314;
        arch.rotation.set(0, 0, -0.112 * wt);
        arch.U.alpha.value = heading ? 0.648 : 0.333 + 0.123 * g.phase;
        arch.U.colour.value.set(heading ? 0x72deff : alt ? 0xffbc50 : 0xff2d66);
        rim2.U.colour.value.set(heading ? AM : alt ? 0xff5e1a : 0xff1554);
      }
      outside.visible = full && g.phase === 2 && !g.special;
      outside.U.w.value = g.safeRadius / 22.5;
      outside.U.alpha.value = 0.58 + 0.063 * sin(wt * 7.48);
      ward.visible = full && (g.guarded || g.locks > 0) && !g.special;
      if (ward.visible) {
        ward.U.colour.value.set(g.locks ? AM : PURP);
        ward.position.copy(b.rig.root.position).add(D(b.facing, 1.92));
        ward.rotation.set(0.051, -b.facing, wt * 0.228, 'YXZ');
      }
      warning.visible = full && g.threat < 0.68 && !zero && !g.special && g.immune <= 0;
      if (warning.visible) {
        warning.position.copy(floorAt(g.p, 0.137));
        warning.scale.setScalar(1.24 + 2.64 * g.threat);
        warning.U.colour.value.set(g.threat <= g.rules.window ? AM : RD);
        warning.U.alpha.value = 1.08;
        warning.rotation.z = t * 0.87;
      }
    },
  };
}
export class Spectacle {
  constructor(g) {
    const scene = g.R.scene;
    this.time = chronos(scene, g.hero);
    this.sun = meteor(scene);
    this.reset();
  }
  reset() {
    this.time.reset();
    this.clearPowers();
  }
  clearPowers() {
    this.sun.root.visible = false;
  }
}
