# spec_id: eravos.component.vocal-tract · version 0.1.0 · status planned · template eravos.component/1
# generated from eravos.music-ecosystem.spec v0.2.0 §3 — rule: eravos.components.spec (small, on its own, documented, shared)
identity:
  id: vocal-tract ; group: sources ; component tool: yes (yes = also on the canvas with a window and typed ports)
  job: glottal source + formant tract: vowel morph, consonant noise, breath, vibrato, choir multiplier
used by: voice-architect
inputs / outputs / limits: TO WRITE — signal types, control ranges, latency, cpu per instance
rules:
  - never imports a tool; tools import it
  - every numeric control is a modulation destination unless marked fixed
  - real-time safe: no allocation, locks or I/O in process(); denormals flushed
acceptance:
  - its numbers proved on its own (frequency response, ranges, timing) in <id>.test.js
  - every tool that assembles it still nulls after any change to it
  - cpu measured and recorded in eravos.performance.spec

# ADDENDUM 2026-11-29 — built (1.0.0, 3.266): VL3 of the Voice Lab
#   his words (2026-11-29): "I think it's a scream. The screech. In rumble. Like a high pitched screech with a glitchy wobble like sound." ·
#   "Voice lab next? Like need that I feel like?" — CREATE first (his order, 2026-11-26)
#   the throat (a Rosenberg glottal pulse; Tension shortens the open phase and sharpens the closure), the air (Breath), the tearing (Rasp:
#   jitter, shimmer, every other cycle weakened — a ghost an octave under), the mouth (five resonances from filter-formant's one table; Vowel
#   A → B by Morph; Length scales them; they glide), the lips (+6 dB an octave), Grit, Level. Consonants: with VL4 (letter-to-sound), next.
#   proof: vocal-tract.test.mjs 30 checks — each vowel's F1–F3 within 3 % of the table, it sings 110–880 Hz within 3 cents, rasp's ghost
#   appears only with rasp, a normal voice sits −18…−35 dB at 2 kHz, tension brighter with the loudness within 9 dB, breath, morph and length,
#   silence at level 0, 8 s of any settings bounded. Measured on the way: the first throat was ~40 dB down at 2 kHz (dull) — the lips and a
#   sharper closure fixed it; loudness swung 14× with tension — evened.
