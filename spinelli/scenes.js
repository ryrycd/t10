// scenes.js: the beats of the Spinelli show. BEATS[n] = { dur, draw(g, p, L, t) }:
// p = 0..1 progress of the beat's arrival (p = 0 is exactly the previous beat's end state), L = live seconds, t = seconds since the click.
'use strict';
const BEATS = [];
const TEXS = {};

// ---------------- fast globe: unit vectors precomputed once ----------------
let WV = null; // [{v: Float32Array xyz..., c: [x,y,z] centroid, r: angular radius cos}]
function prepGlobe() {
  WV = GEO.world.map(ring => {
    const n = ring.length / 2, v = new Float32Array(n * 3); let cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < n; i++) { const a = rad(ring[2 * i]), b = rad(ring[2 * i + 1]); const x = Math.cos(b) * Math.cos(a), y = Math.cos(b) * Math.sin(a), z = Math.sin(b); v[3 * i] = x; v[3 * i + 1] = y; v[3 * i + 2] = z; cx += x; cy += y; cz += z; }
    const m = Math.hypot(cx, cy, cz) || 1; cx /= m; cy /= m; cz /= m;
    let minDot = 1; for (let i = 0; i < n; i++) minDot = Math.min(minDot, v[3 * i] * cx + v[3 * i + 1] * cy + v[3 * i + 2] * cz);
    return { v, c: [cx, cy, cz], cosR: minDot, n };
  });
}
function basis(lon0, lat0) { // screen right (e1), screen up (e2), towards viewer (e3) in xyz
  const l = rad(lon0), p = rad(lat0);
  const e3 = [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
  const e1 = [-Math.sin(l), Math.cos(l), 0];
  const e2 = [-Math.sin(p) * Math.cos(l), -Math.sin(p) * Math.sin(l), Math.cos(p)];
  return [e1, e2, e3];
}
function proj(v, view) { const [e1, e2, e3] = view.B; const x = v[0] * e1[0] + v[1] * e1[1] + v[2] * e1[2], y = v[0] * e2[0] + v[1] * e2[1] + v[2] * e2[2], z = v[0] * e3[0] + v[1] * e3[1] + v[2] * e3[2]; return [view.cx + view.R * x, view.cy - view.R * y, z]; }
function llp(lon, lat, view) { return proj(toVec(lon, lat), view); }
function mkView(o) { return { ...o, B: basis(o.lon0, o.lat0) }; }
function globe(g, view, o = {}) {
  const { cx, cy, R } = view, [e1, e2, e3] = view.B;
  g.save();
  if (o.shadow !== false && R < 3000) { g.fillStyle = 'rgba(20,40,50,0.18)'; g.beginPath(); g.ellipse(cx + R * 0.06, cy + R * 0.1, R, R, 0, 0, 7); g.fill(); }
  g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fillStyle = o.sea || '#1f6f78'; g.fill(); g.clip();
  // latitude lines (poster detail)
  if (o.grid !== false && R < 2500) {
    g.strokeStyle = o.gridCol || 'rgba(255,243,220,0.10)'; g.lineWidth = 1.5;
    for (let lat = -60; lat <= 60; lat += 30) { g.beginPath(); let on = false; for (let lon = -180; lon <= 180; lon += 4) { const [x, y, z] = llp(lon, lat, view); if (z > 0) { on ? g.lineTo(x, y) : g.moveTo(x, y); on = true; } else on = false; } g.stroke(); }
  }
  g.fillStyle = o.land || '#3f9a5c';
  const cr = Math.min(1, (Math.hypot(W, H) / 2 + 40) / R); // screen radius in sphere units (for culling at high zoom)
  for (const ring of WV) {
    const c = ring.c, cz = c[0] * e3[0] + c[1] * e3[1] + c[2] * e3[2];
    // angular culling: ring entirely behind the horizon
    const sinR = Math.sqrt(Math.max(0, 1 - ring.cosR * ring.cosR));
    if (cz < -sinR) continue;
    if (R > 1200) { // off-screen culling at high zoom
      const cxs = c[0] * e1[0] + c[1] * e1[1] + c[2] * e1[2], cys = c[0] * e2[0] + c[1] * e2[1] + c[2] * e2[2];
      const sx = cx + R * cxs - W / 2, sy = cy - R * cys - H / 2;
      if (Math.hypot(sx, sy) - R * sinR > Math.hypot(W, H) / 2 + 20) continue;
    }
    const v = ring.v; g.beginPath();
    for (let i = 0; i < ring.n; i++) {
      const X = v[3 * i], Y = v[3 * i + 1], Z = v[3 * i + 2];
      let x = X * e1[0] + Y * e1[1] + Z * e1[2], y = X * e2[0] + Y * e2[1] + Z * e2[2]; const z = X * e3[0] + Y * e3[1] + Z * e3[2];
      if (z < 0) { const m = Math.hypot(x, y) || 1; x /= m; y /= m; }
      const px = cx + R * x, py = cy - R * y;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath(); g.fill();
    if (o.coast) { g.strokeStyle = o.coast; g.lineWidth = o.coastW || 3; g.stroke(); }
  }
  if (o.shade !== false) {
    const sh = g.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.05, cx, cy, R * 1.02);
    sh.addColorStop(0, 'rgba(255,250,230,0.20)'); sh.addColorStop(0.55, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(8,30,40,0.34)');
    g.fillStyle = sh; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  }
  g.restore();
  if (o.rim !== false && R < 3000) { g.strokeStyle = o.rimCol || 'rgba(255,243,220,0.9)'; g.lineWidth = o.rimW || 5; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); }
}
function arcPts(view, A, B, lift = 0.12, n = 80) { return gc(A, B, n).map(([lo, la, t]) => { const [x, y, z] = llp(lo, la, view); const l = 1 + lift * Math.sin(t * Math.PI); return [view.cx + (x - view.cx) * l, view.cy + (y - view.cy) * l, z, t]; }); }
function strokeArc(g, pts, upto, col, w, from = 0) {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); let on = false;
  for (const [x, y, z, t] of pts) { if (t < from) continue; if (t > upto) break; if (z < -0.15) { on = false; continue; } on ? g.lineTo(x, y) : g.moveTo(x, y); on = true; }
  g.stroke();
}
function headOf(pts, upto) { let last = pts[0]; for (const q of pts) { if (q[3] > upto) break; last = q; } return last; }

