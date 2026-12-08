# CID (0x46) — Central Information Display

**Status:** Draft.

**Role:** The flip-up LCD screen in the centre dash on E83 (X3) and E85 (Z4). A smaller display than the BMBT / GT — used on chassis without a navigation computer but with a central info display.

**Buses:** K. **Chassis coverage:** E83, E85.

## Address

`0x46`. *Sources:* BlueBus `ibus.h:22`, Wilhelm `README.md:129`, Wilhelm `address.md:42`, bimmerz `devices.ts:32` — agreed.

Wilhelm `README.md` marks bus as `I`, `address.md` marks `K`. **Resolution: K** — E83 and E85 are K-only chassis (per [`../overview.md`](../overview.md)) and so a CID on these chassis must be on K.

## Messages

| Cmd | Name | Direction | Brief | Source |
|---|---|---|---|---|
| `0xD5` | CID display status | CID → `0xFF` (local broadcast) | Two bytes: type `0x01` (position), state `0x00` open / `0x01` closed; broadcast after the flip-up display has moved. `46 05 FF D5 01 00 68` = open. | W `cid/d5.md` |

The CID likely also consumes radio / OBC display writes (`0x23`, `0x24`) similar to the MID; not documented.

## Cross-cutting subsystems

- Probably receives the same display-write traffic the MID receives on its chassis. See [`mid.md`](mid.md#messages-where-mid-is-dst).

## Open questions / TBC

- **Per-command coverage.** Wilhelm documents only `0xD5`.
- **Multicast subscription.** Does the CID listen on the `0xE7` displays multicast?

## Sources

### BlueBus
- `firmware/application/lib/ibus.h:22` — address.

### Wilhelm-docs
- `README.md:129` — device-table entry.
- `address.md:42` — older device-table entry.
- `cid/d5.md` — display status (new at upstream `7fa1b69`).

### bimmerz
- `packages/bus/src/devices.ts:32` — address.
