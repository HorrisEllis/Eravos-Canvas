// node docs/previews/layered-songs.render.mjs [song id] [organism:index to solo, or -] ['organism:index={json settings}'] [tag] · SWAP='part={json}' swaps a part's tool for one render;
// WAVs to docs/previews/examples/layered-songs (git-ignored: no-toys). Prints faults, clipping and loudness by section.
import fs from 'fs'; fs.mkdirSync('/home/user/Eravos-Canvas/docs/previews/examples/layered-songs', { recursive: true }); import { chromium } from '/home/user/Eravos-Canvas/host/driver/glass.js';
const ROOT = '/home/user/Eravos-Canvas', OUT = ROOT + '/docs/previews/examples/layered-songs', only = process.argv[2], solo = process.argv[3] === '-' ? '' : (process.argv[3] || ''), tweak = process.argv[4] || '', tag = process.argv[5] || '';
const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=4096'] }); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.ERAVOS_CATALOG_ALL = true; });
await p.goto('file://' + ROOT + '/tests/run.html?auto=0'); await p.waitForFunction(() => window.LayeredSongbook && window.Recipes && window.Kernel, null, { timeout: 90000 });
const songs = await p.evaluate(() => Songbook.all({ same: true }).filter(s => LayeredSongbook.songs.includes(s.id)).map(s => ({ id: s.id, title: s.title, genre: s.genre, seed: s.seed })));
for (const s of songs) { if (only && s.id !== only) continue; const t0 = Date.now();
  const swap = process.env.SWAP || '';
  const r = await p.evaluate(async ([s, solo, tweak, swap]) => {
    const rec = Recipes.get('eravos.recipe.engine.' + s.genre); rec._pinned = s.seed; const st = SongEngine.generate(s.genre, s.seed), bpm = st.find(x => x.op === 'bpm').bpm, barSec = 240 / bpm;
    const marks = st.filter(x => x.topic === 'marker_edit').map(x => x.payload), G = SongEngine.genres().find(g => g.id === s.genre), bars = G.form.reduce((a, f) => a + f.bars, 0);
    const SR = 32000, sec = bars * barSec + 2.5, ctx = new OfflineAudioContext(2, Math.ceil(SR * sec), SR), K = Kernel.create({ ctx, quiet: true, syncIR: true }), T = MasterTransport.create(K, { offline: true, bpm }); T.boot();
    // SWAP='part={json}': a part's tool swapped for this render only (the song's own data put back after)
    let undo = null; if (swap) { const [part, json] = [swap.slice(0, swap.indexOf('=')), swap.slice(swap.indexOf('=') + 1)], G0 = SongEngine.genres().find(g => g.id === s.genre), was = G0.parts[part]; G0.parts[part] = Object.assign({}, was, JSON.parse(json)); undo = () => { G0.parts[part] = was; }; }
    const n0 = K.faults.list().length; await Recipes.run(rec.id, { K, headless: true, clear: true }); if (undo) undo();
    if (tweak) { const [who, json] = tweak.split('='), [org, idx] = who.split(':'), e = K.registry.byOrganism('eravos.' + org)[+idx || 0], c = OrganismFactory.handle(e.instance_id).ctx; Object.entries(JSON.parse(json)).forEach(([k, v]) => c.params.set(k, v)); }
    // solo: 'organism:index' — the master muted, that tool's own output straight to the speakers
    if (solo) { const [org, idx] = solo.split(':'), e = K.registry.byOrganism('eravos.' + org)[+idx || 0]; K.audio.chain.out.gain.value = 0;
      K.audio.ports(e.instance_id).find(x => x.kind === 'audio' && x.direction === 'out' && !x.internal).node.connect(ctx.destination); window.__soloPk = 1; }
    const sd = barSec / 16; for (let k = 0; k < bars * 16; k++) { const t = 0.1 + k * sd; ctx.suspend(Math.max(0, Math.floor((t - 0.04) * SR / 128) * 128 / SR)).then(() => { setTimeout(() => { T.renderTicks(k, k + 1, t); setTimeout(() => ctx.resume(), 4); }, 4); }).catch(() => {}); }   // 3.270: what the last stretch scheduled (automation's knob:live lands on an 'ended' event) is in before the step reads it, and a worklet's messages (Glitch's events) land before the render passes them — the same song, the same render
    const buf = await ctx.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length;
    let pk = 0, clip = 0; for (let i = 0; i < n; i++) { const a = Math.max(Math.abs(L[i]), Math.abs(R[i])); pk = Math.max(pk, a); if (a > 0.98) clip++; }
    // per section: loudness and the share under 100 Hz
    let bar = 0; const secs = G.form.map(f => { const a = Math.floor((0.1 + bar * barSec) * SR), e = Math.floor((0.1 + (bar + f.bars) * barSec) * SR); bar += f.bars; let q = 0; for (let i = a; i < e && i < n; i++) q += L[i] * L[i]; return f.name + ' ' + (10 * Math.log10(q / Math.max(1, e - a) + 1e-12)).toFixed(1); });
    const g = 0.89 / Math.max(1e-6, pk), ab = new ArrayBuffer(44 + n * 4), v = new DataView(ab), w = (o, s2) => [...s2].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i] * g)) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i] * g)) * 32767, true); }
    let b64 = ''; const u = new Uint8Array(ab); for (let i = 0; i < u.length; i += 0x8000) b64 += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return { b64: btoa(b64), rawPeak: pk, bpm, bars, sec: sec.toFixed(0), peak: pk.toFixed(2), clip: (100 * clip / n).toFixed(3), secs, faults: K.faults.list().slice(n0).map(f => (f.fault_class || f.code) + ' ' + (f.message || JSON.stringify(f)).slice(0, 140)).slice(0, 6) };
  }, [s, solo, tweak, swap]);
  fs.writeFileSync(`${OUT}/${s.title.replace(/\s+/g, '-')}${solo ? '-' + solo.replace(':', '') : ''}${tag ? '-' + tag : ''}.wav`, Buffer.from(r.b64, 'base64'));
  console.log(`${s.title}${solo ? " solo " + solo : ""}: raw peak ${(+r.rawPeak).toFixed(3)} · ${r.bpm} BPM, ${r.bars} bars, ${r.sec} s · peak ${r.peak} · clipping ${r.clip} % · ${((Date.now() - t0) / 1000).toFixed(0)} s to render\n  ${r.secs.join(' · ')}\n  faults: ${r.faults.join(' | ') || 'none'}`); }
console.log('page errors:', errs.slice(0, 4).join(' | ') || 'none'); await b.close();
