// node tests/song-import.test.mjs — Song Import SI1 + SI2 (specs/eravos.song-import.spec; his words 2026-11-28 / 29: "Can we make the canvas import a
// song and open the relevant tools to make it?" · "keep building the import"). A recording made here with known truth → the tempo, the key, the drums.
import { createRequire } from 'module'; const SI = createRequire(import.meta.url)('../tools/music/data/song-import.js');
let n = 0; const ok = (c, m) => { n++; if (!c) { console.error('FAIL: ' + m); process.exit(1); } };
const SR = 44100;
let seed = 11; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff * 2 - 1; };
const add = (x, t, len, f) => { const s = Math.round(t * SR); for (let i = 0; i < len && s + i < x.length; i++) x[s + i] += f(i); };
// the drums: a kick with a click, a snare (noise and a body), a hat (noise high-passed steeply)
const kick = (x, t, a = 0.9) => add(x, t, 9000, i => a * (Math.exp(-i / 2500) * Math.sin(2 * Math.PI * (48 * i / SR + 2.2 * (1 - Math.exp(-i / 300)))) + (i < 60 ? 0.6 * rnd() * (1 - i / 60) : 0)));
const snare = (x, t, a = 0.6) => add(x, t, 7000, i => a * Math.exp(-i / 1800) * (0.75 * rnd() + 0.35 * Math.sin(2 * Math.PI * 185 * i / SR)));
const hat = (x, t, a = 0.18) => { let p = 0, q = 0, r = 0; add(x, t, 1800, i => { const w = rnd(), y = w - 3 * p + 3 * q - r; r = q; q = p; p = w; return a * Math.exp(-i / 350) * y / 8; }); };
// two-step at 140: kick on 1 and the "and" of 3 (steps 0, 10), snare on 3 (step 8), hats on the eighths; then a breakbeat
function track(bpm, t0, bars, pat) { const sx = 60 / bpm / 4, x = new Float32Array(Math.ceil((t0 + bars * 16 * sx + 1) * SR));
  for (let b = 0; b < bars; b++) { const P = pat(b); P.k.forEach(s => kick(x, t0 + (b * 16 + s) * sx)); P.s.forEach(s => snare(x, t0 + (b * 16 + s) * sx)); P.h.forEach(s => hat(x, t0 + (b * 16 + s) * sx)); }
  return x; }
const EIGHTHS = [0, 2, 4, 6, 8, 10, 12, 14], TWO = { k: [0, 10], s: [8], h: EIGHTHS }, BREAK = { k: [0, 6, 10], s: [4, 12], h: EIGHTHS };
const set = (notes, n) => notes.filter(x => x.n === n).map(x => x.s).join(' ');
{ const x = track(140, 0.25, 8, () => TWO), r = SI.analyse(x, SR);
  ok(Math.abs(r.bpm - 140) < 0.5, `two-step: ${r.bpm} BPM`); ok(Math.abs(r.downbeat - 0.25) < 0.02, `the bar starts on the first kick (${r.downbeat.toFixed(3)} s)`);
  const p = r.drums.pattern; ok(set(p, SI.KICK) === '0 10', `kicks ${set(p, SI.KICK)} (0 10)`); ok(set(p, SI.SNARE) === '8', `snare ${set(p, SI.SNARE)} (8)`);
  const hats = p.filter(x => x.n === SI.HAT).map(x => x.s); ok(hats.filter(s => EIGHTHS.includes(s)).length >= 6 && hats.every(s => EIGHTHS.includes(s)), `hats on the eighths (${hats.join(' ')})`);
  ok(r.drums.repeats >= 6, `the bar repeats (${r.drums.repeats} of 8)`);
  const lib = SI.drumPattern(r, 'Test'); ok(lib.type === 'drums' && lib.drums === true && lib.tool === 'eravos.pads' && lib.notes.length === p.length && lib.notes.every(x => x.l === 1 && x.v > 0 && x.v <= 1), 'a Pattern Library pattern for the Pads'); }
{ const x = track(140, 0.2, 8, (b) => b < 4 ? TWO : BREAK), r = SI.analyse(x, SR), bars = r.drums.perBar;
  ok(set(bars[5], SI.KICK) === '0 6 10' && set(bars[5], SI.SNARE) === '4 12', `the breakbeat bar: kicks ${set(bars[5], SI.KICK)}, snares ${set(bars[5], SI.SNARE)}`);
  ok(set(bars[1], SI.KICK) === '0 10' && set(bars[1], SI.SNARE) === '8', 'and the two-step bar before it'); }
// a read half a beat late is moved back with one shift; the key of a chord loop under the drums
{ const x = track(140, 0.25, 6, () => TWO), r = SI.analyse(x, SR), s = SI.shift(r, 0.5), back = SI.shift(s, -0.5);
  ok(Math.abs(back.downbeat - r.downbeat) < 1e-9 && set(back.drums.pattern, SI.KICK) === set(r.drums.pattern, SI.KICK), 'shift: ½ a beat on and back is the same reading');
  ok(set(s.drums.pattern, SI.KICK) !== set(r.drums.pattern, SI.KICK), 'shift moves the drums on the grid'); }
// SI3 the bass line: A1 · C2 · G1 · A1 a bar each on steps 0, 3, 6, 8, 11, 14, under the two-step drums — each note its pitch, in the key's root terms
{ const bpm = 140, sx = 60 / bpm / 4, t0 = 0.25, bars = 8, ROOTS = [33, 36, 31, 33], STEPS = [0, 3, 6, 8, 11, 14], x = track(bpm, t0, bars, () => TWO);
  for (let b = 0; b < bars; b++) STEPS.forEach(st => { const f = 440 * Math.pow(2, (ROOTS[b % 4] - 69) / 12), t = t0 + (b * 16 + st) * sx;
    add(x, t, Math.round(sx * 1.3 * SR), i => 0.35 * Math.min(1, i / 80) * Math.exp(-i / (SR * 0.25)) * (Math.sin(2 * Math.PI * f * i / SR) + 0.5 * Math.sin(4 * Math.PI * f * i / SR) + 0.25 * Math.sin(6 * Math.PI * f * i / SR))); });
  const r = SI.analyse(x, SR), all = r.bass.perBar.flat();
  ok(r.key === 'A' || r.key === 'C', `the key from the bass and drums: ${r.key} ${r.mode}`);
  ok(all.length >= bars * STEPS.length * 0.75, `${all.length} bass notes read of ${bars * STEPS.length}`);
  const right = r.bass.perBar.reduce((a, b, i) => a + b.filter(q => q.n === ROOTS[i % 4]).length, 0); ok(right >= all.length * 0.95, `${right} of ${all.length} on the pitch played in their bar`);
  // (3.261: a second note read 0.65–0.95 of a step into some notes — low onsets inside a decaying note; a note now needs its body to rise)
  const onPlayed = all.filter(q => STEPS.includes(q.s)).length; ok(onPlayed >= all.length * 0.8, `${onPlayed} of ${all.length} bass notes on a step that was played`);
  const bp = SI.bassPattern(r, 'Test'); ok(bp.type === 'bass' && bp.notes.length && bp.notes.every(q => Number.isInteger(q.r) && q.l >= 1), 'a Pattern Library bass pattern (semitones from the root)'); }
console.log(`song-import: ${n} checks pass`);
