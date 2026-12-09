// engine/lights.js: the shared "toy diorama" look. One light rig, one material language, one contact shadow.
// Lit path: warm key (shadow) + cool rim + warm fill + hemisphere bounce + a procedural studio env map.
// Unlit path (lit=false, low memory): MeshMatcapMaterial twins (no lights, no shadows, still reads as rounded).
import * as THREE from './vendor/three.module.js';

export const MOODS = {
  classroom: { key: 0xffe0bd, keyI: 2.4, keyPos: [-5, 8, 6], rim: 0xc4dcff, rimI: 1.7, rimPos: [6, 5, -6],
               fill: 0xffd3a8, fillI: 0.45, fillPos: [6, 2.5, 7], sky: 0xfff1e0, ground: 0x8c6a50, hemiI: 0.85,
               envI: 0.55, bg: 0x2b2420, env: ['#fff4e6', '#c9b49c', '#3a2f28'] },
  night:     { key: 0xb3c2ff, keyI: 1.1, keyPos: [-4, 7, 5], rim: 0x7c96ff, rimI: 2.4, rimPos: [5, 4, -6],
               fill: 0xff9a6a, fillI: 0.35, fillPos: [5, 2, 6], sky: 0x34406a, ground: 0x1a1420, hemiI: 0.5,
               envI: 0.3, bg: 0x0e0e16, env: ['#5a6aa8', '#2a2c44', '#0c0c12'] },
  sunset:    { key: 0xffb27a, keyI: 2.7, keyPos: [-7, 4, 4], rim: 0xff8fb2, rimI: 1.9, rimPos: [6, 3, -6],
               fill: 0x9fb8ff, fillI: 0.35, fillPos: [6, 3, 6], sky: 0xffc9a0, ground: 0x6a4a5a, hemiI: 0.8,
               envI: 0.6, bg: 0x3a2430, env: ['#ffd2a8', '#ff9e6d', '#4a2838'] },
};

let LIT = true;                                   // global default for new toyMaterial() calls
export function setDefaultLit(on) { LIT = !!on; }
export function getDefaultLit() { return LIT; }

// ---------------------------------------------------------------- textures
let _matcap = null, _blob = null;
function canvas(w, h = w) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
function matcapTexture() {
  if (_matcap) return _matcap;
  const c = canvas(256), g = c.getContext('2d');
  // low-contrast soft studio ball: reads as rounded, still looks "flat-lit"
  const r = g.createRadialGradient(100, 90, 10, 128, 128, 132);
  r.addColorStop(0, '#ffffff'); r.addColorStop(0.45, '#e6e1da'); r.addColorStop(0.85, '#b9b2ab'); r.addColorStop(1, '#9d968f');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  _matcap = new THREE.CanvasTexture(c); _matcap.colorSpace = THREE.SRGBColorSpace;
  return _matcap;
}
function blobTexture() {
  if (_blob) return _blob;
  const c = canvas(128), g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(0,0,0,0.85)'); r.addColorStop(0.35, 'rgba(0,0,0,0.55)');
  r.addColorStop(0.7, 'rgba(0,0,0,0.15)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  _blob = new THREE.CanvasTexture(c);
  return _blob;
}

// ---------------------------------------------------------------- materials
const KINDS = {
  felt:    { roughness: 0.92, sheen: 0.9, sheenRoughness: 0.75, clearcoat: 0 },
  wood:    { roughness: 0.48, sheen: 0, clearcoat: 0.35, clearcoatRoughness: 0.35 },   // painted wood
  rubber:  { roughness: 0.62, sheen: 0.25, sheenRoughness: 0.6, clearcoat: 0.1 },
  plastic: { roughness: 0.32, sheen: 0, clearcoat: 0.5, clearcoatRoughness: 0.2 },
  metal:   { roughness: 0.3, metalness: 0.85, sheen: 0, clearcoat: 0 },
  paper:   { roughness: 0.95, sheen: 0.2, sheenRoughness: 0.9, clearcoat: 0 },
};

/** toyMaterial(color, {kind:'felt'|'wood'|'rubber'|'plastic'|'metal'|'paper', roughness, sheen, map, lit, ...})
 *  Returns the lit (Physical) material; its unlit twin is made on demand by unlitTwin(). If lit=false, returns the twin. */
export function toyMaterial(color = 0xffffff, opts = {}) {
  const k = KINDS[opts.kind || 'felt'] || KINDS.felt;
  const p = {
    color: new THREE.Color(color),
    roughness: opts.roughness ?? k.roughness,
    metalness: opts.metalness ?? k.metalness ?? 0,
    sheen: opts.sheen ?? k.sheen ?? 0,
    sheenRoughness: opts.sheenRoughness ?? k.sheenRoughness ?? 0.8,
    clearcoat: opts.clearcoat ?? k.clearcoat ?? 0,
    clearcoatRoughness: opts.clearcoatRoughness ?? k.clearcoatRoughness ?? 0.3,
  };
  if (p.sheen > 0) p.sheenColor = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.45);
  for (const key of ['map', 'bumpMap', 'bumpScale', 'transparent', 'opacity', 'alphaTest', 'side', 'emissive',
                     'emissiveIntensity', 'emissiveMap', 'alphaMap', 'depthWrite', 'vertexColors'])
    if (opts[key] !== undefined) p[key] = opts[key];
  if (p.emissive !== undefined) p.emissive = new THREE.Color(p.emissive);
  const m = new THREE.MeshPhysicalMaterial(p);
  m.userData.toyKind = opts.kind || 'felt';
  const lit = opts.lit ?? LIT;
  return lit ? m : unlitTwin(m, opts.flat);
}

