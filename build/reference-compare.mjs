#!/usr/bin/env node
/* Reference compare — an ERAVOS render beside a reference (a record, an Ableton export), measured the same way, and which way to move.
 * His words (2026-11-29): "can you use null renderer for eravos and ableton.?" · "doesn't sound like rumble at all" · "use the null renderer."
 * The null render subtracts two renders of the SAME thing (tests/null-render.mjs): it can only say "identical" or not. Two different
 * recordings need what each IS measured instead — this is the measuring floor of the planned Reference Match tool
 * (tools/music/planned/reference-match.spec; its face is his to approve first). Spectra by the spectral-features component (never copied).
 *   node build/reference-compare.mjs <ours.wav|.mp3|.mp4> <ref.wav|...> [--ours from-to] [--ref from-to] [--json]
 *     e.g.  --ref 116-130  (seconds)   Any format ffmpeg reads; decoded to 48 kHz mono in a temp folder (nothing kept).
 * What is measured (each section): the share of energy in nine bands (dB of the whole), the spectral centre (Hz), movement (how much the
 * spectrum changes frame to frame, 0…√2), crest (peak over RMS, dB: low = squashed into a wall), loudness (RMS dB), and the pulse: the
 * rate the loudness beats at most strongly (1–40 Hz, 20 ms windows every 5 ms; 9.33 Hz = 1/16 at 140) and how deep it dips ((p90 − p10) / p90).
 * The distance: each feature's difference over a scale (6 dB a band, an octave of centre, 0.1 movement, 3 dB crest), averaged and
 * square-rooted — 0 the same; about 1 as different as a typical feature step. Exit 0 always (it measures; it decides nothing). */
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url), ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { SpectralFrames } = require(path.join(ROOT, 'tools/music/components/spectral-features/spectral-features.js'));

export const BANDS = [[20, 60], [60, 120], [120, 250], [250, 500], [500, 1000], [1000, 2000], [2000, 4000], [4000, 8000], [8000, 16000]];
export const SR = 48000;

// the measure, from mono samples (Float32Array) — exported so a test can feed it known signals
export function measure(x, sr) {
  const F = SpectralFrames(); F.set({ size: 4096, hop: 2048 }, sr);
  const acc = new Float64Array(BANDS.length); let tot = 0, cen = 0, frames = 0, move = 0, prev = null;
  for (let i = 0; i < x.length; i++) {
    if (!F.push(x[i])) continue;
    const m = F.mag, bh = F.binHz; let e = 0; const p = new Float64Array(m.length);
    for (let k = 1; k < m.length; k++) { p[k] = m[k] * m[k]; e += p[k]; }
    if (e <= 1e-12) continue;
    BANDS.forEach(([lo, hi], b) => { for (let k = Math.ceil(lo / bh); k < Math.min(m.length, hi / bh); k++) acc[b] += p[k]; });
    for (let k = 1; k < m.length; k++) cen += p[k] * k * bh; tot += e;
    // movement: the distance between this frame's spectrum shape and the last (each scaled to sum 1)
    if (prev) { let d = 0; for (let k = 1; k < m.length; k++) { const a = p[k] / e - prev[k]; d += a * a; } move += Math.sqrt(d); }
    for (let k = 1; k < m.length; k++) p[k] /= e; prev = p; frames++;
  }
  let pk = 0, q = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > pk) pk = a; q += x[i] * x[i]; }
  const rms = Math.sqrt(q / Math.max(1, x.length));
  // the pulse: the loudness in 5 ms windows, its strongest rate (a direct Fourier sum over 1–40 Hz in 0.05 Hz steps) and its depth
  // 20 ms windows (longer than a low note's wave, so a steady sub reads steady) every 5 ms, from a running sum
  const w = Math.round(sr * 0.02), hop = Math.round(sr * 0.005), cs = new Float64Array(x.length + 1); for (let i = 0; i < x.length; i++) cs[i + 1] = cs[i] + x[i] * x[i];
  const env = []; for (let i = 0; i + w <= x.length; i += hop) env.push(Math.sqrt((cs[i + w] - cs[i]) / w));
  const mean = env.reduce((a, b) => a + b, 0) / Math.max(1, env.length), fs = 1 / 0.005; let best = 0, rate = 0;
  for (let hz = 1; hz <= 40; hz += 0.05) { let re = 0, im = 0; for (let k = 0; k < env.length; k++) { const a = 2 * Math.PI * hz * k / fs, v = env[k] - mean; re += v * Math.cos(a); im += v * Math.sin(a); } const pw = Math.hypot(re, im); if (pw > best) { best = pw; rate = hz; } }
  const so = env.slice().sort((a, b) => a - b), pc = (f) => so[Math.min(so.length - 1, Math.floor(f * so.length))] || 0, depth = pc(0.9) > 0 ? (pc(0.9) - pc(0.1)) / pc(0.9) : 0;
  return { bands: Array.from(acc, a => 10 * Math.log10(a / Math.max(1e-30, tot) + 1e-12)), centroid: cen / Math.max(1e-30, tot),
    movement: frames > 1 ? move / (frames - 1) : 0, crest: 20 * Math.log10(pk / Math.max(1e-12, rms)), loudness: 20 * Math.log10(rms + 1e-12), pulse: rate, pulseDepth: depth };
}

