import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cameras,
  shops,
  clear,
  exits,
  spawns,
  enteringExit,
  floorAt,
  nearest,
  routeTo,
  trace,
} from '../src/map.js';
import { WAVES, objectivePath, nextCase, updateRecord } from '../src/modes.js';
import { Match, ROUND, MAG, WEAPONS } from '../src/match.js';

const idle = { turn: 0, tilt: 0, forward: 0, right: 0 };
function advance(game, seconds, input = idle) {
  for (let i = 0; i < seconds * 90; i++) game.step(1 / 90, input);
}
const create = () => new Match(() => {});

test('All spawn points are open and connected by walking routes', () => {
  const [x, z] = spawns[0],
    goal = nearest({ x, z });
  routeTo({ x, z });
  for (const [x, z] of spawns) {
    assert.ok(clear(x, z), 'Blocked spawn at ' + [x, z]);
    let node = nearest({ x, z });
    const seen = new Set();
    while (node !== goal) {
      assert.ok(node && !seen.has(node), 'Unreachable spawn at ' + [x, z]);
      seen.add(node);
      node = node.next;
    }
  }
});

test('Cover blocks shots below the top edge and accepts shots above it', () => {
  assert.equal(trace([4, 1, 9], [0, 0, -1]), 2);
  assert.ok(trace([4, 1.6, 9], [0, 0, -1]) > 2);
});

test('A headshot scores once and the bot returns', () => {
  const g = create(),
    bot = g.bots[0];
  g.shoot();
  assert.equal(g.score, 1);
  assert.equal(g.headshots, 1);
  assert.ok(bot.dead);
  assert.equal(g.player.ammo, MAG - 1);
  advance(g, 2);
  assert.equal(bot.dead, 0);
  assert.equal(bot.hp, 100);
});

test('Two body hits score a KO. A reload blocks firing until it finishes', () => {
  const g = create();
  g.player.pitch = -0.1;
  g.shoot();
  assert.equal(g.bots[0].hp, 50);
  advance(g, 0.15);
  g.shoot();
  assert.equal(g.score, 1);
  assert.equal(g.headshots, 0);
  g.reload();
  advance(g, 0.5);
  g.shoot();
  assert.equal(g.player.ammo, MAG - 2);
  advance(g, 1);
  assert.equal(g.player.ammo, MAG);
});

test('Player respawns with protection and keeps the score', () => {
  const g = create();
  g.shoot();
  const p = g.player;
  p.invulnerable = 0;
  p.hp = 1;
  g.balls.push({ x: p.x, y: 1, z: p.z - 0.5, vx: 0, vy: 0, vz: 10, life: 1 });
  advance(g, 0.05);
  assert.equal(g.deaths, 1);
  assert.ok(p.dead);
  advance(g, 2.1);
  assert.equal(p.hp, 100);
  assert.ok(p.invulnerable);
  assert.equal(g.score, 1);
});

test('A full round finishes with all units inside the arena and outside cover', () => {
  const g = create();
  for (let i = 0; i < ROUND; i++) {
    advance(g, 1, { ...idle, forward: 1, fire: true, turn: i % 2, sprint: true });
    for (const unit of [g.player, ...g.bots]) assert.ok(clear(unit.x, unit.z));
  }
  assert.ok(g.time < 1e-8);
  g.reset();
  assert.equal(g.time, ROUND);
  assert.equal(g.score, 0);
  assert.equal(g.balls.length, 0);
});

test('Walk upstairs, fire above the landing, then drop off the hotel terrace', () => {
  const g = create();
  g.bots = [];
  Object.assign(g.player, { x: 0, z: -13 });
  advance(g, 1.5, { ...idle, forward: 1 });
  assert.equal(g.player.feet, 2.52);
  assert.ok(g.player.y > 4);
  assert.ok(trace([0, 1.56, -13], [0, 0, -1]) < 7);
  assert.ok(trace([0, 4, -13], [0, 0, -1]) > 9);
  advance(g, 2.1, { ...idle, right: 1 });
  assert.equal(g.player.feet, 0);
  assert.ok(g.player.x > 8);
  advance(g, 1, { ...idle, right: -1 });
  assert.ok(g.player.x > 7.99);
});

