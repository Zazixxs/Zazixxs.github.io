// View coordinates: +x to the right, +y up, +z toward the camera.
// The cube has half-width 1. Its three axes are the columns of its rotation.
const MAX_BALLS = 24;
const CAMERA_Z = 9;
const PITCH = 0.34;
const UP = [0, Math.cos(PITCH), Math.sin(PITCH)];
const STEP = 1 / 144;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const cross = (a, b) => [
  a[1]*b[2] - a[2]*b[1],
  a[2]*b[0] - a[0]*b[2],
  a[0]*b[1] - a[1]*b[0]
];
function addScaled(a, b, scale) {
  a[0] += b[0]*scale;
  a[1] += b[1]*scale;
  a[2] += b[2]*scale;
  return a;
}
function limit(v, maximum) {
  const speed2 = dot(v, v);
  if (speed2 > maximum*maximum) {
    const k = maximum / Math.sqrt(speed2);
    v[0] *= k;
    v[1] *= k;
    v[2] *= k;
  }
  return v;
}
function rotate(v, axis, cos, sin) {
  const result = addScaled([0, 0, 0], v, cos);
  addScaled(result, axis, dot(axis, v)*(1 - cos));
  return addScaled(result, cross(axis, v), sin);
}

// Starting positions in camera space, radius and color.
const SEEDS = [
  [-0.69,  0.45,  0.06, 0.242, '#ff6024'],
  [ 0.64,  0.10,  0.32, 0.255, '#2978ff'],
  [-0.03, -0.61,  0.47, 0.232, '#ffcb24'],
  [-0.91, -0.27, -0.25, 0.200, '#20efde'],
  [ 0.08,  0.89, -0.43, 0.185, '#a776ff'],
  [ 0.10,  0.02, -0.42, 0.197, '#f4f6ff'],
  [-0.39, -0.07,  0.46, 0.194, '#ff307b'],
  [ 0.72, -0.58, -0.08, 0.193, '#ff4824'],
  [-0.59, -0.82, -0.04, 0.174, '#835bff'],
  [ 0.83,  0.56, -0.11, 0.146, '#25f6bb'],
  [ 0.23, -0.99,  0.24, 0.140, '#4289ff'],
  [-0.19,  0.43,  0.12, 0.135, '#ffe339']
];

class Simulation {
  constructor() {
    this.reset();
  }

  reset() {
    this.axes = [[1,0,0], [0,1,0], [0,0,1]].map(axis =>
      rotate(rotate(axis, [0,1,0], Math.cos(-0.57), Math.sin(-0.57)),
        [1,0,0], Math.cos(PITCH), Math.sin(PITCH)));
    this.center = [0, 0, 0];
    this.target = [0, 0, 0];
    this.velocity = [0, 0, 0];
    this.spin = [0, 0, 0];
    this.turn = [0, 0, 0];
    this.moving = false;
    this.gravity = 1;
    this.balls = SEEDS.map(([x,y,z,r,color], i) => ({
      p: [x,y,z], r, color,
      v: [0.75*Math.cos(i*2.7), (i%2 ? 1 : -1)*0.9 + (y < 0 ? 1.55 : 0), Math.sin(i*3.9)]
    }));
    for (const ball of this.balls) this.collideWalls(ball, true);
  }

  addBall() {
    const i = this.balls.length;
    if (i >= MAX_BALLS) return;
    const r = 0.13 + Math.random()*0.06;
    // Keep the candidate with the most clearance, even in a crowded cube.
    let p, best = -Infinity;
    for (let j = 0; j < 50; j++) {
      const point = [...this.center];
      for (const axis of this.axes) addScaled(point, axis, (Math.random()*2 - 1)*(1 - r));
      let clearance = Infinity;
      for (const ball of this.balls) {
        const d = sub(point, ball.p);
        clearance = Math.min(clearance, Math.sqrt(dot(d, d)) - r - ball.r);
      }
      if (clearance > best) { p = point; best = clearance }
      if (best > 0.12) break;
    }
    this.balls.push({p, r, color: SEEDS[i % SEEDS.length][4], v: [Math.random()*3 - 1.5, 1.9, -1.2]});
  }

  shake() {
    this.spin = [1.4, -1.85, 0.75];
    for (const b of this.balls) {
      const angle = Math.random()*2*Math.PI;
      b.v = [Math.cos(angle)*2.8, (Math.random() - 0.28)*5, Math.sin(angle)*2.8];
    }
  }

  get inMotion() {
    return dot(this.spin,this.spin) > 1e-8 || dot(this.turn,this.turn) > 1e-10 ||
      dot(this.velocity,this.velocity) > 1e-8 || Math.hypot(...sub(this.target,this.center)) > 1e-5;
  }

