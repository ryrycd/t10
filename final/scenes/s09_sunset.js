// s09_sunset.js: S9 "Sarasota Sunset" (cue 14, ~10 s, M 84 -> 88). v3 paper-cut collage, the beauty shot (hero moment #5).
// A "drone" shot built from torn paper: a layered golden-hour sky (violet -> bubblegum -> coral -> mustard), a torn paper sun sinking
// into a bay made of paper wave strips that rush toward the camera, a mustard glitter path, far islands with tiny palms.
// The camera starts high (horizon near the top, the boat tiny) and swoops low over the water (horizon sinks, the boat comes close).
// The paper Barefoot Tiki boat (thatch roof, glowing string lights, coral flag) glides across with the seven of us aboard as die-cut stickers.
// One marker word: SARASOTA on a taped strip. Steel drums = manifest sfx. P10 (the real dock photo) develops in the corner at 6.5 s (engine).
import { paperScene, C, W, H, E, seg, lerp, clamp, rngf, paperLayer, drawLayer, tornBand, tornPath, tornRect, path, halftone, cached, bake, grain,
  face, put, strip, tape, onTwos, jitter, shade } from './_local/paper.js';

const SWOOP = [0.2, 6.4];
const REF = 560;                                   // sky layers are baked for a horizon at y=560
const SUN_X = 1210;
const ZN = 1, ZF = 16, NS = 18;                    // water strips: depth range and count
const WATER = [C.sky, shade(C.violet, 0.12), C.teal, shade(C.sky, -0.14), C.violet, shade(C.teal, -0.1)];
const CREW = ['ryan', 'jeda', 'omar', 'aj', 'jilles', 'kayee', 'michael'];
const DEEP = shade(C.violet, -0.42);               // backlit silhouettes (palms, islands): deep violet, never ink

const horizon = t => lerp(300, REF, E.inOut(seg(t, SWOOP[0], SWOOP[1], E.lin)));
const sweep = t => E.inOut(seg(t, SWOOP[0], SWOOP[1], E.lin));
const yOf = (z, HY) => HY + (H + 150 - HY) * (1 / z - 1 / ZF) / (1 / ZN - 1 / ZF);

