// node docs/previews/scream.render.cjs <out dir> — screams from the vocal-tract component alone (3.266; nothing recorded, nothing shipped).
// screams from the vocal-tract component alone (node; nothing recorded): each take a list of moves over time
const fs = require('fs'), C = '/home/user/Eravos-Canvas/tools/music/components/', { VocalTract } = require(C + 'vocal-tract/vocal-tract.js');
const SR = 44100, OUT = process.argv[2], BPM = 140, SX = 60 / BPM / 4;
function wav(name, L) { let pk = 0; for (const x of L) pk = Math.max(pk, Math.abs(x)); const g = 0.89 / (pk || 1), n = L.length, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g)) * 32767), 44 + i * 2); fs.writeFileSync(`${OUT}/${name}.wav`, b); console.log(name, (n / SR).toFixed(1) + ' s'); }
// render: at each sample, o(t) gives the settings (set only when they change, every 64 samples), gate(t) the chop
function take(name, sec, o, gate) { const v = VocalTract(); v.set(o(0), SR); v.reset(); const L = new Float64Array(Math.round(sec * SR)); let g = 0;
  for (let i = 0; i < L.length; i++) { const t = i / SR; if (i % 64 === 0) v.set(o(t), SR); const want = gate ? gate(t) : 1; g += (want - g) * 0.02; L[i] = v.next() * g; } wav(name, L); }
const lerp = (a, b, x) => a + (b - a) * Math.max(0, Math.min(1, x));
// the glitch chop: on the 16ths at 140, stabs and gaps, a ratchet at the end of each bar
const chop = (t) => { const s = Math.floor(t / SX), k = s % 16, f = (t / SX) % 1; if (k >= 13) return (Math.floor(f * 4) % 2) ? 0 : 1; return [1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1][k] ? (f < 0.8 ? 1 : 0) : 0; };
// 1 the scream: it rises into the note, the vowel opening, strained and torn; its wobble tightening (vibrato 5 → 18 Hz)
take('1-scream', 3.2, (t) => ({ pitch: lerp(560, 880, t / 0.35), vowelA: 'AH', vowelB: 'EH', morph: lerp(0, 0.7, t / 2), tension: 0.9, breath: 0.35, rasp: 0.55, grit: 0.55, length: 0.92,
  vibRate: lerp(5, 18, t / 3), vibDepth: lerp(20, 70, t / 3), glide: 30, level: 0.9 }));
// 2 the scream, glitched: the same throat chopped on the grid, its wobble square and tightening — the Rumble kind
take('2-scream-glitch-wobble', 3.43, (t) => ({ pitch: 880 * (1 + 0.06 * Math.sign(Math.sin(2 * Math.PI * lerp(4, 22, t / 3.4) * t))), vowelA: 'AH', vowelB: 'OO', morph: 0.5 + 0.5 * Math.sign(Math.sin(2 * Math.PI * lerp(2, 9, t / 3.4) * t)),
  tension: 0.92, breath: 0.3, rasp: 0.6, grit: 0.65, length: 0.92, vibRate: 0, vibDepth: 0, glide: 6, level: 0.9 }), chop);
// 3 higher and thinner: a smaller tract, more torn
take('3-scream-high-torn', 3.2, (t) => ({ pitch: lerp(800, 1250, t / 0.3), vowelA: 'EH', vowelB: 'AE', morph: lerp(0, 1, t / 3), tension: 0.95, breath: 0.4, rasp: 0.75, grit: 0.8, length: 1.2,
  vibRate: lerp(8, 24, t / 3), vibDepth: 60, glide: 25, level: 0.9 }));
// 4 the same throat singing, clean — so you hear it is a voice
take('4-the-same-voice-singing', 3.2, (t) => ({ pitch: [220, 246.9, 261.6, 220][Math.min(3, Math.floor(t / 0.8))], vowelA: 'AH', vowelB: 'OO', morph: lerp(0, 1, t / 3.2), tension: 0.45, breath: 0.15, rasp: 0, grit: 0,
  length: 1, vibRate: 5.2, vibDepth: t % 0.8 > 0.35 ? 30 : 0, glide: 60, level: 0.9 }));
