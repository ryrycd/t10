// s08a_bigger.js: S8A "Think Bigger" (cue 11, ~6 s, M 66 -> 72). v3 paper-cut collage.
// On "Reiss taught us to keep thinking bigger...": a torn-paper map of the US east coast on a teal paper sea. We start close on Babson
// (coral pin) and the camera keeps PULLING OUT as the map grows; paper clouds (a closer paper layer) slide past faster = parallax depth.
// A folded-paper jet takes off from Babson and arcs out over the Atlantic down to Sarasota, leaving a dashed marker trail; its shadow on the
// map separates with altitude. No text (the line carries it). P08 develops in the HUD at 4.0 s (engine).
import { paperScene, C, W, H, E, seg, lerp, clamp, rngf, paperBG, paperLayer, drawLayer, tornPath, halftone, cached, bake,
  put, jitter, onTwos, path, grain, shade, star, tornPath as tp2, marker } from './_local/paper.js';
import { grain as filmGrain, letterbox } from './_local/ceiling.js';
// Dec 9 v2: cinematic light. Deep-sea gradient, the camera punches UP through a cloud bank at the start, golden-hour sun from the south-west
// warming as we near Florida, film grain + letterbox like cues 01/02/08.
function softCloud() { return cached('s8a-soft', () => bake(900, 520, b => { const r = rngf(612); for (let i = 0; i < 26; i++) { const x = 160 + r() * 580, y = 170 + r() * 200, rr = 90 + r() * 140;
  const gr = b.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,253,247,0.75)'); gr.addColorStop(0.6, 'rgba(255,250,240,0.35)'); gr.addColorStop(1, 'rgba(255,250,240,0)'); b.fillStyle = gr; b.fillRect(x - rr, y - rr, rr * 2, rr * 2); } })); }
// Team feedback Dec 9: no red pins (nobody knew what they were), write FLORIDA on Florida, and a tiki boat waits at Sarasota.
function tikiBoat() {
  return cached('s8a-boat', () => bake(300, 220, g => {
    const sh = fn => { g.save(); g.shadowColor = 'rgba(50,30,10,0.32)'; g.shadowBlur = 8; g.shadowOffsetX = 3; g.shadowOffsetY = 5; fn(); g.restore(); };
    sh(() => { g.fillStyle = shade(C.kraft, -0.25); g.beginPath(); g.moveTo(20, 150); g.lineTo(280, 150); g.lineTo(250, 196); g.lineTo(50, 196); g.closePath(); g.fill(); });
    g.fillStyle = C.white; g.fillRect(40, 160, 220, 8);
    g.fillStyle = shade(C.kraft, -0.45); g.fillRect(60, 80, 9, 72); g.fillRect(231, 80, 9, 72);
    sh(() => { path(g, tp2([[30, 86], [150, 34], [270, 86]], 3, 98, 9)); g.fillStyle = C.mustard; g.fill(); });
    g.strokeStyle = shade(C.mustard, -0.3); g.lineWidth = 3; for (let i = 0; i < 9; i++) { const x = 52 + i * 25; g.beginPath(); g.moveTo(x, 84); g.lineTo(150 + (x - 150) * 0.4, 44); g.stroke(); }
    g.strokeStyle = C.ink; g.lineWidth = 4; g.beginPath(); g.moveTo(150, 36); g.lineTo(150, 4); g.stroke();
    g.fillStyle = C.coral; g.beginPath(); g.moveTo(152, 4); g.lineTo(186, 13); g.lineTo(152, 22); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(20,20,26,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(66, 98); g.quadraticCurveTo(150, 120, 234, 98); g.stroke();
    for (let i = 0; i < 7; i++) { const x = 76 + i * 25, y = 104 + Math.sin(i / 6 * Math.PI) * 10; g.fillStyle = [C.mustard, C.coral, C.white][i % 3]; g.beginPath(); g.arc(x, y, 6, 0, 6.2832); g.fill(); }
  }));
}
const flLabel = () => cached('s8a-fl', () => bake(560, 170, b => marker(b, 'FLORIDA', 280, 120, { size: 104, color: C.ink, outline: C.white, outlineW: 16, shadow: true })));
const FL_LABEL = [-92.6, 25.5];      // [lon, lat] of the label centre: in the Gulf, just west of the peninsula
function floridaBits(g, P, t, final) {
  const [sx, sy] = P(...SARASOTA), kb = final ? 9 : t - (LAND - 0.05);
  if (kb > 0) { const bob = final ? 0 : Math.sin(t * 3) * 4; put(g, tikiBoat(), sx - 85, sy + 100 + bob, { s: 0.62 * clamp(E.pop(kb, 2.2, 6), 0, 1.3), rot: Math.sin(t * 2.2) * 0.04 }); }
  const kl = final ? 9 : t - (LAND + 0.25);
  if (kl > 0) { const [lx, ly] = P(...FL_LABEL); put(g, flLabel(), lx, ly, { rot: -0.06, s: lerp(1.5, 1, E.out(clamp(kl / 0.15))), alpha: clamp(kl / 0.06) }); }
}

// simplified coastline [lon, lat], Maine -> Florida -> Gulf; closed far inland (north and west of the frame)
const COAST = [[-67.0, 44.8], [-68.4, 44.3], [-69.8, 43.7], [-70.6, 43.1], [-70.6, 42.65], [-71.0, 42.35], [-70.65, 41.95], [-70.2, 41.75], [-70.0, 41.8], [-69.95, 42.05], [-70.05, 41.65], [-70.7, 41.55], [-71.4, 41.45],
  [-72.0, 41.3], [-72.9, 41.25], [-73.7, 40.9], [-74.0, 40.6], [-74.05, 40.4], [-74.1, 39.75], [-74.9, 38.95], [-75.1, 38.4], [-75.35, 37.9], [-76.0, 37.0], [-75.8, 36.5], [-75.5, 35.25], [-76.5, 34.7], [-77.9, 33.9],
  [-79.0, 33.4], [-80.0, 32.7], [-81.0, 32.0], [-81.4, 30.7], [-81.3, 29.9], [-80.9, 29.0], [-80.6, 28.4], [-80.35, 27.5], [-80.05, 26.8], [-80.05, 25.8], [-80.4, 25.2], [-81.1, 25.15], [-81.8, 26.1], [-82.1, 26.8],
  [-82.55, 27.45], [-82.8, 28.2], [-82.7, 29.0], [-83.4, 29.7], [-84.0, 30.1], [-84.5, 29.9], [-85.3, 29.7], [-86.5, 30.4], [-87.5, 30.3], [-88.2, 30.3], [-89.5, 30.2], [-90.5, 29.4], [-93, 29.6], [-95, 29.3],
  [-97, 28], [-97.4, 26.5], [-97.8, 21], [-112, 21], [-112, 56], [-60, 56], [-60, 46.5], [-64.5, 45.4], [-66.0, 45.1]];
const ISLANDS = [[[-77.9, 26.7], [-77.0, 26.6], [-77.2, 26.2], [-78.0, 26.35]], [[-77.9, 24.9], [-77.6, 24.2], [-78.2, 24.0], [-78.3, 24.6]], [[-76.6, 25.4], [-76.1, 25.0], [-76.4, 24.6], [-76.8, 25.0]]];
const BABSON = [-71.27, 42.30], SARASOTA = [-82.53, 27.34], CTRL = [-67.6, 33.6], COS = 0.82;
// hi-res bake of the eastern map (B px per degree), plus a low-res bake of the far west/north for the wide end frame
const B = 110, LON0 = -92, LON1 = -60, LAT0 = 22, LAT1 = 49, B2 = 34, LON0b = -112, LON1b = -55, LAT0b = 15, LAT1b = 56;
const K0 = 150, K1 = 46, CX = 860, CY = 540, END_C = [-77.2, 33.8];   // Dec 9 v2: framed a little further south so FLORIDA + the boat sit clear of the bottom edge
const TAKEOFF = 0.8, LAND = 4.0;

const bez = u => { const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; return [a * BABSON[0] + b * CTRL[0] + c * SARASOTA[0], a * BABSON[1] + b * CTRL[1] + c * SARASOTA[1]]; };
function inPoly(lo, la, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (((yi > la) !== (yj > la)) && (lo < (xj - xi) * (la - yi) / (yj - yi) + xi)) c = !c; } return c; }

function bakeLand(b, lon0, lon1, lat0, lat1, hi) {
  const mw = (lon1 - lon0) * COS * b, mh = (lat1 - lat0) * b;
  const mx = lo => (clamp(lo, lon0, lon1) - lon0) * COS * b, my = la => (lat1 - clamp(la, lat0, lat1)) * b;
  const onEdge = COAST.map(([lo, la]) => lo <= lon0 || lo >= lon1 || la <= lat0 || la >= lat1);
  const edges = COAST.map((_, i) => !(onEdge[i] && onEdge[(i + 1) % COAST.length]));          // clamped (off-map) edges stay straight
  const pts = tornPath(COAST.map(([lo, la]) => [mx(lo), my(la)]), hi ? 5 : 2.5, 81, hi ? 9 : 6, edges);
  return { c: bake(mw, mh, g => {
    g.save(); g.shadowColor = 'rgba(20,50,50,0.4)'; g.shadowOffsetX = hi ? 6 : 3; g.shadowOffsetY = hi ? 11 : 5; g.shadowBlur = hi ? 16 : 7; path(g, pts); g.fillStyle = C.cream2; g.fill();
    for (const isl of ISLANDS) { path(g, tornPath(isl.map(([lo, la]) => [mx(lo), my(la)]), hi ? 3 : 1.5, 83, 7)); g.fill(); }
    g.restore();
    g.save(); path(g, pts); g.clip();
    if (hi) {
      const patches = [[C.lime, -75.5, -60, 41.3, 49, 91], [C.bubble, -84, -72, 37.0, 41.5, 92], [C.kraft, -87, -74, 30.9, 37.1, 93], [C.mustard, -89, -78, 23, 31.0, 94], [C.lime, -92, -86.8, 29, 37.2, 95]];
      for (const [col, a0, a1, b0, b1, sd] of patches) {
        const pp = tornPath([[mx(a0), my(b1)], [mx(a1), my(b1)], [mx(a1), my(b0)], [mx(a0), my(b0)]], 7, sd, 14);
        g.save(); g.shadowColor = 'rgba(60,35,15,0.28)'; g.shadowBlur = 10; g.shadowOffsetX = 3; g.shadowOffsetY = 6; path(g, pp); g.fillStyle = col; g.fill(); g.restore();
        g.save(); path(g, pp); g.clip(); const bb = [mx(a0), my(b1), mx(a1), my(b0)]; halftone(g, bb[0], bb[1], bb[2], bb[3], shade(col, -0.16), { gap: 20, r: 5.5, yFrom: bb[1], depth: 150, alpha: 0.45 }); g.restore();
        g.save(); path(g, pp); g.lineWidth = 3; g.strokeStyle = 'rgba(255,253,245,0.5)'; g.stroke(); g.restore();
      }
    }
    grain(g, 0.16, 0, 0, mw, mh);
    g.restore();
    g.save(); g.beginPath(); g.rect(4, 4, mw - 8, mh - 8); g.clip(); path(g, pts); g.lineWidth = hi ? 4 : 2; g.strokeStyle = 'rgba(255,253,245,0.75)'; g.stroke(); g.restore();
  }), lon0, lat1, b };
}
function maps() {
  return cached('s8a-maps', () => {
    const hi = bakeLand(B, LON0, LON1, LAT0, LAT1, true), lo = bakeLand(B2, LON0b, LON1b, LAT0b, LAT1b, false);
    // sea waves: seeded points that are in the sea
    const r = rngf(55), waves = [];
    while (waves.length < 70) { const lo2 = -92 + r() * 34, la2 = 20 + r() * 30; if (!inPoly(lo2, la2, COAST) && !(lo2 > -79 && lo2 < -75 && la2 < 27.2)) waves.push([lo2, la2, r()]); }
    // paper clouds (a closer layer)
    const clouds = [];
    for (let i = 0; i < 6; i++) {
      const rc = rngf(300 + i), pts = [], w = 170 + rc() * 90, h = 70 + rc() * 30;
      for (let a = 0; a <= 32; a++) { const th = Math.PI + a / 32 * Math.PI, bump = 1 + 0.22 * Math.abs(Math.sin(th * 3 + rc() * 0.4)); pts.push([200 + Math.cos(th) * w * bump, 140 + Math.sin(th) * h * bump * 1.4]); }
      pts.push([200 + w, 150], [200 - w, 150]);
      clouds.push(paperLayer(C.white, tornPath(pts, 3, 310 + i, 10), { shadow: [8, 16, 18, 0.25], halftone: { gap: 16, r: 4, depth: 80, color: '#E6E0D2', offset: 60 } }));
    }
    return { hi, lo, waves, clouds };
  });
}
// camera at time t: { k (px per degree), lon/lat centre }
function cam(t) {
  const ek = E.inOut(seg(t, 0.15, 4.5, E.lin)), ec = E.inOut(seg(t, 0.15, 3.7, E.lin));
  let k = Math.exp(lerp(Math.log(K0), Math.log(K1), ek));
  if (t > 4.5) k *= 1 - 0.035 * E.inOut(clamp((t - 4.5) / 6)) + 0.004 * Math.sin((t - 4.5) * 0.6);     // idle: keeps breathing out
  return { k, lon: lerp(BABSON[0], END_C[0], ec), lat: lerp(BABSON[1], END_C[1], ec) };
}
function jetShape(g) { g.beginPath(); g.moveTo(74, 0); g.lineTo(-58, -50); g.lineTo(-40, 0); g.lineTo(-58, 50); g.closePath(); }
function jet(g, x, y, ang, s, bank) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s * (1 - 0.25 * Math.abs(bank)));
  g.save(); g.shadowColor = 'rgba(40,30,20,0.35)'; g.shadowBlur = 8; g.shadowOffsetY = 4;
  g.fillStyle = C.white; g.beginPath(); g.moveTo(74, 0); g.lineTo(-58, -50); g.lineTo(-38, -3); g.closePath(); g.fill();
  g.fillStyle = shade(C.white, -0.1); g.beginPath(); g.moveTo(74, 0); g.lineTo(-58, 50); g.lineTo(-38, 3); g.closePath(); g.fill(); g.restore();
  g.fillStyle = C.coral; g.beginPath(); g.moveTo(-30, -26); g.lineTo(-58, -50); g.lineTo(-50, -30); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-30, 26); g.lineTo(-58, 50); g.lineTo(-50, 30); g.closePath(); g.fill();
  g.fillStyle = C.cream2; g.beginPath(); g.moveTo(74, 0); g.lineTo(-44, -5); g.lineTo(-44, 9); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(20,20,26,0.55)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(74, 0); g.lineTo(-40, 0); g.moveTo(60, -4); g.lineTo(-50, -38); g.moveTo(60, 4); g.lineTo(-50, 38); g.stroke();
  g.restore();
}
function pin(g, x, y, s, col) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(20,40,40,0.3)'; g.beginPath(); g.ellipse(10, 4, 16, 6, 0, 0, 6.2832); g.fill();
  g.strokeStyle = C.ink; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-8, -46); g.stroke();
  g.shadowColor = 'rgba(40,30,20,0.4)'; g.shadowBlur = 8; g.shadowOffsetX = 4; g.shadowOffsetY = 6; g.fillStyle = col; g.beginPath(); g.arc(-10, -60, 24, 0, 6.2832); g.fill();
  g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(255,253,245,0.7)'; g.lineWidth = 3; g.stroke();
  g.fillStyle = 'rgba(255,253,245,0.85)'; g.beginPath(); g.arc(-17, -67, 7, 0, 6.2832); g.fill();
  g.restore();
}

