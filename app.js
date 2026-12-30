'use strict';

const get = id => document.getElementById(id);
const stage = get('stage');
let scene = get('scene');
const sim = new Simulation();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let render;
function initializeView() {
  try {
    render = createRenderer(scene);
  } catch (error) {
    console.warn('Using the software renderer',error);
    const fresh = scene.cloneNode();
    scene.replaceWith(fresh);
    scene = fresh;
    render = canvasRenderer(scene);
  }
  scene.onwebglcontextlost = event => event.preventDefault();
  scene.onwebglcontextrestored = () => { initializeView(); dirty = true };
}
initializeView();

let scale, originX, originY, maxX, maxY, cssSize;
let dirty = true;
let quality = 1;
function layout() {
  const width = stage.clientWidth, height = stage.clientHeight;
  scale = Math.max(1,Math.min(height/3.44,width/3.55));
  originX = width/2;
  originY = height/2 - Math.min(0.13*scale,16);
  maxX = Math.max(0.22, width/(2*scale)-1.75);
  maxY = Math.max(0.18, height/(2*scale)-1.5);
  // Keep the drawing buffer stable throughout a drag. Leave room for
  // perspective at the extreme positions and all possible orientations.
  cssSize = Math.ceil(scale*(3.64 + 0.19*Math.hypot(maxX,maxY)));
  scene.style.width = scene.style.height = cssSize+'px';
  get('shadow').style.width = scale*3.1+'px';
  get('shadow').style.height = scale*.32+'px';
  dirty = true;
}
new ResizeObserver(layout).observe(stage);
layout();

function draw() {
  const x = originX + sim.center[0]*scale;
  const y = originY - sim.center[1]*scale;
  const density = sim.paused && !sim.inMotion ? 1 : quality;
  const pixels = Math.round(Math.min(cssSize*Math.min(devicePixelRatio*1.35,2.1),1440)*density);
  if (scene.width !== pixels || scene.height !== pixels) {
    scene.width = scene.height = pixels;
  }
  scene.style.left = x-cssSize/2+'px';
  scene.style.top = y-cssSize/2+'px';
  get('shadow').style.left = x+'px';
  get('shadow').style.top = originY + scale*1.57+'px';
  get('shadow').style.opacity = clamp(1-sim.center[1],0,1);
  render(sim,pixels*scale/cssSize);
  dirty = false;
}

let lastTime = 0, accumulated = 0, windowStart = 0, frames = 0;
function frame(now) {
  const dt = lastTime ? Math.min((now-lastTime)/1000,0.06) : 0;
  lastTime = now;
  const active = !sim.paused || sim.inMotion;
  if (active) {
    accumulated += dt;
    while (accumulated >= STEP) {
      sim.step(STEP);
      accumulated -= STEP;
      dirty = true;
    }
  }
  // Trade a little pixel density for smooth motion on slower graphics hardware.
  if (active && !document.hidden) {
    if (!windowStart) windowStart = now;
    frames++;
    if (now-windowStart > 1000) {
      const rate = frames*1000/(now-windowStart);
      if (rate < 40) quality = Math.max(0.54,quality*0.83);
      if (rate > 57) quality = Math.min(1,quality+0.04);
      frames = 0;
      windowStart = now;
    }
  } else {
    frames = windowStart = 0;
  }
  if (dirty) draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

const pointers = new Map();
function centroid() {
  const p = [0,0,0];
  for (const point of pointers.values()) addScaled(p,point,1/pointers.size);
  return p;
}
function moveBy(dx,dy) {
  sim.target[0] = clamp(sim.target[0]+dx/scale,-maxX,maxX);
  sim.target[1] = clamp(sim.target[1]-dy/scale,-maxY,maxY);
}
function setMoving(moving) {
  sim.moving = moving;
  stage.classList.toggle('moving',moving);
  if (!moving) sim.target = [0,0,0];
}
function rotateBy(dx,dy) {
  sim.turn[0] += dy/scale;
  sim.turn[1] += dx/scale;
}
stage.oncontextmenu = event => event.preventDefault();
stage.onpointerdown = event => {
  if (event.button !== 0 && event.button !== 2) return;
  stage.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId,[event.clientX,event.clientY,0]);
  setMoving(pointers.size > 1 || event.shiftKey || event.button === 2);
  sim.spin.fill(0);
  sim.turn.fill(0);
};
stage.onpointermove = event => {
  if (!pointers.has(event.pointerId)) return;
  const start = centroid();
  pointers.set(event.pointerId,[event.clientX,event.clientY,0]);
  const [dx,dy] = sub(centroid(),start);
  if (sim.moving) moveBy(dx,dy);
  else rotateBy(dx,dy);
};
stage.onlostpointercapture = event => {
  pointers.delete(event.pointerId);
  if (!pointers.size && !sim.moving && !sim.paused) {
    // Let a quick flick coast. Slow drags stop almost exactly on release.
    addScaled(sim.turn,sim.spin,0.07);
  }
  if (pointers.size < 2) setMoving(false);
};
stage.ondblclick = () => shake();

