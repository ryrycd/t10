// s04_fish.js: S4 "The Fish" (cue 03, ~6 s, M 0 -> 8). v3 paper-cut collage, designed for the grey photocopy look of low memory.
// On "Remember this?": the REAL fish case scan is slapped onto the table as a badly cropped white-bordered cut-out (snout cut off,
// dark scanner edge down the side, crooked inside its frame), then a slow, cheesy, clunky STEPPED zoom pushes into the fish's face.
// A crooked "SEPT 9" rubber stamp thunks on at 1.5 s (the one text). The zoom's last beat lands at 4.2 s = Polaroid 1 develops (engine).
import { paperScene, C, W, H, E, seg, lerp, clamp, rngf, paperBG, paperLayer, drawLayer, tornRect, tornBand, cached, bake, put,
  photoCut, tape, marker, measure, jitter, onTwos, img, loadImg, path } from './_local/paper.js';

const FISH = 'P01_fish/the-fish-case-scan.jpg';
const LAND = 0.18, STAMP_AT = 1.5, DEV = 4.2, NSTEP = 6, STEP0 = 0.6;      // zoom steps at 1.2, 1.8 ... 4.2 s
const CW = 780, CH = Math.round(780 * 1740 / 1520);                        // card photo size (crop of the scan, see fishCard)
const A0 = { x: 720, y: 560, s: 0.95, r: -0.05 }, A1 = { x: 745, y: 820, s: 1.45, r: -0.02 };

const rotPts = (pts, cx, cy, a) => pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);

function layers() {
  return cached('s4-layers', () => ({
    kraft: paperLayer(C.violet, rotPts(tornRect(150, 90, 1150, 900, 9, 31, 14), 720, 540, 0.035), { halftone: { gap: 24, r: 7, depth: 150, color: '#5A4BD0' }, shadow: [6, 12, 18, 0.35] }),
    coral: paperLayer(C.coral, tornBand(850, H + 80, { seed: 44, x1: 1500, tilt: -70, jag: 9, wave: 18 }), { halftone: { gap: 22, r: 6, depth: 110, color: '#E2452A' } }),
    teal: paperLayer(C.teal, rotPts(tornRect(-80, -60, 520, 230, 8, 45, 14), 180, 60, -0.08), { shadow: [4, 9, 14, 0.3] }),
  }));
}
// the badly cropped scan: snout cut off, white scanner margin on the right, the scan sitting crooked, dark scanner-lid edge on the left
function fishCard() {
  return cached('s4-card', () => {
    const im = img(FISH); if (!im) return null;
    const k = im.width / 1693, sx = 40 * k, sy = 360 * k, sw = 1520 * k, sh = 1740 * k;
    const crop = bake(CW, CH, g => {
      g.fillStyle = C.white; g.fillRect(0, 0, CW, CH);
      g.save(); g.translate(CW / 2, CH / 2); g.rotate(0.035); g.drawImage(im, sx, sy, sw, sh, -CW / 2, -CH / 2, CW, CH); g.restore();
      // photocopy levels: the pale yellow scan would wash out to white in the grey low-memory picture, so crush it (per channel, keeps the hue)
      try {
        const id = g.getImageData(0, 0, CW, CH), d = id.data, lo = 0.40 * 255, sc = 255 / (0.95 * 255 - lo);
        for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) d[i + j] = clamp((d[i + j] - lo) * sc, 0, 255);
        g.putImageData(id, 0, 0);
      } catch (e) {}
      g.fillStyle = C.ink; g.globalAlpha = 0.9; g.fillRect(0, 0, 26, CH); g.globalAlpha = 1;
    });
    return photoCut(crop, CW, CH, { border: 16, seed: 14, jag: 4 });
  });
}
// rubber stamp: double torn border + marker word, speckled where the rubber did not ink
function stampCanvas() {
  return cached('s4-stamp', () => bake(640, 300, g => {
    const col = C.ink, size = Math.min(215, 215 * 500 / Math.max(1, measure('SEPT 9', 215) + 215 * 0.4));
    g.strokeStyle = col; g.lineJoin = 'round';
    g.lineWidth = 18; path(g, tornRect(40, 40, 560, 220, 4, 91, 18)); g.stroke();
    marker(g, 'SEPT 9', 320, 150, { size, color: col, base: 'middle', shadow: false, bold: size * 0.05, ls: size * 0.08 });
    g.globalCompositeOperation = 'destination-out'; const r = rngf(93);
    for (let i = 0; i < 140; i++) { g.globalAlpha = 0.3 + r() * 0.5; g.beginPath(); g.arc(r() * 640, r() * 300, 1 + r() * 3.5, 0, 6.2832); g.fill(); }
  }));
}
// clunky stepped zoom: 6 hard steps, each a tiny overshoot-and-settle, the last one on the develop beat
function zoomK(t) {
  let k = 0;
  for (let i = 1; i <= NSTEP; i++) k += E.outBack(clamp((t - (STEP0 + i * 0.6)) / 0.1), 2.6) / NSTEP;
  return k;
}
function drawCard(g, t, k, boil) {
  const card = fishCard();
  const x = lerp(A0.x, A1.x, k) + boil[0], y = lerp(A0.y, A1.y, k) + boil[1], r = lerp(A0.r, A1.r, k);
  // slap-in: drops onto the table from slightly above, a bit too big
  const land = clamp(t / LAND), s = lerp(A0.s, A1.s, k) * lerp(1.25, 1, E.out(land)), dy = (1 - E.out(land)) * -60;
  g.save(); g.translate(x, y + dy); g.rotate(r); g.scale(s, s);
  if (card) g.drawImage(card, -card.width / 2, -card.height / 2);
  else { g.fillStyle = C.mustard; g.fillRect(-CW / 2, -CH / 2, CW, CH); }
  if (t > LAND) { tape(g, -CW / 2 + 40, -CH / 2 + 10, -0.7, 170, 50, { seed: 3 }); tape(g, CW / 2 - 50, -CH / 2 + 14, 0.62, 170, 50, { seed: 4 }); }
  g.restore();
}
function drawStamp(g, t) {
  const k = t - STAMP_AT; if (k < 0) return;
  const s = lerp(1.7, 1, E.out(clamp(k / 0.1))), a = clamp(k / 0.05);
  put(g, stampCanvas(), 1040, 860, { rot: -0.16, s, alpha: a * 0.92 });
}

