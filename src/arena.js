import { buildCommerce } from './commerce.js';
import { projection, gates } from './simulation.js';
import * as T from 'three';
import { cover, EDGE, sites, decks, overhead, exits } from './map.js';
import { signs, tower, monument, painted } from './resort.js';
import { group, mesh, box, cylinder, ball, bake, lights, teal, pink, gold, cream, ink } from './art.js';

const blue = 0x2374c1,
  coral = 0xff4c68;
function house(parent, x, z, w, d, h, color, rotation = 0) {
  const g = group(parent, x, 0, z);
  g.rotation.y = rotation;
  box(g, color, 0, h / 2, 0, w, h, d);
  box(g, cream, 0, h, 0, w + 0.25, 0.28, d + 0.25);
  box(g, cream, 0, 0.2, 0, w + 0.06, 0.4, d + 0.06);
  const front = d / 2;
  box(g, cream, 0, 1.31, front, 1.93, 2.62, 0.24);
  box(g, blue, 0, 1.24, front + 0.13, 1.57, 2.48, 0.08);
  for (let i = -2; i <= 2; i++) box(g, 0x1959a0, i * 0.3, 1.24, front + 0.185, 0.025, 2.48, 0.02);
  ball(g, gold, 0.52, 1.23, front + 0.23, 0.116);
  if (!exits.some((gate) => gate.x === x && Math.abs(gate.z - z) === front))
    for (let i = -3; i <= 3; i++) {
      const c = i % 2 ? cream : coral;
      box(g, c, i * 0.43, 2.97, front + 0.46, 0.43, 0.105, 1.25).rotation.x = 0.29;
      box(g, c, i * 0.43, 2.69, front + 1.04, 0.428, 0.27, 0.11);
    }
  for (const s of [-1, 1]) {
    const wx = s * w * 0.33;
    box(g, cream, wx, 1.98, front, 1.2, 1.65, 0.18);
    box(g, blue, wx, 1.98, front + 0.11, 0.98, 1.4, 0.09);
    for (let i = 0; i < 5; i++) box(g, 0x15599f, wx, 1.5 + i * 0.23, front + 0.17, 0.86, 0.075, 0.05);
    box(g, cream, wx, 1.2, front + 0.12, 1.34, 0.14, 0.36);
    if (h > 4.9) {
      box(g, cream, wx, 4.22, front, 1.3, 1.58, 0.18);
      box(g, s < 0 ? 0xffdd85 : blue, wx, 4.22, front + 0.11, 1.1, 1.38, 0.13);
      box(g, cream, wx, 4.22, front + 0.2, 0.08, 1.42, 0.09);
      box(g, cream, wx, 3.54, front + 0.2, 1.46, 0.17, 0.56);
    }
    box(g, cream, (s * w) / 2, 2.67, 0, 0.13, 1.6, 1.25);
    box(g, blue, s * (w / 2 + 0.065), 2.67, 0, 0.13, 1.39, 1.07);
  }
  box(g, color, w * 0.21, h + 0.54, -0.22, w * 0.47, 1.08, d * 0.56);
  box(g, cream, w * 0.21, h + 1.1, -0.22, w * 0.47 + 0.14, 0.14, d * 0.56 + 0.14);
  for (let i = 0; i < 6; i++)
    ball(g, i % 2 ? 0x2ccc7c : pink, -w * 0.44 + 0.23 * i, h + 0.17, front - 0.05, 0.56, 0.47, 0.63);
}

function crate(g, x, y, z) {
  box(g, 0xe68c47, x, y, z, 1.8, 1.8, 1.8);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      box(g, 0xffbb60, x + 0.8 * s, y + 0.8 * t, z, 0.18, 0.18, 1.87);
      box(g, 0xffbb60, x, y + 0.8 * s, z + 0.8 * t, 1.87, 0.18, 0.18);
      box(g, 0xffbb60, x + 0.8 * s, y, z + 0.8 * t, 0.18, 1.86, 0.18);
      box(g, 0x935140, x + 0.8 * s, y + 0.8 * t, z + 0.82, 0.09, 0.09, 0.25);
    }
    box(g, 0xffbb60, x, y, z + s * 0.91, 0.18, 2.01, 0.07).rotation.z = 0.785;
    box(g, 0xffbb60, x + s * 0.91, y, z, 0.07, 2.01, 0.18).rotation.x = 0.785;
  }
}

