// s11_brain.js: S11 "Into the Brain" (cue 16, ~10 s, M 94 -> 100) = hero moment #6. v3 paper collage.
// On the sniff: the screen jolts, the camera dives into Ryan's EYE (his real shocked face sticker, then a paper-cut iris), the pupil opens
// and we fly into a violet vault: a tunnel of hundreds of blank Polaroids on spiralling rings rushing past. A wave of flashbulbs travels
// front to back and every frame pops and develops into a real team photo (fish, survey, Taste of Asia, the ceiling, the jet, the boat...).
// The engine fills the corner wall 12/12 at 6 s (cue 16 rule) and ramps memory to 100. The ONE text: 100% slams in on a paper burst.
// Sound = manifest sfx (whoosh, riser, flash machine-gun, impact, heroic bed) via autoSfx.
import { paperScene, C, W, H, E, seg, lerp, clamp, rngf, paperLayer, tornPath, cached, bake, put, marker, face, polaroidCard, img, loadImg,
  jitter, path, halftone, grain, shade } from './_local/paper.js';
import { useBeats, beatK } from './_local/beats.js';
// Team feedback Dec 9: (1) the vault is mostly FLORIDA trip photos (not headshots); (2) the swirl of blank Polaroids keeps going while Jilles
// pulls out the sandal, and only the EXTRA CLICK on the sniff fires the flash wave, fills the wall 12/12, ramps the meter and slams 100%.
// (The engine's own cue-16 develop/fill/meter ramp is pushed out of reach below and done here on the click instead.)
const DIVE = [0.25, 2.6], WAVE_V = 2600, PCT_D = 0.75, FILL_D = 0.5, CLICK_QA = 5.5;
const EYE = [0.415, 0.345];                // left eye in assets/avatars/ryan_funny_sticker.png (fraction of the image)
const PHOTOS = ['P10_tiki/tiki-bar-all-seven-hero.jpg', 'P11_florida_jet/plane-cabin-all-seven.jpg', 'CANDID/c03-titanic-bow.jpg', 'P01_fish/the-fish-case-scan.jpg',
  'P11_florida_jet/sunset-silhouette-seven.jpg', 'P10_tiki/tiki-rail-closeup.jpg', 'P04_asia/costume-boat-all-seven.jpg', 'P11_florida_jet/car-selfie-all-seven.jpg',
  'P10_tiki/tiki-foam-finger-dock.jpg', 'P11_florida_jet/airport-gate-wa.jpg', 'P06_ceiling/ceiling-stunt-photo.jpg', 'P11_florida_jet/surf-sunset-all-seven.jpg',
  'CANDID/c04-arm-arch-host.jpg', 'P11_florida_jet/ihop-late-night.jpg', 'P10_tiki/tiki-dock-lineup-wide.jpg', 'P04_asia/costumes-behind-food.jpg',
  'P11_florida_jet/plane-wing-night.jpg', 'P11_florida_jet/sarasota-airport-sign-all-seven.jpg', 'P10_tiki/tiki-bar-all-seven-b.jpg', 'P11_florida_jet/surf-arms-up-silhouette.jpg',
  'P05_gonzmart/columbia-sign-night.jpg', 'P11_florida_jet/airport-gate-all-seven.jpg', 'P10_tiki/tiki-string-lights.jpg', 'TEAM7_group/study-session-nov25-HIRES.jpg'];
const HERO = 'P10_tiki/tiki-bar-all-seven-hero.jpg';
const RINGS = 16, PER = 12, SPACING = 420, FOCAL = 900, RADIUS = 560;

