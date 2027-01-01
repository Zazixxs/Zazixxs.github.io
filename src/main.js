import { district } from './map.js';
import { Match, WEAPONS, loopLabel } from './match.js';
import { MODES, WAVES, CASE_COUNT, objective, clock, kos, updateRecord, resultLabel } from './modes.js';
import { bulletin, verdict } from './news.js';
import { View } from './view.js';
import { drawRadar } from './radar.js';
import * as audio from './sound.js';

const $ = (id) => document.getElementById(id);
const canvas = $('arena'),
  dialog = $('panel');
const prefs = {
  sounds: true,
  sensitivity: 5,
  volume: 75,
  invert: false,
  best: 0,
  loops: 0,
  mode: 'classic',
  news: true,
  low: false,
};
try {
  Object.assign(prefs, JSON.parse(localStorage.getItem('bunny-blitz')));
} catch {}
if (prefs.mode === 'tour' || !Object.hasOwn(MODES, prefs.mode)) prefs.mode = 'classic';
// Carry over the old single Deathmatch record on the first visit.
prefs.records ??= { classic: { score: prefs.best }, stand: { score: 0 }, theft: { score: 0 } };
function save() {
  try {
    localStorage.setItem('bunny-blitz', JSON.stringify(prefs));
  } catch {}
}
function icon(id, symbol, label) {
  const button = $(id);
  button.querySelector('use').setAttribute('href', '#' + symbol);
  button.title = label;
  button.setAttribute('aria-label', label);
}
function options() {
  const record = prefs.records[prefs.mode];
  label('best', resultLabel(prefs.mode, record.score, record.time));
  label('description', MODES[prefs.mode].info);
  for (const button of document.querySelectorAll('[data-mode]'))
    button.setAttribute('aria-pressed', String(button.dataset.mode === prefs.mode));
  $('news').checked = prefs.news;
  $('low').checked = prefs.low;
  if (view && view.low !== prefs.low) {
    view.resize(prefs.low);
    if (mode === 'paused') view.draw(game, 0);
  }
  $('sounds').checked = prefs.sounds;
  $('invert').checked = prefs.invert;
  $('sensitivity').value = prefs.sensitivity;
  $('sensValue').textContent = prefs.sensitivity;
  $('volume').value = prefs.volume;
  $('volumeValue').textContent = prefs.volume + '%';
  mix();
  icon('audio', prefs.sounds ? 'sound' : 'mute', prefs.sounds ? 'Mute sound' : 'Enable sound');
  save();
}
function mix() {
  audio.mix(prefs.sounds, mode === 'play', prefs.volume);
}
function sound(type, position) {
  if (prefs.sounds) audio.play(type, position, game?.player);
}
$('audio').onclick = () => {
  audio.unlock();
  prefs.sounds = !prefs.sounds;
  options();
  sound('tap');
};
for (const button of document.querySelectorAll('[data-mode]')) {
  button.onclick = () => {
    prefs.mode = button.dataset.mode;
    options();
    sound('tap');
  };
}
for (const id of ['sounds', 'invert', 'sensitivity', 'volume', 'news', 'low']) {
  $(id).oninput = () => {
    prefs[id] = $(id).type === 'range' ? Number($(id).value) : $(id).checked;
    options();
    if (id === 'sounds' || id === 'volume') sound('tap');
  };
}
$('screen').hidden = !document.fullscreenEnabled;
$('screen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $('screen').hidden = true;
  }
};
document.addEventListener('fullscreenchange', () => {
  const full = document.fullscreenElement;
  icon('screen', full ? 'shrink' : 'expand', full ? 'Exit full screen' : 'Full screen');
});

let mode = 'menu',
  page = '',
  game,
  view,
  last,
  noticeTime = 0;
