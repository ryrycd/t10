// engine/toy.js: the Team 10 toy-figure rig. Seven handmade toys (felt / painted wood / soft vinyl), big round heads with the
// teammate's REAL face photo as a curved decal, capsule bodies, stubby limbs, poses that blend, stickers for expression.
// Contract (other scenes code against this; keep it stable):
//   const toy = makeToyKit({ THREE, faceBase: 'assets/faces/', renderer });   await toy.faceReady;
//   const t = toy.make('ryan', 'sweater', { scale, oneSandal, holding, footwear, letter });
//   t.setPose('wave', k) · t.squash(a, axis) · t.tilt(rad) · t.sticker('stars', true) · t.look(x, y) · t.setOutfit('hawaiian')
//   t.update(t) (pure function of time) · t.dispose().  Props: toy.props.ladder() etc.
// Coordinates: 1 unit ~ toy head diameter. A standing toy is ~2.05 tall, feet at y=0, facing +z.
import * as THREE_NS from './vendor/three.module.js';
import { toyMaterial, unlitTwin, setLitMode, contactShadowPlane } from './lights.js';

export const TEAM = ['ryan', 'jeda', 'omar', 'aj', 'jilles', 'kayee', 'michael'];
export const OUTFITS = ['sweater', 'hawaiian', 'burglar-mask', 'pajamas', 'tshirt'];

// Per-person look. Hair style is a guess until the real faces are labelled; edit freely (short|long|bun|curly|bangs).
export const PEOPLE = {
  ryan:    { sweater: '#B4513A', shirt: '#1B6F7A', skin: '#e8be9f', hair: '#5c3e28', hairStyle: 'short' },
  jeda:    { sweater: '#C27387', shirt: '#E9A23B', skin: '#d6a880', hair: '#1e1816', hairStyle: 'long'  },
  omar:    { sweater: '#3F6B4A', shirt: '#D6457F', skin: '#b8845f', hair: '#1a1412', hairStyle: 'short' },
  aj:      { sweater: '#2F4A7A', shirt: '#F08A4B', skin: '#966446', hair: '#181210', hairStyle: 'curly' },
  jilles:  { sweater: '#D29A2E', shirt: '#2C8C9E', skin: '#eeccb0', hair: '#c49654', hairStyle: 'short' },
  kayee:   { sweater: '#8573B5', shirt: '#E5322D', skin: '#f0ceac', hair: '#241c1e', hairStyle: 'bangs' },
  michael: { sweater: '#2D7B80', shirt: '#7A9E3A', skin: '#c89670', hair: '#3c281e', hairStyle: 'short' },
};
const DEFAULT_PERSON = { sweater: '#8a8f99', shirt: '#4a90a0', skin: '#e0b896', hair: '#3a2a20', hairStyle: 'short' };
// Face decal coverage (half-angles, radians): the square photo maps onto +-FACE_A x +-FACE_B of the head's front.
const FACE_A = 1.32, FACE_B = 1.32;
const HAIR_GAP = 1.22;   // half-angle of the hair's front opening (bigger = more skin at the temples)
const INK = '#0E0E10', GOLD = '#F4B63D', RED = '#E5322D', TEAL = '#1B6F7A', PEACH = '#FF9E6D', CREAM = '#F6F1E6';

// ------------------------------------------------------------------------------------------------ poses
// Channels (radians / units, all default 0). Root (pelvis): y rx ry rz. Chest: lean (+fwd) side twist. Head: hx (+down) hy hz.
// Arms: aLf/aRf forward raise, aLo/aRo outward raise, aLs/aRs horizontal swing (+outward). Legs: lLf lRf lLo lRo. finger: 0|1.
const CH = ['y', 'rx', 'ry', 'rz', 'lean', 'side', 'twist', 'hx', 'hy', 'hz', 'aLf', 'aLo', 'aLs', 'aRf', 'aRo', 'aRs',
            'lLf', 'lLo', 'lRf', 'lRo', 'finger'];
const P = (o) => Object.assign(Object.fromEntries(CH.map(c => [c, 0])), { aLo: 0.26, aRo: 0.26, lLo: 0.04, lRo: 0.04 }, o);
export const POSES = {
  'stand':          P({}),
  'wave':           P({ aRo: 2.45, aRf: 0.25, hz: -0.12, side: -0.05, hy: 0.05 }),
  'reach-up':       P({ y: 0.05, aRf: 2.85, aRo: 0.12, aLf: 2.55, aLo: 0.3, hx: -0.5, lean: -0.12 }),
  'fall-tumble':    P({ y: 0.25, rx: -0.85, rz: 0.35, aLo: 2.1, aLf: 0.5, aRo: 2.6, aRf: 0.2, lLf: 0.9, lRf: 0.25, lRo: 0.35, hx: -0.35, hz: 0.3 }),
  'arms-up-freeze': P({ aLo: 2.55, aLf: 0.35, aRo: 2.55, aRf: 0.35, hx: 0.05, lean: -0.04, lLo: 0.12, lRo: 0.12 }),
  'sit-dazed':      P({ y: -0.33, lLf: 1.45, lRf: 1.45, lLo: 0.28, lRo: 0.28, aLo: 0.75, aRo: 0.75, aLf: 0.35, aRf: 0.35, hz: 0.25, lean: -0.12 }),
  'sit-wheelchair': P({ y: 0.11, lLf: 1.3, lRf: 1.3, lLo: 0.1, lRo: 0.1, aLf: 0.55, aRf: 0.55, aLo: 0.4, aRo: 0.4, lean: -0.05 }),
  'legs-dangling':  P({ aLo: 2.85, aRo: 2.85, lLf: 0.12, lRf: -0.12, lLo: 0.1, lRo: 0.1, hx: -0.3 }),
  'point':          P({ aRf: 1.5, aRo: 0.1, aRs: -0.08, lean: 0.06, hy: -0.06, hx: 0.04, finger: 1, aLo: 0.32 }),
  'nerf-aim':       P({ aRf: 1.5, aRo: 0.02, aRs: -0.1, aLf: 1.35, aLo: 0.05, aLs: -0.55, hx: 0.08, hy: -0.05, lean: 0.12, lLf: 0.3, lRf: -0.25, twist: -0.12 }),
  'cheer':          P({ aLo: 2.7, aLf: 0.3, aRo: 2.7, aRf: 0.3, hx: -0.22, lean: -0.06 }),
  'bow':            P({ lean: 0.85, hx: 0.3, aLf: 0.3, aRf: 0.3, aLo: 0.12, aRo: 0.12 }),
  'sniff':          P({ lean: 0.2, hx: -0.28, y: 0.03, aLo: 0.35, aRo: 0.35, aLf: 0.2, aRf: 0.2 }),
  'jolt':           P({ y: 0.14, aLo: 1.35, aRo: 1.35, aLf: 0.2, aRf: 0.2, lLo: 0.35, lRo: 0.35, hx: -0.15, lean: -0.1 }),
};
// Pose-specific idle motion, a pure function of time (added on top of the pose, weighted by the pose's blend k).
const IDLE = {
  'wave':           (t, o) => { o.aRo += 0.3 * Math.sin(t * 8); o.hz += 0.05 * Math.sin(t * 4); },
  'cheer':          (t, o) => { const s = Math.abs(Math.sin(t * 4.4)); o.y += 0.13 * s; o.aLo += 0.14 * Math.sin(t * 8.8); o.aRo += 0.14 * Math.sin(t * 8.8);
                                o._sq += -0.09 * Math.pow(1 - s, 6) + 0.04 * s; },
  'fall-tumble':    (t, o) => { o.aLo += 0.45 * Math.sin(t * 7); o.aRo += 0.45 * Math.sin(t * 7 + 1.3); o.lLf += 0.3 * Math.sin(t * 6); o.lRf -= 0.3 * Math.sin(t * 6 + 0.5); },
  'sit-dazed':      (t, o) => { o.hz += 0.16 * Math.sin(t * 2.2); o.hx += 0.08 * Math.cos(t * 2.2); },
  'legs-dangling':  (t, o) => { o.lLf += 0.38 * Math.sin(t * 3.1); o.lRf -= 0.38 * Math.sin(t * 3.1 + 0.5); },
  'sniff':          (t, o) => { o.hx -= 0.09 * Math.pow(Math.max(0, Math.sin(t * 9)), 2); o.y += 0.01 * Math.sin(t * 9); },
  'jolt':           (t, o) => { o.rz += 0.06 * Math.sin(t * 53); o.rx += 0.04 * Math.sin(t * 61 + 1); o.y += 0.02 * Math.sin(t * 47); o.aLo += 0.1 * Math.sin(t * 37); o.aRo += 0.1 * Math.sin(t * 41); },
  'arms-up-freeze': (t, o) => { o.aLo += 0.025 * Math.sin(t * 31); o.aRo += 0.025 * Math.sin(t * 29 + 1); },
  'point':          (t, o) => { o.aRf += 0.05 * Math.sin(t * 3); },
  'nerf-aim':       (t, o) => { o.hy += 0.05 * Math.sin(t * 0.9); o.twist += 0.06 * Math.sin(t * 0.9); },
  'reach-up':       (t, o) => { o.aRf += 0.07 * Math.sin(t * 2.6); o.y += 0.02 * Math.sin(t * 5.2); },
};

// ------------------------------------------------------------------------------------------------ small utils
function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
function rng(seed) { let a = (seed * 4294967296) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function cnv(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function shade(hex, f) { const c = new THREE_NS.Color(hex); if (f > 1) c.lerp(new THREE_NS.Color(1, 1, 1), f - 1); else c.multiplyScalar(f); return '#' + c.getHexString(); }
const ease = (x) => x * x * (3 - 2 * x);

/** Merge non-indexed-compatible geometries (position/normal/uv) into one. */
function mergeGeos(list) {
  const geos = list.map(g => (g.index ? g.toNonIndexed() : g));
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array, o * 3);
    if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    o += g.attributes.position.count;
  }
  const out = new THREE_NS.BufferGeometry();
  out.setAttribute('position', new THREE_NS.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE_NS.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE_NS.BufferAttribute(uv, 2));
  list.forEach(g => g.dispose()); geos.forEach(g => g.dispose());
  return out;
}

