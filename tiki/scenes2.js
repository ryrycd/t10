// scenes2.js: beats 17–41 (Jeda, Omar, AJ, the ask). Same contract as scenes.js.
'use strict';
const endOf = k => (g, L) => BEATS[k].draw(g, 1, L, 99); // a beat's settled end state

// ---------------- the dock ----------------
const DOCK_X = [70, 150, 230, 310, 390, 470, 550];
function dockTeam(g, L, k = 1, o = {}) {
  for (let i = 0; i < 7; i++) {
    if (o.only && !o.only.includes(i)) continue;
    const s = o.instant ? 1 : spring(k * 1.4 - i * 0.07, 14); if (s <= 0.02) continue;
    g.save(); g.translate(o.xs ? o.xs[i] : DOCK_X[i], 902); g.scale(1, s);
    person(g, 0, 0, 1.25, { ...TEAM[i], armUp: o.wave ? o.wave(i) : false, wave: L * 7 + i, shadow: false });
    g.restore();
  }
}
const GSEATS = [-205, -160, -115, 115, 160, 205, -70, 70];
const seatPt = i => [BOAT.x + GSEATS[i] * BOAT.s + 14, BOAT.y - 92];
function miniCard(g, x, y, rot, s = 1) { card3D(g, TEXS.gift, null, x, y, 96 * s, 60 * s, 0, rot, { shadow: false, strips: 4, shade: false }); }

// 17 · "Imagine how much more we can do once we're actually there." the video goes, we pull back: the seven of us on the dock
BEATS[17] = { dur: 2.8, draw(g, p, L, t) {
  const out = eio(seg(p, 0, 0.4)), pull = eio(seg(p, 0.15, 0.8)), hop = seg(p, 0.45, 1);
  withCam(g, camLerp(CAM_BOAT, CAM0, pull), () => {
    bay(g, L, { shore: 1, team: true, seats: SEATS7, popT: hop * 1.6, out: true });
    dockTeam(g, L, hop, { wave: i => t > 2.4 && t < 5 && i % 2 === 0 });
  });
  g.fillStyle = `rgba(14,30,36,${0.55 * (1 - out)})`; g.fillRect(0, 0, W, H);
  if (out < 1) videoCard(g, 960, lerp(540, 1800, out), lerp(-0.015, 0.1, out));
} };
// 18 · "Stephen hasn't sold a single gift card this season," his gift card flips in: 0
BEATS[18] = { dur: 1.9, draw(g, p, L) {
  bay(g, L, { shore: 1, guests: 0 }); dockTeam(g, L, 1, { instant: true });
  const a = expo(seg(p, 0, 0.8));
  card3D(g, TEXS.gift, TEXS.giftBack, 800, lerp(-320, 380, a), 600, 375, (1 - a) * Math.PI * 1.5, lerp(0.3, -0.05, a));
  numPop(g, '0', 1370, 560, 330, seg(p, 0.45, 1), { side: '#5a2e4a', depth: 18 });
} };
// 19 · "So Saturday we'll be on the dock selling gift cards," the boat comes in full; cards go from us to the guests
BEATS[19] = { dur: 2.8, draw(g, p, L, t) {
  bay(g, L, { shore: 1, guests: 0.8, popT: seg(p, 0, 0.5) * 1.7, cheer: p >= 1 && (t % 6) < 3 });
  dockTeam(g, L, 1, { instant: true });
  const out = eio(seg(p, 0, 0.35));
  if (out < 1) {
    card3D(g, TEXS.gift, TEXS.giftBack, lerp(800, 330, out), lerp(380, 800, out), 600 * (1 - out * 0.84), 375 * (1 - out * 0.84), 0, -0.05);
    g.save(); g.translate(0, out * 800); numPop(g, '0', 1370, 560, 330, 1, { side: '#5a2e4a', depth: 18 }); g.restore();
  }
  for (let i = 0; i < 8; i++) {
    const st = 0.32 + i * 0.075, u = seg(p, st, st + 0.24); if (u <= 0) continue;
    const e = eio(u), [tx, ty] = seatPt(i), fx = DOCK_X[i % 7] + 14, fy = 790;
    miniCard(g, lerp(fx, tx, e), lerp(fy, ty, e) - Math.sin(e * Math.PI) * 240, lerp(-0.4, 0.15 * (i % 2 ? 1 : -1), e) + (1 - e) * 3, lerp(1, 0.62, e));
  }
} };
// 20 · "and dropping QR-code flyers at the hotels near the marina." pan along the waterfront to the hotels; flyers land at every door
const HOTELS = [
  { x: 40, w: 300, h: 500, col: '#f2a7a0', aw: '#1b7f86' }, { x: 390, w: 340, h: 640, col: '#8fcfc3', aw: '#ef6f5e' },
  { x: 780, w: 280, h: 440, col: '#f6d27a', aw: '#1b7f86' }, { x: 1110, w: 360, h: 700, col: '#f4efe6', aw: '#0a6a45' }, { x: 1520, w: 360, h: 560, col: '#f29e6d', aw: '#173a3f' },
];
function hotel(g, h) {
  const top = 900 - h.h, ex = h.x + h.w / 2;
  g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(h.x + 14, top + 14, h.w, h.h);
  g.fillStyle = h.col; g.fillRect(h.x, top, h.w, h.h);
  const cols = Math.max(3, Math.floor(h.w / 72)), cw = (h.w - 40) / cols, rows = Math.floor((h.h - 210) / 72);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const wx = h.x + 20 + c * cw, wy = top + 34 + r * 72;
    g.fillStyle = (r * 7 + c * 3 + h.x) % 5 === 0 ? '#ffe3a3' : '#4f6f78'; g.fillRect(wx + 7, wy, cw - 14, 42);
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(wx + 2, wy + 42, cw - 4, 6); g.fillRect(wx + 2, wy + 30, 3, 14); g.fillRect(wx + cw - 5, wy + 30, 3, 14);
  }
  g.fillStyle = '#fff3dc'; g.fillRect(h.x - 10, top - 12, h.w + 20, 16);
  g.fillStyle = '#2f3b40'; g.fillRect(ex - 52, 784, 104, 116); g.fillStyle = '#ffe3a3'; g.fillRect(ex - 44, 792, 88, 108); g.fillStyle = '#2f3b40'; g.fillRect(ex - 2, 792, 4, 108);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff3dc' : h.aw; g.beginPath(); g.moveTo(ex - 84 + i * 21, 752); g.lineTo(ex - 63 + i * 21, 752); g.lineTo(ex - 63 + i * 21, 786); g.quadraticCurveTo(ex - 73.5 + i * 21, 794, ex - 84 + i * 21, 786); g.fill(); }
  // the noticeboard beside the door, where a flyer goes
  g.fillStyle = '#5a3c26'; g.fillRect(ex - 150, 800, 74, 96);
}
function qrFlyer(g, x, y, s, rot) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-46 + 5, -60 + 7, 92, 120);
  g.fillStyle = '#fffaf0'; g.fillRect(-46, -60, 92, 120);
  g.fillStyle = grad(g, 0, -60, 0, -24, [[0, PAL.sun1], [1, PAL.sun2]]); g.fillRect(-46, -60, 92, 36);
  circle(g, 14, -30, 12, '#fff0c9');
  const q = 5.6, ox = -31, oy = -18, n = 11, r = rng(9); g.fillStyle = '#151515';
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const fz = (i < 3 && j < 3) || (i > 7 && j < 3) || (i < 3 && j > 7); if (!fz && r() < 0.5) g.fillRect(ox + i * q, oy + j * q, q, q); }
  for (const [fx, fy] of [[0, 0], [8, 0], [0, 8]]) { g.fillStyle = '#151515'; g.fillRect(ox + fx * q, oy + fy * q, 3 * q, 3 * q); g.fillStyle = '#fffaf0'; g.fillRect(ox + fx * q + 1.4, oy + fy * q + 1.4, 3 * q - 2.8, 3 * q - 2.8); g.fillStyle = '#151515'; g.fillRect(ox + fx * q + q, oy + fy * q + q, q, q); }
  g.restore();
}
function hotelRow(g, L, o = {}) {
  g.fillStyle = grad(g, 0, -200, 0, 900, [[0, PAL.sun0], [0.55, PAL.sun1], [0.85, PAL.sun2], [1, PAL.sun3]]); g.fillRect(-10, -10, W + 20, 920);
  HOTELS.forEach(h => hotel(g, h));
  g.fillStyle = '#e9d7b0'; g.fillRect(-10, 900, W + 20, 200); g.fillStyle = '#d6c193'; g.fillRect(-10, 900, W + 20, 10);
  g.fillStyle = 'rgba(0,0,0,0.06)'; for (let i = 0; i < 30; i++) g.fillRect(i * 70, 930, 40, 4);
  for (const [x, s, l] of [[-10, 0.95, 0.05], [372, 0.7, -0.03], [1090, 0.78, 0.04], [1905, 0.95, -0.05]]) palm(g, x, 1010, s, l, '#0e3a35', '#123f3a');
  const k = o.fly || 0;
  HOTELS.forEach((h, i) => {
    const u = clamp((k - i * 0.13) / 0.4); if (u <= 0) return;
    const e = expo(u), tx = h.x + h.w / 2 - 113, ty = 848;
    qrFlyer(g, lerp(960, tx, e), lerp(1250, ty, e) - Math.sin(e * Math.PI) * 260, lerp(0.7, 0.78, e), lerp(2.4, i % 2 ? 0.05 : -0.05, e));
  });
}
BEATS[20] = { dur: 2.8, draw(g, p, L) {
  const k = eio(seg(p, 0, 0.42));
  if (k < 1) { g.save(); g.translate(-W * k, 0); endOf(19)(g, L); g.restore(); }
  g.save(); g.translate(W * (1 - k), 0); hotelRow(g, L, { fly: seg(p, 0.38, 1) * 1.15 }); g.restore();
} };

