// manifest.js: the 21 cues (SCRIPT_WITH_CUES.md) + automatic states + the 12 Polaroid slots (MASTER_PROMPT section 3).
// Engine defaults per cue (a scene module may override any of them by exporting the same key):
//   mem: [start, end]   memory 0..1 at the start / hold of the cue (engine ramps it over memAt [t0, t1] seconds)
//   develop: 'P01'      slot the engine develops at developAt seconds (set autoHud:false in the scene to do it yourself)
//   hud: 'show' | 'hide' | 'expand'   HUD visibility for the cue
//   then: 'S3'          automatic state the engine switches to when t > duration (no tap)
//   sound: 'roar'       a sound the ENGINE plays at t=0 (always, even if the scene file is missing)
//   sfx: [[t, name, opts]] default sound design the engine plays ONLY when the scene is not running (placeholder / fallback),
//                       or when the scene exports autoSfx: true. A real scene does its own sound with ctx.audio.
//   keepLoops: ['steel'] audio loops allowed to carry over from the previous cue; every other loop fades out on a cue change.
export const CUES = [
  { cue: 1,  id: 'S1',   file: 'scenes/s01_clock.js',       title: 'The Clock',        duration: 12, mem: [1, 1],       hudFull: true, sfx: [[0, 'sub'], [0, 'drone', { loop: true, vol: 0.5 }], [0.4, 'whoosh'], [1, 'tick'], [2, 'tick'], [3, 'tick'], [4, 'tick'], [5, 'tick'], [6, 'tick'], [7, 'tick'], [8, 'whoosh']],
    trigger: 'Lights up: "we got 12 hours until the Len Green final"' },
  { cue: 2,  id: 'S2',   file: 'scenes/s02_bullet_time.js', title: 'Bullet Time',      duration: 10, mem: [1, 0], memAt: [4.5, 7.5], hudFull: true, blankAt: 4.5, then: 'S3', sfx: [[0, 'whoosh', { rate: 0.6 }], [4.5, 'crash', { vol: 0.7 }], [4.6, 'crt']],
    trigger: 'Ryan: "Whoa. Whoa. WHOA!"' },
  { cue: 3,  id: 'S4',   file: 'scenes/s04_fish.js',        title: 'The Fish',         duration: 6,  mem: [0, 0.08],    develop: 'P01', developAt: 4.2, keepLoops: ['hiss'],
    trigger: 'Jeda: "Remember this?"' },
  { cue: 4,  id: 'S5',   file: 'scenes/s05_eleventh.js',    title: '11th Place',       duration: 8,  mem: [0.08, 0.15], develop: 'P02', developAt: 5.5, keepLoops: ['hiss'], sfx: [[1.2, 'trombone']],
    trigger: 'Jeda: "...about a fish."' },
  { cue: 5,  id: 'S5B',  file: 'scenes/s05b_survey.js',     title: 'The Survey',       duration: 5,  mem: [0.15, 0.25], develop: 'P03', developAt: 3.2, keepLoops: ['hiss'], sfx: [[0.3, 'shutter'], [0.7, 'shutter'], [1.1, 'shutter'], [1.5, 'shutter'], [1.9, 'shutter'], [2.3, 'shutter']],
    trigger: 'AJ: "We learned we had to outwork..."' },
  { cue: 6,  id: 'S5C',  file: 'scenes/s05c_asia.js',       title: 'Taste of Asia',    duration: 5,  mem: [0.25, 0.33], develop: 'P04', developAt: 3.2, keepLoops: ['hiss'], sfx: [[0.2, 'whoosh']],
    trigger: 'Jilles: "Taste of Asia changed everything"' },
  { cue: 7,  id: 'S5D',  file: 'scenes/s05d_gonzmart.js',   title: 'Gonzmart',         duration: 5,  mem: [0.33, 0.42], develop: 'P05', developAt: 3.2, keepLoops: ['hiss'], sfx: [[1.0, 'tick'], [1.3, 'tick'], [1.6, 'tick'], [1.9, 'impact', { vol: 0.5 }]],
    trigger: 'Jilles: "...following up with Gonzmart"' },
  { cue: 8,  id: 'S6',   file: 'scenes/s06_ceiling.js',     title: 'The Ceiling',      duration: 8,  mem: [0.42, 0.50], develop: 'P06', developAt: 5.0, keepLoops: ['hiss'],
    trigger: 'Kayee: "you were up in that ceiling for four hours!"' },
  { cue: 9,  id: 'S6B',  file: 'scenes/s06b_shake.js',      title: 'The Shake',        duration: 3,  mem: [0.50, 0.60], memAt: [1.4, 1.5], snapAt: 0.8, sfx: [[0, 'crash', { vol: 0.5 }], [1.4, 'impact'], [1.45, 'sub']],
    trigger: 'Omar: "Everyone hands up!"' },
  { cue: 10, id: 'S7',   file: 'scenes/s07_broken_app.js',  title: 'Broken App',       duration: 7,  mem: [0.60, 0.66], develop: 'P07', developAt: 4.8,
    trigger: 'Kayee: "Look he doesn\'t even remember..."' },
  { cue: 11, id: 'S8A',  file: 'scenes/s08a_bigger.js',     title: 'Think Bigger',     duration: 6,  mem: [0.66, 0.72], develop: 'P08', developAt: 4.0,
    trigger: 'AJ: "Reiss taught us to keep thinking bigger"' },
  { cue: 12, id: 'S8B',  file: 'scenes/s08b_race.js',       title: '11th to 1st',      duration: 9,  mem: [0.72, 0.78], memAt: [1, 8], sfx: [[0.2, 'riser', { rate: 0.45 }], [7.2, 'fanfare']],
    trigger: 'Omar: "And it worked!"' },
  { cue: 13, id: 'S8C',  file: 'scenes/s08c_chasm.js',      title: 'The Chasm',        duration: 7,  mem: [0.78, 0.84], develop: 'P09', developAt: 5.0,
    trigger: '"We took our learnings from our Book, Crossing the Chasm"' },
  { cue: 14, id: 'S9',   file: 'scenes/s09_sunset.js',      title: 'Sarasota Sunset',  duration: 10, mem: [0.84, 0.88], develop: 'P10', developAt: 6.5, sfx: [[0, 'steel', { loop: true }]],
    trigger: 'Steel drums hit (tiki boat rolls in)' },
  { cue: 15, id: 'S10',  file: 'scenes/s10_corona.js',      title: 'Corona',           duration: 6,  mem: [0.88, 0.94], develop: 'P11', developAt: 4.0, keepLoops: ['steel'], sfx: [[0.6, 'flash', { vol: 0.4 }]],
    trigger: 'Kayee: "Everyone, check under your desks!"' },
  { cue: 16, id: 'S11',  file: 'scenes/s11_brain.js',       title: 'Into the Brain',   duration: 10, mem: [0.94, 1.0],  develop: 'P12', developAt: 6.0, memAt: [6, 8], sfx: [[0, 'whoosh'], [2.5, 'riser'], [5.5, 'flash'], [5.7, 'flash'], [5.9, 'flash'], [6.1, 'flash'], [6.0, 'impact'], [6.2, 'hero', { loop: true, vol: 0.7 }]],
    trigger: 'Ryan sniffs the sandal' },
  { cue: 17, id: 'S12',  file: 'scenes/s12_black.js',       title: 'Black',            duration: 2,  mem: [1, 1], hud: 'hide',
    trigger: 'Omar: "Even the alligator we caught?"' },
  { cue: 18, id: 'S12R', file: 'scenes/s12_black.js',       title: 'Roar (sound only)', duration: 4, mem: [1, 1], hud: 'hide', sound: 'roar', soundOnly: true,
    trigger: 'Ryan: "...There is NO WAY we caught an alligato-"' },
  { cue: 19, id: 'S13A', file: 'scenes/s13a_yes.js',        title: 'Every Yes',        duration: 8,  mem: [1, 1], hud: 'expand', sfx: [[0, 'piano', { loop: true, vol: 0.8 }]],
    trigger: 'Jeda: "Seven restaurants."' },
  { cue: 20, id: 'S13B', file: 'scenes/s13b_seven.js',      title: 'The Seven',        duration: 8,  mem: [1, 1], keepLoops: ['piano'],
    trigger: 'Jeda: "And the best ones are standing right here."' },
  { cue: 21, id: 'S14',  file: 'scenes/s14_thanks.js',      title: 'Thank You, Len',   duration: 10, mem: [1, 1], hudHideAt: 2, sfx: [[0, 'slam'], [0.1, 'flash'], [0.3, 'hero', { loop: true }]],
    trigger: 'Everyone: "TO LEN!"' },
];