// ------------------------------------------------------------------------------------------------ stroke font (foam ceiling letters)
function arc(cx, cy, rx, ry, a0, a1, n = 10) {
  const pts = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return pts;
}
const GLYPHS = {
  A: [[[0, 0], [1, 3], [2, 0]], [[0.45, 1.15], [1.55, 1.15]]],
  B: [[[0, 0], [0, 3], [1.05, 3], ...arc(1.05, 2.25, 0.75, 0.75, 90, -90, 8), [0, 1.5]], [[0, 1.5], [1.15, 1.5], ...arc(1.15, 0.75, 0.8, 0.75, 90, -90, 8), [0, 0]]],
  C: [arc(1.15, 1.5, 1.1, 1.5, 45, 315, 14)],
  D: [[[0, 0], [0, 3], [0.75, 3], ...arc(0.75, 1.5, 1.2, 1.5, 90, -90, 12), [0, 0]]],
  E: [[[1.9, 3], [0, 3], [0, 0], [1.9, 0]], [[0, 1.5], [1.4, 1.5]]],
  F: [[[1.9, 3], [0, 3], [0, 0]], [[0, 1.55], [1.4, 1.55]]],
  G: [[...arc(1.15, 1.5, 1.1, 1.5, 45, 340, 14), [1.3, 1.15]]],
  H: [[[0, 0], [0, 3]], [[2, 0], [2, 3]], [[0, 1.5], [2, 1.5]]],
  I: [[[1, 0], [1, 3]], [[0.4, 3], [1.6, 3]], [[0.4, 0], [1.6, 0]]],
  J: [[[2, 3], [2, 0.9], ...arc(1.1, 0.9, 0.9, 0.9, 0, -180, 10)]],
  K: [[[0, 0], [0, 3]], [[1.9, 3], [0, 1.2]], [[0.65, 1.75], [2, 0]]],
  L: [[[0, 3], [0, 0], [1.9, 0]]],
  M: [[[0, 0], [0, 3], [1, 1.25], [2, 3], [2, 0]]],
  N: [[[0, 0], [0, 3], [2, 0], [2, 3]]],
  O: [arc(1, 1.5, 1, 1.5, 0, 360, 18)],
  P: [[[0, 0], [0, 3], [1.15, 3], ...arc(1.15, 2.2, 0.8, 0.8, 90, -90, 8), [0, 1.4]]],
  Q: [arc(1, 1.5, 1, 1.5, 0, 360, 18), [[1.25, 0.7], [2.1, -0.15]]],
  R: [[[0, 0], [0, 3], [1.15, 3], ...arc(1.15, 2.2, 0.8, 0.8, 90, -90, 8), [0, 1.4]], [[0.9, 1.4], [2, 0]]],
  S: [[...arc(1, 2.25, 0.95, 0.75, 20, 270, 10), ...arc(1, 0.75, 0.95, 0.75, 90, -160, 10)]],
  T: [[[0, 3], [2, 3]], [[1, 3], [1, 0]]],
  U: [[[0, 3], [0, 1], ...arc(1, 1, 1, 1, 180, 360, 10), [2, 3]]],
  V: [[[0, 3], [1, 0], [2, 3]]],
  W: [[[0, 3], [0.5, 0], [1, 2], [1.5, 0], [2, 3]]],
  X: [[[0, 0], [2, 3]], [[0, 3], [2, 0]]],
  Y: [[[0, 3], [1, 1.5], [2, 3]], [[1, 1.5], [1, 0]]],
  Z: [[[0, 3], [2, 3], [0, 0], [2, 0]]],
  0: [arc(1, 1.5, 0.95, 1.5, 0, 360, 18)],
  1: [[[0.45, 2.4], [1.1, 3], [1.1, 0]], [[0.5, 0], [1.7, 0]]],
  2: [[...arc(1, 2.2, 0.95, 0.8, 160, -30, 10), [0, 0], [2, 0]]],
  3: [[...arc(1, 2.25, 0.9, 0.75, 150, -90, 10)], [...arc(1, 0.75, 0.95, 0.75, 90, -150, 10)]],
  4: [[[1.5, 0], [1.5, 3], [0, 0.95], [2, 0.95]]],
  5: [[[1.9, 3], [0.2, 3], [0.1, 1.75], ...arc(1, 1, 0.95, 1, 130, -150, 12)]],
  6: [arc(1, 0.95, 0.95, 0.95, 0, 360, 16), [[0.07, 1.1], [0.6, 2.5], [1.4, 3]]],
  7: [[[0, 3], [2, 3], [0.8, 0]]],
  8: [arc(1, 2.25, 0.8, 0.75, 0, 360, 14), arc(1, 0.8, 0.95, 0.8, 0, 360, 14)],
  9: [arc(1, 2.05, 0.95, 0.95, 0, 360, 16), [[1.93, 1.9], [1.4, 0.5], [0.6, 0]]],
  '!': [[[1, 3], [1, 0.9]], [[1, 0.05], [1, 0]]],
  '?': [[...arc(1, 2.2, 0.9, 0.8, 160, -60, 10), [1, 1.1], [1, 0.8]], [[1, 0.05], [1, 0]]],
  '-': [[[0.3, 1.5], [1.7, 1.5]]],
};
function letterGeometry(ch, height = 0.6, depth = 0.6) {
  const strokes = GLYPHS[String(ch).toUpperCase()];
  const s = height / 3, r = 0.32 * s * 1.0;
  const parts = [];
  const V = THREE_NS.Vector3;
  if (!strokes) { const b = new THREE_NS.BoxGeometry(2 * s, height, r * 2 * depth); b.translate(0, height / 2, 0); return b; }
  for (const line of strokes) {
    for (let i = 0; i < line.length - 1; i++) {
      const a = new V((line[i][0] - 1) * s, line[i][1] * s, 0), b = new V((line[i + 1][0] - 1) * s, line[i + 1][1] * s, 0);
      const len = Math.max(1e-4, a.distanceTo(b));
      const g = new THREE_NS.CapsuleGeometry(r, len, 3, 10);
      g.scale(1, 1, depth);
      const q = new THREE_NS.Quaternion().setFromUnitVectors(new V(0, 1, 0), b.clone().sub(a).normalize());
      g.applyQuaternion(q); const m = a.clone().add(b).multiplyScalar(0.5); g.translate(m.x, m.y, m.z);
      parts.push(g);
    }
  }
  return mergeGeos(parts);
}

