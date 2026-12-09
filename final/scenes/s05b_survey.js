// s05b_survey.js: S5B "The Survey" (cue 05, ~5 s, M 15 -> 25). v3 paper-cut collage, designed for the low-memory grey look.
// On "We learned we had to outwork...": REAL survey photos are slapped down one after another like a stop-motion montage
// (9 slaps, one every 0.4 s from 0.25 s, each with a shutter click and a tiny flash), taped, piling up on a torn teal sheet.
// The best frame (the tasting table) lands last and biggest at 3.1 s, just before Polaroid 3 develops (engine, 3.2 s).
// A crooked "FOOD SURVEY" rubber stamp thunks into the free top-right corner at 3.6 s (the one text).
import { paperScene, C, W, H, E, seg, lerp, clamp, rngf, paperBG, paperLayer, drawLayer, tornRect, cached, bake, put,
  photoCut, tape, marker, measure, jitter, onTwos, img, loadImg, path } from './_local/paper.js';

// Team feedback Dec 9: this is the FOOD market survey (Taste of Asia), not the drinks survey. No Needham Nutrition photos here.
const PH = { dm: 'P04_asia/thankyou-flyer-dahmee.jpg', ps: 'P04_asia/thankyou-flyer-phostation.jpg', charm: 'P04_asia/charm-owner-and-team.jpg',
  thai: 'P04_asia/thai-owners.jpg', food: 'P04_asia/costumes-behind-food.jpg',
  tbl: 'P03_survey/restaurant-status-table.jpg', fo: 'P03_survey/formosa-bun-visit.jpg' };
// [photo, crop as fractions (x, y, w, h), card w, card h, centre x, centre y, rotation]. Last = the best frame (all of us in red behind the food).
const SLAPS = [
  [PH.dm, [0.05, 0.27, 0.5, 0.44], 380, 430, 330, 330, -0.12],
  [PH.ps, [0.05, 0.27, 0.52, 0.46], 390, 520, 1080, 370, 0.09],
  [PH.tbl, [0.11, 0.0, 0.79, 0.47], 520, 270, 640, 830, -0.05],
  [PH.charm, [0, 0.12, 1, 0.72], 330, 425, 250, 770, 0.1],
  [PH.fo, [0, 0.23, 1, 0.45], 460, 368, 1130, 800, 0.07],
  [PH.thai, [0.05, 0.22, 0.9, 0.7], 330, 425, 720, 250, -0.06],
  [PH.dm, [0.585, 0.27, 0.37, 0.23], 420, 288, 420, 560, 0.12],
  [PH.ps, [0.585, 0.51, 0.37, 0.23], 420, 288, 1000, 590, -0.1],
  [PH.food, [0, 0, 1, 1], 860, 645, 720, 540, -0.03],
];const T0 = 0.25, GAP = 0.4, LAST_AT = 3.1, STAMP_AT = 3.6;
const slapT = i => (i === SLAPS.length - 1 ? LAST_AT : T0 + i * GAP);

const rotPts = (pts, cx, cy, a) => pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
function layers() {
  return cached('s5b-layers', () => ({
    sheet: paperLayer(C.teal, rotPts(tornRect(70, 40, 1330, 1000, 10, 51, 14), 735, 540, -0.02), { halftone: { gap: 24, r: 7, depth: 160, color: '#26A090' }, shadow: [6, 12, 18, 0.35] }),
    strip: paperLayer(C.mustard, rotPts(tornRect(-60, 900, 760, 240, 8, 52, 14), 300, 1000, -0.06), { halftone: { gap: 22, r: 6, depth: 90, color: '#EDB12E' } }),
  }));
}
function card(i) {
  return cached('s5b-card' + i, () => {
    const [src, [fx, fy, fw, fh], w, h] = SLAPS[i], im = img(src); if (!im) return null;
    const sw = im.width * fw, sh = im.height * fh, s = Math.min(1, (w * 1.2) / sw);
    const crop = bake(sw * s, sh * s, g => g.drawImage(im, im.width * fx, im.height * fy, sw, sh, 0, 0, sw * s, sh * s));
    return photoCut(crop, w, h, { border: i === SLAPS.length - 1 ? 18 : 13, seed: 60 + i, jag: 3.5 });
  });
}
function stampCanvas() {
  return cached('s5b-stamp', () => bake(680, 300, g => {
    const col = C.ink, size = Math.min(215, 215 * 540 / Math.max(1, measure('FOOD SURVEY', 215) + 215 * 0.45));
    g.strokeStyle = col; g.lineJoin = 'round';
    g.lineWidth = 18; path(g, tornRect(40, 40, 600, 220, 4, 95, 18)); g.stroke();
    marker(g, 'FOOD SURVEY', 340, 150, { size, color: col, base: 'middle', shadow: false, bold: size * 0.05, ls: size * 0.08 });
    g.globalCompositeOperation = 'destination-out'; const r = rngf(96);
    for (let i = 0; i < 140; i++) { g.globalAlpha = 0.3 + r() * 0.5; g.beginPath(); g.arc(r() * 680, r() * 300, 1 + r() * 3.5, 0, 6.2832); g.fill(); }
  }));
}