test('Switching guns cancels the reload and keeps both ammo counts', () => {
  const g = create(),
    p = g.player;
  g.shoot();
  g.reload();
  g.equip(1);
  assert.equal(p.reload, 0);
  g.shoot();
  assert.equal(p.ammo, WEAPONS[1].capacity);
  advance(g, 0.4);
  g.shoot();
  assert.equal(p.ammo, WEAPONS[1].capacity - 1);
  g.equip(0);
  assert.equal(p.ammo, MAG - 1);
  advance(g, 0.4);
  g.equip(1);
  assert.equal(p.ammo, WEAPONS[1].capacity - 1);
});

test('Severance deals a one-hit body knockout up close', () => {
  const g = create();
  g.equip(1);
  advance(g, 0.35);
  const target = g.bots[0];
  Object.assign(target, { x: 0, z: 9 });
  g.player.pitch = -0.139;
  g.shoot();
  assert.equal(g.score, 1);
  assert.equal(g.headshots, 0);
});

test('Crouching ducks below low cover and reduces moving spread', () => {
  const g = create();
  g.bots = [];
  advance(g, 0.4, { ...idle, right: 1 });
  const running = g.player.spread;
  advance(g, 0.5, { ...idle, right: 1, crouch: true });
  assert.ok(g.player.y < 1);
  assert.ok(g.player.spread < running);
  advance(g, 0.5);
  assert.ok(g.player.y > 1.5);
});

test('Pellets are stopped by the raised pier and cannot pass through a stair', () => {
  const g = create();
  g.balls.push({ x: 19.9, y: 1.55, z: 3, vx: 19, vy: 0, vz: 0, life: 1 });
  g.updateBalls(0.01);
  assert.equal(g.balls.length, 0);
  assert.ok(trace([23, 1, 14], [0, 0, -1]) < 5);
});

test('Every marked exit loops back to the plaza in the same round', () => {
  for (const gate of exits) {
    const g = create();
    g.bots = [];
    const { x, y, z, dx, dz } = gate;
    const p = g.player;
    Object.assign(p, {
      x: x + dx * 1.35,
      z: z + dz * 1.35,
      feet: y,
      ground: y,
      y: y + 1.56,
      yaw: Math.atan2(dx, dz),
      ammo: 9,
      hp: 64,
    });
    assert.ok(clear(p.x, p.z));
    assert.equal(floorAt(p.x, p.z), y);
    g.score = 11;
    for (let i = 0; i < 32 && !g.exits; i++) g.step(1 / 90, { ...idle, forward: 1 });
    assert.equal(g.exits, 1);
    assert.deepEqual([p.x, p.z], spawns[0]);
    assert.deepEqual([g.score, p.hp, p.ammo, g.deaths], [11, 64, 9, 0]);
    assert.ok(g.time < ROUND);
    assert.ok(p.invulnerable > 0);
  }
});

test('Passing alongside an exit, backing away, or walking behind it does not teleport you', () => {
  for (const { x, y, z, dx, dz } of exits) {
    const p = { x: x + 0.7 * dx, z: z + 0.7 * dz, feet: y, vx: dz, vz: -dx };
    assert.equal(enteringExit(p), false);
    assert.equal(enteringExit({ ...p, vx: dx, vz: dz }), false);
    assert.equal(enteringExit({ ...p, x: x - 0.7 * dx, z: z - 0.7 * dz, vx: -dx, vz: -dz }), false);
  }
});

test('The resort never triggers automatic rewinds', () => {
  const cues = [];
  const g = new Match((type, clip) => {
    if (type === 'sound' && clip === 'rewind') cues.push(clip);
  });
  g.bots = [];
  advance(g, ROUND);
  assert.equal(g.finished, true);
  assert.equal(cues.length, 0);
});

test('A visible mascot recognizes the player, stops shooting and resumes after speaking', () => {
  const g = create();
  const bot = g.bots[0];
  g.bots = [bot];
  g.startChat();
  advance(g, 1.3);
  assert.equal(g.speaker, bot);
  assert.equal(bot.speaking, true);
  assert.ok(bot.hesitation > 0.95);
  bot.cool = 0;
  advance(g, 1);
  assert.equal(g.balls.length, 0);
  assert.ok(bot.cool > 0);
  advance(g, 2);
  assert.equal(bot.speaking, false);
  assert.ok(bot.hesitation < 0.01);
  assert.ok(bot.blast > 0 || g.balls.length > 0 || g.player.hp < 100);
});

