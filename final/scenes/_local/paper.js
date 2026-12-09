// scenes/_local/paper.js: the v3 PAPER-CUT COLLAGE kit (MASTER_PROMPT section 2). Used by every restyled scene.
// Everything heavy (torn layers + drop shadows + halftone + grain, die-cut stickers, label strips) is BAKED once into offscreen
// canvases and cached; a frame only composes drawImage() calls, so the 2D collage stays at 60 fps on integrated graphics.
// Every draw helper is a pure function of its arguments (seeded randomness only), so scenes stay pure functions of t.
import { W, H } from '../../engine/tokens.js';
import { loadImg, img, isSoftGL } from '../../engine/quick.js';
export { W, H, img, loadImg };
// Dec 9: the MEMORY sidebar (Polaroid wall + meter) is OFF for the whole show, per Jeda. The engine still runs it (selftest, cues), it just never paints (except EXPANDED, which is cue 19's centre YES grid).
try { if (typeof document !== 'undefined' && !document.getElementById('t10-nohud')) { const s = document.createElement('style'); s.id = 't10-nohud'; s.textContent = '#hud:not(.expanded){display:none!important}'; document.head.appendChild(s); } } catch (e) {}
// Dec 9 (Jeda): no webcam at all. The engine asks for it on the first click; refuse it here so the camera never switches on (S14 already uses the Florida photo).
try { if (typeof navigator !== 'undefined' && navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error('webcam off (Dec 9)')); } catch (e) {}

// ------------------------------------------------------------------ palette + type (section 2)
export const C = {
  cream: '#F4EBD8', coral: '#FF5A3C', mustard: '#FFC93C', teal: '#2FB8A6', violet: '#6C5CE7', bubble: '#FF8FB1',
  sky: '#3DA5F4', lime: '#9BDB4D', ink: '#14141A', white: '#FFFDF7', kraft: '#D9B98C', cream2: '#EADFC8', grey: '#9A968C',
};
// ONE handwritten face for everything: Caveat Bold (OFL, embedded by engine/fonts.js), set heavy with a same-colour stroke = marker.
export const MARKER = '"Caveat", "Ink Free", "Segoe Print", "Comic Sans MS", cursive';
export const TEAM = ['ryan', 'jeda', 'omar', 'aj', 'jilles', 'kayee', 'michael'];
export const NAMES = { ryan: 'RYAN', jeda: 'JEDA', omar: 'OMAR', aj: 'AJ', jilles: 'JILLES', kayee: 'KAYEE', michael: 'MICHAEL' };
export const BODY = { ryan: C.sky, jeda: C.bubble, omar: C.ink, aj: C.coral, jilles: C.mustard, kayee: C.teal, michael: C.violet };

// ------------------------------------------------------------------ math
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const E = {
  lin: k => clamp(k),
  inOut: k => { k = clamp(k); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; },
  out: k => 1 - Math.pow(1 - clamp(k), 3),
  in: k => Math.pow(clamp(k), 3),
  outBack: (k, s = 1.70158) => { k = clamp(k) - 1; return 1 + k * k * ((s + 1) * k + s); },
  spring: (k, w = 14) => { k = Math.max(0, k); return 1 - (1 + w * k) * Math.exp(-w * k) * Math.cos(0) ; },
  // overshoot-and-settle: 0 -> 1 with a damped wobble (k in seconds since trigger)
  pop: (k, f = 3.2, d = 6) => { if (k <= 0) return 0; return 1 - Math.exp(-d * k) * Math.cos(f * 2 * Math.PI * k); },
};
export const seg = (t, a, b, fn = E.inOut) => fn(clamp((t - a) / Math.max(1e-6, b - a)));
export function rngf(seed = 1) { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
const hash = n => { const x = Math.sin(n * 91.3458) * 47453.5453; return x - Math.floor(x); };
// stop-motion time: characters animate "on twos" (12 fps) while camera / backgrounds stay smooth
export const onTwos = (t, fps = 12) => Math.floor(t * fps + 1e-6) / fps;
// hand-held jitter that steps at fps (for cut-out boil / shake)
export function jitter(t, amp, seed = 1, fps = 12) { const n = Math.floor(t * fps) + seed * 131; return [(hash(n) - .5) * 2 * amp, (hash(n + 77) - .5) * 2 * amp]; }

// ------------------------------------------------------------------ canvas helpers
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
export function bake(w, h, fn) { const c = canvas(w, h); fn(c.getContext('2d'), c); return c; }
const CACHE = new Map();
export function cached(key, fn) { if (!CACHE.has(key)) { let v = null; try { v = fn(); } catch (e) { v = null; } CACHE.set(key, v); } return CACHE.get(key); }
export function reset(g) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.shadowBlur = 0; g.shadowColor = 'transparent'; g.shadowOffsetX = 0; g.shadowOffsetY = 0; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; try { g.letterSpacing = '0px'; } catch (e) {} }
// draw a baked canvas centred at (x, y) with rotation / scale / alpha
export function put(g, c, x, y, o = {}) {
  if (!c) return;
  const s = o.s ?? 1, sx = (o.sx ?? 1) * s, sy = (o.sy ?? 1) * s, ax = o.ax ?? 0.5, ay = o.ay ?? 0.5;
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale(sx, sy); if (o.alpha != null) g.globalAlpha *= clamp(o.alpha);
  if (o.op) g.globalCompositeOperation = o.op;
  const w = o.w ?? (o.h ? c.width * o.h / c.height : c.width), h = o.h ?? (o.w ? c.height * o.w / c.width : c.height);
  g.drawImage(c, -w * ax, -h * ay, w, h); g.restore();
}