// ---------------- phone + social ----------------
function tealPoster(g, L) { posterSky(g, L, { c0: '#1f6f78', c1: '#227a83', cy: 540 }); }
function phone(g, cx, cy, w, h, rot, screenFn) {
  g.save(); g.translate(cx, cy); g.rotate(rot);
  g.fillStyle = 'rgba(0,0,0,0.3)'; rr(g, -w / 2 + 16, -h / 2 + 24, w, h, w * 0.14); g.fill();
  g.fillStyle = '#16181c'; rr(g, -w / 2, -h / 2, w, h, w * 0.14); g.fill();
  g.strokeStyle = '#44474f'; g.lineWidth = 3; g.stroke();
  const m = w * 0.045; g.save(); rr(g, -w / 2 + m, -h / 2 + m, w - 2 * m, h - 2 * m, w * 0.11); g.clip();
  g.fillStyle = '#fff'; g.fillRect(-w / 2, -h / 2, w, h); screenFn(-w / 2 + m, -h / 2 + m, w - 2 * m, h - 2 * m); g.restore();
  g.fillStyle = '#000'; rr(g, -w * 0.13, -h / 2 + m + 10, w * 0.26, w * 0.065, w * 0.033); g.fill();
  g.restore();
}
function heart(g, x, y, s, fill, stroke) {
  g.save(); g.translate(x, y); g.scale(s / 16, s / 16);
  g.beginPath(); g.moveTo(0, 6); g.bezierCurveTo(-16, -4, -12, -18, 0, -9); g.bezierCurveTo(12, -18, 16, -4, 0, 6); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2.6; g.stroke(); }
  g.restore();
}
function socialPost(g, x, y, w, h, imgFn, o = {}) {
  g.fillStyle = '#ffffff'; g.fillRect(x, y, w, h);
  const top = y + 64;
  circle(g, x + 42, top + 26, 21, o.avatar || PAL.sun2); circle(g, x + 42, top + 26, 16, '#fff3dc');
  g.fillStyle = '#d6d6d6'; rr(g, x + 76, top + 14, 150, 13, 6); g.fill(); rr(g, x + 76, top + 34, 90, 10, 5); g.fill();
  const iy = top + 62, ih = Math.min(w * 1.15, h - 250);
  g.save(); g.beginPath(); g.rect(x, iy, w, ih); g.clip(); imgFn(x, iy, w, ih); g.restore();
  const ry = iy + ih + 34;
  heart(g, x + 36, ry, 22, o.liked ? '#e0245e' : null, o.liked ? null : '#222');
  g.strokeStyle = '#222'; g.lineWidth = 2.6; g.beginPath(); g.arc(x + 86, ry - 2, 12, 0.6, Math.PI * 2.3); g.lineTo(x + 76, ry + 12); g.stroke();
  g.beginPath(); g.moveTo(x + 116, ry - 10); g.lineTo(x + 142, ry - 12); g.lineTo(x + 128, ry + 12); g.closePath(); g.stroke();
  g.fillStyle = '#d6d6d6'; rr(g, x + 22, ry + 32, w * 0.62, 12, 6); g.fill(); rr(g, x + 22, ry + 54, w * 0.44, 12, 6); g.fill();
}
function aiImage(g, x, y, w, h, L) { // the glossy, too-perfect AI post
  g.fillStyle = grad(g, x, y, x, y + h, [[0, '#7b4fd6'], [0.5, '#e06ad0'], [1, '#41c6e0']]); g.fillRect(x, y, w, h);
  g.save(); g.filter = 'blur(5px)';
  circle(g, x + w * 0.66, y + h * 0.42, w * 0.2, 'rgba(255,240,200,0.9)');
  g.fillStyle = 'rgba(60,30,90,0.75)'; rr(g, x + w * 0.18, y + h * 0.62, w * 0.64, h * 0.09, 20); g.fill();
  g.beginPath(); g.moveTo(x + w * 0.14, y + h * 0.6); g.lineTo(x + w * 0.5, y + h * 0.4); g.lineTo(x + w * 0.86, y + h * 0.6); g.fill();
  g.restore();
  for (let i = 0; i < 9; i++) { const r = rng(40 + i); const sx = x + r() * w, sy = y + r() * h * 0.6, s = 6 + r() * 10 + Math.sin(L * 3 + i) * 3; g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.moveTo(sx, sy - s); g.lineTo(sx + s * 0.25, sy - s * 0.25); g.lineTo(sx + s, sy); g.lineTo(sx + s * 0.25, sy + s * 0.25); g.lineTo(sx, sy + s); g.lineTo(sx - s * 0.25, sy + s * 0.25); g.lineTo(sx - s, sy); g.lineTo(sx - s * 0.25, sy - s * 0.25); g.fill(); }
  g.fillStyle = 'rgba(20,20,30,0.72)'; rr(g, x + w - 112, y + 18, 92, 46, 23); g.fill();
  g.fillStyle = '#fff'; g.font = '800 26px Archivo'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('✦ AI', x + w - 66, y + 42); g.textBaseline = 'alphabetic';
}
function aiPost(g, x, y, w, h, L) { socialPost(g, x, y, w, h, (a, b, c, d) => aiImage(g, a, b, c, d, L), { avatar: '#9b7be0' }); }
function bayCrop(g, x, y, w, h, L, focus, z, o) { // draw the bay so that `focus` (set coords) sits in the middle of the rect, at zoom z (cover)
  const s = Math.max(w / W, h / H) * z;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x + w / 2 - focus[0] * s, y + h / 2 - focus[1] * s); g.scale(s, s); bay(g, L, o); if (o.dockTeam) dockTeam(g, L, 1, { instant: true, only: o.dockTeam }); g.restore();
}
function recOverlay(g, x, y, w, h, L, a = 1) {
  g.save(); g.globalAlpha = a; g.strokeStyle = '#fff'; g.lineWidth = 5; const m = Math.min(w, h) * 0.07, c = Math.min(w, h) * 0.12;
  for (const [cx, cy, dx, dy] of [[x + m, y + m, 1, 1], [x + w - m, y + m, -1, 1], [x + m, y + h - m, 1, -1], [x + w - m, y + h - m, -1, -1]]) { g.beginPath(); g.moveTo(cx, cy + dy * c); g.lineTo(cx, cy); g.lineTo(cx + dx * c, cy); g.stroke(); }
  if (Math.sin(L * 5) > -0.3) circle(g, x + m + 22, y + m + 46, 11, '#ff3b30');
  g.fillStyle = '#fff'; g.font = '800 26px Archivo'; g.textAlign = 'left'; g.fillText('REC', x + m + 42, y + m + 56);
  const sec = Math.floor(L) % 60, min = Math.floor(L / 60) % 60;
  g.font = '600 24px Archivo'; g.textAlign = 'right'; g.fillText(`00:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`, x + w - m - 8, y + m + 56);
  g.restore();
}
function cameraView(g, x, y, w, h, L) {
  bayCrop(g, x, y, w, h, L, [BOAT.x, BOAT.y - 120], 1.0, { shore: 1, guests: 0.8, popT: 2 });
  recOverlay(g, x, y, w, h, L);
  circle(g, x + w / 2, y + h - 70, 36, 'rgba(255,255,255,0.95)'); circle(g, x + w / 2, y + h - 70, 28, '#ff3b30');
}
function teamImage(g, x, y, w, h, L) { bayCrop(g, x, y, w, h, L, [BOAT.x, BOAT.y - 150], 1.25, { shore: 1, team: true, seats: SEATS7, popT: 2, cheer: true }); }
function teamPost(g, x, y, w, h, L) { socialPost(g, x, y, w, h, (a, b, c, d) => teamImage(g, a, b, c, d, L), { liked: true, avatar: PAL.sun2 }); }
function polaroid(g, cx, cy, w, rot, imgFn) {
  const h = w * 1.18; g.save(); g.translate(cx, cy); g.rotate(rot);
  shadowRect(g, -w / 2, -h / 2, w, h, 4, 0.28); g.fillStyle = '#fffdf7'; g.fillRect(-w / 2, -h / 2, w, h);
  const m = w * 0.06; g.save(); g.beginPath(); g.rect(-w / 2 + m, -h / 2 + m, w - 2 * m, w - 2 * m); g.clip(); imgFn(-w / 2 + m, -h / 2 + m, w - 2 * m, w - 2 * m); g.restore();
  g.restore();
}
function floatingHearts(g, x, y, tt, n = 12) {
  if (tt <= 0) return;
  for (let i = 0; i < n; i++) {
    const age = (tt - i * 0.28) % 3.4; if (tt - i * 0.28 < 0 || age < 0) continue;
    const s = spring(age * 1.6, 10), a = clamp((3.4 - age) / 0.8);
    g.save(); g.globalAlpha = a; heart(g, x + Math.sin(age * 2.6 + i) * 46 + (i % 3 - 1) * 30, y - age * 210, 22 + (i % 3) * 8 * s, ['#e0245e', '#ff6b8a', '#f5b324'][i % 3]); g.restore();
  }
}
// 21 · "Right now most of his social media is AI-generated." a phone comes up with his glossy AI post
const PH = { x: 960, y: 545, w: 450, h: 900 };
BEATS[21] = { dur: 1.7, draw(g, p, L) {
  endOf(20)(g, L);
  const panel = eio(seg(p, 0, 0.75)); g.save(); g.translate(0, H * 1.05 * (1 - panel)); tealPoster(g, L); g.restore();
  const k = expo(seg(p, 0.1, 1));
  phone(g, PH.x, lerp(1700, PH.y, k), PH.w, PH.h, lerp(0.18, 0, k), (x, y, w, h) => aiPost(g, x, y, w, h, L));
} };
// 22 · "we'd be behind the camera, filming real videos and photos" the phone becomes our camera; real shots slide out
function polaroidsOut(g, L, po) {
  if (po <= 0) return;
  polaroid(g, lerp(960, 470, po), lerp(560, 470, po), 330, lerp(0, -0.12, po), (x, y, w, h) => bayCrop(g, x, y, w, h, L, [BOAT.x - 80, BOAT.y - 160], 2.1, { shore: 1, guests: 0.8, popT: 2 }));
  polaroid(g, lerp(960, 1460, po), lerp(560, 600, po), 330, lerp(0, 0.1, po), (x, y, w, h) => bayCrop(g, x, y, w, h, L, [BOAT.x + 120, BOAT.y - 150], 2.2, { shore: 1, guests: 0.8, popT: 2 }));
}
BEATS[22] = { dur: 1.9, draw(g, p, L) {
  tealPoster(g, L);
  polaroidsOut(g, L, expo(seg(p, 0.4, 1)));
  const k = eio(seg(p, 0, 0.5));
  phone(g, PH.x, PH.y, PH.w, PH.h, 0, (x, y, w, h) => {
    if (k < 1) { g.save(); g.translate(-w * k, 0); aiPost(g, x, y, w, h, L); g.restore(); }
    g.save(); g.translate(w * (1 - k), 0); cameraView(g, x, y, w, h, L); g.restore();
  });
} };
// 23 · "And we'd be in front of it too: seven college students on a tiki boat" the post is now us on his boat; likes pour in
BEATS[23] = { dur: 1.9, draw(g, p, L, t) {
  tealPoster(g, L);
  const po = eio(seg(p, 0, 0.45)); if (po < 1) { g.save(); g.translate(0, po * 1200); polaroidsOut(g, L, 1); g.restore(); }
  const k = eio(seg(p, 0.1, 0.6));
  phone(g, PH.x, PH.y, PH.w, PH.h, 0, (x, y, w, h) => {
    if (k < 1) { g.save(); g.translate(-w * k, 0); cameraView(g, x, y, w, h, L); g.restore(); }
    g.save(); g.translate(w * (1 - k), 0); teamPost(g, x, y, w, h, L); g.restore();
  });
  floatingHearts(g, PH.x + 170, PH.y + 250, t - 1.1);
} };
// 24 · "a whole new group of customers for Stephen." pull back: a crowd of people our age, hearts over their heads
const CROWD = (() => { const r = rng(88), out = []; const rows = [{ y: 760, s: 1.25, n: 15 }, { y: 900, s: 1.6, n: 12 }, { y: 1070, s: 2.05, n: 9 }];
  rows.forEach((row, k) => { for (let i = 0; i < row.n; i++) out.push({ x: (i + 0.5 + (k % 2) * 0.3) / row.n * W + (r() - 0.5) * 40, y: row.y + (r() - 0.5) * 16, s: row.s, k, d: r(), look: { skin: SKIN[(r() * 6) | 0], hair: HAIR[(r() * 6) | 0], shirt: ['#ef6f5e', '#f5b324', '#2c7fb8', '#7fb069', '#e56b6f', '#6d597a', '#f4a259', '#3d5a80', '#ee6c4d', '#0a6a45'][(r() * 10) | 0], long: r() < 0.45, cap: r() < 0.15 ? '#14213d' : null } }); });
  return out; })();
