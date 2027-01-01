import * as T from 'three';

export const berry = '#f92773',
  mint = '#0bdabc',
  lemon = '#ffdb35',
  navy = '#211937',
  paper = '#fff9e6';
export function type(c, words, x, y, size, color, width = 490) {
  c.fillStyle = color;
  c.font = size + 'px Lilita,sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(words, x, y, width);
}

// Each static sign gets a rectangle on one shared sheet and two triangles in the world.
export function printShop(scene) {
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 2048;
  const c = sheet.getContext('2d');
  const points = [],
    uv = [];
  let x0 = 0,
    y0 = 0,
    row = 0;
  function panel(parent, x, y, z, w, h, paint, angle = 0) {
    const width = w < 1.6 ? 252 : 508;
    const height = Math.min(300, Math.round((width * h) / w));
    if (x0 + width + 4 > sheet.width) {
      x0 = 0;
      y0 += row + 4;
      row = 0;
    }
    if (y0 + height + 4 > sheet.height) throw Error('Sign sheet is full');
    const left = x0 + 2,
      top = y0 + 2;
    row = Math.max(row, height);
    x0 += width + 4;
    c.save();
    c.translate(left, top);
    c.scale(width / 512, (height * w) / (512 * h));
    const H = (512 * h) / w;
    c.beginPath();
    c.rect(-1, -1, 514, H + 2);
    c.clip();
    paint(c, H);
    c.restore();
    parent.updateWorldMatrix(true, false);
    const v = new T.Vector3(),
      axis = new T.Vector3(0, 1, 0);
    for (const [u, t] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ]) {
      v.set((u - 0.5) * w, (t - 0.5) * h, 0).applyAxisAngle(axis, angle);
      v.x += x;
      v.y += y;
      v.z += z;
      v.applyMatrix4(parent.matrixWorld);
      points.push(v.x, v.y, v.z);
      uv.push(
        (left + 1 + u * (width - 2)) / sheet.width,
        1 - (top + 1 + (1 - t) * (height - 2)) / sheet.height,
      );
    }
  }
  function sign(parent, x, y, z, w, h, heading, detail = '', color = navy, angle = 0) {
    panel(
      parent,
      x,
      y,
      z,
      w,
      h,
      (c, H) => {
        c.fillStyle = color;
        c.fillRect(-1, -1, 514, H + 2);
        type(
          c,
          heading,
          256,
          H * (detail ? 0.36 : 0.54),
          H * (detail ? 0.61 : 0.86),
          color === navy ? paper : navy,
          477,
        );
        if (detail) {
          c.fillStyle = navy;
          c.fillRect(0, H * 0.67, 512, H * 0.34);
          type(c, detail, 256, H * 0.846, H * 0.27, paper, 482);
        }
      },
      angle,
    );
  }
  function mount() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    const texture = new T.CanvasTexture(sheet);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    scene.add(new T.Mesh(geo, new T.MeshBasicMaterial({ map: texture })));
  }
  return { panel, sign, mount };
}

// Small electronic signs only upload a new texture when their message changes.
export function screen(parent, x, y, z, w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.round((512 * h) / w);
  const ctx = canvas.getContext('2d');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const board = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }));
  board.position.set(x, y, z);
  parent.add(board);
  let last;
  return (state) => {
    if (last === state) return;
    last = state;
    ctx.fillStyle = navy;
    ctx.fillRect(0, 0, 512, canvas.height);
    draw(ctx, state, canvas.height);
    map.needsUpdate = true;
  };
}