// ---------------------------------------------------------------- baked paper
function circlePts(cx, cy, r, n = 72) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; }
function palmPts(s, lean, seed) {
  // one frond: a long leaf with a torn serrated lower edge
  return (a, L) => { const pts = []; const n = 14; for (let i = 0; i <= n; i++) { const f = i / n; pts.push([Math.cos(a) * L * f - Math.sin(a) * (Math.sin(f * Math.PI) * L * 0.16), Math.sin(a) * L * f + Math.cos(a) * (Math.sin(f * Math.PI) * L * 0.16) + f * f * L * 0.25]); }
    for (let i = n; i >= 0; i--) { const f = i / n, w = Math.sin(f * Math.PI) * L * 0.11 * (i % 2 ? 1.25 : 0.75); pts.push([Math.cos(a) * L * f + Math.sin(a) * w, Math.sin(a) * L * f - Math.cos(a) * w + f * f * L * 0.25 + L * 0.02]); }
    return pts; };
}
function palm(h, lean, seed, color, fl = 300) {
  const pad = fl * 1.3, w = Math.abs(lean) + pad * 2, top = fl * 1.15;
  return bake(w + 40, h + top, g => {
    const bx = pad + (lean < 0 ? -lean : 0), by = h + top - 4, tx = bx + lean, ty = top;
    g.save(); g.shadowColor = 'rgba(40,20,60,0.35)'; g.shadowBlur = 12; g.shadowOffsetX = 5; g.shadowOffsetY = 8;
    g.fillStyle = color; g.beginPath();                       // trunk (tapered, curved)
    g.moveTo(bx - 26, by); g.quadraticCurveTo(bx + lean * 0.15 - 20, (by + ty) / 2, tx - 10, ty); g.lineTo(tx + 10, ty); g.quadraticCurveTo(bx + lean * 0.15 + 22, (by + ty) / 2, bx + 26, by); g.closePath(); g.fill();
    const fr = palmPts(1, lean, seed); const r = rngf(seed);
    for (let i = 0; i < 7; i++) { const a = -Math.PI + 0.2 + i * (Math.PI - 0.4) / 6 + (r() - 0.5) * 0.12, L = fl * (0.85 + r() * 0.3); g.save(); g.translate(tx, ty); path(g, tornPath(fr(a, L), Math.max(1.5, fl / 100), seed + i, Math.max(5, fl / 30))); g.fill(); g.restore(); }
    g.restore();
    if (fl < 150) return;
    g.strokeStyle = 'rgba(255,253,245,0.22)'; g.lineWidth = 3; for (let k = 1; k < 9; k++) { const f = k / 9, x = lerp(bx, tx, f) + Math.sin(f * 3) * lean * 0.08, y = lerp(by, ty, f); g.beginPath(); g.moveTo(x - 18, y); g.lineTo(x + 16, y - 8); g.stroke(); }
  });
}
function layers() {
  return cached('s9-layers', () => {
    const L = {};
    L.sky = [
      paperLayer(C.bubble, tornBand(REF - 470, REF + 60, { seed: 91, jag: 7, wave: 22 }), { halftone: { gap: 24, r: 6, depth: 90, color: shade(C.bubble, -0.12) } }),
      paperLayer(shade(C.coral, 0.12), tornBand(REF - 330, REF + 60, { seed: 92, jag: 7, wave: 18, tilt: 30 }), {}),
      paperLayer(C.coral, tornBand(REF - 215, REF + 60, { seed: 93, jag: 6, wave: 14, tilt: -20 }), { halftone: { gap: 22, r: 5.5, depth: 70, color: '#E2452A' } }),
      paperLayer(C.mustard, tornBand(REF - 120, REF + 60, { seed: 94, jag: 6, wave: 10 }), {}),
      paperLayer('#FFE7A8', tornBand(REF - 46, REF + 60, { seed: 95, jag: 5, wave: 6 }), {}),
    ];
    L.top = bake(W, 420, g => { g.fillStyle = shade(C.violet, -0.05); g.fillRect(0, 0, W, 420); halftone(g, 0, 0, W, 300, shade(C.violet, -0.22), { gap: 26, r: 7, yFrom: 0, depth: 300, alpha: 0.5 }); grain(g, 0.18, 0, 0, W, 420); });
    L.sunOut = paperLayer(C.mustard, tornPath(circlePts(0, 0, 175), 5, 31, 12), { halftone: { gap: 18, r: 4.5, depth: 360, color: shade(C.mustard, -0.14) } });
    L.sunIn = paperLayer('#FFF4CF', tornPath(circlePts(-14, -16, 118), 4, 32, 11), { shadow: [2, 4, 8, 0.18] });
    L.clouds = [
      paperLayer(shade(C.bubble, 0.25), tornPath([[0, 0], [520, -8], [560, 40], [-20, 46]], 9, 41, 14), {}),
      paperLayer(shade(C.bubble, 0.4), tornPath([[0, 0], [360, -6], [380, 30], [-10, 34]], 8, 42, 14), {}),
      paperLayer(shade(C.coral, 0.35), tornPath([[0, 0], [440, -4], [470, 34], [-14, 38]], 8, 43, 14), {}),
    ];
    // far islands with tiny palms, sitting on the horizon
    L.islands = [
      paperLayer(DEEP, tornPath([[0, 60], [80, 26], [200, 10], [330, 18], [460, 40], [540, 62]], 4, 51, 12), { shadow: false, rim: false }),
      paperLayer(DEEP, tornPath([[0, 50], [70, 22], [170, 16], [260, 34], [300, 52]], 4, 52, 12), { shadow: false, rim: false }),
    ];
    L.tiny = palm(110, 22, 61, DEEP, 62); L.tiny2 = palm(90, -16, 62, DEEP, 54);
    L.palmL = palm(760, 170, 71, shade(C.violet, -0.5), 260); L.palmR = palm(600, -150, 72, shade(C.violet, -0.46), 230);
    L.strips = WATER.map((col, i) => paperLayer(col, tornBand(40, 330, { seed: 100 + i, jag: 6, wave: 9, x0: -700, x1: W + 700, step: 16 }), { halftone: i % 2 ? { gap: 22, r: 5, depth: 60, color: shade(col, -0.15) } : false, shadow: [0, -3, 8, 0.22] }));
    L.glint = [paperLayer(C.mustard, tornRect(-150, -12, 300, 24, 4, 81, 9), { shadow: false }), paperLayer('#FFF4CF', tornRect(-90, -8, 180, 16, 3, 82, 9), { shadow: false })];
    L.boat = boatLayers();
    L.label = strip('SARASOTA', { size: 104 });
    return L;
  });
}

