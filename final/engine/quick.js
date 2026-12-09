// quick.js: helpers + factory for the "V0 starter scenes" (2D drawing on ctx.get2D(), show look from MASTER_PROMPT section 2).
// V0 starter file: the full 3D versions (see BUILD_ALL.md) replace the scenes, not this file; nothing in engine/ depends on it.
// Every scene is a PURE FUNCTION of cue time t (no Math.random: rngf(seed); no dt integration), so tools/shot.mjs works at any t.
import { PAL, FONT, W, H } from './tokens.js';
export { PAL, FONT, W, H };

// ------------------------------------------------------------------ math / easing (pure)
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = k => { k = clamp(k); return k * k * (3 - 2 * k); };
export const E = {
  lin: k => clamp(k),
  inOut: k => { k = clamp(k); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; },
  out: k => 1 - Math.pow(1 - clamp(k), 3),
  in: k => Math.pow(clamp(k), 3),
  outBack: (k, s = 1.70158) => { k = clamp(k) - 1; return 1 + k * k * ((s + 1) * k + s); },
  // overshoot-and-settle (damped spring), k in seconds since trigger
  spring: (k, w = 14) => { k = Math.max(0, k); return 1 - (1 + w * k) * Math.exp(-w * k); },
  // clunky: quantised easing for the cheap-looking early screens
  steps: (k, n = 6) => Math.floor(clamp(k) * n) / n,
};
// seg(t, a, b, fn): 0 before a, 1 after b, eased in between
export const seg = (t, a, b, fn = E.inOut) => fn(clamp((t - a) / Math.max(1e-6, b - a)));
export function rngf(seed = 1) { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
const hash = n => { const x = Math.sin(n * 91.3458) * 47453.5453; return x - Math.floor(x); };
// camera-shake offset, stepped at `fps`, amplitude in px
export function shake(t, amp, seed = 1, fps = 24) { const n = Math.floor(t * fps) + seed * 131; return [(hash(n) - .5) * 2 * amp, (hash(n + 77) - .5) * 2 * amp]; }
export const fmt = n => Math.round(n).toLocaleString('en-US');

// ------------------------------------------------------------------ images (loaded once, shared by every scene, downsized)
export const PHOTO = 'assets/photos/';
export const P = {
  fish: 'P01_fish/the-fish-case-scan.jpg',
  survey1: 'P03_survey/survey-0128.jpg', survey2: 'P03_survey/survey-0157.jpg', survey3: 'P03_survey/survey-0231.jpg',
  surveyTable: 'P03_survey/restaurant-status-table.jpg', formosa: 'P03_survey/formosa-bun-visit.jpg',
  boatAll: 'P04_asia/costume-boat-all-seven.jpg', boatAlt: 'P04_asia/costume-boat-alt.jpg', cutout: 'P04_asia/costume-cutout-TRANSPARENT.png',
  flyerDahmee: 'P04_asia/thankyou-flyer-dahmee.jpg', flyerPho: 'P04_asia/thankyou-flyer-phostation.jpg',
  charm: 'P04_asia/charm-owner-and-team.jpg', thai: 'P04_asia/thai-owners.jpg', foodBehind: 'P04_asia/costumes-behind-food.jpg',
  email300: 'P05_gonzmart/gonzmart-awards-300-points.jpg', columbia: 'P05_gonzmart/columbia-sign-night.jpg',
  ceiling: 'P06_ceiling/ceiling-stunt-photo.jpg',
  reissMeet: 'P07_reiss/meet-connecting.jpg',
  gate: 'P11_florida_jet/airport-gate-all-seven.jpg', surf: 'P11_florida_jet/surf-sunset-all-seven.jpg', cabin: 'P11_florida_jet/plane-cabin-all-seven.jpg',
  tikiDock: 'P10_tiki/tiki-dock-lineup-wide.jpg', tikiHero: 'P10_tiki/tiki-bar-all-seven-hero.jpg', tikiBanner: 'P10_tiki/tiki-dock-banner.jpg',
  study: 'TEAM7_group/study-session-nov25-HIRES.jpg', makerspace: 'TEAM7_group/makerspace-selfie-nov11.jpg',
  buffet: 'CLASS_LEN/class-at-taste-of-asia-buffet.jpg', lenPortrait: 'CLASS_LEN/len-catalyst-poster-official-portrait.jpg',
  spinelli: 'P08_florida_pitch/spinelli-offered-to-cover.jpg',
};
export const FACES = ['ryan', 'jeda', 'omar', 'aj', 'kayee', 'jilles', 'michael'];
export const faceUrl = n => 'assets/faces/' + n + '.png';

const IMG = new Map();      // url -> canvas | null (resolved)
const PENDING = new Map();  // url -> Promise
const toUrl = rel => (rel.startsWith('assets/') || rel.startsWith('data:') ? rel : PHOTO + rel);
// loadImg('P01_fish/x.jpg' | 'assets/faces/ryan.png', maxDim): resolves to a canvas (downsized) or null. Never rejects, never hangs (10 s).
export function loadImg(rel, maxDim = 1500) {
  const url = toUrl(rel);
  if (IMG.has(url)) return Promise.resolve(IMG.get(url));
  if (PENDING.has(url)) return PENDING.get(url);
  const p = new Promise(res => {
    const im = new Image(); let done = false;
    const fin = v => { if (done) return; done = true; IMG.set(url, v); PENDING.delete(url); res(v); };
    im.onload = () => {
      try {
        const s = Math.min(1, maxDim / Math.max(im.naturalWidth, im.naturalHeight));
        const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * s)); c.height = Math.max(1, Math.round(im.naturalHeight * s));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); fin(c);
      } catch (e) { fin(null); }
    };
    im.onerror = () => fin(null);
    setTimeout(() => fin(null), 10000);
    im.src = url;
  });
  PENDING.set(url, p); return p;
}
export const loadAll = list => Promise.all(list.map(u => loadImg(u)));
// sync lookup of an already-loaded image (null if missing / not loaded)
export const img = rel => (rel ? IMG.get(toUrl(rel)) || null : null);
export const faceImg = name => img(faceUrl(name));
export function cropCanvas(src, sx, sy, sw, sh, maxDim = 1400) {
  if (!src) return null;
  const s = Math.min(1, maxDim / Math.max(sw, sh)), c = document.createElement('canvas');
  c.width = Math.round(sw * s); c.height = Math.round(sh * s); c.getContext('2d').drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height); return c;
}