// Automatic states: entered without a tap (cue 2 -> S3 when cue 2 ends). They share the cue number of the cue that led to them.
export const STATES = {
  S3: { id: 'S3', file: 'scenes/s03_state.js', title: 'Searching for memory...', duration: 4, mem: [0, 0], keepLoops: ['hiss'], sfx: [[0, 'hiss', { loop: true }]],
        trigger: '(automatic after Bullet Time, no tap) "Who are you? Where am I?"' },
};

// The 12 Polaroid slots. photo = path under assets/photos. canvas: true = the engine renders a snapshot card (hud.setPhotoCanvas).
export const SLOTS = [
  { slot: 'P01', caption: 'THE FISH',      cue: 3,  m: 8,   photo: 'P01_fish/the-fish-case-scan.jpg', crop: '50% 40%' },
  { slot: 'P02', caption: '11TH',          cue: 4,  m: 15,  photo: null, canvas: 'leaderboard' },
  { slot: 'P03', caption: 'THE SURVEY',    cue: 5,  m: 25,  photo: 'P04_asia/costumes-behind-food.jpg' },   // Dec 9: the FOOD survey, not drinks
  { slot: 'P04', caption: 'TASTE OF ASIA', cue: 6,  m: 33,  photo: 'P04_asia/costume-boat-all-seven.jpg' },
  { slot: 'P05', caption: 'GONZMART',      cue: 7,  m: 42,  photo: 'P05_gonzmart/columbia-sign-night.jpg' },
  { slot: 'P06', caption: 'THE CEILING',   cue: 8,  m: 50,  photo: 'P06_ceiling/ceiling-stunt-photo.jpg' },
  { slot: 'P07', caption: 'EDIFY',         cue: 10, m: 66,  photo: 'P07_reiss/edify-dragon-cam.jpg', crop: '30% 50%' },   // Dec 9: the real Edify app
  { slot: 'P08', caption: 'FLORIDA',       cue: 11, m: 72,  photo: 'P11_florida_jet/airport-gate-all-seven.jpg' },
  { slot: 'P09', caption: 'THE CHASM',     cue: 13, m: 84,  photo: 'P10_tiki/tiki-dock-lineup-wide.jpg' },
  { slot: 'P10', caption: 'THE BOAT',      cue: 14, m: 88,  photo: 'P10_tiki/tiki-bar-all-seven-hero.jpg' },
  { slot: 'P11', caption: 'THE BEACH',     cue: 15, m: 94,  photo: 'P11_florida_jet/surf-sunset-all-seven.jpg' },
  { slot: 'P12', caption: 'US',            cue: 16, m: 100, photo: 'TEAM7_group/study-session-nov25-HIRES.jpg' },
];

// Defaults for keys a cue does not set.
export const CUE_DEFAULTS = { hud: 'show', developAt: null, memAt: null, then: null, sound: null, sfx: [], keepLoops: [] };
