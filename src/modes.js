import { sites, exits, walkingRoutes } from './map.js';

export const WAVES = [3, 4, 5, 6, 8];
export const MODES = {
  tour: {
    name: 'Free roam',
    duration: 0,
    info: 'Explore without enemies or a timer. Shoot a camera to opt out of tracking.',
  },
  classic: { name: 'Deathmatch', duration: 90, info: '90 seconds. Unlimited lives. Get the most KOs.' },
  theft: { name: 'Wage Theft', duration: 90, info: 'Take 3 payroll cases to any EXIT in 90 seconds.' },
  stand: { name: 'Last Stand', duration: 0, info: 'One life. Clear 5 waves. Heal between waves.' },
};

const payroll = sites.map(([x, z, id]) => ({ x, z, id, y: 0 }));
const penthouse = { x: 0, z: -23, y: 2.52, id: 'Hotel' };
export const CASE_COUNT = 3;

export function nextCase(delivered, loop) {
  if (delivered >= CASE_COUNT) return null;
  if (delivered === CASE_COUNT - 1) return penthouse;
  return payroll[(loop - 1 + delivered) % payroll.length];
}

// Cache one direction field per case, and one shared by all five exits.
const routes = new Map();
export function objectivePath(game) {
  if (game.mode !== 'theft' || game.finished) return null;
  const key = game.carrying ? exits : game.parcel;
  if (!routes.has(key)) routes.set(key, walkingRoutes(game.carrying ? exits : [game.parcel]));
  return routes.get(key)(game.player);
}
export function objective(game) {
  return objectivePath(game)?.target;
}
export function clock(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
export const kos = (n) => n + (n === 1 ? ' KO' : ' KOs');

export function points(game) {
  if (game.mode === 'theft') return game.delivered;
  return game.score;
}
export function resultLabel(mode, score, time) {
  let label = mode === 'theft' ? score + '/' + CASE_COUNT + ' cases' : kos(score);
  if (time) label += ' · ' + clock(time);
  return label;
}

// Keep records independent. A faster successful run breaks a tie.
export function updateRecord(prefs, game) {
  const score = points(game);
  const time = game.won ? Math.ceil(game.elapsed) : 0;
  const previous = prefs.records[game.mode];
  if (
    score > previous.score ||
    (score === previous.score && time && (!previous.time || time < previous.time))
  ) {
    prefs.records[game.mode] = { score, time };
    return true;
  }
  return false;
}
