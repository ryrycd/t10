// s06b_shake.js: S6B "The Shake" (cue 09, ~3 s, M 50 -> 60) = THE HINGE of the show (v3 paper collage).
// 0-1.4 s: the grey photocopy picture (the ceiling, Ryan's legs dangling) is rattled like a CRT someone is hitting: shake, horizontal
// tearing (engine MemoryFX + our own torn slices), then the engine's fx.snap() at 0.8 s rolls it and SNAPS to memory 0.6 at 1.4 s.
// 1.4 s+: a whip-pan into the FULL-COLOUR paper collage: puppet Omar (real face sticker, burglar mask, Nerf gun) in the doorway,
// a paper siren sweeping red light, TEAM 9 on a torn coral sign that flickers like neon. From here on everything is colour.
import { paperScene, C, W, H, E, seg, lerp, clamp, rngf, paperBG, paperLayer, drawLayer, tornBand, tornRect, tornPath, halftone, cached, bake,
  face, put, titleCard, puppet, jitter, onTwos, path, grain, shade, roundPts, speedLines, star, img, loadImg } from './_local/paper.js';
import { useBeats, beatK } from './_local/beats.js';
import { ceilingShot } from './s06_ceiling.js';
import { loadStills } from './s06_ceiling.js';
const SIGN_FONT = '"JetBrains Mono", Consolas, monospace';
// Dec 9 v2 (Jeda): the robber IS EMMANUEL (his real photo is the puppet's head, burglar mask over his eyes), not Omar; and no TV:
// 0-1.4 s the real ceiling picture from cue 08 is SHAKEN (camera shake, siren-red flashes), no CRT, no vertical roll (snapAt off).
// Team feedback Dec 9: Omar plays Emmanuel here -> Emmanuel's real photo as a round sticker + NEEDS A CEO! under the TEAM 9 sign.
// ONE EXTRA CLICK on Omar's "Wait, you guys have a potato for a CEO?": a paper potato wearing Ryan's face pops in (then the next click = cue 10).
const EMMA = 'T9/emmanuel-head-sticker.png',   // Dec 9: his head cut out of T9/emmanuel-circle-sticker.png as a die-cut sticker
      CEO_AT = 2.1, POTATO_QA = 3.4;
function potato() {
  return cached('s6b-potato', () => bake(470, 400, g => {
    const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832, r = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5); pts.push([235 + Math.cos(a) * 200 * r, 205 + Math.sin(a) * 160 * r]); }
    g.save(); g.shadowColor = 'rgba(50,30,10,0.4)'; g.shadowBlur = 16; g.shadowOffsetX = 6; g.shadowOffsetY = 12; path(g, tornPath(pts, 2.5, 66, 8)); g.fillStyle = '#C8955A'; g.fill(); g.restore();
    g.save(); path(g, pts); g.clip(); halftone(g, 0, 0, 470, 400, '#A87640', { gap: 16, r: 4.5, yFrom: 400, depth: 300, dir: -1, alpha: 0.6 }); g.restore();
    g.fillStyle = '#8A5E2E'; for (const [x, y, r] of [[110, 130, 9], [360, 120, 7], [90, 260, 8], [390, 280, 10], [300, 330, 6], [170, 330, 7]]) { g.beginPath(); g.ellipse(x, y, r * 1.4, r, 0.4, 0, 6.2832); g.fill(); }
    g.strokeStyle = 'rgba(255,253,245,0.6)'; g.lineWidth = 4; path(g, pts); g.stroke();
  }));
}

const SNAP_AT = 0.8, LAND = 1.4;

