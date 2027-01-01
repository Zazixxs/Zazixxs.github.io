import * as T from 'three';
import { recruit, pose } from './actors.js';
import { group, box, bake, ink, blaster, lights, pink, gold, teal } from './art.js';
import { buildArena } from './arena.js';
import { BOTS, RELOAD } from './match.js';

const palette = [pink, 0x9661ff, 0xff621d, teal, 0x2d83ff, gold];
function makeSpeechBubble(scene) {
  const lines = [
    'They fired my clone.',
    'Is HR dead yet?',
    'I miss my mortgage.',
    'You remember me?',
    'I miss Tuesday.',
    'Fuck this job.',
    'We tried that door.',
    'My NDA survived.',
    'You came back!',
    'I had a name.',
  ];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 152;
  const ctx = canvas.getContext('2d');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const bubble = new T.Sprite(
    new T.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false }),
  );
  bubble.center.set(0.5, 0);
  scene.add(bubble);
  let previous;
  return (game, camera, actors) => {
    const b = game.speaker;
    bubble.visible = !!b?.speaking && !game.player.dead;
    if (!bubble.visible) return;
    const line = lines[(game.loop + game.chats - 2) % lines.length];
    if (previous !== line) {
      previous = line;
      ctx.clearRect(0, 0, 512, 152);
      ctx.strokeStyle = '#20183e';
      ctx.lineWidth = 12;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.roundRect(8, 8, 496, 104, 48);
      ctx.moveTo(222, 108);
      ctx.lineTo(256, 144);
      ctx.lineTo(290, 108);
      ctx.stroke();
      ctx.fillStyle = '#fffbec';
      ctx.fill();
      ctx.fillStyle = '#20183e';
      ctx.font = '52px Lilita, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(line, 256, 78, 430);
      map.needsUpdate = true;
    }
    const offset = actors[b.id].kind === 'rabbit' ? 2.89 : 2.55;
    bubble.position.set(b.x, b.feet + offset, b.z);
    const pixels = T.MathUtils.clamp(innerHeight * 0.069, 36, 64);
    const height =
      (2 * bubble.position.distanceTo(camera.position) * pixels) /
      (innerHeight * camera.projectionMatrix.elements[5]);
    bubble.scale.set(height * (512 / 152), height, 1);
  };
}

function makePayroll(scene) {
  const root = group(scene),
    caseModel = group(root);
  box(caseModel, ink, 0, 0, 0, 1.34, 0.86, 0.46, 0.095);
  box(caseModel, gold, 0, 0, 0, 1.22, 0.72, 0.51, 0.07);
  for (const s of [-1, 1]) {
    box(caseModel, ink, s * 0.41, 0, 0, 0.108, 0.83, 0.536, 0.025);
    box(caseModel, gold, s * 0.41, 0.18, 0, 0.13, 0.14, 0.56, 0.02);
    box(caseModel, ink, s * 0.188, 0.5, 0, 0.085, 0.24, 0.085, 0.02);
  }
  box(caseModel, ink, 0, 0.59, 0, 0.45, 0.095, 0.095, 0.02);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.font = '117px Lilita';
  ctx.fillStyle = '#192044';
  ctx.textAlign = 'center';
  ctx.fillText('$', 64, 104);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const cash = new T.Mesh(
    new T.PlaneGeometry(0.61, 0.61),
    new T.MeshBasicMaterial({ map, transparent: true, side: T.DoubleSide }),
  );
  const briefcase = bake(caseModel);
  briefcase.material = new T.MeshBasicMaterial({ vertexColors: true });
  cash.position.z = 0.26;
  caseModel.add(cash);
  const ring = new T.Mesh(new T.RingGeometry(1.54, 1.7, 40), new T.MeshBasicMaterial({ color: 0xffe737 }));
  ring.rotation.x = -Math.PI / 2;
  root.add(ring);
  return (game) => {
    root.visible = !!game.parcel && !game.carrying;
    if (!root.visible) return;
    const { x, y, z } = game.parcel;
    root.position.set(x, y + 0.035, z);
    caseModel.position.y = 1.09 + 0.083 * Math.sin(game.elapsed * 3);
    caseModel.rotation.y = Math.atan2(game.player.x - x, game.player.z - z);
  };
}

