// s13b_seven.js: S13B "The Seven" (cue 20, ~8 s, M 100). v3 paper-cut collage = the approved mock (reference/style/collage_lineup_mock.jpg).
// On "...the best ones are standing right here": the Polaroid wall slides away, torn coral / mustard / teal paper rises from the bottom,
// and the seven real die-cut faces pop in ONE BY ONE (flash + shutter, like a Polaroid developing), each name slapped on a taped paper strip.
// Then TEAM 10 is scribbled in and the costume cut-out of all seven is slapped on last. Holds with a stop-motion boil.
import { paperScene, C, W, H, E, seg, lerp, clamp, rngf, paperBG, paperLayer, drawLayer, tornBand, halftone, cached, bake, canvas,
  face, put, strip, markerReveal, sticker, tape, img, loadImg, jitter, onTwos, star, trimAlpha } from './_local/paper.js';
import { PICKS, personCard, preloadPeople } from './_local/people.js';
import { retroOn, retroUpdate, retroOff, startMemories, handheld } from './_local/retro.js';
import { useBeats, beatK } from './_local/beats.js';
// Team feedback Dec 9: still the sentimental part -> same grayish film look + handheld drift as cue 19, memories piano carries on.
// ONE EXTRA CLICK on "So everybody, stand up": the three real Polaroids on our fridge, "filmed" handheld like a phone video (no sound of
// its own, the piano carries on). It starts gray like the memories and the colour slowly comes back = now. Then TO LEN! (cue 21) as before.
const FRIDGE = 'CANDID_DEC9/fridge-polaroids-b.jpg', FRIDGE_QA = 12;     // QA/selftest only (the selftest checks the docked wall at ~8.2 s)    // (the Budweiser sign in the middle Polaroid is blurred: no-beer rule)
function drawFridge(g, t, kF, alpha) {
  const im = img(FRIDGE); if (!im) return;
  const p = clamp(kF / 11), z = lerp(1.07, 1.2, p), cx = lerp(0.46, 0.53, p), cy = lerp(0.53, 0.47, p);   // slow push + drift across the three
  const iw = im.width, ih = im.height, s = Math.max(W / iw, H / ih) * z, vw = W / s, vh = H / s;
  const sx = clamp(cx * iw - vw / 2, 0, iw - vw), sy = clamp(cy * ih - vh / 2, 0, ih - vh);
  const hh = handheld(t * 1.1, 2.2); hh.x += Math.sin(t * 10.7) * 1.4; hh.y += Math.sin(t * 8.3 + 2) * 1.2;   // a hand holding a phone
  g.save(); g.globalAlpha = alpha; g.translate(W / 2 + hh.x, H / 2 + hh.y); g.rotate(hh.r * 1.4); g.scale(1.06, 1.06);
  const foc = clamp(kF / 0.7); if (foc < 1) g.filter = `blur(${((1 - E.inOut(foc)) * 5).toFixed(1)}px)`;   // the phone finds focus
  g.drawImage(im, sx, sy, vw, vh, -W / 2, -H / 2, W, H);
  g.filter = 'none'; g.restore();
}

const ORDER = ['ryan', 'jeda', 'omar', 'aj', 'jilles', 'kayee', 'michael'];
const X = [192, 452, 704, 958, 1212, 1466, 1722];
const POP0 = 0.7, POP_GAP = 0.5;                 // pops at 0.7, 1.2 ... 3.7 s
const TITLE_AT = 4.25, CUTOUT_AT = 5.3;
const DOCK_AT = 6.6, DOCK_S = 0.75, DOCK_Y = 992;   // the lineup shrinks to the left and the Polaroid wall docks back into its corner (spec + selftest)
const CUTOUT = 'P04_asia/costume-cutout-TRANSPARENT.png';
const tilt = i => [-0.05, 0.04, -0.02, 0.05, -0.04, 0.03, -0.03][i];
// Ryan's face library: as each teammate pops, three more real Polaroids of THAT person fly up and pin to the empty wall above them
// (a crowd of the same person). When TEAM 10 is scribbled in, the wall's Polaroids drop away behind the paper bands.
const WALL_W = 140, WALL_Y = [175, 335, 495], WALL_DX = [-34, 30, -20], WALL_R = [-0.09, 0.07, -0.04];
const WALLP = ORDER.map(n => [PICKS[n].smile[1], PICKS[n].funny[0], PICKS[n].smile[2]].map(k => [n, k]));
function photoWall(g, t, tb) {
  WALLP.forEach((list, i) => list.forEach(([n, k], j) => {
    const t0 = POP0 + i * POP_GAP + 0.04 + j * 0.07, kk = t - t0; if (kk < 0) return;
    const f = E.out(clamp(kk / 0.34)), tx = X[i] + WALL_DX[j] * (i % 2 ? -1 : 1), ty = WALL_Y[j];
    const drop = Math.max(0, t - (TITLE_AT - 0.1 + i * 0.035 + j * 0.025)), dy = drop * drop * 2600, sideways = (j - 1) * 120 * drop;
    if (dy > 1400) return;
    const [jx, jy] = jitter(tb, 1.3, i * 3 + j + 71, 8);
    const x = lerp(X[i], tx, f) + jx + sideways, y = lerp(840, ty, f) - Math.sin(Math.PI * f) * 60 + jy + dy;
    put(g, personCard(n, k, WALL_W), x, y, { s: lerp(0.45, 1, f), rot: WALL_R[j] * (i % 2 ? -1 : 1) + (1 - f) * (j - 1) * 0.9 + drop * (j - 1 || 1) * 2.2, alpha: clamp(kk / 0.05) });
  }));
}

