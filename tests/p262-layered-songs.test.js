/* P262 — the layered songs (tools/music/data/layered-songbook.js). His words (2026-11-29): "can you make some songs from that? like dubstep like
 * skrillex style. full of layers". Four songs built from the Rumble breakdown's layers, each its own tool; the screech comes in during each
 * (his 2026-11-28: "The screech is a sound that comes in during the song"). Measured from what each song writes, and each played at drop 2. */
window.__phase = 'P262';
describe('P262 layered songs: the breakdown’s layers as songs, the screech coming in', () => {
  const LS = () => window.LayeredSongbook, songs = () => Songbook.all({ same: true }).filter(s => LS().songs.includes(s.id));
  const notesOf = (st, alias) => [].concat(...st.filter(x => x.op === 'event' && x.topic === 'clip_add' && (!alias || x.payload.lane === alias || (x.payload.target || '') === '@' + alias)).map(x => x.payload.notes || []));
  it('nine songs on the Dubstep shelf (no new category), each with every layer as its own tool', () => {
    const all = songs(); assert.equal(all.length, 9, all.length + ' songs');   // 3.269: + Chewed Glass I–III
    all.forEach(s => { const G = SongEngine.genres().find(g => g.id === s.genre); assert.ok(/step/.test(G.id), G.id + ' on the shelf');
      ['pulse', 'mid', 'growl', 'screech', 'drums'].forEach(p => assert.ok(G.parts[p], s.title + ' has its ' + p));
      assert.equal(G.parts.screech.organism, 'eravos.ripple'); assert.ok(G.parts.screech.configure.modAmt > 0 && G.parts.screech.configure.modRatio === 4, s.title + ': the screech is the square two octaves up (MOD)');
      assert.ok(G.mods.filter(m => m.organism === 'eravos.wub-rate' && m.to === 'screech').length === 2, s.title + ': two Wub Rates on the screech (tighten, chop)'); });
  });
  it('the screech comes in during each song — never in its first section', () => {
    songs().forEach(s => { const G = SongEngine.genres().find(g => g.id === s.genre); assert.ok(!G.form[0].play.includes('screech'), s.title + ': not in ' + G.form[0].name);
      assert.ok(G.form.some(f => f.play.includes('screech')), s.title + ': it comes in'); });
  });
  it('every song writes on the canvas with no fault', async () => {
    for (const s of songs()) { const rec = Recipes.get('eravos.recipe.engine.' + s.genre); rec._pinned = s.seed;
      const U = TH.universe(0.5, { bpm: 140 }), n0 = U.K.faults.list().length; await Recipes.run(rec.id, { K: U.K, headless: true, clear: true });
      assert.equal(U.K.faults.list().slice(n0).map(f => f.fault_class + ' ' + f.message).join(' | '), '', s.title + ': no fault'); }
  });
  // 3.263 his words (2026-11-29): "love glass teeth. make sure you use the full depth of eravos. extremely layered" · "i like how its like fighting itself"
  it('Glass Teeth · Full Depth: thirteen layers, eleven effects, eight modulators, the connectors wired (Collision keyed by the kick, Hits, Tension Field, Follow)', async () => {
    const G = SongEngine.genres().find(g => g.id === 'layerstep-teeth-deep'); assert.equal(Object.keys(G.parts).length, 13); assert.equal(G.fx.length, 11); assert.equal(G.mods.length, 8);
    const s = Songbook.all({ same: true }).find(x => x.id === 'ls-teeth-deep'), rec = Recipes.get('eravos.recipe.engine.' + s.genre); rec._pinned = s.seed;
    const U = TH.universe(0.5, { bpm: 140 }); await Recipes.run(rec.id, { K: U.K, headless: true, clear: true });
    const org = (id) => U.K.registry.get(id).organism_id, W = U.K.wires.list().map(w => org(w.src.instanceId) + ':' + w.src.hookId + ' → ' + org(w.dst.instanceId) + ':' + w.dst.hookId);
    ['eravos.pads:pads.hook.audio_out → eravos.band-collision:col.hook.key_in', 'eravos.pads:pads.hook.audio_out → eravos.hits:hit.hook.audio_in', 'eravos.hits:hit.hook.note_out → eravos.sub-engine:sub.hook.note_in',
     'eravos.pads:pads.hook.audio_out → eravos.tension-field:tf.hook.audio_in', 'eravos.tension-field:tf.hook.tension → eravos.ripple:ripple.hook.mod_cutoff', 'eravos.band-collision:col.hook.duck_out → eravos.bass-forge:bf.hook.mod_level']
      .forEach(w => assert.ok(W.includes(w), 'wired: ' + w));
  });
  // 3.264 his words (2026-11-29): "can you utilize the curves? and create a deep bass drop? like build tension, the hit it hard"
  it('Pressure Drop: the build is curves (each a ramp of points, slow then steep), the low end held back until the hit, one bar for the floor to fall', () => {
    const s = Songbook.all({ same: true }).find(x => x.id === 'ls-pressure'), st = SongEngine.generate(s.genre, s.seed), G = SongEngine.genres().find(g => g.id === s.genre);
    const lanes = st.filter(x => x.op === 'event' && x.topic === 'lane_add' && x.payload.kind === 'auto').map(x => x.payload), named = (n) => lanes.find(l => l.name === n);
    const beat = named('Pulse ripple: a slow swell speeding into a growl'), build = G.form.findIndex(f => f.name === 'build') , bar0 = 1 + G.form.slice(0, build).reduce((a, f) => a + f.bars, 0);
    const inBuild = beat.points.filter(([b]) => b >= bar0 && b < bar0 + 16); assert.ok(inBuild.length >= 9, inBuild.length + ' points over the build');
    assert.ok(inBuild[0][1] <= 0.6 && inBuild[inBuild.length - 1][1] >= 11, 'the ripple from a swell (' + inBuild[0][1] + ' Hz) into a growl (' + inBuild[inBuild.length - 1][1].toFixed(1) + ' Hz)');
    const mid = inBuild[Math.floor(inBuild.length / 2)][1]; assert.lt(mid, (inBuild[0][1] + inBuild[inBuild.length - 1][1]) / 2, 'slow, then steep (halfway ' + mid.toFixed(1) + ' Hz)');
    const boom = named('808 boom: only on the drops'), sub = named('Pulse sub: none in the builds, all of it on the hit');
    G.form.reduce((bar, f) => { const at = (L) => L.points.filter(([b]) => b <= bar + 0.01).slice(-1)[0][1];
      if (f.kind === 'build') { assert.equal(at(boom), 0, f.name + ': no boom'); assert.equal(at(sub), 0, f.name + ': no pulse sub'); }
      if (f.kind === 'drop') assert.gt(at(boom), 0, f.name + ': the boom'); return bar + f.bars; }, 1);
    assert.equal(G.form.filter(f => f.bars === 1 && f.play.join() === 'dive').length, 2, 'two one-bar falls, only the diving sub in them');
  });
  // 3.265 his words (2026-11-29): "the squeek coming back. its too long and loose, make it glitchy wobbly."
  it('Full Depth: the screech never holds — every note short (≤ 4 steps), tight, wobbling inside itself; glitched by its own stutter', () => {
    const s = Songbook.all({ same: true }).find(x => x.id === 'ls-teeth-deep'), st = SongEngine.generate(s.genre, s.seed);
    const all = [].concat(...st.filter(x => x.op === 'event' && x.topic === 'clip_add' && x.payload.target === '@screech').map(x => x.payload.notes || []));
    assert.gt(all.length, 40, all.length + ' screech notes'); assert.ok(all.every(q => q.l <= 4), 'longest ' + Math.max(...all.map(q => q.l)) + ' steps');
    assert.ok(all.every(q => q.p && q.p.aA <= 0.01 && q.b && q.b.osc), 'every one tight and wobbling'); assert.ok(all.some(q => q.rt >= 2) && all.some(q => q.pr < 1), 'ratchets and chance');
    assert.equal(SongEngine.genres().find(g => g.id === s.genre).fx[10].on, 'fx7', 'a Glitch on the screech');
  });
  ['ls-collide', 'ls-fight', 'ls-teeth', 'ls-light', 'ls-teeth-deep', 'ls-pressure', 'ls-chew', 'ls-chew-2', 'ls-chew-3'].forEach(id => it(id + ' plays 4 bars of drop 2: sound, no fault, nothing clipping', async () => {
    const s = Songbook.all({ same: true }).find(x => x.id === id), rec = Recipes.get('eravos.recipe.engine.' + s.genre); rec._pinned = s.seed;
    const st = SongEngine.generate(s.genre, s.seed), bpm = st.find(x => x.op === 'bpm').bpm, barSec = 240 / bpm, U = TH.universe(0.2 + barSec * 4, { bpm }), n0 = U.K.faults.list().length;
    await Recipes.run(rec.id, { K: U.K, headless: true, clear: true });
    const tl = OrganismFactory.handle(U.K.registry.byOrganism('eravos.timeline')[0].instance_id).ctx, m = tl.internals.markers.find(x => x.name === 'drop 2'), s0 = (m.bar - 1) * 16, sd = barSec / 16;
    for (let k = 0; k < 64; k++) { const t = 0.1 + k * sd; U.ctx.suspend(Math.max(0, Math.floor((t - 0.03) * U.ctx.sampleRate / 128) * 128 / U.ctx.sampleRate)).then(() => { U.T.renderTicks(s0 + k, s0 + k + 1, t); U.ctx.resume(); }); }
    const buf = await TH.render(U), L = buf.getChannelData(0); let e = 0, clip = 0; for (const x of L) { e += x * x; if (Math.abs(x) > 0.98) clip++; }
    assert.equal(U.K.faults.list().slice(n0).map(f => f.fault_class + ' ' + f.message).join(' | '), '', 'no fault');
    assert.gt(Math.sqrt(e / L.length), 0.01, 'it sounds'); assert.lt(clip / L.length, 0.001, 'clipping ' + (100 * clip / L.length).toFixed(3) + ' %');
  }));
  // 3.269 his words (2026-11-29): "more like this … more glitchy weirdness." · "I love the sound from the ripple tool … More of that."
  it('Chewed Glass: the growl chopped an octave up (Ripple 1.4 Chop + Waver), its Glitch rising through each drop, a Glitch on it; the screech as measured in Rumble; three different songs', () => {
    const G = SongEngine.genres().find(g => g.id === 'layerstep-chew'), c = G.parts.chew.configure, sc = G.parts.screech.configure;
    assert.equal(c.chop, '1/16'); assert.gt(c.waver, 0); assert.equal(sc.chop, '1/16'); assert.equal(sc.waver, 80);
    assert.ok(G.fx.some(f => f.organism === 'eravos.fx-glitch' && f.on === 'chew'), 'a Glitch on the chopped growl');
    const gen = (id) => { const x = Songbook.all({ same: true }).find(y => y.id === id); return SongEngine.generate(x.genre, x.seed); };
    const lanes = gen('ls-chew').filter(x => x.op === 'event' && x.topic === 'lane_add' && x.payload.kind === 'auto').map(x => x.payload);
    const gl = lanes.find(l => /more stutters/.test(l.name)); assert.ok(gl, 'the Glitch lane'); assert.gt(Math.max(...gl.points.map(q => q[1])), 0.8, 'its Glitch rises');
    const notes = (st) => JSON.stringify(st.filter(x => x.op === 'event' && x.topic === 'clip_add').map(x => x.payload.notes));
    const all = ['ls-chew', 'ls-chew-2', 'ls-chew-3'].map(id => notes(gen(id))); assert.equal(new Set(all).size, 3, 'three different songs');
  });
});
