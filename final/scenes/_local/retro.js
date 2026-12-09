// retro.js: the "looking back" look for the sentimental part (team feedback Dec 9: like NewJeans' Ditto video = old camcorder tape of
// friends being happy, played back as a memory; almost black-and-white, faded, handheld, slow). Lives in scenes/_local (engine untouched).
// Pure functions of t, no Math.random.
//
//  retroOn(ctx, { where })        'stage' = over the canvas AND the Polaroid wall (S13A/S13B), 'dom' = inside the scene layer (auto-cleaned)
//  retroUpdate(ctx, t, amt, fx, o) per frame: amt 0..1 = how far into the look (grade, faded blacks, grain, dust, vignette, flicker)
//  retroOff()                     removes everything (called from dispose, and as a guard from S14 so colour always comes back)
//  gradeFilter(a)                 the CSS filter of the look (almost black-and-white, a touch warm, low contrast)
//  handheld(t, amt)               { x, y, r } small camera drift
//  camcorder(ctx, clips) / camcorderUpdate(ctx, st, t, k)   S12R: the tape of Florida clips (4:3 frame, REC dot, refocus at each cut)
//  startMemories / warmMemories   the soft piano loop (assets/audio/memories.wav, original)
import { img, loadImg } from '../../engine/quick.js';

const FX_ID = 'retro-fx';
const W = 1920, H = 1080;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;
function rng(seed) { let s = (seed * 2654435761) >>> 0; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// ---- film grain: 4 noise tiles baked once (deterministic), cycled on twos
let GRAIN = null;
function grainTiles() {
  if (GRAIN || typeof document === 'undefined') return GRAIN || [];
  GRAIN = [];
  for (let k = 0; k < 4; k++) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), im = g.createImageData(256, 256), r = rng(900 + k);
    for (let i = 0; i < im.data.length; i += 4) { const v = Math.floor(r() * 255); im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); GRAIN.push(c.toDataURL('image/png'));
  }
  return GRAIN;
}

export function handheld(t, amt = 1) {
  return {
    x: amt * (7 * Math.sin(t * 0.53) + 4 * Math.sin(t * 1.31 + 1) + 1.4 * Math.sin(t * 3.7 + 2)),
    y: amt * (5 * Math.sin(t * 0.61 + 3) + 3 * Math.sin(t * 1.17) + 1.2 * Math.sin(t * 4.1 + 1)),
    r: amt * (0.0035 * Math.sin(t * 0.7 + 0.5) + 0.0015 * Math.sin(t * 1.9)),
  };
}
// almost black-and-white, like a photo from years ago: mostly gray, a breath of warmth, soft contrast.
// lift = also fade the blacks inside the filter (the cheap way, used over the whole stage where a blend layer would cost fps)
// Dec 9 v3 (Jeda): NO greyscale after THE FINAL IS NOW. The film feel (grain, dust, leak, vignette, flicker, handheld) stays, in full colour:
// just a breath of warmth. The old grey grade is in qa/backup_dec9_1410/retro_grey.js.
export const gradeFilter = (a, lift) => `sepia(${(0.07 * a).toFixed(2)}) saturate(${(1 + 0.06 * a).toFixed(3)}) contrast(${(1 - (lift ? 0.05 : 0.03) * a).toFixed(3)}) brightness(${(1 + 0.02 * a).toFixed(3)})`;