// ------------------------------------------------------------------ torn paths
export function path(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
export function bounds(pts) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; } return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; }
// tornPath(points, jag, seed, step): closed polygon whose edges are subdivided and jittered (jagged torn paper edge).
// edges: optional array of booleans per edge (false = keep that edge straight, e.g. an edge that is off-screen)
export function tornPath(points, jag = 6, seed = 1, step = 12, edges = null) {
  const r = rngf(seed), out = [];
  for (let i = 0; i < points.length; i++) {
    const [ax, ay] = points[i], [bx, by] = points[(i + 1) % points.length];
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), n = Math.max(1, Math.round(L / step)), nx = -dy / (L || 1), ny = dx / (L || 1);
    const torn = !edges || edges[i];
    let lo = 0;
    for (let k = 0; k < n; k++) {
      const f = k / n; let off = 0;
      if (torn && k > 0) { lo = lo * 0.6 + (r() - 0.5) * jag * 1.2; off = lo + (r() - 0.5) * jag * (r() < 0.12 ? 2.2 : 0.9); }
      out.push([ax + dx * f + nx * off, ay + dy * f + ny * off]);
    }
  }
  return out;
}
export function tornRect(x, y, w, h, jag = 5, seed = 1, step = 10, edges = null) { return tornPath([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], jag, seed, step, edges); }
// a full-width band with a torn, gently waving top edge (bottom edge off-screen by default)
export function tornBand(yTop, yBot = H + 60, o = {}) {
  const r = rngf(o.seed || 3), pts = [], x0 = o.x0 ?? -60, x1 = o.x1 ?? W + 60, step = o.step ?? 14, jag = o.jag ?? 7, wave = o.wave ?? 14;
  const ph = r() * 6.28, ph2 = r() * 6.28, tilt = o.tilt ?? 0;
  let lo = 0;
  for (let x = x0; x <= x1; x += step) {
    lo = lo * 0.55 + (r() - 0.5) * jag * 1.3;
    const big = r() < 0.07 ? (r() - 0.3) * jag * 3 : 0;
    pts.push([x, yTop + Math.sin(x / 260 + ph) * wave + Math.sin(x / 97 + ph2) * wave * 0.35 + lo + big + (x - x0) / (x1 - x0) * tilt]);
  }
  if (o.botTorn) { const rb = []; for (let x = x1; x >= x0; x -= step) { lo = lo * 0.55 + (r() - 0.5) * jag * 1.3; rb.push([x, yBot + Math.sin(x / 230 + ph2) * wave * 0.8 + lo]); } pts.push(...rb); }
  else { pts.push([x1, yBot], [x0, yBot]); }
  return pts;
}

// ------------------------------------------------------------------ grain + halftone
let GRAIN = null;
export function grainTile() {
  if (GRAIN) return GRAIN;
  GRAIN = bake(256, 256, (g, c) => {
    const id = g.createImageData(256, 256), d = id.data, r = rngf(77);
    for (let i = 0; i < d.length; i += 4) { const v = 128 + (r() - 0.5) * 70; d[i] = v; d[i + 1] = v * 0.97; d[i + 2] = v * 0.9; d[i + 3] = 255; }
    g.putImageData(id, 0, 0);
    g.globalAlpha = 0.18; g.strokeStyle = '#6b5a40'; g.lineWidth = 0.7;      // paper fibres
    for (let i = 0; i < 60; i++) { const x = r() * 256, y = r() * 256, a = r() * 6.28, l = 4 + r() * 14; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.6) * l * 0.5, y + Math.sin(a + 0.6) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  });
  return GRAIN;
}
// overlay paper grain on the current clip / whole canvas (multiply-ish). amt 0..1
export function grain(g, amt = 0.12, x = 0, y = 0, w = W, h = H) {
  const p = g.createPattern(grainTile(), 'repeat'); if (!p) return;
  g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = amt; g.fillStyle = p; g.fillRect(x, y, w, h); g.restore();
}
// halftone dots inside the current clip: radius fades with distance from yFrom over depth px
export function halftone(g, x0, y0, x1, y1, color, o = {}) {
  const gap = o.gap ?? 22, rMax = o.r ?? 6.5, yFrom = o.yFrom ?? y0, depth = o.depth ?? 120, dir = o.dir ?? 1;
  g.save(); g.fillStyle = color; g.globalAlpha *= o.alpha ?? 0.55;
  let row = 0;
  for (let y = y0; y <= y1; y += gap * 0.866, row++) {
    const k = clamp(1 - (dir * (y - yFrom)) / depth); if (k <= 0.04) continue;
    const rr = rMax * k;
    for (let x = x0 + (row % 2 ? gap / 2 : 0); x <= x1; x += gap) { g.beginPath(); g.arc(x, y, rr, 0, 6.2832); g.fill(); }
  }
  g.restore();
}
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const f = v => Math.round(clamp(k < 0 ? v * (1 + k) : v + (255 - v) * k, 0, 255)); return `rgb(${f(r)},${f(g)},${f(b)})`; };
export { shade };