function draw(g, t, ctx) {
  const L = layers();
  // camera thunk when the card lands and when the stamp hits (stepped, cheap)
  const hit = Math.max(Math.exp(-((t - LAND) ** 2) * 300), Math.exp(-((t - STAMP_AT - 0.08) ** 2) * 300));
  const [sx, sy] = jitter(t, 12 * hit, 7, 24);
  g.save(); g.translate(sx, sy);
  paperBG(g);
  drawLayer(g, L.teal);
  drawLayer(g, L.kraft);
  drawLayer(g, L.coral);
  const tb = onTwos(t, 8);
  const boil = t > DEV + 0.3 ? jitter(tb, 2, 4, 8) : [0, 0];
  drawCard(g, t, zoomK(t), boil);
  drawStamp(g, t);
  g.restore();
}
function fallbackDraw(g, t, ctx) {
  const L = layers();
  paperBG(g); drawLayer(g, L.teal); drawLayer(g, L.kraft); drawLayer(g, L.coral);
  drawCard(g, 1, 0.5, [0, 0]);
  put(g, stampCanvas(), 1040, 860, { rot: -0.16, alpha: 0.92 });
}

export const keepLoops = ['hiss'];
export default paperScene({
  id: 'S4', title: 'The Fish', cue: 3, memoryStart: 0, memoryEnd: 0.08, duration: 6, developAt: DEV, keepLoops: ['hiss'],
  async load(ctx) { await loadImg(FISH, 1500); try { await document.fonts.load('700 170px Caveat'); } catch (e) {} layers(); fishCard(); },
  sfx: [[0.02, 'whoosh', { vol: 0.3, rate: 0.8 }], [LAND, 'slam', { vol: 0.35 }], [1.2, 'tick', { vol: 0.5, rate: 0.7 }],
    [STAMP_AT + 0.06, 'impact', { vol: 0.55 }], [1.8, 'tick', { vol: 0.5, rate: 0.7 }], [2.4, 'tick', { vol: 0.5, rate: 0.7 }],
    [3.0, 'tick', { vol: 0.5, rate: 0.7 }], [3.6, 'tick', { vol: 0.5, rate: 0.7 }]],
  draw, fallbackDraw,
});
