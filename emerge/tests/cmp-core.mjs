import { measure, compare, decode, SR, table } from '../../build/reference-compare.mjs';
for (const k of ['A', 'B']) {
  const v1 = measure(decode('v1-' + k + '.wav'), SR), eg = measure(decode('eg-' + k + '.wav'), SR), c = compare(eg, v1);
  console.log(`\nsetup ${k}\n` + table([['v1 (ERAVOS today, Web Audio)', v1], ['the Emerge core', eg]]).split('\n').slice(0, 3).join('\n'));
  console.log(`distance ${c.dist.toFixed(2)} (0 = the same; Rumble Wall I and II were 0.58 apart)${c.moves.length ? ' · ' + c.moves.join(' · ') : ''}`);
}
