import {
  cameras,
  shops,
  enteringExit,
  spawns,
  move,
  trace,
  floorAt,
  rayBox,
  routeTo,
  nearest,
} from './map.js';

import { MODES, WAVES, nextCase } from './modes.js';
export const ROUND = MODES.classic.duration,
  MAG = 24,
  BOTS = 8;
export const EYE = 1.56,
  RELOAD = 1.43;
export const WEAPONS = [
  { name: 'Star-24', capacity: MAG, rate: 0.116, damage: 50, kick: 0.015, sound: 'pop' },
  { name: 'Severance', capacity: 7, rate: 0.37, damage: 75, kick: 0.059, sound: 'heavy' },
];
const crew = ['rabbit', 'fox', 'bear', 'rabbit', 'bear', 'fox', 'bear', 'rabbit'];
export const species = (id) => crew[id % crew.length];
export const loopLabel = (loop) => 'Loop ' + String(loop).padStart(3, '0');

const MUZZLE = 1.1;
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const point = (o, d, t) => o.map((v, i) => v + d[i] * t);

function gravity(unit, dt) {
  unit.ground = floorAt(unit.x, unit.z);
  unit.vy -= dt * 21;
  unit.feet = Math.max(unit.ground, unit.feet + unit.vy * dt);
  if (unit.feet === unit.ground) unit.vy = 0;
}
export class Match {
  constructor(emit, loop = 1, mode = 'classic') {
    this.loop = loop;
    this.mode = mode;
    this.emit = emit;
    this.reset();
  }

  reset() {
    this.time = MODES[this.mode].duration;
    this.elapsed = 0;
    this.receipt = new Set();
    this.purchases = 0;
    this.offlineUntil = [0, 0];
    this.won = this.finished = false;
    this.score = this.headshots = this.deaths = this.navTimer = 0;
    this.exits = this.delivered = this.intermission = 0;
    this.wave = 1;
    this.carrying = false;
    this.parcel = this.mode === 'theft' ? nextCase(0, this.loop) : null;
    this.speaker = null;
    this.chatTime = this.chats = 0;
    this.nextChat = 9;
    this.balls = [];
    this.bots = [];
    this.player = {};
    this.spawn(this.player, 0);
    if (this.mode === 'tour') this.emit('message', 'Free roam • Try shooting a camera', 2.4);
    else if (this.mode === 'stand') this.startWave();
    else {
      this.addBots(BOTS);
      this.emit('message', this.parcel ? 'Grab payroll • ' + this.parcel.id : 'Thin the payroll!', 2.1);
    }
  }

  addBots(count) {
    this.bots.length = 0;
    for (let id = 0; id < count; id++) {
      const b = { id };
      this.spawn(b, this.wave === 1 ? id + 1 : undefined);
      this.bots.push(b);
    }
  }

  startWave() {
    this.addBots(WAVES[this.wave - 1]);
    this.navTimer = 0;
    this.speaker = null;
    this.emit(
      'message',
      'Wave ' +
        this.wave +
        ' • ' +
        ['Interns', 'Middle management', 'Human resources', 'Legal', 'Board of directors'][this.wave - 1],
      2,
    );
  }

  updateWave(dt) {
    if (this.player.dead) {
      this.finished = true;
      return;
    }
    if (this.intermission) {
      this.intermission = Math.max(0, this.intermission - dt);
      if (!this.intermission) {
        this.wave++;
        this.startWave();
      }
    } else if (this.bots.every((b) => b.dead)) {
      this.balls.length = 0;
      if (this.wave === WAVES.length) {
        this.finished = this.won = true;
        return;
      }
      this.intermission = 3;
      const p = this.player;
      p.hp = Math.min(100, p.hp + 35);
      p.reload = 0;
      p.clips = WEAPONS.map((w) => w.capacity);
      p.ammo = p.clips[p.weapon];
      this.emit('sound', 'cash');
      this.emit('message', 'Wave clear • Health & ammo', 2.4);
    }
  }

