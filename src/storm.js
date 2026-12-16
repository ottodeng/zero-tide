import { T, D, tau, pi, sin, cos, angle, dist, clamp, sm, max, min, lerp } from './geom.js';
import { AM, CY, RD } from './fx.js';
import { above, mix } from './space.js';
import { contact } from './rules.js';

// One draw for the whole curtain, including the corona, point and comet tail of each bead.
const LIMIT = 240;
function field(scene) {
  const base = new T.PlaneGeometry(2, 2),
    geo = new T.InstancedBufferGeometry();
  geo.index = base.index;
  geo.setAttribute('position', base.attributes.position);
  function attr(name, n) {
    const a = new T.InstancedBufferAttribute(new Float32Array(LIMIT * n), n);
    a.setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  }
  const head = attr('head', 3),
    trail = attr('trail', 3),
    params = attr('params', 4);
  const mat = new T.ShaderMaterial({
    name: 'Prismatic rain',
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
    blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 head,trail;attribute vec4 params;varying vec2 v;varying float shade,blink,extent,gain;
 void main(){
  vec4 pos=modelViewMatrix*vec4(head,1.);vec2 vel=(modelViewMatrix*vec4(trail,0.)).xy;
  float l=length(vel);vec2 a=l<.0001?vec2(0.,1.):vel/l;
  extent=min(12.,l/params.x);float x=position.x*(2.74+extent*.5)-extent*.5,y=position.y*2.74;
  v=vec2(x,y);pos.xy+=params.x*(a*x+vec2(-a.y,a.x)*y);
  shade=params.y;blink=params.z;gain=params.w*smoothstep(1.1,3.9,-pos.z);gl_Position=projectionMatrix*pos;
 }`,
    fragmentShader: `varying vec2 v;varying float shade,blink,extent,gain;
 float line(float x,float w){return 1.-smoothstep(0.,w,abs(x));}
 void main(){
  float radius=length(v),a=atan(v.y,v.x),d=abs(v.x)*.72+abs(v.y);
  float c=1.-smoothstep(.21,.66,d),halo=exp(-radius*radius*1.07);
  float disk=line(radius-.81,.105)*(.37+.27*cos(4.*a+blink));
  float u=clamp(1.+v.x/(extent+1.1),0.,1.);
  float tail=smoothstep(-.11,.37,-v.x)*u*u*(.46*exp(-v.y*v.y*3.4)+.84*line(v.y,.20*u+.01));
  vec3 warm=mix(vec3(1.38,.007,.114),vec3(1.22,.135,.008),.48+.48*sin(blink));
  vec3 color=shade<.5?warm:shade<1.5?vec3(1.29,.0,.48):shade<2.5?vec3(1.51,.55,.031):vec3(.07,.86,1.55);
  float ray=line(v.y,.053)*line(radius,2.06)+line(v.x,.059)*line(radius,1.63);
  vec3 hot=mix(vec3(1.,.866,.55),vec3(.61,1.,1.),step(2.5,shade));
  vec3 x=color*(halo*1.31+disk*1.12+tail*1.31+ray*.38)+hot*(c*2.07+.139*ray+.61*tail*step(1.5,shade));
  gl_FragColor=vec4(x,gain);
 }`,
  });
  const o = new T.Mesh(geo, mat);
  o.renderOrder = 16;
  o.frustumCulled = false;
  scene.add(o);
  o.visible = false;
  return function draw(shots, clock, dim) {
    o.visible = shots.length > 0;
    geo.instanceCount = shots.length;
    for (let i = 0; i < shots.length; i++) {
      const b = shots[i],
        p = b.p,
        v = b.trail;
      head.setXYZ(i, p.x, p.y, p.z);
      trail.setXYZ(i, v.x, v.y, v.z);
      params.setXYZW(i, b.size, b.color, b.seed + clock * 3.4, dim * sm(0, 0.065, b.age));
    }
    for (const a of [head, trail, params]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, a.itemSize * shots.length);
      a.needsUpdate = shots.length > 0;
    }
  };
}

const HITBOX = 0.51;
const eta = (b, p) => contact(b.p.x - p.x, b.p.z - p.z, b.v.x, b.v.z, b.size + HITBOX);
export class Storm {
  constructor(g) {
    this.g = g;
    this.draw = field(g.R.scene);
    this.shots = [];
    this.seed = 0;
    this.pulses = [];
    this.clear();
  }
  clear() {
    this.shots.length = this.pulses.length = 0;
    this.draw([], 0, 0);
  }
  add(from, yaw, speed, drop, color = 0, size = 0.36) {
    if (this.shots.length >= LIMIT) return;
    const v = D(yaw, speed),
      start = from.clone();
    this.shots.push({
      p: start,
      v,
      age: 0,
      seed: this.seed++ * 3.39,
      startY: start.y,
      drop: max(0.08, drop),
      color,
      size,
      trail: v.clone().multiplyScalar(0.116),
      back: false,
    });
  }
  // Pulses are scheduled on the same slowable clock as the boss, never via setTimeout.
  release(e, s) {
    const g = this.g,
      hard = g.hard,
      phase = g.phase,
      kind = s.kind;
    const count =
      kind === 'wing'
        ? 1
        : kind === 'cage'
          ? hard
            ? 3
            : 2
          : kind === 'spiral'
            ? hard
              ? 8
              : 6
            : hard
              ? 3
              : 2;
    for (let i = 0; i < count; i++)
      this.pulses.push({
        origin: e.p.clone(),
        source: e,
        yaw: angle(e.p, s.p),
        aim: s.p.clone(),
        kind,
        i,
        phase,
        hard,
        wait: i * (kind === 'spiral' ? 0.112 : kind === 'cage' ? 0.345 : 0.221),
      });
  }
  pulse({ origin, source, yaw, aim, kind, i, phase, hard }) {
    if (source.hp <= 0) return;
    const g = this.g,
      speed = (hard ? 14.2 : 11.5) + 1.32 * phase;
    const spread = (p, a, vel, color, size) => {
      const drop = max(1.3, dist(p, aim) * 0.81) / vel;
      this.add(p, a, vel, drop, color, size);
    };
    if (kind === 'fan') {
      // Staggered fans from the eye and the two wing tips. Centre bead stays on the original line.
      let n = hard ? 9 : 7;
      const offset = i === 1 ? 1 : 0;
      for (let j = -n; j <= n; j++) {
        const lateral = offset ? Math.sign(j) * 2.44 : j * 0.18;
        const start = above(origin, 2.78 + Math.abs(j) * 0.183 + offset * 0.9).addScaledVector(
          D(yaw + pi / 2),
          lateral,
        );
        const forward = angle(start, aim);
        spread(
          start,
          forward + j * (offset ? 0.121 : 0.136) + (offset ? 0.049 : 0),
          speed * (i === 0 ? 1 : 0.88),
          i % 2,
          0.4,
        );
      }
    } else if (kind === 'cage') {
      // A moving wall from each side with a gap. The second wall turns ninety degrees.
      const a = yaw + i * pi * 0.5,
        dir = D(a),
        side = D(a + pi / 2),
        span = hard ? 1.67 : 2.06;
      for (let j = -8; j <= 8; j++) {
        if (Math.abs(j) === (i % 2 ? 1 : 2)) continue;
        let p = above(aim, 1.13 + 0.521 * Math.abs(sin(j * 0.992)))
          .addScaledVector(side, j * span)
          .addScaledVector(dir, -(13 + 0.18 * j * j));
        spread(p, a, speed * 1.04, i % 2, 0.42);
      }
      g.fx.arc(above(origin, 2.5), RD, 6.5, a, 0.074, 0.52, 1);
    } else if (kind === 'spiral') {
      const n = hard ? 14 : 12;
      for (let j = 0; j < n; j++) {
        let a = yaw + (tau * j) / n + i * 0.173 * (j % 2 === 1 ? -1 : 1);
        const start = above(origin, 2.42 + 1.58 * cos(i * 0.683 + j * pi)).addScaledVector(D(a), 1.21);
        spread(start, a, speed * 0.88, j % 2, 0.365);
      }
    } else {
      for (let j = -3; j <= 3; j++) spread(above(origin, 1.361), yaw + j * 0.16, speed * 0.813, 1, 0.317);
    }
    g.fx.glow(above(origin, source.height), RD, 2.64, 0.281, 0.83, 0.62);
    if (i % 2 === 0) g.audio.fx('rain', i);
  }
  // Zero time refunds *actual* projectiles. Dodging a non-projectile attack creates six shards instead.
  reverse(a) {
    const g = this.g;
    this.shots = this.shots.filter((b) => !b.back && dist(g.p, b.p) < 32);
    const caught = this.shots.length;
    if (!caught) {
      for (let i = 0; i < 6; i++)
        this.add(above(a.from, 1.24 + i * 0.44).add(D((i * tau) / 6, 3.64)), (i * tau) / 6, 0, 0.4, 2, 0.41);
    }
    a.amount = this.shots.length;
    a.caught = caught;
    g.noCurtain = !caught;
    g.returned += caught;
    g.reflectCount = a.amount;
    let n = 0;
    for (const b of this.shots) {
      const i = n++;
      b.back = true;
      b.start = b.p.clone();
      b.age = 0;
      b.delay = 0.045 + 0.26 * (i / a.amount);
      b.max = 0.32 + (0.115 * ((i * 11) % 17)) / 16;
      b.color = i % 4 ? 2 : 3;
      b.target = a.e;
      b.trail.multiplyScalar(-1.65);
      b.bend = D(b.seed, 1.4 + 2.71 * sin(1.291 * i), 1.5 + 1.82 * cos(i * 2.2));
    }
    // The returning beads are visual trajectories. Score and apply their
    // combined damage once, in counter(), regardless of curtain density.
    g.audio.fx('reverse', min(32, caught));
  }
  erase(at, radius, h = CY) {
    const before = this.shots.length;
    this.shots = this.shots.filter((b) => {
      if (b.back || dist(b.p, at) > radius) return true;
      this.g.fx.spark(b.p, h, 4, 0.669);
      return false;
    });
    return before - this.shots.length;
  }
  soon(p) {
    let nearest = Infinity;
    for (const b of this.shots) {
      if (!b.back) nearest = min(nearest, eta(b, p));
    }
    return nearest;
  }
  step(dt, world) {
    const g = this.g;
    let n = 0;
    for (const wave of this.pulses) {
      wave.wait -= world;
      if (wave.wait <= 1e-7) this.pulse(wave);
      else this.pulses[n++] = wave;
    }
    this.pulses.length = n;
    n = 0;
    for (const b of this.shots) {
      if (b.back) {
        b.age += dt;
        const k = clamp((b.age - b.delay) / b.max),
          u = k * (0.51 + 0.49 * k);
        if (b.target.hp <= 0) b.target = g.boss;
        let to = above(b.target.p, b.target.height);
        let p = mix(b.start, to, u).addScaledVector(b.bend, sin(u * pi));
        b.trail
          .subVectors(p, b.p)
          .multiplyScalar(0.096 / max(dt, 0.001))
          .clampLength(0, 4.97);
        b.p.copy(p);
        if (k >= 1) {
          g.fx.spark(to, b.color === 2 ? AM : CY, 6, 0.76);
          if (g.clock - (g.lastReturn || -1) > 0.046) {
            g.audio.fx('tick', g.chain % 6);
            g.lastReturn = g.clock;
            g.lightAt(to, AM, 5);
          }
          continue;
        }
      } else {
        b.age += world;
        if (world > 0 && eta(b, g.p) <= world) {
          g.hurt(10 + 2 * g.phase, '星雨');
          if (g.finished) return; // finish() has already cleared this list and its GPU instances.
          g.fx.spark(b.p, RD, 6, 0.65);
          continue;
        }
        b.p.addScaledVector(b.v, world);
        b.p.y = lerp(b.startY, 1.03, sm(0, b.drop, b.age));
        b.trail.y = sm(0, b.drop, b.age) < 0.98 ? -0.51 : 0;
        if (b.age > 4.2 || (Math.hypot(b.p.x, b.p.z) > 26 && b.p.dot(b.v) > 0)) continue;
      }
      this.shots[n++] = b;
    }
    this.shots.length = n;
    this.draw(this.shots, g.worldTime, g.special ? 0.187 : g.zero > 0 ? 0.769 : 0.916);
  }
}