function setPaused(paused) {
  sim.paused = paused;
  const name = paused ? 'Play' : 'Pause';
  get('play').classList.toggle('paused',paused);
  get('play').setAttribute('aria-label',name);
  get('play').title = name+' (Space)';
  dirty = true;
}
function updateCount() {
  get('count').value = sim.balls.length;
  get('less').disabled = sim.balls.length <= 1;
  get('more').disabled = sim.balls.length >= MAX_BALLS;
  dirty = true;
}
function updateGravity() {
  const input = get('gravity');
  sim.gravity = input.valueAsNumber;
  input.style.setProperty('--fill',sim.gravity*50+'%');
  input.setAttribute('aria-valuetext',sim.gravity.toFixed(1)+' g');
  get('reading').value = sim.gravity.toFixed(1)+'g';
}
function reset() {
  sim.reset();
  setMoving(false);
  get('gravity').value = 1;
  updateGravity();
  updateCount();
  setPaused(reducedMotion.matches);
}
let shakeTimeout;
function shake() {
  sim.shake();
  setPaused(false);
  get('shake').classList.add('active');
  clearTimeout(shakeTimeout);
  shakeTimeout = setTimeout(() => get('shake').classList.remove('active'),350);
}
get('play').onclick = () => setPaused(!sim.paused);
get('reset').onclick = reset;
get('shake').onclick = shake;
get('gravity').oninput = updateGravity;
get('more').onclick = () => { sim.addBall(); updateCount() };
get('less').onclick = () => { if (sim.balls.length > 1) sim.balls.pop(); updateCount() };
reset();

window.addEventListener('keydown',event => {
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  const key = event.key.toLowerCase();
  if (key === ' ' && event.target instanceof HTMLButtonElement) return;
  if (key.startsWith('arrow') && event.target === get('gravity')) return;
  const dirs = {arrowleft:[-1,0], arrowright:[1,0], arrowup:[0,-1], arrowdown:[0,1]};
  if (Object.hasOwn(dirs,key)) {
    const [dx,dy] = dirs[key].map(x => x*scale*.18);
    if (event.shiftKey) { setMoving(true); moveBy(dx,dy) }
    else rotateBy(dx,dy);
  } else if (key === ' ' && !event.repeat) setPaused(!sim.paused);
  else if (key === 'r') reset();
  else if (key === 's') shake();
  else return;
  event.preventDefault();
});
window.addEventListener('keyup',event => {
  if (!pointers.size && (event.key.startsWith('Arrow') || event.key === 'Shift')) setMoving(false);
});
window.addEventListener('blur',() => {
  pointers.clear();
  setMoving(false);
});

const fullscreen = get('fullscreen');
fullscreen.hidden = !document.fullscreenEnabled;
fullscreen.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    fullscreen.hidden = true;
  }
};
document.onfullscreenchange = () => {
  fullscreen.setAttribute('aria-pressed',!!document.fullscreenElement);
  fullscreen.title = document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen';
};

// Short, quiet impact sounds are synthesized only after opting in.
const sound = get('sound');
let audio, lastImpact = 0;
function impact(speed,b) {
  if (speed < 1.1 || document.hidden || audio.currentTime-lastImpact < .065) return;
  const now = lastImpact = audio.currentTime;
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.frequency.setValueAtTime(58/b.r,now);
  osc.frequency.exponentialRampToValueAtTime(21/b.r,now+.07);
  gain.gain.setValueAtTime(.001,now);
  gain.gain.exponentialRampToValueAtTime(Math.min(.06,.012*speed),now+.002);
  gain.gain.exponentialRampToValueAtTime(.0001,now+.105);
  osc.connect(gain).connect(audio.destination);
  osc.start(now);
  osc.stop(now+.11);
}
sound.hidden = !window.AudioContext;
sound.onclick = () => {
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
  sim.impact = sim.impact ? null : impact;
  sound.setAttribute('aria-pressed',!!sim.impact);
  sound.title = sim.impact ? 'Turn sound off' : 'Turn sound on';
};
