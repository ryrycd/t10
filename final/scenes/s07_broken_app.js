// s07_broken_app.js: S7 "Broken App" (cue 10, ~7 s, M 60 -> 66). v3 paper-cut collage.
// On "Look he doesn't even remember...": a paper phone on a paper executive desk plays a vertical video app ("TikTok for CEOs", drawn as
// paper shapes, no text). It glitches (sliced screen on twos), paper cracks race across the glass, red marker bugs crawl on it.
// Then a faceless paper hand rises with a thumbs-up and a lime LOVED IT stamp slams over the cracks (the ONE text); paper hearts pop.
// No likeness of Reiss, no nameplate. P07 develops in the HUD at 4.8 s (engine).
import { paperScene, C, W, H, E, seg, lerp, clamp, rngf, paperBG, paperLayer, drawLayer, tornBand, tornRect, tornPath, halftone, cached, bake,
  put, titleCard, jitter, onTwos, path, grain, shade, roundPts, heart, star, tape, roundRect, coverDraw, img, loadImg } from './_local/paper.js';
const EDIFY = 'P07_reiss/edify-dragon-cam.jpg';     // Dec 9: the real Edify app the team showed (screenshot Jeda sent), instead of a drawn video app

const PX = 800, PY = 485, PW = 440, PH = 800;          // phone centre + body size
const SW = 380, SH = 700, SX0 = -SW / 2, SY0 = -SH / 2 + 8;   // screen (phone-local)
const GLITCH_AT = 0.95, CRACK_AT = 1.3, BUGS = [1.6, 2.0, 2.4], HAND_AT = 3.0, STAMP_AT = 3.9;
const SKIN = '#E8B994', HX = 1300, HY = 690;           // thumbs-up hand rest position (hand centre)