function layers() {
  return cached('s13b-layers', () => ({
    dots: bake(W, 140, g => halftone(g, -10, 10, W + 10, 130, C.coral, { gap: 22, r: 7, yFrom: 130, depth: 120, dir: -1, alpha: 0.5 })),
    coral: paperLayer(C.coral, tornBand(612, H + 80, { seed: 21, jag: 8, wave: 10, tilt: -40 }), { halftone: { gap: 22, r: 6.5, depth: 120, color: '#E2452A' } }),
    mustard: paperLayer(C.mustard, tornBand(758, H + 80, { seed: 22, jag: 7, wave: 12, tilt: -20 }), { halftone: { gap: 22, r: 5, depth: 70, color: '#EDB12E' } }),
    teal: paperLayer(C.teal, tornBand(962, H + 80, { seed: 23, jag: 7, wave: 8 }), {}),
  }));
}
// white silhouette of a sticker (for the develop flash), baked once
function flashSil(name) {
  return cached('sil-' + name, () => { const im = face(name); if (!im) return null; return bake(im.width, im.height, g => { g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, im.width, im.height); }); });
}
function cutoutSticker() { return cached('s13b-cutout', () => sticker(trimAlpha(img(CUTOUT)), { w: 600, outline: 12 })); }

function draw(g, t, ctx) {
  const st = ctx.state || {}, kF = beatK(st.beats, 0, t);
  const fin = kF >= 0 ? E.inOut(clamp(kF / 0.8)) : 0;                    // dissolve into the fridge video
  const col = kF >= 0 ? E.inOut(clamp((kF - 1.4) / 3.4)) : 0;            // then the colour slowly comes back
  let h = { x: 0, y: 0, r: 0 }; try { h = retroUpdate(ctx, t, 1 - col, st.rfx); } catch (e) {}
  if (fin < 1) {
    g.save(); g.translate(W / 2 + h.x, H / 2 + h.y); g.rotate(h.r); g.scale(1.025, 1.025); g.translate(-W / 2, -H / 2);
    try { drawScene(g, t, ctx); } finally { g.restore(); }
  }
  if (kF >= 0) {
    drawFridge(g, t, kF, fin);
    if (!st.fh) { st.fh = 1; try { ctx.hud.hide(); } catch (e) {} }     // the Polaroid wall steps aside for the real ones
  }
}
function drawScene(g, t, ctx) {
  const L = layers();
  paperBG(g);
  // slow camera drift = parallax between the paper layers (smooth); characters boil on twos
  const drift = Math.sin(t * 0.35) * 1, par = k => drift * 14 * k;
  const rise = (d, k = 1) => lerp(520, 0, E.outBack(seg(t, d, d + 0.75, E.lin), 1.25)) * k;
  photoWall(g, t, onTwos(t));
  g.drawImage(L.dots, par(0.3), 520 + rise(0.0));
  drawLayer(g, L.coral, par(0.5), rise(0.0));
  drawLayer(g, L.mustard, par(0.8), rise(0.08));

  // dock: from DOCK_AT the whole lineup (not the paper bands) shrinks toward the left so the wall can come back into its corner
  const dk = seg(t, DOCK_AT, DOCK_AT + 0.6, E.inOut), dsc = lerp(1, DOCK_S, dk);
  const dock = () => { g.translate(0, DOCK_Y); g.scale(dsc, dsc); g.translate(0, -DOCK_Y); };
  if (t >= DOCK_AT && ctx && ctx.state && !ctx.state.docked) { ctx.state.docked = true; try { ctx.hud.show(); } catch (e) {} }
  // the seven
  const tb = onTwos(t);
  g.save(); dock();
  ORDER.forEach((n, i) => {
    const tp = POP0 + i * POP_GAP, k = t - tp; if (k < 0) return;
    const im = face(n); if (!im) return;
    const hs = 290, hw = hs * im.width / im.height;
    const pop = E.pop(k, 2.6, 7), s = lerp(0.25, 1, clamp(pop, 0, 1.3));
    const [jx, jy] = jitter(tb, 1.6, i + 3, 6);
    const rot = tilt(i) + (1 - clamp(k / 0.5)) * (i % 2 ? 0.25 : -0.25) + jx * 0.004;
    const cx = X[i] + par(1.0) + jx, by = 935 + jy + Math.sin(tb * 2 + i) * 2;
    g.save(); g.translate(cx, by); g.rotate(rot); g.scale(s, s);
    g.drawImage(im, -hw / 2, -hs, hw, hs);
    const fa = 1 - clamp(k / 0.35);                    // develop flash
    if (fa > 0) { const sil = flashSil(n); if (sil) { g.globalAlpha = fa; g.drawImage(sil, -hw / 2, -hs, hw, hs); g.globalAlpha = 1; } }
    g.restore();
    if (k < 0.45) { const a = 1 - k / 0.45; for (let j = 0; j < 5; j++) { const an = j / 5 * 6.28 + i; star(g, cx + Math.cos(an) * (120 + k * 260), by - 150 + Math.sin(an) * (110 + k * 220), 16 * a, [C.mustard, C.white, C.bubble][j % 3], k * 4); } }
  });
  g.restore();
  drawLayer(g, L.teal, par(1.2), rise(0.16));
  g.save(); dock();
  // name strips (slapped down from above, 0.18 s after each face)
  ORDER.forEach((n, i) => {
    const k = t - (POP0 + i * POP_GAP + 0.18); if (k < 0) return;
    const c = strip(n.toUpperCase(), { size: 64, w: 228 });
    const drop = (1 - E.out(clamp(k / 0.16))) * -70, sc = lerp(1.35, 1, E.out(clamp(k / 0.16)));
    put(g, c, X[i] + par(1.25), 992 + drop, { rot: [0.01, -0.012, 0.008, -0.01, 0.012, -0.006, 0.01][i], s: sc, alpha: clamp(k / 0.08) });
  });
  // TEAM 10 (the one big marker word), scribbled in
  if (t > TITLE_AT) markerReveal(g, 'TEAM 10', 560 + par(0.2), 270, seg(t, TITLE_AT, TITLE_AT + 0.7, E.lin), { size: 230, rot: -0.04, outline: C.white, outlineW: 26 });
  // the costume cut-out of all seven: slapped on last, taped
  const kc = t - CUTOUT_AT;
  if (kc >= 0) {
    const st = cutoutSticker();
    if (st) {
      const s = lerp(1.5, 1, E.out(clamp(kc / 0.22))) * 0.92, a = clamp(kc / 0.1);
      const cx = 1475 + par(0.6), cy = 300, hw = st.width * 0.46, hh = st.height * 0.46;
      put(g, st, cx, cy, { s, rot: 0.05 - (1 - clamp(kc / 0.22)) * 0.12, alpha: a });
      if (kc > 0.3) { tape(g, cx - hw * 0.8, cy - hh * 0.75, -0.65, 140, 40, { seed: 5 }); tape(g, cx + hw * 0.82, cy + hh * 0.7, -0.6, 140, 40, { seed: 6 }); }
    }
  }
  g.restore();
}
function fallbackDraw(g, t, ctx) {
  paperBG(g); const L = layers();
  g.drawImage(L.dots, 0, 520); drawLayer(g, L.coral); drawLayer(g, L.mustard);
  ORDER.forEach((n, i) => { const im = face(n); if (!im) return; const hs = 290, hw = hs * im.width / im.height; g.drawImage(im, X[i] - hw / 2, 935 - hs, hw, hs); });
  drawLayer(g, L.teal);
  ORDER.forEach((n, i) => put(g, strip(n.toUpperCase(), { size: 64, w: 228 }), X[i], 992));
  markerReveal(g, 'TEAM 10', 560, 270, 1, { size: 230, rot: -0.04, outline: C.white, outlineW: 26 });
}