// ------------------------------------------------------------------------------------------------ canvas textures
function tex(c, { srgb = true, repeat = null, aniso = 4 } = {}) {
  const t = new THREE_NS.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE_NS.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE_NS.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function knitCanvas(base, { stripes = null, rib = true, w = 512, h = 256 } = {}) {
  const c = cnv(w, h), g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const hi = shade(base, 1.12), lo = shade(base, 0.78);
  const sw = 12, sh = 10;
  if (stripes) for (const [y0, y1, col] of stripes) { g.fillStyle = col; g.fillRect(0, y0 * h, w, (y1 - y0) * h); }
  g.lineWidth = 3; g.lineCap = 'round';
  for (let y = 0; y < h; y += sh) for (let x = 0; x < w; x += sw) {
    // V stitch: two little slanted strokes
    g.strokeStyle = lo; g.beginPath(); g.moveTo(x + 1, y + 1); g.lineTo(x + sw / 2, y + sh - 1); g.lineTo(x + sw - 1, y + 1); g.stroke();
    g.strokeStyle = hi; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(x + 2, y + 2); g.lineTo(x + sw / 2, y + sh - 3); g.stroke(); g.globalAlpha = 1;
  }
  if (rib) { // ribbed hem (bottom) and collar (top)
    for (const [y0, y1] of [[h * 0.86, h], [0, h * 0.05]]) {
      g.fillStyle = shade(base, 0.9); g.fillRect(0, y0, w, y1 - y0);
      for (let x = 0; x < w; x += 8) { g.fillStyle = shade(base, 0.72); g.fillRect(x, y0, 3, y1 - y0); }
    }
  }
  return c;
}
function hawaiianCanvas(base, w = 512, h = 256) {
  const c = cnv(w, h), g = c.getContext('2d'), R = rng(hash(base));
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const leaf = shade(base, 0.62);
  for (let i = 0; i < 26; i++) { // leaves
    const x = R() * w, y = R() * h, a = R() * 6.28;
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = leaf;
    g.beginPath(); g.ellipse(0, 0, 26, 9, 0, 0, 6.28); g.fill();
    g.strokeStyle = shade(base, 0.5); g.lineWidth = 2; g.beginPath(); g.moveTo(-24, 0); g.lineTo(24, 0); g.stroke(); g.restore();
  }
  for (let i = 0; i < 18; i++) { // hibiscus
    const x = R() * w, y = R() * h, r = 13 + R() * 8, col = i % 3 === 0 ? CREAM : (i % 3 === 1 ? '#ffd37a' : '#ff8f7a');
    g.fillStyle = col;
    for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28 + i; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.75, r * 0.5, a, 0, 6.28); g.fill(); }
    g.fillStyle = '#c2452f'; g.beginPath(); g.arc(x, y, r * 0.28, 0, 6.28); g.fill();
  }
  // placket + buttons at the front (u = 0.5)
  g.fillStyle = shade(base, 0.85); g.fillRect(w / 2 - 6, 0, 12, h);
  g.fillStyle = CREAM; for (let y = 40; y < h * 0.85; y += 42) { g.beginPath(); g.arc(w / 2, y, 5, 0, 6.28); g.fill(); }
  return c;
}
function pajamaCanvas(base = '#9ec3e6', w = 512, h = 256) {
  const c = cnv(w, h), g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  g.fillStyle = shade(base, 0.72); for (let x = 0; x < w; x += 22) g.fillRect(x, 0, 5, h);
  g.fillStyle = '#ffffff'; g.globalAlpha = 0.5; for (let x = 11; x < w; x += 22) g.fillRect(x, 0, 2, h); g.globalAlpha = 1;
  g.fillStyle = shade(base, 0.6); g.fillRect(w / 2 - 4, 0, 8, h);
  g.fillStyle = CREAM; for (let y = 36; y < h * 0.9; y += 40) { g.beginPath(); g.arc(w / 2, y, 6, 0, 6.28); g.fill(); }
  return c;
}
function stripeCanvas(w = 256, h = 256) {
  const c = cnv(w, h), g = c.getContext('2d');
  for (let y = 0, i = 0; y < h; y += 26, i++) { g.fillStyle = i % 2 ? '#f1ede4' : '#17171a'; g.fillRect(0, y, w, 26); }
  return c;
}
function teeCanvas(base, w = 512, h = 256) {
  const c = cnv(w, h), g = c.getContext('2d'), R = rng(hash(base) + 0.3);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 3000; i++) { g.fillStyle = R() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'; g.fillRect(R() * w, R() * h, 2, 2); }
  // Team 10 badge on the chest
  const x = w / 2, y = h * 0.36;
  g.fillStyle = GOLD; g.beginPath(); g.arc(x, y, 34, 0, 6.28); g.fill();
  g.lineWidth = 5; g.strokeStyle = CREAM; g.stroke();
  g.fillStyle = INK; g.font = '900 40px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('10', x, y + 2);
  return c;
}
function strawCanvas(w = 256, h = 256) {
  const c = cnv(w, h), g = c.getContext('2d');
  g.fillStyle = '#e2c27f'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 16) {
    const o = (y / 8) % 2 ? 8 : 0; g.fillStyle = '#c9a25d'; g.fillRect(x + o, y, 9, 6); g.fillStyle = '#f0d89f'; g.fillRect(x + o + 1, y + 1, 6, 2);
  }
  return c;
}
function woodCanvas(base = '#c48a52', w = 256, h = 256, seed = 1) {
  const c = cnv(w, h), g = c.getContext('2d'), R = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = R() > 0.5 ? shade(base, 0.86) : shade(base, 1.08); g.lineWidth = 1 + R() * 2; g.globalAlpha = 0.6;
    const y = R() * h; g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 4); g.stroke();
  }
  g.globalAlpha = 1; return c;
}
function neutralFaceCanvas(name) {
  const p = PEOPLE[name] || DEFAULT_PERSON;
  const c = cnv(512), g = c.getContext('2d');
  g.fillStyle = p.skin; g.fillRect(0, 0, 512, 512);
  g.fillStyle = p.hair; g.beginPath(); g.ellipse(256, 30, 300, 150, 0, 0, 6.28); g.fill();
  g.fillStyle = INK;
  for (const x of [190, 322]) { g.beginPath(); g.ellipse(x, 265, 22, 30, 0, 0, 6.28); g.fill(); }
  g.fillStyle = '#fff'; for (const x of [198, 330]) { g.beginPath(); g.arc(x, 255, 8, 0, 6.28); g.fill(); }
  g.strokeStyle = '#7a2e2e'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.arc(256, 330, 62, 0.25, Math.PI - 0.25); g.stroke();
  g.fillStyle = 'rgba(230,110,110,0.25)'; for (const x of [140, 372]) { g.beginPath(); g.ellipse(x, 335, 40, 24, 0, 0, 6.28); g.fill(); }
  // soft oval alpha
  const m = cnv(512), mg = m.getContext('2d');
  const rg = mg.createRadialGradient(256, 256, 200, 256, 256, 250);
  rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  mg.fillStyle = rg; mg.save(); mg.translate(256, 256); mg.scale(0.96, 1); mg.translate(-256, -256); mg.fillRect(0, 0, 512, 512); mg.restore();
  g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0);
  return c;
}

// ------------------------------------------------------------------------------------------------ sticker sprites
function stickerOutline(g, path, fill, { border = 14, ink = 5 } = {}) {
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 10; g.shadowOffsetY = 5;
  path(); g.lineWidth = border * 2; g.strokeStyle = '#ffffff'; g.stroke(); g.shadowColor = 'transparent';
  path(); g.fillStyle = '#ffffff'; g.fill();
  path(); g.fillStyle = fill; g.fill(); g.lineWidth = ink; g.strokeStyle = INK; g.stroke();
  g.restore();
}
function starPath(g, cx, cy, R, r, n = 5) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r : R; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); }
function stickerCanvas(type) {
  const c = cnv(256), g = c.getContext('2d');
  if (type === 'sweat') {
    stickerOutline(g, () => { g.beginPath(); g.moveTo(128, 30); g.bezierCurveTo(150, 90, 196, 130, 196, 170); g.arc(128, 170, 68, 0, Math.PI); g.bezierCurveTo(60, 130, 106, 90, 128, 30); g.closePath(); }, '#7cc8f2');
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(104, 160, 12, 24, -0.3, 0, 6.28); g.fill();
  } else if (type === 'star') {
    stickerOutline(g, () => starPath(g, 128, 134, 100, 44), GOLD);
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(104, 104, 12, 7, -0.6, 0, 6.28); g.fill();
  } else if (type === 'spiral') {
    stickerOutline(g, () => { g.beginPath(); g.arc(128, 128, 96, 0, 6.28); }, '#ffffff', { border: 8, ink: 6 });
    g.strokeStyle = INK; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath();
    for (let a = 0; a < 6.28 * 3; a += 0.1) { const r = 6 + a * 4.4; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.stroke();
  } else if (type === 'anger') {
    const path = () => { g.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = 128 + sx * 26, y = 128 + sy * 26; g.moveTo(x + sx * 62, y); g.quadraticCurveTo(x, y, x, y + sy * 62); } };
    g.save(); g.lineCap = 'round'; path(); g.lineWidth = 56; g.strokeStyle = '#fff'; g.stroke(); path(); g.lineWidth = 34; g.strokeStyle = INK; g.stroke(); path(); g.lineWidth = 24; g.strokeStyle = RED; g.stroke(); g.restore();
  } else if (type === '!' || type === '?') {
    g.font = '900 210px "Arial Black", "Arial Rounded MT Bold", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 10; g.shadowOffsetY = 6;
    g.lineWidth = 40; g.strokeStyle = '#fff'; g.strokeText(type, 128, 140); g.shadowColor = 'transparent';
    g.lineWidth = 12; g.strokeStyle = INK; g.strokeText(type, 128, 140);
    g.fillStyle = type === '!' ? RED : GOLD; g.fillText(type, 128, 140);
  }
  return c;
}