/** Unlit twin of any material: MeshMatcapMaterial (soft fake shading) or MeshBasicMaterial when flat=true. Cached. */
export function unlitTwin(m, flat = false) {
  if (!m || m.isMeshBasicMaterial || m.isMeshMatcapMaterial || m.isSpriteMaterial || m.isShaderMaterial) return m;
  const key = flat ? '_flatTwin' : '_unlitTwin';
  if (m.userData[key]) return m.userData[key];
  const p = { color: m.color ? m.color.clone() : new THREE.Color(1, 1, 1), map: m.map || null, transparent: m.transparent,
              opacity: m.opacity, alphaTest: m.alphaTest, side: m.side, alphaMap: m.alphaMap || null, depthWrite: m.depthWrite };
  let t;
  if (flat) t = new THREE.MeshBasicMaterial(p);
  else { t = new THREE.MeshMatcapMaterial({ ...p, matcap: matcapTexture() }); }
  if (m.emissive && m.emissiveIntensity > 0 && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.3) {
    t.color.copy(m.emissive).multiplyScalar(Math.min(1.5, m.emissiveIntensity));
  }
  t.polygonOffset = m.polygonOffset; t.polygonOffsetFactor = m.polygonOffsetFactor; t.polygonOffsetUnits = m.polygonOffsetUnits;
  t.userData.litTwin = m;
  m.userData[key] = t;
  return t;
}

/** Swap every mesh under root between lit materials and their unlit twins. Also toggles cast/receive shadow. */
export function setLitMode(root, lit, { flat = false } = {}) {
  root.traverse(o => {
    if (!o.isMesh || o.userData.keepMaterial) return;
    const swap = (m) => {
      if (!m) return m;
      if (lit) return m.userData && m.userData.litTwin ? m.userData.litTwin : m;
      if (m.userData && m.userData.litTwin) m = m.userData.litTwin;
      return unlitTwin(m, flat);
    };
    o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
    if (o.userData.shadowCaster !== undefined || o.castShadow) { o.userData.shadowCaster ??= o.castShadow; o.castShadow = lit && o.userData.shadowCaster; }
    if (o.userData.shadowReceiver !== undefined || o.receiveShadow) { o.userData.shadowReceiver ??= o.receiveShadow; o.receiveShadow = lit && o.userData.shadowReceiver; }
  });
}

/** A soft dark radial blob on the floor (contact shadow). Works lit or unlit; cheap; never casts. */
export function contactShadowPlane({ size = 1, opacity = 0.5, THREE: _T } = {}) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, opacity, depthWrite: false,
                                  polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = -1;
  m.userData.keepMaterial = true;
  m.name = 'contactShadow';
  return m;
}

