// node build/reference-compare.test.mjs — the reference compare measures what it says (known signals, no files).
import { measure, compare, SR } from './reference-compare.mjs';
let n = 0; const ok = (c, m) => { n++; if (!c) { console.error('FAIL: ' + m); process.exit(1); } };
const sig = (fn, sec = 3) => { const x = new Float32Array(SR * sec); for (let i = 0; i < x.length; i++) x[i] = fn(i / SR, i); return x; };
let s = 1; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 * 2 - 1; };
const sub = sig(t => 0.5 * Math.sin(2 * Math.PI * 45 * t)), mid = sig(t => 0.5 * Math.sin(2 * Math.PI * 700 * t));
const a = measure(sub, SR), b = measure(mid, SR);
ok(a.bands[0] > -1, '45 Hz: its energy in 20–60 Hz (' + a.bands[0].toFixed(2) + ' dB of the whole)'); ok(b.bands[4] > -1, '700 Hz: in 500–1000 Hz');
ok(Math.abs(a.centroid - 45) < 6, 'centre ~45 Hz (' + a.centroid.toFixed(1) + ')'); ok(Math.abs(b.centroid - 700) < 20, 'centre ~700 Hz');
ok(compare(a, a).dist < 1e-9, 'the same → distance 0'); ok(compare(b, a).dist > 1, 'a sub and a mid tone far apart (' + compare(b, a).dist.toFixed(2) + ')');
ok(compare(b, a).moves.some(m => /more sub/.test(m)), 'the mid tone is told: more sub');
// crest: a sine is ~3 dB; noise with rare spikes is high
const spiky = sig((t, i) => (i % 9600 === 0 ? 0.9 : 0.02 * rnd())); ok(Math.abs(a.crest - 3.01) < 0.1, 'a sine’s crest 3 dB (' + a.crest.toFixed(2) + ')'); ok(measure(spiky, SR).crest > 20, 'spikes: a high crest');
// movement: a steady tone barely moves; a tone that jumps every 50 ms moves
const jump = sig((t) => 0.5 * Math.sin(2 * Math.PI * (Math.floor(t * 20) % 2 ? 300 : 1200) * t));
ok(measure(jump, SR).movement > a.movement + 0.3, 'jumping moves more (' + measure(jump, SR).movement.toFixed(3) + ' vs ' + a.movement.toFixed(3) + ')');
// the pulse: a tone gated on 1/16 at 140 (9.33 Hz) and on 1/32 (18.67 Hz)
const gate = (hz) => sig((t) => (((t * hz) % 1) < 0.5 ? 1 : 0) * 0.5 * Math.sin(2 * Math.PI * 60 * t)), g16 = measure(gate(140 / 15), SR), g32 = measure(gate(280 / 15), SR);
ok(Math.abs(g16.pulse - 9.333) < 0.1, '1/16 at 140: pulse ' + g16.pulse.toFixed(2)); ok(Math.abs(g32.pulse - 18.667) < 0.1, '1/32: pulse ' + g32.pulse.toFixed(2));
ok(g16.pulseDepth > 0.9 && a.pulseDepth < 0.1, 'gated: deep (' + g16.pulseDepth.toFixed(2) + '); a steady tone: none (' + a.pulseDepth.toFixed(2) + ')');
ok(compare(g16, g32).dist > 0.25, '1/16 and 1/32 apart (' + compare(g16, g32).dist.toFixed(2) + ')');
console.log(`reference-compare ${n} checks pass`);
