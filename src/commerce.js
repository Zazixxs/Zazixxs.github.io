import * as T from 'three';
import {
  group,
  mesh,
  bake,
  box,
  ball as sphere,
  cylinder as drum,
  cream,
  pink,
  gold,
  teal,
  ink,
} from './art.js';
import { shops, cameras } from './map.js';
import { printShop, screen, type, navy, mint, lemon, paper, berry } from './printwork.js';

const blue = 0x2662da,
  green = 0x23edaf,
  white = 0xffffff,
  orange = 0xff7124;
const half = Math.PI / 2;
const trim = new T.SphereGeometry(0.5, 8, 5);
const pipeGeo = new T.CylinderGeometry(0.5, 0.5, 1, 8);
function ball(g, c, x, y, z, w, h = w, d = w) {
  return Math.max(w, h, d) > 0.75 ? sphere(g, c, x, y, z, w, h, d) : mesh(g, trim, c, x, y, z, w, h, d);
}
function cylinder(g, c, x, y, z, w, h) {
  return w > 0.45 ? drum(g, c, x, y, z, w, h) : mesh(g, pipeGeo, c, x, y, z, w, h, w);
}
function pipe(g, color, r, points) {
  const spline = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  mesh(g, new T.TubeGeometry(spline, 14, r, 6, false), color, 0, 0, 0);
}
function facing(g, color, x, y, z, width, depth) {
  const m = cylinder(g, color, x, y, z, width, depth);
  m.rotation.x = half;
  return m;
}
function mount(parent, x, y, z, angle) {
  const g = group(parent, x, y, z);
  g.rotation.y = angle;
  return g;
}

