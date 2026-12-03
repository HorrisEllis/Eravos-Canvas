/* eravos.wobble-bass 3.1.0 — Wobble Bass (P2) · resolves F-11(wobble) · Wub Lab stage 1 (P38)
 * Dubstep wobble/talking bass: tempo-division LFO that retriggers per note (phase reset),
 * 24 dB lowpass OR formant (vowel) filter bank, monophonic legato with glide.
 * Sub sine is summed after the filter (low-end safety — surfaced decision, see CHANGELOG).
 * 2.1 (3.26): free-rate LFO, retrigger on/off, LFO start phase, pitch dive, vibrato, formant shift, unison spread +
 * stereo width, noise, sub octave, LFO→volume (tremolo wub), output level.
 * 3.0 (Wub Lab stage 1): DRAW — your own wobble shape (points + a bend per segment, ≤ 32 points) · WUB SEQ — a rate roll:
 * every step of 1–16 steps picks its own rate (1/1 … 1/32), shape, HOLD (keep going) or STOP (freeze shut); while it is on
 * the sequence owns the wobble's phase on the bar grid and notes only play pitch · 4 more vowels (UH, AE, IH, ER).
 * 3.1: the sub plays at the wub's own pitch by default (Sub oct 0; it sat an octave under it, 27.5 Hz for an A2) · Grit
 * type (fold = growl, hard, asym, soft) after the filter · Depth to 8 oct so the mouth opens all the way (Cutoff stays 40–8000: saved automation lanes map onto it) ·
 * the Square layer plays at the saw's pitch by default (Square oct 0; it sat an octave under, 27.5 Hz under an A2).
 * 3.4 (toward the Make It Bun Dem growl): what a lowpass/vowel wobble can't do —
 *   FM: a sine modulator (Ratio × the note) bends the saws/square, FM index × the note's frequency so it stays in tune;
 *       FM WUB lets the wobble itself open the FM — the talking growl moves its harmonics, not just a filter over them
 *   SQUASH: 3-band OTT-style squash on the whole output — each band driven into a soft limiter (the growl's mids most):
 *       quiet detail comes up, peaks flatten, the growl comes forward. No look-ahead, so no latency
 *   All default to off: every older preset sounds exactly as before.
 * 3.5 (more power, control, fluidity): RATE BEND (×¼…×4, smooth, between the grid rates) and RATE GLIDE (rate changes swoop;
 *   wub-seq steps glide on instead of restarting) · PITCH WUB to 2400 c (an octave-scream screech; was 100 c) · Octave +2 ·
 *   three new inputs — rate, FM, pitch — so an Envelope / LFO / Wub Rate can move the speed, the growl and the pitch.
 * 3.6: a GROWL mod slot (the wub layer only — the sub stays clean, delayed to stay in time with the mods) and a SUITE
 *   (the tool page loads it all at once or one by one: canvas/runtime/tool-page.js).
 * 4.0 FULL DEPTH (specs/eravos.tool-depth.spec D1 — "tools should have more power, like wobble bass, full range of depth in all
 *   aspects"): filter types HP · BP · notch, slope 12/24/36 dB, key tracking, a filter envelope, velocity → cutoff · full ADSR (decay,
 *   sustain) · FM ratios 0.25…8 + fine, ring mod · sub wave · unison 2/4/6/8 voices · a SECOND LFO (pitch, cutoff, FM or volume) ·
 *   dotted rates and 1/64 · bitcrush grit · an output clipper with a ceiling. Every new control starts where today's sound is: each
 *   factory preset renders identically (the null test in wobble-bass.test.js).
 * 4.1 FULL DEPTH step 2: a WAVETABLE layer (5 tables × 8 frames, Position crossfades the two nearest frames) · COMB filters
 *   (+ and −, two taps, the wobble sweeps them) · MONO BELOW (the bass mono under a frequency; the stereo above stays). */
