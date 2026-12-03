/* eravos.component.vocal-tract 1.0.0 — a voice made from nothing: a throat (a glottal pulse) through a mouth (a formant tract), able to sing,
 * breathe, strain and scream. VL3 of the Voice Lab (specs/eravos.voice-lab.spec; CREATE first, his order 2026-11-26). His words (2026-11-29):
 * "I think it's a scream. The screech. In rumble. Like a high pitched screech with a glitchy wobble like sound." · "Voice lab next? Like need
 * that I feel like?" NEW code.
 *   the throat   a Rosenberg glottal pulse (rise, fall, closed), its derivative the excitation; Tension shortens the open phase and sharpens the
 *                closure (a pressed, bright voice; at 0 a soft, breathy one); Pitch in Hz, Vibrato (rate Hz, depth cents), Glide (ms)
 *   the air      Breath: noise riding each cycle (aspiration, high-passed), louder while the folds are open
 *   the tearing  Rasp — a scream's roughness: jitter (the period wanders, ± 8 % at 1), shimmer (each cycle's loudness, ± 40 %), and every
 *                other cycle weakened (the period doubles: a ghost an octave under the voice — the scream's growl)
 *   the mouth    five resonances in parallel: F1–F3 and their gains from filter-formant's one vowel table (never copied), F4 3.3 kHz and F5
 *                3.75 kHz fixed; Vowel A → Vowel B by Morph (0…1); Length scales every formant (0.7 a long, deep tract … 1.4 a small one);
 *                the formants glide to a new vowel over Glide
 *   the lips     the sound radiates from the mouth: +6 dB an octave (a first difference), more of it as Tension rises
 *   the grit     Grit: a soft clip after the mouth (0 clean … 1 torn); Level
 *   MusicParts.VocalTract(VOWELS?) → { set({ pitch, vowelA, vowelB, morph, tension, breath, rasp, vibRate, vibDepth, length, grit, glide, level },
 *     sr), next() → one sample, mouth(x) → any sample through the mouth alone, reset(), seed(n) } — allocation-free after it is made; self-contained (stringified into worklets with the table).
 * A component imports no tool. */