// ------------------------------------------------------------------ drawing primitives
export function roundRect(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
// cover-crop an image into a rect. zoom >= 1, (fx, fy) = focus point 0..1 of the image
export function drawCover(g, im, x, y, w, h, o = {}) {
  if (!im) return;
  const iw = im.width, ih = im.height, s = Math.max(w / iw, h / ih) * Math.max(1, o.zoom || 1);
  const sw = Math.min(iw, w / s), sh = Math.min(ih, h / s);
  const sx = clamp((iw - sw) * (o.fx ?? 0.5), 0, iw - sw), sy = clamp((ih - sh) * (o.fy ?? 0.5), 0, ih - sh);
  g.drawImage(im, sx, sy, sw, sh, x, y, w, h);
}
// fit an image inside a box, centered; returns {x,y,w,h}
export function drawFit(g, im, cx, cy, maxW, maxH, o = {}) {
  if (!im) return null;
  const s = Math.min(maxW / im.width, maxH / im.height) * (o.sc || 1), w = im.width * s, h = im.height * s;
  g.drawImage(im, cx - w / 2, cy - h / 2, w, h); return { x: cx - w / 2, y: cy - h / 2, w, h };
}
// Ken Burns: slow push/pan inside a rect. k = 0..1 progress. o: {z:[1,1.25], from:[fx,fy], to:[fx,fy]}
export function kenBurns(g, im, x, y, w, h, k, o = {}) {
  const [z0, z1] = o.z || [1, 1.25], f0 = o.from || [0.5, 0.5], f1 = o.to || [0.5, 0.5], e = E.inOut(k);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  drawCover(g, im, x, y, w, h, { zoom: lerp(z0, z1, e), fx: lerp(f0[0], f1[0], e), fy: lerp(f0[1], f1[1], e) }); g.restore();
}
const MILK = '#9FB3B0';
// Polaroid frame (#F6F1E6, soft shadow). o: {rot, sc, alpha, caption, zoom, fx, fy, dev (0..1 developing), frame, noShadow}
export function polaroid(g, im, cx, cy, w, o = {}) {
  const h = w * 1.22, pad = w * 0.055, pw = w - pad * 2, px = -w / 2 + pad, py = -h / 2 + pad;
  g.save(); g.translate(cx, cy); g.rotate(o.rot || 0); const sc = o.sc ?? 1; g.scale(sc, o.scy ?? sc); g.globalAlpha *= o.alpha ?? 1;
  if (!o.noShadow) { g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = w * 0.09; g.shadowOffsetY = w * 0.035; }
  g.fillStyle = o.frame || PAL.polaroid; roundRect(g, -w / 2, -h / 2, w, h, w * 0.014); g.fill();
  g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowColor = 'transparent'; g.shadowOffsetY = 0; g.shadowOffsetY = 0;
  g.save(); g.beginPath(); g.rect(px, py, pw, pw); g.clip();
  const dev = o.dev == null ? 1 : clamp(o.dev);
  if (im) {
    if (dev < 1) g.filter = `blur(${((1 - dev) * 14).toFixed(1)}px) grayscale(${(1 - dev).toFixed(2)}) brightness(${(1 + (1 - dev) * 0.35).toFixed(2)})`;
    drawCover(g, im, px, py, pw, pw, o); g.filter = 'none';
  } else { const gr = g.createLinearGradient(px, py, px + pw, py + pw); gr.addColorStop(0, '#6d706f'); gr.addColorStop(1, '#3d4041'); g.fillStyle = gr; g.fillRect(px, py, pw, pw); }
  if (dev < 1) { g.fillStyle = MILK; g.globalAlpha *= (1 - dev) * (1 - dev) * 0.95; g.fillRect(px, py, pw, pw); }
  g.restore();
  if (o.caption) txt(g, o.caption, 0, py + pw + (h - pad - pw) / 2 - w * 0.01, { font: 'hand', size: w * 0.15, color: '#24262a', align: 'center', base: 'middle' });
  g.restore();
}
// text. o: {font:'head'|'hand'|'mono', size, color, align, base, rot, sc, alpha, stroke, strokeW, glow:[color, blur], shadow:[dx, dy, color, blur], ls}
export function txt(g, s, x, y, o = {}) {
  const size = o.size || 100, fam = FONT[o.font || 'head'] || o.font;
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.sc != null) g.scale(o.sc, o.scy ?? o.sc);
  g.globalAlpha *= o.alpha ?? 1;
  g.font = `${o.weight || (o.font === 'mono' || o.font === 'hand' ? 700 : 400)} ${size}px ${fam}`;
  g.textAlign = o.align || 'left'; g.textBaseline = o.base || 'alphabetic'; if (o.ls) g.letterSpacing = o.ls + 'px';
  if (o.shadow) { g.fillStyle = o.shadow[2] || 'rgba(0,0,0,.6)'; g.shadowColor = o.shadow[2] || 'rgba(0,0,0,.6)'; g.shadowBlur = o.shadow[3] || 0; g.fillText(s, o.shadow[0], o.shadow[1]); g.shadowBlur = 0; g.shadowColor = 'transparent'; }
  if (o.glow) { g.shadowColor = o.glow[0]; g.shadowBlur = o.glow[1]; }
  if (o.stroke) { g.lineWidth = o.strokeW || size * 0.08; g.strokeStyle = o.stroke; g.lineJoin = 'round'; g.strokeText(s, 0, 0); }
  g.fillStyle = o.color || PAL.polaroid; g.fillText(s, 0, 0);
  g.restore();
}
// shrink font size until the string fits maxW
export function fitSize(g, s, maxW, size, font = 'head') { g.save(); g.font = `${font === 'mono' ? 700 : 400} ${size}px ${FONT[font]}`; const w = g.measureText(s).width; g.restore(); return w > maxW ? size * maxW / w : size; }
// rubber stamp that SLAMS in. k = seconds since it lands (negative = not yet). o: {color, size, rot, border, font}
export function stamp(g, s, x, y, o = {}, k = 99) {
  if (k < 0) return;
  const size = o.size || 140, col = o.color || PAL.red;
  const a = clamp(k / 0.06), sc = k < 0.18 ? lerp(2.6, 1, E.out(k / 0.18)) + 0.06 * Math.sin(k * 40) * (1 - k / 0.18) : 1;
  g.save(); g.translate(x, y); g.rotate(o.rot ?? -0.1); g.scale(sc, sc); g.globalAlpha *= a * (o.alpha ?? 1);
  g.font = `400 ${size}px ${FONT[o.font || 'head']}`; g.letterSpacing = (o.ls ?? size * 0.04) + 'px';
  const w = g.measureText(s).width + size * 0.6, h = size * 1.15;
  g.lineWidth = size * 0.07; g.strokeStyle = col; g.fillStyle = col;
  roundRect(g, -w / 2, -h / 2, w, h, size * 0.12); g.stroke();
  g.lineWidth = size * 0.025; roundRect(g, -w / 2 + size * 0.1, -h / 2 + size * 0.1, w - size * 0.2, h - size * 0.2, size * 0.06); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, size * 0.04);
  g.restore();
}
export function flash(g, a, color = '#fff') { if (a <= 0.003) return; g.save(); g.globalAlpha = clamp(a); g.fillStyle = color; g.fillRect(0, 0, W, H); g.restore(); }
export function glow(g, x, y, r, color, alpha = 1) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.save(); g.globalAlpha *= alpha; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
}
// ink background (#0E0E10) with optional soft glows [[x, y, r, color, alpha]] and a vignette
export function inkBG(g, glows = [], vig = 0.55) {
  g.fillStyle = PAL.ink; g.fillRect(0, 0, W, H);
  for (const [x, y, r, c, a] of glows) glow(g, x, y, r, c, a ?? 0.35);
  if (vig > 0) { const v = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.0); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${vig})`); g.fillStyle = v; g.fillRect(0, 0, W, H); }
}
export function dust(g, t, o = {}) {
  const r = rngf(o.seed || 9), n = o.n || 50, col = o.color || '255,240,210';
  for (let i = 0; i < n; i++) {
    const x0 = r() * W, y0 = r() * H, v = 8 + r() * 26, ph = r() * 6.28, sz = 1.2 + r() * 3.2, tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + r()) + ph));
    const x = (x0 + Math.sin(t * 0.4 + ph) * 30 + W) % W, y = ((y0 - v * t) % H + H) % H;
    g.fillStyle = `rgba(${col},${(0.5 * tw * (o.a ?? 1)).toFixed(3)})`; g.beginPath(); g.arc(x, y, sz, 0, 6.2832); g.fill();
  }
}
// confetti: pieces fall from the top starting at t0 (stagger `spread` s). o.loop = keep falling forever. Pure in t.
export function confetti(g, t, o = {}) {
  const n = o.n || 150, r = rngf(o.seed || 5), cols = o.colors || [PAL.gold, PAL.red, PAL.polaroid, PAL.teal, PAL.peach, PAL.gold];
  const t0 = o.t0 || 0, spread = o.spread ?? 1.4, fall = H + 160;
  for (let i = 0; i < n; i++) {
    const x0 = r() * W, d = r() * spread, v = 230 + r() * 360, sway = 20 + r() * 70, ph = r() * 6.28, sz = 12 + r() * 20, c = cols[(r() * cols.length) | 0], sp = (r() - .5) * 12, fl = 3 + r() * 6;
    let tt = t - t0 - d; if (tt < 0) continue;
    let dist = v * tt; if (dist > fall) { if (!o.loop) continue; dist %= fall; }
    const x = x0 + Math.sin(tt * 1.6 + ph) * sway, y = -80 + dist;
    g.save(); g.translate(x, y); g.rotate(sp * tt); g.scale(1, Math.cos(tt * fl)); g.fillStyle = c; g.fillRect(-sz / 2, -sz * 0.3, sz, sz * 0.6); g.restore();
  }
}
export function heart(g, x, y, s, color, alpha = 1) {
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha *= alpha; g.fillStyle = color; g.beginPath();
  g.moveTo(0, 0.35); g.bezierCurveTo(-1.1, -0.35, -0.55, -1.15, 0, -0.55); g.bezierCurveTo(0.55, -1.15, 1.1, -0.35, 0, 0.35); g.fill(); g.restore();
}
// 2D "toy person": capsule body in a sweater colour + the REAL face cut-out (assets/faces) as the head. (x, y) = feet. s = scale (1 = ~330 px tall)
export function figure(g, face, x, y, s = 1, o = {}) {
  const col = o.color || '#3b4a63', pants = o.pants || '#2a2d34', bob = (o.bob || 0), sq = o.squash ?? 1;
  g.save(); g.translate(x, y + bob); g.rotate(o.tilt || 0); g.scale(s, s * sq);
  g.fillStyle = 'rgba(0,0,0,0.30)'; g.beginPath(); g.ellipse(0, 0, 78, 16, 0, 0, 6.2832); g.fill();
  g.fillStyle = pants; roundRect(g, -46, -90, 38, 90, 14); g.fill(); roundRect(g, 8, -90, 38, 90, 14); g.fill();
  g.fillStyle = col; roundRect(g, -62, -240, 124, 170, 52); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.10)'; roundRect(g, -50, -232, 40, 150, 20); g.fill();
  const aL = o.armL ?? 0.22, aR = o.armR ?? -0.22;
  for (const [sx, a] of [[-1, aL], [1, aR]]) { g.save(); g.translate(sx * 62, -215); g.rotate(a * sx * -1 + (sx > 0 ? -0.0 : 0)); g.fillStyle = col; roundRect(g, -17, -6, 34, 120, 17); g.fill(); g.fillStyle = '#e9c9a6'; g.beginPath(); g.arc(0, 118, 19, 0, 6.2832); g.fill(); g.restore(); }
  if (o.extra) o.extra(g);
  const hs = 200; // head: face cut-out (soft oval alpha) on a short neck
  g.save(); g.translate(0, -262); g.rotate(o.headTilt || 0);
  if (face) g.drawImage(face, -hs / 2, -hs * 0.56, hs, hs); else { g.fillStyle = '#d9b48f'; g.beginPath(); g.arc(0, -hs * 0.06, hs * 0.4, 0, 6.2832); g.fill(); }
  if (o.headExtra) o.headExtra(g, hs);
  g.restore(); g.restore();
}
// cracked-glass lines from (ox, oy); grow 0..1
export function cracks(g, ox, oy, seed, grow, len = 520, color = 'rgba(255,255,255,0.9)') {
  const r = rngf(seed); g.save(); g.strokeStyle = color; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let b = 0; b < 11; b++) {
    let a = (b / 11) * 6.2832 + (r() - .5) * 0.5, x = ox, y = oy, L = len * (0.45 + r() * 0.65) * grow, step = 34, w = 3.4;
    g.beginPath(); g.moveTo(x, y);
    for (let d = 0; d < L; d += step) { a += (r() - .5) * 0.7; x += Math.cos(a) * step; y += Math.sin(a) * step; g.lineTo(x, y);
      if (r() < 0.16) { const a2 = a + (r() < .5 ? -1 : 1) * (0.6 + r() * 0.6); g.moveTo(x, y); g.lineTo(x + Math.cos(a2) * step * 1.8, y + Math.sin(a2) * step * 1.8); g.moveTo(x, y); } }
    g.lineWidth = w; g.stroke();
  }
  g.restore();
}
// a flat, simple "classroom" illustration for S1 / S2 (ceiling grid, whiteboards, desks). o: {k: camera push 0..1}
export function classroom(g, t, o = {}) {
  const k = o.k || 0;
  g.save(); g.translate(W / 2, H * 0.55); const z = 1 + k * 0.25; g.scale(z, z); g.translate(-W / 2, -H * 0.55);
  const wall = g.createLinearGradient(0, 0, 0, H); wall.addColorStop(0, '#d9d2c1'); wall.addColorStop(0.62, '#cfc7b3'); wall.addColorStop(0.62, '#7d6a52'); wall.addColorStop(1, '#5c4c3a');
  g.fillStyle = wall; g.fillRect(-100, -100, W + 200, H + 200);
  // ceiling: tile grid
  g.fillStyle = '#ece9e0'; g.fillRect(-100, -100, W + 200, 270);
  g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 3;
  for (let i = -1; i < 14; i++) { g.beginPath(); g.moveTo(i * 160, -100); g.lineTo(i * 160, 170); g.stroke(); }
  for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(-100, j * 90 - 10); g.lineTo(W + 100, j * 90 - 10); g.stroke(); }
  g.fillStyle = '#fff8e0'; for (const lx of [300, 960, 1620]) { g.fillRect(lx - 120, 90, 240, 34); }
  // whiteboards
  for (const bx of [180, 960, 1500]) { g.fillStyle = '#f7f7f4'; g.fillRect(bx - 230, 250, 460, 250); g.strokeStyle = '#9a9a96'; g.lineWidth = 8; g.strokeRect(bx - 230, 250, 460, 250); }
  txt(g, 'OLIN 120', 960, 400, { size: 96, color: 'rgba(14,14,16,0.18)', align: 'center' });
  // desks rows
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) { const y = 640 + row * 120, x = 160 + i * 300 + (row % 2) * 70; g.fillStyle = '#8b6a45'; g.fillRect(x - 100, y, 200, 26); g.fillStyle = '#6b4f33'; g.fillRect(x - 90, y + 26, 14, 56); g.fillRect(x + 76, y + 26, 14, 56); }
  g.restore();
}

// Olin 120 with the team prepping (S1 + S2): flat classroom, six team members as capsule figures with their REAL face cut-outs, a ladder with Ryan.
// o: {k: camera push, ryan: {x, y, rot, armL, armR} | null (Ryan on the ladder by default), bob: 0..1 prepping motion, ladderRyan: bool}
export const CREW = [['omar', 130, '#17171a'], ['jeda', 330, '#8a3f4f'], ['aj', 520, '#3b5a7a'], ['kayee', 710, '#3f7a63'], ['jilles', 900, '#7a5a3b'], ['michael', 1090, '#5b4a85']];
export function classroomFull(g, t, o = {}) {
  classroom(g, t, { k: o.k || 0 });
  g.save(); g.translate(W / 2, H * 0.55); const z = 1 + (o.k || 0) * 0.25; g.scale(z, z); g.translate(-W / 2, -H * 0.55);
  // floor letters (the ceiling letters, F-I-N-A-L)
  'FINAL'.split('').forEach((ch, i) => { g.save(); g.translate(700 + i * 66, 1040); g.rotate((i % 2 ? 0.1 : -0.08)); g.fillStyle = '#f7f4ea'; roundRect(g, -26, -58, 52, 64, 8); g.fill(); txt(g, ch, 0, -8, { size: 54, color: '#2a2a2c', align: 'center' }); g.restore(); });
  // ladder
  const lx = 1330; g.fillStyle = '#b0733a'; roundRect(g, lx - 70, 600, 16, 440, 6); g.fill(); roundRect(g, lx + 54, 600, 16, 440, 6); g.fill(); for (let y = 650; y < 1030; y += 64) { g.fillRect(lx - 66, y, 136, 12); }
  // crew
  CREW.forEach(([n, x, col], i) => { const busy = i > 0, b = busy ? Math.sin(t * 3.1 + i * 1.7) * 6 * (o.bob ?? 1) : 0;
    figure(g, faceImg(n), x, 1010, 0.62, { color: col, bob: b, armL: busy ? 0.5 + Math.sin(t * 3 + i) * 0.3 : 0.2, armR: busy ? -0.5 - Math.sin(t * 2.6 + i) * 0.3 : -0.2, squash: 1 + (busy ? Math.sin(t * 3.1 + i * 1.7 + 1) * 0.025 : 0) }); });
  if (o.ryan !== null) { const r = o.ryan || { x: lx, y: 700, rot: 0.0, armL: -1.2, armR: 1.2 }; figure(g, faceImg('ryan'), r.x, r.y, 0.62, { color: '#2f6f6a', tilt: r.rot || 0, armL: r.armL ?? -1.2, armR: r.armR ?? 1.2, headTilt: r.headTilt || 0 }); }
  g.restore();
}

// ---- HUD wall helpers for S13A / S13B (they put their own photos into the 12 wall slots, then restore the manifest photos) ----
export const WALL = { owner: null };
export const SLOT_IDS = Array.from({ length: 12 }, (_, i) => 'P' + String(i + 1).padStart(2, '0'));
// square JPEG data-URL from an image (cover crop, focus fx/fy), optional backdrop colours for transparent cut-outs
export function squareURL(im, o = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  if (o.bg) { const gr = g.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, o.bg[0]); gr.addColorStop(1, o.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); } else { g.fillStyle = '#2a2d2e'; g.fillRect(0, 0, 512, 512); }
  if (im) { if (o.contain) { const s = Math.min(512 * (o.scale || 1) / im.width, 512 * (o.scale || 1) / im.height); g.drawImage(im, (512 - im.width * s) / 2, (512 - im.height * s) / 2 + (o.dy || 0), im.width * s, im.height * s); } else drawCover(g, im, 0, 0, 512, 512, o); }
  if (o.draw) o.draw(g);
  try { return c.toDataURL('image/jpeg', 0.88); } catch (e) { return null; }
}
export function restoreWall(ctx) {
  try { ctx.hud.setSlotsFromManifest(); if (ctx.assets.cards.leaderboard) ctx.hud.setPhotoCanvas('P02', ctx.assets.cards.leaderboard); if (ctx.assets.cards.reiss) ctx.hud.setPhotoCanvas('P07', ctx.assets.cards.reiss); } catch (e) {}
}
export function releaseWall(ctx, who) { WALL.owner = null; setTimeout(() => { if (!WALL.owner) restoreWall(ctx); }, 40); }

// ------------------------------------------------------------------ the factory
// quickScene({ id, title, cue, memoryStart, memoryEnd, duration, photos:[rel...], faces:true, minScale, extraLoad(ctx), setup(ctx), draw(g, t, c), hold, dispose,
//              sfx:[[t,'name',opts]], autoFx, fallbackDraw(g,t,c) })
// c passed to draw: {ctx, t, W, H, PAL, FONT, rng, mem, dur, img, face, state}
// Software-GL machines (headless test runs: SwiftShader / llvmpipe) rasterise an accelerated 2D canvas extremely slowly (about 1 fps for the heavy v0 scenes).
// There the scene draws into a CPU canvas and blits it once per frame. Real GPUs keep drawing straight onto ctx.get2D(). Override with ?cpu2d=1 / ?cpu2d=0.
let _soft = null, _layer = null;
export function isSoftGL() {
  if (_soft !== null) return _soft;
  try {
    const q = new URLSearchParams(location.search).get('cpu2d');
    if (q === '1') return (_soft = true); if (q === '0') return (_soft = false);
    const c = document.createElement('canvas'), gl = c.getContext('webgl') || c.getContext('experimental-webgl'), ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    _soft = /swiftshader|llvmpipe|software/i.test(ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '');
  } catch (e) { _soft = false; }
  return _soft;
}
function target(ctx) {
  const real = ctx.get2D();
  if (!isSoftGL()) return [real, null];
  if (!_layer) { _layer = document.createElement('canvas'); _layer.width = W; _layer.height = H; _layer.lg = _layer.getContext('2d', { willReadFrequently: true }); }
  return [_layer.lg, real];
}
function present(real) { if (!real) return; real.setTransform(1, 0, 0, 1, 0, 0); real.globalAlpha = 1; real.globalCompositeOperation = 'source-over'; real.filter = 'none'; real.clearRect(0, 0, W, H); real.drawImage(_layer, 0, 0); }
export function quickScene(o) {
  const mk = (ctx, g, t) => ({ ctx, g, t, W, H, PAL, FONT, rng: ctx.rng, mem: ctx.fx ? ctx.fx.memory : 1, dur: o.duration, img, face: faceImg, state: ctx.state, isShot: ctx.isShot });
  const lad = (ctx, m) => { try { const pts = ctx.fx.LADDER.scale; if (m <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (m <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (m - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts[pts.length - 1][1]; } catch (e) { return 1; } };
  const base = g => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.shadowBlur = 0; g.shadowColor = 'transparent'; g.letterSpacing = '0px'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; };
  const mod = {
    id: o.id, title: o.title, cue: o.cue, memoryStart: o.memoryStart, memoryEnd: o.memoryEnd, duration: o.duration,
    autoSfx: o.autoSfx !== false, quality: 'v0',
    async load(ctx) {
      await loadAll([...(o.photos || []), ...(o.faces ? FACES.map(faceUrl) : [])]);
      if (o.extraLoad) await o.extraLoad(ctx);
    },
    setup(ctx) { ctx.state.sfxI = 0; if (o.setup) o.setup(ctx, mk(ctx, null, 0)); },
    update(t, ctx) {
      const [g, real] = target(ctx); base(g); g.clearRect(0, 0, W, H);
      if (o.minScale && ctx.fx) ctx.fx.overrides.scale = Math.max(o.minScale, lad(ctx, ctx.fx.memory));
      if (o.sfx && !ctx.isShot && ctx.audio) { const L = o.sfx; while (ctx.state.sfxI < L.length && t >= L[ctx.state.sfxI][0]) { const [at, nm, op] = L[ctx.state.sfxI++]; if (t - at < 0.5) { try { ctx.audio.play(nm, op || {}); } catch (e) {} } } }
      o.draw(g, t, mk(ctx, g, t)); base(g); present(real);
    },
    dispose(ctx) { if (o.dispose) o.dispose(ctx); },
    fallback: {
      setup(ctx) {},
      update(t, ctx) {
        const [g, real] = target(ctx); base(g); g.clearRect(0, 0, W, H);
        if (o.fallbackDraw) { o.fallbackDraw(g, t, mk(ctx, g, t)); base(g); present(real); return; }
        inkBG(g, [[W * 0.35, H * 0.5, 900, PAL.gold, 0.18]]);
        const first = (o.photos || []).map(p => img(p)).find(Boolean);
        if (first) polaroid(g, first, 400, 560, 520, { rot: -0.04, caption: o.title });
        const ttl = (o.title || o.id).toUpperCase();
        txt(g, ttl, 740, 520, { size: Math.min(170, Math.floor(660 / (ttl.length * 0.5))), color: PAL.gold, align: 'left' });
        txt(g, o.id, 740, 640, { font: 'mono', size: 64, color: PAL.polaroid });
        base(g); present(real);
      },
      dispose(ctx) {},
    },
  };
  if (o.hold) mod.hold = o.hold;
  if (o.autoFx) mod.autoFx = true;
  return mod;
}
