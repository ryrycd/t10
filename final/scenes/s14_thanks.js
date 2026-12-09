// s14_thanks.js: S14 "Thank You, Len" (cue 21, ~10 s, then holds until B). v3 paper-cut collage.
// On "TO LEN!": music slam (engine sfx), a mustard sunburst, paper confetti, a camera flash, and ONE giant Polaroid that develops
// from a LIVE webcam photo of the room (ctx.liveCamera.snap(); permission was granted at the tech check, never asked on stage).
// snap() null -> the class photo at Taste of Asia (or the study-session photo). Handwritten THANK YOU, LEN on the Polaroid's bottom strip
// (the ONE marker text). After that the seven die-cut stickers pop up around the frame and cheer. The engine hides the HUD at 2 s.
import { paperScene, C, W, H, E, seg, lerp, clamp, rngf, paperBG, paperLayer, drawLayer, tornBand, halftone, cached, bake, grain,
  face, put, marker, markerReveal, tape, img, loadImg, jitter, onTwos, star, coverDraw, paperConfetti, shade } from './_local/paper.js';
import { retroOff } from './_local/retro.js';
// Jeda's pick (Dec 9): nicer pictures of Kayee and Jeda on the last screen (each from that person's own folder)
const FINAL_FACE = { kayee: 'assets/people/kayee/cut_09_sticker.png', jeda: 'assets/people/jeda/cut_kimono_sticker.png' };     // guard: colour always comes back on TO LEN! (cues 18-20 are the grayish film look)

const SNAP_AT = 0.9;                                   // camera flash: the live frame is grabbed here
const DEV = [SNAP_AT + 0.2, SNAP_AT + 3.0];            // develop: milky -> grey/blurred -> full colour (stop-motion steps)
const CAP = [3.3, 4.5];                                // THANK YOU, LEN scribbles in
const CREW_AT = 4.7;                                   // the seven pop up around the frame
const CW = 1290, PAD = 34, PW = CW - PAD * 2, PH = 730, CH = PAD + PH + 150, CX = 960, CY = 522;
// Team feedback Dec 9: end on all of us in Florida (the tiki boat), not the Taste of Asia buffet and not a live camera frame
const FALLBACKS = ['P10_tiki/tiki-bar-all-seven-b.jpg', 'P11_florida_jet/plane-cabin-all-seven.jpg'];
const STEPS = 8;
const CREW = [                                           // [name, x, y, rot, size, delay]  (around the frame edges, faces never on the photo centre)
  ['ryan', 150, 215, -0.12, 205, 0.0], ['jeda', 140, 455, 0.08, 195, 0.24], ['omar', 155, 700, -0.06, 200, 0.48], ['aj', 145, 945, 0.06, 195, 0.72],
  ['kayee', 1772, 270, 0.1, 210, 0.12], ['jilles', 1782, 575, -0.08, 210, 0.36], ['michael', 1768, 880, 0.07, 210, 0.6],
];

// ---------------------------------------------------------------- baked paper
function layers() {
  return cached('s14-layers', () => {
    const R = 1450;
    const rays = bake(R * 2, R * 2, g => {
      g.translate(R, R); const n = 28;
      for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 0.5) / n * Math.PI * 2; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, a0, a1); g.closePath(); g.fillStyle = i % 2 ? '#F7B52E' : '#FFD45E'; g.fill(); }
      g.setTransform(1, 0, 0, 1, 0, 0); grain(g, 0.16, 0, 0, R * 2, R * 2);
    });
    const card = bake(CW + 100, CH + 100, g => {
      g.save(); g.shadowColor = 'rgba(50,30,10,0.45)'; g.shadowBlur = 34; g.shadowOffsetX = 8; g.shadowOffsetY = 20; g.fillStyle = '#FBF8F1'; g.fillRect(50, 50, CW, CH); g.restore();
      grain(g, 0.1, 50, 50, CW, CH);
    });
    return {
      rays, card,
      coral: paperLayer(C.coral, tornBand(990, H + 80, { seed: 141, jag: 8, wave: 14, tilt: -30 }), { halftone: { gap: 22, r: 6, depth: 70, color: '#E2452A' } }),
      teal: paperLayer(C.teal, tornBand(-80, 70, { seed: 142, jag: 8, wave: 10, botTorn: true }), {}),
    };
  });
}