// ------------------------------------------------------------------ paper layers (baked)
// paperLayer(color, pts, o) -> {c, x, y, w, h}: fill + soft offset drop shadow + light torn-fibre rim + optional halftone + grain.
// Draw with drawLayer(g, layer, dx, dy).
export function paperLayer(color, pts, o = {}) {
  const b = bounds(pts), m = o.margin ?? 46, x0 = Math.floor(b.x0 - m), y0 = Math.floor(b.y0 - m);
  const c = canvas(b.w + m * 2, b.h + m * 2), g = c.getContext('2d');
  g.translate(-x0, -y0);
  const sh = o.shadow === false ? null : (o.shadow || [5, 9, 16, 0.32]);
  if (sh) { g.save(); g.shadowColor = `rgba(60,35,15,${sh[3]})`; g.shadowOffsetX = sh[0]; g.shadowOffsetY = sh[1]; g.shadowBlur = sh[2]; path(g, pts); g.fillStyle = color; g.fill(); g.restore(); }
  path(g, pts); g.fillStyle = color; g.fill();
  g.save(); path(g, pts); g.clip();
  if (o.gradient) { const gr = g.createLinearGradient(0, b.y0, 0, b.y1); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.08)'); g.fillStyle = gr; g.fillRect(b.x0, b.y0, b.w, b.h); }
  if (o.halftone) { const ht = o.halftone; halftone(g, b.x0, b.y0 - 10, b.x1, b.y0 + (ht.depth ?? 130), ht.color || shade(color, -0.25), { ...ht, yFrom: b.y0 + (ht.offset ?? 0) }); }
  if (o.grain !== false) grain(g, o.grain ?? 0.16, b.x0, b.y0, b.w, b.h);
  g.restore();
  if (o.rim !== false) { g.save(); path(g, pts); g.lineWidth = o.rimW ?? 3.2; g.strokeStyle = o.rimColor || 'rgba(255,253,245,0.55)'; g.stroke(); g.restore(); }
  return { c, x: x0, y: y0, w: c.width, h: c.height };
}
export function drawLayer(g, L, dx = 0, dy = 0, alpha = 1) { if (!L) return; if (alpha < 1) { g.save(); g.globalAlpha *= alpha; } g.drawImage(L.c, L.x + dx, L.y + dy); if (alpha < 1) g.restore(); }
// a layer drawn with a transform about its own centre (for flying pieces)
export function drawLayerT(g, L, cx, cy, rot = 0, s = 1, alpha = 1) {
  if (!L) return; const lx = L.x + L.w / 2, ly = L.y + L.h / 2;
  g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(s, s); g.globalAlpha *= alpha; g.drawImage(L.c, -L.w / 2, -L.h / 2); g.restore();
  return [lx, ly];
}

// ------------------------------------------------------------------ backgrounds
// the cream paper table with grain (baked once per colour)
export function paperBG(g, color = C.cream, o = {}) {
  const bg = cached('bg' + color + (o.vig ?? 1), () => bake(W, H, b => {
    b.fillStyle = color; b.fillRect(0, 0, W, H);
    grain(b, 0.22);
    const r = rngf(5); b.globalAlpha = 0.05; b.fillStyle = '#8a6a40';            // faint blotches
    for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, rr = 80 + r() * 260, gr = b.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(120,90,50,0.5)'); gr.addColorStop(1, 'rgba(120,90,50,0)'); b.fillStyle = gr; b.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    b.globalAlpha = 1;
    if ((o.vig ?? 1) > 0) { const v = b.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05); v.addColorStop(0, 'rgba(80,50,20,0)'); v.addColorStop(1, `rgba(80,50,20,${0.16 * (o.vig ?? 1)})`); b.fillStyle = v; b.fillRect(0, 0, W, H); }
  }));
  g.drawImage(bg, 0, 0);
}