// ---------------- poster backgrounds ----------------
function posterSky(g, L, o = {}) { // cream sunburst
  const c0 = o.c0 || '#fff3dc', c1 = o.c1 || '#fbe3bf';
  g.fillStyle = c0; g.fillRect(0, 0, W, H);
  const cx = o.cx || 960, cy = o.cy || 560, n = 28, rot = (L || 0) * 0.015;
  g.fillStyle = c1;
  for (let i = 0; i < n; i += 2) { const a0 = rot + i / n * Math.PI * 2, a1 = rot + (i + 1) / n * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a0) * 2400, cy + Math.sin(a0) * 2400); g.lineTo(cx + Math.cos(a1) * 2400, cy + Math.sin(a1) * 2400); g.fill(); }
}
function tealSky(g, L) { // deep poster night-teal with a few stars
  g.fillStyle = grad(g, 0, 0, 0, H, [[0, '#123b41'], [1, '#1f5f63']]); g.fillRect(0, 0, W, H);
  const r = rng(31); for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * H * 0.8, a = 0.25 + 0.35 * Math.sin(L * 1.3 + i); circle(g, x, y, 1.4 + r() * 1.8, `rgba(255,243,220,${a})`); }
}

// ---------------- type ----------------
function title3D(g, text, x, y, size, o = {}) {
  g.save(); g.font = `${o.weight || 900} ${size}px ${o.family || 'Archivo'}`; if (o.stretch) g.fontStretch = o.stretch;
  g.textAlign = o.align || 'center'; g.textBaseline = 'alphabetic'; if (o.alpha !== undefined) g.globalAlpha = o.alpha;
  const d = o.depth === undefined ? Math.round(size * 0.07) : o.depth;
  g.fillStyle = o.side || '#123b41';
  for (let i = d; i > 0; i--) g.fillText(text, x + i * 0.75, y + i);
  if (o.outline) { g.lineWidth = o.outlineW || size * 0.05; g.strokeStyle = o.outline; g.lineJoin = 'round'; g.strokeText(text, x, y); }
  g.fillStyle = o.face || PAL.cream; g.fillText(text, x, y);
  g.restore();
}
function numPop(g, text, x, y, size, p, o = {}) { // number arriving: rises from below with a fast settle, scale 0.9→1
  if (p <= 0) return; const a = expo(p);
  g.save(); g.translate(x, y + (1 - a) * size * 0.35); const s = 0.9 + 0.1 * a; g.scale(s, s); g.globalAlpha = clamp(p * 4);
  title3D(g, text, 0, 0, size, o); g.restore();
}

// ---------------- 3D cards (true perspective by vertical strips) ----------------
function card3D(g, front, back, cx, cy, w, h, ang, rot = 0, o = {}) {
  const c = Math.cos(ang), s = Math.sin(ang), f = o.f || 2200, n = o.strips || 40;
  const tex = c >= 0 ? front : (back || front), mirror = c < 0;
  if (!tex) return;
  const tw = tex.videoWidth || tex.width, th = tex.videoHeight || tex.height;
  if (!tw) return;
  g.save(); g.translate(cx, cy); g.rotate(rot);
  if (o.shadow !== false) { g.fillStyle = 'rgba(25,20,30,0.25)'; const sw = Math.abs(w * c); rr(g, -sw / 2 + 14, -h / 2 + 20, sw, h, 10); g.fill(); }
  for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n, x0 = (u0 - 0.5) * w, x1 = (u1 - 0.5) * w;
    const k0 = f / (f + x0 * s), k1 = f / (f + x1 * s);
    const sx0 = x0 * c * k0, sx1 = x1 * c * k1, hh = h * (k0 + k1) / 2;
    const dx = Math.min(sx0, sx1), dw = Math.abs(sx1 - sx0) + 0.8;
    const su0 = mirror ? 1 - u1 : u0;
    g.drawImage(tex, su0 * tw, 0, (u1 - u0) * tw, th, dx, -hh / 2, dw, hh);
  }
  if (o.shade !== false) { const a = (1 - Math.abs(c)) * 0.35; if (a > 0.01) { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(-Math.abs(w * c) / 2, -h * 0.6, Math.abs(w * c), h * 1.2); } }
  g.restore();
}
function mkTex(w, h, fn) { const c = offscreen(w, h); const x = c.getContext('2d'); fn(x, w, h); return c; }