// ---------- before the snap: grey photocopy of the ceiling picture
const G = { bg: '#B9B4AA', tile: '#D2CEC5', line: '#8E8A82', jeans: '#6E747C', dark: '#3C3C40', skin: '#A39C92' };
function greyPicture() {
  return cached('s6b-grey', () => bake(W, H, g => {
    g.fillStyle = G.bg; g.fillRect(0, 0, W, H);
    const ceil = paperLayer(G.tile, tornPath([[-40, -40], [W + 40, -40], [W + 40, 300], [-40, 300]], 6, 61, 14, [false, false, true, false]), { shadow: [0, 10, 18, 0.35] });
    drawLayer(g, ceil);
    g.strokeStyle = G.line; g.lineWidth = 5; for (let x = 0; x < W; x += 240) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 290); g.stroke(); } for (const y of [100, 200]) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = G.dark; g.beginPath(); g.moveTo(820, 210); g.lineTo(1110, 200); g.lineTo(1100, 300); g.lineTo(830, 305); g.closePath(); g.fill();      // the hole
    grain(g, 0.3);
  }));
}
function greyLegs(g, t) {
  const sw = Math.sin(t * 19) * 0.16 + Math.sin(t * 31) * 0.06;
  for (const [x, ph, bare] of [[915, 0, false], [1015, 1.3, true]]) {
    g.save(); g.translate(x, 280); g.rotate(sw + Math.sin(t * 23 + ph) * 0.08);
    g.fillStyle = G.jeans; g.beginPath(); g.roundRect ? g.roundRect(-34, -20, 68, 360, 26) : g.rect(-34, -20, 68, 360); g.fill();
    if (bare) { g.fillStyle = G.skin; g.beginPath(); g.ellipse(14, 352, 40, 22, 0, 0, 6.28); g.fill(); }
    else { g.fillStyle = G.dark; g.fillRect(-30, 340, 92, 22); g.fillRect(-10, 318, 14, 30); }
    g.restore();
  }
}
function brokenTV(g, t) {
  const pic = greyPicture(), hit = 1 + 0.6 * Math.max(Math.exp(-((t - 0.05) ** 2) * 200), Math.exp(-((t - 0.42) ** 2) * 200), Math.exp(-((t - 0.78) ** 2) * 200));
  const r = rngf(Math.floor(t * 24) + 7), slices = 16, amp = (30 + 90 * seg(t, 0, SNAP_AT)) * hit;
  for (let i = 0; i < slices; i++) {                       // horizontal tearing: slices of the picture slide sideways
    const y0 = (i / slices) * H, h = H / slices + 1, off = r() < 0.45 ? (r() - 0.5) * amp * 2 : (r() - 0.5) * 6;
    g.drawImage(pic, 0, y0, W, h, off, y0, W, h);
  }
  const [jx, jy] = jitter(t, 26 * hit, 3, 24);
  g.save(); g.translate(jx, jy); greyLegs(g, t); g.restore();
  // ghost (double image) + white tracking bars
  g.save(); g.globalAlpha = 0.22; g.drawImage(pic, 0, 0, W, 300, 40 + jx * 2, 0, W, 300); g.restore();
  for (let i = 0; i < 6; i++) { const y = r() * H, h = 6 + r() * 40; g.fillStyle = `rgba(240,240,235,${(0.15 + r() * 0.3).toFixed(2)})`; g.fillRect(0, y, W, h); }
}

