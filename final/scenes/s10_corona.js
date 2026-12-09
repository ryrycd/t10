// s10_corona.js: S10 "Corona" (cue 15, ~6 s, M 88 -> 94). v3 paper-cut collage.
// On "Everyone, check under your desks!": a cut-out paper beer bottle (generic: no brand, no logo, no words) stands on a paper table in front
// of a layered sunset (violet / bubblegum / coral / mustard strips, a big paper sun over a teal sea). The cap pops off, paper bubbles drift up,
// a lime wedge hops from the table into the neck. The whole picture warms and almost locks in, then FLICKERS ("almost there") and
// FLORIDA (the ONE text) flashes in and out until it locks at 4.0 s, when P11 develops in the HUD (engine). The steel-drum loop continues.
import { paperScene, C, W, H, E, seg, lerp, clamp, rngf, paperBG, paperLayer, drawLayer, tornBand, tornRect, tornPath, halftone, cached, bake,
  put, titleCard, sticker, jitter, onTwos, path, grain, shade, roundPts, marker, star } from './_local/paper.js';
import { useBeats, beatK } from './_local/beats.js';
import { world, preloadWorld } from './s09_sunset.js';
// Team feedback Dec 9: ONE EXTRA CLICK slaps a 0.0% ALCOHOL sticker on the bottle (it's non-alcoholic; the next click = cue 16).
const ZERO_QA = 5.0;
function zeroBadge() {
  return cached('s10-zero', () => bake(420, 420, g => {
    g.save(); g.shadowColor = 'rgba(50,30,10,0.45)'; g.shadowBlur = 16; g.shadowOffsetX = 6; g.shadowOffsetY = 10;
    path(g, tornPath(Array.from({ length: 48 }, (_, i) => { const a = i / 48 * 6.2832, r = i % 2 ? 182 : 196; return [210 + Math.cos(a) * r, 210 + Math.sin(a) * r]; }), 1.5, 88, 6)); g.fillStyle = C.white; g.fill(); g.restore();
    g.beginPath(); g.arc(210, 210, 162, 0, 6.2832); g.fillStyle = C.lime; g.fill();
    halftone(g, 48, 48, 372, 372, shade(C.lime, -0.15), { gap: 16, r: 4, yFrom: 372, depth: 260, dir: -1, alpha: 0.5 });
    marker(g, '0.0%', 210, 228, { size: 128, color: C.ink, shadow: false, base: 'middle' });
    marker(g, 'ALCOHOL', 210, 318, { size: 58, color: C.ink, shadow: false, base: 'middle' });
  }));
}
function drawZero(g, t, k) {
  if (k < 0) return;
  const s = lerp(2.2, 1, E.out(clamp(k / 0.16))), a = clamp(k / 0.05);
  if (k < 0.6) { const q = 1 - k / 0.6; for (let j = 0; j < 8; j++) { const an = j / 8 * 6.28 + 0.2; star(g, 1050 + Math.cos(an) * (170 + k * 320), 640 + Math.sin(an) * (170 + k * 300), 24 * q, [C.mustard, C.white, C.bubble][j % 3], k * 5); } }
  put(g, zeroBadge(), 1050, 640, { s: s * 0.82, rot: -0.12 + Math.sin(t * 1.3) * 0.015, alpha: a });
  if (k < 0.2) { g.fillStyle = `rgba(255,253,247,${(0.5 * (1 - k / 0.2)).toFixed(3)})`; g.fillRect(0, 0, W, H); }
}

const BX = 1040, BY = 935;                      // bottle base centre
const POP_AT = 0.6, LIME_AT = 1.25, LIME_LAND = 1.7, FLICK0 = 2.5, LOCK_AT = 4.0;
const NECK = [BX, BY - 672];                    // top of the neck (screen)