function cards() { return cached('s11-cards2', () => PHOTOS.map((p, i) => polaroidCard(img(p), 190, { key: 's11f-' + i, fy: 0.42 }))); }function blankCard() { return cached('s11-blank', () => polaroidCard(null, 190, { key: 's11-blank' })); }
function vaultBG() {
  return cached('s11-vault', () => bake(W, H, g => {
    g.fillStyle = '#4B3DC4'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 7; i++) { const r = 1250 - i * 165, col = shade(C.violet, -0.12 - i * 0.07), pts = []; for (let a = 0; a < 48; a++) { const an = a / 48 * 6.2832; pts.push([W / 2 + Math.cos(an) * r * 1.15, H / 2 + Math.sin(an) * r * 0.82]); }
      const L = paperLayer(col, tornPath(pts, 9, 200 + i, 30), { shadow: [0, 0, 30, 0.5], margin: 40, grain: 0.12 }); g.drawImage(L.c, L.x, L.y); }
    g.save(); g.globalCompositeOperation = 'source-atop'; halftone(g, 0, 0, W, H, 'rgba(255,255,255,0.10)', { gap: 26, r: 6, yFrom: 0, depth: H * 2, alpha: 1 }); g.restore();
  }));
}
function iris() {
  return cached('s11-iris', () => bake(1000, 1000, g => {
    const c = 500, sc = paperLayer(C.white, tornPath(circ(c, c, 480), 4, 301, 14), { margin: 0, shadow: false });
    g.drawImage(sc.c, sc.x, sc.y);
    const ir = paperLayer(C.sky, tornPath(circ(c, c, 300), 5, 302, 12), { margin: 0, shadow: [0, 0, 20, 0.4], halftone: { gap: 18, r: 5, depth: 600, color: '#2E8BD8' } });
    g.drawImage(ir.c, ir.x, ir.y);
    g.strokeStyle = 'rgba(20,20,26,0.35)'; g.lineWidth = 5; g.lineCap = 'round'; const r = rngf(9);
    for (let i = 0; i < 60; i++) { const a = i / 60 * 6.2832 + r() * 0.05; g.beginPath(); g.moveTo(c + Math.cos(a) * 150, c + Math.sin(a) * 150); g.lineTo(c + Math.cos(a) * (240 + r() * 50), c + Math.sin(a) * (240 + r() * 50)); g.stroke(); }
    g.strokeStyle = C.ink; g.lineWidth = 12; g.beginPath(); g.arc(c, c, 300, 0, 6.2832); g.stroke();
  }));
}
function circ(cx, cy, r, n = 64) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; }
function burst() { return cached('s11-burst', () => paperLayer(C.mustard, tornPath((() => { const p = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832, r = i % 2 ? 260 : 420; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; })(), 5, 401, 16), { halftone: { gap: 20, r: 6, depth: 700, color: '#F0B21F' } })); }

// camera travel through the tunnel (world units): slow start, rush, then a calm forward drift in the hold
const camZ = t => 2600 * Math.max(0, t - 2.2) + 1400 * Math.max(0, t - 4.0) - 2400 * Math.max(0, t - 7.0) * 0.8;
function tunnel(g, t, kc) {
  g.drawImage(vaultBG(), 0, 0);
  const z = camZ(t), cs = cards(), blank = blankCard(), total = RINGS * SPACING, rot = t * 0.25, waveD = kc * WAVE_V;
  const items = [];
  for (let k = 0; k < RINGS; k++) {
    // ring index unwrapped so each ring keeps its identity while it travels
    const base = k * SPACING - z, idx = Math.floor(-base / total), d = base + (idx + 1) * total;     // d in (0, total]
    const ringId = k + (idx + 1) * RINGS;
    for (let j = 0; j < PER; j++) items.push({ d, ringId, j });
  }
  items.sort((a, b) => b.d - a.d);
  for (const it of items) {
    if (it.d < 60) continue;
    const s = FOCAL / it.d, a = it.j / PER * 6.2832 + it.ringId * 0.37 + rot + it.d * 0.0004;
    const x = W / 2 + Math.cos(a) * RADIUS * 1.35 * s, y = H / 2 + Math.sin(a) * RADIUS * s;
    if (x < -300 || x > W + 300 || y < -300 || y > H + 300) continue;
    const dev = kc >= 0 && it.d < waveD, since = dev ? (waveD - it.d) / (WAVE_V + 2600) : -1;
    const r = rngf(it.ringId * 31 + it.j * 7 + 1)(), card = dev ? cs[(it.ringId * 5 + it.j * 3) % cs.length] : blank;
    const fade = clamp((total - it.d) / 1500) * clamp(it.d / 200);
    put(g, card, x, y, { s: s * 0.95, rot: a + Math.PI / 2 + (r - 0.5) * 0.5, alpha: fade });
    if (dev && since < 0.18) { g.save(); g.globalAlpha = (1 - since / 0.18) * fade; g.fillStyle = '#FFFFFF'; g.translate(x, y); g.rotate(a + Math.PI / 2); g.beginPath(); g.ellipse(0, 0, 150 * s, 170 * s, 0, 0, 6.2832); g.fill(); g.restore(); }
  }
}
function eye(g, t) {
  const im = face('ryan', true); if (!im) return 0;
  const u = seg(t, DIVE[0], DIVE[1], E.in), Z = Math.exp(u * Math.log(70));           // zoom factor 1 -> 70
  const hs = 980, hw = hs * im.width / im.height, ex = EYE[0] * hw, ey = EYE[1] * hs;
  const [jx, jy] = t < 0.4 ? jitter(t, 40 * (1 - t / 0.4), 3, 30) : [0, 0];
  const cx = lerp(W / 2, W / 2, u) + jx, cy = H / 2 + jy;
  // the point under the eye moves to the screen centre as we zoom in
  const ox = lerp(W / 2 - hw / 2, cx - ex, seg(t, 0.1, DIVE[0] + 0.9, E.inOut)), oy = lerp(H / 2 - hs * 0.52, cy - ey, seg(t, 0.1, DIVE[0] + 0.9, E.inOut));
  const irisR = hs * 0.026 * Z, pupilR = irisR * 0.48 * (1 + 2.2 * seg(t, 1.6, DIVE[1], E.in));
  const ia = seg(Z, 3, 6, E.inOut), hole = ia > 0.6;                                    // paper iris takes over from the photo pixels, then the pupil opens
  g.save();
  if (hole) { g.beginPath(); g.rect(0, 0, W, H); g.arc(cx, cy, pupilR, 0, 6.2832, true); g.clip('evenodd'); }
  g.fillStyle = C.violet; g.fillRect(0, 0, W, H);
  g.save(); g.translate(cx, cy); g.scale(Z, Z); g.translate(-cx, -cy); g.drawImage(im, ox, oy, hw, hs); g.restore();
  if (ia > 0) { g.globalAlpha = ia; const I = iris(), d = irisR * 3.33; g.drawImage(I, cx - d / 2, cy - d / 2, d, d); g.globalAlpha = 1; }
  if (ia > 0 && !hole) { g.globalAlpha = ia; g.fillStyle = C.ink; g.beginPath(); g.arc(cx, cy, pupilR, 0, 6.2832); g.fill(); g.globalAlpha = 1; }
  g.restore();
  if (hole) { g.save(); g.strokeStyle = C.ink; g.lineWidth = Math.max(6, irisR * 0.05); g.beginPath(); g.arc(cx, cy, pupilR, 0, 6.2832); g.stroke(); g.restore(); }
  return pupilR;
}

