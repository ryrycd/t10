// s13a_yes.js: S13A "Every Yes" (cue 19, ~8 s, M 100). v3 paper collage around the engine's Polaroid wall (expanded to the centre by the engine).
// The 12 wall slots go blank, then a REAL photo / document of each "yes" develops onto the wall, one per beat, and a green marker YES stamp slaps on it:
// the restaurants (the real thank-you flyers + real Taste of Asia photos), Robert Reiss (the BROKEN -> LOVED IT card, no likeness), Steve (the real tiki boat),
// alumni (a Babson B card), Len (his official portrait, cropped), President Spinelli (ONLY the real email's subject line, cropped: no addresses, no body).
// The YES stamp is the one word on screen. Around the wall: cream table, torn coral / mustard / teal paper rising (it hands over to S13B), and a paper
// star/heart burst on alternating sides for every yes. The wall's develop animation + chime come from the engine HUD. Piano bed = manifest sfx.
import { paperScene, C, W, H, E, seg, lerp, clamp, rngf, paperBG, paperLayer, drawLayer, tornBand, halftone, cached, bake, put, star, heart,
  img, loadImg, onTwos, MARKER, shade, tape, jitter, polaroidCard } from './_local/paper.js';
import { JOY, personCard, preloadPeople } from './_local/people.js';
import { SLOT_IDS, WALL, releaseWall, squareURL, cropCanvas } from '../engine/quick.js';
import { retroOn, retroUpdate, retroOff, startMemories } from './_local/retro.js';
// Team feedback Dec 9: this is the sentimental part -> the whole picture (canvas AND the Polaroid wall) goes grayish / black-and-white with
// film grain, a vignette and a handheld drift (Ditto-style looking back), and the soft memories piano replaces the bright piano bed.

