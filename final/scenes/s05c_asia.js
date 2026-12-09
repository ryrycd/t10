// s05c_asia.js: S5C "Taste of Asia" (cue 06, ~5 s, M 25 -> 33). v3 paper-cut collage, designed for the low-memory grey look.
// On "Taste of Asia changed everything": the REAL costume cut-out of all seven in the cardboard boat (die-cut sticker) sails in from
// the left onto a paper-cut ocean (four torn wave strips swaying at different speeds = parallax) and bobs there on twos.
// A torn coral paper sun sits in the free top-right corner (the flyers' red sun). The two REAL thank-you flyers
// (BOS -> ICN, BOS -> SGN boarding passes) flutter past across the sky like tickets. No text. Polaroid 4 develops at 3.2 s (engine).
import { paperScene, C, W, H, E, seg, lerp, clamp, rngf, paperBG, paperLayer, drawLayer, tornPath, tornBand, cached, bake, put,
  photoCut, sticker, trimAlpha, tape, jitter, onTwos, img, loadImg, shade } from './_local/paper.js';
// Dec 9 v2 (Jeda: 'more like the Sarasota boat'): a golden-hour diorama. Torn-paper sunset sky bands, the sun sinking at the horizon with a
// glittering light path on the water, a string of red paper lanterns swaying overhead, warm glow. Same real cut-out + flyers, still no text.
function sky() { return cached('s5c-sky', () => ({
  grad: bake(W, H, b => { const gr = b.createLinearGradient(0, 0, 0, 620); gr.addColorStop(0, shade(C.violet, -0.15)); gr.addColorStop(1, C.violet); b.fillStyle = gr; b.fillRect(0, 0, W, H); }),
  bands: [[C.bubble, 200, 501], [C.coral, 330, 502], [C.mustard, 440, 503], ['#FFE7A8', 520, 504]].map(([col, y, seed]) => paperLayer(col, tornBand(y, H + 60, { seed, x0: -200, x1: W + 200, jag: 7, wave: 10 }), { halftone: { gap: 22, r: 5, depth: 70, color: shade(col, -0.12) } })),
})); }
function lantern(g, x, y, s, rot, glow) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -48); g.lineTo(0, -30); g.stroke();
  if (glow) { const gr = g.createRadialGradient(0, 10, 10, 0, 10, 120); gr.addColorStop(0, 'rgba(255,190,90,0.45)'); gr.addColorStop(1, 'rgba(255,150,80,0)'); g.fillStyle = gr; g.fillRect(-120, -110, 240, 240); }
  g.shadowColor = 'rgba(40,10,10,0.35)'; g.shadowBlur = 8; g.shadowOffsetY = 5; g.fillStyle = '#E8382A'; g.beginPath(); g.ellipse(0, 10, 44, 40, 0, 0, 6.2832); g.fill(); g.shadowColor = 'transparent';
  g.strokeStyle = 'rgba(120,20,10,0.45)'; g.lineWidth = 2.5; for (const k of [-0.55, 0, 0.55]) { g.beginPath(); g.ellipse(0, 10, 44 * Math.abs(k) + 1, 40, 0, 0, 6.2832); g.stroke(); }
  g.fillStyle = 'rgba(255,220,150,0.55)'; g.beginPath(); g.ellipse(-12, 0, 10, 18, 0, 0, 6.2832); g.fill();
  g.fillStyle = C.mustard; g.fillRect(-22, -34, 44, 10); g.fillRect(-22, 46, 44, 10);
  g.strokeStyle = C.mustard; g.lineWidth = 3; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 6, 56); g.lineTo(i * 6 + Math.sin(rot * 9 + i) * 3, 82); g.stroke(); }
  g.restore();
}
function lanterns(g, t) {
  const y0 = -20, sag = 120, n = 7, sway = u => Math.sin(t * 1.3 + u * 5) * 0.08;
  const yAt = u => y0 + 40 * u + sag * 4 * u * (1 - u);
  g.save(); g.strokeStyle = 'rgba(20,20,26,0.7)'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40; i ? g.lineTo(-60 + u * (W + 120), yAt(u)) : g.moveTo(-60, yAt(0)); } g.stroke(); g.restore();
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; lantern(g, -60 + u * (W + 120), yAt(u) + 50, 0.85 + (i % 2) * 0.15, sway(u), true); }
}
function glitter(g, t) {          // the sun's light path on the water, sparkling on twos
  const r = rngf(Math.floor(t * 12) + 3); g.save(); g.globalCompositeOperation = 'screen'; g.lineCap = 'round';
  for (let i = 0; i < 46; i++) { const y = 575 + r() * 480, spread = 40 + (y - 575) * 0.75, x = 1500 + (r() - 0.5) * 2 * spread, w = 16 + r() * 50 * (0.5 + (y - 575) / 480);
    g.strokeStyle = `rgba(255,236,180,${(0.35 + r() * 0.5).toFixed(2)})`; g.lineWidth = 4 + r() * 4; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.stroke(); }
  g.restore();
}