export class View {
  constructor(canvas, low = false) {
    this.low = low;
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.autoClear = false;
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(69, 1, 0.045, 185);
    this.animateArena = buildArena(this.scene);
    this.actors = Array.from({ length: BOTS }, (_, i) => recruit(this.scene, i));
    this.drawPayroll = makePayroll(this.scene);
    this.drawSpeech = makeSpeechBubble(this.scene);
    this.arms = new T.Scene();
    this.handCamera = new T.PerspectiveCamera(60, 1, 0.01, 4);
    lights(this.arms);
    this.weapons = [blaster(this.arms), blaster(this.arms, true)];
    this.brass = Array.from({ length: 7 }, () => {
      const casing = new T.Mesh(
        new T.CylinderGeometry(0.014, 0.014, 0.066, 10),
        new T.MeshPhongMaterial({ color: 0xffae24, specular: 0xffffff }),
      );
      casing.visible = false;
      this.arms.add(casing);
      return { casing, v: new T.Vector3(), life: 0 };
    });
    this.tracer = new T.Mesh(
      new T.CylinderGeometry(0.005, 0.017, 1, 6),
      new T.MeshBasicMaterial({ color: 0xfff294, transparent: true, opacity: 0.73, depthWrite: false }),
    );
    this.scene.add(this.tracer);
    this.tracer.visible = false;
    this.marks = Array.from({ length: 48 }, () => {
      const dot = new T.Mesh(
        new T.IcosahedronGeometry(0.071, 0),
        new T.MeshBasicMaterial({ color: 0x452a48 }),
      );
      dot.visible = false;
      this.scene.add(dot);
      return dot;
    });
    this.mark = 0;
    this.shotAge = 1;
    this.particles = [];
    const chip = new T.BoxGeometry(0.092, 0.16, 0.045);
    this.confetti = new T.InstancedMesh(chip, new T.MeshBasicMaterial(), 180);
    this.confetti.frustumCulled = false;
    this.confetti.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.scene.add(this.confetti);
    for (let i = 0; i < 180; i++) {
      this.particles.push({
        m: new T.Object3D(),
        color: new T.Color(palette[i % palette.length]),
        v: new T.Vector3(),
        life: 0,
      });
    }
    this.cursor = 0;
    const pellet = new T.SphereGeometry(0.085, 10, 8);
    const paint = new T.MeshBasicMaterial({ color: 0xff1166 });
    this.shots = Array.from({ length: BOTS * 3 }, () => {
      const m = new T.Mesh(pellet, paint);
      const glow = new T.Mesh(pellet, new T.MeshBasicMaterial({ color: 0xffcd38, side: T.BackSide }));
      glow.scale.setScalar(1.37);
      m.add(glow);
      this.scene.add(m);
      return m;
    });
    this.resize();
  }