// the photo, baked in STEPS develop stages (blur + grey + bright -> clear) once per photo
function stages(st, photo) {
  if (st.stages && st.stagesFor === photo) return st.stages;
  const base = bake(PW, PH, g => coverDraw(g, photo, 0, 0, PW, PH, { fy: 0.45 }));
  const out = [];
  for (let i = 0; i <= STEPS; i++) {
    const k = i / STEPS, u = 1 - k;
    if (i === STEPS) { out.push(base); break; }
    out.push(bake(PW, PH, g => {
      g.fillStyle = '#b9c7c4'; g.fillRect(0, 0, PW, PH);
      try { g.filter = `blur(${(u * 26).toFixed(1)}px) grayscale(${u.toFixed(2)}) brightness(${(1 + u * 0.45).toFixed(2)}) contrast(${(1 - u * 0.35).toFixed(2)})`; } catch (e) {}
      g.drawImage(base, 0, 0); g.filter = 'none';
    }));
  }
  st.stages = out; st.stagesFor = photo;
  return out;
}

function grabPhoto(ctx) {
  const st = ctx.state;
  if (st.photo === undefined) {
    let s = null;
    s = null;   // no live camera any more: always the Florida team photo
    st.live = !!s;
    st.photo = s || FALLBACKS.map(u => img(u)).find(Boolean) || null;
  }
  return st.photo;
}

// ---------------------------------------------------------------- draw
function draw(g, t, ctx) {
  const L = layers(), tb = onTwos(t);
  paperBG(g, C.mustard, { vig: 1 });
  // slam: everything jolts at t=0
  const slam = Math.exp(-t * 6) * 26, [sx, sy] = jitter(t, slam, 3, 24);
  g.save(); g.translate(sx, sy);
  // the sunburst behind everything, slowly turning
  const rz = E.outBack(seg(t, 0, 0.6, E.lin), 1.4);
  put(g, L.rays, CX, CY, { s: lerp(0.3, 1, rz), rot: t * 0.05 });
  halftone(g, 0, 0, W, 300, '#E9A722', { gap: 26, r: 7, yFrom: 0, depth: 300, dir: 1, alpha: 0.35 });
  // torn bands: teal across the top, coral across the bottom
  const rise = (d) => lerp(300, 0, E.outBack(seg(t, d, d + 0.55, E.lin), 1.3));
  drawLayer(g, L.teal, Math.sin(t * 0.3) * 8, -rise(0.05));
  drawLayer(g, L.coral, Math.sin(t * 0.3) * -12, rise(0.1));

  // the giant Polaroid flies up from below and lands, then sways
  const pin = seg(t, 0.12, 0.85, E.lin), py = lerp(H + 700, 0, E.outBack(pin, 1.15)), prot = lerp(0.22, -0.016, E.out(pin)) + Math.sin(t * 0.55) * 0.004;
  if (pin > 0) {
    g.save(); g.translate(CX, CY + py); g.rotate(prot);
    g.drawImage(L.card, -CW / 2 - 50, -CH / 2 - 50);
    const x0 = -CW / 2 + PAD, y0 = -CH / 2 + PAD;
    const photo = t >= SNAP_AT ? grabPhoto(ctx) : null;
    // undeveloped Polaroid milk
    const gr = g.createRadialGradient(x0 + PW * 0.3, y0 + PH * 0.3, 20, x0 + PW / 2, y0 + PH / 2, PW * 0.7); gr.addColorStop(0, '#c5d3d0'); gr.addColorStop(1, '#8fa5a2');
    g.fillStyle = gr; g.fillRect(x0, y0, PW, PH);
    if (photo) {
      const S = stages(ctx.state, photo), d = seg(t, DEV[0], DEV[1], E.inOut) * STEPS, i = Math.floor(d), f = d - i;
      const milk = 1 - seg(t, SNAP_AT, DEV[0] + 0.5, E.out);
      g.globalAlpha = 1 - milk * 0.85; g.drawImage(S[Math.min(i, STEPS)], x0, y0);
      if (i < STEPS && f > 0) { g.globalAlpha = (1 - milk * 0.85) * f; g.drawImage(S[i + 1], x0, y0); }
      g.globalAlpha = 1;
    }
    g.save(); g.strokeStyle = 'rgba(20,20,26,0.12)'; g.lineWidth = 2; g.strokeRect(x0, y0, PW, PH); g.restore();
    // tape on the two top corners
    tape(g, -CW / 2 + 70, -CH / 2 + 6, -0.6, 220, 62, { seed: 41 });
    tape(g, CW / 2 - 70, -CH / 2 + 6, 0.55, 220, 62, { seed: 42 });
    // THANK YOU, LEN on the bottom strip
    markerReveal(g, 'THANK YOU, LEN', -20, y0 + PH + 108, seg(t, CAP[0], CAP[1], E.lin), { size: 128, color: C.ink, rot: -0.012 });
    // a little coral heart doodle after the caption
    const hk = seg(t, CAP[1], CAP[1] + 0.4, E.outBack);
    if (hk > 0) heartDoodle(g, 500, y0 + PH + 70, 0.9 * hk, t);
    g.restore();
  }

  // the seven pop up around the frame, bobbing on twos
  for (let n = 0; n < CREW.length; n++) {
    const [name, x, y, rot, size, dl] = CREW[n], k = seg(t, CREW_AT + dl, CREW_AT + dl + 0.5, E.lin);
    if (k <= 0) continue; const im = (FINAL_FACE[name] && img(FINAL_FACE[name])) || face(name, true); if (!im) continue;
    const s = E.outBack(k, 2.2), bob = Math.sin(tb * 3.1 + n * 1.7) * 10, wob = Math.sin(tb * 2.3 + n) * 0.05;
    put(g, im, x, y + bob + (1 - s) * 60, { h: size * 1.15, s, rot: rot + wob });
    if (k < 1) { g.save(); g.globalAlpha = 1 - k; put(g, im, x, y, { h: size * (1 + k * 0.3), op: 'lighter' }); g.restore(); }
  }
  // stars around the photo once it is developed
  const sk = seg(t, DEV[1] - 0.4, DEV[1] + 0.3, E.outBack);
  if (sk > 0) { const r = rngf(77); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.3, rr = 760 + r() * 60; star(g, CX + Math.cos(a) * rr, CY + Math.sin(a) * rr * 0.62, (26 + r() * 22) * sk, i % 2 ? C.white : C.coral, tb * 0.8 + i); } }
  g.restore();

  // paper confetti, all through the hold
  paperConfetti(g, t, { t0: 0.1, n: 110, seed: 14, spread: 1.6, loop: true });

  // the slam flash at 0 and the camera flash at the snap
  const fl = (t < 0.5 ? 0.85 * Math.exp(-t * 8) : 0) + (t >= SNAP_AT && t < SNAP_AT + 1.2 ? 0.95 * Math.exp(-(t - SNAP_AT) * 5) : 0);
  if (fl > 0.01) { g.fillStyle = `rgba(255,253,247,${Math.min(1, fl).toFixed(3)})`; g.fillRect(0, 0, W, H); }
}