// ---------------- props ----------------
function postmark(g, x, y, r, top, mid, rot = -0.25, col = 'rgba(18,59,65,0.85)') {
  g.save(); g.translate(x, y); g.rotate(rot); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = r * 0.06;
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, r * 0.7, 0, 7); g.stroke();
  g.font = `800 ${r * 0.22}px Archivo`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const chars = top.split(''), span = Math.min(Math.PI * 1.1, chars.length * 0.28);
  chars.forEach((ch, i) => { const a = -Math.PI / 2 - span / 2 + (i + 0.5) / chars.length * span; g.save(); g.rotate(a + Math.PI / 2); g.fillText(ch, 0, -r * 0.85); g.restore(); });
  g.font = `900 ${r * 0.5}px Archivo`; g.fillText(mid, 0, r * 0.04);
  for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(r * 1.15, -r * 0.5 + i * r * 0.25); for (let k = 0; k <= 12; k++) g.lineTo(r * 1.15 + k * r * 0.22, -r * 0.5 + i * r * 0.25 + Math.sin(k * 1.2) * r * 0.06); g.stroke(); }
  g.restore();
}
function rosette(g, x, y, s, label = '1') {
  g.save(); g.translate(x, y); g.scale(s, s);
  // ribbon tails
  g.fillStyle = PAL.green; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 20, 40); g.lineTo(d * 62, 190); g.lineTo(d * 40, 172); g.lineTo(d * 30, 198); g.lineTo(d * -4, 50); g.fill(); }
  // scalloped gold disc
  g.fillStyle = '#d99a12'; g.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, r = i % 2 ? 100 : 112; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill();
  circle(g, 0, 0, 92, PAL.gold); circle(g, 0, 0, 74, PAL.cream);
  g.strokeStyle = PAL.gold; g.lineWidth = 4; g.setLineDash([6, 7]); g.beginPath(); g.arc(0, 0, 84, 0, 7); g.stroke(); g.setLineDash([]);
  g.fillStyle = PAL.green; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = '800 26px Archivo'; g.fillText('No.', 0, -22);
  g.font = '900 86px Archivo'; g.fillText(label, 0, 50);
  g.restore();
}
function lifeRing(g, x, y, R, frac, spin) {
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.arc(12, 16, R, 0, 7); g.arc(12, 16, R * 0.56, 0, 7, true); g.fill();
  g.rotate(spin);
  g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.arc(0, 0, R * 0.56, 0, 7, true); g.fill();
  g.fillStyle = PAL.coral; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 - 0.3; g.beginPath(); g.arc(0, 0, R, a, a + 0.6); g.arc(0, 0, R * 0.56, a + 0.6, a, true); g.fill(); }
  // rope
  g.strokeStyle = '#e8d9b5'; g.lineWidth = R * 0.035; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; g.beginPath(); g.arc(0, 0, R * 1.02, a - 0.35, a + 0.35); g.stroke(); }
  g.rotate(-spin);
  // the 44% band in Babson green, on top
  if (frac > 0) { g.strokeStyle = PAL.green; g.lineWidth = R * 0.3; g.lineCap = 'butt'; g.beginPath(); g.arc(0, 0, R * 0.78, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); g.stroke(); }
  g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, R * 0.56, 0, 7); g.stroke();
  g.restore();
}
function badge(g, x, y, r, s) { // a community group: three people in a green circle
  if (s <= 0) return; g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.arc(3, 5, r, 0, 7); g.fill();
  circle(g, 0, 0, r, PAL.gold); circle(g, 0, 0, r * 0.84, PAL.green);
  for (const [dx, sc] of [[-0.42, 0.8], [0.42, 0.8], [0, 1]]) { circle(g, dx * r, -0.2 * r * sc, 0.2 * r * sc, PAL.cream); g.fillStyle = PAL.cream; g.beginPath(); g.arc(dx * r, 0.42 * r, 0.36 * r * sc, Math.PI, 0); g.fill(); }
  g.restore();
}
function shadowRect(g, x, y, w, h, r = 10, a = 0.22) { g.fillStyle = `rgba(20,15,25,${a})`; rr(g, x + 10, y + 16, w, h, r); g.fill(); }