function layers() {
  return cached('s7-layers', () => {
    const L = {};
    // Dec 9 v2: a layered NIGHT CITY office (like the Sarasota boat scene's depth) instead of the flat teal wall
    L.sky = bake(W + 200, 820, b => { const gr = b.createLinearGradient(0, 0, 0, 820); gr.addColorStop(0, '#120E2E'); gr.addColorStop(0.55, '#2C2266'); gr.addColorStop(0.85, '#6B3E8A'); gr.addColorStop(1, '#E0607A'); b.fillStyle = gr; b.fillRect(0, 0, W + 200, 820);
      const r = rngf(77); b.fillStyle = '#FFF4CF'; for (let i = 0; i < 70; i++) { b.globalAlpha = 0.3 + r() * 0.6; b.beginPath(); b.arc(r() * (W + 200), r() * 420, 1 + r() * 2.2, 0, 6.2832); b.fill(); } b.globalAlpha = 1;
      b.fillStyle = '#FFF4CF'; b.shadowColor = 'rgba(255,240,200,0.8)'; b.shadowBlur = 50; b.beginPath(); b.arc(260, 170, 70, 0, 6.2832); b.fill(); b.shadowBlur = 0; b.fillStyle = '#F1E3B8'; b.beginPath(); b.arc(240, 160, 16, 0, 6.2832); b.arc(285, 195, 10, 0, 6.2832); b.fill(); });
    L.city = [['#3B2F80', 380, 78, 0.5], ['#2A2163', 470, 79, 0.75], ['#1A1442', 560, 80, 1]].map(([col, top, seed, lit]) => bake(W + 300, 820, b => {
      const r = rngf(seed); let x = -40;
      while (x < W + 300) { const w = 70 + r() * 150, h = (820 - top) * (0.35 + r() * 0.65) + (r() < 0.15 ? 120 : 0), y = 820 - h;
        b.fillStyle = col; b.shadowColor = 'rgba(0,0,0,0.35)'; b.shadowBlur = 10; b.fillRect(x, y, w, h); b.shadowBlur = 0;
        if (r() < 0.3) b.fillRect(x + w * 0.45, y - 40, 5, 40);
        for (let wy = y + 16; wy < 800; wy += 26) for (let wx = x + 10; wx < x + w - 14; wx += 20) if (r() < 0.32 * lit) { b.fillStyle = r() < 0.7 ? 'rgba(255,214,120,0.85)' : 'rgba(255,253,240,0.8)'; b.fillRect(wx, wy, 9, 13); }
        x += w + 4 + r() * 16; } }));
    L.mullion = bake(W + 200, 820, b => { b.fillStyle = '#0E0B22'; b.shadowColor = 'rgba(0,0,0,0.5)'; b.shadowBlur = 16; for (const x of [40, 620, 1200, 1780]) b.fillRect(x, 0, 34, 820); b.fillRect(0, 300, W + 200, 22); b.fillRect(0, 0, W + 200, 30); });    L.wall = paperLayer(C.teal, tornRect(-60, -60, W + 120, 900, 4, 71, 16, [false, false, true, false]), { shadow: false, halftone: { gap: 26, r: 7, depth: 320, color: shade(C.teal, -0.14) } });
    L.strip = paperLayer(C.mustard, tornBand(640, 800, { seed: 34, jag: 6, wave: 8, botTorn: true }), { halftone: { gap: 20, r: 5, depth: 60, color: shade(C.mustard, -0.15) } });
    L.desk = paperLayer(C.kraft, tornBand(770, H + 60, { seed: 31, jag: 6, wave: 5 }), { halftone: { gap: 20, r: 5.5, depth: 90, color: shade(C.kraft, -0.2) } });
    L.deskFront = paperLayer(shade(C.kraft, -0.18), tornBand(930, H + 60, { seed: 32, jag: 5, wave: 4 }), {});
    L.body = paperLayer(C.violet, tornPath(roundPts(PX - PW / 2, PY - PH / 2, PW, PH, 62), 1.6, 33, 10), { shadow: [10, 16, 24, 0.42], halftone: { gap: 18, r: 4, depth: 120, color: shade(C.violet, -0.18) } });
    L.stand = paperLayer(shade(C.violet, -0.3), tornRect(PX - 130, PY + PH / 2 - 30, 260, 70, 3, 36, 10), {});
    // left props: a potted plant and a stack of books
    L.pot = paperLayer(C.coral, tornPath([[180, 720], [330, 720], [310, 860], [200, 860]], 3, 41, 10), { halftone: { gap: 16, r: 4, depth: 60 } });
    L.leaves = bake(360, 420, g => {
      const r = rngf(42);
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (i - 4) * 0.28 + (r() - 0.5) * 0.15, l = 170 + r() * 120, w = 34 + r() * 12;
        g.save(); g.translate(180, 410); g.rotate(a + Math.PI / 2);
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w, -l * 0.5, 0, -l); g.quadraticCurveTo(-w, -l * 0.5, 0, 0);
        g.shadowColor = 'rgba(50,30,10,0.3)'; g.shadowBlur = 8; g.shadowOffsetY = 4; g.fillStyle = i % 2 ? C.lime : shade(C.lime, -0.18); g.fill();
        g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(255,253,245,0.55)'; g.lineWidth = 3; g.stroke();
        g.beginPath(); g.moveTo(0, -8); g.lineTo(0, -l * 0.85); g.strokeStyle = 'rgba(20,20,26,0.25)'; g.lineWidth = 3; g.stroke();
        g.restore();
      }
    });
    L.books = [
      paperLayer(C.bubble, tornRect(390, 830, 250, 56, 2.5, 43, 10), {}),
      paperLayer(C.sky, tornRect(410, 776, 220, 56, 2.5, 44, 10), {}),
      paperLayer(C.mustard, tornRect(398, 726, 236, 52, 2.5, 45, 10), {}),
    ];
    // right prop: a coffee mug
    L.mug = paperLayer(C.coral, tornPath(roundPts(430, 578, 120, 150, 18), 2, 46, 10), { halftone: { gap: 16, r: 4, depth: 70 } });
    L.mugBand = paperLayer(C.white, tornRect(430, 628, 120, 30, 2, 47, 10), { shadow: false });
    L.stamp = titleCard('LOVED IT', { size: 170, paper: C.lime, color: C.ink });
    return L;
  });
}