// ------------------------------------------------------------------ stickers (die-cut, white outline + soft shadow)
// Michael's old funny sticker is shirtless (team feedback Dec 9): his funny face is now a clothed die-cut from the face library
// Jeda's own pick (Dec 9): her normal sticker is the red-kimono cut-out from the Charm photo she sent (no sword)
export const avatarUrl = (name, funny) => name === 'michael' && funny ? 'assets/people/michael/cut_02_sticker.png' : name === 'jeda' && !funny ? 'assets/people/jeda/cut_kimono_sticker.png' : `assets/avatars/${name}${funny ? '_funny' : ''}_sticker.png`;
export const avatarPlain = (name, funny) => name === 'michael' && funny ? 'assets/people/michael/cut_02.png' : `assets/avatars/${name}${funny ? '_funny' : ''}.png`;
export function loadAvatars(o = {}) {
  const list = []; for (const n of TEAM) { list.push(avatarUrl(n, false)); if (o.funny !== false) list.push(avatarUrl(n, true)); }
  return Promise.all(list.map(u => loadImg(u, 900)));
}
export const face = (name, funny) => img(avatarUrl(name, funny)) || img(avatarUrl(name, !funny)) || img('assets/faces/' + name + '.png');
// crop away fully transparent margins of an image (cut-out PNGs)
export function trimAlpha(im, pad = 4) {
  if (!im) return null;
  try {
    const c = im.getContext ? im : bake(im.width, im.height, g => g.drawImage(im, 0, 0));
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 <= x0 || y1 <= y0) return c;
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(c.width, x1 + pad); y1 = Math.min(c.height, y1 + pad);
    return bake(x1 - x0, y1 - y0, g => g.drawImage(c, x0, y0, x1 - x0, y1 - y0, 0, 0, x1 - x0, y1 - y0));
  } catch (e) { return im; }
}
// make a die-cut sticker from any image with transparency (or a photo): white outline by dilating the alpha, soft shadow.
export function sticker(im, o = {}) {
  if (!im) return null;
  const key = o.key; if (key && CACHE.has('st' + key)) return CACHE.get('st' + key);
  const maxW = o.w || im.width, s = maxW / im.width, w = Math.round(im.width * s), h = Math.round(im.height * s);
  const ol = o.outline ?? Math.max(6, Math.round(w * 0.018)), p = ol + 26;
  const sil = bake(w, h, g => { g.drawImage(im, 0, 0, w, h); g.globalCompositeOperation = 'source-in'; g.fillStyle = o.outlineColor || '#FFFFFF'; g.fillRect(0, 0, w, h); });
  const out = bake(w + p * 2, h + p * 2, g => {
    const ring = bake(w + p * 2, h + p * 2, rg => { for (let a = 0; a < 24; a++) { const an = a / 24 * 6.2832; rg.drawImage(sil, p + Math.cos(an) * ol, p + Math.sin(an) * ol); } rg.drawImage(sil, p, p); });
    g.save(); g.shadowColor = 'rgba(50,30,10,0.38)'; g.shadowBlur = 14; g.shadowOffsetX = 4; g.shadowOffsetY = 8; g.drawImage(ring, 0, 0); g.restore();
    g.drawImage(im, p, p, w, h);
  });
  if (key) CACHE.set('st' + key, out);
  return out;
}
// a rectangular photo cut out of a magazine: cover-crop into a torn-edged white-bordered card with a drop shadow (baked)
export function photoCut(im, w, h, o = {}) {
  const key = o.key; if (key && CACHE.has('pc' + key)) return CACHE.get('pc' + key);
  const bw = o.border ?? 12, m = 34;
  const out = bake(w + m * 2, h + m * 2, g => {
    const outer = tornRect(m, m, w, h, o.jag ?? 3.5, o.seed || 9, 9), inner = tornRect(m + bw, m + bw, w - bw * 2, h - bw * 2, 1.6, (o.seed || 9) + 1, 14);
    g.save(); g.shadowColor = 'rgba(50,30,10,0.4)'; g.shadowBlur = 16; g.shadowOffsetX = 5; g.shadowOffsetY = 9; path(g, outer); g.fillStyle = o.borderColor || C.white; g.fill(); g.restore();
    g.save(); path(g, inner); g.clip();
    if (im) coverDraw(g, im, m + bw, m + bw, w - bw * 2, h - bw * 2, o); else { g.fillStyle = '#888'; g.fillRect(m, m, w, h); }
    g.restore();
  });
  if (key) CACHE.set('pc' + key, out);
  return out;
}
export function coverDraw(g, im, x, y, w, h, o = {}) {
  const iw = im.width, ih = im.height, s = Math.max(w / iw, h / ih) * Math.max(1, o.zoom || 1);
  const sw = Math.min(iw, w / s), sh = Math.min(ih, h / s);
  const sx = clamp((iw - sw) * (o.fx ?? 0.5), 0, iw - sw), sy = clamp((ih - sh) * (o.fy ?? 0.5), 0, ih - sh);
  g.drawImage(im, sx, sy, sw, sh, x, y, w, h);
}
// Polaroid (paper look): white frame, photo square, marker caption optional, dev 0..1 = developing (milky -> photo)
export function polaroidCard(im, w, o = {}) {
  const key = o.key; if (key && CACHE.has('pol' + key)) return CACHE.get('pol' + key);
  const h = Math.round(w * 1.2), pad = Math.round(w * 0.06), pw = w - pad * 2, m = 30;
  const out = bake(w + m * 2, h + m * 2, g => {
    g.save(); g.shadowColor = 'rgba(50,30,10,0.42)'; g.shadowBlur = 18; g.shadowOffsetX = 5; g.shadowOffsetY = 10; g.fillStyle = '#FBF8F1'; g.fillRect(m, m, w, h); g.restore();
    g.save(); g.beginPath(); g.rect(m + pad, m + pad, pw, pw); g.clip(); if (im) coverDraw(g, im, m + pad, m + pad, pw, pw, o); else { g.fillStyle = '#9FB3B0'; g.fillRect(m + pad, m + pad, pw, pw); } g.restore();
    if (o.caption) marker(g, o.caption, m + w / 2, m + pad + pw + (h - pad - pw) * 0.55, { size: Math.min(w * 0.15, (w * 1.6) / Math.max(4, o.caption.length)), base: 'middle' });
    grain(g, 0.08, m, m, w, h);
  });
  if (key) CACHE.set('pol' + key, out);
  return out;
}
// draw the milky "undeveloped" veil over a Polaroid canvas made by polaroidCard (dev 0 = milky, 1 = developed)
export function developVeil(g, cx, cy, w, dev, rot = 0, s = 1) {
  if (dev >= 1) return; const h = w * 1.2, pad = w * 0.06, pw = w - pad * 2;
  g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(s, s);
  const a = 1 - E.inOut(dev); g.globalAlpha = a; const gr = g.createRadialGradient(-pw * 0.2, -h / 2 + pad + pw * 0.3, 10, 0, -h / 2 + pad + pw / 2, pw); gr.addColorStop(0, '#c5d3d0'); gr.addColorStop(1, '#8fa5a2');
  g.fillStyle = gr; g.fillRect(-w / 2 + pad, -h / 2 + pad, pw, pw); g.restore();
}

