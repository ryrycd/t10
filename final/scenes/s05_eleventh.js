// s05_eleventh.js: S5 "11th Place" (cue 04, ~8 s, M 8 -> 15). v3 paper collage.
// The REAL Sept 17 sheet from assets/data/leaderboard.json, laid out EXACTLY like the start of S8B (same torn paper strips, same rows, same scale),
// so the climb in S8B later starts from this very picture. 12 strips slap down; Team 10 (mustard, the seven face stickers riding on its end)
// is 11th of 12 with 2,350. Its strip blinks coral, the one marker word 11TH is slapped top-right, then on the sad trombone (manifest sfx 1.2 s)
// the strip droops in stop-motion steps, tears loose and SINKS off the bottom. A dashed coral outline is left where it was. No climb here.
import { paperScene, C, W, H, E, seg, lerp, clamp, rngf, paperBG, paperLayer, tornRect, cached, bake, put, marker, face, titleCard,
  onTwos, jitter, shade, TEAM, sweatDrop, tape } from './_local/paper.js';

const X_BAR = 110, BAR_W = 1130, Y0 = 150, ROW = 74, BAR_H = 56;      // identical to s08b_race.js
const SLAP0 = 0.1, SLAP_GAP = 0.055, BLINK = [0.8, 2.4], CARD_AT = 1.0;
const DROOP = [2.4, 2.9, 3.4], FALL = [3.9, 5.6];
const COL = n => n === 'Team 10' ? C.mustard : C.teal;        // every other team the same teal (team feedback Dec 9), ours mustard
// rank numbers 1..12 down the left edge (team feedback: so the room reads OUR bar as 11th). Baked once per number.
const RANK_X = 62;
function rankLabel(n, mine) { return cached('s5-rank' + n + (mine ? 'm' : ''), () => bake(120, 90, b => marker(b, String(n), 60, 66, { size: mine ? 66 : 54, color: mine ? C.coral : C.ink, shadow: false, outline: mine ? C.white : null, outlineW: mine ? 12 : 0 }))); }
function strip(color) { return cached('s8b-strip' + color, () => paperLayer(color, tornRect(0, 0, BAR_W, BAR_H, 3.5, color.length * 7 + color.charCodeAt(1), 11), { halftone: { gap: 18, r: 4.5, depth: 40, color: shade(color, -0.15) }, shadow: [4, 7, 10, 0.3], margin: 24 })); }

function rowsOf(ctx) {
  const lb = ctx.data && ctx.data.leaderboard, sheet = lb && lb[0];
  if (!sheet) return null;
  const rows = Object.entries(sheet.scores).map(([k, v]) => [k === 'Team 8/1' ? 'Team 8' : k, v]).sort((a, b) => b[1] - a[1]);
  return { rows, top: rows[0][1] * 1.1 };
}