options();
const titles = {
  settings: 'Settings',
  controls: 'Controls',
  paused: 'Paused',
  results: 'Payday!',
  error: 'Oops!',
};
function show(id) {
  page = id;
  for (const key of Object.keys(titles)) $(key).hidden = key !== id;
  $('heading').textContent = titles[id];
  $('back').textContent = ['paused', 'results'].includes(id) ? 'Main menu' : 'Back';
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('div:not([hidden]) button,div:not([hidden]) input,#back').focus();
}
function menu() {
  mode = 'menu';
  dialog.close();
  canvas.hidden = $('hud').hidden = true;
  $('menu').hidden = false;
  options();
}
function back() {
  if (mode === 'paused' && page !== 'paused') show('paused');
  else menu();
}
document.querySelectorAll('[data-panel]').forEach((button) => {
  button.onclick = () => {
    audio.unlock();
    mix();
    sound('tap');
    show(button.dataset.panel);
  };
});
$('back').onclick = back;
dialog.oncancel = (e) => {
  e.preventDefault();
  if (page === 'paused') run();
  else back();
};

const keys = new Set();
let firing = false,
  aiming = false,
  tap = false,
  dragging = false;
let stickX = 0,
  stickY = 0,
  jump = false;
const pointers = new Map();
function resetInput() {
  keys.clear();
  pointers.clear();
  firing = aiming = tap = jump = dragging = false;
  stickX = stickY = 0;
  $('stick').firstElementChild.style.transform = '';
}
function pause() {
  if (mode !== 'play') return;
  mode = 'paused';
  mix();
  cancelAnimationFrame(frameId);
  resetInput();
  document.exitPointerLock?.();
  label('briefing', MODES[game.mode].name + ' • ' + MODES[game.mode].info);
  show('paused');
}
$('stop').onclick = pause;
window.addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement) pause();
});
window.addEventListener('resize', () => {
  view?.resize();
  if (mode === 'paused' || mode === 'results') view.draw(game, 0);
});
function look(dx, dy, touch = false) {
  const factor = prefs.sensitivity * (touch ? 0.00112 : 0.00044);
  game.look(dx * factor, dy * factor * (prefs.invert ? -1 : 1));
}
window.addEventListener('keydown', (e) => {
  if (mode !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape' || e.code === 'KeyP') {
    e.preventDefault();
    pause();
    return;
  }
  if (e.code === 'KeyQ') game.equip(1 - game.player.weapon);
  if (e.code === 'Digit1' || e.code === 'Digit2') game.equip(e.code === 'Digit1' ? 0 : 1);
  if (e.code === 'KeyR') game.reload();
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  keys.add(e.code);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
canvas.onwheel = (e) => {
  if (mode === 'play' && e.deltaY) game.equip(1 - game.player.weapon);
};
canvas.oncontextmenu = (e) => e.preventDefault();
window.addEventListener('mousemove', (e) => {
  if (mode === 'play' && (document.pointerLockElement || dragging)) look(e.movementX, e.movementY);
});
function joystick(e) {
  const rect = $('stick').getBoundingClientRect();
  const x = e.clientX - rect.left - rect.width / 2,
    y = e.clientY - rect.top - rect.height / 2;
  const radius = rect.width * 0.36,
    len = Math.max(radius, Math.hypot(x, y));
  stickX = x / len;
  stickY = -y / len;
  $('stick').firstElementChild.style.transform =
    'translate(' + stickX * radius + 'px,' + -stickY * radius + 'px)';
}
// Mouse events report each button even if the other button is held.
canvas.addEventListener('mousedown', (e) => {
  if (mode !== 'play' || e.sourceCapabilities?.firesTouchEvents) return;
  dragging = true;
  if (e.button === 0) firing = tap = true;
  if (e.button === 2) aiming = true;
});
window.addEventListener('mouseup', (e) => {
  if (e.sourceCapabilities?.firesTouchEvents) return;
  dragging = !!e.buttons;
  firing = !!(e.buttons & 1);
  aiming = !!(e.buttons & 2);
});
window.addEventListener('pointerdown', (e) => {
  if (mode !== 'play') return;
  const element = e.target.closest('button,#stick,canvas');
  if (!element || element.id === 'stop') return;
  if (e.pointerType === 'mouse') return;
  e.preventDefault();
  element.setPointerCapture(e.pointerId);
  const id = element.id;
  pointers.set(e.pointerId, { id, x: e.clientX, y: e.clientY });
  if (id === 'stick') joystick(e);
  if (id === 'fire') firing = tap = true;
  if (id === 'switch') game.equip(1 - game.player.weapon);
  if (id === 'jump') jump = true;
  if (id === 'reloadBtn') game.reload();
});
window.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  if (p.id === 'stick') joystick(e);
  if (p.id === 'arena' || p.id === 'fire') look(e.clientX - p.x, e.clientY - p.y, true);
  p.x = e.clientX;
  p.y = e.clientY;
});
function release(e) {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  pointers.delete(e.pointerId);
  if (p.id === 'jump') jump = false;
  if (p.id === 'fire') firing = false;
  if (p.id === 'stick') {
    stickX = stickY = 0;
    $('stick').firstElementChild.style.transform = '';
  }
}
window.addEventListener('pointerup', release);
window.addEventListener('pointercancel', release);
const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
function inputState() {
  return {
    forward: axis('KeyW', 'KeyS') + stickY,
    right: axis('KeyD', 'KeyA') + stickX,
    turn: axis('ArrowRight', 'ArrowLeft'),
    tilt: axis('ArrowDown', 'ArrowUp'),
    fire: firing || tap || keys.has('KeyF'),
    aim: aiming,
    jump: jump || keys.has('Space'),
    crouch: keys.has('KeyC'),
    sprint: keys.has('ShiftLeft') || keys.has('ShiftRight'),
  };
}

