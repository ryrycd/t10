// s08b_race.js: S8B (cue 12, ~9 s, M 72 -> 78). v3 paper-cut collage.
// Team feedback Dec 9: the 11th -> 1st ranking race is gone (no line in the script says it). Instead, on "And it worked!", REAL photos of
// all of us in Sarasota having fun on the tiki boat are slapped down one after another like a stop-motion photo pile (same language as S5B),
// taped onto a torn sky-blue sheet over a sand strip. The biggest frame lands last. A crooked SARASOTA rubber stamp is the ONE text.
// (The old race scene is kept outside the project, in the session scratchpad, as s08b_race.ORIGINAL.js.)
import { paperScene, C, W, H, E, seg, lerp, clamp, rngf, paperBG, paperLayer, drawLayer, tornRect, cached, bake, put,
  photoCut, tape, marker, measure, jitter, onTwos, img, loadImg, path, shade } from './_local/paper.js';

// [photo, crop as fractions (x, y, w, h), card w, card h, centre x, centre y, rotation]. Last = the best frame.
const SLAPS = [
  ['P10_tiki/tiki-foam-finger-dock.jpg', [0, 0.12, 1, 0.7], 360, 450, 300, 330, -0.12],
  ['CANDID/c03-titanic-bow.jpg', [0, 0.05, 1, 0.8], 380, 470, 1090, 360, 0.09],
  ['P10_tiki/tiki-dock-lineup-wide.jpg', [0, 0.1, 1, 0.8], 540, 330, 640, 830, -0.05],
  ['CANDID/c04-arm-arch-host.jpg', [0.05, 0, 0.9, 1], 400, 300, 260, 760, 0.1],
  ['P11_florida_jet/sunset-silhouette-seven.jpg', [0.1, 0.1, 0.8, 0.8], 440, 330, 1130, 800, 0.07],
  ['P10_tiki/tiki-string-lights.jpg', [0, 0, 1, 1], 360, 300, 700, 240, -0.06],
  ['P10_tiki/tiki-rail-closeup.jpg', [0, 0, 1, 1], 860, 600, 720, 540, -0.03],
];
const T0 = 0.3, GAP = 0.5, LAST_AT = 3.5, STAMP_AT = 4.1;
const slapT = i => (i === SLAPS.length - 1 ? LAST_AT : T0 + i * GAP);

