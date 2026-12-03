/* P275 — Wobble Bass cleaner, less electric (3.275). His words, 2026-12-03: "like its too electric on all presets. like the wobble bass i want
 * to sound cleaner less electric. the ripple in glass teeth." Clean (0 = as before, proved by the null render): the source filtered by the
 * note, the drive and grit backed off, the fizz rolled down. Every factory preset at 0.7. */
window.__phase = 'P275';
describe('P275 Wobble Bass Clean', () => {
  async function render(conf) {
    const U = TH.universe(1.6, { bpm: 140 }), inst = TH.spawn(U, 'eravos.wobble-bass'), c = OrganismFactory.handle(inst).ctx;
    c.presets.load('Tearout Screech'); Object.entries(conf).forEach(([k, v]) => c.params.set(k, v)); if (c.ready) await c.ready;
    try { U.K.audio.chain.out.disconnect(U.ctx.destination); } catch (e) {} const sum = U.ctx.createGain(); U.K.audio.ports(inst).filter(p => p.kind === 'audio' && p.direction === 'out').forEach(p => p.node.connect(sum)); sum.connect(U.ctx.destination);
    U.K.bus.publish('note:trigger', { target: inst, note: 38, velocity: 0.9, time: 0.1, duration: 1.2 });
    const b = await TH.render(U), x = b.getChannelData(0); let hp = 0, prev = 0, hp2 = 0, prev2 = 0, lo = 0, hi = 0, l1 = 0; const a = Math.exp(-2 * Math.PI * 3000 / b.sampleRate), al = 1 - Math.exp(-2 * Math.PI * 200 / b.sampleRate);
    for (let i = 0; i < x.length; i++) { hp = a * (hp + x[i] - prev); prev = x[i]; hp2 = a * (hp2 + hp - prev2); prev2 = hp; l1 += al * (x[i] - l1); hi += hp2 * hp2; lo += l1 * l1; if (!isFinite(x[i])) return null; }
    return { hi, lo };
  }
  it('Clean takes the buzz above 3 kHz (12 dB / oct) down and keeps the low end; every factory preset uses it', async () => {
    const d = OrganismFactory.def('eravos.wobble-bass'), pc = d.config.find(p => p.key === 'clean');
    assert.ok(pc && pc.default === 0, 'Clean is a control, 0 by default (as before)');
    Object.keys(d.presets).forEach(n => assert.equal((d.presets[n].params || d.presets[n]).clean, 0.7, n + ' is cleaner'));
    const a = await render({ clean: 0 }), b = await render({ clean: 0.7 }), c1 = await render({ clean: 1 });
    assert.ok(a && b && c1, 'renders are finite');
    const db = (x, y) => 10 * Math.log10(x / y);
    assert.ok(db(a.hi, b.hi) > 3, 'above 3 kHz (12 dB / oct): ' + db(a.hi, b.hi).toFixed(1) + ' dB less at 0.7');
    assert.ok(db(b.hi, c1.hi) > 2, 'and less again at 1: ' + db(b.hi, c1.hi).toFixed(1) + ' dB');
    assert.ok(Math.abs(db(a.lo, b.lo)) < 4, 'the low end kept within 4 dB: ' + db(a.lo, b.lo).toFixed(1));
  });
});
