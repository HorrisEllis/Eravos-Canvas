# spec_id: eravos.2026-12-09-session · status: mapped (each line: built / rule / open / answered) · author: James Brooks
# His words, verbatim, 2026-12-09 (no per-message time recorded). The same list: docs/HIS-WORDS-MAP.md (N-X225 …) · the evidence
# register: docs/competence/ (R-2026-12-09-*) · still to do: docs/TODO-LEDGER.md (T-140).

## 1 — verbatim:
  > what will this do? like have looking glass/emergent graphics updated also. then i want the ui builder. should we make the canvas? like a node based canvas build using the emerge core. then everything else builds from it. like eravos tools. like i want to code using the new canvas thats not static. like adaptive and fluid ui using egx. domains using kinds. block by block. explode components on the canvas to see their primitives and core, combine them into something new. expand the canvas using the canvas. it would be emerge in every single sense of the word. from the bottom up. code in emerge the simplest way. then it could pave the way for eravos 2. could also be the ui editor. like the ui is completely fluid and adaptive. meges
  - ANSWERED: what it would do (one canvas = the UI builder, the Field, ERAVOS 2's base; nodes are .eg files of kinds; wires judged by WARP 2;
    explode to primitives; combine; constraint layout; the canvas's own parts as nodes). A plan N0–N7 was proposed, then withdrawn (see 2).

## 2 — verbatim:
  > look on my github
  - ANSWERED: Looking Glass = EmergentGraphics (EGX, renamed 2026-12-02); the canvas is already specced as EmergentGraphics/canvas.spec,
    DB32 (a)–(j) (Nexus 0.60.819); ERAVOS named the final canvas (OC_D2). canvas.spec is not pushed (on his PC). No second spec written.
  - OPEN: push EmergentGraphics so the spec can be read; ERAVOS's Field, mutation and ui-field go in as inputs to DB32's slices.

## 3 — verbatim:
  > make the canvas out of emerge' core. like what would this look like
  > no it would look eravos.
  - RULE: the canvas made of Emerge's core looks like ERAVOS (the Field's look), Emerge under it.
  - DONE (a preview): docs/previews/v2/emerge-canvas-eravos.png — the canvas exploded on itself, its core off-limits.

## 4 — verbatim:
  > okay but imaging the tools, the ui would adapt, change, each layer its own scene can be anything. morph
  - DONE (a preview): docs/previews/v2/tool-morph.mp4 — a tool's face as layers, each a scene of any kind, morphing; adapting to an ask.

## 5 — verbatim:
  > okay. looks nice. how do you control it?
  - ANSWERED: what shows a setting sets it; ask; Replace with per layer; pin; Bind / automation / MIDI on the setting; explode. Nothing lost.

## 6 — verbatim:
  > okay but think of synesizing new tools. adapting to the kind of music playing with the morph. looking glass for the ui shaping.
  > yes think how much that would improve eravos. make me a demo/ previww
  - DONE (a preview): docs/previews/v2/synth-adapt.mp4 — a synthesized tool's face from its parents' layers; the face following the track.
  - WRITTEN: docs/eravos-v2-emerge-looking-glass.md ADDENDUM 2026-12-09 (the order UE1 → FL1–FL4 → EGX under DB32). OPEN: his call. T-140.

## 7 — verbatim:
  > thats really basic for what wobble bass can do
  - DONE (a preview): docs/previews/v2/wobble-adapts.mp4 — the real Wobble Bass window (all 10 cards of its face and 8 from More depth),
    rearranged by a track's sections (build: wub seq, rate, LFO 2, shape, envelope; drop: pad, filter + vowels, mouth, growl, growl+, amp,
    wavetable, pitch, output, on the beat; breakdown: tone, envelope, filter+, shape, pad); Wobble Rate pinned; the rest folded, never lost.
  - RULE: a preview of a tool shows the tool's full depth, not a stand-in.

## 8 — verbatim:
  > thats just rearranging. not changing shape
  - DONE (a preview): docs/previews/v2/wobble-shapes.mp4 (wobble-shapes.html) — each Wobble Bass control keeps its settings and changes its
    form with the music: Wobble Rate chips → a dial; Wub Seq grid → a ring that bursts on the drop; Shape curve → a turning wheel; Perform pad
    → a mouth pulled open; Filter + Vowels menus → the vowel's peaks; Growl's four knobs → one wave to bend; Pitch knobs → a dive curve; Tone's
    knobs → the envelope and its layers; Output pinned, unchanged.
  - RULE: adapting means a control can change its form (kind), not only its place and size. Each form is bound to the same settings.
  - OPEN: each control's forms as data (a component's UI element offers several kinds), FL1–FL2 (T-140).

