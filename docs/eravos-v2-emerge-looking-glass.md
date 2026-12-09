> **ERAVOS v2 — kept as a note (2026-11-05).** James: "i feel like we should build this. then keep note for eravos v2. i want to
> cotinue and build something that i can connect with people with. thats the point of it also. creative canvas to create creatively"
> v1 (today's stack: Electron + JS + Web Audio) is what gets built now. Everything below is the v2 plan, ready when Emerge is.

# ERAVOS on Emerge + Looking Glass — migration plan (v0.1, draft)

Asked 2026-11-04: *"replace all the js with emerge and looking glass to make a full bottom up fully integrated program for eravos to
beat ableton."*

## Where things stand (measured, not assumed)

| Piece | Today | What it means for the move |
|---|---|---|
| ERAVOS | 519 JS files, ~52 k lines; Electron (Chromium) window; sound = Web Audio (268 node creations: filters, oscillators, worklets); UI = DOM + CSS | Three things to replace, not one: the **logic** (JS), the **window and UI** (Chromium/DOM), the **sound engine** (Web Audio) |
| Emerge (`Nexus/emerge`) | Language with checker, interpreter, compiler to **CommonJS for Node**; native compiler for **Linux x86-64** builds itself; Windows target is the next item in `cie-eg.spec` | ERAVOS logic can move to `.eg` once Emerge emits code the app's page can load (no `require`, no `__filename`). Native ERAVOS on Windows waits for Emerge's Windows target |
| Looking Glass (`docs/looking-glass/`) | Spec v0.3 and a 12-phase map; **nothing built**; spec says a single native exe (Rust, Zig or C++) | Replaces Electron + DOM. It has to be built first, phase 1 upward |

So "replace all the JS" is a sequence, and each step must leave a working ERAVOS that sounds identical (null render PASS).

## The order — bottom up, each layer proven before the next

| Phase | What | Depends on | Exit test |
|---|---|---|---|
| **EL0** | Decisions (below) | — | his answers written here |
| **EL1** | Emerge **browser target**: `eg build --target page` emits a script the ERAVOS page loads (an IIFE/ESM bundle of the runtime, no Node APIs). Built in the Emerge repo, used here | Emerge | an `.eg` file loaded in `tests/run.html` passes its own `test` blocks |
| **EL2** | First ERAVOS code in Emerge: `tools/music/components/` (wave-table, note-release, progression) rewritten in `.eg`, compiled with EL1, swapped in | EL1 | `node tests/components.mjs` — the same 14 000 checks, bit-identical — and null render PASS |
| **EL3** | Pure logic → `.eg`, leaf first: music theory, pattern library, song engine data, content packs, intake, the kernel bus | EL2 | each module's existing tests unchanged and green; null render PASS |
| **EL4** | Tool engines → `.eg` (control logic only; DSP still Web Audio). One category at a time | EL3 | per tool: its tests + null render for every preset |
| **EL5** | Emerge **native Windows target** (PE, kernel32) — in the Emerge repo (`native_windows`) | Emerge | `emerge.exe` rebuilds itself byte for byte on Windows |
| **EL6** | **Looking Glass** phases 0–4 (window + rectangle from data → elements, variables → layers → motion), in the language decided at EL0 | EL5 (if in Emerge) | its own phase-map exit tests; then one ERAVOS tool face drawn from its `define()` descriptor (tools are already data: config schemas) |
| **EL7** | **Native sound engine**: audio device (WASAPI on Windows), a graph with a sample-accurate clock, then every DSP block ported (filters, oscillators, wave tables, effects) | EL5 | null render against the Web Audio baselines: every preset PASS (≥ 60 dB under), CPU budget per voice |
| **EL8** | ERAVOS UI on Looking Glass: canvas, windows, wires, timeline, piano roll as typed data; Glass (host) speaks to it | EL6, EL4 | the in-page suite's behaviour tests re-pointed at Looking Glass, green |
| **EL9** | Drop Electron and Chromium. One native `ERAVOS.exe`, the same installer and library | EL7, EL8 | install on a clean Windows PC, open, play the Future Bass song, bounce a WAV identical to today's |

"Beat Ableton" sits on EL7 + EL8: latency, a timeline/arrangement that is data all the way down, and tools that grow live.

## EL0 — DECIDED 2026-11-05

> "I want to replace electron with this. Emerge rebuild the canvas." · Looking Glass's core: **all Emerge** · "I'm building bottom up.
> Emerge needs to get finished to the point of being able to have you code with it. I am trying to reduce as much friction."

So the order is Emerge first, then Looking Glass written in Emerge, then the canvas rebuilt on it. ERAVOS keeps shipping on Electron
until Looking Glass can host it. The work below happens in the Emerge repo (`HorrisEllis/Emerge`, read 2026-11-05 at `f023240`).

### The road, measured against Emerge's own build plan (`emerge/spec/cie-eg.spec`)

| Step | What Emerge has today | What Looking Glass needs | Where |
|---|---|---|---|
| E1 native_lang | closures, try, `**`, prelude, fractional nums natively (1.9.0); F5 open (`**` with a fraction) | finish F5 | `lang/native/codegen.eg`, `rt.eg` |
| E2 native_windows | `pe.eg` writes a runnable .exe importing from **one** DLL (kernel32: the `hello.exe` milestone) | the runtime's I/O through kernel32, `emerge.exe` rebuilds itself (GATE-NW-001…003) | `lang/native/pe.eg` |
| E3 **calling Windows** (new) | none | imports from **several** DLLs (user32, gdi32, later d3d11/dxgi/dwrite); Win64 calls with ints, pointers and doubles; raw memory (structs, buffers, UTF-16); a C-callable entry for the window procedure (callbacks); calls through COM vtables (for the GPU later) | `pe.eg` multi-DLL `.idata`, `codegen.eg` |
| E4 the axiom | spec: "Only kernel32 and the OS crypto library are imported (section 0)" | Looking Glass must import user32/gdi32 (and the GPU's DLLs) — **his decision: widen the axiom, or a named exception for the UI host** | `cie-eg.spec` §0 |
| LG1 | — | Looking Glass phase 1 in Emerge: one borderless window that draws one rectangle **from data** — software first (a pixel buffer blitted with gdi32), the GPU after | new, in Emerge's tree or its own repo |
| LG2+ | — | Looking Glass phases 2–4 (elements + variables, layers, motion) | its phase map |
| C1 | — | the canvas rebuilt in Emerge on Looking Glass, bottom up: object model + time model first (specs/eravos.object-model, eravos.temporal), then windows, wires, tools as UI data | ERAVOS |

E3 and E4 are the new pieces; E1 and E2 were already on Emerge's plan. Sound stays where the ecosystem spec puts it: Emerge describes
the graph, never runs per sample (§7, §11).

### What blocks it now

A session needs **push access to `HorrisEllis/Emerge`** to do E1–E3; this one has it only for Eravos-Canvas (attaching Emerge was
refused here). To remove that friction: start a session on the Emerge repo, or allow this session to add it (repository access for
`mcp__claude-code-remote__add_repo`).

## EL0 (as first proposed, kept for the record)


1. **Looking Glass's language.** Its spec says Rust/Zig/C++ for one static exe. "All Emerge" means writing it in Emerge, which needs
   Emerge native on Windows (EL5) plus GPU and window bindings first. Proposed: Emerge, with EL5 first.
2. **Where Looking Glass lives.** Its own repo, Nexus, or inside ERAVOS. Proposed: its own repo (it hosts more than ERAVOS).
3. **The sound engine's home.** Inside Looking Glass's host, or a separate ERAVOS audio process. Proposed: an ERAVOS module on the host.
4. **Keep shipping meanwhile?** Proposed: yes — every phase up to EL8 runs inside today's Electron app, so ERAVOS keeps working and
   updating while it moves.

## Rules for every phase

- Never a big-bang rewrite: one module at a time, old and new side by side until the new one proves identical.
- Sound is proven, not listened to: `tests/components.mjs`, the null render (`Null Render.bat`).
- The ledger in `CLAUDE.md` gets one line per finished phase.

## ADDENDUM 2026-11-13 — the compatibility graph, tools that mutate, a bare canvas: built in v1 now, as data Emerge takes over

His words, 2026-11-13, in order:
- "what about having tools combined when connected into a large interface? not just listing mods but using field to change the ui
  dynamically. to make something completely new. that would be sick. what about have seperate ui elements for each tool that can merge
  automatically. dynamic ui synthesiss"
- "what about a compatability graph? i want tools to mutate into new ones. yes the workshop. component integration, ive wanted this for a
  long time. especially with emerge. like variable driven innovation."
- "should we have that in the workshop, the canvas? i feel the workshop should be a tool on its own. like can we make the canvas more bare?"
- "is emerge worth waiting for on this?"
- "add that to the eravos v2 spec"

### The idea
- **A compatibility graph.** Nodes: components (111 today) and tools. Edges: this output can feed that input, by typed ports (audio mono /
  stereo, control, pitch, gate, note events, modulation; units and ranges). "Fits the same slot": the same port shape (filter-svf ·
  filter-ladder · filter-formant; osc-va · osc-wavetable · oscillator-population). Bridges: an adapter the graph inserts when types differ
  (an envelope's control into a pitch input through a scaler).
- **Tools that mutate.** A tool is a DAG of components (every tool spec carries one, checked), so a mutation is an edit of the DAG: swap a
  component for a compatible one · insert one where the types allow · rewire (a modulator to another destination, one tool's envelope into
  another) · graft (part of one tool's DAG into another) · change its variables (a component's ranges and options). Each mutant: the types
  fit, it plays without blowing up, the novelty gate says whether it is new; his ear decides the rest; a kept mutant is a new tool with its
  lineage (what it came from, which mutation).
- **Dynamic UI synthesis.** Each tool's UI as separate parts with roles (a rate, a key / scale, a keyboard, a step grid, a tone, a level);
  wired tools merge what they share (one tempo, one key, one keyboard — no duplicates) and keep what is their own, laid out in signal order
  (the UI field, `specs/eravos.ui-field.spec`); the Field reshapes the merged surface live; unwiring splits it back; a merged surface you like
  saves as a suite.
- **The Field, a tool of its own; the canvas, bare.** The Field (today `canvas/runtime/workshop.js`) becomes a domain-free tool
  (`tools/core/field/`, proposed) that is wired to what it edits — wired to several tools, it is the merged surface. The compatibility graph
  and mutation live in the Field; a domain supplies its port types and words. The canvas keeps only the host (windows, wires, the tool host,
  the kit and themes, menus, history, save / open, settings, updates); what is a tool leaves it, one PR each, each proved to change nothing.

### Decided (proposed 2026-11-13, his "add that"): do not wait for Emerge
- The hard part is design and data (port types, the slot relation, the mutation ops, what a tool declares to the Field); it is the same in JS
  or Emerge. Emerge today compiles to CommonJS; E2 (Windows), E3 (calling Windows) and Looking Glass are still ahead.
- Built in v1 now it gives Emerge real requirements: types taken from ports that were used, variables from variables that were mutated and
  heard — not a type system designed by guessing.
- Kept Emerge-ready: ports, DAGs and variables are declarative data (specs, tool.json), never JS behaviour; the graph checker is a pure
  function (data in → verdict out, no DOM, no audio); every type, slot and mutation is defined in its spec.

### v1 → v2: what each piece becomes
| v1 (data + a checker run over it) | v2 (Emerge) |
|---|---|
| a port's type (in a component spec / tool.json) | a type |
| "fits the same slot" (same port shape) | a component implements a typed interface |
| a bridge (adapter) | a typed conversion |
| a tool's DAG (spec `dag:` / `signal_dag`) | a typed composition — a wrong wire does not compile |
| a component's ranges and options | variables in its definition (variable-driven innovation) |
| a mutation (swap / insert / rewire / graft / vary) | a program transform, checked by the compiler |
| a mutant's lineage | provenance kept with the built tool |
| the checker's verdict at test time | the verdict at compile time |
| the Field (a domain-free tool in JS) | a Looking Glass surface — UI as typed data, layers as a runtime operation |

### Open (his call)
- The graph checker as the first piece of ERAVOS written in Emerge (it already compiles to CommonJS, so it runs inside v1) — needs a
  session with push access to `HorrisEllis/Nexus`; otherwise JS now, ported later.
- Order in v1: bare canvas + the Field as a tool → the compatibility graph and mutation in the Field → Bassline's depth as the first tool
  written natively against the graph (or Bassline first).

## ADDENDUM 2026-11-13 (2) — the name, and UI synthesised from components

His words (2026-11-13): "Each component of each tool has a element for the ui to synthesis. Should we call Eravos 2: synthesis, or field?"
(13:07:08Z) · "Okay. Each tool needs that. Dag. It has to anounce what it needs to the canvas. The canvas needs to import it from the zip."
(13:08:14Z)

- **The name — proposed, to confirm:** **ERAVOS 2: Synthesis**. One word for what v2 does three times: sound synthesised from components,
  tools synthesised from components (mutation), UI synthesised from each component's element. **Field** stays the name of the surface inside
  it (v1's editor already carries it, and the Field theme shares the word). His reply began "Okay." — recorded as proposed until he confirms.
- **For v2:** a component's element becomes Looking Glass data (UI as typed data, its spec), its variables Emerge variables; a tool's UI is
  composed by the compiler from its components' elements, as v1 composes it from the DAG (specs/eravos.ui-field.spec ADDENDUM 2026-11-13 (2)).
  The announcement (a tool's needs from its DAG) and import from the zip are v1 work (specs/eravos.store.spec ADDENDUM 2026-11-13) that
  carries over unchanged as the v2 package format.

## ADDENDUM 2026-11-15 — the workbench, the stores, dynamic mutation; engines and shared components first; what merges

His words (2026-11-14/15, in order): "each tool has each ui element its own file per element… synthesize whats compatable. do not
synthesize the rest" · "the canvas is the workbench… circuit board… explode each tool… using the null to prevent overflow" · "each
component gated, with a clear boundary, per primitive… maybe eravos v2?" · "primitives are the smallest piece… miniworld" · "this is
looking glass. snap off" · "then we need a component store. primitive store." · "Not all the tools are necessarily useful… just give me an
index." · (2026-11-15 14:01) "Consolidate tools that aren't useful. Continue with the engines and shared components first maintain styles,
ui per component, etc. I want the dynamic mutation" · (14:52) Eravos 2 is the v2; this is its update.

### The model (full spec: `specs/eravos.workbench.spec`, PR #192; previews `docs/previews/workbench/`)
- **Five levels, each gated with a clear boundary:** primitive (one node or one control) → component (a gated group of primitives with typed
  ports and its own UI element file) → tool (a DAG of components) → suite / toolbox (tools wired, their shared UI merged) → miniworld (a
  whole working setup saved as one).
- **The workbench is the canvas** (Looking Glass in v2): open a tool in the real Workshop, press Explode and it comes apart into its
  components with the wires still drawn into the engine; snap a part off onto a blank tool surface and it is a tool of its own; snap parts
  together and the UI is synthesised from what fits. Only what is relevant to the bench is on screen.
- **Null as the guard:** every change is proven against its twin (default = today's sound, exactly). Overflow and clashes are caught by
  friction — sigma (how far a part's output strays from its declared range), gap (a port expecting what nothing gives) and tension (two
  parts fighting for one control). A merge that adds friction is refused, not shipped.
- **Stores:** a primitive store and a component store (each part with its spec, its UI element, its null proof and its lineage); tools,
  suites and miniworlds publish into them. Schemas, templates and the design philosophy ride with each entry, so a new tool can be
  assembled from the stores with little or no new code.

### Dynamic mutation (what "I want the dynamic mutation" asks for)
- The mutation ops from ADDENDUM 2026-11-13 (swap · insert · rewire · graft · vary) run **live on the bench**: as parts are wired, the
  compatibility graph offers what fits; a mutant plays at once, its UI re-synthesised from its components' elements.
- Each mutant is gated: types fit → plays without blowing up (peak and noise floor held) → friction under the bar → the novelty gate says
  whether it is new. His ear decides the rest; a kept mutant goes to the store with its lineage.

### The order — engines and shared components first
1. **Shared components out of the engines** — the pieces several tools re-implement become one component each, every extraction nulled
   against the tool as it was, styles and each component's UI element kept: the growl/amp chain (Wobble Bass 4.2's Amp: clean mono sub
   split · driven mids · second filter · mud/presence EQ · glue · limiter), the sub (Deep Sub / Sub Engine), the clipper and ceiling,
   mono-below, squash, LFO + wub sequence, the filter bank, the unison stack.
2. **Engines rebuilt on them** — Wobble Bass, Reese Bass (taking in Deep Sub, RD1), Bassline, Bass Forge; each proven unchanged at default.
3. **Bench + stores** (WB phases) → **dynamic mutation** on the bench.

### What merges (from `docs/TOOL-INDEX.md`; "sounds like" = measured similarity) — merge, don't delete: each becomes a mode or component
| Tool | Into | Why |
|---|---|---|
| Deep Sub | Reese Bass (SUB section) | 87 % alike; his ask (RD1) |
| Suite | Dynamics | 100 % alike |
| Glitch | Dynamics (or an FX Box mode) | 75 % alike |
| Channel, Squash | EQ (a channel strip with squash) | 60–63 % alike |
| EQ, Dynamics | the mix chain (one strip: EQ → dynamics → sidechain) | 56–67 % alike |
| EDM Lab | Groove + Bassline + Chords | it repeats them; made consistent first (GF1, previews first) |
| Odd Couples (packs, presets, songs) | — removed 2026-11-15 | his ask |
Every merge: the merged tool reproduces each old tool's presets to the null floor, or it does not land.

### v1 → v2, added
| v1 | v2 (Emerge + Looking Glass) |
|---|---|
| a primitive / component with its UI element file | a typed definition with its Looking Glass element |
| explode / snap on the canvas | a layer operation in Looking Glass |
| the stores (specs + elements + null proofs) | packages with provenance |
| friction (sigma · gap · tension) at test time | checked at compile time where it can be |
| a mutant's gate (plays, peak, noise, novelty) | the compiler's check plus the same listening gate |


## ADDENDUM 2026-12-04 — WARP 2 in the plan; adaptive .eg; what v2 would be, beside Ableton and the rest

His words, 2026-12-04 (verbatim, in order):
> "imagine looking glass being the ui. eravos v2 written in emerge. since its adaptive. what that would do."
> "all of the leverage you can think of use my framework."
> "look at warp 2."
> "ima saying what would it look like? like how would it compare to ableton or any other. checj"
> "like what would it improve and what would that do downstrema"
> "sure. like an adaptive and fluid agnostic and multidisciplanary canvas fir making canvas for making music tools."

**What v2 is, in his words:** an adaptive and fluid, agnostic and multidisciplinary canvas for making canvases — for making music tools.
Not a DAW with a canvas: a canvas whose output is canvases (a tool is a canvas of parts; a suite a canvas of tools), music the first domain.
"canvas fir making canvas" is read as "a canvas for making canvases" (the coder's reading; his to confirm).

### The gap this fills
This plan (v0.1, 2026-11-04 … 11-15) names Emerge, Looking Glass and CIE-EG, but not **WARP 2** — `HorrisEllis/Nexus` →
`warp/spec/warp-2.spec` (the constrained relational field, 0.1.0, specced 2026-11-06; it replaces WARP and SISO, his Group 14 amendment).
Nor **adaptive .eg** (`emerge/emerge/spec/emerge.adaptive.spec`, pinned 2026-12-02; AD10 and AD13 built). Both read at Nexus bdbd2c57.

### Each piece, in ERAVOS
| Piece (Nexus) | In ERAVOS v2 |
|---|---|
| adaptive .eg — a file declares its kind; a tree of boxes, each its own kind, layer and gate | a tool = one file of boxes (engine · face as a Looking Glass scene · packs · tests · contract); a song = one file of tools; a box with no kind is refused (A_D1), never guessed |
| kinds registered, not hard-coded (A_D2) | domains are kinds dropped in — the canvas cannot name one (his "agnostic") |
| WARP 2: every change a transition the field admits or refuses, with its cause (CRF-001, CRF-003) | a wire that cannot work is refused when made, with the reason; what no constraint can judge is a gap, not a pass — "some connect but nothing happens" cannot occur |
| observation never changes state (CRF-001) | analysis (tension, loudness, Song Import) is evidence; settings are state |
| causes declared, never guessed (CRF-002) | every value answers "why": this cutoff is 800 because LFO 2 through Tension Field |
| rewind by refold; branch; the old line stays (CRF-004, MOD-CRF-REWIND) | history branches instead of undo: ten mutations, ten lines, nothing lost |
| the failure region (his D4) | "why is it silent / why did it clip" is a question with an answer |
| narrowing — code as the point the field narrows to (MOD-CRF-NARROW) | constraints he names ("tight, tense, contrast") narrow to a tool or preset: ERAVOS makes it |
| one engine, a field per layer (CRF-007) | component · tool · suite · song · canvas each its own field; a fix reaches every layer (F1–F5) |
| signal inside, noise set aside with its cause, never deleted (CRF-009) | what was not asked for is kept aside, not lost |
| CIE-EG field: coherence, friction, resonance, entropy; regimes stable · resonant · turbulent · chaotic | read over the music: a verse stable, a build turbulent, a drop resonant; liminal = one signal accepted and refused (an unresolved chord). Tension Field, lyric-shape and Contrast Space become readings of one field; read over ERAVOS's own ledger it balances load |
| the hash-chained ledger; Ed25519 node certificates | a remix carries its lineage; credit by construction; a store that can pay along it; the competence register provable from the ledger |
| Looking Glass — UI as typed data, layers at run time, motion as data, GPU | the exploded view is a layer operation; UIs merge when wired; reactive colour without blocking (measured 46 % blocked with 10 tools, 3.222) |

### Beside the others (the coder's comparison, general knowledge — not measured)
| | Ableton Live | Bitwig | Max / VCV Rack | ERAVOS v2 |
|---|---|---|---|---|
| tools | fixed devices; build in Max for Live | fixed devices + The Grid | patch everything by hand | made from components, mutated, or narrowed from a description |
| a wrong wire | silent or not allowed | silent | silent | refused, with the reason |
| history | linear undo | linear undo | little | branches; nothing lost |
| "why does it sound like this" | guess | guess | trace the patch | ask; the cause chain |
| domain | music | music | music (+ video in Max) | any, one canvas |
| provenance | none | none | none | hash-chained; remix keeps credit |

They stay ahead, and long: audio warping (Ableton's, unrelated to WARP), hosting VST / AU plugins, hardware (Push), decades of DSP
polish, users. What changes the category is not native speed — it is narrowing + refused-with-reason + branching history.

### Downstream (what each improvement leads to)
1. Refused wires with reasons → the canvas is trusted → more is connected → more made tools; cross-domain stops being a gamble.
2. Branching history → mutation without fear → the Mutation Lab used → novel tools accumulate → the store fills itself.
3. Narrowing → describing builds an instrument → people who do not patch make tools → beyond producers ("connect with people").
4. A deterministic core → play together by sending transitions, not audio; every machine renders the same sound.
5. Hash-chained lineage → remix with credit → a store that pays along the chain (§AX-14) → the competence register proven, not written.
6. Native Looking Glass, no Chromium → the lag gone, a small exe → playable live.
7. The failure region → a bug reports its own cause → building compounds.
8. One agnostic engine → not "a DAW against Ableton": a canvas for making canvases, music first.

### Where it does not hold (open, first-priority data)
- The audio thread: admitting a transition is control-rate; the audio plays an already-admitted graph, allocation-free. Never a check per sample.
- Looking Glass's Emerge code has not run (its README); WARP 2 is a spec; Emerge has no Windows target or audio device yet (E2, E3, EL5, EL7).
- Every port passes the null render: the sound does not change.

### Where WARP 2 sits in the phases (proposed; his call)
- **EL3a (new, after EL3):** the canvas's wires and the kernel bus as a field — admit / refuse with cause, residue / gaps shown. Can start in v1's JS
  as data and a checker (as the compatibility graph did, ADDENDUM 2026-11-13), taken over by WARP 2's engine when it exists in .eg.
- **EL3b:** history as refold + branch (MOD-CRF-REWIND) behind undo; .erv as a cross-section of the ledger.
- **EL4:** tool engines as adaptive .eg files of boxes (A_D1, A_D2), one kind per box.
- **EL8:** Looking Glass draws boxes by kind; the exploded view a layer operation.
- **Later:** narrowing (MOD-CRF-NARROW) over the component graph — tools made from named constraints.


## ADDENDUM 2026-12-04 (2) — the Field is ERAVOS's editor; primitive and function bundles; every pixel of every element rendered

His words, 2026-12-04 (verbatim):
> "field could be a editor for eravos. like imaging emerge as the envirement, the backend, looking glass is the canvas. each file is adaptable"
> "like its already got kinds. yes add to the v2. also primitive and function bundles. like what if each pixel of each element was rendered."

### Three layers
- **Emerge — the environment, the backend.** Every file runs by its declared kind (adaptive .eg, A_D1); WARP 2's field admits or refuses each change, with its cause.
- **Looking Glass — the canvas.** It draws what a file's boxes say, as layers; "same data in, same pixels out" (its SPEC).
- **The Field — the editor.** It opens any file of any kind and edits it while it plays. It already has kinds (`tools/core/field/field.js`:
  a kind gives layers(doc), get, set, draw, outline, actions; `Workshop.addKind` checks one), and it names no domain.

| the Field today (v1) | the Field as ERAVOS's editor (v2) |
|---|---|
| a kind registered with Workshop.addKind | a kind bundle dropped into Emerge (schema · handler · tests, A_D2 / AD10) |
| LAYERS, given by the kind | the file's tree of boxes, each box a layer |
| PROPERTIES / INSPECTOR | the selected box's variables |
| the exploded board | the box tree spread out on the canvas — a layer operation in Looking Glass |
| HISTORY, linear undo | the field's history: admitted / refused with the cause, branches (MOD-CRF-REWIND) |
| Apply | nothing to apply: the changed box runs again at once; the rest keeps playing |

Making and playing become one act: open Wobble Bass and its file opens (engine · face · packs · tests); edit the face, Looking Glass redraws;
edit the engine, Emerge rebuilds that box alone; the tests box judges it. The canvas, a suite, a song and a tool are all files of boxes, so the
Field edits ERAVOS itself — the canvas for making canvases (ADDENDUM 2026-12-04).

### Primitive bundles and function bundles
- **A primitive bundle:** the smallest parts, each once, with its contract and conformance tests — Pillar (`HorrisEllis/Nexus` → `pillar/`: "one
  kernel of primitives … each concept once, each with its contract and its conformance tests"). For sound: phase, gain, delay, one-pole,
  sample-and-hold, noise; for the canvas: rect, text, path, colour, transform, clip.
- **A function bundle:** pure functions over primitives, shipped as a kind (its schema, its functions, its tests). ERAVOS's components are already
  this in v1: filter-svf, lfo, unison-stack … each a kernel + `<id>.contract.json` + its checks + its UI element.
- **Compounding:** primitive → function bundle (component) → tool → suite → canvas, the same bundle shape at every level (F1–F5, "systems all the
  way down"). Narrowing (MOD-CRF-NARROW) works over this graph: constraints pick bundles, not hand-written code.

### What if each pixel of each element was rendered (the coder's reading; his to confirm)
Every element drawn from its own data down to the pixel — no browser widgets, nothing pre-made: an element is a function bundle, (x, y, its
state, the signal) → a colour, run per pixel on the GPU. What that gives:
- **Every element can be played and can play.** A knob, a wire, a window border can be driven by the sound per pixel (reactive colour, the beat
  colour, Tension Field's regime) — at GPU cost, not the 46 % main-thread cost measured in v1 (3.222).
- **Every element is a visual instrument.** The pixel function is a box like any other: swapped, mutated, synthesised, narrowed — the
  Mutation Lab works on how things look, the same as on how they sound (one mechanism).
- **Exact, deterministic, provable.** Same data, same pixels (Looking Glass's rule): a frame can be null-tested like a render (the null render for
  the eye); golden frames already exist in Looking Glass (`tests/golden/`).
- **The look is data.** Themes, materials, black surfaces (his rule) become constraints over the pixel functions, not stylesheets — checked, never drifting.
- **Cost / open:** per-pixel functions need the GPU path (LG's software renderer first, then GPU, its phase map); text stays glyph rendering, not
  a function per pixel. Nothing here is built.

## ADDENDUM 2026-12-09 — the canvas made of Emerge's core looks like ERAVOS; tools whose faces morph; synthesized faces; the face follows the music

His words, 2026-12-09 (verbatim, in order; the whole list in `specs/eravos.2026-12-09-session.map.spec`):
> "should we make the canvas? like a node based canvas build using the emerge core. then everything else builds from it. like eravos tools."
> "make the canvas out of emerge' core. like what would this look like" · "no it would look eravos."
> "okay but imaging the tools, the ui would adapt, change, each layer its own scene can be anything. morph"
> "okay but think of synesizing new tools. adapting to the kind of music playing with the morph. looking glass for the ui shaping."
> "yes think how much that would improve eravos. make me a demo/ previww"

**Found on his GitHub (read 2026-12-09):** Looking Glass was renamed **EmergentGraphics (EGX)** on 2026-12-02 (Nexus CLAUDE.md). The canvas
he describes is already specced: **EmergentGraphics/canvas.spec, DB32 (a)–(j)** (Nexus 0.60.819, his words that day: "i want the canvas to
morph to the request. looking glass. like fluidly adapt. i also want to be able to edit the canvas using the canvas. the core would be
offlimits. then we build from it."), and ERAVOS is named the final canvas (Nexus pipeline-canvas map, ADDENDUM 2026-12-04; OC_D2). The spec
file itself is on his PC, not pushed; this addendum is checked against it when it is. No second spec is written here: what ERAVOS adds goes
in as inputs to DB32's slices.

**The look (his correction: "no it would look eravos"):** the canvas made of Emerge's core is ERAVOS as it looks now — the Field, the dark
ground, the dashed gates, the wires — with Emerge under it instead of JS. The canvas opened on itself is a Field board: the core (Emerge ·
field · Pillar) in the middle, off-limits; around it its parts, each a node: input / pan / zoom (egx/hooks), layers and motion (egx/core),
every wire judged (field/warp), history as branches (field/causal), the kind contract (emerge/kinds), primitives (pillar) — built; the
constraint layout, explode / combine, the canvas as a file — planned. Preview: `docs/previews/v2/emerge-canvas-eravos.png`.

**A tool's face as layers, each a scene of any kind, morphing** (`docs/previews/v2/tool-morph.mp4`): a tool's window is a stack — surface,
display, controls, light — each its own scene (a field, EGX's renamed scene); any layer can become another kind (a wave → a mouth → a
nebula; knobs → a pad); the window adapts to what is asked ("wobble faster, more mouth": the pad takes the room, the rest folds). The engine
underneath is one thing: the face changes, the sound does not.

**How it is controlled** (answered 2026-12-09): everything that shows a setting sets it (the knob, the pad, the mouth's lips, the nebula's
spin); asking (what will move is shown first, kept or undone; refused with the reason); right-click a layer › Replace with (one layer at a
time); pin (a hard edge: never folded, never moved); Bind / automation / MIDI target the setting, not the face, so they survive every morph;
explode it to edit the layers. Rule: nothing is lost — a folded control is one click away; adapting may move it, never remove it.

**Synthesized faces** (`docs/previews/v2/synth-adapt.mp4`, first half): ◆ SYNTHESIZE makes the new tool's face from its parents' layers, the
way it already makes the sound (assembled-tool.js: each part from the tool it is most itself in) — Wobble Bass × Retro DCO → the sky from
Retro DCO, the mouth from Wobble Bass, a pad of its own; the character tool-blend already names picks the look; a twin face refused like a
twin sound; the face a file of its own, deleted with the tool. ERAVOS makes it (capability first), extending ES1 (element synthesis).

**The face follows the music** (second half): the signals ERAVOS already has — tempo, beat, key (Song Import SI1: beat-tracker, key-detector),
loudness / brightness / density / motion (spectral-features), tension and release (tension-meter, energy-curve), the beat (Beat colour) —
choose each layer's kind and the layout: intro open and calm (the pad), build closes in (the grid faster, two big knobs, the rest folds),
drop morphs (the mouth jagged, the wave torn, every knob back, on the beat), breakdown opens out (a slow nebula, the pad). Rules: nothing
under the hand moves; a pinned control stays; looks only (the sound changes only if wired); a choice, today's look the default.

**Looking Glass / EGX shapes it:** ERAVOS decides what (kinds, values, what the music is doing); EGX decides how it is drawn (the constraint
layout, kind → kind morphs, motion as data, every pixel). The same face file opens in both.

**What it would improve** (the coder's reading, for him to weigh): a made tool gets a face of its own instead of a generic one (today's made
tools show their parents' controls in boxes); a tool shows what matters now instead of everything always (his axiom 7, power without
overwhelm); the screen plays with the track, so ERAVOS feels like an instrument on a stage, not a form; one control model across every face,
so learning one tool is learning all; nothing like it in Ableton / Bitwig / Max / VCV, whose faces are fixed per device.

**Order (proposed, his call), joined to existing phases:** UE1 the constraint layout on one tool (v1, JS, a preview first) → FL1 a tool's
face as layers (surface / display / controls / light) → FL2 Replace with per layer, pin → FL3 synthesized faces (ES + the synthesis) → FL4
the face listening to the music → on EGX under DB32, after Emerge and the pipeline (his order). T-140. Nothing built.
