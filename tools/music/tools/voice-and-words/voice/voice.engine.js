/* eravos.voice 1.0.0 — Voice: a voice made from nothing, played like an instrument (the Voice Lab, VT2; spec voice.spec).
 * His words (2026-11-29): "Voice lab next? Like need that I feel like?" · (2026-12-03) "just the voice lab for the synthesized voice like you
 * gave me earlier". Built from components (never re-implemented here): vocal-tract (the throat, breath, rasp, five-formant mouth, lips,
 * grit) with filter-formant's one vowel table — its kernel text runs in this tool's worklet. One voice (a singer): the last key held sings,
 * a new note glides from the last (Glide). Every setting is an AudioParam, live while it sings. Words (consonants) come with VL4. */
(function () {
  'use strict';
  const S = OrganismSDK.STD, MP = window.MusicParts, MT = () => window.MusicTheory;
  const VOWELS = ['OO', 'OH', 'AH', 'EH', 'EE', 'UH', 'AE', 'IH', 'ER', 'YOI'];
  const SET = ['vowelA', 'vowelB', 'morph', 'tension', 'breath', 'rasp', 'grit', 'length', 'vibRate', 'vibDepth', 'glide', 'level', 'attack', 'release'];
  const DESC = SET.map(k => ({ name: k, defaultValue: 0, minValue: -1e6, maxValue: 1e6, automationRate: 'k-rate' }))
    .concat([{ name: 'pitch', defaultValue: 220, minValue: 20, maxValue: 4000, automationRate: 'a-rate' }, { name: 'gate', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'a-rate' }]);
  const SRC = () => `${MP.VT_SRC()}
const VOWELS = ${JSON.stringify(MP.VOWELS)}, NAMES = ${JSON.stringify(VOWELS)}, SET = ${JSON.stringify(SET)};
class EravosVoice extends AudioWorkletProcessor {
  static get parameterDescriptors() { return ${JSON.stringify(DESC)}; }
  constructor() { super(); this.v = VocalTract(VOWELS); this.v.set({}, sampleRate); this.v.reset(); this.env = 0; this.key = ''; }
  process(inputs, outputs, p) {
    const o = outputs[0], L = o[0], R = o[1] || o[0], n = L.length; let key = ''; const s = {};
    for (const k of SET) { s[k] = p[k][0]; key += s[k] + ','; }
    const pitch = p.pitch, gate = p.gate;
    this.v.set({ vowelA: NAMES[Math.round(s.vowelA)] || 'AH', vowelB: NAMES[Math.round(s.vowelB)] || 'AH', morph: s.morph, tension: s.tension, breath: s.breath, rasp: s.rasp, grit: s.grit,
      length: s.length, vibRate: s.vibRate, vibDepth: s.vibDepth, glide: s.glide, level: s.level, pitch: pitch[0] }, sampleRate);
    // Attack / Release: the time to (near enough) all the way — 99 %, five time constants
    const up = 1 - Math.exp(-4.6 / Math.max(1, s.attack * 0.001 * sampleRate)), dn = 1 - Math.exp(-4.6 / Math.max(1, s.release * 0.001 * sampleRate));
    for (let j = 0; j < n; j++) { const g = gate.length > 1 ? gate[j] : gate[0]; this.env += (g - this.env) * (g > this.env ? up : dn);
      if (this.env < 1e-5 && g === 0) { L[j] = 0; if (R !== L) R[j] = 0; continue; }
      const y = this.v.next() * this.env; L[j] = y; if (R !== L) R[j] = y; }
    return true;
  }
}
registerProcessor('eravos-voice', EravosVoice);`;
  OrganismFactory.define({
    id: 'eravos.voice', domain: 'music', version: '1.0.0', label: 'Voice', icon: 'V', accent: '#ff7ab0',
    category: 'Voice', blurb: 'A voice made from nothing: a throat and a mouth that sing what you play — vowels, breath, rasp, vibrato. No recording.',
    size: { w: 600, h: 470 }, minSize: { w: 420, h: 340 },
    permissions: ['audio_out', 'midi_in', 'bus_publish', 'bus_subscribe'], provides: ['capability.audio_out', 'capability.note_in'],
    hooks: [S.audio_out('voice.hook.audio_out'), S.note_in('voice.hook.note_in'), S.midi_in('voice.hook.midi_in'), S.theory_in('voice.hook.theory_in'),
      S.mod_in('voice.hook.mod_morph', 'morph'), S.mod_in('voice.hook.mod_tension', 'tension'), S.mod_in('voice.hook.mod_breath', 'breath')],
    config: [
      { key: 'vowelA', type: 'enum', options: VOWELS, default: 'AH', label: 'Vowel', group: 'MOUTH', element: 'vocal-tract' },
      { key: 'vowelB', type: 'enum', options: VOWELS, default: 'OO', label: 'To vowel', group: 'MOUTH', element: 'vocal-tract' },
      { key: 'morph', type: 'number', default: 0, min: 0, max: 1, step: 0.01, label: 'Morph', group: 'MOUTH', element: 'vocal-tract', hint: 'From the first vowel to the second' },
      { key: 'length', type: 'number', default: 1, min: 0.6, max: 1.4, step: 0.01, label: 'Size', group: 'MOUTH', element: 'vocal-tract', hint: 'Below 1 a deeper, longer throat · above 1 a smaller one' },
      { key: 'tension', type: 'number', default: 0.45, min: 0, max: 1, step: 0.01, label: 'Tension', group: 'THROAT', element: 'vocal-tract', hint: 'Soft and gentle → pressed and bright' },
      { key: 'breath', type: 'number', default: 0.15, min: 0, max: 1, step: 0.01, label: 'Breath', group: 'THROAT', element: 'vocal-tract' },
      { key: 'rasp', type: 'number', default: 0, min: 0, max: 1, step: 0.01, label: 'Rasp', group: 'THROAT', element: 'vocal-tract', hint: 'Roughness: a growl an octave under' },
      { key: 'grit', type: 'number', default: 0, min: 0, max: 1, step: 0.01, label: 'Grit', group: 'THROAT', element: 'vocal-tract' },
      { key: 'vibRate', type: 'number', default: 5.2, min: 0, max: 12, step: 0.01, unit: 'Hz', label: 'Vibrato', group: 'SING', element: 'vocal-tract' },
      { key: 'vibDepth', type: 'number', default: 25, min: 0, max: 120, step: 1, unit: 'c', label: 'Vib depth', group: 'SING', element: 'vocal-tract' },
      { key: 'glide', type: 'number', default: 60, min: 1, max: 600, step: 1, unit: 'ms', label: 'Glide', group: 'SING', element: 'vocal-tract', hint: 'How long a new note takes to arrive' },
      { key: 'attack', type: 'number', default: 40, min: 1, max: 1000, step: 1, unit: 'ms', label: 'Attack', group: 'SING' },
      { key: 'release', type: 'number', default: 180, min: 5, max: 3000, step: 1, unit: 'ms', label: 'Release', group: 'SING' },
      { key: 'octave', type: 'integer', default: 0, min: -2, max: 2, label: 'Octave', group: 'OUT' },
      { key: 'level', type: 'number', default: 0.7, min: 0, max: 1, step: 0.01, label: 'Level', group: 'OUT' },
    ],
    ui_hooks: ['key_down', 'key_up'], defaultPreset: 'Sung Ah',
    engine(ctx) {
      const ac = ctx.ac, P = ctx.params, out = ac.createGain(); ctx.track(out);
      ctx.port('out', { kind: 'audio', direction: 'out', node: out, label: 'Voice' });
      const val = (k) => k === 'vowelA' || k === 'vowelB' ? Math.max(0, VOWELS.indexOf(P.get(k))) : P.get(k);
      const mods = { morph: ctx.modBus('morph', { min: -1, max: 1 }), tension: ctx.modBus('tension', { min: -1, max: 1 }), breath: ctx.modBus('breath', { min: -1, max: 1 }) };
      let node = null; const held = [];
      ctx.ready = ctx.loadWorklet('eravos-voice', SRC()).then(() => { if (ctx.disposed) return;
        node = new AudioWorkletNode(ac, 'eravos-voice', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2], parameterData: Object.assign(Object.fromEntries(SET.map(k => [k, val(k)])), { pitch: 220, gate: 0 }) });
        ctx.track(node); node.onprocessorerror = (er) => ctx.fault('RUNTIME_003', 'voice worklet stopped: ' + ((er && er.message) || 'processor error'));
        node.connect(out); Object.keys(mods).forEach(k => mods[k].connect(node.parameters.get(k)));
      }).catch(er => ctx.fault('RUNTIME_003', 'voice worklet: ' + er.message));
      SET.forEach(k => P.onChange(k, () => { if (node) node.parameters.get(k).setTargetAtTime(val(k), ac.currentTime, 0.01); }));
      const hz = (note) => MT().hz(note + 12 * P.get('octave'));
      // one singer: the newest note sings; a note with a length lets go after it unless another took over
      function noteOn(note, vel, t, dur) { t = Math.max(t || 0, ac.currentTime); if (!node) return;
        const pi = node.parameters.get('pitch'), g = node.parameters.get('gate'); pi.setValueAtTime(hz(note), t); g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.05, Math.min(1, vel || 0.85)), t);
        if (dur > 0) g.setValueAtTime(0, t + dur); else { held.push(note); } ctx.emitUI('sing', { note }); }
      function noteOff(note, t) { t = Math.max(t || 0, ac.currentTime); const i = held.lastIndexOf(note); if (i >= 0) held.splice(i, 1); if (!node) return;
        if (held.length) node.parameters.get('pitch').setValueAtTime(hz(held[held.length - 1]), t); else node.parameters.get('gate').setValueAtTime(0, t); }
      ctx.noteOn = noteOn; ctx.noteOff = noteOff;
      ctx.onNote((p) => noteOn(p.note, p.velocity, p.time, p.duration === undefined ? 0.4 : p.duration));
      ctx.onMidi((p) => { if (p.on) noteOn(p.note, p.velocity); else noteOff(p.note); });
      ctx.onUI('key_down', { type: 'object', required: ['note'] }, (p) => noteOn(p.note, p.velocity || 0.85));
      ctx.onUI('key_up', { type: 'object', required: ['note'] }, (p) => noteOff(p.note));
      ctx.onKey(() => ctx.syncUI());
      return {};
    },
  });
})();
