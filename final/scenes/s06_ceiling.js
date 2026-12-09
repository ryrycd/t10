// s06_ceiling.js: S6 "The Ceiling" (cue 08, 8 s). Dec 9 v3: the REAL video from inside the ceiling (Jeda's WhatsApp clip, 16:22,
// re-encoded muted to assets/photos/P06_ceiling/ceiling-crawl-dec9.mp4 = its first 4.7 s). "...you were up in that ceiling for four hours!":
// the selfie crawl plays in a phone-shaped frame over a blurred, darkened copy of itself, and FREEZES on the face in the ceiling
// (frame at 4.70 s = ceiling-crawl-freeze.jpg) with a flash, while the ONE text, the clean mono clock, races 00:00:00 -> 04:00:00 and
// lands coral on the freeze. ceilingShot() is exported: S6B (cue 09) opens on this frozen picture and shakes it apart.
// Shots / no video: the stills stand in (first frame before the freeze, the freeze frame after), so the cue can never go blank.
import { paperScene, W, H, E, seg, lerp, clamp, rngf, paperBG, img, loadImg } from './_local/paper.js';
import { grain, letterbox } from './_local/ceiling.js';
import { handheld } from './_local/retro.js';

const VID = 'assets/photos/P06_ceiling/ceiling-crawl-dec9.mp4';
const FIRST = 'P06_ceiling/ceiling-crawl-first.jpg', FREEZE = 'P06_ceiling/ceiling-crawl-freeze.jpg';
const VID_END = 4.7, VW = 576, VH = 1024;
const FONT = '700 132px "JetBrains Mono", Consolas, monospace';
const FX = 560, FY = 540, FH = 940, FW = FH * VW / VH;          // the phone frame (centre, size)
const pad2 = n => String(n).padStart(2, '0');

