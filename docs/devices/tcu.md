# TCU (0xCA) — Telematics Control Unit (BMW Assist)

**Status:** Draft.

**Role:** The telematics module — BMW Assist / Connected Drive. Couples cellular connectivity with the navigation system to deliver assistance services (emergency call, concierge, vehicle tracking).

**Buses:** I (Wilhelm `README.md:165`).

**Chassis coverage:** Optional across chassis equipped with the BMW Assist option. Distinct from the regular telephone module **TEL** at `0xC8` (see [`tel`](tel.md)) — though the two are functionally related and may interoperate on the bus.

**Variants:** None known.

---

## Address

`0xCA`. *Sources:* BlueBus `ibus.h:38`, Wilhelm `README.md:165` ("BMW Assist / telematics interface"), `address.md:73`, bimmerz `devices.ts:61` — agreed.

---

## Known constants

The TCU's single-line UI on the multi-info display has a fixed character limit:

| Constant | Value | Meaning |
|---|---|---|
| `IBUS_TCU_SINGLE_LINE_UI_MAX_LEN` | `11` | Max characters per single-line UI write. |

> *Source:* BlueBus `ibus.h:591`.

This matches the standard MID title-line length (`IBUS_MID_TITLE_MAX_CHARS 11`) and the TEL single-line write convention, suggesting the TCU shares text-writing primitives with the telephone stack.

---

## Messages where TCU is `SRC`

| Cmd | Name | Typical `DST` | Brief | Source |
|---|---|---|---|---|
| `0x23` | Title text | GT `0x3B` | Two control bytes (not displayed), then up to 30 characters of text. Common command, see the RAD / TEL title text. | W `tcu/23.md:3, 13–18` |
| `0xA0` | Emergency-call status | GT `0x3B` | Byte 1 bit 7: BMW Assist emergency-call state flag set / clear. Not the presence state (that is `0x02`). | W `tcu/a0.md:3–30` |

```
CA 04 3B A0 00 55    # emergency-call flag clear
CA 04 3B A0 80 D5    # emergency-call flag set
```

#### TCU text length — 11 or 30 characters

| Source | Claim | Cite |
|---|---|---|
| BlueBus | `IBUS_TCU_SINGLE_LINE_UI_MAX_LEN 11` | `ibus.h:591` |
| Wilhelm | `0x23` string up to 30 characters, from index 2 | `tcu/23.md:13–18` |

**Resolution:** 30 characters to the GT; 11 is BlueBus's limit for its own single-line UI writes.
**Why:** Wilhelm describes the GT's handling of TCU `0x23`; BlueBus's constant governs what BlueBus sends to small displays (MID / cluster). They describe different paths, not a contradiction about one frame.

---

## Cross-cutting subsystems

- The TCU likely participates in the **telematics flow** that connects NAV `0x7F` → TEL `0xC8` / TCU `0xCA` via `0xA2` (coordinates) and `0xA4` (location). The GT is also in the loop. See [`gt.md`](gt.md#0xa2--telematics-coordinates-forwarded) and the planned `subsystems/telephone-ui.md` page.

---

## Open questions / TBC

- **Per-command catalogue.** Wilhelm documents only `0x23` and `0xA0` (GT side). Other bits of `0xA0` byte 1 are undefined.
- **Relationship to TEL `0xC8`.** On chassis with both modules, do they cooperate (TCU sub-leases UI to TEL) or operate independently? The protocol-level boundary is unclear.
- **Variant identification.** BMW Assist has gone through generations (Assist 1, Assist 2, Assist 3 with full telematics). No variant byte is documented.

---

## Sources

### BlueBus
- `firmware/application/lib/ibus.h:38` — address.
- `firmware/application/lib/ibus.h:591` — `IBUS_TCU_SINGLE_LINE_UI_MAX_LEN`.

### bimmerz
- `packages/bus/src/devices.ts:61` — address.

### Wilhelm-docs
- `README.md:165`, `address.md:73` — device-table entries.
- `tcu/23.md`, `tcu/a0.md` — per-command pages (GT as receiver).
