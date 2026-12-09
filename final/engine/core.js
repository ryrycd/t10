// core.js: Team 10 final screen show. Cue controller, scene loader with fallbacks, clock, keys, status panel.
// Scenes follow the contract in MASTER_PROMPT section 7 (see README_ENGINE.md). Nothing a scene does may stop the show.
import * as THREE from './vendor/three.module.js';
import { CUES, STATES, SLOTS, CUE_DEFAULTS } from './manifest.js';
import * as tokens from './tokens.js';
import { createFX } from './fx.js';
import { createHud } from './hud.js';
import { createAudio } from './audio.js';
import { createLiveCamera } from './live-camera.js';
import { loadFonts, FONT_STATUS } from './fonts.js';
import placeholderScene from '../scenes/_placeholder.js';

const { PAL, FONT, W, H } = tokens;
const qs = new URLSearchParams(location.search);
const SHOT = qs.get('shot');                       // ?shot=S8B&t=4.5[&m=0.3] : pinned frame for screenshots
const SHOT_T = +(qs.get('t') ?? 0);
const FORCE_M = qs.has('m') ? +qs.get('m') : null; // force memory 0..1 (any mode)
const BREAK = (qs.get('break') || '').split(',').filter(Boolean);
const RATE = +(qs.get('rate') || 1);               // cue clock speed (selftest uses >1)
const SELFTEST = qs.has('selftest');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = {
  linear: t => clamp(t), inOut: t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
  out: t => 1 - Math.pow(1 - clamp(t), 3), in: t => Math.pow(clamp(t), 3),
  outBack: (t, s = 1.70158) => { t = clamp(t) - 1; return 1 + t * t * ((s + 1) * t + s); },
  spring: (t, w = 14) => { t = Math.max(0, t); return 1 - (1 + w * t) * Math.exp(-w * t); },
  seg: (t, a, b, f) => (f || ease.inOut)((t - a) / (b - a)),
};
function rng(seed = 1) { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

// ---------------------------------------------------------------- DOM / stage
const stage = document.getElementById('stage');
const domLayer = document.getElementById('scene-dom');
const panelEl = document.getElementById('panel');
const blackEl = document.getElementById('black');
const startEl = document.getElementById('start');
const gotoEl = document.getElementById('goto');
let stageScale = 1;
function fit() {
  stageScale = Math.min(innerWidth / W, innerHeight / H);
  stage.style.transform = `translate(${(innerWidth - W * stageScale) / 2}px,${(innerHeight - H * stageScale) / 2}px) scale(${stageScale})`;
}
addEventListener('resize', fit); fit();

// ---------------------------------------------------------------- log
const errors = [];
function logErr(where, e) {
  const msg = `${new Date().toTimeString().slice(0, 8)} ${where}: ${(e && (e.message || e)) || e}`;
  errors.push(msg); if (errors.length > 40) errors.shift();
  console.warn('[show]', msg);            // warn, not error: a handled failure is not a console error
  drawPanel(true);
}

// ---------------------------------------------------------------- renderer + 2D layer
let renderer = null;
const glCanvas = document.getElementById('gl');
try {
  renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 1);
} catch (e) { renderer = null; logErr('WebGL', e); }
const fx = renderer ? createFX(renderer, { W, H }) : null;
const c2d = document.createElement('canvas'); c2d.width = W; c2d.height = H; c2d.id = 'c2d';
const g2d = c2d.getContext('2d');
const tex2d = new THREE.CanvasTexture(c2d); tex2d.colorSpace = THREE.SRGBColorSpace; tex2d.minFilter = THREE.LinearFilter; tex2d.generateMipmaps = false;
const ovScene = new THREE.Scene(), ovCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const ovMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: tex2d, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
ovMesh.frustumCulled = false; ovScene.add(ovMesh);
if (!renderer) { c2d.style.cssText = 'position:absolute;left:0;top:0;width:1920px;height:1080px'; stage.insertBefore(c2d, domLayer); }
let used2D = null;  // null | 'over' | 'under' this frame

