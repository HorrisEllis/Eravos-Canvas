# spec_id: eravos.song-import · version 0.1.0 · status SPEC (2026-11-26; nothing built) · a song in → ERAVOS opens the tools to make it again
# his words (2026-11-26, verbatim): "I want to be able to import a song and have Eravos open it with the needed tools to replicate it. Hard? That
#   could be a good test." · "Like I want to be able to make any genre of music using Eravos."
# Honest scope: making a finished mix again EXACTLY is beyond any tool; what ERAVOS can do, measured, is take a song apart into what can be
#   rebuilt — tempo, key, sections, the drum rhythm, the bass line, the lead line, the chords, each part's character — and open those on the
#   canvas with the nearest tools, so he starts from the song's skeleton, not from nothing. The gate says how close it got, in numbers.
# Stands on: Intake (.mid already opens a Sequencer: tools/music/domain.js), the Timeline (clips, lanes), the Song Engine's parts, the novelty
#   fingerprint (build/novelty-core.mjs) and the character table (ToolBlend.CHAR, 3.230), component specs beat-tracker, key-detector,
#   onset-detector, transient-slicer, pitch-tracker, chord-recognizer, structure-segmenter, source-separator (tools/music/components/*/ — specs).
# No toys holds: an imported recording is HIS input to be analysed (and his to put in a Sample Player); nothing recorded is shipped.

## phases (each proven before the next; each its own PR)
  SI0 MIDI in (the cheapest whole song): a .mid with many tracks → the Timeline, one lane per track; each lane given the nearest ERAVOS tool
      (General MIDI program / channel 10 / the track's name: drums → Drum Machine, bass → Bass tools, pads → Pad Forge, leads → Retro Poly …),
      tempo map and key from the file. Test: a 4-track file opens 4 lanes with the right tools, notes exact, tempo exact.
  SI1 audio → tempo, key, sections: beat-tracker (BPM ± 0.5, downbeats), key-detector (Krumhansl profile, confidence), structure-segmenter
      (verse / chorus / drop by self-similarity) → a Session at that tempo / key and Timeline markers. Test: rendered ERAVOS songs (known truth)
      come back within ± 0.5 BPM, the right key in ≥ 90 %, sections within one bar.
  SI2 the drums: onsets by band (kick < 150 Hz, snare 150–2 k + noise, hats > 6 k) → a drum pattern per section (Patterns › Imported).
  SI3 the lines: pitch-tracker on the low band (the bass line) and the main voice (the lead) → note clips, in key.
  SI4 the chords: chord-recognizer (chroma, a chord per beat, smoothed) → a Chords clip.
  SI5 the tools: each part's fingerprint against ERAVOS's sounds → the nearest tool and preset (the character table says why: "a growling saw
      → Wobble Bass"); the song opens wired, playing the parts. THE GATE: the rebuilt song is rendered and measured against the import (tempo,
      key, rhythm onset match %, line pitch match %, spectral balance per section) — shown as a card, nothing hidden.
  SI6 stems (hardest, last): source-separator → his voice apart from the band (to sing over, or to chop) — his own audio only.
## open (his)
  - start with SI0 (MIDI: quick, exact) or SI1 (his audio: the real test)?

## ADDENDUM 2026-11-28 — his words again, and the open answered
# his words (2026-11-28, verbatim): "Okay this is backwards. The screech is a sound that comes in during the song. Do every layer. Can we make
#   the canvas import a song and open the relevant tools to make it?"
# The open (SI0 MIDI or SI1 audio first) is answered by what he asked: a song he hears (Rumble), so audio — SI1 first; SI0 stays next to it.
# What exists today (checked): pitch-tracker (code, 17 checks). beat-tracker, key-detector, onset-detector, structure-segmenter, chord-recognizer,
#   source-separator, transient-slicer, spectral-features: specs only. Intake already opens a dropped audio file in the Sample Player and a .mid
#   in a Sequencer (tools/music/domain.js) — import arrives the same way (drop a song), and asks before it opens anything.
# The layers (3.258) are the test's truth: a song made in ERAVOS whose every layer, tempo (140) and key (A) are known — SI1–SI5 must find them.
# Order (bottom up, each proven before the next): onset-detector → beat-tracker → key-detector (SI1) → SI2 drums by band → SI3 the lines →
#   SI5 the nearest tools (the novelty fingerprint) and the canvas opened wired → the gate card. The import UI is shown to him before it is built.

## ADDENDUM 2026-11-29 — SI2 built (3.260)
# his words (2026-11-29): "merge and release, then keep building the import"
# tools/music/data/song-import.js: the drums by how much each band rose at each hit (body → kick, noise above the body → snare, air → hat),
#   per bar and the repeating bar as a Pads pattern (the Pattern Library's shape); the bar line chosen from eight half-beat places by the
#   kick on 1 and the strong snares on the beat. tests/song-import.test.mjs (CI). Known: a bass hit reads as a kick until SI3 reads the lines.

## ADDENDUM 2026-11-29 (2) — SI3, the bass line (3.261)
# filter-svf (LP 220 Hz) → pitch-tracker; a note at each low hit whose body rose with a steady pitch, snapped into the key; bassPattern in the
#   Pattern Library's shape. Snares by flatness (noise), not by hand-set band rules. The lead line (the main voice) is SI3's next part.