  spawn(unit, index) {
    if (index === undefined) {
      // Prefer points far from the player, with some room around other bots.
      let best = -Infinity;
      spawns.forEach(([x, z], i) => {
        const pos = { x, z };
        const gap = Math.min(
          ...this.bots.filter((b) => !b.dead && b !== unit).map((b) => distance(pos, b)),
        );
        const range = distance(pos, this.player);
        // Full waves need eight distinct positions and room for the player to react.
        if (this.mode === 'stand' && (gap < 1.6 || range < 5)) return;
        const score =
          this.mode === 'stand'
            ? Math.min(7, gap) - Math.abs(14 - range) + Math.random() * 5
            : Math.min(9, gap) + Math.random() * 5 + (unit === this.player ? 0 : Math.min(14, range));
        if (score > best) {
          best = score;
          index = i;
        }
      });
    }
    const [x, z] = spawns[index];
    const ground = floorAt(x, z);
    Object.assign(unit, {
      x,
      z,
      feet: ground,
      ground,
      walk: 0,
      vy: 0,
      hp: 100,
      dead: 0,
      cool: 0,
      flash: 0,
    });
    if (unit === this.player) {
      const yaw = index === 0 ? 0 : Math.atan2(x, z);
      Object.assign(unit, {
        yaw,
        pitch: 0,
        y: ground + EYE,
        crouch: 0,
        sprint: 0,
        heat: 0,
        kick: 0,
        vx: 0,
        vz: 0,
        brace: 0,
        swayX: 0,
        swayY: 0,
        land: 0,
        spread: 0,
        weapon: 0,
        ammo: MAG,
        clips: WEAPONS.map((w) => w.capacity),
        swapping: 0,
        reload: 0,
        invulnerable: 1.75,
        recoil: 0,
        zoom: 0,
        steps: 0,
        bob: 0,
        damage: 0,
        hit: 0,
      });
    } else {
      unit.cool = 1 + Math.random() * 1.5;
      unit.phase = Math.random() * 6;
      unit.yaw = Math.atan2(this.player.x - x, this.player.z - z);
      unit.stride = unit.blast = unit.burst = 0;
      unit.visible = false;
      unit.speaking = false;
      unit.hesitation = 0;
      unit.sideways = unit.forward = unit.vx = unit.vz = 0;
    }
  }

  look(dx, dy) {
    const p = this.player;
    if (p.dead) return;
    const factor = 1 - 0.5 * p.zoom;
    p.swayX = clamp(p.swayX + dx * factor, -0.068, 0.068);
    p.swayY = clamp(p.swayY + dy * factor, -0.04, 0.04);
    p.yaw -= dx * factor;
    p.pitch = clamp(p.pitch - dy * factor, -1.37, 1.37);
  }

  equip(index) {
    const p = this.player;
    if (p.dead || p.weapon === index || p.swapping || !WEAPONS[index]) return;
    p.clips[p.weapon] = p.ammo;
    p.weapon = index;
    p.ammo = p.clips[index];
    p.swapping = 0.32;
    p.reload = 0;
    p.heat = 0;
    this.emit('sound', 'snap');
  }

  reload() {
    const p = this.player;
    if (!p.dead && !p.swapping && p.ammo < WEAPONS[p.weapon].capacity && !p.reload) {
      p.reload = RELOAD;
      this.emit('sound', 'load');
    }
  }

  buy(shop) {
    if (this.receipt.has(shop.id)) return;
    const p = this.player;
    if (shop.id === 'air') {
      if (p.hp === 100) {
        this.emit('message', 'Already breathing • No charge', 1.25);
        return;
      }
      p.hp = Math.min(100, p.hp + 35);
    } else {
      p.clips = WEAPONS.map((w) => w.capacity);
      p.ammo = p.clips[p.weapon];
    }
    this.receipt.add(shop.id);
    this.purchases += shop.price;
    this.emit('sound', 'cash');
    this.emit('message', (shop.id === 'air' ? 'Oxygen' : 'Both guns loaded') + ' • −$' + shop.price, 1.7);
  }