function crowd(g, L, k, tt) {
  for (const c of CROWD) {
    const u = spring(k * 1.5 - c.k * 0.18 - c.d * 0.25, 11); if (u <= 0.01) continue;
    g.save(); g.translate(0, (1 - u) * 420); person(g, c.x, c.y, c.s, { ...c.look, shadow: false, armUp: c.d > 0.7, wave: L * 6 + c.d * 9 }); g.restore();
    if (c.d < 0.45) { const hs = spring(k * 1.5 - 0.6 - c.d, 12); if (hs > 0.02) heart(g, c.x, c.y - 165 * c.s - Math.sin(L * 2 + c.d * 9) * 6, 20 * c.s * hs, '#e0245e'); }
  }
}
BEATS[24] = { dur: 2.4, draw(g, p, L, t) {
  tealPoster(g, L);
  const k = eio(seg(p, 0, 0.6));
  crowd(g, L, seg(p, 0.15, 1), t);
  const s = lerp(1, 0.46, k);
  phone(g, lerp(PH.x, 960, k), lerp(PH.y, 330, k), PH.w * s, PH.h * s, lerp(0, -0.04, k), (x, y, w, h) => { g.save(); g.translate(x, y); g.scale(s, s); teamPost(g, 0, 0, w / s, h / s, L); g.restore(); });
  if (k < 0.3) floatingHearts(g, PH.x + 170, PH.y + 250, 1 + t);
} };