  moveCube(dt) {
    if (!this.inMotion) return;
    // Smooth incoming drag deltas across the fixed physics steps.
    if (dot(this.turn,this.turn) > 1e-10) {
      const omega = (1 - Math.exp(-32*dt))/dt;
      this.spin = limit(addScaled([0,0,0], this.turn, omega), 11);
      addScaled(this.turn, this.spin, -dt);
    } else {
      addScaled(this.spin, this.spin, Math.exp(-6*dt) - 1);
    }
    const previous = [...this.center];
    // A damped spring returns the cube to center after a move.
    const stiffness = this.moving ? 29 : 10;
    addScaled(this.velocity, sub(this.target, this.center), stiffness*stiffness*dt);
    addScaled(this.velocity, this.velocity, -1.8*stiffness*dt);
    addScaled(this.center, limit(this.velocity, 9), dt);
    const speed = Math.sqrt(dot(this.spin, this.spin));
    const axis = speed > 1e-5 ? this.spin.map(v => v / speed) : [1,0,0];
    const cos = Math.cos(speed*dt), sin = Math.sin(speed*dt);
    if (speed > 1e-5) this.axes = this.axes.map(v => rotate(v, axis, cos, sin));

    // While paused, let the user inspect the frozen scene from all sides.
    if (this.paused) {
      for (const b of this.balls) {
        b.p = addScaled([...this.center], rotate(sub(b.p, previous), axis, cos, sin), 1);
        b.v = rotate(b.v, axis, cos, sin);
      }
    }
  }

  collideWalls(b, positionOnly = false) {
    for (const axis of this.axes) {
      const projection = dot(sub(b.p, this.center), axis);
      const overlap = Math.abs(projection) + b.r - 1;
      if (overlap <= 0) continue;
      const side = Math.sign(projection);
      addScaled(b.p, axis, -overlap*side);
      if (positionOnly) continue;
      // Normal velocity at the wall includes its translation and rotation.
      const surface = cross(this.spin, sub(b.p, this.center));
      addScaled(surface, this.velocity, 1);
      const approach = side*dot(sub(b.v, surface), axis);
      if (approach <= 0) continue;
      let rebound = approach;
      // Gently re-energize low bounces so the toy stays in motion.
      const floor = Math.max(0, -side*dot(axis, UP));
      if (floor > 0.6 && this.gravity > 0) {
        const lift = floor*Math.sqrt(this.gravity);
        rebound = clamp(approach, 2.6*lift, 3.2*lift + 0.7);
      }
      addScaled(b.v, axis, -side*(approach + rebound));
      this.impact?.(approach, b);
    }
  }

  collideBalls(a, b) {
    const normal = sub(b.p, a.p);
    const radius = a.r + b.r;
    const distance2 = dot(normal, normal);
    if (distance2 >= radius*radius) return 0;
    const distance = Math.sqrt(distance2);
    if (distance < 1e-8) normal[0] = 1;
    else for (let i = 0; i < 3; i++) normal[i] /= distance;
    // Split both the correction and impulse by inverse mass (mass ~ r^3).
    const share = b.r**3 / (a.r**3 + b.r**3);
    addScaled(a.p, normal, (distance - radius)*share);
    addScaled(b.p, normal, (radius - distance)*(1 - share));
    const approach = dot(sub(a.v, b.v), normal);
    if (approach > 0) {
      const impulse = approach*(this.gravity ? 1.98 : 2);
      addScaled(a.v, normal, -impulse*share);
      addScaled(b.v, normal, impulse*(1 - share));
      this.impact?.(approach, a);
    }
    return radius - distance;
  }

  step(dt) {
    this.moveCube(dt);
    if (this.paused) return;
    for (const b of this.balls) {
      addScaled(b.v, UP, -3.2*this.gravity*dt);
      addScaled(b.p, b.v, dt);
      this.collideWalls(b);
    }
    // A fast throw can compress several balls against one wall. Resolve
    // those contacts together until the remaining overlap is subpixel.
    for (let pass = 0; pass < 6; pass++) {
      let overlap = 0;
      for (let i = 0; i < this.balls.length; i++) {
        const b = this.balls[i];
        for (let j = i + 1; j < this.balls.length; j++) {
          overlap = Math.max(overlap,this.collideBalls(b,this.balls[j]));
        }
        this.collideWalls(b);
      }
      if (overlap < 0.001) break;
    }
    // Allow balls to keep pace with a moving wall, then settle back to
    // normal speeds when the box stops.
    const speedLimit = 3.7*Math.sqrt(Math.max(1,this.gravity)) +
      Math.hypot(...this.velocity) + Math.hypot(...this.spin);
    for (const b of this.balls) limit(b.v,speedLimit);
  }
}