function kiosk(scene, world, print, shop) {
  const { x, z, sign, id, price } = shop;
  const air = id === 'air',
    shell = air ? teal : pink;
  const cabinet = mount(world, x, 0, z, half * sign);
  const letters = mount(scene, x, 0, z, half * sign);
  box(cabinet, ink, 0, 0.14, 0, 2.52, 0.28, 0.96, 0.08);
  box(cabinet, shell, 0, 1.51, -0.08, 2.59, 2.72, 0.87, 0.13);
  box(cabinet, cream, 0, 2.55, 0.14, 2.63, 0.66, 0.76, 0.14);
  box(cabinet, ink, -0.33, 1.46, 0.354, 1.62, 1.48, 0.06, 0.053);
  box(cabinet, cream, 0.86, 1.43, 0.34, 0.61, 1.5, 0.18, 0.065);
  box(cabinet, ink, 0.86, 1.71, 0.442, 0.49, 0.59, 0.049, 0.048);
  for (let i = 0; i < 3; i++)
    box(cabinet, i === 1 ? green : gold, 0.739 + i * 0.121, 1.81, 0.474, 0.068, 0.186, 0.035, 0.01);
  box(cabinet, gold, 0.86, 1.54, 0.48, 0.354, 0.058, 0.042);
  facing(cabinet, ink, 0.86, 1.13, 0.442, 0.436, 0.06);
  facing(cabinet, pink, 0.86, 1.13, 0.49, 0.36, 0.078);
  facing(cabinet, white, 0.815, 1.204, 0.532, 0.067, 0.012);
  for (let i = 0; i < 6; i++) box(cabinet, ink, 0.673 + 0.073 * i, 0.443, 0.37, 0.035, 0.23, 0.04);
  box(cabinet, ink, -0.33, 0.463, 0.38, 1.42, 0.34, 0.064, 0.043);
  box(cabinet, 0x443f65, -0.33, 0.541, 0.422, 1.28, 0.116, 0.033, 0.02);
  for (const side of [-1, 1]) {
    box(cabinet, cream, side * 1.193, 1.455, 0.392, 0.075, 1.75, 0.074, 0.025);
    for (let j = 0; j < 4; j++) box(cabinet, ink, side * 1.293, 0.47 + 0.091 * j, 0, 0.02, 0.039, 0.49);
  }
  // Short, real shelves of bottled air or brass rounds sit inside the recess.
  for (let row = 0; row < 2; row++) {
    const shelf = 0.844 + row * 0.494;
    box(cabinet, cream, -0.33, shelf, 0.412, 1.46, 0.063, 0.21);
    for (let i = 0; i < 5; i++) {
      const a = -0.897 + i * 0.283,
        b = shelf + 0.19;
      if (air) {
        cylinder(cabinet, [teal, blue, pink][(i + row) % 3], a, b, 0.437, 0.193, 0.275);
        ball(cabinet, teal, a, b + 0.125, 0.437, 0.191, 0.11, 0.191);
        cylinder(cabinet, cream, a, b + 0.183, 0.437, 0.102, 0.056);
        box(cabinet, cream, a, b, 0.538, 0.11, 0.033, 0.01);
        box(cabinet, cream, a, b, 0.539, 0.033, 0.11, 0.01);
      } else {
        cylinder(cabinet, gold, a, b - 0.008, 0.43, 0.157, 0.27);
        cylinder(cabinet, orange, a, b - 0.109, 0.43, 0.185, 0.049);
        ball(cabinet, pink, a, b + 0.137, 0.43, 0.157, 0.225, 0.157);
      }
    }
  }
  print.sign(cabinet, 0, 2.568, 0.526, 2.32, 0.42, air ? 'BREATHE+' : 'AMMO NOW', '', air ? mint : lemon);
  const priceTag = screen(letters, -0.33, 1.956, 0.415, 1.5, 0.33, (c, used, h) => {
    type(
      c,
      used ? 'SOLD OUT' : (air ? '+35 HP' : 'REFILL') + '  $' + price,
      256,
      h * 0.52,
      h * 0.72,
      used ? berry : mint,
      475,
    );
  });
  print.sign(cabinet, -0.33, 0.462, 0.442, 1.267, 0.212, 'SHOOT TO BUY');
  // Rooftop product sculptures and the absurd reason for the price.
  const logo = group(cabinet, 0, 3.456, 0);
  if (air) {
    pipe(logo, blue, 0.057, [
      [0.15, 0.22, 0],
      [0.71, 0.2, 0],
      [0.883, -0.36, 0],
      [0.54, -0.543, 0],
    ]);
    for (const side of [-1, 1]) {
      cylinder(logo, white, side * 0.226, -0.11, 0, 0.4, 0.7);
      ball(logo, white, side * 0.226, 0.222, 0, 0.4, 0.292, 0.4);
      cylinder(logo, ink, side * 0.226, 0.389, 0, 0.16, 0.148);
      cylinder(logo, gold, side * 0.226, 0.479, 0, 0.256, 0.052);
      cylinder(logo, teal, side * 0.226, -0.09, 0, 0.419, 0.27);
    }
  } else {
    for (let i = -1; i <= 1; i++) {
      const round = group(logo, i * 0.41, -Math.abs(i) * 0.08, 0);
      round.rotation.z = -i * 0.29;
      cylinder(round, gold, 0, -0.146, 0, 0.394, 0.82);
      cylinder(round, ink, 0, -0.428, 0, 0.445, 0.11);
      ball(round, pink, 0, 0.274, 0, 0.395, 0.624, 0.395);
    }
  }
  print.sign(
    cabinet,
    0,
    4.489,
    -0.32,
    4.965,
    0.713,
    air ? 'THE AIR IS FREE. LUNGS ARE EXTRA.' : 'BUY LOCAL. DIE LOCAL.',
    '',
    air ? lemon : mint,
  );
  box(cabinet, ink, 0, 4.489, -0.384, 5.04, 0.813, 0.112, 0.058);
  for (const s of [-1, 1]) box(cabinet, ink, s * 1.707, 4.489, -0.459, 0.099, 0.401, 0.214);
  return (game) => priceTag(game.receipt.has(id));
}