// ---------------------------------------------------------------- services
const hud = createHud(stage, { rate: RATE, stageScale: () => stageScale });
hud.setRate(RATE);
const audio = createAudio({ base: 'assets/audio/' });
const liveCamera = createLiveCamera({ disabled: qs.get('cam') === '0' || !!SHOT });
let toyImpl = null, toyStatus = 'stub (engine/toy.js not loaded yet)';
const toy = {
  make(name, outfit, o) {
    try { if (toyImpl) { const r = toyImpl(name, outfit, o); if (r) return r; } } catch (e) { logErr('toy.make ' + name, e); }
    // stub: an empty Group that also answers the toy API (so scenes never crash while engine/toy.js is missing or broken)
    const g = new THREE.Group(); g.name = 'toy-stub-' + name; g.group = g;
    const self = () => g;
    for (const k of ['setPose', 'squash', 'tilt', 'sticker', 'look', 'setOutfit', 'update', 'shake', 'idle', 'setLit', 'hold', 'blink']) g[k] = self;
    g.dispose = () => { g.parent && g.parent.remove(g); };
    return g;
  },
  get status() { return toyStatus; },
  module: null,     // the engine/toy.js module (POSES, TEAM, OUTFITS ...)
  kit: null,        // the kit made by makeToyKit: kit.props.*, kit.faceReady, kit.setLit ...
};
const texCache = new Map();
const texLoader = new THREE.TextureLoader();
function loadTexture(url) {
  if (texCache.has(url)) return texCache.get(url);
  const p = new Promise((res, rej) => texLoader.load(url, tx => { tx.colorSpace = THREE.SRGBColorSpace; res(tx); }, undefined, e => rej(new Error('texture ' + url))));
  texCache.set(url, p); return p;
}
const assets = {
  photos: Object.fromEntries(SLOTS.map(s => [s.slot, s.photo ? 'assets/photos/' + s.photo : null])),
  photo: p => 'assets/photos/' + p,
  face: name => 'assets/faces/' + name,
  audio: n => 'assets/audio/' + n,
  data: {},
  cards: {},   // engine-rendered snapshot canvases: leaderboard (P02), reiss (P07)
};

// ---------------------------------------------------------------- ctx
const ctx = {
  THREE, W, H, PAL, FONT, tokens, ease, renderer, fx, hud, audio, liveCamera, toy, assets, loadTexture,
  scene: new THREE.Scene(), camera: null, dom: domLayer, cue: null, t: 0, holdT: 0, state: {},
  isShot: !!SHOT, params: qs, placeholderReason: '',
  get data() { return assets.data; },
  get toyKit() { return toy.kit; },    // the makeToyKit() instance (props, faceReady, setLit); null until engine/toy.js loads
  rng: (seed) => rng(seed),
  get2D(o = {}) { used2D = o.under ? 'under' : 'over'; return g2d; },
  log: (m) => logErr('scene', m),
  get memory() { return fx ? fx.memory : 1; },
  get lit() { return fx ? fx.lit : true; },
};
function freshCamera() { const c = new THREE.PerspectiveCamera(40, W / H, 0.1, 2000); c.position.set(0, 0, 10); c.lookAt(0, 0, 0); return c; }
ctx.camera = freshCamera();

