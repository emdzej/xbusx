# SES (0xB0) — Speech Input / Recognition System

**Status:** Draft.

**Role:** The speech-recognition module — accepts voice commands from the steering-wheel voice button (MFL TEL/voice press), interprets them, and emits control commands to the navigation, telephone, and audio stacks. Optional on most chassis.

**Buses:** K/I.

**Chassis coverage:** Optional. Where present, integrates with the MFL voice button.

**Variants:** None known.

---

## Address

`0xB0`. *Sources:* BlueBus `ibus.h:33`, Wilhelm `README.md:159`, bimmerz `devices.ts:15` — agreed.

---

## Known constants

The only protocol-level surface BlueBus exposes for SES is **navigation control** — the SES drives the nav map / silence / zoom / route-fuel actions over a single command (`0xAA`):

| Constant | Value | Meaning |
|---|---|---|
| `IBUS_SES_CMD_NAV_CTRL` | `0xAA` | Navigation-control command (matches GT's `0xAA` to NAV). |
| `IBUS_SES_DATA_NAV_CTRL_SHOWMAP` | `0x04` | Show map. |
| `IBUS_SES_DATA_NAV_CTRL_SILENCE` | `0x06` | Silence the nav voice guidance. |
| `IBUS_SES_DATA_NAV_CTRL_SETZOOM` | `0x10` | Set zoom (followed by a zoom-level byte; valid range `0..7`). |
| `IBUS_SES_DATA_NAV_CTRL_ROUTEFUEL` | `0x20` | Route to fuel station. |
| `IBUS_SES_ZOOM_LEVELS` | `8` | Number of zoom levels (`0..7`). |

> *Source:* BlueBus `ibus.h:543–548`.

---

## Messages

| Cmd | Name | Direction | Brief | Sources |
|---|---|---|---|---|
| `0xAA` | SES navigation control | SES `0xB0` → NAV `0x7F` | Two data bytes: views, spoken instructions, route functions, map scale (`10 xx`), POI search (`20 xx`). | W `ses/aa.md:3` · BB `ibus.h:544–548` |
| `0xAF` | SES navigation status | NAV `0x7F` → SES `0xB0` | Reply to `AA 07 00`. One byte: `0x04` when the map's upper scale index is 12–14 (zoom-out limit), else `0x01`. Not the selected scale. | W `ses/af.md:3, 24–29` |

### `0xAA` — SES navigation control

**Direction:** SES `0xB0` → NAV `0x7F`. (The GTF sends a reduced `0xAA` to the same address — see [`gtf.md`](gtf.md) and [`nav.md`](nav.md).)

| Data | Function |
|---|---|
| `00 00` | Instruction (voice guidance) off |
| `01 00` | Set SES navigation-audio session (bit 6 of byte 2 clears it) |
| `02 00` | Focus navigation menu |
| `04 00` | Focus map |
| `06 00` | Instruction on — see conflict below |
| `07 00` | Request navigation status (`0xAF` reply) |
| `08 00` | New route (alternate route, 5 km avoid) |
| `0B 00` | Save current position |
| `10 xx` | Map scale: `01` 100 m, `02` 200 m, `04` 500 m, `10` 1 km, `11` 2 km, `12` 5 km, `13` 10 km, `14` 20 km, `15` 50 km, `16` 100 km, `18` 200 km, `19` 500 km, `1A` 1000 km |
| `20 xx` | Find POIs: even = at destination, odd = at current location; `00`/`01` hotels, `02`/`03` petrol stations, `04`/`05` parking, `06`/`07` restaurants |

```
B0 05 7F AA 10 01 71    # scale 100 m
B0 05 7F AA 20 03 43    # petrol stations near the current location (BlueBus "route fuel")
```

> *Sources:* Wilhelm `ses/aa.md:3–82`; BlueBus `ibus.c:20–29` (zoom table `01 01 02 04 10 11 12 13`, agrees with Wilhelm's scale codes), `ibus.c:3487–3500` (`20 03`).

#### `0xAA 06 00` — instruction on, or silence?

| Source | Claim | Cite |
|---|---|---|
| BlueBus | `IBUS_SES_DATA_NAV_CTRL_SILENCE 0x06`; `IBusCommandSESSilentNavigation` sends `AA 06 00` to disable voice guidance | `ibus.h:546`, `ibus.c:3512–3526` |
| Wilhelm | `06 00` = "Instruction on", `00 00` = "Instruction off" | `ses/aa.md:36, 40` |

**Resolution:** Conflict pending. Send `06 00` only to replicate BlueBus's behaviour, and check the result on a car.
**Why:** BlueBus is the trusted reference for what to send and uses this frame in the field. Wilhelm's page is newer and more detailed but adds no capture. A toggle on `0x06` would reconcile both; no source says so.

---

## Cross-cutting subsystems

- The SES sits adjacent to *subsystems/telephone-ui (planned)* — voice activation routes through the SES, which then drives the telephone via TEL-bound commands.
- The navigation-control target is NAV — see [`nav.md`](nav.md); the GTF has a reduced form of the same command ([`gtf.md`](gtf.md)).

---

## Open questions / TBC

- **Inputs.** How does the SES receive the voice-activation request from the MFL? Direct (MFL→SES) or indirect (MFL→TEL→SES)? Not documented.
- **Audio path.** The SES must mute the radio audio while listening — what is the protocol-level mechanism? Likely a DSP or RAD command, but not documented.
- **Recognition feedback.** Does the SES emit any text-display update (e.g., "Listening…") or is the UI handled entirely by GT? Unknown.
- **Per-command catalogue.** Wilhelm has no `ses/` directory. BlueBus exposes only the navigation-control surface.

---

## Sources

### BlueBus
- `firmware/application/lib/ibus.h:33` — address.
- `firmware/application/lib/ibus.h:543–548` — navigation-control constants.

### Wilhelm-docs
- `README.md:159` — device-table entry. No per-command pages.
- `ses/aa.md`, `ses/af.md` — SES navigation control and status (new at upstream `7fa1b69`; the SES `0xAA` moved here from `nav/aa.md`).

### bimmerz
- `packages/bus/src/devices.ts:15` — address.