// ------------------------------------------------------------------ tape, marker type, strips
export function tape(g, x, y, rot = 0, w = 150, h = 44, o = {}) {
  g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha *= o.alpha ?? 0.82;
  const r = rngf(o.seed || ((x * 7 + y * 13) | 0)); g.beginPath(); g.moveTo(-w / 2, -h / 2);
  const zig = (x0, y0, y1, dir) => { const n = 6; for (let i = 1; i <= n; i++) g.lineTo(x0 + (i % 2 ? dir * (3 + r() * 4) : 0), y0 + (y1 - y0) * i / n); };
  g.lineTo(w / 2, -h / 2); zig(w / 2, -h / 2, h / 2, 1); g.lineTo(-w / 2, h / 2); zig(-w / 2, h / 2, -h / 2, -1); g.closePath();
  g.fillStyle = o.color || 'rgba(236,226,196,1)'; g.shadowColor = 'rgba(60,40,20,0.18)'; g.shadowBlur = 4; g.shadowOffsetY = 2; g.fill();
  g.shadowColor = 'transparent'; g.globalAlpha *= 0.35; g.fillStyle = '#fff'; g.fillRect(-w / 2 + 6, -h / 2 + 5, w - 12, h * 0.22);
  g.restore();
}
// marker(g, s, x, y, o): handwritten marker type. o: {size, color, rot, align, base, outline (colour of a thick paper outline), outlineW, alpha, sc, shadow}
export function marker(g, s, x, y, o = {}) {
  const size = o.size || 120;
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.sc != null) g.scale(o.sc, o.scy ?? o.sc); g.globalAlpha *= o.alpha ?? 1;
  g.font = `700 ${size}px ${o.font || MARKER}`; g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'alphabetic'; g.lineJoin = 'round'; g.lineCap = 'round';
  try { g.letterSpacing = (o.ls ?? size * 0.02) + 'px'; } catch (e) {}
  if (o.shadow !== false && (o.outline || o.shadow)) { g.shadowColor = 'rgba(50,30,10,0.35)'; g.shadowBlur = size * 0.06; g.shadowOffsetX = size * 0.02; g.shadowOffsetY = size * 0.04; }
  if (o.outline) { g.lineWidth = o.outlineW ?? size * 0.24; g.strokeStyle = o.outline; g.strokeText(s, 0, 0); }
  g.shadowColor = 'transparent';
  g.lineWidth = o.bold ?? size * 0.075; g.strokeStyle = o.color || C.ink; g.strokeText(s, 0, 0);
  g.fillStyle = o.color || C.ink; g.fillText(s, 0, 0);
  g.restore();
}
export function measure(s, size, font) { const c = cached('measure', () => canvas(4, 4)).getContext('2d'); c.font = `700 ${size}px ${font || MARKER}`; return c.measureText(s).width + size * 0.08 * s.length * 0.25; }
// a torn white paper strip label with a marker word (baked per text). Returns the canvas; place with put().
export function strip(s, o = {}) {
  const size = o.size || 72, key = 'strip' + s + size + (o.color || '') + (o.paper || '') + (o.w || '');
  return cached(key, () => {
    const tw = o.w || measure(s, size) + size * 1.1, th = size * 1.15, m = 30;
    const fit = Math.min(size, size * (tw * 0.84) / Math.max(1, measure(s, size)));
    return bake(tw + m * 2, th + m * 2, g => {
      const pts = tornRect(m, m, tw, th, o.jag ?? 3, (s.length * 31 + size) | 0, 9);
      g.save(); g.shadowColor = 'rgba(50,30,10,0.35)'; g.shadowBlur = 10; g.shadowOffsetX = 3; g.shadowOffsetY = 6; path(g, pts); g.fillStyle = o.paper || C.white; g.fill(); g.restore();
      g.save(); path(g, pts); g.clip(); grain(g, 0.1, m, m, tw, th); g.restore();
      marker(g, s, m + tw / 2, m + th * 0.53, { size: fit, color: o.color || C.ink, base: 'middle', shadow: false });
    });
  });
}
// big title word: marker letters on their own torn paper patches (ransom-note-free: one paper behind the whole word)
export function titleCard(s, o = {}) {
  const size = o.size || 200, key = 'title' + s + size + (o.paper || '') + (o.color || '') + (o.font || '');
  return cached(key, () => {
    const tw = measure(s, size, o.font) + size * (o.font ? 0.5 : 0.7), th = size * 1.08, m = 40;
    return bake(tw + m * 2, th + m * 2, g => {
      const pts = tornRect(m, m, tw, th, o.jag ?? 6, (s.length * 17 + size) | 0, 12);
      g.save(); g.shadowColor = 'rgba(50,30,10,0.38)'; g.shadowBlur = 16; g.shadowOffsetX = 5; g.shadowOffsetY = 10; path(g, pts); g.fillStyle = o.paper || C.mustard; g.fill(); g.restore();
      g.save(); path(g, pts); g.clip(); if (o.halftone !== false) halftone(g, m, m, m + tw, m + th, shade(o.paper || C.mustard, -0.18), { gap: 20, r: 5, depth: th * 0.8, alpha: 0.4 }); grain(g, 0.14, m, m, tw, th); g.restore();
      g.save(); path(g, pts); g.lineWidth = 3; g.strokeStyle = 'rgba(255,253,245,0.6)'; g.stroke(); g.restore();
      marker(g, s, m + tw / 2, m + th * 0.56, { size, color: o.color || C.ink, base: 'middle', shadow: false, font: o.font, bold: o.font ? size * 0.03 : undefined });
    });
  });
}
// scribble-draw reveal of marker text (k 0..1): a jagged wipe from left to right
export function markerReveal(g, s, x, y, k, o = {}) {
  if (k <= 0) return; const size = o.size || 160, w = measure(s, size) + size * 0.5, align = o.align || 'center';
  const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.translate(-x, -y);
  if (k < 1) { g.beginPath(); const edge = left - size * 0.2 + (w + size * 0.4) * E.out(k); g.moveTo(left - size, y - size * 1.4); for (let i = 0; i <= 10; i++) g.lineTo(edge + (i % 2 ? size * 0.12 : -size * 0.08), y - size * 1.4 + i * size * 0.28); g.lineTo(left - size, y + size * 1.4); g.closePath(); g.clip(); }
  marker(g, s, x, y, { ...o, rot: 0 });
  g.restore();
}