// ---------------------------------------------------------------- scene registry
const ENTRIES = CUES.map(c => ({ ...CUE_DEFAULTS, ...c, kind: 'cue' }));
const STATE_ENTRIES = Object.fromEntries(Object.entries(STATES).map(([k, s]) => [k, { ...CUE_DEFAULTS, ...s, kind: 'state' }]));
const files = {};   // file -> {status, mod, err}
async function importScene(file) {
  if (files[file]) return files[file];
  const rec = files[file] = { status: 'loading', mod: null, err: null };
  try {
    const m = await import('../' + file);
    rec.mod = m.default || m; rec.status = 'ok';
    if (!rec.mod || typeof rec.mod.update !== 'function') { rec.status = 'invalid'; rec.err = 'no default export with update(t, ctx)'; }
  } catch (e) {
    rec.err = e && e.message || String(e);
    rec.status = (e instanceof SyntaxError || /SyntaxError|Unexpected|is not defined|does not provide/i.test(rec.err)) ? 'error' : 'missing';
  }
  return rec;
}
async function loadAllScenes() {
  const all = [...ENTRIES, ...Object.values(STATE_ENTRIES)];
  const uniq = [...new Set(all.map(e => e.file).filter(Boolean))];
  await Promise.all(uniq.map(importScene));
  // load() hooks, with a timeout each, never blocking the show
  await Promise.all(uniq.map(async f => {
    const r = files[f]; if (r.status !== 'ok' || typeof r.mod.load !== 'function') return;
    try { await Promise.race([Promise.resolve(r.mod.load(ctx)), new Promise((_, rej) => setTimeout(() => rej(new Error('load() timed out after 12 s')), 12000))]); }
    catch (e) { r.status = 'load-error'; r.err = e && e.message || String(e); logErr('load ' + f, e); }
  }));
  for (const f of uniq) if (files[f].status !== 'ok' && files[f].status !== 'missing') logErr('scene ' + f, files[f].status + ': ' + files[f].err);
}
async function loadToy() {
  // engine/toy.js (built by the toy lane) exports makeToyKit(opts) -> kit with kit.make(name, outfit, opts), kit.faceReady, kit.props.
  // Older/other shapes (a plain make() export) are accepted too. Any failure keeps the stub (empty Group).
  try {
    const m = await import('./toy.js');
    toy.module = m;
    const factory = m.makeToyKit || (typeof m.default === 'function' ? m.default : null);
    let kit = null;
    if (factory) {
      kit = factory({ THREE, renderer, faceBase: 'assets/faces/', lit: true });
      if (kit && kit.faceReady) await Promise.race([kit.faceReady, new Promise(r => setTimeout(r, 8000))]).catch(() => {});
    } else if (m.default && typeof m.default.make === 'function') kit = m.default;
    else if (typeof m.make === 'function') kit = m;
    if (kit && typeof kit.make === 'function') { toyImpl = (a, b, o) => kit.make(a, b, o); toy.kit = kit; toyStatus = 'engine/toy.js loaded'; }
    else toyStatus = 'engine/toy.js loaded but has no make()';
  } catch (e) { toyStatus = 'stub (engine/toy.js: ' + ((e && e.message) || String(e)).slice(0, 80) + ')'; }
}

// ---------------------------------------------------------------- engine-made snapshot cards (P02 leaderboard, P07 Reiss)
function cardCanvas() { const c = document.createElement('canvas'); c.width = c.height = 512; return c; }
function drawLeaderboardCard(sheet) {
  const c = cardCanvas(), g = c.getContext('2d');
  g.fillStyle = '#f3efe4'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#1b1b1d'; g.font = `400 46px ${FONT.head}`; g.fillText('TEAM POINTS · SEPT 17', 26, 62);
  const rows = Object.entries(sheet.scores).sort((a, b) => b[1] - a[1]);
  rows.forEach(([team, pts], i) => {
    const y = 86 + i * 34, me = team === 'Team 10';
    if (me) { g.fillStyle = PAL.red; g.fillRect(14, y - 2, 484, 34); }
    g.fillStyle = me ? '#fff' : '#2a2a2c'; g.font = `700 24px ${FONT.mono}`;
    g.fillText(String(i + 1).padStart(2, ' ') + '  ' + team.toUpperCase(), 26, y + 24);
    g.textAlign = 'right'; g.fillText(pts.toLocaleString('en-US'), 486, y + 24); g.textAlign = 'left';
  });
  return c;
}
function drawReissCard() {
  const c = cardCanvas(), g = c.getContext('2d');
  g.fillStyle = '#121418'; g.fillRect(0, 0, 512, 512);
  g.save(); g.translate(256, 160); g.rotate(-0.08);
  g.strokeStyle = PAL.red; g.lineWidth = 10; g.strokeRect(-190, -70, 380, 140);
  g.fillStyle = PAL.red; g.font = `400 120px ${FONT.head}`; g.textAlign = 'center'; g.fillText('BROKEN', 0, 44); g.restore();
  g.fillStyle = '#fff'; g.font = `400 80px ${FONT.head}`; g.textAlign = 'center'; g.fillText('↓', 256, 300);
  g.save(); g.translate(256, 400); g.rotate(0.06);
  g.strokeStyle = '#3FBF6A'; g.lineWidth = 10; g.strokeRect(-210, -70, 420, 140);
  g.fillStyle = '#3FBF6A'; g.font = `400 112px ${FONT.head}`; g.fillText('LOVED IT', 0, 42); g.restore();
  return c;
}

