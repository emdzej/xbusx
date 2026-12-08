# FMBT (0x47) — Rear Compartment Monitor / Control Panel

**Status:** Draft.

**Role:** Rear-seat counterpart to the BMBT — the button panel for the rear entertainment screen. Wilhelm uses **FMBT** ("Fond MBT" — rear BMBT); older Wilhelm `address.md` revisions called it **RCM** (Rear Compartment Monitor), the current one "Rear Control Panel (FMBT)".

**Buses:** I. **Chassis coverage:** E38 with rear-entertainment package.

## Address

`0x47`. *Sources:* Wilhelm `README.md:130` (FMBT, `I`), Wilhelm `address.md:43` (Rear Control Panel (FMBT) [E38], `I`), bimmerz `devices.ts:60` (FMBT) — agreed on address and, since upstream `7fa1b69`, on bus **I**. BlueBus does not declare a constant.

## Messages

| Cmd | Name | Direction | Brief | Source |
|---|---|---|---|---|
| `0x9E` | Rear monitor control | GT `0x3B` → FMBT | One byte: `0x00` on, `0x01` off. | W `fmbt/9e.md` |
| `0x9F` | Rear monitor status | FMBT → GT `0x3B` | Byte 1 bit 0: `1` on, `0` off — inverted against the `0x9E` request value. The GT applies it only when it matches the state it asked for. | W `fmbt/9f.md` |

```
3B 04 47 9E 00 E6    # GT: rear monitor on
47 04 3B 9F 01 E6    # FMBT: rear monitor is on
```

The button-event surface (whether the FMBT mirrors the BMBT's `0x47`–`0x49`) is still undocumented.

## Cross-cutting subsystems

- Rear-screen analogue of the BMBT. See [`bmbt.md`](bmbt.md).
- Pairs with the GTF (`0x43`) — rear-screen graphics stage.

## Sources

### Wilhelm-docs
- `README.md:130` — device-table entry (FMBT).
- `address.md:43` — older device-table entry.
- `fmbt/9e.md`, `fmbt/9f.md` — rear monitor control and status (new at upstream `7fa1b69`).

### bimmerz
- `packages/bus/src/devices.ts:60` — address.
