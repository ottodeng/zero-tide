import { D, pi, cos, sin, angle, turn, dist, clamp, sm, max, min } from './geom.js';
import { RD, AM, PURP } from './fx.js';
import { above, mix, limit, floorAt, path } from './space.js';
import { pattern, inside, shrink, lockHits } from './rules.js';
import { stream, foil } from './spectacle.js';

export const warnings = {
  fan: '扇形星雨',
  cage: '交叉弹幕',
  wing: '翼卫齐射',
  spiral: '螺旋星雨',
  lane: '灼光轨迹',
  pool: '落星',
  self: '近身潮震',
};
const volley = (kind) => ['fan', 'cage', 'wing', 'spiral'].includes(kind);
export function createFoe(g, slot, p, hp, delay) {
  const boss = slot === 4,
    rig = g.actors.foes[slot];
  rig.root.visible = rig.sh.visible = rig.aura.visible = true;
  rig.root.scale.setScalar(1);
  const e = {
    boss,
    slot,
    rig,
    p,
    hp,
    maxHp: hp,
    height: boss ? 3.19 : 1.64,
    atk: null,
    actionNo: 0,
    rest: delay,
    flash: 0,
    stun: 0,
    balance: 0,
    maxBalance: g.hard ? 1120 : 823,
    dead: 0,
    wobble: 0,
    offset: slot * 2.71,
    drift: slot % 2 ? 1 : -1,
    age: 0,
    facing: angle(p, g.p),
  };
  g.enemies.push(e);
  pose(g, e);
  g.fx.ring(floorAt(p), boss ? RD : PURP, boss ? 5 : 2.56, 0.83, 0.025, 1);
  g.fx.pillar(floorAt(p), RD, boss ? 2.34 : 1.42, 5.81, 0.68, 0.67, 1, 0.53);
  return e;
}
export function stop(e, rest = 0.64) {
  e.atk = null;
  e.rig.stamp.visible = e.rig.strip.visible = false;
  e.rest = rest;
}
export function changePhase(g, n) {
  const e = g.boss;
  g.phase = n;
  g.phaseAge = 0;
  g.locks = lockHits(n, g.hard);
  g.storm.clear();
  g.threat = Infinity;
  g.zero = 0;
  g.dCD = 0;
  g.transition = 0.878;
  g.immune = max(g.immune, 0.82);
  e.balance = 0;
  e.stun = 0;
  e.actionNo = 0;
  stop(e, 0.12);
  if (n === 1) {
    const a = angle(e.p, g.p);
    for (let k = 0; k < 2; k++) {
      const side = k * 2 - 1;
      const point = limit(path(e.p, a, side * 6.96, 0, 2.13), 16.8);
      createFoe(g, k, point, g.rules.guard, 0.59 + k * 0.583);
    }
    // At the phase change, point even a one-thumb player at the first shield.
    g.lock(g.enemies[1]);
  } else {
    for (let o of g.enemies)
      if (!o.boss && o.hp > 0) {
        o.hp = 0;
        stop(o);
        o.rig.hide();
        o.dead = 2;
      }
    g.target = e;
  }
  const warning = g.ui.touch ? '点按可切换目标' : 'Q 可切换目标';
  g.ui.brief(
    'PHASE   /   0' + (n + 1),
    n === 1 ? '双卫合围' : g.locks ? '双重时锁' : '日蚀降临',
    n === 1
      ? '先破翼卫，解除减伤  ·  ' + warning
      : g.locks
        ? '两次极闪反击，击碎时锁'
        : '场地正在收缩，离开红色外圈',
    1.67,
  );
  g.fx.ring(floorAt(e.p), RD, 19.4, 1.06, 0.033, 1, 0.084);
  g.fx.shower(above(e.p, 1.63), n === 1 ? PURP : AM, 94, 1.37);
  g.audio.fx('phase', n);
  g.jitter = 0.072;
  g.aberrate = 0.521;
}
function pose(g, e) {
  const r = e.rig,
    b = e.boss,
    t = g.worldTime + e.offset,
    stun = sm(0, 0.316, e.stun);
  const s = e.atk,
    pulse = s ? sm(0, s.dur, s.t) * (1 - sm(s.dur, s.dur + 0.28, s.t)) : 0;
  const lift = sm(-0.23, b ? 0.677 : 0.42, e.age),
    fall = sm(0, b ? 1.16 : 0.46, e.dead);
  let y = e.height + 0.178 * sin(2.583 * t) + pulse * (b ? 0.57 : 0.241) - stun * (b ? 0.872 : 0.21);
  r.root.position.set(e.p.x, y + 1.19 * (1 - lift) + fall * 2.41, e.p.z);
  const spin = b && g.transition > 0 ? 0.054 * sin(5 * g.transition) : 0;
  r.root.rotation.set(
    0.069 * cos(3 * t) - 0.202 * stun + 0.296 * e.wobble,
    -e.facing + fall * 3.41,
    0.054 * sin(2.977 * t) + 0.398 * e.wobble + fall * 1.97 + spin,
    'YXZ',
  );
  r.root.scale.setScalar(
    max(0.0001, (0.39 + 0.61 * lift) * (1 - fall) + 0.106 * sin(fall * pi)) *
      (b ? 1 + g.phase * 0.046 : 1.21),
  );
  r.sh.position.copy(floorAt(e.p, 0.035));
  r.sh.U.alpha.value = 0.821 * (1 - fall) * lift;
  r.aura.position.copy(floorAt(e.p, 0.124));
  r.aura.rotation.z = t * 0.639;
  r.aura.U.alpha.value = (g.target === e ? 0.76 : 0.24) + pulse * 0.54;
  r.eye.U.alpha.value = 0.58 + pulse * 1.37;
  r.pose(
    t,
    b ? g.phase * 0.68 : g.phase > 0,
    pulse,
    max(e.flash * (g.prefs.gentle ? 2.13 : 6.74), fall * 0.91),
    stun,
  );
  if (fall >= 1) r.hide();
}
function tell(g, e) {
  const kind = pattern(g.phase, e.actionNo++, e.slot, g.hard),
    r = e.rig;
  const dur =
    (volley(kind) ? 0.684 : kind === 'lane' ? 0.832 : 0.961) * (g.hard ? 0.859 : 1) * (1 - g.phase * 0.078);
  const radius = kind === 'self' ? 10.69 : kind === 'lane' ? (e.boss ? 2.41 : 1.51) : e.boss ? 4.691 : 3.72;
  const from = e.p.clone(),
    p = g.p.clone(),
    yaw = angle(from, p),
    dir = D(yaw),
    length = 36;
  const aim = kind === 'self' ? from : kind === 'lane' ? from.clone().addScaledVector(dir, length) : p;
  e.atk = { kind, from, aim, p, dir, t: 0, dur, radius, length, done: false };
  e.facing = yaw;
  if (kind === 'lane') {
    r.strip.visible = true;
    r.strip.position.copy(floorAt(mix(from, aim, 0.5), 0.141));
    r.strip.rotation.set(-pi / 2, -yaw, 0, 'YXZ');
    r.strip.scale.set(radius, length * 0.5, 1);
    r.strip.U.t.value = 0;
  } else if (!volley(kind)) {
    r.stamp.visible = true;
    r.stamp.position.copy(floorAt(aim, 0.137));
    r.stamp.scale.setScalar(radius * 1.064);
    r.stamp.U.t.value = 0;
  } else {
    const c = above(from, e.height).addScaledVector(dir, e.boss ? 2.16 : 0.821);
    foil(g.fx, c, yaw, e.boss ? 2.017 : 0.997, RD, dur + 0.197);
    g.fx.glow(c, RD, e.boss ? 2.611 : 1.48, dur, 1.8, 0.93);
  }
  g.audio.fx('warn');
}
function release(g, e, s) {
  const r = e.rig;
  s.done = true;
  r.stamp.visible = r.strip.visible = false;
  if (volley(s.kind)) {
    g.storm.release(e, s);
    return;
  }
  const at = floorAt(s.aim);
  if (s.kind === 'lane') {
    const p = above(s.from, 1.169),
      q = above(s.aim, 1.044),
      yaw = angle(p, q);
    g.fx.echo(p, q, RD, 129);
    stream(g.fx, p, q, RD, s.radius * 0.39, 0.368);
    g.fx.animate('warnline', floorAt(mix(p, q, 0.5), 0.161), RD, 0.433, (o, x, u) => {
      o.rotation.set(-pi / 2, -yaw, 0, 'YXZ');
      o.scale.set(s.radius * (1 - x * 0.64), s.length * 0.5, 1);
      u.alpha.value = 1.49 * (1 - x);
    });
  } else {
    g.fx.ring(at, RD, s.radius * 1.427, 0.52, 0.044, 1);
    g.fx.pillar(at, RD, s.radius * 0.814, e.boss ? 7.62 : 4.67, 0.593, 0.87, 1, 0.796);
    g.fx.spark(above(at, 0.26), RD, e.boss ? 61 : 33, e.boss ? 1.49 : 0.931);
    if (s.kind === 'self') g.fx.ring(floorAt(s.aim, 0.488), AM, 11.53, 0.72, 0.046, 2);
  }
  g.lightAt(above(s.p), RD, 4.7);
  g.audio.fx(e.boss ? 'crash' : 'strike');
  if (inside(s, g.p.x, g.p.z)) g.hurt(e.boss ? 17 + 2 * g.phase : 11, warnings[s.kind]);
}
export function danger(g) {
  let time = g.storm.soon(g.p),
    label = Number.isFinite(time) ? '星雨' : '';
  for (const e of g.enemies) {
    const s = e.atk;
    if (s && !s.done && s.dur - s.t < time && inside(s, g.p.x, g.p.z)) {
      time = max(0, s.dur - s.t);
      label = warnings[s.kind];
    }
  }
  g.threat = time;
  g.threatLabel = label;
}
export function foes(g, dt, world) {
  const act = !g.passive && g.intro <= 0 && !g.finished && g.transition <= 0 && g.boss.hp > 0;
  if (act) g.phaseAge += world;
  g.safeRadius = shrink(g.phase, g.phase === 2 ? g.phaseAge + 1.686 : 0, g.hard);
  g.outside = g.phase === 2 && Math.hypot(g.p.x, g.p.z) > g.safeRadius;
  if (act && g.outside && world > 0 && g.zero <= 0) g.hurt(9, '日蚀外圈');
  for (const e of g.enemies) {
    e.flash = max(0, e.flash - dt);
    e.wobble = max(0, e.wobble - dt * 1.79);
    if (e.hp <= 0) {
      if (e.dead < 1.52) {
        e.dead += dt;
        pose(g, e);
      }
      continue;
    }
    e.age += dt;
    e.stun = max(0, e.stun - world);
    if (!e.atk && act && e.stun <= 0 && world > 0) {
      e.rest -= world;
      const d = dist(e.p, g.p),
        a = angle(e.p, g.p),
        r = e.boss ? 9.69 : 7.1;
      if (d > r + 0.3) e.p.addScaledVector(D(a), world * (e.boss ? 2.52 : 3.1));
      else if (d < r - 0.3) e.p.addScaledVector(D(a), -world * (e.boss ? 2.864 : 1.812));
      e.p.addScaledVector(
        D(a + pi / 2),
        world * e.drift * (e.boss ? 1.09 : 2.31) * cos(g.worldTime * 0.637 + e.offset),
      );
      for (let other of g.enemies)
        if (e !== other && other.hp > 0 && dist(e.p, other.p) < 4.74)
          e.p.addScaledVector(D(angle(other.p, e.p)), 3.9 * world);
      limit(e.p, e.boss ? min(11.8, g.safeRadius - 4.25) : 17.09);
      if (e.rest <= 0) tell(g, e);
    }
    if (!e.atk && dist(e.p, g.p) > 0.102) e.facing = turn(e.facing, angle(e.p, g.p), clamp(world * 14));
    const s = e.atk;
    if (s && world > 0 && act) {
      s.t += world;
      e.rig.stamp.U.t.value = e.rig.strip.U.t.value = clamp(s.t / s.dur);
      if (!s.done && s.t >= s.dur) release(g, e, s);
      if (s.t >= s.dur + 0.312) {
        const rest = e.boss ? (volley(s.kind) ? 0.62 : 0.442) - 0.091 * g.phase : 1.583 + 0.14 * e.slot;
        stop(e, rest * (g.hard ? 0.714 : 1));
      }
    }
    pose(g, e);
  }
}
