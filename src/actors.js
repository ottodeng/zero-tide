import {
  T,
  pi,
  tau,
  min,
  max,
  clamp,
  sin,
  cos,
  abs,
  lerp,
  sm,
  rng,
  Hull,
  group,
  surround,
  xy,
  yz,
  metal,
  lit,
  ink,
  steel,
  chrome,
  iron,
  glass,
  navy,
  pearl,
  gold,
  brass,
  copper,
  candy,
  orange,
  ice,
  azure,
  mint,
  warm,
  lamp,
  pink,
  white,
} from './geom.js';
import { coat } from './render.js';
const black = metal(0x080d1b, 0.16, 0.3),
  orangeCloth = metal(0xff3912, 0.04, 0.55),
  shell = metal(0xf2fbff, 0.23, 0.22),
  pale = metal(0xaac4d3, 0.53, 0.24),
  amber = metal(0xffa61c, 0.46, 0.26),
  coal = metal(0x1a1731, 0.5, 0.23),
  plum = metal(0x482855, 0.56, 0.22),
  berry = metal(0xc11342, 0.56, 0.24),
  burn = lit(0xff1b49, 3.35),
  hot = lit(0xff8a48, 2.77);
function sup(x, p) {
  return Math.sign(x) * Math.pow(abs(x), p);
}
function egg(h, m, p, x, y, z, l = 0.83, k = 0.78, tilt = 0) {
  h.skin(m, 40, 24, (u, v) => {
    let a = u * tau,
      b = (v - 0.5) * pi,
      t = sup(sin(b), l),
      r = sup(cos(b), l);
    return [p[0] + x * r * sup(cos(a), k) * (1 + tilt * t), p[1] + y * t, p[2] + z * r * sup(sin(a), k)];
  });
}
function reactor(h, p, r, dir, em = ice, caseM = pearl, n = 36) {
  h.local(
    p,
    dir,
    () => {
      h.cyl(ink, [0, 0, 0], 0.92, 1, 0.34, n, xy).cyl(caseM, [0, 0, 0.15], 0.897, 0.921, 0.189, n, xy);
      h.hoop(gold, [0, 0, 0.26], 0.783, 0.058, null, n).cyl(iron, [0, 0, 0.255], 0.729, 0.735, 0.154, n, xy);
      h.hoop(em, [0, 0, 0.328], 0.542, 0.059, null, n).egg(
        glass,
        [0, 0, 0.299],
        0.457,
        0.455,
        0.165,
        null,
        18,
      );
      h.egg(em, [0, 0, 0.435], 0.232, 0.232, 0.075, null, 16);
      surround(8, (a, s, c, i) =>
        h.box(i % 2 ? chrome : ink, [0.697 * s, 0.697 * c, 0.337], 0.081, 0.115, 0.025, [0, 0, -a]),
      );
    },
    [r, r, r],
  );
}
function cloth(parent, mat, side, wide, long, ofs, fabric, trim) {
  const n = 22,
    geo = new T.PlaneGeometry(1, 1, n, 2),
    p = geo.attributes.position;
  for (let [name, color] of [
    ['tint', fabric.slice(0, 3)],
    ['coat', fabric.slice(3)],
  ]) {
    let a = [];
    for (let j = 0; j < 3; j++)
      for (let i = 0; i <= n; i++)
        a.push(...(name === 'tint' && ((i > 18 && i < 21) || j === 0) ? trim.slice(0, 3) : color));
    geo.setAttribute(name, new T.Float32BufferAttribute(a, 3));
  }
  const mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false;
  parent.add(mesh);
  return (t, speed, wind) => {
    for (let j = 0; j <= 2; j++)
      for (let i = 0; i <= n; i++) {
        let w = j - 1,
          a = i / n,
          l = (long + speed * 0.28) * a;
        let tail = 0.16 * sin(a * 8.9 - t * 6 + ofs) * a,
          ff = sin(a * 6.8 + ofs - t * 5.7);
        p.setXYZ(
          j * (n + 1) + i,
          side * (0.114 + 0.32 * l) + 0.12 * ff * l + wind * a,
          0.142 * l -
            0.23 * l * l * (1 - speed * 0.82) +
            tail +
            0.07 * ff +
            w * wide * (1 - 0.45 * a) +
            speed * 0.16 * l,
          0.184 + l - abs(w) * a ** 8 * 0.114,
        );
      }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
}
// Shared pressure shell, different silhouettes. Accents are baked with the
// mesh rather than colouring a post-process layer over the whole frame.
function livery(kind) {
  if (kind === 'bear')
    return {
      shell: metal(0xff710d, 0.28, 0.24),
      pearl: metal(0xffae25, 0.35, 0.25),
      navy: metal(0x3e2134, 0.56, 0.27),
      orangeCloth: metal(0x6f0f21),
      orange: brass,
      amber: metal(0xd4420e, 0.43, 0.24),
      ice: lamp,
      azure: warm,
      mint: hot,
      candy: berry,
      pale: metal(0x762c18),
    };
  if (kind === 'fox')
    return {
      shell: metal(0x7647bf, 0.29, 0.21),
      pearl: metal(0xe4cdff, 0.21, 0.24),
      navy: metal(0x281640, 0.51, 0.24),
      orangeCloth: metal(0xc41468),
      orange: plum,
      amber: metal(0x7c1fc7, 0.45, 0.24),
      ice: lit(0xff65c6, 2.95),
      azure: lit(0xae65ff, 2.82),
      mint: lit(0xff66de, 2),
      candy: pink,
      pale: metal(0xd89cfb),
    };
  return { shell, pearl, navy, orangeCloth, orange, amber, ice, azure, mint, candy, pale };
}
function roundEar(h, s, paint) {
  const { shell, ice } = paint;
  h.egg(ink, [s * 0.12, 0.064, 0], 0.289, 0.277, 0.135);
  h.egg(shell, [s * 0.12, 0.071, 0], 0.271, 0.263, 0.163);
  for (const z of [-1, 1]) {
    h.egg(coal, [s * 0.12, 0.081, z * 0.116], 0.194, 0.182, 0.071);
    h.hoop(gold, [s * 0.12, 0.081, z * 0.16], 0.161, 0.018);
    h.egg(amber, [s * 0.12, 0.081, z * 0.173], 0.131, 0.126, 0.029);
    h.hoop(ice, [s * 0.12, 0.081, z * 0.202], 0.082, 0.01, null, 24);
  }
}
function bearGauntlet(h, s, paint) {
  const { shell, pearl, ice } = paint;
  h.local([s * 0.19, -0.37, -0.063], [0.28, 0, s * 0.19], () => {
    h.cyl(ink, [0, 0.064, 0], 0.219, 0.295, 0.294, 12);
    h.cyl(gold, [0, 0.19, 0], 0.235, 0.245, 0.07, 12);
    h.box(shell, [0, -0.036, 0], 0.557, 0.347, 0.552, null, 0.078);
    h.cyl(coal, [0, -0.19, 0], 0.305, 0.323, 0.12, 12);
    h.hoop(ice, [0, -0.161, 0], 0.311, 0.017, xy, 24);
    h.box(iron, [0, -0.292, 0], 0.54, 0.219, 0.532, null, 0.069);
    for (let j = -1; j <= 1; j++) {
      h.box(pearl, [s * 0.064, -0.338, j * 0.171], 0.451, 0.171, 0.144, null, 0.041);
      h.box(brass, [s * 0.054, -0.339, j * 0.171], 0.153, 0.177, 0.143, null, 0.025);
    }
    h.egg(shell, [-s * 0.231, -0.239, -0.121], 0.102, 0.137, 0.103);
    reactor(h, [s * 0.274, 0, 0], 0.166, [0, (s * pi) / 2, 0], warm, coal, 18);
    h.box(ink, [0, 0, 0.277], 0.276, 0.131, 0.022, null, 0.016);
    for (let j = -1; j <= 1; j++) h.box(warm, [j * 0.077, 0, 0.291], 0.042, 0.09, 0.011, [0, 0, -0.23]);
  });
}
function foxEar(h, s, paint) {
  const outline = [
    [-0.229, 0.041],
    [-0.156, 0.28],
    [0.295, 0.593],
    [0.249, 0.209],
    [0.139, -0.087],
  ];
  for (const [mat, scale, z, depth] of [
    [ink, 1, 0, 0.122],
    [paint.shell, 0.93, 0, 0.163],
    [paint.pearl, 0.79, -0.082, 0.04],
    [plum, 0.61, -0.113, 0.039],
    [paint.ice, 0.32, -0.139, 0.015],
    [paint.azure, 0.48, 0.097, 0.023],
  ]) {
    h.plate(
      mat,
      [0, 0.028, z],
      outline.map(([x, y]) => [s * (0.024 + (x - 0.024) * scale), 0.18 + (y - 0.18) * scale]),
      depth,
      0.009,
    );
  }
  h.gem(gold, [s * 0.21, 0.277, -0.109], 0.063, 0.087, 0.032);
}
// The three tapered tails move independently and fold together in a dash.
function foxTails(parent, mat, paint) {
  const fans = [-1, 0, 1].map((s, i) => {
    const joint = group(parent, 0.114 * s, -0.219, 0.209),
      h = new Hull();
    const length = i === 1 ? 1.34 : 1.61;
    h.skin(
      (u, v) =>
        v > 0.81
          ? paint.pearl
          : v > 0.78
            ? paint.ice
            : v > 0.7
              ? plum
              : v > 0.678
                ? gold
                : u > 0.47
                  ? paint.shell
                  : metal(0xaa69e0),
      24,
      40,
      (u, v) => {
        const r = (0.099 + 0.246 * v) * Math.pow(max(0, sin(pi * v)), 0.613);
        return [
          0.027 * s * v + r * cos(tau * u),
          -0.29 * sin(pi * v) + 0.746 * v * v + r * sin(tau * u),
          v * length,
        ];
      },
    );
    h.hoop(gold, [0, -0.097, 0.183], 0.095, 0.024);
    h.gem(paint.ice, [0, 0.762, length], 0.036, 0.099, 0.046, [-0.674, 0, 0]);
    h.bake(joint, mat);
    return joint;
  });
  return (t, speed, cast) =>
    fans.forEach((q, i) => {
      const s = i - 1;
      q.rotation.set(
        0.044 + 0.13 * sin(t * 3.18 + i) - cast * 0.31,
        s * (0.94 - 0.437 * speed) + 0.12 * cos(t * 3.42 + i),
        s * 0.11,
        'YXZ',
      );
    });
}
// Forward in local space is -Z. One rig is shared by the hangar and the arena.
export function pilot(parent, kind) {
  const paint = livery(kind),
    bear = kind === 'bear',
    fox = kind === 'fox';
  const { shell, pearl, navy, orangeCloth, orange, amber, ice, azure, mint, candy, pale } = paint;
  const mat = coat(1),
    root = group(parent),
    hips = group(root, 0, 0.91, 0),
    head = group(hips, 0, 0.553, -0.04),
    body = new Hull(),
    helmet = new Hull(),
    eyes = [],
    legs = [],
    arms = [],
    wings = [],
    ears = [],
    jets = [];
  if (bear) {
    hips.scale.set(1.17, 1.084, 1.116);
    head.scale.set(0.985, 0.94, 1);
  } else if (fox) {
    hips.scale.set(0.966, 1.028, 0.977);
    head.scale.set(1.032, 0.898, 1.01);
  }
  const wag = fox ? foxTails(hips, mat, paint) : null;
  // Pressure hull, opaque pearl back and framed smoked lens.
  egg(helmet, ink, [0, 0.01, 0], 0.647, 0.529, 0.561, 0.88, 0.85, 0.039);
  egg(helmet, shell, [0, 0.045, 0.014], 0.651, 0.519, 0.562, 0.87, 0.81, 0.044);
  for (let [m, lo, hi, rows] of [
    [glass, 0, 1.055, 22],
    [gold, 1.055, 1.092, 2],
    [iron, 1.092, 1.57, 10],
  ]) {
    helmet.skin(m, 72, rows, (u, v) => {
      let a = u * tau,
        b = lerp(lo, hi, v),
        r = sup(sin(b), 0.746),
        t = sup(sin(a), 0.79);
      return [
        0.647 * r * sup(cos(a), 0.79) * (1 + 0.061 * t),
        0.436 * r * t - 0.003,
        -0.183 - 0.514 * sup(cos(b), 0.76),
      ];
    });
  }
  helmet.plate(
    ink,
    [0, 0.438, -0.457],
    [
      [-0.118, 0.031],
      [-0.061, -0.047],
      [0.061, -0.047],
      [0.118, 0.031],
      [0.087, 0.068],
      [-0.087, 0.068],
    ],
    0.019,
    0.011,
    [-0.65, 0, 0],
  );
  helmet
    .gem(gold, [0, 0.434, -0.501], 0.073, 0.084, 0.027, [-0.61, 0, 0])
    .gem(ice, [0, 0.438, -0.529], 0.035, 0.053, 0.014, [-0.61, 0, 0]);
  // Arc-shaped service panels on the back, hardware and illuminated ident.
  helmet.tube(
    pale,
    [
      [-0.524, 0.084, 0.32],
      [-0.397, 0.21, 0.438],
      [0, 0.264, 0.517],
      [0.397, 0.21, 0.438],
      [0.524, 0.084, 0.32],
    ],
    0.009,
  );
  helmet.tube(
    ink,
    [
      [-0.53, -0.14, 0.34],
      [-0.372, -0.214, 0.43],
      [0, -0.24, 0.47],
      [0.372, -0.214, 0.43],
      [0.53, -0.14, 0.34],
    ],
    0.014,
  );
  helmet.box(ink, [0, -0.067, 0.558], 0.52, 0.155, 0.041, null, 0.021);
  helmet
    .box(gold, [0, -0.067, 0.581], 0.33, 0.077, 0.018, null, 0.009)
    .box(ice, [0, -0.067, 0.593], 0.283, 0.033, 0.014);
  for (let j = -1; j <= 1; j++)
    helmet.box(iron, [j * 0.051, 0.315, 0.483], 0.024, 0.128, 0.018, [-0.53, 0, 0]);
  for (let s of [-1, 1]) {
    if (bear) {
      helmet.box(gold, [s * 0.224, 0.178, -0.663], 0.217, 0.052, 0.046, [0, -s * 0.14, s * 0.199], 0.017);
      helmet.egg(warm, [s * 0.087, -0.384, 0.407], 0.038, 0.053, 0.021);
    } else if (fox) {
      const edge = [
        [0.114, 0.17],
        [0.572, 0.344],
        [0.415, 0.116],
        [0.272, 0.13],
      ].map(([x, y]) => [s * x, y]);
      helmet.plate(pearl, [0, 0, -0.733], edge, 0.042, 0.012, [0, -s * 0.255, 0]);
      helmet.plate(ice, [0, -0.023, -0.726], edge, 0.019, 0.007, [0, -s * 0.255, 0]);
      for (let i = 0; i < 2; i++) {
        const fin = [
          [0.467, -0.13],
          [0.892 - i * 0.073, 0.019 - 0.124 * i],
          [0.671, -0.219 - 0.052 * i],
          [0.429, -0.257],
        ].map(([x, y]) => [s * x, y]);
        helmet.plate(i ? plum : pearl, [0, 0, -0.399 + i * 0.03], fin, 0.067, 0.019, [0, -s * 0.116, 0]);
      }
      helmet.gem(ice, [s * 0.45, -0.096, -0.569], 0.083, 0.026, 0.013, [0, -s * 0.519, s * 0.188]);
    }
    const eye = new Hull();
    eye
      .egg(ice, [0, 0, 0], 0.059, 0.129, 0.024, null, 22)
      .egg(white, [s * 0.001, 0.018, -0.012], 0.043, 0.096, 0.016, null, 16);
    const e = eye.bake(head, mat, [s * 0.211, 0.002, -0.688]);
    e.rotation.y = -s * 0.158;
    eyes.push(e);
    // Tiny chevrons along the cheek and recessed screws.
    for (let j = 0; j < 3; j++)
      helmet.box(
        fox || bear ? ice : lit(0x14bdff, 1.42),
        [s * (0.342 + 0.031 * j), -0.117, -0.641 + 0.014 * j],
        0.014,
        0.047,
        0.007,
        [0.2, -s * 0.53, -s * 0.42],
      );
    helmet.box(gold, [s * 0.315, -0.391, -0.41], 0.09, 0.068, 0.06, [0.23, -s * 0.3, s * 0.19], 0.022);
    reactor(
      helmet,
      [s * 0.61, -0.0, 0.02],
      0.265,
      [0, (s * pi) / 2, 0],
      ice,
      fox ? pearl : metal(0xff9015, 0.44, 0.22),
    );
    helmet.egg(ink, [s * 0.36, 0.41, 0.049], 0.172, 0.104, 0.22);
    let fin = group(head, s * 0.357, 0.396, 0.051),
      lobe = new Hull();
    if (bear) roundEar(lobe, s, paint);
    else if (fox) foxEar(lobe, s, paint);
    else {
      fin.scale.set(1.137, 1.172, 1);
      lobe.plate(
        iron,
        [0, 0.0, 0.008],
        [
          [-0.083, 0.035],
          [-0.117, 0.372],
          [-0.034, 0.637],
          [0.013, 0.739],
          [0.087, 0.53],
          [0.126, 0.266],
          [0.09, 0.04],
        ],
        0.12,
        0.024,
      );
      lobe.plate(
        pearl,
        [0, 0.0, -0.028],
        [
          [-0.093, 0.049],
          [-0.103, 0.352],
          [-0.059, 0.512],
          [0.009, 0.719],
          [0.094, 0.489],
          [0.099, 0.142],
          [0.069, 0.048],
        ],
        0.132,
        0.022,
      );
      lobe.plate(
        navy,
        [0, 0, -0.107],
        [
          [-0.068, 0.137],
          [-0.066, 0.335],
          [0.003, 0.618],
          [0.058, 0.408],
          [0.059, 0.204],
          [0.031, 0.128],
        ],
        0.012,
        0.008,
      );
      lobe.plate(
        azure,
        [0, 0, -0.125],
        [
          [-0.024, 0.193],
          [-0.018, 0.354],
          [0.005, 0.536],
          [0.023, 0.358],
          [0.017, 0.201],
        ],
        0.006,
        0.002,
      );
      lobe
        .box(orange, [0, 0.185, 0.118], 0.18, 0.076, 0.03, null, 0.01)
        .box(ice, [0, 0.36, 0.123], 0.023, 0.211, 0.015);
      lobe.box(gold, [0, 0.079, 0], 0.222, 0.079, 0.203, null, 0.028);
    }
    lobe.bake(fin, mat);
    ears.push(fin);
    // Folded hydrofoils with pre-shaped lift feathers and a running light.
    let wing = group(hips, s * 0.247, 0.09, 0.218),
      foils = new Hull();
    reactor(foils, [0.084 * s, -0.04, 0], 0.175, [0, 0, 0], ice, brass);
    for (let k = 0; k < 2; k++) {
      let span = k ? 0.835 : 1.045,
        top = [0.57, -0.04][k];
      let outer = [
        [0.1, 0.008 - k * 0.09],
        [span * 0.59, top * 0.82],
        [span, top + 0.102],
        [span * 0.86, top - 0.092],
        [0.42, top * 0.62 - 0.213],
        [0.19, -0.16 - k * 0.107],
      ].map(([x, y]) => [x * s, y]);
      foils.plate(k ? navy : shell, [0, 0, 0.017 - k * 0.008], outer, 0.074, 0.014);
      foils.plate(
        k ? ink : steel,
        [0, 0, 0.079],
        [
          [0.264 * s, -0.036 - k * 0.103],
          [span * 0.61 * s, top * 0.764],
          [0.93 * span * s, top + 0.058],
          [0.775 * span * s, top - 0.062],
          [0.474 * s, top * 0.64 - 0.118],
        ],
        0.015,
        0.006,
      );
      foils.tube(
        k ? mint : ice,
        [
          [0.26 * s, -0.109 - k * 0.097, 0.087],
          [0.61 * span * s, top * 0.57 - 0.122, 0.088],
          [0.93 * span * s, top + 0.003, 0.082],
        ],
        0.018,
        10,
        5,
      );
      foils.tube(
        gold,
        [
          [0.32 * s, top * 0.38 + 0.026, -0.032],
          [0.65 * span * s, top * 0.83 + 0.02, -0.032],
          [0.994 * span * s, top + 0.098, -0.032],
        ],
        0.018,
        9,
        5,
      );
    }
    if (bear) wing.scale.set(0.461, 0.668, 1.15);
    if (fox) wing.scale.set(0.637, 0.69, 1);
    foils.bake(wing, mat);
    wings.push(wing);
    // Shoulders, gauntlets, articulated fingers.
    let arm = group(hips, s * 0.329, 0.004, 0.008),
      a = new Hull();
    a.egg(ink, [0.016 * s, 0, 0], 0.107, 0.117, 0.127);
    a.cyl(iron, [s * 0.073, -0.148, 0], 0.085, 0.074, 0.218, 16, [0, 0, s * 0.27]);
    a.egg(pearl, [s * 0.065, -0.013, 0], 0.139, 0.145, 0.163).box(
      orange,
      [s * 0.194, -0.011, -0.012],
      0.041,
      0.118,
      0.14,
      [0, 0, -s * 0.2],
      0.019,
    );
    a.local([s * 0.115, -0.244, -0.041], [0.21, 0, s * 0.09], () => {
      a.lathe(
        ink,
        [0, 0, 0],
        [
          [0, 0.071],
          [0.117, 0.064],
          [0.141, -0.029],
          [0.13, -0.147],
          [0, -0.159],
        ],
        20,
      );
      a.lathe(
        amber,
        [0, 0, 0],
        [
          [0.115, 0.051],
          [0.134, 0.051],
          [0.161, -0.013],
          [0.148, -0.103],
          [0.135, -0.114],
        ],
        20,
      );
      a.cyl(steel, [0, -0.13, 0], 0.142, 0.14, 0.039, 20);
      a.hoop(ice, [0, -0.119, 0], 0.139, 0.009, xy, 20);
      a.egg(iron, [0, -0.2, -0.012], 0.112, 0.111, 0.12);
      a.egg(ink, [-s * 0.066, -0.194, -0.09], 0.068, 0.06, 0.073, null, 12);
      for (let j = 0; j < 3; j++)
        a.egg(steel, [0.057 * s, -0.245, -0.077 + j * 0.061], 0.058, 0.057, 0.042, null, 12);
      a.gem(ice, [s * 0.161, -0.027, 0], 0.02, 0.047, 0.064);
    });
    if (bear) {
      arm.position.x = s * 0.401;
      bearGauntlet(a, s, paint);
    }
    if (fox) {
      for (let j = 0; j < 2; j++) {
        const crest = [
          [0, -0.2],
          [0.159, -0.047],
          [0.299, -0.231],
          [0.173, -0.77],
          [0.084, -0.549],
        ].map(([x, y]) => [s * x, y]);
        a.plate(j ? pearl : azure, [s * (0.277 - 0.043 * j), -0.053, 0.09 - j * 0.139], crest, 0.044, 0.012, [
          0,
          -s * 0.27,
          s * 0.064,
        ]);
      }
    }
    a.bake(arm, mat);
    arms.push(arm);
    // Folded skates with ring thrusters.
    let leg = group(hips, s * 0.15, -0.205, 0),
      b = new Hull();
    b.cyl(black, [0, -0.145, 0], 0.099, 0.104, 0.269, 18);
    b.egg(iron, [0, -0.24, 0], 0.119, 0.117, 0.115);
    b.cyl(gold, [0, -0.218, 0], 0.112, 0.11, 0.061, 20);
    b.egg(ink, [0, -0.375, -0.055], 0.17, 0.168, 0.245);
    b.lathe(
      shell,
      [0, -0.32, 0],
      [
        [0.096, 0.105],
        [0.158, 0.089],
        [0.18, 0.051],
        [0.181, -0.057],
        [0.15, -0.106],
      ],
      26,
    );
    b.egg(pearl, [0, -0.387, -0.152], 0.174, 0.125, 0.173);
    b.egg(amber, [0, -0.359, 0.107], 0.158, 0.116, 0.079);
    b.box(ink, [0, -0.373, 0.184], 0.138, 0.059, 0.023, null, 0.01).box(
      ice,
      [0, -0.367, 0.199],
      0.103,
      0.018,
      0.009,
    );
    b.egg(iron, [0, -0.477, -0.086], 0.177, 0.069, 0.242);
    b.egg(orange, [0, -0.516, -0.106], 0.146, 0.032, 0.19);
    b.cyl(ink, [0, -0.522, 0.003], 0.146, 0.132, 0.07, 24).hoop(
      azure,
      [0, -0.547, 0.003],
      0.114,
      0.021,
      xy,
      24,
    );
    b.cyl(ice, [0, -0.558, 0.003], 0.08, 0.08, 0.009, 20);
    if (bear) {
      leg.scale.set(1.13, 1.117, 1.113);
      leg.position.x = s * 0.179;
    }
    b.bake(leg, mat);
    legs.push(leg);
    let jet = group(leg, 0, -0.56, 0);
    jets.push(jet);
  }
  if (bear) {
    helmet.egg(metal(0xffbc67), [0, -0.178, -0.663], 0.16, 0.11, 0.043);
    helmet.egg(ink, [0, -0.146, -0.699], 0.071, 0.046, 0.023);
    helmet.tube(
      ink,
      [
        [-0.065, -0.205, -0.707],
        [0, -0.182, -0.713],
        [0.065, -0.205, -0.707],
      ],
      0.01,
      8,
      5,
    );
    // High-contrast paw badge on the nape, visible from the play camera.
    helmet.egg(coal, [0, 0.081, 0.535], 0.221, 0.197, 0.048);
    helmet.egg(warm, [0, 0.043, 0.582], 0.091, 0.06, 0.015);
    for (let j = -1; j <= 1; j++)
      helmet.egg(warm, [j * 0.082, 0.158 - 0.028 * j * j, 0.579], 0.029, 0.035, 0.011);
  } else if (fox) {
    helmet.gem(gold, [0, 0.287, -0.633], 0.073, 0.152, 0.041);
    helmet.gem(ice, [0, 0.276, -0.671], 0.046, 0.102, 0.018);
    helmet.tor(gold, [0, 0.113, 0.565], 0.123, 0.025, 0.73 * pi, 2.23 * pi, null, 24);
    helmet.gem(ice, [0.014, 0.171, 0.59], 0.051, 0.07, 0.013);
  }
  helmet.bake(head, mat);
  body.egg(ink, [0, -0.085, 0], 0.305, 0.27, 0.237);
  body.egg(shell, [0, -0.017, -0.046], 0.319, 0.242, 0.233);
  body
    .cyl(iron, [0, -0.207, 0], 0.29, 0.252, 0.101, 32, null)
    .hoop(gold, [0, -0.176, 0], 0.276, 0.019, xy, 32);
  body
    .gem(gold, [0, -0.027, -0.293], 0.121, 0.116, 0.035)
    .gem(azure, [0, -0.027, -0.326], 0.056, 0.064, 0.012);
  body.box(iron, [0, -0.021, 0.187], 0.453, 0.317, 0.305, null, 0.071);
  reactor(body, [0, -0.032, 0.315], 0.151, [0, 0, 0], ice, gold);
  body
    .hoop(orangeCloth, [0, 0.12, 0], 0.331, 0.092, xy, 42, 9)
    .hoop(candy, [0, 0.101, 0], 0.372, 0.047, [-1.57, 0.0, 0.155], 38, 7);
  body.egg(orangeCloth, [0.27, 0.075, 0.25], 0.134, 0.116, 0.119);
  body.bake(hips, mat);
  const knot = group(hips, 0.205, 0.105, 0.269),
    scarves = [
      cloth(knot, mat, 1, 0.081, 1.29, 0.1, orangeCloth, gold),
      cloth(knot, mat, 0.5, 0.063, 1.02, 2.8, orangeCloth, gold),
    ];
  if (bear) knot.scale.setScalar(0.827);
  function pose(
    t,
    {
      speed = 0,
      lean = 0,
      roll = 0,
      spin = 0,
      slash = 0,
      cast = 0,
      punch = 0,
      coil = 0,
      hand = 0,
      lift = 0,
      wind = 0,
      glide = 0,
      focus = 0,
      look = 0,
      injure = 0,
    } = {},
  ) {
    let phase = t * 8;
    wag?.(t, speed, cast);
    hips.position.y = (bear ? 1.078 : 0.958) + 0.035 * sin(3.1 * t) + lift;
    hips.rotation.set(-lean - glide * 0.93, spin, roll, 'YXZ');
    head.rotation.set(
      0.042 * sin(t * 2.5) + lean * 0.47 + glide * 0.69 - 0.1 * cast,
      look,
      -roll * 0.49 + 0.031 * sin(t * 1.72),
      'YXZ',
    );
    let blink = 1 - 0.968 * Math.pow(max(0, cos(1.91 * t - 2.36)), 450);
    for (let j = 0; j < 2; j++) {
      const s = j * 2 - 1;
      let e = eyes[j];
      e.scale.y = blink * (1 - focus * 0.42) * (fox ? 0.671 : bear ? 0.81 : 1);
      e.scale.x = fox ? 1.29 : 1;
      e.rotation.z = s * (fox ? -0.594 : -0.31 * focus);
      legs[j].rotation.set(
        -0.16 - speed * 0.49 - 0.53 * glide + speed * 0.24 * cos(phase) * s + 0.113 * sin(t * 3.6 + s),
        s * 0.19,
        s * 0.104 + 0.058 * sin(t * 2.9 + s),
      );
      arms[j].rotation.set(
        0.11 -
          speed * 0.54 -
          0.62 * glide -
          speed * 0.251 * cos(phase) * s +
          cast * 0.85 +
          0.06 * sin(2.6 * t + s) +
          slash * 1.22 * s,
        s * 0.14,
        s *
          (0.18 + 0.061 * sin(t * 3.61 + j) + speed * 0.41 + cast * 1.02 + 0.65 * glide + abs(slash) * 0.87),
        'ZXY',
      );
      if (bear) {
        const active = hand === 0 || hand === s;
        const thrust = active ? punch : 0;
        arms[j].rotation.x += 0.39 + 1.069 * thrust - (active ? 0.397 * coil : 0);
        arms[j].rotation.z += s * (0.112 + 0.16 * coil - 0.24 * thrust);
        arms[j].position.z = 0.008 - 0.46 * thrust;
        arms[j].position.y = 0.012 + 0.241 * thrust + 0.12 * coil;
      }
      ears[j].rotation.set(
        0.28 + 0.42 * speed + 0.34 * glide + 0.083 * sin(t * 3.5 + j),
        s * 0.05,
        -s * (0.25 + 0.102 * cast + 0.041 * sin(t * 2.74 + s)),
      );
      wings[j].rotation.set(
        0.16 - 0.48 * cast,
        -s * (0.732 - 0.41 * cast - 0.43 * glide - 0.32 * speed),
        s * (-0.24 + 0.09 * cos(t * 3.4) - 0.17 * speed + 0.14 * cast + 0.035 * glide),
      );
      scarves[j](t, speed, wind);
    }
    mat.uniforms.injured.value = injure;
  }
  pose(0);
  return { root, head, hips, eyes, mat, pose, jets, wings, arms };
}
// Organic profile swept along Z for both the calf and the constellation it calls.
const whaleProfile = [
  [-2.15, 0.11, 0.03, 0.035],
  [-2.092, 0.155, 0.44, 0.252],
  [-1.91, 0.194, 0.817, 0.493],
  [-1.59, 0.206, 1.02, 0.71],
  [-1.23, 0.177, 1.099, 0.844],
  [-0.72, 0.101, 1.106, 0.898],
  [-0.18, 0.045, 1.02, 0.83],
  [0.48, -0.021, 0.821, 0.653],
  [1.18, -0.109, 0.538, 0.443],
  [1.95, -0.144, 0.301, 0.285],
  [2.6, -0.086, 0.174, 0.175],
  [3.18, 0.041, 0.161, 0.128],
  [3.42, 0.091, 0.083, 0.065],
  [3.45, 0.093, 0.01, 0.01],
];
function prof(z) {
  let p = whaleProfile,
    k = 0;
  while (k < p.length - 2 && z > p[k + 1][0]) k++;
  let a = p[k],
    b = p[k + 1],
    u = clamp((z - a[0]) / (b[0] - a[0]));
  return [1, 2, 3].map((j) => {
    let s = (b[j] - p[max(0, k - 1)][j]) * 0.5,
      t = (p[min(k + 2, p.length - 1)][j] - a[j]) * 0.5;
    return lerp(a[j], b[j], sm(0, 1, u)) + s * u * (1 - u) ** 2 - t * (1 - u) * u * u;
  });
}
function surf(a, z, r = 1) {
  let [y, w, h] = prof(z);
  return [w * cos(a) * r, y + h * sin(a) * r, z];
}
function stringline(a, b, n, f) {
  return Array.from({ length: n }, (_, i) => f(lerp(a, b, i / (n - 1))));
}
export function whale(parent, baby = false, far = false) {
  const root = group(parent),
    body = group(root),
    fin = [],
    tail = group(body, 0, -0.121, 2.55);
  const shellM = coat(baby ? 1 : 0.8),
    h = new Hull(),
    rudder = new Hull(),
    seed = rng(86);
  let top = baby ? orange : metal(0x165b8d, 0.41, 0.27),
    bottom = baby ? pearl : metal(0x91dff8, 0.18, 0.25),
    sides = baby ? amber : metal(0x0b315b, 0.32, 0.29),
    trail = baby ? warm : ice;
  const width = far ? 19 : 44;
  h.skin(
    (u, v) => {
      let a = u * tau;
      return sin(a) < -0.22 ? bottom : sin(a) < 0.14 ? sides : top;
    },
    width,
    far ? 21 : 56,
    (u, v) => surf(u * tau, lerp(-2.15, 3.35, v)),
  );
  for (let s of [-1, 1]) {
    let eye = surf(0.072, -1.528);
    eye[0] *= s;
    h.egg(ink, eye, baby ? 0.132 : 0.111, baby ? 0.211 : 0.151, baby ? 0.226 : 0.162, [0, -s * 0.28, 0], 20);
    h.egg(
      baby ? white : lamp,
      [eye[0] + s * (baby ? 0.114 : 0.137), eye[1] + 0.047, eye[2] - 0.073],
      0.043,
      0.066,
      0.069,
      null,
      16,
    );
    if (!baby && !far) {
      h.egg(ice, [eye[0] + s * 0.129, eye[1] - 0.009, eye[2] + 0.009], 0.052, 0.046, 0.044, null, 14);
      h.tube(
        lamp,
        stringline(-1.933, -1.1, 11, (z) => {
          let t = surf(0.193 + 0.118 * sin(3.39 * z + 0.16), z, 1.038);
          t[0] *= s;
          return t;
        }),
        0.016,
        16,
        5,
      );
      let constellation = [
        [-1.88, 0.55],
        [-1.54, 0.683],
        [-1.271, 0.453],
        [-1.02, 0.818],
        [-0.638, 0.61],
        [-0.376, 0.714],
        [0.021, 0.47],
        [0.481, 0.68],
        [0.623, 0.61],
      ];
      let line = constellation.map(([z, a], i) => {
        let t = surf(a, z, 1.018);
        t[0] *= s;
        h.gem(i % 3 ? lamp : white, t, 0.03, 0.052, 0.047);
        return t;
      });
      for (let i = 1; i < line.length; i++) h.rod(warm, line[i - 1], line[i], 0.006, 0.006, 5);
    }
    if (!far) {
      for (let a of [-0.174, 0.437])
        h.tube(
          a > 0 ? gold : trail,
          stringline(-2.024, 2.67, 14, (z) => {
            let t = surf(a + 0.17 * cos(z * 2.12 - 0.04), z, 1.007);
            t[0] *= s;
            return t;
          }),
          baby ? 0.024 : 0.016,
          26,
          6,
        );
      for (let j = 1; j <= 5; j++)
        h.tube(
          baby ? pale : lit(0xbdfbff, 1.44),
          stringline(-2.044, 1.93, 14, (z) => {
            let t = surf(-0.31 - 0.211 * j + 0.1 * sin(z * 1.26), z, 1.006);
            t[0] *= s;
            return t;
          }),
          0.009,
          22,
          5,
        );
      for (let i = 0; i < (baby ? 6 : 72); i++) {
        let z = seed() * 3.64 - 1.68,
          a = seed() * 1.51;
        let pos = surf(a, z, 1.008);
        pos[0] *= s;
        let l = 0.011 + 0.029 * seed() ** 4;
        h.egg(i % 5 === 0 ? lamp : ice, pos, l, l, l, null, 6);
      }
    }
    let fl = group(body, s * 0.81, -0.092, -0.47),
      hh = new Hull();
    let shape = [
      [0, 0],
      [0.302, -0.084],
      [0.687, -0.007],
      [1.427, 0.524],
      [2.272, 1.48],
      [1.467, 1.16],
      [0.803, 0.937],
      [0.26, 0.691],
      [0.027, 0.55],
    ];
    function fluke(u, v) {
      let d = sin(u * pi),
        q = 0.047 * sin(u * tau);
      return [
        s * (u * 2.234 + v * 0.32 * d),
        q - 0.173 * d - 0.117 * v,
        0.006 + 0.93 * u ** 1.68 + 0.476 * u + (0.629 * (1 - u) + 0.37 * d) * v,
      ];
    }
    if (far)
      hh.plate(
        top,
        [0, 0, 0],
        shape.map(([x, z]) => [x * s, z]),
        0.071,
        0.045,
        xy,
      );
    else {
      hh.skin((u, v) => (v < 0.23 ? top : v > 0.928 ? bottom : sides), 25, 11, fluke);
      hh.tube(
        trail,
        stringline(0, 1, 21, (u) => fluke(u, 0)),
        0.033,
        26,
        6,
      );
      hh.tube(
        gold,
        stringline(0, 1, 21, (u) => fluke(u, 0.98)),
        0.022,
        26,
        5,
      );
      for (let j = 0; j < 3; j++)
        hh.tube(
          j === 2 ? trail : lit(0x46d9fa, 1.4),
          stringline(0.1, 0.955 - 0.093 * j, 18, (u) => fluke(u, 0.226 + j * 0.212)),
          j === 1 ? 0.012 : 0.008,
          18,
          5,
        );
    }
    hh.bake(fl, shellM);
    fin.push(fl);
    rudder.plate(
      top,
      [0, 0, 0],
      [
        [0, 0],
        [s * 0.394, 0.223],
        [s * 1.102, 0.397],
        [s * 1.536, 0.722],
        [s * 1.72, 1.139],
        [s * 0.84, 0.809],
        [s * 0.35, 0.797],
        [0, 0.596],
      ],
      0.094,
      0.042,
      xy,
    );
    rudder.tube(
      trail,
      [
        [s * 0.05, 0.061, 0],
        [s * 0.35, 0.08, 0.202],
        [s * 1.06, 0.063, 0.39],
        [s * 1.534, 0.027, 0.674],
        [s * 1.7, 0, 1.116],
      ],
      0.032,
      16,
      6,
    );
  }
  h.plate(
    top,
    [0, 0, 0.897],
    [
      [-0.423, 0.449],
      [-0.135, 0.602],
      [0.388, 0.853],
      [0.213, 0.491],
      [0.622, 0.204],
      [-0.13, 0.352],
    ],
    0.074,
    0.029,
    yz,
  );
  h.tube(
    trail,
    [
      [0, 0.794, -1.803],
      [0, 1.046, -1.242],
      [0, 1.017, -0.66],
      [0, 0.877, -0.04],
    ],
    0.028,
    16,
    6,
  );
  if (!baby && !far) {
    for (let j = 0; j < 5; j++) {
      let z = -1.32 + j * 0.309,
        y = prof(z)[0] + prof(z)[2],
        height = 0.297 - 0.035 * j;
      h.plate(
        brass,
        [0, y - 0.027, z],
        [
          [-0.17, -0.036],
          [-0.128, height * 0.58],
          [0.205, height],
          [0.097, 0.06],
          [0.097, -0.061],
        ],
        0.038,
        0.016,
        [0, -pi / 2, 0],
      );
      h.tube(
        lamp,
        [
          [0, y + 0.054, z - 0.135],
          [0, y + height * 0.55, z - 0.097],
          [0, y + height, z + 0.205],
        ],
        0.016,
        7,
        6,
      );
    }
  }
  h.gem(gold, [0, 1.045, -0.86], 0.211, 0.097, 0.284).gem(white, [0, 1.109, -0.86], 0.075, 0.052, 0.133);
  h.bake(body, shellM);
  rudder.bake(tail, shellM);
  function pose(t, kind = 0) {
    body.rotation.x = 0.049 * cos(t * 2.84);
    tail.rotation.x = -0.24 + 0.4 * sin(3.61 * t);
    tail.rotation.y = 0.145 * cos(2.037 * t);
    fin.forEach((f, i) => (f.rotation.z = (i * 2 - 1) * (-0.113 + 0.263 * sin(2.941 * t) + 0.301 * kind)));
  }
  return { root, body, tail, mat: shellM, pose };
}

// Echo sentinels: round buoy-like cores, each with a separate hovering shell.
export function sentinel(parent, type = 0) {
  const mat = coat(0.38),
    root = group(parent),
    orbit = group(root),
    fans = [],
    face = group(root),
    s = new Hull(),
    r = new Hull();
  const glow = type ? pink : burn,
    armor = type ? plum : berry;
  s.egg(coal, [0, 0, 0], 0.646, 0.634, 0.552);
  s.egg(armor, [0, 0.019, 0.051], 0.661, 0.652, 0.509);
  s.hoop(iron, [0, 0, -0.237], 0.551, 0.108, null, 32);
  s.hoop(gold, [0, 0, -0.333], 0.519, 0.034, null, 32);
  s.hoop(glow, [0, 0, -0.361], 0.413, 0.048, null, 32);
  s.egg(black, [0, 0, -0.277], 0.459, 0.459, 0.305);
  s.gem(glow, [0, 0.024, -0.538], 0.209, 0.358, 0.113);
  s.gem(lamp, [0, 0.015, -0.66], 0.066, 0.204, 0.031);
  s.gem(gold, [0, -0.71, 0.013], 0.194, 0.282, 0.211);
  s.gem(glow, [0, -0.931, 0], 0.08, 0.21, 0.08);
  s.gem(brass, [0, 0.73, 0.082], 0.141, 0.342, 0.143);
  s.gem(glow, [0, 1.044, 0.082], 0.054, 0.142, 0.043);
  for (let i of [-1, 1]) {
    s.plate(
      black,
      [0, 0, -0.512],
      [
        [0.015 * i, 0.316],
        [0.667 * i, 0.522],
        [0.509 * i, 0.229],
        [0.149 * i, 0.157],
      ],
      0.08,
      0.032,
    );
    s.plate(
      gold,
      [0, 0, -0.58],
      [
        [0.089 * i, 0.326],
        [0.707 * i, 0.565],
        [0.53 * i, 0.372],
        [0.169 * i, 0.247],
      ],
      0.021,
      0.009,
    );
    let f = group(root, 0.646 * i, 0.07, 0.013),
      b = new Hull();
    b.egg(gold, [0.069 * i, 0, 0.01], 0.177, 0.227, 0.227);
    b.plate(
      iron,
      [0, 0, 0],
      [
        [0, 0.159],
        [0.361 * i, 0.472],
        [0.731 * i, 0.586],
        [0.681 * i, 0.249],
        [0.498 * i, -0.181],
        [0.098 * i, -0.467],
      ],
      0.296,
      0.059,
    );
    b.plate(
      armor,
      [0, 0, -0.096],
      [
        [0.048 * i, 0.163],
        [0.364 * i, 0.47],
        [0.754 * i, 0.606],
        [0.611 * i, 0.162],
        [0.076 * i, -0.338],
      ],
      0.24,
      0.031,
    );
    b.plate(
      glow,
      [0, 0, -0.24],
      [
        [0.107 * i, 0.19],
        [0.543 * i, 0.439],
        [0.472 * i, 0.317],
        [0.115 * i, 0.091],
      ],
      0.019,
      0.01,
    );
    b.plate(
      gold,
      [0, 0, 0.067],
      [
        [0.192 * i, -0.24],
        [0.566 * i, -0.113],
        [0.61 * i, -0.365],
        [0.28 * i, -0.815],
      ],
      0.067,
      0.018,
    );
    b.gem(glow, [i * 0.44, -0.773, 0.079], 0.05, 0.245, 0.063, [0, 0, -0.35 * i]);
    b.bake(f, mat);
    fans.push(f);
  }
  r.hoop(type ? brass : ink, [0, 0, 0.239], 0.957, 0.053);
  r.hoop(glow, [0, 0, 0.2], 0.861, 0.019);
  surround(type ? 5 : 3, (a, b, c) =>
    r
      .gem(gold, [0.948 * b, 0.948 * c, 0.202], 0.082, 0.201, 0.084, [0, 0, -a])
      .gem(glow, [1.145 * b, 1.145 * c, 0.212], 0.039, 0.109, 0.044, [0, 0, -a]),
  );
  r.bake(orbit, mat);
  s.bake(face, mat);
  function pose(t, phase, cast, hurt, stun) {
    orbit.rotation.z = t * (type ? -1 : 1) * (1 + 3 * cast);
    face.rotation.x = stun ? -0.68 : 0.07 * cos(3 * t) + cast * 0.33;
    face.rotation.z = 0.077 * sin(t * 2.2) + 0.3 * hurt;
    fans.forEach((f, i) => {
      let d = i * 2 - 1;
      f.rotation.z = d * (0.18 * sin(5.36 * t) - 0.31 * stun + cast * 0.69);
      f.position.x = d * (0.623 + 0.157 * cast);
    });
    mat.uniforms.injured.value = hurt;
  }
  return { root, mat, pose };
}
// The eclipsed ray carries a solar instrument on its shoulders. Every vane has its own pivot.
export function regent(parent) {
  const root = group(parent),
    mat = coat(0.48),
    visor = group(root),
    wheel = group(root, 0, 0.4, 0.932),
    seal = group(wheel),
    corona = group(wheel),
    fins = [],
    mantle = [],
    tails = [];
  const h = new Hull(),
    r = new Hull(),
    q = new Hull(),
    mask = new Hull(),
    chitin = metal(0x47233f, 0.61, 0.23),
    scale = metal(0x442753, 0.41, 0.24);
  for (let [r0, w, z, m] of [
    [2.553, 0.104, 0, iron],
    [2.652, 0.08, 0, brass],
    [2.731, 0.029, 0.18, burn],
    [2.794, 0.039, 0, gold],
    [2.365, 0.045, -0.205, hot],
    [2.12, 0.013, 0, pink],
    [3.139, 0.029, 0.249, brass],
  ])
    r.hoop(m, [0, 0, z], r0, w, null, 76, 6);
  surround(16, (a, s, c, j) => {
    r.local([s * 2.64, c * 2.64, -0.1], [0, 0, -a], () => {
      r.box(coal, [0, 0.016, 0], 0.31, 0.48, 0.231);
      r.gem(j % 2 ? brass : gold, [0, 0.191, -0.086], 0.193, j % 2 ? 0.448 : 0.825, 0.163);
      r.gem(burn, [0, 0, -0.251], 0.104, 0.236, 0.043);
      if (j % 2 === 0) {
        r.gem(chitin, [0, 0.688, -0.024], 0.237, 0.714, 0.193);
        r.gem(pink, [0, 0.74, -0.206], 0.071, 0.436, 0.046);
      }
    });
    let l = tau / 16;
    q.tor(j % 2 === 0 ? hot : gold, [0, 0, -0.246], 2.384, 0.068, a + 0.049, a + l - 0.049, null, 7);
    q.gem(pink, [2.067 * s, 2.067 * c, -0.315], 0.093, 0.216, 0.062, [0, 0, -a]);
  });
  r.bake(seal, mat);
  q.bake(corona, mat);
  h.egg(coal, [0, 0.014, 0.05], 1.79, 1.034, 1.346, null, 32);
  h.egg(chitin, [0, 0.419, 0.011], 1.591, 1.095, 1.299);
  h.cyl(black, [0, 0.027, -0.789], 1.054, 1.054, 0.645, 32, xy)
    .hoop(gold, [0, 0, -1.177], 0.974, 0.128)
    .hoop(berry, [0, 0, -1.257], 0.828, 0.103);
  h.hoop(burn, [0, 0, -1.349], 0.804, 0.051).egg(black, [0, 0, -1.153], 0.779, 0.781, 0.513);
  mask
    .gem(pink, [0, 0.084, -1.685], 0.356, 0.683, 0.201)
    .gem(hot, [0, 0.084, -1.836], 0.152, 0.475, 0.162)
    .gem(white, [0, 0.084, -1.977], 0.057, 0.291, 0.064);
  h.gem(gold, [0, 1.403, -0.887], 0.401, 0.942, 0.465);
  h.gem(black, [0, 1.55, -1.041], 0.291, 0.896, 0.395);
  h.gem(lamp, [0, 1.46, -1.418], 0.112, 0.36, 0.06);
  h.gem(brass, [0, -1.126, -0.818], 0.405, 0.788, 0.39).gem(berry, [0, -1.178, -1.077], 0.218, 0.847, 0.262);
  for (let s of [-1, 1]) {
    function plate(b, m, verts, z, w, d) {
      b.plate(
        m,
        [0, 0, z],
        verts.map(([x, y]) => [s * x, y]),
        w,
        d,
      );
    }
    plate(
      h,
      brass,
      [
        [0.033, 0.694],
        [0.633, 1.45],
        [1.44, 1.577],
        [2.269, 2.451],
        [2.04, 1.261],
        [1.29, 0.569],
        [0.574, 0.38],
      ],
      -1.04,
      0.242,
      0.077,
    );
    plate(
      h,
      coal,
      [
        [0.072, 0.65],
        [0.599, 1.254],
        [1.394, 1.411],
        [2.13, 2.159],
        [1.871, 1.144],
        [1.138, 0.553],
        [0.621, 0.359],
      ],
      -1.259,
      0.21,
      0.054,
    );
    plate(
      h,
      chitin,
      [
        [0.146, 0.63],
        [0.694, 1.104],
        [1.406, 1.284],
        [1.64, 1.449],
        [1.413, 1.007],
        [0.784, 0.623],
      ],
      -1.425,
      0.153,
      0.022,
    );
    plate(
      h,
      burn,
      [
        [0.317, 0.682],
        [0.801, 1.036],
        [1.39, 1.214],
        [1.092, 0.991],
        [0.663, 0.746],
      ],
      -1.516,
      0.022,
      0.01,
    );
    plate(
      h,
      iron,
      [
        [0.253, -0.762],
        [0.956, -0.279],
        [1.173, 0.464],
        [1.631, -0.166],
        [1.245, -1.007],
        [0.484, -1.663],
      ],
      -1.019,
      0.29,
      0.065,
    );
    plate(
      h,
      gold,
      [
        [0.39, -0.861],
        [1.03, -0.537],
        [1.529, 0.064],
        [1.355, -0.488],
        [0.747, -1.237],
      ],
      -1.264,
      0.081,
      0.031,
    );
    h.gem(hot, [1.194 * s, -0.216, -1.361], 0.074, 0.26, 0.085, [0, 0, -s * 0.58]);
    for (let j = 0; j < 3; j++) {
      let fin = group(root, s * (1.065 + 0.16 * j), 0.277 - j * 0.31, j * 0.27),
        b = new Hull();
      let X = 4.517 - j * 0.46,
        Y = 2.49 - j * 1.04;
      plate(
        b,
        coal,
        [
          [0, -0.097],
          [0.92, 1.094],
          [X * 0.62, Y * 0.663],
          [X, Y],
          [X * 0.85, Y - 0.739],
          [X * 0.66, Y - 1.067],
          [1.104, -0.512],
          [0.184, -0.731],
        ],
        0,
        0.284,
        0.045,
      );
      plate(
        b,
        j === 0 ? scale : chitin,
        [
          [0.076, 0.018],
          [0.894, 1.054],
          [X * 0.616, Y * 0.652],
          [X - 0.02, Y],
          [X * 0.718, Y - 0.764],
          [1.163, -0.231],
          [0.246, -0.576],
        ],
        -0.168,
        0.112,
        0.021,
      );
      plate(
        b,
        brass,
        [
          [0.685, 0.823],
          [1.216, 1.097],
          [X * 0.683, Y * 0.727],
          [X, Y],
          [X * 0.646, Y * 0.601],
          [1.209, 0.865],
        ],
        -0.262,
        0.067,
        0.021,
      );
      plate(
        b,
        j === 1 ? pink : burn,
        [
          [1.329, 0.336],
          [X * 0.636, Y * 0.471],
          [X - 0.178, Y - 0.195],
          [X * 0.647, Y * 0.356],
          [1.208, 0.08],
        ],
        -0.276,
        0.03,
        0.015,
      );
      b.gem(j === 1 ? berry : iron, [s * 0.8, 0.177, -0.328], 0.589, 0.911, 0.379, [0, 0, -0.59 * s]);
      b.gem(gold, [s * 0.805, 0.211, -0.697], 0.159, 0.404, 0.105, [0, 0, -0.52 * s]);
      b.bake(fin, mat);
      fins.push({ fin, j, s });
    }
    let skirt = group(root, s * 0.814, -0.33, -0.07),
      b = new Hull();
    plate(
      b,
      plum,
      [
        [0.033, 0.16],
        [0.829, -0.246],
        [1.428, -1.216],
        [1.323, -2.346],
        [0.74, -1.759],
        [0.193, -1.072],
      ],
      0.02,
      0.3,
      0.071,
    );
    plate(
      b,
      copper,
      [
        [0.148, 0.069],
        [0.803, -0.337],
        [1.346, -1.29],
        [1.297, -2.373],
        [1.158, -1.413],
      ],
      -0.202,
      0.031,
      0.022,
    );
    b.gem(burn, [s * 0.906, -1.083, -0.196], 0.088, 0.547, 0.097, [0, 0, s * 0.481]);
    b.bake(skirt, mat);
    mantle.push(skirt);
    const tentacle = group(root, s * 1.169, -0.331, 0.41),
      chain = new Hull();
    let nodes = [
      [s * 0.278, 0, 0],
      [s * 1.589, -0.771, 0.731],
      [s * 2.506, -1.361, 1.499],
      [s * 2.846, -2.588, 2.287],
      [s * 3.91, -2.132, 3.624],
    ];
    chain.tube(brass, nodes, 0.066).tube(
      burn,
      nodes.map(([x, y, z]) => [x, y - 0.041, z - 0.039]),
      0.037,
    );
    chain.gem(hot, nodes[4], 0.157, 0.343, 0.147, [0, 0, -1.188 * s]);
    chain.bake(tentacle, mat);
    tails.push(tentacle);
  }
  h.bake(root, mat);
  mask.bake(visor, mat);
  function pose(t, phase, cast, hit, stun) {
    let a = +phase;
    for (let { fin, j, s } of fins) {
      fin.rotation.set(
        -0.11 - 0.12 * j,
        -s * (0.27 + 0.087 * j + 0.136 * sin(t * 2.3)),
        s * (0.082 * sin(t * 2.446 + j * 0.68) + 0.32 * cast + 0.11 * a - 0.48 * stun - j * 0.107),
        'YXZ',
      );
    }
    for (let i = 0; i < 2; i++) {
      mantle[i].rotation.z = (i * 2 - 1) * (0.073 * cos(2.671 * t) + cast * 0.315);
      tails[i].rotation.x = 0.24 * sin(t * 3.016 + i) - 0.12;
    }
    visor.position.x = 0.086 * cos(1.79 * t);
    visor.scale.y = 0.87 + 0.28 * cast + 0.124 * sin(2.86 * t);
    seal.rotation.z = t * (0.124 + 0.122 * a) + 0.421 * cast;
    corona.rotation.z = -0.187 * t - 1.21 * cast;
    wheel.rotation.x = 0.23 + 0.121 * cos(t * 1.917);
    wheel.scale.setScalar(0.93 + 0.109 * a + 0.082 * cast - 0.154 * stun);
    mat.uniforms.injured.value = hit;
    mat.uniforms.dye.value.set(1 + a * 0.94, 1 - a * 0.48, 1 - a * 0.12);
  }
  return { root, mat, pose, visor, wheel };
}
