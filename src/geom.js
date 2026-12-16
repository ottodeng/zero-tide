// A small offline mesh workshop. Rigid parts are baked to a single indexed draw each.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { T };
export const pi = Math.PI,
  tau = pi * 2,
  { sin, cos, abs, pow, sqrt, atan2, max, min, exp, round, floor } = Math;
export const clamp = (a, x = 0, y = 1) => max(x, min(y, a)),
  lerp = (a, b, t) => a + (b - a) * t,
  sm = (a = 0, b = 1, x) => {
    let t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  D = (a, r = 1, y = 0) => V(sin(a) * r, y, -cos(a) * r),
  angle = (a, b) => atan2(b.x - a.x, a.z - b.z),
  delta = (a) => atan2(sin(a), cos(a)),
  turn = (a, b, t) => a + delta(b - a) * clamp(t),
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  smooth = (k, dt) => 1 - exp(-k * dt),
  sample = (a, b) => a + (b - a) * Math.random();
export function rng(s = 7) {
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export function group(parent, x = 0, y = 0, z = 0) {
  let g = new T.Group();
  g.position.set(x, y, z);
  parent?.add(g);
  return g;
}
const defs = new Map();
export function metal(hex, m = 0.25, r = 0.32, l = 0) {
  const k = [hex, m, r, l].join(',');
  if (defs.has(k)) return defs.get(k);
  let c = new T.Color(hex);
  let a = [c.r, c.g, c.b, m, r, l];
  defs.set(k, a);
  return a;
}
export const lit = (hex, l = 2) => metal(hex, 0, 0, l);
export const ink = metal(0x0b1527, 0.5, 0.35),
  steel = metal(0x435773, 0.78, 0.26),
  chrome = metal(0x98afcc, 0.93, 0.18),
  iron = metal(0x222e43, 0.73, 0.28),
  glass = metal(0x03152a, 0.45, 0.085),
  navy = metal(0x123559, 0.48, 0.26),
  pearl = metal(0xe3f2ff, 0.22, 0.23),
  enamel = metal(0x72a8ba, 0.44, 0.27),
  gold = metal(0xffaf46, 0.82, 0.22),
  brass = metal(0xc48040, 0.76, 0.34),
  copper = metal(0x9a4d31, 0.72, 0.29),
  candy = metal(0xff4a19, 0.2, 0.29),
  orange = metal(0xff8722, 0.34, 0.23),
  ice = lit(0x76f8ff, 3),
  azure = lit(0x14baff, 2.4),
  mint = lit(0x30ffdb, 1.65),
  warm = lit(0xffab41, 2.45),
  lamp = lit(0xffdf99, 3.1),
  pink = lit(0xff2172, 3.3),
  red = lit(0xff3516, 3),
  white = lit(0xf4fdff, 2.8);
const vec = (a) => (a?.isVector3 ? a : V(...(a || [0, 0, 0])));
const Q = new T.Quaternion(),
  M = new T.Matrix4(),
  N = new T.Matrix3(),
  E = new T.Euler(),
  S = V(1, 1, 1),
  U = V(0, 1, 0),
  P = V(),
  A = V();
const cache = new Map();
function primitive(k, f) {
  if (!cache.has(k)) cache.set(k, f());
  return cache.get(k);
}
export class Hull {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.m = [];
    this.i = [];
    this.xf = null;
  }
  put(geom, mat, pos, rot, scale) {
    let attr = geom.attributes,
      idx = geom.index?.array,
      base = this.p.length / 3;
    let quat = rot?.isQuaternion ? rot : Q.setFromEuler(E.set(...(rot || [0, 0, 0]), 'YXZ'));
    M.compose(vec(pos), quat, scale ? vec(scale) : S);
    if (this.xf) M.premultiply(this.xf);
    N.getNormalMatrix(M);
    let color = mat || steel,
      colors = attr.tint?.array,
      settings = attr.coat?.array;
    for (let j = 0; j < attr.position.count; j++) {
      P.fromBufferAttribute(attr.position, j).applyMatrix4(M);
      A.fromBufferAttribute(attr.normal, j).applyMatrix3(N).normalize();
      this.p.push(P.x, P.y, P.z);
      this.n.push(A.x, A.y, A.z);
      if (colors) {
        this.c.push(colors[j * 3], colors[j * 3 + 1], colors[j * 3 + 2]);
        this.m.push(settings[j * 3], settings[j * 3 + 1], settings[j * 3 + 2]);
      } else {
        this.c.push(color[0], color[1], color[2]);
        this.m.push(color[3], color[4], color[5]);
      }
    }
    if (idx) {
      for (let j = 0; j < idx.length; j++) this.i.push(base + idx[j]);
    } else for (let j = 0; j < attr.position.count; j++) this.i.push(base + j);
    return this;
  }
  // Bake a short local transform, for example a strip of tilted louvers.
  local(p, r, f, s) {
    let o = this.xf;
    this.xf = new T.Matrix4().compose(
      vec(p),
      new T.Quaternion().setFromEuler(new T.Euler(...r, 'YXZ')),
      s ? vec(s) : S,
    );
    if (o) this.xf.premultiply(o);
    f(this);
    this.xf = o;
    return this;
  }
  box(m, p, w, h, d, r, round = 0) {
    const g = round
      ? primitive('b' + [w, h, d, round], () => new RoundedBoxGeometry(w, h, d, 2, round))
      : primitive('u', () => new T.BoxGeometry(1, 1, 1));
    return this.put(g, m, p, r, round ? null : [w, h, d]);
  }
  egg(m, p, x, y = x, z = x, r, n = 24) {
    return this.put(
      primitive('s' + n, () => new T.SphereGeometry(1, n, Math.ceil(n * 0.63))),
      m,
      p,
      r,
      [x, y, z],
    );
  }
  cyl(m, p, rt, rb, h, n = 24, r) {
    let d = Math.max(rt, rb);
    let q = primitive('d' + [rt / d, rb / d, n], () => new T.CylinderGeometry(rt / d, rb / d, 1, n));
    return this.put(q, m, p, r, [d, h, d]);
  }
  rod(m, a, b, r, r2 = r, n = 10) {
    a = vec(a);
    b = vec(b);
    let d = V().subVectors(b, a),
      h = d.length();
    return this.cyl(
      m,
      V().lerpVectors(a, b, 0.5),
      r2,
      r,
      h,
      n,
      new T.Quaternion().setFromUnitVectors(U, d.normalize()),
    );
  }
  hoop(m, p, R, r, rot, n = 48, q = 7) {
    return this.put(
      primitive('t' + [R, r, n, q], () => new T.TorusGeometry(R, r, q, n)),
      m,
      p,
      rot,
    );
  }
  tor(m, p, R, r, start, end, rot, n = 32) {
    let z = new T.TorusGeometry(R, r, 6, n, end - start);
    z.rotateZ(start);
    return this.put(z, m, p, rot);
  }
  gem(m, p, x, y = x, z = x, r) {
    return this.put(
      primitive('dia', () => new T.OctahedronGeometry(1)),
      m,
      p,
      r,
      [x, y, z],
    );
  }
  lathe(m, p, pairs, n = 32, r, s) {
    return this.put(
      new T.LatheGeometry(
        pairs.map(([x, y]) => new T.Vector2(x, y)),
        n,
      ),
      m,
      p,
      r,
      s,
    );
  }
  plate(m, p, pts, d = 0.1, bevel = 0.02, r = null) {
    let shape = new T.Shape(pts.map((z) => new T.Vector2(...z)));
    shape.closePath();
    let g = new T.ExtrudeGeometry(shape, {
      depth: d,
      bevelEnabled: bevel > 0,
      bevelSegments: 2,
      bevelSize: bevel,
      bevelThickness: bevel,
      curveSegments: 3,
    });
    g.translate(0, 0, -d / 2);
    return this.put(g, m, p, r);
  }
  tube(m, pts, r = 0.03, n = 24, q = 6) {
    return this.put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(vec)), n, r, q, false), m);
  }
  skin(m, nu, nv, func) {
    let g = new T.BufferGeometry(),
      pts = [],
      idx = [],
      cols = [],
      par = [];
    let colored = typeof m === 'function';
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        let u = i / nu,
          v = j / nv,
          p = func(u, v);
        pts.push(...p);
        if (colored) {
          let t = m(u, v, p);
          cols.push(t[0], t[1], t[2]);
          par.push(t[3], t[4], t[5]);
        }
        if (i > 0 && j > 0) {
          let k = j * (nu + 1) + i;
          idx.push(k - nu - 2, k - nu - 1, k, k - nu - 2, k, k - 1);
        }
      }
    g.setIndex(idx);
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    if (colored) {
      g.setAttribute('tint', new T.Float32BufferAttribute(cols, 3));
      g.setAttribute('coat', new T.Float32BufferAttribute(par, 3));
    }
    g.computeVertexNormals();
    return this.put(g, m);
  }
  geometry() {
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('tint', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('coat', new T.Float32BufferAttribute(this.m, 3));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
  bake(parent, material, p = [0, 0, 0]) {
    let o = new T.Mesh(this.geometry(), material);
    o.position.copy(vec(p));
    parent?.add(o);
    return o;
  }
}
export function surround(n, f, ang = 0) {
  for (let i = 0; i < n; i++) {
    let a = ang + (i * tau) / n;
    f(a, sin(a), cos(a), i);
  }
}
export const xy = [pi / 2, 0, 0],
  yz = [0, pi / 2, 0],
  rx = [0, 0, pi / 2];
