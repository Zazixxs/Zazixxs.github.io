import * as T from 'three';
import { species } from './match.js';
import { group, bake, mesh, ball, box, cylinder, ink, gold, pink, cream } from './art.js';

const dark = 0x291832,
  armour = 0x343959;
const suits = [
  [0xff236b, 0xfffcf4],
  [0x1ad1d3, 0xff8127],
  [0x9162ff, 0xd3874a],
  [0xff9f28, 0xd5eafa],
  [0x148bff, 0xf6b15c],
  [0xff2e81, 0xf06021],
  [0x24ceb5, 0xa96040],
  [0xb850ff, cream],
];

// Rounded tufts taper to a tip, with the point pulled sideways for swept fur.
function tuftGeometry() {
  const geo = new T.SphereGeometry(0.5, 14, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i),
      width = 1 - y * 1.46;
    pos.setXYZ(i, pos.getX(i) * width, y, pos.getZ(i) * width);
  }
  geo.computeVertexNormals();
  return geo;
}
const tuft = tuftGeometry();

function face(head, kind, color, fur) {
  const bear = kind === 'bear',
    fox = kind === 'fox',
    rabbit = kind === 'rabbit';
  const muzzle = bear ? 0xffdda1 : 0xfff9eb;
  const base = group(head);
  ball(base, fur, 0, 0.005, 0, 1.052, 0.94, 0.922);
  for (const s of [-1, 1]) {
    ball(base, fur, s * 0.259, -0.102, 0.066, 0.551, 0.538, 0.711);
    if (fox) {
      ball(base, muzzle, s * 0.31, -0.129, 0.305, 0.459, 0.312, 0.207).rotation.z = s * 0.24;
      mesh(base, tuft, muzzle, s * 0.466, -0.11, 0.206, 0.175, 0.365, 0.216).rotation.z = -s * 1.07;
      mesh(base, tuft, fur, s * 0.466, -0.046, 0.137, 0.188, 0.31, 0.169).rotation.z = -s * 0.94;
    }
    ball(base, muzzle, s * 0.082, -0.141, 0.406, 0.281, 0.213, 0.191);
    ball(
      base,
      bear ? 0xf27a58 : 0xff8e9f,
      s * 0.332,
      -0.107,
      fox ? 0.408 : 0.398,
      0.155,
      0.086,
      0.055,
    ).rotation.y = s * 0.44;
    for (let j = 0; j < 3; j++)
      ball(base, 0xb05740, s * (0.092 + 0.031 * j), -0.133 + 0.022 * (j % 2), 0.502 - j * 0.005, 0.015);
  }
  ball(base, rabbit ? 0xff497a : dark, 0, -0.106, 0.515, bear ? 0.17 : 0.121, 0.084, 0.085);
  ball(base, 0xffdfd1, -0.018, -0.089, 0.554, 0.026, 0.014, 0.009);
  if (bear) {
    // A soft, tilted cap with a pin rather than a visor over the eyes.
    const cap = group(base, 0, 0.335, 0);
    cap.rotation.z = 0.16;
    ball(cap, color, 0, 0, 0, 0.906, 0.43, 0.882);
    ball(cap, color, 0.033, -0.079, 0.356, 0.829, 0.071, 0.539);
    ball(cap, gold, 0, 0.211, 0, 0.09, 0.062, 0.09);
    ball(cap, cream, 0, 0.02, 0.435, 0.148, 0.146, 0.028);
    ball(cap, pink, 0, 0.02, 0.452, 0.092, 0.093, 0.025);
  } else {
    const band = group(base, 0, 0.283, 0);
    band.rotation.z = fox ? 0.109 : -0.062;
    // Follow the curvature of the head with a broad cloth band.
    mesh(band, new T.CylinderGeometry(0.418, 0.514, 0.136, 36), color, 0, 0, 0, 1.01, 1, 0.923);
    ball(band, color, 0.45, 0.018, -0.115, 0.186, 0.163, 0.173);
    for (const i of [0, 1]) {
      const ribbon = ball(band, color, 0.577, 0.05 - i * 0.13, -0.225, 0.38, 0.103, 0.119);
      ribbon.rotation.set(0, 0.58, 0.45 - i * 0.83);
    }
    for (const s of [-1, 1])
      mesh(base, tuft, fur, s * 0.056, 0.457, 0.078, 0.147, 0.194, 0.134).rotation.z = s * 0.52 - 0.28;
  }
  bake(base);
  // The face is rigged separately so expressions can change without moving the head.
  const eyes = [],
    brows = [];
  for (const s of [-1, 1]) {
    const eye = group(head, s * 0.198, 0.011, 0.429);
    eye.rotation.y = s * 0.33;
    ball(eye, 0xfff6e8, 0, 0, 0, 0.194, 0.244, 0.08);
    ball(eye, dark, -s * 0.014, 0.003, 0.022, 0.157, 0.219, 0.087);
    ball(eye, bear ? 0x733828 : fox ? 0x126265 : 0x603452, -s * 0.014, -0.052, 0.047, 0.13, 0.079, 0.031);
    ball(eye, 0xffffff, -0.022, 0.049, 0.061, 0.053);
    ball(eye, cream, 0.027, -0.006, 0.066, 0.021);
    bake(eye);
    eyes.push(eye);
    const brow = group(head, s * 0.217, 0.161, 0.406);
    brow.rotation.y = s * 0.39;
    ball(brow, bear ? 0x773732 : dark, 0, 0, 0, 0.134, 0.036, 0.035);
    bake(brow);
    brows.push(brow);
  }
  const mouth = group(head, 0, -0.232, 0.435);
  ball(mouth, dark, 0, -0.014, 0, 0.181, 0.126, 0.055);
  ball(mouth, 0xff687c, 0, -0.045, 0.02, 0.113, 0.055, 0.026);
  if (!bear) {
    for (const s of [-1, 1])
      box(mouth, 0xffffff, s * 0.029, 0.018, 0.03, 0.053, fox ? 0.037 : 0.067, 0.023, 0.009);
  }
  bake(mouth);
  return { eyes, brows, mouth };
}

