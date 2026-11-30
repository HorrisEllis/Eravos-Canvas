/* eravos.timeline 2.1.0 — Arrangement (P4, P9) · resolves F-07, F-12, G-01, G-02
 * Audio lanes play real clips against song position (sample-accurate BufferSources);
 * pattern lanes cue sequencer slots one bar ahead; markers name sections; loop region; recording lane.
 * 2.1: instrument lanes — note clips play any organism with a note:trigger receiver (synths, drums),
 * edited in the piano roll (timeline.pianoroll.js); chord/progression fill, key-relative. */
(function () {
  'use strict';
  const S = OrganismSDK.STD;
  let seq = 0; const uid = (p) => p + (++seq) + Math.random().toString(36).slice(2, 5);
  // ---- chord fill data (degrees are 1-based scale degrees of the song key)
  const PROGRESSIONS = {
    anthem: { label: 'Anthem 1–6–3–7', degrees: [1, 6, 3, 7] },
    emotional: { label: 'Emotional 6–7–5–1', degrees: [6, 7, 5, 1] },
    rise: { label: 'Rise 1–5–6–4', degrees: [1, 5, 6, 4] },
    heartbreak: { label: 'Heartbreak 4–6–1–7', degrees: [4, 6, 1, 7] },
    hold: { label: 'Hold 1–1–6–6', degrees: [1, 1, 6, 6] },
  };
  const FILL_STYLES = {
    sustain: { label: 'Sustained chords' },
    future: { label: 'Future-bass chops' },
    pluck: { label: 'Pluck 8ths' },
    bass: { label: 'Bass roots' },
  };
  const FUTURE_HITS = [[0, 3], [3, 3], [6, 2], [8, 2], [10, 2], [12, 3.5]]; // [step, length] per bar
  const isInstrument = (rec) => Array.from(rec.hooks.values()).some(hk => hk.direction === 'in' && hk.event_type === 'note:trigger');
  OrganismFactory.define({
    id: 'eravos.timeline', tempo: false, domain: 'music', version: '2.1.0', label: 'Timeline', icon: '📼', accent: '#00d4ff', phase: 'P4',
    category: 'Arrange', blurb: 'Make the song: instrument tracks with a piano roll, her vocal clips, pattern blocks, section markers.',
    size: { w: 1040, h: 620 }, minSize: { w: 640, h: 300 },
    permissions: ['audio_out', 'bus_publish', 'bus_subscribe', 'filesystem_read', 'registry_read'],
    provides: ['capability.timeline', 'capability.note_clips', 'capability.audio_out', 'capability.clip_store', 'capability.seek'],
    hooks: [
      S.audio_out('tl.hook.audio_out'), S.transport_in('tl.hook.transport_in'),
      Object.assign(S.event('tl.hook.recorded_in', 'in', 'transport:recorded', { type: 'object', required: ['arrayBuffer'] }, '1.0.0'), { rail: false }),
      S.asset_in('tl.hook.asset_in'),
      // P11 gate D: drum tools announce their pads (name, note, colour) — tracks playing them show pad rows, not piano keys
      Object.assign(S.event('tl.hook.pads_in', 'in', 'pad:bank-change', { type: 'object', required: ['pads'] }, '1.0.0'), { rail: false }),
      S.note_out('tl.hook.note_out'),
      // 3.53 automation lanes: a knob of any tool, moved over the song (sdk-music turns it into a live value at that time)
      Object.assign(S.event('tl.hook.knob_out', 'out', 'knob:live', { type: 'object', required: ['target', 'key'] }, '1.0.0'), { rail: false }),
      S.event('tl.hook.cue_out', 'out', 'seq:pattern_cue', { type: 'object', required: ['target', 'slot'] }, '1.0.0'),
      S.event('tl.hook.seek_out', 'out', 'timeline:seek', { type: 'object', required: ['position_sec', 'bar', 'beat'] }, '1.0.0'),
      S.event('tl.hook.clip_play_out', 'out', 'timeline:clip_play', { type: 'object', required: ['clip_id', 'lane_id', 'asset_id', 'position_sec'] }, '1.0.0'),
      Object.assign(S.event('tl.hook.loop_out', 'out', 'ui:transport-loop|ui:transport-seek|ui:transport-play|ui:transport-bounce|ui:transport-restart', { type: 'object' }, '1.0.0'), { rail: false }),
      Object.assign(S.event('tl.hook.marker_jump_in', 'in', 'ui:marker_jump', { type: 'object', required: ['dir'] }, '1.0.0'), { rail: false, intent: 'previous / next section marker (MIDI pads, keys)' }),
      S.event('tl.hook.marker_out', 'out', 'timeline:marker', { type: 'object', required: ['name', 'bar', 'time'] }, '1.0.0'),
      Object.assign(S.event('tl.hook.length_out', 'out', 'timeline:song_length', { type: 'object', required: ['bars'] }, '1.0.0'), { rail: false }),
    ],
    config: [
      { key: 'pxPerBar', type: 'number', default: 64, min: 8, max: 400, step: 1, label: 'Zoom', group: 'VIEW' },
      { key: 'snap', type: 'enum', options: ['none', 'bar', 'beat', '1/8', '1/16'], default: 'bar', label: 'Snap', group: 'VIEW' },
      { key: 'loopOn', type: 'boolean', default: false, label: 'Loop', group: 'LOOP' },
      { key: 'loopStartBar', type: 'number', default: 1, min: 1, max: 512, step: 1, label: 'Loop start', group: 'LOOP' },
      { key: 'loopEndBar', type: 'number', default: 5, min: 2, max: 513, step: 1, label: 'Loop end', group: 'LOOP' },
      { key: 'follow', type: 'boolean', default: true, label: 'Follow', group: 'VIEW' },
      { key: 'laneH', type: 'integer', default: 48, min: 28, max: 160, label: 'Lane height', group: 'VIEW', hint: 'taller lanes = bigger clips (Alt + wheel over the lanes)' },
      { key: 'songBars', type: 'integer', default: 64, min: 1, max: 512, label: 'Song bars', group: 'VIEW' },
      { key: 'rollClips', type: 'boolean', default: false, label: 'Piano roll: notes look like clips', group: 'VIEW', hint: 'each note drawn like a Song Recorder clip: see-through, outlined, a waveform inside' },
      { key: 'rollCanvasZoom', type: 'boolean', default: false, label: 'Piano roll: canvas zoom', group: 'VIEW', hint: 'the wheel zooms time and pitch together around the pointer (Alt+wheel: a note’s velocity); middle-drag pans' },
      { key: 'rollMore', type: 'boolean', default: false, label: 'Piano roll: More controls open', group: 'VIEW', hidden: true },
      { key: 'rollWindow', type: 'boolean', default: true, label: 'Piano roll in its own window', group: 'VIEW', hint: '3.112 on by default: the piano roll opens as its own window under the Timeline, sized and placed as you like (off: under the tracks)' },
    ],
    ui_hooks: ['transport_play', 'restart', 'seek', 'loop_set', 'section_op', 'lane_add', 'lane_edit', 'lane_remove', 'auto_points', 'rec_knobs', 'clip_add', 'clip_edit', 'clip_remove', 'clip_split', 'clip_split_at', 'clip_clear_at', 'clip_duplicate', 'clip_repeat', 'lane_split', 'marker_edit', 'bounce', 'drop_file', 'export', 'note_audition', 'clip_fill', 'export_midi', 'export_stems', 'tool_set', 'tool_preset', 'behaviour_save', 'behaviour_remove'],
    ui_hook_labels: { behaviour_save: 'save note behaviour', behaviour_remove: 'remove note behaviour', clip_add: 'new clip', clip_edit: 'edit clip / notes', clip_remove: 'delete clip', clip_split: 'split clip', clip_clear_at: 'delete a stretch', clip_split_at: 'split at the frame', clip_duplicate: 'duplicate clip', clip_repeat: 'repeat clip', lane_split: 'split lane',
      clip_fill: 'fill chords', lane_add: 'new track', lane_edit: 'track settings', lane_remove: 'remove track', marker_edit: 'marker', drop_file: 'drop audio', loop_set: 'loop' },
    restoreTwice: true,
    engine(ctx) {
      const ac = ctx.ac, P = ctx.params, K = ctx.K, dsp = ctx.dsp, MT = window.MusicTheory;
      const out = ac.createGain(); ctx.port('out', { kind: 'audio', direction: 'out', node: out, label: 'arrangement' });
      let lanes = [], clips = [], markers = [];
      const laneNodes = new Map(); // laneId → {gain, pan}
      const buffers = new Map();   // hash → AudioBuffer
      const peaksCache = new Map();
      let scheduled = [];          // {src, g, clipId}
      let playing = false, playT0 = 0, playPos = 1; // playPos in bars (1-based) at playT0
      const barSec = () => 240 / ctx.bpm;

      function laneNode(l) {
        if (!laneNodes.has(l.id)) { const g = ac.createGain(), p = ac.createStereoPanner(); g.connect(p); p.connect(out); laneNodes.set(l.id, { g, p }); ctx.track(g); ctx.track(p); }
        return laneNodes.get(l.id);
      }
      function applyLanes() {
        const solo = lanes.some(l => l.solo);
        lanes.forEach(l => { const n = laneNode(l); n.g.gain.setTargetAtTime((l.mute || (solo && !l.solo)) ? 0 : l.gain, ac.currentTime, 0.01); n.p.pan.setTargetAtTime(l.pan, ac.currentTime, 0.01); });
      }
      function addLane(kind, o) {
        const n = lanes.filter(l => l.kind === kind).length + 1;
        const name = kind === 'audio' ? 'Audio ' + n : kind === 'pattern' ? 'Pattern ' + n : kind === 'inst' ? 'Track ' + n : kind === 'auto' ? 'Automation ' + n : 'Markers';
        const color = kind === 'audio' ? '#aa44ff' : kind === 'pattern' ? '#00d4ff' : kind === 'inst' ? INST_COLORS[(n - 1) % INST_COLORS.length] : kind === 'auto' ? '#ffd24a' : '#ffaa00';
        const l = Object.assign({ id: uid('L'), kind, name, color, gain: 1, pan: 0, mute: false, solo: false, armed: false }, kind === 'inst' ? { target: null } : {}, kind === 'auto' ? { target: null, key: null, points: [], rec: false } : {}, o || {});
        if (kind === 'inst') { // tracks sit right under the markers, in the order they were added
          let at = 0; lanes.forEach((x, i) => { if (x.kind === 'marker' || x.kind === 'inst') at = i + 1; });
          lanes.splice(at, 0, l);
        } else if (kind === 'auto') { // under the track that plays its tool (and its other automation), else at the end
          let at = -1; lanes.forEach((x, i) => { if ((x.kind === 'inst' || x.kind === 'auto') && x.target === l.target) at = i; });
          if (at >= 0) lanes.splice(at + 1, 0, l); else lanes.push(l);
        } else lanes.push(l);
        if (kind === 'audio') laneNode(l); applyLanes(); return l;
      }
      const INST_COLORS = ['#ff66cc', '#66ffcc', '#ffcc44', '#66aaff', '#ff8855', '#bb88ff'];
      addLane('marker'); addLane('pattern'); addLane('audio'); addLane('audio');

      // ---- instruments + note clips (2.1)
      // 3.53: each instrument lane's knobs (what a note can set for itself — the piano roll's expression lanes)
      function knobsOf() {
        const o = {};
        lanes.forEach(l => { if ((l.kind !== 'inst' && l.kind !== 'auto') || !l.target || o[l.target]) return; const r = K.registry.get(l.target); if (!r) return;
          o[l.target] = (r.descriptor.config || []).filter(c => !c.hidden && !c.settingsOnly && (((c.type === 'number' || c.type === 'integer') && isFinite(c.min) && isFinite(c.max)) || (c.type === 'enum' && (c.options || []).length > 1)))
            .map(c => { let val; try { val = K.registry.readParam(ctx.id, l.target, c.key); } catch (e) {} return { key: c.key, label: c.label || c.key, group: c.group || '', type: c.type, min: c.min, max: c.max, step: c.step, unit: c.unit || '', options: c.options, def: c.default, val: val === undefined ? c.default : val }; });   // 3.58 val: where the tool's knob is now (the inspector shows it)
          if (isInstrument(r)) o[l.target].unshift({ key: PITCH.key, label: '〰 Pitch (bend the track)', group: '', type: 'number', min: PITCH.min, max: PITCH.max, step: PITCH.step, unit: 'st', def: 0, lane: true }); });
        return o;
      }
      // 3.59 the piano roll is the tool's own editor: who each track's tool is, and its presets
      function toolInfo() {
        const o = {}; lanes.forEach(l => { if (l.kind !== 'inst' || !l.target || o[l.target]) return; const r = K.registry.get(l.target); if (!r) return;
          const d = (window.OrganismFactory && OrganismFactory.def(r.organism_id)) || r.descriptor || {};
          o[l.target] = { id: r.organism_id, label: d.label || r.organism_id, icon: d.icon || '', accent: d.accent || '', category: d.category || '', presets: Object.keys(d.presets || {}).slice(0, 200) }; });
        return o;
      }
      const isTrackTool = (t) => lanes.some(l => l.kind === 'inst' && l.target === t) && K.registry.has(t);
      // turn the tool's own knob / load its preset from the roll — the same message its window sends
      ctx.onUI('tool_set', { type: 'object', required: ['target', 'key'] }, (p) => { if (!isTrackTool(p.target) || !knobCfg(p.target, p.key) || p.key[0] === '@') return ctx.fault('RUNTIME_002', 'tool_set ' + p.target + '.' + p.key); K.bus.publish('ui:config_change:' + p.target, { key: p.key, value: p.value }); syncSoon(); });
      ctx.onUI('tool_preset', { type: 'object', required: ['target', 'name'] }, (p) => { if (!isTrackTool(p.target)) return ctx.fault('RUNTIME_002', 'tool_preset ' + p.target); K.bus.publish('ui:preset_load:' + p.target, { name: p.name }); syncSoon(); });
      let syncT = null; const syncSoon = () => { clearTimeout(syncT); syncT = setTimeout(() => sync(), 60); };
      function instruments() {
        return K.registry.list().filter(r => r.instance_id !== ctx.id && isInstrument(r))
          .map(r => ({ value: r.instance_id, label: (r.descriptor.icon ? r.descriptor.icon + ' ' : '') + (r.descriptor.label || r.organism_id) + ' ·' + r.instance_id.split('-').slice(-1)[0], organism: r.organism_id }));
      }
      const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
      // 3.53 per-note settings: a note may carry p = { knob: value } — that tool's knob for this note only (numbers / strings,
      // at most 16 keys); the tool checks the values against its own ranges when the note plays
      function cleanP(p) {
        if (!p || typeof p !== 'object') return null; const o = {};
        Object.keys(p).slice(0, 16).forEach(k => { const v = p[k]; if (/^[A-Za-z][\w.]{0,40}$/.test(k) && ((typeof v === 'number' && isFinite(v)) || (typeof v === 'string' && v.length <= 40) || typeof v === 'boolean')) o[k] = v; });
        return Object.keys(o).length ? o : null;
      }
      // 3.65 per-note CURVES: c = { knob: [[t, value], …] } — that knob moves along the curve over this note (t: 0 = the note's start,
      // 1 = its end, so a resized note stretches its curves and a moved or copied one keeps them). Number knobs only (the tool checks
      // keys and ranges when the note plays); at most 8 knobs, 64 points each, sorted by t. MONOPHONIC by design: the knob is the tool's,
      // so two overlapping notes with curves for the same knob take it in turn (the later note wins) — meant for one line, a bass.
      // 3.67 a point may carry the Bézier handle of the segment that ends at it: [t, value, [hx 0…1, handle value]] (see sdk-music).
      const logOf = (c) => c && c.unit === 'Hz' && c.min > 0 && c.max / c.min >= 20 ? c : null;   // a curved segment bends in log on these
      const segAt = (a, b, x, lg) => { if (!(b[0] > a[0])) return b[1]; const h = b[2]; if (!h) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
        if (lg) { const L = (v) => Math.log(Math.max(lg.min, +v)); return Math.exp(segAt([a[0], L(a[1])], [b[0], L(b[1]), [h[0], L(h[1])]], x)); }
        const cx = a[0] + h[0] * (b[0] - a[0]), A = a[0] - 2 * cx + b[0], B = 2 * (cx - a[0]), C = a[0] - x; let u = Math.abs(A) < 1e-12 ? -C / B : (-B + Math.sqrt(Math.max(0, B * B - 4 * A * C))) / (2 * A); u = clamp(u, 0, 1);
        return (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * h[1] + u * u * b[1]; };
      // a curve with its handles turned into short straight pieces (what cutting a note does to a curved segment)
      const flatten = (pts, lg) => { if (!pts.some(q => q[2])) return pts; const out = [pts[0].slice(0, 2)]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i];
        if (b[2]) for (let j = 1; j < 8; j++) { const x = a[0] + (b[0] - a[0]) * j / 8; out.push([x, segAt(a, b, x, lg)]); } out.push(b.slice(0, 2)); } return out; };
      function cleanC(c) {
        if (!c || typeof c !== 'object' || Array.isArray(c)) return null; const o = {};
        Object.keys(c).slice(0, 8).forEach(k => {
          if (!/^[A-Za-z][\w.]{0,40}$/.test(k) || !Array.isArray(c[k])) return;
          const seen = new Set(), pts = c[k].filter(q => Array.isArray(q) && isFinite(+q[0]) && isFinite(+q[1]))
            .map(q => { const o = [Math.round(clamp(+q[0], 0, 1) * 10000) / 10000, +(+q[1]).toPrecision(6)]; if (Array.isArray(q[2]) && isFinite(+q[2][0]) && isFinite(+q[2][1])) o.push([Math.round(clamp(+q[2][0], 0, 1) * 10000) / 10000, +(+q[2][1]).toPrecision(6)]); return o; }).sort((a, b) => a[0] - b[0])
            .filter(q => !seen.has(q[0]) && seen.add(q[0])).slice(0, 64);
          if (pts.length) o[k] = pts;
        });
        return Object.keys(o).length ? o : null;
      }
      // the part of a note's curves between f0 and f1 (fractions of the note), as the curves of that part — a note cut in two keeps
      // the halves of its curves, not two squeezed copies
      function cropC(c, f0, f1, cfgOf) {
        if (!c || !(f1 > f0)) return c || null; const o = {};
        Object.keys(c).forEach(k => {
          const pts = flatten(c[k], logOf(cfgOf && cfgOf(k))), at = (x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return b[0] > a[0] ? a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) : b[1]; } return pts[pts.length - 1][1]; };
          const mid = pts.filter(q => q[0] > f0 && q[0] < f1).map(q => [(q[0] - f0) / (f1 - f0), q[1]]);
          o[k] = cleanC({ k: [[0, at(f0)]].concat(mid, [[1, at(f1)]]) }).k;
        });
        return o;
      }
      // 3.65 NOTE BEHAVIOURS — a note's curves (and bend) saved to use again on other notes, other tools:
      //   { id, name, bend?, curves: { role: [[t, f], …] } }   role: 'filter' | 'drive' | 'wobble' | 'knob:<key>' (any other knob)
      //   t: 0…1 across the note · f: 0…1 across the knob's own range (on a frequency knob, as the ear hears it: log)
      // so one behaviour fits a Wobble Bass, a Reese, a Sub — the piano roll matches each role to the track's own knob when it applies
      // it, stretched to the note, reversed or scaled. Built-in ones, plus yours (saved with the project, in this timeline).
      const B_ROLE = /^(filter|drive|wobble|knob:[A-Za-z][\w.]{0,40})$/;
      function cleanBehaviour(x) {
        if (!x || typeof x !== 'object') return null; const name = String(x.name || '').trim().slice(0, 40); if (!name) return null;
        const curves = {}; Object.keys(x.curves || {}).slice(0, 8).forEach(r => { if (!B_ROLE.test(r) || !Array.isArray(x.curves[r])) return;
          const f4 = (v) => Math.round(clamp(+v, 0, 1) * 10000) / 10000;
          const seen = new Set(), pts = x.curves[r].filter(q => Array.isArray(q) && isFinite(+q[0]) && isFinite(+q[1])).map(q => { const o = [f4(q[0]), f4(q[1])]; if (Array.isArray(q[2]) && isFinite(+q[2][0]) && isFinite(+q[2][1])) o.push([f4(q[2][0]), f4(q[2][1])]); return o; })
            .sort((a, b) => a[0] - b[0]).filter(q => !seen.has(q[0]) && seen.add(q[0])).slice(0, 64); if (pts.length) curves[r] = pts; });
        const bend = cleanB(x.bend); if (!Object.keys(curves).length && !bend) return null;
        return Object.assign({ id: /^[\w-]{1,40}$/.test(x.id || '') ? x.id : uid('B'), name }, bend ? { bend } : {}, Object.keys(curves).length ? { curves } : {});
      }
      const FACTORY_BEHAVIOURS = [
        { id: 'f-floor-dive', name: 'Floor Dive', factory: true, bend: { from: 0, to: -24, shape: 'late', at: 0.1 }, curves: { filter: [[0, 0.55], [1, 0.12]] } },
        { id: 'f-late-open', name: 'Filter Opens Late', factory: true, curves: { filter: [[0, 0.1], [0.6, 0.16], [1, 0.95]] } },
        { id: 'f-growl-build', name: 'Growl Build', factory: true, curves: { drive: [[0, 0.15], [1, 0.95]], filter: [[0, 0.35], [1, 0.8]] } },
        { id: 'f-wobble-deepens', name: 'Wobble Deepens', factory: true, curves: { wobble: [[0, 0.2], [0.7, 0.55], [1, 1]] } },
        { id: 'f-talk', name: 'Talk (yoi-yoi)', factory: true, curves: { filter: [[0, 0.2], [0.25, 0.8], [0.5, 0.25], [0.75, 0.85], [1, 0.2]] } },
        { id: 'f-glide-open', name: 'Glide In + Open', factory: true, bend: { from: -12, to: 0, shape: 'early', at: 0 }, curves: { filter: [[0, 0.2], [1, 0.75]] } },
      ];
      let behaviours = [];
      // 3.56 a note's pitch curve: { from, to } semitones (±48), shape, at (where in the note the bend starts) — null if flat
      const BEND_SHAPES = ['smooth', 'linear', 'early', 'late', 'path'];
      function cleanB(b) {
        if (!b || typeof b !== 'object') return null; const r2 = (v) => Math.round(clamp(+v || 0, -48, 48) * 100) / 100;
        const o = { from: r2(b.from), to: r2(b.to), shape: BEND_SHAPES.includes(b.shape) ? b.shape : 'smooth', at: Math.round(clamp(+b.at || 0, 0, 0.95) * 100) / 100 };
        // 3.108 a drawn path: up to 64 points [f 0…1 ascending, semitones ±48]; from / to are its ends
        if (o.shape === 'path') { const P = (Array.isArray(b.path) ? b.path : []).filter(q => Array.isArray(q) && isFinite(q[0]) && isFinite(q[1])).map(q => [Math.round(clamp(+q[0], 0, 1) * 1e4) / 1e4, r2(q[1])]).sort((a, c) => a[0] - c[0]).slice(0, 64);
          if (P.length >= 2) { P[0][0] = 0; P[P.length - 1][0] = 1; o.path = P; o.from = P[0][1]; o.to = P[P.length - 1][1]; o.at = 0; if (P.some(q => q[1])) { const os0 = cleanNoteOsc(b.osc); if (os0) o.osc = os0; return o; } } else o.shape = 'smooth'; }
        const os = cleanNoteOsc(b.osc); if (os) o.osc = os;
        return o.from || o.to || o.osc ? o : null;
      }
      // 3.57 a note's oscillation (vibrato, trill, siren, a wobble that speeds up): rate = a division or Hz, rateTo = where the rate ends
      const NOTE_DIVS = ['4/1', '2/1', '1/1', '1/2', '1/2t', '1/4', '1/4t', '1/8', '1/8t', '1/16', '1/16t', '1/32'], NOTE_OSC = ['sine', 'triangle', 'saw', 'square', 'random'];
      const okRate = (r) => typeof r === 'number' && isFinite(r) ? Math.round(clamp(r, 0.05, 50) * 100) / 100 : NOTE_DIVS.includes(r) ? r : null;
      function cleanNoteOsc(o) {
        if (!o || typeof o !== 'object') return null; const rate = okRate(o.rate), depth = Math.round(clamp(+o.depth || 0, 0, 24) * 100) / 100; if (!rate || !depth) return null;
        const out = { rate, depth, shape: NOTE_OSC.includes(o.shape) ? o.shape : 'sine', fade: Math.round(clamp(+o.fade || 0, 0, 1) * 100) / 100 }, rt = okRate(o.rateTo); if (rt && rt !== rate) out.rateTo = rt; return out;
      }
      // 3.117 a repeatable chance per note and pass (no Math.random: a song plays the same way every time it is played)
      function chanceOf(id, i, pass) { let h = 2166136261; const str = id + ':' + i + ':' + pass; for (let k = 0; k < str.length; k++) { h ^= str.charCodeAt(k); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; }
      function cleanNotes(arr, bars) {
        const max = bars * 16;
        // 3.117 event depth (timeline-depth.spec "Clip depth"): pr chance it plays (0.05…1) · rt ratchet (2…8 hits) · mt microtiming
        // (−0.5…+0.5 of a step). Absent = 1 / 1 / 0, so every song from before plays exactly as it did.
        const pr = (x) => { const v = clamp(+x, 0.05, 1); return isFinite(+x) && v < 1 ? Math.round(v * 100) / 100 : null; };
        const rt = (x) => { const v = Math.round(clamp(+x, 1, 8)); return isFinite(+x) && v > 1 ? v : null; };
        const mt = (x) => { const v = Math.round(clamp(+x, -0.5, 0.5) * 100) / 100; return isFinite(+x) && v !== 0 ? v : null; };
        // W3b a note's SHAPE (the Workshop's fractal modulation tree, components/mod-tree): kept as data so it opens again as it was; what PLAYS
        // is what it compiled into (b.path, c). Plain data only, at most 32 kB.
        // W3d HOW A NOTE PLAYS (x): when (cond: plays — or skips — on pass `at` of every `every`), a chord from the one note (iv: semitones
        // above it, strum in ms, dir up | down | out, fall: velocity lost per voice), the ratchet's shape (rs: even | accel | decel; rv: fade |
        // flat | grow) and humanize per play (ht: ± ms, hv: ± velocity, seeded by the pass — the same pass plays the same). Absent = as before.
        const xn = (x) => {
          if (!x || typeof x !== 'object') return null; const o = {};
          if (x.cond && +x.cond.every > 1) { const ev = Math.round(clamp(+x.cond.every, 2, 16)); o.cond = { every: ev, at: Math.round(clamp(+x.cond.at || 0, 0, ev - 1)) }; if (x.cond.skip) o.cond.skip = true; }
          if (Array.isArray(x.iv)) { const iv = x.iv.map(v => Math.round(clamp(+v, -24, 36))).filter(v => isFinite(v) && v !== 0).slice(0, 6); if (iv.length) { o.iv = iv;
            if (+x.strum > 0) o.strum = Math.round(clamp(+x.strum, 0, 250)); if (['down', 'out'].includes(x.dir)) o.dir = x.dir; if (+x.fall > 0) o.fall = Math.round(clamp(+x.fall, 0, 0.5) * 100) / 100; } }
          if (['accel', 'decel'].includes(x.rs)) o.rs = x.rs; if (['flat', 'grow'].includes(x.rv)) o.rv = x.rv;
          if (+x.tempo > 0 && +x.tempo !== 1) o.tempo = Math.round(clamp(+x.tempo, 0.25, 4) * 1000) / 1000;   // W3f the tool's speed for this note
          if (+x.ht > 0) o.ht = Math.round(clamp(+x.ht, 0, 60)); if (+x.hv > 0) o.hv = Math.round(clamp(+x.hv, 0, 0.4) * 100) / 100;
          return Object.keys(o).length ? o : null;
        };
        const sh = (x) => { if (!x || typeof x !== 'object' || Array.isArray(x)) return null; try { const j = JSON.stringify(x); return j.length <= 32768 ? JSON.parse(j) : null; } catch (e) { return null; } };
        return (Array.isArray(arr) ? arr : []).map(n => ({ s: +n.s, l: +n.l, n: Math.round(+n.n), v: n.v === undefined ? 0.85 : +n.v, p: cleanP(n.p), b: cleanB(n.b), c: cleanC(n.c), sh: sh(n.sh), x: xn(n.x), pr: pr(n.pr), rt: rt(n.rt), mt: mt(n.mt), qs: isFinite(+n.qs) && n.qs !== null && n.qs !== undefined ? Math.round(+n.qs * 192) / 192 : null }))
          .filter(n => isFinite(n.s) && isFinite(n.l) && isFinite(n.n) && isFinite(n.v) && n.s >= 0 && n.s < max)
          .map(n => Object.assign({ s: Math.round(n.s * 192) / 192, l: clamp(Math.round(n.l * 192) / 192, 0.125, max - n.s), n: clamp(n.n, 0, 127), v: clamp(n.v, 0.05, 1) }, n.p ? { p: n.p } : {}, n.b ? { b: n.b } : {}, n.c ? { c: n.c } : {}, n.sh ? { sh: n.sh } : {}, n.x ? { x: n.x } : {}, n.pr ? { pr: n.pr } : {}, n.rt ? { rt: n.rt } : {}, n.mt ? { mt: n.mt } : {}, n.qs !== null && n.qs >= 0 && n.qs !== n.s ? { qs: n.qs } : {}))   // 3.48: 1/192 step — exact for 1/64 and every triplet; 1/128-note minimum
          .sort((a, b) => a.s - b.s || a.n - b.n);
      }
      const snap16 = (b) => Math.max(1, 1 + Math.round((b - 1) * 16) / 16);
      // 3.62 REPEAT ("make it easier to repeat patterns"): a note clip may repeat its first `loop` steps (1/16) across its whole length —
      // stretch the clip and the pattern keeps going; edit the first bars and every repeat follows. 0 / absent = plays once (as before).
      const cleanLoop = (v, bars) => { const L = Math.round(clamp(+v || 0, 0, 128 * 16) * 4) / 4; return L >= 1 && L < bars * 16 ? L : 0; };
      function notesOf(c) {   // what the clip plays, repeats written out (MIDI export, split)
        const L = c.loop || 0; if (!L) return c.notes.slice(); const out = [], max = c.bars * 16;
        for (let o = 0; o < max; o += L) c.notes.forEach(n => { if (n.s >= L || o + n.s >= max) return; out.push(Object.assign({}, n, { s: o + n.s, l: Math.min(n.l, L - n.s, max - o - n.s) })); });
        return out;
      }
      ctx.notesOf = notesOf;
      function instLane(id, target) {
        let lane = lanes.find(l => l.id === id && l.kind === 'inst');
        if (!lane && target) lane = lanes.find(l => l.kind === 'inst' && l.target === target);
        return lane || lanes.find(l => l.kind === 'inst') || addLane('inst', { target: target || null });
      }
      function addNoteClip(o) {
        const lane = instLane(o.lane, o.target);
        const bars = clamp(Math.round(o.bars || 4), 1, 128);
        const c = { id: uid('C'), kind: 'notes', lane: lane.id, name: o.name || lane.name, startBar: snap16(o.startBar || 1), bars, notes: cleanNotes(o.notes, bars) };
        const L = cleanLoop(o.loop, bars); if (L) c.loop = L;
        // 3.270 a clip may carry its own seed (the Song Engine's: song · seed · part · bar): its chance and humanize then play the same every
        // time the song is made, not only within one project (its id is new on each load). Without one, the id as before.
        if ((typeof o.seed === 'string' && o.seed) || Number.isFinite(o.seed)) c.seed = String(o.seed).slice(0, 80);
        if (o.fill && typeof o.fill === 'object') fillNotes(c, o.fill.progression, o.fill.style, o.fill.voicing);
        clips.push(c); sync(); return c;
      }
      ctx.addNoteClip = addNoteClip;
      function fillNotes(c, progression, style, voicing) {
        const pr = PROGRESSIONS[progression] || PROGRESSIONS.anthem, st = FILL_STYLES[style] ? style : 'sustain';
        const vc = ['triad', 'seventh', 'add9', 'sus2', 'power', 'single'].includes(voicing) ? voicing : 'add9';
        const k = ctx.key, notes = [];
        for (let b = 0; b < c.bars; b++) {
          const dg = pr.degrees[b % pr.degrees.length], base = b * 16;
          const chord = vc === 'single' ? [MT.degreeToMidi(dg, 4, k.root, k.scale)] : MT.chord(dg, k.root, k.scale, vc, 4), root = MT.degreeToMidi(dg, 2, k.root, k.scale);
          if (st === 'sustain') chord.forEach(n => notes.push({ s: base, l: 16, n, v: 0.75 }));
          else if (st === 'future') FUTURE_HITS.forEach(([s, l], i) => chord.forEach(n => notes.push({ s: base + s, l, n, v: i === 0 ? 0.95 : 0.8 })));
          else if (st === 'pluck') for (let e = 0; e < 8; e++) notes.push({ s: base + e * 2, l: 1.5, n: chord[e % chord.length] + (e >= chord.length && e % 2 ? 12 : 0), v: e % 2 ? 0.7 : 0.9 });
          else for (let e = 0; e < 8; e++) notes.push({ s: base + e * 2, l: 1.75, n: root + (e === 7 ? 12 : 0), v: e % 2 ? 0.8 : 1 });
        }
        c.notes = cleanNotes(notes, c.bars);
      }
      ctx.fillNotes = fillNotes;
      const missingTargets = new Set();
      function playNotes(tk) {
        const solo = lanes.some(l => l.solo);
        clips.forEach(c => {
          if (c.kind !== 'notes') return;
          const lane = lanes.find(l => l.id === c.lane);
          if (!lane || lane.kind !== 'inst' || lane.mute || (solo && !lane.solo) || !lane.target) return;
          const local = tk.step16 - Math.round((c.startBar - 1) * 16);
          if (local < 0 || local >= c.bars * 16) return;
          if (!K.registry.has(lane.target)) {
            if (!missingTargets.has(lane.target)) { missingTargets.add(lane.target); ctx.fault('RUNTIME_003', `track ${lane.name}: instrument ${lane.target} not mounted — pick one in the lane header`); }
            return;
          }
          const sd = tk.stepDur || (60 / ctx.bpm / 4), L = c.loop || 0, lp = L ? local % L : local, room = L ? Math.min(L, c.bars * 16 - (local - lp)) : c.bars * 16;
          const pass = Math.floor(tk.step16 / Math.max(1, L || c.bars * 16));   // which time round this clip (or its repeat) is playing
          c.notes.forEach((n, ni) => {
            if (Math.floor(n.s + 1e-9) !== lp || n.s >= room) return;
            if (n.pr && chanceOf(c.seed || c.id, ni, pass) >= n.pr) return;   // 3.117 chance: the same pass always decides the same way
            const x = n.x;
            if (x && x.cond) { const on = pass % x.cond.every === x.cond.at; if (on === !!x.cond.skip) return; }   // W3d when: this pass or not
            const len = Math.min(n.l, room - n.s), hits = n.rt || 1, each = len * sd / hits;
            const jt = x && x.ht ? (chanceOf((c.seed || c.id) + '~t', ni, pass) * 2 - 1) * x.ht / 1000 : 0, jv = x && x.hv ? (chanceOf((c.seed || c.id) + '~v', ni, pass) * 2 - 1) * x.hv : 0;
            const t0 = tk.time + (n.s - lp + (n.mt || 0)) * sd + jt;
            // the ratchet's hits: evenly (as before), speeding up or slowing down — u is where hit k starts, as a fraction of the note
            const at = (k) => !x || !x.rs ? k / hits : x.rs === 'accel' ? Math.pow(k / hits, 0.6) : 1 - Math.pow(1 - k / hits, 0.6);
            const velK = (k) => hits <= 1 ? n.v : !x || !x.rv ? Math.max(0.05, n.v * (1 - 0.1 * k / hits)) : x.rv === 'flat' ? n.v : Math.min(1, n.v * (0.7 + 0.3 * (k + 1) / hits));
            // the chord: the note and its voices, strummed in their order
            const vs = [0].concat((x && x.iv) || []), order = !x || !x.dir ? vs : x.dir === 'down' ? vs.slice().sort((a, b) => b - a) : vs.slice().sort((a, b) => Math.abs(a) - Math.abs(b));
            order.forEach((iv, vi) => {
              const strum = x && x.strum ? vi * x.strum / 1000 : 0, fall = x && x.fall ? 1 - x.fall * vi : 1;
              const shaped = !!(x && x.rs);   // even hits keep the arithmetic they always had (a note with no x plays exactly as before)
              for (let k = 0; k < hits; k++) { const u0 = at(k), u1 = at(k + 1);
                const time = (hits > 1 && shaped ? Math.max(tk.time, t0 + u0 * len * sd) : Math.max(tk.time, t0) + k * each) + strum;
                const dur = hits > 1 ? (shaped ? (u1 - u0) * len * sd * 0.85 : each * 0.85) : Math.max(0.01, len * sd * 0.98 - strum);
                ctx.emit('note:trigger', Object.assign({ target: lane.target, note: clamp(n.n + iv, 0, 127), velocity: x ? clamp((velK(k) + jv) * fall, 0.05, 1) : velK(k), time, duration: dur }, n.p ? { params: n.p } : {}, n.b && hits === 1 ? { bend: n.b } : {}, n.c ? { curves: n.c } : {}, x && x.tempo ? { tempo: x.tempo } : {})); }
            });
          });
        });
      }

      async function bufferOf(hash) {
        if (buffers.has(hash)) return buffers.get(hash);
        const a = K.assets.get(hash); if (!a) { ctx.fault('ASSET_001', 'timeline: asset ' + hash + ' not found'); return null; }
        const b = a.decoded || await K.assets.decode(hash); if (!b) return null;
        buffers.set(hash, b); peaksCache.set(hash, dsp.peaks(b, 400)); return b;
      }
      function songEnd() { let e = 1; clips.forEach(c => { e = Math.max(e, c.kind === 'audio' ? c.startBar + c.lengthSec / barSec() : c.startBar + c.bars); }); markers.forEach(m => { e = Math.max(e, m.bar); }); return Math.ceil(e - 1); }
      ctx.songEnd = songEnd;

      // ---- scheduling
      function stopAll(t) { scheduled.forEach(s => { try { s.src.stop(Math.max(t, ac.currentTime)); } catch (e) {} }); scheduled = []; }
      function scheduleFrom(posBar, t0) {
        playT0 = t0; playPos = posBar;
        const solo = lanes.some(l => l.solo);
        clips.filter(c => c.kind === 'audio').forEach(c => {
          const lane = lanes.find(l => l.id === c.lane); if (!lane) return;
          const b = buffers.get(c.assetHash); if (!b) return;
          const clipEndBar = c.startBar + c.lengthSec / barSec();
          if (clipEndBar <= posBar) return;
          const startIn = (c.startBar - posBar) * barSec();              // seconds from t0 (may be negative)
          const when = t0 + Math.max(0, startIn);
          const skip = Math.max(0, -startIn);                           // play from mid-clip: offset = P − clipStart
          const src = ac.createBufferSource(); src.buffer = b; src.loop = !!c.loop;
          if (c.loop) { src.loopStart = c.offsetSec; src.loopEnd = Math.min(b.duration, c.offsetSec + (c.loopLen || b.duration - c.offsetSec)); }
          const g = ac.createGain();
          const fi = c.fadeIn || 0, fo = c.fadeOut || 0, len = c.lengthSec;
          // gain envelope in clip-local time, shifted by skip
          const at = (x) => when + (x - skip);
          if (fi > 0 && skip < fi) { g.gain.setValueAtTime(c.gain * (skip / fi), when); g.gain.linearRampToValueAtTime(c.gain, at(fi)); } else g.gain.setValueAtTime(c.gain, when);
          if (fo > 0) { const s0 = Math.max(skip, len - fo); g.gain.setValueAtTime(c.gain * Math.min(1, (len - s0) / fo), at(s0)); g.gain.linearRampToValueAtTime(0, at(len)); }
          src.connect(g); g.connect(laneNode(lane).g);
          const offset = c.loop ? c.offsetSec + (skip % (src.loopEnd - src.loopStart || 1)) : c.offsetSec + skip;
          src.start(when, offset, c.loop ? undefined : Math.max(0, len - skip));
          if (c.loop) src.stop(at(len));
          scheduled.push({ src, g, clipId: c.id, when });
          ctx.track(src);
          src.onended = () => { try { g.disconnect(); } catch (e) {} ctx.untrack(src); };
          ctx.emit('timeline:clip_play', { clip_id: c.id, lane_id: lane.id, asset_id: c.assetHash, position_sec: offset, time: when });
        });
        markers.forEach(m => { if (m.bar >= posBar - 1e-6) ctx.emit('timeline:marker', { name: m.name, bar: m.bar, time: t0 + (m.bar - posBar) * barSec() }); });
        // pattern clips covering the start position → cue now
        clips.filter(c => c.kind === 'pattern' && c.startBar <= posBar + 1e-6 && c.startBar + c.bars > posBar).forEach(c => { if (c.target) ctx.emit('seq:pattern_cue', { target: c.target, slot: c.slot }); });
      }
      ctx.scheduleFrom = scheduleFrom; ctx.scheduled = () => scheduled;
      ctx.onPlay((p) => { playing = true; stopAll(p.time); scheduleFrom((p.step16 || 0) / 16 + 1, p.time); });
      ctx.onStop((p) => { playing = false; stopAll(p && p.time !== undefined ? p.time : ac.currentTime); ctx.emitUI('playhead_update', { bar: null }); releaseAuto(); endTakes(); });
      ctx.on('transport:loop', null, (p) => { if (!playing) return; stopAll(p.time); scheduleFrom(p.toStep16 / 16 + 1, p.time); });
      ctx.onTick((tk) => {
        curBar = tk.step16 / 16 + 1; lastTk = tk;
        playNotes(tk); playAuto(tk);
        // pattern clips: cue one bar ahead of their start bar
        if (tk.step16 % 16 === 0) clips.forEach(c => { if (c.kind === 'pattern' && c.target && Math.abs(c.startBar - (tk.bar + 1)) < 1e-6) ctx.emit('seq:pattern_cue', { target: c.target, slot: c.slot, bar: c.startBar }); });
        if (tk.sixteenth === 1 || tk.step16 % 4 === 0) ctx.emitUI('playhead_update', { bar: tk.bar + (tk.beat - 1) / 4, beat: tk.beat, position_sec: tk.step16 * tk.stepDur, time: tk.time });
      });

      // ---- asset / recording intake
      async function addAudioClip(hash, name, bar, laneId) {
        const b = await bufferOf(hash); if (!b) return null;
        let lane = lanes.find(l => l.id === laneId) || lanes.find(l => l.kind === 'audio' && !clips.some(c => c.lane === l.id && c.startBar < bar + b.duration / barSec() && c.startBar + c.lengthSec / barSec() > bar)) || addLane('audio');
        const c = { id: uid('C'), kind: 'audio', lane: lane.id, assetHash: hash, name: name || (K.assets.get(hash) || {}).source || 'clip', startBar: bar, offsetSec: 0, lengthSec: b.duration, gain: 1, fadeIn: 0, fadeOut: 0, loop: false };
        clips.push(c); sync(); return c;
      }
      ctx.addAudioClip = addAudioClip;
      ctx.on('asset:ready', OrganismSDK.ASSET_SCHEMA, (p) => {
        const wired = K.wires.list().some(w => w.dst.instanceId === ctx.id && w.dst.hookId === 'tl.hook.asset_in' && w.src.instanceId === p._from);
        if (p.target !== ctx.id && !wired) return;
        addAudioClip(p.hash, p.name, typeof p.bar === 'number' ? p.bar : snapBar(currentBar()));
      });
      ctx.on('transport:recorded', { type: 'object', required: ['arrayBuffer'] }, (p) => {
        if (p.tag) { if (stemWait && p.tag === stemWait.tag) stemWait.res(p); return; }
        const lane = lanes.find(l => l.kind === 'audio' && l.armed); if (!lane) return;
        p.claimed = true;
        const a = K.assets.register(p.arrayBuffer, { name: 'recording-' + new Date().toISOString().slice(11, 19) + '.wav', mime: 'audio/wav' });
        if (p.buffer) { a.decoded = p.buffer; }
        addAudioClip(a.hash, a.source, (p.startStep16 || 0) / 16 + 1, lane.id);
      });
      function currentBar() { return playing ? playPos + Math.max(0, ac.currentTime - playT0) / barSec() : 1; }
      function snapBar(b) {
        const s = P.get('snap'); const q = { none: 0, bar: 1, beat: 0.25, '1/8': 0.125, '1/16': 0.0625 }[s];
        return q ? Math.max(1, 1 + Math.round((b - 1) / q) * q) : Math.max(1, b);
      }
      ctx.snapBar = snapBar;

      // ---- UI hooks
      const drumNames = new Map(); // instance → [{note, name, color}]
      ctx.on('pad:bank-change', { type: 'object', required: ['pads'] }, (p) => {
        if (!p._from || !Array.isArray(p.pads)) return;
        const list = p.pads.map((x, i) => ({ note: typeof x.note === 'number' ? x.note : 36 + i, name: String(x.name || x.sound || 'pad ' + (i + 1)), color: x.color || null }));
        const prev = drumNames.get(p._from); drumNames.set(p._from, list);
        if (!prev || JSON.stringify(prev) !== JSON.stringify(list)) setTimeout(sync, 0);
      });
      function drumNamesLive() { const o = {}; drumNames.forEach((v, k) => { if (K.registry.has(k)) o[k] = v; }); return o; }
      ctx.drumNames = drumNamesLive;
      function sync() {
        applyLanes();
        const peaks = {}; clips.forEach(c => { if (c.kind === 'audio' && peaksCache.has(c.assetHash)) peaks[c.assetHash] = peaksCache.get(c.assetHash); });
        const end = songEnd();
        ctx.emitUI('arrangement_sync', { lanes, clips, markers, peaks, barSec: barSec(), songEnd: end, key: ctx.key, instruments: instruments(), drumNames: drumNamesLive(), knobs: knobsOf(), tools: toolInfo(), recKnobs: recAll, behaviours: FACTORY_BEHAVIOURS.concat(behaviours),
          progressions: Object.keys(PROGRESSIONS).map(k => ({ value: k, label: PROGRESSIONS[k].label })), fillStyles: Object.keys(FILL_STYLES).map(k => ({ value: k, label: FILL_STYLES[k].label })), sequencers: K.registry.byOrganism('eravos.sequencer').map(r => ({ value: r.instance_id, label: '⬛ ' + r.instance_id.split('-').slice(-2).join('') })) });
        ctx.emit('timeline:song_length', { bars: Math.max(end, 1) });
      }
      ctx.sync = sync;
      ctx.onBpm(() => sync());
      ctx.onKey(() => sync());
      ctx.onUI('transport_play', null, () => ctx.emit('ui:transport-play', { toggle: true }));
      ctx.onUI('restart', null, () => ctx.emit('ui:transport-restart', {}));
      // 3.35: jump to the previous / next marker from where the playhead is (prev from just past a marker goes one further back)
      let curBar = 1;
      ctx.on('transport:loop', null, (p) => { if (p && typeof p.toStep16 === 'number') curBar = p.toStep16 / 16 + 1; });
      ctx.on('ui:marker_jump', { type: 'object', required: ['dir'] }, (p) => {
        const ms = markers.map(m => m.bar).sort((a, b) => a - b); if (!ms.length) return;
        const to = p.dir > 0 ? ms.find(b => b > curBar + 0.01) : ms.filter(b => b < curBar - 0.5).pop();
        const bar = to !== undefined ? to : (p.dir > 0 ? null : 1); if (bar === null) return;
        curBar = bar; ctx.emit('ui:transport-seek', { bar }); ctx.emitUI('playhead_update', { bar });
      });
      ctx.curBar = () => curBar;
      ctx.onUI('seek', { type: 'object', required: ['bar'], properties: { bar: { type: 'number', minimum: 1 } } }, (p) => {
        const bar = snapBar(p.bar); curBar = bar;
        ctx.emit('ui:transport-seek', { bar });
        ctx.emit('timeline:seek', { position_sec: (bar - 1) * barSec(), bar: Math.floor(bar), beat: Math.floor(((bar - 1) % 1) * 4) + 1 });
        ctx.emitUI('playhead_update', { bar });
      });
      ctx.onUI('loop_set', { type: 'object' }, (p) => {
        if (p.start !== undefined) P.set('loopStartBar', Math.max(1, Math.round(p.start)));
        if (p.end !== undefined) P.set('loopEndBar', Math.max(P.get('loopStartBar') + 1, Math.round(p.end)));
        if (p.on !== undefined) P.set('loopOn', !!p.on);
        ctx.emit('ui:transport-loop', { on: P.get('loopOn'), start: P.get('loopStartBar'), end: P.get('loopEndBar') });
      });
      function validTarget(t) { const r = t && K.registry.get(t); return !!(r && isInstrument(r)); }
      // ---- 3.53 AUTOMATION LANES — a knob of a tool over song position: points [[bar, value]] (bar 1 = the start; numbers
      // ramp straight between points, choices hold until the next point). Playing: every 16th, four values (each 1/64)
      // go out as knob:live at their audio time; the tool holds the knob there (a live value — never saved, never undone)
      // and gets it back when the song stops. RECORD WHAT YOU PLAY (the trajectory-recorder idea, made for ERAVOS): an armed
      // lane (●) writes the knob as you turn it while the song plays — over what was there in that stretch — thinned when
      // you stop; '⏺ knobs' arms everything: any knob you turn on a track's tool gets its own lane.
      let lastTk = null, recAll = false;
      // 3.57 PITCH — a virtual knob every instrument has: a lane on it bends the whole track over the song (sdk-music lanePitch)
      const PITCH = { key: '@pitch', label: 'Pitch', group: 'PITCH', type: 'number', min: -24, max: 24, step: 0.1, unit: 'st', default: 0 };
      const knobCfg = (target, key) => { const r = K.registry.get(target); if (!r) return null; if (key === '@pitch') return isInstrument(r) ? PITCH : null; return (r.descriptor.config || []).find(c => c.key === key); };
      function cleanPoints(pts, c) {
        const out = []; (Array.isArray(pts) ? pts : []).forEach(q => { if (!Array.isArray(q)) return; const b = +q[0]; let v = q[1]; if (!isFinite(b) || b < 1 || b > 2049) return;
          if (c && c.type === 'enum') { if (!(c.options || []).map(String).includes(String(v))) return; v = c.options.find(o => String(o) === String(v)); }
          else { v = +v; if (!isFinite(v)) return; if (c && isFinite(c.min) && isFinite(c.max)) v = clamp(v, c.min, c.max); }
          out.push([Math.round(b * 1e4) / 1e4, v]); });
        out.sort((a, b) => a[0] - b[0]); return out.filter((q, i) => !i || q[0] !== out[i - 1][0] || (out[i - 1] = q, false)).slice(0, 4000);
      }
      function valueAt(pts, bar, c) {
        if (!pts.length) return undefined; if (bar <= pts[0][0]) return pts[0][1]; const L = pts[pts.length - 1]; if (bar >= L[0]) return L[1];
        let i = 1; while (pts[i][0] < bar) i++; const a = pts[i - 1], b = pts[i];
        if (c && c.type === 'enum' || typeof a[1] !== 'number') return a[1];
        const v = a[1] + (b[1] - a[1]) * (bar - a[0]) / (b[0] - a[0]); return c && c.type === 'integer' ? Math.round(v) : +v.toFixed(6);
      }
      ctx.valueAt = valueAt;
      // 3.57 OSCILLATE — a lane can swing around its curve: rate (a note division, locked to the song) or Hz, depth in the knob's
      // own units (semitones on Pitch), a shape. The phase is the song position, so every pass through the bar sounds the same.
      const RATE_DIV = { '4/1': 1 / 16, '2/1': 1 / 8, '1/1': 0.25, '1/2': 0.5, '1/2t': 0.75, '1/4': 1, '1/4t': 1.5, '1/8': 2, '1/8t': 3, '1/16': 4, '1/16t': 6, '1/32': 8 };
      const OSC_SHAPES = ['sine', 'triangle', 'saw', 'square', 'random'];
      function cleanOsc(o, c) {
        if (!o || typeof o !== 'object' || !c || c.type === 'enum') return null;
        const rate = typeof o.rate === 'number' ? clamp(o.rate, 0.05, 20) : RATE_DIV[o.rate] ? o.rate : null, half = (c.max - c.min) / 2, depth = clamp(+o.depth || 0, 0, half);
        if (!rate || !depth) return null; return { rate, depth: +depth.toFixed(4), shape: OSC_SHAPES.includes(o.shape) ? o.shape : 'sine' };
      }
      const wave = (shape, ph) => { const f = ph - Math.floor(ph); if (shape === 'triangle') return 1 - 4 * Math.abs(f - 0.5); if (shape === 'saw') return 2 * f - 1; if (shape === 'square') return f < 0.5 ? 1 : -1;
        if (shape === 'random') { const x = Math.sin(Math.floor(ph) * 12.9898 + 78.233) * 43758.5453; return 2 * (x - Math.floor(x)) - 1; } return Math.sin(2 * Math.PI * f); };
      function oscAt(o, bar, beatSec, v, c) {
        const beats = (bar - 1) * 4, ph = typeof o.rate === 'number' ? beats * beatSec * o.rate : beats * RATE_DIV[o.rate];
        let x = v + o.depth * wave(o.shape, ph); x = clamp(x, c.min, c.max); return c.type === 'integer' ? Math.round(x) : +x.toFixed(4);
      }
      ctx.oscAt = oscAt; ctx.cleanOsc = cleanOsc;
      const sentAuto = new Map();   // lane id → last value sent
      function playAuto(tk) {
        const solo = lanes.some(l => l.solo);
        lanes.forEach(l => {
          if (l.kind !== 'auto' || l.mute || (solo && !l.solo) || !l.target || !l.key || (!l.points.length && !l.osc) || !K.registry.has(l.target)) return;
          if (l.rec && takes.has(l.id)) return;   // writing: your hand has the knob
          const c = knobCfg(l.target, l.key), os = l.osc && c && c.type !== 'enum' ? l.osc : null, N = os ? 8 : 4;
          if (os && !l.points.length && l._base === undefined) l._base = l.key === '@pitch' ? 0 : +K.registry.readParam(ctx.id, l.target, l.key) || 0;
          for (let k = 0; k < N; k++) {
            const bar = (tk.step16 + k / N) / 16 + 1; let v = l.points.length ? valueAt(l.points, bar, c) : l._base;
            if (os && v !== undefined) { v = oscAt(os, bar, tk.stepDur * 4, v, c); }
            if (v === undefined || sentAuto.get(l.id) === v) continue; sentAuto.set(l.id, v);
            ctx.emit('knob:live', { target: l.target, key: l.key, value: v, time: tk.time + k * tk.stepDur / N });
          }
        });
      }
      function releaseAuto() { lanes.forEach(l => { delete l._base; if (l.kind === 'auto' && l.target && l.key && sentAuto.has(l.id)) ctx.emit('knob:live', { target: l.target, key: l.key, value: null }); }); sentAuto.clear(); }
      ctx.playAuto = playAuto;
      // -- recording: a take per lane — points written while the song plays, thinned when it stops
      const takes = new Map(), watched = new Map();   // lane id → { from, pts } · target → unsubscribe
      const songBar = () => { if (!lastTk) return curBar || 1; const dt = Math.max(0, ac.currentTime - lastTk.time); return (lastTk.step16 + dt / (lastTk.stepDur || 0.125)) / 16 + 1; };
      ctx.songBar = songBar;
      function heard(target, p) {
        if (!playing || !p || typeof p.key !== 'string') return;
        let l = lanes.find(x => x.kind === 'auto' && x.target === target && x.key === p.key && x.rec);
        if (!l && recAll && lanes.some(x => x.kind === 'inst' && x.target === target)) { const c = knobCfg(target, p.key); if (!c || !(c.type === 'number' || c.type === 'integer' || c.type === 'enum')) return; l = addLane('auto', { target, key: p.key, name: (c.label || p.key), rec: true }); }
        if (!l) return;
        const c = knobCfg(target, p.key), bar = songBar(); let t = takes.get(l.id);
        if (!t) { t = { from: bar, pts: [] }; takes.set(l.id, t); }
        const v = c && c.type === 'enum' ? p.value : +p.value; if (v === undefined || (typeof v === 'number' && !isFinite(v))) return;
        t.pts.push([bar, v]);
        l.points = cleanPoints(l.points.filter(q => q[0] < t.from - 1e-6 || q[0] > bar + 1e-6).concat(t.pts), c);   // over what was there, live
        ctx.emitUI('auto_live', { id: l.id, points: l.points });
      }
      function thin(pts, eps) {   // Ramer–Douglas–Peucker on (bar, value): keeps the shape, drops the redundant points
        if (pts.length < 3 || typeof pts[0][1] !== 'number') return pts;
        const span = Math.max(1e-9, Math.max(...pts.map(q => q[1])) - Math.min(...pts.map(q => q[1]))), keep = new Array(pts.length).fill(false); keep[0] = keep[pts.length - 1] = true;
        const st = [[0, pts.length - 1]];
        while (st.length) { const [a, b] = st.pop(); let mx = 0, at = -1; for (let i = a + 1; i < b; i++) { const t = (pts[i][0] - pts[a][0]) / ((pts[b][0] - pts[a][0]) || 1), y = pts[a][1] + (pts[b][1] - pts[a][1]) * t, d = Math.abs(pts[i][1] - y) / span; if (d > mx) { mx = d; at = i; } } if (mx > eps && at > 0) { keep[at] = true; st.push([a, at], [at, b]); } }
        return pts.filter((_, i) => keep[i]);
      }
      function endTakes() {
        if (!takes.size) return;
        takes.forEach((t, id) => { const l = lanes.find(x => x.id === id); if (!l) return; const c = knobCfg(l.target, l.key); const mine = l.points.filter(q => q[0] >= t.from - 1e-6 && q[0] <= t.pts[t.pts.length - 1][0] + 1e-6); l.points = cleanPoints(l.points.filter(q => !mine.includes(q)).concat(thin(mine, 0.005)), c); });
        takes.clear(); sync();
      }
      function watch() {   // listen to the knobs of every tool an armed lane (or ⏺ knobs) is recording
        const want = new Set(); lanes.forEach(l => { if (l.kind === 'auto' && l.rec && l.target) want.add(l.target); if (recAll && l.kind === 'inst' && l.target) want.add(l.target); });
        watched.forEach((un, t) => { if (!want.has(t)) { un(); watched.delete(t); } });
        want.forEach(t => { if (!watched.has(t)) watched.set(t, ctx.on('ui:config_change:' + t, null, (p) => heard(t, p))); });
      }
      ctx.onUI('auto_points', { type: 'object', required: ['id', 'points'] }, (p) => { const l = lanes.find(x => x.id === p.id && x.kind === 'auto'); if (!l) return ctx.fault('RUNTIME_002', 'automation lane ' + p.id); l.points = cleanPoints(p.points, knobCfg(l.target, l.key)); sentAuto.delete(l.id); sync(); });
      ctx.onUI('rec_knobs', { type: 'object', required: ['on'] }, (p) => { recAll = !!p.on; watch(); sync(); });
      ctx.onUI('lane_add', { type: 'object', required: ['kind'] }, (p) => {
        if (!['audio', 'pattern', 'marker', 'inst', 'auto'].includes(p.kind)) return ctx.fault('RUNTIME_002', 'lane kind');
        if (p.kind === 'auto') {
          const c = p.target && p.key && knobCfg(p.target, p.key); if (!c) return ctx.fault('RUNTIME_002', 'automation: ' + p.target + ' has no knob ' + p.key);
          const ln = addLane('auto', { target: p.target, key: p.key, name: p.name || c.label || p.key, points: cleanPoints(p.points, c), rec: !!p.rec }); const os = cleanOsc(p.osc, c); if (os) ln.osc = os; watch(); sync(); return;
        }
        if (p.kind === 'inst') {
          if (p.target && !validTarget(p.target)) return ctx.fault('RUNTIME_002', 'lane target ' + p.target + ' is not an instrument');
          const r = p.target && K.registry.get(p.target), o = { target: p.target || null }, nm = p.name || (r && r.descriptor.label);
          if (nm) o.name = nm;
          addLane('inst', o);
        } else addLane(p.kind);
        sync();
      });
      ctx.onUI('lane_edit', { type: 'object', required: ['id', 'patch'] }, (p) => {
        const l = lanes.find(x => x.id === p.id); if (!l) return ctx.fault('RUNTIME_002', 'lane ' + p.id);
        if (p.patch.target !== undefined) {
          if (l.kind !== 'inst') return ctx.fault('RUNTIME_002', 'only instrument lanes have a target');
          if (p.patch.target !== null && !validTarget(p.patch.target)) return ctx.fault('RUNTIME_002', 'lane target ' + p.patch.target + ' is not an instrument');
          l.target = p.patch.target; missingTargets.delete(l.target);
        }
        ['name', 'color', 'gain', 'pan', 'mute', 'solo', 'armed'].forEach(k => { if (p.patch[k] !== undefined) l[k] = p.patch[k]; });
        if (l.kind === 'auto' && p.patch.rec !== undefined) { l.rec = !!p.patch.rec; watch(); }
        if (l.kind === 'auto' && p.patch.osc !== undefined) { const o = cleanOsc(p.patch.osc, knobCfg(l.target, l.key)); if (o) l.osc = o; else delete l.osc; delete l._base; sentAuto.delete(l.id); }
        if (l.kind === 'auto' && p.patch.mute && sentAuto.has(l.id)) { ctx.emit('knob:live', { target: l.target, key: l.key, value: null }); sentAuto.delete(l.id); }
        if (p.patch.armed) lanes.forEach(o => { if (o !== l) o.armed = false; }); sync();
      });
      ctx.onUI('lane_remove', { type: 'object', required: ['id'] }, (p) => { const gone = lanes.find(l => l.id === p.id); if (gone && gone.kind === 'auto' && gone.target && sentAuto.has(gone.id)) { ctx.emit('knob:live', { target: gone.target, key: gone.key, value: null }); sentAuto.delete(gone.id); } lanes = lanes.filter(l => l.id !== p.id); clips = clips.filter(c => c.lane !== p.id); const n = laneNodes.get(p.id); if (n) { n.g.disconnect(); n.p.disconnect(); laneNodes.delete(p.id); } sync(); });
      ctx.onUI('clip_add', { type: 'object', required: ['kind'] }, async (p) => {
        if (p.kind === 'audio') { if (!p.hash) return ctx.fault('RUNTIME_002', 'clip_add audio needs hash'); await addAudioClip(p.hash, p.name, snapBar(p.startBar || 1), p.lane); }
        else if (p.kind === 'notes') addNoteClip(p);
        else if (p.kind === 'pattern') { let lane = lanes.find(l => l.id === p.lane) || lanes.find(l => l.kind === 'pattern') || addLane('pattern'); clips.push({ id: uid('C'), kind: 'pattern', lane: lane.id, target: p.target || (K.registry.byOrganism('eravos.sequencer')[0] || {}).instance_id || null, slot: p.slot || 'A', startBar: Math.max(1, Math.round(p.startBar || 1)), bars: Math.max(1, Math.round(p.bars || 4)) }); sync(); }
      });
      ctx.onUI('clip_edit', { type: 'object', required: ['id', 'patch'] }, (p) => {
        const c = clips.find(x => x.id === p.id); if (!c) return ctx.fault('RUNTIME_002', 'clip ' + p.id);
        const ok = c.kind === 'audio' ? ['startBar', 'offsetSec', 'lengthSec', 'gain', 'fadeIn', 'fadeOut', 'loop', 'lane', 'name'] : c.kind === 'notes' ? ['startBar', 'bars', 'lane', 'name', 'notes', 'loop'] : ['startBar', 'bars', 'slot', 'target', 'lane'];
        if (p.patch.lane !== undefined) { const nl = lanes.find(l => l.id === p.patch.lane); const want = c.kind === 'audio' ? 'audio' : c.kind === 'notes' ? 'inst' : 'pattern'; if (!nl || nl.kind !== want) return ctx.fault('RUNTIME_002', `clip ${c.id} cannot move to lane ${p.patch.lane}`); }
        Object.keys(p.patch).forEach(k => { if (ok.includes(k)) c[k] = p.patch[k]; });
        if (c.kind === 'audio') { const b = buffers.get(c.assetHash); c.startBar = Math.max(1, c.startBar); c.offsetSec = Math.max(0, Math.min(b ? b.duration - 0.01 : 1e9, c.offsetSec)); if (!c.loop && b) c.lengthSec = Math.max(0.01, Math.min(b.duration - c.offsetSec, c.lengthSec)); c.fadeIn = Math.max(0, Math.min(c.lengthSec, c.fadeIn)); c.fadeOut = Math.max(0, Math.min(c.lengthSec - c.fadeIn, c.fadeOut)); }
        else if (c.kind === 'notes') { c.startBar = snap16(+c.startBar || 1); c.bars = clamp(Math.round(+c.bars || 1), 1, 128); c.notes = cleanNotes(c.notes, c.bars); const L = cleanLoop(c.loop, c.bars); if (L) c.loop = L; else delete c.loop; }
        else { c.startBar = Math.max(1, Math.round(c.startBar)); c.bars = Math.max(1, Math.round(c.bars)); }
        sync();
      });
      ctx.onUI('clip_remove', { type: 'object', required: ['id'] }, (p) => { clips = clips.filter(c => c.id !== p.id); sync(); });
      function split(id, bar) {
        const c = clips.find(x => x.id === id); if (!c) return null;
        if (c.kind === 'audio') {
          const cut = (bar - c.startBar) * barSec(); if (cut <= 0.005 || cut >= c.lengthSec - 0.005) return null;
          const d = Object.assign({}, c, { id: uid('C'), startBar: bar, offsetSec: c.offsetSec + cut, lengthSec: c.lengthSec - cut, fadeIn: 0 });
          c.lengthSec = cut; c.fadeOut = 0; clips.push(d); sync(); return [c, d];
        }
        const nb = Math.round(bar - c.startBar); if (nb <= 0 || nb >= c.bars) return null;
        if (c.kind === 'notes') {
          const cut = nb * 16, left = [], right = [];
          if (c.loop) { c.notes = notesOf(c); delete c.loop; }   // 3.62: a repeating clip is written out, then cut
          c.notes.forEach(n => { if (n.s < cut) { const l = Math.min(n.l, cut - n.s), a = Object.assign({}, n, { l }); if (n.c && l < n.l) { const ln = lanes.find(x => x.id === c.lane); a.c = cropC(n.c, 0, l / n.l, (key) => ln && ln.target ? knobCfg(ln.target, key) : null); } left.push(a); } else right.push(Object.assign({}, n, { s: n.s - cut })); });   // 3.65 a cut note keeps its part of its curves
          const d = { id: uid('C'), kind: 'notes', lane: c.lane, name: c.name, startBar: c.startBar + nb, bars: c.bars - nb, notes: right };
          c.bars = nb; c.notes = left; clips.push(d); sync(); return [c, d];
        }
        const d = Object.assign({}, c, { id: uid('C'), startBar: c.startBar + nb, bars: c.bars - nb }); c.bars = nb; clips.push(d); sync(); return [c, d];
      }
      ctx.split = split;
      ctx.onUI('clip_split', { type: 'object', required: ['id', 'bar'] }, (p) => split(p.id, p.bar));
      // 3.62 FRAME SPLIT — James, 2026-10-23: "you select a frame in the timine and clit split to cut a pattern in half". Every clip on
      // the given lanes that a cut line falls inside is cut there (a frame = two lines: its start and its end; a click = one line).
      // Note and pattern clips cut on whole bars (their length is in bars); audio cuts where the line is. One undo step.
      function splitAt(laneIds, bars, quiet) {
        const ids = new Set(laneIds || []), cuts = Array.from(new Set((bars || []).map(Number).filter(isFinite))).sort((a, b) => a - b), made = [];
        cuts.forEach(bar => clips.filter(c => ids.has(c.lane)).forEach(c => {
          const len = c.kind === 'audio' ? c.lengthSec / barSec() : c.bars, at = c.kind === 'audio' ? bar : Math.round(bar);
          if (at > c.startBar + 1e-6 && at < c.startBar + len - 1e-6) { const r = split(c.id, at); if (r) made.push(r[1].id); }
        }));
        if (!made.length && !quiet) ctx.emitUI('export_state', { error: 'Split: no clip crosses that line' + (cuts.length > 1 ? 's' : '') + ' (note and pattern clips cut on whole bars).' });
        return made;
      }
      ctx.splitAt = splitAt;
      ctx.onUI('clip_split_at', { type: 'object', required: ['lanes', 'bars'] }, (p) => splitAt(p.lanes, p.bars));
      // 3.114 "let me select where and right click": a selected stretch (bars a…b over some lanes) emptied — cut at its edges, then every clip
      // inside it removed (note and pattern clips cut on whole bars, so a stretch inside one bar removes nothing of those)
      ctx.onUI('clip_clear_at', { type: 'object', required: ['lanes', 'a', 'b'] }, (p) => {
        const ids = new Set(p.lanes || []), a = +p.a, b = +p.b; if (!(b > a)) return;
        const cutA = (c) => c.kind === 'audio' ? a : Math.round(a), cutB = (c) => c.kind === 'audio' ? b : Math.round(b);
        splitAt(p.lanes, [a, b], true);
        const len = (c) => c.kind === 'audio' ? c.lengthSec / barSec() : c.bars;
        const gone = clips.filter(c => ids.has(c.lane) && c.startBar >= cutA(c) - 1e-6 && c.startBar + len(c) <= cutB(c) + 1e-6);
        if (!gone.length) { ctx.emitUI('export_state', { error: 'Nothing to delete in that stretch (note and pattern clips go by whole bars).' }); return; }
        const set = new Set(gone.map(c => c.id)); clips = clips.filter(c => !set.has(c.id)); sync();
      });
      // 3.120 SECTIONS (timeline-depth.spec "Resolution levels": project › sections › tracks…): a section is the stretch from a marker to
      // the next (or to the end). Whole-song edits on it, every track at once, everything after it moving with it — clips, markers and
      // automation points:  duplicate (a copy right after it) · delete (taken out, the gap closed). One undo step each.
      ctx.onUI('section_op', { type: 'object', required: ['op', 'a', 'b'] }, (p) => {
        const a = Math.round(+p.a), b = Math.round(+p.b), span = b - a; if (!(span >= 1) || a < 1) return;
        const all = lanes.map(l => l.id), len = (c) => c.kind === 'audio' ? c.lengthSec / barSec() : c.bars;
        splitAt(all, [a, b], true);
        const inside = (c) => c.startBar >= a - 1e-6 && c.startBar + len(c) <= b + 1e-6, after = (x) => x >= b - 1e-6;
        const autos = lanes.filter(l => l.kind === 'auto' && Array.isArray(l.points));
        if (p.op === 'duplicate') {
          const copies = clips.filter(inside).map(c => Object.assign(JSON.parse(JSON.stringify(c)), { id: uid('C'), startBar: c.startBar + span }));
          clips.forEach(c => { if (after(c.startBar)) c.startBar += span; });
          clips = clips.concat(copies);
          const mk = markers.filter(m => m.bar >= a - 1e-6 && m.bar < b - 1e-6).map(m => Object.assign({}, m, { bar: m.bar + span }));
          markers.forEach(m => { if (after(m.bar)) m.bar += span; }); markers = markers.concat(mk);
          autos.forEach(l => { const cp = l.points.filter(q => q[0] >= a - 1e-6 && q[0] < b - 1e-6).map(q => [q[0] + span].concat(q.slice(1)));
            l.points = l.points.map(q => after(q[0]) ? [q[0] + span].concat(q.slice(1)) : q).concat(cp).sort((x, y) => x[0] - y[0]); });
        } else if (p.op === 'delete') {
          clips = clips.filter(c => !inside(c)); clips.forEach(c => { if (after(c.startBar)) c.startBar -= span; });
          markers = markers.filter(m => !(m.bar >= a - 1e-6 && m.bar < b - 1e-6)); markers.forEach(m => { if (after(m.bar)) m.bar -= span; });   // its own marker goes with it
          const seen = new Set(); markers = markers.filter(m => { const k = m.bar; if (seen.has(k)) return false; seen.add(k); return true; });
          autos.forEach(l => { l.points = l.points.filter(q => !(q[0] >= a - 1e-6 && q[0] < b - 1e-6)).map(q => after(q[0]) ? [q[0] - span].concat(q.slice(1)) : q); });
        } else return;
        markers.sort((x, y) => x.bar - y.bar); sync();
      });
      ctx.onUI('clip_duplicate', { type: 'object', required: ['id'] }, (p) => {
        const c = clips.find(x => x.id === p.id); if (!c) return ctx.fault('RUNTIME_002', 'clip ' + p.id);
        const len = c.kind === 'audio' ? c.lengthSec / barSec() : c.bars;
        const d = JSON.parse(JSON.stringify(c)); d.id = uid('C');
        d.startBar = p.startBar !== undefined ? snapBar(p.startBar) : (c.kind === 'notes' ? snap16(c.startBar + len) : snapBar(c.startBar + len));
        clips.push(d); sync(); return d;
      });
      // 3.62 SPLIT A LANE ("adding a way to split the lanes"): one instrument lane taken apart into several, each able to play its own tool.
      //   by 'pad'   — drums: every pad that is played gets its own lane (the lowest stays) · by 'pitch' — notes at or above `at` move to a
      //   new lane (no `at`: the widest gap between the pitches used — where the bass ends and the chords begin). The new lanes play the
      //   same tool until you pick another; their clips keep the start, length and repeat of the clip they came from.
      function splitLane(id, by, at) {
        const l = lanes.find(x => x.id === id && x.kind === 'inst'); if (!l) return ctx.fault('RUNTIME_002', 'lane_split: no instrument lane ' + id);
        const mine = clips.filter(c => c.kind === 'notes' && c.lane === l.id), used = Array.from(new Set(mine.flatMap(c => c.notes.map(n => n.n)))).sort((a, b) => a - b);
        if (used.length < 2) { ctx.emitUI('export_state', { error: 'Split: this lane plays fewer than two different notes — nothing to split.' }); return []; }
        let groups;
        if (by === 'pad') {
          const pads = (l.target && drumNamesLive()[l.target]) || [], nm = (n) => { const x = pads.find(q => q.note === n); return x ? x.name : MT.noteName(n); };
          groups = used.slice(1).map(n => ({ name: l.name + ' · ' + nm(n), test: (x) => x.n === n }));
        } else {
          let cut = Math.round(+at);
          if (!isFinite(cut)) { let gap = -1; for (let i = 1; i < used.length; i++) if (used[i] - used[i - 1] > gap) { gap = used[i] - used[i - 1]; cut = used[i]; } }
          if (!used.some(n => n >= cut) || !used.some(n => n < cut)) { ctx.emitUI('export_state', { error: 'Split: every note is on one side of ' + MT.noteName(cut) + '.' }); return []; }
          groups = [{ name: l.name + ' · from ' + MT.noteName(cut), test: (x) => x.n >= cut }];
        }
        let after = lanes.indexOf(l); while (lanes[after + 1] && lanes[after + 1].kind === 'auto' && lanes[after + 1].target === l.target) after++;
        const made = groups.map((gp) => {
          const nl = addLane('inst', { target: l.target, name: gp.name }); lanes.splice(lanes.indexOf(nl), 1); lanes.splice(++after, 0, nl);
          mine.forEach(c => { const take = c.notes.filter(gp.test); if (!take.length) return; c.notes = c.notes.filter(x => !gp.test(x));
            clips.push(Object.assign({ id: uid('C'), kind: 'notes', lane: nl.id, name: c.name, startBar: c.startBar, bars: c.bars, notes: take }, c.loop ? { loop: c.loop } : {})); });
          return nl;
        });
        clips = clips.filter(c => !(mine.includes(c) && !c.notes.length));   // a clip whose every note moved lives on in its new lane
        applyLanes(); sync(); return made;
      }
      ctx.splitLane = splitLane;
      ctx.onUI('lane_split', { type: 'object', required: ['id'] }, (p) => splitLane(p.id, p.by, p.at));
      // 3.62 Repeat ×N: copies laid end to end after the clip (a clip that should keep in step with its copies repeats instead: clip.loop)
      ctx.onUI('clip_repeat', { type: 'object', required: ['id', 'times'] }, (p) => {
        const c = clips.find(x => x.id === p.id); if (!c) return ctx.fault('RUNTIME_002', 'clip ' + p.id);
        const n = clamp(Math.round(+p.times || 1), 1, 64), len = c.kind === 'audio' ? c.lengthSec / barSec() : c.bars, out = [];
        for (let k = 1; k <= n; k++) { const d = JSON.parse(JSON.stringify(c)); d.id = uid('C'); d.startBar = c.kind === 'audio' ? c.startBar + len * k : snap16(c.startBar + len * k); clips.push(d); out.push(d); }
        sync(); return out;
      });
      ctx.onUI('clip_fill', { type: 'object', required: ['id'] }, (p) => {
        const c = clips.find(x => x.id === p.id); if (!c || c.kind !== 'notes') return ctx.fault('RUNTIME_002', 'clip_fill needs a note clip');
        fillNotes(c, p.progression, p.style, p.voicing); sync();
      });
      // 3.65 save a note behaviour (by name: the same name replaces yours) / remove one of yours
      ctx.onUI('behaviour_save', { type: 'object', required: ['name'] }, (p) => {
        const b = cleanBehaviour(p); if (!b) return ctx.fault('RUNTIME_002', 'a behaviour needs a name and a curve or a bend');
        if (FACTORY_BEHAVIOURS.some(f => f.name.toLowerCase() === b.name.toLowerCase())) b.name += ' (mine)';
        const i = behaviours.findIndex(x => x.name.toLowerCase() === b.name.toLowerCase()); if (i >= 0) { b.id = behaviours[i].id; behaviours[i] = b; } else behaviours.push(b);
        sync(); ctx.emitUI('export_state', { message: 'Saved the behaviour “' + b.name + '” — it is in every note’s ◈ Behaviours now' });
      });
      ctx.onUI('behaviour_remove', { type: 'object', required: ['id'] }, (p) => { const n = behaviours.length; behaviours = behaviours.filter(x => x.id !== p.id); if (behaviours.length !== n) sync(); });
      // 3.115 "I want sound playing when I draw notes": a lane with no instrument was silent while you drew. A small voice of the
      // Timeline's own — two oscillators and a soft filter, made live (no recordings) — plays the notes then; it follows a note's bend.
      function preview(p) {
        const dest = (K.audio && K.audio.masterIn) || out; if (!dest) return;
        const t0 = ac.currentTime + 0.005, b = cleanB(p.bend), dur = b ? clamp(+p.duration || 0.9, 0.1, 4) : 0.28, f = (n) => 440 * Math.pow(2, (n - 69) / 12);
        const ns = (Array.isArray(p.notes) ? p.notes : [p.note]).slice(0, 8), lvl = 0.16 / Math.sqrt(ns.length);
        ns.forEach(n => {
          n = clamp(Math.round(n), 0, 127);
          const o1 = ac.createOscillator(), o2 = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain();
          o1.type = 'sawtooth'; o2.type = 'sine'; lp.type = 'lowpass'; lp.frequency.value = Math.min(9000, f(n) * 5); lp.Q.value = 0.7;
          [o1, o2].forEach(o => { o.frequency.setValueAtTime(f(n + (b ? +b.from || 0 : 0)), t0); if (b) o.frequency.linearRampToValueAtTime(f(n + (+b.to || 0)), t0 + dur * 0.9); o.connect(lp); });
          o2.detune.value = -1200;
          g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(lvl, t0 + 0.008); g.gain.setTargetAtTime(lvl * 0.6, t0 + 0.05, 0.08); g.gain.setTargetAtTime(0, t0 + dur, 0.05);
          lp.connect(g); g.connect(dest); o1.start(t0); o2.start(t0); o1.stop(t0 + dur + 0.4); o2.stop(t0 + dur + 0.4);
          o1.onended = () => { try { g.disconnect(); } catch (e) {} };
        });
      }
      ctx.onUI('note_audition', { type: 'object', required: ['note'] }, (p) => {
        const lane = lanes.find(l => l.id === p.lane); const target = (lane && lane.target) || p.target;
        if (!target || !K.registry.has(target)) { preview(p); return; }   // 3.115 no instrument on the lane: still hear what you draw
        const b = cleanB(p.bend), cv = cleanC(p.curves), pp = cleanP(p.params), dur = b || cv ? clamp(+p.duration || 0.9, 0.1, 4) : 0.3;   // 3.56/3.65: hear the curves while you shape them
        (Array.isArray(p.notes) ? p.notes : [p.note]).forEach(n => ctx.emit('note:trigger', Object.assign({ target, note: clamp(Math.round(n), 0, 127), velocity: 0.8, time: ac.currentTime + 0.01, duration: dur }, b ? { bend: b } : {}, cv ? { curves: cv } : {}, pp ? { params: pp } : {})));
      });
      ctx.onUI('marker_edit', { type: 'object', required: ['op'] }, (p) => {
        if (p.op === 'add') markers.push({ bar: snapBar(p.bar || 1), name: p.name || 'marker' });
        else if (p.op === 'rename') { const m = markers[p.index]; if (m) m.name = p.name; }
        else if (p.op === 'move') { const m = markers[p.index]; if (m) m.bar = snapBar(p.bar); }
        else if (p.op === 'remove') markers.splice(p.index, 1);
        markers.sort((a, b) => a.bar - b.bar); sync();
      });
      ctx.onUI('bounce', null, () => ctx.emit('ui:transport-bounce', { bars: Math.max(1, songEnd()) }));
      ctx.onUI('drop_file', { type: 'object', required: ['arrayBuffer', 'bar'] }, async (p) => {
        const a = K.assets.register(p.arrayBuffer, { name: p.name || 'clip', mime: 'audio/*' });
        await addAudioClip(a.hash, p.name, snapBar(p.bar), p.lane);
      });
      ctx.onUI('export', null, () => ctx.emitUI('export_ready', { name: 'arrangement.json', mime: 'application/json', data: JSON.stringify({ eravos_arrangement: 1, lanes, clips, markers }, null, 1) }));
      // ---- P11 gate X: the song's notes as a Standard MIDI File — one track per instrument lane, drums on channel 10
      function midiSong() {
        const ppq = 96, tick16 = ppq / 4, tracks = [];
        lanes.filter(l => l.kind === 'inst').forEach(l => {
          const rec = l.target && K.registry.get(l.target), isDrums = !!(rec && /pad|drum/i.test(rec.organism_id || ''));
          const events = [];
          clips.filter(c => c.kind === 'notes' && c.lane === l.id).forEach(c => { const o16 = Math.round((c.startBar - 1) * 16); notesOf(c).forEach(n => events.push({ tick: Math.round((o16 + n.s) * tick16), dur: Math.max(1, Math.round(n.l * tick16)), note: n.n, vel: n.v })); });
          if (events.length) tracks.push({ name: l.name + (rec ? ' — ' + rec.descriptor.label : ''), events, drums: isDrums });
        });
        return { ppq, tempo: ctx.bpm, tracks };
      }
      ctx.midiSong = midiSong;
      ctx.onUI('export_midi', null, () => {
        const song = midiSong(); if (!song.tracks.length) return ctx.emitUI('export_state', { error: 'No note clips to export yet — add an instrument track with notes.' });
        const bytes = MT.midi.write(song);
        ctx.emitUI('export_ready', { name: 'song.mid', mime: 'audio/midi', data: bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes) });
        ctx.emitUI('export_state', { done: true, text: `MIDI: ${song.tracks.length} track(s), ${song.tracks.reduce((a, t) => a + t.events.length, 0)} notes` });
      });
      // ---- P11 gate X: stems — each track bounced on its own (solo), in real time, then zipped
      let stemWait = null, stemsBusy = false;
      ctx.onUI('export_stems', null, async () => {
        if (stemsBusy) return; const bars = Math.max(1, songEnd());
        const which = lanes.filter(l => (l.kind === 'inst' && clips.some(c => c.lane === l.id)) || (l.kind === 'audio' && clips.some(c => c.lane === l.id)));
        if (!which.length) return ctx.emitUI('export_state', { error: 'Nothing on the tracks yet — add clips first.' });
        stemsBusy = true; const keep = lanes.map(l => [l, l.solo]), files = [];
        try {
          for (let i = 0; i < which.length; i++) {
            lanes.forEach(l => { l.solo = l === which[i]; }); applyLanes(); sync();
            ctx.emitUI('export_state', { progress: i / which.length, text: `Stem ${i + 1} of ${which.length}: ${which[i].name} (plays in real time)` });
            const tag = 'stem:' + ctx.id + ':' + i;
            const got = await new Promise(res => { stemWait = { tag, res }; ctx.emit('ui:transport-bounce', { bars, tag }); setTimeout(() => res(null), (bars * barSec() + 10) * 1000); });
            stemWait = null;
            if (!got) { ctx.fault('RUNTIME_003', `stem ${which[i].name}: the bounce didn’t finish`); continue; }
            files.push({ name: String(i + 1).padStart(2, '0') + ' ' + which[i].name.replace(/[^\w\- ]+/g, '') + '.wav', data: new Uint8Array(got.arrayBuffer) });
          }
        } finally { keep.forEach(([l, s]) => { l.solo = s; }); applyLanes(); sync(); stemsBusy = false; }
        if (!files.length) return ctx.emitUI('export_state', { error: 'No stems were made.' });
        const z = window.Codecs.zip(files);
        ctx.emitUI('export_ready', { name: 'song (stems).zip', mime: 'application/zip', data: z });
        ctx.emitUI('export_state', { done: true, text: `${files.length} stems zipped` });
      });
      ['loopOn', 'loopStartBar', 'loopEndBar'].forEach(k => P.onChange(k, () => ctx.emit('ui:transport-loop', { on: P.get('loopOn'), start: P.get('loopStartBar'), end: P.get('loopEndBar') })));
      ctx.on('kernel:organism-mounted', null, (p) => { if (p && p.instanceId) missingTargets.delete(p.instanceId); sync(); });
      ctx.on('kernel:organism-unmounted', null, () => sync());
      ctx.stateExtra = () => { setTimeout(sync, 0); return {}; };
      ctx.saveExtra = () => Object.assign({ lanes, clips, markers }, behaviours.length ? { behaviours } : {});
      ctx.loadExtra = async (x, o) => {
        if (!x) return;
        lanes = x.lanes || lanes; clips = x.clips || []; markers = x.markers || []; behaviours = (Array.isArray(x.behaviours) ? x.behaviours : []).map(cleanBehaviour).filter(Boolean).slice(0, 200);
        // 3.26: a saved arrangement (user preset) — tracks whose instrument is gone wait for you to pick one in the lane header
        if (o && o.preset) lanes.forEach(l => { if (l.target && !K.registry.has(l.target)) l.target = null; });
        lanes.forEach(l => { if (l.kind === 'audio') laneNode(l); if (l.kind === 'auto') { l.points = cleanPoints(l.points, l.target && knobCfg(l.target, l.key)); l.rec = !!l.rec; const o = cleanOsc(l.osc, l.target && knobCfg(l.target, l.key)); if (o) l.osc = o; else delete l.osc; } });
        watch();
        for (const c of clips) if (c.kind === 'audio') await bufferOf(c.assetHash);
        sync();
      };
      ctx.internals = { get behaviours() { return behaviours; }, cleanBehaviour, get recAll() { return recAll; }, get lanes() { return lanes; }, get clips() { return clips; }, get markers() { return markers; }, addLane, bufferOf, instruments, PROGRESSIONS, FILL_STYLES };
      setTimeout(sync, 0);
      return { unmount() { stopAll(ac.currentTime); } };
    },
  });
})();