// A cartoon rabbit hiding a motorised camera in place of its face.
function camera(scene, world, print, { x, y, z, side }, index) {
  const pole = group(world, x, 1.42, z);
  pole.scale.y = 0.594;
  const color = side === 1 ? pink : teal;
  cylinder(pole, ink, 0, 0.125, 0, 0.65, 0.25);
  cylinder(pole, gold, 0, 0.286, 0, 0.431, 0.14);
  cylinder(pole, cream, 0, 0.862, 0, 0.232, 1.15);
  for (let n = 0; n < 3; n++) cylinder(pole, ink, 0, 0.471 + 0.173 * n, 0, 0.242, 0.067);
  cylinder(pole, ink, 0, 1.352, 0, 0.48, 0.226);
  const yaw = group(scene, x, y, z),
    head = group(yaw);
  head.scale.setScalar(0.8);
  box(head, cream, 0, 0, 0, 1.065, 0.853, 1.06, 0.244);
  box(head, color, 0, 0, -0.161, 1.096, 0.89, 0.53, 0.177);
  for (const s of [-1, 1]) {
    const ear = group(head, s * 0.226, 0.4, -0.038);
    ear.rotation.z = -s * 0.275;
    ball(ear, cream, 0, 0.19, 0, 0.297, 0.718, 0.203);
    ball(ear, pink, 0, 0.232, 0.057, 0.167, 0.479, 0.106);
    cylinder(head, ink, s * 0.552, -0.049, -0.123, 0.351, 0.093).rotation.z = half;
    cylinder(head, gold, s * 0.605, -0.049, -0.123, 0.263, 0.061).rotation.z = half;
  }
  for (const [d, sz, col] of [
    [0.511, 0.785, ink],
    [0.572, 0.643, gold],
    [0.644, 0.58, ink],
    [0.73, 0.46, blue],
    [0.764, 0.36, ink],
  ])
    facing(head, col, 0, 0, d, sz, 0.114);
  ball(head, 0xff165c, 0, 0, 0.819, 0.201, 0.201, 0.076);
  ball(head, white, -0.074, 0.095, 0.85, 0.076);
  box(head, ink, 0, 0.322, 0.52, 0.844, 0.104, 0.306, 0.045);
  bake(head);
  const banner = group(world, side * 4, 0, 7.035);
  box(banner, ink, 0, 0.782, 0, 1.89, 0.869, 0.095, 0.05);
  print.sign(
    banner,
    0,
    1.007,
    0.056,
    1.76,
    0.285,
    side === 1 ? 'HOPCORP ANALYTICS' : 'FREE WI-FI',
    '',
    side === 1 ? lemon : mint,
  );
  const display = screen(scene, side * 4, 0.634, 7.094, 1.75, 0.398, (c, state, h) => {
    type(c, state, 256, h * 0.52, h * 0.74, state.includes('$') ? mint : paper, 474);
  });
  return (game, t) => {
    if (game.offlineUntil[index] > game.elapsed) {
      head.rotation.x = 1.36;
      display('PRIVACY • ' + Math.ceil(game.offlineUntil[index] - game.elapsed) + 's');
      return;
    }
    const p = game.player,
      dx = p.x - x,
      dz = p.z - z;
    const near = !p.dead && dz > 0 && dz < 15 && Math.abs(dx) < 9;
    yaw.rotation.y = near ? Math.atan2(dx, dz) : -side * 0.54 + 0.67 * Math.sin(t * 0.92);
    head.rotation.x = near ? Math.atan2(y - p.y, Math.hypot(dx, dz)) : 0.152;
    display(
      near
        ? side === 1
          ? 'FACE SOLD $0.04'
          : 'HELLO, COPY ' + String(game.deaths + 1).padStart(3, '0')
        : side === 1
          ? 'BUYING FACES'
          : 'LOOK AT LENS',
    );
  };
}
function employee(g, apron, fur = cream) {
  ball(g, apron, 0, 0.354, 0, 0.64, 0.677, 0.535);
  for (const s of [-1, 1]) {
    ball(g, fur, s * 0.159, 0.102, 0.136, 0.229, 0.147, 0.311);
    ball(g, fur, s * 0.292, 0.414, 0.106, 0.166, 0.35, 0.177).rotation.z = s * 0.33;
    const ear = group(g, s * 0.167, 1.034, -0.02);
    ear.rotation.z = -s * 0.163;
    ball(ear, fur, 0, 0.197, 0, 0.212, 0.57, 0.204);
    ball(ear, pink, 0, 0.207, 0.061, 0.116, 0.409, 0.098);
  }
  ball(g, fur, 0, 0.864, 0, 0.87, 0.737, 0.717);
  for (const s of [-1, 1]) {
    ball(g, ink, s * 0.157, 0.882, 0.338, 0.081, 0.127, 0.057);
    ball(g, white, s * 0.147, 0.909, 0.362, 0.024);
    ball(g, pink, s * 0.258, 0.783, 0.279, 0.116, 0.052, 0.044);
  }
  ball(g, ink, 0, 0.794, 0.358, 0.072, 0.054, 0.03);
  box(g, white, 0, 0.731, 0.357, 0.113, 0.067, 0.032);
  box(g, ink, 0, 0.336, 0.268, 0.272, 0.128, 0.03);
  for (let i = 0; i < 5; i++)
    box(g, white, -0.095 + 0.046 * i, 0.336, 0.285, 0.015 + 0.007 * (i % 2), 0.089, 0.008);
  cylinder(g, gold, 0, 1.135, 0, 0.87, 0.076);
  ball(g, orange, 0, 1.142, 0, 0.737, 0.29, 0.69);
}
function recruitment(scene, world, print) {
  const line = group(world, -10, 0, -3.85);
  box(line, blue, 0, 1.46, -0.435, 6.8, 2.92, 0.427, 0.08);
  box(line, ink, 0, 1.564, -0.188, 6.47, 2.04, 0.094);
  for (let i = -6; i <= 6; i++) box(line, 0x453566, i * 0.44, 1.64, -0.121, 0.235, 1.864, 0.049);
  box(line, teal, 0, 0.341, 0, 6.8, 0.682, 1.3, 0.09);
  box(line, ink, 0, 0.717, 0.22, 6.8, 0.154, 0.83, 0.063);
  for (let i = 0; i < 23; i++) {
    const x = -3.135 + i * 0.285;
    cylinder(line, 0xb6cdee, x, 0.806, 0.21, 0.23, 0.74).rotation.x = half;
    facing(line, ink, x, 0.81, 0.61, 0.087, 0.031);
  }
  box(line, cream, 0, 2.726, 0, 6.85, 0.352, 1.34, 0.075);
  for (let i = -3; i <= 3; i++)
    box(line, i === 0 ? pink : gold, i * 0.84, 2.539, 0.319, 0.59, 0.049, 0.186);
  for (const s of [-1, 1]) {
    const a = s * 2.866;
    box(line, teal, a, 1.654, 0.194, 1.082, 1.96, 1.03, 0.095);
    box(line, ink, a, 1.706, 0.714, 0.906, 0.8, 0.034, 0.03);
    for (let j = 0; j < 4; j++) box(line, blue, a, 1.412 + j * 0.182, 0.741, 0.71, 0.086, 0.061);
    box(line, ink, a, 1.156, 0.737, 0.85, 0.153, 0.045);
    for (let j = 0; j < 5; j++)
      box(
        line,
        j === 4 ? pink : gold,
        a - 0.324 + j * 0.162,
        1.156,
        0.763,
        0.076,
        0.133,
        0.026,
      ).rotation.z = -0.317;
    pipe(line, orange, 0.109, [
      [a, 2.819, 0.17],
      [a, 3.24, 0.15],
      [a - s * 0.43, 3.482, 0.059],
      [a - s * 0.52, 3.496, -0.6],
    ]);
  }
  print.sign(line, 0, 2.724, 0.685, 4.145, 0.28, 'HOPCORP  /  RAPID RECRUITMENT');
  print.sign(line, 0, 0.351, 0.664, 3.6, 0.429, 'TEMP STAFF   •   PERMANENT DEBT', '', lemon);
  for (const s of [-1, 1])
    print.sign(line, s * 2.64, 0.35, 0.664, 1.05, 0.354, s === 1 ? 'OUT  >>' : 'IN  >>');
  const workers = [pink, teal, blue, orange].map((suit, i) => {
    const worker = group(scene);
    employee(worker, suit, i % 2 ? 0xf9bd93 : cream);
    box(worker, 0xd18d59, 0, 0.214, 0.016, 0.844, 0.42, 0.721, 0.038);
    for (const s of [-1, 1]) box(worker, 0xffcb76, s * 0.378, 0.409, 0.016, 0.1, 0.086, 0.732);
    box(worker, white, 0, 0.22, 0.386, 0.473, 0.226, 0.023);
    for (let j = -4; j <= 4; j++)
      box(worker, ink, j * 0.043, 0.219, 0.402, 0.017 + 0.009 * (j % 3), 0.172, 0.01);
    bake(worker);
    return worker;
  });
  return (t) =>
    workers.forEach((worker, i) => {
      const v = ((t * 0.622 + i * 1.52) % 6.08) - 3.04;
      worker.position.set(-10 + v, 0.921 + 0.01 * Math.sin(22 * v), -3.6);
      worker.rotation.y = 0.183 + 0.16 * Math.sin(i + t * 2);
      worker.visible = Math.abs(v) < 2.78;
    });
}