// the paper tiki boat (local coords: waterline y=0, width ~560)
function boatLayers() {
  const back = bake(640, 360, g => {                                         // posts behind the passengers
    g.translate(320, 300); g.fillStyle = '#9A6A3E';
    for (const x of [-210, -70, 70, 210]) { g.save(); g.shadowColor = 'rgba(40,20,10,0.3)'; g.shadowBlur = 6; g.shadowOffsetY = 3; g.fillRect(x - 9, -200, 18, 200); g.restore(); }
  });
  const hull = paperLayer('#FFFDF7', tornPath([[-270, -58], [270, -58], [236, 18], [-238, 18]], 4, 201, 12), { halftone: { gap: 16, r: 3.5, depth: 30, color: '#E9E0CC' } });
  const stripe = paperLayer(C.teal, tornRect(-262, -40, 524, 26, 3, 202, 10), { shadow: [0, 2, 3, 0.2] });
  const band2 = paperLayer(C.coral, tornRect(-250, -8, 494, 14, 3, 203, 10), { shadow: false });
  const roof = paperLayer(C.mustard, tornPath([[-200, -315], [200, -315], [300, -228], [-300, -228]], 5, 204, 12), { halftone: { gap: 16, r: 4, depth: 80, color: shade(C.mustard, -0.16) } });
  const fringe = bake(640, 70, g => {                                         // straw fringe hanging under the roof
    g.translate(320, 4); const r = rngf(205); g.fillStyle = shade(C.mustard, -0.2);
    g.beginPath(); g.moveTo(-302, 0); for (let x = -302; x <= 302; x += 14) { g.lineTo(x + 7, 26 + r() * 22); g.lineTo(x + 14, 0); } g.closePath(); g.fill();
    g.strokeStyle = 'rgba(120,80,20,0.35)'; g.lineWidth = 2; for (let x = -290; x <= 290; x += 9) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 6, 14 + r() * 26); g.stroke(); }
  });
  return { back, hull, stripe, band2, roof, fringe };
}
// Dec 9: a generic paper bottle (amber glass, blank cream label, lime wedge; no brand, no words) for the cue 15 cheers on the boat
function bottle() {
  return cached('s9-bottle', () => { const c = bake(70, 200, g => {
    g.translate(35, 0); g.shadowColor = 'rgba(40,20,10,0.35)'; g.shadowBlur = 6; g.shadowOffsetY = 3;
    g.fillStyle = '#FFFDF7'; g.beginPath(); g.moveTo(-11, 22); g.lineTo(-11, 70); g.quadraticCurveTo(-27, 86, -27, 112); g.lineTo(-27, 192); g.quadraticCurveTo(0, 198, 27, 192); g.lineTo(27, 112); g.quadraticCurveTo(27, 86, 11, 70); g.lineTo(11, 22); g.closePath(); g.fill();
    g.shadowColor = 'transparent';
    g.fillStyle = '#E8A33A'; g.beginPath(); g.moveTo(-7, 26); g.lineTo(-7, 72); g.quadraticCurveTo(-22, 88, -22, 112); g.lineTo(-22, 186); g.quadraticCurveTo(0, 191, 22, 186); g.lineTo(22, 112); g.quadraticCurveTo(22, 88, 7, 72); g.lineTo(7, 26); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,250,225,0.55)'; g.fillRect(-16, 96, 6, 80);
    g.fillStyle = C.cream; g.fillRect(-22, 120, 44, 40); g.fillStyle = C.coral; g.fillRect(-22, 120, 44, 7);
    g.fillStyle = C.lime; g.beginPath(); g.arc(0, 22, 15, Math.PI, 0); g.closePath(); g.fill(); g.fillStyle = '#E9F7C8'; g.beginPath(); g.arc(0, 22, 10, Math.PI, 0); g.closePath(); g.fill();
  }); return c; });
}
function bottles(g, t, tb) {        // all seven raise a bottle, then clink toward the middle
  const B = bottle(), up = (i) => E.outBack(clamp((t - 0.55 - i * 0.07) / 0.35), 2.2), clink = Math.sin(clamp((t - 1.6) / 0.5) * Math.PI);
  for (let i = 0; i < 7; i++) { const u = up(i); if (u <= 0) continue;
    const hx = -195 + i * 65, side = i < 3 ? 1 : i > 3 ? -1 : 0;
    put(g, B, hx + 28 + side * clink * 14, lerp(20, -178, u) + Math.sin(tb * 3 + i) * 3, { ax: 0.5, ay: 0.5, s: 0.62, rot: (i - 3) * -0.06 + side * clink * 0.22 + Math.sin(tb * 2 + i) * 0.04 });
  }
}
function boat(g, L, x, y, s, t, o = {}) {
  const B = L.boat, tb = onTwos(t), bob = Math.sin(tb * 2.2) * 6, roll = Math.sin(tb * 1.6) * 0.018;
  g.save(); g.translate(x, y + bob * s); g.rotate(roll); g.scale(s, s);
  // wake: white paper slivers trailing left
  const r = rngf(7);
  for (let i = 0; i < 7; i++) { const k = ((t * 0.9 + i / 7) % 1), wx = -280 - k * 520, wy = 14 + i % 2 * 10 + k * 18; g.save(); g.globalAlpha = (1 - k) * 0.85; g.translate(wx, wy); g.scale(0.6 + k * 0.9, 0.7); drawLayer(g, L.glint[1], 0, 0); g.restore(); }
  g.drawImage(B.back, -320, -300);
  // the seven, peeking over the rail (cue 15: bottles raised BEHIND the heads, necks clinking above them)
  if (o.bottles) bottles(g, o.bt ?? t, tb);
  for (let i = 0; i < 7; i++) { const im = face(CREW[i], true); if (!im) continue; const hx = -195 + i * 65, hy = -64 + Math.sin(tb * 3 + i * 1.9) * 4;
    put(g, im, hx, hy, { h: 92, ax: 0.5, ay: 0.92, rot: Math.sin(tb * 2.1 + i) * 0.06 }); }
  drawLayer(g, B.hull, 0, 0); drawLayer(g, B.stripe, 0, 0); drawLayer(g, B.band2, 0, 0);
  drawLayer(g, B.roof, 0, 0); g.drawImage(B.fringe, -320, -232);
  // string lights along the roof edge (catenary), warm glow, twinkle on twos
  g.save(); g.strokeStyle = 'rgba(60,40,30,0.6)'; g.lineWidth = 2.5; g.beginPath();
  const bulbs = []; for (let i = 0; i <= 14; i++) { const f = i / 14, bx = lerp(-282, 282, f), by = -222 + Math.sin(f * Math.PI * 3) ** 2 * 26; bulbs.push([bx, by]); i ? g.lineTo(bx, by) : g.moveTo(bx, by); } g.stroke(); g.restore();
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < bulbs.length; i++) { const [bx, by] = bulbs[i], f = 0.65 + 0.35 * Math.sin(tb * 6 + i * 2.3); const gr = g.createRadialGradient(bx, by + 8, 0, bx, by + 8, 40); gr.addColorStop(0, `rgba(255,220,130,${(0.55 * f).toFixed(3)})`); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(bx - 40, by - 32, 80, 80); }
  g.restore();
  for (let i = 0; i < bulbs.length; i++) { const [bx, by] = bulbs[i]; g.fillStyle = i % 3 === 0 ? '#FFF4CF' : i % 3 === 1 ? C.mustard : C.bubble; g.beginPath(); g.ellipse(bx, by + 9, 6.5, 8.5, 0, 0, 6.2832); g.fill(); }
  // flag pole + waving coral flag
  g.fillStyle = '#9A6A3E'; g.fillRect(-4, -400, 8, 90);
  g.fillStyle = C.coral; g.beginPath(); g.moveTo(4, -398);
  for (let i = 1; i <= 8; i++) { const f = i / 8; g.lineTo(4 + f * 92, -398 + f * 22 + Math.sin(tb * 7 - f * 4) * 7 * f); }
  for (let i = 8; i >= 0; i--) { const f = i / 8; g.lineTo(4 + f * 92, -350 - f * 22 + 22 + Math.sin(tb * 7 - f * 4) * 7 * f); }
  g.closePath(); g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,253,245,0.6)'; g.stroke();
  g.restore();
}

