# spec_id: eravos.ripple · version 1.0.0 · status built (3.242, 2026-11-27) · template eravos.tool/1
# his words (2026-11-27): "the frequencies how the collide … the way it creates ripples and tension" · "Okay but not one monolith" · "needs an
#   engine probably. look at the other tools. tool suite, each tool, then each component for each tool." · "yes build them use the null renderer
#   to make sure its novel in relation to the rest of eravos"
# direction: specs/eravos.contrast-space.spec ADDENDUM 2026-11-27 (2) — one tool of the Contrast setup; research docs/research/rumble-techniques.md
identity:
  id: eravos.ripple ; label: Ripple ; domain: music ; family: bass ; icon: ≈ ; accent: "#ff5a3c"
  lineage: detuned low layers that beat (UK dubstep and grime low end, technique only), sub / mid split, tube drive
  novelty: detune in HERTZ (the swell rate is the same on every note), the sub kept clean beside a driven grind, the swell itself as a mod out
assembles (components, tools/music/components/<id>/ — never re-implemented here):
  unison-stack · saturator-tube · random-source
signal_dag:
  in → unison-stack
  random-source → unison-stack
  unison-stack → saturator-tube
  saturator-tube → out
engine (per note, 6 at once, the oldest gives way):
  grind: voices 2…7 oscillators (wave) at the note + Grind octave, spread by unison-stack 1.1 (offsetHz: the outer two Beat Hz apart; cents
         from Detune; equal-power pans from Width) → low-pass (Cutoff, Reso, an envelope Env amt octaves above that falls over Env dec) → amp
         envelope → Grind level → saturator-tube (Drive dB, Bias) — one tube after all notes, so the voices' sums and differences are made there
  sub:   a sine on the note → the amp envelope → Sub level → out: never driven, never filtered, mono
  dive:  every oscillator starts Dive semitones above and falls to the note over Dive time (sub and grind together)
  out:   stereo audio → headroom → out · mod out ripple: |cos(π·Beat·t)| 0…1
