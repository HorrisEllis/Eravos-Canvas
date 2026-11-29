/* ERAVOS Song Import (specs/eravos.song-import.spec) — window.SongImport. A recording in → what it is made of, as ERAVOS's own data.
 * His words (2026-11-26): "I want to be able to import a song and have Eravos open it with the needed tools to replicate it." · (2026-11-28)
 * "Can we make the canvas import a song and open the relevant tools to make it?" · (2026-11-29) "merge and release, then keep building the import"
 * Built from components (never re-implemented here): onset-detector, beat-tracker, key-detector (SI1, 3.259).
 *   SI1 tempo, the other octave, the beat grid (period, downbeat), key and mode, each with how sure
 *   SI2 the drums (3.260): every onset placed on the 16th grid from the downbeat — low → kick (36), mid with noise after it and no body → snare (37), high
 *       with air → hat (39) — what a hit is measured just after it (its body, its noise, its air) — velocity from its strength; per bar, and the bar that repeats most as THE
 *       pattern, in the Pattern Library's own shape ({ type: 'drums', drums: true, tool: 'eravos.pads', notes: [{ s, l, n, v }] })
 *       Honest limit: a bass hit is low too, so a bass on the off-beats can read as kicks (only stems, SI6, part them).
 *   SI3 the bass line (3.261): pitched notes from the low band (filter-svf → pitch-tracker) at the low hits, snapped into the key, r from the
 *       key's root (bassPattern). Measured: the layers song 36 notes, every one the pitch and step played (some hits missed, none wrong)
 *   the bar line: of the eight half-beat places, the one with the kick on 1 and the strong snares on the beat (alignedBy: beats moved)
 *   SongImport.analyse(samples, sampleRate, { bars? }) → { bpm, alt, tempoConf, period, downbeat, alignedBy, key, mode, keyConf, bars, drums: { perBar, pattern,
 *     repeats, counts }, bass: { perBar, pattern, repeats, notes }, onsets }   ·   SongImport.shift(result, beats) → the same result with the bar line moved (e.g. ½ a beat; T-113)
 * Pure data: no audio graph, no UI; works in the page (MusicParts) and in node (require). Nothing recorded is kept or shipped (no-toys). */
