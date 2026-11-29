/* ERAVOS layered songbook (3.262) — data only: songs built from the layers of the Rumble breakdown he pasted, Skrillex-style in technique
 * (never anyone's notes: "technique not copies", 3.36). His words (2026-11-29): "can you make some songs from that? like dubstep like skrillex
 * style. full of layers". On the Dubstep shelf ("stop making new catagories", 2026-11-12: every id matches the shelf's /step/).
 * The layers, each a tool on the canvas (Ripple 1.3's MOD and Dive curve, 3.255 / 3.257):
 *   1 the pulsing bass — Ripple: sine, FM, short, its voices beating and colliding (it fights itself; 3.257's L2)
 *   2 the mid-bass — the same pulse an octave up, no sub, darker: the body above the sub (the breakdown's ~375 Hz layer)
 *   3 the growl — Ripple: triangle with a triangle modulator ×3, its FM amount opening inside each note (per-note curves)
 *   4 the screech — Ripple: saw bent by a square two octaves up (written in octave 4: its grind sounds near 1.8 kHz, as his pick U3 did), rising in on an upward curve (Dive curve), its filter moved by Wub Rate:
 *     tightening over a build (Rate bend climbing), then chopped (a second Wub Rate of stabs and gaps) — it COMES IN during the song (his
 *     2026-11-28: "The screech is a sound that comes in during the song")
 *   5 the drums — Pads (two-step, then breakbeats and switch-ups), Glitch stuttering them at the phrase ends; hats fading in
 *   6 a voice — his own (a Sample Player on his recording): nothing recorded is shipped (no toys), so a place is left in each break
 * Writes with the deep songbook's pen, kit and lanes (DeepSongbook.helpers; shared, never copied). */
