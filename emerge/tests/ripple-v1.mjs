// the same notes and settings through today's ERAVOS Ripple (v1, Web Audio, offline), written as WAVs beside the core's
import { chromium } from '../../host/driver/glass.js'; import fs from 'fs';
const b = await chromium.launch(); const p = await b.newPage(); await p.addInitScript(() => { window.ERAVOS_CATALOG_ALL = true; });
await p.goto('file://' + new URL('../../tests/run.html', import.meta.url).pathname + '?auto=0'); await p.waitForFunction(() => window.OrganismFactory && window.Kernel && window.MasterTransport, null, { timeout: 90000 });
const W = { wave: 'saw', voices: 3, beat: 6, width: 0.3, sub: 1, grind: 0.45, midOct: '+1', octave: 0, drive: 18, bias: 0.4, cutoff: 420, res: 2, fEnv: 1.2, fDec: 0.12, aA: 0.004, aD: 0.25, aS: 0.9, aR: 0.05,
  dive: -5, diveTime: 0.36, diveCurve: 0.4, collideFrom: 30, collideTime: 0.35, modAmt: 0.5, modRatio: 1.5, modWave: 'sine', chop: '1/16', chopLen: 0.5, chopGlitch: 0.1, waver: 25, waverRate: 7, level: 0.6 };
for (const [tag, set] of [['A', {}], ['B', W]]) {
  const b64 = await p.evaluate(async (set) => {
    const sr = 22050, ctx = new OfflineAudioContext(2, Math.ceil(2.6 * sr), sr), K = Kernel.create({ ctx, quiet: true, syncIR: true }); MasterTransport.create(K, { offline: true, bpm: 140 }).boot();
    const a = OrganismFactory.spawn('eravos.ripple', { K, headless: true }), c = OrganismFactory.handle(a).ctx;
    const d = OrganismFactory.def('eravos.ripple'); d.config.forEach(k => c.params.set(k.key, k.default));   // the defaults (no preset)
    Object.entries(set).forEach(([k, v]) => c.params.set(k, v)); await c.ready;
    K.audio.chain.out.gain.value = 0; K.audio.ports(a).filter(x => x.kind === 'audio' && x.direction === 'out').forEach(x => x.node.connect(ctx.destination));
    [38, 38, 41, 36].forEach((m, i) => c.noteOn(m, 0.85, 0.05 + i * 0.6, 0.5));
    const buf = await ctx.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length, ab = new ArrayBuffer(44 + n * 4), v = new DataView(ab);
    const w = (o, s) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
    let s = ''; const u = new Uint8Array(ab); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s);
  }, set);
  fs.writeFileSync('v1-' + tag + '.wav', Buffer.from(b64, 'base64')); console.log('v1', tag, 'written');
}
await b.close();