// ---------------- a high school senior ----------------
const LAP = { x: 812, y: 300, w: 576, h: 324 };
const PENNANTS = [
  { x: 250, col: '#3d4a6b' }, { x: 560, col: '#7a3a46' }, { x: 870, col: '#5b4a7a' }, { x: 1180, col: '#6a6a72' }, { x: 1490, col: '#a8642f' },
];
function bulb(g, x, y, s, lit = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (lit) { g.fillStyle = `rgba(255,214,120,${0.18 * lit})`; g.beginPath(); g.arc(0, -6, 46, 0, 7); g.fill(); }
  g.fillStyle = lit ? '#ffd36e' : '#cfc7b8'; g.beginPath(); g.arc(0, -10, 24, Math.PI * 0.8, Math.PI * 2.2); g.lineTo(9, 16); g.lineTo(-9, 16); g.closePath(); g.fill();
  g.fillStyle = '#9aa0a6'; g.fillRect(-10, 16, 20, 6); g.fillRect(-9, 24, 18, 5); g.fillRect(-6, 31, 12, 4);
  g.restore();
}
function pennant(g, x, y, col, s, rot) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.moveTo(6, 8); g.lineTo(286, 70); g.lineTo(6, 128); g.fill();
  g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.lineTo(280, 62); g.lineTo(0, 120); g.closePath(); g.fill();
  g.fillStyle = '#f4efe6'; g.fillRect(0, 0, 18, 120);
  bulb(g, 80, 60, 0.9, 0);
  g.fillStyle = 'rgba(244,239,230,0.85)'; rr(g, 118, 52, 90, 9, 4); g.fill(); rr(g, 118, 68, 60, 9, 4); g.fill();
  circle(g, 9, 8, 5, '#c9b27a');
  g.restore();
}
function bedroom(g, L, o = {}) {
  g.fillStyle = grad(g, 0, 0, 0, H, [[0, '#1f3150'], [1, '#2a3f63']]); g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.025)'; for (let i = 0; i < 24; i++) g.fillRect(i * 82, 0, 40, 760);
  // window: night sky
  g.fillStyle = '#e9e1d2'; g.fillRect(1500, 120, 340, 380); g.fillStyle = '#0f1a33'; g.fillRect(1516, 136, 308, 348);
  const r = rng(12); for (let i = 0; i < 26; i++) circle(g, 1516 + r() * 308, 136 + r() * 300, 1.5 + r() * 1.6, `rgba(255,243,220,${0.5 + 0.4 * Math.sin(L * 2 + i)})`);
  circle(g, 1760, 210, 30, '#fff3dc'); circle(g, 1772, 202, 28, '#0f1a33');
  g.fillStyle = '#e9e1d2'; g.fillRect(1666, 136, 8, 348); g.fillRect(1516, 306, 308, 8);
  // pennants: five schools that all say the same thing
  if (o.pen) PENNANTS.forEach((pn, i) => { const u = spring(o.pen * 1.6 - i * 0.12, 12); if (u <= 0.01) return; pennant(g, pn.x, lerp(-200, 96 + (i % 2) * 20, u), pn.col, 0.82, (i % 2 ? 0.05 : -0.04) * u); });
  // desk + lamp
  g.fillStyle = '#8a5f3c'; g.fillRect(0, 760, W, 26); g.fillStyle = '#6e4a2e'; g.fillRect(0, 786, W, 300);
  g.fillStyle = 'rgba(255,214,140,0.16)'; g.beginPath(); g.moveTo(1585, 520); g.lineTo(1400, 762); g.lineTo(1800, 762); g.fill();
  g.fillStyle = '#2b2f36'; g.fillRect(1640, 520, 10, 240); g.fillRect(1600, 752, 90, 10); g.beginPath(); g.moveTo(1560, 530); g.lineTo(1700, 500); g.lineTo(1680, 470); g.lineTo(1560, 490); g.fill();
  // laptop
  g.fillStyle = '#c9ccd2'; g.beginPath(); g.moveTo(LAP.x - 70, 772); g.lineTo(LAP.x + LAP.w + 70, 772); g.lineTo(LAP.x + LAP.w + 40, 748); g.lineTo(LAP.x - 40, 748); g.fill();
  g.fillStyle = '#2b2e35'; rr(g, LAP.x - 22, LAP.y - 22, LAP.w + 44, LAP.h + 60, 16); g.fill();
  g.save(); g.beginPath(); g.rect(LAP.x, LAP.y, LAP.w, LAP.h); g.clip();
  if (o.screen) o.screen(); else { g.fillStyle = '#f3f4f6'; g.fillRect(LAP.x, LAP.y, LAP.w, LAP.h); g.fillStyle = '#d0d4da'; rr(g, LAP.x + 60, LAP.y + 40, LAP.w - 120, 34, 17); g.fill(); for (let i = 0; i < 4; i++) { g.fillStyle = '#e2e5ea'; rr(g, LAP.x + 60, LAP.y + 100 + i * 50, LAP.w - 120 - i * 60, 24, 6); g.fill(); } }
  g.restore();
  // the senior, from behind
  const sx = 600;
  g.fillStyle = '#3e5c76'; g.beginPath(); g.ellipse(sx, 1130, 260, 250, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#35506a'; g.beginPath(); g.ellipse(sx, 905, 120, 70, 0, Math.PI, 0); g.fill();
  circle(g, sx, 820, 92, '#2b1d16');
  g.fillStyle = '#3a2a22'; g.beginPath(); g.arc(sx, 812, 92, Math.PI * 1.1, Math.PI * 1.9); g.fill();
  if (o.bulb) bulb(g, sx + 10, 640 - 8 * Math.sin(L * 2), 1.4 * spring(o.bulb, 11), 1);
}
// 25 · "Picture a high school senior who wants to be an entrepreneur." tilt down to a senior at their desk, the idea above their head
BEATS[25] = { dur: 2.2, draw(g, p, L) {
  const k = eio(seg(p, 0, 0.55));
  if (k < 1) { g.save(); g.translate(0, -H * k); endOf(24)(g, L); g.restore(); }
  g.save(); g.translate(0, H * (1 - k)); bedroom(g, L, { bulb: seg(p, 0.6, 1) }); g.restore();
} };
// 26 · "They're choosing between five schools," five pennants, every one with the same light bulb
BEATS[26] = { dur: 2.0, draw(g, p, L) { bedroom(g, L, { bulb: 1, pen: p }); } };
// 27 · "Then they see this:" into the laptop: our film
function filmScene(g, L) {
  bay(g, L, { shore: 1, team: true, seats: SEATS7, popT: 2, cheer: true });
  dockTeam(g, L, 1, { instant: true, only: [] });
  const px = ((L * 120) % (W + 900)) - 450; planeSide(g, px, 170 + Math.sin(L * 0.7) * 10, 0.9, 1);
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, H - 70, W, 70);
  g.fillStyle = 'rgba(255,255,255,0.35)'; rr(g, 120, H - 40, W - 240, 8, 4); g.fill();
  g.fillStyle = PAL.gold; rr(g, 120, H - 40, (W - 240) * ((L * 0.012) % 1), 8, 4); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(52, H - 54); g.lineTo(80, H - 36); g.lineTo(52, H - 18); g.fill();
}
BEATS[27] = { dur: 2.4, draw(g, p, L) {
  const k = eio(p);
  portal(g, k, CAM0, LAP, () => bedroom(g, L, { bulb: 1, pen: 1, screen: () => {} }), () => filmScene(g, L));
} };
function planeSide(g, x, y, s, dir = 1) { // poster jet, side view; seven lit windows = the seven of us
  g.save(); g.translate(x, y); g.scale(s * dir, s);
  g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.ellipse(10, 70, 200, 14, 0, 0, 7); g.fill();
  g.fillStyle = PAL.green; g.beginPath(); g.moveTo(-170, -8); g.lineTo(-215, -86); g.lineTo(-178, -86); g.lineTo(-120, -10); g.fill();
  g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(-190, -14); g.quadraticCurveTo(-200, 10, -170, 22); g.lineTo(160, 22); g.quadraticCurveTo(225, 18, 230, 0); g.quadraticCurveTo(222, -22, 160, -26); g.lineTo(-150, -26); g.closePath(); g.fill();
  g.fillStyle = PAL.green; g.fillRect(-175, 6, 380, 8);
  g.fillStyle = '#d9d2c3'; g.beginPath(); g.moveTo(-20, 8); g.lineTo(70, 8); g.lineTo(10, 64); g.lineTo(-30, 64); g.fill();
  g.fillStyle = '#c4bcac'; rr(g, 0, 26, 60, 22, 10); g.fill();
  for (let i = 0; i < 7; i++) circle(g, -110 + i * 34, -8, 7, PAL.gold);
  g.fillStyle = '#3c5a66'; g.beginPath(); g.moveTo(188, -18); g.quadraticCurveTo(212, -16, 220, -6); g.lineTo(190, -6); g.fill();
  g.restore();
}
// 28 · "and it shows every alum that Babson still shows up for them." the film steps back; Babson reaches its alumni around the world
const V_ALUM = { cx: 960, cy: 600, R: 470, lon0: -42, lat0: 24 };
const ALUMNI = [[-0.13, 51.51], [2.35, 48.86], [-3.7, 40.42], [3.38, 6.52], [-46.63, -23.55], [-74.07, 4.71], [-99.13, 19.43], [-118.24, 34.05], [-87.63, 41.88], [-79.38, 43.65], [-80.19, 25.76], [-58.38, -34.6], [18.42, -33.92], [-9.14, 38.72], [13.4, 52.52], [-122.42, 37.77]];
function alumScene(g, L, v, u) {
  posterSky(g, L); globe(g, v, {});
  ALUMNI.forEach((c, i) => { const a = clamp(u * 1.6 - i * 0.04); if (a <= 0) return; const pts = arcPts(v, PLACES.babson, c, 0.16, 50); strokeArc(g, pts, eio(a), PAL.cream, 9); strokeArc(g, pts, eio(a), PAL.green, 4.5); if (a >= 1) { const [x, y, z] = llp(...c, v); if (z > 0) { circle(g, x, y, 10, PAL.cream); circle(g, x, y, 6.5, PAL.gold); } } });
  worldPins(g, v, { babson: 1 });
}
BEATS[28] = { dur: 3.0, draw(g, p, L) {
  const up = eio(seg(p, 0, 0.55));
  alumScene(g, L, mkView({ ...sway(V_ALUM, L), cy: lerp(V_ALUM.cy + 1150, V_ALUM.cy, up) }), seg(p, 0.4, 1));
  const k = eio(seg(p, 0, 0.6)), lift = eio(seg(p, 0.3, 0.8));
  if (lift < 1) { const w = lerp(W, 620, k), h = w * 9 / 16, cy = lerp(540, -420, lift); g.save(); shadowRect(g, 960 - w / 2, cy - h / 2, w, h, 4, 0.3 * k); g.translate(960 - w / 2, cy - h / 2); g.scale(w / W, h / H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); filmScene(g, L); g.restore(); }
} };

