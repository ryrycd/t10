// s02_bullet_time.js: S2 "Bullet Time" (cue 02, 10 s, M 100 -> 0, then the engine drops into S3 by itself). REAL-PHOTO rebuild (Dec 9;
// the old paper version is in qa/backup_dec9_1410). On "WHOA!" the S1 shot FREEZES (white punch, the grade drains cold): every envelope bursts
// out of the hatch and hangs in the air in slow motion, tumbling toward the camera. Then time snaps back: the camera FALLS (whip tilt, motion
// blur, the ceiling flying away), CRASH at CRASH_AT: white flash, big shake, and we are on the floor looking up, dazed (focus breathing,
// the frame tilting), while the envelopes rain down all over. The engine drains colour + memory (memAt 4.5..7.5), then a CRT power-down
// squashes the picture to a line and a dot on the flat grey desktop that IS the S3 state.
import { paperScene, W, H, E, seg, lerp, clamp, rngf, jitter, paperBG } from './_local/paper.js';
import { plate, loadPlate, camera, toScreen, glow, drawEnv, warmEnvelopes, dust, grain, letterbox, HATCH, PW, PH, faller, drawFaller } from './_local/ceiling.js';
import { handheld } from './_local/retro.js';

const CRASH_AT = 4.5;                 // adjust here: the operator's tap lines up with the real thud (engine blanks + drains at 4.5 too)
const FALL_AT = 3.5;                  // slow motion ends, the camera drops
const SQUASH = [CRASH_AT + 2.5, CRASH_AT + 3.1], LINE = [CRASH_AT + 3.1, CRASH_AT + 3.7];
const GREY = '#8c8c8c';               // = the S3 desktop
const CAM0 = { z: 1.32, cx: 1385, cy: 861 };   // = the last S1 framing
const F = 760, HZ = 6;                // fake-3D: focal length (px) and the hatch depth

const BURST = (() => { const r = rngf(71), a = []; for (let i = 0; i < 64; i++) a.push({ l: r() * 0.3, vx: (r() - 0.5) * 9, vy: -2.4 + r() * 3.6, vz: -(1 + r() * 4.2),
  v: i % 4, spin0: r() * 6.28, spinR: (r() - 0.5) * 9, rot0: (r() - 0.5) * 2, rotR: (r() - 0.5) * 4, tilt: r() * 6 }); return a; })();
const RAIN = (() => { const r = rngf(83), a = []; for (let i = 0; i < 64; i++) a.push({ t0: CRASH_AT - 0.3 + r() * 3.0, X: (r() - 0.5) * 12, Y: (r() - 0.5) * 7, Z: 2.2 + r() * 5.5, vz: 0.8 + r() * 1.6,
  sw: 0.2 + r() * 0.5, ph: r() * 6.28, v: i % 4, spin0: r() * 6.28, spinR: (r() - 0.5) * 6, rot0: (r() - 0.5) * 3, rotR: (r() - 0.5) * 2.5, tilt: r() * 6 }); return a; })();

// world time: slow motion (0.14x) until FALL_AT, then it snaps back up to real speed by the crash
const slow = t => 0.62 * (1 - Math.exp(-t / 0.16)) + 0.08 * t;   // a real-speed burst, then it hangs
function tau(t) { if (t < FALL_AT) return slow(t); const d = Math.min(t, CRASH_AT) - FALL_AT; return slow(FALL_AT) + 0.08 * d + 0.6 * d * d; }

