/* P274 — retired presets (3.274). His words, 2026-12-03: "these are garbage: centered growl chain, fowl growl sub, siund system screech, start stop
 * drop, robot gate 1/16, brostep hiccup, riddim, vowel morph, head shaker, robot 1/16 square". Off every list; still loaded by the songs and
 * suites that name them (an unlisted pack: Nothing is lost). */
window.__phase = 'P274';
describe('P274 retired presets', () => {
  const GONE = ['Centered Growl Chain', 'Fold Growl Wub 1/8', 'Sound-System Screech', 'Stop-Start Drop', 'Robot Gate 1/16', 'Brostep Hiccup', 'Riddim Stair', 'Vowel Morph (shifted down)', 'Head Shaker', 'Robot 1/16 square'];
  it('the ten are on no list, the rest are, and each still loads by name', async () => {
    const d = OrganismFactory.def('eravos.wobble-bass'), names = Object.keys(d.presets || {});
    GONE.forEach(n => assert.ok(!names.includes(n), n + ' is on no list'));
    assert.ok(names.includes('Classic Wub 1/8') && names.includes('Riddim Square 1/16t') && names.length >= 20, 'the rest stay: ' + names.length);
    assert.ok(!ContentPacks.list({ tool: 'eravos.wobble-bass' }).some(p => p.id === 'wobble-bass.retired'), 'the Retired pack is not listed');
    const id = OrganismFactory.spawn('eravos.wobble-bass', { headless: true }), c = OrganismFactory.handle(id).ctx;
    try { assert.ok(!c.presets.names().some(n => GONE.includes(n)), 'not in the tool\'s preset names');
      GONE.forEach(n => { assert.ok(d.presets[n], n + ' is kept'); assert.ok(c.presets.load(n) !== false, n + ' loads by name (the songs that name it still work)'); });
      assert.equal(c.params.get('div'), (d.presets['Robot 1/16 square'].params || {}).div, 'and its settings arrive');
    } finally { try { OrganismFactory.destroy(id); } catch (e) {} }
  });
});