function layers() {
  return cached('s10-layers', () => {
    const L = {};
    L.violet = paperLayer(C.violet, tornRect(-60, -60, W + 120, 520, 4, 101, 16, [false, false, true, false]), { shadow: false, halftone: { gap: 26, r: 7, depth: 220, color: shade(C.violet, -0.15) } });
    L.bubble = paperLayer(C.bubble, tornBand(240, H + 60, { seed: 102, jag: 7, wave: 12 }), { halftone: { gap: 22, r: 5, depth: 70, color: shade(C.bubble, -0.12) } });
    L.coral = paperLayer(C.coral, tornBand(385, H + 60, { seed: 103, jag: 7, wave: 10 }), { halftone: { gap: 22, r: 5, depth: 70, color: shade(C.coral, -0.12) } });
    L.mustard = paperLayer(C.mustard, tornBand(515, H + 60, { seed: 104, jag: 6, wave: 8 }), { halftone: { gap: 22, r: 5, depth: 60, color: shade(C.mustard, -0.12) } });
    L.sun = paperLayer(C.white, tornPath(Array.from({ length: 48 }, (_, i) => [560 + Math.cos(i / 48 * 6.2832) * 205, 650 + Math.sin(i / 48 * 6.2832) * 205]), 3, 105, 10), { halftone: { gap: 18, r: 5, depth: 410, color: shade(C.mustard, 0.25), offset: 0 } });
    L.sea = paperLayer(C.teal, tornBand(655, H + 60, { seed: 106, jag: 5, wave: 4 }), { halftone: { gap: 20, r: 5, depth: 120, color: shade(C.teal, -0.14) } });
    L.refl = [0, 1, 2, 3, 4].map(i => paperLayer(i % 2 ? C.mustard : C.white, tornRect(560 - (230 - i * 38) / 2, 690 + i * 34, 230 - i * 38, 14, 3, 107 + i, 8), { shadow: [2, 3, 4, 0.2], rim: false }));
    L.table = paperLayer(C.kraft, tornBand(865, H + 60, { seed: 112, jag: 6, wave: 4 }), { halftone: { gap: 20, r: 6, depth: 90, color: shade(C.coral, 0.1) } });
    L.tableFront = paperLayer(shade(C.kraft, -0.2), tornBand(1000, H + 60, { seed: 113, jag: 5, wave: 3 }), {});
    L.word = titleCard('FLORIDA', { size: 170, paper: C.teal, color: C.white });
    L.wordDim = titleCard('FLORIDA', { size: 170, paper: shade(C.teal, -0.4), color: '#9FBDB8' });
    return L;
  });
}
function palm(seed, col) {
  return cached('s10-palm' + seed, () => bake(420, 620, g => {
    g.fillStyle = col; g.save(); g.shadowColor = 'rgba(40,20,40,0.3)'; g.shadowBlur = 8; g.shadowOffsetX = 3; g.shadowOffsetY = 5;
    g.beginPath(); g.moveTo(196, 620); g.quadraticCurveTo(170, 400, 230, 190); g.lineTo(250, 194); g.quadraticCurveTo(196, 400, 226, 620); g.closePath(); g.fill();
    for (let i = 0; i < 8; i++) { const a = -Math.PI + i * (Math.PI / 7) + (i > 3 ? 0.25 : -0.25); g.save(); g.translate(240, 190); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(90, -46, 180, 22); g.quadraticCurveTo(90, 6, 0, 0); g.fill(); g.restore(); }
    g.restore();
  }));
}
// the bottle: generic cut-out (no brand), baked with a white die-cut outline. Canvas origin of the base = (130, 700) before the sticker padding.
function bottlePath(g) {
  g.beginPath(); g.moveTo(-85, -20); g.lineTo(-85, -360); g.bezierCurveTo(-85, -420, -34, -440, -32, -490); g.lineTo(-30, -640); g.lineTo(-36, -646); g.lineTo(-36, -662); g.lineTo(36, -662); g.lineTo(36, -646); g.lineTo(30, -640);
  g.lineTo(32, -490); g.bezierCurveTo(34, -440, 85, -420, 85, -360); g.lineTo(85, -20); g.quadraticCurveTo(85, 0, 65, 0); g.lineTo(-65, 0); g.quadraticCurveTo(-85, 0, -85, -20); g.closePath();
}
function bottle() {
  return cached('s10-bottle', () => {
    const c = bake(260, 720, g => {
      g.translate(130, 700);
      bottlePath(g); g.fillStyle = shade(C.mustard, 0.55); g.fill();                                 // clear glass (empty neck)
      g.save(); bottlePath(g); g.clip();
      g.fillStyle = C.mustard; g.fillRect(-100, -560, 200, 570);                                      // the beer
      g.fillStyle = shade(C.mustard, 0.7); g.fillRect(-100, -572, 200, 14);                          // foam line
      halftone(g, -100, -560, 100, 10, shade(C.mustard, -0.2), { gap: 14, r: 4, yFrom: 10, depth: 260, dir: -1, alpha: 0.5 });
      g.fillStyle = shade(C.mustard, -0.22); g.fillRect(48, -700, 50, 720);                          // shade side
      g.fillStyle = 'rgba(255,253,247,0.55)'; g.beginPath(); g.moveTo(-66, -40); g.lineTo(-50, -40); g.lineTo(-50, -370); g.lineTo(-20, -500); g.lineTo(-20, -630); g.lineTo(-26, -630); g.lineTo(-26, -500); g.lineTo(-66, -370); g.closePath(); g.fill();
      // blank paper label with a little sun-over-the-sea picture (no words)
      const lab = tornRect(-92, -310, 184, 150, 3, 121, 9); g.save(); g.shadowColor = 'rgba(60,35,15,0.3)'; g.shadowBlur = 6; g.shadowOffsetY = 3; path(g, lab); g.fillStyle = C.white; g.fill(); g.restore();
      g.fillStyle = C.coral; g.beginPath(); g.arc(0, -238, 34, Math.PI, 0); g.closePath(); g.fill();
      g.fillStyle = C.teal; g.beginPath(); g.moveTo(-60, -236); for (let x = -60; x <= 60; x += 15) g.quadraticCurveTo(x + 7.5, -246 + ((x / 15) % 2 ? 0 : 0), x + 15, -236); g.lineTo(60, -205); g.lineTo(-60, -205); g.closePath(); g.fill();
      g.strokeStyle = C.coral; g.lineWidth = 4; for (let i = 0; i < 5; i++) { const a = Math.PI + (i + 0.5) / 5 * Math.PI; g.beginPath(); g.moveTo(Math.cos(a) * 44, -238 + Math.sin(a) * 44); g.lineTo(Math.cos(a) * 58, -238 + Math.sin(a) * 58); g.stroke(); }
      path(g, tornRect(-34, -606, 68, 34, 2, 122, 8)); g.fillStyle = C.coral; g.fill();                 // neck band
      // condensation beads
      const r = rngf(123); for (let i = 0; i < 70; i++) { const x = -78 + r() * 156, y = -20 - r() * 520; if (y < -150 && y > -320) continue; if (y < -440 && Math.abs(x) > 34) continue; const rr = 2 + r() * 4.5;
        g.fillStyle = 'rgba(255,253,247,0.75)'; g.beginPath(); g.arc(x, y, rr, 0, 6.2832); g.fill(); g.fillStyle = 'rgba(150,90,10,0.35)'; g.beginPath(); g.arc(x + rr * 0.3, y + rr * 0.4, rr * 0.5, 0, 6.2832); g.fill(); }
      grain(g, 0.12, -100, -700, 200, 710);
      g.restore();
    });
    const st = sticker(c, { w: 260, outline: 8 });
    const p = 8 + 26;
    return { st, ax: 0.5, ay: (700 + p) / (720 + 2 * p) };
  });
}
function cap(g, x, y, rot) {
  g.save(); g.translate(x, y); g.rotate(rot); g.shadowColor = 'rgba(40,20,20,0.35)'; g.shadowBlur = 6; g.shadowOffsetY = 4;
  g.fillStyle = C.coral; g.beginPath(); g.moveTo(-40, -12); g.lineTo(40, -12); for (let i = 0; i <= 10; i++) g.lineTo(40 - i * 8, 14 + (i % 2 ? 5 : 0)); g.closePath(); g.fill();
  g.shadowColor = 'transparent'; g.fillStyle = 'rgba(255,253,247,0.7)'; g.fillRect(-32, -8, 64, 5); g.restore();
}
function lime(g, x, y, s, rot) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.shadowColor = 'rgba(40,30,10,0.35)'; g.shadowBlur = 8; g.shadowOffsetY = 5;
  g.fillStyle = shade(C.lime, -0.25); g.beginPath(); g.arc(0, 0, 74, Math.PI, 0); g.closePath(); g.fill(); g.shadowColor = 'transparent';
  g.fillStyle = shade(C.lime, 0.55); g.beginPath(); g.arc(0, -2, 60, Math.PI, 0); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,253,247,0.85)'; g.lineWidth = 5; for (let i = 1; i < 6; i++) { const a = Math.PI + i * Math.PI / 6; g.beginPath(); g.moveTo(0, -2); g.lineTo(Math.cos(a) * 56, -2 + Math.sin(a) * 56); g.stroke(); }
  g.restore();
}

