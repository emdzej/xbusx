# EHC (0xAC) — Electronic Height Control

**Status:** Draft.

**Role:** The self-levelling air-suspension controller — Elektronische Höhenstand-Kontrolle. Maintains constant ride height under load by controlling the air-spring compressor and valves. Used on E38, E39 wagon, and chassis with the heavy-load option.

**Buses:** K.

**Chassis coverage:** E38 (sedan with self-levelling rear), E39 wagon.

**Variants:** None known.

---

## Address

`0xAC`. *Sources:* Wilhelm `README.md:158`, Wilhelm `address.md:66`, bimmerz `devices.ts:4` — agreed. BlueBus does not declare an EHC constant.

---

## Messages

| Cmd | Name | Direction | Brief | Source |
|---|---|---|---|---|
| `0x61` | EHC status | EHC → `0xBF` (global broadcast) | One byte used by the LCM: bit 0 = self-levelling suspension active / normal (`0x01` observed normally); clear = the LCM reports the suspension inactive. | W `ehc/61.md` (`README.md:285`) |

```
AC 04 BF 61 01 77
```

> *TBC:* whether other bits carry ride height or compressor state.

---

## Announce / Pong

```
AC 04 BF 02 01 14
```

> *Source:* Wilhelm `common/02.md:140`.

---

## Cross-cutting subsystems

- Likely reports ride-height-fault check-control messages via the LCM / CCM chain.

---

## Open questions / TBC

- **`0x61` payload.** Not documented.
- **Compressor activation protocol.** Whether the EHC initiates compressor activation directly or via a body-module command is unknown.

---

## Sources

### Wilhelm-docs
- `README.md:158, 285` — device-table entry, command-index hook.
- `address.md:66` — older device-table entry.
- `common/02.md:140` — announce frame.

### bimmerz
- `packages/bus/src/devices.ts:4` — address.