function makeLeaf() {
  const positions = [];
  const at = (i, side) => [
    i * 0.54,
    0.5 * i - 0.113 * i * i - (side ? 0.14 : 0),
    side * Math.sin((i * Math.PI) / 6) * 0.61,
  ];
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) {
      const a = at(i, 0),
        b = at(i, s),
        c = at(i + 1, 0),
        d = at(i + 1, s);
      positions.push(...a, ...b, ...c, ...b, ...d, ...c, ...c, ...b, ...a, ...c, ...d, ...b);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}
const leaf = makeLeaf();
const trunkGeometry = new T.CylinderGeometry(0.5, 0.5, 1, 7);
const distantGeometry = new T.SphereGeometry(0.5, 8, 5);
function palm(g, x, z, h) {
  const tree = group(g, x, 0, z);
  const step = h / 12;
  for (let j = 0; j < 12; j++) {
    const r = 0.39 - j * 0.012;
    mesh(tree, trunkGeometry, j % 2 ? 0x864531 : 0xb9703e, 0, (j + 0.5) * step, 0, r, step, r);
  }
  for (let i = 0; i < 11; i++) {
    const a = group(tree, 0, h);
    a.rotation.y = i * 2.4;
    mesh(a, leaf, [0x45b94a, 0x90d52b, 0x229453][i % 3], 0, 0, 0).rotation.z =
      i % 3 === 0 ? 0.37 : i % 3 === 1 ? 0.06 : -0.31;
    if (i < 4) ball(a, 0x804127, 0.27, -0.32, 0, 0.4);
  }
}

function cargo(g, { x, z, w, d, h, color }) {
  const t = group(g, x, 0, z);
  if (w < d) {
    t.rotation.y = Math.PI / 2;
    [d, w] = [w, d];
  }
  box(t, color, 0, h / 2, 0, w, h, d);
  for (const s of [-1, 1]) {
    for (let dx = -w / 2 + 0.24; dx < w / 2; dx += 0.29)
      box(t, color, dx, h / 2, (s * d) / 2, 0.13, h - 0.16, 0.11);
    for (const y of [0.09, h - 0.09]) box(t, ink, 0, y, (s * d) / 2, w, 0.17, 0.13);
    for (const i of [-1, 1]) box(t, cream, (s * w) / 2, h / 2, i * d * 0.3, 0.13, h, 0.078);
    for (let i = 0; i < 5; i++)
      box(t, i % 2 ? ink : gold, s * (w / 2 + 0.02), 0.72, 0.16 * i - 0.35, 0.05, 0.38, 0.16).rotation.x =
        0.32;
  }
}
function flags(parent, x, y, z, width, angle = 0) {
  const g = group(parent, x, y, z);
  g.rotation.y = angle;
  for (let j = -width; j <= width; j++) {
    const height = 1.53 * (j / width) ** 2;
    const slope = (j * 3.06) / width ** 2;
    box(g, ink, j, height, 0, 1.12, 0.025, 0.025).rotation.z = slope;
    const m = mesh(g, flag, [pink, teal, gold, cream][(j + width) % 4], j, height - 0.365, 0);
    m.rotation.z = Math.PI + slope;
  }
}
const flag = new T.ConeGeometry(0.38, 0.75, 3);

