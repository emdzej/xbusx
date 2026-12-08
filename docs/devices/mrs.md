# MRS (0xA4) — Multiple Restraint System (Airbag)

**Status:** Draft.

**Role:** The airbag / pretensioner control unit — Mehrfach-Rückhalte-System. Monitors crash sensors and deploys airbags and seatbelt pretensioners. Also reports occupant-detection / seatbelt-status to the cluster.

**Buses:** K. **Chassis coverage:** All chassis.

## Address

`0xA4`. *Sources:* Wilhelm `README.md:156`, Wilhelm `address.md:64`, bimmerz `devices.ts:19` (`ABG` — Airbag) — agreed.

## Messages

| Cmd | Name | Direction | Brief | Source |
|---|---|---|---|---|
| `0x70` | MRS status | MRS → `0xBF` (global broadcast) | Three data bytes. Byte 1 bit 6 `EMERGENCY_CALL` (GT starts its emergency-call path), bit 7 `CRASH` (GM: rising edge may unlock centrally and latch crash mode, logged as `0x91`; clearing it does not end crash mode). Byte 3 bits 1–0: seat-belt selector, value `1` = fasten-seat-belt request (LCM, via `0x51`). | W `mrs/70.md` (`README.md:287`) |

```
A4 06 BF 70 03 00 0A 64
A4 06 BF 70 00 00 1A 77
```

## Cross-cutting subsystems

- The MRS reports seatbelt-fastened status that drives the cluster's seatbelt warning lamp. May feed the LCM `0x51` check-control-status (`FASTEN_SEATBELT` bit, see [`lcm.md`](lcm.md#0x51--check-control-status-1-byte-low-cluster-chassis-only)).
- Crash detection on BMW Assist-equipped chassis may trigger emergency-call activation via TEL / TCU.

## Open questions / TBC

- **`0x70` payload.** Not documented.
- **Crash signalling.** Where on the bus does the MRS report a crash event? Likely a high-priority broadcast.

## Sources

### Wilhelm-docs
- `README.md:156, 287` — device-table entry and command-index hook.
- `address.md:64` — older device-table entry.

### bimmerz
- `packages/bus/src/devices.ts:19` — address (`ABG`).