function bullet(g, t, Pw, Pc, Pb) {
  const fall = t < FALL_AT ? 0 : E.in(clamp((t - FALL_AT) / (CRASH_AT - FALL_AT)));
  const drift = E.inOut(clamp(t / FALL_AT));
  const z = lerp(CAM0.z, 1.46, drift) * lerp(1, 0.78, fall), rot = lerp(0, -0.045, drift) + fall * 0.42;
  const hh = { x: 0, y: fall * 520, r: rot };
  // backdrop for the fall (no black corners): the defocused plate, big
  if (fall > 0) { g.save(); camera(g, 1.25, PW / 2, PH / 2); g.drawImage(Pb, 0, 0); g.restore(); }
  g.save(); const cam = camera(g, z, CAM0.cx, CAM0.cy - fall * 160, hh, fall > 0);
  const cold = clamp(t / 0.5);
  g.drawImage(Pw, 0, 0); if (cold > 0) { g.globalAlpha = cold; g.drawImage(Pc, 0, 0); }
  if (fall > 0) { g.globalAlpha = clamp(fall * 1.6); g.drawImage(Pb, 0, 0); }
  g.globalAlpha = 1;
  // HE FALLS: lets go of the ceiling, tips backwards in slow motion, then drops out of frame (motion smear) right before the crash
  { const T = slow(t), fd = t < FALL_AT ? 0 : (Math.min(t, CRASH_AT) - FALL_AT) / (CRASH_AT - FALL_AT);
    const ang = -0.62 * T - 1.3 * fd * fd, dx = -90 * T - 260 * fd, dy = 150 * T * T + 1500 * fd * fd;
    drawFaller(g, 'warm', ang, dx, dy, 1 - cold, fd * 1.5); drawFaller(g, 'cool', ang, dx, dy, cold, fd * 1.5); }
  g.restore();
  const [hx, hy] = toScreen(cam, HATCH[0], HATCH[1]);
  glow(g, hx, hy, 300, 0.25 * (1 - fall));
  // the burst: every envelope out of the hatch, hanging in the air
  const T = tau(t), Hx = (hx - W / 2) * HZ / F, Hy = (hy - H / 2) * HZ / F, list = [];
  for (const e of BURST) {
    const k = T - e.l * 0.5; if (k < 0) continue;
    const X = Hx + e.vx * k, Y = Hy + e.vy * k + 1.6 * k * k + fall * 2.2, Z = HZ + e.vz * k;
    if (Z < 0.45) continue; const s = 0.85 / Z;
    list.push({ x: W / 2 + X * F / Z, y: H / 2 + Y * F / Z, s, rot: e.rot0 + e.rotR * k + rot, spin: e.spin0 + e.spinR * k, tilt: e.tilt + k * 2, v: e.v, a: clamp(k / 0.03) });
  }
  list.sort((a, b) => a.s - b.s).forEach(e => drawEnv(g, e));
  dust(g, t * 0.14, 60, 0.7 * (1 - fall), 7);
  // bullet-time edge streaks
  if (fall === 0 && t < FALL_AT) { const a = 0.18 * clamp(t / 0.4); g.save(); g.globalAlpha = a; g.strokeStyle = '#E8F1F5'; g.lineCap = 'round'; const r = rngf(Math.floor(t * 8) + 3);
    for (let i = 0; i < 22; i++) { const ang = r() * 6.2832, r0 = 640 + r() * 240, r1 = r0 + 120 + r() * 260; g.lineWidth = 1.5 + r() * 3; g.beginPath(); g.moveTo(hx + Math.cos(ang) * r0, hy + Math.sin(ang) * r0 * 0.6); g.lineTo(hx + Math.cos(ang) * r1, hy + Math.sin(ang) * r1 * 0.6); g.stroke(); }
    g.restore(); }
}
function floorPOV(g, t, Pc, Pb) {     // on the floor, looking up, dazed
  const ck = t - CRASH_AT, focus = 0.5 + 0.5 * Math.sin(ck * 2.3 - 1.2), sway = Math.sin(ck * 1.1) * 0.05;
  const [jx, jy] = jitter(t, 46 * Math.exp(-ck * 3.5), 5, 30);
  const hh = { x: jx, y: jy, r: -0.34 + sway };
  g.save(); camera(g, 1.42 + ck * 0.03, 1180, 520, hh); g.drawImage(Pb, 0, 0); g.globalAlpha = 1 - focus; g.drawImage(Pc, 0, 0); g.restore();
  // envelopes raining down toward the camera, all over
  const list = [];
  for (const e of RAIN) {
    const k = t - e.t0; if (k < 0) continue; const Z = e.Z - e.vz * k; if (Z < 0.32) continue;
    const X = e.X + Math.sin(k * 1.6 + e.ph) * e.sw, Y = e.Y + Math.cos(k * 1.3 + e.ph) * e.sw * 0.6, s = 0.85 / Z;
    list.push({ x: W / 2 + jx + X * F / Z, y: H / 2 + jy + Y * F / Z, s, rot: e.rot0 + e.rotR * k, spin: e.spin0 + e.spinR * k, tilt: e.tilt + k * 2, v: e.v, a: clamp(k / 0.15) * clamp((Z - 0.32) / 0.4) });
  }
  list.sort((a, b) => a.s - b.s).forEach(e => drawEnv(g, e));
  // consciousness closing in
  const close = seg(t, CRASH_AT + 0.6, SQUASH[0], E.inOut);
  const v = g.createRadialGradient(W / 2, H / 2, lerp(700, 260, close), W / 2, H / 2, lerp(1250, 820, close));
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${lerp(0.55, 0.9, close).toFixed(2)})`); g.fillStyle = v; g.fillRect(0, 0, W, H);
}

function draw(g, t) {
  const crashed = t >= CRASH_AT, ck = t - CRASH_AT;
  const sy = crashed ? Math.max(0.006, 1 - seg(t, SQUASH[0], SQUASH[1], E.in)) : 1, sx = crashed ? Math.max(0.004, 1 - seg(t, LINE[0], LINE[1], E.in)) : 1;
  g.fillStyle = crashed ? GREY : '#050505'; g.fillRect(0, 0, W, H);
  const Pw = plate('warm'), Pc = plate('cool'), Pb = plate('blur');
  if (!Pw || !Pc || !Pb) { fallbackDraw(g, t); return; }
  if (sx > 0.01) {
    g.save(); g.translate(W / 2, H / 2); g.scale(sx, sy); g.translate(-W / 2, -H / 2);
    g.fillStyle = '#050505'; g.fillRect(0, 0, W, H);
    if (!crashed) bullet(g, t, Pw, Pc, Pb); else floorPOV(g, t, Pc, Pb);
    grain(g, t, 0.2);
    letterbox(g, 1);
    if (t < 0.18) { g.fillStyle = `rgba(255,255,255,${(0.85 * (1 - t / 0.18)).toFixed(3)})`; g.fillRect(0, 0, W, H); }     // the freeze punch
    if (crashed && ck < 0.55) { g.fillStyle = `rgba(255,255,255,${(1 - ck / 0.55).toFixed(3)})`; g.fillRect(0, 0, W, H); }
    if (sy < 0.999) { g.fillStyle = `rgba(255,255,255,${(seg(t, SQUASH[0], SQUASH[1], E.in) * 0.9).toFixed(3)})`; g.fillRect(0, 0, W, H); }
    g.restore();
  }
  if (crashed && t >= SQUASH[1]) {                      // the white power-down line, then a dot that dies
    const lk = 1 - seg(t, LINE[1], LINE[1] + 0.45);
    g.save(); g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 30;
    if (sx > 0.01) g.fillRect(W / 2 - W * sx / 2, H / 2 - 4, W * sx, 8); else if (lk > 0) { g.globalAlpha = lk; g.beginPath(); g.arc(W / 2, H / 2, 10 * lk + 2, 0, 6.2832); g.fill(); }
    g.restore();
  }
}
function fallbackDraw(g, t) {
  const crashed = t >= CRASH_AT;
  if (!crashed) { paperBG(g); return; }
  g.fillStyle = GREY; g.fillRect(0, 0, W, H);
  if (t - CRASH_AT < 0.5) { g.fillStyle = `rgba(255,255,255,${(1 - (t - CRASH_AT) / 0.5).toFixed(3)})`; g.fillRect(0, 0, W, H); }
}

export default paperScene({
  id: 'S2', title: 'Bullet Time', cue: 2, memoryStart: 1, memoryEnd: 0, duration: 10, autoFx: false,
  async load() { await loadPlate(); plate('warm'); plate('cool'); plate('blur'); faller('warm'); faller('cool'); warmEnvelopes(); },
  sfx: [[0, 'whoosh', { rate: 0.5, vol: 0.8 }], [0.1, 'drone', { vol: 0.3, rate: 0.6 }], [FALL_AT, 'whoosh', { rate: 1.2, vol: 0.7 }], [CRASH_AT, 'crash', { vol: 0.6 }], [CRASH_AT + 0.02, 'impact', { vol: 0.6 }], [CRASH_AT + 0.1, 'crt', { vol: 0.5 }], [SQUASH[0], 'crt', { vol: 0.7, rate: 0.7 }]],
  draw, fallbackDraw,
});