function plaza(scene) {
  const size = EDGE * 2;
  const path = painted(
    scene,
    size,
    size,
    0,
    0,
    0,
    (c) => {
      const scale = 2048 / size;
      c.translate(1024, 1024);
      c.scale(scale, scale);
      c.fillStyle = '#ffe2bf';
      c.fillRect(-EDGE, -EDGE, size, size);
      // Paving, road setts, and the painted lane dividers.
      for (let i = -EDGE; i < EDGE; i++)
        for (let j = -EDGE; j < EDGE; j++) {
          const road = Math.abs(j + 0.5) < 3 || Math.abs(i + 0.5) < 3;
          const deck = Math.abs(i + 0.5) > 26;
          c.fillStyle = deck ? '#ad6a48' : road ? '#a56d70' : '#d69e78';
          c.fillRect(i, j, 1, 1);
          c.fillStyle = deck ? '#e7a573' : road ? '#e99888' : '#ffe0b0';
          c.fillRect(i + 0.018, j + 0.015, 0.974, 0.974);
          c.fillStyle = 'rgba(255,255,255,' + (0.03 + Math.random() * 0.15) + ')';
          c.fillRect(i + 0.018, j + 0.015, 0.974, 0.974);
          if (deck) {
            c.fillStyle = '#ac6d49';
            c.fillRect(i + 0.5, j, 0.02, 1);
          }
        }
      for (let i = 0; i < 4; i++) {
        c.rotate(Math.PI / 2);
        c.fillStyle = '#fff5cc';
        c.fillRect(-2.87, 3, 0.12, 32);
        c.fillRect(2.75, 3, 0.12, 32);
        for (let j = 3; j < 35; j += 2) {
          c.fillStyle = '#ffe475';
          c.fillRect(-0.06, j, 0.12, 1);
          c.fillStyle = '#ea8d74';
          c.fillRect(-3.39, j, 0.38, 0.92);
          c.fillStyle = '#fff9de';
          c.fillRect(-3.39, j + 1, 0.38, 0.92);
        }
        for (let k = -3; k <= 3; k++) {
          c.fillStyle = '#fff7e6';
          c.fillRect(k * 0.74 - 0.22, 8, 0.44, 1.42);
        }
        for (const j of [7, 15, 23, 31]) {
          c.beginPath();
          c.arc(-3.55, j, 0.33, 0, 2 * Math.PI);
          c.fillStyle = '#65546a';
          c.fill();
          c.fillStyle = '#352841';
          for (let n = -2; n <= 2; n++) c.fillRect(-3.77, j + 0.09 * n, 0.44, 0.043);
        }
      }
      // Pool the sign colors on the pavement once, without per-frame point lights.
      c.globalCompositeOperation = 'screen';
      for (const [x, z, r, color] of [
        [-5, 10, 5, '#ffb32a90'],
        [5, 10, 5, '#08dbea99'],
        [-9, -3, 6, '#09edff99'],
        [9, -3, 6, '#ff168cbb'],
        ...exits.map((g) => [g.x, g.z, 5, '#16ffe5c0']),
      ]) {
        const glow = c.createRadialGradient(x, z, 0, x, z, r);
        glow.addColorStop(0, color);
        glow.addColorStop(1, '#00000000');
        c.fillStyle = glow;
        c.fillRect(x - r, z - r, r * 2, r * 2);
      }
      c.globalCompositeOperation = 'source-over';
      // Contact shading at the base of each solid, including the sunlit edges.
      for (const { box: b, w, d } of [...cover, ...decks.filter((d) => !d.stair)]) {
        c.shadowColor = '#43204d94';
        c.shadowBlur = 14;
        c.fillStyle = '#653a4860';
        c.fillRect(b[0], b[2], w, d);
      }
      c.shadowBlur = 0;
      for (let i = 0; i < 13500; i++) {
        c.fillStyle = i % 2 ? '#79428c26' : '#fff7dd38';
        c.fillRect(Math.random() * size - EDGE, Math.random() * size - EDGE, 0.06, 0.035);
      }
    },
    true,
    2048,
  );
  path.material.map.anisotropy = 8;
  for (const [x, z, id] of sites)
    painted(
      scene,
      5.4,
      5.4,
      x,
      0.014,
      z,
      (c) => {
        c.strokeStyle = c.fillStyle = x < 0 ? '#f22158' : '#1378fc';
        c.lineWidth = 28;
        c.beginPath();
        c.arc(256, 256, 225, 0, Math.PI * 2);
        c.stroke();
        c.font = '900 345px sans-serif';
        c.textAlign = 'center';
        c.fillText(id, 256, 372);
      },
      true,
    );
}