function memorial(g, print) {
  const shop = group(g, 10, 0, -3.85);
  box(shop, 0xf574a5, 0, 1.427, -0.377, 6.8, 2.854, 0.546, 0.113);
  box(shop, ink, 0, 1.517, -0.039, 6.504, 2.228, 0.134);
  box(shop, pink, 0, 0.244, 0, 6.8, 0.488, 1.32, 0.059);
  for (let j = -9; j <= 9; j++) {
    const k = j % 2 ? pink : cream;
    box(shop, k, j * 0.362, 2.844, 0.058, 0.361, 0.153, 1.418).rotation.x = 0.246;
    ball(shop, k, j * 0.362, 2.635, 0.751, 0.366, 0.369, 0.135);
  }
  const plans = [
    ['BASIC', '$99', 'RENTAL'],
    ['GOLD', '$999', 'AD-FREE'],
    ['DELUXE', '$4,999', 'REAL WOOD'],
  ];
  for (let i = -1; i <= 1; i++) {
    const rack = group(shop, i * 2.088, 0.5, 0.241);
    const col = [0xc68a55, gold, 0xad6dff][i + 1];
    const shape = new T.Shape();
    const outline = [
      [-0.428, 0],
      [0.428, 0],
      [0.649, 1.319],
      [0.398, 1.788],
      [-0.398, 1.788],
      [-0.649, 1.319],
    ];
    for (const [x, y] of outline) shape.lineTo(x, y);
    shape.closePath();
    mesh(
      rack,
      new T.ExtrudeGeometry(shape, {
        depth: 0.306,
        bevelThickness: 0.033,
        bevelSize: 0.034,
        bevelSegments: 1,
      }),
      col,
      0,
      0,
      -0.153,
    );
    box(rack, ink, 0, 1.022, 0.198, 0.897, 0.477, 0.047, 0.05);
    const [tier, cost, feature] = plans[i + 1];
    print.sign(rack, 0, 1.022, 0.23, 0.818, 0.38, cost, feature, lemon);
    print.sign(rack, 0, -0.261, 0.43, 1.787, 0.28, tier);
    ball(rack, cream, 0, 1.469, 0.217, 0.289, 0.246, 0.151);
    for (const s of [-1, 1]) {
      ball(rack, cream, s * 0.072, 1.614, 0.224, 0.103, 0.188, 0.098).rotation.z = -s * 0.23;
      ball(rack, ink, s * 0.056, 1.48, 0.295, 0.042);
      box(rack, ink, s * 0.529, 0.475, 0.034, 0.092, 0.271, 0.091);
      box(rack, ink, s * 0.829, 0.959, 0.14, 0.054, 1.979, 0.137);
      for (const j of [0, 1, 2])
        ball(rack, j ? pink : cream, s * (0.528 + j * 0.082), 0.154 + j * 0.051, 0.279, 0.185);
    }
  }
  print.sign(shop, 0, 3.027, 0.399, 4.38, 0.41, 'RESERVE YOURS BEFORE IT’S YOURS', '', lemon);
  box(shop, ink, 0, 3.027, 0.339, 4.51, 0.49, 0.108, 0.042);
}
// A flying piggy bank selling credit. Its route circles the playable streets.
function blimp(scene) {
  const ship = group(scene),
    body = group(ship);
  ball(body, 0xff558d, 0, 0, 0, 12.4, 5.23, 5.13);
  ball(body, 0xffa4ae, 4.522, 0.13, 0, 4.08, 4.63, 4.69);
  for (const side of [-1, 1]) {
    const ear = group(body, 4.43, 1.52, side * 1.13);
    ear.rotation.x = side * 0.51;
    ear.rotation.z = 0.173;
    ball(ear, pink, 0, 0.718, 0, 1.17, 2.4, 0.639);
    ball(ear, cream, 0.21, 0.76, 0.183 * side, 0.803, 1.81, 0.386);
    ball(body, ink, 5.49, 0.602, side * 1.949, 0.345, 0.651, 0.401);
    ball(body, white, 5.528, 0.71, side * 2.091, 0.161);
    ball(body, pink, 5.279, -0.094, side * 2.117, 0.551, 0.26, 0.233);
    box(body, cream, 4.189, -0.335, side * 2.243, 0.2, 0.77, 0.188, 0.064).rotation.x = 0.65;
    box(body, gold, -4.95, 0, side * 1.94, 2.5, 0.233, 2.167, 0.102).rotation.y = -side * 0.47;
    box(body, teal, -5.22, 0.93 * side, 0, 2.31, 2.68, 0.325, 0.123).rotation.z = side * 0.526;
    box(body, gold, -5.71, 1.85 * side, 0, 2.302, 0.417, 0.352, 0.1).rotation.z = side * 0.526;
    // A soft gold trim around both sides of the ad panel.
    box(body, gold, -0.531, 0, side * 2.332, 7.36, 2.45, 0.629, 0.265);
    box(body, ink, -0.531, 0, side * 2.583, 7.129, 2.18, 0.261, 0.115);
    for (let i = -5; i < 5; i++)
      for (const r of [-1, 1]) ball(body, white, i * 0.678 - 0.18, r * 0.941, side * 2.704, 0.097);
    const ad = mount(ship, -0.531, 0, side * 2.723, side === 1 ? 0 : Math.PI);
    screen(ad, 0, 0, 0, 6.83, 1.653, (c, _, H) => {
      type(c, 'BUY NOW', 256, H * 0.265, 67, lemon);
      type(c, 'DIE LATER', 256, H * 0.748, 62, paper);
    })(true);
  }
  ball(body, pink, 6.455, -0.123, 0, 0.72, 1.03, 1.26);
  for (const s of [-1, 1]) ball(body, ink, 6.792, -0.074, 0.211 * s, 0.108, 0.334, 0.146);
  box(body, ink, 0, 2.57, 0, 2.03, 0.168, 0.298);
  cylinder(body, orange, 0, 2.957, 0, 1.641, 0.362).rotation.x = half;
  facing(body, gold, 0, 2.957, 0, 1.436, 0.394);
  box(body, cream, -0.29, -2.62, 0, 3.575, 1.2, 1.419, 0.32);
  for (const s of [-1, 1])
    for (let i = -1; i < 2; i++)
      box(body, blue, i * 0.85 - 0.275, -2.781, 0.71 * s, 0.695, 0.482, 0.069, 0.032);
  cylinder(body, ink, -6.27, 0, 0, 0.453, 1.54).rotation.z = half;
  bake(body);
  const prop = group(ship, -7.08, 0, 0);
  ball(prop, gold, 0, 0, 0, 0.53);
  for (const s of [-1, 1]) ball(prop, teal, 0, s * 0.723, 0, 0.236, 1.398, 0.388);
  bake(prop);
  return (t) => {
    const a = t * 0.061 - 0.622;
    // Rise above the crane on the east side of the loop.
    const lift = 6 * T.MathUtils.smoothstep(Math.sin(a), 0.3, 0.7);
    ship.position.set(26 * Math.sin(a), 16.7 + lift + 0.51 * Math.sin(t * 0.72), -26 * Math.cos(a));
    ship.rotation.y = -a;
    prop.rotation.x = t * 10;
  };
}