export default paperScene({
  id: 'S13B', title: 'The Seven', cue: 20, memoryStart: 1, memoryEnd: 1, duration: 8,
  keepLoops: ['memories', 'piano'],
  async load(ctx) { await Promise.all([loadImg(CUTOUT, 1400), loadImg(FRIDGE, 1600), preloadPeople(WALLP.flat(), 300)]); WALLP.flat().forEach(([n, k]) => personCard(n, k, WALL_W)); layers(); cutoutSticker(); ORDER.forEach(n => flashSil(n)); },
  setup(ctx) {
    try { ctx.state.rfx = retroOn(ctx, { where: 'stage' }); } catch (e) {}
    if ((ctx.t || 0) < 1) startMemories(ctx);
    ctx.state.docked = false; try { ctx.hud.expand(false); ctx.hud.hide(); } catch (e) {}
    ctx.state.beats = useBeats(ctx, 1, [FRIDGE_QA]);
  },
  dispose(ctx) { try { if (ctx.state.beats) ctx.state.beats.off(); } catch (e) {} try { retroOff(); } catch (e) {} },
  sfx: [[0.05, 'whoosh', { vol: 0.35, rate: 1.3 }],
    ...ORDER.flatMap((n, i) => [[POP0 + i * POP_GAP, 'shutter', { vol: 0.55 }], [POP0 + i * POP_GAP + 0.02, 'develop', { vol: 0.5, rate: 0.9 + i * 0.07 }]]),
    [TITLE_AT, 'impact', { vol: 0.35 }], [CUTOUT_AT, 'whoosh', { vol: 0.4, rate: 1.6 }]],
  draw, fallbackDraw,
});