function layers() {
  return cached('s8b-layers', () => ({
    sheet: paperLayer(C.sky, tornRect(70, 40, 1330, 1000, 10, 151, 14), { halftone: { gap: 24, r: 7, depth: 160, color: shade(C.sky, -0.12) }, shadow: [6, 12, 18, 0.35] }),
    strip: paperLayer(C.mustard, tornRect(-60, 900, 1500, 240, 8, 152, 14), { halftone: { gap: 22, r: 6, depth: 90, color: '#EDB12E' } }),
  }));
}
function card(i) {
  return cached('s8b-card' + i, () => {
    const [src, [fx, fy, fw, fh], w, h] = SLAPS[i], im = img(src); if (!im) return null;
    const sw = im.width * fw, sh = im.height * fh, s = Math.min(1, (w * 1.2) / sw);
    const crop = bake(sw * s, sh * s, g => g.drawImage(im, im.width * fx, im.height * fy, sw, sh, 0, 0, sw * s, sh * s));
    return photoCut(crop, w, h, { border: i === SLAPS.length - 1 ? 18 : 13, seed: 160 + i, jag: 3.5 });
  });
}
function stampCanvas() {
  return cached('s8b-stamp', () => bake(680, 300, g => {
    const col = C.coral, size = Math.min(200, 200 * 540 / Math.max(1, measure('SARASOTA', 200) + 200 * 0.45));
    g.strokeStyle = col; g.lineJoin = 'round';
    g.lineWidth = 18; path(g, tornRect(40, 40, 600, 220, 4, 195, 18)); g.stroke();
    marker(g, 'SARASOTA', 340, 150, { size, color: col, base: 'middle', shadow: false, bold: size * 0.05, ls: size * 0.08 });
    g.globalCompositeOperation = 'destination-out'; const r = rngf(196);
    for (let i = 0; i < 140; i++) { g.globalAlpha = 0.3 + r() * 0.5; g.beginPath(); g.arc(r() * 680, r() * 300, 1 + r() * 3.5, 0, 6.2832); g.fill(); }
  }));
}
function drawSlap(g, i, k, tb) {
  const [, , w, h, x, y, rot] = SLAPS[i], c = card(i), last = i === SLAPS.length - 1;
  const e = E.out(clamp(k / 0.12)), s = lerp(last ? 1.6 : 1.45, 1, e), r = rot + (1 - e) * (i % 2 ? 0.25 : -0.25);
  const [jx, jy] = k > 0.2 ? jitter(tb, 1.5, 120 + i, 12) : [0, 0];
  g.save(); g.translate(x + jx, y + jy); g.rotate(r); g.scale(s, s); g.globalAlpha = clamp(k / 0.04);
  if (c) g.drawImage(c, -c.width / 2, -c.height / 2); else { g.fillStyle = C.white; g.fillRect(-w / 2, -h / 2, w, h); }
  if (k > 0.12) {
    tape(g, -w / 2 + 30, -h / 2 + 6, -0.7, last ? 170 : 120, last ? 50 : 38, { seed: 130 + i });
    if (last || i % 2) tape(g, w / 2 - 30, -h / 2 + 8, 0.66, last ? 170 : 120, last ? 50 : 38, { seed: 140 + i });
  }
  g.restore();
}
function draw(g, t, ctx) {
  const L = layers(), tb = onTwos(t);
  let hit = 0; SLAPS.forEach((_, i) => { const k = t - slapT(i) - 0.1; hit = Math.max(hit, Math.exp(-k * k * 500)); });
  const hitS = Math.exp(-((t - STAMP_AT - 0.08) ** 2) * 400);
  const [sx, sy] = jitter(t, 8 * hit + 10 * hitS, 105, 24);
  g.save(); g.translate(sx, sy);
  paperBG(g);
  drawLayer(g, L.sheet);
  drawLayer(g, L.strip);
  let fl = 0;
  SLAPS.forEach((_, i) => { const k = t - slapT(i); if (k < 0) return; drawSlap(g, i, k, tb); if (k < 0.08) fl = Math.max(fl, 0.3 * (1 - k / 0.08)); });
  const ks = t - STAMP_AT;
  if (ks >= 0) put(g, stampCanvas(), 1660, 140, { rot: 0.07, s: 0.7 * lerp(1.7, 1, E.out(clamp(ks / 0.1))), alpha: clamp(ks / 0.05) * 0.92 });
  g.restore();
  if (fl > 0) { g.fillStyle = C.white; g.globalAlpha = fl; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
}
function fallbackDraw(g, t, ctx) {
  const L = layers(); paperBG(g); drawLayer(g, L.sheet); drawLayer(g, L.strip);
  SLAPS.forEach((_, i) => drawSlap(g, i, 0.15, 0));
  put(g, stampCanvas(), 1660, 140, { rot: 0.07, s: 0.7, alpha: 0.92 });
}

export default paperScene({
  id: 'S8B', title: 'Sarasota', cue: 12, memoryStart: 0.72, memoryEnd: 0.78, duration: 9,
  async load(ctx) {
    await Promise.all(SLAPS.map(s => loadImg(s[0], 1500)));
    try { await document.fonts.load('700 190px Caveat'); } catch (e) {}
    layers(); SLAPS.forEach((_, i) => card(i)); stampCanvas();
  },
  sfx: [...SLAPS.map((_, i) => [slapT(i), 'shutter', { vol: i === SLAPS.length - 1 ? 0.6 : 0.45, rate: 0.9 + i * 0.04 }]),
    [STAMP_AT + 0.05, 'impact', { vol: 0.5 }]],
  draw, fallbackDraw,
});