// ---------------- AJ: the content ----------------
function shootScene(g, L) { bay(g, L, { shore: 1, team: true, seats: [-200, -68, 68, 200], popT: 2 }); dockTeam(g, L, 1, { instant: true, only: [0, 3, 5], xs: [200, 0, 0, 330, 0, 460, 0] }); }
// 29 · "So we'll film the whole weekend, on the dock and on the boat." back down to Sarasota, cameras rolling
BEATS[29] = { dur: 3.2, draw(g, p, L) {
  const z = eio(seg(p, 0, 0.6)), dive = eio(seg(p, 0.55, 1));
  const v = lerpView(sway(V_ALUM, L), { ...V_SRQ, R: 9000 }, z);
  const outer = () => { alumScene(g, L, v, 1); worldPins(g, v, { srq: seg(p, 0.2, 0.5, t => spring(t, 10)) }); };
  const [sx, sy] = llp(...PLACES.sarasota, v);
  if (dive <= 0) outer(); else portal(g, dive, CAM0, { x: sx - 80, y: sy - 105, w: 160, h: 90 }, outer, () => shootScene(g, L));
  const rec = seg(p, 0.8, 1); if (rec > 0) { const s = lerp(1.08, 1, eo(rec)); g.save(); g.translate(960, 540); g.scale(s, s); g.translate(-960, -540); recOverlay(g, 0, 0, W, H, L, rec); g.restore(); }
} };
// 30 · "a short film, photos, a ready-to-run story and all the raw footage," the shoot becomes the film; the rest of the package lands beside it
const ITEMS = [{ x: 350, y: 520 }, { x: 800, y: 560 }, { x: 1235, y: 520 }, { x: 1640, y: 560 }];
function filmTile(g, cx, cy, w, L, k) {
  const h = w * 9 / 16;
  g.save(); g.translate(cx - w / 2, cy - h / 2);
  if (k > 0) { g.fillStyle = '#16181c'; g.fillRect(-w * 0.04, -h * 0.2, w * 1.08, h * 1.4); g.fillStyle = '#f4efe6'; const n = 9; for (let i = 0; i < n; i++) { rr(g, -w * 0.02 + i * w * 1.04 / n + 6, -h * 0.15, w * 0.05, h * 0.08, 3); g.fill(); rr(g, -w * 0.02 + i * w * 1.04 / n + 6, h * 1.07, w * 0.05, h * 0.08, 3); g.fill(); } }
  g.save(); g.scale(w / W, h / H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); shootScene(g, L); recOverlay(g, 0, 0, W, H, L, 1 - k); g.restore();
  if (k > 0.5) { const a = (k - 0.5) * 2; circle(g, w / 2, h / 2, 40 * a, 'rgba(255,255,255,0.9)'); g.fillStyle = PAL.green; g.beginPath(); g.moveTo(w / 2 - 12 * a, h / 2 - 18 * a); g.lineTo(w / 2 + 20 * a, h / 2); g.lineTo(w / 2 - 12 * a, h / 2 + 18 * a); g.fill(); }
  g.restore();
}
function photosItem(g, x, y, s, L) { if (s <= 0.01) return; g.save(); g.translate(x, y); g.scale(s, s);
  polaroid(g, -40, 10, 240, -0.16, (a, b, c, d) => bayCrop(g, a, b, c, d, L, [BOAT.x + 100, BOAT.y - 150], 2.0, { shore: 1, guests: 0.8, popT: 2 }));
  polaroid(g, 40, -10, 240, 0.1, (a, b, c, d) => bayCrop(g, a, b, c, d, L, [300, 820], 1.9, { shore: 1, guests: 0, dockTeam: [0, 1, 2, 3, 4, 5, 6] }));
  polaroid(g, 0, 20, 240, -0.02, (a, b, c, d) => teamImage(g, a, b, c, d, L));
  g.restore(); }
function storyItem(g, x, y, s) { if (s <= 0.01) return; g.save(); g.translate(x, y); g.rotate(0.03); g.scale(s, s); shadowRect(g, -170, -220, 340, 440, 4, 0.25); g.drawImage(TEXS.story, -170, -220, 340, 440); g.restore(); }
function driveItem(g, x, y, s) { if (s <= 0.01) return; g.save(); g.translate(x, y); g.rotate(-0.06); g.scale(s, s);
  shadowRect(g, -110, -150, 220, 300, 26, 0.3); g.fillStyle = '#2b2e35'; rr(g, -110, -150, 220, 300, 26); g.fill(); g.fillStyle = '#3a3e47'; rr(g, -94, -134, 188, 268, 18); g.fill();
  circle(g, 70, -112, 8, '#3fbf7f'); g.fillStyle = PAL.gold; rr(g, -60, 40, 120, 14, 7); g.fill();
  g.strokeStyle = '#2b2e35'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 150); g.bezierCurveTo(0, 230, 140, 200, 160, 260); g.stroke();
  for (let i = 0; i < 2; i++) { g.save(); g.translate(150 + i * 40, -60 + i * 70); g.rotate(0.2 + i * 0.25); g.fillStyle = '#16181c'; g.beginPath(); g.moveTo(-34, -46); g.lineTo(20, -46); g.lineTo(34, -32); g.lineTo(34, 46); g.lineTo(-34, 46); g.fill(); g.fillStyle = i ? PAL.coral : PAL.green; g.fillRect(-26, 8, 52, 28); g.restore(); }
  g.restore(); }
function packageLayer(g, L, p) {
  const k = eio(seg(p, 0, 0.32));
  filmTile(g, lerp(960, ITEMS[0].x, k), lerp(540, ITEMS[0].y, k), lerp(W, 470, k), L, k);
  photosItem(g, ITEMS[1].x, ITEMS[1].y, spring(seg(p, 0.42, 0.72), 12), L);
  storyItem(g, ITEMS[2].x, ITEMS[2].y, spring(seg(p, 0.58, 0.88), 12));
  driveItem(g, ITEMS[3].x, ITEMS[3].y, spring(seg(p, 0.76, 1), 12));
}
BEATS[30] = { dur: 4.4, draw(g, p, L) { posterSky(g, L); packageLayer(g, L, p); } };
// 31 · "ready for admissions, the alumni magazine, the newsletter and social media," the Babson Magazine with our faces on the cover
function spread(g, L, p) {
  const vb = spring(seg(p, 0.05, 0.4), 11), mg = expo(seg(p, 0.2, 0.62)), nl = spring(seg(p, 0.48, 0.8), 11), ph = spring(seg(p, 0.66, 1), 11);
  if (vb > 0.01) { g.save(); g.translate(320, lerp(1300, 560, vb)); g.rotate(-0.07); shadowRect(g, -190, -250, 380, 500, 6, 0.28); g.drawImage(TEXS.viewbook, -190, -250, 380, 500); g.restore(); }
  if (nl > 0.01) { g.save(); g.translate(1395, lerp(1300, 570, nl)); g.rotate(0.05); shadowRect(g, -190, -255, 380, 510, 6, 0.28); g.drawImage(TEXS.news, -190, -255, 380, 510); g.restore(); }
  if (ph > 0.01) phone(g, 1735, lerp(1400, 610, ph), 250, 500, 0.07, (x, y, w, h) => { g.save(); g.translate(x, y); g.scale(w / 410, w / 410); teamPost(g, 0, 0, 410, h * 410 / w, L); g.restore(); });
  if (mg > 0) card3D(g, TEXS.mag, null, 850, lerp(1500, 530, mg), 600, 783, lerp(-1.1, -0.2, mg), lerp(0.1, -0.015, mg), { f: 2600 });
}
BEATS[31] = { dur: 3.8, draw(g, p, L) {
  posterSky(g, L);
  const out = eio(seg(p, 0, 0.32)); if (out < 1) { g.save(); g.translate(0, -out * 1250); packageLayer(g, L, 1); g.restore(); }
  spread(g, L, p);
} };
// 32 · "And we'll take it to the press ourselves." a newspaper spins in
function paperSpin(g, tex, x, y, w, h, k, turns, endRot) {
  if (k <= 0) return; const e = expo(k);
  g.save(); g.translate(x, y); g.rotate(lerp(turns * Math.PI * 2, endRot, e)); g.scale(e, e);
  shadowRect(g, -w / 2, -h / 2, w, h, 3, 0.35); g.drawImage(tex, -w / 2, -h / 2, w, h); g.restore();
}
BEATS[32] = { dur: 1.6, draw(g, p, L) { posterSky(g, L); spread(g, L, 1); paperSpin(g, TEXS.paper, 960, 540, 700, 900, p, 2, -0.03); } };
// 33 · "a journalist at the Natick Report" a local paper lands too
BEATS[33] = { dur: 1.6, draw(g, p, L) {
  posterSky(g, L); spread(g, L, 1);
  const m = eio(seg(p, 0, 0.6));
  paperSpin(g, TEXS.paper, lerp(960, 700, m), 540, 700, 900, 1, 2, lerp(-0.03, -0.06, m));
  paperSpin(g, TEXS.paper2, 1420, 600, 520, 680, seg(p, 0.15, 1), -2, 0.07);
} };