function event(type, value, extra) {
  if (type === 'sound') sound(value, extra);
  if (type === 'shot') view.shot(value, extra);
  if (type === 'spark') view.spark(value, extra);
  if (type === 'message') {
    $('notice').textContent = value;
    noticeTime = extra;
  }
}
let radarTime = 0;
function label(id, text) {
  const node = $(id);
  if (node.textContent !== String(text)) node.textContent = text;
}

function hidden(id, value) {
  const node = $(id);
  if (node.hidden !== value) node.hidden = value;
}

function trackGoal(p) {
  const target = objective(game);
  const marker = $('bearing');
  marker.toggleAttribute('hidden', !target);
  if (target) {
    const dx = target.x - p.x,
      dz = target.z - p.z;
    marker.style.transform = 'rotate(' + (Math.atan2(dx, -dz) + p.yaw) + 'rad)';
    $('goal').classList.toggle('loaded', game.carrying);
    label(
      'objective',
      (game.carrying ? 'Any EXIT' : 'Case ' + target.id) + ' • ' + Math.ceil(Math.hypot(dx, dz)) + ' m',
    );
  } else if (game.mode === 'stand') {
    label(
      'objective',
      game.intermission
        ? 'Next wave in ' + Math.ceil(game.intermission) + 's'
        : game.bots.filter((b) => !b.dead).length + ' left • 1 life',
    );
  } else {
    label('objective', game.mode === 'classic' ? 'Deathmatch • ' + loopLabel(game.loop) : 'Wage Theft');
  }
}

function hud(dt) {
  const p = game.player;
  radarTime -= dt;
  if (radarTime <= 0 || !dt) {
    drawRadar($('radar'), game);
    radarTime = prefs.low ? 0.067 : 0.033;
  }
  const stand = game.mode === 'stand';
  label('clock', clock(stand ? Math.floor(game.elapsed) : Math.ceil(game.time)));
  label(
    'score',
    stand
      ? 'Wave ' + game.wave + '/' + WAVES.length
      : game.mode === 'theft'
        ? game.delivered + '/' + CASE_COUNT + ' cases'
        : kos(game.score),
  );
  trackGoal(p);
  const report = game.mode !== 'tour' && prefs.news && bulletin(game);
  hidden('bulletin', !report || !!p.dead);
  if (report) {
    label('station', report[0]);
    label('dispatch', report[1]);
  }
  label('hp', p.hp);
  if ($('meter').value !== p.hp) $('meter').value = p.hp;
  label('rounds', p.ammo);
  label('capacity', '/ ' + WEAPONS[p.weapon].capacity);
  label('gunName', WEAPONS[p.weapon].name);
  $('hit').style.opacity = p.hit * 8;
  $('damage').style.opacity = p.dead ? 0.6 : p.damage * 1.6;
  hidden('crosshair', !!p.dead);
  label('zone', district(p));
  $('crosshair').style.setProperty('--gap', (p.zoom > 0.8 ? 2 : 4) + p.spread * 330 + 'px');
  $('direction').style.opacity = p.dead ? 0 : p.damage * 3;
  $('direction').style.transform = 'rotate(' + (p.incoming + p.yaw || 0) + 'rad)';
  $('notice').classList.toggle('down', !!p.dead);
  label(
    'prompt',
    p.dead && !stand ? 'Memory wipe • ' + Math.ceil(p.dead) + 's  /  −$25' : p.reload ? 'Reloading…' : '',
  );
  noticeTime -= dt;
  hidden('notice', noticeTime <= 0);
}