// ------------------------------------------------------------------ paper puppets: real die-cut head sticker on a flat paper body
// puppet(g, name, x, y, o): (x, y) = between the feet. o: {s (1 = ~560 px tall), color, funny, armL, armR (rad, 0 = hanging down, + = raise outward),
//   legL, legR, tilt, squash, headTilt, headDx, headDy, flip, hands:[fnL, fnR] (draw a prop at the hand), shoes, bareL/bareR, noLegs, alpha}
export function puppet(g, name, x, y, o = {}) {
  const s = o.s ?? 1, col = o.color || BODY[name] || C.sky, dark = shade(col === C.ink ? '#2a2a33' : col, -0.28);
  const sq = o.squash ?? 1, legC = o.legColor || (name === 'omar' ? '#22222b' : '#3a3550');
  g.save(); g.translate(x, y); if (o.alpha != null) g.globalAlpha *= o.alpha; g.scale(s * (o.flip ? -1 : 1) / Math.sqrt(sq), s * sq); g.rotate(o.tilt || 0);
  // contact shadow
  if (o.shadow !== false) { g.save(); g.fillStyle = 'rgba(60,35,15,0.22)'; g.beginPath(); g.ellipse(0, 4, 120, 18, 0, 0, 6.2832); g.fill(); g.restore(); }
  const legH = 170, torsoW = 200, torsoH = 210, hipY = -legH, shY = hipY - torsoH + 26;
  const limb = (px, py, ang, len, wid, color, end) => {
    g.save(); g.translate(px, py); g.rotate(ang);
    g.fillStyle = color; g.shadowColor = 'rgba(50,30,10,0.28)'; g.shadowBlur = 6; g.shadowOffsetY = 3;
    rr(g, -wid / 2, -wid * 0.3, wid, len + wid * 0.3, wid * 0.45); g.fill(); g.shadowColor = 'transparent';
    if (end) end(g, len, wid);
    fastener(g, 0, 0, wid * 0.16); g.restore();
  };
  // legs
  if (!o.noLegs) {
    const shoe = (bare) => (g2, len, wid) => { if (bare) { g2.fillStyle = '#E8B994'; rr(g2, -wid * 0.45, len - 10, wid * 0.95, 30, 12); g2.fill(); } else { g2.fillStyle = o.shoe || '#7a4a2a'; rr(g2, -wid * 0.55, len - 12, wid * 1.5, 34, 14); g2.fill(); g2.fillStyle = 'rgba(255,255,255,0.25)'; g2.fillRect(-wid * 0.4, len - 6, wid * 1.1, 5); } };
    limb(-44, hipY + 10, o.legL ?? 0.03, legH - 14, 56, legC, shoe(o.bareL));
    limb(44, hipY + 10, o.legR ?? -0.03, legH - 14, 56, legC, shoe(o.bareR));
  }
  const hand = (fn) => (g2, len, wid) => { g2.fillStyle = '#E8B994'; g2.beginPath(); g2.arc(0, len + 6, wid * 0.52, 0, 6.2832); g2.fill(); if (fn) { g2.save(); g2.translate(0, len + 6); fn(g2); g2.restore(); } };
  // back arm (left)
  limb(-torsoW / 2 + 10, shY + 16, (o.armL ?? 0.12), 168, 48, dark, hand(o.hands && o.hands[0]));
  // torso: baked torn-paper rounded body
  const torso = cached('torso' + col, () => bake(torsoW + 60, torsoH + 60, b => {
    const pts = tornPath(roundPts(30, 30, torsoW, torsoH, 60), 2.5, 41, 10);
    b.save(); b.shadowColor = 'rgba(50,30,10,0.32)'; b.shadowBlur = 12; b.shadowOffsetX = 4; b.shadowOffsetY = 7; path(b, pts); b.fillStyle = col; b.fill(); b.restore();
    b.save(); path(b, pts); b.clip(); halftone(b, 30, 30, 30 + torsoW, 30 + torsoH, shade(col === C.ink ? '#3a3a44' : col, -0.2), { gap: 16, r: 4.5, yFrom: 30 + torsoH, depth: torsoH * 0.6, dir: -1, alpha: 0.45 }); grain(b, 0.14, 30, 30, torsoW, torsoH); b.restore();
    b.save(); path(b, pts); b.lineWidth = 3; b.strokeStyle = 'rgba(255,253,245,0.5)'; b.stroke(); b.restore();
  }));
  g.drawImage(torso, -torsoW / 2 - 30, hipY - torsoH - 30 + 12);
  // head sticker (real face), sits on the shoulders
  const im = o.img || face(name, o.funny);
  const hs = o.headSize || 300;
  if (im) {
    const hw = hs * im.width / im.height;
    g.save(); g.translate((o.headDx || 0), shY + 34 + (o.headDy || 0)); g.rotate(o.headTilt || 0); if (o.flip) g.scale(-1, 1);
    g.drawImage(im, -hw / 2, -hs * 0.86, hw, hs);
    if (o.headExtra) o.headExtra(g, hw, hs);
    g.restore();
  }
  // front arm (right) on top of the shoulders
  limb(torsoW / 2 - 10, shY + 16, -(o.armR ?? 0.12), 168, 48, col === C.ink ? '#2a2a33' : shade(col, -0.08), hand(o.hands && o.hands[1]));
  g.restore();
}
function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
export { rr as roundRect };
export function roundPts(x, y, w, h, r, n = 6) {
  const pts = [], cs = [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]];
  for (const [cx, cy, a0] of cs) for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return pts;
}
// brass fastener dot (the paper-puppet joint)
export function fastener(g, x, y, r = 7) {
  g.save(); g.fillStyle = '#C9A13B'; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
  g.fillStyle = 'rgba(255,240,180,0.8)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.38, 0, 6.2832); g.fill(); g.restore();
}

