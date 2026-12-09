// s08c_chasm.js: S8C "The Chasm" (cue 13, ~7 s, M 78 -> 84). v3 paper-cut collage.
// On "We took our learnings from our Book, Crossing the Chasm...": two torn-paper cliffs with a violet chasm between them. Left cliff = the
// classroom (a tiny paper building) with the seven of us (paper puppets, real die-cut faces) and an open paper book at the edge; right cliff =
// Sarasota (paper palms, the little tiki boat on a teal bay). Polaroid planks fly out of the book and build a rope bridge; the seven cross on twos.
// At the far side the real results land: SALES as the ONE marker text on a torn sign, a paper pie with the holiday-share wedge pulled out,
// and GUESTS as that many tiny paper guests popping up. No labels. P09 develops in the HUD at 5.0 s (engine).
import { paperScene, C, W, H, E, seg, lerp, clamp, rngf, paperBG, paperLayer, drawLayer, tornBand, tornRect, tornPath, halftone, cached, bake,
  put, titleCard, puppet, polaroidCard, img, loadImg, jitter, onTwos, path, grain, shade, roundPts, star, tape, TEAM } from './_local/paper.js';

// ---- ONE constant block: the Barefoot Tiki numbers (Ryan confirmed these on Dec 9). Never change them. ----
const SALES = '$5,375', HOLIDAY_SHARE = 0.30, GUESTS = 52;
// --------------------------------------------------------------------------------------------------------------
const LX = 560, RX = 1160, TOP = 640, SAG = 56, N = 10;           // chasm edges, cliff-top height, bridge sag, planks
const PLANK0 = 0.55, PLANK_GAP = 0.16, CROSS0 = 2.0, CROSS_GAP = 0.3, SPEED = 470;
const SIGN_AT = 4.3, PIE_AT = 4.7, GUESTS_AT = 5.05;
const PHOTOS = ['P01_fish/the-fish-case-scan.jpg', 'P03_survey/survey-0128.jpg', 'P04_asia/costume-boat-all-seven.jpg', 'P05_gonzmart/columbia-sign-night.jpg',
  'P06_ceiling/ceiling-stunt-photo.jpg', 'P11_florida_jet/airport-gate-all-seven.jpg', 'P10_tiki/tiki-dock-lineup-wide.jpg', 'P11_florida_jet/surf-sunset-all-seven.jpg',
  'TEAM7_group/study-session-nov25-HIRES.jpg', 'P03_survey/survey-0157.jpg'];
const BOOK = [520, 636];
const deckY = x => { const u = clamp((x - LX) / (RX - LX)); return TOP + SAG * 4 * u * (1 - u); };
const rail = x => TOP - 84 + (deckY(x) - TOP) * 0.6;
// the seven: start on the left cliff, cross in order (front one first), end in a huddle on the right cliff
const START_X = [195, 235, 275, 315, 355, 395, 435], END_X = [1398, 1364, 1330, 1296, 1262, 1228, 1194], END_DY = [-14, 30, -14, 30, -14, 30, -14];
const ORDER = ['michael', 'kayee', 'jilles', 'aj', 'omar', 'jeda', 'ryan'];   // index 0 stands at the back (x 250) and crosses last

