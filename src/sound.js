import { trace } from './map.js';
// Original in-game sound design. Render short transients once, mix in real time.
// All timings are in seconds. A small pitch offset keeps bursts from phasing.
let ctx, master, world, air;
const bank = new Map();
const TAU = Math.PI * 2;
const rand = () => Math.random() * 2 - 1;
function sample(id, duration, render) {
  const clip = ctx.createBuffer(1, Math.ceil(duration * ctx.sampleRate), ctx.sampleRate);
  const data = clip.getChannelData(0);
  function layer(offset, length, draw) {
    const start = Math.floor(offset * ctx.sampleRate);
    const count = Math.floor(length * ctx.sampleRate);
    for (let i = 0; i < count && start + i < data.length; i++) {
      data[start + i] += draw(i / ctx.sampleRate, i / count) * Math.min(1, (count - i) / 80);
    }
  }
  // A filtered noise impulse models pressure, friction, or the snap of a mechanism.
  function noise(start, len, level, low, high, decay = 6, attack = 0.0003) {
    let a = 0,
      b = 0;
    const r1 = 1 - Math.exp((-TAU * low) / ctx.sampleRate);
    const r2 = 1 - Math.exp((-TAU * high) / ctx.sampleRate);
    layer(start, len, (t, f) => {
      const n = rand();
      a += r1 * (n - a);
      b += r2 * (n - b);
      return (b - a) * level * Math.exp(-decay * f) * Math.min(1, t / attack);
    });
  }
  function ring(start, len, level, frequency, drop = 0) {
    layer(
      start,
      len,
      (t, f) =>
        Math.sin(TAU * (frequency * t + (drop * (1 - Math.exp(-t * 62))) / 62)) * level * Math.exp(-6 * f),
    );
  }
  function clack(start, level, tone) {
    noise(start, 0.046, level, 230, 6300, 8);
    noise(start + 0.004, 0.078, level * 0.74, 100, 1700, 8);
    for (const ratio of [1, 2.77, 4.78]) ring(start, 0.062, (level * 0.17) / ratio, tone * ratio, 45);
  }
  render({ noise, ring, clack, layer });
  for (let i = 0; i < data.length; i++) data[i] = Math.tanh(data[i]);
  bank.set(id, clip);
}
function prepare() {
  sample('cash', 0.52, ({ clack, ring, noise }) => {
    clack(0, 0.82, 703);
    noise(0.03, 0.17, 0.41, 410, 5900);
    clack(0.1, 0.83, 1086);
    ring(0.117, 0.4, 0.29, 1890);
    ring(0.12, 0.33, 0.15, 3751);
  });
  // Only walking into an empty exit triggers the rewind.
  sample('rewind', 1.25, ({ noise, layer }) => {
    noise(0, 0.84, 0.38, 120, 2100, 3, 0.18);
    let phase = 0;
    layer(0, 1.24, (t, f) => {
      const speed = (0.36 + 0.64 * Math.sin(Math.PI * f)) ** 2;
      phase += (TAU * (81 + 515 * speed)) / ctx.sampleRate;
      return (
        (0.167 * Math.sin(phase) + 0.059 * Math.sin(phase * 1.967)) *
        Math.sin(Math.PI * f) ** 2 *
        (0.64 + 0.36 * Math.cos(t * 97))
      );
    });
    noise(0.89, 0.22, 0.33, 1300, 6200);
  });
  // The action, muzzle crack, low pressure wave and reflections decay independently.
  for (let i = 0; i < 4; i++)
    sample('rifle' + i, 0.72, ({ noise, ring, clack }) => {
      clack(0, 0.63, 640);
      noise(0.002, 0.063, 2.2, 950, 14300, 6);
      noise(0.004, 0.164, 2.6, 130, 3200, 6);
      noise(0.005, 0.28, 4.1, 50, 490, 7);
      ring(0.004, 0.162, 0.72, 76 + rand() * 5, 171);
      ring(0.008, 0.102, 0.25, 149, 130);
      clack(0.04, 0.31, 918);
      clack(0.074, 0.36, 485);
      noise(0.048, 0.59, 0.63, 92, 1980, 6, 0.019);
      noise(0.107, 0.51, 0.51, 90, 760, 5, 0.046);
    });
  sample('heavy', 0.89, ({ noise, ring, clack }) => {
    clack(0, 0.82, 412);
    noise(0.002, 0.08, 2.4, 370, 11600);
    noise(0.004, 0.25, 3, 150, 2300);
    noise(0.011, 0.38, 5.6, 42, 455);
    ring(0.004, 0.3, 0.96, 56, 143);
    ring(0.012, 0.19, 0.41, 102, 76);
    clack(0.106, 0.58, 615);
    noise(0.068, 0.78, 1.01, 85, 1800, 6, 0.019);
  });
  sample('enemy', 0.64, ({ noise, ring, clack }) => {
    noise(0, 0.094, 1.58, 330, 6400);
    noise(0.004, 0.185, 2.44, 45, 1030);
    ring(0.001, 0.12, 0.43, 113, 188);
    clack(0.047, 0.39, 629);
    noise(0.05, 0.53, 0.74, 80, 1700, 5, 0.013);
  });
  sample('load', 0.48, ({ noise, clack }) => {
    clack(0, 0.95, 668);
    clack(0.065, 0.51, 349);
    noise(0.12, 0.27, 0.68, 370, 5800, 3, 0.038);
    clack(0.26, 0.65, 401);
  });
  sample('insert', 0.32, ({ noise, clack, ring }) => {
    noise(0, 0.12, 0.54, 280, 2300, 2, 0.043);
    clack(0.09, 1.33, 319);
    clack(0.126, 0.66, 750);
    ring(0.094, 0.13, 0.26, 118);
  });
  sample('snap', 0.21, ({ noise, clack }) => {
    clack(0, 0.75, 1103);
    noise(0.004, 0.06, 0.65, 630, 3600, 2);
    clack(0.055, 1.3, 453);
  });
  sample('impact', 0.26, ({ noise, ring }) => {
    noise(0, 0.077, 1.21, 1300, 14000);
    noise(0, 0.12, 1.3, 320, 2100);
    ring(0.012, 0.076, 0.133, 2300, 1440);
    noise(0.047, 0.195, 0.44, 3800, 9600, 4, 0.015);
  });
  sample('brass', 0.39, ({ clack, ring }) => {
    for (const [t, v] of [
      [0, 1],
      [0.116, 0.41],
      [0.192, 0.21],
    ]) {
      clack(t, 0.32 * v, 1785);
      for (const f of [3897, 5702, 7314]) ring(t, 0.146, 0.16 * v, f);
    }
  });
  for (const type of ['boots', 'step', 'wood', 'land'])
    sample(type, 0.285, ({ noise, ring }) => {
      noise(0, 0.165, 2, 64, 620);
      noise(0.014, 0.205, 0.48, 630, 6200, 5, 0.018);
      noise(0.079, 0.148, 0.26, 1100, 9700, 6, 0.012);
      ring(0.002, 0.136, 0.17, type === 'wood' ? 233 : 83, 57);
      if (type === 'wood') ring(0.001, 0.2, 0.13, 410);
      if (type === 'land') noise(0.003, 0.28, 3.8, 24, 380);
    });
  sample('hurt', 0.31, ({ noise, ring }) => {
    noise(0, 0.146, 2.2, 100, 1400);
    ring(0.002, 0.28, 0.59, 43, 122);
  });
  sample('ko', 0.45, ({ noise, clack, ring }) => {
    clack(0, 0.6, 785);
    noise(0.002, 0.19, 0.95, 250, 6500);
    ring(0.008, 0.24, 0.21, 1390);
    ring(0.086, 0.36, 0.19, 2200);
  });
  sample('end', 0.51, ({ clack, ring }) => {
    clack(0, 0.67, 825);
    ring(0.013, 0.5, 0.28, 752, 32);
  });
  sample('tap', 0.071, ({ clack }) => clack(0, 0.53, 810));
  // A looped wash of surf behind the mechanical sounds.
  sample('surf', 5, ({ layer }) => {
    let low = 0,
      mid = 0;
    layer(0, 5, (t, f) => {
      const n = rand();
      low += (n - low) * 0.022;
      mid += (n - mid) * 0.18;
      return (
        (low + 0.18 * mid) *
        (0.78 + 0.18 * Math.cos(f * TAU * 2) + 0.04 * Math.sin(f * TAU * 7)) *
        Math.min(1, t * 18, (5 - t) * 18)
      );
    });
  });
}

