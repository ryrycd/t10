// scenes/_local/ceiling.js: the real-photo opening (S1 + S2). The plate is OUR photo of Olin 120 on pitch day (Ryan up in the ceiling hatch),
// graded once at load into baked canvases (warm / cool bullet-time / defocused), plus envelopes (the letters that go back in the ceiling)
// that tumble in fake 3D with depth of field (pre-blurred sprites), dust in the light and film grain. Pure functions of t (seeded only).
import { W, H, bake, img, loadImg, clamp, lerp, rngf } from './paper.js';

export const PLATE = 'assets/photos/P06_ceiling/ceiling-plate-2560.jpg';   // ceiling-stunt-photo.jpg cropped to 16:9 (y 900..2601) at 2560x1440
export const PW = 2560, PH = 1440;
export const HATCH = [1397, 677];                                          // the open ceiling hatch, plate px
// Dec 9 v2: the person is cut out (ceiling-faller-cut.png, plate px origin FALLER_AT) and the plate behind him is filled in, so he can wobble and FALL.
// Dec 9 v3 (Jeda): NO cowboy hat. The cut-out has the back of his head painted in, the plate's hatch + ceiling rebuilt behind the brim.
export const EMPTY = 'assets/photos/P06_ceiling/ceiling-plate-empty-2560-v2.jpg', FALLER = 'assets/photos/P06_ceiling/ceiling-faller-cut-nohat.png';
export const FALLER_AT = [1044, 662], PIVOT = [1270, 1480];
export const FACE = 'assets/faces/ryan-crop.png';   // Dec 9 (Ryan): his face on the figure up the ladder
export const loadPlate = () => Promise.all([loadImg(EMPTY, 2600), loadImg(FALLER, 1000), loadImg(FACE, 600).catch(() => null)]);

function vignette(g, w, h, a) {
  const r = g.createRadialGradient(w / 2, h * 0.46, h * 0.25, w / 2, h / 2, w * 0.62);
  r.addColorStop(0, 'rgba(6,5,4,0)'); r.addColorStop(0.55, `rgba(6,5,4,${(a * 0.35).toFixed(2)})`); r.addColorStop(1, `rgba(6,5,4,${a})`);
  g.fillStyle = r; g.fillRect(0, 0, w, h);
}
const PL = {};
const GRADE = {
  warm: 'contrast(1.1) saturate(0.95) brightness(1.06) sepia(0.06)',
  cool: 'grayscale(0.6) contrast(1.22) brightness(0.95)',
  blur: 'blur(12px) grayscale(0.45) contrast(1.1) brightness(0.92)',
};
export function plate(kind) {
  if (PL[kind]) return PL[kind];
  const im = img(EMPTY); if (!im || !im.width) return null;
  PL[kind] = bake(PW, PH, g => {
    g.filter = GRADE[kind]; g.drawImage(im, -30, -18, PW + 60, PH + 36); g.filter = 'none';
    if (kind === 'warm') {                                     // a little warm light pouring out of the hatch, cool shadows
      g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(30,70,90,0.18)'; g.fillRect(0, 0, PW, PH); g.globalCompositeOperation = 'source-over';
    }
    vignette(g, PW, PH, kind === 'warm' ? 0.42 : 0.6);
  });
  return PL[kind];
}