// ---------------------------------------------------------------- draw
function draw(g, t, ctx) {
  world(g, t);
  label(g, t);
}
// Dec 9: the whole sunset world, reusable. o.close = the cue 15 close-up (low horizon, the boat big in the middle, o.bottles = the cheers,
// o.push = extra camera zoom). Without o it is exactly the S9 shot.
export function world(g, t, o = {}) {
  const L = layers(), HY = o.close ? REF + 30 : horizon(t), sw = o.close ? 1 : sweep(t), tb = onTwos(t);
  const dy = HY - REF;
  // camera bank during the swoop
  const bank = o.close ? Math.sin(t * 0.35) * 0.012 : Math.sin(seg(t, SWOOP[0], SWOOP[1], E.lin) * Math.PI) * -0.035, zoom = (o.push || 1) * (o.close ? 1.02 : 1 + Math.sin(seg(t, SWOOP[0], SWOOP[1], E.lin) * Math.PI) * 0.05);
  g.save(); g.translate(W / 2, H / 2); g.rotate(bank); g.scale(zoom, zoom); g.translate(-W / 2, -H / 2);
  // sky
  g.fillStyle = shade(C.violet, -0.05); g.fillRect(-200, -200, W + 400, H + 400);
  g.drawImage(L.top, 0, Math.min(0, dy * 0.5) - 60, W, 420 + 60);
  for (let i = 0; i < L.sky.length; i++) drawLayer(g, L.sky[i], Math.sin(t * 0.08 + i) * (6 + i * 3), dy);
  // clouds drift
  const cl = [[240, -380, 0], [980, -300, 1], [1460, -410, 2], [620, -250, 1]];
  for (let i = 0; i < cl.length; i++) { const [cx, cy, k] = cl[i]; drawLayer(g, L.clouds[k], ((cx + t * (14 + i * 6)) % (W + 700)) - 350, REF + cy + dy + Math.sin(t * 0.4 + i) * 4); }
  // the torn paper sun sinking toward the horizon
  const sunY = HY - lerp(120, 70, seg(t, 0, 10, E.lin));
  g.save(); g.globalCompositeOperation = 'lighter';
  const gl = g.createRadialGradient(SUN_X, sunY, 60, SUN_X, sunY, 620); gl.addColorStop(0, 'rgba(255,214,140,0.42)'); gl.addColorStop(1, 'rgba(255,170,110,0)'); g.fillStyle = gl; g.fillRect(SUN_X - 620, sunY - 620, 1240, 1240); g.restore();
  drawLayerT(g, L.sunOut, SUN_X, sunY, t * 0.03); drawLayerT(g, L.sunIn, SUN_X, sunY, -t * 0.02);
  // far islands + tiny palms on the horizon
  drawLayer(g, L.islands[0], 120 + Math.sin(t * 0.1) * 6, HY - 70); put(g, L.tiny, 300, HY - 58, { ay: 1, s: 0.55 }); put(g, L.tiny2, 380, HY - 54, { ay: 1, s: 0.5 }); put(g, L.tiny, 470, HY - 40, { ay: 1, s: 0.42 });
  drawLayer(g, L.islands[1], 1560 + Math.sin(t * 0.1) * 4, HY - 58); put(g, L.tiny2, 1690, HY - 46, { ay: 1, s: 0.45 });

  // water: strips rushing toward the camera (back to front), the boat slotted in at its depth
  const zB = o.close ? 1.9 : lerp(6.2, 3.1, sw), boatX = o.close ? 900 + Math.sin(t * 0.4) * 24 : lerp(330, 960, seg(t, 0.0, 9.6, E.inOut)) + Math.max(0, t - 9.6) * 4, boatY = yOf(zB, HY), boatS = 3.0 / zB;
  const v = 0.055, items = [];
  for (let i = 0; i < NS; i++) { const f = (((i / NS) - t * v) % 1 + 1) % 1; items.push({ i, z: ZN + (ZF - ZN) * f }); }
  items.sort((a, b) => b.z - a.z);
  let boatDone = false;
  g.fillStyle = WATER[0]; g.fillRect(-200, HY + 20, W + 400, H);
  for (const it of items) {
    if (!boatDone && it.z < zB) { boat(g, L, boatX, boatY, boatS, t, o); boatDone = true; }
    const z = it.z, y = yOf(z, HY), sx = 0.55 + 1.4 / z, sy = 0.18 + 1.0 / z, fadeIn = clamp((ZF - z) / 1.6);
    const S = L.strips[it.i % L.strips.length], sway = Math.sin(t * 0.7 + it.i * 1.3) * 40 / z;
    g.save(); g.globalAlpha = fadeIn; g.translate(W / 2 + sway, y); g.scale(sx, sy);
    g.drawImage(S.c, S.x - W / 2, S.y - 40);
    g.fillStyle = WATER[it.i % WATER.length]; g.fillRect(-W * 2, S.y + S.h - 40 - 50, W * 4, 3000);
    g.restore();
    // the glitter path: mustard + cream slivers under the sun
    const gw = (0.25 + 2.4 / z) * (0.7 + 0.3 * Math.sin(tb * 3 + it.i * 2.1)), gx = SUN_X + Math.sin(tb * 1.7 + it.i * 0.8) * (8 + 60 / z);
    g.save(); g.globalAlpha = fadeIn * 0.95; g.translate(gx, y + 6 / z + 2); g.scale(gw, 0.35 + 1.1 / z); drawLayer(g, L.glint[0], 0, 0); g.restore();
    if (it.i % 2) { g.save(); g.globalAlpha = fadeIn; g.translate(gx + Math.sin(it.i * 3.1) * 70 / z, y + 4); g.scale(gw * 0.7, 0.3 + 0.9 / z); drawLayer(g, L.glint[1], 0, 0); g.restore(); }
  }
  if (!boatDone) boat(g, L, boatX, boatY, boatS, t, o);
  // warm haze on the far water
  const hz = g.createLinearGradient(0, HY, 0, HY + 170); hz.addColorStop(0, 'rgba(255,170,150,0.55)'); hz.addColorStop(1, 'rgba(255,143,177,0)'); g.fillStyle = hz; g.fillRect(-200, HY, W + 400, 170);
  // sparkles on the glitter path
  const r = rngf(9);
  for (let i = 0; i < 10; i++) { const u = r(), z = lerp(2, 12, u), y = yOf(z, HY) + 6, x = SUN_X + (r() - 0.5) * 300 / z, tw = Math.max(0, Math.sin(tb * 5 + i * 2.7)); if (tw > 0.2) sparkle(g, x, y, (6 + 26 / z) * tw); }
  // gulls
  for (let i = 0; i < 3; i++) { const gx = ((420 + i * 260 + t * (40 + i * 12)) % (W + 300)) - 150, gy = HY - 300 - i * 46 + Math.sin(t + i) * 10; gull(g, gx, gy, 1.0 - i * 0.2, tb + i); }
  // foreground palms rise as the camera drops (backlit silhouettes, deep violet)
  put(g, L.palmL, -30, H + lerp(620, 90, sw) + Math.sin(t * 0.6) * 6, { ax: 0.28, ay: 1, rot: Math.sin(tb * 0.9) * 0.012 });
  put(g, L.palmR, 1880, H + lerp(560, 130, sw) + Math.sin(t * 0.5 + 1) * 6, { ax: 0.72, ay: 1, s: 0.9, rot: Math.sin(tb * 0.8 + 1) * 0.012 });
  g.restore();
}
export const preloadWorld = () => { layers(); bottle(); };
function label(g, t) {
  const L = layers();
  // SARASOTA on a taped strip (the one marker text), slapped on at 1.0 s
  const lk = seg(t, 1.0, 1.45, E.lin);
  if (lk > 0) { const s = E.outBack(lk, 2); put(g, L.label, 330, 150, { s: lerp(1.5, 1, s), rot: -0.05, alpha: clamp(lk * 3) }); if (lk >= 1) tape(g, 330 - 220, 118, -0.5, 120, 38, { seed: 9 }); }
  // the golden wash at the end of the swoop
  g.fillStyle = `rgba(255,190,110,${(0.08 * seg(t, 3, 8)).toFixed(3)})`; g.fillRect(0, 0, W, H);
}
function drawLayerT(g, L, x, y, rot) { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(L.c, L.x, L.y); g.restore(); }
function sparkle(g, x, y, s) {
  g.save(); g.translate(x, y); g.fillStyle = '#FFFDF7'; g.beginPath();
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, rr = i % 2 ? s * 0.22 : s; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); g.restore();
}
function gull(g, x, y, s, tb) {
  const f = Math.sin(tb * 5) * 10; g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = DEEP; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-26, -4 - f); g.quadraticCurveTo(-12, -14 - f * 0.5, 0, 0); g.quadraticCurveTo(12, -14 - f * 0.5, 26, -4 - f); g.stroke(); g.restore();
}

