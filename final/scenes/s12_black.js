// s12_black.js: S12 "Black". Used by TWO cues:
//   cue 17 (S12)  : on "Even the alligator we caught?" everything fades to full black (HUD too), the music bed fades out.
//   cue 18 (S12R) : The ENGINE plays the roar at t=0 (manifest `sound: 'roar'`, so it fires even if this file breaks);
//                   the screen stays fully black through the alligator walk-in and the 10-15 s of silence.
//                   Team feedback Dec 9, TWO EXTRA CLICKS on this cue (the third click = cue 19 as before):
//                     click 1 on "How long until the final?": the 12-hour clock from S1 comes back on a cream paper card and races to 00:00:00
//                     click 2 on "The final is NOW":           THE FINAL IS NOW slams in on a coral paper strip
// Nothing else may glow: the picture is faded to black in MemoryFX and a black DOM sheet covers the stage.
import { useBeats, beatK } from './_local/beats.js';
import { retroOn, retroUpdate, camcorder, camcorderUpdate, loadClips, startMemories, warmMemories, CAM_BOX } from './_local/retro.js';
// Team feedback Dec 9, the sentimental part ("Scene 6: It's the people"), like NewJeans' Ditto video: ~3 s after THE FINAL IS NOW the
// clock fades and an old camcorder tape of the Florida trip plays under Ryan's speech: the candid photos Jeda picked, almost black-and-white,
// each "filmed" with a slow handheld tilt / pan (down the Christmas tree onto us, up the palm tree to the climber...), soft dissolves,
// refocus at each cut, a REC dot, no words. The soft piano loop (assets/audio/memories.wav, original) fades in and carries on through cues 19-20.
// No extra click. Order = the trip: leaving Logan -> the tiki boat -> Columbia -> the tree -> the palm -> the couch at night -> the sunset.
const D = 'CANDID_DEC9/';
const CLIPS = [
  { src: D + 'logan-gate-all-seven.jpg', from: [0.5, 0.52, 1.14], to: [0.5, 0.55, 1.03] },          // leaving Boston: slow pull back
  { src: D + 'tiki-captain-banner.jpg', from: [0.5, 0.30, 1.0], to: [0.5, 0.45, 1.06] },            // tilt down from the thatch to all of us + the captain
  { src: D + 'titanic-bow-b.jpg', from: [0.42, 0.33, 1.14], to: [0.5, 0.38, 1.02] },                 // the Titanic pose on the bow
  { src: D + 'columbia-entrance-all-seven.jpg', from: [0.36, 0.55, 1.02], to: [0.62, 0.5, 1.02] },   // pan across us to the Columbia sign
  { src: D + 'xmas-tree-all-seven.jpg', from: [0.5, 0.26, 1.0], to: [0.5, 0.72, 1.0] },             // tilt down the Christmas tree onto us
  { src: D + 'palm-tree-climb.jpg', from: [0.5, 0.66, 1.04], to: [0.47, 0.40, 1.12] },              // tilt up the palm tree to the climber
  { src: D + 'couch-sleepy-selfie.jpg', from: [0.64, 0.5, 1.02], to: [0.38, 0.5, 1.08] },           // late night: across the couch, everyone asleep
  { src: 'P11_florida_jet/surf-sunset-all-seven.jpg', from: [0.5, 0.52, 1.0], to: [0.5, 0.5, 1.12] }, // the last sunset, slow push in
];
const FADE_AT = 2.6, ROLL_AT = 3.0, MUSIC_AT = 2.4;     // seconds after THE FINAL IS NOW
const MARKER = '"Caveat", "Ink Free", "Segoe Print", "Comic Sans MS", cursive';
const COUNT = 2.6;                         // seconds for 12:00:00 -> 00:00:00
const pad = n => String(n).padStart(2, '0');
const hms = s => { s = Math.max(0, Math.round(s)); return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60); };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const out = k => 1 - Math.pow(1 - clamp(k), 3);