  shoot() {
    const p = this.player;
    if (p.dead || p.swapping || p.reload || p.cool > 0 || !p.ammo) return;
    const weapon = WEAPONS[p.weapon];
    p.ammo--;
    p.cool = weapon.rate;
    p.flash = 0.052;
    p.recoil = Math.min(0.13, p.recoil + 0.068);
    this.emit('sound', weapon.sound);
    // The reticle follows kick. Bloom only adds randomness outside the first accurate shot.
    const o = [p.x, p.y, p.z];
    const theta = Math.random() * Math.PI * 2;
    const spread = p.spread * Math.sqrt(Math.random());
    const pitch = p.pitch + p.kick + Math.sin(theta) * spread;
    const yaw = p.yaw + Math.cos(theta) * spread;
    const c = Math.cos(pitch);
    const d = [-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c];
    p.heat = Math.min(1, p.heat + 0.225);
    p.kick = Math.min(0.09, p.kick + (weapon.kick + 0.014 * p.heat) * (1 - 0.4 * p.crouch - 0.18 * p.zoom));
    let limit = trace(o, d),
      target,
      head;
    for (const bot of this.bots) {
      if (bot.dead) continue;
      const { x, z, feet: y } = bot;
      const h = rayBox(o, d, [x - 0.53, y + 1.23, z - 0.46, x + 0.53, y + 2.14, z + 0.46]);
      const b = rayBox(o, d, [x - 0.46, y + 0.01, z - 0.36, x + 0.46, y + 1.23, z + 0.36]);
      if (Math.min(h, b) < limit) {
        target = bot;
        head = h <= b;
        limit = Math.min(h, b);
      }
    }
    const impact = point(o, d, Math.min(83, limit - 0.025));
    this.emit('shot', impact, p.weapon);
    if (limit < 83) {
      this.emit('spark', impact, target ? 'hit' : 'wall');
      if (!target) this.emit('sound', 'impact', impact);
    }
    if (!target && limit < 83) {
      const index = cameras.findIndex((cam) => rayBox(o, d, cam.box) === limit);
      if (index !== -1 && this.offlineUntil[index] <= this.elapsed) {
        this.offlineUntil[index] = this.elapsed + 8;
        this.emit('spark', impact, 'ko');
        this.emit('sound', 'snap');
        this.emit('message', '8 seconds of privacy', 1.25);
      }
    }
    if (!target && limit < 10) {
      // A purchase requires an actual hit on the front, with no intervening cover.
      const [x, y, z] = point(o, d, limit);
      const shop = shops.find(
        (s) => Math.abs(x - s.x - s.sign * 0.5) < 0.001 && Math.abs(z - s.z) <= 1.3 && y > 0 && y <= 2.85,
      );
      if (shop) this.buy(shop);
    }
    if (target) {
      target.hp -= head || (p.weapon === 1 && limit <= 8) ? 100 : weapon.damage;
      target.flash = 0.12;
      p.hit = 0.16;
      if (target.hp <= 0) {
        target.dead = 1.65;
        target.speaking = false;
        this.score++;
        if (head) this.headshots++;
        this.emit('spark', [target.x, target.feet + 1.45, target.z], 'ko');
        this.emit('sound', 'ko');
        this.emit(
          'message',
          head
            ? 'Headshot  +1'
            : ['Downsized  +1', 'Position eliminated  +1', 'Contract ended  +1'][this.score % 3],
          0.82,
        );
      }
    }
    if (!p.ammo) this.reload();
  }

