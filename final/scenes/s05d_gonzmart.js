// s05d_gonzmart.js: S5D "Gonzmart" (cue 07, ~5 s, M 33 -> 42). v3 paper-cut collage, designed for the low-memory grey look.
// On "...following up with Gonzmart": the REAL email (body lines only: the To / Cc / From header with the email addresses and the
// later lines naming his assistant are CROPPED OUT, never drawn) is a torn white paper cut-out that zooms onto the line
// "I award your team the entire 300 points.", a mustard marker swipe highlights it; a big "+300" in marker ticks up on a torn
// mustard tag (the one text); the REAL Columbia Restaurant night-sign photo slides in, taped. Nothing about the Tampa trip.
import { paperScene, C, W, H, E, seg, lerp, clamp, rngf, paperBG, paperLayer, drawLayer, tornRect, tornBand, cached, bake, put,
  photoCut, tape, marker, jitter, onTwos, img, loadImg, path } from './_local/paper.js';

const EMAIL = 'P05_gonzmart/gonzmart-awards-300-points.jpg', SIGN = 'P05_gonzmart/columbia-sign-night.jpg';
// crop in the 1280x789 screenshot: y 148..348 = "Good morning, Ryan," .. "I award your team the entire 300 points." (header y < 140 excluded)
const CROP = { x: 84, y: 148, w: 790, h: 200 }, LINE = { x0: 12, x1: 436, y0: 160, y1: 193 };      // LINE in crop coords
const IW = 1250, IH = Math.round(1250 * CROP.h / CROP.w), BW = 22, SC = IW / CROP.w;            // inner photo size on the card
const Z = 1.85, Z0 = 0.4, Z1 = 1.6, HL = 1.25, COUNT0 = 1.0, COUNT1 = 1.9, SIGN_AT = 2.3;
const F = { x: ((LINE.x0 + LINE.x1) / 2 - CROP.w / 2) * SC, y: ((LINE.y0 + LINE.y1) / 2 - CROP.h / 2) * SC };  // focus, card-centre coords
const T = { x: 720, y: 330 };

const rotPts = (pts, cx, cy, a) => pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
function layers() {
  return cached('s5d-layers', () => ({
    violet: paperLayer(C.violet, tornBand(610, H + 80, { seed: 101, jag: 8, wave: 16, tilt: 30 }), { halftone: { gap: 24, r: 7, depth: 140, color: '#5A4BD0' } }),
    tag: paperLayer(C.mustard, rotPts(tornRect(130, 650, 660, 330, 7, 102, 14), 460, 815, -0.05), { halftone: { gap: 22, r: 6, depth: 100, color: '#EDB12E' } }),
  }));
}
function emailCard() {
  return cached('s5d-email', () => {
    const im = img(EMAIL); if (!im) return null;
    const k = im.width / 1280;
    const crop = bake(CROP.w * 2, CROP.h * 2, g => { g.imageSmoothingQuality = 'high'; g.drawImage(im, CROP.x * k, CROP.y * k, CROP.w * k, CROP.h * k, 0, 0, CROP.w * 2, CROP.h * 2); });
    return photoCut(crop, IW + BW * 2, IH + BW * 2, { border: BW, seed: 104, jag: 5 });
  });
}
function signCard() { return cached('s5d-sign', () => { const im = img(SIGN); return im ? photoCut(im, 560, 315, { border: 14, seed: 105, jag: 3.5 }) : null; }); }