// the app on the phone: a vertical paper video (no words): mustard feed, coral video card with a play button, right rail of icons, caption scribbles
function screenUI() {
  return cached('s7-screen', () => bake(SW, SH, g => {
    g.fillStyle = C.mustard; g.fillRect(0, 0, SW, SH);
    halftone(g, 0, 0, SW, SH, shade(C.mustard, -0.14), { gap: 18, r: 5, yFrom: SH, depth: 260, dir: -1, alpha: 0.55 });
    const ed = img(EDIFY);
    if (ed) {   // the real app screen, full-bleed like a vertical video, with the app's own rail of icons on top
      coverDraw(g, ed, 0, 0, SW, SH, { fx: 0.3, fy: 0.5 });
      const gr = g.createLinearGradient(0, SH * 0.6, 0, SH); gr.addColorStop(0, 'rgba(20,20,26,0)'); gr.addColorStop(1, 'rgba(20,20,26,0.55)'); g.fillStyle = gr; g.fillRect(0, SH * 0.6, SW, SH * 0.4);
      heart(g, SW - 52, 520, 26, C.white);
      g.fillStyle = C.white; g.beginPath(); g.ellipse(SW - 52, 580, 24, 19, 0, 0, 6.2832); g.fill(); g.beginPath(); g.moveTo(SW - 64, 594); g.lineTo(SW - 74, 610); g.lineTo(SW - 52, 598); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(24, SH - 36, SW - 48, 9); g.fillStyle = C.coral; g.fillRect(24, SH - 36, (SW - 48) * 0.38, 9);
      g.fillStyle = C.ink; g.beginPath(); g.arc(SW / 2, 26, 9, 0, 6.2832); g.fill();
      return;
    }
    const blob = tornPath(roundPts(26, 110, SW - 52, 340, 36), 3, 51, 10);
    g.save(); g.shadowColor = 'rgba(60,35,15,0.32)'; g.shadowBlur = 10; g.shadowOffsetX = 3; g.shadowOffsetY = 6; path(g, blob); g.fillStyle = C.coral; g.fill(); g.restore();
    g.save(); path(g, blob); g.clip(); halftone(g, 26, 110, SW - 26, 450, shade(C.coral, -0.15), { gap: 18, r: 5, yFrom: 110, depth: 180, alpha: 0.5 }); g.restore();
    g.save(); g.shadowColor = 'rgba(60,35,15,0.3)'; g.shadowBlur = 6; g.shadowOffsetY = 3; g.fillStyle = C.white;
    g.beginPath(); g.moveTo(SW / 2 - 42, 222); g.lineTo(SW / 2 - 42, 338); g.lineTo(SW / 2 + 58, 280); g.closePath(); g.fill(); g.restore();
    // right rail: heart, speech bubble, share arrow (white paper)
    heart(g, SW - 52, 520, 26, C.white);
    g.fillStyle = C.white; g.beginPath(); g.ellipse(SW - 52, 580, 24, 19, 0, 0, 6.2832); g.fill(); g.beginPath(); g.moveTo(SW - 64, 594); g.lineTo(SW - 74, 610); g.lineTo(SW - 52, 598); g.fill();
    g.beginPath(); g.moveTo(SW - 76, 650); g.lineTo(SW - 46, 626); g.lineTo(SW - 46, 640); g.quadraticCurveTo(SW - 26, 642, SW - 24, 664); g.quadraticCurveTo(SW - 34, 652, SW - 46, 654); g.lineTo(SW - 46, 668); g.closePath(); g.fill();
    // little round "channel" badge + caption scribbles
    g.fillStyle = C.violet; g.beginPath(); g.arc(52, 520, 26, 0, 6.2832); g.fill(); g.strokeStyle = C.white; g.lineWidth = 4; g.stroke();
    g.strokeStyle = C.ink; g.lineCap = 'round'; g.lineWidth = 11;
    for (const [y, w] of [[580, 210], [618, 150]]) { g.beginPath(); g.moveTo(30, y); for (let x = 30; x < 30 + w; x += 14) g.lineTo(x + 14, y + ((x / 14) % 2 ? 3 : -3)); g.stroke(); }
    g.fillStyle = 'rgba(20,20,26,0.22)'; g.fillRect(24, SH - 36, SW - 48, 9); g.fillStyle = C.coral; g.fillRect(24, SH - 36, (SW - 48) * 0.38, 9);
    g.fillStyle = C.ink; g.beginPath(); g.arc(SW / 2, 26, 9, 0, 6.2832); g.fill();
    grain(g, 0.12, 0, 0, SW, SH);
  }));
}

