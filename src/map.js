// Coordinates are in metres, with the hotel to the north (-Z).
export const EDGE = 35;
export const spawns = [
  [0, 15],
  [0, 6],
  [-8, 1],
  [9, 1],
  [-5, -22],
  [23, -2],
  [-23, 3],
  [14, 21],
  [-8, 24],
  [0, -23],
  [-33, -30],
  [30, -31],
  [-32, 28],
  [33, 27],
  [21, 13],
  [-22, -16],
  [8, 31],
  [-18, 9],
  [17, -10],
  [4, -14],
  [-4, 2],
  [5, 18],
  [0, 31],
];
// Gate orientation is the outward normal from the supporting wall.
export const exits = [
  { x: 0, z: -4, y: 0, dx: 0, dz: 1 },
  { x: 0, z: 23, y: 0, dx: 0, dz: -1 },
  { x: -28, z: 0, y: 0, dx: 1, dz: 0 },
  { x: 28.75, z: 2, y: 0, dx: -1, dz: 0 },
  { x: 0, z: -29, y: 2.52, dx: 0, dz: 1 },
];
export function enteringExit(p) {
  return exits.some((g) => {
    const x = p.x - g.x,
      z = p.z - g.z;
    const depth = x * g.dx + z * g.dz;
    return (
      depth > 0 &&
      depth < 0.94 &&
      Math.abs(x * g.dz - z * g.dx) < 0.89 &&
      p.feet >= g.y - 0.05 &&
      p.feet < g.y + 1.4 &&
      p.vx * g.dx + p.vz * g.dz < -0.2
    );
  });
}
export const sites = [
  [-16, 1, 'A'],
  [16, 1, 'B'],
];
export function district({ x, z }) {
  if (z < -19 && Math.abs(x) < 12) return 'Grand Hotel';
  if (z > 19 && Math.abs(x) < 16) return 'Staff Entrance';
  if (Math.abs(x) < 7) return z > 8 ? 'Sunset Walk' : 'Bonus Plaza';
  if (x < -20 && Math.abs(z) < 13) return 'Casino Terrace';
  if (x > 20 && Math.abs(z) < 13) return 'Pier Overlook';
  return x < 0 ? 'A · Lucky Carrot' : 'B · Debt Pier';
}

export const cover = [],
  decks = [],
  overhead = [];
function block(type, x, z, w, d, h, color) {
  cover.push({ type, x, z, w, d, h, color, box: [x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2] });
}
const wall = (x, z, w, d, h, c = 0xff9473) => block('wall', x, z, w, d, h, c);
const house = (x, z, w, d, h, c) => block('house', x, z, w, d, h, c);
const cargo = (x, z, w, d, c) => block('cargo', x, z, w, d, 2.7, c);
const pink = 0xf45186,
  yellow = 0xffb92b,
  mint = 0x26cbaa,
  blue = 0x3186e3;

// Mid has two short sightlines on either side of the corporate mascot.
for (const s of [-1, 1]) {
  house(s * 10, -8, 7, 7, s < 0 ? 6.6 : 5.3, s < 0 ? 0xff796b : yellow);
  house(s * 10, 10, 7, 6, s < 0 ? 5.3 : 7.6, s < 0 ? mint : 0xff7a94);
  wall(s * 4, 5, 2, 4, 1.42, 0x33b8d7);
  block('planter', s * 5.5, -9, 1.6, 4, 1.19, mint);
  block('planter', s * 6, 16, 2, 2, 1.05, yellow);
  wall(s * 9, 19, 7, 1.4, 2.4);
  house(s * 12, 27, 6, 7, 5.6, s < 0 ? yellow : mint);
  house(s * 15, -24, 7, 10, 7, s < 0 ? mint : pink);
  wall(s * 9, -16, 3, 2, 1.32, yellow);
  // Covered service passages on the approach to the hotel.
  for (const side of [-1, 1]) wall(s * 8 + side * 2.7, -13.7, 0.85, 3.8, 4.6, 0xff8167);
  overhead.push([s * 8 - 3.13, 3.5, -15.6, s * 8 + 3.13, 4.6, -11.8]);
}
// Kiosks and window displays are cover. Use these same extents for shopping and scenery.
export const cameras = [-1, 1].map((side) => {
  const x = 3.53 * side,
    y = 2.58,
    z = 5.81;
  return { side, x, y, z, box: [x - 0.43, y - 0.41, z - 0.43, x + 0.43, y + 0.42, z + 0.43] };
});
export const shops = [
  { id: 'air', x: -6, z: 9.5, price: 49, sign: 1 },
  { id: 'ammo', x: 6, z: 9.5, price: 19, sign: -1 },
];
for (const { x, z } of shops) block('kiosk', x, z, 1, 2.6, 2.85);
for (const x of [-10, 10]) block('display', x, -3.85, 6.8, 1.3, 2.9);
block('statue', 0, -6, 5.4, 4, 3.25, 0xffbd3d);
for (const side of [-1, 1]) block('room', side * 5.15, -28.61, 3.79, 0.78, 5.32);
block('hotel', 0, -32, 18, 6, 13, 0xff8e89);
for (const z of [10.4, 17.6]) block('pole', 31, z, 0.22, 0.22, 6);
house(0, 26, 10, 6, 6.4, 0xffb640);

