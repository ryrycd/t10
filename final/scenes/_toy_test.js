// scenes/_toy_test.js: the toy-figure character test. All seven teammates in a lit toy classroom corner,
// different poses / outfits / props / stickers, slow camera dolly. Not a show cue (cue 0); used to judge the rig.
import { makeToyKit } from '../engine/toy.js';
import { lightRig, toyMaterial, contactShadowPlane, setLitMode } from '../engine/lights.js';

const DUR = 16;
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (6 * x - 15) + 10); };
const lerp = (a, b, k) => a + (b - a) * k;
// Michael cycles through every pose so the blend is visible: [pose, holdSeconds]
const CYCLE = ['wave', 'bow', 'jolt', 'cheer', 'sniff', 'arms-up-freeze', 'sit-dazed', 'fall-tumble', 'legs-dangling', 'stand'];

let S = null;   // scene state (one instance at a time)

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function floorTex(THREE) {
  const c = canvas(1024, 1024), g = c.getContext('2d');
  const cols = ['#b98552', '#c38f5b', '#ad7a49', '#c99a66', '#b5814f'];
  for (let i = 0; i < 8; i++) {
    const y = i * 128;
    for (let x = -((i * 337) % 600); x < 1024; x += 600) {
      g.fillStyle = cols[(i * 3 + Math.floor(x / 600 + 5)) % cols.length]; g.fillRect(x, y, 600, 128);
      g.strokeStyle = 'rgba(60,35,15,0.55)'; g.lineWidth = 4; g.strokeRect(x, y, 600, 128);
      g.strokeStyle = 'rgba(80,50,20,0.18)'; g.lineWidth = 2;
      for (let k = 0; k < 6; k++) { g.beginPath(); const yy = y + 14 + k * 19; g.moveTo(x, yy); for (let xx = x; xx < x + 600; xx += 40) g.lineTo(xx, yy + Math.sin(xx * 0.02 + k + i) * 3); g.stroke(); }
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.anisotropy = 8; return t;
}
function boardTex(THREE) {
  const c = canvas(1024, 400), g = c.getContext('2d');
  g.fillStyle = '#f7f6f1'; g.fillRect(0, 0, 1024, 400);
  g.lineCap = 'round'; g.lineJoin = 'round';
  // marker doodles: a chasm with a bridge, an arrow up, a little bar chart (no words)
  g.strokeStyle = '#2a5bb8'; g.lineWidth = 9;
  g.beginPath(); g.moveTo(60, 300); g.lineTo(220, 300); g.lineTo(240, 360); g.moveTo(330, 360); g.lineTo(350, 300); g.lineTo(500, 300); g.stroke();
  g.strokeStyle = '#c0392b'; g.beginPath(); g.moveTo(220, 300); g.quadraticCurveTo(285, 330, 350, 300); g.stroke();
  g.strokeStyle = '#1f7a4c'; g.lineWidth = 10;
  for (let i = 0; i < 5; i++) { const h = 40 + i * 42; g.strokeRect(600 + i * 70, 340 - h, 44, h); }
  g.strokeStyle = '#d68a12'; g.beginPath(); g.moveTo(590, 250); g.lineTo(940, 70); g.lineTo(900, 70); g.moveTo(940, 70); g.lineTo(930, 108); g.stroke();
  g.strokeStyle = '#333'; g.lineWidth = 7; g.beginPath(); g.arc(160, 130, 60, 0, 6.28); g.stroke();
  g.font = '900 64px "Arial Black", Arial, sans-serif'; g.fillStyle = '#333'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('10', 160, 134);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function clockTex(THREE) {
  const c = canvas(256, 256), g = c.getContext('2d');
  g.fillStyle = '#f8f4ea'; g.beginPath(); g.arc(128, 128, 124, 0, 6.28); g.fill();
  g.fillStyle = '#222'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; g.save(); g.translate(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); g.rotate(a); g.fillRect(-4, -12, 8, 24); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export default {
  id: 'TOYTEST', title: 'Toy rig test', cue: 0,
  memoryStart: 1, memoryEnd: 1, duration: DUR,

  async load(ctx) {
    const THREE = ctx.THREE;
    const kit = ctx.toyKit || makeToyKit({ THREE, renderer: ctx.renderer, lit: ctx.lit !== false });
    await kit.faceReady;
    S = { kit, ownKit: !ctx.toyKit };
  },

  setup(ctx) {
    const { THREE, scene, camera, renderer } = ctx;
    if (!S) throw new Error('load() first');
    const lit = ctx.lit !== false;
    const kit = S.kit;
    const root = new THREE.Group(); root.name = 'toyTest'; scene.add(root);
    S.root = root; S.prevBg = scene.background; S.prevFog = scene.fog;
    scene.background = new THREE.Color('#231d1a');
    scene.fog = new THREE.Fog('#231d1a', 16, 34);
    if (renderer && lit) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
    S.rig = lightRig(scene, { THREE, lit, mood: 'classroom', renderer, extent: 7, target: [0, 1.4, -0.5] });

    // ---- the room (painted wood floor, two walls, whiteboard, window, clock)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 13), toyMaterial('#ffffff', { kind: 'wood', map: floorTex(THREE), clearcoat: 0.25, roughness: 0.6 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 2.6); floor.receiveShadow = true; root.add(floor);
    const wallMat = toyMaterial('#e7dccb', { kind: 'paper', roughness: 0.95, sheen: 0.15 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(18, 7, 0.3), wallMat); back.position.set(0, 3.5, -3.55); back.receiveShadow = true; root.add(back);
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7, 13), wallMat); side.position.set(-7.15, 3.5, 2.6); side.receiveShadow = true; root.add(side);
    const trimMat = toyMaterial('#8a5a3a', { kind: 'wood' });
    const base1 = new THREE.Mesh(new THREE.BoxGeometry(18, 0.28, 0.12), trimMat); base1.position.set(0, 0.14, -3.36); root.add(base1);
    const base2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 13), trimMat); base2.position.set(-6.96, 0.14, 2.6); root.add(base2);
    const wb = new THREE.Group(); wb.position.set(1.9, 2.7, -3.36); root.add(wb);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.9, 0.12), toyMaterial('#b9bec6', { kind: 'metal', roughness: 0.4, metalness: 0.6 })); frame.castShadow = true; frame.receiveShadow = true; wb.add(frame);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.72), toyMaterial('#ffffff', { kind: 'plastic', map: boardTex(THREE), roughness: 0.35 })); board.position.z = 0.065; board.receiveShadow = true; wb.add(board);
    const tray = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.06, 0.18), frame.material); tray.position.set(0, -0.98, 0.09); wb.add(tray);
    const clock = new THREE.Group(); clock.position.set(-2.6, 4.6, -3.35); root.add(clock);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 12, 40), toyMaterial('#e5322d', { kind: 'plastic' })); rim.castShadow = true; clock.add(rim);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), toyMaterial('#ffffff', { kind: 'paper', map: clockTex(THREE) })); clock.add(face);
    const handMat = toyMaterial('#222222', { kind: 'plastic' });
    const hh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.02), handMat); hh.geometry.translate(0, 0.1, 0); hh.position.z = 0.03; clock.add(hh);
    const mh = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.32, 0.02), handMat); mh.geometry.translate(0, 0.15, 0); mh.position.z = 0.04; clock.add(mh);
    S.clockHands = [hh, mh];
    const win = new THREE.Group(); win.position.set(-6.98, 3.0, 0.6); win.rotation.y = Math.PI / 2; root.add(win);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.4), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(1.15) })); glow.userData.keepMaterial = true; win.add(glow);
    const mull = toyMaterial('#f1ebe0', { kind: 'wood' });
    for (const [w, h, x, y] of [[3.4, 0.14, 0, 1.25], [3.4, 0.14, 0, -1.25], [0.14, 2.6, -1.65, 0], [0.14, 2.6, 1.65, 0], [0.08, 2.4, 0, 0], [3.2, 0.08, 0, 0]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), mull); m.position.set(x, y, 0.06); m.castShadow = true; win.add(m);
    }
    // little desk with a Corona on it, the missing sandal on the floor
    const desk = new THREE.Group(); desk.position.set(4.3, 0, -2.3); desk.rotation.y = -0.35; root.add(desk);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 1.0), toyMaterial('#d9a066', { kind: 'wood' })); top.position.y = 1.0; top.castShadow = top.receiveShadow = true; desk.add(top);
    for (const [x, z] of [[-0.85, -0.4], [0.85, -0.4], [-0.85, 0.4], [0.85, 0.4]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 10), toyMaterial('#8f9399', { kind: 'metal' })); l.position.set(x, 0.5, z); l.castShadow = true; desk.add(l); }
    const beer = kit.props.coronaBottle(true); beer.position.set(0.5, 1.06, 0.1); beer.scale.setScalar(1.5); desk.add(beer);
    const sandal = kit.props.sandal(); sandal.position.set(-1.4, 0.02, 1.9); sandal.rotation.y = 0.9; root.add(sandal);
    const sb = contactShadowPlane({ size: 0.7, opacity: 0.35 }); sb.position.set(-1.4, 0.006, 1.9); root.add(sb);

    // ---- props
    const ladder = kit.props.ladder({ height: 1.7 }); ladder.position.set(-3.9, 0, -1.9); ladder.rotation.y = 0.25; root.add(ladder);
    const lb = contactShadowPlane({ size: 2.2, opacity: 0.35 }); lb.position.set(-3.9, 0.005, -1.9); root.add(lb);
    const wc = kit.props.wheelchair(); wc.position.set(1.0, 0, 0.2); wc.rotation.y = -0.2; root.add(wc);
    const wcb = contactShadowPlane({ size: 2.0, opacity: 0.4 }); wcb.position.set(1.0, 0.005, 0.2); root.add(wcb);
    // hanging ceiling letters F I N A (Ryan holds the L)
    S.letters = [];
    const strMat = toyMaterial('#f1ebe0', { kind: 'felt' });
    'FINA'.split('').forEach((ch, i) => {
      const pivot = new THREE.Group(); pivot.position.set(-4.3 + i * 0.8, 6.6, -2.4 + i * 0.12); root.add(pivot);
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.6, 4), strMat); str.position.y = -1.3; pivot.add(str);
      const L = kit.props.ceilingLetter(ch, { height: 0.62 }); L.position.y = -2.6 - 0.32 - (i % 2) * 0.12; pivot.add(L);
      S.letters.push(pivot);
    });

    // ---- the seven
    const T = {};
    T.ryan = kit.make('ryan', 'sweater', { oneSandal: true, holding: 'ladder-letter', letter: 'L' });
    T.jeda = kit.make('jeda', 'sweater', {});
    T.omar = kit.make('omar', 'burglar-mask', { holding: 'nerf-gun' });
    T.aj = kit.make('aj', 'hawaiian', { holding: 'corona', hat: 'tikiHat' });
    T.jilles = kit.make('jilles', 'tshirt', { holding: 'flashlight' });
    T.kayee = kit.make('kayee', 'pajamas', {});
    T.michael = kit.make('michael', 'sweater', {});
    const top2 = ladder.userData.topY;
    const place = (t, x, y, z, ry) => { t.group.position.set(x, y, z); t.group.rotation.y = ry; root.add(t.group); };
    place(T.ryan, -3.9, top2 - 0.02, -1.92, 0.25);
    place(T.jeda, -2.9, 0, 1.3, 0.1);
    place(T.omar, 4.0, 0, -0.2, -0.85);
    place(T.aj, 2.0, 0, 1.6, -0.3);
    place(T.jilles, -1.7, 0, -0.5, -0.5);
    place(T.kayee, 1.0, 0, 0.2, -0.2);
    place(T.michael, 0.0, 0, 2.0, 0.0);
    T.ryan.parts.blob.visible = false;   // he is on the ladder
    T.ryan.setPose('reach-up'); T.ryan.sticker('sweat', true);
    T.jeda.setPose({ ...kit.blendPose('point', 'point', 1), aRf: 2.0, aRs: 0.55, hx: -0.12 }); T.jeda.sticker('!', true);
    T.omar.setPose('nerf-aim'); T.omar.sticker('anger', true);
    T.aj.setPose('cheer');
    T.jilles.setPose({ aRf: 1.95, aRo: 0.05, aRs: 0.1, hx: -0.3, hy: 0.1, aLo: 0.3, lean: -0.05 });
    T.kayee.setPose('sit-wheelchair'); T.kayee.sticker('stars', true); T.kayee.parts.blob.visible = false;
    T.michael.sticker('?', true);
    S.T = T;
    if (!lit) { kit.setLit(false); setLitMode(root, false); }
    S.lit = lit;
    camera.fov = 30; camera.near = 0.1; camera.far = 80; camera.updateProjectionMatrix();
    this.update(0, ctx);
  },

  update(t, ctx) {
    if (!S || !S.T) return;
    const { camera } = ctx, T = S.T;
    // camera: slow dolly with inertia (ease in/out), slight drift in height
    const k = smooth(t / DUR);
    camera.position.set(lerp(-1.7, 1.4, k), lerp(2.35, 2.05, k), lerp(9.6, 8.3, k));
    camera.lookAt(lerp(-0.8, 0.1, k), 1.75, -0.4);
    // figures
    for (const n in T) T[n].update(t);
    // Michael: pose cycle with anticipation squash + pop on each change
    const per = 1.6, i = Math.floor(t / per), f = (t % per) / per;
    const a = CYCLE[i % CYCLE.length], b = CYCLE[(i + 1) % CYCLE.length];
    const blend = smooth((f - 0.62) / 0.38);
    T.michael.setPose(b, blend, a);
    const land = Math.max(0, 1 - Math.abs(f - 0.62) / 0.12);
    T.michael.squash(-0.12 * land + 0.06 * Math.max(0, 1 - Math.abs(f - 0.8) / 0.1));
    T.michael.pop(1 + 0.06 * Math.max(0, 1 - Math.abs(f - 0.85) / 0.12));
    // Ryan wobbles on the ladder (anticipation of the fall)
    T.ryan.tilt(0.06 * Math.sin(t * 2.1)); T.ryan.group.rotation.z = 0.025 * Math.sin(t * 2.1 + 0.4);
    // Jeda looks between Ryan and the camera
    T.jeda.look(-0.35 + 0.3 * Math.sin(t * 0.7), 0.2);
    // hanging letters sway
    S.letters.forEach((p, j) => { p.rotation.z = 0.05 * Math.sin(t * 1.1 + j * 1.3); p.rotation.x = 0.03 * Math.sin(t * 0.8 + j); });
    // clock
    S.clockHands[0].rotation.z = -(t * 0.05 + 2.2); S.clockHands[1].rotation.z = -(t * 0.6 + 0.4);
  },

  hold(ctx) {},

  dispose(ctx) {
    if (!S) return;
    const { scene } = ctx;
    if (S.root) { scene.remove(S.root); S.root.traverse(o => { if (o.isMesh && !o.parent?.userData?.toy) { o.geometry?.dispose?.(); } }); }
    S.rig?.dispose();
    scene.background = S.prevBg ?? null; scene.fog = S.prevFog ?? null;
    if (S.ownKit) S.kit.dispose(); else for (const n in S.T || {}) S.T[n].dispose();
    S = null;
  },

  fallback: {
    update(t, ctx) {
      // plain DOM: the seven face cut-outs bobbing in a row on a warm backdrop
      const host = ctx.stage || ctx.dom || document.body;
      let el = host.querySelector(':scope > .toytest-fallback');
      if (!el) {
        el = document.createElement('div'); el.className = 'toytest-fallback';
        el.style.cssText = 'position:absolute;inset:0;background:radial-gradient(circle at 50% 40%,#5a4636,#1b1512);display:flex;align-items:center;justify-content:center;gap:40px;';
        for (const n of ['ryan', 'jeda', 'omar', 'aj', 'jilles', 'kayee', 'michael']) {
          const d = document.createElement('div');
          d.style.cssText = 'width:200px;height:200px;border-radius:50%;background-size:cover;box-shadow:0 30px 40px rgba(0,0,0,.45);';
          const base = (ctx.assetBase || '') + 'assets/faces/';
          d.style.backgroundImage = `url(${base}${n}.png), url(${base}PLACEHOLDER_${n}.png)`;
          el.appendChild(d);
        }
        host.appendChild(el);
      }
      [...el.children].forEach((d, i) => { d.style.transform = `translateY(${Math.sin(t * 2 + i) * 14}px) rotate(${Math.sin(t * 1.3 + i) * 4}deg)`; });
    },
    dispose(ctx) { const host = ctx.stage || ctx.dom || document.body; host.querySelector(':scope > .toytest-fallback')?.remove(); },
  },
};