// ------------------------------------------------------------------ paper props
export function star(g, x, y, r, color = C.mustard, rot = 0, n = 5) {
  g.save(); g.translate(x, y); g.rotate(rot); g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.2832 - Math.PI / 2, rr2 = i % 2 ? r * 0.45 : r; g.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
  g.closePath(); g.shadowColor = 'rgba(50,30,10,0.3)'; g.shadowBlur = 6; g.shadowOffsetY = 3; g.fillStyle = color; g.fill();
  g.shadowColor = 'transparent'; g.lineWidth = 3; g.strokeStyle = 'rgba(255,253,245,0.6)'; g.stroke(); g.restore();
}
export function sweatDrop(g, x, y, s = 1, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.beginPath(); g.moveTo(0, -30); g.bezierCurveTo(14, -8, 20, 6, 0, 18); g.bezierCurveTo(-20, 6, -14, -8, 0, -30);
  g.fillStyle = C.sky; g.shadowColor = 'rgba(50,30,10,0.3)'; g.shadowBlur = 5; g.shadowOffsetY = 2; g.fill(); g.shadowColor = 'transparent'; g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(-5, 0, 4, 8, 0.3, 0, 6.2832); g.fill(); g.restore();
}
export function spiral(g, x, y, r, rot = 0, color = C.ink, w = 7) {
  g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); for (let a = 0; a < 6.2832 * 2.6; a += 0.2) { const rr2 = r * a / (6.2832 * 2.6); g.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
  g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); g.restore();
}
export function heart(g, x, y, s, color = C.coral, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.beginPath(); g.moveTo(0, 0.35); g.bezierCurveTo(-1.1, -0.35, -0.55, -1.15, 0, -0.55); g.bezierCurveTo(0.55, -1.15, 1.1, -0.35, 0, 0.35);
  g.shadowColor = 'rgba(50,30,10,0.3)'; g.shadowBlur = 0.08; g.shadowOffsetY = 0.04; g.fillStyle = color; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 0.05; g.strokeStyle = 'rgba(255,253,245,0.7)'; g.stroke(); g.restore();
}
// speed lines / motion scribble (marker strokes)
export function speedLines(g, x, y, len, n, ang, seed = 1, color = C.ink, w = 8) {
  const r = rngf(seed); g.save(); g.strokeStyle = color; g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const o2 = (r() - 0.5) * len * 0.9, l = len * (0.4 + r() * 0.6); const cx = x + Math.cos(ang + Math.PI / 2) * o2, cy = y + Math.sin(ang + Math.PI / 2) * o2;
    g.lineWidth = w * (0.6 + r() * 0.7); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ang) * l, cy + Math.sin(ang) * l); g.stroke(); }
  g.restore();
}
// paper confetti (pure in t): little torn squares and circles in the palette
export function paperConfetti(g, t, o = {}) {
  const n = o.n || 120, r = rngf(o.seed || 5), cols = o.colors || [C.coral, C.mustard, C.teal, C.violet, C.bubble, C.sky, C.lime, C.white];
  const t0 = o.t0 || 0, spread = o.spread ?? 1.2, fall = H + 160;
  for (let i = 0; i < n; i++) {
    const x0 = (o.x0 ?? 0) + r() * (o.w ?? W), d = r() * spread, v = 260 + r() * 340, sway = 20 + r() * 60, ph = r() * 6.28, sz = 16 + r() * 22, c = cols[(r() * cols.length) | 0], sp = (r() - .5) * 10, fl = 3 + r() * 5, kind = r();
    let tt = t - t0 - d; if (tt < 0) continue;
    let dist = v * tt; if (dist > fall) { if (!o.loop) continue; dist %= fall; }
    const x = x0 + Math.sin(tt * 1.6 + ph) * sway, y = (o.y0 ?? -60) + dist;
    g.save(); g.translate(x, y); g.rotate(sp * tt); g.scale(1, Math.cos(tt * fl)); g.fillStyle = c;
    if (kind < 0.3) { g.beginPath(); g.arc(0, 0, sz * 0.4, 0, 6.2832); g.fill(); } else g.fillRect(-sz / 2, -sz * 0.32, sz, sz * 0.64);
    g.restore();
  }
}
// torn-paper wipe transition: a sheet of `color` slides across (k 0..1: enters 0..0.5, covers at 0.5, leaves 0.5..1)
export function tornWipe(g, k, color = C.mustard, seed = 4, dir = 1) {
  if (k <= 0 || k >= 1) return;
  const sheet = cached('wipe' + color + seed, () => paperLayer(color, tornPath([[0, -80], [W + 200, -80], [W + 200, H + 80], [0, H + 80]], 26, seed, 22, [false, false, false, true]).map(([x, y]) => [x, y]), { halftone: { gap: 26, r: 7, depth: 300 }, margin: 60 }));
  const x = dir > 0 ? lerp(W + 60, -W - 300, E.inOut(k)) : lerp(-W - 300, W + 60, E.inOut(k));
  drawLayer(g, sheet, x, 0);
}