// ---------------- Olin 120 interior: the tiers, seen from the front of the room ----------------
const TEAMLOOK = TEAM;
function tiers(g, L, o = {}) {
  // far wall above the top tier + ceiling with downlights
  g.fillStyle = '#ece3d3'; g.fillRect(0, 0, W, H);
  g.fillStyle = grad(g, 0, 0, 0, 190, [[0, '#d6ccbb'], [1, '#e8dfcf']]); g.fillRect(0, 0, W, 190);
  for (let i = 0; i < 9; i++) { const x = 140 + i * 205; circle(g, x, 62, 11, '#fffbe6'); circle(g, x, 62, 6, '#ffffff'); }
  for (let i = 0; i < 9; i++) { const x = 40 + i * 230; g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(x, 0, 3, 190); }
  // wood-panelled back wall with a clock
  g.fillStyle = '#c99b63'; g.fillRect(0, 190, W, 150); g.fillStyle = '#b98a52'; for (let i = 0; i < 26; i++) g.fillRect(i * 76, 190, 3, 150);
  g.fillStyle = '#a77a45'; g.fillRect(0, 336, W, 8);
  circle(g, 1540, 120, 34, '#fbf8f1'); g.strokeStyle = '#2b2f36'; g.lineWidth = 4; g.beginPath(); g.arc(1540, 120, 34, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(1540, 120); g.lineTo(1540, 98); g.moveTo(1540, 120); g.lineTo(1556, 126); g.stroke();
  const rows = [
    { y: 400, s: 0.78, n: 15 }, { y: 520, s: 1.02, n: 13 }, { y: 652, s: 1.34, n: 11 }, { y: 800, s: 1.76, n: 9 }, { y: 952, s: 2.55, n: 7, us: true },
  ];
  const r = rng(77);
  rows.forEach((row, k) => {
    const { y, s } = row, drop = 40 + k * 26;
    const Y = t => y + (1 - Math.sin(t * Math.PI)) * drop; // ∩: ends come forward
    const X = t => -140 + t * (W + 280);
    // tier floor
    g.fillStyle = k % 2 ? '#3b3841' : '#423f48';
    g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40; i ? g.lineTo(X(t), Y(t) - 60 * s) : g.moveTo(X(t), Y(t) - 60 * s); } g.lineTo(W + 200, H + 200); g.lineTo(-200, H + 200); g.fill();
    // chairs + people
    for (let i = 0; i < row.n; i++) {
      const t = row.us ? 0.16 + i / (row.n - 1) * 0.68 : (i + 0.5) / row.n;
      const px = X(t), py = Y(t);
      g.fillStyle = '#25272c'; rr(g, px - 27 * s, py - 50 * s, 54 * s, 64 * s, 10 * s); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.07)'; for (let q = 0; q < 3; q++) g.fillRect(px - 22 * s, py - 44 * s + q * 16 * s, 44 * s, 2 * s);
      if (row.us) {
        const lk = TEAMLOOK[i];
        const waving = o.waveT !== undefined && o.waveT > 0.15 * i + 0.1 && o.waveT < 2.6 + 0.1 * i;
        person(g, px, py + 74 * s, s, { ...lk, seated: true, shadow: false, armUp: waving, wave: L * 9 + i });
      } else if (r() < 0.78) {
        person(g, px, py + 74 * s, s, { skin: SKIN[(r() * 6) | 0], hair: HAIR[(r() * 6) | 0], shirt: ['#7b8796', '#9a8f86', '#8c95a8', '#a3a09a', '#6f7d8c', '#8a7a6a'][(r() * 6) | 0], long: r() < 0.4, seated: true, shadow: false });
      } else r();
    }
    // desk: maple top + wood front panel
    g.fillStyle = '#ecd6b0';
    g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40; i ? g.lineTo(X(t), Y(t) - 4 * s) : g.moveTo(X(t), Y(t) - 4 * s); } for (let i = 40; i >= 0; i--) { const t = i / 40; g.lineTo(X(t), Y(t) + 9 * s); } g.fill();
    g.fillStyle = '#c39462';
    g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40; i ? g.lineTo(X(t), Y(t) + 9 * s) : g.moveTo(X(t), Y(t) + 9 * s); } for (let i = 40; i >= 0; i--) { const t = i / 40; g.lineTo(X(t), Y(t) + 64 * s); } g.fill();
    g.strokeStyle = 'rgba(90,55,25,0.25)'; g.lineWidth = 2;
    for (let i = 1; i < 18; i++) { const t = i / 18; g.beginPath(); g.moveTo(X(t), Y(t) + 9 * s); g.lineTo(X(t), Y(t) + 64 * s); g.stroke(); }
    if (row.us) { // name tents in front of the seven of us
      for (let i = 0; i < 7; i++) { const t = 0.16 + i / 6 * 0.68, px = X(t), py = Y(t) - 4 * s; g.fillStyle = '#fffdf6'; g.beginPath(); g.moveTo(px - 44, py); g.lineTo(px - 34, py - 38); g.lineTo(px + 34, py - 38); g.lineTo(px + 44, py); g.fill(); g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(px - 44, py - 4, 88, 4); g.fillStyle = PAL.green; g.fillRect(px - 26, py - 24, 52, 7); }
    }
  });
}
// the front of Olin 120, seen from the seats: whiteboards, the screen, the lectern; backs of heads in the foreground
const SCR = { x: 600, y: 150, w: 720, h: 405 };
function frontWall(g, L, o = {}) {
  g.fillStyle = '#efe7d8'; g.fillRect(0, 0, W, H);
  g.fillStyle = grad(g, 0, 0, 0, 120, [[0, '#d8cfbf'], [1, '#e9e1d2']]); g.fillRect(0, 0, W, 120);
  for (let i = 0; i < 8; i++) circle(g, 150 + i * 232, 52, 10, '#fffbe6');
  // whiteboards with marker traces
  for (const x of [90, 1390]) {
    g.fillStyle = '#c9c9c4'; g.fillRect(x - 10, 190, 460, 300); g.fillStyle = '#fbfbf7'; g.fillRect(x, 200, 440, 280);
    g.fillStyle = '#b5b5ae'; g.fillRect(x - 10, 488, 460, 10);
    const r = rng(x); g.lineWidth = 4; g.lineCap = 'round';
    for (let k = 0; k < 5; k++) { g.strokeStyle = ['#1f6f4a', '#2c4f9a', '#1f6f4a', '#b33a3a', '#2c4f9a'][k]; g.beginPath(); const y0 = 240 + k * 46; g.moveTo(x + 30, y0); for (let q = 1; q < 10; q++) g.lineTo(x + 30 + q * (20 + r() * 18), y0 + (r() - 0.5) * 12); g.stroke(); }
  }
  // wood panelling + carpet
  g.fillStyle = '#c99b63'; g.fillRect(0, 560, W, 150); g.fillStyle = '#b98a52'; for (let i = 0; i < 26; i++) g.fillRect(i * 76, 560, 3, 150);
  g.fillStyle = grad(g, 0, 700, 0, H, [[0, '#4a4650'], [1, '#2e2c34']]); g.fillRect(0, 700, W, H - 700);
  // screen
  g.fillStyle = '#2a2d33'; g.fillRect(SCR.x - 14, SCR.y - 14, SCR.w + 28, SCR.h + 28);
  g.fillStyle = '#dfe6e8'; g.fillRect(SCR.x, SCR.y, SCR.w, SCR.h);
  const on = o.screen || 0;
  if (on > 0) {
    g.save(); g.beginPath(); g.rect(SCR.x, SCR.y, SCR.w, SCR.h * eo(on)); g.clip();
    g.translate(SCR.x, SCR.y); g.scale(SCR.w / W, SCR.h / H); bay(g, L, { guests: 0.2, dock: false }); g.restore();
  }
  // lectern
  g.fillStyle = '#b07c45'; g.beginPath(); g.moveTo(300, 760); g.lineTo(325, 600); g.lineTo(475, 600); g.lineTo(500, 760); g.fill();
  g.fillStyle = '#8f6236'; g.fillRect(310, 592, 180, 16); g.fillStyle = '#a06f3e'; g.fillRect(370, 640, 60, 80);
  // foreground: our desk and the backs of our heads
  g.fillStyle = '#ecd6b0'; g.beginPath(); g.moveTo(-50, 930); g.quadraticCurveTo(960, 860, 1970, 930); g.lineTo(1970, 1100); g.lineTo(-50, 1100); g.fill();
  g.fillStyle = '#c39462'; g.beginPath(); g.moveTo(-50, 960); g.quadraticCurveTo(960, 890, 1970, 960); g.lineTo(1970, 1100); g.lineTo(-50, 1100); g.fill();
  for (const [x, i] of [[190, 0], [520, 1], [1400, 2], [1730, 3]]) {
    const lk = TEAMLOOK[[0, 1, 2, 6][i]]; const s = 3.1;
    g.fillStyle = lk.shirt; g.beginPath(); g.ellipse(x, 1090, 118, 96, 0, Math.PI, 0); g.fill();
    circle(g, x, 925, 52, lk.hair); g.fillStyle = lk.skin; g.fillRect(x - 22, 960, 44, 40);
    circle(g, x, 925, 52, lk.hair);
  }
}