function heartDoodle(g, x, y, s, t) {
  g.save(); g.translate(x, y); g.rotate(0.18 + Math.sin(onTwos(t) * 3) * 0.05); g.scale(s * 46, s * 46);
  g.beginPath(); g.moveTo(0, 0.35); g.bezierCurveTo(-1.1, -0.35, -0.55, -1.15, 0, -0.55); g.bezierCurveTo(0.55, -1.15, 1.1, -0.35, 0, 0.35);
  g.fillStyle = C.coral; g.fill(); g.lineWidth = 0.09; g.strokeStyle = C.ink; g.lineJoin = 'round'; g.stroke(); g.restore();
}

// fallback: no sunburst bake, no develop stages: a plain Polaroid with the class photo and the caption
function fallbackDraw(g, t, ctx) {
  g.fillStyle = C.mustard; g.fillRect(0, 0, W, H);
  g.save(); g.translate(CX, CY); g.rotate(-0.016);
  g.fillStyle = '#FBF8F1'; g.fillRect(-CW / 2, -CH / 2, CW, CH);
  const x0 = -CW / 2 + PAD, y0 = -CH / 2 + PAD, photo = FALLBACKS.map(u => img(u)).find(Boolean);
  g.fillStyle = '#8fa5a2'; g.fillRect(x0, y0, PW, PH);
  if (photo) { g.save(); g.beginPath(); g.rect(x0, y0, PW, PH); g.clip(); coverDraw(g, photo, x0, y0, PW, PH, { fy: 0.45 }); g.restore(); }
  marker(g, 'THANK YOU, LEN', -20, y0 + PH + 108, { size: 128, color: C.ink, rot: -0.012 });
  g.restore();
}

// autoSfx must sit on the default export (the engine reads settings from it): manifest slam, flash, hero loop
export default paperScene({
  id: 'S14', title: 'Thank You, Len', cue: 21, memoryStart: 1, memoryEnd: 1, duration: 10, autoSfx: false, keepLoops: ['memories'], sfx: [[0, 'slam'], [0.1, 'flash']],   // Dec 9: Michael's Night to Night keeps playing to the end (no hero loop)
 
  async load() { await Promise.all([...FALLBACKS.map(u => loadImg(u, 1600)), ...Object.values(FINAL_FACE).map(u => loadImg(u, 900))]); },
  setup(ctx) { try { retroOff(); } catch (e) {} ctx.state.photo = undefined; ctx.state.stages = null; },
  draw, fallbackDraw,
});