(function (root) {
  'use strict';
  const VT_DEFAULTS = { pitch: 220, vowelA: 'AH', vowelB: 'AH', morph: 0, tension: 0.5, breath: 0.1, rasp: 0, vibRate: 5, vibDepth: 0, length: 1, grit: 0, glide: 40, level: 0.8 };
  const BW = [80, 90, 120, 150, 200], F45 = [3300, 3750], G45 = [-20, -26];
  function VocalTract(VOWELS) {
    VOWELS = VOWELS || (root.MusicParts && root.MusicParts.VOWELS) || (typeof require === 'function' ? require('../filter-formant/filter-formant.js').VOWELS : {});
    let sr = 48000; const s = Object.assign({}, VT_DEFAULTS);
    // resonators: y = b0·x − a1·y1 − a2·y2 (a two-pole band, 0 dB at its peak), per formant; their targets glide
    const fT = new Float64Array(5), fC = new Float64Array(5), gT = new Float64Array(5), gC = new Float64Array(5), y1 = new Float64Array(5), y2 = new Float64Array(5);
    let lipPrev = 0, ph = 0, f0 = 220, per = 1, amp = 1, odd = false, prevFlow = 0, hp = 0, lastN = 0, vibPh = 0, rnd = 12345, glideK = 0.001;
    const noise = () => { rnd = (rnd * 1103515245 + 12345) & 0x7fffffff; return rnd / 0x3fffffff - 1; };
    function targets() {
      const A = VOWELS[s.vowelA] || VOWELS.AH, B = VOWELS[s.vowelB] || A, m = Math.max(0, Math.min(1, s.morph)), L = Math.max(0.5, Math.min(1.6, s.length));
      for (let k = 0; k < 3; k++) { fT[k] = (A.f[k] + (B.f[k] - A.f[k]) * m) * L; gT[k] = Math.pow(10, (A.g[k] + (B.g[k] - A.g[k]) * m) / 20); }
      for (let k = 3; k < 5; k++) { fT[k] = F45[k - 3] * L; gT[k] = Math.pow(10, G45[k - 3] / 20); }
    }
    function set(o, rate) { if (rate) sr = rate; Object.keys(o || {}).forEach(k => { if (k in s) s[k] = o[k]; });
      glideK = 1 - Math.exp(-1 / Math.max(1, s.glide * 0.001 * sr)); targets(); }
    function reset() { lipPrev = 0; ph = 0; f0 = s.pitch; per = 1; amp = 1; odd = false; prevFlow = 0; hp = 0; lastN = 0; vibPh = 0; y1.fill(0); y2.fill(0); targets(); for (let k = 0; k < 5; k++) { fC[k] = fT[k]; gC[k] = gT[k]; } }
    const seed = (n) => { rnd = (n >>> 0) || 1; };
    // the glottal flow over one cycle (0…1 of the period): Rosenberg — rises over tp, falls over tn, closed after
    // Tension also sharpens the closure (a shorter fall): an abrupt closure is where a voice's edge comes from
    function flow(p, oq, ten) { const tp = oq * (0.6 + 0.25 * ten), tn = oq - tp; if (p < tp) return 0.5 * (1 - Math.cos(Math.PI * p / tp)); if (p < oq) return Math.cos(0.5 * Math.PI * (p - tp) / tn); return 0; }
    // the mouth: five resonances in parallel, their frequencies and gains gliding (also on its own: mouth(x), for any sound through it)
    function mouth(x) { let y = 0;
      for (let k = 0; k < 5; k++) { fC[k] += (fT[k] - fC[k]) * glideK; gC[k] += (gT[k] - gC[k]) * glideK;
        const f = Math.min(fC[k], sr * 0.45), r = Math.exp(-Math.PI * BW[k] / sr), c = 2 * r * Math.cos(2 * Math.PI * f / sr), b0 = (1 - r * r) * 0.5;
        const v = b0 * x + c * y1[k] - r * r * y2[k]; y2[k] = y1[k]; y1[k] = Math.abs(v) < 1e-20 ? 0 : v; y += v * gC[k]; }
      return y; }
    function next() {
      // the pitch: glide, vibrato, and the rasp's jitter (a new period's length chosen at each cycle's start)
      f0 += (s.pitch - f0) * glideK; vibPh += s.vibRate / sr; if (vibPh >= 1) vibPh -= 1;
      const fInst = f0 * Math.pow(2, s.vibDepth * Math.sin(2 * Math.PI * vibPh) / 1200) * per;
      ph += fInst / sr;
      if (ph >= 1) { ph -= 1; odd = !odd; const r = Math.max(0, Math.min(1, s.rasp));
        per = 1 + r * 0.08 * noise(); amp = (1 + r * 0.4 * noise()) * (odd ? 1 - 0.75 * r : 1); }
      const oq = 0.8 - 0.5 * Math.max(0, Math.min(1, s.tension)), fl = flow(ph, oq, Math.max(0, Math.min(1, s.tension))) * amp, d = (fl - prevFlow) * sr / Math.max(40, fInst) * 0.15; prevFlow = fl;
      // the air: noise, high-passed (one pole), stronger while the folds are open
      const nz = noise(); hp = 0.85 * hp + 0.15 * nz; const asp = (nz - hp) * s.breath * (0.25 + fl) * 1.6;   // (0.6 gave full breath only ×2.3 noise between the harmonics: barely airy — measured)
      const x = d * (0.4 + 0.6 * s.tension) + asp + 0.15 * (1 - s.tension) * (fl - 0.3) * 0.5;
      let y = mouth(x);
      // the lips: the sound radiates (+6 dB an octave, a first difference) — without it the voice was ~40 dB down at 2 kHz (measured)
      const lip = y - lipPrev; lipPrev = y; y = y * 0.35 + lip * (2.5 + 2.5 * s.tension);
      // and the loudness kept even across Tension (pressing brightens it; it should not make it 14× louder — measured)
      { const t = Math.max(0, Math.min(1, s.tension)); y *= 1.2 / (0.3 + 4 * t * t); }
      // the grit, the level
      const g = Math.max(0, Math.min(1, s.grit)); if (g > 0) { const k = 1 + 12 * g; y = Math.tanh(y * k) / Math.tanh(k) * (1 + g); }
      return y * s.level;
    }
    reset();
    return { set, next, mouth, reset, seed, get f0() { return f0; }, get formants() { return Array.from(fC); } };
  }
  // the kernel as text for a worklet: the factory with its constants (a stringified function loses what it closes over)
  const VT_SRC = () => `const VT_DEFAULTS = ${JSON.stringify(VT_DEFAULTS)}, BW = ${JSON.stringify(BW)}, F45 = ${JSON.stringify(F45)}, G45 = ${JSON.stringify(G45)}, root = {};\nconst VocalTract = ${VocalTract.toString()};`;
  root.MusicParts = root.MusicParts || {};
  Object.assign(root.MusicParts, { VocalTract, VT_DEFAULTS, VT_SRC });
  if (typeof module !== 'undefined' && module.exports) module.exports = { VocalTract, VT_DEFAULTS, VT_SRC };
})(typeof window !== 'undefined' ? window : globalThis);