// ---------------- camera presets ----------------
const CAM0 = { x: 960, y: 540, z: 1 };
const CAMW = { x: 1010, y: 560, z: 0.94 };
// the ground-floor window of Olin 120 (bay 3 of the main wing), as a 16:9 rect
Object.assign(OLIN120, { x: 1117.5, y: 668, w: 66.8, h: 37.6 });

function campusSky(g) { g.fillStyle = grad(g, 0, -362, 0, 784, [[0, '#4d7fae'], [0.6, '#a9c7dc'], [1, '#f3dcc0']]); g.fillRect(0, 0, W, H); }
function campusAt(g, L, cam, o = {}) { withCam(g, cam, () => campus(g, L, o)); }
function standbyTitle(g, rise = 0) {
  if (rise >= 1) return;
  const y = 236 - eio(rise) * 420;
  title3D(g, 'TEAM 10', 960, y, 190, { face: PAL.cream, side: '#173a3f', depth: 14, stretch: 'semi-condensed' });
}

// ---------------- the world views ----------------
const V_EARTH = { cx: 960, cy: 560, R: 420, lon0: -74, lat0: 24 };
const V_ROUTE = { cx: 960, cy: 600, R: 560, lon0: -77, lat0: 32 };
const V_COAST = { cx: 1180, cy: 520, R: 2600, lon0: -76.5, lat0: 36.5 };
const V_SRQ = { cx: 960, cy: 540, R: 26000, lon0: -82.55, lat0: 27.33 };
const lerpView = (a, b, t) => mkView({ cx: lerp(a.cx, b.cx, t), cy: lerp(a.cy, b.cy, t), R: Math.exp(lerp(Math.log(a.R), Math.log(b.R), t)), lon0: lerp(a.lon0, b.lon0, t), lat0: lerp(a.lat0, b.lat0, t) });
function sway(v, L) { return { ...v, lon0: v.lon0 + Math.sin(L * 0.25) * 2.2 }; }
function worldPins(g, view, o = {}) {
  const [bx, by, bz] = llp(...PLACES.babson, view), [sx, sy, sz] = llp(...PLACES.sarasota, view);
  if (o.babson && bz > 0) { pin(g, bx, by, o.babson * (view.R > 2000 ? 1.9 : 1.6), PAL.gold, PAL.green); }
  if (o.srq && sz > 0) { pin(g, sx, sy, o.srq * (view.R > 2000 ? 1.9 : 1.6), PAL.coral, PAL.cream); }
  return { bx, by, sx, sy };
}
// dots for future students, parents and alumni: land points spread from Babson
let DOTS = null;
function prepDots() {
  const r = rng(5), b = toVec(...PLACES.babson); DOTS = [];
  for (let i = 0; i < GEO.land.length; i += 2) { if (r() > 0.09) continue; const v = toVec(GEO.land[i], GEO.land[i + 1]); const d = Math.acos(clamp(v[0] * b[0] + v[1] * b[1] + v[2] * b[2], -1, 1)); DOTS.push({ v, d: d / Math.PI, r: r() }); }
}
function worldDots(g, view, p, col = PAL.gold) {
  if (p <= 0) return;
  for (const q of DOTS) { const at = q.d * 0.85 + q.r * 0.08; const k = clamp((p - at) / 0.12); if (k <= 0) continue; const [x, y, z] = proj(q.v, view); if (z < 0.05) continue; circle(g, x, y, 3.8 * spring(k, 12) * (0.5 + z * 0.5), col); }
}

