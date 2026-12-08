# IHKA (0x5B) — Automatic Climate Control

**Status:** Draft.

**Role:** The automatic-climate-control module — Integrierte Heizungs- und Klimaanlage Automatisch. Manages cabin temperature, fan speed, air distribution, and air-conditioning compressor cycling. On HVAC-equipped chassis the IHKA is the user-facing climate UI's bus counterpart.

**Buses:** K.

**Chassis coverage:** All chassis with automatic climate control. A simpler manual climate variant (IHKR) is mentioned in the Wilhelm bus glossary but not assigned a distinct address.

**Variants:** None at the bus protocol layer.

---

## Address

`0x5B`. *Sources:* BlueBus `ibus.h:24` (`IBUS_DEVICE_IHK`), Wilhelm `README.md:135`, Wilhelm `address.md:47`, bimmerz `devices.ts:35` — agreed.

---

## Messages where IHKA is `SRC`

| Cmd | Name | Typical `DST` | Brief | Source |
|---|---|---|---|---|
| `0x82` | IHKA status | GT `0x3B` | Byte 1 bit 7: inhibit aux. heating (the GT's aux. heat / vent menu checks it). | W `ihka/82.md:3–17` |
| `0x83` | A/C control | IKE `0x80` | Compressor request, compressor load and aux.-fan request. Two data bytes (earlier IHKA) or four (extended, e.g. E83 LCI `IHK_E83.C18`). | W `ihka/83.md:3, 29, 41–45` |
| `0x86` | Rear defroster status | NAV `0x7F` | Byte 1 bit 0: rear defroster on. Used only by the MK1 navigation for compass compensation. | W `ihka/86.md:3–21` |

## Messages where IHKA is `DST`

| Cmd | Name | Typical `SRC` | Brief | Source |
|---|---|---|---|---|
| `0x3A` | Recirculating-air button | MFL `0x50` | Byte 1 bit 0: pressed (`0x01`) / released (`0x00`). | W `mfl/3a.md` |
| `0x87` | Rear defroster status request | NAV `0x7F` | `7F 03 5B 87 A0`; IHKA answers with `0x86`. | W `ihka/87.md:14` |

### `0x83` — A/C control

```
5B 05 80 83 00 00 5D     # two-byte form
5B 05 80 83 80 08 D5
5B 07 80 83 P0 P1 P2 P3 CS    # extended form
```

Two-byte form: byte 1 bit 7 = A/C (compressor) request; the other bits and byte 2 carry compressor load and requested aux.-fan level, layout not confirmed.

Extended form (four data bytes):

| Byte | Bits | Field |
|---|---|---|
| 1 | 4–0 | `TQ_ACCIN` — requested compressor load torque, 0–31 Nm |
| 1 | 5 | `LV_REQ_TCO_L` — request lower coolant temperature |
| 1 | 6 | `LV_ACCIN` — qualified compressor activation request (only with bit 7) |
| 1 | 7 | `LV_ACIN` — general A/C / engine-load request |
| 2 | 0 | `LV_REQ_HEAT` — increased-heat request |
| 2 | 1 | `HEAT_POWER_REQ` — heating-power request (TBC) |
| 2 | 3 | alive / toggle bit |
| 2 | 7–4 | `N_ECF` — electric aux.-fan level 0–15 |
| 3 | — | reserved |
| 4 | 7–4 | EWP (electric water pump) request level 0–14; low nibble fixed `0x7` (`0x07` … `0xE7`), when the pump is coded |

> *Source:* Wilhelm `ihka/83.md` (single source; field names from the E83 LCI IHKA firmware, upstream commit e05aab1).

---

## Cross-cutting subsystems

- The IHKA likely connects to the **M-Bus** (stepper-motor control) — the Wilhelm glossary explicitly mentions that the M-Bus was introduced on the E38 IHKA system (`README.md:85–91`). M-Bus is out of scope for this reference.
- The IKE sensor frame's "aux heat" and "aux vent" bits (`0x13` byte 3) are driven by the IHKA / standalone heater. See [`ike.md`](ike.md#0x12--sensors-request--0x13--sensors).
- OBC aux-timer / aux-heating properties (`0x11`–`0x14` IDs in [`ike.md`](ike.md#obc-property-ids)) flow through the IHKA.

---

## Open questions / TBC

- **`0x83` two-byte form.** Only bit 7 of byte 1 is confirmed; the extended form is decoded from one IHKA firmware.
- **No bimmerz coverage.** bimmerz has the address but no codec.
- **No BlueBus interaction.** BlueBus doesn't touch IHKA traffic in any of its handlers.

---

## Sources

### BlueBus
- `firmware/application/lib/ibus.h:24` — address (`IBUS_DEVICE_IHK`).

### Wilhelm-docs
- `README.md:135, 300–303` — device-table entry and command index.
- `ihka/82.md`, `ihka/83.md`, `ihka/86.md`, `ihka/87.md` — per-command pages (new at upstream `7fa1b69`).
- `mfl/3a.md` — MFL recirculating-air button to the IHKA.
- `address.md:47` — older device-table entry.
- `README.md:85–91` — M-Bus glossary entry (related but out of scope).

### bimmerz
- `packages/bus/src/devices.ts:35` — address.