// ------------------------------------------------------------------------------------------------ the kit
export function makeToyKit(opts = {}) {
  const THREE = opts.THREE || THREE_NS;
  const renderer = opts.renderer || null;
  const aniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
  let faceBase = opts.faceBase;
  try { faceBase = faceBase ? new URL(faceBase, document.baseURI).href : new URL('../assets/faces/', import.meta.url).href; }
  catch (e) { faceBase = faceBase || 'assets/faces/'; }
  if (!faceBase.endsWith('/')) faceBase += '/';
  const overrides = opts.faces || {};             // { name: url or HTMLImageElement/Canvas } beats the file convention
  let LIT = opts.lit !== false;
  // face trim oval in 0..1 of the square: radii, inner (fully opaque) fraction, vertical offset. Tune if real crops are looser/tighter.
  const faceMask = Object.assign({ rx: 0.4, ry: 0.47, inner: 0.62, dy: 0.0 }, opts.faceMask || {});

  const all = new Set();                          // live toys + props (for setLit)
  const disposables = [];
  const track = (x) => { disposables.push(x); return x; };

  // ---- shared geometry (built once per kit)
  const G = {
    head: track(new THREE.SphereGeometry(0.5, 40, 28)),
    face: (() => {
      const r = 0.503, a = FACE_A, b = FACE_B;
      const g = new THREE.SphereGeometry(r, 32, 28, Math.PI / 2 - a, 2 * a, Math.PI / 2 - b, 2 * b);
      const p = g.attributes.position, uv = g.attributes.uv, W = r * Math.sin(a), H = r * Math.sin(b);
      // planar projection from the front (+x = viewer's right), so the photo is neither mirrored nor stretched at the centre
      for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * W), 0.5 + p.getY(i) / (2 * H));
      uv.needsUpdate = true; return track(g);
    })(),
    hair: track(new THREE.SphereGeometry(0.518, 32, 16, Math.PI / 2 + HAIR_GAP, Math.PI * 2 - 2 * HAIR_GAP, 0, Math.PI * 0.6)),
    cuff: track(new THREE.TorusGeometry(0.29, 0.055, 10, 32)),
    hairTop: track(new THREE.SphereGeometry(0.518, 32, 7, 0, Math.PI * 2, 0, 0.56)),
    ear: track(new THREE.SphereGeometry(0.09, 12, 10)),
    neck: track(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 16)),
    torso: (() => {
      const prof = [[0, 0], [0.2, 0.005], [0.3, 0.05], [0.355, 0.15], [0.365, 0.27], [0.35, 0.4], [0.315, 0.52], [0.25, 0.61], [0.15, 0.665], [0, 0.68]]
        .map(([x, y]) => new THREE.Vector2(x, y));
      const g = new THREE.LatheGeometry(prof, 40); g.rotateY(Math.PI); return track(g);   // u=0.5 faces +z
    })(),
    arm: track(new THREE.CapsuleGeometry(0.085, 0.24, 6, 14)),
    sleeve: track(new THREE.CylinderGeometry(0.112, 0.118, 0.16, 16, 1, true)),
    hand: track(new THREE.SphereGeometry(0.108, 16, 12)),
    thumb: track(new THREE.CapsuleGeometry(0.038, 0.05, 4, 8)),
    finger: track(new THREE.CapsuleGeometry(0.036, 0.11, 4, 8)),
    leg: track(new THREE.CapsuleGeometry(0.105, 0.14, 6, 14)),
    foot: track(new THREE.SphereGeometry(0.125, 16, 12)),
    collar: track(new THREE.TorusGeometry(0.15, 0.04, 10, 24)),
    bun: track(new THREE.SphereGeometry(0.17, 20, 14)),
    curl: track(new THREE.SphereGeometry(0.13, 14, 10)),
    longHair: track(new THREE.CapsuleGeometry(0.36, 0.3, 8, 20)),
    sprite: null,
  };
  // mask band (worn + prop): a strip around the eye line, eye holes cut by alpha
  const maskTex = (() => {
    const c = cnv(512, 64), g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 64);
    g.globalCompositeOperation = 'destination-out';
    for (const u of [0.25 - 0.038, 0.25 + 0.038]) { g.beginPath(); g.ellipse(u * 512, 17, 15, 12, 0, 0, 6.28); g.fill(); }
    const t = tex(c, { srgb: false }); return track(t);
  })();
  G.mask = track(new THREE.SphereGeometry(0.525, 48, 6, 0, Math.PI * 2, Math.PI / 2 - 0.17, 0.3));

  // ---- shared materials (cached by key)
  const mats = new Map();
  const M = (key, make) => { if (!mats.has(key)) mats.set(key, make()); return mats.get(key); };
  const felt = (col, extra = {}) => M('felt' + col + JSON.stringify(extra), () => toyMaterial(col, { kind: 'felt', lit: true, ...extra }));
  const vinyl = (col) => M('vinyl' + col, () => toyMaterial(col, { kind: 'rubber', roughness: 0.55, sheen: 0.35, clearcoat: 0.15, lit: true }));
  const plastic = (col, extra = {}) => M('plastic' + col + JSON.stringify(extra), () => toyMaterial(col, { kind: 'plastic', lit: true, ...extra }));
  const wood = (col) => M('wood' + col, () => toyMaterial(col, { kind: 'wood', lit: true, map: tex(woodCanvas(col, 256, 256, hash(col)), { aniso }) }));
  const metal = (col) => M('metal' + col, () => toyMaterial(col, { kind: 'metal', lit: true }));
  const knitMat = (col, stripes) => M('knit' + col + (stripes || ''), () => {
    const c = knitCanvas(col, { stripes: stripes ? [[0.3, 0.36, shade(col, 1.35)], [0.4, 0.43, stripes]] : null, rib: !!stripes });
    return toyMaterial(col === '#ffffff' ? col : '#ffffff', { kind: 'felt', lit: true, map: tex(c, { aniso }), bumpMap: tex(c, { srgb: false }), bumpScale: 1.2, sheen: 1 });
  });

  // ---- outfits: torso map, sleeve material, long/short sleeves, pants, footwear
  function outfitSpec(o, person) {
    switch (o) {
      case 'hawaiian': return { torso: M('haw' + person.shirt, () => toyMaterial('#ffffff', { kind: 'felt', sheen: 0.4, roughness: 0.8, lit: true, map: tex(hawaiianCanvas(person.shirt), { aniso }) })),
        sleeve: felt(person.shirt), shortSleeve: true, pants: felt('#c9b48a'), collar: felt(shade(person.shirt, 0.85)), feet: 'sandals' };
      case 'burglar-mask': return { torso: M('stripe', () => toyMaterial('#ffffff', { kind: 'felt', lit: true, map: tex(stripeCanvas(), { aniso, repeat: [3, 1] }) })),
        sleeve: felt('#17171a'), shortSleeve: false, pants: felt('#1c1c20'), collar: felt('#17171a'), feet: 'sneakers', mask: true, beanie: true };
      case 'pajamas': return { torso: M('pj', () => toyMaterial('#ffffff', { kind: 'felt', lit: true, sheen: 0.7, map: tex(pajamaCanvas(), { aniso }) })),
        sleeve: M('pjs', () => toyMaterial('#ffffff', { kind: 'felt', lit: true, sheen: 0.7, map: tex(pajamaCanvas(), { aniso, repeat: [0.5, 1] }) })), shortSleeve: false,
        pants: M('pjp', () => toyMaterial('#ffffff', { kind: 'felt', lit: true, sheen: 0.7, map: tex(pajamaCanvas(), { aniso, repeat: [0.5, 1] }) })), collar: felt('#7d9fc4'), feet: 'bare' };
      case 'tshirt': return { torso: M('tee' + person.shirt, () => toyMaterial('#ffffff', { kind: 'felt', sheen: 0.5, roughness: 0.85, lit: true, map: tex(teeCanvas(person.shirt), { aniso }) })),
        sleeve: felt(person.shirt), shortSleeve: true, pants: felt('#3b4a66'), collar: felt(shade(person.shirt, 0.8)), feet: 'sneakers' };
      case 'sweater': default: return { torso: knitMat(person.sweater, CREAM), sleeve: knitMat(person.sweater), shortSleeve: false,
        pants: felt('#3b4a66'), collar: felt(shade(person.sweater, 0.85)), feet: 'sneakers' };
    }
  }

  // ---- faces
  const faces = {};                // name -> { texture, skin, hair, source }
  const faceListeners = new Map(); // name -> Set(toy)
  function loadImage(url) {
    return new Promise((res) => {
      if (!url) return res(null);
      if (typeof url !== 'string') return res(url);
      const img = new Image(); let done = false;
      const fin = (v) => { if (!done) { done = true; res(v); } };
      img.onload = () => fin(img); img.onerror = () => fin(null);
      setTimeout(() => fin(null), 8000);
      img.src = url;
    });
  }
  function processFace(img, name, source) {
    try {
      const c = cnv(512), g = c.getContext('2d');
      g.drawImage(img, 0, 0, 512, 512);
      const d = g.getImageData(0, 0, 512, 512).data;   // throws if tainted (file:// without access) -> fallback
      // robust average: keep pixels between the given luminance percentiles (skips eyes, nostrils, glare)
      const avg = (x0, x1, y0, y1, minA, p0 = 0.1, p1 = 0.9) => {
        const px = [];
        for (let y = Math.floor(y0 * 512); y < y1 * 512; y += 3) for (let x = Math.floor(x0 * 512); x < x1 * 512; x += 3) {
          const i = (y * 512 + x) * 4; if (d[i + 3] < minA) continue;
          px.push([d[i], d[i + 1], d[i + 2], d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11]);
        }
        if (px.length < 12) return null;
        px.sort((a, b) => a[3] - b[3]);
        let r = 0, gg = 0, b = 0, n = 0;
        for (let k = Math.floor(px.length * p0); k < Math.floor(px.length * p1); k++) { r += px[k][0]; gg += px[k][1]; b += px[k][2]; n++; }
        return n ? new THREE.Color().setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace) : null;
      };
      const skin = (avg(0.3, 0.7, 0.5, 0.72, 220, 0.55, 0.9) || avg(0.35, 0.65, 0.4, 0.8, 150, 0.5, 0.9));
      if (skin) skin.lerp(new THREE.Color(1, 0.93, 0.86), 0.1);
      const hair = avg(0.36, 0.64, 0.1, 0.2, 160, 0.1, 0.6);
      // Blend the photo into the vinyl head: photo (inner soft oval) over an "edge" layer of the head's own skin colour
      // (hair colour at the top), which itself fades out at the decal edge. Head and decal edge then match: no porthole ring.
      const fm = faceMask, css = (col) => '#' + col.getHexString(THREE.SRGBColorSpace);
      const oval = (rx, ry, inner, dy) => {
        const mk = cnv(512), mg = mk.getContext('2d');
        mg.translate(256, 256 + dy * 512); mg.scale(rx / ry, 1);
        const gr = mg.createRadialGradient(0, 0, ry * 512 * inner, 0, 0, ry * 512);
        gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        mg.fillStyle = gr; mg.fillRect(-1024, -1024, 2048, 2048); return mk;
      };
      g.globalCompositeOperation = 'destination-in'; g.drawImage(oval(fm.rx, fm.ry, fm.inner, fm.dy), 0, 0); g.globalCompositeOperation = 'source-over';
      const out = cnv(512), og = out.getContext('2d');
      og.fillStyle = skin ? css(skin) : '#e0b896'; og.fillRect(0, 0, 512, 512);
      if (hair) { const lg = og.createLinearGradient(0, 0, 0, 512); const hc = css(hair);
        lg.addColorStop(0, hc); lg.addColorStop(0.16, hc); lg.addColorStop(0.3, hc + '00'); og.fillStyle = lg; og.fillRect(0, 0, 512, 512); }
      og.globalCompositeOperation = 'destination-in'; og.drawImage(oval(0.49, 0.5, 0.86, 0), 0, 0);
      og.globalCompositeOperation = 'source-over'; og.drawImage(c, 0, 0);
      const t = tex(out, { aniso }); t.needsUpdate = true;
      return { texture: t, skin, hair, source };
    } catch (e) { return null; }
  }
  function neutralFace(name) {
    const p = PEOPLE[name] || DEFAULT_PERSON;
    return { texture: tex(neutralFaceCanvas(name), { aniso }), skin: new THREE.Color(p.skin), hair: new THREE.Color(p.hair), source: 'neutral' };
  }
  async function loadFace(name) {
    const tries = [[overrides[name], 'override'], [faceBase + name + '.png', 'photo'], [faceBase + 'PLACEHOLDER_' + name + '.png', 'placeholder']];
    let f = null;
    for (const [u, src] of tries) { if (!u) continue; const img = await loadImage(u); if (img) { f = processFace(img, name, src); if (f) break; } }
    if (!f) f = neutralFace(name);
    faces[name] = f;
    (faceListeners.get(name) || []).forEach(t => t._applyFace(f));
    return f;
  }
  const faceReady = Promise.all(TEAM.map(n => loadFace(n).catch(() => (faces[n] = neutralFace(n)))))
    .then(() => faces).catch(() => faces);

  // ---- stickers (shared textures)
  const stickerTex = {};
  const sTex = (type) => (stickerTex[type] ||= track(tex(stickerCanvas(type), { aniso })));
  const spriteMat = (type) => M('sprite' + type, () => new THREE.SpriteMaterial({ map: sTex(type), transparent: true, depthWrite: false }));

  // ================================================================================== make a toy
  function make(name, outfit = 'sweater', o = {}) {
    name = String(name || '').toLowerCase();
    const person = PEOPLE[name] || DEFAULT_PERSON;
    const ph = hash(name) * 6.28;
    const group = new THREE.Group(); group.name = 'toy:' + name;
    const rig = new THREE.Group(); group.add(rig);                         // squash & stretch (scaled at the feet)
    const pelvis = new THREE.Group(); pelvis.position.y = 0.55; rig.add(pelvis);
    const chest = new THREE.Group(); chest.position.y = -0.12; pelvis.add(chest);   // bends at the hips
    const shadowMeshes = [];
    const add = (parent, geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; parent.add(m); shadowMeshes.push(m); return m; };

    // skin / hair materials (per toy: tinted from the face photo when it arrives)
    const skinMat = toyMaterial(person.skin, { kind: 'rubber', roughness: 0.55, sheen: 0.3, clearcoat: 0.12, lit: true });
    const hairMat = toyMaterial(person.hair, { kind: 'felt', sheen: 0.8, roughness: 0.9, lit: true });
    const faceMat = new THREE.MeshPhysicalMaterial({ map: (faces[name] || neutralFace(name)).texture, transparent: true, roughness: 0.55,
      sheen: 0.3, sheenRoughness: 0.6, sheenColor: new THREE.Color(1, 0.95, 0.9), clearcoat: 0.12, clearcoatRoughness: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });

    // torso + collar
    const torso = add(chest, G.torso, felt(person.sweater)); torso.position.y = 0.34 - 0.55 + 0.12;
    const collar = add(chest, G.collar, felt('#888')); collar.rotation.x = Math.PI / 2; collar.position.y = torso.position.y + 0.655; collar.scale.set(1, 1, 0.8);
    const neck = add(chest, G.neck, skinMat); neck.position.y = torso.position.y + 0.7;

    // head
    const headPivot = new THREE.Group(); headPivot.position.y = torso.position.y + 0.68; chest.add(headPivot);
    const head = new THREE.Group(); head.position.y = 0.47; headPivot.add(head);
    const headMesh = add(head, G.head, skinMat);
    const faceMesh = new THREE.Mesh(G.face, faceMat); faceMesh.rotation.x = 0.07; faceMesh.renderOrder = 2; faceMesh.receiveShadow = true; head.add(faceMesh);
    const earL = add(head, G.ear, skinMat); earL.position.set(0.49, -0.02, 0.0); earL.scale.set(0.55, 1, 0.8);
    const earR = add(head, G.ear, skinMat); earR.position.set(-0.49, -0.02, 0.0); earR.scale.set(0.55, 1, 0.8);
    const hair = new THREE.Group(); head.add(hair);
    const hairCap = add(hair, G.hair, hairMat);
    const hairTop = add(hair, G.hairTop, hairMat);   // fringe line sits just above the face oval
    if (person.hairStyle === 'long' || person.hairStyle === 'bangs') {
      const lh = add(hair, G.longHair, hairMat); lh.position.set(0, -0.32, -0.16); lh.scale.set(1.22, 1, 0.72);
      earL.visible = earR.visible = false;
    }
    if (person.hairStyle === 'bun') { const b = add(hair, G.bun, hairMat); b.position.set(0, 0.42, -0.28); }
    if (person.hairStyle === 'curly') {
      for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.225, c = add(hair, G.curl, hairMat); c.position.set(Math.sin(a) * 0.42, 0.33 + 0.04 * Math.cos(i * 2.1), Math.cos(a) * 0.1 - 0.05); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, c = add(hair, G.curl, hairMat); c.position.set(Math.cos(a) * 0.3, 0.4, Math.sin(a) * 0.25 - 0.12); }
    }
    // burglar mask band + beanie (only visible with the burglar outfit)
    const maskMat = toyMaterial('#121214', { kind: 'felt', alphaMap: maskTex, alphaTest: 0.5, side: THREE.DoubleSide, lit: true });
    const mask = add(faceMesh, G.mask, maskMat); mask.position.set(0, 0, 0);
    const tails = new THREE.Group(); mask.add(tails); tails.position.set(0, 0.1, -0.5);
    for (const s of [-1, 1]) { const tl = add(tails, G.arm, maskMat.isMeshPhysicalMaterial ? felt('#121214') : maskMat); tl.scale.set(0.5, 0.55, 0.25); tl.position.set(s * 0.07, -0.12, -0.03); tl.rotation.z = s * 0.5; }
    const beanieMat = felt('#2a2a30');
    const beanie = add(head, G.hairTop, beanieMat); beanie.scale.setScalar(1.04);
    const cuff = add(head, G.cuff, beanieMat); cuff.rotation.x = Math.PI / 2; cuff.position.set(0, 0.42, 0); cuff.scale.set(1, 1, 0.9);

    // arms (pivot at the shoulder; arm hangs down -y; hand group at the end)
    function makeArm(side) {
      const pivot = new THREE.Group(); pivot.position.set(side * 0.33, torso.position.y + 0.55, 0); pivot.rotation.order = 'YXZ'; chest.add(pivot);
      const arm = add(pivot, G.arm, felt('#888')); arm.position.y = -0.17;
      const sleeve = add(pivot, G.sleeve, felt('#888')); sleeve.position.y = -0.06;
      const hand = new THREE.Group(); hand.position.y = -0.38; pivot.add(hand);
      const handMesh = add(hand, G.hand, skinMat);
      const thumb = add(hand, G.thumb, skinMat); thumb.position.set(-side * 0.02, 0.0, 0.09); thumb.rotation.x = 0.6;
      const holder = new THREE.Group(); hand.add(holder);
      return { pivot, arm, sleeve, hand, handMesh, thumb, holder };
    }
    const L = makeArm(1), R = makeArm(-1);
    const finger = add(R.hand, G.finger, skinMat); finger.position.set(0, -0.12, 0.02);
    // legs + feet
    const footMats = { sneaker: plastic('#f2efe8', { roughness: 0.55 }), sole: vinyl('#d8573f') };
    function makeLeg(side) {
      const pivot = new THREE.Group(); pivot.position.set(side * 0.145, -0.15, 0); pivot.rotation.order = 'YXZ'; pelvis.add(pivot);
      const leg = add(pivot, G.leg, felt('#3b4a66')); leg.position.y = -0.15;
      const foot = new THREE.Group(); foot.position.set(0, -0.33, 0.05); pivot.add(foot);
      const shoe = add(foot, G.foot, footMats.sneaker); shoe.scale.set(1.0, 0.62, 1.5);
      const shoeSole = add(foot, G.foot, footMats.sole); shoeSole.scale.set(1.04, 0.25, 1.54); shoeSole.position.y = -0.045;
      const bare = add(foot, G.foot, skinMat); bare.scale.set(0.9, 0.55, 1.38); bare.position.y = 0.0;
      const sandal = makeSandal(0.42, true); sandal.position.set(0, -0.07, 0.0); foot.add(sandal);
      return { pivot, leg, foot, shoe, shoeSole, bare, sandal };
    }
    const LL = makeLeg(1), RL = makeLeg(-1);
    // contact shadow (stays on the floor at the toy's origin)
    const blob = contactShadowPlane({ size: 1.5, opacity: 0.55 }); blob.position.y = 0.004; group.add(blob);

    // sticker objects
    const stickers = {};
    const sprite = (type, s) => { const sp = new THREE.Sprite(spriteMat(type)); sp.scale.setScalar(s); sp.visible = false; sp.renderOrder = 10; sp.userData.keepMaterial = true; return sp; };
    stickers.sweat = sprite('sweat', 0.28); stickers.sweat.position.set(0.5, 0.28, 0.32); head.add(stickers.sweat);
    stickers.anger = sprite('anger', 0.3); stickers.anger.position.set(-0.42, 0.42, 0.3); head.add(stickers.anger);
    stickers['!'] = sprite('!', 0.55); stickers['!'].position.set(0.05, 0.98, 0); head.add(stickers['!']);
    stickers['?'] = sprite('?', 0.55); stickers['?'].position.set(0.05, 0.98, 0); head.add(stickers['?']);
    stickers.stars = new THREE.Group(); stickers.stars.visible = false; head.add(stickers.stars);
    for (let i = 0; i < 4; i++) { const s = sprite('star', 0.2); s.visible = true; stickers.stars.add(s); }
    stickers.spiral = new THREE.Group(); stickers.spiral.visible = false; faceMesh.add(stickers.spiral);
    const spMat = M('spiralMat', () => new THREE.MeshBasicMaterial({ map: sTex('spiral'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    for (const sx of [-1, 1]) {
      const p = new THREE.Mesh(M('spiralGeo', () => new THREE.PlaneGeometry(0.2, 0.2)), spMat); p.userData.keepMaterial = true; p.renderOrder = 5;
      const v = new THREE.Vector3(sx * 0.118, 0.05, 0); v.z = Math.sqrt(0.503 * 0.503 - v.x * v.x - v.y * v.y) + 0.012;
      p.position.copy(v); p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v.clone().normalize()); stickers.spiral.add(p);
    }
    const stickerOn = {};

    // held prop
    let heldProp = null, heldType = null, heldUpright = false, hat = null;
    const UPRIGHT = new Set(['corona', 'letters', 'ladder-letter', 'sandal']);

    // ---------------- state
    const state = { pose: { ...POSES.stand }, weights: { stand: 1 }, sq: 0, sqAxis: 'y', tilt: 0, lookX: 0, lookY: 0, pop: 1, shake: 0, idle: 1 };
    let cur = { ...POSES.stand, _sq: 0 }, lastT = 0, outfitName = null, footwear = null;
    const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();

    function resolvePose(p) { return typeof p === 'string' ? (POSES[p] || POSES.stand) : Object.assign({ ...POSES.stand }, p || {}); }

    function apply() {
      const c = cur, s = state;
      // root
      pelvis.position.set(0, 0.55 + c.y, 0);
      pelvis.rotation.set(c.rx, c.ry, c.rz, 'YXZ');
      chest.rotation.set(c.lean, c.twist, c.side, 'YXZ');
      headPivot.rotation.set(c.hx - s.lookY * 0.35, c.hy + s.lookX * 0.55, c.hz + s.tilt, 'YXZ');
      L.pivot.rotation.set(-c.aLf, c.aLs, c.aLo); R.pivot.rotation.set(-c.aRf, -c.aRs, -c.aRo);
      LL.pivot.rotation.set(-c.lLf, 0, c.lLo); RL.pivot.rotation.set(-c.lRf, 0, -c.lRo);
      finger.visible = c.finger > 0.5 && !heldProp;
      // squash & stretch, volume-preserving, about the feet
      const a = Math.max(-0.7, Math.min(1.5, s.sq + (c._sq || 0))), k = 1 + a, inv = 1 / Math.sqrt(k);
      if (s.sqAxis === 'x') rig.scale.set(k, inv, inv); else if (s.sqAxis === 'z') rig.scale.set(inv, inv, k); else rig.scale.set(inv, k, inv);
      head.scale.setScalar(s.pop);
      // held props that stay upright regardless of the arm
      if (heldProp && heldUpright) {
        group.updateWorldMatrix(true, true);
        R.hand.getWorldQuaternion(_q); group.getWorldQuaternion(_q2);
        R.holder.quaternion.copy(_q.invert().multiply(_q2));
      }
    }

    function setPose(p, k = 1, from = 'stand') {
      k = Math.max(0, Math.min(1, k));
      const A = resolvePose(from), B = resolvePose(p);
      const out = { _sq: 0 }; for (const c of CH) out[c] = A[c] + (B[c] - A[c]) * k;
      state.pose = out;
      state.weights = {}; if (typeof from === 'string') state.weights[from] = 1 - k; if (typeof p === 'string') state.weights[p] = (state.weights[p] || 0) + k;
      update(lastT); return api;
    }

    function update(t = 0) {
      lastT = t;
      const s = state, c = { ...s.pose, _sq: 0 };
      // generic idle: breath + bob + sway (subtle, never fights the pose)
      const id = s.idle, b = Math.sin(t * 1.85 + ph);
      c.hx += id * 0.03 * Math.sin(t * 1.85 + ph + 0.7); c.hz += id * 0.025 * Math.sin(t * 1.2 + ph);
      c.aLo += id * 0.03 * Math.sin(t * 1.85 + ph + 1); c.aRo += id * 0.03 * Math.sin(t * 1.85 + ph + 1.4);
      c.y += id * 0.008 * b;
      torso.scale.set(1 - 0.007 * b * id, 1 + 0.014 * b * id, 1 - 0.007 * b * id);
      for (const [pn, w] of Object.entries(s.weights)) if (w > 0.001 && IDLE[pn]) { const before = { ...c }; IDLE[pn](t, c); for (const ch in c) c[ch] = before[ch] + (c[ch] - before[ch]) * w * id; }
      if (s.shake) { c.hy += s.shake * 0.35 * Math.sin(t * 38); c.rz += s.shake * 0.08 * Math.sin(t * 31 + 1); }
      cur = c;
      // stickers
      if (stickerOn.stars) stickers.stars.children.forEach((sp, i) => { const a = t * 2.6 + i * Math.PI / 2; sp.position.set(Math.cos(a) * 0.56, 0.62 + 0.06 * Math.sin(a * 2), Math.sin(a) * 0.4); sp.material.rotation = 0; });
      if (stickerOn.sweat) { const d = (t * 0.6) % 1; stickers.sweat.position.set(0.5, 0.3 - 0.12 * ease(d), 0.32); stickers.sweat.scale.setScalar(0.28 * (0.9 + 0.1 * Math.sin(t * 5))); }
      for (const g of ['!', '?']) if (stickerOn[g]) { stickers[g].position.y = 0.98 + 0.05 * Math.abs(Math.sin(t * 5)); stickers[g].scale.setScalar(0.55 * (1 + 0.06 * Math.sin(t * 10))); }
      if (stickerOn.anger) stickers.anger.scale.setScalar(0.3 * (1 + 0.15 * Math.max(0, Math.sin(t * 9))));
      if (stickerOn.spiral) stickers.spiral.children.forEach((p, i) => { p.rotation.z = -t * 6 * (i ? 1 : -1); });
      apply(); return api;
    }

    function setFootwear(fw) {
      footwear = fw;
      for (const [leg, isLeft] of [[LL, true], [RL, false]]) {
        let f = fw; if (o.oneSandal) f = isLeft ? 'sandals' : 'bare';
        leg.shoe.visible = leg.shoeSole.visible = f === 'sneakers';
        leg.bare.visible = f !== 'sneakers';
        leg.sandal.visible = f === 'sandals';
      }
    }
    function setOutfit(name2) {
      const spec = outfitSpec(OUTFITS.includes(name2) ? name2 : 'sweater', person); outfitName = name2;
      torso.material = spec.torso; collar.material = spec.collar;
      for (const A of [L, R]) { A.arm.material = spec.shortSleeve ? skinMat : spec.sleeve; A.sleeve.material = spec.sleeve; A.sleeve.visible = spec.shortSleeve; }
      LL.leg.material = RL.leg.material = spec.pants;
      mask.visible = !!spec.mask; beanie.visible = cuff.visible = !!spec.beanie; hair.visible = !spec.beanie;
      setFootwear(o.footwear || spec.feet);
      if (!LIT) setLitMode(group, false);
      return api;
    }

    function hold(type, extra = {}) {
      if (heldProp) { R.holder.remove(heldProp); heldProp = null; }
      heldType = type || null; heldUpright = UPRIGHT.has(type);
      R.holder.quaternion.identity(); R.holder.position.set(0, 0, 0);
      if (!type) { update(lastT); return api; }
      let p = null;
      try {
        if (type === 'ladder-letter') { p = props.ceilingLetter(extra.letter || o.letter || 'A', { height: 0.55 }); p.position.set(0, 0.02, 0.1); }
        else if (type === 'letters') { p = new THREE.Group(); [...(extra.letters || o.letters || 'FIN')].slice(0, 4).forEach((ch, i, arr) => { const l = props.ceilingLetter(ch, { height: 0.32 }); l.position.set((i - (arr.length - 1) / 2) * 0.24, -0.05 + Math.abs(i - (arr.length - 1) / 2) * -0.03, 0.12 + i * 0.01); l.rotation.z = (i - (arr.length - 1) / 2) * -0.15; p.add(l); }); }
        else if (type === 'nerf-gun') { p = props.nerfGun(); p.rotation.x = Math.PI / 2; p.position.set(0, -0.02, 0); p.scale.setScalar(0.9); }
        else if (type === 'flashlight') { p = props.flashlight({ beam: extra.beam ?? o.beam ?? true }); p.rotation.x = Math.PI / 2; p.position.set(0, -0.02, 0); }
        else if (type === 'corona') { p = props.coronaBottle(true); p.position.set(0, -0.2, 0.08); p.scale.setScalar(0.85); }
        else if (type === 'sandal') { p = props.sandal(); p.rotation.set(-1.25, 0, 0); p.position.set(0, -0.06, 0.1); p.scale.setScalar(0.8); }
      } catch (e) { console.warn('[toy] prop failed', type, e); p = null; }
      if (p) { const w = new THREE.Group(); w.add(p); heldProp = w; R.holder.add(w); if (!LIT) setLitMode(w, false); }
      update(lastT); return api;
    }

    function wear(obj) {   // put something on the head (tiki hat, crown...). wear(null) removes. 'tikiHat' builds the prop.
      if (hat) { head.remove(hat); hat = null; }
      if (obj === 'tikiHat') obj = props.tikiHat();
      if (obj) { hat = obj; hat.position.set(0, 0.36, -0.02); hat.rotation.set(-0.12, 0, 0.08); head.add(hat); if (!LIT) setLitMode(hat, false); }
      return api;
    }

    function _applyFace(f) {
      faceMat.map = f.texture; faceMat.needsUpdate = true;
      if (faceMat.userData._unlitTwin) { faceMat.userData._unlitTwin.map = f.texture; faceMat.userData._unlitTwin.needsUpdate = true; }
      if (f.skin) { skinMat.color.copy(f.skin); if (skinMat.sheenColor) skinMat.sheenColor.copy(f.skin).lerp(new THREE.Color(1, 1, 1), 0.4); skinMat.userData._unlitTwin?.color.copy(f.skin); }
      if (f.hair && (!f.skin || Math.abs(lum(f.hair) - lum(f.skin)) > 0.12)) { hairMat.color.copy(f.hair); hairMat.userData._unlitTwin?.color.copy(f.hair); }
    }
    const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

    const api = {
      name, group, head, faceMesh, body: torso, armL: L.pivot, armR: R.pivot, legL: LL.pivot, legR: RL.pivot,
      handL: L.hand, handR: R.hand, headPivot, pelvis, chest, parts: { L, R, LL, RL, hair, mask, blob, stickers, torso },
      get outfit() { return outfitName; }, get holding() { return heldType; },
      setPose, update, setOutfit, hold, wear, _applyFace,
      squash(amount = 0, axis = 'y') { state.sq = amount; state.sqAxis = axis; apply(); return api; },
      tilt(angle = 0) { state.tilt = angle; apply(); return api; },
      look(x = 0, y = 0) { state.lookX = Math.max(-1.5, Math.min(1.5, x)); state.lookY = Math.max(-1.5, Math.min(1.5, y)); apply(); return api; },
      pop(s = 1) { state.pop = s; apply(); return api; },              // head scale-pop (1 = normal)
      shake(amount = 0) { state.shake = amount; return api; },          // takes effect on the next update(t)
      idle(amount = 1) { state.idle = amount; return api; },            // 0 freezes the breathing/bob (bullet time)
      sticker(type, on = true) {
        const key = type === 'stars' || type === 'star' ? 'stars' : type;
        if (!stickers[key]) return api; stickerOn[key] = !!on; stickers[key].visible = !!on;
        if (key === '!' && on) { stickerOn['?'] = false; stickers['?'].visible = false; }
        if (key === '?' && on) { stickerOn['!'] = false; stickers['!'].visible = false; }
        update(lastT); return api;
      },
      setFootwear,
      setLit(on) { setLitMode(group, on); return api; },
      dispose() {
        group.parent?.remove(group); all.delete(api);
        faceListeners.get(name)?.delete(api);
        skinMat.dispose(); hairMat.dispose(); faceMat.dispose(); maskMat.dispose();
        blob.geometry.dispose(); blob.material.dispose();
      },
    };
    group.userData.toy = api;
    // init
    if (!faceListeners.has(name)) faceListeners.set(name, new Set());
    faceListeners.get(name).add(api);
    if (faces[name]) _applyFace(faces[name]);
    setOutfit(outfit);
    if (o.holding) hold(o.holding);
    if (o.hat) wear(o.hat === true ? 'tikiHat' : o.hat);
    if (o.scale) group.scale.setScalar(o.scale);
    setPose('stand', 1);
    all.add(api);
    if (!LIT) setLitMode(group, false);
    return api;
  }

  // ================================================================================== props
  function makeSandal(len = 0.62, onFoot = false) {
    const g = new THREE.Group(); g.name = 'sandal';
    const w = len * 0.42;
    const sh = new THREE.Shape();
    sh.moveTo(0, -len / 2);
    sh.bezierCurveTo(w * 0.6, -len / 2, w * 0.5, -len * 0.1, w * 0.48, 0);
    sh.bezierCurveTo(w * 0.62, len * 0.25, w * 0.58, len / 2, 0, len / 2);
    sh.bezierCurveTo(-w * 0.58, len / 2, -w * 0.62, len * 0.25, -w * 0.48, 0);
    sh.bezierCurveTo(-w * 0.5, -len * 0.1, -w * 0.6, -len / 2, 0, -len / 2);
    const geo = M('sandalGeo' + len, () => { const e = new THREE.ExtrudeGeometry(sh, { depth: len * 0.06, bevelEnabled: true, bevelThickness: len * 0.02, bevelSize: len * 0.02, bevelSegments: 2, curveSegments: 10 }); e.rotateX(-Math.PI / 2); return e; });
    const sole = new THREE.Mesh(geo, vinyl('#2a8f94')); sole.castShadow = true; sole.receiveShadow = true; g.add(sole);
    const top = new THREE.Mesh(geo, vinyl('#f3e7cf')); top.scale.set(0.92, 0.35, 0.94); top.position.y = len * 0.07; g.add(top);
    const strapMat = vinyl('#7a4a2a');
    const pts = (s) => new THREE.CatmullRomCurve3([new THREE.Vector3(0, len * 0.08, len * 0.3), new THREE.Vector3(s * w * 0.25, len * 0.22, len * 0.12),
      new THREE.Vector3(s * w * 0.42, len * 0.18, -len * 0.02), new THREE.Vector3(s * w * 0.47, len * 0.08, -len * 0.08)]);
    for (const s of [-1, 1]) {
      const tg = M('strap' + len + s, () => new THREE.TubeGeometry(pts(s), 12, len * 0.028, 8));
      const m = new THREE.Mesh(tg, strapMat); m.castShadow = true; g.add(m);
    }
    if (onFoot) g.scale.set(1, 1, 1);
    return g;
  }

  const props = {
    ladder({ height = 2.6 } = {}) {
      const g = new THREE.Group(); g.name = 'ladder';
      const rail = wood('#c58d55'), step = wood('#e3b778'), cap = plastic('#d8573f');
      const tilt = 0.17, w = 0.95, n = 5;
      const railGeo = M('ladderRail' + height, () => new THREE.BoxGeometry(0.09, height, 0.09));
      for (const s of [-1, 1]) {
        const f = new THREE.Mesh(railGeo, rail); f.position.set(s * w / 2, height / 2, 0.22); f.rotation.x = tilt; f.castShadow = f.receiveShadow = true; g.add(f);
        const b = new THREE.Mesh(railGeo, rail); b.position.set(s * w / 2 * 0.9, height / 2, -0.25); b.rotation.x = -tilt; b.castShadow = true; g.add(b);
        const foot = new THREE.Mesh(M('ladderFoot', () => new THREE.CylinderGeometry(0.07, 0.08, 0.06, 12)), vinyl('#2a2a2e'));
        foot.position.set(s * w / 2, 0.03, 0.22 + Math.sin(tilt) * height / 2); g.add(foot);
      }
      const steps = [];
      for (let i = 1; i <= n; i++) {
        const y = i * height / (n + 1), zoff = 0.22 + Math.sin(tilt) * (height / 2 - y);
        const s = new THREE.Mesh(M('ladderStep', () => new THREE.BoxGeometry(w, 0.05, 0.2)), step); s.position.set(0, y, zoff); s.castShadow = s.receiveShadow = true; g.add(s);
        steps.push(new THREE.Vector3(0, y + 0.025, zoff));
      }
      const top = new THREE.Mesh(M('ladderTop', () => new THREE.BoxGeometry(w + 0.16, 0.1, 0.42)), cap); top.position.set(0, height + 0.02, 0); top.castShadow = top.receiveShadow = true; g.add(top);
      const bar = new THREE.Mesh(M('ladderBar', () => new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8)), metal('#c8c8cc')); bar.rotation.x = Math.PI / 2; bar.position.set(0, height * 0.45, 0); g.add(bar);
      g.userData.steps = steps; g.userData.topY = height + 0.07;
      all.add({ group: g }); return g;
    },
    ceilingLetter(ch = 'A', { height = 0.6, color = null } = {}) {
      const pal = [GOLD, RED, TEAL, PEACH, CREAM];
      const col = color || pal[String(ch).toUpperCase().charCodeAt(0) % pal.length];
      const geo = M('letter' + ch + height, () => letterGeometry(ch, height, 0.62));
      const m = new THREE.Mesh(geo, M('foam' + col, () => toyMaterial(col, { kind: 'felt', roughness: 0.85, sheen: 0.6, lit: true })));
      m.castShadow = m.receiveShadow = true; m.name = 'letter:' + ch;
      const g = new THREE.Group(); g.add(m); m.position.y = -height / 2;   // group origin = letter centre
      all.add({ group: g }); return g;
    },
    wheelchair() {
      const g = new THREE.Group(); g.name = 'wheelchair';
      const frame = metal('#c9ccd2'), seat = felt('#24365a'), tire = vinyl('#1d1d20'), hub = plastic('#e5e1d8');
      const tube = (len, r = 0.022) => M('wcTube' + len + r, () => new THREE.CylinderGeometry(r, r, len, 10));
      const addM = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
      const W = 0.5;
      // seat + backrest (sling)
      addM(M('wcSeat', () => new THREE.BoxGeometry(2 * W - 0.06, 0.07, 0.58)), seat, 0, 0.41, 0.0);
      addM(M('wcBack', () => new THREE.BoxGeometry(2 * W - 0.06, 0.52, 0.05)), seat, 0, 0.72, -0.3, -0.12);
      for (const s of [-1, 1]) {
        // big wheel: tire + rim + spokes + push rim
        const wz = -0.08, wy = 0.4, wx = s * (W + 0.06);
        addM(M('wcTire', () => new THREE.TorusGeometry(0.38, 0.035, 10, 40)), tire, wx, wy, wz, 0, Math.PI / 2);
        addM(M('wcRim', () => new THREE.TorusGeometry(0.33, 0.012, 6, 40)), frame, wx + s * 0.05, wy, wz, 0, Math.PI / 2);
        addM(M('wcHub', () => new THREE.CylinderGeometry(0.05, 0.05, 0.06, 14)), hub, wx, wy, wz, 0, 0, Math.PI / 2);
        for (let i = 0; i < 6; i++) addM(tube(0.68, 0.008), frame, wx, wy, wz, i * Math.PI / 6, 0, 0);
        // caster
        addM(M('wcCaster', () => new THREE.TorusGeometry(0.075, 0.025, 8, 20)), tire, s * (W - 0.06), 0.1, 0.36, 0, Math.PI / 2);
        addM(tube(0.25), frame, s * (W - 0.06), 0.27, 0.36);
        // side frame
        addM(tube(0.62), frame, s * (W - 0.02), 0.38, 0.05, Math.PI / 2);
        addM(tube(0.62), frame, s * (W - 0.02), 0.72, -0.32, -0.12);
        addM(M('wcHandle', () => new THREE.CapsuleGeometry(0.03, 0.12, 4, 8)), vinyl('#1d1d20'), s * (W - 0.02), 1.02, -0.42, Math.PI / 2 - 0.3);
        addM(M('wcArm', () => new THREE.BoxGeometry(0.06, 0.04, 0.42)), vinyl('#1d1d20'), s * (W - 0.02), 0.62, -0.02);
        addM(tube(0.24), frame, s * (W - 0.02), 0.5, 0.17);
        addM(tube(0.3), frame, s * 0.22, 0.24, 0.5, 0.5);
        addM(M('wcRest', () => new THREE.BoxGeometry(0.2, 0.025, 0.14)), plastic('#2a2a2e'), s * 0.2, 0.1, 0.6);
      }
      g.userData.seat = new THREE.Vector3(0, 0.45, 0);
      all.add({ group: g }); return g;
    },
    tikiHat() {
      const g = new THREE.Group(); g.name = 'tikiHat';
      const prof = [[0.0, 0.3], [0.2, 0.29], [0.28, 0.24], [0.3, 0.1], [0.31, 0.04], [0.6, 0.02], [0.66, 0.0], [0.6, -0.01], [0.31, 0.0], [0.0, 0.0]].map(([x, y]) => new THREE.Vector2(x, y));
      const geo = M('hatGeo', () => new THREE.LatheGeometry(prof.reverse(), 40));
      const straw = M('straw', () => toyMaterial('#ffffff', { kind: 'felt', roughness: 0.85, sheen: 0.3, map: tex(strawCanvas(), { aniso, repeat: [6, 2] }), side: THREE.DoubleSide, lit: true }));
      const h = new THREE.Mesh(geo, straw); h.castShadow = true; h.receiveShadow = true; g.add(h);
      const band = new THREE.Mesh(M('hatBand', () => new THREE.CylinderGeometry(0.305, 0.312, 0.07, 32, 1, true)), felt(TEAL)); band.position.y = 0.075; g.add(band);
      const fl = new THREE.Group(); fl.position.set(0.24, 0.1, 0.17);
      for (let i = 0; i < 5; i++) { const pt = new THREE.Mesh(M('petal', () => new THREE.SphereGeometry(0.05, 10, 8)), felt('#ff7f6e')); const a = i / 5 * 6.28; pt.position.set(Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0); pt.scale.set(1, 1, 0.4); fl.add(pt); }
      const ctr = new THREE.Mesh(M('petal', () => new THREE.SphereGeometry(0.05, 10, 8)), felt(GOLD)); ctr.scale.setScalar(0.45); ctr.position.z = 0.015; fl.add(ctr);
      fl.lookAt(0.6, 0.15, 0.5); g.add(fl);
      all.add({ group: g }); return g;
    },
    coronaBottle(withLime = true) {
      const g = new THREE.Group(); g.name = 'corona';
      const prof = [[0, 0], [0.08, 0], [0.088, 0.01], [0.09, 0.27], [0.08, 0.32], [0.045, 0.4], [0.034, 0.47], [0.036, 0.5], [0.031, 0.51], [0, 0.51]].map(([x, y]) => new THREE.Vector2(x, y));
      const glass = M('glass', () => new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#f3c75a'), roughness: 0.08, transparent: true, opacity: 0.78, clearcoat: 1, clearcoatRoughness: 0.05, ior: 1.5, sheen: 0, emissive: new THREE.Color('#6b4a10'), emissiveIntensity: 0.25 }));
      const b = new THREE.Mesh(M('bottleGeo', () => new THREE.LatheGeometry(prof, 28)), glass); b.castShadow = true; g.add(b);
      const lab = M('labelMat', () => {
        const c = cnv(512, 128), x = c.getContext('2d');
        x.fillStyle = '#f7f3ea'; x.fillRect(0, 0, 512, 128);
        x.fillStyle = '#1f3e8f'; x.fillRect(0, 0, 512, 12); x.fillRect(0, 116, 512, 12);
        x.fillStyle = GOLD; x.fillRect(0, 14, 512, 5); x.fillRect(0, 109, 512, 5);
        x.font = '900 54px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1f3e8f';
        x.fillText('CORONA', 128, 66); x.fillText('CORONA', 384, 66);
        return toyMaterial('#ffffff', { kind: 'paper', map: tex(c, { aniso }), lit: true });
      });
      const label = new THREE.Mesh(M('labelGeo', () => new THREE.CylinderGeometry(0.0915, 0.0915, 0.12, 28, 1, true)), lab); label.position.y = 0.16; label.rotation.y = Math.PI; g.add(label);
      const neckL = new THREE.Mesh(M('neckLabelGeo', () => new THREE.CylinderGeometry(0.0395, 0.046, 0.05, 20, 1, true)), lab); neckL.position.y = 0.415; g.add(neckL);
      if (withLime) {
        const lime = new THREE.Mesh(M('limeGeo', () => new THREE.CylinderGeometry(0.06, 0.06, 0.03, 18, 1, false, 0, Math.PI)),
          [felt('#5f9a2c'), felt('#d6ec9a'), felt('#d6ec9a')]);
        lime.rotation.set(Math.PI / 2, 0, 0.5); lime.position.set(0.01, 0.52, 0.0); lime.castShadow = true; g.add(lime);
      } else {
        const cap = new THREE.Mesh(M('capGeo', () => new THREE.CylinderGeometry(0.04, 0.04, 0.02, 16)), metal('#d9b44a')); cap.position.y = 0.515; g.add(cap);
      }
      all.add({ group: g }); return g;
    },
    sandal() { const s = makeSandal(0.62); all.add({ group: s }); return s; },
    nerfGun() {
      const g = new THREE.Group(); g.name = 'nerfGun';
      const blue = plastic('#2f6fd6'), orange = plastic('#ff7a1a'), yellow = plastic('#f4c430'), grey = plastic('#3a3d44');
      const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, s = null) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); if (s) m.scale.set(...s); m.castShadow = true; g.add(m); return m; };
      add(M('ngBody', () => new THREE.CapsuleGeometry(0.075, 0.32, 6, 14)), blue, 0, 0.13, 0.08, Math.PI / 2, 0, 0, [1, 1, 1.25]);
      add(M('ngBarrel', () => new THREE.CylinderGeometry(0.04, 0.04, 0.26, 14)), grey, 0, 0.15, 0.36, Math.PI / 2);
      add(M('ngTip', () => new THREE.CylinderGeometry(0.052, 0.052, 0.07, 14)), orange, 0, 0.15, 0.5, Math.PI / 2);
      add(M('ngDrum', () => new THREE.CylinderGeometry(0.08, 0.08, 0.1, 6)), orange, 0, 0.12, 0.14, Math.PI / 2);
      add(M('ngGrip', () => new THREE.BoxGeometry(0.07, 0.2, 0.09)), yellow, 0, 0.0, -0.02, -0.3);
      add(M('ngSight', () => new THREE.BoxGeometry(0.03, 0.05, 0.12)), yellow, 0, 0.24, 0.1);
      add(M('ngStock', () => new THREE.BoxGeometry(0.06, 0.12, 0.14)), blue, 0, 0.1, -0.22, 0.2);
      add(M('ngGuard', () => new THREE.TorusGeometry(0.045, 0.012, 6, 14, Math.PI)), yellow, 0, 0.05, 0.07, 0, Math.PI / 2, Math.PI);
      all.add({ group: g }); return g;
    },
    burglarMask() {
      const g = new THREE.Group(); g.name = 'burglarMask';
      const m = new THREE.Mesh(G.mask, toyMaterial('#121214', { kind: 'felt', alphaMap: maskTex, alphaTest: 0.5, side: THREE.DoubleSide, lit: true }));
      m.rotation.y = 0; g.add(m); all.add({ group: g }); return g;
    },
    flashlight({ beam = true, light = false } = {}) {
      const g = new THREE.Group(); g.name = 'flashlight';
      const body = new THREE.Mesh(M('flBody', () => new THREE.CylinderGeometry(0.045, 0.045, 0.28, 16)), vinyl('#2a2a2e')); body.rotation.x = Math.PI / 2; body.position.z = 0.02; body.castShadow = true; g.add(body);
      const headM = new THREE.Mesh(M('flHead', () => new THREE.CylinderGeometry(0.072, 0.05, 0.11, 18)), plastic('#f4c430')); headM.rotation.x = Math.PI / 2; headM.position.z = 0.2; headM.castShadow = true; g.add(headM);
      const lens = new THREE.Mesh(M('flLens', () => new THREE.CircleGeometry(0.062, 20)), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff6dc').multiplyScalar(1.6) })); lens.position.z = 0.257; lens.userData.keepMaterial = true; g.add(lens);
      if (beam) {
        const c = cnv(4, 128), x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 128);
        gr.addColorStop(0, 'rgba(255,240,200,0.9)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = gr; x.fillRect(0, 0, 4, 128);
        const bm = M('beamMat', () => new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        const cone = new THREE.Mesh(M('beamGeo', () => new THREE.CylinderGeometry(0.06, 0.55, 2.4, 24, 1, true)), bm);
        cone.rotation.x = -Math.PI / 2; cone.position.z = 0.26 + 1.2; cone.userData.keepMaterial = true; cone.renderOrder = 20; g.add(cone);
      }
      if (light) { const sl = new THREE.SpotLight(0xfff0d0, 6, 8, 0.35, 0.6, 1.5); sl.position.z = 0.26; const tg = new THREE.Object3D(); tg.position.z = 3; g.add(sl, tg); sl.target = tg; }
      all.add({ group: g }); return g;
    },
  };

  const kit = {
    THREE, make, props, faces, faceReady, names: TEAM.slice(), outfits: OUTFITS.slice(), poses: Object.keys(POSES), people: PEOPLE,
    get lit() { return LIT; },
    setLit(on) { LIT = !!on; for (const x of all) setLitMode(x.group, LIT); return kit; },
    blendPose(a, b, k) { const A = typeof a === 'string' ? POSES[a] : a, B = typeof b === 'string' ? POSES[b] : b, o = {}; for (const c of CH) o[c] = A[c] + (B[c] - A[c]) * k; return o; },
    dispose() {
      for (const x of [...all]) if (x.dispose) x.dispose(); else x.group.parent?.remove(x.group);
      all.clear();
      for (const m of mats.values()) { if (m.map) m.map.dispose(); if (m.dispose) m.dispose(); else if (m.isBufferGeometry) m.dispose(); }
      for (const d of disposables) d.dispose?.();
      for (const f of Object.values(faces)) f.texture?.dispose();
    },
  };
  return kit;
}

export default makeToyKit;
