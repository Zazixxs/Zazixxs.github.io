import * as T from 'three';
import { group, box, ball, cylinder, cream, pink, gold, teal, ink } from './art.js';

export function painted(scene, w, h, x, y, z, draw, ground = false, size = 512) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  draw(c.getContext('2d'));
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshLambertMaterial({ map: texture, alphaTest: 0.25 }),
  );
  m.position.set(x, y, z);
  if (ground) m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  scene.add(m);
  return m;
}

// The billboards are local canvas textures so their copy is editable.
const hot = '#f72670',
  sun = '#ffce20',
  pool = '#02d8cc',
  navy = '#211836';
function ad(scene, g, x, y, z, angle, w, headline, sub, color = hot) {
  const h = w * 0.415;
  const frame = group(g, x, y, z);
  frame.rotation.y = angle;
  box(frame, ink, 0, 0, 0, w + 0.18, h + 0.18, 0.18, 0.07);
  box(frame, cream, 0, 0, 0.1, w + 0.05, h + 0.05, 0.04);
  const poster = painted(scene, w, h, x + 0.13 * Math.sin(angle), y, z + 0.13 * Math.cos(angle), (c) => {
    c.scale(1, 1 / 0.415);
    c.fillStyle = color;
    c.fillRect(0, 0, 512, 215);
    c.fillStyle = '#ffffff21';
    for (let i = 0; i < 16; i++) {
      c.save();
      c.translate(412, 34);
      c.rotate((i * Math.PI) / 8);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(580, 0);
      c.lineTo(580, 90);
      c.fill();
      c.restore();
    }
    c.textAlign = 'center';
    c.lineJoin = 'round';
    c.font = '82px Lilita, sans-serif';
    c.lineWidth = 9;
    c.strokeStyle = navy;
    c.strokeText(headline, 256, 107, 476);
    c.fillStyle = color === sun ? 'white' : '#fff893';
    c.fillText(headline, 256, 107, 476);
    c.fillStyle = navy;
    c.fillRect(0, 136, 512, 77);
    c.fillStyle = 'white';
    c.font = '34px Lilita, sans-serif';
    c.fillText(sub, 256, 187, 492);
  });
  poster.material = new T.MeshBasicMaterial({ map: poster.material.map });
  poster.rotation.y = angle;
  return poster;
}