(function () {
  'use strict';
  const SE = window.SongEngine, DS = window.DeepSongbook; if (!SE || !DS || !DS.helpers) return;
  const { pen, chord, kit, lanes, swells, D } = DS.helpers, S = (name, kind, bars, play, o) => Object.assign({ name, kind, bars, play }, o || {});
  const GENRES = [], SONGS = [];
  const add = (g, song) => { SE.addGenre(g); GENRES.push(g.id); SONGS.push(Object.assign({ genre: g.id, mood: ['edm', 'heavy'] }, song)); };
  // ---- the layers as parts (each its own tool; a song sets its own level)
  const FIGHT = { wave: 'sine', voices: 2, beat: 7, width: 0.3, sub: 0.9, grind: 0.8, midOct: '+1', octave: 0, drive: 12, bias: 0.3, cutoff: 700, res: 3, fEnv: 2.5, fDec: 0.09,
    aA: 0.002, aD: 0.16, aS: 0, aR: 0.06, dive: 5, diveTime: 0.04, modAmt: 1.2, modRatio: 1.5, modWave: 'sine', collideFrom: 25, collideTime: 0.12 };
  const PARTS = (lv) => ({
    drums: { role: 'drums', organism: 'eravos.pads', preset: 'Heavy (Dubstep/Trap)', name: 'Drums', configure: { volume: lv.drums } },
    pulse: { role: 'bass', organism: 'eravos.ripple', preset: 'Tremor Hit', name: '1 · Pulsing bass (fights itself)', configure: Object.assign({}, FIGHT, { level: lv.pulse }) },
    mid: { role: 'bass', organism: 'eravos.ripple', preset: 'Tremor Hit', name: '2 · Mid-bass (the body above the sub)', configure: Object.assign({}, FIGHT, { sub: 0, octave: 1, drive: 16, cutoff: 900, level: lv.mid }) },
    growl: { role: 'bass', organism: 'eravos.ripple', preset: 'Low Growl', name: '3 · Growl (triangle FM)', configure: { wave: 'triangle', voices: 2, beat: 1, sub: 0, grind: 1, octave: 0, midOct: '+1', drive: 14, bias: 0.3,
      cutoff: 1800, res: 5, fEnv: 0, aA: 0.005, aD: 0.3, aS: 0.7, aR: 0.1, modWave: 'triangle', modRatio: 3, modAmt: 0.3, level: lv.growl } },
    screech: { role: 'lead', organism: 'eravos.ripple', preset: 'Dive Bomb', name: '4 · Screech (comes in)', configure: { wave: 'saw', voices: 2, beat: 0.4, width: 0.7, sub: 0, grind: 1, octave: 1, midOct: '+1', drive: 6, bias: 0.2,
      cutoff: 2400, res: 4, fEnv: 0, aA: 0.35, aD: 0.2, aS: 1, aR: 0.35, dive: -12, diveTime: 1.6, diveCurve: 0.6, modAmt: 0.7, modRatio: 4, modWave: 'square', level: lv.screech } },
  });
  // the screech's filter: mod0 tightens it (Rate bend climbs over a build), mod1 chops it (stabs, holds, gaps) — each its depth by section
  const SCREECH_MODS = [
    { organism: 'eravos.wub-rate', preset: 'Classic 1/8', configure: { steps: Array(16).fill('1/4'), length: 16, stepLen: '1/4', shape: 'sine', smooth: 0.15, polarity: 'bipolar', depth: 0, rateGlide: 0.3 }, to: 'screech', key: 'cutoff' },
    { organism: 'eravos.wub-rate', preset: 'Saw Down Chops', configure: { steps: ['1/16', '1/16', 'off', '1/32', '1/8t', '1/8t', 'hold', 'off', '1/16', '1/32', '1/32', 'off', '1/16', '1/8', '1/32', 'off'],
      length: 16, stepLen: '1/8', shape: 'square', smooth: 0.04, polarity: 'unipolar+', depth: 0, retrig: 'every step' }, to: 'screech', key: 'cutoff' }];
  // the screech's lanes for a section (its levels measured: at 0.4 it sat ~8 dB under the pulse's grind and the hats in 1.5–6 kHz, 3.262): 'in' (its rise and tightening), 'chop' (stabs), 'call' (a held call over a break), or out
  function screechLanes(L, s, how) { const a = s.bar, e = s.bar + s.bars;
    if (how === 'in') { L.add('mod0', 'depth', 'Screech wobble (tightening)', [[a, 0.55]]); L.add('mod1', 'depth', 'Screech chops', [[a, 0]]);
      L.add('mod0', 'rateBend', 'Screech wobble tightens', [[a, 0.5], [a + s.bars * 0.25, 0.5], [a + s.bars * 0.5, 1], [a + s.bars * 0.75, 2], [e - 0.05, 4]]); L.add('screech', 'level', 'Screech louder as it tightens', [[a, 0.3], [e - 0.05, 0.9]]); }
    else if (how === 'chop') { L.add('mod0', 'depth', 'Screech wobble (tightening)', [[a, 0]]); L.add('mod1', 'depth', 'Screech chops', [[a, 0.8]]); L.add('screech', 'cutoff', 'Screech filter', [[a, 1400]]); L.add('screech', 'level', 'Screech', [[a, 0.9]]); }
    else if (how === 'call') { L.add('mod0', 'depth', 'Screech wobble (tightening)', [[a, 0.3]]); L.add('mod1', 'depth', 'Screech chops', [[a, 0]]); L.add('mod0', 'rateBend', 'Screech wobble slow', [[a, 0.5]]); L.add('screech', 'cutoff', 'Screech filter', [[a, 2400]]); L.add('screech', 'level', 'Screech', [[a, 0.65]]); }
    else { L.add('mod0', 'depth', 'Screech wobble (tightening)', [[a, 0]]); L.add('mod1', 'depth', 'Screech chops', [[a, 0]]); } }
  // the pulse and its copy: hits on a bar's pattern, the octave on the last, each hit's clash its own (per-note Collide from)
  function pulseBar(N, at, deg, steps, o) { o = o || {}; const r = at(deg, 1);
    steps.forEach(([s, oc, v], i) => N(s, o.len || 1.4, r + 12 * (oc || 0), v || (s % 8 ? 0.8 : 1), Object.assign({ p: { collideFrom: o.clash ? o.clash[i % o.clash.length] : 25 } }, o.x || {}))); }
  // the growl: long notes, the FM amount opening inside each one (the breakdown's "automated FM amount")
  function growlBar(N, at, deg, shape) { const r = at(deg, 2);
    shape.forEach(([s, l, oc, to]) => N(s, l, r + 12 * (oc || 0), 0.95, { c: { modAmt: [[0, 0.3], [1, to || 2.5]] } })); }
  // a hat fade-in over an intro: the drums' volume rising (the breakdown's percussion "fade-in technique")
  const fadeIn = (L, s, to) => L.add('drums', 'volume', 'Hats fade in', [[s.bar, to * 0.35], [s.bar + s.bars - 0.05, to]]);   // from a third: heard from the first bar

  // ===================================================================================================== 1. Collide In — 140, the whole breakdown in order
  add({ id: 'layerstep-collide', label: 'Layered dubstep (the breakdown in order)', icon: '💥', accent: '#ff2266', family: 'EDM', bpm: [140, 140], roots: [9], scales: ['minor'],
    progs: [[1, 1, 1, 6], [1, 1, 3, 7]], leadRhythm: 'sparse', drums: { main: {} },
    tagline: 'Hats fade in → the pulsing bass that fights itself → the drop: mid-bass, a triangle growl opening in each note, two-step → the screech comes in, rising on its curve and tightening → chopped over a breakbeat',
    form: [S('intro', 'intro', 8, ['drums', 'pulse']), S('pulse', 'build', 8, ['drums', 'pulse']), S('drop', 'drop', 16, ['drums', 'pulse', 'mid', 'growl']), S('break', 'break', 8, ['pulse', 'screech']),
      S('the screech comes in', 'build', 8, ['drums', 'pulse', 'screech']), S('drop 2', 'drop', 16, ['drums', 'pulse', 'mid', 'growl', 'screech']), S('switch-up', 'drop', 8, ['drums', 'pulse', 'mid', 'screech']), S('outro', 'outro', 4, ['drums', 'pulse'])],
    parts: PARTS({ drums: 0.7, pulse: 0.62, mid: 0.4, growl: 0.32, screech: 0.3 }),
    bar(cx) { const { partKey: p, kind, b, deg, sec } = cx, { n, N, at } = pen(cx), last = b === sec.bars - 1, phraseEnd = b % 4 === 3, name = sec.name;
      if (p === 'drums') {
        if (kind === 'intro' || kind === 'outro') { kit(N, { hat: 'x.x.x.x.x.x.x.x.' }, { hum: 4 }); return n; }
        if (kind === 'build') { kit(N, { kick: 'X.........X.....', hat: 'x.x.x.x.x.x.x.x.' }); for (let s = 0; s < 16; s += b < sec.bars / 2 ? 8 : b < sec.bars - 2 ? 4 : 2) N(s, 1, D('snare'), 0.3 + 0.6 * b / sec.bars);
          if (last) N(12, 4, D('snare'), 0.95, { rt: 8, x: { rs: 'accel', rv: 'grow' } }); return n; }
        if (kind === 'break') return n;
        if (name === 'switch-up' || (name === 'drop 2' && b >= 8)) { kit(N, { kick: 'X.....X...X.....', snare: '....X..o....X..o', hat: 'x.x.x.x.x.x.x.x.', perc: phraseEnd ? '............rr..' : '' }, { roll: 4, hum: 4 }); return n; }
        kit(N, { kick: 'X.........X.....', snare: '........X.......', hat: 'x.xox.xox.xox.xo', perc: phraseEnd ? '..............r.' : '' }, { swing: 0.1, hum: 6, roll: 3 }); return n; }
      if (p === 'pulse') { if (kind === 'break' || kind === 'intro') { if (b % 2 === 0) N(0, 30, at(deg, 1), kind === 'intro' ? 0.55 : 0.7, { p: { collideFrom: 40 }, c: { cutoff: [[0, 250], [1, kind === 'intro' ? 500 : 900]] } }); return n; }   // under the hats: a low swell, its voices colliding
        pulseBar(N, at, deg, [[0], [3], [6], [8], [10], [11], [14, 1]], { clash: phraseEnd ? [25, 25, 40, 25, 60, 25, 80] : [25] }); return n; }
      if (p === 'mid') { pulseBar(N, at, deg, [[0], [3], [6], [8], [10], [11], [14, 1]], { len: 1.2 }); return n; }
      if (p === 'growl') { growlBar(N, at, deg, phraseEnd ? [[0, 6, 0, 2], [8, 3, 1, 3.5], [12, 4, 0, 4]] : [[0, 6, 0, 2], [8, 3, 0, 3], [12, 3, 0, 2.5]]); return n; }
      if (p === 'screech') { const h = at(deg + 2, 4);
        if (kind === 'break') { if (b % 4 === 0) N(0, 32, h, 0.7); return n; }                         // a held call (its own wobble, slow)
        if (kind === 'build') { if (b === 0) N(0, sec.bars * 16 - 2, h, 0.85); return n; }              // one note: it rises in on its curve, the wobble tightening
        N(0, 16, h + (phraseEnd ? 3 : 0), 0.9); return n; }                                           // held: the chops cut it
      return null; },
    curves(secs) { const L = lanes();
      secs.forEach((s, i) => { const a = s.bar, e = s.bar + s.bars;
        if (s.kind === 'intro') fadeIn(L, s, 0.7); else L.add('drums', 'volume', 'Drums', [[a, 0.7]]);
        L.add('pulse', 'cutoff', 'Pulse filter', s.kind === 'build' && s.name === 'pulse' ? [[a, 300], [e - 0.05, 900]] : [[a, 700]]);
        L.add('pulse', 'level', 'Pulse', s.kind === 'intro' ? [[a, 0.2]] : s.name === 'pulse' ? [[a, 0.25], [e - 0.05, 0.5]] : s.name === 'the screech comes in' ? [[a, 0.4]] : [[a, 0.62]]);
        L.add('growl', 'cutoff', 'Growl brightness', s.kind === 'drop' ? swells(a, e, 4, 1200, 3200) : [[a, 1800]]);
        screechLanes(L, s, s.name === 'the screech comes in' ? 'in' : s.name === 'drop 2' || s.name === 'switch-up' ? 'chop' : s.kind === 'break' ? 'call' : 'out');
        L.add('fx0', 'chaos', 'Drum stutters', [[a, s.name === 'switch-up' ? 0.3 : 0]]); L.add('fx1', 'room', 'Screech room', [[a, s.kind === 'break' ? 0.7 : 0.4]]); });
      return L.done(); },
    fx: [{ organism: 'eravos.fx-glitch', preset: 'Stutter 1/16', on: 'drums' }, { organism: 'eravos.spatial-organism', preset: 'Deep Space', on: 'screech' }],
    mods: SCREECH_MODS,
    master: { compThresh: -12, compRatio: 3, reverbMix: 0.08 },
  }, { id: 'ls-collide', title: 'Collide In', seed: 3262, listen: 'The breakdown in order: the hats fade in, the pulse fights itself, the drop layers mid-bass and growl, then the screech comes in on its curve and tightens.',
    drop: 'Drop 2 chops the screech into stabs over the same layers; the switch-up turns the drums to a breakbeat with stutters.', voice: 'Your voice goes in the break, under the screech’s call (a Sample Player on your recording).' });

  // ===================================================================================================== 2. Fight Itself — 150, riddim-heavy: the clash is the hook
  add({ id: 'layerstep-fight', label: 'Layered dubstep (the bass that fights itself)', icon: '🥊', accent: '#ff5a3c', family: 'EDM', bpm: [150, 150], roots: [5], scales: ['phrygian'],
    progs: [[1, 1, 2, 1], [1, 1, 1, 7]], leadRhythm: 'sparse', drums: { main: {} },
    tagline: 'The clash is the hook: every pulse hit starts its voices far apart and slides them together, harder at each phrase end; triplet hits against the two-step; the screech only answers in drop 2',
    form: [S('intro', 'intro', 4, ['drums', 'pulse']), S('build', 'build', 8, ['drums', 'pulse']), S('drop', 'drop', 16, ['drums', 'pulse', 'mid']), S('break', 'break', 4, ['growl']),
      S('build 2', 'build', 8, ['drums', 'pulse', 'screech']), S('drop 2', 'drop', 16, ['drums', 'pulse', 'mid', 'growl', 'screech']), S('outro', 'outro', 4, ['drums'])],
    parts: PARTS({ drums: 0.72, pulse: 0.66, mid: 0.42, growl: 0.3, screech: 0.26 }),
    bar(cx) { const { partKey: p, kind, b, deg, sec } = cx, { n, N, at } = pen(cx), last = b === sec.bars - 1, phraseEnd = b % 4 === 3;
      if (p === 'drums') {
        if (kind === 'intro' || kind === 'outro') { kit(N, { kick: 'X...............', hat: '..x...x...x...x.' }); return n; }
        if (kind === 'build') { kit(N, { hat: 'x.x.x.x.x.x.x.x.' }); for (let s = 0; s < 16; s += b < sec.bars - 2 ? 4 : 1) N(s, 1, D('snare'), 0.35 + 0.6 * b / sec.bars); if (last) N(12, 4, D('snare'), 1, { rt: 6, x: { rs: 'accel', rv: 'grow' } }); return n; }
        kit(N, { kick: 'X.......X.......', snare: '........X.......', clap: '........X.......', hat: b % 2 ? 'x.x.x.x.x.xxx.x.' : 'x.x.x.x.x.x.x.x.', perc: phraseEnd ? '..........rr..rr' : '' }, { roll: 3, hum: 4 }); return n; }
      if (p === 'pulse' || p === 'mid') { const tri = b % 2 === 1;   // every other bar the hits fall in threes against the two-step
        const steps = kind === 'intro' ? [[0]] : tri ? [[0], [2.67], [5.33], [8], [10.67], [13.33, 1]] : [[0], [3], [4], [8], [11], [12], [14, 1]];
        pulseBar(N, at, deg, steps, { len: p === 'mid' ? 1 : 1.3, clash: phraseEnd ? [60, 30, 80, 30, 100, 40, 120] : [30, 20, 45] }); return n; }
      if (p === 'growl') { growlBar(N, at, deg, [[0, 8, 0, 3], [8, 8, 1, 4]]); return n; }
      if (p === 'screech') { const h = at(deg + 4, 4);
        if (kind === 'build') { if (b === 0) N(0, sec.bars * 16 - 2, h, 0.85); return n; }
        if (b % 2 === 1) N(8, 8, h, 0.9, { b: { from: 0, to: phraseEnd ? -12 : 0, shape: 'late', at: 0.6 } }); return n; }   // it answers the second half
      return null; },
    curves(secs) { const L = lanes();
      secs.forEach(s => { const a = s.bar, e = s.bar + s.bars;
        L.add('pulse', 'beat', 'Pulse beating', s.kind === 'drop' ? swells(a, e, 4, 6, 11) : [[a, 4]]); L.add('pulse', 'drive', 'Pulse grind', [[a, s.name === 'drop 2' ? 16 : 12]]);
        L.add('pulse', 'level', 'Pulse (thin in the builds, so the drops hit)', s.kind === 'build' ? [[a, 0.25], [e - 0.05, 0.5]] : s.kind === 'intro' || s.kind === 'outro' ? [[a, 0.3]] : [[a, 0.66]]);
        L.add('pulse', 'cutoff', 'Pulse filter', s.kind === 'build' ? [[a, 250], [e - 0.05, 700]] : [[a, 700]]);
        L.add('mid', 'cutoff', 'Mid-bass body', [[a, s.name === 'drop 2' ? 1300 : 900]]); L.add('growl', 'cutoff', 'Growl', [[a, 1600]]);
        screechLanes(L, s, s.name === 'build 2' ? 'in' : s.name === 'drop 2' ? 'chop' : 'out');
        L.add('fx0', 'chaos', 'Drum stutters', [[a, s.name === 'drop 2' ? 0.2 : 0]]); L.add('fx1', 'room', 'Screech room', [[a, 0.35]]); });
      return L.done(); },
    fx: [{ organism: 'eravos.fx-glitch', preset: 'Stutter 1/16', on: 'drums' }, { organism: 'eravos.spatial-organism', preset: 'Narrow Pressure', on: 'screech' }],
    mods: SCREECH_MODS,
    master: { compThresh: -12, compRatio: 3, reverbMix: 0.05 },
  }, { id: 'ls-fight', title: 'Fight Itself', seed: 3263, listen: 'Every pulse hit starts with its voices far apart and slides them together — harder at every phrase end; every other bar the hits fall in threes.',
    drop: 'Drop 2 brings the growl and lets the screech answer each half bar, chopped.', voice: 'A short break for a shout of yours (a Sample Player on your recording).' });

  // ===================================================================================================== 3. Glass Teeth — 140, tearout-ish: the growl leads, glitched
  add({ id: 'layerstep-teeth', label: 'Layered dubstep (growl-led, glitched)', icon: '🦷', accent: '#b066ff', family: 'EDM', bpm: [140, 140], roots: [2], scales: ['minor'],
    progs: [[1, 1, 6, 7], [1, 6, 1, 2]], leadRhythm: 'sparse', drums: { main: {} },
    tagline: 'The growl leads: long triangle-FM notes whose FM opens inside each note, answered by mid-bass stabs; the pulse underneath; drums stuttering at every phrase end; the screech calls once, late',
    form: [S('intro', 'intro', 8, ['drums', 'growl']), S('build', 'build', 8, ['drums', 'pulse', 'growl']), S('drop', 'drop', 16, ['drums', 'pulse', 'mid', 'growl']), S('break', 'break', 8, ['growl', 'screech']),
      S('drop 2', 'drop', 16, ['drums', 'pulse', 'mid', 'growl', 'screech']), S('outro', 'outro', 4, ['drums', 'growl'])],
    parts: PARTS({ drums: 0.7, pulse: 0.55, mid: 0.45, growl: 0.4, screech: 0.24 }),
    bar(cx) { const { partKey: p, kind, b, deg, sec } = cx, { n, N, at } = pen(cx), last = b === sec.bars - 1, phraseEnd = b % 4 === 3;
      if (p === 'drums') {
        if (kind === 'intro' || kind === 'outro') { kit(N, { hat: '..x...x...x...x.', rim: '....x.......x...' }); return n; }
        if (kind === 'build') { kit(N, { kick: 'X.......X.......' }); for (let s = 0; s < 16; s += b < sec.bars / 2 ? 4 : 2) N(s, 1, D('snare'), 0.4 + 0.5 * b / sec.bars); if (last) N(8, 8, D('snare'), 1, { rt: 12, x: { rs: 'accel', rv: 'grow' } }); return n; }
        if (kind === 'break') return n;
        kit(N, { kick: 'X.........X..x..', snare: '........X.......', hat: 'x.xxx.xxx.xxx.x.', perc: phraseEnd ? '........rr..rrrr' : '' }, { roll: 4, hum: 3 }); return n; }
      if (p === 'growl') { if (kind === 'intro' || kind === 'break') { if (b % 2 === 0) growlBar(N, at, deg, [[0, 28, 0, 1.5]]); return n; }
        growlBar(N, at, deg, phraseEnd ? [[0, 4, 0, 3], [4, 4, 1, 4], [8, 8, 0, 4]] : [[0, 6, 0, 2.5], [8, 6, 0, 3]]); return n; }
      if (p === 'mid') { [[6, 1], [7, 1], [14, 1], [15, 2]].forEach(([s, l], i) => N(s, l, at(deg, 2) + (i % 2 ? 12 : 0), 0.85, { p: { collideFrom: 50 } })); return n; }   // stabs answering the growl
      if (p === 'pulse') { pulseBar(N, at, deg, [[0], [8], [10]], { len: 2 }); return n; }
      if (p === 'screech') { const h = at(deg + 2, 4);
        if (kind === 'break') { if (b === 4) N(0, 64, h, 0.8); return n; }                              // one long call, rising in, tightening
        if (b >= 8 && b % 4 === 0) N(0, 16, h, 0.9); return n; }
      return null; },
    curves(secs) { const L = lanes();
      secs.forEach(s => { const a = s.bar, e = s.bar + s.bars;
        if (s.kind === 'intro') fadeIn(L, s, 0.7); else L.add('drums', 'volume', 'Drums', [[a, 0.7]]);
        L.add('growl', 'cutoff', 'Growl brightness', s.kind === 'drop' ? swells(a, e, 2, 1100, 4200) : [[a, 1300], [e - 0.05, s.kind === 'build' ? 3200 : 1300]]);
        L.add('growl', 'modRatio', 'Growl ratio (coarse)', [[a, s.name === 'drop 2' ? 3.5 : 3]]);
        L.add('growl', 'level', 'Growl (low until the drops)', s.kind === 'drop' ? [[a, 0.4]] : s.kind === 'build' ? [[a, 0.15], [e - 0.05, 0.35]] : [[a, 0.16]]);
        L.add('pulse', 'level', 'Pulse', s.kind === 'build' ? [[a, 0.2], [e - 0.05, 0.45]] : [[a, 0.55]]);
        screechLanes(L, s, s.kind === 'break' ? 'in' : s.name === 'drop 2' ? 'chop' : 'out');
        L.add('fx0', 'chaos', 'Drum stutters', [[a, s.kind === 'drop' ? 0.15 : 0]]); L.add('fx1', 'room', 'Screech room', [[a, 0.5]]); });
      return L.done(); },
    fx: [{ organism: 'eravos.fx-glitch', preset: 'Build Roll', on: 'drums' }, { organism: 'eravos.spatial-organism', preset: 'Wide Horizon', on: 'screech' }],
    mods: SCREECH_MODS,
    master: { compThresh: -12, compRatio: 3, reverbMix: 0.08 },
  }, { id: 'ls-teeth', title: 'Glass Teeth', seed: 3264, listen: 'The growl leads: its FM opens inside every note, mid-bass stabs answer it, the drums stutter at each phrase end.',
    drop: 'The break lets the screech rise in alone and tighten; drop 2 chops it over everything.', voice: 'Your voice can sit over the break’s growl (a Sample Player on your recording).' });

  // ===================================================================================================== 4. Last Light — 140, melodic: piano and pad first, then every layer
  add({ id: 'layerstep-light', label: 'Layered dubstep (melodic, then every layer)', icon: '🌅', accent: '#5ac8ff', family: 'EDM', bpm: [140, 140], roots: [7], scales: ['minor'],
    progs: [[1, 6, 3, 7], [6, 4, 1, 5]], leadRhythm: 'sparse', drums: { main: {} },
    tagline: 'A piano and a pad first, the hats fading in; the drop keeps the chords under every layer — pulse, mid-bass, growl — and the screech sings the melody, chopped in drop 2',
    form: [S('intro', 'intro', 8, ['piano', 'drums']), S('verse', 'build', 8, ['piano', 'pad', 'drums', 'pulse']), S('drop', 'drop', 16, ['drums', 'pulse', 'mid', 'growl', 'pad']),
      S('break', 'break', 8, ['piano', 'pad', 'screech']), S('drop 2', 'drop', 16, ['drums', 'pulse', 'mid', 'growl', 'pad', 'screech']), S('outro', 'outro', 8, ['piano'])],
    parts: Object.assign(PARTS({ drums: 0.68, pulse: 0.58, mid: 0.36, growl: 0.28, screech: 0.26 }), {
      piano: { role: 'chords', organism: 'eravos.piano', preset: 'Felt Lullaby', name: 'Piano', configure: { level: 0.5 } },
      pad: { role: 'chords', organism: 'eravos.supersaw', preset: 'EDM Pad · Dark Minor Seventh Pad', name: 'Pad', configure: { level: 0.22 } } }),
    bar(cx) { const { partKey: p, kind, b, deg, sec } = cx, { n, N, at } = pen(cx), last = b === sec.bars - 1, phraseEnd = b % 4 === 3;
      if (p === 'piano') { const c = chord(at, deg, 4, [2, 4, 7]); [[0, 6], [6, 4], [10, 6]].forEach(([s, l], i) => N(s, l, c.root, i ? 0.55 : 0.7, { x: { iv: c.iv, strum: 40 } })); if (kind === 'outro' && last) N(0, 16, c.root, 0.6, { x: { iv: c.iv, strum: 120 } }); return n; }
      if (p === 'pad') { const c = chord(at, deg, 3, [2, 4, 6]); N(0, 16, c.root, kind === 'drop' ? 0.45 : 0.55, { x: { iv: c.iv } }); return n; }
      if (p === 'drums') {
        if (kind === 'intro') { kit(N, { hat: 'x.x.x.x.x.x.x.x.' }); return n; }
        if (kind === 'build') { kit(N, { kick: 'X.......X.......', hat: 'x.x.x.x.x.x.x.x.', rim: '....x.......x...' }); if (last) N(8, 8, D('snare'), 0.9, { rt: 8, x: { rs: 'accel', rv: 'grow' } }); return n; }
        kit(N, { kick: 'X.........X.....', snare: '........X.......', hat: 'x.xox.xox.xox.xo', perc: phraseEnd ? '............r...' : '' }, { swing: 0.1, hum: 5, roll: 3 }); return n; }
      if (p === 'pulse') { if (kind === 'build') { pulseBar(N, at, deg, [[0], [8]], { len: 3 }); return n; } pulseBar(N, at, deg, [[0], [3], [6], [8], [10], [11], [14, 1]], { clash: [20] }); return n; }
      if (p === 'mid') { pulseBar(N, at, deg, [[0], [3], [6], [8], [10], [11], [14, 1]], { len: 1.2 }); return n; }
      if (p === 'growl') { if (b % 2) growlBar(N, at, deg, [[8, 8, 0, 3]]); return n; }
      if (p === 'screech') { // the melody: the chord's tones, rising in on each phrase
        const tones = [at(deg, 4), at(deg + 2, 4), at(deg + 4, 4), at(deg + 2, 4)];
        if (kind === 'break') { N(0, 8, tones[b % 4], 0.75); N(8, 8, tones[(b + 1) % 4], 0.7); return n; }
        N(0, 6, tones[b % 4], 0.9); N(8, 8, tones[(b + 2) % 4] + (phraseEnd ? 2 : 0), 0.9); return n; }
      return null; },
    curves(secs) { const L = lanes();
      secs.forEach(s => { const a = s.bar, e = s.bar + s.bars;
        if (s.kind === 'intro') fadeIn(L, s, 0.68); else L.add('drums', 'volume', 'Drums', [[a, 0.68]]);
        L.add('pad', 'cutoff', 'Pad filter', s.kind === 'build' ? [[a, 600], [e - 0.05, 6000]] : [[a, s.kind === 'drop' ? 2500 : 1600]]);
        L.add('growl', 'cutoff', 'Growl', s.kind === 'drop' ? swells(a, e, 4, 1200, 2800) : [[a, 1500]]);
        screechLanes(L, s, s.kind === 'break' ? 'call' : s.name === 'drop 2' ? 'chop' : 'out');
        L.add('screech', 'diveTime', 'Screech rise', [[a, s.kind === 'break' ? 0.6 : 0.25]]);
        L.add('fx0', 'chaos', 'Drum stutters', [[a, s.name === 'drop 2' ? 0.12 : 0]]); L.add('fx1', 'room', 'Screech room', [[a, s.kind === 'break' ? 0.75 : 0.45]]); });
      return L.done(); },
    fx: [{ organism: 'eravos.fx-glitch', preset: 'Stutter 1/16', on: 'drums' }, { organism: 'eravos.spatial-organism', preset: 'Immersive Field', on: 'screech' }, { organism: 'eravos.sidechain-compressor', preset: 'Kick Breath', on: 'pad' }],
    mods: SCREECH_MODS,
    master: { compThresh: -12, compRatio: 3, reverbMix: 0.12 },
  }, { id: 'ls-light', title: 'Last Light', seed: 3265, listen: 'A piano and a pad first; the drop keeps the chords under every layer, and the screech sings the chord’s tones.',
    drop: 'Drop 2 chops the screech’s melody into stabs.', voice: 'The break is the place for your voice, over the piano (a Sample Player on your recording).' });

  if (window.Songbook && window.Songbook.add) SONGS.forEach(s => window.Songbook.add(Object.assign({ tools: 'the Rumble breakdown’s layers, each its own tool: the pulsing bass (fights itself) · mid-bass · triangle-FM growl · the screech coming in (Wub Rate tightening, then chopping) · drums with Glitch' }, s)));
  window.LayeredSongbook = { genres: GENRES.slice(), songs: SONGS.map(s => s.id) };
})();