test('An opponent behind the player cannot start a conversation', () => {
  const g = create();
  g.bots = [g.bots[0]];
  g.player.yaw = Math.PI;
  g.startChat();
  advance(g, 2.4);
  assert.equal(g.speaker, null);
});

function killPlayer(g) {
  const p = g.player;
  p.invulnerable = 0;
  p.hp = 1;
  g.balls.push({ x: p.x, y: p.feet + 1, z: p.z - 0.32, vx: 0, vy: 0, vz: 10, life: 1 });
  advance(g, 0.02);
}

test('Last Stand ends on the first death and a fresh run starts at wave one', () => {
  const g = new Match(() => {}, 1, 'stand');
  assert.equal(g.bots.length, 3);
  assert.equal(g.time, 0);
  killPlayer(g);
  assert.equal(g.finished, true);
  assert.equal(g.won, false);
  const end = g.elapsed;
  advance(g, 3);
  assert.equal(g.elapsed, end);
  assert.equal(g.player.hp, 0);
  g.reset();
  assert.equal(g.finished, false);
  assert.equal(g.player.hp, 100);
  assert.equal(g.wave, 1);
});

test('Eliminated opponents stay out until the next wave. Wave five can be won.', () => {
  const g = new Match(() => {}, 1, 'stand');
  for (const [index, count] of WAVES.entries()) {
    assert.equal(g.wave, index + 1);
    assert.equal(g.bots.length, count);
    assert.ok(g.bots.every((b) => !b.dead && clear(b.x, b.z)));
    const p = g.player;
    p.invulnerable = 20;
    // Fire through the actual head hitbox, one target at a time.
    for (const bot of g.bots) {
      // Keep other targets away from this shot even after they have moved.
      for (const other of g.bots) if (other !== bot && !other.dead) other.x = 8;
      Object.assign(bot, { x: 0, z: 10, feet: 0 });
      Object.assign(p, { ammo: 2, cool: 0, spread: 0, kick: 0 });
      g.shoot();
      assert.ok(bot.dead);
      if (!bot.id) {
        advance(g, 2);
        assert.ok(bot.dead);
      }
    }
    p.hp = 50;
    g.step(1 / 90, idle);
    assert.equal(g.balls.length, 0);
    if (index + 1 < WAVES.length) {
      assert.equal(p.hp, 85);
      assert.equal(p.ammo, MAG);
      advance(g, 3.05);
    }
  }
  assert.equal(g.won, true);
  assert.equal(g.finished, true);
  assert.equal(g.score, 26);
});

test('All payroll cases can be carried to an exit on foot within the time limit', () => {
  for (const loop of [1, 2]) {
    const g = new Match(() => {}, loop, 'theft');
    const p = g.player;
    g.bots = [];
    assert.equal(g.parcel.id, loop === 1 ? 'A' : 'B');
    let node;
    for (let i = 0; i < 90 * ROUND && !g.finished; i++) {
      const route = objectivePath(g);
      assert.ok(route);
      if (!node || node.target !== route.target || Math.hypot(p.x - node.cell.x, p.z - node.cell.z) < 0.2)
        node = route.next ?? route;
      const goal = node.next ? node.cell : node.target;
      const x = goal.x - p.x,
        z = goal.z - p.z;
      const rate = Math.max(0.6, Math.hypot(x, z));
      g.step(1 / 90, { ...idle, right: x / rate, forward: -z / rate });
    }
    assert.equal(g.delivered, 3);
    assert.equal(g.won, true);
    assert.ok(g.time > 0);
    assert.equal(g.exits, 3);
    assert.equal(g.parcel, null);
    assert.equal(g.carrying, false);
  }
});

test('A stolen case goes back on death. A timed out run cannot score.', () => {
  const g = new Match(() => {}, 1, 'theft');
  const parcel = g.parcel;
  g.bots = [];
  Object.assign(g.player, { x: parcel.x, z: parcel.z });
  advance(g, 0.03);
  assert.ok(g.carrying);
  assert.equal(objectivePath(g).target, exits[0]);
  killPlayer(g);
  assert.equal(g.carrying, false);
  assert.equal(g.parcel, parcel);
  g.time = 0.1;
  advance(g, 0.5);
  assert.equal(g.finished, true);
  assert.equal(g.won, false);
  assert.equal(g.delivered, 0);
  assert.equal(nextCase(2, 1).y, 2.52);
});