// ---------------- the ask ----------------
function askSky(g, L) {
  g.fillStyle = grad(g, 0, 0, 0, H, [[0, '#f6c98f'], [0.55, '#f4a77e'], [1, '#e9867a']]); g.fillRect(0, 0, W, H);
  circle(g, 1520, 820, 210, 'rgba(255,240,200,0.55)');
  for (let i = 0; i < 6; i++) { const r = rng(60 + i); const x = ((r() * W + L * (8 + i * 3)) % (W + 600)) - 300, y = 120 + r() * 520, s = 0.7 + r() * 0.8; g.fillStyle = 'rgba(255,248,235,0.85)'; g.beginPath(); g.ellipse(x, y, 130 * s, 34 * s, 0, 0, 7); g.ellipse(x + 60 * s, y - 22 * s, 70 * s, 34 * s, 0, 0, 7); g.ellipse(x - 50 * s, y - 14 * s, 60 * s, 26 * s, 0, 0, 7); g.fill(); }
}
function flightPos(f) { // out (Sat) along the top arc, back (Sun) along the lower arc, ending mid-screen
  if (f < 0.55) { const u = eio(f / 0.55); return { x: lerp(-260, 2180, u), y: 360 - Math.sin(u * Math.PI) * 130, dir: 1, u, leg: 0 }; }
  const u = eo((f - 0.55) / 0.45); return { x: lerp(2180, 960, u), y: 470 + Math.sin(u * Math.PI * 0.5) * 40, dir: -1, u, leg: 1 };
}
function flightTrails(g, f, a = 1) {
  g.save(); g.globalAlpha = a; g.setLineDash([18, 16]); g.lineWidth = 6; g.strokeStyle = 'rgba(255,250,240,0.85)'; g.lineCap = 'round';
  g.beginPath(); const n1 = Math.min(1, f / 0.55); for (let i = 0; i <= 60; i++) { const ff = i / 60 * n1 * 0.55; const q = flightPos(ff); i ? g.lineTo(q.x, q.y + 40) : g.moveTo(q.x, q.y + 40); } g.stroke();
  if (f > 0.55) { g.beginPath(); for (let i = 0; i <= 60; i++) { const ff = 0.55 + i / 60 * (f - 0.55); const q = flightPos(ff); i ? g.lineTo(q.x, q.y + 40) : g.moveTo(q.x, q.y + 40); } g.stroke(); }
  g.restore();
}
const NUMO = { side: '#7a3a46', depth: 14 };
function cottage(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,0.15)'; g.beginPath(); g.ellipse(0, 150, 230, 20, 0, 0, 7); g.fill();
  g.fillStyle = '#8fcfc3'; g.fillRect(-160, -10, 320, 160);
  g.fillStyle = PAL.coral; g.beginPath(); g.moveTo(-200, 0); g.lineTo(0, -140); g.lineTo(200, 0); g.fill();
  g.fillStyle = '#fff3dc'; g.fillRect(-30, 50, 60, 100); g.fillStyle = '#ffe3a3'; g.fillRect(-130, 30, 70, 60); g.fillRect(60, 30, 70, 60);
  g.fillStyle = '#fff3dc'; g.fillRect(-97, 30, 4, 60); g.fillRect(93, 30, 4, 60);
  g.fillStyle = '#fff3dc'; g.beginPath(); g.arc(150, -150, 40, 0, 7); g.fill(); g.fillStyle = '#f4a77e'; g.beginPath(); g.arc(166, -162, 36, 0, 7); g.fill();
  palm(g, -230, 160, 0.42, 0.04, '#0e3a35', '#123f3a');
  g.restore();
}
// 34 · "Flights for the seven of us, down Saturday morning and back Sunday, are $5,928," out and back
BEATS[34] = { dur: 3.4, draw(g, p, L) {
  const k = eio(seg(p, 0, 0.36));
  if (k < 1) { g.save(); g.translate(-W * k, 0); endOf(33)(g, L); g.restore(); }
  g.save(); g.translate(W * (1 - k), 0); askSky(g, L); g.restore();
  const f = seg(p, 0.3, 1); if (f > 0) { flightTrails(g, f); const q = flightPos(f); planeSide(g, q.x, q.y, 1.05, q.dir); }
  numPop(g, '$5,928', 960, 800, 190, seg(p, 0.78, 1), NUMO);
} };
// 35 · "and a place to stay for the night is about $680," a little Florida cottage
BEATS[35] = { dur: 1.8, draw(g, p, L) {
  askSky(g, L); const m = eio(seg(p, 0, 0.6));
  flightTrails(g, 1, 1 - m); planeSide(g, lerp(960, 560, m), lerp(470, 430, m), lerp(1.05, 0.95, m), -1);
  numPop(g, '$5,928', lerp(960, 560, m), 800, lerp(190, 150, m), 1, NUMO);
  const c = spring(seg(p, 0.3, 1), 11); if (c > 0.01) cottage(g, 1360, 400 + (1 - c) * 60, 0.95 * c);
  numPop(g, '$680', 1360, 800, 150, seg(p, 0.55, 1), NUMO);
} };
// 36 · "so about $6,600 in all." the two come together
BEATS[36] = { dur: 1.8, draw(g, p, L) {
  askSky(g, L); const m = eio(seg(p, 0, 0.6)), sz = lerp(150, 64, m);
  planeSide(g, lerp(560, 640, m), lerp(430, 300, m), lerp(0.95, 0.62, m), -1);
  cottage(g, lerp(1360, 1290, m), lerp(400, 300, m), lerp(0.95, 0.6, m));
  if (m > 0) { g.save(); g.globalAlpha = m; g.fillStyle = '#fff3dc'; g.font = '900 96px Archivo'; g.textAlign = 'center'; g.fillText('+', 965, 335); g.restore(); }
  numPop(g, '$5,928', lerp(560, 640, m), lerp(800, 458, m), sz, 1, NUMO); numPop(g, '$680', lerp(1360, 1290, m), lerp(800, 458, m), sz, 1, NUMO);
  numPop(g, '$6,600', 960, 800, 270, seg(p, 0.5, 1), { side: '#7a3a46', depth: 18 });
} };
// 37 · "Babson gets a story about its students, its alumni and its reputation, on film," a strip of film: us, Stephen, the magazine
function filmStrip(g, x, y, L, u) {
  const fw = 500, fh = 300, gap = 40, total = 3 * fw + 4 * gap, hh = fh + 120;
  g.save(); g.translate(x, y);
  shadowRect(g, -total / 2, -hh / 2, total, hh, 6, 0.3);
  g.fillStyle = '#17191d'; g.fillRect(-total / 2, -hh / 2, total, hh);
  g.fillStyle = '#f4efe6'; for (let i = 0; i < 26; i++) { const sx = -total / 2 + 18 + i * (total - 36) / 25; rr(g, sx - 12, -hh / 2 + 18, 24, 22, 4); g.fill(); rr(g, sx - 12, hh / 2 - 40, 24, 22, 4); g.fill(); }
  const pics = [
    (a, b, c, d) => { g.save(); g.beginPath(); g.rect(a, b, c, d); g.clip(); const s = c / 1100; g.translate(a + c / 2 - 960 * s, b + d / 2 - 830 * s); g.scale(s, s); tiers(g, L, {}); g.restore(); },
    (a, b, c, d) => drawImageCover(g, IMG.stephen, a, b, c, d, 0.03), // headshot: keep his whole head in the wide frame
    (a, b, c, d) => { g.save(); g.beginPath(); g.rect(a, b, c, d); g.clip(); g.drawImage(TEXS.mag, 0, 0, 720, 432, a, b, c, d); g.restore(); },
  ];
  for (let i = 0; i < 3; i++) {
    const fx = -total / 2 + gap + i * (fw + gap), fy = -fh / 2;
    g.fillStyle = '#2a2d33'; g.fillRect(fx, fy, fw, fh);
    const k = eio(clamp(u[i])); if (k > 0) { g.save(); g.beginPath(); g.rect(fx, fy, fw, fh); g.clip(); g.translate(0, (1 - k) * fh); pics[i](fx, fy, fw, fh); g.restore(); }
  }
  g.restore();
}
BEATS[37] = { dur: 4.6, draw(g, p, L) {
  askSky(g, L);
  const out = eio(seg(p, 0, 0.3)); if (out < 1) { g.save(); g.translate(0, -out * 1100); planeSide(g, 640, 300, 0.62, -1); cottage(g, 1290, 300, 0.6); g.fillStyle = '#fff3dc'; g.font = '900 96px Archivo'; g.textAlign = 'center'; g.fillText('+', 965, 335); numPop(g, '$5,928', 640, 458, 64, 1, NUMO); numPop(g, '$680', 1290, 458, 64, 1, NUMO); numPop(g, '$6,600', 960, 800, 270, 1, { side: '#7a3a46', depth: 18 }); g.restore(); }
  const slide = expo(seg(p, 0.12, 0.5));
  filmStrip(g, lerp(2900, 960, slide), 540, L, [seg(p, 0.42, 0.56), seg(p, 0.6, 0.74), seg(p, 0.78, 0.92)]);
} };