// ---------------------------------------------------------------- cue state
let idx = -1;                 // index into ENTRIES; -1 = standby (black, before cue 1)
let cur = null;               // running: {entry, rec, impl, mode, t0, flags}
let black = false, panelOn = ['1', 'true', ''].includes(qs.get('hud') ?? 'x') || ['1', 'true', ''].includes(qs.get('panel') ?? 'x'), started = false;
let pinnedT = SHOT ? SHOT_T : null;
const nowS = () => performance.now() / 1000;
function cueTime() { return pinnedT != null ? pinnedT : (cur ? (nowS() - cur.t0) * RATE : 0); }

function hudBaseline(entry) {
  if (entry.hudFull || (entry.cue >= 17)) return 'all';
  return SLOTS.filter(s => s.cue < entry.cue).map(s => s.slot);
}
// merged settings: manifest entry, overridden by keys the scene module exports
function settings(entry, mod) {
  const s = { ...entry };
  if (mod) {
    for (const k of ['duration', 'developAt', 'memAt', 'then', 'autoHud', 'autoSfx', 'autoFx', 'video', 'blankAt', 'snapAt', 'keepLoops', 'transitionIn']) if (mod[k] !== undefined) s[k] = mod[k];
    if (mod.memoryStart !== undefined || mod.memoryEnd !== undefined) s.mem = [mod.memoryStart ?? entry.mem[0], mod.memoryEnd ?? entry.mem[1]];
  }
  if (s.autoHud === undefined) s.autoHud = true;
  return s;
}

function disposeCurrent() {
  if (!cur) return;
  try { cur.impl && cur.impl.dispose && cur.impl.dispose(ctx); } catch (e) { logErr('dispose ' + cur.entry.id, e); }
  try { ctx.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } catch (e) {}
  if (cur.video) { try { cur.video.pause(); cur.video.removeAttribute('src'); cur.video.load(); } catch (e) {} }
  cur = null;
}
function resetStageForScene() {
  ctx.scene = new THREE.Scene(); ctx.camera = freshCamera(); ctx.state = {}; ctx.holdT = 0;
  domLayer.innerHTML = ''; domLayer.style.cssText = '';
  g2d.setTransform(1, 0, 0, 1, 0, 0); g2d.globalAlpha = 1; g2d.globalCompositeOperation = 'source-over'; g2d.filter = 'none'; g2d.clearRect(0, 0, W, H);
}
// mode: 'scene' -> 'fallback' -> 'placeholder' -> 'black'
function pickImpl(rec, entry, prefer) {
  if (prefer === 'scene' && rec && rec.status === 'ok') {
    let impl = rec.mod;
    if (BREAK.includes(entry.id)) {
      const real = impl;
      impl = Object.assign(Object.create(real), { update() { throw new Error('forced break (?break=' + entry.id + ')'); } });
    }
    return { impl, mode: 'scene' };
  }
  if ((prefer === 'scene' || prefer === 'fallback') && rec && rec.status === 'ok' && rec.mod.fallback && typeof rec.mod.fallback.update === 'function')
    return { impl: rec.mod.fallback, mode: 'fallback' };
  if (prefer !== 'black') return { impl: placeholderScene, mode: 'placeholder' };
  return { impl: { update() {} }, mode: 'black' };
}
function placeholderWhy(rec, entry) {
  if (!rec) return 'no file';
  if (rec.status === 'missing') return 'scene file missing';
  if (rec.status !== 'ok') return 'scene ' + rec.status;
  return 'fallback';
}
function startImpl(prefer, at) {
  const { entry, rec } = cur;
  const pick = pickImpl(rec, entry, prefer);
  cur.impl = pick.impl; cur.mode = pick.mode;
  ctx.placeholderReason = pick.mode === 'placeholder' ? placeholderWhy(rec, entry) : '';
  resetStageForScene();
  try { cur.impl.setup && cur.impl.setup(ctx); }
  catch (e) { logErr(`${entry.id} ${cur.mode}.setup`, e); return failOver(); }
}
function failOver() {
  const next = { scene: 'fallback', fallback: 'placeholder', placeholder: 'black', black: 'black' }[cur.mode];
  try { cur.impl.dispose && cur.impl.dispose(ctx); } catch (e) {}
  if (cur.mode === 'black') return;
  startImpl(next === 'fallback' ? 'fallback' : next);
}