function upperBody(node, color, fur, kind) {
  // Team hoodies, drawstrings, a big front pocket and a little employee badge.
  ball(node, color, 0, 0.276, 0, 0.79, 0.815, 0.634);
  ball(node, fur, 0, -0.006, 0, 0.624, 0.289, 0.51);
  ball(node, cream, 0, 0.182, 0.239, 0.471, 0.317, 0.169);
  ball(node, ink, 0, 0.358, -0.224, 0.715, 0.49, 0.335);
  ball(node, color, 0, 0.381, -0.305, 0.691, 0.456, 0.291);
  ball(node, gold, 0, 0.408, -0.454, 0.25, 0.25, 0.046);
  for (const s of [-1, 1]) {
    ball(node, ink, s * 0.043, 0.429, -0.475, 0.025, 0.052, 0.023);
    ball(node, cream, s * 0.097, 0.436, 0.281, 0.029, 0.217, 0.024).rotation.z = s * 0.087;
    ball(node, gold, s * 0.109, 0.33, 0.31, 0.038, 0.06, 0.045);
  }
  ball(node, ink, 0, 0.369, -0.477, 0.11, 0.031, 0.013);
  ball(node, kind === 'fox' ? pink : gold, 0, 0.565, 0, 0.817, 0.234, 0.655);
  box(node, cream, -0.17, 0.239, 0.311, 0.197, 0.121, 0.023, 0.009).rotation.z = -0.12;
  ball(node, pink, -0.207, 0.239, 0.326, 0.065, 0.067, 0.017);
  for (const y of [0.229, 0.259]) box(node, ink, -0.131, y, 0.329, 0.065, 0.013, 0.012);
}

function rifle(node, color) {
  // Local +Z points from the grip through the muzzle.
  box(node, armour, 0, 0, 0.199, 0.173, 0.19, 0.68, 0.028);
  box(node, dark, 0, -0.115, 0.008, 0.131, 0.253, 0.127, 0.019).rotation.x = 0.24;
  box(node, color, 0, 0.009, 0.39, 0.19, 0.137, 0.412, 0.018);
  box(node, gold, 0, -0.194, 0.231, 0.135, 0.263, 0.165, 0.022).rotation.x = -0.26;
  box(node, ink, 0, 0.122, 0.043, 0.115, 0.083, 0.194, 0.016);
  box(node, dark, 0, 0.071, -0.214, 0.125, 0.129, 0.19, 0.02);
  for (let i = 0; i < 5; i++) box(node, ink, 0, 0.027, 0.29 + i * 0.059, 0.202, 0.057, 0.029);
  for (const [z, r, d, c] of [
    [0.648, 0.109, 0.19, ink],
    [0.776, 0.158, 0.17, 0xff7714],
    [0.86, 0.165, 0.044, gold],
    [0.887, 0.112, 0.02, dark],
  ])
    cylinder(node, c, 0, 0, z, r, d).rotation.x = Math.PI / 2;
}

