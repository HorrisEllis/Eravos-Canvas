# spec_id: eravos.2026-12-03-session · status: mapped (each line: built / rule / open / answered) · author: James Brooks
# His words, verbatim, 2026-12-03 (no per-message time recorded). The same list, kept current: docs/HIS-WORDS-MAP.md (N-X210 …) · the
# evidence register: docs/competence/ (R-2026-12-03-*) · what is still to do: docs/TODO-LEDGER.md (T-134 …).

## 1 — verbatim:
  > check the other branch.
  - DONE: the three branches (friendly-dirac, kind-planck, serene-ride) merged as 3.271–3.273 (PR #236).

## 2 — verbatim:
  > also yeah the wobble bass would be nice cleaner. like its too electric on all presets. like the wobble bass i want to sound cleaner less electric. the ripple in glass teeth.
  - BUILT 3.275: Wobble Bass Clean (0 = as before), every factory preset at 0.7; A/B renders for his ear. tests/p275.

## 3 — verbatim:
  > can you make all the patterns in glass teeth for the rythm library? same with the tensnio lab 1?
  - BUILT 3.276: PatternLibrary.everyPattern — every part, every section phrase by phrase, each note's shaping, the curves; Glass Teeth,
    Glass Teeth · Full Depth and Tension Study No. 1 ("tensnio lab 1") taken by their data (allPatterns); any song by ⇣ in the Songbook.
  - PROOF: tests/p276-every-pattern-of-a-song.test.js 2/2.

## 4 — verbatim:
  > these are garbage:
  > centered growl chain
  > fowl growl sub
  > siund system screech
  > start stop drop
  > robot gate 1/16
  > brostep hiccup
  > riddim
  > vowel morph
  > head shaker
  > robot 1/16 square
  - BUILT 3.274: the ten Wobble Bass presets (Centered Growl Chain, Fold Growl Wub 1/8, Sound-System Screech, Stop-Start Drop, Robot Gate
    1/16, Brostep Hiccup, Riddim Stair, Vowel Morph (shifted down), Head Shaker, Robot 1/16 square) off every preset list; kept in an unlisted
    pack (packs/retired) so the songs, suites and tests that name them still load them. A pack may be "unlisted" (ContentPacks).
  - PROOF: tests/p274-retired-presets.test.js 1/1; Wobble 46/46, boundary 10/10, validate 213.

## 5 — verbatim:
  > not the retired presets. the rest yes
  > like make sure they are retired
  - DONE: merged with the ten kept retired.

## 6 — verbatim:
  > i want the pitch or octives to adjust cleaner, like make it dun dem is what im trying to replicate. like more looser, and tighter frequency, depth, change each of the layers individually?
  > like each layer of the song. i can't think of how else to do this. also the tools don't connect will anymore. some connect but nothing happens, some cant connect to each other at all. the tension tool cant or the glitch much
  > and give me epreview before hand
  > wow i mean on the wobble bass not that thing
  > nope. thats the not wobble bass. like i want to change the tighness, add tension, and contrast.
  > how tight the frquency is for the wavelength. the wobble. yes make the tension tool compatable but also more responsive.
  - OPEN T-136: two previews shown and not it (a song LAYERS panel; Wobble Bass's sound layers). What he means: the wobble's tightness
    (how tight its wavelength is), tension and contrast on Wobble Bass; Tension Field connecting and answering faster; Glitch connecting.
  - his words: "can you bundle the glass teeth patterns by instrument?"
  - BUILT 3.277: Patterns › Sections: song layer (one section per layer, song order); Songbook ✓ Its patterns, by layer ▸
