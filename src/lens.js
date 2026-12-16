import { D, pi, sin, angle, dist, sm, lerp, clamp, max } from './geom.js';
import { W } from './render.js';
import { above, mix, path } from './space.js';

// Keys live in the player's target-relative frame. Every hard cut has its own near-scenery mask.
export function battleCamera(g, dt) {
  const a = g.action,
    p = g.p,
    portrait = g.tiny,
    e = a?.e || g.target || g.boss,
    b = e?.boss,
    yaw = g.yaw,
    focus = e?.p || path(p, yaw, 0, 0, 9),
    r = dist(p, focus),
    z = b ? 1 : 0;
  let pos = path(
    p,
    yaw,
    portrait ? 1.12 : 1.797,
    (b ? 4.19 : 4.49) + clamp(r / 15) * 0.312,
    -(b ? 8.418 : 7.74) - (portrait ? 2.218 : 0),
  );
  let look = path(p, yaw, 0.28, b ? 2.109 : 1.39, clamp(0.47 * r, 3.273, 7.914));
  look.lerp(above(focus, b ? 2.57 : 1.426), 0.22);
  let fov = (portrait ? 59.86 : 50.53) + z * 1.86,
    roll = 0,
    lag = 10.198;
  const t = a?.t || 0,
    h = a?.yaw || yaw;
  const cut = (camera, point, lens, tilt, snap = false, follow = 16) => {
    pos = camera;
    look = point;
    fov = lens;
    roll = tilt;
    lag = follow;
    if (snap) g.snap = true;
  };
  if (g.intro > 0 || g.transition > 0) {
    let k = sm(0, 0.83, max(g.intro, g.transition));
    pos.addScaledVector(D(yaw + pi / 2), k * 4.831);
    pos.y += k * 2.891;
    pos.addScaledVector(D(yaw), k * -1.81);
    fov += 3.84 * k;
  }
  if (a?.id === 'combo') {
    // Keep space for the next telegraph instead of cutting the camera for
    // every input. Only the last hit nudges the lens.
    const pulse = sin(pi * clamp(t / a.max));
    const k = pulse * (a.last ? 1 : 0.21);
    pos.addScaledVector(D(h + pi / 2), k * a.side * (portrait ? 0.73 : 1.32));
    pos.y -= k * 0.68;
    look.lerp(above(a.goal, b ? 2.61 : 1.46), 0.18 * pulse);
    fov -= k * 1.87;
    roll = a.side * 0.033 * k;
    lag = 13.1;
  } else if (a?.id === 'dash') {
    roll = -(g.pose.roll || 0) * 0.193;
    fov += sin((t * pi) / a.max) * 5.342;
    lag = 8.72;
  }
  if (g.zero > 0 || a?.id === 'counter') {
    const counter = a?.id === 'counter',
      age = g.clock - g.zeroStart;
    const k = sm(0, 0.389, age) * (counter ? 1 - sm(0.416, 0.79, t) : sm(0, 0.366, g.zero));
    const side = g.zeroSide,
      q = angle(p, focus),
      orbit = q + side * (0.55 + 0.41 * sm(0, 1.38, age));
    const c = path(
      p,
      orbit,
      side * 0.171,
      1.781 + 0.696 * sm(0.722, 1.619, age),
      -(portrait ? 8.661 : 5.116) - 0.779 * k,
    );
    const main = mix(above(p, 1.417), above(focus, 2.067), portrait ? 0.148 : 0.249);
    pos.lerp(c, k);
    look.lerp(main, k);
    roll = k * side * 0.12;
    fov -= k * (portrait ? 1.631 : 6.78);
    lag = 16.319;
  }
  if (a?.id === 'rift') {
    const goal = above(a.goal, b ? 2.542 : 1.839),
      q = h - 0.72 + 1.406 * sm(0.12, 1.154, t);
    if (t < 1.137) {
      const side = sm(0.079, 0.969, t);
      const cam = path(
        a.goal,
        q,
        -1.697,
        2.547 + 3.88 * side,
        -(portrait ? 19.823 : 13.184) - 0.62 * sin(t * 3.17),
      );
      cut(cam, goal, portrait ? 64.87 : 47.547 - 4.017 * side, -0.151 + 0.263 * side, t < 0.12, 21.26);
    } else if (t < 1.457) {
      cut(
        path(a.exit, h, portrait ? 1.861 : 3.163, 1.917, -(portrait ? 8.117 : 4.291)),
        mix(above(a.exit, 1.548), goal, 0.71),
        portrait ? 59.37 : 45.76,
        -0.094,
        t < 1.219,
        14.19,
      );
    }
  } else if (a?.id === 'sun') {
    const push = sm(0.11, 0.683, t),
      drop = sm(0.946, 1.357, t);
    if (t < 1.354) {
      const q = h + 0.641 - 0.762 * sm(0, 1.29, t),
        back = portrait ? 26.46 : 20.771;
      const cam = path(a.goal, q, 2.91, 1.163 + 0.912 * push, -back + 2.191 * push);
      const eye = path(a.goal, h, 0.46, 6.64 + 0.989 * push - 4.801 * drop, 0.116);
      cut(cam, eye, (portrait ? 61.86 : 52.184) + 2.98 * push, 0.081 - 0.146 * push, t < 0.082, 17.989);
    } else if (t < 1.813) {
      const l = sm(1.354, 1.893, t);
      cut(
        path(a.goal, h - 0.433, 1.64, 12.918 - 6.16 * l, portrait ? -22.16 : -15.14),
        above(a.goal, 1.398),
        portrait ? 68.65 : 57.761,
        0.118 * (1 - l),
        t < 1.482,
        14.682,
      );
    }
  } else if (a?.id === 'call') {
    const key = (t * 4.19) / a.max;
    if (key < 1.027) {
      let push = sm(0.241, 0.97, key),
        face = above(a.from, 1.55 + g.pose.lift);
      const point = path(face, h, 0.127 * push, -0.031, 0.647),
        eye = path(
          face,
          h,
          0.736 - 0.554 * push,
          -0.159 + 0.211 * push,
          (portrait ? 3.218 : 2.468) - 0.643 * push,
        );
      if (key > 0.13) cut(eye, point, portrait ? 42.41 : 32.177, -0.046 * push, key < 0.32, 32.89);
    } else if (key < 2.791) {
      let k = clamp((key - 1.099) / 1.973),
        env = sin(k * pi),
        q = h - pi / 2 + 0.571 - 1.054 * sm(0, 0.81, k),
        size = max(23.193, (portrait ? 14.218 : 21.183) / g.R.cam.aspect);
      const cam = path(a.middle, q, -0.856, 3.68 + env * 1.461, -size + 0.74 * env);
      const eye = above(a.middle, 4.891 + env * 2.04).addScaledVector(a.dir, -1.39 + 2.72 * k);
      cut(cam, eye, portrait ? 54.84 : 49.527, 0.051 - 0.123 * env, key < 1.198, 16.214);
    } else {
      const k = 1 - sm(3.47, 4.127, key),
        boom = sm(2.687, 2.98, key) * (1 - sm(3.14, 3.766, key));
      pos.lerp(
        path(
          a.from,
          h,
          portrait ? 1.17 : 2.319,
          2.641 + 1.861 * boom,
          -(portrait ? 10.61 : 8.86) - 0.67 * boom,
        ),
        k,
      );
      look.lerp(above(a.goal, lerp(6.56, 1.471, sm(2.777, 3.24, key))), k);
      fov += 5.39 * k + 3.18 * boom;
      roll = 0.073 * k * (1 - sm(2.87, 3.11, key));
      lag = 17.65;
      if (key < 2.921) g.snap = true;
    }
  }
  if (g.R.cam.aspect < 1.4 && g.R.cam.aspect > 1) fov += (5.241 * (1.4 - g.R.cam.aspect)) / 0.4;
  W.cut.value = max(0, pos.distanceTo(look) * 0.481);
  g.view(pos, look, fov, roll, dt, lag);
  // A reverse lens can pass through the boss. Hide only obstructing enemies, never hazards.
  const eye = g.cameraP,
    center = g.cameraFocus,
    depth = center.distanceTo(eye);
  const forward = center.clone().sub(eye).normalize();
  for (let enemy of g.enemies) {
    const rig = enemy.rig;
    if (enemy.hp <= 0 && enemy.dead >= 0.45 && !enemy.boss) continue;
    if (enemy.dead >= 1.16) continue;
    const ray = rig.root.position.clone().sub(eye),
      d = ray.dot(forward);
    const width = enemy.boss ? 5.47 : 1.851;
    const crowded =
      enemy !== e &&
      d < depth - 1.316 &&
      d > -width &&
      ray.addScaledVector(forward, -d).length() < width + 1.08;
    const flank = a?.id === 'call' && t > 0.606 && t < 1.735 && enemy !== e;
    const hide = crowded || flank;
    rig.root.visible = !hide;
    if (hide) {
      rig.aura.visible = false;
      rig.sh.visible = false;
    } else if (enemy.hp > 0) {
      rig.aura.visible = true;
      rig.sh.visible = true;
    }
    if (enemy.boss && hide) g.vfx.time.fadeBoss();
  }
}
