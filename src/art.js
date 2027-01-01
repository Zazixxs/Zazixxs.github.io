import * as T from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

export const ink = 0x252044,
  teal = 0x16d4ce,
  pink = 0xff2277,
  gold = 0xffc519,
  cream = 0xfff6df;
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

const cube = new T.BoxGeometry();
const sphere = new T.SphereGeometry(0.5, 14, 10);
const smallSphere = new T.SphereGeometry(0.5, 10, 7);
const detailSphere = new T.SphereGeometry(0.5, 7, 5);
const barrel = new T.CylinderGeometry(0.5, 0.5, 1, 16);
const rounded = new Map();
const materials = new Map();
export function mesh(parent, geometry, color, x, y, z, w = 1, h = 1, d = 1) {
  if (!materials.has(color)) materials.set(color, new T.MeshLambertMaterial({ color }));
  const m = new T.Mesh(geometry, materials.get(color));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  parent.add(m);
  return m;
}
export function box(parent, color, x, y, z, w, h, d, r = 0) {
  if (!r) return mesh(parent, cube, color, x, y, z, w, h, d);
  const key = [w, h, d, r].join();
  if (!rounded.has(key)) rounded.set(key, new RoundedBoxGeometry(w, h, d, 1, r));
  return mesh(parent, rounded.get(key), color, x, y, z);
}
export function ball(g, c, x, y, z, w, h = w, d = w) {
  const diameter = Math.max(w, h, d);
  return mesh(
    g,
    diameter < 0.13 ? detailSphere : diameter < 0.46 ? smallSphere : sphere,
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  );
}
export const cylinder = (g, c, x, y, z, w, h, d = w) => mesh(g, barrel, c, x, y, z, w, h, d);

// Bake a rigid assembly into a single draw call with vertex colors.
export function bake(root, shadows = false) {
  root.updateMatrixWorld(true);
  const parts = [];
  let count = 0,
    indices = 0;
  root.traverse((m) => {
    if (!m.isMesh) return;
    parts.push(m);
    count += m.geometry.attributes.position.count;
    indices += m.geometry.index?.count ?? m.geometry.attributes.position.count;
  });
  const pos = new Float32Array(count * 3),
    norm = new Float32Array(count * 3),
    rgb = new Float32Array(count * 3);
  const v = new T.Vector3(),
    matrix = new T.Matrix4(),
    normal = new T.Matrix3();
  const inv = root.matrixWorld.clone().invert();
  // Preserve shared vertices on rounded parts and curved surfaces.
  const triangles = count > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
  let i = 0,
    offset = 0;
  for (const m of parts) {
    matrix.multiplyMatrices(inv, m.matrixWorld);
    normal.getNormalMatrix(matrix);
    const { index, attributes: a } = m.geometry;
    const n = index?.count ?? a.position.count;
    for (let j = 0; j < n; j++) triangles[offset++] = i / 3 + (index ? index.getX(j) : j);
    for (let k = 0; k < a.position.count; k++, i += 3) {
      v.fromBufferAttribute(a.position, k).applyMatrix4(matrix).toArray(pos, i);
      v.fromBufferAttribute(a.normal, k).applyNormalMatrix(normal).toArray(norm, i);
      m.material.color.toArray(rgb, i);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(new T.BufferAttribute(triangles, 1));
  for (const [name, data] of Object.entries({ position: pos, normal: norm, color: rgb }))
    geo.setAttribute(name, new T.BufferAttribute(data, 3));
  const result = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true }));
  result.castShadow = result.receiveShadow = shadows;
  root.clear().add(result);
  return result;
}

export function lights(scene, shadows = false) {
  scene.add(new T.HemisphereLight(0xe5faff, 0xffc7df, 1.72));
  const sun = new T.DirectionalLight(0xffedcc, 2.56);
  sun.position.set(-33, 54, 25);
  if (shadows) {
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -50, right: 50, bottom: -48, top: 48, near: 1, far: 130 });
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.normalBias = 0.028;
    sun.shadow.bias = -0.00013;
    sun.shadow.autoUpdate = false;
    sun.shadow.needsUpdate = true;
  }
  scene.add(sun);
}

function star(g, x, y, z, r) {
  const shape = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      k = i % 2 ? r * 0.52 : r;
    shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * k, Math.cos(a) * k);
  }
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 0.006,
    bevelSegments: 1,
    bevelSize: 0.003,
    bevelThickness: 0.003,
  });
  mesh(g, geo, gold, x, y, z).rotation.y = -Math.PI / 2;
}