// Casino colonnade, loading yard and alleys along both waterfronts.
house(-26, -23, 10, 8, 6.6, 0x6a97f5);
block('casino', -31, 0, 6, 16, 8, 0xff6598);
house(-24, 23, 9, 10, 7.3, 0xff775c);
wall(-17, 5, 4, 1.6, 1.32, mint);
wall(-17, -5, 2, 6, 2.3, pink);
wall(-28, 14, 7, 2, 1.22, yellow);
wall(-32, -13, 6, 2.4, 2.4, mint);
block('planter', -16, 16, 2, 3, 1.16, pink);
house(26, 26, 8, 8, 7, blue);
house(26, -24, 9, 7, 6.2, mint);
cargo(17, 5, 5, 2.4, blue);
cargo(17, -5, 2.4, 6, pink);
cargo(30, 2, 2.5, 8, 0xf57b36);
cargo(26, 16, 7, 2.5, mint);
cargo(28, -14, 8, 2.5, blue);
cargo(17, 25, 2.5, 6, pink);
wall(16, -17, 6, 1.5, 1.24, blue);

for (const [x, z, n] of [
  [-6, -2, 2],
  [6, -2, 1],
  [-4, 12, 1],
  [4, 12, 2],
  [-5.7, 21.6, 2],
  [6.1, 24, 1],
  [-7, 30, 1],
  [-10, 5, 1],
  [11, 4, 1],
  [-2, -10, 1],
  [3, -11, 2],
  [-18, -11, 2],
  [14, 14, 1],
  [21, 20, 2],
  [-18, 26, 2],
  [25, 32, 1],
  [31, -9, 2],
  [-32, 11, 1],
  [31, 20, 1],
  [-25, 16, 2],
  [20, -17, 1],
  [-24, -17, 2],
  [10.5, -31, 2],
  [-20, -30, 1],
  [30, -29, 1],
  [7, 20.8, 1],
  [-30, -30, 1],
])
  block('crate', x, z, 1.85, 1.85, n * 1.85);

// Landings and stair flights share the same solids for rendering, shots and movement.
// A step is low enough to walk up. A sheer side can be dropped from.
function deck(x, z, w, d, h, stair = false) {
  decks.push({ x, z, w, d, h, stair, box: [x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2] });
}
function flight(x, edge, w, direction) {
  for (let i = 0; i < 14; i++) deck(x, edge + direction * (i + 0.5) * 0.44, w, 0.44, (14 - i) * 0.18, true);
}
deck(0, -24.5, 16, 9, 2.52);
flight(0, -20, 9, 1);
for (const s of [-1, 1]) {
  deck(s * 23, 0, 6, 14, 2.52);
  flight(s * 23, 7, 5, 1);
  flight(s * 23, -7, 5, -1);
  // Low parapets for cover on the upper paths
  wall(s * 20.36, 0, 0.72, 5, 3.58, s < 0 ? pink : blue);
  wall(s * 5.7, -20.4, 4, 0.8, 3.65);
}
export function floorAt(x, z) {
  for (const { box: b, h } of decks) {
    if (x >= b[0] - 1e-6 && x <= b[3] + 1e-6 && z >= b[2] - 1e-6 && z <= b[5] + 1e-6) return h;
  }
  return 0;
}
export function clear(x, z, r = 0.43) {
  return (
    Math.max(Math.abs(x), Math.abs(z)) <= EDGE - r &&
    !cover.some(({ box: b }) => x > b[0] - r && x < b[3] + r && z > b[2] - r && z < b[5] + r)
  );
}
function canStep(unit, x, z) {
  return clear(x, z) && floorAt(x, z) <= (unit.feet ?? floorAt(unit.x, unit.z)) + 0.22;
}
export function move(unit, dx, dz) {
  if (canStep(unit, unit.x + dx, unit.z)) unit.x += dx;
  if (canStep(unit, unit.x, unit.z + dz)) unit.z += dz;
}