function layers() {
  return cached('s8c-layers', () => {
    const L = {};
    L.sun = paperLayer(C.mustard, tornPath(Array.from({ length: 40 }, (_, i) => [300 + Math.cos(i / 40 * 6.2832) * 130, 300 + Math.sin(i / 40 * 6.2832) * 130]), 3, 81, 10), { halftone: { gap: 18, r: 5, depth: 260, color: shade(C.mustard, -0.12) } });
    // Dec 9 v2: the cue 14 golden-hour sky (torn paper bands) + backlit deep-violet hills, instead of cream paper + pink hills
    L.sky = bake(W, H, b => { const gr = b.createLinearGradient(0, 0, 0, 560); gr.addColorStop(0, shade(C.violet, -0.12)); gr.addColorStop(1, C.violet); b.fillStyle = gr; b.fillRect(0, 0, W, H); });
    L.bands = [[C.bubble, 150, 201], [C.coral, 265, 202], [C.mustard, 370, 203], ['#FFE7A8', 450, 204]].map(([col, y, seed]) => paperLayer(col, tornBand(y, H + 60, { seed, jag: 7, wave: 10 }), { halftone: { gap: 22, r: 5, depth: 70, color: shade(col, -0.12) } }));
    L.hills = paperLayer(shade(C.violet, -0.25), tornBand(520, H + 60, { seed: 82, jag: 7, wave: 30 }), { halftone: { gap: 22, r: 5, depth: 90, color: shade(C.violet, -0.35) } });
    L.sea = paperLayer(C.teal, tornPath([[880, 620], [1080, 430], [W + 60, 405], [W + 60, 720], [880, 720]], 5, 83, 14, [true, true, false, false, false]), { halftone: { gap: 20, r: 5, depth: 60, color: shade(C.teal, -0.12) } });
    L.deep = paperLayer(shade(C.violet, -0.35), tornRect(LX - 60, TOP - 10, RX - LX + 120, H - TOP + 80, 6, 84, 14), { shadow: false });
    L.deep2 = paperLayer(C.violet, tornPath([[LX - 40, H + 40], [LX + 60, 840], [LX + 190, 900], [LX + 320, 820], [RX - 180, 880], [RX - 40, 800], [RX + 40, H + 40]], 6, 85, 14), { halftone: { gap: 20, r: 5, depth: 100, color: shade(C.violet, -0.18) } });
    L.mist = paperLayer('rgba(255,253,247,0.55)', tornRect(LX - 40, 930, RX - LX + 80, 70, 8, 86, 14), { shadow: false, rim: false, grain: 0.05 });
    const cliff = (pts, seed) => paperLayer(C.kraft, tornPath(pts, 7, seed, 13, pts.map((_, i) => i !== pts.length - 1)), { halftone: { gap: 20, r: 6, depth: 140, color: shade(C.kraft, -0.2), offset: 30 }, shadow: [8, 12, 22, 0.4] });
    L.cliffL = cliff([[-60, TOP], [LX, TOP], [LX - 30, 760], [LX + 12, 860], [LX - 40, 980], [LX - 10, H + 60], [-60, H + 60]], 87);
    L.cliffR = cliff([[RX, TOP], [W + 60, TOP], [W + 60, H + 60], [RX + 20, H + 60], [RX + 50, 960], [RX - 10, 850], [RX + 30, 740]], 88);
    L.grassL = paperLayer(C.lime, tornRect(-60, TOP - 18, LX + 66, 40, 5, 89, 10), {});
    L.grassR = paperLayer(C.lime, tornRect(RX - 6, TOP - 18, W - RX + 70, 40, 5, 90, 10), {});
    // the classroom: a tiny paper building
    L.bld = paperLayer(C.coral, tornRect(110, 455, 230, 190, 3, 91, 10), { halftone: { gap: 16, r: 4, depth: 80 } });
    L.roof = paperLayer(C.violet, tornPath([[90, 465], [225, 370], [360, 465]], 3, 92, 10), {});
    L.door = paperLayer(C.mustard, tornRect(200, 560, 50, 82, 2, 93, 10), { shadow: [2, 3, 4, 0.3] });
    L.wins = [0, 1, 2, 3].map(i => paperLayer(C.white, tornRect(128 + i * 54 + (i > 1 ? 18 : 0) - (i > 1 ? 0 : 0), 488, 34, 44, 2, 94 + i, 8), { shadow: [2, 3, 4, 0.25] }));
    L.sign = titleCard(SALES, { size: 150, paper: C.coral, color: C.white });
    // pie: (1 - HOLIDAY_SHARE) body + the HOLIDAY_SHARE wedge (pulled out later)
    const PCX = 1420, PCY = 150, PR = 92, a0 = -Math.PI / 2, a1 = a0 + HOLIDAY_SHARE * 6.2832;
    const arc = (from, to) => { const pts = [[PCX, PCY]], n = Math.max(6, Math.round((to - from) * 14)); for (let i = 0; i <= n; i++) { const a = from + (to - from) * i / n; pts.push([PCX + Math.cos(a) * PR, PCY + Math.sin(a) * PR]); } return pts; };
    L.pie = paperLayer(C.mustard, tornPath(arc(a1, a0 + 6.2832), 2.5, 95, 9), { halftone: { gap: 16, r: 4, depth: 120, color: shade(C.mustard, -0.14) } });
    L.wedge = paperLayer(C.teal, tornPath(arc(a0, a1), 2.5, 96, 9), { halftone: { gap: 16, r: 4, depth: 120, color: shade(C.teal, -0.14) } });
    L.pieDir = [Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2)];
    L.cloud = [0, 1].map(i => { const pts = [], w = 150 + i * 40, h = 56; for (let a = 0; a <= 28; a++) { const th = Math.PI + a / 28 * Math.PI, bump = 1 + 0.22 * Math.abs(Math.sin(th * 3 + i)); pts.push([Math.cos(th) * w * bump, Math.sin(th) * h * bump * 1.4]); } pts.push([w, 10], [-w, 10]); return paperLayer(C.white, tornPath(pts, 3, 97 + i, 10), { shadow: [6, 10, 14, 0.22] }); });
    return L;
  });
}
function planks() { return cached('s8c-planks', () => PHOTOS.map((p, i) => polaroidCard(img(p), 58, { key: 's8c' + i }))); }
function palmCanvas() {
  return cached('s8c-palm', () => bake(360, 420, g => {
    g.save(); g.shadowColor = 'rgba(50,30,10,0.3)'; g.shadowBlur = 8; g.shadowOffsetX = 3; g.shadowOffsetY = 5;
    for (let i = 0; i < 9; i++) { const y = 410 - i * 34, x = 180 + Math.sin(i * 0.35) * 18 * (i / 9); g.fillStyle = i % 2 ? shade(C.kraft, -0.3) : shade(C.kraft, -0.15); g.beginPath(); g.moveTo(x - 16, y); g.lineTo(x + 16, y); g.lineTo(x + 13, y - 38); g.lineTo(x - 13, y - 38); g.closePath(); g.fill(); }
    const tx = 180 + Math.sin(9 * 0.35) * 18, ty = 410 - 9 * 34;
    for (let i = 0; i < 7; i++) { const a = -Math.PI + i * (Math.PI / 6) + (i > 3 ? 0.2 : -0.2); g.save(); g.translate(tx, ty); g.rotate(a);
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(80, -40, 160, 18); g.quadraticCurveTo(80, 8, 0, 0); g.fillStyle = i % 2 ? C.lime : shade(C.lime, -0.25); g.fill(); g.restore(); }
    g.restore();
    g.fillStyle = shade(C.kraft, -0.4); for (const [dx, dy] of [[-10, 8], [8, 12], [0, 20]]) { g.beginPath(); g.arc(tx + dx, ty + dy, 9, 0, 6.2832); g.fill(); }
  }));
}
function boatCanvas() {
  return cached('s8c-boat', () => bake(300, 220, g => {
    const sh = fn => { g.save(); g.shadowColor = 'rgba(50,30,10,0.32)'; g.shadowBlur = 8; g.shadowOffsetX = 3; g.shadowOffsetY = 5; fn(); g.restore(); };
    sh(() => { g.fillStyle = shade(C.kraft, -0.25); g.beginPath(); g.moveTo(20, 150); g.lineTo(280, 150); g.lineTo(250, 196); g.lineTo(50, 196); g.closePath(); g.fill(); });
    g.fillStyle = C.white; g.fillRect(40, 160, 220, 8);
    g.fillStyle = shade(C.kraft, -0.45); g.fillRect(60, 80, 9, 72); g.fillRect(231, 80, 9, 72);
    sh(() => { path(g, tornPath([[30, 86], [150, 34], [270, 86]], 3, 98, 9)); g.fillStyle = C.mustard; g.fill(); });
    g.strokeStyle = shade(C.mustard, -0.3); g.lineWidth = 3; for (let i = 0; i < 9; i++) { const x = 52 + i * 25; g.beginPath(); g.moveTo(x, 84); g.lineTo(150 + (x - 150) * 0.4, 44); g.stroke(); }
    g.strokeStyle = C.ink; g.lineWidth = 4; g.beginPath(); g.moveTo(150, 36); g.lineTo(150, 4); g.stroke();
    g.fillStyle = C.coral; g.beginPath(); g.moveTo(152, 4); g.lineTo(186, 13); g.lineTo(152, 22); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(20,20,26,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(66, 98); g.quadraticCurveTo(150, 120, 234, 98); g.stroke();
    for (let i = 0; i < 7; i++) { const x = 76 + i * 25, y = 104 + Math.sin(i / 6 * Math.PI) * 10; g.fillStyle = [C.mustard, C.coral, C.white][i % 3]; g.beginPath(); g.arc(x, y, 6, 0, 6.2832); g.fill(); }
  }));
}
function book(g, x, y) {          // open paper book (the Crossing-the-Chasm book, no title)
  g.save(); g.translate(x, y); g.shadowColor = 'rgba(50,30,10,0.35)'; g.shadowBlur = 8; g.shadowOffsetX = 3; g.shadowOffsetY = 5;
  g.fillStyle = C.sky; g.beginPath(); g.moveTo(-86, -6); g.lineTo(0, 4); g.lineTo(86, -6); g.lineTo(90, 6); g.lineTo(0, 16); g.lineTo(-90, 6); g.closePath(); g.fill();
  g.shadowColor = 'transparent';
  g.fillStyle = C.white; g.beginPath(); g.moveTo(-80, -10); g.quadraticCurveTo(-40, -34, 0, -16); g.lineTo(0, 4); g.quadraticCurveTo(-40, -14, -80, -6); g.closePath(); g.fill();
  g.fillStyle = shade(C.white, -0.06); g.beginPath(); g.moveTo(80, -10); g.quadraticCurveTo(40, -34, 0, -16); g.lineTo(0, 4); g.quadraticCurveTo(40, -14, 80, -6); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(20,20,26,0.35)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-68, -12 - i * 5); g.quadraticCurveTo(-38, -26 - i * 5, -10, -14 - i * 5); g.stroke(); g.beginPath(); g.moveTo(68, -12 - i * 5); g.quadraticCurveTo(38, -26 - i * 5, 10, -14 - i * 5); g.stroke(); }
  g.restore();
}
// one baked sprite per colour (52 guests with live blurred shadows were the most expensive part of this scene)
const GS = 2.5;
function guestSprite(col) {
  return cached('s8c-guest' + col, () => bake(80, 100, b => {
    b.translate(40, 56); b.scale(GS, GS); b.shadowColor = 'rgba(50,30,10,0.3)'; b.shadowBlur = 3 * GS; b.shadowOffsetY = 2 * GS;
    b.fillStyle = col; b.beginPath(); b.moveTo(-11, 14); b.quadraticCurveTo(-11, -2, 0, -2); b.quadraticCurveTo(11, -2, 11, 14); b.closePath(); b.fill();
    b.fillStyle = '#E8B994'; b.beginPath(); b.arc(0, -10, 7.5, 0, 6.2832); b.fill();
  }));
}
function guest(g, x, y, s, col) {
  if (s <= 0) return; const sp = guestSprite(col), k = s / GS;
  g.drawImage(sp, x - 40 * k, y - 56 * k, 80 * k, 100 * k);
}

