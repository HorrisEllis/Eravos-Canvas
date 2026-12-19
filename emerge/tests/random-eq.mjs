import { createRequire } from 'module'; import fs from 'fs'; const require = createRequire(import.meta.url); const ROOT = new URL('../../', import.meta.url).pathname;
const { Random, RANDOM_PARAMS } = require(ROOT + 'tools/music/components/random-source/random-source.js');
const cases = [{ rate: 37, smooth: 0, dist: 0, seed: 7, density: 30 }, { rate: 5, smooth: 1, dist: 0, seed: 99 }, { rate: 50, smooth: 0.5, dist: 1, seed: 3 },
  { rate: 80, smooth: 0, dist: 2, a: 0.6, b: 3, seed: 12 }, { rate: 20, smooth: 0.3, dist: 0, seed: 5, unipolar: 1, depth: 0.7, offset: 0.1, density: 200, eventLen: 0.001 }];
const names = ['uniform steps + gates', 'uniform, cosine glide (Waver)', 'gaussian, half glide', 'beta(0.6, 3)', 'unipolar, depth, offset, dense gates'];
cases.forEach((c, ci) => { const P = {}; RANDOM_PARAMS.forEach(d => { P[d.name] = [c[d.name] !== undefined ? c[d.name] : d.defaultValue]; });
  const k = Random(); k.setRate(8000); k.reset(1); const o0 = new Float64Array(3000), o1 = new Float64Array(3000); k.process([], [o0, o1], 3000, P);
  const eg = fs.readFileSync(process.argv[2] + '/c' + ci + '.txt', 'utf8').trim().split('\n').map(l => l.split(' ').map(Number));
  let same = 0, worst = 0, g = 0; for (let j = 0; j < 3000; j++) { const d = Math.abs(o0[j] - eg[j][0]); if (d === 0) same++; if (d > worst) worst = d; if (o1[j] === eg[j][1]) g++; }
  console.log(`${names[ci].padEnd(38)} values ${same}/3000 identical (worst ${worst.toExponential(2)}) · gates ${g}/3000`); });