test('Records are separate and only a quicker win breaks a tie', () => {
  const prefs = { records: { stand: { score: 2 }, theft: { score: 0 }, classic: { score: 9 } } };
  const g = new Match(() => {}, 1, 'theft');
  Object.assign(g, { delivered: 3, score: 10, won: true, elapsed: 73.3 });
  assert.equal(updateRecord(prefs, g), true);
  assert.deepEqual(prefs.records.theft, { score: 3, time: 74 });
  g.elapsed = 86;
  assert.equal(updateRecord(prefs, g), false);
  g.elapsed = 50.4;
  assert.equal(updateRecord(prefs, g), true);
  assert.equal(prefs.records.theft.time, 51);
  assert.equal(prefs.records.classic.score, 9);
  assert.equal(prefs.records.stand.score, 2);
});

test('Final waves never stack enemies or spawn them on the player', () => {
  const g = new Match(() => {}, 1, 'stand');
  g.wave = WAVES.length;
  for (const [x, z] of spawns) {
    Object.assign(g.player, { x, z });
    g.startWave();
    assert.equal(new Set(g.bots.map((b) => b.x + ',' + b.z)).size, WAVES.at(-1));
    for (const bot of g.bots) assert.ok(Math.hypot(x - bot.x, z - bot.z) >= 5);
  }
});

function faceKiosk(g, shop) {
  const p = g.player;
  g.bots = [];
  Object.assign(p, {
    x: 0,
    z: shop.z,
    yaw: (shop.sign * Math.PI) / 2,
    pitch: 0,
    kick: 0,
    cool: 0,
    spread: 0,
  });
}

test('A direct shot buys a benefit once. New rounds restock both kiosks.', () => {
  const g = create(),
    p = g.player;
  const [air, ammo] = shops;
  faceKiosk(g, air);
  g.shoot();
  assert.equal(g.purchases, 0);
  p.hp = 42;
  faceKiosk(g, air);
  g.shoot();
  assert.equal(p.hp, 77);
  assert.equal(g.purchases, air.price);
  faceKiosk(g, air);
  g.shoot();
  assert.equal(g.purchases, air.price);
  assert.equal(p.hp, 77);
  p.clips[1] = 0;
  faceKiosk(g, ammo);
  g.shoot();
  assert.equal(g.purchases, air.price + ammo.price);
  assert.deepEqual(
    p.clips,
    WEAPONS.map((w) => w.capacity),
  );
  assert.equal(p.ammo, MAG);
  g.reset();
  assert.equal(g.purchases, 0);
  assert.equal(g.receipt.size, 0);
});

test('Cover, misses and a bot between the player and a kiosk prevent purchases', () => {
  const g = create(),
    p = g.player,
    b = g.bots[0],
    air = shops[0];
  p.hp = 1;
  faceKiosk(g, air);
  Object.assign(b, { x: -2, z: air.z });
  g.bots = [b];
  g.shoot();
  assert.equal(g.score, 1);
  assert.equal(g.purchases, 0);
  faceKiosk(g, air);
  p.pitch = 0.36;
  g.shoot();
  assert.equal(g.purchases, 0);
  faceKiosk(g, air);
  p.z = 12;
  g.shoot();
  assert.equal(g.purchases, 0);
});

test('A camera takes a direct hit, goes offline, then returns after eight seconds', () => {
  const g = create(),
    p = g.player;
  g.bots = [];
  const lens = cameras[0];
  p.yaw = Math.atan2(-lens.x, p.z - lens.z);
  p.pitch = Math.atan2(lens.y - p.y, Math.hypot(lens.x, p.z - lens.z));
  g.shoot();
  assert.deepEqual(g.offlineUntil, [8, 0]);
  assert.equal(g.score, 0);
  advance(g, 8.1);
  assert.ok(g.offlineUntil[0] < g.elapsed);
  g.reset();
  assert.deepEqual(g.offlineUntil, [0, 0]);
});

test('Explore leaves the resort active beyond a full round without enemies or a score', () => {
  const g = new Match(() => {}, 4, 'tour');
  advance(g, ROUND + 1);
  assert.equal(g.finished, false);
  assert.equal(g.bots.length, 0);
  assert.equal(g.score, 0);
  assert.equal(g.deaths, 0);
  assert.ok(g.elapsed > ROUND);
  advance(g, 0.5, { ...idle, forward: 1 });
  assert.ok(g.player.z < 15);
});