// Start entry. opts: {at: seconds already elapsed, silent: no sounds / no develop pops}
function run(entry, opts = {}) {
  if (fx && cur && renderer) { try { fx.capturePrev(); } catch (e) {} }
  disposeCurrent();
  if (fx) fx._resetCue();
  hud.resetCue();
  const rec = entry.file ? files[entry.file] : null;
  const mod = rec && rec.status === 'ok' ? rec.mod : null;
  const s = settings(entry, mod);
  cur = { entry: s, rec, impl: null, mode: '', t0: nowS() - (opts.at || 0) / RATE, flags: {}, silent: !!opts.silent, hudManual: false };
  ctx.cue = s; ctx.t = opts.at || 0;
  // HUD baseline for this cue (instant), visibility
  hud.setState(hudBaseline(s));
  if (s.hud === 'hide') hud.hide(); else hud.show();
  hud.expand(s.hud === 'expand');
  if (s.soundOnly && entry.kind === 'cue') {/* sound-only cue keeps the black screen */ }
  try { audio.stopLoopsExcept && audio.stopLoopsExcept(opts.silent ? [] : (s.keepLoops || [])); } catch (e) {}
  if (!opts.silent && s.sound) { try { audio.play(s.sound); } catch (e) { logErr('audio ' + s.sound, e); } }
  if (s.video) setupVideo(s);
  else startImpl('scene');
  drawPanel(true);
}
function setupVideo(s) {
  const v = document.createElement('video'); v.src = s.video; v.muted = false; v.playsInline = true; v.preload = 'auto';
  cur.video = v; cur.impl = { update(t, c) { const g = c.get2D(); try { if (Math.abs(v.currentTime - t) > 0.25 && pinnedT == null) v.currentTime = t; if (pinnedT != null) v.currentTime = t; g.drawImage(v, 0, 0, W, H); } catch (e) {} } };
  cur.mode = 'video'; resetStageForScene();
  v.addEventListener('error', () => { logErr(s.id + ' video', 'cannot play ' + s.video); startImpl('scene'); }, { once: true });
  if (pinnedT == null) v.play().catch(() => {});
}
function goCue(i, opts = {}) {
  i = Math.max(0, Math.min(ENTRIES.length - 1, i));
  idx = i; run(ENTRIES[i], opts);
}
function enterState(id) {
  const e = STATE_ENTRIES[id]; if (!e) return;
  run({ ...e, cue: cur ? cur.entry.cue : 2 }, { silent: false });
  cur.isState = true;
}
function next() {
  if (idx >= ENTRIES.length - 1) return;
  goCue(idx + 1);
}
function back() {
  if (idx <= 0) { standby(); return; }
  const e = ENTRIES[idx - 1];
  goCue(idx - 1, { silent: true, at: 9999 });   // previous cue shown at its hold frame, no sounds (cue 2 then drops into S3 by itself)
}
function replay() { if (idx >= 0) goCue(idx); }
function standby() { disposeCurrent(); idx = -1; resetStageForScene(); hud.hide(); hud.setState('all'); drawPanel(true); }

