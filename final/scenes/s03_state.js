// s03_state.js: S3 "Searching for memory..." (automatic after cue 2, no tap, MEMORY 0%).
// The cheapest-looking screen on earth: flat grey desktop, a fake early-2000s dialog "Ryan.exe has stopped responding",
// an hourglass that flips at 12 fps, a progress bar frozen at 0%, a blinking cursor. Holds through the whole "Who are you?" scene.
const UI = '"Tahoma", "Segoe UI", Verdana, Arial, sans-serif';
function hourglass(g, x, y, s, ang) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
  g.fillStyle = '#1d1d1d'; g.fillRect(-34, -48, 68, 9); g.fillRect(-34, 39, 68, 9);
  g.beginPath(); g.moveTo(-26, -39); g.lineTo(26, -39); g.lineTo(4, 0); g.lineTo(26, 39); g.lineTo(-26, 39); g.lineTo(-4, 0); g.closePath();
  g.fillStyle = '#f4f4f4'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#1d1d1d'; g.stroke();
  g.fillStyle = '#E8B33A';                            // sand, stuck
  g.beginPath(); g.moveTo(-17, -30); g.lineTo(17, -30); g.lineTo(3, -4); g.lineTo(-3, -4); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(-3, 30); g.lineTo(3, 30); g.lineTo(0, 27); g.closePath(); g.fill();
  g.restore();
}
function bevel(g, x, y, w, h, down) {
  g.fillStyle = '#c3c3c3'; g.fillRect(x, y, w, h);
  g.fillStyle = down ? '#7b7b7b' : '#ffffff'; g.fillRect(x, y, w, 4); g.fillRect(x, y, 4, h);
  g.fillStyle = down ? '#ffffff' : '#5a5a5a'; g.fillRect(x, y + h - 4, w, 4); g.fillRect(x + w - 4, y, 4, h);
}
function draw(g, t, ctx) {
  const { W, H } = ctx;
  g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, W, H);                       // flat grey desktop
  // dialog: big, because at memory 0 the picture is ~160p
  const x = 70, y = 150, w = 1340, h = 700;
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 14, y + 14, w, h);  // cheap hard shadow
  bevel(g, x, y, w, h);
  const tb = g.createLinearGradient(x, 0, x + w, 0); tb.addColorStop(0, '#0a246a'); tb.addColorStop(1, '#a6caf0');
  g.fillStyle = tb; g.fillRect(x + 8, y + 8, w - 16, 92);
  g.fillStyle = '#fff'; g.font = `bold 58px ${UI}`; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillText('Ryan.exe (Not Responding)', x + 30, y + 56);
  bevel(g, x + w - 96, y + 20, 70, 66); g.fillStyle = '#000'; g.font = `bold 50px ${UI}`; g.textAlign = 'center'; g.fillText('×', x + w - 61, y + 52);
  // hourglass flips every 2 s, in 12 fps steps
  const k = (t % 2) / 2, flip = k < 0.8 ? 0 : (k - 0.8) / 0.2;
  hourglass(g, x + 150, y + 250, 1.55, Math.PI * Math.round(flip * 6) / 6);
  g.textAlign = 'left'; g.fillStyle = '#000';
  g.font = `bold 66px ${UI}`; g.fillText('Ryan.exe has stopped', x + 270, y + 205); g.fillText('responding.', x + 270, y + 285);
  const cursor = Math.floor(t * 1.6) % 2 === 0 ? '_' : '';
  g.font = `52px ${UI}`; g.fillText('Searching for memory...' + cursor, x + 270, y + 385);
  // frozen progress bar
  bevel(g, x + 60, y + 450, w - 340, 74, true);
  g.fillStyle = '#fff'; g.fillRect(x + 68, y + 458, w - 356, 58);
  g.fillStyle = '#0a246a'; g.fillRect(x + 68, y + 458, 6, 58);         // the 0% sliver
  g.fillStyle = '#000'; g.font = `bold 56px ${UI}`; g.fillText('0%', x + w - 250, y + 489);
  // buttons
  bevel(g, x + w - 640, y + 572, 260, 92); bevel(g, x + w - 350, y + 572, 300, 92);
  g.fillStyle = '#000'; g.font = `48px ${UI}`; g.textAlign = 'center';
  g.fillText('Wait', x + w - 510, y + 619);
  g.fillStyle = '#7b7b7b'; g.fillText('End Task', x + w - 200, y + 619);   // greyed out: nobody is ending this
  // the mouse pointer is also an hourglass, wandering a little
  hourglass(g, 1180 + Math.round(Math.sin(t * 0.9) * 30), 930 + Math.round(Math.cos(t * 0.7) * 12), 0.6, Math.PI * Math.round(flip * 6) / 6);
}

export default {
  id: 'S3', title: 'Searching for memory...', cue: 2,
  memoryStart: 0, memoryEnd: 0, duration: 4,
  keepLoops: ['hiss'],
  autoSfx: false,
  setup(ctx) {
    ctx.hud.setState('none'); ctx.hud.show(); ctx.hud.expand(false);
    ctx.fx && ctx.fx.setMemory(0);
    // hiss: continuous at 0% (and the next few low-memory cues keep it via keepLoops in the manifest)
    // Dec 9: no TV hiss any more (the TV filter is gone)
  },
  update(t, ctx) {
    const g = ctx.get2D();
    // a touch more resolution than raw 0.15 so the gag reads from the back row; still clearly ~160-240p
    Object.assign(ctx.fx.overrides, { sat: 1, scale: 1, fps: 60, scan: 0, noise: 0, curve: 0, vig: 0.28, grain: 0.03 });   // Dec 9: no TV filter
    draw(g, t, ctx);
  },
  dispose(ctx) {},
  fallback: {
    update(t, ctx) { const g = ctx.get2D(); g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, ctx.W, ctx.H); g.fillStyle = '#000';
      g.font = `bold 90px ${UI}`; g.fillText('Ryan.exe has stopped responding', 80, 440); g.font = `70px ${UI}`; g.fillText('Searching for memory... 0%', 80, 560); },
  },
};