function finish() {
  mode = 'results';
  mix();
  document.exitPointerLock?.();
  resetInput();
  sound('end');
  const record = updateRecord(prefs, game);
  save();
  const stand = game.mode === 'stand',
    theft = game.mode === 'theft';
  titles.results = stand
    ? game.won
      ? 'Board removed'
      : 'You’re fired'
    : theft
      ? game.won
        ? 'Clean getaway'
        : 'Time’s up'
      : 'Payday!';
  label(
    'total',
    theft
      ? resultLabel(game.mode, game.delivered)
      : stand && game.won
        ? '5 waves cleared'
        : stand
          ? 'Wave ' + game.wave + ' / ' + WAVES.length
          : kos(game.score),
  );
  const gross = theft ? game.delivered * 500 : game.score * 10;
  const fees = game.deaths * (stand ? 85 : 25);
  label('earnings', theft ? 'Stolen payroll' : 'Knockout bonus');
  label('expenses', stand ? 'Body disposal' : 'Respawn fees');
  label('gross', '$' + gross);
  label('fees', (fees ? '−' : '') + '$' + fees);
  hidden('storeRow', !game.purchases);
  label('purchases', '−$' + game.purchases);
  const net = gross - fees - game.purchases;
  label('net', (net >= 0 ? '$' : '−$') + Math.abs(net));
  label(
    'audit',
    MODES[game.mode].name + '  ·  ' + clock(Math.ceil(game.elapsed)) + '  ·  ' + loopLabel(game.loop),
  );
  label('verdict', verdict(game, net));
  label(
    'summary',
    (record ? 'New best!  ' : '') +
      (stand || theft ? kos(game.score) + ' • ' : '') +
      game.headshots +
      ' headshot' +
      (game.headshots === 1 ? '' : 's') +
      (stand ? '' : ' • ' + game.deaths + ' death' + (game.deaths === 1 ? '' : 's')),
  );
  show('results');
}
let frameId;
function frame(now) {
  if (mode !== 'play') return;
  const dt = Math.max(0, Math.min(0.25, (now - last) / 1000));
  last = now;
  const input = inputState();
  const steps = Math.max(1, Math.ceil(dt * 90));
  for (let i = 0; i < steps && !game.finished; i++) game.step(dt / steps, input);
  tap = false;
  view.draw(game, dt);
  hud(dt);
  if (game.finished) finish();
  else frameId = requestAnimationFrame(frame);
}

function run(selected = prefs.mode) {
  audio.unlock();
  try {
    view ??= new View(canvas, prefs.low);
  } catch (e) {
    console.error(e);
    $('error').textContent =
      'The arena needs WebGL 2. Try enabling hardware acceleration or opening the game in another browser.';
    show('error');
    return;
  }
  if (mode !== 'paused') {
    view.clear();
    if (selected !== 'tour') {
      prefs.loops = Number.isSafeInteger(prefs.loops) ? prefs.loops + 1 : 1;
      save();
    }
    game = new Match(event, prefs.loops || 1, selected);
    $('hud').classList.toggle('tour', selected === 'tour');
    $('goal').classList.remove('loaded');
    $('goal').classList.toggle('case', game.mode === 'theft');
  }
  dialog.close();
  $('menu').hidden = true;
  canvas.hidden = $('hud').hidden = false;
  mode = 'play';
  mix();
  resetInput();
  if (!matchMedia('(pointer:coarse)').matches && canvas.requestPointerLock) {
    try {
      canvas.requestPointerLock()?.catch(() => {});
    } catch {}
  }
  last = performance.now();
  frame(last);
}
for (const id of ['start', 'again', 'resume']) $(id).onclick = () => run();
$('tour').onclick = () => run('tour');