// ---------------------------------------------------------------- per-frame automation (default behaviour; scenes can opt out)
function automate(t) {
  const s = cur.entry, f = cur.flags;
  // memory ramp
  if (fx && s.mem) {
    const [a, b] = s.memAt || (s.develop && s.developAt != null ? [s.developAt, s.developAt + 1.8] : [0, s.duration || 1]);
    fx._auto(lerp(s.mem[0], s.mem[1], ease.inOut((t - a) / Math.max(0.001, b - a))));
  }
  if (s.autoHud !== false) {
    if (s.develop && s.developAt != null && t >= s.developAt && !f.dev) { f.dev = true; hud.develop(s.develop, { at: t - s.developAt, silent: cur.silent || t - s.developAt > 0.2 }); }
    if (s.blankAt != null && t >= s.blankAt && !f.blank) { f.blank = true; hud.blankAll({ at: t - s.blankAt, silent: cur.silent || t - s.blankAt > 0.2 }); }
    if (s.cue === 16 && s.developAt != null && t >= s.developAt && !f.wave) { f.wave = true; hud.fillAll({ at: t - s.developAt, silent: cur.silent }); }
    if (s.hudHideAt != null && t >= s.hudHideAt && !f.hhide) { f.hhide = true; hud.hide(); }
  }
  if (fx && s.snapAt != null && t >= s.snapAt && (cur.mode !== 'scene' || s.autoFx)) fx.snap({ start: s.snapAt });
  if (!cur.silent && pinnedT == null && s.sfx && s.sfx.length && (cur.mode !== 'scene' || s.autoSfx)) {
    f.sfx = f.sfx || 0;
    while (f.sfx < s.sfx.length && t >= s.sfx[f.sfx][0]) { const [at, name, o] = s.sfx[f.sfx++]; if (t - at < 0.5) { try { audio.play(name, o || {}); } catch (e) {} } }
  }
  if (fx && s.hud === 'hide' && s.id.startsWith('S12') && cur.mode !== 'scene') fx.fade = 1;
  if (fx && s.transitionIn > 0) fx.prevMix = 1 - ease.inOut(t / s.transitionIn);
  if (s.then && !cur.isState && t > s.duration && pinnedT == null) enterState(s.then);
  if (!cur.hudManual) hud.setMemory(Math.round((fx ? fx.memory : 1) * 100));
}
// scenes calling hud.setMemory take over the meter for the cue
const _hudSetMemory = hud.setMemory;
hud.setMemory = function (pct, o) { if (cur && automating === false) cur.hudManual = true; return _hudSetMemory(pct, o); };
let automating = false;

// ---------------------------------------------------------------- frame
let frames = 0, fps = 0, fpsT = performance.now(), lastFrameMs = 0;
function frame() {
  const t0 = performance.now();
  used2D = null;
  let t = cueTime();
  if (cur) {
    ctx.t = t;
    if (fx) fx._setNow(t);
    automating = true; try { automate(t); } catch (e) { logErr('automate', e); } automating = false;
    if (fx && FORCE_M != null) fx.setMemory(FORCE_M);
    const dur = cur.entry.duration || 6;
    const tq = fx ? fx.quantize(t) : t;
    try {
      if (cur.impl.hold && t > dur) { cur.impl.update(dur, ctx); ctx.holdT = t - dur; cur.impl.hold(ctx); }
      else cur.impl.update(tq, ctx);
    } catch (e) {
      logErr(`${cur.entry.id} ${cur.mode}.update`, e);
      failOver();
      try { cur.impl.update(tq, ctx); } catch (e2) { logErr(`${cur.entry.id} ${cur.mode}.update`, e2); failOver(); }
    }
  }
  if (renderer) {
    if (used2D) tex2d.needsUpdate = true;
    const ov = used2D ? { scene: ovScene, camera: ovCam } : null;
    try {
      if (used2D === 'under') { fx.render(ovScene, ovCam, { scene: ctx.scene, camera: ctx.camera }, t); }
      else fx.render(cur ? ctx.scene : null, cur ? ctx.camera : null, ov, t);
    } catch (e) { logErr('render', e); }
    if (!cur) { renderer.setRenderTarget(null); renderer.setClearColor(0, 1); renderer.clear(); }
  }
  hud.tick(performance.now());
  frames++; lastFrameMs = performance.now() - t0;
  const n = performance.now(); if (n - fpsT >= 1000) { fps = frames * 1000 / (n - fpsT); frames = 0; fpsT = n; drawPanel(); }
}
function loop() { frame(); requestAnimationFrame(loop); }

