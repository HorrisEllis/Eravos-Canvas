/* P276 — every pattern of a song into the rhythm library (3.276). His words, 2026-12-03: "can you make all the patterns in glass teeth for the
 * rythm library? same with the tensnio lab 1?" — the capability: any song taken in full (every part, every section phrase by phrase, each note's
 * shaping, the curves); Glass Teeth, its Full Depth and Tension Study No. 1 are taken by their data (allPatterns). */
window.__phase = 'P276';
describe('P276 every pattern of a song', () => {
  it('Glass Teeth (both) and Tension Study No. 1 are in the library in full, shaping kept', async () => {
    const PL = PatternLibrary, all = PL.rebuild();
    ['ls-teeth', 'ls-teeth-deep', 'bp-study'].forEach(id => assert.ok(PL.isFull(id), id + ' is taken in full'));
    const of = (id) => all.filter(p => p.full && p.song && p.song.id === id);
    const deep = of('ls-teeth-deep'), study = of('bp-study'), teeth = of('ls-teeth');
    assert.ok(teeth.length > 30 && deep.length > 100 && study.length > 80, 'sizes ' + teeth.length + ' · ' + deep.length + ' · ' + study.length);
    // every part of the song is there (each its own tool)
    const G = SongEngine.genres().find(g => g.id === 'layerstep-teeth-deep'), tools = new Set(deep.map(p => p.tool));
    ['eravos.ripple', 'eravos.pads', 'eravos.wobble-bass', 'eravos.piano', 'eravos.supersaw', 'eravos.bass-forge', 'eravos.wub-osc'].forEach(t => assert.ok(tools.has(t), t + ' has its patterns'));
    assert.ok(deep.some(p => /drop 2/.test(p.name)) && deep.some(p => /switch-up/.test(p.name)), 'drop 2 and the switch-up too, not only the first of each kind');
    assert.ok(deep.some(p => p.type === 'curve') && deep.some(p => p.type === 'fill'), 'curves and fills');
    // the shaping a note carries comes with it: per-note curves (c), ratchets (rt), chance (pr), how it plays (x)
    const kinds = new Set(); deep.forEach(p => (p.notes || []).forEach(n => ['c', 'rt', 'pr', 'x', 'b', 'p'].forEach(k => n[k] && kinds.add(k))));
    ['c', 'rt', 'pr', 'x', 'b', 'p'].forEach(k => assert.ok(kinds.has(k), 'notes keep ' + k));
    // no two the same within a song
    const sig = (p) => p.tool + '|' + p.type + '|' + JSON.stringify(p.notes || p.curve); assert.equal(new Set(deep.map(sig)).size, deep.length, 'each pattern different');
    // and any other song can be taken the same way
    const other = Songbook.songs().find(s => !s.recipe && s.genre && typeof s.seed === 'number' && !s.allPatterns && !PL.isFull(s.id));
    const n = PL.fullSong(other.id, true); try { assert.ok(n > 0 && PL.isFull(other.id) && PL.all().some(p => p.full && p.song.id === other.id), other.title + ' taken in full: ' + n); }
    finally { PL.fullSong(other.id, false); }
    assert.ok(!PL.isFull(other.id), 'and given back');
  });
  it('a shaped pattern goes onto the Timeline with its shaping', async () => {
    const PL = PatternLibrary, p = PL.all().find(x => x.full && x.song.id === 'ls-teeth-deep' && (x.notes || []).some(n => n.c && n.rt));
    assert.ok(p, 'a growl pattern with per-note curves and ratchets');
    const K = Kernel, r = PL.send(p, { K, headless: true });
    try { const T = OrganismFactory.handle(r.tl).ctx, clip = T.internals.clips.find(c => c.lane === r.lane.id && c.name === p.name);
      assert.ok(clip && clip.notes.some(n => n.c && n.rt), 'the clip keeps the curves and ratchets'); }
    finally { try { OrganismFactory.destroy(r.tl); OrganismFactory.destroy(r.tool); } catch (e) {} }
  });
  it('3.277 bundled by instrument: Patterns › Sections: song layer — one section per layer of the song, in its order', async () => {
    const PL = PatternLibrary; PL.open({ group: 'part', q: 'Glass Teeth' });
    try { const secs = [...document.querySelectorAll('.plib-sec')].map(x => x.querySelector('b').textContent);
      const deep = secs.filter(t => /Glass Teeth · Full Depth · /.test(t));
      assert.ok(deep.length >= 10, 'one section per layer: ' + deep.length);
      assert.ok(deep.some(t => /Growl/.test(t)) && deep.some(t => /Screech/.test(t)) && deep.some(t => /Hiccups/.test(t)), 'the growl, the screech, the hiccups each their own');
      const i = (re) => deep.findIndex(t => re.test(t)); assert.ok(i(/Pulsing/) < i(/Growl/) && i(/Growl/) < i(/Screech/), 'in the song\'s order');
      const sec = [...document.querySelectorAll('.plib-sec')].find(x => /Full Depth · 3 · Growl/.test(x.querySelector('b').textContent));
      assert.ok(sec && sec.querySelectorAll('.plib-grid > *').length > 1, 'its patterns inside');
    } finally { PL.open(); PL.forget(); }
  });
});