  updatePlayer(dt, input) {
    const p = this.player;
    if (p.dead) {
      p.dead = Math.max(0, p.dead - dt);
      if (!p.dead) this.spawn(p);
      return;
    }
    for (const name of ['swapping', 'invulnerable', 'cool', 'flash', 'hit', 'damage'])
      p[name] = Math.max(0, p[name] - dt);
    p.recoil *= Math.exp(-dt * 17);
    p.heat = Math.max(0, p.heat - dt * 0.96);
    p.kick *= Math.exp(-dt * (p.cool > 0 ? 5 : 12));
    p.swayX *= Math.exp(-dt * 12);
    p.swayY *= Math.exp(-dt * 12);
    p.land *= Math.exp(-dt * 13);
    if (!p.ammo && !p.reload && !p.swapping) this.reload();
    if (p.reload) {
      const was = p.reload;
      p.reload = Math.max(0, p.reload - dt);
      if (was > 0.51 && p.reload <= 0.51) this.emit('sound', 'insert');
      if (!p.reload) {
        p.ammo = WEAPONS[p.weapon].capacity;
        this.emit('sound', 'snap');
      }
    }
    this.look(input.turn * dt * 2.35, input.tilt * dt * 1.6);
    p.zoom += ((input.aim && !p.reload && !p.swapping ? 1 : 0) - p.zoom) * dt * 13;
    const magnitude = Math.hypot(input.right, input.forward);
    p.crouch += ((input.crouch ? 1 : 0) - p.crouch) * dt * 14;
    const sprint = input.sprint && !input.crouch && !input.fire && !input.aim && magnitude > 0.1;
    p.sprint += ((sprint ? 1 : 0) - p.sprint) * dt * 11;
    const speed = (1 - 0.48 * p.zoom) * (1 - 0.54 * p.crouch) * (5.7 + p.sprint * 2.7);
    const rate = speed / Math.max(1, magnitude);
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw);
    const x = p.x,
      z = p.z;
    const vx = (c * input.right - s * input.forward) * rate;
    const vz = (-s * input.right - c * input.forward) * rate;
    // Ground friction makes releasing a key quick. Reversing direction brakes harder.
    const brake = vx * p.vx + vz * p.vz < 0;
    const response = 1 - Math.exp(-dt * (p.vy ? 5 : brake ? 34 : magnitude ? 18 : 22));
    p.vx += (vx - p.vx) * response;
    p.vz += (vz - p.vz) * response;
    move(p, p.vx * dt, p.vz * dt);
    if (p.x === x) p.vx = 0;
    if (p.z === z) p.vz = 0;
    const travel = Math.hypot(p.x - x, p.z - z);
    const grounded = p.feet <= p.ground + 0.001;
    if (input.jump && grounded && !input.crouch) p.vy = 6.9;
    const oldVy = p.vy;
    gravity(p, dt);
    if (p.feet === p.ground && oldVy < -4) {
      this.emit('sound', 'land');
      p.land = 0.09;
    }
    const eye = p.feet + EYE - p.crouch * 0.62;
    p.y += (eye - p.y) * (p.vy ? 1 : Math.min(1, dt * 22));
    if (grounded) {
      p.walk += travel * 2.17;
      p.steps += travel;
      if (p.steps > 1.65) {
        p.steps = 0;
        if (p.crouch < 0.5) this.emit('sound', Math.abs(p.x) > 26 ? 'wood' : 'step');
      }
    }
    const wall = trace([p.x, p.y - 0.15, p.z], [-s, 0, -c]);
    p.brace += (clamp((1.36 - wall) * 1.12, 0, 1) - p.brace) * dt * 13;
    p.bob += ((grounded ? Math.min(travel / dt / 5.7, 1.4) : 0) - p.bob) * dt * 10;
    p.spread =
      (0.025 * p.heat ** 2 + 0.023 * p.bob + (grounded ? 0 : 0.06)) *
      (1 - 0.5 * p.crouch) *
      (1 - 0.58 * p.zoom);
    if (input.fire) this.shoot();
  }

  // Brief moments of recognition never change the sky, lighting or clock.
  startChat() {
    if (this.speaker) this.speaker.speaking = false;
    this.speaker = null;
    this.chats++;
    this.chatTime = 3.5;
    this.nextChat = this.elapsed + 27;
  }

  collect() {
    this.carrying = true;
    this.emit('sound', 'cash');
    this.emit('message', 'Case stolen • Find an EXIT', 2);
  }

  deliver() {
    this.carrying = false;
    this.delivered++;
    this.parcel = nextCase(this.delivered, this.loop);
    this.emit('sound', 'cash');
    if (!this.parcel) {
      this.finished = this.won = true;
      return;
    }
    this.player.hp = Math.min(100, this.player.hp + 25);
    this.emit('message', 'Cash secured • Next stop ' + this.parcel.id, 2.1);
  }

  returnToWork() {
    const p = this.player;
    const [x, z] = spawns[0];
    // It is the same shift. Only position and momentum reset.
    Object.assign(p, {
      x,
      z,
      y: EYE,
      feet: 0,
      ground: 0,
      yaw: 0,
      pitch: 0,
      vx: 0,
      vz: 0,
      vy: 0,
      land: 0,
      brace: 0,
      damage: 0,
      invulnerable: Math.max(p.invulnerable, 1.35),
    });
    this.exits++;
    this.navTimer = 0;
    if (this.carrying) {
      this.deliver();
      return;
    }
    this.emit('sound', 'rewind');
    this.emit(
      'message',
      this.parcel
        ? 'No cash • Get case ' + this.parcel.id
        : ['Exit relocated to entrance', 'Resignation denied', 'Freedom requires a subscription'][
            Math.min(2, this.exits - 1)
          ],
      2,
    );
  }

  updateBot(b, dt) {
    const p = this.player;
    if (b.dead) {
      // In Last Stand keep the final (hidden) pose until the next wave.
      b.dead = Math.max(this.mode === 'stand' ? 0.01 : 0, b.dead - dt);
      if (!b.dead) this.spawn(b);
      return;
    }
    b.blast = Math.max(0, b.blast - dt);
    b.cool -= dt;
    b.flash = Math.max(0, b.flash - dt);
    b.phase += dt;
    const dist = Math.max(0.001, distance(p, b));
    const dx = (p.x - b.x) / dist,
      dz = (p.z - b.z) / dist;
    const kind = species(b.id);
    const muzzle = b.feet + MUZZLE;
    const visible = !p.dead && trace([b.x, muzzle, b.z], [dx, (p.y - 0.17 - muzzle) / dist, dz]) >= dist;
    const oldX = b.x,
      oldZ = b.z;
    if (visible && !b.visible) b.cool = Math.max(0.48, b.cool);
    b.visible = visible;
    // Pick one mascot in the player's sight line.
    if (
      !this.speaker &&
      visible &&
      this.chatTime <= 3.35 &&
      this.chatTime > 1.8 &&
      dist >= 3.5 &&
      dist < 16 &&
      dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw) > 0.94
    ) {
      this.speaker = b;
      b.speaking = true;
    }
    if (!visible || this.chatTime < 0.6) b.speaking = false;
    b.hesitation += ((b.speaking ? 1 : 0) - b.hesitation) * (1 - Math.exp(-dt * 9));
    if (b.speaking) {
      b.burst = 0;
      b.cool = Math.max(0.6, b.cool);
    }
    let vx = dx,
      vz = dz;
    if (!visible || dist > 17) {
      const cell = nearest(b),
        node = cell.next || cell;
      vx = node.x - b.x;
      vz = node.z - b.z;
      const len = Math.max(0.1, Math.hypot(vx, vz));
      vx /= len;
      vz /= len;
    } else {
      const dodge = Math.sin(b.phase * 2.15 + 0.72 * Math.cos(b.phase * 3.1));
      const strafe =
        kind === 'fox'
          ? Math.tanh(3.1 * dodge)
          : kind === 'bear'
            ? 0.46 * Math.sin(b.phase * 1.41)
            : dodge * 0.72;
      const approach = clamp((dist - 8 - (b.id % 3) * 1.8) * 0.46, -1, 1);
      vx = dx * approach - dz * strafe;
      vz = dz * approach + dx * strafe;
    }
    for (const other of this.bots) {
      if (other === b || other.dead) continue;
      const gap = distance(b, other);
      if (gap < 1.6) {
        vx += (b.x - other.x) * (1.6 - gap);
        vz += (b.z - other.z) * (1.6 - gap);
      }
    }
    const windup = visible && b.cool < 0.54 && b.cool > 0;
    const pace = b.speaking
      ? 0
      : visible
        ? kind === 'fox'
          ? 3.03
          : kind === 'bear'
            ? windup
              ? 0.56
              : 1.88
            : 2.43
        : 3.85;
    const ease = 1 - Math.exp(-dt * (kind === 'fox' ? 13 : 8));
    b.vx += (vx * pace - b.vx) * ease;
    b.vz += (vz * pace - b.vz) * ease;
    move(b, b.vx * dt, b.vz * dt);
    gravity(b, dt);
    const gap = distance(p, b);
    if (gap < 1.1) {
      move(b, dx * (gap - 1.1), dz * (gap - 1.1));
      const overlap = 1.1 - distance(p, b);
      if (overlap > 0) move(p, dx * overlap, dz * overlap);
    }
    const travel = Math.hypot(b.x - oldX, b.z - oldZ);
    const previous = b.walk;
    b.walk += travel * (kind === 'bear' ? 3.21 : kind === 'fox' ? 4.18 : 3.72);
    const localX = (b.x - oldX) / dt,
      localZ = (b.z - oldZ) / dt;
    const scale = Math.max(2.4, travel / dt);
    b.sideways += ((localX * Math.cos(b.yaw) - localZ * Math.sin(b.yaw)) / scale - b.sideways) * ease;
    b.forward += ((localX * Math.sin(b.yaw) + localZ * Math.cos(b.yaw)) / scale - b.forward) * ease;
    b.stride += (Math.min(1, travel / dt / 2.5) - b.stride) * dt * 11;
    if (dist < 14 && Math.floor(b.walk / Math.PI) !== Math.floor(previous / Math.PI))
      this.emit('sound', 'boots', [b.x, b.feet, b.z]);
    const heading = visible ? Math.atan2(dx, dz) : Math.atan2(vx, vz);
    const turn = heading - b.yaw;
    b.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * dt * 11;
    if (!visible) {
      b.burst = 0;
      return;
    }
    if (dist < 27 && dist > 1 && b.cool <= 0 && Math.cos(turn) > 0.96) {
      const pressure = this.mode === 'stand' ? (this.wave - 1) * 0.08 : this.carrying ? 0.12 : 0;
      const speed = (18 + Math.random() * 4) * (1 + pressure);
      const offset = (Math.random() - 0.5) * 0.136;
      const slope = (p.y - 0.22 - muzzle) / dist;
      const v = [dx + dz * offset, slope, dz - dx * offset];
      const origin = point([b.x, muzzle, b.z], v, Math.min(1.19, dist * 0.52));
      this.balls.push({
        x: origin[0],
        y: origin[1],
        z: origin[2],
        vx: v[0] * speed,
        vy: v[1] * speed,
        vz: v[2] * speed,
        life: 2,
      });
      b.blast = 0.099;
      if (!b.burst) b.burst = 2;
      b.cool = --b.burst ? 0.16 : (1.75 + Math.random() * 1.7) * (1 - pressure);
      this.emit('sound', 'enemy', origin);
    }
  }

  updateBalls(dt) {
    const p = this.player;
    this.balls = this.balls.filter((b) => {
      const o = [b.x, b.y, b.z],
        v = [b.vx, b.vy, b.vz];
      if ((b.life -= dt) <= 0) return false;
      const contact = trace(o, v);
      if (contact < dt) {
        const at = point(o, v, Math.max(0, contact - 0.001));
        this.emit('spark', at, 'wall');
        this.emit('sound', 'impact', at);
        return false;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      if (p.dead || distance(p, b) > 0.5 || b.y < p.feet || b.y > p.y + 0.39) return true;
      if (p.invulnerable) return false;
      p.hp = Math.max(0, p.hp - 12);
      p.damage = 0.4;
      p.incoming = Math.atan2(-b.vx, b.vz);
      this.emit('sound', 'hurt');
      if (!p.hp) {
        this.deaths++;
        p.dead = 2;
        this.emit(
          'message',
          this.carrying
            ? 'Case repossessed'
            : this.mode === 'stand'
              ? 'Contract terminated'
              : 'Restoring copy ' + (this.deaths + 1),
          2,
        );
        this.carrying = false;
      }
      return false;
    });
  }

  step(dt, input) {
    if (dt <= 0 || this.finished) return;
    if (this.mode === 'tour') {
      this.elapsed += dt;
      this.time = this.elapsed;
      this.updatePlayer(dt, input);
      if (enteringExit(this.player)) this.returnToWork();
      return;
    }
    const survival = this.mode === 'stand';
    if (!survival) dt = Math.min(dt, this.time);
    this.elapsed += dt;
    this.time = survival ? this.elapsed : Math.max(0, this.time - dt);
    if (!survival && this.time < 1e-8) this.elapsed = MODES[this.mode].duration;
    this.chatTime = Math.max(0, this.chatTime - dt);
    if (this.elapsed >= this.nextChat) this.startChat();
    this.updatePlayer(dt, input);
    const p = this.player;
    if (!p.dead) {
      if (
        this.parcel &&
        !this.carrying &&
        distance(p, this.parcel) < 1.72 &&
        Math.abs(p.feet - this.parcel.y) < 1.4
      )
        this.collect();
      if (enteringExit(p)) this.returnToWork();
    }
    if (this.finished) return;
    this.navTimer -= dt;
    if (this.navTimer <= 0) {
      routeTo(this.player);
      this.navTimer = 0.3;
    }
    for (const b of this.bots) this.updateBot(b, dt);
    this.updateBalls(dt);
    if (survival) this.updateWave(dt);
    else if (this.time < 1e-8) {
      this.time = 0;
      this.finished = true;
    }
  }
}