// glass cracks: seeded polylines radiating from the impact point (phone-local), revealed by k 0..1
function crackSet() {
  return cached('s7-cracks', () => {
    const r = rngf(707), out = [], ox = 70, oy = -150;
    for (let i = 0; i < 12; i++) {
      let ang = i / 12 * 6.2832 + (r() - 0.5) * 0.4, x = ox, y = oy; const pts = [[x, y]], n = 7 + ((r() * 5) | 0);
      for (let k = 0; k < n; k++) { ang += (r() - 0.5) * 0.7; const l = 34 + r() * 52; x += Math.cos(ang) * l; y += Math.sin(ang) * l; pts.push([x, y]); }
      out.push(pts);
      if (r() < 0.75) { const j = 2 + ((r() * 3) | 0); let [bx, bby] = pts[j], ba = ang + (r() < 0.5 ? 1 : -1) * (0.8 + r() * 0.6); const bp = [[bx, bby]];
        for (let k = 0; k < 4; k++) { ba += (r() - 0.5) * 0.6; const l = 26 + r() * 34; bx += Math.cos(ba) * l; bby += Math.sin(ba) * l; bp.push([bx, bby]); } out.push(bp); }
    }
    const ring = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.2832, rr = 46 + r() * 16; ring.push([ox + Math.cos(a) * rr, oy + Math.sin(a) * rr]); } out.push(ring);
    return out;
  });
}
function drawCracks(g, k) {
  if (k <= 0) return;
  const set = crackSet();
  for (const pass of [0, 1]) {
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = pass ? 'rgba(255,253,247,0.95)' : 'rgba(20,20,26,0.55)'; g.lineWidth = pass ? 4 : 8;
    for (const pts of set) {
      const n = pts.length - 1, upto = k * n; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i <= n; i++) { if (i - 1 > upto) break; const f = clamp(upto - (i - 1)); g.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)); }
      g.stroke();
    }
    g.restore();
  }
  // shattered splinters at the impact
  g.save(); g.fillStyle = 'rgba(255,253,247,0.85)'; const r = rngf(9);
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = 8 + r() * 30; g.beginPath(); g.moveTo(70 + Math.cos(a) * d, -150 + Math.sin(a) * d); g.lineTo(70 + Math.cos(a + 0.3) * (d + 18), -150 + Math.sin(a + 0.3) * (d + 18)); g.lineTo(70 + Math.cos(a + 0.5) * d, -150 + Math.sin(a + 0.5) * d); g.closePath(); g.fill(); }
  g.restore();
}