// how far apart two measures are, and the moves that would bring `ours` toward `ref`
export function compare(ours, ref) {
  const terms = [];
  ours.bands.forEach((b, i) => terms.push(((b - ref.bands[i]) / 6) ** 2));
  terms.push(Math.log2(Math.max(1, ours.centroid) / Math.max(1, ref.centroid)) ** 2);
  terms.push(((ours.movement - ref.movement) / 0.1) ** 2); terms.push(((ours.crest - ref.crest) / 3) ** 2);
  // the pulse counts as much as the rest of the rhythm can: its rate in octaves (1/16 against 1/32 = 1), its depth in fifths
  terms.push(Math.log2(Math.max(0.5, ours.pulse) / Math.max(0.5, ref.pulse)) ** 2); terms.push(((ours.pulseDepth - ref.pulseDepth) / 0.2) ** 2);
  const dist = Math.sqrt(terms.reduce((a, b) => a + b, 0) / terms.length), moves = [];
  const low = (m) => 10 * Math.log10(10 ** (m.bands[0] / 10) + 10 ** (m.bands[1] / 10)), mid = (m) => 10 * Math.log10([2, 3, 4, 5].reduce((a, i) => a + 10 ** (m.bands[i] / 10), 0)), top = (m) => 10 * Math.log10([6, 7, 8].reduce((a, i) => a + 10 ** (m.bands[i] / 10), 0));
  const say = (name, d, more, less, tol) => { if (Math.abs(d) > tol) moves.push(`${name} ${d > 0 ? '+' : ''}${d.toFixed(1)} → ${d > 0 ? less : more}`); };
  say('below 120 Hz', low(ours) - low(ref), 'more sub', 'less sub', 1.5);
  say('120 Hz–2 kHz', mid(ours) - mid(ref), 'more body', 'less body (mids)', 1.5);
  say('above 2 kHz', top(ours) - top(ref), 'more top', 'less top', 1.5);
  say('crest dB', ours.crest - ref.crest, 'more dynamics', 'squash harder (compress / limit)', 1);
  say('movement', (ours.movement - ref.movement) * 10, 'more movement (it changes more, frame to frame)', 'less movement', 0.4);
  if (Math.abs(Math.log2(Math.max(0.5, ours.pulse) / Math.max(0.5, ref.pulse))) > 0.15) moves.push(`pulse ${ours.pulse.toFixed(2)} Hz, the reference ${ref.pulse.toFixed(2)} Hz → pulse at its rate`);
  say('pulse depth', (ours.pulseDepth - ref.pulseDepth) * 10, 'deeper pulse (it dips more between beats)', 'shallower pulse', 1);
  return { dist, moves };
}

export function decode(file, range) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'refcmp-')), out = path.join(tmp, 'a.f32');
  const args = ['-v', 'error', '-y']; if (range) { args.push('-ss', String(range[0]), '-to', String(range[1])); }
  args.push('-i', file, '-vn', '-ac', '1', '-ar', String(SR), '-f', 'f32le', out); execFileSync('ffmpeg', args);
  const b = fs.readFileSync(out); fs.rmSync(tmp, { recursive: true, force: true });
  return new Float32Array(b.buffer, b.byteOffset, b.length / 4);
}

export function table(rows) {
  const head = 'section'.padEnd(34) + BANDS.map(([lo]) => String(lo).padStart(6)).join('') + '  centre  move  crest  loud  pulse depth';
  return [head, ...rows.map(([n, m]) => n.slice(0, 33).padEnd(34) + m.bands.map(b => b.toFixed(1).padStart(6)).join('') + `${Math.round(m.centroid).toString().padStart(8)}${m.movement.toFixed(3).padStart(6)}${m.crest.toFixed(1).padStart(7)}${m.loudness.toFixed(1).padStart(6)}${m.pulse.toFixed(2).padStart(7)}${m.pulseDepth.toFixed(2).padStart(6)}`),
    '(bands: share of the energy, dB, by lower edge in Hz · centre Hz · move 0…1.41 · crest and loud dB · pulse Hz · depth 0…1)'].join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1].split('-').map(Number) : null; };
  const files = a.filter((x, i) => !x.startsWith('--') && !(i > 0 && a[i - 1].startsWith('--') && a[i - 1] !== '--json'));
  if (files.length < 2) { console.log('node build/reference-compare.mjs <ours> <ref> [--ours a-b] [--ref a-b] [--json]'); process.exit(0); }
  const O = measure(decode(files[0], opt('--ours')), SR), R = measure(decode(files[1], opt('--ref')), SR), c = compare(O, R);
  if (a.includes('--json')) console.log(JSON.stringify({ ours: O, ref: R, ...c }));
  else console.log(table([['ours: ' + path.basename(files[0]), O], ['ref: ' + path.basename(files[1]), R]]) + `\n\ndistance ${c.dist.toFixed(2)} (0 = the same)\n` + (c.moves.length ? 'to move toward the reference:\n  ' + c.moves.join('\n  ') : 'nothing to move'));
}