export function blaster(scene, pistol = false) {
  const gun = group(scene);
  const black = 0x141328,
    steel = 0x58648c;
  if (pistol) {
    box(gun, ink, 0, -0.116, 0.165, 0.172, 0.252, 0.326, 0.032);
    box(gun, black, 0, -0.27, 0.232, 0.148, 0.32, 0.172, 0.028).rotation.x = 0.15;
    box(gun, teal, 0, -0.064, -0.09, 0.153, 0.102, 0.382, 0.018);
    box(gun, ink, 0, -0.112, -0.056, 0.122, 0.091, 0.204, 0.016);
    cylinder(gun, gold, 0, -0.096, -0.205, 0.09, 0.16).rotation.x = Math.PI / 2;
    box(gun, steel, 0, 0.117, 0.18, 0.146, 0.035, 0.16, 0.009);
  } else {
    box(gun, ink, 0, -0.045, 0, 0.215, 0.21, 0.78, 0.045);
    box(gun, pink, 0, 0.017, 0, 0.246, 0.226, 0.68, 0.045);
    box(gun, 0xe72070, 0, 0.013, 0.356, 0.226, 0.205, 0.1, 0.031);
    box(gun, teal, 0, 0.014, 0.415, 0.187, 0.178, 0.08, 0.026);
    box(gun, ink, 0, 0.007, 0.461, 0.125, 0.11, 0.02, 0.02);
    box(gun, gold, 0, -0.003, 0.474, 0.075, 0.025, 0.01);
    box(gun, teal, 0, -0.108, -0.265, 0.215, 0.126, 0.31, 0.033);
    for (const s of [-1, 1]) {
      box(gun, gold, s * 0.121, 0.014, -0.189, 0.028, 0.115, 0.214, 0.013);
      for (let i = 0; i < 4; i++)
        box(gun, 0xbe4a18, s * 0.137, 0.017, -0.25 + i * 0.042, 0.01, 0.067, 0.017, 0.005);
      box(gun, gold, s * 0.119, 0.019, 0.257, 0.027, 0.19, 0.05, 0.012);
    }
    star(gun, -0.126, 0.02, 0.071, 0.074);
    // Receiver and rail. Fasteners are inset into the visible face of the blaster.
    box(gun, 0xdf1659, 0, -0.062, 0.193, 0.249, 0.041, 0.219, 0.009);
    box(gun, ink, 0, 0.12, -0.06, 0.153, 0.028, 0.54, 0.007);
    for (let i = 0; i < 17; i++) box(gun, steel, 0, 0.136, -0.286 + i * 0.029, 0.126, 0.017, 0.016, 0.004);
    for (let i = 0; i < 5; i++)
      box(gun, black, -0.089, 0.121, -0.25 + i * 0.042, 0.02, 0.018, 0.021, 0.005);
    for (const z of [-0.043, 0.182, 0.307]) {
      cylinder(gun, black, -0.125, 0.074, z, 0.029, 0.01).rotation.z = Math.PI / 2;
      box(gun, steel, -0.131, 0.074, z, 0.003, 0.006, 0.02);
    }
    for (const s of [-1, 1]) {
      box(gun, black, s * 0.121, 0.018, 0.305, 0.014, 0.134, 0.033, 0.006);
      box(gun, steel, s * 0.12, 0.02, 0.308, 0.018, 0.087, 0.013, 0.003);
      for (let i = 0; i < 3; i++)
        box(gun, 0xb51755, s * 0.124, 0.01, 0.15 + i * 0.026, 0.008, 0.072, 0.014, 0.003).rotation.x = 0.29;
      box(gun, ink, s * 0.077, 0.16, 0.013, 0.042, 0.084, 0.162, 0.015);
      cylinder(gun, steel, s * 0.096, 0.162, 0.024, 0.047, 0.021).rotation.z = Math.PI / 2;
      cylinder(gun, gold, s * 0.109, 0.162, 0.024, 0.026, 0.008).rotation.z = Math.PI / 2;
    }
    box(gun, ink, 0, 0.135, 0.01, 0.141, 0.04, 0.315, 0.015);
    for (const s of [-1, 1]) box(gun, ink, s * 0.064, 0.197, 0.025, 0.026, 0.13, 0.087, 0.01);
    box(gun, ink, 0, 0.262, 0.025, 0.15, 0.028, 0.087, 0.012);
    box(gun, teal, 0, 0.26, 0.071, 0.073, 0.014, 0.007);
    box(gun, ink, 0, 0.15, -0.31, 0.043, 0.052, 0.04, 0.009);
    box(gun, gold, 0, 0.167, -0.285, 0.015, 0.017, 0.01);
    cylinder(gun, ink, 0, 0, -0.375, 0.192, 0.11).rotation.x = Math.PI / 2;
    cylinder(gun, 0xff7315, 0, 0, -0.495, 0.216, 0.2).rotation.x = Math.PI / 2;
    cylinder(gun, gold, 0, 0, -0.562, 0.224, 0.029).rotation.x = Math.PI / 2;
    cylinder(gun, steel, 0, 0, -0.39, 0.201, 0.019).rotation.x = Math.PI / 2;
    box(gun, black, 0, -0.142, 0.022, 0.199, 0.085, 0.222, 0.015);
  }
  ball(gun, ink, 0.027, -0.237, 0.321, 0.287, 0.28, 0.333);
  ball(gun, 0xffffff, 0.09, -0.312, 0.498, 0.259, 0.26, 0.32);
  if (pistol) {
    ball(gun, ink, -0.094, -0.194, 0.142, 0.222, 0.228, 0.265);
    for (let i = 0; i < 3; i++) ball(gun, cream, -0.098, -0.174 - i * 0.044, 0.068, 0.142, 0.05, 0.165);
    ball(gun, cream, -0.207, -0.346, 0.318, 0.188, 0.225, 0.512).rotation.x = 0.68;
  }
  const shell = bake(gun);
  shell.material = new T.MeshPhongMaterial({ vertexColors: true, shininess: 47, specular: 0x454161 });
  const hand = group(gun);
  if (!pistol) {
    // White paws, navy gloves and a bright cuff
    ball(hand, 0xfff6f7, -0.24, -0.323, -0.078, 0.212, 0.24, 0.63).rotation.x = 0.64;
    ball(hand, ink, -0.146, -0.182, -0.256, 0.239, 0.226, 0.29);
    ball(hand, teal, -0.192, -0.231, -0.184, 0.252, 0.225, 0.13).rotation.x = 0.55;
    for (let i = 0; i < 3; i++)
      ball(hand, 0xffffff, -0.179, -0.083, -0.35 + i * 0.078, 0.118, 0.158, 0.087);
    for (let i = 0; i < 3; i++)
      box(hand, steel, -0.248, -0.163, -0.32 + i * 0.06, 0.042, 0.076, 0.044, 0.012);
    bake(hand);
  }
  const mag = group(gun, 0, pistol ? -0.38 : -0.262, pistol ? 0.259 : 0.023);
  box(mag, gold, 0, 0, 0, 0.147, 0.289, 0.144, 0.012);
  box(mag, ink, 0, -0.149, 0, 0.165, 0.052, 0.161, 0.011);
  for (const s of [-1, 1])
    for (let i = -1; i <= 1; i++) box(mag, 0xe68c00, s * 0.073, 0, 0.036 * i, 0.003, 0.199, 0.018);
  bake(mag);
  const bolt = group(gun);
  if (pistol) {
    box(bolt, 0x166982, 0, 0.04, 0.019, 0.182, 0.153, 0.63, 0.023);
    box(bolt, teal, 0, 0.064, 0.03, 0.19, 0.115, 0.556, 0.019);
    box(bolt, gold, 0, 0.033, -0.18, 0.198, 0.136, 0.138, 0.016);
    cylinder(bolt, black, 0, 0.032, -0.301, 0.144, 0.056).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++)
      box(bolt, ink, 0, 0.06, 0.153 + i * 0.023, 0.204, 0.086, 0.011).rotation.x = 0.24;
    for (const s of [-1, 1]) {
      box(bolt, ink, s * 0.061, 0.144, 0.249, 0.056, 0.075, 0.09, 0.014);
      ball(bolt, pink, s * 0.061, 0.151, 0.293, 0.026);
    }
    box(bolt, ink, 0, 0.147, -0.224, 0.042, 0.086, 0.052, 0.007);
    box(bolt, gold, 0, 0.166, -0.194, 0.018, 0.033, 0.014);
    star(bolt, -0.099, 0.054, 0.009, 0.05);
  } else {
    box(bolt, ink, 0, 0.102, 0.338, 0.156, 0.064, 0.111, 0.011);
    box(bolt, steel, 0, 0.11, 0.386, 0.168, 0.044, 0.044, 0.009);
    box(bolt, black, 0, 0.133, 0.384, 0.132, 0.007, 0.023);
    box(bolt, teal, 0, 0.109, 0.41, 0.09, 0.014, 0.008);
  }
  bake(bolt);
  const flash = group(gun, 0, pistol ? 0.04 : 0, pistol ? -0.425 : -0.676);
  for (let i = 0; i < 5; i++) {
    const m = ball(flash, 0xffffff, 0, 0, 0, 0.046, 0.42, 0.15);
    m.rotation.z = i * 0.63;
    m.material = new T.MeshBasicMaterial({ color: i % 2 ? 0xff9111 : 0xfff283 });
  }
  flash.visible = false;
  const light = new T.PointLight(0xff9a22, 0, 1.8);
  gun.add(light);
  light.position.set(-0.19, 0.25, pistol ? -0.32 : -0.55);
  const glass = new T.Mesh(
    new T.PlaneGeometry(0.112, 0.118),
    new T.MeshBasicMaterial({ color: 0x3cfcff, transparent: true, opacity: 0.11, depthWrite: false }),
  );
  glass.position.set(0, 0.201, 0.022);
  if (!pistol) gun.add(glass);
  return { gun, flash, light, mag, bolt, hand };
}
