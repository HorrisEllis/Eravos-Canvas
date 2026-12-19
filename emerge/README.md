# ERAVOS in Emerge — the first core (2026-12-19)

His words: "Tell me if this was built with emerges core instead. Each tool a core. What that would do for this?" · "yes look at the way it
integrates. like it could reuse any code across cores".

These files belong in his Emergence `music.zip` (`engine/`, beside `math.eg`, `osc.eg`, `biquad.eg`, `waveshaper.eg`, `filter-svf.eg`,
`delay-line.eg`); they are kept here too so nothing is lost. The zip itself (1.2.0, its `uses` listing them) is the delivery.

| file | what | checked against the JavaScript kernel (`tools/music/components/…`) |
|---|---|---|
| `engine/random-source.eg` | seeded randomness, line for line (mulberry32 in whole numbers: Emerge has no imul or >>>) | the generator, steps, beta draws and gates identical number for number; cosine paths within 1.35e-8 |
| `engine/unison-stack.eg` | the unison layout; its seeded phases reuse random-source's 32-bit words | seeded phases 34/34 identical; pans within 1.7e-8 (cos/sin) |
| `engine/saturator-tube.eg` | the tube, line for line | 12,288 samples, worst −111 dB (math.eg's tanh/exp series) |
| `engine/ripple.eg` | Ripple (eravos.ripple 1.4.0) as a core: only its wiring; every part a shared file | not the same samples (Web Audio's oscillators are wavetables): measured beside v1 — defaults 0.15, everything on 0.38 (build/reference-compare.mjs; the two Rumble Walls are 0.58 apart); 1.9–3× faster than real time |

Run (needs his `emerge` compiler and `music.zip`'s engine files beside these): `emerge tests/tube-eq.eg -o t && ./t out.txt && node tests/tube-eq.mjs out.txt`
(likewise `us-eq`; `random-eq <0..4> c<n>.txt` for each case, then `node tests/random-eq.mjs <that folder>`), `ripple-render.eg A|B out.wav`, `node tests/ripple-v1.mjs`, `node tests/cmp-core.mjs`.
Open: the core's top end in the full setup (+5.6 dB above 2 kHz: polyBLEP and FM alias where Web Audio's wavetables do not — oversample the
voices); a placed Ripple tool in Emergence (knobs, live play) like `wobble-bass.eg`; Chop and Waver's rolls compared one by one.