// ---------------------------------------------------------------- environment (procedural softbox studio)
function studioEnv(renderer, cols) {
  const s = new THREE.Scene();
  const c = canvas(4, 256), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, cols[0]); gr.addColorStop(0.5, cols[1]); gr.addColorStop(1, cols[2]);
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide })));
  const box = (w, h, x, y, z, col, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  box(6, 4, -5, 6, 5, 0xfff0dc, 3.0);   // key softbox
  box(3, 6, 7, 2, -5, 0xd8e6ff, 2.0);   // rim strip
  box(5, 3, 6, 1, 6, 0xffe2c4, 1.2);    // fill card
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.04);
  pm.dispose();
  s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  tex.dispose();
  return rt.texture;
}

/** lightRig(scene, {THREE, lit=true, mood='classroom', renderer, shadowSize=2048, extent=6, target=[0,1,0]})
 *  -> { key, rim, fill, hemi, ambient, group, env, setMood(name), setLit(bool), fitShadow(center, radius), applyRenderer(r), dispose() } */
export function lightRig(scene, opts = {}) {
  const { lit = true, mood = 'classroom', renderer = null, shadowSize = 2048, extent = 6, target = [0, 1, 0] } = opts;
  const group = new THREE.Group(); group.name = 'toyLightRig';
  const tgt = new THREE.Object3D(); tgt.position.fromArray(target); group.add(tgt);
  const key = new THREE.DirectionalLight(0xffffff, 1);
  key.castShadow = true;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025; key.shadow.radius = 3;
  const sc = key.shadow.camera; sc.left = -extent; sc.right = extent; sc.top = extent; sc.bottom = -extent; sc.near = 0.5; sc.far = 40;
  key.target = tgt;
  const rim = new THREE.DirectionalLight(0xffffff, 1); rim.target = tgt;
  const fill = new THREE.DirectionalLight(0xffffff, 1); fill.target = tgt;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  const ambient = new THREE.AmbientLight(0xffffff, 0);
  group.add(key, rim, fill, hemi, ambient);
  scene.add(group);

  const prevEnv = scene.environment, prevEnvI = scene.environmentIntensity;
  const envCache = {};
  const rig = {
    key, rim, fill, hemi, ambient, group, env: null, mood, lit,
    setMood(name) {
      const M = MOODS[name] || MOODS.classroom; rig.mood = name;
      key.color.set(M.key); key.intensity = M.keyI; key.position.fromArray(M.keyPos).add(tgt.position);
      rim.color.set(M.rim); rim.intensity = M.rimI; rim.position.fromArray(M.rimPos).add(tgt.position);
      fill.color.set(M.fill); fill.intensity = M.fillI; fill.position.fromArray(M.fillPos).add(tgt.position);
      hemi.color.set(M.sky); hemi.groundColor.set(M.ground); hemi.intensity = M.hemiI;
      if (renderer && rig.lit) {
        try {
          rig.env = envCache[name] ||= studioEnv(renderer, M.env);
          scene.environment = rig.env; scene.environmentIntensity = M.envI;
        } catch (e) { console.warn('[lights] env map failed', e); }
      }
      return rig;
    },
    setLit(on) {
      rig.lit = !!on;
      key.castShadow = rig.lit;
      for (const l of [key, rim, fill, hemi]) l.visible = rig.lit;
      if (!rig.lit) scene.environment = prevEnv; else rig.setMood(rig.mood);
      return rig;
    },
    fitShadow(center = [0, 1, 0], radius = extent) {
      tgt.position.fromArray(center);
      sc.left = -radius; sc.right = radius; sc.top = radius; sc.bottom = -radius; sc.updateProjectionMatrix();
      rig.setMood(rig.mood);
      return rig;
    },
    applyRenderer(r = renderer) {
      if (!r) return rig;
      r.shadowMap.enabled = rig.lit; r.shadowMap.type = THREE.PCFSoftShadowMap;
      r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
      r.outputColorSpace = THREE.SRGBColorSpace;
      return rig;
    },
    dispose() {
      scene.remove(group);
      if (scene.environment && Object.values(envCache).includes(scene.environment)) { scene.environment = prevEnv; scene.environmentIntensity = prevEnvI ?? 1; }
      Object.values(envCache).forEach(t => t.dispose());
      key.shadow.map?.dispose();
    },
  };
  rig.setMood(mood);
  rig.setLit(lit);
  return rig;
}