// a red marker bug (coral paper body, ink legs), legs wiggle on twos
function bug(g, x, y, s, rot, tb, seed) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  const w = Math.sin(tb * 30 + seed) > 0 ? 1 : -1;
  g.strokeStyle = C.ink; g.lineCap = 'round'; g.lineWidth = 6;
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
    const yy = -14 + i * 16, sw = (i % 2 ? w : -w) * 7;
    g.beginPath(); g.moveTo(sd * 14, yy); g.lineTo(sd * 36, yy - 8 + sw); g.lineTo(sd * 46, yy + 6 + sw); g.stroke();
  }
  g.beginPath(); g.moveTo(-6, -34); g.quadraticCurveTo(-14, -52, -24, -56); g.moveTo(6, -34); g.quadraticCurveTo(14, -52, 24, -56); g.stroke();
  g.shadowColor = 'rgba(50,30,10,0.35)'; g.shadowBlur = 6; g.shadowOffsetY = 3;
  g.fillStyle = C.coral; g.beginPath(); g.ellipse(0, 4, 22, 30, 0, 0, 6.2832); g.fill(); g.shadowColor = 'transparent';
  g.lineWidth = 5; g.stroke();
  g.fillStyle = C.ink; g.beginPath(); g.arc(0, -28, 13, 0, 6.2832); g.fill();
  g.strokeStyle = C.ink; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -22); g.lineTo(0, 32); g.stroke();
  g.fillStyle = C.ink; for (const [dx, dy] of [[-10, -2], [10, 8], [-9, 18]]) { g.beginPath(); g.arc(dx, dy, 4.5, 0, 6.2832); g.fill(); }
  g.restore();
}
// red marker scribble ring around a bug
function scribbleRing(g, x, y, rad, k, seed) {
  if (k <= 0) return; const r = rngf(seed); g.save(); g.strokeStyle = C.coral; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath();
  const n = 40, turns = 1.25, a0 = r() * 6.28;
  for (let i = 0; i <= n * k; i++) { const a = a0 + i / n * turns * 6.2832, rr = rad * (1 + 0.12 * Math.sin(i * 0.9 + seed)); const px = x + Math.cos(a) * rr * 1.1, py = y + Math.sin(a) * rr * 0.9; i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.stroke(); g.restore();
}

// the faceless thumbs-up hand + sleeve (baked, hand centre at (130, 150) in the canvas)
function handCanvas() {
  return cached('s7-hand', () => bake(280, 760, g => {
    const sh = (fn) => { g.save(); g.shadowColor = 'rgba(50,30,10,0.35)'; g.shadowBlur = 12; g.shadowOffsetX = 4; g.shadowOffsetY = 7; fn(); g.restore(); };
    const rim = () => { g.strokeStyle = 'rgba(255,253,245,0.6)'; g.lineWidth = 3; g.stroke(); };
    // sleeve (coral suit cuff + white shirt cuff)
    sh(() => { path(g, tornRect(62, 250, 150, 520, 2.5, 61, 12)); g.fillStyle = C.violet; g.fill(); }); path(g, tornRect(62, 250, 150, 520, 2.5, 61, 12)); rim();
    g.save(); path(g, tornRect(62, 250, 150, 520, 2.5, 61, 12)); g.clip(); halftone(g, 62, 250, 212, 770, shade(C.violet, -0.2), { gap: 16, r: 4, yFrom: 250, depth: 200, alpha: 0.5 }); grain(g, 0.14, 62, 250, 150, 520); g.restore();
    sh(() => { path(g, tornRect(56, 214, 162, 54, 2, 62, 10)); g.fillStyle = C.white; g.fill(); });
    // fist
    sh(() => { roundRect(g, 40, 92, 190, 140, 44); g.fillStyle = SKIN; g.fill(); }); roundRect(g, 40, 92, 190, 140, 44); rim();
    // thumb pointing up
    sh(() => { roundRect(g, 52, -2, 66, 150, 32); g.fillStyle = SKIN; g.fill(); }); roundRect(g, 52, -2, 66, 150, 32); rim();
    g.fillStyle = 'rgba(255,240,225,0.7)'; roundRect(g, 66, 10, 30, 24, 10); g.fill();           // thumbnail
    // finger creases
    g.strokeStyle = 'rgba(120,70,40,0.55)'; g.lineWidth = 5; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(130 + i * 0, 124 + i * 30); g.quadraticCurveTo(180, 120 + i * 30, 222, 128 + i * 30); g.stroke(); }
    g.save(); roundRect(g, 40, 92, 190, 140, 44); g.clip(); grain(g, 0.12, 40, 92, 190, 140); g.restore();
  }));
}