// ================= BEATS 0–16 =================
// 0 · standby: Olin Hall on a clear December afternoon, the Babson World Globe turning, TEAM 10
BEATS[0] = { dur: 0.01, draw(g, p, L) { campusAt(g, L, CAM0, { lit120: 0.6 + 0.4 * Math.sin(L * 1.2) ** 2 }); standbyTitle(g, 0); } };
// 1 · "We're Team 10." through the Olin 120 window to the seven of us in the front row
BEATS[1] = { dur: 2.6, draw(g, p, L, t) {
  portal(g, eio(p), CAM0, OLIN120, () => campus(g, L, { lit120: 1 }), () => tiers(g, L, { waveT: t - 2.0 }));
  standbyTitle(g, clamp(p * 2.2));
} };
// 2 · "This morning, we pitched…" turn to the front of the room: the proposal comes up on the screen
BEATS[2] = { dur: 2.2, draw(g, p, L, t) {
  const k = seg(p, 0, 0.45);
  if (k < 1) { g.save(); g.translate(-W * k, 0); tiers(g, L, {}); g.restore(); }
  g.save(); g.translate(W * (1 - k), 0); frontWall(g, L, { screen: seg(p, 0.5, 1, eo) }); g.restore();
} };
// 3 · "a story for all of Babson," back out through the window to the whole campus
BEATS[3] = { dur: 2.6, draw(g, p, L) { portal(g, 1 - eio(p), CAMW, OLIN120, () => campus(g, L, { lit120: 1 }), () => frontWall(g, L, { screen: 1 })); } };
// 4 · "and for the world." the Babson World Globe lifts off its plinth and becomes the Earth
function sculptureView(cam, L) { return mkView({ cx: W / 2 + (GLOBE.x - cam.x) * cam.z, cy: H / 2 + (GLOBE.y - cam.y) * cam.z, R: GLOBE.r * cam.z, lon0: -40 + L * 4, lat0: 18 }); }
BEATS[4] = { dur: 3.0, draw(g, p, L) {
  const a = seg(p, 0, 0.55), b = seg(p, 0.42, 1);
  const camEnd = { x: GLOBE.x, y: GLOBE.y, z: V_EARTH.R / GLOBE.r };
  const cam = camLerp(CAMW, camEnd, a);
  posterSky(g, L);
  g.save(); g.globalAlpha = 1 - eio(b); campusSky(g); g.restore();
  g.save(); g.translate(0, eio(b) * H * 1.7); withCam(g, cam, () => campus(g, L, { lit120: 1, noGlobe: true, noSky: true })); g.restore();
  const s = sculptureView(cam, L), e = sway(V_EARTH, L);
  // rotate from the sculpture's spin to the Americas; colours go from bronze-age globe to poster
  const lonS = s.lon0, lonE = e.lon0 + Math.round((lonS - e.lon0) / 360) * 360;
  const v = mkView({ cx: lerp(s.cx, e.cx, b), cy: lerp(s.cy, e.cy, b), R: lerp(s.R, e.R, b), lon0: lerp(lonS, lonE, eio(b)), lat0: lerp(18, e.lat0, b) });
  globe(g, v, { land: lerpC('#3f8a4a', '#3f9a5c', b), sea: lerpC('#2f6fb3', '#1f6f78', b), rimCol: `rgba(255,243,220,${0.9 * b})`, grid: b > 0.3 });
  worldPins(g, v, { babson: seg(p, 0.8, 1, t => spring(t, 10)) });
} };
// 5 · "Babson students growing a Babson alum's business," Babson → Sarasota
BEATS[5] = { dur: 2.0, draw(g, p, L) {
  posterSky(g, L);
  const v = lerpView(sway(V_EARTH, L), sway(V_ROUTE, L), eio(seg(p, 0, 0.6)));
  globe(g, v, {});
  const pts = arcPts(v, PLACES.babson, PLACES.sarasota, 0.14);
  strokeArc(g, pts, seg(p, 0.3, 0.95, eio), PAL.cream, 14);
  strokeArc(g, pts, seg(p, 0.3, 0.95, eio), PAL.green, 7);
  worldPins(g, v, { babson: 1, srq: seg(p, 0.85, 1, t => spring(t, 10)) });
} };
// 6 · "the number one school for entrepreneurship" a gold No. 1 rosette on Babson
function routeScene(g, L, o = {}) {
  posterSky(g, L); const v = mkView(sway(V_ROUTE, L)); globe(g, v, {});
  const pts = arcPts(v, PLACES.babson, PLACES.sarasota, 0.14);
  if (o.dots) worldDots(g, v, o.dots);
  strokeArc(g, pts, 1, PAL.cream, 14); strokeArc(g, pts, 1, PAL.green, 7);
  const q = worldPins(g, v, { babson: 1, srq: 1 });
  if (o.ros) rosette(g, q.bx + 210, q.by - 150, 1.05 * spring(o.ros, 11), '1');
  return v;
}
BEATS[6] = { dur: 1.1, draw(g, p, L) { routeScene(g, L, { ros: p }); } };
// 7 · "future students, parents and alumni" the world lights up from Babson outward
BEATS[7] = { dur: 2.6, draw(g, p, L) { routeScene(g, L, { ros: 1, dots: eio(p) * 1.05 }); } };
// 8 · "It starts with another Stephen." down to the East Coast; his postcard drops in, postmarked Babson '04
function stephenFront() { return TEXS.stephen; }
BEATS[8] = { dur: 2.2, draw(g, p, L) {
  posterSky(g, L);
  const a = eio(seg(p, 0, 0.7));
  const v = lerpView(sway(V_ROUTE, L), sway(V_COAST, L), a);
  globe(g, v, { coast: a > 0.5 ? 'rgba(255,243,220,0.35)' : null });
  if (a < 1) worldDots(g, v, 1.05 * (1 - a));
  const pts = arcPts(v, PLACES.babson, PLACES.sarasota, 0.14 * (1 - a) + 0.05 * a);
  strokeArc(g, pts, 1, PAL.cream, 14); strokeArc(g, pts, 1, PAL.green, 7);
  worldPins(g, v, { babson: 1, srq: 1 });
  if (a < 1) { const q = llp(...PLACES.babson, v); g.save(); g.globalAlpha = 1 - a; rosette(g, q[0] + 210, q[1] - 150, 1.05 * (1 - a), '1'); g.restore(); }
  // the postcard
  const d = seg(p, 0.3, 1, expo);
  if (d > 0) { const y = lerp(-400, 520, d), rot = lerp(-0.5, -0.06, d); card3D(g, TEXS.stephen, TEXS.flyer, 560, y, 480, 560, 0, rot); }
} };
// 9 · "Barefoot Tiki Tours, a tiki-boat company in Sarasota, Florida." the card flips to his flyer, we fly down the coast and dive into Sarasota Bay
const RECT_SRQ = { w: 160, h: 90 };
BEATS[9] = { dur: 4.4, draw(g, p, L) {
  const fl = seg(p, 0, 0.28, eio), pan = eio(seg(p, 0.18, 0.62)), dive = eio(seg(p, 0.6, 1));
  const vc = lerpView(sway(V_COAST, L), { ...V_SRQ, R: 9000 }, pan);
  const outer = () => {
    posterSky(g, L);
    globe(g, vc, { coast: 'rgba(255,243,220,0.35)' });
    const pts = arcPts(vc, PLACES.babson, PLACES.sarasota, 0.05);
    strokeArc(g, pts, 1, PAL.cream, 14); strokeArc(g, pts, 1, PAL.green, 7);
    worldPins(g, vc, { babson: 1, srq: 1 });
  };
  const [sx, sy] = llp(...PLACES.sarasota, vc);
  if (dive <= 0) outer();
  else {
    // portal: a 16:9 window opening at Sarasota grows to fill the screen
    const R = { x: sx - RECT_SRQ.w / 2, y: sy - 60 - RECT_SRQ.h / 2, w: RECT_SRQ.w, h: RECT_SRQ.h };
    portal(g, dive, CAM0, R, outer, () => bay(g, L, { guests: 0.2 }));
  }
  // the card: flips, then rides along and leaves
  const cx = lerp(560, 360, pan), cy = lerp(520, 380, pan) - dive * 900, s = lerp(1, 0.72, pan);
  if (dive < 1) card3D(g, TEXS.stephen, TEXS.flyer, cx, cy, 480 * s, 560 * s, Math.PI * fl, lerp(-0.06, 0.04, fl));
} };
// 10 · "That's where we came in." the bay becomes a postcard pinned on the map of Sarasota; our green line arrives from Babson
const CAM_MAP = { x: 1230, y: 560, z: 0.96 };
const RECT_BAYCARD = { x: 1480, y: 600, w: 336, h: 189 };
function mapScene(g, L, o = {}) {
  withCam(g, CAM_MAP, () => {
    sarasotaMap(g, L, o);
    // our line from Babson (north) to the marina
    const [mx, my] = SRQ.marina, k = o.line === undefined ? 1 : o.line;
    if (k > 0) {
      g.strokeStyle = PAL.cream; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(mx + 120, -120); g.quadraticCurveTo(mx + 260, my - 300, mx, my - 6); g.stroke();
      g.save(); g.setLineDash([2400]); g.lineDashOffset = 2400 * (1 - k); g.strokeStyle = PAL.green; g.lineWidth = 6; g.beginPath(); g.moveTo(mx + 120, -120); g.quadraticCurveTo(mx + 260, my - 300, mx, my - 6); g.stroke(); g.restore();
      // seven of us riding the line as seven dots
      for (let i = 0; i < 7; i++) { const u = clamp(k * 1.25 - i * 0.04); if (u <= 0) continue; const q = quadPt([mx + 120, -120], [mx + 260, my - 300], [mx, my - 6], eo(u)); circle(g, q[0] - 22 + (i % 4) * 14, q[1] - 30 + ((i / 4) | 0) * 14, 6, PAL.gold); }
    }
    if (o.env) envelopes(g, o.env);
    if (o.groups) groups(g, o.groups);
    pin(g, mx, my, 1.4, PAL.coral, PAL.cream);
  });
}
function quadPt(a, b, c, t) { const u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; }
function bayCard(g, L, o, k = 1) { // the bay as a postcard pinned on the map (screen space)
  const R = RECT_BAYCARD;
  g.save(); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(R.x - 12 + 10, R.y - 12 + 14, R.w + 24, R.h + 24); g.fillStyle = '#fffaf0'; g.fillRect(R.x - 12, R.y - 12, R.w + 24, R.h + 24);
  g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip(); g.translate(R.x, R.y); g.scale(R.w / W, R.h / H); bay(g, L, o); g.restore();
}
BEATS[10] = { dur: 2.8, draw(g, p, L) {
  const k = eio(seg(p, 0, 0.62));
  // pull back: the full-screen bay shrinks into its postcard on the map
  const outer = () => { g.save(); mapScene(g, L, { line: 0 }); g.restore(); };
  if (k < 1) portal(g, 1 - k, CAM0, RECT_BAYCARD, outer, () => bay(g, L, { guests: 0.2 }));
  else { mapScene(g, L, { line: seg(p, 0.6, 1, eio) }); bayCard(g, L, { guests: 0.2 }); }
  if (k >= 1) {} else { /* frame grows in as it lands */ }
} };
// 11 · "we reached out to hundreds of hotels, clubs and activity directors" envelopes fly from the marina to ~300 real places
function envelopes(g, k) {
  const [mx, my] = SRQ.marina, n = OUT.length;
  for (let i = 0; i < n; i++) {
    const [x, y, r] = OUT[i], st = (i / n) * 0.62 + r * 0.05, u = clamp((k - st) / 0.3);
    if (u <= 0) continue;
    if (u < 1) { const e = eio(u); const px = lerp(mx, x, e), py = lerp(my, y, e) - Math.sin(e * Math.PI) * 80; envelope(g, px, py, 0.9, (1 - e) * 0.6 * (r - 0.5)); }
    else { circle(g, x, y, 7, PAL.cream); circle(g, x, y, 4.2, PAL.gold); }
  }
}
BEATS[11] = { dur: 3.2, draw(g, p, L) { mapScene(g, L, { env: p * 1.02 }); bayCard(g, L, { guests: 0.2 }); } };
// 12 · "more than 20 local community groups on Facebook" 21 group badges
const GROUPS = (() => { const r = rng(71), out = []; const pick = [6, 6, 6, 0, 0, 11, 11, 4, 8, 3, 7, 1, 9, 10, 14, 6, 0, 5, 12, 13, 15]; for (const ti of pick) { const [n, x, y] = TOWNS[ti]; out.push([x + (r() - 0.5) * 120, y + (r() - 0.5) * 90]); } return out; })();
function groups(g, k) { GROUPS.forEach(([x, y], i) => badge(g, x, y, 30, spring(clamp(k * 1.3 - i * 0.03), 13))); }
BEATS[12] = { dur: 1.8, draw(g, p, L) { mapScene(g, L, { env: 2, groups: p }); bayCard(g, L, { guests: 0.2 }); } };
// 13 · "over $5,000 in sales and private cruise requests," back into the bay: the boat fills, the shore lights up
BEATS[13] = { dur: 2.4, draw(g, p, L, t) {
  const k = eio(seg(p, 0, 0.5));
  const fill = seg(p, 0.45, 1);
  const inner = () => bay(g, L, { guests: 0.2 + 0.8 * fill, shore: fill, popT: fill * 1.2 });
  if (k < 1) portal(g, k, CAM0, RECT_BAYCARD, () => { mapScene(g, L, { env: 2, groups: 1 }); g.fillStyle = '#fffaf0'; }, inner);
  else inner();
  numPop(g, '$5,000+', 540, 330, 200, seg(p, 0.55, 1), { side: '#5a2e4a', depth: 12 });
} };
// 14 · "and 44% of all his holiday cruise sales" a life ring rolls in and fills to 44%
function bayFull(g, L, o = {}) { bay(g, L, { guests: 1, shore: 1, ...o }); }
BEATS[14] = { dur: 2.2, draw(g, p, L) {
  bayFull(g, L);
  const out = seg(p, 0, 0.35, eio); if (out < 1) { g.save(); g.translate(0, -out * 520); numPop(g, '$5,000+', 540, 330, 200, 1, { side: '#5a2e4a', depth: 12 }); g.restore(); }
  const roll = expo(seg(p, 0.15, 0.7)), x = lerp(-300, 1330, roll), R = 210;
  lifeRing(g, x, 330, R, 0.44 * seg(p, 0.6, 1, eio), (x + 300) / R);
  numPop(g, '44%', 470, 420, 250, seg(p, 0.65, 1), { side: '#5a2e4a', depth: 14 });
} };
// 15 · "invited all seven of us onto his boat this Saturday." the seven of us on board
const SEATS7 = [-200, -135, -68, 0, 68, 135, 200];
BEATS[15] = { dur: 2.0, draw(g, p, L, t) {
  const up = seg(p, 0, 0.4, eio);
  const k = seg(p, 0.35, 1);
  const cam = camLerp(CAM0, { x: BOAT.x - 60, y: BOAT.y - 230, z: 1.45 }, eio(seg(p, 0.2, 0.9)));
  withCam(g, cam, () => {
    if (k < 0.5) bay(g, L, { guests: 1, shore: 1, popT: 1 - k * 2 });
    else bay(g, L, { guests: 0.7, shore: 1, team: true, seats: SEATS7, popT: (k - 0.5) * 2.4, cheer: t > 1.6 && t < 4.5 });
  });
  if (up < 1) { g.save(); g.translate(0, -up * 900); lifeRing(g, 1330, 330, 210, 0.44, 1630 / 210); numPop(g, '44%', 470, 420, 250, 1, { side: '#5a2e4a', depth: 14 }); g.restore(); }
} };
// 16 · "Here he is in his own words." Stephen's own video, in a postcard frame
const CAM_BOAT = { x: BOAT.x - 60, y: BOAT.y - 230, z: 1.45 };
function boatUs(g, L, t, o = {}) { withCam(g, CAM_BOAT, () => bay(g, L, { guests: 0.7, shore: 1, team: true, seats: SEATS7, popT: 2, ...o })); }
function videoCard(g, cx, cy, rot) {
  const vh = 940, vw = vh * 9 / 16;
  g.save(); g.translate(cx, cy); g.rotate(rot);
  shadowRect(g, -vw / 2 - 18, -vh / 2 - 18, vw + 36, vh + 36, 8, 0.35);
  g.fillStyle = '#fffaf0'; rr(g, -vw / 2 - 18, -vh / 2 - 18, vw + 36, vh + 36, 8); g.fill();
  if (VIDEO.readyState >= 2) g.drawImage(VIDEO, -vw / 2, -vh / 2, vw, vh); else { g.fillStyle = '#1b2b30'; g.fillRect(-vw / 2, -vh / 2, vw, vh); }
  g.restore();
  postmark(g, cx + vw / 2 + 40, cy - vh / 2 + 90, 62, 'SARASOTA FL', '★', -0.2);
}
BEATS[16] = { dur: 1.1, draw(g, p, L, t) {
  boatUs(g, L, t);
  g.fillStyle = `rgba(14,30,36,${0.55 * seg(p, 0, 0.6)})`; g.fillRect(0, 0, W, H);
  const a = expo(seg(p, 0.05, 1));
  videoCard(g, 960, lerp(1700, 540, a), lerp(0.12, -0.015, a));
} };

