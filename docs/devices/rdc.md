# RDC (0x70) — Tyre Pressure Control / Deflation Warning

**Status:** Draft.

**Role:** Tyre-pressure monitoring — Reifendruckkontrolle. Pre-TPMS-direct-sensor systems used the ABS wheel-speed sensors to detect a slow leak (RDC / DWS); later systems added direct-pressure sensors. The RDC module compares wheel-rotation speeds and warns the driver of a deflation.

**Buses:** K.

**Chassis coverage:** Optional across most chassis.

**Variants:** Two names — RDC ("Reifendruckkontrolle") and DWS ("Deflation Warning System") — likely the same module under different marketing labels.

---

## Address

`0x70`. *Sources:* Wilhelm `README.md:143`, Wilhelm `address.md:55`, bimmerz `devices.ts:54` — agreed. BlueBus does not declare an RDC constant.

---

## Messages

| Cmd | Name | Direction | Brief | Source |
|---|---|---|---|---|
| `0x62` | RDC status | RDC → `0xBF` (global broadcast) | Two data bytes. Byte 1 unknown. Byte 2: bit 1 `RDC_INACTIVE` (the LCM reports a defective tyre-pressure system), bit 2 `RDC_ALARM` (the GM passes a tyre-puncture alarm request to the DWA, which triggers if armed). | W `rdc/62.md` |
| `0x52` | Check Control message relay | RDC → LCM | Full Check Control text relayed through the LCM. | W `rdc/62.md`, `lcm/52.md` |

```
70 05 BF 62 00 00 A8
70 05 BF 62 00 01 A9
```

> *TBC:* the user-triggered "reset / re-initialise" command from the settings menu is not documented.

---

## Cross-cutting subsystems

- Likely reports a tyre-warning via the LCM / CCM check-control message chain (`0x1A`).
- May be activated by a menu item on the GT / BMBT for reset / re-init.

---

## Open questions / TBC

- **Per-command catalogue.** Wilhelm has no `rdc/` directory.

---

## Sources

### Wilhelm-docs
- `README.md:143` — device-table entry.
- `address.md:55` — older device-table entry.

### bimmerz
- `packages/bus/src/devices.ts:54` — address.