// one frame of the whole picture; `final` = draw the settled end state (used by the fallback)
function scene(g, t, ctx, final) {
  const L = layers(), tb = onTwos(t);
  paperBG(g);
  // camera: slow push-in + gentle drift; impact shakes
  const push = 1 + 0.035 * E.inOut(clamp(t / 7)), drift = Math.sin(t * 0.45) * 10;
  const kS = t - STAMP_AT, kC = t - CRACK_AT;
  let [sx, sy] = [0, 0];
  if (!final) {
    if (kC > 0 && kC < 0.5) { const j = jitter(t, 16 * (1 - kC / 0.5), 3, 24); sx += j[0]; sy += j[1]; }
    if (kS > 0 && kS < 0.6) { const j = jitter(t, 22 * (1 - kS / 0.6), 5, 24); sx += j[0]; sy += j[1]; }
  }
  g.save(); g.translate(PX, PY); g.scale(push, push); g.translate(-PX + sx, -PY + sy);
  g.drawImage(L.sky, -100 + drift * 0.1, -40);
  L.city.forEach((c, i) => g.drawImage(c, -150 + drift * (0.15 + i * 0.12) - Math.sin(t * 0.05) * 10 * i, -40));
  g.drawImage(L.mullion, -100 + drift * 0.5, -40);
  drawLayer(g, L.desk, drift * 0.7, 0);
  { const lg = g.createRadialGradient(PX, 820, 40, PX, 820, 760); lg.addColorStop(0, 'rgba(255,200,120,0.32)'); lg.addColorStop(1, 'rgba(255,200,120,0)'); g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = lg; g.fillRect(PX - 760, 60, 1520, 1020); g.restore(); }
  // left props
  g.drawImage(L.leaves, 75 + drift * 0.75, 340 + Math.sin(t * 1.3) * 2);
  drawLayer(g, L.pot, drift * 0.75, 0);
  for (const b of L.books) drawLayer(g, b, drift * 0.75, 0);
  // the phone (slides up at the start)
  const inK = final ? 1 : E.outBack(clamp(t / 0.5), 1.2), py = lerp(H + 200, 0, inK);
  const gk = final ? 0 : seg(t, GLITCH_AT, GLITCH_AT + 0.4) * (1 - seg(t, STAMP_AT - 0.05, STAMP_AT + 0.08));
  const gj = gk > 0 ? jitter(tb, 8 * gk, 11, 12) : [0, 0];
  g.save(); g.translate(PX + drift + gj[0], PY + py + gj[1]); g.rotate(-0.025);
  drawLayer(g, L.stand, -PX, -PY);
  drawLayer(g, L.body, -PX, -PY);
  g.save(); roundRect(g, SX0, SY0, SW, SH, 34); g.clip();
  const scr = screenUI();
  if (gk > 0.02) {
    const r = rngf(Math.floor(t * 12) + 5), n = 12;
    for (let i = 0; i < n; i++) { const y0 = i * SH / n, h = SH / n + 1, off = r() < 0.55 ? (r() - 0.5) * 120 * gk : 0; g.drawImage(scr, 0, y0, SW, h, SX0 + off, SY0 + y0, SW, h); }
    for (let i = 0; i < 4; i++) { const y = r() * SH, h = 14 + r() * 50; g.fillStyle = r() < 0.5 ? 'rgba(255,90,60,0.45)' : 'rgba(47,184,166,0.45)'; g.fillRect(SX0, SY0 + y, SW, h * gk); }
    if (r() < 0.3) { g.fillStyle = `rgba(20,20,26,${(0.25 * gk).toFixed(3)})`; g.fillRect(SX0, SY0, SW, SH); }
  } else g.drawImage(scr, SX0, SY0);
  // bugs crawl on the glass
  const BP = [[-95, -255, 0.5], [105, 205, -2.4], [-85, 250, 1.9]];
  BUGS.forEach((b0, i) => {
    const k = final ? 9 : t - b0; if (k < 0) return;
    const gone = final ? 1 : seg(t, STAMP_AT + 0.05, STAMP_AT + 0.35); if (gone >= 1) return;
    const [bx, byy, a] = BP[i], kk = onTwos(Math.max(0, k)), mv = Math.min(kk, 1.6) * 22;
    const s = E.pop(k, 2.4, 6) * (1 - gone) * 1.15;
    scribbleRing(g, bx, byy, 62, (1 - gone) * clamp((k - 0.15) / 0.3), 20 + i);
    bug(g, bx + Math.sin(a) * mv, byy - Math.cos(a) * mv, s, a, tb, i * 3);
  });
  // cracks + glass shine
  drawCracks(g, final ? 1 : E.out(clamp(kC / 0.55)));
  g.save(); g.globalAlpha = 0.22; g.fillStyle = C.white; g.beginPath(); g.moveTo(SX0 + 40, SY0); g.lineTo(SX0 + 130, SY0); g.lineTo(SX0 - 20, SY0 + SH * 0.55); g.lineTo(SX0 - 110, SY0 + SH * 0.55); g.closePath(); g.fill(); g.restore();
  g.restore();
  g.restore();
  // right prop: mug (in front of the desk)
  drawLayer(g, L.mug, drift * 0.8, 0); drawLayer(g, L.mugBand, drift * 0.8, 0);
  g.save(); g.strokeStyle = C.coral; g.lineWidth = 16; g.beginPath(); g.arc(430 + drift * 0.8, 653, 36, Math.PI * 0.5, Math.PI * 1.5); g.stroke(); g.restore();
  g.save(); g.strokeStyle = 'rgba(255,253,247,0.75)'; g.lineWidth = 6; g.lineCap = 'round';
  for (let i = 0; i < 2; i++) { const x = 470 + i * 40 + drift * 0.8, ph = tb * 3 + i; g.beginPath(); g.moveTo(x, 558); g.bezierCurveTo(x - 20, 528 + Math.sin(ph) * 6, x + 20, 498, x, 468 + Math.sin(ph + 1) * 6); g.stroke(); }
  g.restore();
  drawLayer(g, L.deskFront, drift * 0.9, 0);
  // Dec 9 v2: no cartoon hand. A live-stream stream of likes pours up out of the phone (like a CEO's live video going off)
  const hk = final ? 9 : t - HAND_AT;
  if (hk > 0) {
    const r0 = rngf(515), N = 44, P = 3.4;
    for (let i = 0; i < N; i++) {
      const sx0 = r0(), sw0 = r0(), sz0 = r0(), cl = i % 4, start = i * 0.08; if (hk < start) continue;
      const age = ((hk - start) % P), x = PX + 150 + drift + sx0 * 40 + Math.sin(age * 2.2 + i) * 34 + age * (40 + sw0 * 120), y = PY + 300 - age * (230 + sz0 * 90);
      const sz = (26 + sz0 * 26) * clamp(E.pop(age, 2.2, 6), 0, 1.3), a = clamp((P - age) / 0.9);
      g.save(); g.globalAlpha = a; heart(g, x, y, sz, [C.coral, C.bubble, C.white, C.mustard][cl], Math.sin(age * 3 + i) * 0.2); g.restore();
    }
    if (kS > 0 && kS < 0.6 && !final) { const a = 1 - kS / 0.6; for (let j = 0; j < 8; j++) { const an = j / 8 * 6.28 + 0.4; star(g, PX + 30 + Math.cos(an) * (160 + kS * 320), PY + Math.sin(an) * (140 + kS * 260), 22 * a, [C.mustard, C.white, C.bubble][j % 3], kS * 5); } }
  }
  // LOVED IT stamp slams over the cracks
  if (kS >= 0 || final) {
    const k = final ? 9 : kS, s = lerp(2.4, 1, E.out(clamp(k / 0.16))), a = clamp(k / 0.05);
    put(g, L.stamp, PX + 30 + drift, PY + 10, { rot: -0.13, s, alpha: a });
    if (k > 0.3) { tape(g, PX - 300 + drift, PY - 100, -0.75, 140, 40, { seed: 5 }); tape(g, PX + 330 + drift, PY - 150, 0.6, 140, 40, { seed: 6 }); }
  }
  g.restore();
  // hearts pop out from behind the stamp and float
  const hs0 = final ? 0 : t - (STAMP_AT + 0.12);
  if (hs0 > 0 || final) {
    const r = rngf(404);
    for (let i = 0; i < 13; i++) {
      const d = i * 0.07, k = final ? 9 : hs0 - d; const an = r() * 6.28, dist = 260 + r() * 260, sz = 30 + r() * 26, col = [C.coral, C.bubble, C.white, C.coral][i % 4], spin = (r() - 0.5) * 0.6;
      if (k < 0) continue;
      let tx = PX + Math.cos(an) * dist * 1.35, ty = PY + Math.sin(an) * dist * 0.85 - 60;
      if (tx > 1400 && ty > 230) tx = 1400 - (tx - 1400) * 0.3;          // keep out of the Polaroid wall corner
      tx = clamp(tx, 70, 1850); ty = clamp(ty, 70, 1000);
      const fly = E.out(clamp(k / 0.7)), x = lerp(PX + 20, tx, fly) + Math.sin(t * 1.4 + i) * 10, y = lerp(PY, ty, fly) + Math.cos(t * 1.7 + i * 2) * 10;
      heart(g, x, y, sz * clamp(E.pop(k, 2.2, 6), 0, 1.4), col, spin + Math.sin(onTwos(t) * 3 + i) * 0.08);
    }
  }
  // impact flash
  if (!final && kS > 0 && kS < 0.25) { g.fillStyle = `rgba(255,253,247,${(0.55 * (1 - kS / 0.25)).toFixed(3)})`; g.fillRect(0, 0, W, H); }
}