// ---------- after the snap: the colour collage
function room() {
  return cached('s6b-room', () => {
    const L = {};
    L.wall = paperLayer(C.violet, tornRect(-60, -60, W + 120, 1000, 4, 71, 16, [false, false, false, false]), { shadow: false, halftone: { gap: 26, r: 7, depth: 260, color: '#5A4BD0' } });
    L.floor = paperLayer(C.teal, tornBand(870, H + 80, { seed: 72, jag: 6, wave: 6 }), { halftone: { gap: 22, r: 5, depth: 80, color: '#26A090' } });
    L.frame = paperLayer(C.mustard, tornPath([[120, 230], [700, 230], [700, 900], [610, 900], [610, 320], [210, 320], [210, 900], [120, 900]], 3, 73, 12), {});
    L.door = paperLayer('#2A2340', tornRect(210, 320, 400, 580, 2, 74, 14), { shadow: false });
    L.light = paperLayer('rgba(255,236,170,0.9)', tornPath([[230, 330], [590, 330], [880, 1100], [-40, 1100]], 4, 75, 16), { shadow: false, grain: 0.08, rim: false });
    // Dec 9 v3 (Jeda): the 9 read like a 1 in the handwriting face -> TEAM 9 is set in the show's mono (clear 9)
    L.sign = titleCard('TEAM 9', { size: 190, paper: C.coral, color: C.white, font: SIGN_FONT });
    L.signDim = titleCard('TEAM 9', { size: 190, paper: shade(C.coral, -0.35), color: '#E8D9D0', font: SIGN_FONT });
    L.ceo = titleCard('NEEDS A CEO!', { size: 92, paper: C.mustard, color: C.ink });
    return L;
  });
}
function nerf(g) {   // paper Nerf blaster held along the arm (+y = out of the hand)
  g.save(); g.rotate(0.0);
  g.fillStyle = '#FF8A1F'; g.shadowColor = 'rgba(50,30,10,0.35)'; g.shadowBlur = 6; g.shadowOffsetY = 3;
  g.beginPath(); g.moveTo(-26, -40); g.lineTo(26, -40); g.lineTo(30, 150); g.lineTo(-30, 150); g.closePath(); g.fill();
  g.fillStyle = C.sky; g.fillRect(-20, 150, 40, 46); g.fillStyle = C.mustard; g.fillRect(-34, 10, 16, 70);
  g.shadowColor = 'transparent'; g.fillStyle = '#FFF2D8'; g.fillRect(-10, 30, 20, 60); g.restore();
}
function mask(g, hw, hs) {          // burglar mask: black paper band with eye holes (omar_funny sticker eye positions)
  const X = f => -hw / 2 + f * hw, Y = f => -hs * 0.86 + f * hs;
  g.save(); g.beginPath();
  g.moveTo(X(0.36), Y(0.36)); g.lineTo(X(0.80), Y(0.37)); g.lineTo(X(0.79), Y(0.46)); g.lineTo(X(0.37), Y(0.45)); g.closePath();
  g.ellipse(X(0.505), Y(0.405), hw * 0.045, hs * 0.026, 0, 0, 6.2832); g.ellipse(X(0.648), Y(0.414), hw * 0.045, hs * 0.026, 0, 0, 6.2832);
  g.fillStyle = C.ink; g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 5; g.shadowOffsetY = 3; g.fill('evenodd');
  g.shadowColor = 'transparent'; g.fillStyle = C.ink; g.beginPath(); g.moveTo(X(0.80), Y(0.39)); g.lineTo(X(0.92), Y(0.36)); g.lineTo(X(0.90), Y(0.40)); g.closePath(); g.fill();   // knot tail
  g.restore();
}
function maskEmma(g, hw, hs) {        // burglar mask on Emmanuel's head sticker (eyes at x 0.355 / 0.65, y 0.445 / 0.413)
  const X = f => -hw / 2 + f * hw, Y = f => -hs * 0.86 + f * hs;
  g.save(); g.beginPath(); g.moveTo(X(0.2), Y(0.395)); g.lineTo(X(0.84), Y(0.35)); g.lineTo(X(0.85), Y(0.46)); g.lineTo(X(0.21), Y(0.505)); g.closePath();
  g.ellipse(X(0.355), Y(0.447), hw * 0.07, hs * 0.03, -0.12, 0, 6.2832); g.ellipse(X(0.65), Y(0.413), hw * 0.07, hs * 0.03, -0.12, 0, 6.2832);
  g.fillStyle = C.ink; g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 5; g.shadowOffsetY = 3; g.fill('evenodd');
  g.shadowColor = 'transparent'; g.beginPath(); g.moveTo(X(0.84), Y(0.37)); g.lineTo(X(0.98), Y(0.33)); g.lineTo(X(0.96), Y(0.39)); g.closePath(); g.fill(); g.restore();
}
function shakenShot(g, t) {           // cue 08's frozen ceiling selfie, rattled by the hold-up
  const k = clamp(t / LAND), [jx, jy] = jitter(t, 18 + 40 * k, 3, 30);
  g.fillStyle = '#050505'; g.fillRect(0, 0, W, H);
  g.save(); g.translate(W / 2 + jx, H / 2 + jy); g.rotate(Math.sin(t * 31) * 0.02 * (0.5 + k)); g.scale(1.04 + 0.05 * k, 1.04 + 0.05 * k); g.translate(-W / 2, -H / 2);
  if (!ceilingShot(g, 8 + t)) { g.fillStyle = '#2a2622'; g.fillRect(0, 0, W, H); }
  g.restore();
  g.fillStyle = `rgba(255,60,40,${(0.1 + 0.22 * Math.max(0, Math.sin(t * 22))).toFixed(3)})`; g.fillRect(0, 0, W, H);
}
function colourRoom(g, t, pan) {
  const L = room(), tb = onTwos(t);
  g.save(); g.translate(pan, 0);
  drawLayer(g, L.wall); drawLayer(g, L.floor);
  // siren beams (behind the characters)
  const bx = 1640, by = 70;
  g.save(); g.globalCompositeOperation = 'screen';
  for (const ph of [0, Math.PI]) { const a = Math.PI * 0.68 + Math.sin(t * 4.2 + ph) * 0.75; g.fillStyle = 'rgba(255,90,60,0.38)'; g.beginPath(); g.moveTo(bx, by); g.arc(bx, by, 1700, a - 0.2, a + 0.2); g.closePath(); g.fill(); }
  g.restore();
  drawLayer(g, L.light, 0, 0, 0.55 + 0.1 * Math.sin(t * 3));
  drawLayer(g, L.door); drawLayer(g, L.frame);
  // the siren itself (paper dome on a bracket)
  g.fillStyle = C.ink; g.fillRect(bx - 70, 0, 140, 34);
  g.save(); g.shadowColor = 'rgba(40,20,10,0.4)'; g.shadowBlur = 12; g.shadowOffsetY = 6; g.fillStyle = C.coral; g.beginPath(); g.arc(bx, by, 62, Math.PI, 0); g.lineTo(bx + 62, by + 18); g.lineTo(bx - 62, by + 18); g.closePath(); g.fill(); g.restore();
  g.fillStyle = 'rgba(255,240,200,0.8)'; g.beginPath(); g.ellipse(bx - 20, by - 22, 14, 22, -0.4, 0, 6.28); g.fill();
  // TEAM 9 sign: neon flicker (lit / dim on a stepped pattern), swinging on its tape
  const fl = (Math.floor(t * 14) % 9 === 3 || Math.floor(t * 14) % 13 === 7) ? L.signDim : L.sign;
  const sw = Math.sin(t * 2.2) * 0.03;
  put(g, fl, 1110, 230, { rot: 0.05 + sw, s: 1 });
  // Omar: steps out of the doorway, bobbing on twos, Nerf blaster up
  const [jx, jy] = jitter(tb, 2, 9, 12), step = seg(t, LAND, LAND + 0.8, E.out);
  const ox = lerp(420, 640, step) + jx, oy = 1010 + jy - Math.abs(Math.sin(tb * 7)) * 10;
  const em0 = img(EMMA);
  puppet(g, 'omar', ox, oy, { s: 1.2, img: em0 || undefined, headSize: 310, color: C.ink, armR: 1.45 + Math.sin(tb * 9) * 0.08, armL: 2.6 + Math.sin(tb * 11) * 0.2, legL: 0.12, legR: -0.12,
    tilt: Math.sin(tb * 7) * 0.03, headTilt: Math.sin(tb * 5) * 0.05, hands: [null, nerf], headExtra: em0 ? maskEmma : mask });
  // Emmanuel (real photo, round sticker) slapped on the wall above the door + NEEDS A CEO! taped under the sign
  const ke = t - (LAND + 0.35), em = img(EMMA);
  const kc = t - CEO_AT;
  if (kc > 0) put(g, L.ceo, 1120, 420, { rot: -0.05 + sw * 0.6, s: lerp(1.6, 1, E.out(clamp(kc / 0.14))), alpha: clamp(kc / 0.05) });
  g.restore();
  // red room wash pulsing with the siren
  g.fillStyle = `rgba(255,90,60,${(0.06 + 0.06 * Math.max(0, Math.sin(t * 4.2 * 2))).toFixed(3)})`; g.fillRect(0, 0, W, H);
}

