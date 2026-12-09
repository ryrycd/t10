// script.js: the consulting pitch, split at every click. Shared by the show (index.html) and the phone remote (remote/).
// Beat n = what is on screen after the n-th click. The clicker taps for beat n the moment the speaker starts `cue`.
// Words: Ryan's final script (Dec 9). A third item of 1 marks a stage direction.
window.ROOM = 't10rv-8kq2wz7m4d';
window.SCRIPT = [
  { who: 'Ryan', cue: 'Screen ready before anyone speaks', shows: 'Black (standby)',
    say: [['Ryan', 'Before the skit starts (we are setting up): Len’s email is up behind the projector screen, printed on about 100 A4 sheets, with his quote: “You are doing yourself a disservice trying to do three projects. You only have time to effectively do one project.”', 1],
          ['Ryan', 'Two people go right in front of Len with the paper email and rip it in front of him to start the pitch. Screen waits on black; tap on the first words.', 1]] },
  { who: 'Ryan', cue: 'Len, we wanted to prove you wrong.', shows: '1 business becomes 3',
    say: [['Ryan', 'Len, we wanted to prove you wrong.']] },
  { who: 'Ryan', cue: 'First:', shows: 'Video (no sound): 8 kids in the mines, then they sparkle into school uniforms (9 s)',
    say: [['Ryan', 'First: We fundraised for a non-profit and gave 8 school uniforms to kids in Africa, turning 8 child laborers into 8 students.'],
          ['Ryan', 'Throw a uniform at someone.', 1]] },
  { who: 'Ryan', cue: 'Second: Tiki Tours.', shows: 'The seven of us on the boat: $5,000+, ⅓ of his monthly sales, 52 guests',
    say: [['Ryan', 'Second: Tiki Tours. We made the owner over $5000, drove a third of his monthly sales, and gave him his best month to date when it should’ve been his worst.'],
          ['Ryan', 'Paper money: make it rain.', 1]] },
  { who: 'Ryan', cue: 'Third: Mayfair.', shows: 'The handwritten letters: 25 letters, then 3 wrote back · now prospective clients',
    say: [['Ryan', 'Third: Mayfair. Our AI finds people the moment they become wealthy. Then we do what no bank does: we write to them by hand. Three have already written back, and those three are now Mayfair’s prospective clients.']] },
  { who: 'Ryan', cue: 'They get Project Faraday:', shows: 'Project Faraday: a locked glass box, a sealed letter inside, the lock’s dials spinning; then “Mayfair sends a challenge.”',
    say: [['Ryan', 'They get Project Faraday: a locked glass box with a letter inside and wealth questions only they can solve. Every other firm sends a pitch. Mayfair sends a challenge.']] },
  { who: 'Ryan', cue: 'Len, hear it from the owners themselves!', shows: 'Jessica, Stephen and David IN SYNC: “Len, Team 10 provided REAL VALUE”', video: true, vlen: 4, end: true,
    say: [['Ryan', 'Len, hear it from the owners themselves!'],
          ['Everyone', 'The video: Jessica, Stephen and David say it together (4 s), then REAL VALUE holds.', 1]] },
];