function draw(g, t, ctx) { scene(g, t, ctx, false); }
function fallbackDraw(g, t, ctx) {
  const L = layers(); paperBG(g); drawLayer(g, L.wall); drawLayer(g, L.strip); drawLayer(g, L.desk);
  drawLayer(g, L.body); g.drawImage(screenUI(), PX + SX0, PY + SY0); drawLayer(g, L.deskFront);
  put(g, L.stamp, PX + 30, PY + 10, { rot: -0.13 });
  for (let i = 0; i < 6; i++) heart(g, 300 + i * 190, 200 + (i % 2) * 620, 40, i % 2 ? C.bubble : C.coral, 0);
}

export default paperScene({
  id: 'S7', title: 'Broken App', cue: 10, memoryStart: 0.6, memoryEnd: 0.66, duration: 7,
  async load() { await loadImg(EDIFY, 1600); layers(); screenUI(); crackSet(); handCanvas(); },
  sfx: [[0.05, 'whoosh', { vol: 0.35, rate: 1.3 }], [GLITCH_AT, 'crt', { vol: 0.35 }], [CRACK_AT, 'crash', { vol: 0.35, rate: 1.4 }],
    [BUGS[0], 'tick', { vol: 0.55 }], [BUGS[1], 'tick', { vol: 0.55, rate: 1.1 }], [BUGS[2], 'tick', { vol: 0.55, rate: 1.2 }],
    [HAND_AT, 'whoosh', { vol: 0.35, rate: 1.9 }], [HAND_AT + 0.05, 'develop', { vol: 0.3, rate: 1.5 }], [STAMP_AT, 'slam', { vol: 0.6 }], [STAMP_AT + 0.02, 'impact', { vol: 0.4 }], [STAMP_AT + 0.15, 'flash', { vol: 0.25 }]],
  draw, fallbackDraw,
});