mods in: beat (±6 Hz, spread across the voices as the layout's position) · cutoff (±4800 cents) · drive (±12 dB)
params: wave · voices · beat · detune · width · midOct · drive · bias · grind · sub · cutoff · res · fEnv · fDec · dive · diveTime · aA aD aS aR · octave · level
packs: factory — Floor Swell · Breathing Floor · Low Growl · Dive Bomb · Clean Pressure · Grime Square · Wide Rumble · Tremor Hit
acceptance:
  - the tool contract (TH.toolContract) · tests/p239-ripple.test.js: two voices at Beat 1.6 Hz swell 1.6 times a second (± 5 %) on two
    different notes; the sub band (< 1.5 × the note) is the same with Drive 0 and Drive 24 (the grind muted); a Dive 12 note starts an octave up
  - novelty (build/novelty-gate.mjs): every preset measured against all of ERAVOS; a TWIN or CLOSE is named (advisory) and answered here
  - null render: the components it changed (unison-stack 1.1, lfo 1.1) left Retro DCO 12/12, Swarm 14/14, Piano 11/11 unchanged (−60 dB)

# ADDENDUM 2026-11-28 (3.255, version 1.2.0) — Mod: a modulator on each voice (FM)
#   From the text he pasted (another assistant's, not his words): the "squeaky synth layer" is "A sawtooth oscillator. Modulation from a square
#   wave two octaves higher. Low-pass filter modulation. Soft distortion. Two-voice unison and reverb. An automated pitch envelope."
#   Ripple had all of it except the modulator. Added: Mod amount (the FM index, 0–4; 0 = off and every note built exactly as before), Mod
#   ratio (× the voice's pitch; 4 = two octaves up), Mod wave (square · sine · saw · triangle). One modulator per grind voice, at the voice's
#   own pitch × ratio, rising / diving with it (Dive), so the ratio holds; all three change while a note sounds.
#   Proof: P239 12/12 (sidebands at 3f and 5f with Mod 1, none with 0); every preset renders as before (worst −69.7 dB against 1.1.0, gate −60).
#   The recipe's other parts are what ERAVOS has: saw (Wave), 2 voices (Voices), soft distortion (Drive), LFO → Cutoff (the mod in), the
#   pitch envelope (Dive below 0 = Rise), reverb (Spatial Organism's Room, a tool wired after it).

# ADDENDUM 2026-11-28 (3.257, version 1.3.0) — Dive curve
#   His words: "It's like the wavelength goes in an upward curve and then wobbles once it reaches the peak." Dive only glided straight (in
#   cents); Dive curve bends the path: 0 = straight (the same automation as before), above 0 slow then sweeping up into the note, below 0 fast
#   then easing in. The grind, its modulator and the sub all follow it. A knob moved during a curved dive takes over from where the curve is.
#   Proof: P239 13/13 (halfway: straight −600 cents, curved still under −900; both land within 10 cents); presets vs 1.1.0 worst −68.4 dB.

# ADDENDUM 2026-11-29 (3.269, version 1.4.0) — Chop and Waver: the Rumble screech measured, and what Ripple lacked to make it
#   His words: "here is the rumble i was talking about, comes in around 2:00. the screech. plays throughout." · "I love the sound from the
#   ripple tool sound from the file I'm saying. More of that. And yes. Build what it needed."
#   Measured from his file (1:56–2:10, the screech): one tone near 1,153 Hz with its 2nd and 3rd harmonics strong (2,306 · ~3,500 Hz);
#   its loudness chopped exactly on 1/16 and 1/32 at 140 BPM (the envelope's strongest rates 9.33 and 18.7 Hz), bursts ~35 ms, the longest
#   0.28 s; its pitch wavering ±80 cents (p10/p90), irregular, at ~4–8 Hz; led in by a climb ~1.03 → 1.9 kHz over ~10 s (1:44–1:54).
#   Ripple had the tone (Wave, Mod, Drive) and the climb (Dive below 0, Dive curve; longer climbs: the song's curves) but no chop and no waver.
#   CHOP (Chop off · 1/8 · 1/16 · 1/32; Length 0.1–1 of each step; Glitch 0–1): each note gated on the song's grid (from the transport's
#   start); Glitch = the chance a step ratchets into two at twice the speed, drops out, or holds through — seeded by the note (the same note
#   at the same time chops the same way). The sub is chopped with the grind. Off = a unity gain: every note as before.
#   WAVER (Waver 0–200 cents; Waver rate 0.5–16 Hz): the grind's pitch (and its modulator's, so the ratio holds) drifts at random, smoothly —
#   random-source's kernel (seeded, cosine glide) draws a path for each note (seeded by the note and its start), played as automation; the
#   sub stays on the note. 0 at a note's start = nothing made for it. (3.270: first one shared worklet; two renders then wavered differently.)
#   All five change while a note sounds (axiom 4). Every factory preset has both off.
#   Proof: P239 (Chop 1/16 at 140: the loudness's strongest rate 9.33 Hz; Glitch puts 1/32 steps in; Waver 80: the pitch spreads by ±tens of
#   cents, 0: by none; the presets have neither). ERAVOS makes a screech from these and the same measure finds it (P269).

# ---- dag (generated by build/spec-dag.mjs — the map; re-run after changing assembles or a component spec; nothing above is touched)
dag:
  components: 3 it stands on · 3 of 3 built (✓)
  layer 0: random-source ✓ · saturator-tube ✓ · unison-stack ✓
  tool: eravos.ripple ← unison-stack + saturator-tube + random-source
  build order: random-source ✓ → saturator-tube ✓ → unison-stack ✓ → ripple
  shared with: random-source 11 · saturator-tube 5 · unison-stack 17  (other tools on each)
  in it now: unison-stack · saturator-tube · random-source
  comes out of it: —
  planned: —
  signal_dag check: every node is one of its components ✓
