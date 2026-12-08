# CCM (0x30) — Check Control Module

**Status:** Stub.

**Role:** The check-control module — aggregates fault status from lamp / fluid / brake sensors and writes user-visible warning messages to the cluster. On early E38s the CCM is a discrete module at `0x30`; on later chassis the CCM function is absorbed into the IKE high cluster, but `0x30` may still appear in traffic for backward compatibility.

**Buses:** K. **Chassis coverage:** E38.

## Address

`0x30`. *Sources:* BlueBus `ibus.h:17`, Wilhelm `README.md:122`, Wilhelm `address.md:32`, bimmerz `devices.ts:25` — agreed.

Wilhelm `README.md` marks bus as `I`, `address.md` marks `K`. **Resolution: K** (E38-era body module).

## Announce / Pong

```
30 04 BF 02 01 88
```

> *Source:* Wilhelm `common/02.md:135`.

## Messages where CCM is `SRC`

| Cmd | Name | Typical `DST` | Brief | Sources |
|---|---|---|---|---|
| `0x1A` | Check Control Message | IKE `0x80` | Write a CCM warning text to the cluster display (e.g., "Check Engine Oil"). Variants: clear, recall, persist, alert. | W `lcm/1a.md` · BB `ibus.h:205, 207–208` |
| `0x51` | Check Control Status | broadcast | 1-byte bitfield: brake fluid / seatbelt / key-in-ignition / preheating / washer / catalyst overheat / oil-level. Used on KOMBI-cluster chassis where these flags drive cluster warning lamps. | W `lcm/51.md` |

## Messages where CCM is `DST`

| Cmd | Name | Typical `SRC` | Brief | Sources |
|---|---|---|---|---|
| `0x1B` | IKE text status | IKE `0x80` | Acknowledges the Check Control text channel. | W `lcm/1b.md` |
| `0x50` | Check Control status request | IKE `0x80` | Asks for `0x51`. | W `lcm/50.md` |
| `0x52` | Check Control message relay | RDC `0x70` and others | Relays a module's warning into the LCM's relay slots. | W `lcm/52.md` |
| `0x74` | Immobiliser status | EWS `0x44` | The CCM / LCM uses it to detect a key in the ignition (warning chime). | W `ews/74.md` |

Later light modules integrate Check Control but keep the logical address `0x30` for it (Wilhelm `address.md:88`).

The CCM also processes lamp-fault flags carried by the LCM's `0x5B` (cluster indicators) — see [`lcm.md`](lcm.md#0x5b--cluster-indicators).

## Per-message detail

### `0x1A` — Check Control Message

Two forms: control only (2 data bytes, e.g. `30 05 80 1A 11 00 BE` clears at once) and control + text (22 data bytes: 2 control bytes + exactly 20 characters, space padded).

**Display byte:** `0x30` base, bit 3 = relay qualifier (set when the message comes from a `0x52` relay), bits 2–0 = action:

| Value | Action |
|---|---|
| `0x30` | Clear (`IBUS_DATA_IKE_CCM_WRITE_CLEAR_TEXT`). With 20 spaces instead of no text, Check Control keeps the display reserved. |
| `0x35` | Recall (CHECK button). |
| `0x36` | Persist — stays on (`IBUS_DATA_IKE_CCM_WRITE_PERSIST_TEXT`). |
| `0x37` | Alert — new warning. |

**Options byte:** bits 5–2 acoustic class (built-in messages use `0` none, `1` high single, `2` high continuous, `3` high double, `4` low single); bits 1–0 chevron (`00` off, `01` on, `11` blink).

```
30 19 80 1A 36 03 53 45 4C 46 4C 45 56 45 4C 20 53 55 53 50 2E 49 4E 41 43 54 96
# persist, no gong, chevron blink: "SELFLEVEL SUSP.INACT"
```

> *Sources:* BlueBus `ibus.h:207–208` for the clear / persist constants; Wilhelm `lcm/1a.md` (formats, display, options, examples). Earlier xbusx text gave persist as "priority 1" and alert as "priority 2, 20 s, gong" — the current page ties gong and priority to the options byte instead.

### `0x1B` — IKE text status

**Direction:** IKE `0x80` → CCM `0x30`. Byte 1: `0x00` IKE text inactive / not acknowledged, `0x01` active / acknowledged. A valid update makes the CCM refresh its output. `80 04 30 1B 00 AF`. *Source:* Wilhelm `lcm/1b.md`.

### `0x50` — Check Control status request

**Direction:** IKE `0x80` → CCM `0x30`. `80 03 30 50 E3`; the CCM answers with `0x51` (compact sensor status for the low cluster). *Source:* Wilhelm `lcm/50.md`.

### `0x52` — Check Control message relay

**Direction:** other modules (e.g. RDC `0x70`) → CCM `0x30`. The LCM keeps four relay slots and emits them as `0x1A`.

| Byte | Bits | Field |
|---|---|---|
| 1 | 7–4 | identity key (finds the slot) |
| 1 | 3 | display qualifier → `0x1A` display bit 3 |
| 1 | 1–0 | operation: `00` remove, `01` set, `10` reserved, `11` refresh |
| 2 | 7 | one-shot pending |
| 2 | 6 | alternate class |
| 2 | 3–0 | acoustic class → `0x1A` options bits 5–2 |
| 3–22 | — | 20-character text (full form only, `LEN = 0x19`) |

*Source:* Wilhelm `lcm/52.md`.

### `0x51` — Check Control Status

See [`lcm.md`](lcm.md#0x51--check-control-status-1-byte-low-cluster-chassis-only) — the bit field is documented there since both the CCM (early E38) and LCM (later chassis) can emit this frame.

## Cross-cutting subsystems

- The CCM closes the loop between the LCM's lamp-fault flags (`0x5B`) and the user-visible cluster warning. On chassis without a discrete CCM, the IKE generates `0x1A` internally based on the same `0x5B` flags.

## Open questions / TBC

- **Relay identity keys.** Which module uses which `0x52` identity key is not documented.
- **CCM vs LCM-CCM-integration boundary.** On chassis somewhere between "discrete CCM" and "integrated CCM", which module emits `0x1A`? Likely chassis-dependent.

## Sources

### BlueBus
- `firmware/application/lib/ibus.h:17` — address.
- `firmware/application/lib/ibus.h:205, 207–208` — `IBUS_CMD_IKE_CCM_WRITE_TEXT 0x1A` and display-type constants.

### Wilhelm-docs
- `lcm/1a.md` — check-control-message format.
- `lcm/51.md` — check-control status format.
- `common/02.md:135` — announce frame.
- `README.md:122` — device-table entry.

### bimmerz
- `packages/bus/src/devices.ts:25` — address.
