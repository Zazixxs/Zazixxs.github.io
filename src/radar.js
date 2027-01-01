import { cover, decks, sites, exits, EDGE } from './map.js';
import { objectivePath } from './modes.js';

const scale = 5.1;
let layout;
function renderMap() {
  const map = document.createElement('canvas');
  map.width = map.height = 720;
  const ctx = map.getContext('2d');
  ctx.translate(360, 360);
  ctx.scale(10, 10);
  ctx.lineWidth = 0.55;
  ctx.strokeStyle = '#a5d6ff';
  ctx.strokeRect(-EDGE, -EDGE, 2 * EDGE, 2 * EDGE);
  ctx.fillStyle = '#ffed9860';
  for (const { box, w, d } of decks) ctx.fillRect(box[0], box[2], w, d);
  ctx.fillStyle = '#98c1e790';
  for (const { box, w, d } of cover) ctx.fillRect(box[0], box[2], w, d);
  return map;
}

export function drawRadar(canvas, game) {
  const { player, bots } = game;
  const ctx = canvas.getContext('2d');
  layout ??= renderMap();
  ctx.clearRect(0, 0, 300, 300);
  ctx.save();
  ctx.translate(150, 150);
  ctx.rotate(player.yaw);
  ctx.drawImage(layout, (-36 - player.x) * scale, (-36 - player.z) * scale, 72 * scale, 72 * scale);
  if (game.carrying) {
    ctx.fillStyle = '#57ffba';
    for (const g of exits) ctx.fillRect((g.x - player.x) * scale - 6, (g.z - player.z) * scale - 6, 12, 12);
  }
  ctx.rotate(-player.yaw);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 120, -2.36, -0.78);
  ctx.closePath();
  ctx.fillStyle = '#45fff340';
  ctx.fill();
  ctx.rotate(player.yaw);
  const path = objectivePath(game);
  if (path) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = 5;
    ctx.strokeStyle = game.carrying ? '#57ffba' : '#ffdf17';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let n = path; n; n = n.next) {
      ctx.lineTo((n.cell.x - player.x) * scale, (n.cell.z - player.z) * scale);
    }
    ctx.lineTo((path.target.x - player.x) * scale, (path.target.z - player.z) * scale);
    ctx.stroke();
  }
  for (const [x, z, id] of sites) {
    ctx.save();
    ctx.translate((x - player.x) * scale, (z - player.z) * scale);
    ctx.rotate(-player.yaw);
    ctx.fillStyle = id === 'A' ? '#ff8b89' : '#72f3ff';
    ctx.font = '25px Lilita';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(id, 0, 0);
    ctx.restore();
  }
  for (const bot of bots) {
    if (bot.dead) continue;
    const dx = bot.x - player.x,
      dz = bot.z - player.z;
    const radius = Math.min(scale, 136 / Math.hypot(dx, dz));
    ctx.beginPath();
    ctx.arc(dx * radius, dz * radius, 7.8, 0, 2 * Math.PI);
    ctx.fillStyle = '#ff226d';
    ctx.fill();
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  const goal = path?.target;
  if (goal) {
    const dx = goal.x - player.x,
      dz = goal.z - player.z;
    const r = Math.min(scale, 126 / Math.hypot(dx, dz));
    ctx.save();
    ctx.translate(dx * r, dz * r);
    ctx.rotate(-player.yaw);
    ctx.fillStyle = game.carrying ? '#57ffba' : '#ffdf17';
    ctx.strokeStyle = '#191336';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle;
    ctx.font = '25px Lilita';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(game.carrying ? 'E' : '$', 0, 2);
    ctx.restore();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(150, 131);
  ctx.lineTo(163, 164);
  ctx.lineTo(150, 159);
  ctx.lineTo(137, 164);
  ctx.closePath();
  ctx.fillStyle = '#53fff4';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#171834';
  ctx.stroke();
}