function drawPotato(g, t, kp, tb) {
  if (kp < 0) return;
  const s = clamp(E.pop(kp, 2.0, 5.5), 0, 1.35), bob = Math.sin(tb * 6) * 6, x = 1080, y = 690 + bob;
  if (kp < 0.6) { const a = 1 - kp / 0.6; for (let j = 0; j < 8; j++) { const an = j / 8 * 6.28 + 0.3; star(g, x + Math.cos(an) * (150 + kp * 330), y + Math.sin(an) * (120 + kp * 260), 24 * a, [C.mustard, C.white, C.bubble][j % 3], kp * 5); } }
  g.save(); g.translate(x, y); g.rotate(-0.08 + Math.sin(tb * 4) * 0.04); g.scale(s, s);
  const P = potato(); g.drawImage(P, -P.width / 2, -P.height / 2);
  const fc = face('ryan', true); if (fc) put(g, fc, -10, -15, { h: 240, rot: 0.05 });
  g.restore();
}
function draw(g, t, ctx) {
  const fx = ctx.fx;
  if (fx) {
    fx.shake(34, SNAP_AT, { start: 0 });
    if (!ctx.isShot) fx.prevMix = t < LAND - 0.1 ? 0.55 : 0;          // the real previous picture (S6) shows through the rattling
  }
  if (t < LAND) { shakenShot(g, t); return; }
  const k = t - LAND, pan = lerp(1500, 0, E.out(k / 0.5));
  paperBG(g, C.violet, { vig: 0 });
  if (pan > 10) for (let i = 3; i >= 1; i--) { g.save(); g.globalAlpha = 0.16; colourRoom(g, t, pan + i * pan * 0.09); g.restore(); }   // whip-pan smear
  colourRoom(g, t, pan);
  const kp = beatK(ctx.state.beats, 0, t);
  if (kp >= 0 && !ctx.state.potSfx) { ctx.state.potSfx = 1; try { ctx.audio.play('impact', { vol: 0.45, rate: 1.5 }); ctx.audio.play('flash', { vol: 0.3 }); } catch (e) {} }
  drawPotato(g, t, kp, onTwos(t));
  if (k < 0.5) {      // torn paper strips streaking past during the whip
    const r = rngf(12);
    for (let i = 0; i < 4; i++) { const y = 120 + r() * 840, h = 40 + r() * 90, x = lerp(W + 200, -900, E.out(clamp(k / 0.45 + i * 0.04))); g.fillStyle = [C.mustard, C.coral, C.teal, C.bubble][i]; g.beginPath(); const pts = tornRect(x, y, 900, h, 5, 80 + i, 20); path(g, pts); g.fill(); }
  }
}
function fallbackDraw(g, t) { const L = room(); paperBG(g, C.violet, { vig: 0 }); drawLayer(g, L.wall); drawLayer(g, L.floor); drawLayer(g, L.door); drawLayer(g, L.frame); put(g, L.sign, 1110, 230, { rot: 0.05 });
  const em = img(EMMA); puppet(g, 'omar', 640, 1010, { s: 1.2, img: em || undefined, headSize: 310, color: C.ink, armR: 1.45, armL: 2.6, hands: [null, nerf], headExtra: em ? maskEmma : mask });
  put(g, L.ceo, 1120, 420, { rot: -0.05 }); }

export default paperScene({
  id: 'S6B', title: 'The Shake', cue: 9, memoryStart: 0.5, memoryEnd: 0.6, duration: 3,
  autoFx: true, autoSfx: true, snapAt: 99999,
  async load() { await loadImg(EMMA, 700); await loadStills(); try { await document.fonts.load('700 190px "JetBrains Mono"'); } catch (e) {} try { await document.fonts.load('700 92px Caveat'); } catch (e) {} greyPicture(); room(); potato(); },
  setup(ctx) { ctx.state.beats = useBeats(ctx, 1, [POTATO_QA]); },
  dispose(ctx) { ctx.state.beats && ctx.state.beats.off(); },
  draw, fallbackDraw,
});