const FL = {};
export function faller(kind) {                       // the cut-out person, graded exactly like the plate
  if (FL[kind]) return FL[kind]; const im = img(FALLER); if (!im || !im.width) return null;
  FL[kind] = bake(im.width, im.height, g => { g.filter = GRADE[kind]; g.drawImage(im, 0, 0);
    try { const f = img(FACE); if (f && f.width) { g.save(); const fw = 158, fh = fw * f.height / f.width; g.translate(247, 112); g.rotate(-0.06); g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 14; g.shadowOffsetY = 4; g.drawImage(f, -fw / 2, -fh / 2, fw, fh); g.restore(); } } catch (e) {}
    g.filter = 'none'; });
  return FL[kind];
}
// draw him in PLATE space (inside camera()), rotated by ang about PIVOT (his feet) and moved by (dx, dy); blur = motion-smear copies
export function drawFaller(g, kind, ang, dx, dy, a = 1, smear = 0) {
  const c = faller(kind); if (!c || a <= 0) return;
  const n = smear > 0.02 ? 4 : 1;
  for (let i = n - 1; i >= 0; i--) { g.save(); g.globalAlpha = a * (i === 0 ? 1 : 0.22); g.translate(PIVOT[0] + dx, PIVOT[1] + dy - i * smear * 70); g.rotate(ang - i * smear * 0.06);
    g.drawImage(c, FALLER_AT[0] - PIVOT[0], FALLER_AT[1] - PIVOT[1]); g.restore(); }
}
// camera over the plate: zoom z (1 = plate fills the frame), focus (cx, cy) in plate px, handheld {x, y, r}. Draw the plate after this.
export function camera(g, z, cx, cy, hh = { x: 0, y: 0, r: 0 }, free = false) {
  const base = (W / PW) * z, hw = W / 2 / base, hv = H / 2 / base;
  if (!free) { cx = clamp(cx, hw, PW - hw); cy = clamp(cy, hv, PH - hv); }
  g.translate(W / 2 + hh.x, H / 2 + hh.y); if (hh.r) g.rotate(hh.r); g.scale(base, base); g.translate(-cx, -cy);
  return { base, cx, cy, hh };
}
export const toScreen = (cam, px, py) => [W / 2 + cam.hh.x + (px - cam.cx) * cam.base, H / 2 + cam.hh.y + (py - cam.cy) * cam.base];

let GLOW = null;
export function glow(g, x, y, r, a) {
  if (a <= 0.003) return;
  if (!GLOW) GLOW = bake(512, 512, b => { const q = b.createRadialGradient(256, 256, 0, 256, 256, 256); q.addColorStop(0, 'rgba(255,214,150,1)'); q.addColorStop(0.35, 'rgba(255,170,90,0.45)'); q.addColorStop(1, 'rgba(255,140,60,0)'); b.fillStyle = q; b.fillRect(0, 0, 512, 512); });
  g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = clamp(a); g.drawImage(GLOW, x - r, y - r, r * 2, r * 2); g.restore();
}

