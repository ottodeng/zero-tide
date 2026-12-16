import {
  T,
  pi,
  tau,
  sin,
  cos,
  rng,
  abs,
  max,
  min,
  clamp,
  Hull,
  group,
  surround,
  xy,
  metal,
  lit,
  ink,
  steel,
  chrome,
  iron,
  navy,
  gold,
  brass,
  copper,
  ice,
  azure,
  warm,
  lamp,
} from './geom.js';
import { standard } from './render.js';
import { floorDisk, ocean } from './deck.js';
import { whale } from './actors.js';
const ceramic = metal(0x9ba4ac, 0.38, 0.35),
  slate = metal(0x374764, 0.6, 0.33),
  stained = metal(0x117b87, 0.26, 0.19),
  cobalt = metal(0x132d4d, 0.61, 0.35),
  bars = lit(0xfc9f4b, 1.12),
  turq = lit(0x39ddeb, 1.17),
  ivory = metal(0xdac8ac, 0.46, 0.31);
export const EDGE = 20.5;
const cbox = (h, m, a, r, z, w, d, l) => h.box(m, [sin(a) * r, cos(a) * r, z], w, d, l, [0, 0, -a]);
function navigationGate(parent) {
  const hub = group(parent, 0, 9.7, -39),
    bandA = group(hub),
    bandB = group(hub);
  const h = new Hull(),
    p = new Hull(),
    q = new Hull();
  h.hoop(ink, [0, 0, 0], 10.65, 0.924, null, 112, 12)
    .hoop(copper, [0, 0, 0.056], 11.45, 0.424, null, 112)
    .hoop(brass, [0, 0, 0.385], 11.7, 0.11, null, 112);
  h.hoop(steel, [0, 0, 0.446], 9.89, 0.409, null, 112)
    .hoop(gold, [0, 0, 0.657], 9.58, 0.105, null, 112)
    .hoop(lamp, [0, 0, 0.767], 9.457, 0.058, null, 112);
  h.hoop(ceramic, [0, 0, -1.008], 10.17, 0.32, null, 100).hoop(ice, [0, 0, -1.163], 9.794, 0.085, null, 112);
  h.hoop(brass, [0, 0, 0.813], 10.92, 0.103, null, 112)
    .hoop(steel, [0, 0, 1], 10.37, 0.122, null, 112)
    .hoop(turq, [0, 0, 1.06], 10.66, 0.025, null, 112);
  surround(144, (a, s, c, i) => {
    cbox(h, i % 6 ? brass : gold, a, 10.673, 0.996, i % 6 ? 0.079 : 0.109, i % 6 ? 0.332 : 0.587, 0.102);
    if (i % 3 === 0) cbox(p, i % 9 ? ivory : ice, a, 8.824, 0, 0.056, i % 9 ? 0.135 : 0.4, 0.067);
  });
  surround(12, (a, s, c, i) => {
    let d = tau / 12;
    for (let [m, r, z, R] of [
      [ivory, 11.15, 0.753, 0.218],
      [bars, 10.063, 0.957, 0.059],
      [ink, 10, 1, 0.194],
    ])
      h.tor(m, [0, 0, z], r, R, a + 0.05, a + d - 0.05, null, 9);
    h.tor(gold, [0, 0, 0.991], 11.142, 0.047, a + 0.075, a + d - 0.075, null, 9);
    h.local([s * 10.488, c * 10.488, 0.91], [0, 0, -a], () => {
      h.plate(
        iron,
        [0, 0, 0],
        [
          [-0.74, 1.22],
          [-0.64, -0.437],
          [0, -1.68],
          [0.64, -0.437],
          [0.74, 1.22],
          [0, 1.897],
        ],
        0.57,
        0.113,
      );
      h.plate(
        i % 3 === 0 ? gold : ceramic,
        [0, 0, 0.396],
        [
          [-0.53, 1.07],
          [-0.47, -0.458],
          [0, -1.574],
          [0.47, -0.458],
          [0.53, 1.07],
          [0, 1.753],
        ],
        0.137,
        0.041,
      );
      h.gem(ink, [0, 0, 0.487], 0.453, 1.146, 0.211);
      h.gem(i % 3 ? lamp : ice, [0, 0, 0.681], 0.171, 0.603, 0.073);
      cbox(h, gold, 0, 1.258, 0.366, 0.13, 1.1, 0.154);
    });
    let start = a + 0.073;
    q.tor(copper, [0, 0, 0], 12.38, 0.046, start, a + d - 0.047, null, 10);
    q.tor(turq, [0, 0, 0.02], 12.606, 0.018, start, a + d - 0.139, null, 10);
    q.gem(gold, [s * 12.392, c * 12.392, 0], 0.145, 0.28, 0.145, [0, 0, -a]);
    p.tor(i % 4 === 0 ? ice : gold, [0, 0, 0], 8.605, 0.033, start, a + d - 0.029, null, 11);
    p.gem(ice, [s * 8.592, c * 8.592, 0.081], 0.077, 0.251, 0.121, [0, 0, -a]);
  });
  for (let s of [-1, 1]) {
    h.local([s * 11.873, -7.71, 0], [0, 0, -s * 0.059], () => {
      h.cyl(ink, [0, -7, 0], 1.14, 2.66, 17, 10).cyl(brass, [0, -0.292, 0], 1.75, 1.17, 1.338, 12);
      h.lathe(
        iron,
        [0, 0.29, 0],
        [
          [1.1, 0],
          [1.8, 1.143],
          [1.8, 1.352],
          [1.42, 1.66],
          [1.597, 1.84],
          [1.597, 2.21],
          [1.2, 2.64],
          [0.449, 3.217],
          [0.2, 4.72],
        ],
        20,
      );
      for (let j = 0; j < 4; j++)
        h.hoop(j === 2 ? lamp : gold, [0, 1.42 + j * 0.37, 0], 1.772 - j * 0.079, 0.083, xy, 24);
      h.cyl(stained, [0, 5.144, 0], 0.64, 1.124, 4.026, 10);
      h.cyl(brass, [0, 7.514, 0], 0.472, 0.821, 0.974, 10);
      h.cyl(gold, [0, 8.737, 0], 0.008, 0.423, 1.988, 12);
      h.box(lamp, [0, 5.113, 1.029], 0.181, 4.5, 0.093, [-0.113, 0, 0]);
    });
  }
  h.bake(hub, standard);
  p.bake(bandA, standard);
  q.bake(bandB, standard);
  return {
    hub,
    update(t) {
      bandA.rotation.z = t * 0.082;
      bandB.rotation.z = -t * 0.039;
    },
  };
}
function towerMesh() {
  const t = new Hull();
  t.lathe(
    iron,
    [0, 0, 0],
    [
      [1.75, -13],
      [1.75, -5],
      [2, -3],
      [2, 0.02],
      [1.7, 0.22],
      [1.72, 2.5],
      [1.44, 4.8],
      [1.21, 5.4],
      [1.038, 10.6],
    ],
    20,
  );
  t.cyl(slate, [0, 2.38, 0], 1.765, 2.16, 4.77, 16).cyl(copper, [0, 0, 0], 2.29, 2.32, 0.37, 18);
  t.lathe(
    brass,
    [0, 4.08, 0],
    [
      [1.723, -1.3],
      [1.909, -0.934],
      [1.934, -0.71],
      [1.693, -0.621],
      [1.63, 0.333],
      [1.952, 0.574],
      [1.966, 0.841],
      [1.71, 0.977],
      [1.427, 1.37],
    ],
    28,
  );
  for (let y of [1.19, 3.9, 4.5, 6.6, 10.842, 11.3, 11.922, 12.325]) {
    let R = y < 2 ? 2.226 : y < 5 ? 1.87 : y < 7 ? 1.432 : 1.62;
    t.hoop(y > 11 && y < 12 ? gold : brass, [0, y, 0], R, 0.09, xy, 26, 6);
    t.cyl(ink, [0, y - 0.085, 0], R, R, 0.123, 28);
  }
  t.cyl(cobalt, [0, 8.417, 0], 1.24, 1.331, 5.471, 22);
  surround(12, (a, s, c, j) => {
    t.local([1.36 * s, 8.35, 1.36 * c], [0, a, 0], () => {
      t.box(stained, [0, 0, 0], 0.571, 4.83, 0.163);
      t.box(j % 3 ? bars : lamp, [0, 0.076, 0.095], j % 3 ? 0.176 : 0.32, 4.426, 0.031);
      t.box(j % 3 ? brass : ivory, [0.323, 0, 0.012], 0.116, 4.87, 0.37);
      t.box(ink, [0, 1.56, 0.119], 0.58, 0.117, 0.021);
      t.box(gold, [0, -1.64, 0.119], 0.58, 0.147, 0.021);
    });
    if (!(j % 2)) {
      t.local([0, 0, 0], [0, a, 0], () => {
        t.box(ceramic, [0, 1.743, 2.12], 0.63, 5.752, 0.474, [-0.153, 0, 0]);
        t.box(gold, [0, 2.02, 2.345], 0.31, 4.287, 0.069, [-0.154, 0, 0]);
        t.box(brass, [0, 7.98, 1.661], 0.402, 6.523, 0.46, [-0.108, 0, 0]);
        t.box(ink, [0, 7.311, 1.986], 0.244, 3.604, 0.153, [-0.108, 0, 0]);
        t.box(ice, [0, 7.262, 2.08], 0.081, 3.226, 0.053, [-0.108, 0, 0]);
        t.box(steel, [0, 12.94, 1.248], 0.276, 2.475, 0.362, [-0.399, 0, 0]);
        t.gem(gold, [0, 14.124, 0.828], 0.126, 0.447, 0.138);
      });
    }
  });
  t.lathe(
    iron,
    [0, 11.079, 0],
    [
      [1.282, -0.541],
      [1.658, 0.114],
      [1.69, 0.423],
      [1.673, 0.498],
      [1.339, 1.477],
      [0.919, 2.059],
      [0.441, 2.473],
      [0.344, 2.614],
    ],
    24,
  );
  t.egg(copper, [0, 12.314, 0], 1.381, 1.32, 1.381, null, 18);
  t.hoop(warm, [0, 12.4, 0], 1.448, 0.06, xy, 24);
  t.cyl(gold, [0, 14.144, 0], 0.202, 0.576, 1.33, 12);
  t.cyl(iron, [0, 15.62, 0], 0.061, 0.19, 2.452, 8).gem(ice, [0, 16.976, 0], 0.113, 0.39, 0.113);
  return t.geometry();
}
function wharf(root) {
  const h = new Hull();
  h.lathe(
    iron,
    [0, 0, 0],
    [
      [11, -17.7],
      [15, -8.839],
      [17.6, -8.612],
      [18.313, -7.35],
      [18.533, -4.72],
      [20.64, -2.385],
      [21.565, -1.997],
      [22.389, -0.521],
      [21.973, -0.099],
    ],
    96,
  );
  for (let [r, y, w, m] of [
    [21.91, -0.163, 0.142, brass],
    [22.198, -0.331, 0.191, ink],
    [22.368, -0.444, 0.134, gold],
    [22.42, -0.52, 0.054, warm],
    [21.883, -1.229, 0.162, chrome],
    [20.71, -2.199, 0.164, azure],
    [18.47, -6.14, 0.27, copper],
  ])
    h.hoop(m, [0, y, 0], r, w, xy, 96);
  for (let [r, y, w, m] of [
    [21.94, 0.018, 0.061, brass],
    [21.735, 0.036, 0.046, ice],
    [20.699, 0.009, 0.016, gold],
  ])
    h.hoop(m, [0, y, 0], r, w, xy, 128);
  surround(64, (a, s, c, i) => {
    h.local([s * 21.848, 0, c * 21.848], [0, a, 0], () => {
      const main = i % 4 === 2;
      h.box(ink, [0, -0.104, 0.37], 1.866, 0.37, 0.81);
      h.box(main ? gold : chrome, [0, 0.111, 0.363], 1.81, 0.106, 0.694);
      h.box(main ? lamp : turq, [0, 0.156, 0.239], main ? 1.157 : 0.86, 0.044, 0.115);
      h.box(steel, [0, -1.339, 0.199], 0.672, 2.548, 0.71, [0.24, 0, 0]);
      if (main) {
        h.cyl(iron, [0, 0.409, 0.484], 0.709, 0.854, 0.826, 10);
        h.cyl(brass, [0, 0.825, 0.484], 0.568, 0.74, 0.213, 12);
        h.cyl(ink, [0, 1.104, 0.484], 0.325, 0.518, 0.449, 12);
        h.cyl(lamp, [0, 1.18, 0.484], 0.323, 0.39, 0.345, 16);
        h.hoop(gold, [0, 1.363, 0.484], 0.339, 0.075, xy, 16);
        h.egg(brass, [0, 1.404, 0.484], 0.349, 0.189, 0.349, null, 12);
        h.box(ink, [0, 0.539, -0.171], 0.27, 0.59, 0.18, [0.27, 0, 0]);
        h.box(ice, [0, 0.527, -0.282], 0.083, 0.498, 0.08, [0.28, 0, 0]);
      }
    });
  });
  // A ribbed transition below the orrery and mooring cables.
  for (let s of [-1, 1]) {
    h.tube(
      copper,
      [
        [s * 2, -2.1, -22],
        [s * 5, -4.05, -27],
        [s * 8, -3.81, -32],
        [s * 11.8, -2, -39],
      ],
      0.47,
      20,
      9,
    );
    for (let j = 0; j < 3; j++) {
      let off = 1.11 * j;
      let knots = [
        [s * 12, 4.48 + off, -39],
        [s * 16, 3.87 + off, -33],
        [s * 19.243, 4.553 + off, -29],
        [s * 23.24, 9.25 + off, -26],
      ];
      h.tube(j === 1 ? brass : iron, knots, j === 1 ? 0.128 : 0.073, 22, 6);
      if (j === 2)
        h.tube(
          turq,
          knots.map((p) => [p[0], p[1] - 0.232, p[2]]),
          0.029,
          24,
          5,
        );
    }
    h.tube(
      steel,
      [
        [s * 23.24, 9.25, -26],
        [s * 28.19, 5, -20],
        [s * 31, 4.26, -12],
        [s * 32.5, 7.8, -3],
      ],
      0.122,
      20,
      6,
    );
    h.tube(
      brass,
      [
        [s * 23.24, 10.15, -26],
        [s * 28.19, 5.92, -20],
        [s * 31, 5.16, -12],
        [s * 32.5, 8.8, -3],
      ],
      0.059,
      20,
      6,
    );
  }
  h.bake(root, standard);
  const tower = towerMesh();
  for (let [x, y, z, s] of [
    [23.24, -1.85, -26, 1.34],
    [32.5, -2.92, -3, 1.08],
    [26.8, -3.3, 27, 1.72],
    [9.21, -3.388, 34, 0.86],
    [19, -3, -44, 0.67],
  ])
    for (let sign of [-1, 1]) {
      const obj = new T.Mesh(tower, standard);
      obj.position.set(x * sign, y, z);
      obj.rotation.y = 0.1;
      obj.scale.setScalar(s * (x === 26.8 && sign === -1 ? 0.72 : 1));
      root.add(obj);
    }
  return tower;
}
function cityTile(seed) {
  const h = new Hull(),
    rnd = rng(seed);
  for (let j = 0; j < 10; j++) {
    let base = 1.24 + rnd() * 2.05,
      y = 7 + rnd() * 13.5 + (j === 0 ? 12 : 0),
      x = j === 0 ? 0 : sin(j * 2.2) * (6 + rnd() * 12),
      z = j === 0 ? 0 : cos(j * 2.2) * (6 + rnd() * 12);
    h.local([x, 0, z], [0, rnd() * 2, 0], () => {
      h.cyl(j % 3 ? slate : iron, [0, (y - 16) / 2, 0], base * 0.946, base * 1.53, y + 16, 8);
      h.cyl(j % 2 ? brass : steel, [0, y - 0.9, 0], base * 1.11, base * 1.197, 1.56, 8);
      h.cyl(bars, [0, y - 1.61, 0], base * 1.23, base * 1.23, 0.33, 8);
      if (j % 2 === 0) {
        h.cyl(cobalt, [0, y + 1.71, 0], 0.18, base * 0.995, 3.56, 6);
        h.cyl(iron, [0, y + 4, 0], 0.023, 0.26, 4.4, 6).gem(
          j ? warm : ice,
          [0, y + 6.45, 0],
          0.091,
          0.353,
          0.091,
        );
      }
      surround(4, (a, s, c, i) => {
        h.box(
          i % 3 ? brass : ceramic,
          [s * base * 0.948, y * 0.4, c * base * 0.948],
          base * 0.21,
          y * 0.97,
          0.594,
          [0, a, 0],
        );
        h.box(
          j % 2 ? bars : turq,
          [s * base * 1.032, y * 0.58, c * base * 1.032],
          base * 0.55,
          y * 0.61,
          0.073,
          [0, a, 0],
        );
      });
    });
  }
  return h.geometry();
}
function skiffMesh() {
  let s = new Hull();
  s.egg(navy, [0, 0, 0], 0.617, 0.52, 2.605, null, 16);
  s.egg(ivory, [0, 0.38, -0.309], 0.541, 0.41, 1.464, null, 14);
  s.plate(
    ink,
    [0, -0.11, 0.44],
    [
      [-2.422, 1.232],
      [0, -1.827],
      [2.422, 1.232],
      [0, 0.683],
    ],
    0.066,
    0.046,
    xy,
  );
  for (let d of [-1, 1]) {
    s.egg(brass, [d * 0.656, 0.1, 0.778], 0.22, 0.245, 0.9, null, 12);
    s.egg(ice, [d * 0.656, 0.1, 1.622], 0.152, 0.173, 0.151, null, 10);
    s.box(azure, [d * 0.656, 0.1, 2.89], 0.062, 0.062, 2.56);
  }
  return s.geometry();
}
export function port(scene, hi) {
  const root = group(scene);

  const ambient = group(scene);
  const gate = navigationGate(root);
  wharf(root);
  const water = ocean(scene);
  const disk = floorDisk(root, hi);
  const tiles = [3, 18, 27].map(cityTile),
    seed = rng(151);
  for (let i = 0; i < 32; i++) {
    let a = (i * tau) / 32,
      r = 65 + seed() * 59;
    if (i === 16) continue;
    let obj = new T.Mesh(tiles[i % 3], standard);
    obj.position.set(sin(a) * r, -14, cos(a) * r);
    obj.rotation.y = a;
    obj.scale.setScalar(0.622 + 0.551 * seed());
    root.add(obj);
  }
  let craft = [],
    gSkiff = skiffMesh();
  for (let i = 0; i < 12; i++) {
    let o = new T.Mesh(gSkiff, standard);
    ambient.add(o);
    o.scale.setScalar(0.35 + 0.52 * seed());
    craft.push(o);
  }
  const migration = [];
  for (let i = 0; i < 3; i++) {
    let w = whale(ambient, false, true);
    w.root.scale.setScalar(i ? 1.16 : 2.55);
    migration.push(w);
  }
  function step(t) {
    gate.update(t);
    for (let i = 0; i < craft.length; i++) {
      let r = 39 + ((i * 5.24) % 42),
        a = t * (0.053 + (i % 3) * 0.018) + i * 5.12 + 0.214;
      let obj = craft[i];
      obj.position.set(sin(a) * r, 6.23 + abs(13 * sin(i * 3.93)) + 1.65 * cos(t * 0.43 + i), -r * cos(a));
      obj.rotation.set(0.067 * sin(t * 1.35 + i), -a - pi / 2, 0.165);
    }
    for (let i = 0; i < 3; i++) {
      let w = migration[i];
      let a = t * 0.045 + 1.08 - 0.123 * i;
      w.root.position.set(66 * sin(a), 21.7 - i * 2.61 + 2.7 * cos(t * 0.47 + i * 0.62), -68 * cos(a));
      w.root.rotation.set(-0.12 * sin(t * 0.47 + i) + 0.036, -a - pi / 2, 0.164);
      w.pose(t * 0.367 + i * 0.8);
    }
  }
  function quality(hi, hdr) {
    let ratio = innerWidth / innerHeight,
      w = hi ? Math.min(1250, Math.max(740, innerWidth * 0.78)) : 578;
    let rt = disk.getRenderTarget();
    if (!hdr) rt.texture.type = T.UnsignedByteType;
    rt.setSize(Math.round(w), Math.round(clamp(w / ratio, 310, 1050)));
  }
  return { root, disk, gate, water, ambient, step, quality };
}