let vid = null;
function makeVid() {
  if (vid || typeof document === 'undefined') return vid;
  vid = document.createElement('video'); vid.muted = true; vid.playsInline = true; vid.preload = 'auto'; vid.src = VID;
  vid.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1';
  try { document.body.appendChild(vid); } catch (e) {}
  return vid;
}
export async function loadStills() { await Promise.all([loadImg(FIRST, 1100), loadImg(FREEZE, 1100)]); }
// the source for time t: the live video while it is playing and in sync, else the right still
function source(t) {
  if (t >= VID_END) return img(FREEZE) || img(FIRST);
  const v = vid;
  if (v && v.readyState >= 2) {
    const want = Math.max(0, t);
    if (v.paused) { try { v.currentTime = want; } catch (e) {} v.play().catch(() => {}); }
    else if (Math.abs(v.currentTime - want) > 0.25) { try { v.currentTime = want; } catch (e) {} }
    if (Math.abs(v.currentTime - want) < 0.3 && !v.seeking) return v;
  }
  return t > 3.9 ? (img(FREEZE) || img(FIRST)) : (img(FIRST) || img(FREEZE));
}
let small = null;
function backdrop(g, src, t) {          // the same picture, hugely blurred (tiny canvas stretched), darkened
  if (!small) { small = document.createElement('canvas'); small.width = 14; small.height = 25; }
  const s = small.getContext('2d'); try { s.drawImage(src, 0, 0, 14, 25); } catch (e) {}
  g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  const z = 1.15 + 0.03 * Math.sin(t * 0.4); g.drawImage(small, (W - W * z) / 2, (H - W * z * 64 / 36) / 2, W * z, W * z * 64 / 36);
  g.restore();
  g.fillStyle = 'rgba(6,8,14,0.7)'; g.fillRect(0, 0, W, H);
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// the composed picture (no clock). Returns false only if nothing at all could be drawn.
export function ceilingShot(g, t) {
  const src = source(t); if (!src) return false;
  g.fillStyle = '#050505'; g.fillRect(0, 0, W, H);
  backdrop(g, src, t);
  const frozen = t >= VID_END, kf = frozen ? t - VID_END : 0;
  const hh = frozen ? { x: 0, y: 0 } : handheld(t, 0.5), hx = hh.x || 0, hy = hh.y || 0;
  const s = frozen ? 1 + 0.05 * E.out(clamp(kf / 1.2)) + 0.06 * Math.exp(-kf * 9) : lerp(0.96, 1, E.out(clamp(t / 0.8)));
  const rot = frozen ? -0.025 * E.out(clamp(kf / 0.25)) : 0;
  g.save(); g.translate(FX + hx, FY + hy); g.rotate(rot); g.scale(s, s);
  g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 50; g.shadowOffsetY = 18; g.fillStyle = '#0b0b0b'; rr(g, -FW / 2 - 12, -FH / 2 - 12, FW + 24, FH + 24, 46); g.fill();
  g.shadowColor = 'transparent';
  g.save(); rr(g, -FW / 2, -FH / 2, FW, FH, 36); g.clip();
  try { g.drawImage(src, -FW / 2, -FH / 2, FW, FH); } catch (e) {}
  // the "paused" moment: flash, then a cool-to-warm settle
  if (frozen && kf < 0.5) { g.fillStyle = `rgba(255,253,247,${(0.85 * (1 - kf / 0.5)).toFixed(3)})`; g.fillRect(-FW / 2, -FH / 2, FW, FH); }
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 3; rr(g, -FW / 2 - 1, -FH / 2 - 1, FW + 2, FH + 2, 37); g.stroke();
  g.restore();
  return true;
}
function clock(g, t) {
  const k = seg(t, 0.25, VID_END, E.inOut), secs = Math.round(4 * 3600 * k), done = t >= VID_END;
  const str = `${pad2(Math.floor(secs / 3600))}:${pad2(Math.floor(secs % 3600 / 60))}:${pad2(secs % 60)}`;
  const a = clamp((t - 0.1) / 0.25), pop = done ? 1 + 0.1 * Math.exp(-(t - VID_END) * 6) : 1;
  const cx = 1350, cy = 590, cw = 80, x0 = cx - cw * 4;
  g.save(); g.globalAlpha = a; g.translate(cx, cy); g.scale(pop, pop); g.translate(-cx, -cy);
  g.font = FONT; g.textAlign = 'center'; g.fillStyle = '#FF5A3C'; g.fillRect(x0 + 4, cy + 26, cw * 8 - 8, 6);
  g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 18; g.shadowOffsetY = 6; g.fillStyle = done ? '#FF5A3C' : '#F4EBD8';
  for (let i = 0; i < 8; i++) g.fillText(str[i], x0 + cw * i + cw / 2, cy);
  g.restore();
}
function draw(g, t) {
  if (!ceilingShot(g, t)) { fallbackDraw(g, t); return; }
  clock(g, t);
  grain(g, t, 0.12);
  letterbox(g, 1);
}
function fallbackDraw(g, t) { paperBG(g); g.fillStyle = 'rgba(20,20,26,0.85)'; g.fillRect(0, 0, W, H); clock(g, Math.max(t, VID_END)); }

export default paperScene({
  id: 'S6', title: 'The Ceiling', cue: 8, memoryStart: 0.42, memoryEnd: 0.5, duration: 8, keepLoops: ['hiss'],
  // never waits on the video (a stuck media load must not cost the cue): it streams in the background, the stills cover until it is ready
  async load(ctx) {
    await loadStills(); try { await document.fonts.load(FONT); } catch (e) {}
    if (!(ctx && ctx.isShot)) { const v = makeVid(); if (v) { try { v.load(); } catch (e) {} } }
  },  setup() { if (vid) { try { vid.pause(); vid.currentTime = 0; } catch (e) {} } },
  dispose() { if (vid) { try { vid.pause(); } catch (e) {} } },
  sfx: [[0.15, 'whoosh', { vol: 0.4, rate: 0.8 }], [0.4, 'riser', { vol: 0.3, rate: 0.8 }], [VID_END, 'impact', { vol: 0.45 }], [VID_END + 0.01, 'flash', { vol: 0.35 }], [VID_END + 0.02, 'tick', { vol: 0.8 }]],
  draw, fallbackDraw,
});
