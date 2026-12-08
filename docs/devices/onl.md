# ONL (0x67) — GM logical GATS / service interface

**Status:** Draft.

**Role:** A logical secondary address implemented by the General Module for service traffic and GATS (telematics) key provisioning towards the GT. Not a separate physical module.

**Buses:** K/I.

**Chassis coverage:** Not stated by the source; GT-equipped cars with telematics provisioning.

---

## Address

`0x67`. *Source:* Wilhelm `README.md:138`, `address.md:50`, `onl/00.md:5`. Not in BlueBus or bimmerz.

---

## Messages where ONL is `SRC`

| Cmd | Name | Typical `DST` | Brief | Source |
|---|---|---|---|---|
| `0x00` | ONL Service | GT `0x3B` | Service and GATS provisioning; byte 1 selects a subcommand. | W `onl/00.md:3–36` |

## Messages where ONL is `DST`

| Cmd | Name | Typical `SRC` | Brief | Source |
|---|---|---|---|---|
| `0x20` | GATS key transfer complete | GT `0x3B` | Reply once the GT has stored a full key record. | W `onl/00.md` ("GATS Responses") |
| `0x21` | Equipment ID | GT `0x3B` | Reply to subcommand `0x1A`: the stored equipment ID (ASCII digits in production). | W `onl/00.md` |
| `0x22` | GATS verifier | GT `0x3B` | Reply to subcommand `0x1B`: 8-byte verification value computed from the stored key material. | W `onl/00.md` |

Wilhelm documents `0x20`–`0x22` as replies of `0x00`, not as separate commands.

---

## `0x00` — ONL Service

**Direction:** ONL `0x67` → GT `0x3B`.

**Example frames:**

```
67 04 3B 00 02 5A    # select test application
67 04 3B 00 1A 42    # request equipment ID
67 04 3B 00 1B 43    # request GATS verifier
3B 03 67 20 7F       # GT: GATS key transfer complete
```

| Subcommand | Meaning |
|---|---|
| `0x00` | Internal service trigger |
| `0x01` | Internal service lookup (no I-Bus reply) |
| `0x02` / `0x03` | Select / leave the test application (GT boot selection `nav` ↔ `tst`) |
| `0x04` | Parameterised service trigger (one argument byte) |
| `0x05` | Service operation on the active CD device |
| `0x11` | 32-bit GATS key-management value |
| `0x12`, `0x13` | Key blob A / B length |
| `0x14`, `0x15` | Key blob A / B data (segmented) |
| `0x16` | Fixed provisioning metadata |
| `0x17` | Equipment ID |
| `0x18` | GATS key control byte |
| `0x19` | Reset the key transfer |
| `0x1A` | Request equipment ID |
| `0x1B` | Request GATS verifier |
| `0x20` | Customer text (exactly 20 bytes) |

Subcommands `0x06`–`0x10` and `0x1C`–`0x1F` are ignored by the GT implementation Wilhelm describes. The GT assembles a 172-byte key record from `0x11`–`0x18`, with an additive checksum at offset `0xA8`.

> *Source:* Wilhelm `onl/00.md` (single source).

---

## Open questions / TBC

- Which GM variants implement ONL, and on which chassis.
- Not seen in BlueBus or bimmerz; no capture in this reference.

---

## Sources

### Wilhelm-docs
- `onl/00.md` — the only per-command page.
- `README.md:138`, `address.md:50` — device-table entries.