// fallback: flat paper sunset, no water strips, no boat stickers
function fallbackDraw(g, t) {
  const HY = 520;
  g.fillStyle = shade(C.violet, -0.05); g.fillRect(0, 0, W, H);
  const bands = [[C.bubble, 120], [C.coral, 260], [C.mustard, 380], ['#FFE7A8', 470]];
  for (const [c, y] of bands) { g.fillStyle = c; g.fillRect(0, y, W, HY - y + 4); }
  g.fillStyle = C.mustard; g.beginPath(); g.arc(SUN_X, HY - 70, 170, 0, 6.2832); g.fill(); g.fillStyle = '#FFF4CF'; g.beginPath(); g.arc(SUN_X - 14, HY - 86, 118, 0, 6.2832); g.fill();
  const wb = [C.sky, shade(C.violet, 0.12), C.teal, shade(C.sky, -0.14), C.violet];
  for (let i = 0; i < wb.length; i++) { g.fillStyle = wb[i]; g.fillRect(0, HY + i * i * 26, W, H); }
  for (let i = 0; i < 8; i++) { g.fillStyle = C.mustard; const y = HY + 10 + i * i * 9, w = 40 + i * 40; g.fillRect(SUN_X - w / 2, y, w, 6 + i * 2); }
  g.fillStyle = '#FFFDF7'; g.fillRect(700, 760, 440, 60); g.fillStyle = C.mustard; g.beginPath(); g.moveTo(690, 640); g.lineTo(1150, 640); g.lineTo(1080, 580); g.lineTo(760, 580); g.closePath(); g.fill();
  g.fillStyle = '#9A6A3E'; for (const x of [740, 880, 1000, 1100]) g.fillRect(x, 640, 12, 120);
}

// autoSfx must sit on the default export (the engine reads settings from it): manifest steel drum loop
export default paperScene({
  id: 'S9', title: 'Sarasota Sunset', cue: 14, memoryStart: 0.84, memoryEnd: 0.88, duration: 10, autoSfx: true,
  draw, fallbackDraw,
});