const BEAT_SFX = [[0, 'flash'], [0.2, 'flash'], [0.4, 'flash'], [0.5, 'impact'], [0.6, 'flash'], [0.7, 'hero', { loop: true, vol: 0.7 }]];
function onClick(ctx, kc) {
  const st = ctx.state; if (kc < 0) return;
  st._bs = st._bs || 0;
  while (st._bs < BEAT_SFX.length && kc >= BEAT_SFX[st._bs][0]) { const [at, nm, o] = BEAT_SFX[st._bs++]; if (kc - at < 0.4) { try { ctx.audio.play(nm, o || {}); } catch (e) {} } }
  if (!st.filled && kc >= FILL_D) { st.filled = 1; try { ctx.hud.fillAll({ at: kc - FILL_D, silent: kc - FILL_D > 0.2 }); } catch (e) {} }
  const m = Math.round(lerp(94, 100, E.inOut(clamp((kc - FILL_D) / 2))));
  if (m !== st.m) { st.m = m; try { ctx.hud.setMemory(m); } catch (e) {} }
}
function draw(g, t, ctx) {
  const kc = beatK(ctx.state.beats, 0, t);
  onClick(ctx, kc);
  tunnel(g, t, kc);
  if (t < DIVE[1] + 0.05) eye(g, t);
  // flashbulb climax + white flash
  const fk = kc - FILL_D; if (kc >= 0 && fk >= 0 && fk < 0.45) { g.fillStyle = `rgba(255,255,255,${(0.85 * (1 - fk / 0.45)).toFixed(3)})`; g.fillRect(0, 0, W, H); }
  // 100%
  const k = kc < 0 ? -1 : kc - PCT_D;
  if (k >= 0) {
    const B = burst(), s = clamp(E.pop(k, 2.0, 5), 0, 1.3);
    g.save(); g.translate(730, 545); g.rotate(t * 0.3); g.scale(s, s); g.drawImage(B.c, B.x, B.y); g.restore();
    // Dec 9 (Jeda): no 100% (there is no memory bar any more): the real Florida team photo slams onto the burst instead
    const hp = img(HERO); if (hp) put(g, polaroidCard(hp, 560, { key: 's11-hero' }), 730, 560, { s: lerp(2.0, 1, E.out(clamp(k / 0.22))), rot: -0.06 + Math.sin(t * 2) * 0.012, alpha: clamp(k / 0.06) });
  }
}
function fallbackDraw(g, t) { g.drawImage(vaultBG(), 0, 0); const cs = cards(); cs.slice(0, 10).forEach((c, i) => put(g, c, 160 + (i % 5) * 270, 300 + Math.floor(i / 5) * 400, { rot: (i % 3 - 1) * 0.1 })); marker(g, '100%', 730, 640, { size: 300, rot: -0.05, outline: C.white, outlineW: 34 }); }

export default paperScene({
  id: 'S11', title: 'Into the Brain', cue: 16, memoryStart: 0.94, memoryEnd: 1.0, duration: 10,
  autoSfx: false, developAt: 99999, memAt: [99999, 100000],      // the click does the develop / fill / meter instead (see onClick)
  sfx: [[0, 'whoosh'], [2.5, 'riser']],
  async load(ctx) { await loadImg(HERO, 1200); await Promise.all(PHOTOS.map(p => loadImg(p, 480))); cards(); blankCard(); vaultBG(); iris(); burst(); },
  setup(ctx) { ctx.state.beats = useBeats(ctx, 1, [CLICK_QA]); },
  dispose(ctx) { ctx.state.beats && ctx.state.beats.off(); },
  draw, fallbackDraw,
});