function draw(g, t, ctx) {
  const M = maps(), cm = cam(t), k = cm.k, tb = onTwos(t);
  const P = (lo, la, kk = k) => [CX + (lo - cm.lon) * COS * kk, CY - (la - cm.lat) * kk];
  paperBG(g, C.teal, { vig: 0.6 });
  { const sg = g.createLinearGradient(0, 0, W * 0.6, H); sg.addColorStop(0, 'rgba(8,40,70,0.5)'); sg.addColorStop(1, 'rgba(8,40,70,0)'); g.fillStyle = sg; g.fillRect(0, 0, W, H); }
  // sea halftone + waves move with the map
  g.save(); g.strokeStyle = 'rgba(255,253,247,0.55)'; g.lineCap = 'round'; g.lineWidth = 5;
  for (const [lo, la, ph] of M.waves) { const [x, y] = P(lo, la); if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue; const wv = Math.sin(tb * 4 + ph * 6) * 3, s = 16;
    g.beginPath(); g.moveTo(x - s * 1.5, y + wv * 0.3); g.quadraticCurveTo(x - s * 0.75, y - 9 + wv, x, y); g.quadraticCurveTo(x + s * 0.75, y + 9 - wv, x + s * 1.5, y); g.stroke(); }
  g.restore();
  // land: low-res far west/north underneath, hi-res east on top
  for (const L of [M.lo, M.hi]) { const [x0, y0] = P(L.lon0, L.lat1), f = k / L.b; g.drawImage(L.c, x0, y0, L.c.width * f, L.c.height * f); }
  // flight
  const u = E.inOut(seg(t, TAKEOFF, LAND, E.lin)), alt = Math.sin(Math.PI * u);
  const [bx, by] = P(...BABSON), [sx, sy] = P(...SARASOTA);
  // dashed marker trail
  if (u > 0) {
    g.save(); g.setLineDash([20, 18]); g.lineCap = 'round'; g.lineWidth = 8; g.strokeStyle = 'rgba(20,20,26,0.8)'; g.beginPath();
    for (let i = 0; i <= 90; i++) { const [lo, la] = bez(u * i / 90), [x, y] = P(lo, la); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke(); g.restore();
  }
  // "think bigger": coral marker rings pulse out from Babson
  for (let i = 0; i < 3; i++) { const kr = (t - 0.1 - i * 0.35) / 1.4; if (kr <= 0 || kr >= 1) continue;
    g.save(); g.strokeStyle = C.white; g.globalAlpha = 0.8 * (1 - kr); g.lineWidth = 9 * (1 - kr) + 3; g.beginPath(); g.ellipse(bx - 10, by - 10, 40 + kr * 520, (40 + kr * 520) * 0.92, 0.2, 0, 6.2832); g.stroke(); g.restore(); }
  // landing: the tiki boat pops up off Sarasota, then FLORIDA is written beside it (no pins)
  floridaBits(g, P, t, false);
  const kp = t - (LAND - 0.05);
  if (kp > 0) {
    if (kp < 0.7) { const a = 1 - kp / 0.7; for (let j = 0; j < 7; j++) { const an = j / 7 * 6.28; star(g, sx - 10 + Math.cos(an) * (40 + kp * 220), sy - 60 + Math.sin(an) * (40 + kp * 200), 20 * a, [C.mustard, C.white, C.bubble][j % 3], kp * 4); } }
  }
  // the jet (+ its shadow on the map, separating with altitude)
  const [lo1, la1] = bez(u), [lo2, la2] = bez(Math.min(1, u + 0.01)), [lo0, la0] = bez(Math.max(0, u - 0.01));
  const [jx, jy] = P(lo1, la1), [nx, ny] = P(lo2, la2), [px2, py2] = P(lo0, la0);
  let ang = u < 0.999 ? Math.atan2(ny - jy, nx - jx) : Math.atan2(jy - py2, jx - px2);
  if (u <= 0) ang = Math.atan2(P(...bez(0.01))[1] - jy, P(...bez(0.01))[0] - jx);
  const turn = Math.atan2(ny - jy, nx - jx) - Math.atan2(jy - py2, jx - px2), bank = clamp(turn * 6, -1, 1);
  const js = 0.95 + 0.45 * alt, [hx0, hy0] = jitter(tb, 1.5 * (u > 0 && u < 1 ? 1 : 0), 4, 12), park = 1 - clamp(u / 0.08);
  const hx = hx0 + park * 70, hy = hy0 + park * 30;           // parked beside the Babson pin before take-off
  const idle = t > LAND ? Math.sin((t - LAND) * 2.2) * 4 : 0;
  g.save(); g.globalAlpha = 0.85; g.translate(jx + hx + 18 + 60 * alt, jy + hy + 26 + 90 * alt); g.rotate(ang); g.scale(js * 0.9, js * 0.9); g.fillStyle = 'rgba(20,50,50,0.35)'; jetShape(g); g.fill(); g.restore();
  jet(g, jx + hx, jy + hy - 30 * alt + idle, ang, js, bank);
  // paper clouds: a closer layer (bigger, faster) = parallax depth while the camera pulls out
  const q = 0.62 * k / K0, kc = k / (1 - q);
  const CL = [[-69.2, 40.6], [-73.6, 44.1], [-67.4, 36.4], [-78.6, 38.6], [-72.2, 31.4], [-86.2, 33.6]];
  CL.forEach(([lo, la], i) => { const [x, y] = P(lo + t * 0.12 * (i % 2 ? 1 : -1), la, kc), s = kc / 170; if (x < -500 || x > W + 500 || y < -400 || y > H + 400) return;
    const L = M.clouds[i]; g.save(); g.globalAlpha = 0.9; g.translate(x, y); g.scale(s, s); g.drawImage(L.c, L.x - 200, L.y - 140); g.restore(); });
  // golden hour: the sun sits south-west (towards Florida) and warms the frame as the jet heads down
  const warm = 0.35 + 0.4 * E.inOut(seg(t, 1.5, 4.6, E.lin));
  { const sx2 = W * 0.08, sy2 = H * 1.02, sg = g.createRadialGradient(sx2, sy2, 40, sx2, sy2, 1500); sg.addColorStop(0, `rgba(255,196,120,${(0.75 * warm).toFixed(3)})`); sg.addColorStop(0.5, `rgba(255,140,90,${(0.32 * warm).toFixed(3)})`); sg.addColorStop(1, 'rgba(255,120,90,0)');
    g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = sg; g.fillRect(0, 0, W, H); g.restore(); }
  // punch-through: a soft cloud bank parts and rushes past the lens in the first second
  const pk = clamp(t / 1.25);
  if (pk < 1) { const sc = softCloud(), a = 1 - E.in(pk); g.save(); g.globalAlpha = a; g.fillStyle = `rgba(255,252,246,${(0.85 * (1 - E.out(clamp(t / 0.6)))).toFixed(3)})`; g.fillRect(0, 0, W, H);
    [[-1, -0.6], [1, -0.4], [-0.9, 0.7], [0.8, 0.8], [0, -1]].forEach(([dx, dy], i) => { const d = 120 + 1400 * E.in(pk), s = 1.6 + 2.4 * pk + i * 0.1; g.save(); g.translate(CX + dx * d, CY + dy * d * 0.7); g.scale(s, s); g.drawImage(sc, -450, -260); g.restore(); }); g.restore(); }
  filmGrain(g, t, 0.1);
}
function fallbackDraw(g, t, ctx) {
  const M = maps(); const k = K1, P = (lo, la) => [CX + (lo - END_C[0]) * COS * k, CY - (la - END_C[1]) * k];
  paperBG(g, C.teal, { vig: 0.6 });
  for (const L of [M.lo, M.hi]) { const [x0, y0] = P(L.lon0, L.lat1), f = k / L.b; g.drawImage(L.c, x0, y0, L.c.width * f, L.c.height * f); }
  g.save(); g.setLineDash([20, 18]); g.lineCap = 'round'; g.lineWidth = 8; g.strokeStyle = 'rgba(20,20,26,0.8)'; g.beginPath();
  for (let i = 0; i <= 60; i++) { const [lo, la] = bez(i / 60), [x, y] = P(lo, la); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore();
  const [sx, sy] = P(...SARASOTA); floridaBits(g, P, 9, true); jet(g, sx + 30, sy - 70, -2.2, 1, 0);
}

export default paperScene({
  id: 'S8A', title: 'Think Bigger', cue: 11, memoryStart: 0.66, memoryEnd: 0.72, duration: 6,
  async load() { try { await document.fonts.load('700 104px Caveat'); } catch (e) {} maps(); tikiBoat(); softCloud(); },
  sfx: [[0.05, 'whoosh', { vol: 0.3, rate: 0.9 }], [TAKEOFF, 'whoosh', { vol: 0.5, rate: 0.75 }], [TAKEOFF + 0.1, 'riser', { vol: 0.25, rate: 0.9 }], [LAND - 0.05, 'impact', { vol: 0.3 }], [LAND, 'flash', { vol: 0.25 }]],
  draw, fallbackDraw,
});