function scene(g, t, final) {
  const L = layers(), tb = onTwos(t);
  const drift = Math.sin(t * 0.4) * 10, push = 1 + 0.03 * E.inOut(clamp(t / 7));
  g.save(); g.translate(860, 600); g.scale(push, push); g.translate(-860, -600);
  g.drawImage(L.sky, -60, -60, W + 120, H + 120);
  L.bands.forEach((b, i) => drawLayer(g, b, drift * (0.05 + i * 0.04) + Math.sin(t * 0.08 + i) * 6, 0));
  { const sg = g.createRadialGradient(300, 330, 60, 300, 330, 640); sg.addColorStop(0, 'rgba(255,214,140,0.5)'); sg.addColorStop(1, 'rgba(255,170,110,0)'); g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = sg; g.fillRect(-340, -310, 1280, 1280); g.restore(); }
  drawLayer(g, L.sun, drift * 0.2, Math.sin(t * 0.5) * 3 + 60);
  L.cloud.forEach((c, i) => drawLayer(g, c, (i ? 700 : 1050) + drift * 0.3 + t * (i ? 9 : -7), i ? 140 : 330));
  drawLayer(g, L.hills, drift * 0.35, 0);
  drawLayer(g, L.sea, drift * 0.45, 0);
  // tiki boat bobbing on the bay
  put(g, boatCanvas(), 1300 + drift * 0.5 + Math.sin(t * 0.6) * 8, 430 + Math.sin(t * 1.6) * 4, { rot: Math.sin(t * 1.3) * 0.03, s: 0.72 });
  // chasm
  drawLayer(g, L.deep, drift * 0.55, 0); drawLayer(g, L.deep2, drift * 0.65, 0);
  // cliffs
  const dc = drift * 0.8;
  drawLayer(g, L.cliffL, dc, 0); drawLayer(g, L.cliffR, dc, 0);
  drawLayer(g, L.roof, dc, 0); drawLayer(g, L.bld, dc, 0); drawLayer(g, L.door, dc, 0); for (const w of L.wins) drawLayer(g, w, dc, 0);
  // palms
  put(g, palmCanvas(), 1195 + dc, TOP + 6, { ax: 0.5, ay: 1, s: 0.78, rot: -0.06 + Math.sin(t * 1.1) * 0.02 });
  put(g, palmCanvas(), 1395 + dc, TOP + 6, { ax: 0.5, ay: 1, s: 0.68, rot: 0.08 + Math.sin(t * 1.3 + 1) * 0.02, sx: -1 });
  drawLayer(g, L.grassL, dc, 0); drawLayer(g, L.grassR, dc, 0);
  // bridge: posts, ropes, polaroid planks flying out of the book
  g.save(); g.translate(dc, 0);
  const PL = planks(), built = final ? N : clamp((t - PLANK0 - 0.3) / PLANK_GAP, 0, N);
  const reach = lerp(LX, RX, built / N);
  g.fillStyle = shade(C.kraft, -0.45); for (const x of [LX - 14, RX + 14]) { g.fillRect(x - 6, TOP - 92, 12, 96); }
  if (built > 0) {
    g.save(); g.strokeStyle = shade(C.kraft, -0.5); g.lineCap = 'round';
    for (const top of [false, true]) { g.lineWidth = top ? 5 : 6; g.beginPath(); for (let i = 0; i <= 40; i++) { const x = lerp(LX - 14, reach, i / 40), y = top ? rail(x) : deckY(x); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    g.restore();
  }
  for (let i = 0; i < N; i++) {
    const land = PLANK0 + 0.3 + i * PLANK_GAP, k = final ? 9 : t - (land - 0.3); if (k < 0) continue;
    const u = (i + 0.5) / N, x = lerp(LX, RX, u), y = deckY(x), slope = Math.atan2(deckY(x + 5) - deckY(x - 5), 10);
    const f = E.inOut(clamp(k / 0.3)), arcH = Math.sin(Math.PI * f) * 140;
    const px = lerp(BOOK[0], x, f), py = lerp(BOOK[1] - 30, y + 34, f) - arcH, rot = lerp(-0.6 + i * 0.13, slope + (i % 2 ? 0.05 : -0.05), f);
    if (f >= 1) { g.save(); g.strokeStyle = shade(C.kraft, -0.5); g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x, rail(x)); g.stroke(); g.restore(); }
    put(g, PL[i], px, py, { rot, s: lerp(0.5, 1, f) });
  }
  g.restore();
  book(g, BOOK[0] + dc, BOOK[1]);
  // the seven cross on twos
  const crew = ORDER.map((n, i) => {
    const j = 6 - i, st = CROSS0 + j * CROSS_GAP, dist = END_X[i] - START_X[i], dur = dist / SPEED;
    const k = final ? 99 : t - st, p = clamp(k / dur), kt = onTwos(Math.max(0, k));
    const x0 = lerp(START_X[i], END_X[i], E.inOut(p)), walking = p > 0 && p < 1;
    const ph = kt * 11 + i, step = walking ? Math.sin(ph) : 0;
    const arrived = p >= 1, ka = k - dur;
    const cheer = arrived ? (Math.sin(onTwos(t) * 6 + i * 1.3) * 0.3) : 0;
    const dy = (i % 2 ? 6 : 0) * (1 - clamp((x0 - LX) / 200)) + END_DY[i] * clamp((x0 - RX) / Math.max(1, END_X[i] - RX));
    const by = deckY(x0) + dy - (walking ? Math.abs(Math.sin(ph)) * 10 : 0) - (arrived && ka < 0.4 ? Math.sin(clamp(ka / 0.4) * Math.PI) * 30 : 0);
    return { n, i, x: x0 + dc, by, step, walking, arrived, cheer };
  }).sort((a, b) => a.by - b.by);
  for (const c of crew) {
    const [jx, jy] = jitter(tb, 1.2, c.i + 9, 12);
    puppet(g, c.n, c.x + jx, c.by + jy, { s: 0.35, legL: c.step * 0.4, legR: -c.step * 0.4, armL: c.arrived ? 2.2 + c.cheer : 0.2 - c.step * 0.35, armR: c.arrived ? 2.2 - c.cheer : 0.2 + c.step * 0.35,
      tilt: c.walking ? c.step * 0.04 : 0, headTilt: Math.sin(tb * 3 + c.i) * 0.05, funny: c.arrived && c.i % 2 === 0 });
  }
  g.restore();
  // results at the far side (top layer, no parallax push)
  const ks = final ? 9 : t - SIGN_AT;
  if (ks >= 0) {
    const s = lerp(2.0, 1, E.out(clamp(ks / 0.18))), a = clamp(ks / 0.06), sw = Math.sin(t * 1.8) * 0.015;
    put(g, L.sign, 905 + drift * 0.2, 165, { rot: -0.04 + sw, s, alpha: a });
    if (ks > 0.25) { tape(g, 905 - 250 + drift * 0.2, 105, -0.5, 130, 38, { seed: 3 }); tape(g, 905 + 250 + drift * 0.2, 100, 0.5, 130, 38, { seed: 4 }); }
  }
  const kp = final ? 9 : t - PIE_AT;
  if (kp >= 0) {
    const s = clamp(E.pop(kp, 2.2, 6), 0, 1.3), out = E.outBack(clamp((kp - 0.35) / 0.4)) * 30;
    g.save(); g.translate(1420, 150); g.scale(s, s); g.rotate((1 - clamp(kp / 0.3)) * -0.6); g.translate(-1420, -150);
    drawLayer(g, L.pie, 0, 0); drawLayer(g, L.wedge, L.pieDir[0] * out, L.pieDir[1] * out + Math.sin(t * 2) * 2 * (out > 1 ? 1 : 0));
    g.restore();
  }
  const kg = final ? 9 : t - GUESTS_AT;
  if (kg >= 0) {
    const cols = [C.coral, C.teal, C.violet, C.sky, C.bubble, C.lime, C.mustard];
    for (let i = 0; i < GUESTS; i++) {
      const col = i % 13, row = (i / 13) | 0, k = kg - i * 0.022; if (k < 0) continue;
      const x = 1580 + col * 24 + (row % 2) * 12, y = 78 + row * 50;
      const bob = Math.abs(Math.sin(onTwos(t) * 5 + i * 0.7)) * 3;
      guest(g, x, y - bob, clamp(E.pop(k, 2.6, 7), 0, 1.4) * 1.25, cols[(i * 3) % 7]);
    }
  }
}
function draw(g, t, ctx) { scene(g, t, false); }
function fallbackDraw(g, t, ctx) {
  const L = layers(); paperBG(g); drawLayer(g, L.sun); drawLayer(g, L.hills); drawLayer(g, L.sea); drawLayer(g, L.deep); drawLayer(g, L.deep2);
  drawLayer(g, L.cliffL); drawLayer(g, L.cliffR); drawLayer(g, L.roof); drawLayer(g, L.bld); drawLayer(g, L.grassL); drawLayer(g, L.grassR);
  g.save(); g.strokeStyle = shade(C.kraft, -0.5); g.lineWidth = 8; g.beginPath(); for (let x = LX; x <= RX; x += 20) g.lineTo(x, deckY(x)); g.stroke(); g.restore();
  put(g, L.sign, 905, 165, { rot: -0.04 }); drawLayer(g, L.pie); drawLayer(g, L.wedge, L.pieDir[0] * 30, L.pieDir[1] * 30);
}

export default paperScene({
  id: 'S8C', title: 'The Chasm', cue: 13, memoryStart: 0.78, memoryEnd: 0.84, duration: 7,
  async load(ctx) { await Promise.all(PHOTOS.map(p => loadImg(p, 400))); layers(); planks(); palmCanvas(); boatCanvas(); },
  sfx: [[0.05, 'whoosh', { vol: 0.3 }], ...Array.from({ length: N }, (_, i) => [PLANK0 + 0.3 + i * PLANK_GAP, 'shutter', { vol: 0.22, rate: 1 + i * 0.04 }]),
    [CROSS0, 'tick', { vol: 0.3 }], [SIGN_AT, 'slam', { vol: 0.55 }], [PIE_AT, 'whoosh', { vol: 0.3, rate: 1.6 }], [GUESTS_AT, 'riser', { vol: 0.2, rate: 1.6 }], [GUESTS_AT + 1.2, 'flash', { vol: 0.25 }]],
  draw, fallbackDraw,
});