function drawEmail(g, t) {
  const c = emailCard(), p = E.inOut(seg(t, Z0, Z1, E.lin)), s = lerp(1, Z, p);
  const cx = lerp(T.x, T.x - F.x * Z, p), cy = lerp(T.y, T.y - F.y * Z, p);
  const land = clamp(t / 0.16), s0 = lerp(1.2, 1, E.out(land));
  g.save(); g.translate(cx, cy); g.rotate(lerp(-0.025, -0.01, p)); g.scale(s * s0, s * s0);
  if (c) g.drawImage(c, -c.width / 2, -c.height / 2); else { g.fillStyle = C.white; g.fillRect(-IW / 2, -IH / 2, IW, IH); }
  // mustard marker swipe behind the award line (multiply keeps the black type on top)
  const hk = seg(t, HL, HL + 0.4, E.out);
  if (hk > 0) {
    const x0 = (LINE.x0 - CROP.w / 2) * SC - 14, x1 = (LINE.x1 - CROP.w / 2) * SC + 14, y0 = (LINE.y0 - CROP.h / 2) * SC, y1 = (LINE.y1 - CROP.h / 2) * SC;
    const pts = tornRect(x0, y0 - 4, (x1 - x0) * hk, y1 - y0 + 10, 4, 106, 16);
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = C.mustard; path(g, pts); g.fill(); g.restore();
  }
  if (t > 0.16) { tape(g, -IW / 2 + 10, -IH / 2 - 4, -0.6, 170, 50, { seed: 7 }); tape(g, IW / 2 - 10, -IH / 2 - 4, 0.6, 170, 50, { seed: 8 }); }
  g.restore();
}
function drawCount(g, t, tb) {
  const L = layers(), kt = t - (COUNT0 - 0.12); if (kt < 0) return;
  const e = E.out(clamp(kt / 0.12)), [jx, jy] = t > COUNT1 + 0.3 ? jitter(tb, 1.5, 11, 12) : [0, 0];
  g.save(); g.translate(460 + jx, 815 + jy); g.scale(lerp(1.3, 1, e), lerp(1.3, 1, e)); g.translate(-460, -815); g.globalAlpha = clamp(kt / 0.05);
  drawLayer(g, L.tag);
  const v = t >= COUNT1 ? 300 : Math.round(300 * seg(t, COUNT0, COUNT1, E.lin) / 10) * 10;
  const pop = t > COUNT1 ? 1 + 0.16 * Math.exp(-(t - COUNT1) * 9) * Math.cos((t - COUNT1) * 26) : 1;
  marker(g, '+' + v, 460, 830, { size: 290, rot: -0.05, sc: pop, base: 'middle', outline: C.white, outlineW: 30, bold: 290 * 0.06 });
  g.restore();
}
function drawSign(g, t, tb) {
  const c = signCard(), k = t - SIGN_AT; if (!c || k < 0) return;
  const e = E.outBack(clamp(k / 0.45), 1.2), x = lerp(W + 420, 1110, e), r = lerp(0.3, 0.06, e);
  const [jx, jy] = k > 0.7 ? jitter(tb, 1.5, 12, 12) : [0, 0];
  g.save(); g.translate(x + jx, 800 + jy); g.rotate(r); g.drawImage(c, -c.width / 2, -c.height / 2);
  if (k > 0.5) { tape(g, -230, -150, -0.5, 150, 44, { seed: 9 }); tape(g, 240, 150, -0.5, 150, 44, { seed: 10 }); }
  g.restore();
}
function draw(g, t, ctx) {
  const L = layers(), tb = onTwos(t);
  const [sx, sy] = jitter(t, 10 * Math.exp(-((t - COUNT1 - 0.04) ** 2) * 400), 13, 24);
  g.save(); g.translate(sx, sy);
  paperBG(g);
  drawLayer(g, L.violet);
  drawEmail(g, t);
  drawCount(g, t, tb);
  drawSign(g, t, tb);
  g.restore();
}
function fallbackDraw(g, t, ctx) { paperBG(g); drawLayer(g, layers().violet); drawEmail(g, 3); drawCount(g, 3, 0); drawSign(g, 3, 0); }

export const keepLoops = ['hiss'];
export default paperScene({
  id: 'S5D', title: 'Gonzmart', cue: 7, memoryStart: 0.33, memoryEnd: 0.42, duration: 5, developAt: 3.2, keepLoops: ['hiss'],
  async load(ctx) {
    await Promise.all([loadImg(EMAIL, 1500), loadImg(SIGN, 1200)]);
    try { await document.fonts.load('700 290px Caveat'); } catch (e) {}
    layers(); emailCard(); signCard();
  },
  sfx: [[0.04, 'whoosh', { vol: 0.3, rate: 0.9 }], [1.0, 'tick'], [1.15, 'tick'], [1.3, 'tick'], [1.45, 'tick'], [1.6, 'tick'], [1.75, 'tick'],
    [COUNT1, 'impact', { vol: 0.5 }], [SIGN_AT, 'whoosh', { vol: 0.35, rate: 1.3 }]],
  draw, fallbackDraw,
});
