import { createRequire } from 'module'; import fs from 'fs'; const require = createRequire(import.meta.url); const ROOT = new URL('../../', import.meta.url).pathname;
const { TubeSat } = require(ROOT + 'tools/music/components/saturator-tube/saturator-tube.js');
const signal = (n, ch) => { const s = new Float64Array(n); let seed = 11 + ch; for (let i = 0; i < n; i++) { seed = (seed * 1103515245 + 12345) % 2147483648;
  const saw = ((i * (3 + ch)) % 200) / 100 - 1; s[i] = 1.2 * saw * 0.8 + (Math.floor(seed / 65536) % 2001 - 1000) / 4000; } return s; };
const n = 2048, ins = [signal(n, 0), signal(n, 1)], sweep = new Float64Array(n).map((_, i) => 24 * i / n);
const cases = [{ drive: sweep, bias: [0.4], tone: [0], out: [0], mix: [1] }, { drive: [9], bias: [1], tone: [0.5], out: [-3], mix: [0.7] }, { drive: [3], bias: [0], tone: [-0.8], out: [2], mix: [1] }];
const js = []; for (const c of cases) { const k = TubeSat(); k.setRate(48000); k.reset(); const outs = [new Float64Array(n), new Float64Array(n)]; k.process(ins, outs, n, c); for (const o of outs) js.push(...o); }
const eg = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n').map(Number);
let worst = 0, exact = 0, rms = 0; js.forEach((v, i) => { const d = Math.abs(v - eg[i]); if (d > worst) worst = d; if (d === 0) exact++; rms += v * v; });
console.log(`tube: ${js.length} samples · exact ${exact} · worst difference ${worst.toExponential(2)} (${(20 * Math.log10(worst / Math.sqrt(rms / js.length) + 1e-300)).toFixed(1)} dB re the signal)`);