const GREEN = shade(C.lime, -0.42);
const PH = {
  dahmee: 'P04_asia/thankyou-flyer-dahmee.jpg', pho: 'P04_asia/thankyou-flyer-phostation.jpg', charm: 'P04_asia/charm-owner-and-team.jpg',
  formosa: 'P03_survey/formosa-bun-visit.jpg', thai: 'P04_asia/thai-owners.jpg', food: 'P04_asia/costumes-behind-food.jpg', table: 'P03_survey/restaurant-status-table.jpg',
  tiki: 'P10_tiki/tiki-dock-lineup-wide.jpg', len: 'CLASS_LEN/len-catalyst-poster-official-portrait.jpg', spinelli: 'P08_florida_pitch/spinelli-offered-to-cover.jpg',
};
const sq = (k, o) => () => squareURL(img(PH[k]), o);
const ITEMS = [   // [caption, build(ctx) -> data URL, develops at (s)]
  ['DAH-MEE', sq('dahmee', { fy: 0.25 }), 0.5], ['PHO STATION', sq('pho', { fy: 0.25 }), 0.9], ['CHARM', sq('charm', { fy: 0.35 }), 1.3],
  ['FORMOSA', sq('formosa', { fy: 0.3 }), 1.7], ['THAI', sq('thai', { fy: 0.5 }), 2.1], ['TASTE OF ASIA', sq('food', { fx: 0.7 }), 2.5],
  ['THE LIST', sq('table', { fy: 0.1 }), 2.9],
  ['REISS', ctx => (ctx.assets && ctx.assets.cards && ctx.assets.cards.reiss ? ctx.assets.cards.reiss.toDataURL('image/jpeg', 0.9) : null), 3.8],
  ['STEVE', sq('tiki', { fx: 0.5 }), 4.4],
  ['ALUMNI', () => squareURL(null, { bg: [shade(C.lime, -0.38), shade(C.lime, -0.55)], draw: g => {
    g.fillStyle = '#FFFDF7'; g.strokeStyle = '#FFFDF7'; g.lineWidth = 22; g.lineJoin = 'round'; g.font = `700 400px ${MARKER}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText('B', 256, 270); g.fillText('B', 256, 270); } }), 4.9],
  ['LEN', () => { const s = img(PH.len); if (!s) return null; const k = s.width / 1282; return squareURL(cropCanvas(s, 225 * k, 70 * k, 260 * k, 260 * k, 600), { fy: 0.1 }); }, 5.2],
  // the real email: ONLY its subject line ("President Spinelli offered to cov..."), cropped; no names, addresses or body text
  ['SPINELLI', () => { const s = img(PH.spinelli); if (!s) return null; const k = s.width / 945; const sub = cropCanvas(s, 195 * k, 165 * k, 715 * k, 66 * k, 900);
    return squareURL(sub, { bg: ['#1b1b1f', '#101012'], contain: true, scale: 0.94 }); }, 5.5],
];
let URLS = null;
// Ryan's face library: the team's real joy faces slap onto the table either side of the wall, one per beat, alternating sides (no text)
// Dec 9: AJ's sunglasses photo replaced by the alligator (photo Jeda sent), in the same last spot
const GATOR = 'CANDID/alligator.jpg';
const FANS = [...JOY, ['gator', 0]], FAN_W = 200, FAN_AT = [0.9, 1.5, 2.1, 2.7, 3.4, 4.1, 4.8, 5.5];
const FAN_POS = [[170, 175, -0.10], [1750, 185, 0.08], [455, 820, 0.07], [1470, 835, -0.07], [150, 850, -0.05], [1775, 860, 0.06], [470, 165, 0.06], [1455, 170, -0.06]];

function layers() {
  return cached('s13a-layers', () => ({
    dots: bake(W, 150, g => halftone(g, -10, 10, W + 10, 140, C.teal, { gap: 22, r: 7, yFrom: 140, depth: 130, dir: -1, alpha: 0.45 })),
    coral: paperLayer(C.coral, tornBand(800, H + 80, { seed: 131, jag: 8, wave: 12, tilt: 30 }), { halftone: { gap: 22, r: 6, depth: 110, color: '#E2452A' } }),
    mustard: paperLayer(C.mustard, tornBand(900, H + 80, { seed: 132, jag: 7, wave: 12, tilt: -20 }), { halftone: { gap: 22, r: 5, depth: 70, color: '#EDB12E' } }),
    teal: paperLayer(C.teal, tornBand(1000, H + 80, { seed: 133, jag: 7, wave: 8 }), {}),
    check: paperLayer(C.lime, checkPts(), { halftone: { gap: 18, r: 4.5, depth: 300, color: shade(C.lime, -0.18) } }),
  }));
}
function checkPts() { return [[-150, 10], [-95, -45], [-35, 25], [120, -150], [175, -95], [-35, 135]]; }

function draw(g, t, ctx) {
  let h = { x: 0, y: 0, r: 0 }; try { h = retroUpdate(ctx, t, 1, ctx.state.rfx); } catch (e) {}
  g.save(); g.translate(W / 2 + h.x, H / 2 + h.y); g.rotate(h.r); g.scale(1.025, 1.025); g.translate(-W / 2, -H / 2);
  try { drawScene(g, t, ctx); } finally { g.restore(); }
}
function drawScene(g, t, ctx) {
  const L = layers(), tb = onTwos(t);
  paperBG(g);
  const rise = (d) => lerp(420, 0, E.outBack(seg(t, d, d + 0.7, E.lin), 1.2));
  const drift = Math.sin(t * 0.35) * 14;
  g.drawImage(L.dots, drift * 0.3, -10);
  drawLayer(g, L.coral, drift * 0.5, rise(0.05));
  drawLayer(g, L.mustard, drift * 0.8, rise(0.15));
  drawLayer(g, L.teal, drift, rise(0.25));
  // the joy Polaroids (under the check marks and bursts)
  FANS.forEach(([n, k], i) => {
    const kk = t - FAN_AT[i]; if (kk < 0) return;
    const [x, y, r] = FAN_POS[i], [jx, jy] = jitter(tb, 1.4, i + 51, 10), s = lerp(1.7, 1, E.out(clamp(kk / 0.18)));
    const card = n === 'gator' ? polaroidCard(img(GATOR), FAN_W, { key: 's13a-gator', fx: 0.28, fy: 0.5 }) : personCard(n, k, FAN_W);
    put(g, card, x + jx + drift * 0.6, y + jy, { s, rot: r + (1 - clamp(kk / 0.18)) * (i % 2 ? 0.2 : -0.2), alpha: clamp(kk / 0.06) });
    if (kk > 0.22) tape(g, x + jx + drift * 0.6, y + jy - FAN_W * 0.64, r + (i % 2 ? 0.1 : -0.1), 104, 32, { seed: 61 + i });
  });
  // a big lime paper check mark either side of the wall, thumping on every yes
  const beat = ITEMS.reduce((a, it) => { const k = t - it[2] - 0.55; return k >= 0 && k < 0.25 ? Math.max(a, 1 - k / 0.25) : a; }, 0);
  const ck = E.outBack(seg(t, 0.2, 0.6, E.lin), 1.8);
  if (ck > 0) {
    g.save(); g.translate(325, 470); g.rotate(-0.12 + Math.sin(tb * 2) * 0.02); g.scale(ck * (1.25 + beat * 0.12), ck * (1.25 + beat * 0.12)); g.drawImage(L.check.c, L.check.x, L.check.y); g.restore();
    g.save(); g.translate(1600, 470); g.rotate(0.1 + Math.sin(tb * 2 + 1) * 0.02); g.scale(ck * (1.25 + beat * 0.12), ck * (1.25 + beat * 0.12)); g.drawImage(L.check.c, L.check.x, L.check.y); g.restore();
  }
  // a paper burst on alternating sides for every yes (stop-motion)
  ITEMS.forEach((it, i) => {
    const k = t - it[2] - 0.55; if (k < 0 || k > 0.7) return;
    const side = i % 2 ? 1600 : 325, r = rngf(40 + i), q = Math.floor(k * 12) / 12;
    for (let j = 0; j < 7; j++) { const a = r() * 6.283, d = 120 + q * (260 + r() * 140), x = side + Math.cos(a) * d, y = 470 + Math.sin(a) * d * 0.8, s = (1 - q / 0.7);
      if (j % 3 === 0) heart(g, x, y, 30 * s, [C.coral, C.bubble][j % 2], a); else star(g, x, y, 26 * s, [C.mustard, C.sky, C.white, C.violet][j % 4], a + q * 3); }
  });
  // drive the wall + the DOM stamps (the wall itself is the engine HUD, expanded to the centre)
  const hud = ctx.hud, st = ctx.state;
  if (!hud || !st.fired) return;
  ITEMS.forEach(([cap, b, ta], i) => {
    const k = t - ta;
    if (k >= 0 && !st.fired[i]) { st.fired[i] = true; try { hud.develop(SLOT_IDS[i], { at: k, silent: ctx.isShot || k > 0.2 }); } catch (e) {} }
    const el = st.stamps[i]; if (!el) return; const sk = k - 0.55;
    if (sk < 0) { el.style.opacity = 0; el.style.transform = 'translate(-50%,-50%) scale(0)'; return; }
    const sc = sk < 0.16 ? lerp(2.6, 1, E.out(sk / 0.16)) : 1;
    el.style.opacity = Math.min(1, sk / 0.05).toFixed(2); el.style.transform = `translate(-50%,-50%) rotate(${(-12 + (i % 3) * 7)}deg) scale(${sc.toFixed(3)})`;
  });
}

function setup(ctx) {
  try { ctx.state.rfx = retroOn(ctx, { where: 'stage' }); } catch (e) {}
  if ((ctx.t || 0) < 1) startMemories(ctx);          // already playing from cue 18 -> no-op; jumping straight here -> starts it
  const st = ctx.state; st.fired = ITEMS.map(() => false); st.stamps = [];
  const hud = ctx.hud; if (!hud) return;
  WALL.owner = 'S13A';
  try { hud.blankAll({ instant: true }); } catch (e) {}
  // Team feedback Dec 9: the wall shows the SAME 12 memory Polaroids as the corner wall (manifest photos + captions), not new photos,
  // so no hud.setPhoto here any more: they just re-develop one per beat and get their YES stamp.
  ITEMS.forEach(([cap, build], i) => {
    const f = hud.frames && hud.frames[i] && hud.frames[i].el; if (!f) return;
    const el = document.createElement('div'); el.textContent = 'YES';
    el.style.cssText = `position:absolute;left:70%;top:66%;transform:translate(-50%,-50%) scale(0);opacity:0;pointer-events:none;z-index:6;font:700 38px/1 ${MARKER};letter-spacing:.04em;color:${GREEN};` +
      `border:4px solid ${GREEN};border-radius:10px 7px 12px 6px;padding:0 8px 1px;background:rgba(255,253,247,.82);-webkit-text-stroke:1.5px ${GREEN};box-shadow:2px 4px 6px rgba(50,30,10,.25)`;
    f.appendChild(el); st.stamps.push(el);
  });
}
// fallback: the paper table + bands, and the wall simply shown full (no stamps, no bursts)
function fallbackDraw(g, t, ctx) {
  const L = layers(); paperBG(g); g.drawImage(L.dots, 0, -10); drawLayer(g, L.coral); drawLayer(g, L.mustard); drawLayer(g, L.teal);
  if (ctx && ctx.hud && ctx.state && !ctx.state.fbFilled) { ctx.state.fbFilled = true; try { ctx.hud.fillAll({ all: true, at: 9, silent: true }); } catch (e) { try { SLOT_IDS.forEach(id => ctx.hud.develop(id, { at: 9, silent: true })); } catch (e2) {} } }
}
function dispose(ctx) { try { (ctx.state.stamps || []).forEach(s => s.remove()); } catch (e) {} try { releaseWall(ctx); } catch (e) {} try { retroOff(); } catch (e) {} }

export default paperScene({
  id: 'S13A', title: 'Every Yes', cue: 19, memoryStart: 1, memoryEnd: 1, duration: 8,
  autoSfx: false, keepLoops: ['memories'],      // no bright manifest piano bed; the memories loop from cue 18 carries on
  async load(ctx) { const PEOPLE = FANS.filter(([n]) => n !== 'gator');
    await Promise.all([...Object.values(PH).map(u => loadImg(u, 1400)), loadImg(GATOR, 800), preloadPeople(PEOPLE, 420)]); PEOPLE.forEach(([n, k]) => personCard(n, k, FAN_W));
    polaroidCard(img(GATOR), FAN_W, { key: 's13a-gator', fx: 0.28, fy: 0.5 }); URLS = ITEMS.map(([cap, build]) => { try { return build(ctx); } catch (e) { return null; } }); },
  setup, draw, dispose, fallbackDraw,
});