export function signs(scene, g) {
  const half = Math.PI / 2;
  ad(scene, g, 0, 9.42, -28.56, 0, 14, 'SUNNY SHORE', 'RESORT  •  CASINO  •  TAX HAVEN', hot);
  ad(scene, g, -27.56, 6, 0, half, 11, 'LUCKY CARROT', 'LOSE YOUR HOUSE. WIN A TOTE.', sun);
  ad(scene, g, 0, 4.87, 22.53, Math.PI, 7.8, 'HOPCORP', 'WE OWN YOUR HAPPY PLACE', pool);
  ad(scene, g, -10, 4.9, -4.24, 0, 6, 'NOW HIRING!', 'WE MAKE OUR OWN STAFF', pool);
  ad(scene, g, 10, 4.66, -4.14, 0, 6, 'DIE LOCAL', 'SUPPORT SMALL MORGUES', hot);
  ad(scene, g, 12, 4.7, 22.93, Math.PI, 5.75, 'INCOGNITO', 'WE SAVED THE GOOD BITS', hot);
  ad(scene, g, -24, 5.1, 17.4, Math.PI, 7, 'BRIBE LOCAL', 'ADOPT A CITY COUNCILLOR', hot);
  ad(scene, g, 26, 4.74, -19.876, 0, 7, 'DEBT PIER', 'YOUR APR IS OLD ENOUGH TO DRINK', pool);
  ad(scene, g, 31, 6.6, 14, -half, 8, 'PURE AIR', 'NOW WITH FEWER ASHES', sun);

  for (const s of [-1, 1]) {
    ad(
      scene,
      g,
      9 * s,
      1.34,
      18.16,
      Math.PI,
      4.6,
      s < 0 ? 'A   CASINO' : 'PIER   B',
      s < 0 ? '→   WEST TERRACE' : 'EAST TERRACE   ←',
      s < 0 ? hot : pool,
    );
  }
  {
    const sign = painted(scene, 4.95, 1.34, 0, 1.98, -8.035, (c) => {
      c.scale(1, 3.69);
      c.fillStyle = navy;
      c.fillRect(0, 0, 512, 139);
      c.font = '94px Lilita, sans-serif';
      c.textAlign = 'center';
      c.fillStyle = '#4ef7ff';
      c.fillText('←   B', 124, 102);
      c.fillStyle = '#ff5584';
      c.fillText('A   →', 388, 102);
      c.fillStyle = 'white';
      c.fillRect(254, 22, 4, 94);
    });
    sign.rotation.y = Math.PI;
  }
  for (const s of [-1, 1]) {
    painted(scene, 1.31, 1.27, s * 1.88, 1.58, -3.92, (c) => {
      c.fillStyle = navy;
      c.fillRect(0, 0, 512, 512);
      c.fillStyle = s < 0 ? '#ff5584' : '#4ef7ff';
      c.font = '335px Lilita';
      c.textAlign = 'center';
      c.fillText(s < 0 ? 'A' : 'B', 256, 304);
      c.strokeStyle = 'white';
      c.lineWidth = 44;
      c.beginPath();
      c.moveTo(256 - 147 * s, 395);
      c.lineTo(256 + 141 * s, 395);
      c.moveTo(256 + 80 * s, 319);
      c.lineTo(256 + 157 * s, 395);
      c.lineTo(256 + 80 * s, 471);
      c.stroke();
    });
  }
}
export function tower(g, { x, z, w, d, h, color, type }) {
  const t = group(g, x, 0, z);
  const hotel = type === 'hotel';
  if (!hotel) {
    t.rotation.y = Math.PI / 2;
    [w, d] = [d, w];
  }
  box(t, color, 0, h / 2, 0, w, h, d, 0.3);
  for (let y = 1; y < h; y += 2.4) {
    box(t, 0x265687, 0, y + 0.34, d / 2, w - 0.45, 1.52, 0.07);
    for (let i = -w / 2 + 1.3; i < w / 2 - 0.7; i += 1.5) {
      if (Math.cos(i * 13 + y * 5) > 0.15) box(t, 0xffdd85, i, y + 0.34, d / 2 + 0.06, 1.32, 1.39, 0.06);
    }
    for (let i = -w / 2 + 0.5; i < w / 2; i += 1.5)
      box(t, cream, i, y + 0.34, d / 2 + 0.07, 0.11, 1.55, 0.18);
    box(t, cream, 0, y + 1.12, d / 2, w + 0.35, 0.25, 0.68, 0.06);
  }
  box(t, cream, 0, h, 0, w + 0.36, 0.4, d + 0.38, 0.1);
  for (const s of [-1, 1]) {
    const col = s * (w / 2 - 1);
    box(t, teal, col, h / 2 + 0.5, 0, 1.68, h + 1, d + 0.46, 0.22);
    for (let i = -1; i <= 1; i++)
      box(t, cream, col + i * 0.32, h / 2 + 0.66, d / 2 + 0.3, 0.14, h + 0.48, 0.19, 0.05);
    const pole = group(t, col, h + 1);
    cylinder(pole, ink, 0, 1.5, 0, 0.09, 3);
    box(pole, pink, 0.97, 2.4, 0, 1.9, 1.05, 0.08);
    box(pole, gold, 0.82, 2.4, 0, 0.54, 0.54, 0.1).rotation.z = 0.785;
  }
  box(t, ink, 0, hotel ? 6.17 : 3.48, d / 2 + 0.8, 7.6, 0.38, 1.9, 0.13);
  box(t, gold, 0, hotel ? 6.21 : 3.52, d / 2 + 1.74, 7.41, 0.13, 0.17);
}
export function monument(g) {
  const t = group(g, 0, 0, -6);
  box(t, 0xec6a46, 0, 1.56, 0, 5.4, 3.12, 4, 0.26);
  for (const y of [0.23, 2.84, 3.2]) box(t, cream, 0, y, 0, 5.57, 0.22, 4.18, 0.1);
  cylinder(t, ink, 0, 3.45, 0, 3.62, 0.35);
  cylinder(t, gold, 0, 3.68, 0, 3.3, 0.14);
  // An extremely valuable monument to the founder.
  const brass = 0xffa51b;
  for (const s of [-1, 1]) {
    ball(t, brass, s * 0.57, 3.96, 0.28, 1.08, 0.56, 1.44);
    ball(t, gold, s * 0.94, 4.66, 0, 0.58, 1.38, 0.68).rotation.z = s * 0.48;
    const ear = group(t, s * 0.56, 6.84);
    ear.rotation.z = -s * 0.32;
    ball(ear, gold, 0, 0.6, 0, 0.84, 2.28, 0.6);
    ball(ear, brass, 0, 0.64, 0.19, 0.52, 1.79, 0.31);
  }
  ball(t, brass, 0, 4.76, 0, 2.06, 2.35, 1.9);
  ball(t, gold, 0, 6.17, 0.13, 3.18, 2.63, 2.59);
  box(t, ink, 0, 6.29, 1.35, 2.67, 0.17, 0.12);
  for (const s of [-1, 1]) {
    box(t, ink, s * 0.64, 6.15, 1.3, 1.09, 0.73, 0.32, 0.16);
    box(t, 0x53e6ee, s * 0.62, 6.34, 1.47, 0.73, 0.07, 0.03);
    box(t, pink, s * 0.25, 5.01, 1.03, 0.55, 0.42, 0.26, 0.09).rotation.z = -s * 0.21;
  }
  ball(t, ink, 0, 5.91, 1.46, 0.3, 0.2, 0.16);
  box(t, cream, 0, 5.6, 1.31, 0.45, 0.37, 0.11, 0.06);
  box(t, brass, 0, 5.6, 1.37, 0.04, 0.4, 0.06);
}