(function (global) {
  'use strict';
  const MP = () => global.MusicParts && global.MusicParts.OnsetDetector && global.MusicParts.SVF && global.MusicParts.PitchTracker ? global.MusicParts : (typeof require === 'function' ? Object.assign({},
    require('../components/spectral-features/spectral-features.js'), require('../components/onset-detector/onset-detector.js'),
    require('../components/beat-tracker/beat-tracker.js'), require('../components/key-detector/key-detector.js'),
    require('../components/filter-svf/filter-svf.js'), require('../components/pitch-tracker/pitch-tracker.js')) : {});
  const KICK = 36, SNARE = 37, HAT = 39;
  const sig = (notes) => notes.map(n => n.n + '@' + n.s).sort().join(',');
  // what a hit is: how much each band ROSE at it — the 2048 samples just after (from 5 ms on) against the 2048 just before. Under 120 Hz
  // (a kick's body), 1.5–5 kHz (a snare's noise), over 7 kHz (a hat's air). A rise survives a dense mix where a band's share of the whole
  // does not (3.260: in the layers song the bass and the screech hid every snare's share; its rise still shows)
  function character(P, x, sr, t) {
    const at = (from) => { const f = P.SpectralFrames(); f.set({ size: 2048, hop: 2048 }, sr); const a = Math.round(from * sr); for (let i = 0; i < 2048; i++) f.push(x[a + i] || 0);
      const m = f.mag, k0 = Math.round(1500 * f.size / sr), k1 = Math.round(5000 * f.size / sr); let lg = 0, ar = 0; for (let k = k0; k <= k1; k++) { lg += Math.log(m[k] + 1e-12); ar += m[k]; }
      return [f.band(40, 120), f.band(1500, 5000), f.band(7000, 16000), f.band(20, 16000), Math.exp(lg / (k1 - k0 + 1)) / (ar / (k1 - k0 + 1) + 1e-12)]; };
    const A = at(t + 0.005), B = at(t - 0.005 - 2048 / sr), rise = (i) => 10 * Math.log10((A[i] + 1e-10) / (B[i] + 1e-10));
    // and each band's share of the sound after the hit: a rise from near silence is large in dB and nothing in sound (3.261: a bass
    // note's attack rose 1.5–5 kHz by 30 dB from nothing and read as a snare)
    const all = A[3] || 1e-12, share = (i) => 10 * Math.log10(A[i] / all + 1e-12);
    // how flat 1.5–5 kHz is after the hit (geometric over arithmetic mean of the magnitudes, 0…1): noise is flat, notes are peaks.
    // Measured: snares 0.77 (the layers song) and 0.87 (a made one on a bass note's step); every other hit ≤ 0.34 and ≤ 0.63
    return { lo: rise(0), nz: rise(1), hi: rise(2), loS: share(0), nzS: share(1), hiS: share(2), flat: A[4] };
  }
  // the drums of one grid: every onset to its 16th. A step is a kick when a low onset is there and the body rose (6 dB or more), a snare
  // when a mid onset is there and the noise rose more than the body, a hat when a high onset is there and the air rose. A hat can sound with a kick; a hat under a loud kick is not heard,
  // so it is not found. (Before 3.260's measure, a kick's click read as a snare and the hat beside it was lost.)
  function drumsOn(P, x, sr, onsets, downbeat, period, nBars, cache) {
    cache = cache || new Map(); const charAt = (t) => { if (!cache.has(t)) cache.set(t, character(P, x, sr, t)); return cache.get(t); };
    const sx = period / 4, maxS = { low: 0, mid: 0, high: 0 }, cells = new Map();
    onsets.forEach(o => { if (o.band !== 'all') maxS[o.band] = Math.max(maxS[o.band], o.strength); });
    onsets.forEach(o => { if (o.band === 'all') return; const step = Math.round((o.t - downbeat) / sx); if (step < 0) return;
      const c = cells.get(step) || { t: o.t }; c.t = Math.min(c.t, o.t); c[o.band] = Math.max(c[o.band] || 0, o.strength / (maxS[o.band] || 1)); cells.set(step, c); });
    const perBar = []; for (let b = 0; b < nBars; b++) perBar.push([]);
    cells.forEach((c, step) => { const bar = Math.floor(step / 16), s = step % 16; if (bar >= nBars) return; const into = perBar[bar], v = (q) => Math.round(Math.min(1, 0.3 + 0.7 * q) * 100) / 100;
      const ch = charAt(c.t), snare = c.mid && ch.nz > 6 && ch.nzS > -20 && ch.flat > 0.7;   // noise that rose, is there, and is noise: flat across 1.5–5 kHz (a bass's or growl's energy up there is peaks)
      if (c.low && ch.lo > 6 && ch.loS > -12 && !(snare && ch.lo < ch.nz - 6)) into.push({ s, l: 1, n: KICK, v: v(c.low) });
      if (snare) into.push({ s, l: 1, n: SNARE, v: v(c.mid) });
      else if (c.high && ch.hi > 6 && ch.hiS > -50) into.push({ s, l: 1, n: HAT, v: v(c.high) }); });
    perBar.forEach(b => b.sort((x, y) => x.s - y.s || x.n - y.n));
    // the pattern: the bar that repeats most (bars with nothing in them do not count)
    const tally = new Map(); perBar.forEach((b, i) => { if (!b.length) return; const k = sig(b); const t = tally.get(k) || { n: 0, i }; t.n++; tally.set(k, t); });
    let best = null; tally.forEach(t => { if (!best || t.n > best.n || (t.n === best.n && perBar[t.i].length > perBar[best.i].length)) best = t; });
    const counts = { kick: 0, snare: 0, hat: 0 }; perBar.forEach(b => b.forEach(n => { counts[n.n === KICK ? 'kick' : n.n === SNARE ? 'snare' : 'hat']++; }));
    return { perBar, pattern: best ? perBar[best.i] : [], repeats: best ? best.n : 0, counts };
  }
  function analyse(x, sr, o) {
    o = o || {}; const P = MP(), on = P.OnsetDetector.analyse(x, sr), k = P.KeyDetector.analyse(x, sr);
    const bt = P.BeatTracker.analyse(on.env, on.frameRate, { t0: on.t0, low: on.low, mid: on.mid });
    const len = x.length / sr, nBars = o.bars || Math.max(1, Math.floor((len - bt.downbeat) / (bt.period * 4) + 0.25));
    const r = { bpm: bt.bpm, alt: bt.alt, tempoConf: bt.conf, period: bt.period, downbeat: bt.downbeat, key: k.key, mode: k.mode, keyConf: k.conf, bars: nBars, onsets: on.onsets, seconds: len };
    // the bar line: of the eight half-beat places (from the beat tracker's), the one where the music sits as it does — the kick on 1, the
    // strong snares on the beat (2 and 4, or 3), never a strong snare on 1 (3.260: a two-step's kick on the "and" of 3 is as strong as the
    // one on 1, and a breakbeat's kicks off the beat tip a reading of the low band alone)
    const cache = new Map(); let best = null;
    for (let k = 0; k < 8; k++) { let d = bt.downbeat + k * bt.period / 2; while (d - bt.period * 4 >= -bt.period / 8) d -= bt.period * 4;
      const dr = drumsOn(P, x, sr, on.onsets, d, bt.period, nBars, cache); let sc = 0;
      dr.perBar.forEach(b => b.forEach(m => { if (m.n === KICK && m.s === 0) sc += 2; if (m.n === SNARE && m.v >= 0.6) sc += m.s === 0 ? -3 : m.s % 4 === 0 ? 1 : -1; }));
      if (!best || sc > best.sc) best = { sc, d, dr, k }; }
    r.downbeat = best.d; r.alignedBy = best.k / 2; r.drums = best.dr;
    r.bass = bassLine(P, x, sr, on.onsets, r.downbeat, bt.period, nBars, k.tonic, k.mode, cache); r.tonic = k.tonic; Object.defineProperty(r, 'samples', { value: { x, sr, cache } });   // kept off the data (not saved): shift() measures again
    return r;
  }
  // SI3 the bass line (3.261): the recording low-passed at 220 Hz (filter-svf, 36 dB), the pitch tracker over it; at every low hit with a
  // steady pitch after it (three or more voiced readings from 10 to 70 ms, their middle one, snapped into the key's scale), a note — as long as the pitch holds, up to
  // the next low hit. Notes per bar as the Pattern Library keeps a pitched line: r = semitones from the key's root (so it plays in any key).
  // Honest limit: a kick and a bass note on the same step are both kept (one in the drums, one in the line) — only stems (SI6) part them.
  function bassLine(P, x, sr, onsets, downbeat, period, nBars, keyTonic, mode, cache) {
    const f = P.SVF(); f.setRate(sr); const y = new Float32Array(x.length);
    f.process([x], [y], x.length, { frequency: [220], detune: [0], resonance: [0], gain: [0], mode: [0], stages: [3] });
    // the pitch tracker at the full rate: its window is a fixed 2048 samples, and every 2nd sample made it ~93 ms — longer than a short
    // bass hit (57 notes read became 21). It costs about a quarter of the song's length (a 3-minute song: ~50 s; the import shows it)
    const D = 1, dsr = sr / D, pt = P.PitchTracker(); pt.set({ min: 30, max: 300, threshold: 0.2, gate: -45 }, dsr); const rd = [], HOP = pt.HOP;
    for (let i = 0; i < y.length; i += D) if (pt.push(y[i])) rd.push({ t: (i / D - pt.FRAME / 2) / dsr, m: pt.voiced ? 69 + 12 * Math.log2(pt.hz / 440) : 0 });
    // the readings between two times, by index (a reading every HOP samples at dsr) — not a search of them all at every hit
    const span = (a, b) => { const i0 = Math.max(0, Math.floor(a * dsr / HOP) - 12), out = []; for (let i = i0; i < rd.length && rd[i].t < b; i++) if (rd[i].t >= a) out.push(rd[i]); return out; };
    // the key's scale: a note the line plays is snapped to the nearest note of it (a bass that fights itself runs a little sharp)
    const SC = mode === 'major' ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10], snap = (m) => { let best = m, d = 99; for (let k = Math.floor(m) - 2; k <= Math.ceil(m) + 2; k++) if (SC.includes(((k - keyTonic) % 12 + 12) % 12) && Math.abs(k - m) < d) { d = Math.abs(k - m); best = k; } return best; };
    // the low hits strong enough to be a note's attack (a quarter of the strongest or more): the weak ones are a note's own body or a
    // kick's tail heard again a step on (3.261: a made bass read a note on 4, 7, 9, 12, 15 beside every played 3, 6, 8, 11, 14)
    const lows = onsets.filter(o => o.band === 'low'), top = Math.max(1e-9, ...lows.map(o => o.strength)), sx = period / 4;
    // and where the body under 120 Hz really rose (4 dB or more, the drums' own measure): a hit heard inside a note while it decays is not
    // a new note (3.261: a made bass showed low onsets 0.65–0.95 of a step into its notes, as strong as their attacks; their body fell)
    const rose = (t) => { const c = (cache && cache.get(t)) || character(P, x, sr, t); if (cache) cache.set(t, c); return c.lo > 4; };
    const hits = [...new Set(lows.filter(o => o.strength >= 0.25 * top && rose(o.t)).map(o => Math.round((o.t - downbeat) / sx)))].filter(s => s >= 0 && s < nBars * 16).sort((a, b) => a - b);
    const rootMidi = 24 + keyTonic, perBar = []; for (let b = 0; b < nBars; b++) perBar.push([]);
    let prevNote = null;
    hits.forEach((step, i) => { const t = downbeat + step * sx, R = span(t + 0.01, t + 0.07).filter(q => q.m).map(q => q.m).sort((a, b) => a - b);
      if (R.length < 3) return; const med = R[R.length >> 1]; if (R[R.length - 1] - R[0] > 1.5) return;
      // the same note heard again one step on (a second low onset from its own body or a kick's tail): it is that note, longer
      const bar0 = perBar[Math.floor(step / 16)], last = prevNote; if (last && last.n === snap(med) && step - last.step <= 1 && last.held) { last.note.l += 1; return; }
      const midi = snap(med), next = i + 1 < hits.length ? hits[i + 1] : step + 4; let l = 1;
      for (let s = step + 1; s < next; s++) { const ts = downbeat + s * sx, Q = span(ts, ts + sx); if (!Q.length || Q.filter(q => q.m && Math.abs(q.m - med) < 0.7).length < Q.length / 2) break; l++; }
      const note = { s: step % 16, l, n: midi, r: midi - rootMidi - 12 * Math.floor((midi - rootMidi) / 12), oct: Math.floor((midi - rootMidi) / 12), v: 0.9 }; bar0.push(note);
      const tEnd = downbeat + (step + 1) * sx, Q = span(tEnd, tEnd + sx * 0.5); prevNote = { n: midi, step, note, held: Q.filter(q => q.m && Math.abs(q.m - med) < 0.7).length >= Q.length / 2 }; });
    const tally = new Map(); perBar.forEach((b, i) => { if (!b.length) return; const k = b.map(n => n.s + ':' + n.n).join(','); const t = tally.get(k) || { n: 0, i }; t.n++; tally.set(k, t); });
    let best = null; tally.forEach(t => { if (!best || t.n > best.n) best = t; });
    return { perBar, pattern: best ? perBar[best.i] : [], repeats: best ? best.n : 0, notes: perBar.reduce((a, b) => a + b.length, 0) };
  }
  // the bar line moved by some beats (½ fixes a beat read half a beat late), the drums placed again on the new grid
  function shift(r, beats) {
    const d = r.downbeat + beats * r.period, s = Object.assign({}, r, { downbeat: d < 0 ? d + 4 * r.period : d });
    s.drums = drumsOn(MP(), r.samples.x, r.samples.sr, r.onsets, s.downbeat, r.period, r.bars, r.samples.cache);
    s.bass = bassLine(MP(), r.samples.x, r.samples.sr, r.onsets, s.downbeat, r.period, r.bars, r.tonic, r.mode, r.samples.cache); Object.defineProperty(s, 'samples', { value: r.samples }); return s;
  }
  // the drums as a Pattern Library pattern (Patterns › Imported), the length of the repeating bar
  function drumPattern(r, name) {
    return { id: 'imported-drums-' + Math.round(r.bpm) + '-' + sig(r.drums.pattern).length, name: (name || 'Imported') + ' · drums', type: 'drums', genre: 'imported', genreLabel: 'Imported',
      bpm: Math.round(r.bpm * 100) / 100, bars: 1, tool: 'eravos.pads', scale: r.mode, drums: true, notes: r.drums.pattern.map(n => Object.assign({}, n)), source: 'import' };
  }
  function bassPattern(r, name) {
    return { id: 'imported-bass-' + Math.round(r.bpm) + '-' + r.bass.pattern.length, name: (name || 'Imported') + ' · bass', type: 'bass', genre: 'imported', genreLabel: 'Imported',
      bpm: Math.round(r.bpm * 100) / 100, bars: 1, tool: 'eravos.ripple', scale: r.mode, notes: r.bass.pattern.map(n => ({ s: n.s, l: n.l, r: n.r + 12 * n.oct, v: n.v })), source: 'import' };
  }
  const SongImport = { analyse, shift, drumPattern, bassPattern, KICK, SNARE, HAT };
  global.SongImport = SongImport;
  if (typeof module !== 'undefined' && module.exports) module.exports = SongImport;
})(typeof window !== 'undefined' ? window : globalThis);