// ---------------------------------------------------------------- panel
let panelLast = 0;
function drawPanel(force) {
  panelEl.style.display = panelOn ? 'block' : 'none';
  if (!panelOn) return;
  const n = performance.now(); if (!force && n - panelLast < 200) return; panelLast = n;
  const lines = [];
  const curId = cur ? cur.entry.id : '-';
  lines.push(`<b>TEAM 10 SHOW</b>  cue ${idx < 0 ? 'STANDBY' : ENTRIES[idx].cue + '/21'} · ${curId} ${cur ? '(' + cur.mode + ')' : ''} · t ${cueTime().toFixed(1)}s`);
  lines.push(`memory ${fx ? Math.round(fx.memory * 100) : '-'}% ${fx && fx.lit ? 'LIT' : 'flat'} · fps ${fps.toFixed(0)} (frame ${lastFrameMs.toFixed(1)} ms) · ${black ? 'BLACK ON' : ''}`);
  lines.push(`audio: ${audio.status} · vol ${Math.round(audio.volume * 100)}%`);
  lines.push(`camera: ${liveCamera.status}`);
  lines.push(`toy: ${toy.status} · fonts: ${FONT_STATUS.loaded.length} ok${FONT_STATUS.failed.length ? ', ' + FONT_STATUS.failed.length + ' failed' : ''}`);
  lines.push('');
  const rows = [...ENTRIES.slice(0, 2), { ...STATE_ENTRIES.S3, cue: '·' }, ...ENTRIES.slice(2)];
  for (const e of rows) {
    const r = e.file ? files[e.file] : null, st = r ? r.status : '-';
    const mark = cur && cur.entry.id === e.id ? '▶' : ' ';
    const col = st === 'ok' ? '#7fd88a' : st === 'missing' ? '#e0b24f' : '#ff6b5e';
    lines.push(`${mark} ${String(e.cue).padStart(2)} ${e.id.padEnd(5)} ${e.title.slice(0, 20).padEnd(20)} <span style="color:${col}">${st === 'ok' ? 'ok' : st === 'missing' ? 'placeholder' : st}</span>`);
  }
  lines.push('');
  lines.push('<b>last errors</b>');
  lines.push(...(errors.length ? errors.slice(-6) : ['(none)']));
  lines.push('');
  lines.push('SPACE/→ next · ← back · B black · F full · P panel · G+num+Enter jump · R replay · [ ] vol');
  panelEl.innerHTML = lines.join('\n');
}

// ---------------------------------------------------------------- input
let gotoBuf = null, lastAdvance = 0;
function gesture() {
  if (started) return; started = true;
  startEl.style.display = 'none';
  audio.resume().then(() => drawPanel(true)).catch(() => {});
  liveCamera.start().then(() => drawPanel(true));
}
function toggleFull() { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); else document.exitFullscreen?.(); }
addEventListener('keydown', e => {
  const k = e.key;
  if (gotoBuf != null) {
    if (/^[0-9]$/.test(k)) { gotoBuf += k; gotoEl.textContent = 'GO TO CUE ' + gotoBuf + '_'; e.preventDefault(); return; }
    if (k === 'Enter') { const n = parseInt(gotoBuf, 10); gotoBuf = null; gotoEl.style.display = 'none'; gesture(); if (n >= 1 && n <= 21) goCue(n - 1); e.preventDefault(); return; }
    if (k === 'Backspace') { gotoBuf = gotoBuf.slice(0, -1); gotoEl.textContent = 'GO TO CUE ' + gotoBuf + '_'; e.preventDefault(); return; }
    gotoBuf = null; gotoEl.style.display = 'none'; if (k === 'Escape') return;
  }
  if ([' ', 'ArrowRight', 'PageDown', 'ArrowDown'].includes(k)) {
    e.preventDefault(); gesture();
    const n = performance.now(); if (n - lastAdvance < 220) return; lastAdvance = n;
    next();
  } else if (['ArrowLeft', 'PageUp', 'ArrowUp'].includes(k)) { e.preventDefault(); gesture(); back(); }
  else if (k === 'b' || k === 'B' || k === '.') { black = !black; blackEl.style.display = black ? 'block' : 'none'; drawPanel(true); }
  else if (k === 'f' || k === 'F') { gesture(); toggleFull(); }
  else if (k === 'p' || k === 'P') { panelOn = !panelOn; drawPanel(true); }
  else if (k === 'g' || k === 'G') { gotoBuf = ''; gotoEl.textContent = 'GO TO CUE _'; gotoEl.style.display = 'block'; }
  else if (k === 'r' || k === 'R') { gesture(); replay(); }
  else if (k === '[') { audio.setVolume(audio.volume - 0.1); drawPanel(true); }
  else if (k === ']') { audio.setVolume(audio.volume + 0.1); drawPanel(true); }
  else gesture();
});
startEl.addEventListener('click', () => { gesture(); });
addEventListener('pointerdown', () => gesture());
let idleT = 0; addEventListener('mousemove', () => { document.body.classList.remove('hidecursor'); clearTimeout(idleT); idleT = setTimeout(() => document.body.classList.add('hidecursor'), 1500); });

