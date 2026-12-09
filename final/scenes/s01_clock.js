// s01_clock.js: S1 "The Clock" (cue 01, 12 s, M 100). REAL-PHOTO cinematic opening (Dec 9 rebuild; the old paper version is in qa/backup_dec9_1410).
// Lights up on OUR photo of Olin 120: Ryan up in the open ceiling hatch. The lights flicker on, the camera creeps toward the hatch (handheld),
// and envelopes (the letters that "gotta go back in the ceiling") are passed up past the camera, out of focus in the foreground,
// sharpening as they sail into the warm glow of the hatch. The ONE text is a 12:00:00 countdown that ticks in real time.
import { paperScene, W, H, E, seg, lerp, clamp, rngf, paperBG } from './_local/paper.js';
import { plate, loadPlate, camera, toScreen, glow, drawEnv, warmEnvelopes, dust, grain, letterbox, HATCH, faller, drawFaller } from './_local/ceiling.js';
import { handheld } from './_local/retro.js';

const SLAM_AT = 0.3, DUR = 12;
const FONT = '700 196px "JetBrains Mono", Consolas, monospace';
const pad2 = n => String(n).padStart(2, '0');
function clockStr(t) { const left = 43200 - (t >= 1 ? Math.floor(t) : 0); return `${pad2(Math.floor(left / 3600))}:${pad2(Math.floor(left % 3600 / 60))}:${pad2(left % 60)}`; }

// the camera move: S2 starts on exactly this framing at t = DUR
export function s1Cam(t) { const p = E.inOut(clamp(t / DUR)); return { z: lerp(1.03, 1.32, p), cx: lerp(1280, HATCH[0], p * 0.9), cy: lerp(720, HATCH[1] + 200, p * 0.9) }; }

const STREAM = (() => { const r = rngf(41), a = []; for (let i = 0; i < 44; i++) a.push({ start: 0.9 + i * 0.46 + r() * 0.2, dur: 2.1 + r() * 0.5, x0: (i % 2 ? 1180 + r() * 520 : 40 + r() * 520), y0: 640 + r() * 420,
  v: i % 4, spin0: r() * 6.28, spinR: (r() < 0.5 ? -1 : 1) * (2.2 + r() * 2.6), rot0: (r() - 0.5) * 1.4, rotR: (r() - 0.5) * 1.6, tilt: r() * 6 }); return a; })();

