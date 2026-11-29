/* P268 — Glitch lands on time however late it was added. His words (2026-11-29): "also gitch doesn't seem to do anything".
 * The cause: the worklet counted its own frames from when it was made, while the engine books events in the audio context's time —
 * a Glitch added a minute into a session played every event a minute late (and the queue never caught up). Now the worklet reads the
 * context's own clock (currentFrame). The test adds Glitch half a second into a render, then asks for a repeat at 0.75 s. */
window.__phase = 'P268';
describe('P268 Glitch lands on time when it was added late', () => {
  it('a repeat booked at 0.75 s by a Glitch made at 0.5 s replays the slice before 0.75 s', async () => {
    const U = TH.universe(1.6, { bpm: 120 }), SR = U.ctx.sampleRate, n = U.ctx.length;
    const buf = U.ctx.createBuffer(1, n, SR), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = ((i % 7919) / 7919) * 0.5;   // prime period: live ≠ replay
    let fx = null, c = null;
    U.ctx.suspend(0.5).then(async () => {
      fx = TH.spawn(U, 'eravos.fx-glitch'); c = OrganismFactory.handle(fx).ctx; await c.ready;
      c.params.setMany({ size: '1/16', repeats: 4, chaos: 0, pitchDrift: 0, mix: 1 });
      U.K.audio.chain.out.gain.value = 0; const p = U.K.audio.port(fx, 'out'); (p.src || p.node).connect(U.ctx.destination);
      const s = U.ctx.createBufferSource(); s.buffer = buf; s.connect(U.K.audio.port(fx, 'in').node); s.start(0, 0.5);   // in step with the render
      c.internals.post(c.internals.build('repeat', 0.75)); await TH.sleep(40);
      U.ctx.resume();
    });
    const b = await TH.render(U), o = b.getChannelData(0), len = Math.round(0.125 * SR), at = Math.round(0.75 * SR), mid = Math.round(len / 2);
    for (let k = 1; k < 4; k++) assert.near(o[at + k * len + mid], o[at + mid], 0.02, 'repeat ' + k + ' on time');
    assert.near(o[at + mid], d[at - len + mid], 0.02, 'the replayed slice is the one just before 0.75 s');
    assert.ok(Math.abs(o[at + len + mid] - d[at + len + mid]) > 0.02, 'it is not the live sound');
  });
});
