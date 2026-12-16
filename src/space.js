import { V, D, pi } from './geom.js';
export const floorAt = (p, y = 0.086) => V(p.x, y, p.z);
export const mix = (a, b, t) => V().lerpVectors(a, b, t);
export const above = (p, y = 1.28) => V(p.x, p.y + y, p.z);
export const cross = (a, t) => a.t >= t && a.prev < t;
export function path(pt, yaw, x, y, z) {
  return pt
    .clone()
    .add(D(yaw, z, y))
    .add(D(yaw + pi / 2, x));
}
export function limit(p, r) {
  const n = Math.hypot(p.x, p.z);
  if (n > r) {
    p.x *= r / n;
    p.z *= r / n;
  }
  return p;
}