function lightsUp(t) {                // fluorescent tubes stuttering on
  if (t < 0.08) return 0; if (t < 0.16) return 0.55; if (t < 0.22) return 0.08; if (t < 0.34) return 0.8; if (t < 0.4) return 0.35; return clamp(0.82 + (t - 0.4) * 0.6);
}
function timer(g, t) {
  const k = t - SLAM_AT; if (k < 0) return;
  const str = clockStr(t), prev = t >= 1 ? clockStr(t - 1) : str, since = t >= 1 ? t - Math.floor(t) : 9;
  const a = clamp(k / 0.12), s = k < 0.3 ? lerp(1.12, 1, E.out(k / 0.3)) : 1;
  const cx = 700, cy = 930, cw = 118, x0 = cx - cw * 4;
  g.save(); g.font = FONT; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.translate(cx, cy); g.scale(s, s); g.translate(-cx, -cy);
  g.fillStyle = 'rgba(255,90,60,0.9)'; g.globalAlpha = a; g.fillRect(x0 + 6, cy + 26, cw * 8 - 12, 6);           // coral underline
  for (let i = 0; i < 8; i++) {
    const x = x0 + cw * i + cw / 2, ch = str[i], changed = ch !== prev[i] && since < 0.32;
    g.save(); g.beginPath(); g.rect(x - cw / 2, cy - 190, cw, 220); g.clip();
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 18; g.shadowOffsetY = 6; g.fillStyle = '#F4EBD8';
    if (changed) { const p = E.out(since / 0.32); g.globalAlpha = a * (1 - p); g.fillText(prev[i], x, cy - p * 150); g.globalAlpha = a * p; g.fillText(ch, x, cy + (1 - p) * 150); }
    else { g.globalAlpha = a * (ch === ':' ? 0.55 + 0.45 * (since < 0.5 ? 1 : 0.4) : 1); g.fillText(ch, x, cy); }
    g.restore();
  }
  g.restore();
}
function world(g, t, P) {
  const c = s1Cam(t), hh = handheld(t, 0.8);
  g.save(); const cam = camera(g, c.z, c.cx, c.cy, hh); g.drawImage(P, 0, 0);
  // he wobbles on the ceiling, more and more ("Whoa. Whoa. WHOA!")
  const wob = lerp(0.006, 0.034, E.in(clamp(t / DUR))), ang = wob * Math.sin(t * 2.4) + 0.4 * wob * Math.sin(t * 5.3 + 1);
  drawFaller(g, 'warm', ang, Math.sin(t * 1.7) * wob * 120, Math.abs(Math.sin(t * 2.4)) * wob * 90);
  g.restore();
  const [hx, hy] = toScreen(cam, HATCH[0], HATCH[1] - 6);
  // envelopes passed up into the hatch: perspective-correct flight from the out-of-focus foreground to the hatch
  let pulse = 0;
  const live = [];
  for (const e of STREAM) {
    const k = (t - e.start) / e.dur; if (k < 0 || k > 1) { if (k > 1 && k < 1.6) pulse = Math.max(pulse, 1 - (k - 1) / 0.6); continue; }
    const q = Math.pow(k, 1.35), s = 1 / lerp(1 / 1.5, 1 / 0.12, q), f = s / 1.5;
    live.push({ x: hx + (e.x0 - hx) * f, y: hy + (e.y0 - hy) * f - Math.sin(k * Math.PI) * 120 * f, s, rot: e.rot0 * (1 - q) + e.rotR * k * 0.4, spin: e.spin0 + e.spinR * q, tilt: e.tilt + k * 3, v: e.v, a: clamp((1 - k) / 0.14) * clamp(k / 0.04) });
  }
  glow(g, hx, hy - 20, 330 * cam.base / 0.8, 0.32 + 0.35 * pulse);
  live.sort((a, b) => a.s - b.s).forEach(e => drawEnv(g, e));
  dust(g, t, 46, 0.55);
}

function draw(g, t) {
  g.fillStyle = '#050505'; g.fillRect(0, 0, W, H);
  const P = plate('warm'); if (!P) { fallbackDraw(g, t); return; }
  world(g, t, P);
  // bottom shade for the timer
  const sh = g.createLinearGradient(0, H - 330, 0, H); sh.addColorStop(0, 'rgba(5,5,5,0)'); sh.addColorStop(1, 'rgba(5,5,5,0.6)'); g.fillStyle = sh; g.fillRect(0, H - 330, W, 330);
  timer(g, t);
  grain(g, t, 0.16);
  letterbox(g, 1);
  const L = lightsUp(t); if (L < 1) { g.fillStyle = `rgba(4,4,4,${(1 - L).toFixed(3)})`; g.fillRect(0, 0, W, H); }
}
function fallbackDraw(g, t) { paperBG(g); g.fillStyle = 'rgba(20,20,26,0.85)'; g.fillRect(0, 0, W, H); timer(g, t); }

export default paperScene({
  id: 'S1', title: 'The Clock', cue: 1, memoryStart: 1, memoryEnd: 1, duration: DUR,
  async load() { await loadPlate(); plate('warm'); plate('cool'); plate('blur'); faller('warm'); faller('cool'); warmEnvelopes();
    try { await document.fonts.load(FONT); } catch (e) {} },
  sfx: [[0, 'drone', { loop: true, vol: 0.35 }], [SLAM_AT, 'sub'], [SLAM_AT + 0.01, 'impact', { vol: 0.6 }], [1, 'tick'], [2, 'tick'], [3, 'tick'], [4, 'tick'], [5, 'tick'],
    [6, 'tick', { vol: 0.6 }], [7, 'tick', { vol: 0.5 }], [8, 'tick', { vol: 0.4 }], [9, 'tick', { vol: 0.3 }]],
  draw, fallbackDraw,
});