// Slab intersection. Distances use a unit direction vector.
export function rayBox(o, d, b) {
  let near = 0,
    far = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-8) {
      if (o[i] < b[i] || o[i] > b[i + 3]) return Infinity;
    } else {
      const t1 = (b[i] - o[i]) / d[i],
        t2 = (b[i + 3] - o[i]) / d[i];
      near = Math.max(near, Math.min(t1, t2));
      far = Math.min(far, Math.max(t1, t2));
      if (far < near) return Infinity;
    }
  }
  return near;
}

const founder = [-1.28, 3.25, -7.2, 1.28, 7.3, -4.8];
export function trace(o, d) {
  let dist = Infinity;
  for (const i of [0, 2]) {
    if (!d[i]) continue;
    const edge = (Math.sign(d[i]) * EDGE - o[i]) / d[i];
    // Stop rounds at the sea wall, but leave the air above it clear.
    const height = i === 0 && d[i] > 0 ? 1.2 : 2.65;
    if (edge >= 0 && o[1] + d[1] * edge < height) dist = Math.min(dist, edge);
  }
  if (d[1] < 0) dist = Math.min(dist, -o[1] / d[1]);
  for (const { box } of cover) dist = Math.min(dist, rayBox(o, d, box));

  for (const { box } of decks) dist = Math.min(dist, rayBox(o, d, box));
  for (const cam of cameras) dist = Math.min(dist, rayBox(o, d, cam.box));
  for (const box of overhead) dist = Math.min(dist, rayBox(o, d, box));
  dist = Math.min(dist, rayBox(o, d, founder));
  return dist;
}

// Reverse edges allow a bot to drop from a ledge but never climb its sheer face.
const cells = new Map();
const stride = 2 * EDGE + 1;
const key = (x, z) => x + z * stride;
for (let x = 1 - EDGE; x < EDGE; x++)
  for (let z = 1 - EDGE; z < EDGE; z++) {
    if (clear(x, z, 0.49)) cells.set(key(x, z), { x, z, height: floorAt(x, z) });
  }
function connected(from, to) {
  if (!from) return false;
  let h = from.height;
  for (let i = 1; i <= 5; i++) {
    const y = floorAt(from.x + ((to.x - from.x) * i) / 5, from.z + ((to.z - from.z) * i) / 5);
    if (y - h > 0.22) return false;
    h = y;
  }
  return true;
}
for (const c of cells.values()) {
  c.neighbors = [1, -1, stride, -stride]
    .map((offset) => cells.get(key(c.x, c.z) + offset))
    .filter((n) => connected(n, c));
}
export function nearest(unit) {
  const match = cells.get(key(Math.round(unit.x), Math.round(unit.z)));
  const height = floorAt(unit.x, unit.z);
  if (match && Math.abs(match.height - height) < 0.36) return match;
  let best,
    dist = Infinity;
  for (const c of cells.values()) {
    if (Math.abs(c.height - height) > 0.54) continue;
    const d = (c.x - unit.x) ** 2 + (c.z - unit.z) ** 2;
    if (d < dist) {
      best = c;
      dist = d;
    }
  }
  return best;
}
export function routeTo(player) {
  for (const c of cells.values()) c.next = null;
  const goal = nearest(player),
    queue = [goal];
  goal.next = goal;
  for (const c of queue)
    for (const n of c.neighbors) {
      if (!n.next) {
        n.next = c;
        queue.push(n);
      }
    }
}

// Multi-source walking directions for a fixed set of destinations. These routes
// stay independent of the pursuit paths the bots rebuild around the player.
export function walkingRoutes(destinations) {
  const paths = new Map();
  const queue = [];
  for (const target of destinations) {
    const cell = nearest({ x: target.x + (target.dx || 0), z: target.z + (target.dz || 0) });
    paths.set(cell, { cell, target, steps: 0, next: null });
    queue.push(cell);
  }
  for (const cell of queue) {
    const next = paths.get(cell);
    for (const n of cell.neighbors) {
      if (paths.has(n)) continue;
      paths.set(n, { cell: n, target: next.target, steps: next.steps + 1, next });
      queue.push(n);
    }
  }
  return (p) => paths.get(nearest(p));
}