const $ = id => (typeof document !== 'undefined' ? document.getElementById(id) : null);
export function retroOn(ctx, o = {}) {
  if (typeof document === 'undefined') return null;
  const where = o.where || 'stage';
  const parent = where === 'dom' ? ctx.dom : $('stage'); if (!parent) return null;
  let fx = where === 'dom' ? null : $(FX_ID);
  if (!fx) {
    // NOTE: the container must NOT get a z-index (or opacity / filter): that would isolate it, and the blend modes of its layers
    // (lighten / screen / overlay) would then blend with nothing and paint as plain veils. Each layer carries the z-index instead.
    const Z = where === 'dom' ? 5 : 30, [bx, by, bw, bh] = o.box || [0, 0, W, H];
    fx = document.createElement('div'); if (where !== 'dom') fx.id = FX_ID;
    fx.style.cssText = `position:absolute;left:${bx}px;top:${by}px;width:${bw}px;height:${bh}px;pointer-events:none;overflow:hidden`;
    const mk = css => { const d = document.createElement('div'); d.style.cssText = `position:absolute;inset:0;z-index:${Z};${css}`; fx.appendChild(d); return d; };
    // inside the S12R tape frame: real blend modes (looks best, small area). Over the whole stage (S13A/S13B, on top of WebGL + the HUD):
    // plain layers only, the faded blacks come from the filter instead (blend layers there cost a lot of fps on this laptop)
    const blend = where === 'dom'; fx._cheap = !blend;
    fx._lift = mk(blend ? 'background:#2a2622;mix-blend-mode:lighten;opacity:0' : 'display:none');          // faded blacks (old print)
    fx._leak = mk(`background:radial-gradient(ellipse 60% 55% at 18% 22%,rgba(255,244,225,.9),rgba(255,244,225,0) 70%);${blend ? 'mix-blend-mode:screen;' : ''}opacity:0`);
    fx._vig = mk('background:radial-gradient(ellipse 75% 70% at 50% 50%,rgba(0,0,0,0) 52%,rgba(0,0,0,.62) 100%);opacity:0');
    fx._grain = mk(`background-size:256px 256px;${blend ? 'mix-blend-mode:overlay;' : ''}opacity:0`);
    const dust = document.createElement('canvas'); dust.width = W; dust.height = H; dust.style.cssText = `position:absolute;left:0;top:0;width:100%;height:100%;z-index:${Z};opacity:0`; fx.appendChild(dust); fx._dust = dust;
    fx._flick = mk('background:#000;opacity:0');
    parent.appendChild(fx);
  }
  return fx;
}
// a few specks of dust and, now and then, a hair or a thin scratch (new pattern 12x a second, deterministic)
function drawDust(c, tb) {
  const g = c.getContext('2d'); g.clearRect(0, 0, W, H);
  const r = rng(tb * 7 + 3), n = 2 + Math.floor(r() * 5);
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H, s = 1.2 + r() * 3.2, light = r() < 0.4;
    g.fillStyle = light ? 'rgba(255,252,245,.55)' : 'rgba(18,16,14,.6)';
    g.beginPath(); g.ellipse(x, y, s, s * (0.6 + r() * 0.8), r() * 3, 0, 6.283); g.fill();
  }
  if (r() < 0.12) { const x = r() * W, y = r() * H; g.strokeStyle = 'rgba(18,16,14,.45)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 20, y + 14, x + 8, y + 40, x + 30, y + 58); g.stroke(); }
  if (r() < 0.08) { const x = r() * W; g.fillStyle = 'rgba(255,252,245,.22)'; g.fillRect(x, 0, 1.5, H); }
}
let lastFilter = '';
export function retroUpdate(ctx, t, amt, fx, o = {}) {
  if (!fx) return handheld(t, 0);
  const a = clamp(amt), tb = Math.floor(t * 12);
  const G = grainTiles(); if (G.length) { const u = G[tb % G.length]; if (fx._grain._u !== u) { fx._grain.style.backgroundImage = `url(${u})`; fx._grain._u = u; } }
  fx._grain.style.opacity = ((fx._cheap ? 0.09 : 0.17) * a).toFixed(3);     // plain noise reads stronger than overlay noise
  fx._vig.style.opacity = a.toFixed(3);
  if (!fx._cheap) fx._lift.style.opacity = (0.9 * a).toFixed(3);
  if (fx._dust._tb !== tb) { fx._dust._tb = tb; drawDust(fx._dust, tb); }
  fx._dust.style.opacity = (0.8 * a).toFixed(3);
  // soft light leak drifting across, breathing slowly
  fx._leak.style.opacity = (a * (0.10 + 0.08 * Math.sin(t * 0.37) + 0.05 * Math.sin(t * 1.13))).toFixed(3);
  fx._leak.style.transform = `translate(${(Math.sin(t * 0.11) * 420).toFixed(0)}px,${(Math.sin(t * 0.07 + 1) * 160).toFixed(0)}px)`;
  // projector flicker: tiny stepped brightness dips (deterministic)
  const fr = rng(tb + 77)(); fx._flick.style.opacity = (a * (fr < 0.12 ? 0.07 : fr * 0.025)).toFixed(3);
  const f = gradeFilter(a, fx._cheap), h = handheld(t, a);
  if (o.noFilter) return h;                                 // the caller grades its own element (S12R camcorder)
  if (o.where === 'dom') { if (ctx.dom && fx._f !== f) { ctx.dom.style.filter = f; fx._f = f; } }
  else {
    if (f !== lastFilter) { const gl = $('gl'), hud = $('hud'); if (gl) gl.style.filter = f; if (hud) hud.style.filter = f; lastFilter = f; }
    const hud = $('hud'); if (hud) hud.style.transform = a > 0 ? `translate(${h.x.toFixed(1)}px,${h.y.toFixed(1)}px) rotate(${(h.r * 57.3).toFixed(3)}deg)` : '';
  }
  return h;
}
export function retroOff() {
  if (typeof document === 'undefined') return;
  const fx = $(FX_ID); if (fx) fx.remove();
  const gl = $('gl'), hud = $('hud');
  if (gl) gl.style.filter = ''; if (hud) { hud.style.filter = ''; hud.style.transform = ''; }
  lastFilter = '';
}

