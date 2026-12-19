# Sources and provenance

**Status:** Stable.

Four sources are cited throughout the reference. This page describes each one — what it is, where it sits, what it is authoritative for, and where its limitations lie. The citation format itself is defined in [`conventions.md`](conventions.md).

## Precedence (default)

For any contested fact, the default precedence is:

1. **BlueBus** — firmware ground truth, very current.
2. **Wilhelm-docs** — semantics, UI choreography, model variants.
3. **bimmerz** — modern parser patterns; partly derivative.
4. **EDIABAS PRG** — last resort, ID disambiguation only.

This is a default, not a hard rule. Specific topics override it; see the per-source notes below.

## 1. BlueBus

- **What:** Aftermarket Bluetooth/A2DP/HFP integration firmware that masquerades as a CD changer on the I-Bus.
- **Path (local):** `/Users/mjaskols/Projects/my/ext-BlueBus`
- **Upstream:** [github.com/tedsalmon/BlueBus](https://github.com/tedsalmon/BlueBus) (the old blueBusProject address is gone). Line references are to commit `cf63e71` (2026-11-08) unless a page says otherwise.
- **Trust:** BlueBus's current code is the reference we trust for what to *send*. Where another source disagrees with it, BlueBus wins until a capture says otherwise.
- **Language/platform:** C, PIC24FJ1024GA606 MCU, Melexis TH3122 I-Bus transceiver.
- **Activity:** First commit 2018-06, recent commits in 2026. Actively maintained.

### Key files

| Path | What it gives you |
|---|---|
| `firmware/application/lib/ibus.h` | Device address table (13–44); packet indices (49–66); priority levels (68–70); 518 `#define`s for command IDs, status codes, button codes, masks, variant constants; framing/timing constants (650–667). |
| `firmware/application/lib/ibus.c` | Frame encoder/decoder, collision detection, ARQ retry, XOR checksum, ~79 command-encoder function bodies, 30+ message-decoder handlers. |
| `firmware/application/handler/handler_ibus.c` | Per-message handlers wired into the firmware event bus (IKE ignition/speed/RPM/vehicle-config, LM ident/light-status, PDC sensor updates, etc.). |
| `firmware/application/ui/{bmbt,mid,cd53}.c` | UI-side protocol use — useful for how a real device responds to incoming traffic. |

### Authoritative for

- Frame timing — idle wait, RX timeout, loopback timeout, retry count, max length.
- Collision detection (RX-during-TX monitoring) and ARQ logic.
- Vehicle-type detection (`0x01` E38/E39/E52/E53 · `0x02` E46 · `0x03` E8X · `0x04` R50).
- Light-module variants (LME38, LCM, LCM_A, LCM_II, LCM_III, LCM_IV, LSZ, LSZ_2) and their byte-offset differences.
- Graphics-terminal generations (MKI through MKIV_STATIC).
- ZKE3 vs. ZKE5 door-lock command differences.

### Limitations

- No prose documentation — protocol knowledge is embedded in code and inline comments.
- Scope is what a Bluetooth retrofit needs; some devices have only ident-level coverage (DSP, EWS, VM, IRIS, SES).
- Single physical-layer target (TH3122). No K-bus distinction in firmware (treated as I-Bus throughout).

## 2. Wilhelm-docs

- **What:** A community-curated Markdown reference for the I/K-bus protocol.
- **Path (local):** `/Users/mjaskols/Projects/my/ext-wilhelm-docs`
- **Upstream:** [github.com/piersholt/wilhelm-docs](https://github.com/piersholt/wilhelm-docs)
- **Activity:** First commit 2019-12, recent commits in 2026.

### Structure

- `README.md` — top-level index, chassis matrix, glossary, device table (112–177), command index (215–319), feature groupings.
- `address.md` — older alternative device table (minor differences from `README.md` — see [`devices/README.md`](devices/README.md)).
- `guide.md` — the doc-format template the project uses for its own per-command pages.
- Per-device subdirectories: `bmbt/`, `cdc/`, `cid/`, `dsp/`, `ehc/`, `ews/`, `fmbt/`, `gm/`, `gt/`, `ihka/`, `ike/`, `lcm/`, `mfl/`, `mrs/`, `nav/`, `onl/`, `rad/`, `rdc/`, `rls/`, `ses/`, `shd/`, `tcu/`, `tel/`, `vid/`. Each known command has its own `<hex>.md` page.
- `common/` — commands used by several devices: `01` ping, `02` announce / pong, `21`–`24`, `a5`.
- `rad/arbitration.md` — 814-line treatment of radio ↔ GT UI contention.
- Line numbers in this reference are at upstream commit `7fa1b69` (2026-10-30). That commit renamed `radio/` → `rad/`, `telephone/` → `tel/` and `02.md` → `common/02.md`, and moved `nav/a2.md`, `nav/a4.md` to `tel/`.
- `ike/charset/` — I-Bus character encoding.

### Authoritative for

- Layer-2 semantics (addressing space, multicast, broadcast, gateway routing).
- Chassis × bus applicability matrix.
- Cluster variants (KOMBI / IKE / IKI) and their on-the-wire differences.
- Radio ↔ GT UI arbitration choreography.
- Telephone UI state machine (16 distinct display modes).
- Real-frame examples for many commands.

### Limitations

- "This documentation should not be considered authoritative" — the project's own disclaimer (`README.md:13–16`). Treat numeric claims with the same scrutiny applied to any other source.
- Internal contradictions between `README.md` and `address.md`. The README is more recent and more contextual; prefer it unless `address.md` says something the README omits.
- ~66 commands documented against an estimated 150+ in observed traffic. Many entries marked "TBC" in the README index.
- Sparse on timing, retry, and collision behaviour.
- D-Bus device table present (`README.md:179–213`) but out of scope for this reference.

## 3. bimmerz

- **What:** A TypeScript monorepo SDK for building applications that talk to the bus.
- **Path (local):** `/Users/mjaskols/Projects/my/bimmerz`
- **Activity:** 2023-06 to 2025-01.

### Structure

- `packages/bus/src/protocol.ts` — frame encoder/decoder reference implementation.
- `packages/bus/src/devices.ts` — 65 device address constants + human-readable names.
- `packages/commands/src/types/commands.ts` — ~50 command IDs.
- `packages/commands/src/devices/<dev>/{types,parsers,builders}.ts` — per-device codecs for IKE, LCM, CDC, MFL, PDC, RLS, RAD, DIA.
- `ref/` — vendored snapshots of BlueBus, Wilhelm-docs, node-bmw-*. **Do not cite from `ref/`** — go to the upstream repo, which is more current.

### Authoritative for

- OBC property IDs (TIME, RANGE, TEMPERATURE, etc., encoded as command codes).
- Modern TypeScript parser/builder patterns useful in worked examples.

### Limitations

- Address table mixes K/I-Bus and D-Bus entries without distinguishing — error-prone if used as the canonical address source.
- Partly derivative — its address and command definitions trace back to BlueBus and Wilhelm. When it agrees with both, that's not three independent confirmations but one source repeated.
- IKE gear values appear to be byte-swapped vs. BlueBus's `IBUS_IKE_GEAR_*` constants (`ibus.h:567–576`). See conflict block in [`devices/ike.md`](devices/ike.md).
- No coverage of timing, ARQ, or collision behaviour.

## 4. EDIABAS PRG

- **What:** Binary BMW diagnostic programs in the INPA / DIS toolchain.
- **Path (local):** `/Users/mjaskols/Downloads/inpa/EDIABAS/Ecu/*.prg`; the 2026-12-17 output-job trace used `/Users/mjaskols/Downloads/probe-bundle/EDIABAS/Ecu`.
- **Format:** Compiled BMW Best/2 script files.
- **Tooling:** `/Users/mjaskols/Projects/my/ediabasx` provides decompilation capability.

### Authoritative for

- The **D-Bus diagnostic protocol** — but that is out of scope for this reference.
- Device-ID disambiguation when a numerically valid address appears in observed traffic but no I/K-bus source can name it. Even then, EDIABAS may name the *diagnostic-side* device, which can but need not be the same as the bus-side device at that address.

- **Output jobs** sent to the GM, door modules, sunroof and mirrors over the I/K-bus (`0x0C`), when no primary source covers them. The bytes are what the job itself builds when run in an EDIABAS with a recording interface, not a reading of the code. The same method reproduces BlueBus's lock jobs byte for byte.

### Use only when

The three primary sources cannot resolve a question. Cite as `EDIABAS/Ecu/<filename>.prg (decompiled <yyyy-mm-dd>)` with a note explaining the inference.

## Single-device sources

Further sources are cited on specific pages only. They are not part of the default precedence.

### NavCoder decompile

- **What:** VB Decompiler output of `navcoder.exe`, a Windows coding / bus tool.
- **Path (local):** `/Users/mjaskols/Downloads/NavCoderDecomp/`
- **Cited as:** `NavCoderDecomp/<file>:<line>`.
- **Used for:** D-Bus framing ([`protocol/dbus.md`](protocol/dbus.md)); message decoder strings (for example the `0x47` over-temperature bits) and sample module replies.
- **Limitations:** decompiled code with machine-generated names; string tables are reliable, control flow is hard to follow.

### Video module firmware

- **What:** disassembly of the C165 firmware of one video module (part 8 691 122 1, SW 11); flash image sha256 `55c0b0c8da18527979f88ae0cf8f2ba5e416c5c4c12a878dbeb47ff3182cfb67`.
- **Notes:** [github.com/emdzej/tv-module-wiki](https://github.com/emdzej/tv-module-wiki) (disassembly listing and handler write-ups).
- **Cited as:** `fw 0x<address>` (code or table address in that image), on [`devices/vid.md`](devices/vid.md) only.
- **Authoritative for:** what this module accepts, ignores and sends — its receive filter, handlers and frame templates.
- **Limitations:** one firmware version of one device; behaviour read from code, not from captures; names of internal state are interpretations.

### I-Bus App

- **What:** an Android app (version 2.2.1.4) that sends comfort commands (windows, sunroof, mirrors) over an I/K-bus interface. Read decompiled; nothing was run.
- **Cited as:** `I-Bus App 2.2.1.4`, on [`devices/gm.md`](devices/gm.md) only.
- **Used for:** cross-checking the window, sunroof and mirror frames traced from EDIABAS. Its frames agree byte for byte where both cover a job.
- **Limitations:** obfuscated, so which car a branch is for is inferred from its bytes; one rear-window frame is a byte shorter than the SGBD's; its mirror routines pair fold in and fold out inconsistently.

### MK4 navigation (V32) traces

- **What:** the stock BMW MK4 navigation software (V32) run on an emulated MK4 board, with I-Bus frames written into it and its screens and replies recorded; plus receive-only captures of a bench radio replayed into it. Made for NavX (2026). Nothing of BMW's software is published; the frames and what the GT does with them are our own descriptions.
- **Cited as:** `MK4 V32 trace <date>`, on GT-side pages ([`devices/rad.md`](devices/rad.md), [`devices/tel.md`](devices/tel.md), [`devices/dsp.md`](devices/dsp.md)).
- **Authoritative for:** what the MK4 GT draws for a frame and what it sends back (presses, acks, requests), byte for byte.
- **Limitations:** one software version (V32) on one board; the other device is a stand-in that writes the frames from BlueBus or Wilhelm, so what a real module sends and when is only as good as that source. Marked *traced* where the GT's behaviour was seen, *inferred* where read from its code.

## On meta-sources: node-bmw-*, imBMW, etc.

Several earlier Node.js and .NET projects (`node-bmw-*`, `imBMW`) appear vendored inside bimmerz's `ref/`. They are **not cited directly** in this reference because:

1. They are not currently maintained upstream.
2. Their content is downstream of BlueBus and Wilhelm in turn.
3. Treating them as independent sources would inflate apparent agreement.

If a fact is uniquely sourced to one of these projects, it goes in a conflict block with a note explaining the lineage.