// ================= textures + init =================
const INIT = [];
function drawCover(x, img, dx, dy, dw, dh) { drawImageCover(x, img, dx, dy, dw, dh); }
function tikiPoster(x, w, h, o = {}) { // a little sunset poster of the tiki boat (card backs, the gift card, stamps)
  x.fillStyle = grad(x, 0, 0, 0, h, [[0, PAL.sun0], [0.45, PAL.sun1], [0.7, PAL.sun2], [0.82, PAL.sun3], [0.821, PAL.sea0], [1, PAL.sea1]]); x.fillRect(0, 0, w, h);
  const hz = h * 0.82; x.save(); x.beginPath(); x.rect(0, 0, w, hz); x.clip();
  x.beginPath(); x.arc(w * 0.62, hz, w * 0.2, 0, 7); x.fillStyle = '#fff0c9'; x.fill();
  x.fillStyle = PAL.sun3; for (let k = 0; k < 4; k++) x.fillRect(w * 0.4, hz - w * 0.03 - k * w * 0.035, w * 0.45, w * 0.008 + k * 1.2);
  x.restore();
  x.save(); tikiBoat(x, w * 0.5, hz + h * 0.06, w / 900, 0, { guests: o.guests === undefined ? 0.6 : o.guests, team: o.team, seats: o.seats, popT: 2 }); x.restore();
  palm(x, w * 0.08, h * 1.02, w / 1500, 0.05, '#0e3a35', '#123f3a');
}
INIT.push(() => {
  // Stephen's card: his own photo, postmarked Babson '04
  TEXS.stephen = mkTex(480, 560, (x, w, h) => {
    x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h);
    drawCover(x, IMG.stephen, 22, 22, w - 44, w - 44);
    x.fillStyle = PAL.green; x.fillRect(22, w - 22, w - 44, 6);
    postmark(x, w - 120, h - 92, 58, 'BABSON COLLEGE', '’04', -0.18);
  });
  // its back: Barefoot Tiki Tours, Sarasota
  TEXS.flyer = mkTex(480, 560, (x, w, h) => {
    x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h);
    x.save(); x.beginPath(); x.rect(22, 22, w - 44, h - 44); x.clip(); x.translate(22, 22); tikiPoster(x, w - 44, h - 44, { guests: 0.2 }); x.restore();
    x.fillStyle = PAL.cream; x.textAlign = 'center';
    x.font = 'italic 600 54px Fraunces'; x.fillText('Barefoot Tiki', w / 2, 108);
    x.font = '800 22px Archivo'; x.fillText('T O U R S  ·  S A R A S O T A', w / 2, 146);
  });
});
function sceneInit() { prepGlobe(); prepDots(); INIT.forEach(f => f()); }