function scene(g, t, final) {
  const L = layers(), tb = onTwos(t), drift = Math.sin(t * 0.4) * 10;
  // "almost there": flicker frames between FLICK0 and LOCK_AT (stepped pattern), then locks
  const fi = Math.floor(t * 12), bad = !final && t > FLICK0 && t < LOCK_AT && ((fi % 5 === 1) || (fi % 7 === 3) || (t > 3.4 && fi % 3 === 0));
  const [tx, ty] = bad ? jitter(t, 18, 7, 24) : [0, 0];
  paperBG(g);
  const push = 1 + 0.03 * E.inOut(clamp(t / 6));
  g.save(); g.translate(W / 2, 600); g.scale(push, push); g.translate(-W / 2 + tx, -600 + ty);
  drawLayer(g, L.violet, drift * 0.1, 0); drawLayer(g, L.bubble, drift * 0.15, 0); drawLayer(g, L.coral, drift * 0.2, 0); drawLayer(g, L.mustard, drift * 0.25, 0);
  const sunUp = final ? 0 : (1 - E.out(clamp(t / 1.2))) * 40;
  drawLayer(g, L.sun, drift * 0.25, sunUp);
  drawLayer(g, L.sea, drift * 0.35, 0);
  L.refl.forEach((r, i) => drawLayer(g, r, drift * 0.35 + Math.sin(tb * 3 + i * 1.7) * 14, 0));
  put(g, palm(1, shade(C.violet, -0.2)), 150 + drift * 0.5, 880, { ax: 0.5, ay: 1, s: 1.1, rot: -0.05 + Math.sin(t * 0.9) * 0.015 });
  put(g, palm(2, shade(C.violet, -0.05)), 1290 + drift * 0.5, 880, { ax: 0.5, ay: 1, s: 0.75, rot: 0.06 + Math.sin(t * 1.1 + 1) * 0.015, sx: -1 });
  drawLayer(g, L.table, drift * 0.8, 0);
  // contact shadow + warm light pool on the table
  g.save(); g.fillStyle = 'rgba(120,40,20,0.25)'; g.beginPath(); g.ellipse(BX + 40 + drift, BY + 2, 150, 22, 0, 0, 6.2832); g.fill(); g.restore();
  // the bottle (+ jolt when the cap pops)
  const kp = t - POP_AT, jolt = !final && kp > 0 && kp < 0.25 ? Math.sin(kp * 70) * 0.03 * (1 - kp / 0.25) : 0;
  const B = bottle(), bx = BX + drift;
  put(g, B.st, bx, BY, { ax: B.ax, ay: B.ay, rot: jolt + Math.sin(t * 0.8) * 0.004 });
  // a drip sliding down the glass (on twos)
  for (let i = 0; i < 3; i++) { const ph = ((onTwos(t) * 0.35 + i * 0.37) % 1), dx = [-48, 22, 58][i], y0 = BY - 450 + i * 40; if (Math.abs(dx) > 70) continue;
    const y = y0 + ph * 380; if (y > BY - 330 && y < BY - 150) continue; g.fillStyle = 'rgba(255,253,247,0.8)'; g.beginPath(); g.ellipse(bx + dx, y, 4, 7, 0, 0, 6.2832); g.fill(); }
  // cap: on the bottle until it pops, then flies up and off
  const nx = NECK[0] + drift, ny = NECK[1];
  if (!final && kp < 0) cap(g, nx, ny - 6, 0);
  else if (!final && kp < 1.6) { const u = kp / 1.6; cap(g, nx + u * 420, ny - 6 - Math.sin(u * Math.PI) * 300 + u * u * 120 - (1 - u) * 0, u * 16); }
  // bubbles (paper rings + dots) rise from the neck once open, looping forever
  if (final || kp > 0) {
    for (let i = 0; i < 24; i++) {
      const r = rngf(500 + i), per = 2.4 + r() * 0.8, k0 = (final ? 3 + i * 0.4 : kp) - i * 0.12; if (k0 < 0) continue;
      const ph = k0 % per, u = ph / per, sz = 8 + r() * 16, sway = Math.sin(ph * 3 + i) * (20 + u * 50);
      const x = nx + sway + (r() - 0.5) * 30, y = ny - 20 - ph * (240 + r() * 120), a = clamp((1 - u) * 1.6) * clamp(ph * 6);
      g.save(); g.globalAlpha = a; g.lineWidth = 4; g.strokeStyle = C.white; g.fillStyle = 'rgba(255,253,247,0.45)';
      g.beginPath(); g.arc(x, y, sz * (0.6 + u * 0.6), 0, 6.2832); if (i % 3) g.stroke(); else g.fill(); g.restore();
    }
  }
  // lime wedge: waits on the table, hops into the neck
  const kl = final ? 9 : t - LIME_AT, f = E.inOut(clamp(kl / (LIME_LAND - LIME_AT)));
  const lx0 = 800 + drift, ly0 = 925, lx1 = nx + 24, ly1 = ny + 10;
  if (kl < 0) lime(g, lx0, ly0 - (Math.abs(Math.sin(onTwos(t) * 4)) * 4), 0.95, -0.05);
  else {
    const land = t - LIME_LAND, squash = !final && land > 0 && land < 0.3 ? Math.sin(land / 0.3 * Math.PI) * 0.12 : 0;
    lime(g, lerp(lx0, lx1, f), lerp(ly0, ly1, f) - Math.sin(f * Math.PI) * 260, lerp(0.95, 0.62, f) * (1 + squash), lerp(-0.05, 0.55, f) + (1 - f) * f * 6);
  }
  drawLayer(g, L.tableFront, drift * 0.9, 0);
  g.restore();
  // the picture warms up (soft-light coral) and vignettes
  const warm = final ? 1 : seg(t, 0.2, 3.0);
  g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = `rgba(255,120,60,${(0.45 * warm).toFixed(3)})`; g.fillRect(0, 0, W, H); g.restore();
  // FLORIDA: flashes in during the flicker, locks at LOCK_AT
  const kw = final ? 9 : t - 2.9;
  if (kw >= 0) {
    const locked = final || t >= LOCK_AT, on = locked || (Math.floor(t * 12) % 3 !== 1 && !bad);
    const kk = t - LOCK_AT, s = locked && !final && kk < 0.25 ? lerp(1.35, 1, E.out(kk / 0.25)) : 1;
    put(g, on ? L.word : L.wordDim, 560 + drift * 0.3 + (bad ? tx * 2 : 0), 230, { rot: -0.05 + Math.sin(t * 1.4) * 0.01, s, alpha: locked ? 1 : 0.9 });
  }
  // flicker frames: colour drains + torn horizontal slip
  if (bad) {
    g.save(); g.globalCompositeOperation = 'saturation'; g.fillStyle = 'rgba(128,128,128,0.85)'; g.fillRect(0, 0, W, H); g.restore();
    g.fillStyle = 'rgba(20,20,26,0.12)'; g.fillRect(0, 0, W, H);
    const r = rngf(fi + 3); for (let i = 0; i < 3; i++) { const y = r() * H, h = 10 + r() * 40; g.fillStyle = 'rgba(255,253,247,0.35)'; g.fillRect(0, y, W, h); }
  }
  // lock-in flash
  const kf = t - LOCK_AT; if (!final && kf > 0 && kf < 0.35) { g.fillStyle = `rgba(255,248,225,${(0.6 * (1 - kf / 0.35)).toFixed(3)})`; g.fillRect(0, 0, W, H); }
}
// Dec 9 v2 (Jeda: "more like the Sarasota boat"): the SAME paper sunset world as cue 14, closer. The camera rushes in to the tiki boat at golden
// hour, FLORIDA slaps on, and all seven of us raise a (generic, unbranded) bottle and clink toward the middle: "check under your desks!"
function draw(g, t, ctx) {
  const push = lerp(1.25, 1, E.out(clamp(t / 0.8)));
  world(g, t + 10, { close: true, bottles: true, bt: t, push });
  const ck = t - 1.85;                                         // the clink
  if (ck > 0 && ck < 0.9) { const q = 1 - ck / 0.9; for (let j = 0; j < 10; j++) { const an = j / 10 * 6.28 + 0.3; star(g, 946 + Math.cos(an) * (40 + ck * 360), 600 + Math.sin(an) * (30 + ck * 260), 26 * q, [C.mustard, C.white, C.bubble][j % 3], ck * 5); } }
  const lk = seg(t, 0.35, 0.8, E.lin), L = layers();
  if (lk > 0) put(g, L.word, 500, 165, { s: lerp(1.5, 1, E.outBack(lk, 2)), rot: -0.05 + Math.sin(t * 1.3) * 0.008, alpha: clamp(lk * 3) });
  g.fillStyle = `rgba(255,190,110,${(0.06 + 0.04 * Math.sin(t * 0.8)).toFixed(3)})`; g.fillRect(0, 0, W, H);
}
function draw_OLD(g, t, ctx) {
  scene(g, t, false);   // Dec 9 (Jeda): the 0.0% ALCOHOL sticker and its extra click are gone
}
function fallbackDraw(g, t, ctx) {
  const L = layers(); paperBG(g); drawLayer(g, L.violet); drawLayer(g, L.bubble); drawLayer(g, L.coral); drawLayer(g, L.mustard); drawLayer(g, L.sun); drawLayer(g, L.sea); drawLayer(g, L.table);
  const B = bottle(); put(g, B.st, BX, BY, { ax: B.ax, ay: B.ay }); lime(g, NECK[0] + 24, NECK[1] + 10, 0.62, 0.55);
  put(g, L.word, 560, 230, { rot: -0.05 });
}

export default paperScene({
  id: 'S10', title: 'Corona', cue: 15, memoryStart: 0.88, memoryEnd: 0.94, duration: 6,
  keepLoops: ['steel'],
  async load() { try { await document.fonts.load('700 128px Caveat'); } catch (e) {} layers(); preloadWorld(); },
  dispose(ctx) { ctx.state.beats && ctx.state.beats.off(); },
  sfx: [[0.05, 'whoosh', { vol: 0.35, rate: 0.9 }], [0.6, 'impact', { vol: 0.3, rate: 1.8 }], [1.85, 'tick', { vol: 0.8 }], [1.87, 'develop', { vol: 0.45 }]],
  draw, fallbackDraw,
});