  resize(low = this.low) {
    this.low = low;
    this.renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio,
        low ? 0.83 : 1.5,
        Math.sqrt((low ? 850000 : 2300000) / (innerWidth * innerHeight)),
      ),
    );
    this.renderer.setSize(innerWidth, innerHeight, false);
    for (const c of [this.camera, this.handCamera]) {
      c.aspect = innerWidth / innerHeight;
      c.updateProjectionMatrix();
    }
  }

  shot(pos, index) {
    const { gun } = this.weapons[index];
    const part = this.brass.find((e) => e.life <= 0);
    if (part) {
      part.life = 0.55;
      part.casing.position.set(0.103, 0.109, index ? 0.1 : 0.18).applyMatrix4(gun.matrixWorld);
      part.v.set(1.7 + Math.random(), 1.08 + Math.random() * 0.54, Math.random() * 0.33);
      part.casing.visible = true;
    }
    const start = new T.Vector3(0, 0, index ? -0.41 : -0.65)
      .applyMatrix4(gun.matrixWorld)
      .applyMatrix4(this.camera.matrixWorld);
    const end = new T.Vector3(...pos);
    const dir = end.clone().sub(start);
    this.tracer.position.lerpVectors(start, end, 0.5);
    this.tracer.scale.y = dir.length();
    this.tracer.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
    this.shotAge = 0;
  }
  clear() {
    this.shotAge = 1;
    for (const dot of this.marks) dot.visible = false;
    for (const piece of this.brass) {
      piece.life = 0;
      piece.casing.visible = false;
    }
    for (const part of this.particles) {
      part.life = 0;
      part.m.visible = false;
    }
  }

  spark(pos, type) {
    if (type === 'wall') {
      const dot = this.marks[this.mark++ % this.marks.length];
      dot.visible = true;
      dot.position.fromArray(pos);
    }
    const ko = type === 'ko';
    for (let i = 0; i < (ko ? 45 : 6); i++) {
      const part = this.particles[this.cursor++ % this.particles.length];
      part.life = ko ? 0.95 : 0.23;
      part.m.position.fromArray(pos);
      part.m.visible = true;
      part.v.set(Math.random() - 0.5, Math.random() * 0.95, Math.random() - 0.5).multiplyScalar(ko ? 6 : 3);
    }
  }

  draw(game, dt) {
    const p = game.player,
      t = game.time;
    const { camera, renderer } = this;
    const pistol = p.weapon === 1;
    const { gun, flash, light, mag, bolt, hand } = this.weapons[p.weapon];
    this.weapons[1 - p.weapon].gun.visible = false;
    this.animateArena(game, this.low);
    this.drawPayroll(game);
    const stride = p.bob * (1 - p.zoom);
    camera.rotation.set(p.pitch + p.kick, p.yaw, -0.005 * stride * Math.sin(p.walk), 'YXZ');
    camera.position.set(p.x, p.y - 0.014 * Math.sin(p.walk * 2) * stride - p.land, p.z);
    camera.fov = 70 - 24 * p.zoom + 4 * p.sprint;
    camera.updateProjectionMatrix();
    for (let i = 0; i < this.actors.length; i++) {
      const actor = this.actors[i],
        bot = game.bots[i];
      if (bot) pose(actor, bot, p);
      else actor.root.visible = false;
    }
    this.drawSpeech(game, camera, this.actors);
    this.shots.forEach((m, i) => {
      const b = game.balls[i];
      m.visible = !!b;
      if (b) {
        m.position.set(b.x, b.y, b.z);
        m.lookAt(b.x + b.vx, b.y + b.vy, b.z + b.vz);
        m.scale.z = 3;
      }
    });
    let count = 0;
    for (const part of this.particles) {
      if (part.life <= 0) continue;
      part.life -= dt;
      part.m.visible = part.life > 0;
      part.v.y -= dt * 10;
      part.m.position.addScaledVector(part.v, dt);
      part.m.rotation.x += dt * 12;
      part.m.rotation.z += dt * 9;
      part.m.scale.setScalar(Math.min(1, part.life * 5));
      part.m.updateMatrix();
      this.confetti.setMatrixAt(count, part.m.matrix);
      this.confetti.setColorAt(count++, part.color);
    }
    this.confetti.count = count;
    if (count) {
      this.confetti.instanceMatrix.needsUpdate = true;
      this.confetti.instanceColor.needsUpdate = true;
    }
    const hip = 1 - p.zoom,
      bob = p.bob * hip;
    const progress = 1 - p.reload / RELOAD;
    const load = Math.sin(Math.PI * progress);
    const pull = T.MathUtils.smoothstep(progress, 0.1, 0.36) - T.MathUtils.smoothstep(progress, 0.46, 0.71);
    const grasp = T.MathUtils.smoothstep(progress, 0, 0.13) - T.MathUtils.smoothstep(progress, 0.74, 0.92);
    const x = Math.min(camera.aspect * 0.29, pistol ? 0.308 : 0.411);
    const brace = p.brace * hip * (pistol ? 0.4 : 1);
    const kick = p.recoil * (pistol ? 2 : 1);
    const sway = hip * p.swayX;
    const swap = Math.sin((Math.PI * 0.5 * p.swapping) / 0.32);
    gun.position.set(
      hip * x + 0.017 * Math.sin(p.walk) * bob - 0.51 * sway - 0.065 * load,
      (pistol ? -0.179 : -0.201) -
        hip * (pistol ? 0.137 : 0.177) +
        load * 0.037 +
        0.012 * Math.sin(p.walk * 2) * bob +
        0.003 * Math.sin(t * 3) * hip +
        0.55 * p.swayY * hip -
        0.055 * p.sprint -
        0.07 * brace -
        0.42 * swap -
        0.04 * p.crouch * hip -
        p.land * 0.32,
      (pistol ? -0.853 : -0.995) + kick + 0.04 * p.zoom - 0.09 * load,
    );
    gun.rotation.set(
      0.054 * hip +
        kick * 0.77 +
        0.106 * load -
        0.24 * p.sprint -
        0.29 * brace +
        0.04 * hip * Math.sin(p.walk) * p.sprint -
        0.54 * swap,
      0.195 * hip + 0.175 * brace + 0.38 * load + 0.22 * p.sprint + 0.5 * sway,
      -0.062 * hip - 1.09 * load - 0.16 * p.sprint + 0.4 * sway,
    );
    mag.position.y = (pistol ? -0.38 : -0.262) - pull * 0.58;
    mag.rotation.x = -0.16 - pull * 0.25;
    hand.position.set(0.038 * grasp, -0.58 * pull - 0.134 * grasp, 0.313 * grasp);
    bolt.position.z = Math.max(
      0,
      p.flash * 1.72,
      0.092 * Math.sin(Math.PI * T.MathUtils.smoothstep(progress, 0.83, 1)),
    );
    gun.visible = !p.dead;
    flash.visible = p.flash > 0;
    light.intensity = flash.visible ? 0.44 : 0;
    flash.rotation.z = t * 21;
    flash.scale.setScalar((pistol ? 1.52 : 1) * (0.78 + 0.36 * Math.sin(52 * t)));
    this.tracer.visible = this.shotAge < 0.043;
    this.shotAge += dt;
    for (const part of this.brass) {
      if (part.life <= 0) continue;
      part.life -= dt;
      part.casing.visible = part.life > 0 && !p.dead;
      part.casing.position.addScaledVector(part.v, dt);
      part.v.y -= 8.7 * dt;
      part.casing.rotation.z += dt * 16;
      part.casing.rotation.x += dt * 9;
    }
    renderer.clear();
    renderer.render(this.scene, camera);
    renderer.clearDepth();
    renderer.render(this.arms, this.handCamera);
  }
}
