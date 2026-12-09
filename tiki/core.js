// core.js: palette, math, drawing kit and the reusable sets of the Spinelli show ("Postcard" look).
// Every draw is a pure function of its inputs (beat progress p, live seconds L); seeded noise only.
'use strict';
const W = 1920, H = 1080;
const PAL = {
  green: '#0a6a45', greenD: '#0a4a32', greenL: '#2f8a5e', gold: '#f5b324', cream: '#fff3dc', paper: '#f6ecd8',
  ink: '#173a3f', brick: '#a9483a', brickD: '#86372d', trim: '#f4efe6', glass: '#9fb9b4', glassD: '#5f7d7b',
  sky0: '#2c4a6b', sky1: '#7d7aa3', sky2: '#f0b49a', sun0: '#3a3f6e', sun1: '#b0566c', sun2: '#ee8a5c', sun3: '#f8c77b',
  sea0: '#1f7a80', sea1: '#0d3f4a', coral: '#ef6f5e', teal: '#1b7f86', sand: '#f1d6a7',
};
const PLACES = { babson: [-71.262, 42.298], sarasota: [-82.545, 27.333], boston: [-71.009, 42.365] };
const rad = d => d * Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const eo = t => 1 - Math.pow(1 - clamp(t), 3);              // ease-out cubic
const eio = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }; // camera
const expo = t => (t = clamp(t), t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
const spring = (t, w = 14) => { t = Math.max(0, t); return 1 - (1 + w * t) * Math.exp(-w * t); };
const seg = (p, a, b, f = eio) => f(inv(a, b, p));          // sub-range of a beat
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
const lerpC = (a, b, t) => { const pa = hex(a), pb = hex(b); return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',')})`; };
function hex(c) { c = c.replace('#', ''); return [0, 2, 4].map(i => parseInt(c.substr(i, 2), 16)); }
function grad(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function circle(g, x, y, r, fill) { g.fillStyle = fill; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, Math.PI * 2); g.fill(); }
function offscreen(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// ---------- texture: grain + halftone, built once, drawn every frame ----------
let TEX = null;
function buildTex() {
  TEX = offscreen(W, H); const g = TEX.getContext('2d');
  const im = g.createImageData(W, H), r = rng(9);
  for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (r() - 0.5) * 34; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0);
}
function finish(g) { // poster finish: overlay grain + soft vignette
  if (!TEX) buildTex();
  g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.16; g.drawImage(TEX, 0, 0); g.restore();
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(20,10,30,0.28)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
}

// ---------- camera: draw a set in "set space" (1920x1080) through a zoom about a point ----------
function withCam(g, cam, fn) { // cam: {x, y, z} = set-space point at screen centre, zoom
  g.save(); g.translate(W / 2, H / 2); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y); fn(); g.restore();
}
const camLerp = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), t)) });
// Portal: outer set zooms into rect R (set coords); inner set is drawn clipped inside R and scaled so R becomes the full screen.
function portal(g, p, outerCam, R, drawOuter, drawInner) {
  // camera that frames rect R exactly (fit width)
  const zEnd = W / R.w, endCam = { x: R.x + R.w / 2, y: R.y + R.h / 2, z: zEnd };
  const cam = camLerp(outerCam, endCam, p);
  if (p < 1) withCam(g, cam, drawOuter);
  // where R lands on screen now
  const sx = W / 2 + (R.x - cam.x) * cam.z, sy = H / 2 + (R.y - cam.y) * cam.z, sw = R.w * cam.z, sh = R.h * cam.z;
  g.save(); g.beginPath(); g.rect(sx, sy, sw, sh); g.clip();
  g.translate(sx, sy); g.scale(sw / W, sh / H); drawInner(); g.restore();
}

// ---------- people (poster style) ----------
const SKIN = ['#f1c7a5', '#d9a27c', '#b77b55', '#8d5a3b', '#f3d2b6', '#c58c64'];
const HAIR = ['#2b1d16', '#4a3020', '#1a1412', '#7a5230', '#3a2a22', '#c9a26b'];
function person(g, x, y, s, o = {}) { // feet at (x,y); height ~ 120*s
  const skin = o.skin || SKIN[0], shirt = o.shirt || PAL.green, hair = o.hair || HAIR[0], pants = o.pants || '#2c3346';
  g.save(); g.translate(x, y); g.scale(s, s);
  if (o.shadow !== false) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(0, 0, 22, 5, 0, 0, 7); g.fill(); }
  if (!o.seated) { g.fillStyle = pants; rr(g, -13, -52, 11, 52, 5); g.fill(); rr(g, 2, -52, 11, 52, 5); g.fill(); }
  g.fillStyle = shirt; g.beginPath(); g.moveTo(-18, -52); g.quadraticCurveTo(-20, -98, 0, -100); g.quadraticCurveTo(20, -98, 18, -52); g.closePath(); g.fill();
  // arms
  const wave = o.wave || 0;
  g.strokeStyle = shirt; g.lineCap = 'round'; g.lineWidth = 9;
  g.beginPath(); g.moveTo(-15, -90); g.lineTo(-22, -62); g.stroke();
  g.beginPath(); g.moveTo(15, -90); g.lineTo(15 + 14 * Math.sin(wave) + (o.armUp ? 8 : 7), o.armUp ? -128 : -62); g.stroke();
  if (o.armUp) circle(g, 23 + 14 * Math.sin(wave), -132, 5.5, skin);
  circle(g, 0, -114, 15, skin);
  g.fillStyle = hair; g.beginPath(); g.arc(0, -117, 15.5, Math.PI * 1.02, Math.PI * 1.98); g.fill();
  if (o.long) { rr(g, -16, -118, 7, 26, 3); g.fill(); rr(g, 9, -118, 7, 26, 3); g.fill(); }
  if (o.cap) { g.fillStyle = o.cap; g.beginPath(); g.arc(0, -119, 16, Math.PI, 0); g.fill(); rr(g, 0, -122, 24, 5, 2); g.fill(); }
  g.restore();
}
// The seven of us: fixed looks so they read as the same people in every scene.
const TEAM = [
  { name: 'Omar', skin: SKIN[2], hair: HAIR[0], shirt: PAL.green },
  { name: 'Jeda', skin: SKIN[4], hair: HAIR[2], shirt: PAL.gold, long: true },
  { name: 'Ryan', skin: SKIN[0], hair: HAIR[3], shirt: PAL.green },
  { name: 'AJ', skin: SKIN[0], hair: HAIR[5], shirt: '#1f4f8a', cap: '#14213d' },
  { name: 'Jilles', skin: SKIN[0], hair: HAIR[5], shirt: PAL.gold },
  { name: 'Kayee', skin: SKIN[4], hair: HAIR[2], shirt: PAL.green, long: true },
  { name: 'Michael', skin: SKIN[4], hair: HAIR[0], shirt: PAL.coral },
];

// ---------- trees ----------
function pine(g, x, y, h, col = '#1f4a3a', col2 = '#2a5c47') {
  g.fillStyle = '#4a3527'; g.fillRect(x - h * 0.03, y - h * 0.12, h * 0.06, h * 0.12);
  for (let i = 0; i < 4; i++) {
    const t = i / 4, w = h * (0.42 - t * 0.08), yy = y - h * 0.1 - t * h * 0.24;
    g.fillStyle = i % 2 ? col2 : col; g.beginPath(); g.moveTo(x - w, yy); g.lineTo(x, yy - h * 0.42); g.lineTo(x + w, yy); g.closePath(); g.fill();
  }
}
function roundTree(g, x, y, h, col = '#3f7d4e', col2 = '#5a9a5c') {
  g.fillStyle = '#5a4030'; g.fillRect(x - h * 0.03, y - h * 0.45, h * 0.06, h * 0.45);
  circle(g, x, y - h * 0.62, h * 0.3, col); circle(g, x - h * 0.16, y - h * 0.52, h * 0.2, col); circle(g, x + h * 0.16, y - h * 0.5, h * 0.21, col);
  circle(g, x - h * 0.06, y - h * 0.72, h * 0.16, col2);
}
function palm(g, x, y, s, lean, col, col2) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = col2 || col;
  g.beginPath(); g.moveTo(-13, 0); g.quadraticCurveTo(-10 + lean * 400, -300, lean * 700, -560); g.lineTo(lean * 700 + 12, -556); g.quadraticCurveTo(10 + lean * 400, -300, 13, 0); g.fill();
  const tx = lean * 700 + 6, ty = -560; g.fillStyle = col;
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.42 + (i % 2) * 0.1, len = 210 + (i % 3) * 40;
    const ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * 0.55 + len * 0.45;
    g.beginPath(); g.moveTo(tx, ty);
    g.quadraticCurveTo(tx + Math.cos(a) * len * 0.55, ty + Math.sin(a) * len * 0.75 - 30, ex, ey);
    g.quadraticCurveTo(tx + Math.cos(a) * len * 0.5, ty + Math.sin(a) * len * 0.6 - 4, tx, ty + 8); g.fill();
  }
  g.restore();
}

// ================= SET: Babson campus (Olin Hall, the Babson World Globe in front of Coleman Hall) =================
// Olin Hall from the real building: brick piers, white floor bands, big gridded windows, white roofs with deep eaves on angled brackets.
const OLIN = { x: 360, y: 300, w: 1180, base: 760 };      // set coords
const OLIN120 = { x: 1095, y: 610, w: 96, h: 120 };        // the ground-floor window we fly into (16:9-ish after fit)
OLIN120.h = OLIN120.w * H / W;
// Olin Hall, from the real building: thick brick piers, recessed green-glass bays with white mullions and grey spandrels,
// a deep white cornice carried on big angled white brackets, a glass clerestory on the main wing, a pink granite base.
const OLINW = { base: 770, left: { x: 300, w: 560, top: 470, bays: 5 }, conn: { x: 860, w: 70 }, main: { x: 930, w: 670, top: 420, bays: 6 } };
function olinBays(g, x, w, top, bays, floors, litFn) {
  const base = OLINW.base, bw = w / bays, pw = 30, fh = (base - top) / floors;
  g.fillStyle = PAL.brick; g.fillRect(x, top, w, base - top);
  for (let i = 0; i < bays; i++) {
    const bx = x + i * bw + pw / 2, bwi = bw - pw;
    g.fillStyle = PAL.brickD; g.fillRect(bx, top, bwi, base - top);           // recess
    for (let f = 0; f < floors; f++) {
      const fy = top + f * fh, ground = f === floors - 1;
      const gy = fy + 12, gh = fh - (ground ? 44 : 34);
      const lit = litFn ? litFn(i, f) : 0;
      g.fillStyle = lit ? '#ffe2a0' : '#7f9f99'; g.fillRect(bx + 6, gy, bwi - 12, gh);
      if (!lit) { g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.moveTo(bx + 6, gy); g.lineTo(bx + 6 + (bwi - 12) * 0.55, gy); g.lineTo(bx + 6, gy + gh * 0.7); g.fill(); }
      g.fillStyle = PAL.trim; const mx = bx + 6, mw = bwi - 12;
      g.fillRect(mx, gy + gh * 0.28, mw, 3); g.fillRect(mx + mw / 3 - 1.5, gy, 3, gh); g.fillRect(mx + mw * 2 / 3 - 1.5, gy, 3, gh);
      g.strokeStyle = PAL.trim; g.lineWidth = 4; g.strokeRect(mx, gy, mw, gh);
      if (ground) { g.fillStyle = PAL.brick; g.fillRect(bx, gy + gh + 2, bwi, base - gy - gh - 2); g.fillStyle = '#d9d2c6'; g.fillRect(bx - 2, gy + gh, bwi + 4, 6); }
      else { g.fillStyle = '#cdc8bf'; g.fillRect(bx + 4, gy + gh + 2, bwi - 8, fh - gh - 14); }
    }
  }
  for (let i = 0; i <= bays; i++) { const px = x + i * bw - pw / 2; g.fillStyle = PAL.brick; g.fillRect(px, top, pw, base - top); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(px + pw - 6, top, 6, base - top); }
  g.fillStyle = '#c9a99a'; g.fillRect(x - 14, base - 16, w + 28, 16);
}
function cornice(g, x, w, y, bays) {
  const bw = w / bays;
  g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(x - 40, y + 34, w + 80, 14);
  for (let i = 0; i <= bays; i++) { const px = x + i * bw; g.fillStyle = '#efe9df'; g.beginPath(); g.moveTo(px - 15, y + 82); g.lineTo(px + 15, y + 82); g.lineTo(px + 30, y + 30); g.lineTo(px - 30, y + 30); g.closePath(); g.fill(); g.fillStyle = '#d6cfc3'; g.beginPath(); g.moveTo(px + 15, y + 82); g.lineTo(px + 30, y + 30); g.lineTo(px + 22, y + 30); g.lineTo(px + 8, y + 82); g.fill(); }
  g.fillStyle = PAL.trim; g.fillRect(x - 44, y, w + 88, 32); g.fillStyle = '#ddd6ca'; g.fillRect(x - 44, y + 26, w + 88, 6);
  g.fillStyle = '#ffffff'; g.fillRect(x - 48, y - 6, w + 96, 8);
}
function olinHall(g, L, lit120 = 0) {
  const { left: l, conn: c, main: m, base } = OLINW;
  // left two-storey wing
  olinBays(g, l.x, l.w, l.top, l.bays, 2, null);
  cornice(g, l.x, l.w, l.top - 32, l.bays);
  // glass connector with its white canopy
  g.fillStyle = '#5f7d7b'; g.fillRect(c.x, m.top - 20, c.w, base - m.top + 20);
  g.fillStyle = PAL.trim; for (let y = m.top; y < base; y += 58) g.fillRect(c.x, y, c.w, 5);
  g.fillStyle = PAL.trim; g.fillRect(c.x - 24, base - 120, c.w + 48, 12);
  // main wing: clerestory band above, two storeys of bays below
  g.fillStyle = '#6f8f8a'; g.fillRect(m.x + 22, m.top - 100, m.w - 44, 70);
  g.fillStyle = PAL.trim; for (let i = 0; i <= 14; i++) g.fillRect(m.x + 22 + i * (m.w - 44) / 14 - 2, m.top - 100, 4, 70);
  g.fillStyle = '#ffffff'; g.fillRect(m.x - 10, m.top - 124, m.w + 20, 24); g.fillStyle = '#ddd6ca'; g.fillRect(m.x - 10, m.top - 104, m.w + 20, 5);
  olinBays(g, m.x, m.w, m.top, m.bays, 2, (i, f) => (lit120 > 0 && f === 1 && i === 2) ? 1 : (L !== undefined && (i * 3 + f) % 7 === 3 ? 1 : 0));
  cornice(g, m.x, m.w, m.top - 32, m.bays);
}
function olin120Rect() { // the lit ground-floor window of bay 3 in the main wing, as a 16:9 rect
  const m = OLINW.main, bw = m.w / m.bays, pw = 30, fh = (OLINW.base - m.top) / 2;
  const bx = m.x + 2 * bw + pw / 2, bwi = bw - pw, gx = bx + 6, gw = bwi - 12, gy = m.top + fh + 12, gh = fh - 44;
  const h = gw * 9 / 16; return { x: gx, y: gy + gh * 0.28 + 3 + (gh * 0.72 - 3 - h) / 2, w: gw, h };
}
function babsonGlobe(g, cx, cy, R, rot, L) { // the Babson World Globe sculpture on its plinth
  g.fillStyle = '#d8d0c4'; rr(g, cx - R * 0.7, cy + R * 0.95, R * 1.4, R * 0.16, 6); g.fill();
  g.fillStyle = '#bdb4a7'; rr(g, cx - R * 0.5, cy + R * 0.82, R * 1.0, R * 0.16, 6); g.fill();
  globe(g, mkView({ lon0: rot, lat0: 18, R, cx, cy }), { land: '#3f8a4a', sea: '#2f6fb3', rimCol: 'rgba(60,50,40,0.5)', rimW: 3, grid: true, gridCol: 'rgba(255,255,255,0.18)' });
}
function campus(g, L, o = {}) {
  // sky: clear December late afternoon
  if (!o.noSky) { g.fillStyle = grad(g, 0, -400, 0, 820, [[0, '#4d7fae'], [0.6, '#a9c7dc'], [1, '#f3dcc0']]); g.fillRect(-2000, -1200, W + 4000, 2100); }
  // far pines
  const r = rng(3);
  for (let i = 0; i < 26; i++) { const x = -200 + i * 95 + r() * 40; pine(g, x, 770, 300 + r() * 220, '#24503d', '#2c5f48'); }
  // Coleman Hall (Georgian brick, arched windows) behind the globe, right
  const cx0 = 1660, ctop = 470;
  g.fillStyle = '#9b4434'; g.fillRect(cx0, ctop, 700, 300);
  g.fillStyle = '#efe7da'; g.fillRect(cx0 - 10, ctop - 14, 720, 16);
  for (let i = 0; i < 6; i++) { const wx = cx0 + 40 + i * 110; g.fillStyle = '#efe7da'; rr(g, wx - 5, ctop + 50, 70, 190, [35, 35, 0, 0]); g.fill(); g.fillStyle = '#56707a'; rr(g, wx, ctop + 55, 60, 180, [30, 30, 0, 0]); g.fill(); g.fillStyle = '#efe7da'; g.fillRect(wx + 28, ctop + 55, 4, 180); g.fillRect(wx, ctop + 140, 60, 4); }
  // lawn
  g.fillStyle = grad(g, 0, 760, 0, 1300, [[0, '#5d9a4f'], [1, '#3d7a3c']]); g.fillRect(-2000, 765, W + 4000, 1400);
  olinHall(g, L, o.lit120 || 0);
  // path + lamps
  g.fillStyle = '#c8c2b5'; g.beginPath(); g.moveTo(-300, 980); g.bezierCurveTo(500, 860, 900, 830, 1400, 800); g.lineTo(1420, 820); g.bezierCurveTo(900, 860, 500, 900, -300, 1040); g.fill();
  for (const [x, y, s] of [[300, 930, 1], [760, 870, 0.85], [1280, 830, 0.7]]) { g.fillStyle = '#2b2f36'; g.fillRect(x - 3 * s, y - 150 * s, 6 * s, 150 * s); circle(g, x, y - 152 * s, 9 * s, '#fff0c8'); }
  // the Babson World Globe (plinth always; the sphere unless it has lifted off)
  if (o.noGlobe) { g.fillStyle = '#d8d0c4'; rr(g, GLOBE.x - GLOBE.r * 0.7, GLOBE.y + GLOBE.r * 0.95, GLOBE.r * 1.4, GLOBE.r * 0.16, 6); g.fill(); g.fillStyle = '#bdb4a7'; rr(g, GLOBE.x - GLOBE.r * 0.5, GLOBE.y + GLOBE.r * 0.82, GLOBE.r, GLOBE.r * 0.16, 6); g.fill(); }
  else babsonGlobe(g, GLOBE.x, GLOBE.y, GLOBE.r, -40 + L * 4, L);
  // near trees framing
  roundTree(g, 120, 900, 380, '#2f6b45', '#3f7d4e'); roundTree(g, 640, 800, 210, '#4f8f4a', '#69a85a');
  if (o.people) for (let i = 0; i < 4; i++) person(g, 520 + i * 160, 900 + i * -20, 0.55, { shirt: [PAL.green, PAL.gold, '#2c5aa0', PAL.coral][i], skin: SKIN[i], hair: HAIR[i] });
}
const GLOBE = { x: 1765, y: 600, r: 120 };

// ================= SET: Olin 120, a Babson tiered case classroom =================
// From the real rooms: curved U-shaped tiers of light maple desks with black mesh chairs, dark carpet, warm downlights,
// whiteboards and a big screen at the front, wood-panelled front wall, a lectern.
function classroom(g, L, o = {}) {
  // back (front of room) wall + ceiling
  g.fillStyle = '#efe6d6'; g.fillRect(0, 0, W, 560);
  g.fillStyle = '#e4dccd'; g.fillRect(0, 0, W, 150);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) circle(g, 160 + i * 200, 50 + j * 60, 9, '#fffbe9');
  g.fillStyle = 'rgba(0,0,0,0.06)'; for (let i = 0; i < 12; i++) g.fillRect(i * 170, 0, 2, 150);
  // wood panelling
  g.fillStyle = '#c99b63'; g.fillRect(0, 430, W, 140); g.fillStyle = '#b8874f'; for (let i = 0; i < 24; i++) g.fillRect(i * 82, 430, 3, 140);
  // whiteboards + the screen
  g.fillStyle = '#d5d5d0'; g.fillRect(250, 200, 420, 220); g.fillStyle = '#fbfbf8'; g.fillRect(260, 210, 400, 200);
  g.fillStyle = '#d5d5d0'; g.fillRect(1250, 200, 420, 220); g.fillStyle = '#fbfbf8'; g.fillRect(1260, 210, 400, 200);
  g.fillStyle = '#2a2d33'; g.fillRect(700, 165, 520, 300);
  const SC = { x: 712, y: 177, w: 496, h: 276 };
  if (o.screen) { g.save(); g.beginPath(); g.rect(SC.x, SC.y, SC.w, SC.h); g.clip(); g.translate(SC.x, SC.y); g.scale(SC.w / W, SC.h / H); o.screen(); g.restore(); }
  else { g.fillStyle = '#e9eef0'; g.fillRect(SC.x, SC.y, SC.w, SC.h); }
  // lectern
  g.fillStyle = '#b07c45'; g.beginPath(); g.moveTo(330, 640); g.lineTo(350, 520); g.lineTo(470, 520); g.lineTo(490, 640); g.fill();
  g.fillStyle = '#8f6236'; g.fillRect(340, 515, 140, 14);
  // carpet
  g.fillStyle = grad(g, 0, 560, 0, H, [[0, '#4d4a52'], [1, '#2f2d35']]); g.fillRect(0, 560, W, H - 560);
  // tiers: curved rows of light maple desks, black chairs, students; front row is us
  const r = rng(77);
  for (let k = 3; k >= 0; k--) {
    const y = 640 + k * 120, half = 520 + k * 330, sag = 34 + k * 26, s = 0.9 + k * 0.38;
    // riser
    g.fillStyle = k % 2 ? '#3d3b43' : '#45434b';
    g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40; const xx = 960 - half + t * 2 * half, yy = y + 40 + Math.sin(t * Math.PI) * sag; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }
    g.lineTo(960 + half + 200, H + 200); g.lineTo(960 - half - 200, H + 200); g.fill();
    // people behind the desk row
    const n = 7 + k * 3;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, xx = 960 - half * 0.92 + t * 2 * half * 0.92, yy = y + Math.sin(t * Math.PI) * sag - 6;
      const us = (k === 0);
      const look = us ? TEAM[i] : { skin: SKIN[(r() * 6) | 0], hair: HAIR[(r() * 6) | 0], shirt: ['#7b8796', '#9a8f86', '#8c95a8', '#a3a09a', '#6f7d8c'][(r() * 5) | 0], long: r() < 0.4 };
      if (us || r() < 0.82) person(g, xx, yy + 6, s * 0.95, { ...look, seated: true, shadow: false, armUp: us && o.wave ? (i === 3) : false, wave: L * 6 });
    }
    // desk surface (maple with wood edge)
    g.fillStyle = '#e8d2ae';
    g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40; const xx = 960 - half + t * 2 * half, yy = y + Math.sin(t * Math.PI) * sag; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }
    for (let i = 40; i >= 0; i--) { const t = i / 40; const xx = 960 - half + t * 2 * half, yy = y + 30 * s * 0.6 + Math.sin(t * Math.PI) * sag; g.lineTo(xx, yy); }
    g.fill();
    g.strokeStyle = '#b5884f'; g.lineWidth = 6 * s * 0.6; g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40; const xx = 960 - half + t * 2 * half, yy = y + 30 * s * 0.6 + Math.sin(t * Math.PI) * sag; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke();
    // desk front panel
    g.fillStyle = '#d8c09a';
    g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40; const xx = 960 - half + t * 2 * half, yy = y + 33 * s * 0.6 + Math.sin(t * Math.PI) * sag; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }
    for (let i = 40; i >= 0; i--) { const t = i / 40; const xx = 960 - half + t * 2 * half, yy = y + 33 * s * 0.6 + 34 * s + Math.sin(t * Math.PI) * sag; g.lineTo(xx, yy); }
    g.fill();
  }
  return SC;
}
const SCREEN = { x: 712, y: 177, w: 496, h: 276 };

// ================= Earth (poster globe), used for the Babson globe, the world, and the coast map =================
function ortho(lon, lat, lon0, lat0, R, cx, cy) {
  const l = rad(lon - lon0), p = rad(lat), p0 = rad(lat0);
  const x = Math.cos(p) * Math.sin(l);
  const y = Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l);
  const z = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l);
  return [cx + R * x, cy - R * y, z];
}
function toVec(lon, lat) { const a = rad(lon), b = rad(lat); return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)]; }
function toLL(v) { const r = Math.hypot(...v); return [Math.atan2(v[1], v[0]) * 180 / Math.PI, Math.asin(v[2] / r) * 180 / Math.PI]; }
function gc(A, B, n) {
  const a = toVec(...A), b = toVec(...B), om = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)), out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, s1 = Math.sin((1 - t) * om) / Math.sin(om), s2 = Math.sin(t * om) / Math.sin(om); out.push([...toLL([a[0] * s1 + b[0] * s2, a[1] * s1 + b[1] * s2, a[2] * s1 + b[2] * s2]), t]); }
  return out;
}
// Land drawn from polygon rings; rings that cross the horizon are clipped by drawing only when all visible, else per-point clamp.
function earth(g, o) {
  const { lon0, lat0, R, cx, cy } = o;
  g.save();
  g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fillStyle = o.sea || PAL.sea0; g.fill();
  g.clip();
  g.fillStyle = o.land || PAL.green;
  const cull = o.cull !== false;
  for (const ring of GEO.world) {
    // quick reject using first point visibility for big zooms
    let any = false; const pts = [];
    for (let i = 0; i < ring.length; i += 2) {
      const lo = ring[i], la = ring[i + 1];
      let [x, y, z] = ortho(lo, la, lon0, lat0, R, cx, cy);
      if (z < 0) { const k = 1 / Math.hypot(x - cx, y - cy) * R || 0; x = cx + (x - cx) * k; y = cy + (y - cy) * k; } else any = true;
      pts.push(x, y);
    }
    if (!any) continue;
    if (cull) { let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9; for (let i = 0; i < pts.length; i += 2) { mnx = Math.min(mnx, pts[i]); mxx = Math.max(mxx, pts[i]); mny = Math.min(mny, pts[i + 1]); mxy = Math.max(mxy, pts[i + 1]); } if (mxx < -50 || mnx > W + 50 || mxy < -50 || mny > H + 50) continue; }
    g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill();
  }
  if (o.rim !== false) { // shading: light from upper left, a soft terminator, a thin bright rim
    const sh = g.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R * 1.02);
    sh.addColorStop(0, 'rgba(255,248,225,0.22)'); sh.addColorStop(0.6, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(10,20,40,0.38)');
    g.fillStyle = sh; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  }
  g.restore();
}
// Route Babson → Sarasota lifted off the globe; returns screen points
function routePts(lon0, lat0, R, cx, cy, lift = 0.1, A = PLACES.babson, B = PLACES.sarasota) {
  return gc(A, B, 90).map(([lo, la, t]) => { const [x, y, z] = ortho(lo, la, lon0, lat0, R, cx, cy); const l = 1 + lift * Math.sin(t * Math.PI); return [cx + (x - cx) * l, cy + (y - cy) * l, z, t]; });
}
function drawRoute(g, pts, upto, col = PAL.cream, w = 6) {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.setLineDash([]);
  g.beginPath(); let started = false;
  for (const [x, y, z, t] of pts) { if (t > upto) break; if (!started) { g.moveTo(x, y); started = true; } else g.lineTo(x, y); }
  g.stroke();
}
function pin(g, x, y, s, col = PAL.gold, ring = PAL.ink) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(0, 2, 10, 4, 0, 0, 7); g.fill();
  g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-6, -12, -16, -20, -16, -32); g.arc(0, -32, 16, Math.PI, 0); g.bezierCurveTo(16, -20, 6, -12, 0, 0); g.fill();
  circle(g, 0, -32, 6.5, ring);
  g.restore();
}

// ================= SET: Sarasota Bay at sunset, with the tiki boat =================
const BOAT = { x: 1150, y: 870, s: 1.05 };
function bay(g, L, o = {}) {
  const HZ = 600;
  g.fillStyle = grad(g, 0, -300, 0, HZ, [[0, PAL.sun0], [0.5, PAL.sun1], [0.8, PAL.sun2], [1, PAL.sun3]]); g.fillRect(-800, -600, W + 1600, HZ + 600);
  // sun with poster cuts
  const sy = HZ - 20 + (o.sunset || 0) * 120;
  g.save(); g.beginPath(); g.rect(-800, -600, W + 1600, HZ + 600); g.clip();
  g.beginPath(); g.arc(1320, sy, 170, 0, 7); g.clip();
  g.fillStyle = '#fff0c9'; g.fillRect(1100, sy - 200, 450, 400);
  g.fillStyle = PAL.sun3; for (let k = 0; k < 6; k++) g.fillRect(1100, sy - 20 - k * 24, 450, 4 + k * 1.3);
  g.restore();
  // Sarasota skyline + Ringling bridge silhouette, far shore
  const r = rng(12); let x = 40;
  g.fillStyle = '#6a4466';
  while (x < 980) { const w = 36 + r() * 64, h = 28 + Math.pow(r(), 1.5) * 170; g.fillRect(x, HZ - h, w, h); x += w + 5 + r() * 18; }
  g.strokeStyle = '#6a4466'; g.lineWidth = 7; g.beginPath(); g.moveTo(980, HZ - 6); g.quadraticCurveTo(1350, HZ - 70, 1900, HZ - 8); g.stroke();
  for (let i = 0; i < 9; i++) { const t = i / 8, bx = lerp(1010, 1880, t); g.fillRect(bx - 3, HZ - 8 - Math.sin(t * Math.PI) * 52, 6, 12 + Math.sin(t * Math.PI) * 52); }
  // shore lights (the hotels and clubs we reached glow when asked)
  if (o.shore) { const rr2 = rng(5); for (let i = 0; i < 90; i++) { const a = clamp(o.shore * 1.6 - i / 90); if (a > 0) circle(g, 30 + rr2() * 1860, HZ - 3 - rr2() * 6, 2.6, `rgba(255,236,170,${a})`); } }
  // water
  g.fillStyle = grad(g, 0, HZ, 0, H + 300, [[0, PAL.sea0], [1, PAL.sea1]]); g.fillRect(-800, HZ, W + 1600, H + 900);
  for (let k = 0; k < 20; k++) { const y = HZ + 8 + k * k * 1.5, w = 330 - k * 14, off = Math.sin(L * 0.8 + k) * 12; g.fillStyle = `rgba(255,232,180,${0.8 - k * 0.035})`; g.fillRect(1320 - w / 2 + off, y, Math.max(10, w), 3 + k * 0.4); }
  for (let k = 0; k < 26; k++) { const rr3 = rng(100 + k); const y = HZ + 30 + rr3() * 420, xx = rr3() * W + Math.sin(L * 0.5 + k) * 20; g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(xx, y, 60 + rr3() * 90, 3); }
  // the dock (left foreground)
  if (o.dock !== false) {
    g.fillStyle = '#8a5f3c'; g.fillRect(-100, 900, 760, 34); g.fillStyle = '#6e4a2e'; g.fillRect(-100, 932, 760, 12);
    for (let i = 0; i < 6; i++) { g.fillStyle = '#5a3c26'; g.fillRect(-60 + i * 130, 890, 18, 200); g.fillStyle = '#7a5434'; g.fillRect(-64 + i * 130, 882, 26, 12); }
  }
  tikiBoat(g, BOAT.x + Math.sin(L * 0.6) * 6, BOAT.y + Math.sin(L * 1.1) * 3, BOAT.s, L, o);
  palm(g, 60, 1120, 1.35, 0.06, '#0e3a35', '#123f3a');
  palm(g, 280, 1120, 1.0, -0.04, PAL.green, '#0d5238');
}
function tikiBoat(g, x, y, s, L, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s);
  // reflection
  g.fillStyle = 'rgba(10,40,50,0.35)'; g.beginPath(); g.ellipse(0, 26, 280, 18, 0, 0, 7); g.fill();
  // pontoons + deck
  g.fillStyle = '#d9dde0'; rr(g, -240, -8, 480, 26, 13); g.fill();
  g.fillStyle = '#b9c0c6'; rr(g, -240, 6, 480, 12, 6); g.fill();
  g.fillStyle = '#8a5f3c'; g.fillRect(-258, -40, 516, 32);
  g.fillStyle = '#6e4a2e'; g.fillRect(-258, -12, 516, 6);
  // rail
  g.strokeStyle = '#e9e2d4'; g.lineWidth = 4; g.beginPath(); g.moveTo(-250, -78); g.lineTo(250, -78); g.stroke();
  for (let i = -250; i <= 250; i += 50) { g.beginPath(); g.moveTo(i, -40); g.lineTo(i, -78); g.stroke(); }
  // bar in the middle
  g.fillStyle = '#7a4f2c'; g.fillRect(-110, -96, 220, 56); g.fillStyle = '#9c6a3c'; g.fillRect(-118, -102, 236, 10);
  // guests (count grows with o.guests 0..1); the seven of us when o.team
  const seats = o.seats || [-205, -160, -115, 115, 160, 205, -70, 70, -25, 25];
  const nG = o.seats ? o.seats.length : Math.round((o.guests || 0) * 10);
  for (let i = 0; i < seats.length; i++) {
    const sx = seats[i]; const show = i < nG;
    if (!show) continue;
    const pop = o.popT !== undefined ? (o.out ? 1 - spring(o.popT - i * 0.06, 16) : spring(o.popT - i * 0.06, 16)) : 1;
    if (pop < 0.02) continue;
    const lk = o.team ? TEAM[i % 7] : { skin: SKIN[i % 6], hair: HAIR[(i * 3) % 6], shirt: ['#2c7fb8', PAL.coral, '#f2c14e', '#7fb069', '#e56b6f', '#6d597a', '#f4a259', '#5c8001', '#3d5a80', '#ee6c4d'][i], long: i % 3 === 1 };
    g.save(); g.translate(sx, -40); g.scale(1, pop); person(g, 0, 0, 0.72, { ...lk, shadow: false, armUp: o.cheer && i % 2 === 0, wave: L * 5 + i }); g.restore();
  }
  // posts
  g.fillStyle = '#5c3b22';
  for (const px of [-236, -84, 84, 236]) g.fillRect(px - 6, -214, 12, 176);
  // thatched palapa roof
  g.fillStyle = '#c99a4b';
  g.beginPath(); g.moveTo(-310, -206); g.lineTo(-180, -278); g.lineTo(180, -278); g.lineTo(310, -206); g.closePath(); g.fill();
  g.fillStyle = '#b4843c'; g.beginPath(); g.moveTo(-180, -278); g.lineTo(180, -278); g.lineTo(150, -292); g.lineTo(-150, -292); g.fill();
  g.strokeStyle = '#a77632'; g.lineWidth = 3; for (let i = -300; i <= 300; i += 22) { g.beginPath(); g.moveTo(i * 0.6, -276); g.lineTo(i, -210); g.stroke(); }
  g.fillStyle = '#d8ad5c';
  for (let i = -306; i <= 306; i += 9) { g.beginPath(); g.moveTo(i - 5, -207); g.lineTo(i + 5, -207); g.lineTo(i + 1, -186 - ((i * 7) % 5)); g.fill(); }
  // holiday lights along the eave
  for (let i = 0; i <= 30; i++) { const t = i / 30, bx = lerp(-300, 300, t), by = -200 + Math.sin(t * Math.PI * 7) * 5; const tw = 0.6 + 0.4 * Math.sin(L * 3 + i * 1.7); circle(g, bx, by, 4.2, ['#ff6b6b', '#ffd166', '#06d6a0', '#ffffff'][i % 4]); g.fillStyle = `rgba(255,240,200,${0.25 * tw})`; g.beginPath(); g.arc(bx, by, 10, 0, 7); g.fill(); }
  g.restore();
}

// ================= SET: Sarasota from above (stylised coast, barrier keys, the marina) =================
const SRQ = { marina: [1180, 560] };
function sarasotaMap(g, L, o = {}) {
  g.fillStyle = '#3a9bb0'; g.fillRect(-500, -500, W + 1000, H + 1000);           // Gulf
  const r = rng(4);
  for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(r() * W, r() * H, 40 + r() * 80, 3); }
  // mainland (east)
  g.fillStyle = '#e9d7a8';
  g.beginPath(); g.moveTo(1040, -100); g.bezierCurveTo(1020, 180, 1120, 300, 1080, 470); g.bezierCurveTo(1060, 560, 1150, 640, 1120, 760); g.bezierCurveTo(1100, 860, 1180, 960, 1160, 1200); g.lineTo(2400, 1200); g.lineTo(2400, -100); g.fill();
  g.fillStyle = '#d9c38c'; g.beginPath(); g.moveTo(1090, -100); g.bezierCurveTo(1070, 180, 1170, 300, 1130, 470); g.bezierCurveTo(1110, 560, 1200, 640, 1170, 760); g.bezierCurveTo(1150, 860, 1230, 960, 1210, 1200); g.lineTo(2400, 1200); g.lineTo(2400, -100); g.fill();
  // green neighbourhood patches + roads
  g.fillStyle = '#a9c98a'; for (let i = 0; i < 40; i++) { const x = 1250 + r() * 640, y = r() * H; rr(g, x, y, 60 + r() * 90, 40 + r() * 60, 10); g.fill(); }
  g.strokeStyle = '#f7efd9'; g.lineWidth = 6; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(1150, i * 200 - 40); g.lineTo(W + 50, i * 200 + 20); g.stroke(); }
  g.beginPath(); g.moveTo(1500, -50); g.lineTo(1460, H + 50); g.stroke();
  // barrier keys (Anna Maria, Longboat, Lido, Siesta, Casey)
  g.fillStyle = '#f3e2b3';
  const key = (pts) => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) g.lineTo(...pts[i]); g.closePath(); g.fill(); };
  key([[700, -60], [760, -60], [820, 260], [790, 270]]);
  key([[800, 290], [830, 285], [930, 520], [905, 530]]);
  key([[920, 545], [950, 540], [990, 640], [960, 650]]);
  key([[975, 670], [1005, 665], [1050, 900], [1020, 905]]);
  key([[1035, 930], [1060, 925], [1100, 1180], [1075, 1185]]);
  // the marina + the boat icon
  const [mx, my] = SRQ.marina;
  g.fillStyle = '#c9b27a'; rr(g, mx - 40, my - 14, 80, 28, 8); g.fill();
  g.strokeStyle = '#8a5f3c'; g.lineWidth = 4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(mx - 30 + i * 20, my + 14); g.lineTo(mx - 30 + i * 20, my + 40); g.stroke(); }
}
// outreach targets: hundreds of real places (hotels, clubs, communities), spread over the real towns we emailed
const TOWNS = [ // name, x, y on the stylised map, count from our target lists
  ['Bradenton', 1330, 120, 52], ['Palmetto', 1300, 40, 10], ['Anna Maria', 760, 120, 8], ['Holmes Beach', 780, 200, 12], ['Longboat Key', 860, 400, 16],
  ['Lido Key', 950, 590, 2], ['Sarasota', 1260, 560, 79], ['Lakewood Ranch', 1650, 330, 12], ['Siesta Key', 1010, 760, 14], ['Osprey', 1210, 860, 3],
  ['Nokomis', 1200, 960, 4], ['Venice', 1230, 1050, 23], ['Ellenton', 1480, 70, 3], ['Parrish', 1700, 60, 3], ['Englewood', 1260, 1110, 12], ['North Port', 1600, 1060, 4],
];
function outreachPoints() { // a fixed list of ~300 positions, jittered around each town by its count
  const out = [], r = rng(21);
  for (const [n, x, y, c] of TOWNS) for (let i = 0; i < c * 1.0; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (18 + c * 1.1); out.push([x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d * 0.8, r()]); }
  return out;
}
const OUT = (() => { try { return outreachPoints(); } catch (e) { return []; } })();
function envelope(g, x, y, s, rot = 0, col = '#fffaf0') {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,0.15)'; rr(g, -15, -9, 32, 22, 3); g.fill();
  g.fillStyle = col; rr(g, -16, -11, 32, 22, 3); g.fill();
  g.strokeStyle = '#c9b99a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-16, -11); g.lineTo(0, 2); g.lineTo(16, -11); g.stroke();
  g.restore();
}

// ================= props =================
function plane(g, x, y, s, rot, col = '#fffaf0') { // top-down jet
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.save(); g.translate(10, 14);
  planeShape(g); g.fill(); g.restore();
  g.fillStyle = col; planeShape(g); g.fill();
  g.fillStyle = PAL.green; g.beginPath(); g.moveTo(-46, -3); g.lineTo(-60, -22); g.lineTo(-52, -22); g.lineTo(-36, -3); g.fill(); g.beginPath(); g.moveTo(-46, 3); g.lineTo(-60, 22); g.lineTo(-52, 22); g.lineTo(-36, 3); g.fill();
  g.restore();
}
function planeShape(g) {
  g.beginPath();
  g.moveTo(60, 0); g.quadraticCurveTo(56, -7, 40, -7); g.lineTo(8, -7); g.lineTo(-10, -52); g.lineTo(-22, -52); g.lineTo(-12, -7);
  g.lineTo(-46, -7); g.lineTo(-58, -22); g.lineTo(-66, -22); g.lineTo(-60, 0);
  g.lineTo(-66, 22); g.lineTo(-58, 22); g.lineTo(-46, 7); g.lineTo(-12, 7); g.lineTo(-22, 52); g.lineTo(-10, 52); g.lineTo(8, 7); g.lineTo(40, 7); g.quadraticCurveTo(56, 7, 60, 0);
  g.closePath();
}
function bigNum(g, text, x, y, size, col = PAL.cream, align = 'center', p = 1, stroke) {
  g.save(); g.font = `900 ${size}px Archivo`; g.textAlign = align; g.textBaseline = 'alphabetic';
  const a = eo(p);
  g.globalAlpha = clamp(p * 3); g.translate(x, y + (1 - a) * size * 0.25);
  if (stroke) { g.lineWidth = size * 0.06; g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(text, 0, 0); }
  g.fillStyle = col; g.fillText(text, 0, 0); g.restore();
}
function drawImageCover(g, img, x, y, w, h, fy = 0.5) { // fy: where to cut a tall photo (0 = keep the top, 0.5 = centre)
  if (!img || !img.naturalWidth) { g.fillStyle = '#555'; g.fillRect(x, y, w, h); return; }
  const ir = img.naturalWidth / img.naturalHeight, r = w / h; let sw, sh, sx, sy;
  if (ir > r) { sh = img.naturalHeight; sw = sh * r; sx = (img.naturalWidth - sw) / 2; sy = 0; } else { sw = img.naturalWidth; sh = sw / r; sx = 0; sy = (img.naturalHeight - sh) * fy; }
  g.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}
function postcard(g, x, y, w, h, rot, drawFace, opts = {}) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = 'rgba(0,0,0,0.25)'; rr(g, -w / 2 + 10, -h / 2 + 16, w, h, 10); g.fill();
  g.fillStyle = opts.paper || '#fffaf0'; rr(g, -w / 2, -h / 2, w, h, 10); g.fill();
  const m = opts.margin === undefined ? 18 : opts.margin;
  g.save(); rr(g, -w / 2 + m, -h / 2 + m, w - 2 * m, h - 2 * m - (opts.bottom || 0), 4); g.clip(); drawFace(-w / 2 + m, -h / 2 + m, w - 2 * m, h - 2 * m - (opts.bottom || 0)); g.restore();
  g.restore();
}