const CUTOUT = 'P04_asia/costume-cutout-TRANSPARENT.png';
const FLY = ['P04_asia/thankyou-flyer-dahmee.jpg', 'P04_asia/thankyou-flyer-phostation.jpg'];
const BOAT_IN = 1.8, BOAT_W = 860;
// flyers: [t0, t1, y0, y1, seed]
const FLIGHTS = [[0.4, 2.6, 150, 110, 1], [1.2, 3.5, 190, 130, 2]];

function blob(cx, cy, rx, ry, n = 28) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832, s = Math.sin(a); const r = 1 + (s < 0 ? 0.16 * Math.abs(Math.sin(a * 3)) : 0); pts.push([cx + Math.cos(a) * rx * r, cy + s * ry * (s > 0 ? 0.45 : 1) * r]); }
  return pts;
}
function circle(cx, cy, r, n = 40) { const pts = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return pts; }
function layers() {
  return cached('s5c-layers', () => ({
    sun: paperLayer(C.coral, tornPath(circle(1500, 540, 150), 4, 71, 12), { halftone: { gap: 20, r: 6, depth: 110, color: '#E2452A' } }),
    cloud1: paperLayer(C.white, tornPath(blob(420, 170, 170, 80), 4, 72, 12), { shadow: [4, 8, 12, 0.25] }),
    cloud2: paperLayer(C.white, tornPath(blob(1020, 110, 130, 60), 4, 73, 12), { shadow: [4, 8, 12, 0.25] }),
    w1: paperLayer(C.sky, tornBand(560, H + 80, { seed: 81, x0: -260, x1: W + 260, wave: 26, jag: 6 }), { halftone: { gap: 22, r: 6, depth: 90, color: '#2F8CD6' } }),
    w2: paperLayer(C.teal, tornBand(690, H + 80, { seed: 82, x0: -260, x1: W + 260, wave: 30, jag: 7 }), { halftone: { gap: 22, r: 6, depth: 90, color: '#26A090' } }),
    w3: paperLayer(C.sky, tornBand(850, H + 80, { seed: 83, x0: -260, x1: W + 260, wave: 32, jag: 7 }), { halftone: { gap: 22, r: 7, depth: 110, color: '#2F8CD6' } }),
    w4: paperLayer(C.teal, tornBand(965, H + 80, { seed: 84, x0: -260, x1: W + 260, wave: 26, jag: 8 }), { halftone: { gap: 22, r: 7, depth: 90, color: '#26A090' } }),
  }));
}
function boat() { return cached('s5c-boat', () => sticker(trimAlpha(img(CUTOUT)), { w: BOAT_W, outline: 13 })); }
function flyer(i) { return cached('s5c-flyer' + i, () => { const im = img(FLY[i]); return im ? photoCut(im, 280, 350, { border: 9, seed: 90 + i, jag: 3 }) : null; }); }

