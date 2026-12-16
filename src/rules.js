// All time windows in seconds. World time and player time advance separately.
export const difficulties = {
  rush: {
    title: '强袭',
    hp: 4620,
    guard: 330,
    opening: 0,
    window: 0.235,
    zero: 1.92,
    recharge: 0.72,
    limit: 0,
  },
  hard: {
    title: '绝境',
    hp: 8120,
    guard: 510,
    opening: 0,
    window: 0.153,
    zero: 1.64,
    recharge: 0.85,
    limit: 90,
  },
  practice: {
    title: '训练',
    hp: 4620,
    guard: 330,
    opening: 0,
    window: 0.28,
    zero: 2.12,
    recharge: 0.72,
    limit: 0,
  },
};
export const names = ['蚀冠 · 玄鳐', '双卫 · 玄鳐', '日蚀 · 玄鳐'];
// A pilot owns a single signature. Attacks are one input / one hit; the final
// entry in each string has a distinct perk. Durations exclude hit stop.
export const pilots = {
  hare: {
    name: '潮羽',
    serial: 'K–07',
    animal: '兔',
    ultimate: 'call',
    style: '回旋',
    perk: '末段扫开近身星雨',
    pace: 1,
    dash: 6.25,
    stride: 5.9,
    tint: 0x42ecff,
    damage: [40, 45, 54, 81],
    times: [0.252, 0.27, 0.318, 0.41],
  },
  bear: {
    name: '炽岩',
    serial: 'B–12',
    animal: '熊',
    ultimate: 'sun',
    style: '重拳',
    perk: '末段减伤，重拳易破势',
    pace: 0.87,
    dash: 5.1,
    stride: 5.4,
    tint: 0xff9229,
    damage: [78, 89, 146],
    times: [0.4, 0.46, 0.69],
  },
  fox: {
    name: '夜绫',
    serial: 'F–03',
    animal: '狐',
    ultimate: 'rift',
    style: '快攻',
    perk: '交错突进，收招最快',
    pace: 1.17,
    dash: 7.21,
    stride: 7.43,
    tint: 0xd77bff,
    damage: [28, 31, 33, 39, 73],
    times: [0.184, 0.19, 0.202, 0.221, 0.351],
  },
};
export const powers = {
  call: {
    name: '鲸跃',
    title: '星鲸破海',
    effect: '清弹回血',
    english: 'TIDAL BREACH',
    color: '#74efff',
    span: 2.58,
  },
  sun: {
    name: '坠日',
    title: '赤曜坠天',
    effect: '全场打断',
    english: 'SOLAR FALL',
    color: '#ffaf61',
    span: 2.02,
  },
  rift: {
    name: '千隙',
    title: '千隙瞬斩',
    effect: '单体爆发',
    english: 'FLASH CUT',
    color: '#daa9ff',
    span: 1.63,
  },
};
export const CHAIN = 3.5,
  MAX_ENERGY = 100,
  FOLLOW_UP = 0.64;
// Only a landed primary hit or a perfect dodge can charge the meter. Its
// spent state is terminal, even in the training room (reset to try again).
export function chargeAfter(energy, spent, amount) {
  return spent ? 0 : Math.min(MAX_ENERGY, energy + amount);
}
export function attackEnergy(pilot, step) {
  const length = pilot.times.length;
  return 6 / (length - 1) + (step === length - 1 ? 4 : 0);
}
export function canCast({ pilot, energy, spent }, id) {
  return !spent && energy >= MAX_ENERGY && id === pilot.ultimate;
}
export function payment(state, id) {
  return canCast(state, id) ? { energy: 0, spent: true } : null;
}
export const returnPower = (caught) => 73 + Math.min(68, caught * 2);
export const ZERO_SPEED = 0.05;
export const fieldSpeed = (zero, special, counter) => (special ? 0 : zero || counter ? ZERO_SPEED : 1);
export const getPhase = (hp, max) => (hp > max * 0.68 ? 0 : hp > max * 0.34 ? 1 : 2);
export const rank = (n) =>
  n >= 72 ? 'SSS' : n >= 48 ? 'SS' : n >= 30 ? 'S' : n >= 20 ? 'A' : n >= 10 ? 'B' : 'C';
// Time until a moving disc first overlaps the stationary player, not until its centre arrives.
// Used for both the warning and the input check, including near misses and grazing hits.
export function contact(x, z, vx, vz, radius) {
  const far = x * x + z * z - radius * radius,
    v = x * vx + z * vz,
    speed = vx * vx + vz * vz;
  if (far <= 0) return 0;
  if (speed < 1e-9 || v >= 0) return Infinity;
  const det = v * v - speed * far;
  return det < 0 ? Infinity : (-v - Math.sqrt(det)) / speed;
}
export function inside(s, x, z) {
  if (s.kind === 'lane') {
    const dx = x - s.from.x,
      dz = z - s.from.z,
      along = dx * s.dir.x + dz * s.dir.z;
    return (
      along >= -0.7 && along <= s.length + 0.3 && Math.abs(dx * s.dir.z - dz * s.dir.x) <= s.radius + 0.23
    );
  }
  if (s.kind === 'pool' || s.kind === 'self') return Math.hypot(x - s.aim.x, z - s.aim.z) <= s.radius + 0.18;
  return false;
}
const sets = [
  ['fan', 'pool', 'spiral', 'lane', 'self'],
  ['cage', 'lane', 'fan', 'pool', 'spiral', 'self'],
  ['spiral', 'cage', 'lane', 'fan', 'self', 'pool', 'cage'],
];
export function pattern(phase, index, slot, hard) {
  if (slot !== 4) return (index + slot) % 3 === 1 ? 'lane' : (index + slot) % 3 === 2 ? 'pool' : 'wing';
  const set = sets[phase];
  if (hard && phase === 0 && index % set.length === 4) return 'cage';
  return set[index % set.length];
}
export function shrink(phase, age, hard) {
  if (phase !== 2) return 22;
  return Math.max(hard ? 9.85 : 12.8, 22 - age * (hard ? 2.81 : 1.43));
}

// A single optional, timed follow-up per special. The edge is generous in real time
// because only the attack animation slows down, not the input clock.
export const beats = { rift: 1.11, sun: 1.226, call: 1.709 };
export const focusSpan = 0.192;
export function inBeat(id, t) {
  return t >= beats[id] - focusSpan && t < beats[id];
}
export function lockHits(phase, hard) {
  return hard && phase === 2 ? 2 : 0;
}
export function healthAfter(hp, damage, locks) {
  return Math.max(locks > 0 ? 1 : 0, hp - damage);
}
