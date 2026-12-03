/* Voice (eravos.voice) — the shared contract, then: it sings the note it is played, and it is silent when let go. */
TH.toolContract('eravos.voice');
describe('tool · Voice — a made voice that sings', () => {
  it('sings a played note at its pitch, and is quiet before and after', async () => {
    const U = TH.universe(1.6, { bpm: 120 }), id = TH.spawn(U, 'eravos.voice'), c = OrganismFactory.handle(id).ctx; await c.ready;
    U.K.audio.ports(id).find(x => x.kind === 'audio' && x.direction === 'out' && !x.internal).node.connect(U.ctx.destination);
    c.noteOn(57, 0.9, 0.3, 0.8); const b = await TH.render(U), d = b.getChannelData(0), sr = b.sampleRate;
    const rms = (a, z) => { let s = 0; for (let i = a * sr | 0; i < z * sr; i++) s += d[i] * d[i]; return Math.sqrt(s / ((z - a) * sr)); };
    assert.lt(rms(0.05, 0.25), 1e-4, 'quiet before'); assert.gt(rms(0.5, 1.0), 0.01, 'sings'); assert.lt(rms(1.45, 1.6), 0.002, 'quiet after');
    const pt = MusicParts.PitchTracker(); pt.set({}, sr); const r = []; for (let i = 0.5 * sr | 0; i < 1.0 * sr; i++) if (pt.push(d[i]) && pt.voiced) r.push(pt.hz); r.sort((a, z) => a - z);
    assert.lt(Math.abs(1200 * Math.log2(r[r.length >> 1] / 220)), 15, 'A3 (220 Hz): ' + r[r.length >> 1].toFixed(1));
  });
});