function surroundings(g, far) {
  for (let i = 0; i < 4; i++) {
    const side = group(g),
      bg = group(far);
    bg.rotation.y = side.rotation.y = (i * Math.PI) / 2;
    const height = i === 3 ? 1.12 : 2.55;
    box(side, 0xffa07e, 0, height / 2, -EDGE - 0.2, 2 * EDGE + 0.35, height, 0.4);
    box(side, cream, 0, height, -EDGE - 0.22, 2 * EDGE + 0.35, 0.2, 0.53);
    for (let j = -4; j <= 4; j++) {
      if (i !== 3 && j % 3 !== 0) {
        const h = 5 + ((i + j + 5) % 4) * 1.32;
        const x = j * 7.68;
        box(side, [coral, teal, gold, blue][(j + 5 + i) % 4], x, h / 2, -38, 7.44, h, 5);
        box(side, cream, x, h, -38, 7.67, 0.24, 5.25);
        for (let k = 3.55; k < h - 0.5; k += 2.2)
          for (const offset of [-2, 0, 2]) {
            box(
              side,
              Math.sin(j + k * 3 + offset * 7) > 0.15 ? 0xffdd85 : 0x2d699c,
              x + offset,
              k,
              -35.45,
              1.26,
              1.4,
              0.15,
            );
            box(side, cream, x + offset, k - 0.75, -35.32, 1.54, 0.18, 0.4);
          }
      }
      if (j % 2 === 0) palm(side, j * 7 + 0.5, -35.58, 7 + Math.sin(j) * 1.6);
      const h = 7 + Math.sin(j * 23 + 4 * i) * 4;
      mesh(bg, distantGeometry, 0x48a8a4, j * 12, -1, -63, 22, h * 2, 16);
      for (let k = -1; k <= 1; k++) {
        mesh(
          bg,
          distantGeometry,
          0xffffff,
          j * 14 + k * 2.3,
          14 + Math.sin(j * 4) * 6,
          -51,
          7,
          k ? 3 : 6,
          4,
        );
        if (i !== 3) {
          const ht = 10 + Math.abs(Math.sin(k + j * 3)) * 11;
          box(bg, 0x81b8df, j * 14 + k * 4, ht / 2, -54, 3.8, ht, 5);
        }
      }
    }
  }
  // The sea, lighthouse and moored sailboats are visible from Debt Pier.
  box(far, 0x0ccbcf, 53, -0.42, 0, 38, 0.44, 104);
  for (const z of [-19, 9, 23]) {
    const x = 44 + z * 0.13;
    ball(far, ink, x, 0.055, z, 3.25, 1.4, 9);
    ball(far, cream, x, 0.38, z, 3.22, 1.36, 8.85);
    cylinder(far, ink, x, 4.2, z, 0.11, 8);
    mesh(far, new T.ConeGeometry(2.42, 6.6, 3), cream, x, 4.58, z + 1.3, 0.09, 1, 1).rotation.x = -0.373;
    mesh(
      far,
      new T.ConeGeometry(1.95, 5.8, 3),
      z < 0 ? pink : gold,
      x,
      4.22,
      z - 1.11,
      0.09,
      1,
      1,
    ).rotation.x = 0.34;
  }
  for (let i = 0; i < 7; i++) cylinder(far, i % 2 ? cream : coral, 45, i * 2.25, 0, 5 - i * 0.36, 2.25);
  cylinder(far, ink, 45, 14.7, 0, 3.6, 0.41);
  cylinder(far, gold, 45, 15.8, 0, 2.2, 2);
  mesh(far, new T.ConeGeometry(2, 2, 12), coral, 45, 17.77, 0);
}

