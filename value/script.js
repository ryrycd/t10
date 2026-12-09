// script.js: the 40-second consulting pitch, split at every click. Shared by the show (index.html) and the phone remote (remote/).
// Beat n = what is on screen after the n-th click. The clicker taps for beat n the moment the speaker starts `cue`.
// The spoken lines below are from the team's 4:53 AM read-through; edit `say` to match the final words (the screen doesn't care).
window.ROOM = 't10rv-8kq2wz7m4d';
window.SCRIPT = [
  { who: 'Ryan', cue: 'Screen ready before anyone speaks', shows: 'Black (standby)',
    say: [['Ryan', 'Screen waits on black. Tap on the first words.', 1]] },
  { who: 'Ryan', cue: 'Len, we wanted to prove you wrong.', shows: '1 business becomes 3',
    say: [['Ryan', 'Len, we wanted to prove you wrong.']] },
  { who: 'Ryan', cue: 'We helped a nonprofit', shows: 'Video (no sound): 8 kids, mines to school (9 s)',
    say: [['Ryan', 'We helped a nonprofit that provides school uniforms in Africa. We fundraised and turned eight child laborers into eight students.']] },
  { who: 'Ryan', cue: 'Barefoot Tiki Tours.', shows: 'The seven of us on the boat: $5,000+, a third of sales, 52 guests',
    say: [['Ryan', 'Barefoot Tiki Tours. We made Steve over $5,000, drove a third of his holiday sales, and gave him his best month when he thought it would be his worst.']] },
  { who: 'Ryan', cue: 'And Mayfair,', shows: 'The 25 handwritten letters',
    say: [['Ryan', 'And Mayfair, the AI family office. Our system found newly wealthy people, and we wrote them handwritten letters.']] },
  { who: 'Ryan', cue: 'Tap right after the Mayfair line', shows: 'Jessica, Stephen and David IN SYNC: “Len, Team 10 provided REAL VALUE”', video: true, vlen: 4, end: true,
    say: [['Everyone', 'Silent. Jessica, Stephen and David say it together (4 s), then REAL VALUE holds.', 1]] },
];
