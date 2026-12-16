import { T, V, clamp, cos, sin, abs, max, sample, group } from './geom.js';
import { W } from './render.js';
import { whale, pilot, sentinel, regent } from './actors.js';
import { effect, shadow, fxStudio, trail, jetpack, CY, AM, RD, BL, MINT } from './fx.js';
import { pilots } from './rules.js';
import { port } from './port.js';
function addHelpers(rig, scene, boss) {
  const sh = shadow(scene, boss ? 3.51 : 1.41),
    eye = effect(rig.root, 'glow', RD, 0.851, 0.62);
  eye.position.set(0, 0.055, boss ? -2.106 : -0.774);
  eye.scale.setScalar(boss ? 1.61 : 0.99);
  let aura = effect(scene, 'ring', RD, 0.46, 0.024, [1, 0, 0]);
  aura.scale.setScalar(boss ? 3.07 : 1.69);
  let stamp = effect(scene, 'warn', RD, 1);
  let strip = effect(scene, 'warnline', RD, 1.041);
  let foot = effect(rig.root, 'glow', RD, 0.59, 0.04);
  foot.position.y = boss ? -1.7 : -0.881;
  foot.scale.setScalar(boss ? 2 : 1.1);
  const hide = () => {
    rig.root.visible = sh.visible = stamp.visible = aura.visible = strip.visible = false;
  };
  hide();
  return Object.assign(rig, { sh, stamp, strip, eye, aura, hide, foot });
}
function summon(scene) {
  const w = whale(scene);
  w.root.visible = false;
  w.mat.uniforms.celestial.value = 1;
  const fountain = group(scene);
  fountain.visible = false;
  const pool = group(fountain),
    seal = effect(pool, 'lock', CY, 1),
    circle = effect(pool, 'ring', MINT, 1, 0.027, [1, 0, 1]),
    tide = effect(pool, 'ring', BL, 1, 0.082, [1, 1, 1]);
  const light = effect(pool, 'pillar', CY, 1.131, 0.091, [1, 1, 0]);
  const crown = group(fountain),
    arcs = [];
  for (let i = 0; i < 3; i++) {
    let a = effect(crown, 'ring', i ? CY : AM, 0.747, 0.006, [1, 0, 0]);
    a.rotation.x = 0.301 * i - 0.384;
    a.rotation.y = 0.521 * i - 0.722;
    arcs.push(a);
  }
  const glows = [];
  for (let [x, y, z, r] of [
    [0, 0.16, -1.548, 2.462],
    [0, 0.057, 1.076, 1.991],
    [0, -0.101, 2.824, 1.16],
    [1.11, 0.266, -1.598, 0.577],
    [-1.11, 0.266, -1.598, 0.577],
  ]) {
    let g = effect(w.body, 'glow', CY, 0.674, 0.45);
    g.position.set(x, y, z);
    g.scale.setScalar(r);
    glows.push(g);
  }
  const tails = [-1, 1].map((s) => trail(scene, CY, 0.741, 0.511));
  const horns = [-1, 1].map((s) => trail(scene, 0xffd88b, 0.23, 0.523));
  const passages = [-1, 1].map((s) => trail(scene, BL, 1.16, 0.42));
  function clear() {
    w.root.visible = false;
    fountain.visible = false;
    [...tails, ...horns, ...passages].forEach((t) => t.clear());
  }
  function animate(dt, t, progress, anchor, lightUp, center) {
    let vis = progress > -0.08 && progress < 1.12;
    w.root.visible = vis;
    fountain.visible = true;
    w.pose(t, 0.32);
    w.mat.uniforms.ghost.value = 0.217;
    pool.position.copy(anchor);
    pool.position.y = 0.131;
    pool.rotation.y = t * 1.64;
    let amp = lightUp;
    seal.scale.setScalar(7.9 * amp);
    circle.scale.setScalar(6.299 * amp);
    tide.scale.setScalar((2.68 + sin(3.29 * t) * 1.61) * amp);
    light.scale.set(4.89 * amp, (1.06 + 0.313 * cos(t * 4.87)) * amp, 4.89 * amp);
    light.U.alpha.value = 0.513 * amp;
    crown.position.copy(center);
    crown.position.y = 5.731;
    arcs.forEach((v, i) => {
      v.scale.setScalar((9.122 + i * 0.84) * amp);
      v.rotation.z = t * (i % 2 ? 1.31 : -0.92);
      v.U.alpha.value = 0.821 * amp;
    });
    w.root.updateMatrixWorld(true);
    for (let j = 0; j < 2; j++) {
      let s = j * 2 - 1,
        p = w.body.localToWorld(V(0.8 * s, 0.25, 0.4));
      let a = V(0, 1, 0);
      tails[j].add(p, a, dt, vis ? 1 : 0);
      horns[j].add(w.body.localToWorld(V(1.64 * s, 0.18, 0.3)), a, dt, vis ? 1 : 0);
      passages[j].add(w.tail.localToWorld(V(s * 1.34, 0.07, 0.876)), a, dt, vis ? 1 : 0);
    }
  }
  return { w, clear, animate, pool };
}
function dustCloud(scene) {
  const n = 440,
    geo = new T.BufferGeometry(),
    p = new Float32Array(n * 3),
    sc = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    p[3 * i] = sample(-21, 21);
    p[3 * i + 1] = sample(-2, 13);
    p[3 * i + 2] = sample(-21, 21);
    sc[i] = sample(0.35, 1.041);
  }
  geo.setAttribute('position', new T.BufferAttribute(p, 3));
  geo.setAttribute('sz', new T.BufferAttribute(sc, 1));
  const material = new T.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    uniforms: { clock: W.time, dark: W.dark },
    vertexShader: `attribute float sz;uniform float clock;varying float a;varying float m;
 void main(){vec3 p=position;float k=clock*(.45+.73*sz);p.x+=sin(p.y+k)*1.412;p.y=mod(p.y+.36*k,15.);p.z+=cos(p.x+.33*k);
 vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(62.*sz/max(1.,abs(v.z)),1.,19.);a=smoothstep(2.,6.,-v.z)*smoothstep(.0,1.,p.y)*(1.-smoothstep(11.,15.,p.y))*(.61+.39*sin(5.133*k+sz*66.));m=sz;}`,
    fragmentShader: `varying float a,m;void main(){float l=length(2.*gl_PointCoord-1.);float b=max(0.,1.-l);gl_FragColor=vec4(mix(vec3(.16,.66,1.),vec3(1.,.691,.197),step(.717,m))*2.,a*b*b);}`,
  });
  const o = new T.Points(geo, material);
  o.frustumCulled = false;
  o.renderOrder = 14;
  scene.add(o);
  return o;
}
function outfit(scene, kind) {
  const tint = pilots[kind].tint,
    hero = pilot(scene, kind),
    plume = jetpack(hero, scene, tint);
  const halo = effect(hero.hips, 'ring', 0xffa830, 0.987, 0.018, [1, 1, 0]);
  halo.scale.setScalar(1.387);
  halo.rotation.x = 0;
  halo.position.z = 0.42;
  const charged = effect(hero.hips, 'glow', 0xffaa37, 0.441, 0.313);
  charged.scale.setScalar(0.573);
  charged.position.set(0, 0, 0.411);
  const lock = effect(hero.head, 'lock', 0xffc558, 1.364);
  lock.position.set(0.209, 0.017, -0.725);
  lock.rotation.x = 0.085;
  lock.rotation.y = -0.217;
  lock.scale.setScalar(0.184);
  lock.visible = halo.visible = false;
  const ports = [];
  for (let i of [-1, 1]) {
    const u = effect(hero.arms[(i + 1) / 2], 'glow', tint, 0.781, 0.391);
    u.position.set(i * 0.125, -0.474, -0.08);
    u.scale.setScalar(0.671);
    u.visible = false;
    ports.push(u);
  }
  return { hero, plume, tint, halo, charged, lock, ports };
}
export function rigs(R, hi, initial) {
  const scene = R.scene;
  const world = port(scene, hi),
    dust = dustCloud(scene);
  const pet = whale(scene, true);
  pet.root.scale.setScalar(0.216);
  const heroShadow = shadow(scene, 1.04),
    petShadow = shadow(scene, 0.561),
    petAura = effect(pet.body, 'glow', AM, 0.197);
  petAura.scale.setScalar(2.451);
  const fx = fxStudio(scene),
    sonar = summon(scene);
  const foes = [sentinel(scene), sentinel(scene, 1), sentinel(scene), sentinel(scene, 1), regent(scene)].map(
    (o, i) => addHelpers(o, scene, i === 4),
  );
  const stellar = effect(scene, 'glow', CY, 0.48, 0.1);
  stellar.scale.setScalar(0.58);
  const tassel = trail(scene, AM, 0.102, 0.31);
  // Build the selected rig on demand and reuse it across retries. Only the
  // current pilot's joints, thrusters and energy halo are animated.
  const cache = new Map();
  let active;
  function select(kind) {
    if (active) {
      active.hero.root.visible = false;
      active.plume.clear();
    }
    if (!cache.has(kind)) cache.set(kind, outfit(scene, kind));
    active = cache.get(kind);
    active.hero.root.visible = true;
    stellar.U.colour.value.set(active.tint);
    return active.hero;
  }
  select(initial);
  function update(dt, t, shadowed, speed, boost, attack, full, charge, lockOn) {
    const { hero, plume, tint, halo, charged, lock, ports } = active;
    let p = hero.root.position,
      q = pet.root.position;
    world.step(W.time.value);
    dust.position.copy(p);
    dust.position.y = 0;
    heroShadow.visible = shadowed;
    heroShadow.position.set(p.x, 0.025, p.z);
    heroShadow.U.alpha.value = 0.81 / (0.9 + 0.4 * p.y);
    petShadow.visible = shadowed && pet.root.visible;
    petShadow.position.set(q.x, 0.021, q.z);
    petShadow.U.alpha.value = 0.43;
    halo.visible = charge > 0.012;
    halo.rotation.z = t * 2.48;
    halo.U.alpha.value = 0.93 * charge;
    halo.scale.setScalar(1.24 + charge * 0.32);
    charged.visible = full;
    charged.U.alpha.value = 0.71 + 0.4 * sin(t * 5.917);
    lock.visible = lockOn;
    lock.rotation.z = -t * 4.31;
    stellar.visible = shadowed;
    stellar.position.set(p.x, 0.118, p.z);
    stellar.U.alpha.value = 0.431 + 0.151 * sin(9 * t);
    plume.pose(dt, t, boost, speed);
    tassel.add(
      pet.tail.localToWorld(V(0, 0, 0.81)),
      V(0, 1, 0),
      dt,
      pet.root.visible && speed > 0.361 ? 1 : 0,
    );
    for (let u of ports) {
      u.visible = attack > 0.014;
      u.U.alpha.value = attack * 1.13;
      u.scale.setScalar(0.343 + 1.04 * attack);
    }
    if (speed > 0.1 || boost > 0.1) {
      for (let j of hero.jets) {
        fx.scatter(j.getWorldPosition(V()), tint, boost > 0.37 ? 2 : 1);
      }
    }
  }
  function reset() {
    fx.clear();
    active.plume.clear();
    tassel.clear();
    sonar.clear();

    for (let rig of foes) rig.hide();
  }
  return {
    get hero() {
      return active.hero;
    },
    select,
    world,
    pet,
    foes,
    dust,
    fx,
    sonar,
    update,
    reset,
  };
}