export default {
  id: 'S12', title: 'Black', cue: 17,
  memoryStart: 1, memoryEnd: 1, duration: 2,
  autoHud: true,
  async load(ctx) { try { await loadClips(CLIPS); } catch (e) {} },     // once at startup (shrinks the tape's photos to <=1600 px)
  setup(ctx) {
    ctx.hud.hide();
    if (!ctx.isShot && ctx.cue && ctx.cue.id === 'S12') ctx.audio.stopAll(1.4);     // the music bed fades with the picture
    const sheet = document.createElement('div');
    sheet.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0;';
    ctx.dom.appendChild(sheet); ctx.state.sheet = sheet;
    if (ctx.cue && ctx.cue.id === 'S12R') {
      try { ctx.state.roll = camcorder(ctx, CLIPS); } catch (e) {}
      warmMemories(ctx);                                                     // decode the music now, it starts ~10 s later           // under the clock card; invisible until after the second click
      const card = document.createElement('div'), strip = document.createElement('div');
      // Dec 9 v2: the SAME clean countdown as the opening (cue 01), not a cartoon card: cream mono digits, coral underline, coral caption
      const MONO = '"JetBrains Mono", Consolas, monospace';
      card.style.cssText = `position:absolute;left:50%;top:430px;width:1300px;height:300px;margin-left:-650px;margin-top:-150px;display:flex;align-items:center;justify-content:center;
        font:700 230px/1 ${MONO};letter-spacing:.02em;color:#F4EBD8;text-shadow:0 10px 30px rgba(0,0,0,.7);border-bottom:8px solid #FF5A3C;opacity:0;`;
      strip.style.cssText = `position:absolute;left:50%;top:690px;width:1640px;height:140px;margin-left:-820px;margin-top:-70px;display:flex;align-items:center;justify-content:center;
        font:700 84px/1 ${MONO};letter-spacing:.3em;color:#FF5A3C;text-shadow:0 6px 20px rgba(0,0,0,.6);opacity:0;`;
      card.textContent = '12:00:00'; strip.textContent = 'THE FINAL IS NOW';
      ctx.dom.appendChild(card); ctx.dom.appendChild(strip);
      ctx.state.card = card; ctx.state.strip = strip;
      try { ctx.state.rfx = retroOn(ctx, { where: 'dom', box: CAM_BOX }); } catch (e) {}   // grain / dust / vignette / flicker, inside the 4:3 tape frame
      ctx.state.beats = useBeats(ctx, 2, [1.0, 4.6]);
      try { document.fonts.load(`700 300px ${MARKER}`); } catch (e) {}
    }
  },
  update(t, ctx) {
    const instant = ctx.cue && ctx.cue.id === 'S12R';
    const k = instant ? 1 : ctx.ease.inOut(t / 1.2);
    ctx.fx.prevMix = 1;          // keep showing the last frame of cue 16 underneath, and fade THAT to black
    ctx.fx.fade = k;
    if (ctx.state.sheet) ctx.state.sheet.style.opacity = k.toFixed(3);
    const st = ctx.state, card = st.card, strip = st.strip; if (!card) return;
    const k0 = beatK(st.beats, 0, t), k1 = beatK(st.beats, 1, t);
    const gone = k1 >= 0 ? out((k1 - FADE_AT) / 1.6) : 0;                   // the clock + strip fade away as the memories come up
    if (k1 >= 0) {
      try { camcorderUpdate(ctx, st.roll, t, k1 - ROLL_AT); retroUpdate(ctx, t, clamp((k1 - ROLL_AT) / 2.2), st.rfx, { where: 'dom', noFilter: true }); } catch (e) {}
      if (!st.mus && k1 >= MUSIC_AT) { st.mus = 1; if (k1 - MUSIC_AT < 1 && !ctx.isShot) startMemories(ctx); }
    }
    // click 1: the clock card drops in, then races 12:00:00 -> 00:00:00 (accelerating), shakes on zero
    if (k0 >= 0) {
      const u = clamp((k0 - 0.5) / COUNT), left = 12 * 3600 * (1 - u * u * (3 - 2 * u)), zero = k0 >= 0.5 + COUNT;
      card.textContent = hms(left); card.style.color = zero ? '#FF5A3C' : '#F4EBD8';
      const kz = k0 - 0.5 - COUNT, sh = zero && kz < 0.4 ? Math.sin(kz * 60) * 14 * (1 - kz / 0.4) : 0;
      const hand = Math.sin(t * 1.7) * 3 + Math.sin(t * 2.9) * 2;            // a little handheld drift
      card.style.opacity = (clamp(k0 / 0.12) * (1 - gone)).toFixed(3);
      card.style.transform = `translate(${(sh + hand).toFixed(1)}px,${(Math.sin(t * 1.3) * 3).toFixed(1)}px) scale(${(1.12 - 0.12 * out(k0 / 0.25)).toFixed(3)})`;
      if (!st.s0) { st.s0 = 1; if (k0 < 0.4) try { ctx.audio.play('riser', { vol: 0.5, rate: 1.4 }); } catch (e) {} }
      if (zero && !st.sz) { st.sz = 1; if (kz < 0.4) try { ctx.audio.play('impact', { vol: 0.5 }); } catch (e) {} }
    } else card.style.opacity = '0';
    // click 2: THE FINAL IS NOW slams in under the clock
    if (k1 >= 0) {
      strip.style.opacity = (clamp(k1 / 0.05) * (1 - gone)).toFixed(3);
      strip.style.transform = `scale(${(1.25 - 0.25 * out(k1 / 0.2)).toFixed(3)})`; strip.style.letterSpacing = (0.6 - 0.3 * out(k1 / 0.5)).toFixed(3) + 'em';
      if (!st.s1) { st.s1 = 1; if (k1 < 0.4) try { ctx.audio.play('slam', { vol: 0.55 }); } catch (e) {} }
    } else strip.style.opacity = '0';
  },
  dispose(ctx) { if (ctx.state.beats) ctx.state.beats.off(); },
  fallback: { update(t, ctx) { ctx.fx.fade = 1; } },
};