// ---------------------------------------------------------------- boot
async function boot() {
  await loadFonts().catch(e => logErr('fonts', e));
  try { const r = await fetch('assets/data/leaderboard.json'); assets.data.leaderboard = await r.json(); } catch (e) { logErr('data leaderboard.json', e); }
  try { if (assets.data.leaderboard) assets.cards.leaderboard = drawLeaderboardCard(assets.data.leaderboard[0]); /* Dec 9: P07 is the real Edify photo now, no BROKEN card */ } catch (e) { logErr('cards', e); }
  hud.setSlotsFromManifest();
  if (assets.cards.leaderboard) hud.setPhotoCanvas('P02', assets.cards.leaderboard);
  if (assets.cards.reiss) hud.setPhotoCanvas('P07', assets.cards.reiss);
  hud.on('develop', () => { try { audio.play('shutter'); audio.play('develop', { memory: fx ? fx.memory : 1 }); } catch (e) {} });
  if (!SHOT) audio.init().catch(e => logErr('audio init', e));
  await Promise.all([loadToy(), loadAllScenes()]);
  if (fx) audio.setMemory && audio.setMemory(fx.memory);
  window.__show = api;
  if (SHOT) {
    startEl.style.display = 'none'; hud.setFrozen(true);
    let entry = ENTRIES.findIndex(e => e.id === SHOT || String(e.cue) === SHOT);
    if (entry >= 0) { idx = entry; run(ENTRIES[entry], { at: SHOT_T, silent: true }); }
    else if (STATE_ENTRIES[SHOT]) { idx = 1; run({ ...STATE_ENTRIES[SHOT], cue: 2 }, { at: SHOT_T, silent: true }); cur.isState = true; }
    else { logErr('shot', 'unknown scene id ' + SHOT); standby(); }
    await waitImages(4000);
    for (let i = 0; i < 3; i++) { frame(); await new Promise(r => requestAnimationFrame(r)); }
    window.__ready = true; document.title = 'READY';
    // pinned frame: no render loop (keeps the headless compositor free for the screenshot). ?live=1 keeps looping.
    if (qs.has('live')) loop();
    return;
  }
  // launched by START_SHOW (autoplay allowed)? then sound is already on and the click prompt is not needed
  audio.resume().then(ok => { if (ok && !started) { startEl.style.display = 'none'; } drawPanel(true); }).catch(() => {});
  if (qs.has('cue')) { goCue((+qs.get('cue') || 1) - 1); } else standby();
  drawPanel(true);
  window.__ready = true;
  requestAnimationFrame(loop);
  setInterval(() => { if (fx) audio.setMemory && audio.setMemory(fx.memory); }, 100);
}
function waitImages(ms) {
  const imgs = [...document.images].filter(i => i.src && !i.complete);
  return Promise.race([Promise.all(imgs.map(i => new Promise(r => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); }))), new Promise(r => setTimeout(r, ms))]);
}

// ---------------------------------------------------------------- test / tool API (window.__show)
const api = {
  next, back, replay, goCue: n => goCue(n - 1), standby, enterState,
  state() {
    return { idx, cue: idx >= 0 ? ENTRIES[idx].cue : 0, id: cur ? cur.entry.id : null, mode: cur ? cur.mode : 'standby', t: cueTime(),
      memory: fx ? fx.memory : null, lit: fx ? fx.lit : null, hudFilled: hud.filled(), hudVisible: hud.visible, hudExpanded: hud.expanded, meter: hud.memoryShown,
      fps, frameMs: lastFrameMs, black, errors: errors.slice(), audio: audio.status, camera: liveCamera.status, toy: toy.status,
      scenes: Object.fromEntries(Object.entries(files).map(([f, r]) => [f, r.status])), photos: hud.loaded(), fonts: { ...FONT_STATUS } };
  },
  setPinned(t) { pinnedT = t; },
  frame, ctx, fx, hud, audio, liveCamera,
  get fps() { return fps; },
};
window.__show = api;
boot().catch(e => { logErr('boot', e); });