function casino(scene, g, print) {
  const tower = mount(g, -30, 10.3, 0, half);
  box(tower, ink, 0, 0, 0, 10.755, 4.821, 2.87, 0.425);
  box(tower, pink, 0, 0.19, 1.18, 10.58, 4.8, 0.893, 0.42);
  box(tower, gold, 0, 0, 1.556, 9.332, 3.56, 0.418, 0.19);
  for (let i = -7; i <= 7; i++)
    for (const side of [-1, 1])
      ball(tower, i % 2 ? gold : white, i * 0.649, side * 2.054 + 0.167, 1.644, 0.327);
  for (const s of [-1, 1]) {
    box(tower, ink, s * 5.323, 0.281, 0, 1.06, 1.1, 1.01, 0.213);
    cylinder(tower, gold, s * 5.641, 1.713, 0.319, 0.404, 3.2);
    ball(tower, pink, s * 5.641, 3.38, 0.338, 1.23);
    ball(tower, cream, s * 5.773, 3.632, 0.816, 0.276);
  }
  const reels = [];
  // Six-sided drums step through their stops in sequence. The house rigs the third.
  const drum = new T.CylinderGeometry(1.544, 1.544, 2.832, 6, 1, true, Math.PI / 6);
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 1536;
  const ctx = c.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const faces = ['7', '$', '7', 'X', '7', '?'];
  for (let j = 0; j < 6; j++) {
    ctx.fillStyle = paper;
    ctx.fillRect(0, j * 256, 384, 252);
    ctx.fillStyle = faces[j] === '7' ? berry : navy;
    ctx.font = '236px Lilita';
    ctx.fillText(faces[j], 192, 128 + 256 * j);
  }
  const uv = drum.attributes.uv;
  // Wrap the artwork around a horizontal axle.
  for (let j = 0; j < uv.count; j++) {
    const u = uv.getX(j),
      v = uv.getY(j);
    uv.setXY(j, 1 - v, u);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  for (let i = 0; i < 3; i++) {
    const mountPoint = mount(scene, -29.18, 10.293, (1 - i) * 3.017, half);
    const roll = group(mountPoint);
    const body = new T.Mesh(drum, new T.MeshBasicMaterial({ map }));
    body.rotation.z = half;
    roll.add(body);
    reels.push(roll);
  }
  print.sign(tower, 0, 3.147, 1.975, 8.35, 1.051, 'WIN YOUR RENT BACK', '', lemon);
  box(tower, ink, 0, 3.147, 1.873, 8.62, 1.303, 0.195, 0.11);
  for (const side of [-1, 1]) box(tower, ink, side * 3.47, 2.4, 1.692, 0.21, 0.65, 0.477);
  return (t) => {
    for (let i = 0; i < 3; i++) {
      const phase = Math.min(1, (t % 7) / (1.46 + i * 0.544));
      reels[i].rotation.x = (i === 2 ? Math.PI / 3 : 0) + Math.PI * 4 * (1 - phase) ** 2;
    }
  };
}

// The same barcoded staff made at the factory ship out under the pier crane.
function dispatch(scene, world, print) {
  const pier = mount(world, 37.4, 0, -13, -half);
  const beam = 0xffa306;
  for (const side of [-1, 1]) {
    const a = side * 1.12;
    box(pier, ink, a, 1.58, 0, 0.94, 3.8, 2.77);
    for (const z of [-0.87, 0.87]) {
      box(pier, beam, a, 8.52, z, 0.341, 12.41, 0.331);
      for (let j = 0; j < 6; j++) {
        box(pier, beam, 0, 3.777 + j * 1.855, z, 0.171, 2.89, 0.185).rotation.z = j % 2 ? 0.873 : -0.873;
        box(pier, orange, 0, 2.86 + j * 1.855, z, 2.61, 0.148, 0.258);
      }
    }
  }
  box(pier, ink, 0, 14.4, 0, 4, 0.65, 3.113);
  box(pier, beam, 0, 15, 0, 3.69, 1.04, 2.97);
  box(pier, cream, -1.34, 13.16, 1.71, 2.3, 1.862, 2.65, 0.18);
  box(pier, blue, -1.34, 13.24, 2.021, 2.38, 1.019, 2.215, 0.137);
  for (const side of [-1, 1]) {
    const x = 0.67 * side;
    for (const y of [15.52, 16.829]) box(pier, beam, x, y, 5.2, 0.216, 0.231, 23.2);
    for (let j = 0; j < 15; j++)
      box(pier, beam, x, 16.15, -5.56 + j * 1.544, 0.157, 2.089, 0.172).rotation.x =
        0.869 * (j % 2 ? 1 : -1);
  }
  box(pier, ink, 0, 14.49, -4.76, 3.15, 1.918, 3.024);
  box(pier, orange, 0, 14.27, -4.76, 3.256, 0.295, 3.16);
  box(pier, pink, 0, 16.2, 16.65, 1.885, 1.56, 0.45, 0.118);
  for (let i = 0; i < 5; i++)
    box(pier, i % 2 ? ink : gold, i * 0.29 - 0.58, 16.2, 16.9, 0.252, 1.11, 0.04).rotation.z = 0.22;
  const hoist = mount(scene, 37.4, 15.43, -13, -half);
  const cart = group(hoist);
  box(cart, ink, 0, -0.249, 0, 2.031, 0.574, 1.99, 0.093);
  box(cart, orange, 0, -0.5, 0, 1.718, 0.231, 1.67, 0.053);
  bake(cart);
  const wires = group(hoist);
  for (const x of [-0.73, 0.73])
    for (const z of [-0.67, 0.67]) box(wires, ink, x, -0.5, z, 0.063, 1, 0.063);
  bake(wires);
  const lift = group(hoist),
    crate = group(lift);
  box(crate, blue, 0, -1.521, -0.837, 5.22, 2.43, 0.166);
  for (const side of [-1, 1]) {
    box(crate, pink, 2.55 * side, -1.362, 0, 0.214, 2.52, 2.113, 0.04);
    box(crate, orange, side * 1.317, -0.178, 0, 2.563, 0.181, 0.177).rotation.z = side * -0.13;
  }
  for (const y of [-0.197, -2.564]) box(crate, teal, 0, y, 0, 5.45, 0.329, 2.276, 0.091);
  box(crate, ink, 0, -2.222, 0.923, 5.13, 0.572, 0.146);
  for (let j = -1; j <= 1; j++) {
    const hire = group(crate, j * 1.583, -2.292, 0.124);
    hire.scale.setScalar(1.235);
    employee(hire, [gold, teal, pink][1 + j]);
  }
  for (let i = -3; i <= 2; i++) box(crate, ink, (i + 0.5) * 0.793, -1.167, 0.924, 0.049, 1.91, 0.068);
  bake(crate);
  screen(lift, 0, -2.211, 1.032, 4.981, 0.527, (c, _, H) =>
    type(c, 'HUMAN RESOURCES  •  THIS WAY UP', 256, H * 0.544, H * 0.87, lemon),
  )(1);
  const manifest = mount(world, 28.671, 0, 2, -half);
  for (const s of [-1, 1]) {
    const side = group(manifest, s * 2.569, 1.483, 0.052);
    box(side, ink, 0, 0, 0, 2.268, 1.551, 0.085, 0.062);
    print.panel(side, 0, 0, 0.061, 2.148, 1.433, (c, H) => {
      c.fillStyle = s === 1 ? lemon : paper;
      c.fillRect(0, 0, 512, H);
      type(c, s === 1 ? 'LIVE STAFF' : 'RETURNS', 256, 73, 92, navy);
      c.fillStyle = navy;
      c.fillRect(22, 128, 468, 68);
      type(c, s === 1 ? 'KEEP UPRIGHT' : 'NO QUESTIONS ASKED', 256, 166, 51, paper, 448);
      if (s === 1) {
        for (const x of [180, 332]) {
          c.fillRect(x - 18, 238, 36, 64);
          c.beginPath();
          c.moveTo(x, 203);
          c.lineTo(x - 54, 258);
          c.lineTo(x + 54, 258);
          c.fill();
        }
      } else {
        c.fillStyle = navy;
        for (let i = 0; i < 55; i++) c.fillRect(44 + i * 7.71, 213, 2.7 + Math.sin(i * 31.7) * 1.6, 61);
        type(c, 'HC  •  CLONE  /  00297', 256, 302, 33, navy);
      }
    });
  }
  return (t) => {
    const a = t * 0.423;
    const height = 5.61 + 1.47 * Math.cos(2 * a);
    hoist.position.x = 27.78 + 4.4 * Math.sin(a);
    wires.scale.y = height;
    lift.position.y = -height;
  };
}

function housing(world, print) {
  // At the hotel, tiny company apartments sell for the same price as a respawn.
  for (const s of [-1, 1]) {
    const room = group(world, s * 5.15, 2.52, -28.827);
    box(room, s === 1 ? pink : teal, 0, 1.4, 0.02, 3.79, 2.8, 0.22, 0.123);
    box(room, ink, 0, 1.33, 0.154, 3.48, 2.49, 0.136, 0.075);
    print.sign(
      room,
      0,
      2.237,
      0.231,
      3.308,
      0.452,
      s === 1 ? 'EXECUTIVE SUITE' : 'STARTER HOME',
      '',
      s === 1 ? lemon : mint,
    );
    print.sign(room, 0, 0.431, 0.237, 3.267, 0.45, s === 1 ? '$499 / HOUR' : '$25 / HOUR');
    // Dollhouse cutaways. An extra pillow is the entire executive upgrade.
    box(room, 0xd78e55, 0, 0.798, 0.298, 2.88, 0.238, 0.512);
    box(room, cream, 0, 1.046, 0.298, 2.81, 0.276, 0.503, 0.085);
    box(room, s === 1 ? pink : teal, 0.29, 1.078, 0.328, 2.127, 0.328, 0.553, 0.081);
    ball(room, white, -1.11, 1.222, 0.296, 0.644, 0.256, 0.474);
    if (s === 1) ball(room, white, -1.021, 1.406, 0.306, 0.64, 0.242, 0.539);
    for (let i = -1; i <= 1; i++) box(room, gold, i * 0.65, 1.695, 0.241, 0.42, 0.122, 0.043);
  }
  const clockIn = mount(world, 0, 0, 23, Math.PI);
  for (const side of [-1, 1]) {
    const office = group(clockIn, side * 3.44, 1.752, 0.275);
    box(office, ink, 0, 0, 0, 2.439, 2.693, 0.191, 0.054);
    print.panel(office, 0, 0, 0.103, 2.286, 2.525, (c, H) => {
      c.fillStyle = side === 1 ? mint : lemon;
      c.fillRect(0, 0, 512, H);
      type(c, side === 1 ? 'BE A TEAM' : 'TAKE A BREAK', 256, 76, 86, navy);
      // The founder graphic doubles as a time clock.
      c.beginPath();
      c.arc(256, 284, 161, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = paper;
      c.beginPath();
      c.arc(256, 284, 149, 0, Math.PI * 2);
      c.fill();
      for (let j = 0; j < 12; j++) {
        c.save();
        c.translate(256, 284);
        c.rotate((j * Math.PI) / 6);
        c.fillStyle = navy;
        c.fillRect(-6, -138, 12, 24);
        c.restore();
      }
      c.lineWidth = 16;
      c.lineCap = 'round';
      c.strokeStyle = navy;
      c.beginPath();
      c.moveTo(187, 221);
      c.lineTo(256, 284);
      c.lineTo(335, 211);
      c.stroke();
      for (const x of [219, 293]) {
        c.beginPath();
        c.arc(x, 304, 10, 0, Math.PI * 2);
        c.fillStyle = navy;
        c.fill();
      }
      c.beginPath();
      c.arc(256, 322, 35, 0.25, Math.PI - 0.25);
      c.stroke();
      c.fillStyle = navy;
      c.fillRect(0, H - 98, 512, 98);
      type(c, side === 1 ? 'SHARE A SALARY' : 'FROM YOUR SALARY', 256, H - 47, 54, paper);
    });
  }
}

export function buildCommerce(scene, world) {
  const print = printShop(scene);
  const machines = shops.map((s) => kiosk(scene, world, print, s));
  const tracking = cameras.map((cameraPos, index) => camera(scene, world, print, cameraPos, index));
  const line = recruitment(scene, world, print);
  memorial(world, print);
  const flight = blimp(scene);
  const reels = casino(scene, world, print);
  const crane = dispatch(scene, world, print);
  housing(world, print);
  print.mount();
  return (game, t) => {
    for (const update of machines) update(game);
    for (const aim of tracking) aim(game, t);
    line(t);
    flight(t);
    reels(t);
    crane(t);
  };
}