// ------------------------------------------------------------------ envelopes
const PAPER = ['#F3EAD7', '#E9D9BC', '#F8F3EA', '#DFC59B'];
const STAMP = ['#FF5A3C', '#2FB8A6', '#FFC93C', '#6C5CE7'];
const EW = 300, EH = 196, PAD = 44;
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const EV = {};
export function envSprite(v, back, blur) {
  const key = v + (back ? 'b' : 'f') + blur; if (EV[key]) return EV[key];
  return (EV[key] = bake(EW + PAD * 2, EH + PAD * 2, g => {
    if (blur) g.filter = `blur(${blur}px)`;
    g.translate(PAD, PAD);
    g.shadowColor = 'rgba(25,16,8,0.38)'; g.shadowBlur = 16; g.shadowOffsetY = 7;
    g.fillStyle = PAPER[v]; rr(g, 0, 0, EW, EH, 7); g.fill(); g.shadowColor = 'transparent';
    const sh = g.createLinearGradient(0, 0, EW, EH); sh.addColorStop(0, 'rgba(255,255,255,0.42)'); sh.addColorStop(0.6, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(110,80,40,0.2)');
    g.fillStyle = sh; rr(g, 0, 0, EW, EH, 7); g.fill();
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (back) {                                                 // flap side + wax seal
      g.fillStyle = 'rgba(120,88,48,0.1)'; g.beginPath(); g.moveTo(3, 5); g.lineTo(EW / 2, EH * 0.6); g.lineTo(EW - 3, 5); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(105,75,40,0.38)'; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(3, 5); g.lineTo(EW / 2, EH * 0.6); g.lineTo(EW - 3, 5); g.stroke();
      g.beginPath(); g.moveTo(4, EH - 4); g.lineTo(EW * 0.4, EH * 0.52); g.moveTo(EW - 4, EH - 4); g.lineTo(EW * 0.6, EH * 0.52); g.stroke();
      const sx = EW / 2, sy = EH * 0.6;
      g.fillStyle = '#B83A26'; g.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, r = 25 + (i % 2) * 3; g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } g.closePath(); g.fill();
      g.strokeStyle = '#7E2214'; g.lineWidth = 3; g.beginPath(); g.arc(sx, sy, 15, 0, 6.2832); g.stroke();
      g.fillStyle = 'rgba(255,190,170,0.5)'; g.beginPath(); g.ellipse(sx - 8, sy - 9, 7, 4, -0.6, 0, 6.2832); g.fill();
    } else {                                                    // address side: stamp + handwriting scribble (no readable words)
      g.fillStyle = '#FFFDF7'; g.fillRect(EW - 76, 16, 58, 68);
      g.fillStyle = STAMP[v]; g.fillRect(EW - 70, 22, 46, 56);
      g.strokeStyle = 'rgba(20,20,26,0.45)'; g.lineWidth = 2; g.beginPath(); g.arc(EW - 84, 52, 24, 0, 6.2832); g.stroke();
      for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(EW - 120, 40 + k * 9); for (let x = 0; x < 70; x += 6) g.lineTo(EW - 120 + x, 40 + k * 9 + Math.sin(x * 0.3) * 3); g.stroke(); }
      g.strokeStyle = 'rgba(28,30,52,0.72)'; g.lineWidth = 3.2; const r = rngf(11 + v);
      [[96, 108, 150], [96, 136, 120], [96, 162, 136]].forEach(([x0, y0, len]) => { g.beginPath(); g.moveTo(x0, y0);
        for (let x = 0; x <= len; x += 5) g.lineTo(x0 + x, y0 + Math.sin(x * 0.42 + r() * 2) * 5 * (0.6 + r() * 0.5) - (x % 35 < 6 ? 5 : 0)); g.stroke(); });
    }
  }));
}
export function warmEnvelopes() { for (let v = 0; v < 4; v++) for (const b of [false, true]) for (const bl of [0, 4, 11]) envSprite(v, b, bl); }
// one envelope: e = { x, y, s (1 = 300 px wide), rot, spin (turn about its vertical axis), tilt, v, a }
export function drawEnv(g, e) {
  if (e.a <= 0.01 || e.s <= 0.01) return;
  const cs = Math.cos(e.spin), back = cs < 0, sx = Math.max(0.06, Math.abs(cs));
  const bl = e.s > 1.7 ? 11 : e.s > 0.95 ? 4 : 0;
  const c = envSprite(e.v, back, bl);
  g.save(); g.globalAlpha = clamp(e.a); g.translate(e.x, e.y); g.rotate(e.rot);
  g.scale(e.s * sx, e.s * (0.8 + 0.2 * Math.cos(e.tilt || 0))); g.drawImage(c, -c.width / 2, -c.height / 2); g.restore();
}

// ------------------------------------------------------------------ air + film
export function dust(g, t, n, a, seed = 3) {
  if (a <= 0.01) return; const r = rngf(seed);
  g.save(); g.fillStyle = '#FFE9C8';
  for (let i = 0; i < n; i++) {
    const x0 = r() * W, y0 = r() * H, sp = 8 + r() * 22, ph = r() * 6.28, sz = 1.2 + r() * 2.6;
    const x = (x0 + Math.sin(t * 0.3 + ph) * 40 + t * sp * 0.4) % W, y = (y0 - t * sp + H * 4) % H;
    g.globalAlpha = a * (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 1.7 + ph))); g.beginPath(); g.arc(x, y, sz, 0, 6.2832); g.fill();
  }
  g.restore();
}
let GR = null, GP = null, GG = null;
export function grain(g, t, a) {
  if (!GR) GR = bake(256, 256, b => { const d = b.createImageData(256, 256), r = rngf(5); for (let i = 0; i < d.data.length; i += 4) { const v = 70 + r() * 115; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } b.putImageData(d, 0, 0); });
  if (GG !== g) { GP = g.createPattern(GR, 'repeat'); GG = g; }
  const n = Math.floor(t * 12), ox = (n * 97) % 256, oy = (n * 61) % 256;
  g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = a; g.translate(-ox, -oy); g.fillStyle = GP; g.fillRect(0, 0, W + 256, H + 256); g.restore();
}
export function letterbox(g, k) {           // thin cinematic bars
  if (k <= 0) return; const b = 64 * k; g.fillStyle = '#050505'; g.fillRect(0, 0, W, b); g.fillRect(0, H - b, W, b);
}
export { lerp };
