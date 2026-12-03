/* ERAVOS Songbook (3.29) — finished songs to start from, on a page of its own (off the canvas).
 * 1. New Song Engine genres (data only): Reggae Dub (Bun Dem) · Dancehall · Hanging Tree (desert goth) · Phonk ·
 *    Lo-fi · Breath Ambient. They also appear as SONG ENGINE cards on the Start screen.
 * 2. The Songbook: named songs = a genre + a pinned seed (the same song every time) + what to listen for, what the
 *    drop does and where her voice clips go. "Write it" builds it on the canvas; "Another like it" rolls a new seed.
 *    Some songs are locked until a Learn lesson unlocks them (Learn.unlocked()).
 * Nothing here touches the canvas code: the page is its own overlay; songs land on the canvas through SongEngine/Recipes. */
(function () {
  'use strict';
  const SE = window.SongEngine, R = window.Recipes;
  if (!SE || !R) return;

  // ---------------------------------------------------------------- genres
  const FORM_DUB = [
    { name: 'intro', bars: 4, play: ['drums', 'skank'], drums: 'light' },
    { name: 'verse', bars: 16, play: ['drums', 'bass', 'skank', 'organ'], drums: 'main' },
    { name: 'chorus', bars: 8, play: ['drums', 'bass', 'skank', 'organ', 'lead'] },
    { name: 'dub break', kind: 'break', bars: 8, play: ['drums', 'bass'], drums: 'light' },
    { name: 'build', bars: 4, play: ['drums', 'skank'] },
    { name: 'drop', bars: 16, play: ['drums', 'bass', 'skank', 'organ', 'lead'], drums: 'steppers' },
    { name: 'outro', bars: 8, play: ['skank', 'organ', 'drums'], drums: 'light' },
  ];
  const FORM_SONG = [
    { name: 'intro', bars: 8, play: ['chords', 'drums'] },
    { name: 'verse', bars: 16, play: ['drums', 'bass', 'chords'] },
    { name: 'build', bars: 4, play: ['drums', 'chords'] },
    { name: 'drop', bars: 16, play: ['drums', 'bass', 'chords', 'lead'] },
    { name: 'verse 2', kind: 'verse', bars: 16, play: ['drums', 'bass', 'chords', 'lead'] },
    { name: 'outro', bars: 8, play: ['chords', 'drums'] },
  ];
  [
    { id: 'reggae', label: 'Reggae Dub (Bun Dem)', icon: '🔥', accent: '#ffcc00', bpm: [72, 80], roots: [7, 2, 9, 4], scales: ['minor', 'dorian'], progs: [[1, 4, 1, 4], [1, 7, 1, 7], [1, 4, 5, 4]],
      tagline: 'One-drop at 75: skank on 2 and 4, organ bubble, sound-system sub, dub echo throws',
      drums: { main: { kick: '........X.......', rim: '........X.......', hat: 'x.x.x.x.x.x.x.x.' }, light: { rim: '........x.......', hat: '..x...x...x...x.' }, steppers: { kick: 'X...X...X...X...', rim: '........X.......', hat: 'x.xox.xox.xox.xo' } },
      leadRhythm: 'sparse', form: FORM_DUB,
      parts: { drums: { role: 'drums', organism: 'eravos.pads', preset: 'Breaks & World', name: 'Drums' },
        bass: { role: 'bass', organism: 'eravos.sub-engine', preset: 'Sound-System Sub (reggae)', style: 'onedrop', name: 'Bass' },
        skank: { role: 'chords', organism: 'eravos.pad-forge', preset: 'Dub Chord Bed', style: 'skank', voicing: 'triad', octave: 4, name: 'Skank' },
        organ: { role: 'chords', organism: 'eravos.organ', preset: 'Desert Gospel', style: 'bubble', octave: 4, name: 'Bubble' },
        lead: { role: 'lead', organism: 'eravos.retro-poly', preset: ['Neon Keys', 'Arp Pluck'], configure: { arp: 'off' }, octave: 5, name: 'Melodica' } },
      fx: [{ organism: 'eravos.dub-station', preset: 'Tubby Echo Chamber', on: 'skank' }, { organism: 'eravos.fx-echo', preset: 'Dub Throw', on: 'lead' }],
      master: { compThresh: -12, compRatio: 2.5, reverbMix: 0.2 } },
    { id: 'dancehall', label: 'Dancehall Riddim', icon: '🇯🇲', accent: '#00cc66', bpm: [92, 100], roots: [1, 6, 9], progs: [[1, 6, 7, 1], [1, 1, 4, 5], [1, 7, 6, 7]],
      tagline: 'Dembow at 96: 3-3-2 bass, rim clicks, airhorn-ready',
      drums: { main: { kick: 'X...X...X...X...', snare: '...X..X....X..X.', hat: 'x.x.x.x.x.x.x.x.', perc: '..o...o...o...o.' }, light: { kick: 'X...X...X...X...', rim: '...x..x....x..x.' } },
      leadRhythm: 'pluck', form: FORM_SONG,
      parts: { drums: { role: 'drums', organism: 'eravos.pads', preset: 'Breaks & World', name: 'Drums' },
        bass: { role: 'bass', organism: 'eravos.sub-engine', preset: ['808 Boom', 'Sound-System Sub (reggae)'], style: 'dembow', name: 'Bass' },
        chords: { role: 'chords', organism: 'eravos.pad-forge', preset: 'Dub Chord Bed', style: 'stab', octave: 4, name: 'Stabs' },
        lead: { role: 'lead', organism: 'eravos.retro-poly', preset: ['Arp Pluck', 'Neon Keys'], configure: { arp: 'off' }, octave: 5, name: 'Hook' } },
      fx: [{ organism: 'eravos.dub-station', preset: 'Bun Dem (dancehall)', on: 'lead' }],
      master: { compThresh: -10, compRatio: 3, reverbMix: 0.12 } },
    { id: 'hanging-tree', label: 'Hanging Tree (desert goth)', icon: '🌵', accent: '#8a2be2', bpm: [72, 80], roots: [4, 9, 2], scales: ['minor', 'phrygian'], progs: [[1, 1, 6, 7], [1, 6, 1, 7], [1, 1, 2, 1]],
      tagline: 'Hypnotic organ throb locked to the beat, fuzz rumble, dry drums, a bell in the dark',
      drums: { main: { kick: 'X.......X.x.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', tom: '..............o.' }, light: { tom: 'x.......x.......', hat: '..x...x...x...x.' } },
      leadRhythm: 'sparse', form: FORM_SONG,
      parts: { drums: { role: 'drums', organism: 'eravos.pads', preset: 'Breaks & World', name: 'Drums' },
        bass: { role: 'bass', organism: 'eravos.reese-bass', preset: 'Wide Rumble', style: 'pulse8', name: 'Fuzz bass' },
        chords: { role: 'chords', organism: 'eravos.organ', preset: ['Hanging Tree', 'Lanegan Drone'], style: 'sustain', octave: 3, name: 'Organ' },
        lead: { role: 'lead', organism: 'eravos.coven', preset: ['Ritual Bell', 'Crystal Coven'], octave: 5, name: 'Bell' } },
      fx: [{ organism: 'eravos.fx-haunt', preset: 'Haunted Cassette', on: 'lead' }],
      master: { compThresh: -12, compRatio: 2, reverbMix: 0.25 } },
    { id: 'phonk', label: 'Phonk', icon: '🚗', accent: '#ff4400', bpm: [128, 140], roots: [1, 4, 6], scales: ['minor', 'phrygian'], progs: [[1, 1, 6, 5], [1, 7, 6, 7]],
      tagline: 'Cowbell melody, distorted 808, Memphis haze',
      drums: { main: { kick: 'X......X..X.....', snare: '....X.......X...', hat: 'x.x.x.x.x.xxx.x.', cowbell: 'X..X..X...X..X..' }, light: { cowbell: 'X..X..X...X..X..', hat: 'x...x...x...x...' } },
      leadRhythm: 'pluck', form: FORM_SONG,
      parts: { drums: { role: 'drums', organism: 'eravos.pads', preset: 'Heavy (Dubstep/Trap)', name: 'Drums' },
        bass: { role: 'bass', organism: 'eravos.sub-engine', preset: ['808 Boom', '808 Long Slide'], style: '808', name: '808' },
        chords: { role: 'chords', organism: 'eravos.pad-forge', preset: ['Dark Choir', 'Underwater'], style: 'sustain', octave: 4, name: 'Haze' },
        lead: { role: 'lead', organism: 'eravos.retro-poly', preset: ['Arp Pluck', '80s · Stranger Arp'], configure: { arp: 'off' }, octave: 5, name: 'Bell' } },
      fx: [{ organism: 'eravos.fx-haunt', preset: 'Telephone From Below', on: 'chords' }],
      master: { compThresh: -9, compRatio: 3, reverbMix: 0.1 } },
    { id: 'lofi', label: 'Lo-fi Chopped', icon: '📼', accent: '#c9a36b', bpm: [70, 86], roots: [0, 5, 7, 2], scales: ['dorian', 'minor'], progs: [[2, 5, 1, 6], [1, 6, 2, 5], [4, 3, 6, 2]],
      tagline: 'Lazy swing, warm sevenths, tape warble and vinyl',
      drums: { main: { kick: 'X......x..X.....', snare: '....X.......X...', hat: 'x.xox.x.x.xox.xo' }, light: { hat: 'x...x...x...x...' } },
      leadRhythm: 'sparse', form: FORM_SONG.map(s => Object.assign({}, s)), impact: false,
      parts: { drums: { role: 'drums', organism: 'eravos.pads', preset: 'Breaks & World', name: 'Drums' },
        bass: { role: 'bass', organism: 'eravos.sub-engine', preset: 'Deep Sine', style: 'half', name: 'Bass' },
        chords: { role: 'chords', organism: 'eravos.retro-poly', preset: ['Neon Keys', 'EDM Pad · Chillwave Juno Wash'], configure: { arp: 'off' }, style: 'sustain', voicing: 'seventh', octave: 4, name: 'Keys' },
        lead: { role: 'lead', organism: 'eravos.pad-forge', preset: ['EDM Pad · Lo-fi Tape Pad', 'Celestial Glass'], octave: 5, name: 'Tape' } },
      fx: [{ organism: 'eravos.fx-haunt', preset: 'Haunted Cassette', on: 'chords' }],
      master: { compThresh: -14, compRatio: 2, reverbMix: 0.2 } },
    { id: 'ambient', label: 'Breath Ambient', icon: '🫧', accent: '#66ccff', bpm: [60, 68], roots: [0, 2, 4, 7], scales: ['dorian', 'major'], progs: [[1, 4, 6, 5], [1, 5, 6, 4], [4, 1, 5, 6]],
      tagline: 'No drums. Glass, choir and a sub that breathes; the "drop" is the harmony opening',
      drums: { main: {}, light: {} }, leadRhythm: 'sparse', impact: false,
      form: [{ name: 'breathe in', kind: 'intro', bars: 8, play: ['chords'] }, { name: 'open', kind: 'chorus', bars: 16, play: ['chords', 'bass', 'lead'] }, { name: 'drift', kind: 'break', bars: 8, play: ['chords', 'lead'] }, { name: 'open 2', kind: 'chorus', bars: 16, play: ['chords', 'bass', 'lead'] }, { name: 'drift 2', kind: 'break', bars: 8, play: ['chords', 'bass', 'lead'] }, { name: 'breathe out', kind: 'outro', bars: 8, play: ['chords', 'bass'] }],
      parts: { bass: { role: 'bass', organism: 'eravos.sub-engine', preset: 'Deep Sine', style: 'drone', name: 'Sub' },
        chords: { role: 'chords', organism: 'eravos.pad-forge', preset: ['Celestial Glass', 'Her Essence', 'EDM Pad · Arctic Shimmer'], style: 'sustain', voicing: 'add9', octave: 4, name: 'Glass' },
        lead: { role: 'lead', organism: 'eravos.coven', preset: 'Crystal Coven', octave: 5, name: 'Choir' } },
      master: { compThresh: -16, compRatio: 1.5, reverbMix: 0.4 } },
  ].forEach(SE.addGenre);

  // ---------------------------------------------------------------- the songbook (data)
  // voice: where her clips go. The steps are the same everywhere (drop a clip on the canvas → its Sample window →
  // "Send clip to… → Drop Builder" or drag onto a Timeline audio lane); the text says WHERE in this song it lands best.
  const SONGS = [
    { id: 'for-her', title: 'Make a song for her', recipe: 'eravos.recipe.raven-drop', mood: ['heavy', 'her'], bpm: 140, genre: 'Dubstep',
      listen: 'Intro, build, one beat of silence, then the bass. The Coach walks you through it.',
      drop: 'Her line ends exactly on drop beat 1; stutter ×3 makes "gi-gi-give…". Then everything hits at once.',
      voice: 'This one is built for her clips: drop them on the canvas and follow the Coach.' },
    { id: 'shake', title: 'Give Your Head a Shake', genre: 'dubstep', seed: 1407, mood: ['heavy', 'her'],
      listen: 'Half-time pads, a wobble that talks, and the gap before each drop.',
      drop: 'Everything stops half a beat before the drop, then crash + kick + wobble land together.',
      voice: 'Put her line at the end of "build" so the last word lands in the gap.' },
    { id: 'bun-dem', title: 'Bun Dem', genre: 'reggae', seed: 75, mood: ['island', 'warm'],
      listen: 'Kick and rim only on beat 3 (one-drop), skank on 2 and 4, organ bubbling on the off-beats.',
      drop: 'After the dub break (just drums + bass), the drop switches to steppers: kick on every beat.',
      voice: 'Her clips through the Dub Station echo in the dub break — throw the last word into the echo.' },
    { id: 'riddim-yard', title: 'Yard Riddim', genre: 'dancehall', seed: 96, mood: ['island', 'party'],
      listen: 'The dembow: kick on every beat, snare on the 3-3-2. Bass follows the same 3-3-2.',
      drop: 'Gap, crash, then the hook comes in over the full riddim.',
      voice: 'Short phrases work best — chop one word and play it as a pad on the off-beats.' },
    { id: 'midnight-drive', title: 'Midnight Drive', genre: 'synthwave', seed: 1984, mood: ['80s', 'warm'],
      listen: 'Eighth-note pulse bass, Juno pad, outrun lead with ping-pong echo.',
      drop: 'No hard drop — the chorus lifts with the lead and the full drums.',
      voice: 'Her voice under the chorus lead, low and wide, with a long reverb.' },
    { id: 'hanging-tree', title: 'Under the Hanging Tree', genre: 'hanging-tree', seed: 66, mood: ['dark', 'goth'],
      listen: 'The organ throbs on the 8ths, locked to the beat; the rotor spins slow; a bell answers.',
      drop: 'The gap before the drop, then the fuzz bass joins the organ.',
      voice: 'Slowed down through Haunt (Screw 3–5) — her voice becomes part of the organ.' },
    { id: 'coven', title: 'Coven at 70', genre: 'witch-house', seed: 13, mood: ['dark', 'goth'],
      listen: 'Screwed choir, 808 boom, a ritual bell; everything slowed and hazy.',
      drop: 'The verse drops in with the boom under the choir.',
      voice: 'Reverse-ghost her clip (Haunt → Reverse Ghost) so it swells in before each phrase.' },
    { id: 'darkwave', title: 'Cold Ballroom', genre: 'darkwave', seed: 1987, mood: ['80s', 'dark', 'goth'],
      listen: 'Driving 8th bass under a gothic organ, brass stabs on top.',
      drop: 'Chorus: the lead enters and the drums open up.',
      voice: 'Spoken, dry, close — no reverb, right on the beat.' },
    { id: 'riddim', title: 'Robot Riddim', genre: 'riddim', seed: 150, mood: ['heavy'],
      listen: 'The bass IS the rhythm: stutters and gaps, square-wave talk.',
      drop: 'Gap, crash, then the riddim stutter.',
      voice: 'One word, stuttered (Drop Builder Stutter ×4) right before the drop.' },
    { id: 'melodic', title: 'Golden Hour Drop', genre: 'melodic', seed: 150, mood: ['heavy', 'warm', 'her'],
      listen: 'Strings, a euphoric lead, then a growl that still sings the chords.',
      drop: 'Emotional drop: the lead keeps the melody over the growl.',
      voice: 'Her clip at the end of the break — the most open moment in the song.' },
    { id: 'liquid', title: 'Liquid Night', genre: 'dnb', seed: 174, mood: ['warm', 'fast'],
      listen: 'Rolling two-step at 174, Reese underneath, pluck on top.',
      drop: 'Gap, then the Reese rolls in under the full beat.',
      voice: 'Chop her phrase into 3 pieces on the pads; play them between the snares.' },
    { id: 'neuro', title: 'Neuro Grid', genre: 'neuro', seed: 4, mood: ['heavy', 'dark', 'fast'],
      listen: 'Dark 174, flanged Reese, stabs.',
      drop: 'Gap, crash, growl.', voice: 'Through Haunt "Telephone From Below" for a broken radio voice.' },
    { id: 'future', title: 'Monstercat Morning', genre: 'future-bass', seed: 152, mood: ['warm', 'party'],
      listen: 'Chord chops, plucks, colour bass.', drop: 'The chords chop in the 3-3-2 future-bass rhythm.',
      voice: 'Pitch her clip up (Pitch FX +12) as a vocal chop lead.' },
    { id: 'trap', title: 'Ice 808', genre: 'trap', seed: 140, mood: ['heavy', 'party'],
      listen: 'Half-time, sliding 808, hat rolls.', drop: 'Chorus: bells over the 808.', voice: 'Dry and up-front between the 808 hits.' },
    { id: 'phonk', title: 'Cowbell Drift', genre: 'phonk', seed: 666, mood: ['dark', 'party'],
      listen: 'The cowbell is the melody; 808 and choir haze underneath.', drop: 'Gap, crash, the cowbell and 808 together.',
      voice: 'Screwed and chopped (Haunt "Chopped & Screwed").' },
    { id: 'house', title: 'Four to the Floor', genre: 'house', seed: 124, mood: ['party', 'warm'],
      listen: 'Kick on every beat, off-beat bass, chord stabs.', drop: 'Chorus lifts with the keys.', voice: 'A short phrase on loop, filtered.' },
    { id: 'techno', title: 'Acid Hours', genre: 'techno', seed: 303, mood: ['dark', 'party'],
      listen: 'A 303 line that never repeats exactly; rolling kick.', drop: 'No break-drop: it just gets deeper.', voice: 'One word, delayed into infinity (Echo → Infinite Freeze).' },
    { id: 'lofi', title: 'Tape for Her', genre: 'lofi', seed: 88, mood: ['warm', 'calm', 'her'],
      listen: 'Lazy swing, sevenths, vinyl and warble.', drop: 'No drop — the verse just settles in.',
      voice: 'Her clips as they are, a little quiet, like a memory under the keys.' },
    { id: 'breath', title: 'Breathe With Me', genre: 'ambient', seed: 4, mood: ['calm', 'her'],
      listen: 'No drums. Glass, choir and a breathing sub.', drop: 'The "drop" is the harmony opening in "open".',
      voice: 'Her voice slowed, long reverb, in "drift".' },
    // unlocked by Learn lessons (variable reward — finishing a lesson opens one of these)
    { id: 'bonus-gap', title: 'The Silence Before', genre: 'dubstep', seed: 7, mood: ['heavy'], lock: 'drop-1',
      listen: 'A dubstep song written around its gaps.', drop: 'Two gaps, two drops.', voice: 'Her line in the first gap.' },
    { id: 'bonus-rotor', title: 'Spinning Cathedral', genre: 'hanging-tree', seed: 9, mood: ['goth', 'dark'], lock: 'sound-1',
      listen: 'The organ with the rotor sped up in the chorus.', drop: 'Fuzz enters on the drop.', voice: 'Through the organ\'s echo.' },
    { id: 'bonus-island', title: 'Steppers at Dawn', genre: 'reggae', seed: 33, mood: ['island'], lock: 'beats-3',
      listen: 'Roots to steppers.', drop: 'Steppers kick after the dub break.', voice: 'Siren and her voice trade phrases.' },
  ];
  // 3.44 categories: every song sits in one — styles first, then the three collections. Picked by genre id, so a new genre
  // lands in its style by name (dub / wub / reese / house …) and anything unknown shows under "More".
  const CATS = [
    { id: 'dubstep', label: '🔊 Dubstep & Wubs', ids: ['dubstep', 'dubstep-og', 'riddim', 'riddim-war', 'tearout', 'deathstep', 'brostep-wub', 'talker', 'wub-rig', 'melodic', 'melodic-wub', 'tension-study', 'trapstep', 'reese-vs-wub', 'dancehall-dubstep'], re: /step|wub|riddim|tearout|talker/ },
    { id: 'dnb', label: '⚡ Drum & Bass · Breaks', ids: ['dnb', 'neuro', 'jungle', 'breakbeat', 'drumstep', 'reese-roller', 'halftime-reese', 'wub-neuro'], re: /dnb|neuro|jungle|break|reese/ },
    { id: 'house', label: '🏠 House · Garage', ids: ['house', 'deep-house', 'tech-house', 'bass-house', 'ukg', 'future-garage', 'electro', 'big-room'], re: /house|garage|ukg|electro/ },
    { id: 'techno', label: '🌀 Techno · Trance · Hard', ids: ['techno', 'trance', 'progressive', 'psytrance', 'hardstyle'], re: /techno|trance|hard|prog/ },
    { id: 'trap', label: '🎛 Trap · Phonk · Future', ids: ['trap', 'phonk', 'future-bass', 'moombahton'], re: /trap|phonk|future|moomba/ },
    { id: 'reggae', label: '🔥 Reggae · Dub · Dancehall', ids: ['reggae', 'dancehall', 'bun-dem-fire'], re: /reggae|dub|dancehall/ },
    { id: '80s', label: '🌆 80s · Synth', ids: ['synthwave', 'darkwave'], re: /synth|wave/ },
    { id: 'goth', label: '🖤 Dark · Goth', ids: ['witch-house', 'hanging-tree'], re: /witch|goth|tree/ },
    { id: 'chill', label: '🌙 Chill · Ambient', ids: ['lofi', 'ambient'], re: /lofi|ambient|chill/ },
    { id: 'heavy', label: '💥 Heavy Drops', re: /^hd-/ },
    { id: 'motion', label: '🪜 Arp & Motion', re: /^am-/ },   // 3.62: songs built from the Arp, curve lanes and repeating clips
    { id: 'synthesis', label: '🧬 Synthesis showcase', re: /^syn-/ },
    { id: 'her', label: '💜 For Her', re: /^her-/ },
    { id: 'lostlove', label: '🥀 Lost Love', re: /^ll-/ },
    { id: 'more', label: '✦ More', re: /$^/ },
  ];
  function categoryOf(s) {
    const g = String((s && s.genre) || '');
    return (CATS.find(c => (c.id === 'her' || c.id === 'lostlove' || c.id === 'synthesis' || c.id === 'heavy' || c.id === 'motion') && c.re.test(g))
      || CATS.find(c => (c.ids || []).includes(g)) || CATS.find(c => c.re.test(g)) || CATS[CATS.length - 1]).id;
  }
  const MOODS = [['mine', '📖 My songs'], ['foryou', '💜 For you'], ['all', 'Any mood'], ['edm', 'EDM'], ['her', 'For her'], ['heavy', 'Heavy'], ['dark', 'Dark'], ['goth', 'Goth'], ['80s', '80s'], ['island', 'Island'], ['warm', 'Warm'], ['party', 'Party'], ['calm', 'Calm'], ['fast', 'Fast']];

  // every genre the Song Engine knows gets a card, even without a hand-written one (a new genre pack shows up by itself)
  // 3.172 (his: "remove duplicate songs … a lot of the same songs"): a song that plays the same as an earlier one of its genre (measured,
  // data/songbook-same.js) is not listed; o.same: true lists it too. Nothing is deleted.
  function allSongs(o) {
    const used = new Set(SONGS.map(x => x.genre)), EDM = (window.Goals && window.Goals.EDM) || [], SS = window.SongbookSame, shown = (x) => (o && o.same) || !SS || !SS.has(x.id);
    return SONGS.filter(shown).concat(SE.genres().filter(g => !used.has(g.id)).map(g => ({ id: 'g-' + g.id, title: g.label, genre: g.id, seed: 1 + (g.id.length * 977) % 9999, mood: EDM.includes(g.id) || g.family === 'EDM' ? ['edm'] : [],
      listen: g.tagline + '.', drop: g.impact === false ? 'No hard drop — it settles into the groove.' : 'Half a beat of silence, then crash + kick + bass together.', voice: 'Drop her clip on the canvas, then Send clip to… → Drop Builder or a Drum Machine pad.' })))
      .map(x => (window.Goals && window.Goals.EDM.includes(x.genre) && !x.mood.includes('edm')) ? Object.assign({}, x, { mood: x.mood.concat(['edm']) }) : x);
  }
  // ---- My songs: what the Song Recorder saves (audio + the whole canvas as a project)
  const IDB = () => window.OrganismSDK && window.OrganismSDK.IDB;
  async function mySongs() { return ((await IDB().get('library', 'mysongs')) || []).slice().sort((a, b) => b.time - a.time); }
  async function keepSong(p) {
    const name = String(p.name || 'my song').trim().slice(0, 80), W = window.Workspace;
    await IDB().put('library', 'song:' + name, { name, time: Date.now(), mime: p.mime, audio: p.audio, duration: p.duration, bpm: p.bpm });
    if (W && W.projects) await W.projects.save('♪ ' + name);
    const idx = (await mySongs()).filter(x => x.name !== name); idx.push(Object.assign({ name, time: Date.now(), duration: p.duration, bpm: p.bpm, project: '♪ ' + name }, p.exported ? { exported: String(p.exported) } : {}));   // 3.86: an Export is kept here too
    await IDB().put('library', 'mysongs', idx);
    if (window.Shell) window.Shell.toast('📖 ' + (p.exported ? 'Exported — and kept' : 'Saved') + ' “' + name + '” in Songs → My songs', 'good', 3500);
  }
  if (window.Kernel) window.Kernel.bus.subscribe('song:saved', (p) => { keepSong(p || {}); }, 'songbook');
  let audioEl = null;
  async function playSong(name, btn) {
    if (audioEl) { audioEl.pause(); const was = audioEl._n; URL.revokeObjectURL(audioEl.src); audioEl = null; if (was === name) { if (btn) btn.textContent = '▶'; return; } }
    const r = await IDB().get('library', 'song:' + name); if (!r || !r.audio) return;
    audioEl = new Audio(URL.createObjectURL(new Blob([r.audio], { type: r.mime || 'audio/mpeg' }))); audioEl._n = name; audioEl.play(); if (btn) { btn.textContent = '■'; audioEl.onended = () => { btn.textContent = '▶'; }; }
  }
  async function removeSong(name) { await IDB().put('library', 'song:' + name, null); await IDB().put('library', 'mysongs', (await mySongs()).filter(x => x.name !== name)); }
  function genreOf(s) { return s.recipe ? null : SE.genres().find(g => g.id === s.genre); }
  function locked(s) { return !!(s.lock && !(window.Learn && window.Learn.done(s.lock))); }
  // sh = { semis, tempo } (Make it yours): the same song higher / lower, faster / slower — SongEngine.reshape
  function write(s, fresh, sh) {
    if (locked(s)) return false;
    // 3.68 say which song this is (the Song Recorder fills an export's title and genre from it)
    const said = () => { try { if (window.Kernel) Kernel.bus.publish('song:written', { title: s.title || '', genre: (genreOf(s) || {}).label || '' }); } catch (e) {} };
    if (s.recipe) { const r = R.get(s.recipe); if (!r) return false; R.run(s.recipe, { clear: true, origin: { x: 30, y: 20 } }); said(); return true; }
    const seed = fresh ? 1 + Math.floor(Math.random() * 99999) : s.seed, shifted = sh && (sh.semis || sh.tempo !== 1);
    if (shifted) SE.write(s.genre, seed, { shift: { semis: sh.semis, tempo: sh.tempo } }); else SE.write(s.genre, seed); said(); return true;
  }
  const shift = { semis: 0, tempo: 1 };   // Make it yours — kept while ERAVOS is open, from song to song
  function shiftBox(h, s, repaint) {
    const G = genreOf(s), box = h('div', { class: 'sbk-shift' });
    if (s.recipe || !G) { box.append(h('h4', { text: 'Make it yours' }), h('p', { class: 'sbk-meta', text: 'A hand-built set — change its key and tempo in the Session window after writing it.' })); return box; }
    const base = (G.bpm[0] + G.bpm[1]) / 2, read = h('span', { class: 'sbk-shift-read' });
    const say = () => { read.textContent = (shift.semis ? (shift.semis > 0 ? '+' : '') + shift.semis + ' st · ' : 'original key · ') + '≈' + Math.round(base * shift.tempo) + ' BPM (' + Math.round(shift.tempo * 100) + '%)'; };
    const slider = (label, min, max, step, val, fmt, set) => { const v = h('b', { text: fmt(val) }), r = h('input', { type: 'range', min, max, step, value: val, 'aria-label': label }); r.oninput = () => { set(+r.value); v.textContent = fmt(+r.value); say(); }; r.addEventListener('keydown', (e) => e.stopPropagation()); return h('label', { class: 'sbk-slider' }, [h('span', { text: label }), r, v]); };
    say();
    box.append(h('h4', { text: 'Make it yours — key & tempo' }),
      slider('Key', -12, 12, 1, shift.semis, (x) => (x > 0 ? '+' : '') + x + ' st', (x) => { shift.semis = x; }),
      slider('Tempo', 0.5, 1.5, 0.01, shift.tempo, (x) => Math.round(x * 100) + '%', (x) => { shift.tempo = x; }),
      h('div', { class: 'sbk-shift-row' }, [read,
        h('button', { class: 'sbk-alt sm', text: 'Higher + slower', title: '+5 semitones, 85% speed', onclick: () => { shift.semis = 5; shift.tempo = 0.85; repaint(); } }),
        h('button', { class: 'sbk-alt sm', text: 'Reset', onclick: () => { shift.semis = 0; shift.tempo = 1; repaint(); } })]));
    return box;
  }

  // ---- 🎤 Her voice (3.41): the recordings songs with `voice` sing with — kept on this computer only
  function voiceBox(h) {
    const HV = window.HerVoice, box = h('div', { class: 'sbk-voice' }), list = h('div'), status = h('p', { class: 'sbk-note', text: '…' });
    const file = h('input', { type: 'file', accept: 'audio/*,.m4a,.wav,.mp3,.ogg', multiple: true, style: { display: 'none' } });
    file.onchange = async () => {
      for (const f of Array.from(file.files || [])) {
        status.textContent = 'Reading ' + f.name + '…';
        try { await HV.add(await f.arrayBuffer(), f.name); } catch (e) { if (window.Shell) window.Shell.toast(e.message, 'bad', 5000); }
      }
      file.value = ''; paintVoice();
    };
    async function paintVoice() {
      const rs = await HV.list(), n = rs.reduce((a, r) => a + r.phrases.length, 0);
      status.textContent = rs.length ? rs.length + (rs.length === 1 ? ' recording · ' : ' recordings · ') + n + ' phrases — every song marked 🎤 uses them.' : 'No recordings yet. Add hers and this song sings with her voice.';
      list.innerHTML = '';
      rs.forEach(r => list.appendChild(h('div', { class: 'org-row', style: { margin: '2px 0', alignItems: 'center', gap: '6px' } }, [
        h('span', { text: '🎤 ' + r.name.replace(/\.[a-z0-9]+$/i, '') + ' · ' + r.duration.toFixed(1) + ' s · ' + r.phrases.length + ' phrases', style: { flex: '1' } }),
        h('button', { class: 'sbk-alt', style: { marginTop: 0 }, text: '🗑', title: 'forget this recording', onclick: async () => { if (!confirm('Forget “' + r.name + '”?')) return; await HV.remove(r.hash); paintVoice(); } })])));
    }
    box.append(h('h4', { text: '🎤 Her voice' }), status, list, file,
      h('button', { class: 'sbk-alt', text: '＋ Add her recordings', title: 'WAV, MP3 or M4A — kept on this computer, never uploaded', onclick: () => file.click() }));
    paintVoice(); return box;
  }

  // ---------------------------------------------------------------- the page (overlay, off the canvas)
  let open = null;
  function show() {
    if (open) { open.close(); return; }
    const UI = window.UIKit, h = UI.h, S = window.Shell;
    if (S && S.X) S.X.enterMode('music');
    // 3.39 (exe: 39 of 189 cards ignored clicks): allSongs() builds NEW objects for genre cards and EDM-tagged songs on every
    // call, so a selection held as an object was never found in the next paint and snapped back to the first song — and
    // "Write this song" then wrote that first song. The selection is an id now.
    let mood = 'all', cat = 'all', q = '', selId = SONGS[0].id;
    const ov = h('div', { class: 'overlay sbk', role: 'dialog', 'aria-label': 'Songs' });
    const chips = h('div', { class: 'sbk-chips' }), grid = h('div', { class: 'sbk-grid' }), detail = h('aside', { class: 'sbk-detail' });
    const cats = h('div', { class: 'sbk-chips sbk-cats' }), search = h('input', { class: 'sbk-q', placeholder: 'find a song, genre or tool…', type: 'search' });
    search.addEventListener('input', () => { q = search.value.trim().toLowerCase(); paint(); });
    search.addEventListener('keydown', (e) => e.stopPropagation());
    const close = () => { if (window.SongPreview) SongPreview.stop(); if (io) io.disconnect(); ov.remove(); document.removeEventListener('keydown', key, true); open = null; };
    // 3.60 previews: a strip of the song's shape on every card (drawn when it scrolls into view), a map + ▶ Preview in the detail
    const SP = window.SongPreview, io = SP && 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting && e.target._song) { SP.draw(e.target, e.target._song, { mini: true }); io.unobserve(e.target); } }), { rootMargin: '200px' }) : null;
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    ov.append(h('div', { class: 'sbk-box' }, [
      h('header', { class: 'sbk-head' }, [h('div', {}, [h('b', { text: '📖 Songs' }), h('span', { class: 'sbk-sub', text: ' every song in one place — write one in any genre (a new one every press), the song for her, and My songs you saved' })]), h('button', { class: 'sbk-x', title: 'Close (Esc)', text: '×', onclick: close })]),
      h('div', { class: 'sbk-filter' }, [cats, h('div', { class: 'sbk-row2' }, [search, chips])]), h('div', { class: 'sbk-body' }, [grid, detail]),
    ]));
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
    document.addEventListener('keydown', key, true);
    function paint() {
      chips.innerHTML = ''; MOODS.forEach(([id, label]) => { const c = h('button', { class: 'sbk-chip' + (mood === id ? ' on' : ''), text: label }); c.onclick = () => { mood = id; paint(); }; chips.appendChild(c); });
      const every = allSongs(), count = (id) => every.filter(x => categoryOf(x) === id).length;
      cats.innerHTML = ''; [{ id: 'all', label: 'All songs' }].concat(CATS).forEach(c => { const n = c.id === 'all' ? every.length : count(c.id); if (!n) return;
        const b = h('button', { class: 'sbk-chip sbk-cat' + (cat === c.id ? ' on' : ''), text: `${c.label} ${n}` }); b.onclick = () => { cat = c.id; if (mood === 'mine') mood = 'all'; paint(); }; cats.appendChild(b); });
      grid.innerHTML = '';
      if (mood === 'mine') { paintMine(); return; }
      const T = window.Taste, G0 = (s) => genreOf(s), hay = (s) => (s.title + ' ' + s.genre + ' ' + ((G0(s) && (G0(s).label + ' ' + G0(s).tagline + ' ' + Object.values(G0(s).parts || {}).map(p => p.organism).join(' '))) || '') + ' ' + (s.listen || '')).toLowerCase();
      const list = every.filter(s => (cat === 'all' || categoryOf(s) === cat) && (!q || hay(s).includes(q)) && (mood === 'all' || (mood === 'foryou' ? T && T.get(s.genre) > 0 : s.mood.includes(mood))));
      if (mood === 'foryou') list.sort((a, b) => T.get(b.genre) - T.get(a.genre));
      if (mood === 'her') list.sort((a, b) => (b.mood.includes('edm') ? 1 : 0) - (a.mood.includes('edm') ? 1 : 0));   // EDM is her favourite: those first
      if (!list.length) grid.appendChild(h('p', { class: 'sbk-note', text: mood === 'foryou' ? 'Nothing yet — rate genres (💜 below a song, or Learn → EDM tour) and the ones you love appear here first.' : 'Nothing here.' }));
      if (list.length && !list.some(x => x.id === selId)) selId = list[0].id;
      const sel = list.find(x => x.id === selId) || allSongs().find(x => x.id === selId) || SONGS[0];
      // grouped: a heading per category (in category order), the songs under it — every card is still in the grid
      const order = (s) => CATS.findIndex(c => c.id === categoryOf(s));
      const gl = (s) => (G0(s) ? G0(s).label : String(s.genre || ''));   // inside a category, songs of one genre sit together
      if (mood !== 'foryou' && mood !== 'her') list.sort((a, b) => order(a) - order(b) || gl(a).localeCompare(gl(b)));
      let lastCat = null;
      list.forEach(s => {
        const ci = categoryOf(s);
        if (ci !== lastCat && mood !== 'foryou') { lastCat = ci; const C = CATS.find(c => c.id === ci); grid.appendChild(h('div', { class: 'sbk-sec', text: `${C.label} · ${list.filter(x => categoryOf(x) === ci).length}` })); }
        const G = genreOf(s), lk = locked(s);
        const card = h('button', { class: 'sbk-card' + (s.id === selId ? ' sel' : '') + (lk ? ' locked' : ''), style: { '--acc': (G && G.accent) || '#ff2266' } }, [
          h('span', { class: 'sbk-ic', text: lk ? '🔒' : ((G && G.icon) || '💘') }), h('b', { text: s.title + (G && G.voice ? ' 🎤' : '') }), h('small', { text: (G ? G.label : s.genre) + ' · ' + (G ? G.bpm[0] + (G.bpm[1] !== G.bpm[0] ? '–' + G.bpm[1] : '') : s.bpm) + ' BPM' })]);
        if (io && !s.recipe && G) { const strip = h('canvas', { class: 'sbk-strip', 'aria-hidden': 'true' }); strip._song = s; card.appendChild(strip); io.observe(strip); }
        card.onclick = () => { selId = s.id; paint(); }; card.ondblclick = () => { if (write(s, false, shift)) close(); };
        grid.appendChild(card);
      });
      const s = sel, G = genreOf(s), lk = locked(s);
      detail.innerHTML = '';
      detail.append(h('h3', { text: s.title }), h('div', { class: 'sbk-meta', text: (G ? G.label + ' · ' + G.tagline : s.genre) }),
        previewBox(h, s),
        h('h4', { text: 'Listen for' }), h('p', { text: s.listen }),
        h('h4', { text: 'The drop' }), h('p', { text: s.drop }),
        h('h4', { text: 'Her voice clips' }), h('p', { text: s.voice }));
      if (s.tools) detail.append(h('h4', { text: 'Tools it shows off' }), h('p', { text: s.tools }));
      if (G && G.voice && window.HerVoice) detail.append(voiceBox(h));
      if (window.Taste && s.genre && !s.recipe) { const v = window.Taste.get(s.genre); detail.append(h('h4', { text: 'Is this you?' }), h('div', { class: 'sbk-actions', style: { marginTop: '4px' } }, [['💜', 2, 'love it'], ['🙂', 1, 'okay'], ['🙅', -1, 'not me']].map(([t, val, tip]) => h('button', { class: 'sbk-alt' + (v === val ? ' on' : ''), style: { marginTop: 0 }, text: t, title: tip, onclick: () => { window.Taste.rate(s.genre, val); paint(); } })))); }
      if (lk) detail.append(h('p', { class: 'sbk-lock', text: '🔒 Finish the Learn lesson “' + ((window.Learn && window.Learn.title(s.lock)) || s.lock) + '” to open this one.' }),
        h('button', { class: 'sbk-go', text: '🧠 Go to that lesson', onclick: () => { close(); window.Learn && window.Learn.open(s.lock); } }));
      else detail.append(shiftBox(h, s, paint), h('div', { class: 'sbk-actions' }, [
        h('button', { class: 'sbk-go', text: '▶ Write this song', title: 'replaces what is on the canvas (Ctrl+Z brings it back)', onclick: () => { if (write(s, false, shift)) close(); } }),
        s.recipe ? h('span') : h('button', { class: 'sbk-alt', text: 'Another like it', onclick: () => { if (write(s, true, shift)) close(); } }),
        // 3.276 every pattern of this song into the rhythm library (his: "can you make all the patterns in glass teeth for the rythm library?")
        s.recipe || !window.PatternLibrary || !PatternLibrary.everyPattern ? h('span') : (() => { const PL = window.PatternLibrary, b = h('button', { class: 'sbk-alt sbk-allpat' });
          const label = () => { b.textContent = PL.isFull(s.id) ? '✓ Its patterns, by layer ▸' : '⇣ Every pattern to the library'; b.title = PL.isFull(s.id) ? 'every part, every section, phrase by phrase, with its curves — in Patterns (search the song’s name)' : 'every part, every section, phrase by phrase, with each note’s shaping and the curves — into Patterns'; };
          b.onclick = () => { if (PL.isFull(s.id)) { close(); PL.open({ group: 'part', q: s.title }); return; } const n = PL.fullSong(s.id, true); label(); b.textContent += ' (' + n + ')'; }; label(); return b; })()]),   // 3.277 once in: opens them bundled by layer
        h('p', { class: 'sbk-note', text: 'It replaces the canvas. Press Space to play. Every clip opens in the piano roll.' }));
    }
    async function paintMine() {
      const list = await mySongs(); if (mood !== 'mine') return;
      if (!list.length) grid.appendChild(h('p', { class: 'sbk-note', text: 'No songs saved yet. Record in the Song Recorder (bottom of the screen) and press 📖 Save to Songs — it keeps the audio and everything on the canvas.' }));
      list.forEach(x => grid.appendChild(h('div', { class: 'sbk-card', style: { '--acc': '#00ff88' } }, [h('span', { class: 'sbk-ic', text: '📖' }), h('b', { text: x.name }), h('small', { text: (x.exported ? '⤓ exported · ' + x.exported + ' · ' : '📖 saved · ') + new Date(x.time).toLocaleString() + (x.duration ? ' · ' + Math.round(x.duration) + ' s' : '') }),
        h('div', { class: 'org-row', style: { margin: '4px 0 0' } }, [h('button', { class: 'sbk-alt', style: { marginTop: 0 }, text: '▶', title: 'listen', onclick: (e) => playSong(x.name, e.currentTarget) }),
          h('button', { class: 'sbk-alt', style: { marginTop: 0 }, text: '⟲ Open', title: 'open the song on the canvas (with every tool as it was)', onclick: async () => { close(); if (window.Shell) window.Shell.activate(); await window.Workspace.projects.load(x.project); } }),
          h('button', { class: 'sbk-alt', style: { marginTop: 0 }, text: '🗑', title: 'delete', onclick: async () => { if (!confirm('Delete “' + x.name + '” from My songs?')) return; await removeSong(x.name); paint(); } })])])));
      detail.innerHTML = ''; detail.append(h('h3', { text: 'My songs' }), h('p', { text: 'Every song you save from the Song Recorder: listen here, or open it back onto the canvas exactly as it was.' }));
    }
    // the detail's preview: the song's map, ▶ Preview renders the build → pause → drop in its own offline universe and plays it
    function previewBox(h, s) {
      if (!SP || s.recipe || !genreOf(s)) return h('span');
      const cv = h('canvas', { class: 'sbk-map', role: 'img', 'aria-label': 'the shape of ' + s.title + ': sections and parts' }), st = h('span', { class: 'sbk-note', style: { margin: '0 0 0 8px' }, text: '' });
      const btn = h('button', { class: 'sbk-alt sbk-prev', style: { marginTop: 0 }, text: SP.playing === s.id ? '■ Stop' : '▶ Preview', title: 'hear the build, the pause and the drop — rendered on the side, your canvas is untouched' });
      const w = SP.window(s);
      btn.onclick = async () => {
        if (SP.playing === s.id) { SP.stop(); btn.textContent = '▶ Preview'; return; }
        btn.disabled = true; st.textContent = 'rendering…';
        try {
          const ok = await SP.play(s, (bar) => { SP.draw(cv, s, { at: bar }); if (bar === null) { btn.textContent = '▶ Preview'; st.textContent = ''; } });
          btn.textContent = ok ? '■ Stop' : '▶ Preview'; st.textContent = ok ? (w ? 'bars ' + w.from + '–' + (w.from + w.bars - 1) : '') : ok === null ? 'no sound came out' : '';
        } catch (e) { st.textContent = 'could not render: ' + e.message; } finally { btn.disabled = false; }
      };
      requestAnimationFrame(() => SP.draw(cv, s));
      return h('div', { class: 'sbk-preview' }, [cv, h('div', { class: 'sbk-actions', style: { marginTop: '4px', alignItems: 'center' } }, [btn, st])]);
    }
    paint(); document.body.appendChild(ov); open = { close, ov };
  }
  window.Songbook = { open: show, songs: () => SONGS.slice(), all: allSongs, same: () => (window.SongbookSame ? window.SongbookSame.list() : []), categoryOf, categories: () => CATS.map(c => ({ id: c.id, label: c.label })), mySongs, keepSong, write, locked, add(s) { if (s && s.id && !SONGS.some(x => x.id === s.id)) SONGS.push(s); } };
})();