## 9 — verbatim:
  > what about the field tool. like i want it fluid and morphing. like cleanly. the audio engine.  like i want all of it like that. like field. the timeline. all of it could change from the relationship between two or more tools.
  - DONE (a preview): docs/previews/v2/relationship.mp4 (relationship.html) — Wobble Bass and Drum Machine through apart → follows →
    collide → answer → apart; the Field, the timeline and the audio engine each change shape from the relationship:
    follows (a wire, the kick drives the bass): the windows meet, a PUMP strip is born, the bass notes duck, a SIDECHAIN node appears;
    collide (both in the low end): one window while they collide, the clash shown, SPLIT born, the engine splits the band (SPLIT, SUB);
    answer (call and response): the Field opens on THE RELATIONSHIP with parts from both and ANSWER and TENSION new, call and answer on
    the timeline, an ANSWER node in the engine. Unwired, each goes back.
  - RULE: a relationship between two or more tools is a thing of its own; it may change the shape of the Field, the timeline and the
    engine, never the sound unless he wires it; unwire and each goes back (nothing lost). The morph is clean (eased, one at a time).
  - STANDS ON: masking-analyzer (Collision), Tension Field, envelope-follower, the ui-field ADDENDUM 2026-11-13 (UIs merge when wired),
    the planned relationship-graph component, WARP 2 relationship.eg in v2.
  - OPEN: relationship kinds as data (follows, collide, answer, …), each naming the controls, lanes and engine nodes it brings — T-141.

## 10 — verbatim:
  > okay im good. that looks like a child made it.
  > thats not fair
  > to say
  > yeah it cant lose capability, or be rigid
  - NOTED: relationship.mp4 is a rough schematic (flat boxes, not the real windows, Field board or Timeline). A next preview, if asked, is
    made from the real app.
  - RULE: a relationship's reshaping never loses capability — every control, lane and engine part of each tool stays reachable while
    the shape changes — and is never rigid: no fixed list of shapes; what a relationship brings is made from what the tools are and
    what passes between them (measured: masking, timing, tension), and stays editable. "follows · collide · answer" were examples, not
    the kinds.
  - CHANGES T-141: relationship kinds are not a hand-written list; they emerge from the tools' contracts and the signal between them.

## 11 — verbatim (2026-12-10):
  > look at nexus. emerge and looking glass repo. egx.
  > can we get the canvas built in emerge code? looking glass is extremely high leverage. each layer of emerge can interact with each other
  - READ (looking-glass 32ca4e1, L-102; Nexus 09fe84e8, 0.60.837): the canvas is DB32 (Nexus drawbridge phasemap), built in Looking Glass
    (EmergentGraphics), specced as EmergentGraphics/canvas.spec (not pushed, not read), his order "finish emerge. then i want the
    pipeline working end to end. bottom up."
  - MEASURED here (Linux): Emerge's native compiler builds EGX's renderer in 0.7 s; its frames equal the goldens byte for byte. The
    window (surface_open) is Windows only, so frames here are headless.
  - FOUND missing for a canvas: EGX draws rect, text, button, list, input. It has no line or curve, so there are no wires yet.
  - OPEN, his: start the canvas now or after Emerge and the pipeline; push canvas.spec; push access to looking-glass for this session.