// ---------------- three Babson stamps, then the postcard ----------------
const CARD = { x: 960, y: 545, w: 1640, h: 950 };
let CB = null, CF = null, LF = null;
function stampAt(x, cx, cy, tex, k, rot) {
  if (k <= 0) return; const e = expo(k), s = lerp(1.7, 1, e);
  x.save(); x.translate(cx, cy); x.rotate(lerp(rot - 0.4, rot, e)); x.scale(s, s); x.globalAlpha = clamp(k * 5);
  x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(-170 + 8, -210 + 10, 340, 420); x.drawImage(tex, -170, -210, 340, 420); x.restore();
}
function drawCardBack(st, line, mark) { // st: [k1,k2,k3]
  const x = CB.getContext('2d'), w = CB.width, h = CB.height;
  x.fillStyle = '#fbf3e2'; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(23,58,63,0.12)'; x.lineWidth = 3; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(1040, 700 + i * 52); x.lineTo(1560, 700 + i * 52); x.stroke(); }
  x.fillStyle = 'rgba(23,58,63,0.5)'; x.font = '700 30px Archivo'; x.textAlign = 'left'; x.fillText('P O S T   C A R D', 70, 90);
  const P = [[380, 380], [820, 380], [1260, 380]];
  if (line > 0) { x.save(); x.strokeStyle = PAL.green; x.lineWidth = 10; x.lineCap = 'round'; x.setLineDash([2, 22]); x.beginPath(); x.moveTo(P[0][0], P[0][1] + 250); const len = line * 2; for (let i = 0; i <= 80; i++) { const u = i / 80 * Math.min(2, len); const seg2 = Math.min(1, Math.floor(u)); const f = u - seg2; const A = P[seg2], B = P[Math.min(2, seg2 + 1)]; x.lineTo(lerp(A[0], B[0], f), A[1] + 250 + Math.sin(f * Math.PI) * 40); } x.stroke(); x.restore(); }
  stampAt(x, P[0][0], P[0][1], TEXS.st1, st[0], -0.05); stampAt(x, P[1][0], P[1][1], TEXS.st2, st[1], 0.03); stampAt(x, P[2][0], P[2][1], TEXS.st3, st[2], -0.02);
  if (mark > 0) { x.save(); x.globalAlpha = clamp(mark * 3); postmark(x, 1430, 220, 92, 'SARASOTA FL', 'SAT', -0.22, 'rgba(23,58,63,0.8)'); x.restore(); }
}
function cardBack(g, st, line, mark, ang, y = CARD.y, rot = -0.012) { drawCardBack(st, line, mark); card3D(g, CF, CB, CARD.x, y, CARD.w, CARD.h, ang, rot, { strips: 60, f: 3200 }); }
BEATS[38] = { dur: 2.0, draw(g, p, L) { // "You're a Babson alum who built Jiffy Lube."
  askSky(g, L);
  const out = eio(seg(p, 0, 0.35)); if (out < 1) { g.save(); g.translate(-W * 1.3 * out, 0); filmStrip(g, 960, 540, L, [1, 1, 1]); g.restore(); }
  const d = expo(seg(p, 0.15, 0.6));
  if (d > 0) cardBack(g, [seg(p, 0.55, 0.85), 0, 0], 0, 0, Math.PI, lerp(-700, CARD.y, d), lerp(-0.25, -0.012, d));
} };
BEATS[39] = { dur: 1.6, draw(g, p, L) { askSky(g, L); cardBack(g, [1, seg(p, 0.15, 0.6), 0], seg(p, 0.4, 1) * 0.5, 0, Math.PI); } }; // "Stephen is a Babson alum building Barefoot Tiki."
BEATS[40] = { dur: 1.8, draw(g, p, L) { askSky(g, L); cardBack(g, [1, 1, seg(p, 0.1, 0.5)], 0.5 + seg(p, 0.35, 0.8) * 0.5, seg(p, 0.75, 1), Math.PI); } }; // "And we're the Babson students helping him do it."
// 41 · "will Babson send all seven of us to Sarasota?" the card turns over: Greetings from Sarasota
function drawCardFront(L) {
  const x = CF.getContext('2d'), w = CF.width, h = CF.height;
  x.fillStyle = grad(x, 0, 0, 0, h, [[0, '#7fc1d6'], [0.62, '#cfe8e6'], [0.63, '#2f8f99'], [0.78, '#1f6f78'], [0.79, '#f1d6a7'], [1, '#e8c58c']]); x.fillRect(0, 0, w, h);
  for (let i = 0; i < 5; i++) { const r = rng(90 + i); const cx = ((r() * w + L * 10) % (w + 400)) - 200, cy = 60 + r() * 200, s = 0.6 + r() * 0.6; x.fillStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.ellipse(cx, cy, 120 * s, 30 * s, 0, 0, 7); x.ellipse(cx + 50 * s, cy - 20 * s, 60 * s, 30 * s, 0, 0, 7); x.fill(); }
  palm(x, 40, h + 20, 0.95, 0.05, '#0e3a35', '#123f3a'); palm(x, w - 30, h + 20, 0.9, -0.06, PAL.green, '#0d5238');
  // the big letters, filled with the bay and the seven of us on Stephen's boat
  const font = '900 360px Archivo', ty = 690, tx = w / 2;
  const l = LF.getContext('2d'); l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, w, h);
  l.save(); const s = h / H * 1.05; l.translate(w / 2 - (BOAT.x - 80) * s, h / 2 - (BOAT.y - 300) * s + 40); l.scale(s, s); bay(l, L, { shore: 1, team: true, seats: SEATS7, popT: 2, cheer: true }); l.restore();
  l.globalCompositeOperation = 'destination-in'; l.font = font; l.fontStretch = 'condensed'; l.textAlign = 'center'; l.fillStyle = '#000'; l.fillText('SARASOTA', tx, ty); l.globalCompositeOperation = 'source-over';
  x.save(); x.font = font; x.fontStretch = 'condensed'; x.textAlign = 'center';
  x.fillStyle = '#173a3f'; for (let i = 22; i > 0; i--) x.fillText('SARASOTA', tx + i * 0.9, ty + i);
  x.drawImage(LF, 0, 0);
  x.lineWidth = 9; x.strokeStyle = PAL.cream; x.lineJoin = 'round'; x.strokeText('SARASOTA', tx, ty);
  x.restore();
  x.save(); x.font = 'italic 700 118px Fraunces'; x.textAlign = 'left'; x.fillStyle = '#173a3f'; x.fillText('Greetings from', 152, 268); x.fillStyle = PAL.cream; x.fillText('Greetings from', 146, 262); x.restore();
}
BEATS[41] = { dur: 2.2, draw(g, p, L) {
  askSky(g, L);
  drawCardFront(L);
  const a = eio(seg(p, 0, 0.85));
  cardBack(g, [1, 1, 1], 1, 1, Math.PI * (1 - a), CARD.y - Math.sin(a * Math.PI) * 30, -0.012);
} };

