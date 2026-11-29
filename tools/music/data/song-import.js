/* ERAVOS Song Import (specs/eravos.song-import.spec) — window.SongImport. A recording in → what it is made of, as ERAVOS's own data.
 * His words (2026-11-26): "I want to be able to import a song and have Eravos open it with the needed tools to replicate it." · (2026-11-28)
 * "Can we make the canvas import a song and open the relevant tools to make it?" · (2026-11-29) "merge and release, then keep building the import"
 * Built from components (never re-implemented here): onset-detector, beat-tracker, key-detector (SI1, 3.259).
 *   SI1 tempo, the other octave, the beat grid (period, downbeat), key and mode, each with how sure
 *   SI2 the drums (3.260): every onset placed on the 16th grid from the downbeat — low → kick (36), mid with noise after it and no body → snare (37), high
 *       with air → hat (39) — what a hit is measured just after it (its body, its noise, its air) — velocity from its strength; per bar, and the bar that repeats most as THE
 *       pattern, in the Pattern Library's own shape ({ type: 'drums', drums: true, tool: 'eravos.pads', notes: [{ s, l, n, v }] })
 *       Honest limit: a bass hit is low too, so until the lines are read (SI3) a bass on the off-beats can read as kicks.
 *   the bar line: of the eight half-beat places, the one with the kick on 1 and the strong snares on the beat (alignedBy: beats moved)
 *   SongImport.analyse(samples, sampleRate, { bars? }) → { bpm, alt, tempoConf, period, downbeat, alignedBy, key, mode, keyConf, bars, drums: { perBar, pattern,
 *     repeats, counts } , onsets }   ·   SongImport.shift(result, beats) → the same result with the bar line moved (e.g. ½ a beat; T-113)
 * Pure data: no audio graph, no UI; works in the page (MusicParts) and in node (require). Nothing recorded is kept or shipped (no-toys). */
(function (global) {
  'use strict';
  const MP = () => global.MusicParts && global.MusicParts.OnsetDetector ? global.MusicParts : (typeof require === 'function' ? Object.assign({},
    require('../components/spectral-features/spectral-features.js'), require('../components/onset-detector/onset-detector.js'),
    require('../components/beat-tracker/beat-tracker.js'), require('../components/key-detector/key-detector.js')) : {});
  const KICK = 36, SNARE = 37, HAT = 39;
  const sig = (notes) => notes.map(n => n.n + '@' + n.s).sort().join(',');
  // what a hit is: how much each band ROSE at it — the 2048 samples just after (from 5 ms on) against the 2048 just before. Under 120 Hz
  // (a kick's body), 1.5–5 kHz (a snare's noise), over 7 kHz (a hat's air). A rise survives a dense mix where a band's share of the whole
  // does not (3.260: in the layers song the bass and the screech hid every snare's share; its rise still shows)
  function character(P, x, sr, t) {
    const at = (from) => { const f = P.SpectralFrames(); f.set({ size: 2048, hop: 2048 }, sr); const a = Math.round(from * sr); for (let i = 0; i < 2048; i++) f.push(x[a + i] || 0);
      return [f.band(40, 120), f.band(1500, 5000), f.band(7000, 16000)]; };
    const A = at(t + 0.005), B = at(t - 0.005 - 2048 / sr), rise = (i) => 10 * Math.log10((A[i] + 1e-10) / (B[i] + 1e-10));
    return { lo: rise(0), nz: rise(1), hi: rise(2) };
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
      const ch = charAt(c.t), snare = c.mid && ch.nz > 6 && ch.nz > ch.lo;
      if (c.low && ch.lo > 6 && !(snare && ch.lo < ch.nz - 6)) into.push({ s, l: 1, n: KICK, v: v(c.low) });
      if (snare) into.push({ s, l: 1, n: SNARE, v: v(c.mid) });
      else if (c.high && ch.hi > 6) into.push({ s, l: 1, n: HAT, v: v(c.high) }); });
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
    r.downbeat = best.d; r.alignedBy = best.k / 2; r.drums = best.dr; Object.defineProperty(r, 'samples', { value: { x, sr, cache } });   // kept off the data (not saved): shift() measures again
    return r;
  }
  // the bar line moved by some beats (½ fixes a beat read half a beat late), the drums placed again on the new grid
  function shift(r, beats) {
    const d = r.downbeat + beats * r.period, s = Object.assign({}, r, { downbeat: d < 0 ? d + 4 * r.period : d });
    s.drums = drumsOn(MP(), r.samples.x, r.samples.sr, r.onsets, s.downbeat, r.period, r.bars, r.samples.cache); Object.defineProperty(s, 'samples', { value: r.samples }); return s;
  }
  // the drums as a Pattern Library pattern (Patterns › Imported), the length of the repeating bar
  function drumPattern(r, name) {
    return { id: 'imported-drums-' + Math.round(r.bpm) + '-' + sig(r.drums.pattern).length, name: (name || 'Imported') + ' · drums', type: 'drums', genre: 'imported', genreLabel: 'Imported',
      bpm: Math.round(r.bpm * 100) / 100, bars: 1, tool: 'eravos.pads', scale: r.mode, drums: true, notes: r.drums.pattern.map(n => Object.assign({}, n)), source: 'import' };
  }
  const SongImport = { analyse, shift, drumPattern, KICK, SNARE, HAT };
  global.SongImport = SongImport;
  if (typeof module !== 'undefined' && module.exports) module.exports = SongImport;
})(typeof window !== 'undefined' ? window : globalThis);