// wave strip: smooth sway (camera-like parallax), never runs out of paper
function wave(g, L, t, amp, f, ph, bob) { drawLayer(g, L, Math.sin(t * f + ph) * amp, Math.sin(t * f * 1.3 + ph) * bob); }
function drawBoat(g, t) {
  const st = boat(), tb = onTwos(t);
  const x = lerp(-380, 640, E.out(clamp(t / BOAT_IN))) + Math.sin(Math.max(0, t - BOAT_IN) * 0.5) * 40;
  const y = 590 + Math.sin(tb * 2.4) * 12, r = Math.sin(tb * 2.4 + 1) * 0.04;
  if (st) put(g, st, x, y, { rot: r });
  else { g.fillStyle = C.kraft; g.fillRect(x - 400, y, 800, 300); }
}
function drawFlyer(g, t, i) {
  const [t0, t1, y0, y1, seed] = FLIGHTS[i], c = flyer(i); if (!c) return;
  const k = (t - t0) / (t1 - t0); if (k <= 0 || k >= 1) return;
  // drops in from above the top-right sky (never across the Polaroid wall), swoops left across the sky, exits left
  const x = lerp(1480, -420, k), y = lerp(-300, lerp(y0, y1, k), E.out(clamp(k / 0.35))) + Math.sin(k * 6.2832) * 30;
  const flip = 0.55 + 0.45 * Math.abs(Math.cos(k * 9 + seed));           // paper fluttering edge-on and back
  g.save(); g.translate(x, y); g.rotate(-0.35 + k * 0.7 + Math.sin(k * 8 + seed) * 0.12); g.scale(flip, 1);
  g.drawImage(c, -c.width / 2, -c.height / 2); g.restore();
}
function scene(g, t, flyers) {
  const L = layers();
  const S = sky(); g.drawImage(S.grad, 0, 0);
  S.bands.forEach((b, i) => drawLayer(g, b, Math.sin(t * 0.1 + i) * 8, 0));
  { const sg = g.createRadialGradient(1500, 540, 80, 1500, 540, 900); sg.addColorStop(0, 'rgba(255,214,140,0.6)'); sg.addColorStop(1, 'rgba(255,160,110,0)'); g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = sg; g.fillRect(0, 0, W, H); g.restore(); }
  drawLayer(g, L.sun, 0, Math.sin(t * 0.8) * 4 + 20 * clamp(t / 5));
  drawLayer(g, L.cloud1, Math.sin(t * 0.3) * 30, 0); drawLayer(g, L.cloud2, Math.sin(t * 0.25 + 2) * 40, 0);
  if (flyers) { drawFlyer(g, t, 0); drawFlyer(g, t, 1); }       // in the sky BEHIND the crew, so they never cover a face
  wave(g, L.w1, t, 40, 0.9, 0, 5);
  glitter(g, t);
  wave(g, L.w2, t, 70, 1.1, 1.5, 8);
  drawBoat(g, t);
  wave(g, L.w3, t, 110, 1.3, 3.1, 11);
  wave(g, L.w4, t, 150, 1.5, 4.4, 14);
  lanterns(g, t);
  { const wg = g.createLinearGradient(0, 0, 0, H); wg.addColorStop(0, 'rgba(255,170,90,0.0)'); wg.addColorStop(1, 'rgba(60,20,80,0.28)'); g.fillStyle = wg; g.fillRect(0, 0, W, H); }
}
function draw(g, t, ctx) { scene(g, t, true); }
function fallbackDraw(g, t, ctx) { scene(g, 3, false); }

export const keepLoops = ['hiss'];
export default paperScene({
  id: 'S5C', title: 'Taste of Asia', cue: 6, memoryStart: 0.25, memoryEnd: 0.33, duration: 5, developAt: 3.2, keepLoops: ['hiss'],
  async load(ctx) { await Promise.all([loadImg(CUTOUT, 1800), ...FLY.map(p => loadImg(p, 900))]); layers(); sky(); boat(); flyer(0); flyer(1); },
  sfx: [[0.1, 'whoosh', { vol: 0.35, rate: 0.8 }], [FLIGHTS[0][0] + 0.3, 'whoosh', { vol: 0.3, rate: 1.5 }], [FLIGHTS[1][0] + 0.3, 'whoosh', { vol: 0.3, rate: 1.7 }]],
  draw, fallbackDraw,
});