export function unlock() {
  if (!window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: 'interactive' });
    master = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.ratio.value = 5;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.15;
    master.connect(limiter).connect(ctx.destination);
    world = ctx.createGain();
    world.connect(master);
    prepare();
    const surf = ctx.createBufferSource();
    surf.buffer = bank.get('surf');
    surf.loop = true;
    air = ctx.createGain();
    air.gain.value = 0;
    surf.connect(air).connect(world);
    surf.start();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
}
export function mix(enabled, active, volume = 75) {
  if (!ctx) return;
  const t = ctx.currentTime;
  master.gain.setTargetAtTime(enabled ? volume / 100 : 0, t, 0.01);
  world.gain.setTargetAtTime(active ? 1 : 0, t, 0.025);
  air.gain.setTargetAtTime(active ? 0.091 : 0, t, 0.3);
}

const levels = {
  rewind: 0.36,
  cash: 0.68,
  pop: 0.72,
  heavy: 0.86,
  enemy: 0.62,
  load: 0.54,
  insert: 0.48,
  snap: 0.49,
  boots: 0.49,
  step: 0.255,
  wood: 0.28,
  land: 0.43,
  hurt: 0.7,
  ko: 0.72,
  impact: 0.44,
  tap: 0.36,
  end: 0.63,
};
function voice(id, level, pan, pitch, delay = 0, cutoff = 19000) {
  const clip = bank.get(id);
  if (!clip) return;
  const source = ctx.createBufferSource();
  source.buffer = clip;
  source.playbackRate.value = pitch;
  const gain = ctx.createGain();
  gain.gain.value = level;
  const panner = ctx.createStereoPanner();
  panner.pan.value = Math.min(1, Math.max(-1, pan));
  if (cutoff < 16000) {
    const filter = ctx.createBiquadFilter();
    filter.frequency.value = cutoff;
    source.connect(filter).connect(gain);
  } else source.connect(gain);
  gain.connect(panner).connect(id === 'tap' || id === 'end' ? master : world);
  source.start(ctx.currentTime + delay);
}