## 12 — verbatim (2026-12-10):
  > we could hook what ifs into the synthesis. compartments as tools to import or domains.
  > yes egx needs to use morph, any shape since its a field. no static shape, not boxes, nor circles, any shaoe, no shape, images, videos, sound, anything can also effect the ui. interaction can change the shape. sound can change the shape. knobgs can change the shape, the field can change the shape.
  > yes, then we can make the audio engine. imagine how powerful that would be now with emerge.
  > its like this was basically built for eravos.
  > nodes as a fluid shapes, like water?
  > like it should be able to be one thing, than imagine taking over the whole screen as a new ui page.
  > like i want only the canvas. empty. build on the entire code. can be updated using the compiler. can be built upon from the core.
  - DONE (in Looking Glass, branch claude/sweet-sagan-6snfbt, L-103): egx/core/shape.eg — a shape is a field: point, curve (a wire), lobes
    (a knob or a sound's band bends it), image (a video is its frames); pulls (interaction bend space); fields overlap and flow into one,
    their colours adding. tests/shape.eg 22 checks. apps/shape_film.eg — a film drawn by Emerge from a .wav it reads: sound, a knob, a hand
    and the field each reshape the nodes; like water; then one shape floods the screen and becomes a page. Built and run here on Linux.
  - RULE: no static shape in EGX: every shape a field, changed by anything (sound, knobs, interaction, images, the field).
  - OPEN: what-ifs hooked into synthesis (Emerge's whatif) · compartments imported as tools or domains · the empty canvas: only the core,
    built upon from it, updated by the compiler (DB32; canvas.spec not pushed) · then the audio engine in Emerge (EN0–EN6). T-142.

## 13 — verbatim (2026-12-10):
  > primitives define shape, fields define the content with the boundaries are the constraint field edges.
  > like the core is either the engine, kernal or runtime., the field, the kernal would be the constraints i feel like. can you pull the actuall repo for nexus
  > its drastically different
  - DONE (Looking Glass, egx/core/shape.eg): his model in the code — primitives (point, curve, lobes, image) define the shape; the boundary is
    the constraint field's edge; a content field is drawn only inside it, cut at the edge (tests/shape.eg SH-09; 25 checks).
  - READ: Nexus at GitHub's main (09fe84e8, pushed 2026-12-10 01:52 UTC) is the newest pushed. If his machine's copy differs, it is not
    pushed; his folders on Idonotcare (Emergence, COS, cos) are listed but not offered to cloud sessions.
  - OPEN, his: the core named as engine / kernel / runtime with the field, the kernel the constraints; what is different on his machine.

## 14 — verbatim (2026-12-10):
  > like can we get the canvas building. contract driven. can add new kinds from the constract. kinds could be domains. like we could expand the canvas, while expanding emerge, while adding tools to a domain, while adding a new domain. using schemas and templates for adding them. so anyone can.
  > yes the canvas is completely empty
  > then everything can be dragged and dropped in from a zip. with a dag and contract for new kinds and domains. new tools for the catolog. l
  > like the canvas can build itself from the imported zips. and add domains and tools, mods, and packs. anything we want to the canvas. it isn't static. we can creativitely add anything but the core is the core.
  > domain independance. agnostic.
  > like hooking into the say. like this would make emerge extremely easy to code with and we can use exploding on the canvas to synthesize new code. tools. anything. a playground. hook in what ifs for the syntehsis
  - DONE (Looking Glass L-104, commit cb2a337): the canvas is empty (its contract and schemas only); domain, tool, mod and pack are schemas in
    data and a folder or zip may bring a schema of its own (a "lens" in the test zip), so the canvas grows from what is brought; kinds
    settle in the order of their needs (a DAG; a loop or a missing need refused by name); tools placed and wired in world.eg (the kernel's
    constraints and ledger); new domains and tools from templates (`canvas new`); a zip read in Emerge (egx/host/zip.eg, inflate written
    there) with a manifest (version, brings, needs); Emerge's own 24 kinds come on unchanged. tests/canvas.eg 34 checks.
  - OPEN: the core still says "domain" and "tool" where it checks ports, places and draws (move into schemas: fully agnostic); drag and drop
    needs the window (Windows); the catalog page; exploding on the canvas to synthesize code with what-ifs (world.whatif_branch) — a
    playground; "hooking into the say" (unclear: Emerge's `say`? asked). T-143.

## 15 — verbatim (2026-12-10):
  > Okay. It needs to be a new repo. Eravos canvas v2
  > Okay the repo is built. It's Eravos-v2
  > Okay and say a new shape is build somewhere else and we want to import it with a new domain and tools for the domain
  > I told you that. It needs to be agnostic and the canvas needs to be able to expand from the zip.
  > No the canvas moves to the canvas repo. This is Eravos 2
  > the canvas contains the entire core of emerge.
  > no call it emergence.
  > i literally said this. like how do i see the canvas you made? it needs to be an exe for windows for now
  > (asked where the canvas lives) https://github.com/HorrisEllis/Emergence
  - CORRECTED: I first put shapes into the canvas's core (not agnostic). Withdrawn, never pushed.
  - DONE (HorrisEllis/Emergence, PR #1, d9c3004): Emergence — the canvas in Emerge with Emerge's whole core inside (core/, Nexus 09fe84e8,
    unchanged; its compiler rebuilds itself byte for byte there). Empty at start; the core names no domain, tool, mod, pack or shape — every
    rule comes from schemas in zips (required, refers, within, inherit, placed); a zip that brings code makes Emergence rebuild itself
    with core/'s compiler. His case answered: tide.zip (a shape made elsewhere, with its own field code) and water.zip (a new domain and
    tools drawn as tide; refused until tide is there). Windows: dist/Emergence-windows.zip (Emergence.exe, zips folder watched). Tests 26 + 25.
  - Eravos-v2 is ERAVOS 2 (empty but its README; nothing pushed there).
  - OPEN: Emergence.exe not yet run on Windows (built from Linux); drop a zip on the window (Emerge's window has no file drop yet);
    wires by hand; redraw speed (2–3 s a frame); synthesis by exploding, with what-ifs; say. T-144.
