# CDC (0x18) — CD Changer

**Status:** Draft.

**Role:** A multi-disc audio source on the I/K-bus. The CDC presents itself as a media player that the head unit (RAD `0x68`) controls via play / pause / track / disc / scan / random / seek commands, and that periodically reports its state back. The protocol around `0x18` is also the foundation for the **BlueBus** aftermarket integration — BlueBus emulates a CDC on this same address, allowing it to deliver Bluetooth audio through the radio as if it were a real changer.

**Buses:** K/I.

**Chassis coverage:** All. A second CDC-style address `0x76` (CDCD — DIN size) is documented for chassis equipped with a different physical changer (see [`cdcd`](cdcd.md) *(planned)*).

**Variants:** None at announce. The protocol distinguishes a **Blaupunkt** track-change command (`0x05`) from the standard one (`0x0A`) — see [Variants](#variants-1).

---

## Address

`0x18`. *Sources:* BlueBus `ibus.h:15`, Wilhelm `README.md:118`, bimmerz `devices.ts:23` — agreed.

### BlueBus address reuse

```c
#define IBUS_DEVICE_BLUEBUS IBUS_DEVICE_CDC
```

> *Source:* BlueBus `ibus.h:46`.

BlueBus reuses the CDC address on the assumption that **no real CDC will coexist** with the BlueBus retrofit. The comment in `ibus.h:46` makes the assumption explicit: "Reuse CDC Address as we know a CDC will never be present with the BlueBus."

If you are writing software that runs alongside BlueBus, do not also try to emulate a CDC on `0x18` — there will be only one.

---

## Variants

The CDC does not carry a variant byte in its `0x02` announce — Wilhelm `common/02.md:134` lists it as `0x00` (no variant signature). What does vary is one **track-change subcommand**:

| Constant | Value | Notes |
|---|---|---|
| `IBUS_CDC_CMD_CHANGE_TRACK` | `0x0A` | Standard track-change subcommand. |
| `IBUS_CDC_CMD_CHANGE_TRACK_BLAUPUNKT` | `0x05` | Used when the head unit is a Blaupunkt-branded radio. |

> *Source:* BlueBus `ibus.h:81, 83`.

BlueBus's CDC handler treats the two subcommands identically when *responding* — it advances the track regardless of which subcommand was used (`handler_ibus.c:482–487`).

---

## Announce / Pong

```
18 04 BF 02 01 A0
```

Sent as part of module boot; reused in ping/pong echoes.

> *Source:* Wilhelm `common/02.md:134`.

BlueBus's emulator sends the announce via `IBusCommandCDCAnnounce()` (`ibus.c:1720–1724`) — payload `{0x02, 0x01}`. It also handles ping (`0x01`) replies via `IBusCommandCDCPollResponse()` (`ibus.c:1735–1749`), which sends `{0x02, 0x00}` (pong without the announce bit).

---

## Messages where CDC is `SRC`

| Cmd | Name | Typical `DST` | Brief | Sources |
|---|---|---|---|---|
| `0x02` | Announce / Pong | broadcast | Module presence. | W `common/02.md:134` · BB `ibus.c:1720–1749` |
| `0x3F` | ID3 text | RAD `0x68` | Reply to the radio's `0x3F 8E`: byte 1 = field (`0x02` title, `0x04` album, `0x08` artist; low nibble used), then up to 30 text bytes. | W `cdc/3f.md:3, 30–44` |
| `0x39` | CDC status | RAD `0x68` | Periodic playback-state report. Length varies by chassis: 10 bytes on 1997 models, 14 bytes on 2001+. | W `cdc/39.md` · BB `ibus.h:74` (`IBUS_COMMAND_CDC_RESPONSE`) |

---

## Messages where CDC is `DST`

| Cmd | Name | Typical `SRC` | Brief | Sources |
|---|---|---|---|---|
| `0x01` | Ping | any | Liveness probe. CDC replies with `0x02 0x00`. | W `common/01.md` |
| `0x3F` | ID3 text request | RAD `0x68` | `68 04 18 3F 8E C5`: sent when the extended folder / track changes while ID3 is on. | W `cdc/3f.md:15, 26–28` |
| `0x38` | CDC request | RAD `0x68` | Play / pause / seek / track / disc / scan / random / ID3 control. Byte 1 selects the action. | W `cdc/38.md:3, 31–43` · BB `ibus.h:73` (`IBUS_COMMAND_CDC_REQUEST`) |

---

## Bit fields and enums

### `0x38` sub-commands (request)

| Constant | Value | Action |
|---|---|---|
| `IBUS_CDC_CMD_GET_STATUS` | `0x00` | Request status (CDC responds with `0x39`). |
| `IBUS_CDC_CMD_STOP_PLAYING` | `0x01` | Stop playback. |
| `IBUS_CDC_CMD_PAUSE_PLAYING` | `0x02` | Pause. |
| `IBUS_CDC_CMD_START_PLAYING` | `0x03` | Start playback. |
| `IBUS_CDC_CMD_SEEK` | `0x04` | Seek; parameter byte `0x00` = reverse, non-zero = forward. |
| `IBUS_CDC_CMD_CHANGE_TRACK_BLAUPUNKT` | `0x05` | Change track (Blaupunkt-branded radios). |
| `IBUS_CDC_CMD_CD_CHANGE` | `0x06` | Change disc. |
| `IBUS_CDC_CMD_SCAN` | `0x07` | Scan mode. |
| `IBUS_CDC_CMD_RANDOM_MODE` | `0x08` | Random / shuffle mode. |
| `IBUS_CDC_CMD_CHANGE_TRACK` | `0x0A` | Change track (standard): `0x00` next, `0x01` previous. |
| (ID3) | `0x0C` | Wilhelm-only: ID3 text support, `0x00` on, `0x01` off. |

> *Sources:* BlueBus `ibus.h:77–86`; Wilhelm `cdc/38.md:31–43, 47–80` — agreed on `0x00`–`0x0A`. Wilhelm adds `0x0C` and gives `0x05` as an "alternate track change" compatibility variant (`cdc/38.md:50–55`); BlueBus names it Blaupunkt. The same command set is used towards a CD player at `0x76` (`cdc/38.md:3, 95`).

### `0x39` status byte values

| Constant | Value | Meaning |
|---|---|---|
| `IBUS_CDC_STAT_STOP` | `0x00` | Stopped. |
| `IBUS_CDC_STAT_PAUSE` | `0x01` | Paused. |
| `IBUS_CDC_STAT_PLAYING` | `0x02` | Playing. |
| `IBUS_CDC_STAT_FAST_FWD` | `0x03` | Fast-forward. |
| `IBUS_CDC_STAT_FAST_REV` | `0x04` | Fast-rewind. |
| (next track) | `0x05` | Wilhelm-only naming: track change in progress (next). |
| (prev track) | `0x06` | Wilhelm-only naming: track change in progress (previous). |
| `IBUS_CDC_STAT_END` | `0x07` | End of CD (BlueBus) / pending, acknowledge (Wilhelm). |
| `IBUS_CDC_STAT_LOADING` | `0x08` | Loading / magazine ready. |
| (magazine checking) | `0x09` | Wilhelm-only: magazine is being checked. |
| (magazine ejected) | `0x0A` | Wilhelm-only: magazine ejected. |

> *Sources:* BlueBus `ibus.h:88–94`; Wilhelm `cdc/39.md:55–65`.

### `0x39` function byte values

| Constant | Value | Meaning |
|---|---|---|
| `IBUS_CDC_FUNC_NOT_PLAYING` | `0x02` | Audio output disabled. |
| `IBUS_CDC_FUNC_PLAYING` | `0x09` | Audio output enabled. |
| `IBUS_CDC_FUNC_PAUSE` | `0x0C` | Paused (audio off, position held). |
| `IBUS_CDC_FUNC_SCAN_MODE` | `0x19` | Scan mode. |
| `IBUS_CDC_FUNC_RANDOM_MODE` | `0x29` | Random mode. |

> *Source:* BlueBus `ibus.h:96–100`.

`0x19` and `0x29` are `0x09` (playing) plus the mode flags `0x10` scan and `0x20` random, which the radio tracks independently (Wilhelm `cdc/39.md:77–82`). Later 11-byte CDC variants also set bit 7 (`0x82`, `0x89`, `0x8C`); the BM54 accepts it but ignores it in its playback state machine (Wilhelm `cdc/39.md:84–85`).

### Disc-count / magazine bitfield

The "disc count" byte in `0x39` is a bitfield indicating which magazine slots are loaded:

| Constant | Value | Meaning |
|---|---|---|
| `IBUS_CDC_DISC_LOADED_1` | `0x01` | Slot 1 loaded. |
| `IBUS_CDC_DISC_LOADED_6` | `0x20` | Slot 6 loaded. |
| `IBUS_CDC_DISC_LOADED_7` | `0x40` | Slot 7 loaded (8-disc magazines). |
| `IBUS_CDC_DISC_LOADED_ALL` | `0x3F` | All six slots loaded (slots 1–6 set). |

> *Source:* BlueBus `ibus.h:102–105`.

---

## Per-message detail

### `0x38` — CDC request

**Direction:** RAD `0x68` → CDC `0x18` (or CD player `0x76`).

**Frame:**

```
68 05 18 38 <sub_cmd> <param> <xor>
```

`<param>` is sub-command-specific:

- For `SEEK` (`0x04`): `0x00` = backward, `0x01` (BlueBus: non-zero) = forward.
- For `CHANGE_TRACK` (`0x0A`): `0x00` next, `0x01` previous. `0x05` is handled the same way.
- For `SELECT_DISC` (`0x06`): disc `1`–`6`. For `SCAN` / `RANDOM`: `0x00` off, `0x01` on. For `ID3` (`0x0C`): `0x00` on, `0x01` off.
- For most others: `0x00`.

**Example frames:**

```
68 05 18 38 00 00 4D     # request status
68 05 18 38 01 00 4C     # stop
68 05 18 38 02 00 4F     # pause
68 05 18 38 03 00 4E     # play
68 05 18 38 06 03 48     # select disc 3
68 05 18 38 0A 00 47     # next track
68 05 18 38 0C 00 41     # ID3 on
```

> *Source:* Wilhelm `cdc/38.md:14–21`. (Earlier revisions of this page had the stop / pause checksums swapped and labelled `0A 01` as "forward"; `0x01` is previous track, `cdc/38.md:76–77`.) BlueBus dispatches via `HandlerIBusCDCStatus` (`handler_ibus.c:450–588`).

### `0x39` — CDC status response

**Direction:** CDC `0x18` → RAD `0x68`.

**Frame (1997-era, 10 bytes total = 7-byte payload after CMD):**

```
18 0A 68 39 <status> <function> <error> <magazine> <unknown> <disc> <track> <xor>
```

| Offset | Byte | Field | Notes |
|---|---|---|---|
| 4 | 1 | `status` | See status table above. |
| 5 | 1 | `function` | See function table above. On 2001+ may be OR'd with `0x80`. |
| 6 | 1 | `error flags` | `0x02` high temp · `0x04` CD (read / playback) error · `0x08` selected disc missing · `0x10` no discs (distinct from status `0x0A` magazine ejected). |
| 7 | 1 | `magazine bitfield` | See disc-count constants. |
| 8 | 1 | `auxiliary` | Opaque, usually `0x00`; the BM54 copies it but does not interpret it. |
| 9 | 1 | `disc number` | BCD (Wilhelm `cdc/39.md:121–123`: the radio converts it like the track). |
| 10 | 1 | `track number` | BCD. |

The extended form (`LEN = 0x0E`, 11 data bytes) adds MP3 folder / track information:

| Offset | Byte | Field | Notes |
|---|---|---|---|
| 11 | 1 | `extended aux.` | Opaque; any change still triggers a status update in the BM54. |
| 12 | 1 | `extended flags` | bit 0 `FOLDER_TRACK`: use the folder / track fields and enable ID3. |
| 13 | 1 | `folder` | Plain binary, not BCD. |
| 14 | 1 | `extended track` | Plain binary; replaces the BCD `track` while `FOLDER_TRACK` is set. |

When folder or extended track changes while playing, the radio drops its cached ID3 text and sends `0x3F 8E`. CD player `0x76` uses the same format.

> *Source:* Wilhelm `cdc/39.md:27–36, 40–50, 67–175`.

**Example frame:**

```
18 0A 68 39 02 09 00 01 00 01 09 41
# status PLAYING (0x02), function PLAYING (0x09), no errors,
# magazine slot 1 loaded (0x01), disc 1, track 9
```

> *Source:* Wilhelm `cdc/39.md:17`.

BlueBus encodes status responses via `IBusCommandCDCStatus()` (`ibus.c:1766–1799`) — sent with **high priority** (`IBUS_MSG_PRIORITY_HIGH`) to ensure the radio sees them promptly. If the CDC fails to reply quickly enough, the radio re-requests; BlueBus replies immediately with the radio's requested state (not the real Bluetooth state) to short-circuit the loop (`handler_ibus.c:443–446`).

---

## Cross-cutting subsystems

- *subsystems/cdc-emulation (planned)* — the primary BlueBus masquerade. The full walkthrough — radio sending `0x38`, BlueBus mapping to Bluetooth commands (`BTCommandPlay`, etc.), reporting `0x39` status, audio routing through the DSP, and the timing constraints — lives in the subsystem page. *[examples/cdc-emulation-walkthrough (planned)](../examples/cdc-emulation-walkthrough.md)* will work through a complete example.
- **DSP integration** — `START_PLAYING` triggers a DSP input switch to S/PDIF if configured (BlueBus `handler_ibus.c:469–475`); `STOP_PLAYING` reverts (`:532–537`). See *[dsp](dsp.md) (planned)*.
- **Ignition** — `START_PLAYING` activates BlueBus's internal `IBUS_IGNITION_KL99 0x08` state (`ibus.h:271`) — a synthetic ignition level used when the radio asks for playback while real ignition is off.

---

## Open questions / TBC

- **Blaupunkt `0x05` vs standard `0x0A` track-change.** When does each apply? BlueBus's handler treats them identically, but the protocol distinguishes them. The Blaupunkt variant is presumably emitted by Blaupunkt-branded head units (BRCD, BRTP — see [`rad.md`](rad.md#variants)) but no source confirms the trigger condition explicitly.
- **Extended aux. byte (offset 11).** Wilhelm describes it as opaque to the BM54; its meaning on the CDC side is unknown.
- **Function-byte `0x80` bit.** Set by later 11-byte variants; ignored by the BM54 (Wilhelm `cdc/39.md:84–85`). What the CDC means by it is unknown.
- **CDC announce signature.** Wilhelm `common/02.md:134` says "All?" for variants — confirm the signature byte is always `0x00` across CDC hardware revisions.
- **bimmerz CDC coverage.** Files exist but contain only stubs (no active builders / parsers). Don't rely on bimmerz here.

---

## Sources

### BlueBus
- `firmware/application/lib/ibus.h:15` — address.
- `firmware/application/lib/ibus.h:46` — `IBUS_DEVICE_BLUEBUS` reuse.
- `firmware/application/lib/ibus.h:73–106` — every CDC constant: request / response commands, sub-commands, status / function codes, disc-count bitfield.
- `firmware/application/lib/ibus.h:271` — `IBUS_IGNITION_KL99 0x08` (synthetic ignition for CDC playback).
- `firmware/application/lib/ibus.c:1720–1799` — encoder functions: `IBusCommandCDCAnnounce`, `IBusCommandCDCPollResponse`, `IBusCommandCDCStatus`.
- `firmware/application/handler/handler_ibus.c:438–588` — `HandlerIBusCDCStatus` (the dispatcher that maps `0x38` sub-commands to Bluetooth playback actions).

### Wilhelm-docs
- `cdc/38.md` — `0x38` request: command map, arguments, examples.
- `cdc/39.md` — `0x39` status response, including the MP3 extended form.
- `cdc/3f.md` — `0x3F` ID3 text request and reply.
- `common/02.md:134` — CDC announce frame.
- `README.md:118` — device-table entry.

### bimmerz
- `packages/bus/src/devices.ts:23` — address.
- `packages/commands/src/devices/cdc/` — scaffolding only; no active codecs.