export function play(type, position, listener) {
  if (!ctx || !levels[type]) return;
  let level = levels[type],
    pan = 0,
    cutoff = 19000;
  if (position && listener) {
    const dx = position[0] - listener.x,
      dz = position[2] - listener.z;
    const range = Math.max(1, Math.hypot(dx, dz));
    if (range > 42) return;
    const sin = Math.sin(listener.yaw),
      cos = Math.cos(listener.yaw);
    pan = (dx * cos - dz * sin) / range;
    const occluded =
      trace([listener.x, listener.y, listener.z], [dx, position[1] - listener.y + 0.17, dz]) < 0.985;
    level /= 1 + 0.17 * range;
    cutoff = Math.max(1100, 15000 / (1 + 0.066 * range));
    if (dx * sin + dz * cos > 0) cutoff *= 0.46;
    if (occluded) {
      cutoff = 820;
      level *= 0.5;
    }
  }
  const pitch = 1 + rand() * 0.054;
  if (type === 'pop' || type === 'heavy') {
    const take = type === 'heavy' ? 'heavy' : 'rifle' + Math.floor(Math.random() * 4);
    voice(take, level, 0.056, pitch);
    // Measure both sides of the street to set the timing and level of the first reflections.
    if (listener)
      for (const side of [-1, 1]) {
        const width = Math.min(
          32,
          trace(
            [listener.x, listener.y, listener.z],
            [side * Math.cos(listener.yaw), 0, -side * Math.sin(listener.yaw)],
          ),
        );
        voice(take, 0.16 / (1 + 0.092 * width), side * 0.81, pitch * 0.985, 0.024 + width / 171, 2550);
      }
    voice('brass', 0.11, 0.79, pitch, 0.32 + Math.random() * 0.12);
  } else voice(type, level, pan, pitch, 0, cutoff);
}
