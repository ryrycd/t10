// scenes/_local/olin.js: Olin 120 as a stacked-paper diorama, shared by S1 (prepping) and S2 (frozen mid-fall).
// Layers (back to front, each with its own parallax factor): wall, whiteboards, ceiling tiles (with the open hole), ceiling letters,
// floor, ladder, puppets, front desk row.
import { C, W, H, rngf, paperLayer, drawLayer, tornBand, tornRect, tornPath, halftone, cached, bake, put, marker, puppet, onTwos, path, grain } from './paper.js';

export const LETTERS = 'FINAL';
export const CREW = [['jeda', 170, 0.0], ['aj', 390, 1.7], ['kayee', 600, 3.1], ['jilles', 820, 4.4], ['michael', 1030, 5.9]];   // Omar is not in the room yet
export const LADDER_X = 1180;

export function letterCard(ch, size = 74) {
  return cached('olin-letter' + ch + size, () => bake(size + 40, size * 1.15 + 40, g => {
    const pts = tornRect(20, 20, size, size * 1.15, 2, ch.charCodeAt(0), 8);
    g.save(); g.shadowColor = 'rgba(50,30,10,0.35)'; g.shadowBlur = 6; g.shadowOffsetY = 3; path(g, pts); g.fillStyle = C.white; g.fill(); g.restore();
    if (ch.trim()) marker(g, ch, 20 + size / 2, 20 + size * 0.62, { size: size * 0.95, base: 'middle', shadow: false });
  }));
}
export function room() {
  return cached('olin-room', () => {
    const R = {};
    R.wall = bake(W + 200, H + 200, g => { g.fillStyle = '#EFE3CA'; g.fillRect(0, 0, W + 200, H + 200); grain(g, 0.2, 0, 0, W + 200, H + 200); halftone(g, 0, 700, W + 200, H + 200, '#E2D2B0', { gap: 24, r: 6, yFrom: H + 200, depth: 420, dir: -1, alpha: 0.6 }); });
    R.ceil = paperLayer('#E6E0D3', tornPath([[-160, -120], [W + 160, -120], [W + 160, 215], [-160, 215]], 6, 41, 14, [false, false, true, false]), { shadow: [0, 12, 18, 0.32] });
    R.boardL = paperLayer(C.white, tornRect(110, 330, 520, 270, 3, 42, 12), {});
    R.boardR = paperLayer(C.white, tornRect(720, 330, 520, 270, 3, 43, 12), {});
    R.floor = paperLayer(C.teal, tornBand(905, H + 160, { seed: 44, jag: 6, wave: 5, x0: -200, x1: W + 200 }), { halftone: { gap: 22, r: 5, depth: 70, color: '#27A391' } });
    R.ladder = bake(260, 640, g => {
      g.save(); g.shadowColor = 'rgba(50,30,10,0.35)'; g.shadowBlur = 10; g.shadowOffsetX = 5; g.shadowOffsetY = 8; g.fillStyle = C.mustard;
      path(g, tornRect(30, 10, 30, 620, 2, 45, 10)); g.fill(); path(g, tornRect(200, 10, 30, 620, 2, 46, 10)); g.fill();
      for (let y = 70; y < 620; y += 92) { path(g, tornRect(40, y, 180, 22, 2, 47 + y, 10)); g.fill(); } g.restore();
    });
    R.desk = paperLayer(C.violet, tornPath([[-200, 985], [W + 200, 975], [W + 200, H + 160], [-200, H + 160]], 6, 48, 14), { halftone: { gap: 22, r: 5, depth: 60, color: '#5A4BD0' } });
    R.squiggles = bake(W, 300, g => { g.strokeStyle = 'rgba(20,20,26,0.35)'; g.lineWidth = 6; g.lineCap = 'round'; for (const [bx, s] of [[170, 1], [780, 2]]) { const r = rngf(s); for (let i = 0; i < 4; i++) { g.beginPath(); const y = 50 + i * 50; g.moveTo(bx, y); for (let x = 0; x < 300 + r() * 120; x += 30) g.lineTo(bx + x, y + Math.sin(x / 20 + i) * 8); g.stroke(); } } });
    R.tiles = bake(W + 320, 220, g => { g.strokeStyle = 'rgba(20,20,26,0.28)'; g.lineWidth = 4; for (let x = 80; x < W + 320; x += 200) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 205); g.stroke(); } for (const y of [70, 140]) { g.beginPath(); g.moveTo(0, y); g.lineTo(W + 320, y); g.stroke(); } g.fillStyle = '#2B2638'; path(g, tornRect(1210 + 160, 70, 200, 140, 4, 49, 10)); g.fill(); });
    return R;
  });
}
// o: {z zoom, drift px (parallax base), t (time for idle), lettersUp (how many letters hang from the ceiling), ryan(g, lx, P) custom Ryan, crew(g, n, x, ph, P) custom crew,
//     front(g, P) extra foreground, rot (camera roll)}
export function classroom(g, t, o = {}) {
  const R = room(), z = o.z ?? 1, drift = o.drift ?? 0, P = k => drift * k;
  g.save(); g.translate(W / 2, H / 2); if (o.rot) g.rotate(o.rot); g.scale(z, z); g.translate(-W / 2, -H / 2);
  g.drawImage(R.wall, -100 + P(0.15), -100);
  drawLayer(g, R.boardL, P(0.25)); drawLayer(g, R.boardR, P(0.25)); g.drawImage(R.squiggles, P(0.25), 330);
  drawLayer(g, R.ceil, P(0.3)); g.drawImage(R.tiles, -160 + P(0.3), 0);
  const up = o.lettersUp ?? 4;
  for (let i = 0; i < up; i++) {
    const x = 300 + i * 140 + P(0.3), y = 262 + Math.sin(t * 2 + i) * 3;
    g.save(); g.strokeStyle = 'rgba(20,20,26,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 210); g.lineTo(x, y + 4); g.stroke(); g.restore();
    put(g, letterCard(LETTERS[i]), x, y, { rot: Math.sin(t * 1.3 + i) * 0.06, ay: 0 });
  }
  drawLayer(g, R.floor, P(0.5));
  const lx = LADDER_X + P(0.6);
  if (o.ladder !== false) g.drawImage(R.ladder, lx, 330);
  CREW.forEach(([n, x, ph]) => (o.crew || prepCrew)(g, n, x + P(0.75), ph, t));
  if (o.ryan) o.ryan(g, lx, P); else ladderRyan(g, lx, t);
  drawLayer(g, R.desk, P(1.1));
  if (o.front) o.front(g, P);
  g.restore();
}
export function prepCrew(g, n, x, ph, t) {
  const tb = onTwos(t), b = Math.abs(Math.sin(tb * 3.1 + ph)) * 12;
  puppet(g, n, x, 975 - b, { s: 0.58, armL: 0.5 + Math.sin(tb * 3 + ph) * 0.45, armR: 0.6 + Math.sin(tb * 2.6 + ph + 1) * 0.5, legL: Math.sin(tb * 3.1 + ph) * 0.1, legR: -Math.sin(tb * 3.1 + ph) * 0.1, headTilt: Math.sin(tb * 2 + ph) * 0.06,
    hands: [null, ph > 3 ? (h => { h.save(); h.rotate(Math.PI + 0.2); h.drawImage(letterCard(' ', 60), -45, -30, 80, 90); h.restore(); }) : null] });
}
export function ladderRyan(g, lx, t) {
  const tb = onTwos(t), wob = Math.sin(tb * 5) * 0.035 + Math.sin(tb * 1.7) * 0.03;
  puppet(g, 'ryan', lx + 130, 470, { s: 0.6, tilt: wob, armL: 2.7 + Math.sin(tb * 4) * 0.12, armR: 2.85, legL: 0.06, legR: -0.08, headTilt: -0.1,
    hands: [null, h => { h.save(); h.rotate(Math.PI); h.drawImage(letterCard('L'), -57, -40, 114, 120); h.restore(); }] });
}
export function preloadOlin() { room(); [...LETTERS, ' '].forEach(ch => letterCard(ch)); letterCard(' ', 60); }