// ---------------- textures ----------------
INIT.push(() => {
  CB = offscreen(CARD.w, CARD.h); CF = offscreen(CARD.w, CARD.h); LF = offscreen(CARD.w, CARD.h);
  TEXS.gift = mkTex(640, 400, (x, w, h) => {
    x.save(); rr(x, 0, 0, w, h, 30); x.clip(); tikiPoster(x, w, h, { guests: 0.6 });
    x.fillStyle = 'rgba(10,20,30,0.25)'; x.fillRect(0, 0, w, 120);
    x.fillStyle = PAL.cream; x.textAlign = 'left'; x.font = 'italic 700 60px Fraunces'; x.fillText('Barefoot Tiki', 36, 76);
    x.font = '800 24px Archivo'; x.fillText('G I F T   C A R D', 40, 110);
    x.fillStyle = PAL.gold; rr(x, w - 120, 36, 80, 58, 10); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 2; for (let i = 1; i < 3; i++) { x.beginPath(); x.moveTo(w - 120, 36 + i * 19); x.lineTo(w - 40, 36 + i * 19); x.stroke(); }
    x.restore();
  });
  TEXS.giftBack = mkTex(640, 400, (x, w, h) => { x.save(); rr(x, 0, 0, w, h, 30); x.clip(); x.fillStyle = '#fff3dc'; x.fillRect(0, 0, w, h); x.fillStyle = '#222'; x.fillRect(0, 56, w, 70); x.fillStyle = '#e9dcc0'; x.fillRect(40, 170, 330, 50); x.restore(); });
  TEXS.mag = mkTex(720, 940, (x, w, h) => {
    drawImageCover(x, IMG.team, 0, 0, w, h);
    x.fillStyle = grad(x, 0, 0, 0, 300, [[0, 'rgba(0,0,0,0.45)'], [1, 'rgba(0,0,0,0)']]); x.fillRect(0, 0, w, 300);
    x.fillStyle = grad(x, 0, h - 330, 0, h, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.55)']]); x.fillRect(0, h - 330, w, 330);
    x.save(); x.font = '700 236px Archivo'; x.fontStretch = 'extra-condensed'; x.textAlign = 'left'; x.fillStyle = '#f5b324'; x.fillText('BABSON', 16, 196); x.restore();
    x.fillStyle = '#0a6a45'; x.fillRect(380, 172, 150, 32); x.fillStyle = '#fff'; x.font = '700 22px Archivo'; x.textAlign = 'center'; x.fillText('MAGAZINE', 455, 196);
    x.textAlign = 'left'; x.font = '700 24px Archivo'; x.fillStyle = '#fff'; x.fillText('SPRING 2027', 34, 246);
    x.save(); x.font = '700 54px Archivo'; x.fontStretch = 'condensed'; x.fillStyle = '#fff'; x.fillText('Seven Students,', 34, h - 236); x.fillText('One Tiki Boat', 34, h - 180);
    x.font = '400 28px Archivo'; x.fillText('How Team 10 grew a Babson alum’s', 34, h - 136); x.fillText('business in Sarasota', 34, h - 102); x.fillStyle = '#f5b324'; x.font = '700 24px Archivo'; x.fillText('PAGE 12', 34, h - 70); x.restore();
    x.fillStyle = '#f5b324'; x.fillRect(0, h - 40, w, 40); x.fillStyle = '#0a4a32'; x.font = '700 19px Archivo'; x.textAlign = 'center'; x.fillText('PEOPLE OF BABSON / 9     BAREFOOT TIKI / 18     NEWS, NOTES, AND NODS / 34', w / 2, h - 14);
  });
  TEXS.viewbook = mkTex(380, 500, (x, w, h) => {
    x.fillStyle = '#0a6a45'; x.fillRect(0, 0, w, h);
    drawImageCover(x, IMG.dinner, 0, 120, w, 250);
    x.fillStyle = '#f5b324'; x.fillRect(0, 370, w, 10);
    x.save(); x.font = '700 82px Archivo'; x.fontStretch = 'extra-condensed'; x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText('BABSON', 26, 92); x.restore();
    x.fillStyle = '#fff'; x.font = '700 20px Archivo'; x.fillText('A D M I S S I O N', 28, 430); x.fillStyle = 'rgba(255,255,255,0.6)'; x.fillRect(28, 448, 200, 8); x.fillRect(28, 464, 150, 8);
  });
  TEXS.news = mkTex(380, 510, (x, w, h) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#0a6a45'; x.fillRect(0, 0, w, 62);
    x.save(); x.font = '700 34px Archivo'; x.fontStretch = 'condensed'; x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText('BABSON', 22, 43); x.restore();
    x.fillStyle = '#f5b324'; x.fillRect(250, 26, 108, 12);
    x.save(); x.beginPath(); x.rect(20, 82, w - 40, 200); x.clip(); x.translate(20, 82); tikiPoster(x, w - 40, 200, { team: true, seats: SEATS7 }); x.restore();
    x.fillStyle = '#1d2b2f'; x.fillRect(20, 302, 300, 18); x.fillRect(20, 328, 220, 18);
    x.fillStyle = '#c9cfd2'; for (let i = 0; i < 5; i++) x.fillRect(20, 364 + i * 20, w - 40 - (i % 2) * 60, 9);
    x.fillStyle = '#f5b324'; rr(x, 20, 466, 150, 30, 15); x.fill();
  });
  TEXS.story = mkTex(340, 440, (x, w, h) => {
    x.fillStyle = '#fffdf7'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#0a6a45'; x.fillRect(22, 22, 70, 10);
    x.fillStyle = '#1d2b2f'; x.fillRect(22, 44, 280, 20); x.fillRect(22, 72, 200, 20);
    x.save(); x.beginPath(); x.rect(22, 106, w - 44, 150); x.clip(); x.translate(22, 106); tikiPoster(x, w - 44, 150, { team: true, seats: SEATS7 }); x.restore();
    x.fillStyle = '#cfd3d6'; for (let c = 0; c < 2; c++) for (let i = 0; i < 8; i++) x.fillRect(22 + c * 152, 274 + i * 18, 136 - ((i + c) % 3) * 14, 8);
  });
  const paperTex = (w, h, big) => mkTex(w, h, (x) => {
    x.fillStyle = '#f2eee4'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#111'; x.fillRect(24, 24, w - 48, 3); x.fillRect(24, big ? 150 : 118, w - 48, 3); x.fillRect(24, big ? 158 : 124, w - 48, 1.5);
    x.textAlign = 'center'; x.font = `900 ${big ? 104 : 80}px Fraunces`; x.fillText(big ? 'The News' : 'Local News', w / 2, big ? 126 : 98);
    x.font = `800 ${big ? 54 : 40}px Fraunces`; x.textAlign = 'left'; x.fillText(big ? 'Students set sail' : 'Team 10 in Sarasota', 30, big ? 236 : 186);
    const py = big ? 266 : 210, ph = big ? 330 : 250;
    x.save(); x.beginPath(); x.rect(30, py, w - 60, ph); x.clip(); x.translate(30, py); tikiPoster(x, w - 60, ph, { team: true, seats: SEATS7 }); x.restore();
    x.fillStyle = '#b9b5aa'; const cols = big ? 3 : 2, cw = (w - 60 - (cols - 1) * 18) / cols;
    for (let c = 0; c < cols; c++) for (let i = 0; i < (big ? 13 : 11); i++) x.fillRect(30 + c * (cw + 18), py + ph + 26 + i * 20, cw - ((i * 7 + c * 3) % 4) * 12, 8);
  });
  TEXS.paper = paperTex(700, 900, true); TEXS.paper2 = paperTex(520, 680, false);
  const stampTex = (art, label) => mkTex(340, 420, (x, w, h) => {
    x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h);
    x.save(); x.beginPath(); x.rect(22, 22, w - 44, h - 92); x.clip(); x.translate(22, 22); art(x, w - 44, h - 92); x.restore();
    x.fillStyle = '#173a3f'; x.font = '800 30px Archivo'; x.textAlign = 'center'; x.fillText(label, w / 2, h - 30);
    x.globalCompositeOperation = 'destination-out'; for (let i = 0; i <= 14; i++) { const px = i * w / 14; x.beginPath(); x.arc(px, 0, 8, 0, 7); x.arc(px, h, 8, 0, 7); x.fill(); } for (let i = 0; i <= 17; i++) { const py = i * h / 17; x.beginPath(); x.arc(0, py, 8, 0, 7); x.arc(w, py, 8, 0, 7); x.fill(); } x.globalCompositeOperation = 'source-over';
  });
  TEXS.st1 = stampTex((x, w, h) => { // a service garage with a car up on the lift
    x.fillStyle = '#f3d6a1'; x.fillRect(0, 0, w, h); x.fillStyle = '#c2493d'; x.fillRect(0, 0, w, h * 0.3);
    x.fillStyle = '#fff3dc'; for (let i = 0; i < 6; i++) x.fillRect(i * w / 6 + 6, h * 0.22, w / 12, h * 0.08);
    x.fillStyle = '#2d5c63'; x.fillRect(w * 0.08, h * 0.36, w * 0.84, h * 0.6);
    x.fillStyle = '#9aa3a8'; x.fillRect(w * 0.46, h * 0.62, w * 0.08, h * 0.34);
    x.fillStyle = '#f5b324'; x.beginPath(); x.moveTo(w * 0.18, h * 0.6); x.lineTo(w * 0.3, h * 0.48); x.lineTo(w * 0.68, h * 0.48); x.lineTo(w * 0.82, h * 0.6); x.lineTo(w * 0.82, h * 0.64); x.lineTo(w * 0.18, h * 0.64); x.fill();
    circle(x, w * 0.3, h * 0.65, w * 0.07, '#1b1d22'); circle(x, w * 0.7, h * 0.65, w * 0.07, '#1b1d22');
    x.fillStyle = '#c9e3ea'; x.fillRect(w * 0.34, h * 0.505, w * 0.14, h * 0.07); x.fillRect(w * 0.52, h * 0.505, w * 0.14, h * 0.07);
  }, 'BABSON');
  TEXS.st2 = stampTex((x, w, h) => tikiPoster(x, w, h, { guests: 0.8 }), 'BABSON');
  TEXS.st3 = stampTex((x, w, h) => {
    x.fillStyle = '#0a6a45'; x.fillRect(0, 0, w, h); x.fillStyle = '#0f7a50'; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(w / 2, h * 0.95); x.lineTo(w / 2 + Math.cos(i / 12 * Math.PI * 2) * 600, h * 0.95 + Math.sin(i / 12 * Math.PI * 2) * 600); x.lineTo(w / 2 + Math.cos((i + 0.5) / 12 * Math.PI * 2) * 600, h * 0.95 + Math.sin((i + 0.5) / 12 * Math.PI * 2) * 600); x.fill(); }
    x.fillStyle = '#f1d6a7'; x.fillRect(0, h * 0.86, w, h * 0.14);
    for (let i = 0; i < 7; i++) person(x, w * (0.11 + i * 0.13), h * 0.88, 1.05, { ...TEAM[i], armUp: i % 2 === 0, wave: i, shadow: false });
    x.fillStyle = PAL.gold; x.font = '900 34px Archivo'; x.textAlign = 'center'; x.fillText('TEAM 10', w / 2, 52);
  }, 'BABSON');
});
