/* eravos.voice UI — the mouth (its five resonances drawn as the vowel it makes), the keys, and the controls by part. */
OrganismFactory.reg('eravos.voice', function (view) {
  const UI = view.ui, h = UI.h, ACC = '#ff7ab0', DIM = '#8f8f99', V = window.MusicParts.VOWELS;
  const cfg = (k) => view.descriptor.config.find(c => c.key === k);
  const ctl = (k) => { const c = UI.paramControl(view, cfg(k), { size: 30, segMax: 10 }); c.el.dataset.key = k; return c.el; };
  const card = (t, ks) => h('div', { class: 'uk-group' }, [h('div', { class: 'uk-group-title', text: t }), h('div', { class: 'uk-row' }, ks.map(ctl))]);
  let last = '';
  // the mouth: the spectrum shape of the vowel being made (A → B by Morph, scaled by Size), drawn from the one vowel table
  const cv = UI.Canvas(560, 100);
  UI.loop(cv, () => { const g = cv.g, W = cv.fit().W, H = 100, s = view.state, A = V[s.vowelA] || V.AH, B = V[s.vowelB] || A, m = s.morph, L = s.length;
    g.fillStyle = '#050505'; g.fillRect(0, 0, W, H); const F = [0, 1, 2].map(k => (A.f[k] + (B.f[k] - A.f[k]) * m) * L), G = [0, 1, 2].map(k => A.g[k] + (B.g[k] - A.g[k]) * m);
    g.strokeStyle = ACC; g.lineWidth = 1.5; g.beginPath();
    for (let x = 0; x < W; x++) { const f = 100 * Math.pow(40, x / W); let y = 0; F.forEach((fk, k) => { y += Math.pow(10, G[k] / 20) / (1 + Math.pow((f - fk) / (60 + 30 * k), 2)); });
      const py = H - 14 - Math.min(1, y) * (H - 30); x ? g.lineTo(x, py) : g.moveTo(x, py); } g.stroke(); g.lineWidth = 1;
    g.fillStyle = DIM; g.font = '10px ui-monospace, monospace'; g.fillText(`MOUTH · ${s.vowelA}${m > 0.02 ? ' → ' + s.vowelB : ''} · F1 ${F[0].toFixed(0)} · F2 ${F[1].toFixed(0)} · F3 ${F[2].toFixed(0)} Hz`, 6, 12);
    if (last) g.fillText('Singing ' + last, W - 110, 12); }, 30);
  view.on('sing', (p) => { const MT = window.MusicTheory; last = MT && MT.noteName ? MT.noteName(p.note) : String(p.note); });
  const kb = UI.Keyboard({ low: 48, high: 72, key: view.key, onDown: (n, v) => view.emit('key_down', { note: n, velocity: v }), onUp: (n) => view.emit('key_up', { note: n }) });
  view.observe('theory:key-change', (k) => kb.setKey(k));
  const face = h('div', { class: 'uk-panel' }, [card('MOUTH', ['vowelA', 'vowelB', 'morph', 'length']), card('THROAT', ['tension', 'breath', 'rasp', 'grit']), card('SING', ['vibRate', 'vibDepth', 'glide', 'attack', 'release']), card('OUT', ['octave', 'level'])]);
  view.root.append(h('div', { class: 'org-row', style: { justifyContent: 'space-between' } }, [UI.presetBar(view)]), cv, kb.el, face,
    UI.hint('A voice made from nothing — no recording. Play the keys and it sings; Morph moves its mouth from one vowel to the other. Wire Notes into it from the Timeline, Lyrics → Rhythm or Pitch → Notes.'));
});
