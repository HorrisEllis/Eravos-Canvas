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

  // ===================================================================================================== 5. Glass Teeth · Full Depth — 140, everything ERAVOS has
  // His words (2026-11-29): "love glass teeth. make sure you use the full depth of eravos. extremely layered" · "i like how its like fighting
  // itself. like glitchy almost". Glass Teeth kept as it is; this is its idea with all of it: 13 layers, 10 effects, 8 modulators, and the
  // layers fighting — every pulse hit a clash (its voices far apart, colliding), the growl and the talker over each other instead of taking
  // turns, Collision making the low end step back under each kick band by band, Hits turning every kick into an 808 boom, Follow grinding
  // the growl harder on every hit, the build's tension
  // (Tension Field, listening to the drums) opening the growl and grinding the screech, the drums stuttering, reversing and stopping on the
  // grid (Glitch), triplets and ratchets pushing against the four, notes that play by chance or only on some passes.
  add({ id: 'layerstep-teeth-deep', label: 'Layered dubstep (Glass Teeth, full depth)', icon: '🦷', accent: '#c06bff', family: 'EDM', bpm: [140, 140], roots: [2], scales: ['minor'],
    progs: [[1, 1, 6, 7], [1, 6, 1, 2]], leadRhythm: 'sparse', drums: { main: {} },
    tagline: 'Glass Teeth with all of it: thirteen layers fighting — clashing pulse hits, growl and talker over each other, Collision ducking the low end under every kick, every kick an 808 boom, the build’s tension opening the growl, stutters, reverses and tape stops on the grid',
    form: [S('intro', 'intro', 8, ['piano', 'pad', 'growl', 'perc']), S('build', 'build', 8, ['drums', 'perc', 'pulse', 'growl', 'pad']),
      S('drop', 'drop', 16, ['drums', 'perc', 'sub', 'boom', 'pulse', 'mid', 'growl', 'talk', 'wob']), S('break', 'break', 8, ['piano', 'pad', 'growl', 'screech']),
      S('build 2', 'build', 4, ['drums', 'perc', 'pulse', 'screech']), S('drop 2', 'drop', 16, ['drums', 'perc', 'sub', 'boom', 'pulse', 'mid', 'growl', 'talk', 'wob', 'screech']),
      S('switch-up', 'drop', 8, ['drums', 'perc', 'sub', 'boom', 'wub', 'talk', 'screech']), S('outro', 'outro', 4, ['piano', 'growl'])],
    parts: Object.assign(PARTS({ drums: 0.62, pulse: 0.44, mid: 0.36, growl: 0.38, screech: 0.24 }), {
      perc: { role: 'drums', organism: 'eravos.pads', preset: 'Bass Music · Brostep Metal', name: 'Glitch percussion', configure: { volume: 0.42 } },
      sub: { role: 'bass', organism: 'eravos.sub-engine', preset: 'Dubstep Sub Layer', name: 'Sub (clean, under it all)', configure: { level: 0.36 } },
      boom: { role: 'bass', organism: 'eravos.sub-engine', preset: '808 Boom', name: '808 boom (played by every kick — Hits)', configure: { level: 0.24 } },
      talk: { role: 'bass', organism: 'eravos.bass-forge', preset: 'Yoi Talker', name: 'Talker (over the growl)', configure: { level: 0.3 } },
      wob: { role: 'bass', organism: 'eravos.wobble-bass', preset: 'Brostep Hiccup', name: 'Hiccups (Wobble Bass)', configure: { level: 0.26 } },
      wub: { role: 'bass', organism: 'eravos.wub-osc', preset: 'FM Riddim 2:1', name: 'Wub rig (switch-up)', configure: { level: 0.3 } },
      pad: { role: 'chords', organism: 'eravos.supersaw', preset: 'EDM Pad · Dark Minor Seventh Pad', name: 'Pad (pumped by the kick — Sidechain)', configure: { level: 0.2 } },
      piano: { role: 'chords', organism: 'eravos.piano', preset: 'Felt Lullaby', name: 'Piano', configure: { level: 0.42 } } }),
    bar(cx) { const { partKey: p, kind, b, deg, sec } = cx, { n, N, at } = pen(cx), last = b === sec.bars - 1, phraseEnd = b % 4 === 3, name = sec.name;
      const drop2b = name === 'drop 2' && b >= 8;
      if (p === 'drums') {
        if (kind === 'build') { kit(N, { kick: b < sec.bars - 1 ? 'X.......X.......' : 'X...X...X.X.XXXX' }); for (let s = 0; s < 16; s += b < sec.bars / 2 ? 4 : b < sec.bars - 1 ? 2 : 1) N(s, 1, D('snare'), 0.35 + 0.6 * b / sec.bars);
          if (last) N(8, 8, D('snare'), 1, { rt: 12, x: { rs: 'accel', rv: 'grow' } }); return n; }
        if (kind !== 'drop') return n;
        if (drop2b || name === 'switch-up') { kit(N, { kick: 'X.....X...X..X..', snare: '....X..o....X..o', hat: 'x.x.x.x.x.x.x.x.', perc: phraseEnd ? '........rr..rrrr' : '' }, { roll: 5, hum: 4, ghost: 0.6 }); return n; }
        kit(N, { kick: 'X.........X..x..', snare: '........X.......', hat: 'x.xxx.xxx.xxx.x.', perc: phraseEnd ? '........rr..rrrr' : '' }, { roll: 4, hum: 3 }); return n; }
      if (p === 'perc') {   // the glitch layer: 32nd ratchets that play by chance, rim triplets against the four, a hit only every other pass
        if (kind === 'intro' || kind === 'outro') { for (let s = 2; s < 16; s += 4) N(s, 1, D('hat'), 0.35, { pr: 0.6, mt: 0.05 }); return n; }
        [[3, 'rim', 0.5], [7, 'rim', 0.4], [11, 'rim', 0.5]].forEach(([s, k, v]) => N(s - (b % 2 ? 0.33 : 0), 1, D(k), v, { pr: 0.75 }));
        N(14, 2, D('hat'), 0.6, { rt: 4, x: { rs: 'accel', rv: 'grow' }, pr: phraseEnd ? 1 : 0.4 });
        N(6, 1, D('clap'), 0.55, { x: { cond: { every: 2, at: 1 } } }); return n; }
      if (p === 'sub') { N(0, 7, at(deg, 1), 0.9); N(8, 6, at(deg, 1), 0.8, phraseEnd ? { b: { from: 0, to: -12, shape: 'late', at: 0.5 } } : null); return n; }
      if (p === 'boom') return n;                                                                    // every kick plays it (Hits)
      if (p === 'pulse') { const clash = phraseEnd ? [70, 100, 140] : [40, 60, 30];
        if (kind === 'build') { pulseBar(N, at, deg, [[0], [8]], { len: 3, clash: [40] }); return n; }
        pulseBar(N, at, deg, b % 2 ? [[0], [5.33], [8], [10.67]] : [[0], [8], [10], [13]], { len: 2, clash, x: { p: { beat: b % 2 ? 11 : 7 } } }); return n; }
      if (p === 'mid') { [[6, 1], [7, 1], [14, 1], [15, 2]].forEach(([s, l], i) => N(s, l, at(deg, 2) + (i % 2 ? 12 : 0), 0.85, Object.assign({ p: { collideFrom: 50 + 25 * i } }, phraseEnd && i === 3 ? { rt: 3, x: { rs: 'accel' } } : {}))); return n; }
      if (p === 'growl') { if (kind === 'intro' || kind === 'break' || kind === 'outro') { if (b % 2 === 0) growlBar(N, at, deg, [[0, 28, 0, 1.5]]); return n; }
        if (kind === 'build') { growlBar(N, at, deg, [[0, 16, 0, 1 + 2 * b / sec.bars]]); return n; }
        const r = at(deg, 2);
        N(0, 6, r, 0.95, { c: { modAmt: [[0, 0.3], [1, 2.5]], cutoff: [[0, 1000], [0.6, 3600], [1, 1600]] }, b: { from: 0, to: phraseEnd ? 5 : 0, shape: 'late', at: 0.7, osc: { rate: '1/16', depth: 0.15, shape: 'triangle', fade: 0.5 } } });
        N(8, 6, r + (phraseEnd ? 12 : 0), 0.95, { c: { modAmt: [[0, 0.6], [1, phraseEnd ? 4 : 3]] } }); return n; }
      if (p === 'talk') { const r = at(deg, 2), say = (s, l, m, v, talk, form, x) => N(s, l, m, v, Object.assign({ p: { talk, formant: form }, c: { formant: [[0, form * 0.5], [1, Math.min(1, form + 0.4)]] } }, x || {}));
        // over the growl, not after it: the two mouths fight for the same bar
        if (name === 'switch-up') { say(0, 4, r, 1, 0.9, 0.8, { rt: 2 }); say(8, 8, r + 12, 0.9, 1, 1, { b: { from: 0, to: -24, shape: 'late', at: 0.3 } }); return n; }
        say(4, 4, at(deg + 2, 2), 0.9, 0.7, 0.6, { mt: 0.12 }); say(12, 4, r, 0.85, 0.9, 0.9, { rt: phraseEnd ? 3 : 1, pr: 0.85 }); return n; }   // a third up, in the key (r + 3 semitones left it on some chords — P16)
      if (p === 'wob') { if (phraseEnd) { N(12, 4, at(deg, 2) + 12, 1, { p: { div: '1/32' }, b: { from: 0, to: -12, shape: 'linear' } }); return n; }
        N(2, 2, at(deg, 2), 0.9, { p: { div: '1/16t' }, pr: 0.8 }); N(10, 2, at(deg + 4, 2), 0.85, { p: { div: '1/32' }, x: { cond: { every: 2, at: 2 } } }); return n; }
      if (p === 'wub') { N(0, 8, at(deg, 2), 1); N(8, 8, at(deg, 2) + (phraseEnd ? 12 : 0), 0.95, { b: { from: 0, to: phraseEnd ? -12 : 0, shape: 'late', at: 0.6 } }); return n; }
      if (p === 'screech') { const h = at(deg + 2, 4), o = at(deg + 4, 4);
        // 3.265 his words (2026-11-29): "the squeek coming back. its too long and loose, make it glitchy wobbly." — never a held note now:
        // short stabs with a tight envelope (its own 0.35 s attack made it loose), each wobbling inside itself (a bend whose LFO speeds up,
        // square: it jumps, not glides), ratchets that speed up, notes by chance, and a Glitch on the screech itself (fx10)
        const tight = { aA: 0.004, aR: 0.05, diveTime: 0.06 }, wob = (r0, r1, d) => ({ rate: r0, rateTo: r1, depth: d, shape: 'square' });
        const stab = (s, l, m, v, x) => N(s, l, m, v, Object.assign({ p: tight, b: { from: 0, to: 0, shape: 'linear', osc: wob('1/16', '1/64', 0.4) } }, x || {}));
        if (kind === 'break') { if (b < 4) return n;                                                   // it comes back in the break's second half
          stab(0, 2, h, 0.85); stab(3, 1, h, 0.7, { pr: 0.7 }); stab(4, 2, o, 0.8, { rt: 3, x: { rs: 'accel', rv: 'grow' } }); stab(8, 1, h + 12, 0.75, { pr: 0.6 });
          stab(10, 3, h, 0.9, { b: { from: 0, to: phraseEnd ? -12 : -5, shape: 'late', at: 0.4, osc: wob('1/32', '1/64', 0.5) } }); stab(14, 2, o, 0.7, { rt: 2 }); return n; }
        if (kind === 'build') { const every = b < sec.bars / 2 ? 4 : b < sec.bars - 1 ? 2 : 1;            // stabs doubling, climbing a scale step every two bars (in key: P16)
          for (let s = 0; s < 16; s += every) stab(s, 1, at(deg + 2 + Math.floor(b / 2), 4), 0.6 + 0.35 * s / 16, { pr: 0.85 }); if (last) stab(12, 4, h + 12, 1, { rt: 8, x: { rs: 'accel', rv: 'grow' } }); return n; }
        if (name === 'switch-up') { stab(0, 2, h, 0.9, { rt: 2 }); stab(4, 1, o, 0.8); stab(6, 2, at(deg + 3, 4), 0.85, { pr: 0.8 }); stab(10, 2, h, 0.9, { rt: 3, x: { rs: 'accel' } });
          stab(13, 3, h + 12, 0.85, { b: { from: 0, to: -12, shape: 'late', at: 0.3, osc: wob('1/32', '1/64', 0.5) } }); return n; }
        if (b < 8) return n; stab(0, 2, h, 0.9); stab(3, 1, h, 0.7, { pr: 0.7 }); stab(6, 2, o, 0.85, { rt: 2 });
        if (drop2b) { stab(10, 1, h + 12, 0.8, { pr: 0.75 }); stab(12, 3, at(deg + 5, 4), 0.85, { rt: 3, x: { rs: 'accel', rv: 'grow' } }); } return n; }
      if (p === 'pad') { const c = chord(at, deg, 3, [2, 4, 6]); N(0, 16, c.root, 0.55, { x: { iv: c.iv, strum: kind === 'intro' ? 90 : 0 } }); return n; }
      if (p === 'piano') { const c = chord(at, deg, 4, [2, 4, 7]); [[0, 6, 0.7], [6, 2, 0.45], [10, 6, 0.55]].forEach(([s, l, v]) => N(s, l, c.root, v, { x: { iv: c.iv, strum: 45, ht: 10, hv: 0.08 } }));
        if (kind === 'break' && phraseEnd) N(14, 2, at(deg + 4, 5), 0.5, { rt: 3, x: { rs: 'decel', rv: 'fade' } }); return n; }
      return null; },
    curves(secs) { const L = lanes();
      secs.forEach(s => { const a = s.bar, e = s.bar + s.bars, drop = s.kind === 'drop';
        L.add('boom', 'level', '808 boom: only on the drops (Hits plays it on every kick)', drop ? [[a, 0.24]] : [[a, 0]]);
        L.add('perc', 'volume', 'Glitch percussion', s.kind === 'intro' ? [[a, 0.12], [e - 0.05, 0.42]] : [[a, 0.42]]);
        L.add('growl', 'cutoff', 'Growl brightness', drop ? swells(a, e, 2, 1100, 4200) : [[a, 1300], [e - 0.05, s.kind === 'build' ? 3200 : 1300]]);
        L.add('growl', 'modRatio', 'Growl ratio (coarse)', [[a, s.name === 'drop 2' ? 3.5 : 3]]);
        L.add('growl', 'level', 'Growl (low until the drops)', drop ? [[a, 0.3]] : s.kind === 'build' ? [[a, 0.12], [e - 0.05, 0.26]] : [[a, 0.12]]);
        L.add('pulse', 'level', 'Pulse', s.kind === 'build' ? [[a, 0.2], [e - 0.05, 0.38]] : [[a, 0.44]]);
        L.add('pulse', 'collideTime', 'Pulse clash (how long it fights)', drop ? swells(a, e, 4, 0.08, 0.35) : [[a, 0.15]]);
        L.add('talk', 'fm', 'Talker FM', drop ? swells(a, e, 2, 3, 12) : [[a, 2]]); L.add('wob', 'cutoff', 'Hiccup brightness', [[a, 1500], [e - 0.05, drop ? 6000 : 2000]]);
        L.add('pad', 'cutoff', 'Pad filter', s.kind === 'intro' ? [[a, 500], [e - 0.05, 2500]] : [[a, 1800]]);
        // the quiet parts quiet (measured: the intro's piano and pad sat 3 dB under the drop, 150–500 Hz as full as it)
        L.add('pad', 'level', 'Pad', [[a, s.kind === 'intro' || s.kind === 'break' ? 0.1 : 0.16]]); L.add('piano', 'level', 'Piano', [[a, s.kind === 'intro' ? 0.22 : 0.3]]);
        screechLanes(L, s, s.name === 'build 2' ? 'in' : s.kind === 'break' || s.name === 'drop 2' || s.name === 'switch-up' ? 'chop' : 'out');
        L.add('fx10', 'chaos', 'Screech stutters', [[a, s.kind === 'break' ? 0.3 : s.name === 'build 2' ? 0.4 : s.name === 'switch-up' ? 0.35 : s.name === 'drop 2' ? 0.25 : 0]]);
        L.add('fx0', 'chaos', 'Drum stutters, reverses, stops', [[a, drop ? (s.name === 'switch-up' ? 0.35 : 0.18) : 0]]); L.add('fx1', 'room', 'Screech room', [[a, s.kind === 'break' ? 0.7 : 0.45]]);
        L.add('fx3', 'amount', 'Growl OTT', [[a, drop ? 0.4 : 0.12]]);   // OTT lifted the growl ~10 dB at 0.75 (measured): gentler L.add('fx6', 'wear', 'Pad tape wear', [[a, s.kind === 'break' ? 0.6 : 0.25]]);
        L.add('fx7', 'mix', 'Screech echo throws', [[a, s.kind === 'break' ? 0.45 : 0.15]]); L.add('fx8', 'chaos', 'Hiccup stutters', [[a, drop ? 0.25 : 0]]);
        L.add('mod7', 'posX', 'XY · X (growl FM)', drop ? swells(a, e, 4, 0.1, 0.9) : [[a, 0.2]]); L.add('mod7', 'posY', 'XY · Y (hiccup vowel)', drop ? swells(a, e, 2, 0.2, 0.8) : [[a, 0.3]]); });
      return L.done(); },
    fx: [{ organism: 'eravos.fx-glitch', preset: 'Chaos 50', on: 'drums', configure: { chaos: 0 } },
      { organism: 'eravos.spatial-organism', preset: 'Wide Horizon', on: 'screech' },
      { organism: 'eravos.band-collision', preset: 'Kick Takes the Floor', on: 'pulse', wires: [[['drums', 'pads.hook.audio_out'], 'col.hook.key_in']] },
      { organism: 'eravos.fx-squash', preset: 'OTT Growl', on: 'growl' },
      { organism: 'eravos.fx-destroyer', preset: 'Fold Growl', on: 'wob' },
      { organism: 'eravos.wub-filter', preset: 'Riddim Notch', on: 'wub' },
      { organism: 'eravos.tape-memory', preset: 'Third Generation Dub', on: 'pad' },
      { organism: 'eravos.fx-echo', preset: 'Dub Throw', on: 'fx1' },
      { organism: 'eravos.fx-glitch', preset: 'Pitched Stutter Up', on: 'fx4', configure: { chaos: 0 } },
      { organism: 'eravos.sidechain-compressor', preset: 'Kick Breath', on: 'fx6' },
      { organism: 'eravos.fx-glitch', preset: 'Stutter 1/16', on: 'fx7', configure: { chaos: 0 } }],   // fx10: the screech's own stutters (after its room and echo)
    mods: SCREECH_MODS.concat([
      { organism: 'eravos.wub-rate', preset: 'Riddim Stabs', to: 'fx5', key: 'wub' },
      { organism: 'eravos.tension-field', preset: 'Pre-Drop', wireFrom: ['drums', 'pads.hook.audio_out'], wireTo: 'tf.hook.audio_in' },
      { organism: 'eravos.hits', preset: 'Kick Plays Bass', configure: { note: 26, length: 0.35 }, wireFrom: ['drums', 'pads.hook.audio_out'], wireTo: 'hit.hook.audio_in', out: 'hit.hook.note_out', into: ['boom', 'sub.hook.note_in'] },
      { organism: 'eravos.level-follow', preset: 'Every Hit', wireFrom: ['drums', 'pads.hook.audio_out'], wireTo: 'fol.hook.audio_in' },   // rests at 0 ("Kick Ducks" rests at full, and raised the pad wherever no kick played — measured)
      { organism: 'eravos.lfo', configure: { shape: 'sh', sync: true, div: '1/16', depth: 0.35 }, to: 'wob', key: 'cutoff' },
      { organism: 'eravos.xy-pad', configure: { maxX: 0.6, maxY: 0.5 } }]),
    routes: [{ from: 'mod3', out: 'tension', to: 'growl', key: 'cutoff' }, { from: 'mod3', out: 'tension', to: 'screech', key: 'drive' },
      { from: 'mod5', out: 'level', to: 'growl', key: 'drive' }, { from: 'fx2', out: 'duck', to: 'talk', key: 'level' },
      { from: 'mod7', out: 'x', to: 'growl', key: 'knob.modAmt' }, { from: 'mod7', out: 'y', to: 'wob', key: 'knob.formantShift' }],
    master: { compThresh: -12, compRatio: 3.5, reverbMix: 0.08 },
  }, { id: 'ls-teeth-deep', title: 'Glass Teeth · Full Depth', seed: 3266, mood: ['edm', 'heavy', 'party'],
    listen: 'Glass Teeth with all of it: every pulse hit a clash, the growl and the talker over each other, the low end stepping back under each kick, every kick an 808 boom.',
    drop: 'Drop 2 brings the screech in chopped and turns the second half to a breakbeat; the switch-up is the wub rig, the talker and the screech fighting.', voice: 'The break is yours: over the piano and the tape-worn pad (a Sample Player on your recording).' });

  // ===================================================================================================== 6. Pressure Drop — 140, the curves build it, the drop hits
  // His words (2026-11-29): "can you utilize the curves? and create a deep bass drop? like build tension, the hit it hard". The build is
  // curves: sixteen bars where everything tightens on its own lane, each a curve (slow, then steep) — the pad's filter opening, the pulse's
  // ripple speeding up from a slow swell into a growl (Beat 0.5 → 12 Hz) and its clash widening, the riser climbing two octaves with its
  // vibrato tightening inside the note (a bend whose LFO speeds up), the screech's wobble tightening, the snares doubling, the room around the
  // screech opening, the drums stuttering at the end. Then ONE BAR of nothing but a sub diving deep (an Earthquake Drop, falling), and the drop
  // hits everything at once: the kick, an 808 boom on every kick, a crash, the sub, the pulse fighting itself, the growl opening in each note,
  // the screech's room snapped dry. Curves inside the notes too: the growl's FM and filter per note, the screech bending and wobbling.
  const ramp = (a, e, v0, v1, pow, n) => { const p = [], N = n || 8; for (let k = 0; k <= N; k++) { const x = k / N; p.push([a + (e - a - 0.05) * x, v0 + (v1 - v0) * Math.pow(x, pow || 2)]); } return p; };
  add({ id: 'layerstep-pressure', label: 'Layered dubstep (curves build it, the drop hits)', icon: '🕳', accent: '#ff3355', family: 'EDM', bpm: [140, 140], roots: [4], scales: ['minor'],
    progs: [[1, 1, 6, 7], [1, 1, 1, 6]], leadRhythm: 'sparse', drums: { main: {} },
    tagline: 'Sixteen bars of curves tightening everything — filters opening, the ripple speeding into a growl, a riser climbing with its vibrato tightening, snares doubling — one bar of a sub diving deep, and the drop hits it all at once',
    form: [S('intro', 'intro', 8, ['pad', 'piano', 'perc', 'pulse']), S('build', 'build', 16, ['drums', 'perc', 'pulse', 'pad', 'riser', 'screech', 'growl']), S('the floor falls', 'break', 1, ['dive']),
      S('drop', 'drop', 16, ['drums', 'perc', 'sub', 'boom', 'pulse', 'mid', 'growl', 'talk', 'wob']), S('break', 'break', 8, ['pad', 'piano', 'growl', 'screech']),
      S('build 2', 'build', 8, ['drums', 'perc', 'pulse', 'riser', 'screech']), S('the floor falls again', 'break', 1, ['dive']),
      S('drop 2', 'drop', 16, ['drums', 'perc', 'sub', 'boom', 'pulse', 'mid', 'growl', 'talk', 'wob', 'screech']), S('outro', 'outro', 4, ['pad', 'piano'])],
    parts: Object.assign(PARTS({ drums: 0.62, pulse: 0.44, mid: 0.36, growl: 0.32, screech: 0.24 }), {
      perc: { role: 'drums', organism: 'eravos.pads', preset: 'Bass Music · Brostep Metal', name: 'Glitch percussion', configure: { volume: 0.38 } },
      sub: { role: 'bass', organism: 'eravos.sub-engine', preset: 'Dubstep Sub Layer', name: 'Sub', configure: { level: 0.36 } },
      boom: { role: 'bass', organism: 'eravos.sub-engine', preset: '808 Boom', name: '808 boom (every kick — Hits)', configure: { level: 0.26 } },
      dive: { role: 'bass', organism: 'eravos.sub-engine', preset: 'Earthquake Drop', name: 'The floor falls (a sub diving deep)', configure: { level: 0.16 } },   // measured: at 0.55 this one bar was louder than the drop (−7.6 against −9.8 dB)
      riser: { role: 'lead', organism: 'eravos.wub-osc', preset: 'Dive Bomb', name: 'Riser (climbing, its vibrato tightening)', configure: { level: 0.2 } },
      talk: { role: 'bass', organism: 'eravos.bass-forge', preset: 'Yoi Talker', name: 'Talker', configure: { level: 0.28 } },
      wob: { role: 'bass', organism: 'eravos.wobble-bass', preset: 'Brostep Hiccup', name: 'Hiccups', configure: { level: 0.24 } },
      pad: { role: 'chords', organism: 'eravos.supersaw', preset: 'EDM Pad · Dark Minor Seventh Pad', name: 'Pad', configure: { level: 0.16 } },
      piano: { role: 'chords', organism: 'eravos.piano', preset: 'Felt Lullaby', name: 'Piano', configure: { level: 0.3 } } }),
    bar(cx) { const { partKey: p, kind, b, deg, sec } = cx, { n, N, at } = pen(cx), last = b === sec.bars - 1, phraseEnd = b % 4 === 3, name = sec.name, frac = b / Math.max(1, sec.bars - 1);
      if (p === 'drums') {
        if (kind === 'build') {   // the snares double as the build goes: every bar, then half bar, beat, half beat, sixteenth — the last bar a ratchet that speeds up
          const every = frac < 0.25 ? 16 : frac < 0.5 ? 8 : frac < 0.7 ? 4 : frac < 0.9 ? 2 : 1; kit(N, { kick: frac < 0.9 ? 'X.......X.......' : '' });
          for (let s = 0; s < 16; s += every) N(s, 1, D('snare'), 0.3 + 0.65 * frac); if (last) N(8, 8, D('snare'), 1, { rt: 16, x: { rs: 'accel', rv: 'grow' } }); return n; }
        if (kind !== 'drop') return n;
        if (b === 0) N(0, 4, D('crash'), 1);   // the hit
        if (name === 'drop 2' && b >= 8) { kit(N, { kick: 'X.....X...X..X..', snare: '....X..o....X..o', hat: 'x.x.x.x.x.x.x.x.', perc: phraseEnd ? '........rr..rrrr' : '' }, { roll: 5, hum: 4 }); return n; }
        kit(N, { kick: 'X.........X..x..', snare: '........X.......', hat: 'x.xxx.xxx.xxx.x.', perc: phraseEnd ? '........rr..rrrr' : '' }, { roll: 4, hum: 3 }); return n; }
      if (p === 'perc') { if (kind === 'intro') { for (let s = 2; s < 16; s += 4) N(s, 1, D('hat'), 0.35, { pr: 0.7 }); return n; }
        if (kind === 'build') { for (let s = 0; s < 16; s += frac < 0.5 ? 4 : 2) N(s + 2, 1, D('hat'), 0.3 + 0.5 * frac, { pr: 0.6 + 0.4 * frac }); return n; }
        [[3, 'rim', 0.5], [7, 'rim', 0.4], [11, 'rim', 0.5]].forEach(([s, k, v]) => N(s - (b % 2 ? 0.33 : 0), 1, D(k), v, { pr: 0.75 }));
        N(14, 2, D('hat'), 0.6, { rt: 4, x: { rs: 'accel', rv: 'grow' }, pr: phraseEnd ? 1 : 0.4 }); return n; }
      if (p === 'pulse') {
        if (kind === 'intro') { if (b % 2 === 0) N(0, 30, at(deg, 1), 0.5, { p: { collideFrom: 30 } }); return n; }
        if (kind === 'build') { N(0, 16, at(deg, 1), 0.85, { p: { collideFrom: 20 + 100 * frac }, c: { cutoff: [[0, 200 + 600 * frac], [1, 300 + 900 * frac]] } }); return n; }   // one held note a bar, its clash widening
        pulseBar(N, at, deg, b % 2 ? [[0], [5.33], [8], [10.67]] : [[0], [8], [10], [13]], { len: 2, clash: phraseEnd ? [70, 100, 140] : [40, 60, 30] }); return n; }
      if (p === 'mid') { [[6, 1], [7, 1], [14, 1], [15, 2]].forEach(([s, l], i) => N(s, l, at(deg, 2) + (i % 2 ? 12 : 0), 0.85, { p: { collideFrom: 50 + 25 * i } })); return n; }
      if (p === 'riser') { if (b === 0) N(0, sec.bars * 16, at(deg, 3), 0.9, { b: { from: 0, to: 24, shape: 'late', at: 0, osc: { rate: '1/4', rateTo: '1/32', depth: 0.6, shape: 'triangle' } } }); return n; }   // climbs two octaves; its vibrato tightens inside the one note
      if (p === 'dive') { if (b === 0) N(0, 16, at(deg, 3), 1, { b: { from: 0, to: -24, shape: 'early' } }); return n; }   // the floor falls: a bar, falling two octaves
      if (p === 'sub') { N(0, 7, at(deg, 1), 0.95); N(8, 6, at(deg, 1), 0.85, phraseEnd ? { b: { from: 0, to: -12, shape: 'late', at: 0.5 } } : null); return n; }
      if (p === 'boom') return n;
      if (p === 'growl') { if (kind === 'break') { if (b % 2 === 0) growlBar(N, at, deg, [[0, 28, 0, 1.5]]); return n; }
        if (kind === 'build') { if (b % 4 === 0) growlBar(N, at, deg, [[0, 62, 0, 1 + 3 * frac]]); return n; }
        const r = at(deg, 2);
        N(0, 6, r, 0.95, { c: { modAmt: [[0, 0.3], [1, 2.5]], cutoff: [[0, 900], [0.6, 3800], [1, 1500]] }, b: { from: 0, to: phraseEnd ? 5 : 0, shape: 'late', at: 0.7, osc: { rate: '1/16', depth: 0.15, shape: 'triangle', fade: 0.5 } } });
        N(8, 6, r + (phraseEnd ? 12 : 0), 0.95, { c: { modAmt: [[0, 0.6], [1, phraseEnd ? 4 : 3]] } }); return n; }
      if (p === 'talk') { const r = at(deg, 2), say = (s, l, m, v, talk, form, x) => N(s, l, m, v, Object.assign({ p: { talk, formant: form }, c: { formant: [[0, form * 0.5], [1, Math.min(1, form + 0.4)]] } }, x || {}));
        say(4, 4, at(deg + 2, 2), 0.9, 0.7, 0.6, { mt: 0.12 }); say(12, 4, r, 0.85, 0.9, 0.9, { rt: phraseEnd ? 3 : 1, pr: 0.85 }); return n; }   // a third up, in the key (r + 3 semitones left it on some chords — P16)
      if (p === 'wob') { if (phraseEnd) { N(12, 4, at(deg, 2) + 12, 1, { p: { div: '1/32' }, b: { from: 0, to: -12, shape: 'linear' } }); return n; }
        N(2, 2, at(deg, 2), 0.9, { p: { div: '1/16t' }, pr: 0.8 }); N(10, 2, at(deg + 4, 2), 0.85, { p: { div: '1/32' }, x: { cond: { every: 2, at: 2 } } }); return n; }
      if (p === 'screech') { const h = at(deg + 2, 4);
        if (kind === 'build') { if (b === Math.floor(sec.bars / 2)) N(0, (sec.bars - b) * 16 - 2, h, 0.85, { b: { from: -12, to: 0, shape: 'early', osc: { rate: '1/8', rateTo: '1/32', depth: 0.35, shape: 'triangle' } } }); return n; }   // in at the half: rising, its wobble tightening
        if (kind === 'break') { if (b === 4) N(0, 64, h, 0.8); return n; }
        if (b >= 8 && b % 4 === 0) N(0, 16, h, 0.9); if (b >= 8 && b % 4 === 2) N(8, 8, at(deg + 3, 4), 0.85); return n; }   // a fourth in the key (h + 5 semitones could leave it)
      if (p === 'pad') { const c = chord(at, deg, 3, [2, 4, 6]); N(0, 16, c.root, 0.55, { x: { iv: c.iv, strum: kind === 'intro' ? 90 : 0 } }); return n; }
      if (p === 'piano') { const c = chord(at, deg, 4, [2, 4, 7]); [[0, 6, 0.7], [6, 2, 0.45], [10, 6, 0.55]].forEach(([s, l, v]) => N(s, l, c.root, v, { x: { iv: c.iv, strum: 45, ht: 10, hv: 0.08 } })); return n; }
      return null; },
    curves(secs) { const L = lanes();
      secs.forEach(s => { const a = s.bar, e = s.bar + s.bars, drop = s.kind === 'drop', build = s.kind === 'build', gap = s.bars === 1;
        // ---- the build, as curves: slow, then steep
        L.add('pad', 'cutoff', 'Pad filter opens', build ? ramp(a, e, 300, 9000, 2.2) : s.kind === 'intro' ? ramp(a, e, 250, 900, 1) : [[a, 1500]]);
        L.add('pad', 'level', 'Pad', build ? ramp(a, e, 0.1, 0.22, 1.5) : [[a, s.kind === 'intro' || s.kind === 'outro' ? 0.12 : 0.1]]);
        L.add('pulse', 'beat', 'Pulse ripple: a slow swell speeding into a growl', build ? ramp(a, e, 0.5, 12, 2.5) : drop ? swells(a, e, 4, 6, 11) : [[a, 1]]);
        L.add('pulse', 'cutoff', 'Pulse filter', build ? ramp(a, e, 180, 1100, 2) : [[a, drop ? 700 : 300]]);
        L.add('pulse', 'drive', 'Pulse grind', build ? ramp(a, e, 6, 18, 1.5) : [[a, drop ? 12 : 6]]);
        L.add('pulse', 'level', 'Pulse', build ? ramp(a, e, 0.15, 0.42, 1.8) : s.kind === 'intro' ? [[a, 0.18]] : [[a, 0.44]]);
        L.add('pulse', 'collideTime', 'Pulse clash (how long it fights)', drop ? swells(a, e, 4, 0.08, 0.35) : [[a, 0.6]]);
        // the low end taken away for the build and the fall, given back on the hit (measured: with the pulse's own sub in the build, the drop had
        // no more under 60 Hz than the build: −19 dB both)
        L.add('pulse', 'sub', 'Pulse sub: none in the builds, all of it on the hit', build ? [[a, 0]] : drop ? [[a, 0.9]] : [[a, 0.3]]);
        // the 808 boom: Hits plays it on every kick, in every section — so its level is what keeps it out of the builds (measured: it was the
        // build's whole sub)
        L.add('boom', 'level', '808 boom: only on the drops', drop ? [[a, 0.26]] : [[a, 0]]);
        L.add('riser', 'index', 'Riser brightens (its FM)', build ? ramp(a, e, 0.5, 8, 2.5) : [[a, 0.5]]);   // Wub Osc has no filter: it brightens by its FM index L.add('riser', 'level', 'Riser', build ? ramp(a, e, 0.05, 0.3, 2) : [[a, 0.2]]);
        L.add('growl', 'cutoff', 'Growl brightness', drop ? swells(a, e, 2, 1100, 4200) : build ? ramp(a, e, 600, 2600, 2) : [[a, 1300]]);
        L.add('growl', 'level', 'Growl', drop ? [[a, 0.32]] : build ? ramp(a, e, 0.06, 0.24, 2) : [[a, 0.12]]);
        L.add('drums', 'volume', 'Drums', build ? ramp(a, e, 0.4, 0.62, 1.5) : [[a, 0.62]]); L.add('perc', 'volume', 'Glitch percussion', build ? ramp(a, e, 0.15, 0.4, 1.5) : [[a, 0.38]]);
        L.add('fx1', 'room', 'Screech room: opens through the build, dry on the hit', build ? ramp(a, e, 0.3, 0.95, 1.5) : [[a, drop ? 0.25 : 0.65]]);
        L.add('fx0', 'chaos', 'Drum stutters (the build’s last bars, the drops)', build ? [[a, 0], [e - 2, 0], [e - 1.05, 0.25], [e - 0.05, 0.5]] : [[a, drop ? 0.16 : 0]]);
        L.add('mod6', 'posX', 'XY · X (growl FM)', build ? ramp(a, e, 0, 1, 2) : drop ? swells(a, e, 4, 0.1, 0.9) : [[a, 0.2]]); L.add('mod6', 'posY', 'XY · Y (hiccup vowel)', drop ? swells(a, e, 2, 0.2, 0.8) : [[a, 0.3]]);
        L.add('talk', 'fm', 'Talker FM', drop ? swells(a, e, 2, 3, 12) : [[a, 2]]); L.add('wob', 'cutoff', 'Hiccup brightness', [[a, 1500], [e - 0.05, drop ? 6000 : 2000]]);
        L.add('fx3', 'amount', 'Growl OTT', [[a, drop ? 0.4 : 0.12]]); L.add('fx6', 'wear', 'Pad tape wear', [[a, s.kind === 'break' && !gap ? 0.6 : 0.2]]);
        if (build) screechLanes(L, { bar: a + s.bars / 2, bars: s.bars / 2 }, 'in'); else screechLanes(L, s, s.name === 'drop 2' ? 'chop' : s.kind === 'break' && !gap ? 'call' : 'out');
        if (build) L.add('mod0', 'depth', 'Screech wobble (tightening)', [[a, 0]]); });
      return L.done(); },
    fx: [{ organism: 'eravos.fx-glitch', preset: 'Chaos 50', on: 'drums', configure: { chaos: 0 } },
      { organism: 'eravos.spatial-organism', preset: 'Deep Space', on: 'screech' },
      { organism: 'eravos.band-collision', preset: 'Kick Takes the Floor', on: 'pulse', wires: [[['drums', 'pads.hook.audio_out'], 'col.hook.key_in']] },
      { organism: 'eravos.fx-squash', preset: 'OTT Growl', on: 'growl' },
      { organism: 'eravos.fx-destroyer', preset: 'Fold Growl', on: 'wob' },
      { organism: 'eravos.fx-echo', preset: 'Cathedral Throw', on: 'riser' },
      { organism: 'eravos.tape-memory', preset: 'Third Generation Dub', on: 'pad' },
      { organism: 'eravos.sidechain-compressor', preset: 'Kick Breath', on: 'fx6' }],
    mods: SCREECH_MODS.concat([
      { organism: 'eravos.tension-field', preset: 'Pre-Drop', wireFrom: ['drums', 'pads.hook.audio_out'], wireTo: 'tf.hook.audio_in' },
      { organism: 'eravos.hits', preset: 'Kick Plays Bass', configure: { note: 28, length: 0.35 }, wireFrom: ['drums', 'pads.hook.audio_out'], wireTo: 'hit.hook.audio_in', out: 'hit.hook.note_out', into: ['boom', 'sub.hook.note_in'] },
      { organism: 'eravos.level-follow', preset: 'Every Hit', wireFrom: ['drums', 'pads.hook.audio_out'], wireTo: 'fol.hook.audio_in' },
      { organism: 'eravos.lfo', configure: { shape: 'sh', sync: true, div: '1/16', depth: 0.35 }, to: 'wob', key: 'cutoff' },
      { organism: 'eravos.xy-pad', configure: { maxX: 0.6, maxY: 0.5 } }]),
    routes: [{ from: 'mod2', out: 'tension', to: 'growl', key: 'cutoff' }, { from: 'mod2', out: 'tension', to: 'screech', key: 'drive' }, { from: 'mod4', out: 'level', to: 'growl', key: 'drive' },
      { from: 'fx2', out: 'duck', to: 'talk', key: 'level' }, { from: 'mod6', out: 'x', to: 'growl', key: 'knob.modAmt' }, { from: 'mod6', out: 'y', to: 'wob', key: 'knob.formantShift' }],
    master: { compThresh: -12, compRatio: 3.5, reverbMix: 0.08 },
  }, { id: 'ls-pressure', title: 'Pressure Drop', seed: 3267, mood: ['edm', 'heavy', 'party'],
    listen: 'The build is curves: sixteen bars where every layer tightens on its own lane, the ripple speeding from a swell into a growl, the riser climbing with its vibrato tightening.',
    drop: 'One bar of nothing but a sub diving two octaves — then everything at once: the crash, the kick, an 808 boom on every kick, the pulse fighting itself, the screech snapped dry.', voice: 'Your voice can go in the break, before build 2 (a Sample Player on your recording).' });

  // ===================================================================================================== 7. Chewed Glass — 140, Glass Teeth's growl lane, chopped and wavering
  // 3.269 his words (2026-11-29), of the growl lane he kept from Glass Teeth: "i love this … more like this. seriously, this is like ding ding
  // ding. more glitchy weirdness." · "I love the sound from the ripple tool sound from the file I'm saying. More of that." — the same growl
  // (triangle FM, its FM opening inside each note, its brightness swelling), with Ripple 1.4's Chop and Waver: a second growl an octave up
  // chopped on 1/16 (Glitch rising through each drop), a Glitch on it too, and the screech as measured in Rumble (1/16 chop, ±80 cents).
  // One style, three songs (each its own seed and key).
  const CHEW = { id: 'layerstep-chew', label: 'Layered dubstep (the growl, chopped and wavering)', icon: '🫦', accent: '#c45aff', family: 'EDM', bpm: [140, 140], roots: [2, 4, 9], scales: ['minor'],
    progs: [[1, 1, 6, 7], [1, 6, 1, 2], [1, 7, 6, 7]], leadRhythm: 'sparse', drums: { main: {} },
    tagline: 'Glass Teeth’s growl leads, its FM opening inside each note; an octave above it the same growl chopped on 1/16, stuttering and dropping out more through each drop, its pitch wavering; the screech comes in chopped and wavering as in Rumble',
    form: [S('intro', 'intro', 8, ['drums', 'growl']), S('build', 'build', 8, ['drums', 'pulse', 'growl', 'chew']), S('drop', 'drop', 16, ['drums', 'pulse', 'mid', 'growl', 'chew']),
      S('break', 'break', 8, ['growl', 'screech']), S('drop 2', 'drop', 16, ['drums', 'pulse', 'mid', 'growl', 'chew', 'screech']), S('outro', 'outro', 4, ['drums', 'growl'])],
    parts: (() => { const P = PARTS({ drums: 0.7, pulse: 0.5, mid: 0.4, growl: 0.4, screech: 0.26 });
      Object.assign(P.growl.configure, { waver: 18, waverRate: 2.5 });
      P.chew = { role: 'bass', organism: 'eravos.ripple', preset: 'Low Growl', name: '3b · Growl chopped (an octave up)', configure: Object.assign({}, P.growl.configure, { midOct: '+2', drive: 16, cutoff: 2600,
        chop: '1/16', chopLen: 0.45, chopGlitch: 0.3, waver: 45, waverRate: 6, aA: 0.003, level: 0.3 }) };
      Object.assign(P.screech.configure, { aA: 0.004, chop: '1/16', chopLen: 0.35, chopGlitch: 0.6, waver: 80, waverRate: 5 });   // Rumble, measured (ripple.spec ADDENDUM 2026-11-29)
      return P; })(),
    bar(cx) { const { partKey: p, kind, b, deg, sec } = cx, { n, N, at } = pen(cx), last = b === sec.bars - 1, phraseEnd = b % 4 === 3, odd = b % 2 === 1;
      if (p === 'drums') {
        if (kind === 'intro' || kind === 'outro') { kit(N, { hat: '..x...x...x...x.', rim: '....x.......x...' }); return n; }
        if (kind === 'build') { kit(N, { kick: 'X.......X.......' }); for (let s = 0; s < 16; s += b < sec.bars / 2 ? 4 : 2) N(s, 1, D('snare'), 0.4 + 0.5 * b / sec.bars); if (last) N(8, 8, D('snare'), 1, { rt: 12, x: { rs: 'accel', rv: 'grow' } }); return n; }
        if (kind === 'break') return n;
        kit(N, { kick: odd ? 'X......X..X.....' : 'X.........X..x..', snare: '........X.......', hat: 'x.xxx.xxx.xxx.x.', perc: phraseEnd ? '....rr..rr..rrrr' : '' }, { roll: 4, hum: 3 }); return n; }
      if (p === 'growl') { if (kind === 'intro' || kind === 'break') { if (b % 2 === 0) growlBar(N, at, deg, [[0, 28, 0, 1.5]]); return n; }
        growlBar(N, at, deg, phraseEnd ? [[0, 3, 0, 3], [3, 3, 1, 4], [6, 2, 0, 4], [8, 8, 0, 4]] : odd ? [[0, 6, 0, 3], [8, 4, 0, 2.5], [12, 4, 1, 3.5]] : [[0, 6, 0, 2.5], [8, 6, 0, 3]]); return n; }
      if (p === 'chew') { growlBar(N, at, deg, kind === 'build' ? [[0, 16, 0, 1 + 2 * b / sec.bars]] : phraseEnd ? [[0, 8, 0, 4], [8, 8, 1, 4]] : [[0, 16, 0, odd ? 3.5 : 2.5]]); return n; }   // held: its own chop makes the rhythm
      if (p === 'mid') { [[6, 1], [7, 1], [14, 1], [15, 2]].forEach(([s, l], i) => N(s, l, at(deg, 2) + (i % 2 ? 12 : 0), 0.85, { p: { collideFrom: 50 } })); return n; }
      if (p === 'pulse') { pulseBar(N, at, deg, odd ? [[0], [6], [10]] : [[0], [8], [10]], { len: 2 }); return n; }
      if (p === 'screech') { const h = at(deg + 2, 4);
        if (kind === 'break') { if (b === 4) N(0, 64, h, 0.8); return n; }
        if (b >= 4 && b % 2 === 0) N(0, 16, h + (b % 4 ? 0 : 12 * (b % 8 === 0)), 0.9); return n; }
      return null; },
    curves(secs) { const L = lanes();
      secs.forEach(s => { const a = s.bar, e = s.bar + s.bars;
        if (s.kind === 'intro') fadeIn(L, s, 0.7); else L.add('drums', 'volume', 'Drums', [[a, 0.7]]);
        L.add('growl', 'cutoff', 'Growl brightness', s.kind === 'drop' ? swells(a, e, 2, 1100, 4200) : [[a, 1300], [e - 0.05, s.kind === 'build' ? 3200 : 1300]]);
        L.add('growl', 'modRatio', 'Growl ratio (coarse)', [[a, s.name === 'drop 2' ? 3.5 : 3]]);
        L.add('growl', 'level', 'Growl (low until the drops)', s.kind === 'drop' ? [[a, 0.4]] : s.kind === 'build' ? [[a, 0.15], [e - 0.05, 0.35]] : [[a, 0.16]]);
        L.add('growl', 'waver', 'Growl wavers more in drop 2', [[a, s.name === 'drop 2' ? 35 : 18]]);
        L.add('chew', 'chopGlitch', 'Chopped growl: more stutters and drop-outs through each drop', s.kind === 'drop' ? [[a, 0.15], [e - 0.05, 0.85]] : [[a, 0.2], [e - 0.05, 0.5]]);
        L.add('chew', 'chopLen', 'Chopped growl: tighter as it builds', s.kind === 'build' ? [[a, 0.8], [e - 0.05, 0.3]] : [[a, 0.45]]);
        L.add('chew', 'level', 'Chopped growl', s.kind === 'drop' ? [[a, 0.32]] : s.kind === 'build' ? [[a, 0.08], [e - 0.05, 0.28]] : [[a, 0]]);
        L.add('pulse', 'level', 'Pulse', s.kind === 'build' ? [[a, 0.2], [e - 0.05, 0.45]] : [[a, 0.5]]);
        screechLanes(L, s, s.kind === 'break' ? 'in' : s.name === 'drop 2' ? 'chop' : 'out');
        L.add('fx0', 'chaos', 'Drum stutters', [[a, s.kind === 'drop' ? 0.15 : 0]]); L.add('fx1', 'room', 'Screech room', [[a, 0.5]]);
        L.add('fx2', 'chaos', 'Growl stutters (Glitch)', [[a, s.kind === 'drop' ? 0.25 : s.kind === 'build' ? 0.1 : 0]]); });
      return L.done(); },
    fx: [{ organism: 'eravos.fx-glitch', preset: 'Build Roll', on: 'drums' }, { organism: 'eravos.spatial-organism', preset: 'Wide Horizon', on: 'screech' }, { organism: 'eravos.fx-glitch', preset: 'Build Roll', on: 'chew' }],
    mods: SCREECH_MODS,
    master: { compThresh: -12, compRatio: 3, reverbMix: 0.08 },
  };
  SE.addGenre(CHEW); GENRES.push(CHEW.id);
  // 3.270 his words (2026-11-29): "i love the third one, the other are just the same but a little different." — measured (build/reference-compare.mjs):
  // I, II and III 0.04–0.17 apart. III stays (its id, seed and sound); I and II are replaced by the Rumble Walls below (they stay in git, 3.269).
  [{ id: 'ls-chew-3', title: 'Chewed Glass III', seed: 3271 }].forEach(x => SONGS.push(Object.assign({ genre: CHEW.id, mood: ['edm', 'heavy'],
    listen: 'Glass Teeth’s growl leads; an octave above, the same growl chopped on 1/16 — stuttering, dropping out, its pitch wavering more each drop.',
    drop: 'The break lets the screech rise in alone; drop 2 brings it chopped and wavering over everything, as in Rumble.', voice: 'Your voice can sit over the break’s growl (a Sample Player on your recording).' }, x)));

  // ===================================================================================================== 8–9. Rumble Wall I and II — 140, written toward Rumble as MEASURED
  // 3.270 his words (2026-11-29): "doesn;t sound like rumble at all" · "use the null renderer." — Rumble's drop measured against Chewed Glass
  // III's (build/reference-compare.mjs): most of its energy under 120 Hz (Chewed Glass 4 dB short), 120 Hz–2 kHz 7 dB lower, the top 5 dB
  // lower, a crest of 6.8 dB (squashed into a wall; ours 13.8), and twice the movement frame to frame. So: a sub WALL (Ripple an octave down,
  // its voices beating and colliding, the grind kept low and dark), the growl under it, the hats quiet, the master squashed — and the screech
  // thin on top, chopped and wavering as measured. Two ways: I holds long diving wall notes; II chops the wall itself on 1/16 with Glitch.
  // Rumble's sub, measured (1:56–2:04): around D1 (35–47 Hz), RISING on every beat — 35 → 41 → 47 Hz in ~0.43 s, then again — with short
  // drop-outs at phrase ends. So each beat is a wall note rising in from 5 semitones under (Dive −5, curved slow-then-fast)
  const WALL = { wave: 'saw', voices: 3, beat: 6, width: 0.3, sub: 1, grind: 0.45, midOct: '+1', octave: 0, drive: 18, bias: 0.4, cutoff: 420, res: 2, fEnv: 1.2, fDec: 0.12,
    aA: 0.004, aD: 0.25, aS: 0.9, aR: 0.05, dive: -5, diveTime: 0.36, diveCurve: 0.4, collideFrom: 30, collideTime: 0.35, modAmt: 0.5, modRatio: 1.5, modWave: 'sine',
    // and Rumble's whole drop — the sub too — pulses on 1/16 (every band's loudness strongest at 9.3 Hz, 77–96 % deep): Chop 1/16
    chop: '1/16', chopLen: 0.5, chopGlitch: 0.1 };
  const beatRise = (N, r, last) => { for (let q = 0; q < 16; q += 4) if (!(last && q === 12)) N(q, 4, r, 0.95); };   // a note a beat, each rising in; a gap at the phrase end
  // 3.271 (his: "sounds like a blown speaker") — the progression took the wall to B♭0 (29 Hz), each note rising in from ~22 Hz: under what a
  // speaker plays. Rumble's sub lands near F♯1 (~47 Hz) from D1 (~37 Hz): a wall note landing under F1 goes up an octave
  const lift = (r) => r < 29 ? r + 12 : r;
  // 3.272 Rumble Wall II's states, one per half-beat, never the same twice running: solid and bright · stuttering dark on 1/32 · gone ·
  // an octave up, glitched on 1/16 (each note carries its own settings)
  // 3.273 his words (2026-12-14): "still choppy." — the gap and the 1/32 stutter were the chops: now every state SOUNDS, held through its
  // half-beat (Chop off), and the contrast is colour: bright and driven · dark and wavering · an octave up · a hard FM growl
  const CONTRAST = [{ p: { chop: 'off', cutoff: 1600, drive: 22, modAmt: 0.3 } }, { p: { chop: 'off', cutoff: 260, drive: 10, waver: 90, modAmt: 0.2 } },
    { up: 12, p: { chop: 'off', cutoff: 1100, drive: 16, modAmt: 0.4 } }, { p: { chop: 'off', cutoff: 2400, drive: 20, modAmt: 2.5 } }];
  const contrastStates = (b) => { const out = []; let last = -1; for (let i = 0; i < 8; i++) { let k = ((b * 8 + i) * 2654435761 >>> 0) % 4; if (k === last) k = (k + 1 + (b % 3)) % 4; last = k; out.push(k); } return out; };
  // 3.271 measured (his "a blown speaker"): the fast compressor (1 ms / 50 ms) pumped the whole mix on the sub, ten times Rumble's energy under
  // 20 Hz. Low cut 30 Hz before it (Master 2.2), and a little slower (5 ms / 120 ms)
  const SQUASH = { compThresh: -32, compRatio: 14, compAttack: 0.005, compRelease: 0.12, makeup: 5, ceiling: -1, reverbMix: 0.03, delayMix: 0, lowCut: 30 };
  const wallParts = (o) => { const P = PARTS(Object.assign({ drums: 0.6, pulse: 0.35, mid: 0.18, growl: 0.22, screech: 0.22 }, o.lv || {})), pace = o.pace || '1/16';   // pace: the whole song's pulse
    if (o.subUnder) P.floor = { role: 'bass', organism: 'eravos.ripple', preset: 'Clean Pressure', name: '0b · The floor (sub only, rising each beat under the chops)', configure: Object.assign({}, WALL, { grind: 0, sub: 1, collideFrom: 0, chop: pace, level: o.lv && o.lv.floor || 0.55 }) };
    P.wall = { role: 'bass', organism: 'eravos.ripple', preset: 'Tremor Hit', name: '0 · The wall (sub, fighting)', configure: Object.assign({}, WALL, o.wall || {}, { level: o.lv && o.lv.wall || 0.6 }) };
    Object.assign(P.growl.configure, { cutoff: 900, waver: 18, waverRate: 2.5, chop: pace, chopLen: 0.5 });
    Object.assign(P.screech.configure, { aA: 0.004, cutoff: 3200, chop: o.screechChop || '1/16', chopLen: 0.35, chopGlitch: 0.6, waver: 80, waverRate: 5 });
    return P; };
  function wallGenre(id, label, icon, o) {
    return { id, label, icon, accent: '#ff3d2e', family: 'EDM', bpm: [140, 140], roots: o.roots, scales: ['minor'], progs: o.progs, leadRhythm: 'sparse', drums: { main: {} }, tagline: o.tagline,
      form: (() => { const f = o.subUnder ? ['floor'] : []; return [S('intro', 'intro', 8, ['drums', 'wall']), S('build', 'build', 8, ['drums', 'wall', 'growl'].concat(f)), S('drop', 'drop', 16, ['drums', 'wall', 'pulse', 'mid', 'growl'].concat(f)),
        S('break', 'break', 8, ['wall', 'screech']), S('drop 2', 'drop', 16, ['drums', 'wall', 'pulse', 'mid', 'growl', 'screech'].concat(f)), S('outro', 'outro', 4, ['drums', 'wall'])]; })(),
      parts: wallParts(o),
      bar(cx) { const { partKey: p, kind, b, deg, sec } = cx, { n, N, at } = pen(cx), last = b === sec.bars - 1, phraseEnd = b % 4 === 3, odd = b % 2 === 1;
        if (p === 'drums') {
          if (kind === 'intro' || kind === 'outro') { kit(N, { kick: 'X.......X.......' }); return n; }
          if (kind === 'build') { kit(N, { kick: 'X.......X.......' }); for (let s = 0; s < 16; s += b < sec.bars / 2 ? 4 : 2) N(s, 1, D('snare'), 0.4 + 0.5 * b / sec.bars); if (last) N(8, 8, D('snare'), 1, { rt: 12, x: { rs: 'accel', rv: 'grow' } }); return n; }
          if (kind === 'break') return n;
          kit(N, { kick: o.kick(odd), snare: '........X.......', hat: o.hat || 'x.x.x.x.x.x.x.x.', perc: phraseEnd ? '............rrrr' : '' }, { roll: 4, hum: 3 }); return n; }
        if (p === 'wall') return o.wallBar(N, at, deg, kind, b, sec, phraseEnd, odd) || n;
        if (p === 'floor') { if (o.floorBar) { o.floorBar(N, at, deg, kind, b); return n; } beatRise(N, lift(at(deg, 1)), phraseEnd); return n; }   // under the chopped wall, rising each beat
        if (p === 'growl') { if (kind === 'build') { if (b % 2 === 0) growlBar(N, at, deg, [[0, 28, 0, 1.5]]); return n; }
          growlBar(N, at, deg, phraseEnd ? [[0, 4, 0, 3], [4, 4, 1, 4], [8, 8, 0, 4]] : [[0, 6, 0, 2.5], [8, 6, 0, 3]]); return n; }
        if (p === 'mid') { [[6, 1], [14, 2]].forEach(([s, l]) => N(s, l, at(deg, 2), 0.8, { p: { collideFrom: 50 } })); return n; }
        if (p === 'pulse') { pulseBar(N, at, deg, [[0], [8], [10]], { len: 2 }); return n; }
        if (p === 'screech') { const h = at(deg + 2, 4); if (kind === 'break') { if (b === 4) N(0, 64, h, 0.8); return n; } if (b % 2 === 0) N(0, 16, h, 0.9); return n; }
        return null; },
      curves(secs) { const L = lanes();
        secs.forEach(s => { const a = s.bar, e = s.bar + s.bars;
          L.add('drums', 'volume', 'Drums', [[a, 0.6]]);
          L.add('wall', 'cutoff', 'The wall opens and shuts (it never sits still)', s.kind === 'drop' ? swells(a, e, 4, 180, 900) : s.kind === 'build' ? [[a, 200], [e - 0.05, 1200]] : [[a, 300]]);
          L.add('wall', 'beat', 'The wall fights harder in the drops', [[a, s.kind === 'drop' ? 9 : 4]]);
          if (o.chopWall) L.add('wall', 'chopGlitch', 'The wall stutters more through each drop', s.kind === 'drop' ? [[a, 0.2], [e - 0.05, 0.9]] : [[a, 0.1]]);
          L.add('growl', 'cutoff', 'Growl under the wall', s.kind === 'drop' ? swells(a, e, 2, 500, 1400) : [[a, 700]]);
          L.add('growl', 'level', 'Growl', [[a, s.kind === 'drop' ? (o.lv && o.lv.growl || 0.22) : 0.12]]);
          L.add('pulse', 'level', 'Pulse', [[a, o.lv && o.lv.pulse || 0.35]]);
          screechLanes(L, s, s.kind === 'break' ? 'in' : s.name === 'drop 2' ? 'chop' : 'out');
          L.add('fx0', 'chaos', 'Drum stutters', [[a, s.kind === 'drop' ? 0.12 : 0]]); L.add('fx1', 'room', 'Screech room', [[a, 0.3]]);
          L.add('fx2', 'chaos', 'Wall stutters (Glitch)', [[a, s.kind === 'drop' ? (o.chopWall ? 0.35 : 0.2) : 0]]); });
        return L.done(); },
      fx: [{ organism: 'eravos.fx-glitch', preset: 'Build Roll', on: 'drums' }, { organism: 'eravos.spatial-organism', preset: 'Wide Horizon', on: 'screech' }, { organism: 'eravos.fx-glitch', preset: 'Build Roll', on: 'wall' }],
      // the movement Rumble measures (its spectrum changes twice as much, frame to frame): the wall's cutoff stepping at random on 1/16 (mod2)
      mods: SCREECH_MODS.concat([{ organism: 'eravos.lfo', configure: { shape: 'sh', sync: true, div: o.lfoDiv || '1/16', depth: o.lfoDepth || 0.6 }, to: 'wall', key: 'cutoff' }]), master: Object.assign({}, SQUASH, o.master || {}) };
  }
  const WALLS = [
    wallGenre('layerstep-wall', 'Layered dubstep (a sub wall that fights itself)', '🧱', { roots: [2], progs: [[1, 1, 6, 7], [1, 6, 7, 1]],
      tagline: 'A wall of sub: Ripple an octave down, its voices beating and colliding, every note diving in; the growl under it; the screech thin on top, chopped and wavering; the master squashed',
      kick: (odd) => odd ? 'X.....X...X.....' : 'X.........X.....',
      wallBar: (N, at, deg, kind, b, sec, phraseEnd) => { const r = lift(at(deg, 1)); if (kind === 'intro' || kind === 'break') { if (b % 2 === 0) N(0, 30, r, 0.9); return; } beatRise(N, r, phraseEnd); } }),
    wallGenre('layerstep-wall-chop', 'Layered dubstep (the sub wall chopped and glitched)', '🪓', { roots: [4], progs: [[1, 7, 6, 7], [1, 1, 2, 7]], chopWall: false, screechChop: '1/16', pace: 'off', subUnder: true, lfoDiv: '1/8', lfoDepth: 0.4,
      lv: { pulse: 0.12, mid: 0.08, growl: 0.1, screech: 0.34, wall: 0.85, floor: 0.38 }, hat: 'x.x.x.x.x.x.x.x.',
      wall: { chop: 'off', chopLen: 0.6, chopGlitch: 0, waver: 25, waverRate: 7 },
      tagline: 'Rapid contrast without a chop: every half-beat the wall changes colour — bright and driven, dark and wavering, an octave up, a hard FM growl — held over a sub floor that never stops; the screech as in Rumble; the master squashed',
      kick: (odd) => odd ? 'X..X......X..X..' : 'X.........X.....',
      // 3.272 his words (2026-12-14): "still choppy but i almost like the glitchy. maybe more rapid contrast?" · "also it is still choppy in the
      // second one. at its peaks" — measured: from one eighth to the next it changed 4.4 dB (Chewed Glass III, the one he loves, 9.1), and in
      // the drops the wall, its floor and the growl all stuttered on 1/32 together. Now the floor holds and the growl does not chop; the WALL
      // changes state every half-beat (never the same twice running), each note carrying its own settings: solid and bright · stuttering dark
      // on 1/32 · gone · an octave up, glitched on 1/16
      // the floor follows it: when the wall is gone, the whole low end is — for that half-beat only (a gap, not a stutter)
      wallBar: (N, at, deg, kind, b) => { const r = lift(at(deg, 1)); if (kind === 'intro' || kind === 'break') { N(0, 16, r, 0.9); return; }
        contrastStates(b).forEach((k, i) => { const st = CONTRAST[k]; if (st) N(i * 2, 2, r + (st.up || 0), 0.95, { p: st.p }); }); },
      floorBar: (N, at, deg, kind, b) => { beatRise(N, lift(at(deg, 1)), false); } }),   // 3.273: the floor never stops
  ];
  WALLS.forEach(g => { SE.addGenre(g); GENRES.push(g.id); });
  [{ id: 'ls-wall', title: 'Rumble Wall', genre: 'layerstep-wall', seed: 3272 }, { id: 'ls-wall-2', title: 'Rumble Wall II', genre: 'layerstep-wall-chop', seed: 3273 }].forEach(x => SONGS.push(Object.assign({ mood: ['edm', 'heavy'],
    listen: 'Written toward Rumble as measured: a wall of sub that fights itself, the mids and top held down, the master squashed, the screech thin on top.',
    drop: 'Drop 2 brings the screech in chopped and wavering over the wall.', voice: 'Your voice can sit over the break (a Sample Player on your recording).' }, x)));

  if (window.Songbook && window.Songbook.add) SONGS.forEach(s => window.Songbook.add(Object.assign({ tools: 'the Rumble breakdown’s layers, each its own tool: the pulsing bass (fights itself) · mid-bass · triangle-FM growl · the screech coming in (Wub Rate tightening, then chopping) · drums with Glitch' }, s)));
  window.LayeredSongbook = { genres: GENRES.slice(), songs: SONGS.map(s => s.id) };
})();