// ---- the soft piano loop for the sentimental part (assets/audio/memories.wav, original, listed in assets/audio/files.json).
// loop() is a no-op if it is already playing; if the file cannot play, the engine's own piano bed takes over.
const MEM_VOL = 0.75;
export function startMemories(ctx) {
  if (!ctx || !ctx.audio || ctx.isShot) return;
  let h = null;
  try { h = ctx.audio.loop('memories', { vol: 0.0001, music: true }); } catch (e) {}
  // fade in over ~2 s once the source exists (the engine creates its gain node when the buffer is ready); already playing -> left alone
  if (h && h.g) return;
  let tries = 0;
  const iv = setInterval(() => {
    tries++;
    try {
      const ac = ctx.audio.context;
      if (h && h.g && ac) { const now = ac.currentTime; h.g.gain.cancelScheduledValues(now); h.g.gain.setValueAtTime(0.0001, now); h.g.gain.setTargetAtTime(MEM_VOL, now, 0.7); clearInterval(iv); return; }
      if (/error memories/.test(ctx.audio.status) || tries > 60) {          // file could not play within 3 s: the old piano bed instead
        clearInterval(iv); try { ctx.audio.stop('memories', 0.1); } catch (e) {} ctx.audio.loop('piano', { vol: 0.6 });
      }
    } catch (e) { clearInterval(iv); }
  }, 50);
}
// decode the file ahead of time (only once sound is running; harmless if it is already decoded)
export function warmMemories(ctx) {
  try { if (ctx && ctx.audio && !ctx.isShot && /^running/.test(ctx.audio.status) && ctx.audio.prerender) ctx.audio.prerender('memories').catch(() => {}); } catch (e) {}
}

