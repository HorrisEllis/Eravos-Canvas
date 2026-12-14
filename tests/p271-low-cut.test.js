/* P271 — the Master's Low cut. His words (2026-12-14): "first one sounds great other than it sounds like a blown speaker. why is that?"
 * Measured: Rumble Wall's strongest low part at 18.6 Hz — ten times Rumble's energy under 20 Hz (a speaker cone shoved, not a tone), half of
 * it the master's fast compressor pumping on the sub. Low cut: a 24 dB/oct high-pass at the master's input, before the compressor; 0 = off and
 * not in the chain at all. The walls use 30 Hz, their notes kept off the floor. */
window.__phase = 'P271';
describe('P271 the Master’s Low cut', () => {
  const tone = async (hz, cut) => {   // a tone through the master chain; its level out (the compressor and limiter left at rest: a quiet tone)
    const U = TH.universe(1.2), m = TH.spawn(U, 'eravos.master-fx'); if (cut !== undefined) OrganismFactory.handle(m).ctx.params.set('lowCut', cut);
    const o = U.ctx.createOscillator(), g = U.ctx.createGain(); o.frequency.value = hz; g.gain.value = 0.05; o.connect(g); g.connect(U.K.audio.masterIn); o.start(0);
    const b = await TH.render(U); return TH.rms(b, 0.6, 1.1); };
  it('off (0) is the chain as before, to the sample', async () => {
    const run = async (set) => { const U = TH.universe(0.6), m = TH.spawn(U, 'eravos.master-fx'); if (set) OrganismFactory.handle(m).ctx.params.set('lowCut', 0);
      const o = U.ctx.createOscillator(); o.frequency.value = 40; o.connect(U.K.audio.masterIn); o.start(0); return (await TH.render(U)).getChannelData(0); };
    const a = await run(false), b = await run(true); let d = 0; for (let i = 0; i < a.length; i++) d = Math.max(d, Math.abs(a[i] - b[i])); assert.equal(d, 0, 'difference ' + d);
  });
  it('30 Hz: 15 Hz falls by more than 20 dB, 60 Hz by under 1 dB', async () => {
    const lo0 = await tone(15), lo = await tone(15, 30), hi0 = await tone(60), hi = await tone(60, 30), db = (a, b) => 20 * Math.log10(a / b);
    assert.lt(db(lo, lo0), -20, '15 Hz ' + db(lo, lo0).toFixed(1) + ' dB'); assert.gt(db(hi, hi0), -1, '60 Hz ' + db(hi, hi0).toFixed(2) + ' dB');
  });
  it('the Rumble Walls cut at 30 Hz with a gentler compressor, and keep every wall note above F1', () => {
    ['layerstep-wall', 'layerstep-wall-chop'].forEach(id => { const G = SongEngine.genres().find(g => g.id === id); assert.equal(G.master.lowCut, 30); assert.gt(G.master.compRelease, 0.1); });
    const st = SongEngine.generate('layerstep-wall', 3272), wall = [].concat(...st.filter(x => x.op === 'event' && x.topic === 'clip_add' && x.payload.target === '@wall').map(x => x.payload.notes || []));
    assert.gt(Math.min(...wall.map(q => q.n)), 28, 'lowest wall note ' + Math.min(...wall.map(q => q.n)));
  });
});
