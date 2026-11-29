// node tools/music/components/vocal-tract/vocal-tract.test.mjs — the made voice proves its numbers (VL3 of the Voice Lab; new code).
import { createRequire } from 'module'; const R = createRequire(import.meta.url), { VocalTract } = R('./vocal-tract.js'), { PitchTracker } = R('../pitch-tracker/pitch-tracker.js'), { VOWELS } = R('../filter-formant/filter-formant.js');
let n = 0; const ok = (c, m) => { n++; if (!c) { console.error('FAIL: ' + m); process.exit(1); } };
const SR = 48000, run = (o, sec) => { const v = VocalTract(); v.set(o, SR); v.reset(); const x = new Float64Array(Math.round(sec * SR)); for (let i = 0; i < x.length; i++) x[i] = v.next(); return x; };
const amp = (x, f, a, b) => { let re = 0, im = 0; for (let i = a; i < b; i++) { const w = 2 * Math.PI * f * i / SR; re += x[i] * Math.cos(w); im += x[i] * Math.sin(w); } return Math.hypot(re, im) / (b - a); };
// the mouth: each vowel's F1, F2, F3 (an impulse through the five resonances) within 3 % of the one vowel table
for (const V of ['AH', 'EE', 'OO', 'EH', 'IH', 'AE']) { const v = VocalTract(); v.set({ vowelA: V }, SR); v.reset(); const N = 8192, y = new Float64Array(N); for (let i = 0; i < N; i++) y[i] = v.mouth(i === 0 ? 1 : 0);
  VOWELS[V].f.forEach((F, k) => { let best = 0, bf = 0; for (let f = F * 0.85; f <= F * 1.15; f += 5) { const m = amp(y, f, 0, N); if (m > best) { best = m; bf = f; } }
    ok(Math.abs(bf - F) / F < 0.03, `${V} F${k + 1} ${bf.toFixed(0)} Hz (table ${F})`); }); }
// the pitch: what it sings is what it is asked, within 3 cents (the pitch tracker reads it)
for (const hz of [110, 220, 440, 880]) { const x = run({ pitch: hz, vowelA: 'AH', level: 1 }, 0.8), pt = PitchTracker(); pt.set({ max: 2000 }, SR); const r = [];
  for (const s of x) if (pt.push(s) && pt.voiced) r.push(pt.hz); r.sort((a, b) => a - b); const m = r[r.length >> 1]; ok(r.length > 20 && Math.abs(1200 * Math.log2(m / hz)) < 3, `sings ${hz} Hz: ${m && m.toFixed(2)}`); }
// rasp: the ghost an octave under (every other cycle weakened) appears with it, not without
{ const a = run({ pitch: 440, rasp: 0, level: 1 }, 1), b = run({ pitch: 440, rasp: 0.6, level: 1 }, 1), sub = (x) => amp(x, 220, SR / 4, SR) / amp(x, 440, SR / 4, SR);
  ok(sub(a) < 0.01 && sub(b) > 0.2, `rasp: the ghost at 220 Hz ${(20 * Math.log10(sub(a))).toFixed(0)} dB → ${(20 * Math.log10(sub(b))).toFixed(0)} dB against the note`); }
// tension: a pressed voice is brighter, a normal one sits where a voice does (2 kHz some 20–35 dB under the first harmonic); the loudness stays even
{ const rms = (x) => Math.sqrt(x.reduce((a, b) => a + b * b, 0) / x.length), d = (x, k) => 20 * Math.log10(amp(x, 200 * k, SR / 4, SR / 2) / amp(x, 200, SR / 4, SR / 2));
  const m = run({ pitch: 200, tension: 0.5 }, 0.6), lo = run({ pitch: 200, tension: 0.1 }, 0.6), hi = run({ pitch: 200, tension: 0.95 }, 0.6);
  ok(d(m, 10) > -35 && d(m, 10) < -18, `a normal voice: 2 kHz ${d(m, 10).toFixed(0)} dB under the first`);
  const L = [lo, m, hi].map(rms), spread = 20 * Math.log10(Math.max(...L) / Math.min(...L)); ok(spread < 9, `loudness across tension within ${spread.toFixed(1)} dB`); }
{ const hi = (x) => { let h = 0, t = 0; for (let f = 100; f < 6000; f += 100) { const m = amp(x, f, SR / 4, SR / 2); t += m * m; if (f > 2000) h += m * m; } return h / t; };
  const soft = hi(run({ pitch: 200, tension: 0.1 }, 0.6)), pressed = hi(run({ pitch: 200, tension: 0.95 }, 0.6)); ok(pressed > soft * 1.5, `tension: above 2 kHz ${(100 * soft).toFixed(1)} % → ${(100 * pressed).toFixed(1)} %`); }
// breath: noise between the harmonics
// (between two harmonics up where breath lives: it is high-passed and the lips lift it)
{ const gap = (x) => amp(x, 2310, SR / 4, SR) / amp(x, 220, SR / 4, SR); const a = gap(run({ pitch: 220, breath: 0 }, 1)), b = gap(run({ pitch: 220, breath: 0.8 }, 1)); ok(b > a * 3, `breath: noise between the harmonics at 2.3 kHz ×${(b / a).toFixed(1)}`); }
// morph and length move the formants; level 0 is silence; it stays bounded through any settings
{ const v = VocalTract(); v.set({ vowelA: 'AH', vowelB: 'EE', morph: 0.5, length: 1.2, glide: 1 }, SR); v.reset(); const F = v.formants;
  ok(Math.abs(F[1] - (1090 + 2290) / 2 * 1.2) < 2, `morph ½ and length 1.2: F2 ${F[1].toFixed(0)} Hz`); }
{ const x = run({ level: 0 }, 0.3); ok(x.every(s => s === 0), 'level 0: silence'); }
{ const v = VocalTract(); v.set({}, SR); v.reset(); let pk = 0, bad = false; const r = () => Math.random();
  for (let i = 0; i < SR * 8; i++) { if (i % 2400 === 0) v.set({ pitch: 60 + r() * 1500, tension: r(), breath: r(), rasp: r(), grit: r(), length: 0.6 + r(), morph: r(), vowelA: ['AH', 'EE', 'OO'][i % 3], vibDepth: r() * 100, vibRate: r() * 20, glide: r() * 100 }, SR);
    const y = v.next(); if (!isFinite(y)) bad = true; pk = Math.max(pk, Math.abs(y)); } ok(!bad && pk < 8, `8 s of any settings: finite, peak ${pk.toFixed(2)}`); }
console.log(`vocal-tract: ${n} checks pass`);
