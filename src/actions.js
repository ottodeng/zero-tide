import { V, D, pi, tau, cos, sin, angle, dist, sm, clamp, max, min, sample } from './geom.js';
import { W } from './render.js';
import { AM, CY, BL, MINT, WT } from './fx.js';
import { EDGE } from './port.js';
import { above, mix, limit, floorAt, path, cross } from './space.js';
import { powers, payment, FOLLOW_UP, attackEnergy, returnPower, beats, focusSpan } from './rules.js';
import { foil, stream, split } from './spectacle.js';

const VIOLET = 0xb74dff,
  FIRE = 0xff4a13;
export function dash(g) {
  if (g.dCD > 0.005) return;
  let dir = g.movement();
  if (dir.lengthSq() < 0.11) {
    dir = D(g.yaw + pi / 2);
    if (dir.dot(g.p) > 0) dir.negate();
  }
  dir.normalize();
  const from = g.p.clone(),
    to = limit(from.clone().addScaledVector(dir, g.pilot.dash), EDGE);
  if (dist(to, from) < 1.51) to.copy(from).addScaledVector(from.clone().normalize(), -5.31);
  g.input.take('combo');
  g.action = { id: 'dash', from, to, dir, yaw: g.yaw, t: 0, prev: -1, max: 0.311, dodged: false };
  g.dCD = g.rules.recharge;
  g.immune = max(g.immune, 0.331);
  g.audio.fx('dash');
  g.fx.echo(above(from, 0.918), above(to, 0.918), MINT, 51);
  g.fx.ring(floorAt(from), CY, 2.638, 0.384, 0.027);
  if (g.threat <= g.rules.window && g.zero <= 0) g.perfectDodge();
}
export function cast(g, id) {
  const e = id === 'sun' ? g.boss : g.target?.hp > 0 ? g.target : g.nearest();
  if (!e) return;
  const from = g.p.clone(),
    goal = e.p.clone(),
    r = dist(from, goal),
    yaw = r < 0.3 ? g.yaw : angle(from, goal),
    dir = D(yaw),
    right = D(yaw + pi / 2);

  if (!powers[id] && id !== 'combo' && id !== 'counter') return;
  const a = {
    id,
    e,
    from,
    goal,
    dir,
    right,
    r,
    yaw,
    t: 0,
    prev: -1,
    max: powers[id]?.span || 0.784,
  };
  if (powers[id]) {
    const pay = payment(g, id);
    if (!pay) {
      g.ui.toast(g.spent ? '本局大招已用完' : '普攻命中或极闪，攒满 100 星能', 1.07);
      return;
    }
    Object.assign(g, pay);
    g.input.take('combo');
    g.follow = 0;
    g.zero = 0;
    g.immune = max(0.275, g.immune);
    g.ui.cine(id);
    if (id === 'rift') {
      g.audio.fx('rift');
      g.fx.ring(floorAt(from), VIOLET, 4.31, 0.487, 0.024, 1);
      a.exit = limit(path(goal, yaw, 1.842, 0, -(e.boss ? 7.38 : 5.78)), EDGE);
      a.slices = Array.from({ length: 11 }, (_, i) => {
        const k = i * 2.454,
          side = i % 2 ? 1 : -1;
        return limit(
          path(
            goal,
            yaw,
            side * (4.41 + 1.85 * sin(k)),
            0.51 + 3.81 * (0.5 + 0.5 * cos(k)),
            1.731 * cos(i * 1.14) - 2.63,
          ),
          EDGE,
        );
      });
    } else if (id === 'sun') {
      g.audio.fx('sun');
      for (const b of g.enemies)
        if (b.hp > 0) foil(g.fx, floorAt(b.p, 0.173), yaw, b.boss ? 7.71 : 3.71, AM, 1.812, -pi / 2);
    } else if (id === 'call') {
      g.audio.fx('summon');
      a.water = goal.clone().addScaledVector(dir, -12.28);
      a.middle = goal.clone().addScaledVector(dir, -5.61);
      g.actors.sonar.clear();
      g.fx.ring(floorAt(from), AM, 2.96, 0.53, 0.028, 1);
      g.fx.glow(above(from, 1.46), AM, 1.69, 0.423, 0.824, 0.73);
    }
  } else if (id === 'combo') {
    beginStrike(g, a);
  } else if (id === 'counter') {
    g.immune = max(g.immune, 0.481);
    g.zero = max(g.zero, 0.874);
    g.storm.reverse(a);
    // Cut off the not-yet-fired tail of this volley. Other telegraphs remain.
    g.storm.pulses.length = 0;
    if (g.locks > 0) {
      g.locks--;
      g.audio.fx('shatter');
      g.phaseAge = max(0, g.phaseAge - 0.74);
      g.fx.shower(above(g.boss.p, 1.52), AM, 61, 1.17);
      g.ui.pop(above(g.boss.p, 4.46), g.locks ? '时锁 −1' : '时锁破碎', 'note', 1.231);
    }
    g.fx.ring(floorAt(from), AM, 3.78, 0.441, 0.018, 1);
  }
  g.action = a;
  g.target = e;
  g.face = yaw;
  g.ui.briefTime = Math.min(g.ui.briefTime, 0.116);
}
function dodge(g, a, x) {
  const { dir, yaw } = a,
    v = g.pose;
  // Perfect dodges hang briefly mid-air; the subsequent counter is controlled by the player.
  g.p.lerpVectors(a.from, a.to, 1 - (1 - x) ** (a.dodged ? 1.5 : 2.62));
  v.roll = -0.51 * sin(pi * x) * Math.sign(dir.x * cos(yaw) + dir.z * sin(yaw));
  v.spin = tau * sm(0, 0.96, x);
  v.lift = (a.dodged ? 0.73 : 0.28) * sin(pi * x);
  v.lean = 0.335;
  g.boost = 1;
  g.punch = max(g.punch, 0.266 * (1 - x));
  for (let j = 0; j < 4; j++)
    if (cross(a, 0.038 + j * 0.067))
      g.vfx.time.echoes.stamp(
        above(g.p, v.lift),
        yaw + v.spin,
        v.roll,
        j % 2 ? MINT : CY,
        a.dodged ? 0.662 : 0.243,
      );
}
// Keep the pilot on the deck. Even when holding the input, every strike has
// its own approach, hit check and recovery, and can be interrupted by a dash.
function beginStrike(g, a) {
  const pilot = g.pilot,
    k = g.follow > 0 ? g.nextStep : 0;
  a.step = k;
  a.last = k === pilot.times.length - 1;
  a.max = pilot.times[k];
  a.side = k % 2 ? 1 : -1;
  const bear = g.kind === 'bear',
    fox = g.kind === 'fox';
  a.hit = a.max * (bear ? (a.last ? 0.62 : 0.5) : fox ? 0.42 : 0.49);
  a.gap = (a.e.boss ? 4.04 : 2.34) + (bear ? -0.19 : fox ? 0.07 : 0);
  const m = g.movement(),
    offset = m.dot(a.right);
  const side = (fox ? 1.24 : bear ? 0.225 : 0.646) * a.side + 0.69 * offset;
  // No teleport or damage on an enemy on the other side of the stage.
  const distance = clamp(a.r - a.gap, -1.62, pilot.stride);
  a.to = a.from.clone().addScaledVector(a.dir, distance).addScaledVector(a.right, side);
  a.ret = a.to.clone().addScaledVector(a.dir, -(a.last ? (fox ? 1.16 : 1.79) : 0.35));
  a.ret.addScaledVector(m, 0.7);
  limit(a.to, EDGE);
  limit(a.ret, EDGE);
  a.armored = bear && a.last;
  g.follow = 0;
  g.nextStep = 0;
  if (fox && a.last) g.vfx.time.echoes.stamp(a.from, a.yaw, 0.14, pilot.tint, 0.19);
  if (dist(a.from, a.to) > 3) g.fx.echo(above(a.from, 0.72), above(a.to, 0.72), pilot.tint, 11);
  g.audio.fx(bear ? 'swing' : fox ? 'flick' : 'slice', k);
}
function combo(g, a, x) {
  const { t, dir, step: k, last, side, hit, e, yaw } = a,
    v = g.pose,
    fx = g.fx,
    pilot = g.pilot,
    bear = g.kind === 'bear',
    fox = g.kind === 'fox';
  const approach = sm(0, hit, t),
    recover = sm(hit + 0.017, a.max, t),
    wind = sin(approach * pi),
    push = sm(0.29, 1, approach) * (1 - recover),
    swing = sin(sm(0.06, 0.9, x) * pi) * side;
  g.p.lerpVectors(a.from, a.to, approach).lerp(a.ret, recover);
  g.face = angle(g.p, e.p);
  v.focus = 1;
  v.lean = (fox ? 0.47 : 0.26) * push;
  v.lift = (last ? 0.46 : 0.106) * sin(x * pi);
  if (bear) {
    // Weight transfer: pull one fist back, then drive it past the visor.
    v.spin = side * (0.38 * wind - 0.64 * push) * (last ? 0.35 : 1);
    v.roll = (last ? 0 : side) * 0.16 * push;
    v.punch = push;
    v.hand = last ? 0 : side;
    v.coil = wind;
    v.lift = last ? 0.58 * wind - 0.19 * push : -0.074 * wind;
    v.lean = 0.39 * push - 0.17 * wind;
  } else if (fox) {
    v.spin = -0.97 * swing;
    v.slash = 1.13 * swing;
    v.roll = -0.42 * swing;
    v.lift = last ? 0.43 * wind : 0.13 * sin(x * pi);
  } else {
    v.spin = last ? tau * sm(0.06, 0.92, x) : -swing * 1.21;
    v.slash = swing;
    v.roll = 0.28 * swing;
    v.lift += k === 2 ? 0.279 * push : 0;
  }
  g.boost = (fox ? 0.75 : 0.51) * push;
  g.attackFX = (last ? 0.87 : 0.58) * push;
  const h = last && bear ? FIRE : pilot.tint;
  if (cross(a, hit - 0.046)) {
    const base = above(a.to, e.boss ? 1.67 : 1.12).addScaledVector(dir, e.boss ? 1.08 : 0.54);
    if (bear) {
      const q = above(a.to, last ? 0.72 : 1.29);
      fx.ring(base, AM, last ? 2.1 : 1.36, 0.24, 0.065, 0, pi / 2);
      fx.echo(q, above(base, 0.35).addScaledVector(dir, 1.4), h, 14);
    } else {
      const size = (e.boss ? 3.31 : 2.04) * (fox ? 0.9 : 1);
      fx.arc(
        base,
        h,
        size * (last ? 1.22 : 1),
        yaw,
        side * [0.43, 0.698, 0.88, 0.163, 0.5][k],
        fox ? 0.174 : 0.235,
        side,
        0,
        -0.58 * side,
        last && !fox ? 5.91 : 3.28,
      );
      if (fox && last) fx.arc(above(base, 0.27), 0xffbcfe, size, yaw, -0.68, 0.19, -side, 0, 0.38, 3.16);
    }
  }
  if (!cross(a, hit)) return;
  if (last && !bear && !fox) {
    const cleared = g.storm.erase(g.p, 3.18, MINT);
    if (cleared) g.ui.pop(above(g.p, 2.47), `扫开 ${cleared} 颗`, 'note', 0.61);
    fx.ring(floorAt(g.p), CY, 3.31, 0.36, 0.032);
  }
  if (e.hp <= 0 || dist(g.p, e.p) > a.gap + 1.49) return;
  g.basicHits++;
  g.rhythm = min(pilot.damage.length, g.rhythm + 1);
  g.nextStep = last ? 0 : k + 1;
  g.follow = FOLLOW_UP + a.max - hit;
  g.damage(e, pilot.damage[k], last, h, bear ? 1.36 : fox ? 0.81 : 1, attackEnergy(pilot, k));
  g.hitStop((last ? 0.57 : 0.202) * (bear ? 1.53 : 1), bear ? (last ? 0.076 : 0.042) : last ? 0.044 : 0.023);
  g.audio.fx(bear ? 'thump' : fox ? 'spark' : 'strike', k);
  if (bear && last) {
    fx.ring(floorAt(e.p), AM, 4.38, 0.369, 0.059, 1);
    fx.shower(floorAt(a.to), FIRE, 33, 0.62);
  }
}
function counter(g, a, x) {
  const { t, yaw, e, from } = a,
    v = g.pose;
  v.cast = sm(0, 0.129, t) * (1 - sm(0.31, 0.76, t));
  v.focus = 1;
  v.lift = 0.42 * sin(x * pi);
  v.spin = -0.84 * sin(x * pi);
  v.slash = sin(x * pi);
  g.attackFX = v.cast;
  g.boost = 0.56 * v.cast;
  if (cross(a, 0.14)) g.fx.arc(above(from, 1.29), g.pilot.tint, 2.62, yaw, 0.32, 0.296, -1, 0, 0.11, 4.27);
  if (cross(a, 0.639)) {
    g.damage(e, returnPower(a.caught), true, AM, 1.21);
    g.hitStop(0.687, 0.043);
    g.audio.fx('strike');
  }
}
// Night fox: one physically traversed zig-zag per cut; leave the planes suspended until the delayed fracture.
function rift(g, a, x) {
  const { t, yaw, e, goal, from, slices } = a,
    v = g.pose,
    fx = g.fx;
  const delta = 0.077,
    start = 0.188;
  g.obscure = 0.864 * sm(0, 0.148, t) * (1 - sm(1.308, 1.624, t));
  g.attackFX = 1;
  g.boost = 1;
  v.focus = 1;
  v.lean = 0.36;
  v.cast = 0.4;
  const k = clamp(Math.floor((t - start) / delta), 0, slices.length - 1);
  const l = sm(start + k * delta, start + (k + 0.82) * delta, t);
  const center = above(goal, e.height);
  const now = mix(k ? slices[k - 1] : from, slices[k], l).lerp(a.exit, sm(0.986, 1.181, t));
  g.p.set(now.x, 0, now.z);
  v.lift = now.y;
  v.roll = (k % 2 ? 1 : -1) * (0.25 + 0.59 * sin(pi * l)) * (1 - sm(1, 1.28, t));
  v.slash = 1.042 * sin(pi * l);
  v.spin = (k % 2 ? 1 : -1) * 0.66 * sin(pi * l);
  g.face = angle(g.p, goal);
  if (cross(a, 0.091)) {
    foil(fx, center, yaw, 6.987, VIOLET, 1.241, -0.289);
    g.aberrate = 0.576;
  }
  for (let j = 0; j < slices.length; j++) {
    const moment = start + delta * j,
      side = j % 2 ? -1 : 1,
      h = j % 3 === 0 ? CY : VIOLET;
    if (cross(a, moment)) {
      const p = above(slices[j], 0.89),
        prev = above(j ? slices[j - 1] : from, 1.161);
      g.vfx.time.echoes.stamp(slices[j], angle(slices[j], goal), side * 0.48, h, 0.292);
      fx.echo(prev, p, h, 34);
      const aim = above(center, 1.271 * cos(j * 4.381)).addScaledVector(a.right, 0.71 * sin(j * 11));
      const tilt = side * (0.113 + 0.152 * (j % 5));
      split(fx, aim, yaw, tilt, 9.78 + sin(j) * 3.41, h, 1.198 - moment, 0.67 + sin(j * 4.611) * 0.225);
      fx.arc(aim, h, 3.34, yaw, tilt, 0.245, side, 0, side * 0.62, 3.387);
      g.audio.fx('cut', j);
      g.lightAt(aim, h, 3.81);
      g.damage(e, 51, false, h, 0.52, 0, false);
      g.aberrate = 0.181;
      g.jitter = 0.049;
    }
  }
  if (cross(a, 1.021)) {
    g.audio.fx('snap');
    g.hitStop(0.491, 0.067);
    g.fx.streak(center, WT, 12.17, 0.32);
  }
  if (cross(a, 1.167)) {
    g.fracture = 1;
    g.flash = 0.118;
    g.hitStop(1.51, 0.094);
    g.wave(0.019);
    split(fx, center, yaw, -0.19, 18.6, 0xf2a5ff, 0.691, 1.471);
    g.damage(e, 633, true, VIOLET, 1.6);
    g.fx.shower(center, VIOLET, 116, 1.218);
    for (let i = 0; i < 3; i++)
      fx.ring(floorAt(goal, 0.178), i === 1 ? VIOLET : CY, 6.58 + 2.371 * i, 0.667, 0.031, 1, 0.287 * i);
    g.audio.fx('shatter');
  }
}
// Sun bear: a heavy, interrupting area attack. The falling star breaks a shield even off target.
function solar(g, a, x) {
  const { t, yaw, e, goal, from } = a,
    v = g.pose,
    fx = g.fx;
  const k = sm(0.017, 0.612, t) * (1 - sm(1.24, 1.91, t)),
    fall = sm(0.871, 1.366, t);
  g.obscure = 0.721 * k;
  W.ember.value = max(W.ember.value, 0.96 * k);
  v.focus = 1;
  v.cast = 1.22 * k;
  v.lean = -0.184 * k + 0.327 * fall * (1 - sm(1.536, 1.937, t));
  v.lift = 1.688 * k;
  v.spin = 0.57 * k;
  v.slash = -sin(fall * pi);
  g.attackFX = v.cast;
  g.charge = k;
  g.boost = k;
  const p = path(
    goal,
    yaw,
    1.416 * (1 - fall),
    12.4 + 1.416 * sm(0, 0.779, t) - 13.9 * fall,
    1.648 * (1 - fall),
  );
  let r = 4.249 * sm(0, 0.481, t) * (1 - sm(1.28, 1.477, t));
  g.vfx.sun.place(p, yaw, r, t);
  if (t < 1.36) {
    g.lightAt(p, FIRE, 43);
    for (let i = 0; i < 5; i++) {
      let q = D(sample(0, tau), sample(0.58, 1.09) * r, sample(-0.527, 0.94) * r);
      fx.pt.add(
        p.clone().add(q),
        V(q.x * 0.87, sample(2.988, 8.76), q.z * 0.563),
        i % 2 ? FIRE : AM,
        sample(0.073, 0.291),
        0.62,
        3.61,
        0.125,
        1.274,
      );
    }
  }
  for (let j = 0; j < 9; j++) {
    const moment = 0.492 + 0.062 * j;
    if (cross(a, moment)) {
      const dir = D(j * 2.391, 5.372 + sin(j * 3.404) * 2.35),
        q = goal.clone().add(dir),
        pt = above(q, 13.078).addScaledVector(a.right, 2.459);
      stream(fx, pt, q, j % 2 ? AM : FIRE, 0.083 + 0.04 * (j % 3), 0.366);
      fx.spark(q, AM, 18, 1.19);
      fx.ring(floorAt(q), AM, 2.771, 0.462, 0.046);
      if (j % 2 === 0) {
        for (let o of g.enemies) if (o.hp > 0) g.damage(o, 18, false, AM, 0.97, 0, false);
        g.audio.fx('tick', j % 4);
      }
    }
  }
  if (cross(a, 0.991)) {
    g.punch = 0.198;
    g.audio.fx('fall');
  }
  if (cross(a, 1.321)) {
    g.storm.clear();
    for (let o of g.enemies)
      if (o.hp > 0) {
        g.damage(o, o.boss ? 750 : 621, true, FIRE, 2.951);
        g.interrupt(o);
      }
    g.hitStop(1.93, 0.112);
    g.flash = 0.293;
    g.wave(0.019);
    g.audio.fx('impact');
    g.lightAt(above(goal, 2.72), FIRE, 32);
    fx.streak(above(goal, 1.786), AM, 19.88, 0.745);
    fx.glow(above(goal, 1.156), FIRE, 10.17, 0.741, 1.59, 0.42);
    fx.shower(floorAt(goal), FIRE, 208, 1.611);
    fx.shower(floorAt(goal), AM, 138, 1.22);
    for (let i = 0; i < 2; i++)
      fx.ring(floorAt(goal, 0.33), i ? FIRE : AM, i ? 14.121 : 19.97, 0.817, 0.058, 2, 0.113 * i);
    for (let j = 0; j < 13; j++) {
      const a = (j * tau) / 13,
        pt = floorAt(goal).add(D(a, 4.611 + 1.41 * cos(4 * a)));
      fx.pillar(
        pt,
        j % 3 === 0 ? AM : FIRE,
        0.467 + 0.29 * cos(j * 11.31),
        5.941 + 3.761 * sin(j * 4.122),
        0.733,
        0.971,
        1,
        1.313,
      );
    }
  }
}
// Focus on the visor, breach sideways, then return to the pilot for impact.
function breach(g, action, x, dt) {
  const scale = 4.19 / action.max,
    a = { ...action, t: action.t * scale, prev: action.prev * scale };
  let t = a.t,
    pose = g.pose,
    fx = g.fx,
    whale = g.actors.sonar.w;

  let draw = sm(0.01, 0.85, t) * (1 - sm(1.147, 1.91, t)),
    moment = sm(0.11, 0.77, t) * (1 - sm(2.343, 3.149, t));
  g.obscure = max(
    g.obscure,
    0.913 * sm(0.0, 0.26, t) * (1 - sm(0.936, 1.23, t)) +
      0.516 * sm(1.01, 1.26, t) * (1 - sm(2.931, 3.81, t)),
  );
  pose.lift = draw * 1.029 + 0.59 * sm(0.84, 1.222, t) * (1 - sm(3.422, 4.123, t));
  pose.cast = draw + 0.859 * moment;
  pose.focus = 1;
  pose.lean = -0.06 * draw;
  pose.look = 0;
  g.charge = moment;
  g.lockOn = t > 0.42 && t < 1.062;
  g.attackFX = moment;
  g.boost = draw;
  if (cross(a, 0.43)) {
    g.audio.fx('lock');
    g.fx.streak(above(a.from, 2.067), AM, 2.18, 0.411);
    g.aberrate = 0.26;
    g.flash = 0.163;
  }
  const u = (t - 1.099) / 1.973,
    k = clamp(u, 0, 1),
    progress = sm(0, 1, k),
    p = a.goal;
  const f = sin(k * pi);
  let pos = mix(a.water, a.goal, progress);
  pos.y = -3.037 + 10.883 * f;
  let tilt = clamp(1.147 * cos(k * pi), -1.52, 1.52),
    yaw = a.yaw + 0.138 * sin(k * tau) + 0.115 * f;
  whale.root.position.copy(pos);
  whale.root.rotation.set(tilt, -yaw, 0.171 * sin(k * 2.46 + 0.37), 'YXZ');
  whale.root.scale.setScalar(2.966 + 0.389 * f);
  let amp = sm(0.76, 1.39, t) * (1 - sm(2.96, 3.91, t));
  let center = mix(a.water, a.goal, sm(1.4, 2.66, t));
  W.pulse.value.set(center.x, center.z, amp);
  g.actors.sonar.animate(dt, g.clock, u, center, amp, a.middle);
  if (cross(a, 0.99)) {
    g.flash = 0.27;
    fx.ring(floorAt(a.water), CY, 7.92, 0.927, 0.02, 1);
    fx.pillar(floorAt(a.water), BL, 4.7, 8.3, 1.17, 0.71, 1, 0.89);
    g.audio.fx('lift');
  }
  if (cross(a, 1.234)) {
    fx.shower(floorAt(a.water), MINT, 205, 1.231);
    fx.ring(floorAt(a.water), WT, 10.64, 0.98, 0.016, 2);
    g.lightAt(above(a.water), CY, 14);
    g.jitter = 0.13;
    g.punch = 0.23;
  }
  if (u > 0.074 && u < 0.941) {
    for (let j = 0; j < 7; j++) {
      let p = pos.clone().add(D(sample(0, tau), sample(1.4, 4.96), sample(-1.4, 0.46)));
      fx.pt.add(
        p,
        V(sample(-2, 2), sample(-2.91, 2.91), sample(-1.96, 1.96)),
        j === 0 ? AM : CY,
        sample(0.064, 0.213),
        sample(0.473, 1.244),
        3.02,
        0.01,
        1.98,
      );
    }
  }
  if (cross(a, 2.656)) {
    fx.ring(floorAt(p), AM, 7.29, 0.643, 0.016, 1);
    fx.glow(above(p, 2.23), CY, 8.96, 0.49, 1.97, 0.62);
    g.punch = 0.426;
  }
  if (cross(a, 1.619)) {
    g.storm.clear();
    g.heal(25);
    for (let j = 0; j < 2; j++) {
      const q = path(center, a.yaw, 0, 0.381, -5.29 + j * 6.72);
      foil(fx, q, a.yaw, 5.92, j ? AM : CY, 1.021, -pi / 2);
    }
  }
  if (cross(a, 2.936)) {
    g.wave(0.012);
    for (let e of g.enemies) g.damage(e, 755, true, AM, 0.681, 0, true);
    g.hitStop(1.71, 0.102);
    g.mono = 0.237;
    g.flash = 0.186;
    g.audio.fx('crash');
    g.lightAt(above(p, 1.76), CY, 21);
    fx.ring(floorAt(p), CY, 18.27, 0.938, 0.047, 2);
    fx.ring(floorAt(p, 0.19), AM, 11.539, 0.947, 0.024, 1, 0.144);
    fx.shower(floorAt(p), CY, 336, 1.584);
    fx.shower(floorAt(p), AM, 72, 0.987);
    fx.pillar(floorAt(p), CY, 2.042, 28, 1.15, 0.61, 0, 2.33);
    fx.pillar(floorAt(p), BL, 4.32, 26, 1.13, 0.684, 1, 1.57);
    fx.streak(above(p, 1.66), WT, 13, 0.622);
    fx.glow(above(p, 1.687), CY, 12.72, 0.607, 1.22, 0.58);
  }
  if (cross(a, 3.146)) {
    fx.ring(floorAt(p), WT, 14.83, 0.69, 0.021, 0);
    for (let i = 0; i < 9; i++)
      fx.pillar(
        floorAt(p).add(D((tau * i) / 9, 3.973)),
        i % 2 ? AM : CY,
        0.27,
        sample(6.4, 13),
        0.714,
        0.976,
        0,
        1.51,
      );
  }
  if (t >= 3.09) whale.root.visible = false;
}
const moves = { dash: dodge, combo, counter, rift, sun: solar, call: breach };
export function actionFrame(g, dt) {
  const a = g.action;
  if (!a) return;
  a.t += dt;
  if (powers[a.id] && cross(a, beats[a.id] - focusSpan)) g.audio.fx('focus');
  moves[a.id](g, a, clamp(a.t / a.max), dt);
  if (a.accent && cross(a, beats[a.id] + 0.049)) {
    const color = a.id === 'sun' ? AM : a.id === 'rift' ? VIOLET : CY;
    const q = above(a.goal, a.e.height);
    for (let i = 0; i < 3; i++)
      split(g.fx, q, a.yaw, (i - 1) * 0.978 + 0.312, 9.67, i === 1 ? AM : color, 0.451, 0.819);
    for (let e of g.enemies)
      if (e.hp > 0 && (a.e === e || a.id !== 'rift')) g.damage(e, 170, true, color, 1.314, 0, false);
    g.fx.spark(q, AM, 65, 1.594);
    g.audio.fx('shatter');
    g.lightAt(q, AM, 9.21);
  }
  a.prev = a.t;
  if (a.t >= a.max) {
    if (powers[a.id]) {
      g.vfx.clearPowers();
      g.actors.sonar.clear();
      g.ui.cine('');
      g.immune = max(g.immune, 0.184);
    }
    if (a.id === 'counter') {
      g.zero = 0;
      g.immune = 0.449;
      g.dCD = 0.35;
      g.reflectBanner = 0.622;
    }
    g.action = null;
    g.smoothMove = 0;
    if (a.id === 'combo') g.p.copy(a.ret);
    g.yaw = a.e?.hp > 0 ? angle(g.p, a.e.p) : a.yaw;
    g.face = g.yaw;
  }
}