function draw(g, t, ctx) {
  paperBG(g);
  const R = rowsOf(ctx), tb = onTwos(t);
  if (!R) { put(g, titleCard('11TH', { size: 230, paper: C.coral, color: C.white }), 760, 520, { rot: -0.06 }); return; }
  const me = R.rows.findIndex(r => r[0] === 'Team 10');
  // droop: the strip hinges at its left end, in three stop-motion steps, then falls away
  const droop = DROOP.reduce((a, d, i) => a + (t >= d ? 1 : 0) * [0.05, 0.07, 0.09][i], 0) + (t >= DROOP[0] ? Math.sin(tb * 9) * 0.006 : 0);
  const fall = seg(t, FALL[0], FALL[1], E.in);
  const draws = (i, name, v) => {
    const isMe = i === me, k = seg(t, SLAP0 + i * SLAP_GAP, SLAP0 + i * SLAP_GAP + 0.35, E.lin), y = Y0 + i * ROW, w = Math.max(30, v / R.top * BAR_W);
    if (k <= 0) return;
    const blinkOn = isMe && t >= BLINK[0] && t < BLINK[1] + 0.5 && Math.floor((t - BLINK[0]) * 5) % 2 === 0;
    const L = strip(blinkOn ? C.white : COL(name));
    const dx = lerp(-1500, 0, E.outBack(k, 1.1));
    g.save();
    if (isMe) {
      g.translate(X_BAR + dx, y + BAR_H / 2); g.rotate(droop + fall * 0.55); g.translate(0, fall * 900); g.translate(-(X_BAR + dx), -(y + BAR_H / 2));
    }
    g.drawImage(L.c, 0, 0, L.c.width, L.c.height, X_BAR - 24 + dx, y - 24, (w / BAR_W) * (L.c.width - 48) + 48, L.c.height);
    { const rl = rankLabel(i + 1, isMe); g.drawImage(rl, RANK_X - 60 + dx, y + BAR_H / 2 - 54); }
    if (isMe) {   // the seven riding on the end of the strip, same as S8B; they sweat once it starts to droop
      TEAM.forEach((n, j) => { const im = face(n); if (!im) return; const hs = 112, hw = hs * im.width / im.height, [jx, jy] = jitter(tb, 2, j + 1, 12);
        const fx = X_BAR + dx + w - 150 + j * 42 + jx, fy = y + BAR_H * 0.5 - hs + 22 - (j % 2) * 12 + jy;
        g.drawImage(im, fx, fy, hw, hs);
        if (t > DROOP[0] && j % 2 === 0) sweatDrop(g, fx + hw * 0.85, fy + 20 + ((tb * 60 + j * 13) % 30), 0.9);
      });
    }
    g.restore();
  };
  R.rows.forEach(([n, v], i) => { if (i !== me) draws(i, n, v); });
  // the ghost where Team 10's strip used to be
  if (fall > 0.25) { g.save(); g.globalAlpha = clamp((fall - 0.25) * 3); g.setLineDash([22, 16]); g.strokeStyle = C.coral; g.lineWidth = 6; g.lineCap = 'round';
    g.strokeRect(X_BAR, Y0 + me * ROW, Math.max(30, R.rows[me][1] / R.top * BAR_W), BAR_H); g.restore();
    g.save(); g.globalAlpha = clamp((fall - 0.25) * 3); g.drawImage(rankLabel(me + 1, true), RANK_X - 60, Y0 + me * ROW + BAR_H / 2 - 54); g.restore(); }   // the 11 stays by the empty slot
  draws(me, 'Team 10', R.rows[me][1]);
  // 11TH slapped in the free top-right corner (the one marker text)
  const ck = seg(t, CARD_AT, CARD_AT + 0.3, E.lin);
  if (ck > 0) { const s = ck < 1 ? lerp(1.9, 1, E.out(ck)) : 1 + Math.max(0, Math.sin((t - CARD_AT) * 3)) * 0.0; put(g, titleCard('11TH', { size: 170, paper: C.coral, color: C.white }), 1580, 128, { s, rot: -0.07, alpha: clamp(ck * 4) }); }
}

function fallbackDraw(g, t, ctx) {
  g.fillStyle = C.cream; g.fillRect(0, 0, W, H);
  const R = rowsOf(ctx);
  if (R) R.rows.forEach(([n, v], i) => { if (n === 'Team 10' && t > FALL[0]) return; g.fillStyle = n === 'Team 10' ? C.mustard : COL(n); g.fillRect(X_BAR, Y0 + i * ROW, Math.max(30, v / R.top * BAR_W), BAR_H); });
  marker(g, '11TH', 1640, 200, { size: 200, color: C.coral, rot: -0.08 });
}

export default paperScene({
  id: 'S5', title: '11th Place', cue: 4, memoryStart: 0.08, memoryEnd: 0.15, duration: 8, autoSfx: true, keepLoops: ['hiss'],
  draw, fallbackDraw,
});