function coast(scene) {
  const birds = Array.from({ length: 6 }, () => {
    const bird = group(scene);
    ball(bird, cream, 0, 0, 0, 0.54, 0.146, 0.15);
    const wings = [-1, 1].map((s) => {
      const hinge = group(bird);
      ball(hinge, cream, 0, 0.06, s * 0.314, 0.18, 0.09, 0.75);
      ball(hinge, ink, 0, 0.024, s * 0.674, 0.113, 0.074, 0.226);
      bake(hinge);
      return hinge;
    });
    return { bird, wings };
  });
  const wakes = group(scene);
  for (let i = 0; i < 470; i++) {
    box(
      wakes,
      i % 3 ? 0x9ff8ff : 0x00b7de,
      36 + Math.random() * 23,
      -0.16,
      Math.random() * 80 - 40,
      0.08 + Math.random() * 0.16,
      0.024,
      0.31 + Math.random() * 1.7,
    );
  }
  bake(wakes);
  return (t, low) => {
    wakes.visible = !low;
    wakes.position.z = Math.sin(0.69 * t) * 0.46;
    wakes.position.y = Math.sin(1.54 * t) * 0.032;
    birds.forEach(({ bird, wings }, i) => {
      bird.visible = !low;
      if (low) return;
      const turn = 0.22 * t + i * 0.087;
      bird.position.set(33 * Math.cos(turn), 13 + Math.sin(0.85 * t + i) + i * 0.5, 25 * Math.sin(turn));
      bird.rotation.y = -turn - Math.PI / 2;
      const flap = Math.sin(6.7 * t + i) * 0.44;
      wings[0].rotation.x = flap;
      wings[1].rotation.x = -flap;
    });
  };
}
export function buildArena(scene) {
  scene.background = new T.Color(0x55dfff);
  scene.fog = new T.Fog(0xa2e9ff, 23, 96);
  const uniforms = { clockTime: { value: 0 } };
  projection(scene, uniforms);
  lights(scene, true);
  const g = group(scene),
    far = group(scene);
  plaza(scene);
  for (const b of cover) {
    const { type, x, z, w, d, h, color } = b;
    if (type === 'house') house(g, x, z, w, d, h, color, z < 0 ? 0 : Math.PI);
    if (type === 'statue') monument(g);
    if (type === 'pole') box(g, ink, x, h / 2, z, w, h, d);
    if (type === 'hotel' || type === 'casino') tower(g, b);
    if (type === 'cargo') cargo(g, b);
    if (type === 'planter') {
      palm(g, x, z, 6.2 + Math.sin(z));
      for (let i = 0; i < 8; i++)
        ball(
          g,
          i % 3 ? 0x4ab442 : pink,
          x + 0.56 * Math.sin(i),
          h,
          z + 0.56 * Math.cos(i),
          0.63,
          0.67,
          0.67,
        );
    }
    if (type === 'wall' || type === 'planter') {
      box(g, color, x, h / 2, z, w, h, d, 0.06);
      box(g, cream, x, h - 0.1, z, w + 0.055, 0.21, d + 0.055, 0.05);
      box(g, cream, x, 0.125, z, w + 0.015, 0.25, d + 0.015);
    }
    if (type === 'crate') for (let i = 0.925; i < h; i += 1.85) crate(g, x, i, z);
  }
  for (const { x, z, w, h, d, stair } of decks) {
    box(g, stair ? 0xda8462 : 0xde7062, x, h / 2, z, w, h, d);
    box(g, stair ? 0xffcd93 : cream, x, h - 0.052, z, w + 0.02, 0.105, d + 0.012);
    for (const s of [-1, 1])
      box(g, stair ? cream : gold, x + s * (w / 2 - 0.23), h + 0.006, z, 0.15, 0.012, d);
  }
  for (const [x, y, z, endX, endY, endZ] of overhead) {
    box(g, 0xff9a62, (x + endX) / 2, (y + endY) / 2, (z + endZ) / 2, endX - x, endY - y, endZ - z);
    box(g, cream, (x + endX) / 2, endY, (z + endZ) / 2, endX - x + 0.21, 0.16, endZ - z + 0.21);
  }
  flags(g, 0, 5.97, 8, 7);
  flags(g, 0, 5.5, -8, 8);
  flags(g, 0, 5.2, 21, 10);
  for (const s of [-1, 1]) flags(g, s * 16, 6.1, 1, 12, Math.PI / 2);
  signs(scene, g);
  const commerce = buildCommerce(scene, g);
  gates(scene, g, uniforms);
  surroundings(g, far);
  bake(far);
  // Divide static scenery into cullable blocks. All blocks share one material.
  const blocks = new Map();
  g.updateMatrixWorld(true);
  g.traverse((m) => {
    if (!m.isMesh) return;
    const pos = m.matrixWorld.elements;
    const key = Math.floor((pos[12] + 8) / 16) + 16 * Math.floor((pos[14] + 8) / 16);
    if (!blocks.has(key)) blocks.set(key, []);
    blocks.get(key).push(m);
  });
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  for (const parts of blocks.values()) {
    const zone = group(scene);
    for (const piece of parts) {
      piece.matrixAutoUpdate = false;
      piece.matrix.copy(piece.matrixWorld);
      zone.add(piece);
    }
    const structure = bake(zone, true);
    structure.material = material;
  }
  g.clear();
  // Warm lit windows and turquoise strips share the baked scenery draw calls.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying float shade;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n shade=smoothstep(0.,1.35,position.y);',
      );
    shader.fragmentShader =
      'varying float shade;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
      diffuseColor.rgb*=mix(vec3(.64,.62,.80),vec3(1.),shade);`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
      if(vColor.r>.99 && vColor.g>.71 && vColor.g<.74 && vColor.b<.3) totalEmissiveRadiance+=vec3(.98,.5,.13);
      if(vColor.g>.98 && vColor.r<.15) totalEmissiveRadiance+=vColor.rgb;`,
        );
  };
  const animate = coast(scene);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  return (game, low) => {
    uniforms.clockTime.value = reduced.matches ? 0 : game.elapsed;
    commerce(game, uniforms.clockTime.value);
    animate(uniforms.clockTime.value, low);
  };
}