function leg(node, fur) {
  ball(node, fur, 0, -0.136, 0, 0.322, 0.441, 0.332);
  bake(node);
  const shin = group(node, 0, -0.28);
  ball(shin, fur, 0, -0.099, 0, 0.29, 0.383, 0.287);
  ball(shin, cream, 0, -0.211, 0.073, 0.324, 0.255, 0.481);
  for (let i = -1; i <= 1; i++) ball(shin, cream, i * 0.087, -0.223, 0.232, 0.13, 0.15, 0.166);
  ball(shin, 0xff9a9e, 0, -0.321, 0.119, 0.162, 0.043, 0.157);
  bake(shin);
  return shin;
}

export function recruit(scene, index) {
  const kind = species(index);
  const [color, fur] = suits[index % suits.length];
  const root = group(scene),
    spine = group(root, 0, 0.607),
    torso = group(spine);
  upperBody(torso, color, fur, kind);
  bake(torso);
  const head = group(spine, 0, 1.006, 0.066);
  const expression = face(head, kind, color, fur);
  head.scale.setScalar(kind === 'bear' ? 1.09 : 1.04);
  const ears = [],
    legs = [];
  for (const s of [-1, 1]) {
    const ear = group(head, s * (kind === 'rabbit' ? 0.221 : 0.34), 0.305, -0.053);
    if (kind === 'rabbit') {
      ball(ear, fur, 0, 0.357, 0, 0.309, 0.903, 0.227);
      ball(ear, 0xff89af, 0, 0.404, 0.068, 0.194, 0.658, 0.123);
    } else if (kind === 'bear') {
      ball(ear, fur, 0, 0.097, 0, 0.359, 0.377, 0.215);
      ball(ear, 0x854031, 0, 0.102, 0.069, 0.235, 0.238, 0.101);
    } else {
      mesh(ear, tuft, fur, 0, 0.129, 0, 0.351, 0.648, 0.294);
      mesh(ear, tuft, 0x642e30, 0, 0.156, 0.067, 0.242, 0.441, 0.222);
      mesh(ear, tuft, 0xffb0a9, 0, 0.127, 0.115, 0.141, 0.32, 0.153);
    }
    bake(ear);
    ears.push(ear);
    const thigh = group(root, s * 0.19, 0.614, 0);
    legs.push({ thigh, shin: leg(thigh, fur) });
  }
  const tail = group(spine, 0, 0.046, -0.301);
  if (kind === 'fox') {
    ball(tail, fur, 0, 0.126, -0.326, 0.383, 0.39, 0.782).rotation.x = 0.29;
    mesh(tail, tuft, cream, 0, 0.328, -0.657, 0.292, 0.502, 0.297).rotation.x = -0.8;
  } else ball(tail, kind === 'rabbit' ? cream : fur, 0, 0.033, -0.075, 0.382, 0.364, 0.373);
  bake(tail);
  const arms = group(spine, 0, 0.443, 0);
  for (const s of [-1, 1]) {
    ball(arms, color, s * 0.373, -0.028, 0.137, 0.314, 0.316, 0.569).rotation.x = 0.405;
    const fore = group(arms, s * 0.389, -0.11, 0.305);
    fore.rotation.y = s === 1 ? -0.82 : 0.67;
    ball(fore, fur, 0, 0.039, 0.127, 0.231, 0.222, s === 1 ? 0.627 : 0.404);
    ball(fore, cream, 0, 0.069, s === 1 ? 0.373 : 0.222, 0.257, 0.244, 0.254);
  }
  bake(arms);
  const gun = group(arms, -0.113, 0.011, 0.467);
  rifle(gun, color);
  bake(gun);
  const flash = ball(gun, gold, 0, 0, 0.99, 0.24, 0.24, 0.56);
  flash.material = new T.MeshBasicMaterial({ color: 0xfff398 });
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.57, 18),
    new T.MeshBasicMaterial({ color: 0x37214c, transparent: true, opacity: 0.37, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  root.add(shadow);
  const parts = [];
  spine.traverse((m) => {
    if (m.isMesh && m.material.emissive) parts.push(m);
  });
  for (const m of parts) m.receiveShadow = true;

  return { root, spine, head, ears, legs, arms, gun, flash, shadow, parts, kind, tail, ...expression };
}

export function pose(actor, b, p) {
  const { root, spine, head, ears, legs, arms, gun, flash, shadow, parts, kind, tail, eyes, brows, mouth } =
    actor;
  const fall = b.dead ? Math.min(1, (1.65 - b.dead) / 0.56) : 0;
  root.visible = fall < 1;
  if (!root.visible) return;
  const speed = b.stride,
    cycle = b.walk,
    t = b.phase;
  const swing = Math.sin(cycle) * speed;
  const step = Math.abs(swing);
  const breath = Math.sin(t * 3.7 + b.id) * 0.014;
  const rabbit = kind === 'rabbit',
    bear = kind === 'bear';
  const hop = (rabbit ? 0.104 : bear ? 0.029 : 0.051) * step;
  const kick = b.blast / 0.099;
  const flinch = b.flash / 0.12;
  const look = b.visible ? Math.sin(t * 2.7) * 0.046 : 0.26 * Math.sin(t * 2);
  const aim = Math.atan2(p.y - b.feet - 1.09, Math.hypot(p.x - b.x, p.z - b.z));
  const lean = b.sideways || 0;
  root.position.set(b.x, b.feet, b.z);
  root.rotation.y = b.yaw;
  shadow.position.y = 0.024;
  shadow.visible = b.feet - b.ground < 0.25;
  shadow.scale.setScalar(1 - 0.8 * hop);
  spine.position.set(
    swing * 0.041,
    0.601 + breath + hop + Math.sin(fall * Math.PI) * 0.52 - 0.24 * fall,
    -0.79 * fall,
  );
  spine.rotation.set(
    0.046 + speed * (bear ? 0.055 : 0.13) - 1.6 * fall - kick * 0.062,
    swing * 0.098,
    flinch * 0.165 - swing * 0.063 + fall * 0.36 - lean * 0.12,
  );
  head.rotation.set(
    -speed * 0.112 - 0.04 - flinch * 0.17 - (b.visible ? 0.55 * aim : 0) + breath * 1.6,
    look,
    0.092 * Math.sin(t * 2.3) + swing * 0.067 + lean * 0.07 + 0.17 * b.hesitation,
  );
  const blink = (t + b.id * 0.41) % (2.59 + b.id * 0.14);
  const open = 1 - Math.max(0, 1 - Math.abs(blink - 0.074) / 0.074);
  const focus = (b.visible ? Math.max(0, 1 - b.cool) : 0) - 0.7 * b.hesitation;
  mouth.scale.y =
    0.7 +
    0.25 * Math.sin(t * 3.3) +
    0.35 * speed +
    0.45 * kick +
    b.hesitation * (0.66 + 0.48 * Math.sin(t * 21));
  for (let i = 0; i < 2; i++) {
    const s = i * 2 - 1;
    eyes[i].scale.y = Math.max(0.083, open * (1 - 0.64 * flinch - 0.24 * focus));
    eyes[i].position.y = 0.016 - 0.01 * focus;
    brows[i].rotation.z = s * (0.11 + 0.32 * focus + 0.105 * Math.sin(t * 2 + s));
    brows[i].position.y = 0.159 - 0.026 * focus + 0.013 * Math.sin(t * 3 + s) + 0.024 * b.hesitation;
    const flick = Math.sin(t * 3.74 + i * 0.6) * 0.082 + Math.cos(cycle * 2 - i * 0.43) * speed * 0.18;
    ears[i].rotation.set(
      -speed * 0.245 - flick - flinch * 0.52,
      -s * 0.1,
      -s * ((bear ? 0.44 : 0.235) + 0.31 * b.hesitation + flick + (i === 1 && rabbit ? 0.18 : 0)),
    );
    const { thigh, shin } = legs[i];
    thigh.position.set(0.19 * s, spine.position.y, spine.position.z);
    thigh.rotation.set(
      s * swing * 0.65 * (b.forward ?? 1) - speed * 0.25 - fall * 1.33,
      0.16 * s,
      0.117 * s - s * lean * swing * 0.51,
    );
    shin.rotation.x = 0.076 + speed * (0.38 + 0.34 * Math.cos(cycle) * s) + 0.58 * fall;
  }
  tail.rotation.y = Math.sin(t * 4.8) * 0.46 + swing * 0.45;
  tail.rotation.x = 0.18 * Math.sin(t * 7.1) + hop;
  arms.rotation.x = -spine.rotation.x - (b.visible ? aim : -0.24) - kick * 0.12 + 0.61 * b.hesitation;
  arms.position.z = -0.09 * kick;
  gun.position.set(-0.113 + fall, 0.011 + Math.sin(Math.PI * fall) * 1.03, 0.467);
  gun.rotation.z = fall * 6;
  flash.visible = kick > 0.3;
  for (const m of parts) m.material.emissive.setRGB(b.flash * 4, b.flash, b.flash);
}