// ---- S12R: the camcorder tape (DOM inside ctx.dom, so the engine clears it at the next cue)
// Each clip is one real photo "filmed" like home video: a slow tilt / pan / push from `from` to `to` ([cx, cy, zoom], cx/cy = 0..1 of the
// photo), handheld shake, a soft dissolve into the next, and at every cut the camcorder refocuses and re-exposes while a tracking line rolls by.
const CAM_W = 1440, CAM_H = 1080, CAM_X = (W - CAM_W) / 2;
export const CLIP = 4.6, XF = 1.1, CAM_BOX = [CAM_X, 0, CAM_W, CAM_H];
export function loadClips(clips) { return Promise.all(clips.map(c => loadImg(c.src, 1600))); }
export function camcorder(ctx, clips) {
  if (typeof document === 'undefined' || !ctx.dom) return null;
  const root = document.createElement('div');
  root.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;overflow:hidden;opacity:0;background:#000`;
  const c = document.createElement('canvas'); c.width = CAM_W; c.height = CAM_H;
  c.style.cssText = `position:absolute;left:${CAM_X}px;top:0;width:${CAM_W}px;height:${CAM_H}px`;
  const band = document.createElement('div');
  band.style.cssText = `position:absolute;left:${CAM_X}px;top:0;width:${CAM_W}px;height:38px;opacity:0;background-size:256px 256px;mix-blend-mode:screen;filter:grayscale(1) contrast(1.6)`;
  root.appendChild(c); root.appendChild(band);
  // the camcorder viewfinder: four corner brackets and a blinking REC dot (no words)
  const osd = document.createElement('div');
  osd.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;z-index:6;opacity:0`;
  const IN = 64, L = 78, B = 'rgba(255,255,255,.72)';
  [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([rx, ry]) => {
    const d = document.createElement('div');
    d.style.cssText = `position:absolute;width:${L}px;height:${L}px;${rx ? 'right' : 'left'}:${rx ? W - CAM_X - CAM_W + IN : CAM_X + IN}px;${ry ? 'bottom' : 'top'}:${IN}px;` +
      `border-${ry ? 'bottom' : 'top'}:4px solid ${B};border-${rx ? 'right' : 'left'}:4px solid ${B}`;
    osd.appendChild(d);
  });
  const dot = document.createElement('div');
  dot.style.cssText = `position:absolute;left:${CAM_X + IN + 40}px;top:${IN + 40}px;width:26px;height:26px;border-radius:50%;background:#FF3B30;box-shadow:0 0 14px rgba(255,59,48,.8)`;
  osd.appendChild(dot);
  ctx.dom.appendChild(root); ctx.dom.appendChild(osd);
  return { root, c, g: c.getContext('2d'), band, osd, dot, clips, lastF: '' };
}
function drawClip(g, spec, p, hh, alpha) {
  const im = img(spec.src); if (!im) return;
  const e = clamp(p, 0, 1.2), A = spec.from, Bv = spec.to;
  const cx = lerp(A[0], Bv[0], e), cy = lerp(A[1], Bv[1], e), z = lerp(A[2], Bv[2], e);
  const iw = im.width, ih = im.height, s = Math.max(CAM_W / iw, CAM_H / ih) * z, vw = CAM_W / s, vh = CAM_H / s;
  const sx = clamp(cx * iw - vw / 2, 0, iw - vw), sy = clamp(cy * ih - vh / 2, 0, ih - vh);
  g.save(); g.globalAlpha = alpha;
  g.translate(CAM_W / 2 + hh.x, CAM_H / 2 + hh.y); g.rotate(hh.r); g.scale(1.05, 1.05);       // 5% overscan so the shake never shows an edge
  g.drawImage(im, sx, sy, vw, vh, -CAM_W / 2, -CAM_H / 2, CAM_W, CAM_H);
  g.restore();
}
export function camcorderUpdate(ctx, st, t, k) {
  if (!st) return;
  const vis = ease(clamp(k / 1.6));
  st.root.style.opacity = vis.toFixed(3); st.osd.style.opacity = (vis * 0.9).toFixed(3);
  if (k < 0) return;
  const Ln = st.clips.length, n = Math.floor(k / CLIP), kk = k - n * CLIP, span = CLIP + XF;
  const cur = st.clips[n % Ln], prev = n > 0 ? st.clips[(n - 1) % Ln] : null;
  const hh = handheld(t, 1.8); hh.x += Math.sin(t * 9.3) * 0.9; hh.y += Math.sin(t * 7.1 + 1) * 0.8;     // hand tremor on top of the drift
  const g = st.g; g.fillStyle = '#0c0b0a'; g.fillRect(0, 0, CAM_W, CAM_H);
  const x = ease(clamp(kk / XF));
  if (prev && x < 1) drawClip(g, prev, (kk + CLIP) / span, hh, 1);
  drawClip(g, cur, kk / span, hh, prev ? x : 1);
  // at each cut: autofocus hunts and the exposure settles (soft, slow)
  const f = ease(clamp(kk / 0.9)), blur = (1 - f) * 2.6, ex = 1 + 0.16 * (1 - f);
  const F = `${gradeFilter(1)} brightness(${ex.toFixed(3)}) blur(${blur.toFixed(1)}px)`;
  if (F !== st.lastF) { st.c.style.filter = F; st.lastF = F; }
  // a tape tracking line rolls up through the frame at each cut
  const bu = kk / 0.7;
  if (bu < 1) { const G = grainTiles(); if (G.length && !st.band._u) { st.band.style.backgroundImage = `url(${G[1]})`; st.band._u = 1; }
    st.band.style.opacity = (0.5 * (1 - bu)).toFixed(3); st.band.style.transform = `translateY(${((1 - bu) * (CAM_H - 38)).toFixed(0)}px)`; }
  else if (st.band.style.opacity !== '0') st.band.style.opacity = '0';
  st.dot.style.opacity = Math.floor(t / 0.6) % 2 ? '0.22' : '1';
}