function drawSlap(g, i, k, tb) {
  const [, , w, h, x, y, rot] = SLAPS[i], c = card(i), last = i === SLAPS.length - 1;
  const e = E.out(clamp(k / 0.12)), s = lerp(last ? 1.6 : 1.45, 1, e), r = rot + (1 - e) * (i % 2 ? 0.25 : -0.25);
  const [jx, jy] = k > 0.2 ? jitter(tb, 1.5, 20 + i, 12) : [0, 0];       // stop-motion boil once it has landed
  g.save(); g.translate(x + jx, y + jy); g.rotate(r); g.scale(s, s); g.globalAlpha = clamp(k / 0.04);
  if (c) g.drawImage(c, -c.width / 2, -c.height / 2); else { g.fillStyle = C.white; g.fillRect(-w / 2, -h / 2, w, h); }
  if (k > 0.12) {
    tape(g, -w / 2 + 30, -h / 2 + 6, -0.7, last ? 170 : 120, last ? 50 : 38, { seed: 30 + i });
    if (last || i % 2) tape(g, w / 2 - 30, -h / 2 + 8, 0.66, last ? 170 : 120, last ? 50 : 38, { seed: 40 + i });
  }
  g.restore();
}
function draw(g, t, ctx) {
  const L = layers(), tb = onTwos(t);
  // the newest slap thumps the camera a little (stepped)
  let hit = 0; SLAPS.forEach((_, i) => { const k = t - slapT(i) - 0.1; hit = Math.max(hit, Math.exp(-k * k * 500)); });
  const hitS = Math.exp(-((t - STAMP_AT - 0.08) ** 2) * 400);
  const [sx, sy] = jitter(t, 8 * hit + 10 * hitS, 5, 24);
  g.save(); g.translate(sx, sy);
  paperBG(g);
  drawLayer(g, L.sheet);
  drawLayer(g, L.strip);
  let fl = 0;
  SLAPS.forEach((_, i) => { const k = t - slapT(i); if (k < 0) return; drawSlap(g, i, k, tb); if (k < 0.08) fl = Math.max(fl, 0.3 * (1 - k / 0.08)); });
  const ks = t - STAMP_AT;
  if (ks >= 0) put(g, stampCanvas(), 1660, 140, { rot: 0.07, s: 0.7 * lerp(1.7, 1, E.out(clamp(ks / 0.1))), alpha: clamp(ks / 0.05) * 0.92 });
  g.restore();
  if (fl > 0) { g.fillStyle = C.white; g.globalAlpha = fl; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }   // shutter flash
}
function fallbackDraw(g, t, ctx) {
  const L = layers(); paperBG(g); drawLayer(g, L.sheet); drawLayer(g, L.strip);
  SLAPS.forEach((_, i) => drawSlap(g, i, 0.15, 0));
  put(g, stampCanvas(), 1660, 140, { rot: 0.07, s: 0.7, alpha: 0.92 });
}

export const keepLoops = ['hiss'];
export default paperScene({
  id: 'S5B', title: 'The Survey', cue: 5, memoryStart: 0.15, memoryEnd: 0.25, duration: 5, developAt: 3.2, keepLoops: ['hiss'],
  async load(ctx) {
    await Promise.all(Object.values(PH).map(p => loadImg(p, 1500)));
    try { await document.fonts.load('700 190px Caveat'); } catch (e) {}
    layers(); SLAPS.forEach((_, i) => card(i));
  },
  sfx: [...SLAPS.map((_, i) => [slapT(i), 'shutter', { vol: i === SLAPS.length - 1 ? 0.6 : 0.45, rate: 0.9 + i * 0.04 }]),
    [STAMP_AT + 0.05, 'impact', { vol: 0.5 }]],
  draw, fallbackDraw,
});
