// In-page prototype (a preview, not shipped): the real Wobble Bass window's cards laid out by the music's section. window.__adapt.set(t)
(function () {
  const W = CanvasWM.windowOf(window.__wb), grid = W.querySelector('.wb-grid'), deep = W.querySelector('.wb-deep');
  const ss = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); }, L = (a, b, x) => a + (b - a) * x;
  const key = s => { s = s.trim(); const h = s.split(' — ')[0].trim(); return h; };
  const cards = {}; const g0 = grid.getBoundingClientRect();
  [...W.querySelectorAll('.uk-group-title')].forEach(t => { const c = t.parentElement; const k = key(t.textContent); if (!cards[k]) cards[k] = { el: c, deep: c.parentElement === deep }; });
  // freeze the face as it is (its own positions), move More depth's cards into the grid, hidden
  const orig = {};
  Object.entries(cards).forEach(([k, c]) => { const q = c.el.getBoundingClientRect(); orig[k] = c.deep ? null : [q.left - g0.left, q.top - g0.top, q.width, q.height]; });
  grid.style.position = 'relative'; grid.style.display = 'block'; grid.style.height = '770px';
  Object.entries(cards).forEach(([k, c]) => { if (c.deep) grid.appendChild(c.el); Object.assign(c.el.style, { position: 'absolute', margin: '0', boxSizing: 'border-box', overflow: 'hidden', transition: 'none' }); });
  if (deep) deep.style.display = 'none';
  const nat = {}; Object.entries(cards).forEach(([k, c]) => { const o = orig[k]; Object.assign(c.el.style, { width: '351px', height: 'auto', left: '0px', top: '0px', transformOrigin: '0 0' }); nat[k] = [351, o ? o[3] : c.el.offsetHeight]; });
  const PIN = 'WOBBLE RATE';
  const pinBadge = document.createElement('div'); pinBadge.textContent = '🔒 pinned'; Object.assign(pinBadge.style, { position: 'absolute', right: '8px', top: '6px', font: '600 10px var(--mono, monospace)', letterSpacing: '1px', color: '#00D4FF', zIndex: 5 }); cards[PIN].el.appendChild(pinBadge);
  const tags = {}; Object.entries(cards).forEach(([k, c]) => { if (!c.deep) return; const d = document.createElement('div'); d.textContent = '↑ from More depth'; Object.assign(d.style, { position: 'absolute', right: '8px', bottom: '6px', font: '600 10px var(--mono, monospace)', letterSpacing: '1px', color: '#FFB347', zIndex: 5 }); c.el.appendChild(d); tags[k] = d; });
  // layouts: [x, y, w, h] in the grid; anything not named folds to a chip
  const P = orig[PIN];
  const LAY = {
    INTRO: Object.fromEntries(Object.entries(orig).filter(([k, v]) => v)),
    BUILD: { [PIN]: P, 'WUB SEQ': [359, 0, 711, 372], 'RATE': [0, 243, 351, 108], 'LFO 2': [0, 359, 351, 150], 'SHAPE': [359, 380, 711, 290], 'ENVELOPE+': [0, 517, 351, 153] },
    DROP: { [PIN]: P, 'PERFORM': [359, 0, 380, 296], 'FILTER + VOWELS': [747, 0, 323, 120], 'MOUTH': [747, 128, 323, 104], 'GROWL': [0, 243, 351, 170], 'GROWL+': [0, 421, 351, 249], 'AMP': [359, 304, 380, 140], 'WAVETABLE': [747, 240, 323, 204], 'PITCH': [359, 452, 711, 110], 'OUTPUT': [359, 570, 711, 100] },
    BREAK: { [PIN]: P, 'TONE': [359, 0, 711, 170], 'ENVELOPE+': [359, 178, 711, 150], 'SHAPE': [0, 243, 351, 280], 'FILTER+': [359, 336, 711, 150], 'PERFORM': [359, 494, 711, 176] }
  };
  const ALL = Object.keys(cards);
  function rectIn(lay, k, slot) { if (lay[k]) { const [x, y, w, h] = lay[k], n = nat[k], sc = Math.min(w / n[0], h / n[1]); return { r: [x, y, n[0] * sc, n[1] * sc], fold: 0, show: 1 }; } // a chip in the tray
    const folded = ALL.filter(q => !lay[q] && (!cards[q].deep || true)); const i = folded.indexOf(k); const col = i % 6, row = Math.floor(i / 6);
    return { r: [col * 179, 690 + row * 34, 171, 28], fold: 1, show: cards[k].deep ? 0 : 1 }; }
  // the track
  const SEC = [['INTRO', 0, 4.2], ['BUILD', 4.2, 9.6], ['DROP', 9.6, 15.6], ['BREAK', 15.6, 20.4], ['INTRO', 20.4, 23]];
  const tension = t => t < 4.2 ? .22 : t < 9.6 ? L(.25, .96, ss(t, 4.2, 9.5)) : t < 15.6 ? .9 + .07 * Math.sin(t * 3) : t < 20.4 ? L(.9, .2, ss(t, 15.6, 17)) : .22;
  const ov = document.createElement('div'); ov.id = 'adapt-ov'; document.body.appendChild(ov);
  ov.innerHTML = `<style>#adapt-ov{position:fixed;inset:0;pointer-events:none;z-index:2147483000;font-family:'JetBrains Mono',Consolas,monospace;color:#D8F6FF}
   #adapt-ov .cap{position:absolute;left:20px;top:70px;width:225px;font:12px/1.5 system-ui,sans-serif;color:#B8CFE0}
   #adapt-ov .cap b{display:block;font:600 13px 'JetBrains Mono',monospace;letter-spacing:3px;color:#00D4FF;margin-bottom:6px}
   #adapt-ov .trk{position:absolute;left:260px;right:250px;bottom:12px;height:64px;background:#04070C;border:1px solid #1B2A3A;border-radius:8px}
   #adapt-ov .hears{position:absolute;right:252px;bottom:82px;font-size:11px;color:#B8CFE0}
   #adapt-ov .note{position:absolute;left:20px;bottom:14px;width:225px;font:11px/1.45 system-ui,sans-serif;color:#4E6A80}</style>
   <div class="cap"></div><div class="hears"></div><svg class="trk" viewBox="0 0 1090 64" preserveAspectRatio="none"></svg>
   <div class="note">A preview on the real Wobble Bass window: its own cards, rearranged by the music. Nothing here is shipped.</div>`;
  const cap = ov.querySelector('.cap'), hears = ov.querySelector('.hears'), svg = ov.querySelector('svg');
  const T1 = 23, X = t => 6 + t / T1 * 1078;
  let path = ''; for (let u = 0; u <= T1; u += .1) path += (u ? 'L' : 'M') + X(u).toFixed(1) + ',' + (58 - tension(u) * 40).toFixed(1);
  const NOTES = { INTRO: ['INTRO', 'the face as it is today: every card where you put it'], BUILD: ['BUILD', 'tension rising: the wub seq takes the room, the rate and its second LFO come up, the shape grows. The growl folds away'], DROP: ['DROP', 'the drop: the pad, the mouth, the growl, the amp and the wavetable come up from More depth; pitch dives across the bottom; on the beat'], BREAK: ['BREAKDOWN', 'space: tone, the envelope, the filter’s slope; the shape and the pad stay for your hands'] };
  function set(t) {
    const si = SEC.findIndex(s => t >= s[1] && t < s[2]); const cur = SEC[Math.max(0, si)], prev = SEC[Math.max(0, si - 1)];
    const k = si <= 0 ? 1 : ss(t, cur[1], cur[1] + 1.2); const A = LAY[prev[0]], B = LAY[cur[0]];
    const beat = (t * 140 / 60) % 1, pulse = Math.exp(-beat * 6);
    ALL.forEach(n => { const a = rectIn(A, n), b = rectIn(B, n), r = a.r.map((v, i) => L(v, b.r[i], k)), show = L(a.show, b.show, k), fold = L(a.fold, b.fold, k), s = cards[n].el.style;
      s.left = r[0] + 'px'; s.top = r[1] + 'px'; s.opacity = show; s.zIndex = fold > .5 ? 1 : 2;
      if (fold < .5) { const nw = nat[n][0], sc = r[2] / nw; s.width = nw + 'px'; s.height = nat[n][1] + 'px'; s.transform = `scale(${sc})`; } else { s.width = r[2] + 'px'; s.height = r[3] + 'px'; s.transform = 'none'; }
      s.boxShadow = cur[0] === 'DROP' && !b.fold ? `0 0 ${6 + 22 * pulse}px rgba(255,34,102,${.15 + .45 * pulse})` : 'none';
      if (tags[n]) tags[n].style.opacity = b.fold ? 0 : 1; });
    const nn = NOTES[cur[0]]; cap.innerHTML = `<b>${nn[0]}</b>${nn[1]}<br><br><span style="color:#00D4FF">🔒 Wobble Rate is pinned: it never moves.</span><br><span style="color:#4E6A80">Looks only: the sound changes only if you wire it to.</span>`;
    hears.textContent = `hears ▸ 140 BPM · A minor · tension ${Math.round(tension(t) * 100)}%`;
    svg.innerHTML = SEC.map(([n, a, b]) => `<rect x="${X(a)}" y="2" width="${X(b) - X(a)}" height="60" fill="${t >= a && t < b ? '#00D4FF18' : 'none'}"/><text x="${X(a) + 6}" y="14" font-size="10" letter-spacing="2" fill="${t >= a && t < b ? '#00D4FF' : '#4E6A80'}">${n === 'BREAK' ? 'BREAKDOWN' : n}</text>`).join('') + `<path d="${path}" stroke="#FF2266" stroke-width="2" fill="none"/><line x1="${X(t)}" x2="${X(t)}" y1="0" y2="64" stroke="#D8F6FF"/>`;
  }
  window.__adapt = { set, T1, cards: ALL };
})();