// ------------------------------------------------------------------ deterministic one-shot sounds for scenes
// sfx(ctx, t, list): list = [[at, name, opts]] sorted by time; plays each once when t passes it (never in screenshot mode, never late by > 0.4 s)
export function sfx(ctx, t, list) {
  if (!ctx || ctx.isShot || !ctx.audio) return; const st = ctx.state; st._sfx = st._sfx || 0;
  while (st._sfx < list.length && t >= list[st._sfx][0]) { const [at, nm, op] = list[st._sfx++]; if (t - at < 0.4) { try { ctx.audio.play(nm, op || {}); } catch (e) {} } }
}

// ------------------------------------------------------------------ scene factory
// paperScene({ id, title, cue, memoryStart, memoryEnd, duration, load(ctx), setup(ctx), draw(g, t, ctx), sfx:[[t,name,opts]], hold(g, t, ctx),
//              fallbackDraw(g, t, ctx), dispose(ctx), ...extra exports (developAt, autoHud, keepLoops, transitionIn, autoFx ...) })
// Software-GL test machines draw into a CPU canvas and blit once (same trick as engine/quick.js); real GPUs draw straight on ctx.get2D().
let _layer = null;
function target(ctx) {
  const real = ctx.get2D();
  if (!isSoftGL()) return [real, null];
  if (!_layer) { _layer = canvas(W, H); _layer.lg = _layer.getContext('2d', { willReadFrequently: true }); }
  return [_layer.lg, real];
}
function present(real) { if (!real) return; reset(real); real.clearRect(0, 0, W, H); real.drawImage(_layer, 0, 0); }
// Dec 9 (Jeda): NO TV filter anywhere (no scanlines / CRT curve / static / grey / pixelation at low memory): every paper scene renders clean.
export const CLEAN_FX = { sat: 1, scale: 1, fps: 60, scan: 0, noise: 0, curve: 0, vig: 0.28, grain: 0.03 };
export function paperScene(o) {
  const { load, setup, draw, sfx: sounds, fallbackDraw, dispose, ...rest } = o;
  const run = (fn, t, ctx) => { const [g, real] = target(ctx); reset(g); g.clearRect(0, 0, W, H); fn(g, t, ctx); reset(g); present(real); };
  const mod = {
    ...rest, quality: 'v3-paper',
    async load(ctx) { await loadAvatars(); if (load) await load(ctx); },
    setup(ctx) { ctx.state._sfx = 0; if (setup) setup(ctx); },
    update(t, ctx) { if (ctx.fx && ctx.fx.overrides && o.cleanFx !== false) Object.assign(ctx.fx.overrides, CLEAN_FX); if (sounds) sfx(ctx, t, sounds); run(draw, t, ctx); },
    dispose(ctx) { if (dispose) dispose(ctx); },
    fallback: {
      setup(ctx) {},
      update(t, ctx) {
        run((g, tt, c) => {
          if (fallbackDraw) { try { fallbackDraw(g, tt, c); return; } catch (e) { reset(g); } }
          paperBG(g);
          drawLayer(g, cached('fbBand', () => paperLayer(C.coral, tornBand(760, H + 60, { seed: 11 }), { halftone: { gap: 22, r: 6 } })));
          drawLayer(g, cached('fbBand2', () => paperLayer(C.mustard, tornBand(900, H + 60, { seed: 12 }), {})));
          marker(g, (o.title || o.id).toUpperCase(), W / 2 - 160, 480, { size: 170, rot: -0.03 });
        }, t, ctx);
      },
      dispose(ctx) {},
    },
  };
  // no hold(): without it the engine keeps calling update(t) with t > duration, so draw() just keeps its idle motion going.
  return mod;
}

// ------------------------------------------------------------------ the Polaroid wall + MEMORY meter in the paper look (CSS only; engine/hud.js untouched)
let hudStyled = false;
export function styleHud() {
  if (hudStyled || typeof document === 'undefined') return; hudStyled = true;
  const st = document.createElement('style'); st.id = 'paper-hud';
  st.textContent = `
#hud .pf{background:#FBF8F1 !important;box-shadow:3px 7px 12px rgba(60,35,15,.38),0 1px 2px rgba(60,35,15,.4) !important;border-radius:1px !important}
#hud .cap{font-family:${MARKER} !important;color:${C.ink} !important}
#hud .meter{position:relative;margin-top:22px !important;padding:6px 18px 14px 18px;filter:drop-shadow(3px 7px 6px rgba(60,35,15,.35));transform:rotate(-1.4deg)}
#hud .meter::before{content:'';position:absolute;inset:0;z-index:-1;background:${C.white};
  clip-path:polygon(0% 6%,4% 0%,9% 4%,15% 1%,22% 5%,30% 0%,37% 3%,45% 1%,52% 5%,60% 0%,68% 4%,75% 1%,83% 5%,90% 0%,96% 4%,100% 1%,99% 30%,100% 62%,98% 100%,92% 96%,85% 100%,77% 97%,70% 100%,62% 96%,55% 100%,47% 97%,40% 100%,32% 96%,25% 100%,17% 97%,10% 100%,4% 96%,0% 100%,1% 64%,0% 30%)}
#hud .meter .lbl{font:700 46px/1 ${MARKER} !important;letter-spacing:.02em !important;color:${C.ink} !important;text-shadow:none !important}
#hud .meter .num{font:700 76px/0.85 ${MARKER} !important;color:${C.ink} !important;text-shadow:none !important}
#hud .meter .bar{height:20px !important;border-radius:3px !important;background:rgba(20,20,26,.08) !important;box-shadow:inset 0 0 0 3px ${C.ink} !important}
#hud .meter .bar i{border-radius:2px !important;background:linear-gradient(90deg,${C.coral},${C.mustard}) !important}
`;
  document.head.appendChild(st);
}
styleHud();