(function () {
  'use strict';
  const S = OrganismSDK.STD;
  const DIVS = ['1/1', '1/2', '1/4.', '1/4', '1/8.', '1/4t', '1/8', '1/16.', '1/8t', '1/16', '1/16t', '1/32', '1/64'];   // 4.0: dotted + 1/64, slow → fast
  const FTYPE = { lowpass: 'lowpass', highpass: 'highpass', bandpass: 'bandpass', notch: 'notch' };
  // 4.1 wavetables: 8 frames each, a frame = 32 harmonic amplitudes (sine series), so every table stays in tune at any pitch
  const WT_FRAMES = 8, WT_H = 32;
  const WT = {
    growl:   (k, n) => (1 / n) * (1 + 3 * Math.exp(-Math.pow(n - (2 + k * 3), 2) / 4)),                       // a formant peak climbing the harmonics
    vowel:   (k, n) => { const F = [[300, 870], [450, 800], [730, 1090], [640, 1190], [530, 1840], [390, 1990], [270, 2290], [490, 1350]][k], f = n * 110;
               return (1 / n) * (0.15 + Math.exp(-Math.pow((f - F[0]) / 120, 2)) + 0.7 * Math.exp(-Math.pow((f - F[1]) / 200, 2))); },   // OO → OH → AH → UH → EH → IH → EE → ER at 110 Hz
    metal:   (k, n) => (n % 2 ? 1 : k / 7) / Math.pow(n, 1 - k * 0.09),                                          // hollow square → bright, buzzing
    digital: (k, n) => Math.abs(Math.sin(Math.PI * n * (0.5 - k * 0.06))) / n,                                    // pulse width 50 % → 8 %
    organ:   (k, n) => ({ 1: 1, 2: 0.4 + k * 0.08, 3: 0.6 - k * 0.05, 4: k * 0.1, 6: k * 0.07, 8: k * 0.06 })[n] || 0,   // drawbars pulled out one by one
  };
  function wtFrame(ac, table, k) {
    const re = new Float32Array(WT_H + 1), im = new Float32Array(WT_H + 1), fn = WT[table] || WT.growl;
    for (let n = 1; n <= WT_H; n++) im[n] = fn(k, n);
    return ac.createPeriodicWave(re, im);
  }
  const SUBK = { '0': 1, '-1': 0.5, '-2': 0.25 };   // 3.1: sub against the wub's pitch (0 = same; was −1 by default → 27.5 Hz under A2)
  // the mouth's vowels (F1/F2/F3 Hz + band gains dB): the one table, components/filter-formant (P0.5) — every tool speaks every vowel
  const VOWELS = MusicParts.vowels();
  const SHAPES = ['sine', 'sawdown', 'square', 'yoy', 'draw'];
  const STEPS = { '1/16': 1, '1/8': 2, '1/4': 4, '1/2': 8, '1/1': 16 };   // wub-seq step length in 16ths
  const MAXPTS = 32;
  // a drawn shape: [[x, y, bend], …] — x 0..1 rising, first x = 0; y −1..1; bend −1..1 curves the segment to the NEXT point
  // (the last segment wraps to the first point at x = 1). Pure: same points → same curve.
  function cleanPts(pts) {
    if (!Array.isArray(pts)) return null;
    const out = pts.filter(q => Array.isArray(q) && q.length >= 2 && isFinite(q[0]) && isFinite(q[1])).slice(0, MAXPTS)
      .map(q => [Math.max(0, Math.min(1, +q[0])), Math.max(-1, Math.min(1, +q[1])), Math.max(-1, Math.min(1, +q[2] || 0))]);
    out.sort((a, b) => a[0] - b[0]); if (out.length < 2) return null; out[0][0] = 0;
    return out.map(q => q.map(v => Math.round(v * 1000) / 1000));
  }
  function drawFn(pts) {
    return (x) => {
      let i = pts.length - 1; while (i > 0 && pts[i][0] > x) i--;
      const a = pts[i], b = i + 1 < pts.length ? pts[i + 1] : [1, pts[0][1]], w = Math.max(1e-6, b[0] - a[0]);
      let u = Math.max(0, Math.min(1, (x - a[0]) / w)); const k = a[2] || 0, e = 1 + 4 * Math.abs(k);
      if (k > 0) u = Math.pow(u, e); else if (k < 0) u = 1 - Math.pow(1 - u, e);
      return a[1] + (b[1] - a[1]) * u;
    };
  }
  // drawn shape → PeriodicWave: 64 harmonics with Lanczos σ (sharp corners without ringing past the drawn line)
  function drawWave(ac, pts, phase) {
    const f = drawFn(pts), M = 1024, N = 64, y = new Float32Array(M), re = new Float32Array(N), im = new Float32Array(N);
    for (let i = 0; i < M; i++) y[i] = f(((i / M) + (phase || 0)) % 1);
    for (let n = 1; n < N; n++) { let a = 0, b = 0; for (let i = 0; i < M; i++) { const w = 2 * Math.PI * n * i / M; a += y[i] * Math.cos(w); b += y[i] * Math.sin(w); }
      const sg = Math.sin(Math.PI * n / N) / (Math.PI * n / N); re[n] = 2 * a / M * sg; im[n] = 2 * b / M * sg; }
    let dc = 0; for (let i = 0; i < M; i++) dc += y[i];
    return { wave: ac.createPeriodicWave(re, im, { disableNormalization: true }), dc: dc / M };
  }
  // a wub-seq cell: '1/8' · '1/8:yoy' (rate + its own shape) · 'x' (stop: wobble frozen shut) · '' (hold: keep going)
  function parseCell(c) { c = String(c || ''); if (c === 'x') return { stop: true }; const [d, sh] = c.split(':'); return DIVS.includes(d) ? { div: d, shape: SHAPES.includes(sh) ? sh : null } : null; }

  function lfoWave(ac, shape, phase) {
    // all shapes built so that value at phase 0 is the shape's start point (closed filter for sine/yoy)
    const N = 33, re = new Float32Array(N), im = new Float32Array(N);
    if (shape === 'sine') { re[1] = -1; }                                                 // −cos: starts at −1
    else if (shape === 'sawdown') { for (let n = 1; n < N; n++) im[n] = 2 / (Math.PI * n); } // falls from +1 → −1
    else if (shape === 'square') { for (let n = 1; n < N; n += 2) im[n] = 4 / (Math.PI * n); }
    else { // 'yoy': fast rise to open (25 %), talking dip, slower close — DFT of the drawn shape
      const M = 512, y = new Float32Array(M);
      for (let i = 0; i < M; i++) {
        const t = i / M;
        let v;
        if (t < 0.22) v = -1 + 2 * Math.sin((t / 0.22) * Math.PI / 2);
        else if (t < 0.45) v = 1 - 0.9 * Math.sin(((t - 0.22) / 0.23) * Math.PI / 2);
        else if (t < 0.6) v = 0.1 + 0.5 * Math.sin(((t - 0.45) / 0.15) * Math.PI);
        else v = 0.1 - 1.1 * ((t - 0.6) / 0.4);
        y[i] = v;
      }
      for (let n = 1; n < N; n++) { let a = 0, b = 0; for (let i = 0; i < M; i++) { const w = 2 * Math.PI * n * i / M; a += y[i] * Math.cos(w); b += y[i] * Math.sin(w); } re[n] = 2 * a / M; im[n] = 2 * b / M; }
    }
    // start phase φ (0..1): x(t + φT) — rotate every harmonic by 2πnφ
    if (phase) for (let n = 1; n < N; n++) { const th = 2 * Math.PI * n * phase, c = Math.cos(th), sn = Math.sin(th), a = re[n], b = im[n]; re[n] = a * c + b * sn; im[n] = -a * sn + b * c; }
    return ac.createPeriodicWave(re, im, { disableNormalization: true });
  }

  OrganismFactory.define({
    id: 'eravos.wobble-bass', preview: 'bass', domain: 'music', version: '4.2.0', label: 'Wobble Bass', icon: '🔊', accent: '#ff2266', phase: 'P2',
    category: 'Bass', blurb: 'Dubstep wobble / talking "yoi" bass locked to the tempo. The drop.',
    size: { w: 1100, h: 640 }, minSize: { w: 420, h: 380 },   // 3.58 wide: the cards sit side by side; narrower stacks them
    slots: [{ id: 'growl', label: 'the growl (the sub stays clean)', wire_type: 'audio', hint: 'empty — a Destroyer, Phaser or Echo here works on the wub only; the sub underneath stays clean and in time' }],
    // 3.6 its suite (canvas/runtime/tool-page.js): one click loads it all, or ＋ one by one
    suite: { label: 'The drop rig', blurb: 'A grit and a sweep inside the growl (the sub stays clean), an envelope that opens the FM growl on every note, Wub Rate switching the depth, and a slow LFO bending the speed.',
      members: [
        { tool: 'eravos.fx-destroyer', as: 'mod', slot: 'growl', preset: 'Wub Grit · sub stays clean', why: 'grit inside the growl — the sub underneath stays clean' },
        { tool: 'eravos.fx-phaser', as: 'mod', slot: 'growl', preset: 'Dubstep Sweep 1/8', why: 'a sweep after the grit, still only on the wub' },
        { tool: 'eravos.syn-env', as: 'linked', preset: 'Pluck Sweep', wire: { from: ['self', 'env.hook.mod_out'], to: ['host', 'wobble.hook.mod_fm'] }, why: 'every note opens the FM growl, then it settles' },
        { tool: 'eravos.wub-rate', as: 'linked', preset: 'Brostep Switch-up', wire: { from: ['self', 'wubrate.hook.mod_out'], to: ['host', 'wobble.hook.mod_depth'] }, why: 'a rhythm switching how far the mouth opens' },
        { tool: 'eravos.lfo', as: 'linked', preset: 'Slow Filter Sweep 2 bars', wire: { from: ['self', 'lfo.hook.mod_out'], to: ['host', 'wobble.hook.mod_rate'] }, why: 'the wobble speeds up and slows down over two bars' },
      ] },
    permissions: ['audio_out', 'midi_in', 'bus_publish', 'bus_subscribe'],
    provides: ['capability.audio_out', 'capability.note_in', 'capability.lead_voice'],
    hooks: [
      S.audio_out('wobble.hook.audio_out'), S.note_in('wobble.hook.note_in'), S.midi_in('wobble.hook.midi_in'),
      S.theory_in('wobble.hook.theory_in'), S.transport_in('wobble.hook.transport_in'),
      S.mod_in('wobble.hook.mod_cutoff', 'cutoff'), S.mod_in('wobble.hook.mod_depth', 'depth'), S.mod_in('wobble.hook.mod_drive', 'drive'),
      // 3.5: the wobble's speed, the growl's FM and the pitch — any LFO / Envelope / Wub Rate can drive them
      S.mod_in('wobble.hook.mod_rate', 'rate'), S.mod_in('wobble.hook.mod_fm', 'fm'), S.mod_in('wobble.hook.mod_pitch', 'pitch'),
    ],
    config: [
      { key: 'div', type: 'enum', options: DIVS, default: '1/8', label: 'Wobble rate', group: 'WOBBLE' },
      { key: 'lfoShape', type: 'enum', options: SHAPES, default: 'sine', label: 'Shape', group: 'WOBBLE' },
      { key: 'shapePts', type: 'array', default: [[0, -1, 0.5], [0.2, 1, 0], [0.42, 0.15, -0.4], [0.55, 0.55, 0.3], [0.62, 0.1, 0]], label: 'Drawn shape', group: 'WOBBLE', hidden: true },
      { key: 'depth', type: 'number', default: 3, min: 0, max: 8, step: 0.01, unit: 'oct', label: 'Depth', group: 'WOBBLE' },
      { key: 'lfoSync', type: 'boolean', default: true, label: 'Sync', group: 'WOBBLE' },
      { key: 'lfoHz', type: 'number', default: 4, min: 0.02, max: 40, step: 0.01, unit: 'Hz', label: 'Free rate', group: 'WOBBLE' },
      { key: 'retrig', type: 'boolean', default: true, label: 'Retrig', group: 'WOBBLE' },
      { key: 'lfoPhase', type: 'number', default: 0, min: 0, max: 1, step: 0.01, label: 'Phase', group: 'WOBBLE' },
      { key: 'ampMod', type: 'number', default: 0, min: 0, max: 1, step: 0.01, label: 'Vol wub', group: 'WOBBLE' },
      { key: 'vibrato', type: 'number', default: 0, min: 0, max: 2400, step: 1, unit: 'c', label: 'Pitch wub', group: 'WOBBLE', hint: 'the wobble bends the pitch too: up to 100 c a wobble, 1200 c an octave scream (the screech)' },
      { key: 'rateBend', type: 'number', default: 1, min: 0.25, max: 4, step: 0.001, unit: '×', label: 'Rate bend', group: 'WOBBLE', hint: 'speeds the wobble up or slows it down smoothly, between the grid rates (×2 = one rate faster)' },
      { key: 'rateGlide', type: 'number', default: 0, min: 0, max: 2, step: 0.001, unit: 's', label: 'Rate glide', group: 'WOBBLE', hint: 'rate changes swoop instead of jumping — Rate bend, the rate ladder and the wub-seq steps (which then glide on without restarting)' },
      { key: 'wubOn', type: 'boolean', default: false, label: 'Wub seq', group: 'WUB SEQ' },
      { key: 'wubLen', type: 'integer', default: 8, min: 1, max: 16, label: 'Steps', group: 'WUB SEQ' },
      { key: 'wubStep', type: 'enum', options: Object.keys(STEPS), default: '1/4', label: 'Step', group: 'WUB SEQ' },
      { key: 'wubSeq', type: 'array', default: ['1/8', '', '1/16', '', '1/4t', 'x', '1/32', '1/8:yoy', '', '', '', '', '', '', '', ''], label: 'Wub steps', group: 'WUB SEQ', hidden: true },
      { key: 'filterMode', type: 'enum', options: ['lowpass', 'formant', 'highpass', 'bandpass', 'notch', 'comb', 'comb-'], default: 'lowpass', label: 'Filter', group: 'FILTER' },
      { key: 'vowelA', type: 'enum', options: Object.keys(VOWELS), default: 'OO', label: 'Vowel A', group: 'FILTER' },
      { key: 'vowelB', type: 'enum', options: Object.keys(VOWELS), default: 'AH', label: 'Vowel B', group: 'FILTER' },
      { key: 'formantShift', type: 'number', default: 0, min: -24, max: 24, step: 0.1, unit: 'st', label: 'Formant', group: 'FILTER' },
      { key: 'cutoff', type: 'number', default: 300, min: 40, max: 8000, step: 1, unit: 'Hz', label: 'Cutoff', group: 'FILTER' },
      { key: 'res', type: 'number', default: 6, min: 0.5, max: 20, step: 0.1, label: 'Reso', group: 'FILTER' },
      // 4.0 depth: the filter
      { key: 'slope', type: 'enum', options: ['12', '24', '36'], default: '24', label: 'Slope', group: 'FILTER+', unit: 'dB', hint: 'how steep the filter is: 12 soft, 24 the classic, 36 a wall' },
      { key: 'keyTrack', type: 'number', default: 0, min: 0, max: 1, step: 0.01, label: 'Key track', group: 'FILTER+', hint: 'the filter follows the note: 1 = it moves an octave with every octave you play' },
      { key: 'fEnvAmt', type: 'number', default: 0, min: -8, max: 8, step: 0.01, unit: 'oct', label: 'Filter env', group: 'FILTER+', hint: 'each note opens (or closes) the filter by this much, then it falls back' },
      { key: 'fEnvDecay', type: 'number', default: 0.3, min: 0.005, max: 4, step: 0.001, unit: 's', label: 'Env decay', group: 'FILTER+' },
      { key: 'velCutoff', type: 'number', default: 0, min: 0, max: 1, step: 0.01, label: 'Vel → cutoff', group: 'FILTER+', hint: 'softer notes are darker (up to 2 octaves)' },
      { key: 'fmIndex', type: 'number', default: 0, min: 0, max: 12, step: 0.01, label: 'FM', group: 'GROWL', hint: 'a sine bends the saws: 2–5 growls, more screams (0 = off)' },
      { key: 'fmRatio', type: 'enum', options: ['0.25', '0.5', '1', '1.5', '2', '3', '4', '5', '6', '8'], default: '1', label: 'FM ratio', group: 'GROWL', hint: '1 and 2 growl in tune, 0.25 / 0.5 thick sub-growls, 1.5 / 3 / 5 metallic, 4 / 6 / 8 bright and glassy' },
      { key: 'fmFine', type: 'number', default: 0, min: -0.5, max: 0.5, step: 0.001, label: 'FM fine', group: 'GROWL+', hint: 'nudges the FM ratio off the grid: small amounts beat and churn, the growl moves on its own' },
      { key: 'ring', type: 'number', default: 0, min: 0, max: 1, step: 0.01, label: 'Ring mod', group: 'GROWL+', hint: 'multiplies the voice by the FM sine: bell-like, metallic, robotic (follows FM ratio)' },
      { key: 'voices', type: 'enum', options: ['2', '4', '6', '8'], default: '2', label: 'Voices', group: 'GROWL+', hint: 'unison saws, spread by Unison and Width: 2 is the classic, 8 a wall' },
      { key: 'wtMix', type: 'number', default: 0, min: 0, max: 1, step: 0.01, label: 'Wavetable', group: 'WAVETABLE', hint: 'a wavetable voice beside the saws (0 = off): it goes through the same filter, wobble and grit' },
      { key: 'wtTable', type: 'enum', options: Object.keys(WT), default: 'growl', label: 'Table', group: 'WAVETABLE', hint: 'growl: a peak climbing · vowel: OO → EE · metal: hollow → buzzing · digital: pulse width · organ: drawbars' },
      { key: 'wtPos', type: 'number', default: 0, min: 0, max: 1, step: 0.001, label: 'Position', group: 'WAVETABLE', hint: 'where in the table it plays — automate it (or move it live) to sweep the timbre' },
      { key: 'subWave', type: 'enum', options: ['sine', 'triangle', 'square'], default: 'sine', label: 'Sub wave', group: 'GROWL+', hint: 'the clean sub: sine is pure, triangle a little edge, square a hollow growl under it' },
      { key: 'fmWub', type: 'number', default: 0, min: 0, max: 1, step: 0.01, label: 'FM wub', group: 'GROWL', hint: 'how much the wobble opens the FM too — the talking growl' },
      { key: 'squash', type: 'number', default: 0, min: 0, max: 1, step: 0.01, label: 'Squash', group: 'GROWL', hint: '3-band OTT-style squash: fizz up front, everything loud (0 = off)' },
      { key: 'osc2', type: 'number', default: 0.5, min: 0, max: 1, step: 0.01, label: 'Square', group: 'TONE' },
      { key: 'sub', type: 'number', default: 0.6, min: 0, max: 1, step: 0.01, label: 'Sub', group: 'TONE' },
      { key: 'drive', type: 'number', default: 0.4, min: 0, max: 1, step: 0.01, label: 'Drive', group: 'TONE' },
      { key: 'shaper', type: 'number', default: 0.3, min: 0, max: 1, step: 0.01, label: 'Grit', group: 'TONE' },
      { key: 'gritMode', type: 'enum', options: ['auto', 'soft', 'asym', 'fold', 'hard', 'crush'], default: 'auto', label: 'Grit type', group: 'TONE', hint: 'after the filter: fold = growl (harmonics that move with the wobble), hard = clipped and loud, crush = fewer bits (Grit sets how few), auto = soft, asym above 0.6' },
      { key: 'octave', type: 'integer', default: -1, min: -3, max: 3, label: 'Octave', group: 'TONE', hint: '+1 / +2 = the screech register' },
      { key: 'transpose', type: 'number', default: 0, min: -36, max: 24, step: 0.1, unit: 'st', label: 'Pitch', group: 'TONE', hint: 'tune the whole instrument up or down in semitones (−36 … +24, three octaves down) — turn it down when everything sounds too high; decimals detune between notes' },
      { key: 'spread', type: 'number', default: 9, min: 0, max: 50, step: 0.1, unit: 'c', label: 'Unison', group: 'TONE' },
      { key: 'width', type: 'number', default: 0, min: 0, max: 1, step: 0.01, label: 'Width', group: 'TONE' },
      { key: 'noise', type: 'number', default: 0, min: 0, max: 1, step: 0.01, label: 'Noise', group: 'TONE' },
      { key: 'clean', type: 'number', default: 0, min: 0, max: 1, step: 0.01, label: 'Clean', group: 'TONE', hint: 'less electric: the saws and square lose their buzzing top (a filter that follows the note), the drive and grit back off, the fizz rolls down — round like Ripple (0 = as before)' },
      { key: 'sqOct', type: 'enum', options: ['0', '-1'], default: '0', label: 'Square oct', group: 'TONE', hint: 'the Square layer against the saw: 0 = same pitch, −1 = an octave under (thick, but 27.5 Hz under an A2 is rumble you feel more than hear)' },
      { key: 'keepRange', type: 'boolean', default: true, label: 'Keep in range', group: 'TONE', hint: 'the sub never under 30 Hz, the note never under 25 Hz — lifted by octaves, so it is heard (3.77 sound audit)' },
      { key: 'subOct', type: 'enum', options: ['0', '-1', '-2'], default: '0', label: 'Sub oct', group: 'TONE', hint: 'the sub against the wub: 0 = same pitch (the usual), −1 / −2 = deeper (−2 is below most speakers)' },
      { key: 'subAlign', type: 'boolean', default: false, label: 'Sub in phase', group: 'TONE', hint: 'line the clean sub up with the wub layer (it reaches the output 8 ms later through the grit): a more even low end from note to note; off = the original sound' },
      { key: 'level', type: 'number', default: 1, min: 0, max: 1.5, step: 0.01, label: 'Level', group: 'TONE' },
      { key: 'glide', type: 'number', default: 0.06, min: 0, max: 2, step: 0.001, unit: 's', label: 'Glide', group: 'ENV' },
      { key: 'attack', type: 'number', default: 0.005, min: 0.001, max: 4, step: 0.001, unit: 's', label: 'Attack', group: 'ENV' },
      { key: 'release', type: 'number', default: 0.12, min: 0.01, max: 8, step: 0.001, unit: 's', label: 'Release', group: 'ENV' },
      { key: 'pitchDive', type: 'number', default: 0, min: -48, max: 48, step: 0.1, unit: 'st', label: 'Dive', group: 'ENV' },
      { key: 'diveTime', type: 'number', default: 0.08, min: 0.005, max: 1, step: 0.001, unit: 's', label: 'Dive time', group: 'ENV' },
      // 4.0 depth: a full amp envelope (sustain 1 = the old attack/release envelope exactly)
      { key: 'decay', type: 'number', default: 0.3, min: 0.001, max: 4, step: 0.001, unit: 's', label: 'Decay', group: 'ENV+' },
      { key: 'sustain', type: 'number', default: 1, min: 0, max: 1, step: 0.01, label: 'Sustain', group: 'ENV+', hint: 'below 1 each note falls to this level after the attack (Decay sets how fast): plucks and stabs' },
      // 4.0 depth: a second LFO, free of the wobble
      { key: 'lfo2Dest', type: 'enum', options: ['off', 'pitch', 'cutoff', 'fm', 'volume'], default: 'off', label: 'LFO 2 →', group: 'LFO 2', hint: 'a second, separate LFO: drift the pitch, sweep the filter under the wobble, churn the FM, or pulse the volume' },
      { key: 'lfo2Shape', type: 'enum', options: ['sine', 'triangle', 'square', 'sawtooth'], default: 'sine', label: 'LFO 2 shape', group: 'LFO 2' },
      { key: 'lfo2Sync', type: 'boolean', default: true, label: 'LFO 2 sync', group: 'LFO 2' },
      { key: 'lfo2Div', type: 'enum', options: DIVS, default: '1/1', label: 'LFO 2 rate', group: 'LFO 2' },
      { key: 'lfo2Hz', type: 'number', default: 0.5, min: 0.02, max: 20, step: 0.01, unit: 'Hz', label: 'LFO 2 free', group: 'LFO 2' },
      { key: 'lfo2Depth', type: 'number', default: 0.3, min: 0, max: 1, step: 0.01, label: 'LFO 2 depth', group: 'LFO 2', hint: 'pitch ±1 oct · cutoff ±4 oct · FM ±6 · volume ±50 % at full' },
      // 4.2 AMP: the resampled growl chain (Bun Dem's order) — off by default, so every preset sounds as it did
      { key: 'ampOn', type: 'boolean', default: false, label: 'Amp', group: 'AMP', hint: 'the growl through an amp: the sub split off clean and mono, the rest driven, a second wobbling filter, mud cut, presence, then glued' },
      { key: 'character', type: 'number', default: 0.5, min: 0, max: 1, step: 0.01, label: 'Character', group: 'AMP', hint: 'soft (round, warm) → sharp (bite, presence) → gainy (pushed hard, still clear)' },
      { key: 'ampDrive', type: 'number', default: 9, min: 0, max: 30, step: 0.5, unit: 'dB', label: 'Amp drive', group: 'AMP' },
      { key: 'ampSplit', type: 'number', default: 140, min: 60, max: 250, step: 1, unit: 'Hz', label: 'Sub split', group: 'AMP', hint: 'below this the sub stays clean and centered; only above it is driven' },
      { key: 'wow', type: 'number', default: 0, min: 0, max: 1, step: 0.01, label: 'Wow', group: 'AMP', hint: 'a second filter that wobbles with the first, after the drive (the "two auto filters + WOW" of the growl chain)' },
      { key: 'mudCut', type: 'number', default: 4, min: 0, max: 12, step: 0.5, unit: 'dB', label: 'Mud cut', group: 'AMP', hint: 'takes the boxy 250–350 Hz out: what makes a growl sound rough instead of centered' },
      { key: 'presence', type: 'number', default: 3, min: 0, max: 12, step: 0.5, unit: 'dB', label: 'Presence', group: 'AMP' },
      { key: 'glue', type: 'number', default: 0.5, min: 0, max: 1, step: 0.01, label: 'Glue', group: 'AMP', hint: 'a compressor then a limiter: the growl held steady and loud without clipping' },
      // 4.0 depth: the output
      { key: 'monoBelow', type: 'number', default: 0, min: 0, max: 400, step: 1, unit: 'Hz', label: 'Mono below', group: 'OUTPUT', hint: 'the low end in mono under this frequency, the width above it stays (0 = off): a clean, centred bass in any club' },
      { key: 'clipOn', type: 'boolean', default: false, label: 'Clipper', group: 'OUTPUT', hint: 'a hard clipper at the very end: nothing goes over the ceiling (loud, and it never blows up the mix)' },
      { key: 'ceiling', type: 'number', default: -0.3, min: -24, max: 0, step: 0.1, unit: 'dB', label: 'Ceiling', group: 'OUTPUT' },
      // 4.3 PARTS (2026-11-20, his: "i want to be able to mutate, and swap components for the wobble bass"): two sockets where a shared component stands in
      // for Wobble Bass's own part, live. 'own' (the default) builds nothing new — every preset sounds exactly as it did. The wobble, the filter bus
      // (key track, envelope, velocity, LFO 2) and the cutoff input all reach a swapped-in filter through its detune; Cutoff and Reso stay its knobs.
      { key: 'partFilter', type: 'enum', options: ['own', 'filter-svf', 'filter-ladder'], default: 'own', label: 'Filter part', group: 'PARTS', socket: 'filter', near: 'filterMode', hint: 'own = Wobble Bass\'s own filter (lowpass / formant / comb) · filter-svf = the zero-delay state-variable filter (9 modes) · filter-ladder = the 4-pole ladder, drive inside its loop' },
      { key: 'pfSvfMode', type: 'enum', options: ['lowpass', 'highpass', 'bandpass', 'notch', 'peak', 'bell', 'lowshelf', 'highshelf', 'allpass'], default: 'lowpass', label: 'SVF mode', group: 'PARTS', part: 'filter-svf' },
      { key: 'pfStages', type: 'number', default: 2, min: 1, max: 3, step: 1, label: 'SVF poles ×2', group: 'PARTS', part: 'filter-svf', hint: '1 = 12 dB · 2 = 24 dB · 3 = 36 dB per octave' },
      { key: 'pfLadMode', type: 'enum', options: ['lp24', 'lp12', 'bp12', 'hp12', 'hp24'], default: 'lp24', label: 'Ladder tap', group: 'PARTS', part: 'filter-ladder' },
      { key: 'pfLadDrive', type: 'number', default: 6, min: 0, max: 24, step: 0.5, unit: 'dB', label: 'Ladder drive', group: 'PARTS', part: 'filter-ladder' },
      { key: 'pfBass', type: 'number', default: 0.5, min: 0, max: 1, step: 0.01, label: 'Ladder bass', group: 'PARTS', part: 'filter-ladder', hint: 'gives back the low end resonance takes away' },
      { key: 'partDrive', type: 'enum', options: ['own', 'saturator-tube', 'saturator-tape', 'bitcrusher'], default: 'own', label: 'Drive part', group: 'PARTS', socket: 'drive', near: 'drive', hint: 'own = Wobble Bass\'s own pre-drive (Drive, Grit) · saturator-tube = triode-like, asymmetric · saturator-tape = tape, with its head bump · bitcrusher = bits and rate' },
      { key: 'pdDrive', type: 'number', default: 8, min: 0, max: 24, step: 0.5, unit: 'dB', label: 'Part drive', group: 'PARTS', part: ['saturator-tube', 'saturator-tape'] },
      { key: 'pdBias', type: 'number', default: 0.3, min: 0, max: 1, step: 0.01, label: 'Part bias', group: 'PARTS', part: ['saturator-tube', 'saturator-tape'], hint: 'asymmetry: even harmonics' },
      { key: 'pdTone', type: 'number', default: 0, min: -1, max: 1, step: 0.01, label: 'Tube tone', group: 'PARTS', part: 'saturator-tube' },
      { key: 'pdBump', type: 'number', default: 2, min: 0, max: 6, step: 0.1, unit: 'dB', label: 'Tape bump', group: 'PARTS', part: 'saturator-tape' },
      { key: 'pdBits', type: 'number', default: 8, min: 2, max: 24, step: 1, label: 'Bits', group: 'PARTS', part: 'bitcrusher' },
      { key: 'pdRate', type: 'number', default: 12000, min: 600, max: 48000, step: 10, unit: 'Hz', label: 'Crush rate', group: 'PARTS', part: 'bitcrusher' },
      { key: 'pdMix', type: 'number', default: 1, min: 0, max: 1, step: 0.01, label: 'Part mix', group: 'PARTS', part: ['saturator-tube', 'saturator-tape', 'bitcrusher'] },
      { key: 'partNoise', type: 'enum', options: ['own', 'osc-noise'], default: 'own', label: 'Noise part', group: 'PARTS', socket: 'noise', near: 'noise', hint: 'own = its looped white noise · osc-noise = every colour: pink, brown, velvet, crackle, band-limited, tilted (the Noise knob sets how much)' },
      { key: 'pnColour', type: 'enum', options: ['white', 'pink', 'brown', 'velvet', 'crackle', 'band'], default: 'pink', label: 'Noise colour', group: 'PARTS', part: 'osc-noise' },
      { key: 'pnDensity', type: 'number', default: 2000, min: 20, max: 20000, step: 10, unit: '/s', label: 'Noise density', group: 'PARTS', part: 'osc-noise', hint: 'velvet and crackle: impulses a second' },
      { key: 'pnRate', type: 'number', default: 2000, min: 20, max: 20000, step: 10, unit: 'Hz', label: 'Noise band', group: 'PARTS', part: 'osc-noise', hint: 'band-limited: how fast it moves' },
      { key: 'pnTilt', type: 'number', default: 0, min: -1, max: 1, step: 0.01, label: 'Noise tilt', group: 'PARTS', part: 'osc-noise' },
      { key: 'partInsert', type: 'enum', options: ['none', 'delay-line', 'filter-svf', 'saturator-tube', 'saturator-tape', 'bitcrusher', 'ensemble-core'], default: 'none', label: 'Insert part', group: 'PARTS', socket: 'insert', near: 'squash', hint: 'a component after the amp, before the clipper: none = straight through · delay-line = an echo on the beat' },
      { key: 'peMode', type: 'enum', options: ['juno I', 'juno II', 'juno I+II', 'string machine', 'dimension'], default: 'juno I', label: 'Chorus', group: 'PARTS', part: 'ensemble-core', hint: 'the ensemble\'s machines (its own data): Juno I / II / I+II, a string machine, a dimension' },
      { key: 'peMix', type: 'number', default: 0.5, min: 0, max: 1, step: 0.01, label: 'Chorus mix', group: 'PARTS', part: 'ensemble-core' },
      { key: 'piTime', type: 'enum', options: ['1/16', '1/8', '1/8.', '1/4', '1/4.', '1/2'], default: '1/8.', label: 'Echo time', group: 'PARTS', part: 'delay-line' },
      { key: 'piFeedback', type: 'number', default: 0.35, min: 0, max: 0.9, step: 0.01, label: 'Echo feedback', group: 'PARTS', part: 'delay-line' },
      { key: 'piDamp', type: 'number', default: 5000, min: 500, max: 16000, step: 10, unit: 'Hz', label: 'Echo damp', group: 'PARTS', part: 'delay-line' },
      { key: 'piMix', type: 'number', default: 0.3, min: 0, max: 0.8, step: 0.01, label: 'Echo mix', group: 'PARTS', part: 'delay-line' },
      { key: 'piMode', type: 'enum', options: ['tape', 'digital'], default: 'tape', label: 'Echo mode', group: 'PARTS', part: 'delay-line' },
    ],
    ui_hooks: ['shape_pts', 'wub_seq'],
    lib: { drawFn, cleanPts, parseCell, DIVS, SHAPES },   // shared with the window (same folder) so the drawing IS the sound
    defaultPreset: 'Classic Wub 1/8',
    engine(ctx) {
      const ac = ctx.ac, P = ctx.params, dsp = ctx.dsp, MT = window.MusicTheory;
      // --- oscillators (persistent — mono)
      const saw = ac.createOscillator(); saw.type = 'sawtooth';
      const sq = ac.createOscillator(); sq.type = 'square';
      const sub = ac.createOscillator(); sub.type = 'sine';
      const saw2 = ac.createOscillator(); saw2.type = 'sawtooth'; saw2.detune.value = P.get('spread'); // unison partner (2.1: Unison knob)
      const oscSum = ac.createGain(), sqG = ac.createGain(), subG = ac.createGain(), sawG = ac.createGain(), saw2G = ac.createGain();
      sawG.gain.value = 0.5; saw2G.gain.value = 0.3;
      // 2.1 width: the two saws pan apart (stereo through the filters; the sub stays mono)
      const panA = ac.createStereoPanner(), panB = ac.createStereoPanner();
      saw.connect(sawG); saw2.connect(saw2G); sq.connect(sqG); sawG.connect(panA); saw2G.connect(panB); panA.connect(oscSum); panB.connect(oscSum); sqG.connect(oscSum);
      // 2.1 noise layer (pre-filter, so it wobbles too)
      const nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), nr = dsp.mulberry32(911), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = nr() * 2 - 1;
      const noiseSrc = ac.createBufferSource(); noiseSrc.buffer = nb; noiseSrc.loop = true; noiseSrc.start(); ctx.track(noiseSrc);
      const noiseG = ac.createGain(); noiseG.gain.value = 0; const nOwn = ac.createGain(); nOwn.gain.value = 1; noiseSrc.connect(nOwn); nOwn.connect(noiseG); noiseG.connect(oscSum); ctx.track(nOwn);   // 4.3: nOwn = the NOISE socket's own part, at exactly 1
      [panA, panB].forEach(n => ctx.track(n));
      sub.connect(subG); sub.type = P.get('subWave') || 'sine';
      [saw, sq, sub, saw2].forEach(o => { o.frequency.value = 55; o.start(); ctx.track(o); });
      // 4.0 ring mod: oscSum × (1 − ring + ring · the FM sine) — at ring 0 the gain is exactly 1 (bit-identical)
      const ringVca = ac.createGain(); ringVca.gain.value = 1; oscSum.connect(ringVca); ctx.track(ringVca);
      // pre-drive
      const pre = ac.createGain(), preSh = ac.createWaveShaper(); preSh.oversample = '4x';
      // 3.275 CLEAN (his: "cleaner less electric"): ringVca → [straight, its switch at exactly 1 while Clean is 0] or [two lowpasses that follow
      // the note (fHz × harmonics, 40 → 3 as Clean goes 0 → 1) → made up] → pre. At 0 the filtered path is held at exactly 0: as before.
      const tDry = ac.createGain(), tWet = ac.createGain(), tA = ac.createBiquadFilter(), tB = ac.createBiquadFilter(), tK = ac.createGain(); tDry.gain.value = 1; tWet.gain.value = 0;
      [tA, tB].forEach(b => { b.type = 'lowpass'; b.frequency.value = 0; b.Q.value = 0.55; tK.connect(b.frequency); }); tK.gain.value = 40;
      ringVca.connect(tDry); tDry.connect(pre); ringVca.connect(tA); tA.connect(tB); tB.connect(tWet); tWet.connect(pre); pre.connect(preSh); [tDry, tWet, tA, tB, tK].forEach(n => ctx.track(n)); let cleanWas = false;
      // 4.3 the DRIVE socket: preSh → ownD (exactly 1) → drvBus; a swapped-in part: pre → it → cdG → drvBus (made when first chosen)
      const ownD = ac.createGain(), drvBus = ac.createGain(); ownD.gain.value = 1; drvBus.gain.value = 1; preSh.connect(ownD); ownD.connect(drvBus); [ownD, drvBus].forEach(n => ctx.track(n));
      const driveMod = ctx.modBus('drive', { min: 0, max: 1 }); const driveModG = ac.createGain(); driveModG.gain.value = 4; driveMod.connect(driveModG); driveModG.connect(pre.gain);
      // lowpass path
      const lp1 = ac.createBiquadFilter(), lp2 = ac.createBiquadFilter(), lp3 = ac.createBiquadFilter(); lp1.type = lp2.type = lp3.type = 'lowpass';
      drvBus.connect(lp1); lp1.connect(lp2);
      // 4.0 slope: 12 = lp1 alone · 24 = lp1 → lp2 (the original path, its switch at exactly 1) · 36 = → lp3
      const lpOut = ac.createGain(), s12 = ac.createGain(), s24 = ac.createGain(), s36 = ac.createGain(); s12.gain.value = 0; s24.gain.value = 1; s36.gain.value = 0;
      lp1.connect(s12); s12.connect(lpOut); lp2.connect(s24); s24.connect(lpOut); lp2.connect(lp3); lp3.connect(s36); s36.connect(lpOut);
      [lp3, s12, s24, s36].forEach(n => ctx.track(n));
      // 4.0 one bus for everything new that moves the filter (key track, filter envelope, velocity, LFO 2), in cents
      const fDet = ac.createGain(); fDet.gain.value = 1; [lp1, lp2, lp3].forEach(b => fDet.connect(b.detune)); ctx.track(fDet);
      const keyBus = ac.createConstantSource(), envBus = ac.createConstantSource(), velBus = ac.createConstantSource();
      [keyBus, envBus, velBus].forEach(c => { c.offset.value = 0; c.connect(fDet); c.start(); ctx.track(c); });
      // formant path
      const formIn = ac.createGain(), formOut = ac.createGain(); drvBus.connect(formIn);
      const bands = MusicParts.formantBands(ac, formIn, formOut, 3);   // components/filter-formant
      const formMakeup = ac.createGain(); formOut.connect(formMakeup);
      const filtSel = ac.createGain(); lpOut.connect(filtSel); formMakeup.connect(filtSel);
      // 4.1 comb (+ / −): x + g·x[n−D] + g²·x[n−2D], D = 1/cutoff; the wobble shortens D (raises the comb) by up to Depth octaves
      const combIn = ac.createGain(), cd1 = ac.createDelay(0.06), cd2 = ac.createDelay(0.11), cg1 = ac.createGain(), cg2 = ac.createGain(), combOut = ac.createGain();
      combOut.gain.value = 0; drvBus.connect(combIn); combIn.connect(combOut); combIn.connect(cd1); combIn.connect(cd2); cd1.connect(cg1); cd2.connect(cg2); cg1.connect(combOut); cg2.connect(combOut); combOut.connect(filtSel);
      const combMod1 = ac.createGain(), combMod2 = ac.createGain(); combMod1.gain.value = 0; combMod2.gain.value = 0; combMod1.connect(cd1.delayTime); combMod2.connect(cd2.delayTime);
      [combIn, cd1, cd2, cg1, cg2, combOut, combMod1, combMod2].forEach(n => ctx.track(n));
      // 4.1 wavetable: two oscillators on the two nearest frames, crossfaded by Position; made when first turned up
      const wt = { a: null, b: null, ga: null, gb: null, mix: null, frames: {} };
      // 3.4 FM: sine at Ratio × note → depth = note Hz × (index·(1 − wub) + index·wub·wobble) → the saws' and square's frequency
      const fmOsc = ac.createOscillator(); fmOsc.type = 'sine'; fmOsc.frequency.value = 55; fmOsc.start();
      const fHz = ac.createConstantSource(); fHz.offset.value = 55; fHz.start();
      fHz.connect(tK);   // 3.275 Clean's filter follows the note
      const fmVca = ac.createGain(); fmVca.gain.value = 0; fmOsc.connect(fmVca);
      const fmStatic = ac.createGain(); fmStatic.gain.value = 0; fHz.connect(fmStatic); fmStatic.connect(fmVca.gain);
      const fmWubVca = ac.createGain(); fmWubVca.gain.value = 0; fHz.connect(fmWubVca); fmWubVca.connect(fmVca.gain);
      const fmWubDepth = ac.createGain(); fmWubDepth.gain.value = 0; fmWubDepth.connect(fmWubVca.gain);
      [saw, saw2, sq].forEach(o => fmVca.connect(o.frequency));
      const ringDepth = ac.createGain(); ringDepth.gain.value = 0; fmOsc.connect(ringDepth); ringDepth.connect(ringVca.gain); ctx.track(ringDepth);
      // 4.0 unison voices: extra saw pairs made when first asked for (2 = the original two saws, nothing else runs)
      const extra = [];
      const ratioOf = () => (+P.get('fmRatio') || 1) + (+P.get('fmFine') || 0);
      // 3.5 FM input: (index added by what is wired) × note Hz → the FM depth
      const fmMod = ctx.modBus('fm', { min: -6, max: 6 }); const fmModVca = ac.createGain(); fmModVca.gain.value = 0; fHz.connect(fmModVca); fmMod.connect(fmModVca.gain); fmModVca.connect(fmVca.gain); ctx.track(fmModVca);
      // 3.5 pitch input (cents): the wub layer bends (Envelope = dives, LFO = screams); the clean sub stays on the note
      const pitchMod = ctx.modBus('pitch', { min: -2400, max: 2400 }); [saw, saw2, sq].forEach(o => pitchMod.connect(o.detune));
      const pitchBus = ac.createGain(); pitchBus.gain.value = 1; pitchMod.connect(pitchBus); ctx.track(pitchBus);   // the extra voices bend with it
      [fmOsc, fHz, fmVca, fmStatic, fmWubVca, fmWubDepth].forEach(n => ctx.track(n));
      // post shaper → amp
      // P14 fix ("blown speaker"): only the filtered mid layer is distorted. The sub joins AFTER the shaper, clean;
      // the distorted layer is DC-blocked + high-passed so it never fights the sub, and its fizz is rolled off.
      const post = ac.createWaveShaper(); post.oversample = '4x';
      const postIn = ac.createGain(); postIn.connect(post);
      // 4.3 the FILTER socket: filtSel → ownF (exactly 1) → postIn; a swapped-in filter: drvBus → it → cfG → postIn
      const ownF = ac.createGain(); ownF.gain.value = 1; filtSel.connect(ownF); ownF.connect(postIn); ctx.track(ownF);
      const dcBlock = ac.createBiquadFilter(); dcBlock.type = 'highpass'; dcBlock.frequency.value = 85; dcBlock.Q.value = 0.6;
      const fizz = ac.createBiquadFilter(); fizz.type = 'lowpass'; fizz.frequency.value = 9500; fizz.Q.value = 0.5;
      const amp = ac.createGain(); amp.gain.value = 0;
      const trem = ac.createGain(); trem.gain.value = 1;   // 2.1: LFO → volume ("Vol wub")
      const level = ac.createGain(); level.gain.value = 0.3;
      const subLP = ac.createBiquadFilter(); subLP.type = 'lowpass'; subLP.frequency.value = 140; subG.connect(subLP);
      // 3.39 timing (Chromium: a 4x shaper delays 192 samples). The mid layer's oscillators reach amp through BOTH shapers (384
      // samples); the filter / formant wobble through the post shaper only (192). So: mid-layer pitch is scheduled 384 early (no
      // 8 ms of the old note when the gate opens), the LFO restarts 192 early (its volume-wub path delayed 192 to match) so the
      // wobble is heard ON the grid, and the amp gate stays exactly on the note. The clean sub is untouched — its phase against
      // the mid layer (and so every preset's low end) is exactly as before; aligning it is a separate, measured choice
      // (specs: wobble-bass.spec § 3.2 timing). Vibrato (oscillator detune) still lands 192 behind the filter.
      const OS4 = dsp.osLatency(ac, '4x'), OSC_LAT = 2 * OS4, FILT_LAT = OS4;
      // Sub in phase (3.41, off by default): the clean sub waits OSC_LAT and its pitch leaves OSC_LAT early, like the wub layer
      const subAl = ac.createDelay(0.05); subAl.delayTime.value = P.get('subAlign') ? OSC_LAT : 0; ctx.track(subAl);
      P.onChange('subAlign', (v) => subAl.delayTime.setValueAtTime(v ? OSC_LAT : 0, ac.currentTime));
      // 3.6 GROWL slot: mods run on the wub layer only (the sub never goes through them); the sub waits for whatever delay they add
      const subMod = ac.createDelay(0.2); ctx.track(subMod);
      post.connect(dcBlock); dcBlock.connect(fizz);
      ctx.slot('growl', fizz, { label: 'the growl', onLatency: (sec) => subMod.delayTime.setValueAtTime(Math.min(0.2, sec), ac.currentTime) }).connect(amp);
      subLP.connect(subAl); subAl.connect(subMod); subMod.connect(amp); amp.connect(trem);
      // 3.4 SQUASH (OTT-style): trem → [straight] or [3 bands, each driven into a soft limiter and brought back up] → level.
      // Each band is pushed into tanh by its own amount (highs most), so quiet detail comes up and peaks flatten — the dense,
      // loud, fizzy growl — with no look-ahead (zero latency) and no compressor pumping. Switched, never blended.
      const sqDry = ac.createGain(), sqWet = ac.createGain(), sqTop = ac.createBiquadFilter(); sqDry.gain.value = 1; sqWet.gain.value = 0;
      sqTop.type = 'lowpass'; sqTop.frequency.value = 12000; sqTop.Q.value = 0.5;   // anything the limiters fold up high goes
      trem.connect(sqDry); sqDry.connect(level); sqWet.connect(sqTop); sqTop.connect(level);
      const tanh = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 2048) * 2 - 1; tanh[i] = Math.tanh(1.5 * x) / Math.tanh(1.5); } tanh[1024] = 0;
      const bandDefs = [['lowpass', 180, null], ['bandpass', 180, 2400], ['highpass', 2400, null]];
      const sqBands = bandDefs.map(([type, f1, f2]) => {
        const a = ac.createBiquadFilter(); a.type = type === 'bandpass' ? 'highpass' : type; a.frequency.value = f1; a.Q.value = 0.5;
        let tail = a; if (f2) { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f2; b.Q.value = 0.5; a.connect(b); tail = b; ctx.track(b); }
        const drv = ac.createGain(), sh = ac.createWaveShaper(), mk = ac.createGain(); sh.curve = tanh;
        trem.connect(a); tail.connect(drv); drv.connect(sh); sh.connect(mk); mk.connect(sqWet); [a, drv, sh, mk].forEach(n => ctx.track(n)); return { drv, mk };
      });
      [sqDry, sqWet, sqTop].forEach(n => ctx.track(n));
      const postLat = 0;   // (kept for the wobble timing below: squash adds no delay)
      function applySquash() {
        const x = P.get('squash'), on = x > 0.001, t = ac.currentTime;
        sqDry.gain.setTargetAtTime(on ? 0 : 1, t, 0.004); sqWet.gain.setTargetAtTime(on ? 1 : 0, t, 0.004);
        // drive into the limiter: lows gently, the growl's mids most, highs a little, each made up to sit level
        // the lows (the sub) pass clean at unity (driven so low the curve is straight, made back up exactly) — only the growl
        // above 180 Hz is squashed: mids most, highs a little
        sqBands.forEach((b, i) => { if (i === 0) { b.drv.gain.setTargetAtTime(0.25, t, 0.01); b.mk.gain.setTargetAtTime(Math.tanh(1.5) / 1.5 / 0.25, t, 0.01); return; } const d = 1 + x * [0, 5, 3][i]; b.drv.gain.setTargetAtTime(d, t, 0.01); b.mk.gain.setTargetAtTime([0, 0.75, 0.5][i] / (0.6 + 0.4 * Math.sqrt(d)), t, 0.01); });
      }
      [dcBlock, fizz, subLP].forEach(n => ctx.track(n));
      // 4.2 AMP (components/amp-chain, extracted WD1): level → [straight, its switch at exactly 1] or [the amp] → ampOut
      const AMP = MusicParts.ampChain(ac, level, (n) => ctx.track(n)), ampOut = AMP.out, amWowDepth = AMP.mod, { amDry, amWet, amMono, amLo2, amHi2, amLim } = AMP.nodes;
      function applyAmp() {
        AMP.set({ on: P.get('ampOn'), character: P.get('character'), drive: P.get('ampDrive'), split: P.get('ampSplit'), wow: P.get('wow'), mudCut: P.get('mudCut'), presence: P.get('presence'), glue: P.get('glue') }, ac.currentTime);
      }
      // 4.0 output clipper: ampOut → [straight, its switch at exactly 1] or [× 1/ceiling → hard clip → × ceiling] → out
      const outNode = ac.createGain(), clDry = ac.createGain(), clWet = ac.createGain(), clPre = ac.createGain(), clSh = ac.createWaveShaper(), clPost = ac.createGain();
      outNode.gain.value = 1; clDry.gain.value = 1; clWet.gain.value = 0;
      { const n = 2049, c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = Math.max(-1, Math.min(1, ((i / (n - 1)) * 2 - 1) * 4)); clSh.curve = c; }   // ±0.25 in → ±1 out: the knee at 1/4
      const ownI = ac.createGain(), insBus = ac.createGain(); ownI.gain.value = 1; insBus.gain.value = 1; ampOut.connect(ownI); ownI.connect(insBus); ctx.track(ownI); ctx.track(insBus);   // 4.3 the INSERT socket (none = straight, at exactly 1)
      insBus.connect(clDry); clDry.connect(outNode); insBus.connect(clPre); clPre.connect(clSh); clSh.connect(clPost); clPost.connect(clWet); clWet.connect(outNode);
      [outNode, clDry, clWet, clPre, clSh, clPost].forEach(n => ctx.track(n));
      function applyClip() {
        const on = !!P.get('clipOn'), c = Math.pow(10, P.get('ceiling') / 20), t = ac.currentTime;
        clDry.gain.setTargetAtTime(on ? 0 : 1, t, 0.004); clWet.gain.setTargetAtTime(on ? 1 : 0, t, 0.004);
        clPre.gain.setTargetAtTime(0.25 / c, t, 0.002); clPost.gain.setTargetAtTime(c, t, 0.002);
      }
      // 4.1 mono below: outNode → [straight, its switch at exactly 1] or [mid + high-passed side, L/R rebuilt] → finalOut
      const finalOut = ac.createGain(), msDry = ac.createGain(), msWet = ac.createGain(); finalOut.gain.value = 1; msDry.gain.value = 1; msWet.gain.value = 0;
      outNode.connect(msDry); msDry.connect(finalOut);
      const spl = ac.createChannelSplitter(2), mer = ac.createChannelMerger(2), mid = ac.createGain(), side = ac.createGain(), sideHp1 = ac.createBiquadFilter(), sideHp2 = ac.createBiquadFilter(), sideNeg = ac.createGain();
      const lIn = ac.createGain(), rIn = ac.createGain(); lIn.gain.value = 0.5; rIn.gain.value = -0.5;
      outNode.connect(spl); spl.connect(mid, 0); spl.connect(mid, 1); mid.gain.value = 0.5; spl.connect(lIn, 0); spl.connect(rIn, 1); lIn.connect(side); rIn.connect(side);
      sideHp1.type = sideHp2.type = 'highpass'; sideHp1.frequency.value = sideHp2.frequency.value = 120; sideHp1.Q.value = sideHp2.Q.value = 0.707; side.connect(sideHp1); sideHp1.connect(sideHp2);
      sideNeg.gain.value = -1; sideHp2.connect(sideNeg);
      mid.connect(mer, 0, 0); sideHp2.connect(mer, 0, 0); mid.connect(mer, 0, 1); sideNeg.connect(mer, 0, 1); mer.connect(msWet); msWet.connect(finalOut);
      [finalOut, msDry, msWet, spl, mer, mid, side, sideHp1, sideHp2, sideNeg, lIn, rIn].forEach(n => ctx.track(n));
      function applyMono() {
        const f = P.get('monoBelow') || 0, on = f > 0, t = ac.currentTime;
        if (on || msWet.gain.value !== 0) { msDry.gain.setTargetAtTime(on ? 0 : 1, t, 0.004); msWet.gain.setTargetAtTime(on ? 1 : 0, t, 0.004); }
        if (on) { sideHp1.frequency.setTargetAtTime(f, t, 0.01); sideHp2.frequency.setTargetAtTime(f, t, 0.01); }
      }
      ctx.port('out', { kind: 'audio', direction: 'out', node: finalOut, label: 'wobble' });

      // --- LFO → wobble (unipolar 0..1 from bipolar osc) → lowpass detune + formant freqs
      const lfoBus = ac.createGain(); lfoBus.gain.value = 0.5;               // −1..1 → −0.5..0.5
      const lfoOffset = ac.createConstantSource(); lfoOffset.offset.value = 0.5; lfoOffset.start(); ctx.track(lfoOffset);
      const uni = ac.createGain(); lfoBus.connect(uni); lfoOffset.connect(uni); // uni = 0..1
      const depthG = ac.createGain(); uni.connect(depthG); depthG.connect(lp1.detune); depthG.connect(lp2.detune); depthG.connect(lp3.detune);
      const depthMod = ctx.modBus('depth', { min: 0, max: 7200 }); depthMod.connect(depthG.gain);
      const cutMod = ctx.modBus('cutoff', { min: -4800, max: 4800 }); cutMod.connect(lp1.detune); cutMod.connect(lp2.detune); cutMod.connect(lp3.detune);
      // 4.3 PARTS: four sockets, one mechanism. A socket: where its signal comes from (none for a source), where it goes, the gain of the tool's own
      // part (exactly 1 while it is chosen). A part is built when first chosen (its worklet is the component's tested kernel), crossfaded, kept.
      const SOCK = {
        filter: { key: 'partFilter', from: drvBus, to: postIn, own: ownF, filter: true },
        drive: { key: 'partDrive', from: pre, to: drvBus, own: ownD },
        noise: { key: 'partNoise', from: null, to: noiseG, own: nOwn },
        insert: { key: 'partInsert', from: ampOut, to: insBus, own: ownI },
      };
      const parts = { filter: {}, drive: {}, noise: {}, insert: {} }, pend = {};
      const RES = () => Math.min(0.97, Math.max(0, (P.get('res') - 0.5) / 20));
      const MAKE = { 'ensemble-core': (a) => MusicParts.ensemble(a), 'filter-svf': (a) => MusicParts.svf(a), 'filter-ladder': (a) => MusicParts.ladder(a), 'saturator-tube': (a) => MusicParts.saturatorTube(a), 'saturator-tape': (a) => MusicParts.saturatorTape(a),
        'bitcrusher': (a) => MusicParts.bitcrusher(a), 'osc-noise': (a) => MusicParts.noise(a), 'delay-line': (a) => MusicParts.delay(a) };
      function partNode(sock, id) {
        const S = SOCK[sock], tag = sock + ':' + id; if (parts[sock][id]) return Promise.resolve(parts[sock][id]); if (pend[tag]) return pend[tag];
        const mk = MAKE[id]; if (!mk) return Promise.resolve(null);
        return (pend[tag] = Promise.resolve(mk(ac)).then(node => {
          const g = ac.createGain(); g.gain.value = 0; node.connect(g); g.connect(S.to); ctx.track(node); ctx.track(g);
          if (S.from) S.from.connect(node);
          if (S.filter) { const det = node.parameters.get('detune'); [depthG, fDet, cutMod].forEach(src => src.connect(det)); }
          parts[sock][id] = { node, g }; setParts(); return parts[sock][id];
        }).catch(e => { ctx.fault('RUNTIME_003', 'wobble bass part ' + id + ': ' + e.message); return null; }));
      }
      const DIVSEC = (d) => MT.divisionSec(d, ctx.bpm);
      function tune(id, n, t) {   // each part's own settings, from the tool's params
        const pv = (k, v) => { const prm = n.parameters.get(k); if (prm) prm.setTargetAtTime(v, t, 0.01); }, at = (k, v) => { const prm = n.parameters.get(k); if (prm) prm.setValueAtTime(v, t); };
        if (id === 'filter-svf') { pv('frequency', P.get('cutoff')); pv('resonance', RES()); at('mode', Math.max(0, MusicParts.SVF_MODES.indexOf(P.get('pfSvfMode')))); at('stages', P.get('pfStages')); }
        else if (id === 'filter-ladder') { pv('frequency', P.get('cutoff')); pv('resonance', RES()); at('mode', Math.max(0, ['lp24', 'lp12', 'bp12', 'hp12', 'hp24'].indexOf(P.get('pfLadMode')))); pv('drive', P.get('pfLadDrive')); pv('bass', P.get('pfBass')); }
        else if (id === 'bitcrusher') { pv('bits', P.get('pdBits')); pv('rate', P.get('pdRate')); pv('mix', P.get('pdMix')); at('aa', 1); }
        else if (id === 'saturator-tube' || id === 'saturator-tape') { const dr = P.get('pdDrive'); pv('drive', dr); pv('bias', P.get('pdBias')); pv('mix', P.get('pdMix')); pv('out', -Math.min(12, dr * 0.5));   // trimmed as the drive comes in
          if (id === 'saturator-tube') pv('tone', P.get('pdTone')); else pv('bump', P.get('pdBump')); }
        else if (id === 'osc-noise') { at('colour', Math.max(0, ['white', 'pink', 'brown', 'velvet', 'crackle', 'band'].indexOf(P.get('pnColour')))); pv('density', P.get('pnDensity')); pv('rate', P.get('pnRate')); pv('tilt', P.get('pnTilt')); pv('width', 1); pv('level', 1); }
        else if (id === 'ensemble-core') { const m = (MusicParts.ENSEMBLE_MODES || {})[P.get('peMode')] || {}; ['taps', 'shape'].forEach(k => { if (m[k] !== undefined) at(k, m[k]); });
          ['base', 'depth', 'rate', 'depth2', 'rate2', 'spread'].forEach(k => { if (m[k] !== undefined) pv(k, m[k]); }); if (m.depth2 === undefined) pv('depth2', 0); pv('mix', P.get('peMix')); }   // 2026-11-20: the Juno chorus (Retro DCO's part) in the insert
        else if (id === 'delay-line') { at('sync', 0); at('mode', P.get('piMode') === 'digital' ? 1 : 0); pv('time', DIVSEC(P.get('piTime'))); pv('feedback', P.get('piFeedback')); pv('damp', P.get('piDamp')); pv('lowcut', 120); pv('mix', P.get('piMix')); pv('drive', 0); }
      }
      function setParts() {
        const t = ac.currentTime;
        Object.keys(SOCK).forEach(sock => { const S = SOCK[sock], want = P.get(S.key);
          Object.keys(parts[sock]).forEach(id => { const x = parts[sock][id]; x.g.gain.setTargetAtTime(id === want ? 1 : 0, t, 0.006); tune(id, x.node, t); });
          S.own.gain.setTargetAtTime(parts[sock][want] ? 0 : 1, t, 0.006); });
      }
      function wantParts() { Object.keys(SOCK).forEach(sock => { const v = P.get(SOCK[sock].key); if (MAKE[v]) partNode(sock, v); }); setParts(); }
      P.onChange('*', (v, prev, k) => { if (k === undefined || /^(part|pf|pd|pn|pi|pe)[A-Z]|^(cutoff|res)$/.test(k)) wantParts(); });
      ctx.onTick && ctx.onTick(() => { if (parts.insert['delay-line'] && P.get('partInsert') === 'delay-line') { const n = parts.insert['delay-line'].node, s2 = DIVSEC(P.get('piTime')); if (Math.abs(n.parameters.get('time').value - s2) > 1e-3) n.parameters.get('time').setTargetAtTime(s2, ac.currentTime, 0.02); } });
      if (Object.keys(SOCK).some(sock => MAKE[P.get(SOCK[sock].key)])) wantParts();
      ctx.parts = { sockets: Object.keys(SOCK), ready: (sock) => { const id = P.get(SOCK[sock].key); return MAKE[id] ? partNode(sock, id).then(Boolean) : Promise.resolve(true); },
        get built() { const o = {}; Object.keys(parts).forEach(k => { o[k] = Object.keys(parts[k]); }); return o; } };
      // 2.1: tremolo + vibrato ride the same LFO
      const tremDepth = ac.createGain(), tremAl = ac.createDelay(0.05); tremDepth.gain.value = 0; tremAl.delayTime.value = FILT_LAT; uni.connect(tremDepth); tremDepth.connect(tremAl); tremAl.connect(trem.gain); ctx.track(tremAl);
      const vibG = ac.createGain(); vibG.gain.value = 0; lfoBus.connect(vibG); [saw, saw2, sq].forEach(o => vibG.connect(o.detune)); vibG.connect(pitchBus);
      MusicParts.formantMorph(ac, bands, uni);   // the wobble talks: vowel A → B
      let lfo = null;
      const waves = {};
      // drawn shapes carry a DC term the oscillator cannot (PeriodicWave drops n = 0) → a ConstantSource adds it back
      lfoBus.connect(amWowDepth);   // 4.2 the second filter wobbles with the first
      const drawDc = ac.createConstantSource(); drawDc.offset.value = 0; drawDc.connect(lfoBus); drawDc.start(); ctx.track(drawDc);
      const wave = (s, ph) => {
        if (s === 'draw') { const pts = cleanPts(P.get('shapePts')) || [[0, -1, 0], [0.5, 1, 0]], k = 'draw@' + JSON.stringify(pts) + (ph || 0).toFixed(2); return waves[k] || (waves[k] = drawWave(ac, pts, ph || 0)); }
        const k = s + '@' + (ph || 0).toFixed(2); return waves[k] || (waves[k] = { wave: lfoWave(ac, s, ph || 0), dc: 0 });
      };
      let seqShape = null;                                  // the wub-seq step's own shape (null = the tool's Shape)
      const curWave = () => wave(seqShape || P.get('lfoShape'), P.get('lfoPhase'));
      let curDiv = P.get('div'), frozen = false;
      const lfoLog = [];                                    // [{t, div, shape, stop}] last 64 restarts — the tests read it
      function lfoFreq(div) { return P.get('lfoSync') ? 1 / MT.divisionSec(div, ctx.bpm) : P.get('lfoHz'); }
      function setWave(w, t) { lfo.setPeriodicWave(w.wave); drawDc.offset.setValueAtTime(w.dc, t === undefined ? ac.currentTime : t); }
      // 3.5 the wobble's speed beyond the grid: Rate bend (glided) + the rate input, both in cents on every LFO's detune
      const rateBus = ac.createConstantSource(); rateBus.offset.value = 1200 * Math.log2(P.get('rateBend') || 1); rateBus.start(); ctx.track(rateBus);
      const rateMod = ctx.modBus('rate', { min: -2400, max: 2400 });
      const glideTau = () => Math.max(0.004, P.get('rateGlide') / 3);
      function startLfo(t, div, o) {
        o = o || {};
        const heard = t; t = Math.max(ac.currentTime, t - FILT_LAT);   // 3.39: restart early so the wobble is HEARD at `heard`
        if (lfo) { try { lfo.stop(t); } catch (e) {} const old = lfo; old.onended = () => { try { old.disconnect(); rateBus.disconnect(old.detune); rateMod.disconnect(old.detune); } catch (e) {} ctx.untrack(old); }; }
        lfo = ac.createOscillator(); setWave(curWave(), t);
        curDiv = div || P.get('div'); frozen = !!o.stop;
        const f = frozen ? 1e-4 : lfoFreq(curDiv);          // STOP = the shape's start point, held (shut for the built-in shapes)
        lfo.frequency.value = f; lfo.frequency.setValueAtTime(f, t);
        lfo.connect(lfoBus); rateBus.connect(lfo.detune); rateMod.connect(lfo.detune); lfo.start(t);
        ctx.track(lfo);
        lfoLog.push({ t: heard, at: t, div: curDiv, shape: seqShape || P.get('lfoShape'), stop: frozen }); if (lfoLog.length > 64) lfoLog.shift();
      }
      startLfo(ac.currentTime, P.get('div'));

      function applyTone() {
        const now = ac.currentTime;
        dsp.setSmooth(sqG.gain, P.get('osc2') * 0.55, ac); dsp.setSmooth(subG.gain, P.get('sub') * 0.55, ac);
        // 3.275 Clean: the drive and grit back off, the fizz rolls down, the source filtered (each exactly as before at 0)
        const cl = Math.max(0, Math.min(1, +P.get('clean') || 0)), drv = cl ? P.get('drive') * (1 - 0.85 * cl) : P.get('drive'), shp = cl ? P.get('shaper') * (1 - 0.95 * cl) : P.get('shaper');
        if (cl || cleanWas) { cleanWas = cl > 0;   // (a flag, not tWet.gain.value: a scheduled ramp has not moved .value yet)
          tDry.gain.setTargetAtTime(cl ? 0 : 1, now, 0.01); tWet.gain.setTargetAtTime(cl ? 1 + 1.8 * cl : 0, now, 0.01); tK.gain.setTargetAtTime(40 * Math.pow(2.5 / 40, cl), now, 0.01);
          fizz.frequency.setTargetAtTime(9500 * Math.pow(2500 / 9500, cl), now, 0.01); }
        preSh.curve = dsp.curve('tanh', 0.1 + drv * 0.9); pre.gain.setTargetAtTime(0.8 + drv * 1.5, now, 0.01);
        const gm = P.get('gritMode'), kind = gm === 'auto' ? (shp > 0.6 ? 'asym' : 'soft') : gm;
        post.curve = kind === 'crush' ? dsp.curve('crush', Math.round(12 - shp * 10)) : dsp.curve(kind, shp * (kind === 'fold' ? 1 : kind === 'hard' ? 0.5 : 0.75));
        const comp = 1 / (0.6 + dsp.curveRms(post.curve) * 0.8);
        dsp.setSmooth(level.gain, 0.45 * comp * P.get('level') * (cl && P.get('filterMode') === 'formant' ? 1 + 1.3 * cl : 1), ac);   // 3.275 the vowels lose more to Clean (they live on the harmonics): made up
        saw2.detune.setTargetAtTime(P.get('spread'), now, 0.02);
        const w = P.get('width'); panA.pan.setTargetAtTime(-w, now, 0.02); panB.pan.setTargetAtTime(w, now, 0.02);
        dsp.setSmooth(noiseG.gain, P.get('noise') * 0.35 * (1 - 0.8 * cl), ac);
        const am = P.get('ampMod'); trem.gain.setTargetAtTime(1 - am, now, 0.01); tremDepth.gain.setTargetAtTime(am, now, 0.01);
        vibG.gain.setTargetAtTime(P.get('vibrato') * 2, now, 0.01); // lfoBus is ±0.5 → ±cents
        const rg = P.get('ring') || 0; if (rg > 0 || ringDepth.gain.value !== 0) { ringVca.gain.setTargetAtTime(1 - rg, now, 0.01); ringDepth.gain.setTargetAtTime(rg, now, 0.01); }
        applyVoices(); applyWt();
      }
      function wtWave(k) { const key = P.get('wtTable') + k; return wt.frames[key] || (wt.frames[key] = wtFrame(ac, P.get('wtTable'), k)); }
      function applyWt() {
        const m = P.get('wtMix') || 0, now = ac.currentTime; if (!wt.a && m <= 0) return;
        if (!wt.a) {
          wt.a = ac.createOscillator(); wt.b = ac.createOscillator(); wt.ga = ac.createGain(); wt.gb = ac.createGain(); wt.mix = ac.createGain(); wt.mix.gain.value = 0;
          [wt.a, wt.b].forEach((o, i) => { o.frequency.value = fHz.offset.value; o.connect(i ? wt.gb : wt.ga); fmVca.connect(o.frequency); pitchBus.connect(o.detune); o.start(); ctx.track(o); });
          wt.ga.connect(wt.mix); wt.gb.connect(wt.mix); wt.mix.connect(oscSum); [wt.ga, wt.gb, wt.mix].forEach(n => ctx.track(n)); wt.k = -1; wt.table = null;
        }
        const x = Math.max(0, Math.min(1, P.get('wtPos'))) * (WT_FRAMES - 1), k = Math.min(WT_FRAMES - 2, Math.floor(x)), fr = x - k;
        if (k !== wt.k || wt.table !== P.get('wtTable')) { wt.a.setPeriodicWave(wtWave(k)); wt.b.setPeriodicWave(wtWave(k + 1)); wt.k = k; wt.table = P.get('wtTable'); }
        wt.ga.gain.setTargetAtTime(Math.cos(fr * Math.PI / 2), now, 0.01); wt.gb.gain.setTargetAtTime(Math.sin(fr * Math.PI / 2), now, 0.01);
        wt.mix.gain.setTargetAtTime(m * 0.6, now, 0.02);
      }
      // 4.0 unison: pairs 2…4 detuned 2×, 3×, 4× the Unison spread, panned wider with Width, quieter so the sum stays even
      function makeVoice(i) {
        const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fHz.offset.value; const g = ac.createGain(); g.gain.value = 0; const p = ac.createStereoPanner();
        o.connect(g); g.connect(p); p.connect(oscSum); fmVca.connect(o.frequency); pitchBus.connect(o.detune); o.start(); [o, g, p].forEach(n => ctx.track(n));
        return { o, g, p, sign: i % 2 ? 1 : -1, k: 2 + Math.floor(i / 2) };
      }
      function applyVoices() {
        const n = (+P.get('voices') || 2) - 2, now = ac.currentTime, sp = P.get('spread'), w = P.get('width');
        while (extra.length < n) extra.push(makeVoice(extra.length));
        extra.forEach((v, i) => { const on = i < n; v.g.gain.setTargetAtTime(on ? 0.3 / Math.sqrt(1 + n / 2) : 0, now, 0.02); v.o.detune.setTargetAtTime(v.sign * sp * v.k, now, 0.02); v.p.pan.setTargetAtTime(v.sign * Math.min(1, w * (0.5 + v.k / 4)), now, 0.02); });
      }
      function applyFilter() {
        const mode = P.get('filterMode'), c = P.get('cutoff'), q = P.get('res'), d = P.get('depth');
        lp1.frequency.setTargetAtTime(c, ac.currentTime, 0.01); lp2.frequency.setTargetAtTime(c, ac.currentTime, 0.01);
        lp1.Q.value = q; lp2.Q.value = Math.min(q, 3) * 0.5;
        depthG.gain.setTargetAtTime(d * 1200, ac.currentTime, 0.01);
        MusicParts.formantSet(bands, VOWELS[P.get('vowelA')], VOWELS[P.get('vowelB')], { shift: P.get('formantShift'), q, maxHz: 18000, dbToGain: dsp.dbToGain });
        formMakeup.gain.value = 2.2 + q * 0.12;
        const ft = FTYPE[mode] || 'lowpass'; [lp1, lp2, lp3].forEach(b => { if (b.type !== ft) b.type = ft; });
        lp3.frequency.setTargetAtTime(c, ac.currentTime, 0.01); lp3.Q.value = 0.5;
        const sl = P.get('slope') || '24', t0 = ac.currentTime;
        if (sl !== '24' || s24.gain.value !== 1) { s12.gain.setTargetAtTime(sl === '12' ? 1 : 0, t0, 0.005); s24.gain.setTargetAtTime(sl === '24' ? 1 : 0, t0, 0.005); s36.gain.setTargetAtTime(sl === '36' ? 1 : 0, t0, 0.005); }
        const comb = mode === 'comb' || mode === 'comb-';
        lpOut.gain.setTargetAtTime(mode !== 'formant' && !comb ? 1 : 0, ac.currentTime, 0.005);
        if (comb || combOut.gain.value !== 0) {
          const D = 1 / Math.max(40, Math.min(8000, c)), g = (mode === 'comb-' ? -1 : 1) * Math.min(0.95, 0.3 + 0.65 * (q / 20)), lift = D * (1 - Math.pow(2, -Math.min(8, d))), tt = ac.currentTime;
          cd1.delayTime.setTargetAtTime(D, tt, 0.01); cd2.delayTime.setTargetAtTime(2 * D, tt, 0.01); cg1.gain.setTargetAtTime(g, tt, 0.01); cg2.gain.setTargetAtTime(g * Math.abs(g), tt, 0.01);
          combMod1.gain.setTargetAtTime(comb ? -lift : 0, tt, 0.01); combMod2.gain.setTargetAtTime(comb ? -2 * lift : 0, tt, 0.01);
          combOut.gain.setTargetAtTime(comb ? 0.6 : 0, tt, 0.005);
        }
        formMakeup.gain.setTargetAtTime(mode === 'formant' ? 2.2 + q * 0.12 : 0, ac.currentTime, 0.005);
      }
      function applyFm(t) {
        t = t === undefined ? ac.currentTime : t;
        const idx = P.get('fmIndex'), w = P.get('fmWub');
        fmStatic.gain.setTargetAtTime(idx * (1 - w), t, 0.01); fmWubDepth.gain.setTargetAtTime(idx * w, t, 0.01);
      }
      uni.connect(fmWubDepth);   // the wobble (0..1) opens the FM
      uni.connect(combMod1); uni.connect(combMod2);   // 4.1 the wobble sweeps the comb (both gains 0 unless a comb is chosen)
      P.onChange('monoBelow', applyMono); applyMono();
      ['wtMix', 'wtTable', 'wtPos'].forEach(k => P.onChange(k, applyWt));
      applyTone(); applyFilter(); applyFm(); applySquash();
      ['fmIndex', 'fmWub'].forEach(k => P.onChange(k, () => applyFm()));
      ['fmRatio', 'fmFine'].forEach(k => P.onChange(k, () => fmOsc.frequency.setTargetAtTime(curF * ratioOf(), ac.currentTime, 0.01)));
      P.onChange('subWave', (v) => { sub.type = v || 'sine'; });
      ['clipOn', 'ceiling'].forEach(k => P.onChange(k, applyClip)); applyClip();
      ['ampOn', 'character', 'ampDrive', 'ampSplit', 'wow', 'mudCut', 'presence', 'glue'].forEach(k => P.onChange(k, applyAmp)); applyAmp();
      P.onChange('velCutoff', (v) => { if (!v) velBus.offset.setValueAtTime(0, ac.currentTime); });
      P.onChange('keyTrack', () => { keyBus.offset.setTargetAtTime(keyCents(curF), ac.currentTime, 0.01); });
      P.onChange('squash', applySquash);
      ['osc2', 'sub', 'drive', 'shaper', 'gritMode', 'clean', 'filterMode', 'level', 'spread', 'width', 'noise', 'ampMod', 'vibrato', 'ring', 'voices'].forEach(k => P.onChange(k, applyTone));
      ['filterMode', 'cutoff', 'res', 'depth', 'vowelA', 'vowelB', 'formantShift', 'slope'].forEach(k => P.onChange(k, applyFilter));
      ['lfoShape', 'lfoPhase', 'shapePts'].forEach(k => P.onChange(k, () => { if (lfo) setWave(curWave()); }));
      const retime = () => {
        if (!lfo || frozen) return; const t = ac.currentTime, f = lfoFreq(curDiv), g = P.get('rateGlide');
        lfo.frequency.cancelScheduledValues(t); if (g > 0) { lfo.frequency.setValueAtTime(lfo.frequency.value, t); lfo.frequency.exponentialRampToValueAtTime(f, t + g); } else lfo.frequency.value = f;
      };
      P.onChange('rateBend', (v) => rateBus.offset.setTargetAtTime(1200 * Math.log2(v || 1), ac.currentTime, glideTau()));
      P.onChange('div', (v) => { curDiv = v; retime(); }); P.onChange('lfoSync', retime); P.onChange('lfoHz', retime);
      let pendingBpm = false;
      ctx.onBpm(() => { pendingBpm = true; });
      ctx.onTick((t) => {
        if (pendingBpm && lfo && !frozen) { lfo.frequency.setValueAtTime(lfoFreq(curDiv), t.time); pendingBpm = false; }
        // WUB SEQ: on each step boundary of the bar grid the step's cell restarts the wobble (phase 0) at its own rate/shape
        if (!P.get('wubOn')) return;
        const len = STEPS[P.get('wubStep')] || 4; if (t.step16 % len) return;
        const n = Math.max(1, Math.min(16, P.get('wubLen'))), cell = parseCell((P.get('wubSeq') || [])[Math.floor(t.step16 / len) % n]);
        if (!cell) return;                                  // hold: the wobble keeps rolling
        if (cell.stop) { seqShape = null; startLfo(t.time, curDiv, { stop: true }); return; }
        // 3.5 Rate glide on: the step glides the running wobble to its rate (no restart) — a rate ramp, not a jump
        if (P.get('rateGlide') > 0 && lfo && !frozen) {
          const at = Math.max(ac.currentTime, t.time - FILT_LAT), f = lfoFreq(cell.div); curDiv = cell.div;
          lfo.frequency.cancelScheduledValues(at); lfo.frequency.setValueAtTime(lfo.frequency.value, at); lfo.frequency.exponentialRampToValueAtTime(f, at + P.get('rateGlide'));
          if (cell.shape !== seqShape) { seqShape = cell.shape; setWave(curWave(), at); }
          lfoLog.push({ t: t.time, at, div: curDiv, shape: seqShape || P.get('lfoShape'), stop: false, glide: true }); if (lfoLog.length > 64) lfoLog.shift();
          return;
        }
        seqShape = cell.shape; startLfo(t.time, cell.div);
      });
      P.onChange('wubOn', (on) => { if (!on) { seqShape = null; if (frozen) startLfo(ac.currentTime, P.get('div')); } });

      // --- 4.0 LFO 2: its own oscillator → one gain per destination (all 0 while it is off: nothing is added)
      const lfo2 = ac.createOscillator(); lfo2.type = P.get('lfo2Shape') || 'sine'; lfo2.start(); ctx.track(lfo2);
      const l2Pitch = ac.createGain(), l2Cut = ac.createGain(), l2Vol = ac.createGain(), l2FmVca = ac.createGain(), l2Fm = ac.createGain();
      [l2Pitch, l2Cut, l2Vol, l2Fm].forEach(g => { g.gain.value = 0; lfo2.connect(g); ctx.track(g); });
      [saw, saw2, sq].forEach(o => l2Pitch.connect(o.detune)); l2Pitch.connect(pitchBus); l2Cut.connect(fDet); l2Vol.connect(trem.gain);
      l2FmVca.gain.value = 0; fHz.connect(l2FmVca); l2Fm.connect(l2FmVca.gain); l2FmVca.connect(fmVca.gain); ctx.track(l2FmVca);   // ± index × note Hz
      const l2Freq = () => P.get('lfo2Sync') ? 1 / MT.divisionSec(P.get('lfo2Div'), ctx.bpm) : P.get('lfo2Hz');
      function applyLfo2() {
        const d = P.get('lfo2Dest'), x = P.get('lfo2Depth'), t = ac.currentTime;
        lfo2.frequency.setTargetAtTime(l2Freq(), t, 0.01); if (lfo2.type !== P.get('lfo2Shape')) lfo2.type = P.get('lfo2Shape') || 'sine';
        l2Pitch.gain.setTargetAtTime(d === 'pitch' ? x * 1200 : 0, t, 0.01); l2Cut.gain.setTargetAtTime(d === 'cutoff' ? x * 4800 : 0, t, 0.01);
        l2Vol.gain.setTargetAtTime(d === 'volume' ? x * 0.5 : 0, t, 0.01); l2Fm.gain.setTargetAtTime(d === 'fm' ? x * 6 : 0, t, 0.01);
      }
      if (P.get('lfo2Dest') !== 'off') applyLfo2(); else lfo2.frequency.value = l2Freq();
      ['lfo2Dest', 'lfo2Shape', 'lfo2Sync', 'lfo2Div', 'lfo2Hz', 'lfo2Depth'].forEach(k => P.onChange(k, applyLfo2));
      ctx.onBpm(() => { if (P.get('lfo2Sync')) lfo2.frequency.setTargetAtTime(l2Freq(), ac.currentTime, 0.01); });

      // --- notes (mono legato)
      let held = null; // {note, off}
      let curF = 55;
      function setFreq(f, t0, glide, fromHz) {
        const from = fromHz || curF, keep = P.get('keepRange') !== false, subK0 = SUBK[P.get('subOct')] || 1, subK = keep ? dsp.keepRange(f * subK0, 30) / f : subK0;   // 3.77 the sub never under 30 Hz
        [[saw, 1, true], [sq, P.get('sqOct') === '-1' ? 0.5 : 1, true], [saw2, 1, true], [sub, subK, false], [fmOsc, ratioOf(), true], [{ frequency: fHz.offset }, 1, true]].concat(extra.map(v => [v.o, 1, true]), wt.a ? [[wt.a, 1, true], [wt.b, 1, true]] : []).forEach(([o, k, shaped]) => {
          const t = (shaped || P.get('subAlign')) ? Math.max(ac.currentTime, t0 - OSC_LAT) : t0;   // 3.39: the shaped layer's pitch leaves early; the sub's too when it is in phase
          o.frequency.cancelScheduledValues(t);
          if (glide > 0) { o.frequency.setValueAtTime(from * k, t); o.frequency.exponentialRampToValueAtTime(f * k, t + glide); }
          else o.frequency.setValueAtTime(f * k, t);
        });
        curF = f;
        if (P.get('keyTrack') > 0) keyBus.offset.setValueAtTime(keyCents(f), Math.max(ac.currentTime, t0 - FILT_LAT));
      }
      const keyCents = (f) => (P.get('keyTrack') || 0) * 1200 * Math.log2(Math.max(8, f) / 110);
      // 3.50: Pitch (semitones, decimals ok) tunes the whole bass; the sub and the FM modulator follow it (they ride on curF)
      const noteHz = (note) => { const f = Math.max(8, MT.hz(Math.max(12, note + 12 * P.get('octave'))) * Math.pow(2, P.get('transpose') / 12)); return P.get('keepRange') !== false ? dsp.keepRange(f, 25) : f; };   // 3.77 never under 25 Hz
      function noteOn(note, vel, t, o) {
        o = o || {}; ctx.wake();
        t = Math.max(t, ac.currentTime);
        const n = note + 12 * P.get('octave');
        const f = noteHz(note);
        const legato = held && held.off > t - 1e-4;
        const slide = !!o.slide && legato;
        if (slide) { setFreq(f, t, Math.max(0.005, P.get('glide'))); }
        else {
          const dive = P.get('pitchDive');
          if (dive && !legato) setFreq(f, t, P.get('diveTime'), f * Math.pow(2, dive / 12)); // 2.1: pitch dive into the note
          else setFreq(f, t, legato ? Math.max(0.003, P.get('glide') * 0.5) : 0);
          if (P.get('wubOn')) { /* the wub sequence owns the wobble's phase and rate; notes play pitch only */ }
          else if (P.get('retrig') || !lfo) startLfo(t, o.wobbleDiv || P.get('div'), { fromNote: true });   // phase reset per non-slide note
          else if (o.wobbleDiv && o.wobbleDiv !== curDiv) { curDiv = o.wobbleDiv; lfo.frequency.setValueAtTime(lfoFreq(curDiv), t); }
          const g = amp.gain; g.cancelScheduledValues(t);
          if (!legato) { g.setValueAtTime(0, t); }
          g.linearRampToValueAtTime((0.08 + 0.92 * Math.pow(vel, 1.5)), t + P.get('attack'));
          // 4.0 decay → sustain (sustain 1 schedules nothing: the old envelope exactly)
          const sus = P.get('sustain'); if (sus < 1) g.setTargetAtTime((0.08 + 0.92 * Math.pow(vel, 1.5)) * sus, t + P.get('attack'), Math.max(0.0005, P.get('decay') / 3));
          // 4.0 filter envelope and velocity → cutoff, on the filter's own (early) clock
          const ft = Math.max(ac.currentTime, t - FILT_LAT), ea = P.get('fEnvAmt');
          if (ea) { envBus.offset.cancelScheduledValues(ft); envBus.offset.setValueAtTime(ea * 1200, ft); envBus.offset.setTargetAtTime(0, ft, Math.max(0.002, P.get('fEnvDecay') / 3)); }
          if (P.get('velCutoff') > 0) velBus.offset.setValueAtTime(P.get('velCutoff') * (vel - 1) * 2400, ft);
        }
        const off = o.duration !== undefined ? t + o.duration : Infinity;
        held = { note, off, t };
        if (off !== Infinity) {
          const peak = 0.08 + 0.92 * Math.pow(vel, 1.5), sus = P.get('sustain'), a = t + P.get('attack');
          const at = sus < 1 && off > a ? peak * sus + peak * (1 - sus) * Math.exp(-(off - a) / Math.max(0.0005, P.get('decay') / 3)) : peak;
          amp.gain.setValueAtTime(at, off);
          amp.gain.setTargetAtTime(0, off, P.get('release') / 4);
        }
        ctx.lastNote = { note, n, f, t, slide };
      }
      function noteOff(note, t) { MusicParts.releaseHeld(ac, amp.gain, held, note, t, P.get('release')); }   // the shared part (components/note-release)
      P.onChange('sqOct', () => { sq.frequency.setTargetAtTime(curF * (P.get('sqOct') === '-1' ? 0.5 : 1), ac.currentTime, 0.01); });
      P.onChange('subOct', () => { sub.frequency.setTargetAtTime(curF * (SUBK[P.get('subOct')] || 1), ac.currentTime, 0.01); });
      ['octave', 'transpose'].forEach(k => P.onChange(k, () => { if (held && held.off > ac.currentTime) setFreq(noteHz(held.note), ac.currentTime, 0.03); }));   // retune a held note live
      ctx.noteOn = noteOn;
      ctx.onNote((p) => {
        const o = { duration: p.duration, slide: p.slide, wobbleDiv: p.wobbleDiv && DIVS.includes(p.wobbleDiv) ? p.wobbleDiv : undefined };
        noteOn(p.note, p.velocity * (p.accent ? 1 : 0.9), p.time, o);
      });
      ctx.onMidi((p) => { if (p.on) noteOn(p.note, p.velocity, ac.currentTime); else noteOff(p.note, ac.currentTime); });
      ctx.sleepWhen(() => !held || (held.off !== Infinity && ac.currentTime > held.off + P.get('release') * 2 + 0.1));   // 3.62: no note, its release over
      ctx.onKey(() => ctx.syncUI());
      ctx.audition = (p) => noteOn(p.note || 45, p.velocity || 0.9, ac.currentTime, { duration: p.duration || 1.2 });
      ctx.auditionOff = (p) => noteOff(p.note || 45);
      ctx.onUI('shape_pts', { type: 'object', required: ['points'] }, (p) => {
        const pts = cleanPts(p.points); if (!pts) return ctx.fault('RUNTIME_002', 'a drawn shape needs 2–32 points [x, y, bend]');
        P.set('shapePts', pts); if (P.get('lfoShape') !== 'draw') P.set('lfoShape', 'draw');
      });
      ctx.onUI('wub_seq', { type: 'object', required: ['cells'] }, (p) => {
        if (!Array.isArray(p.cells)) return ctx.fault('RUNTIME_002', 'wub_seq needs cells[]');
        const cells = Array.from({ length: 16 }, (_, i) => { const c = String(p.cells[i] || ''); return c === 'x' || parseCell(c) ? c : ''; });
        P.set('wubSeq', cells); if (p.on !== undefined) P.set('wubOn', !!p.on);
      });
      ctx.shapeAt = (x) => drawFn(cleanPts(P.get('shapePts')) || [[0, -1, 0], [0.5, 1, 0]])(((x % 1) + 1) % 1);
      ctx.stateExtra = () => ({ vowels: VOWELS, key: ctx.key, divs: DIVS, shapes: SHAPES });
      ctx.internals = { ownF, ownD, nOwn, ownI, insBus, drvBus, parts, amDry, amWet, amMono, amLo2, amHi2, amLim, ampOut, wt, combOut, cd1, msWet, finalOut, lp1, lp2, lp3, s12, s24, s36, lpOut, keyBus, envBus, velBus, lfo2, l2Pitch, l2Cut, l2Vol, l2Fm, ringVca, ringDepth, clWet, extra, outNode, bands, lfoBus, amp, uni, trem, vibG, noiseG, panA, panB, saw2, sub, drawDc, lfoLog, get lfo() { return lfo; }, get frozen() { return frozen; } };
      return {};
    },
  });
})();
