import { createRequire } from 'module'; import fs from 'fs'; const require = createRequire(import.meta.url); const ROOT = new URL('../../', import.meta.url).pathname;
const { UnisonStack } = require(ROOT + 'tools/music/components/unison-stack/unison-stack.js'); const US = UnisonStack();
const cases = [[2, 0, 2, 0.7, 0.5, 2, 7, 1], [3, 0, 2, 0.6, 0.5, 2, 7, 1.6], [7, 0.4, 2, 1, 0.8, 2, 7, 6], [5, 0.9, 1, 0.3, 0.2, 1, 0, 0], [16, 1, 0, 0.5, 0.5, 0, 0, 12], [1, 0.5, 2, 1, 0.5, 2, 99, 3]];
const eg = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n').map(l => l.split(' ').map(Number)); let row = 0, worst = 0, same = 0, tot = 0, phaseSame = 0, phases = 0;
for (const c of cases) { const L = US.layout(...c); for (let i = 0; i < 16; i++, row++) { const js = [L.count, L.cents[i], L.offsetHz[i], L.pan[i], L.gain[i], L.gainL[i], L.gainR[i], L.phase[i]];
  js.forEach((v, k) => { const d = Math.abs(v - eg[row][k]); tot++; if (d === 0) same++; if (d > worst) worst = d; if (k === 7 && i < L.count) { phases++; if (d === 0) phaseSame++; } }); } }
console.log(`unison-stack: ${same}/${tot} numbers identical, worst difference ${worst.toExponential(2)} · seeded phases ${phaseSame}/${phases} identical`);
