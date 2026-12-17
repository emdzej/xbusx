# SHD (0x08) — Tilt / Slide Sunroof

**Status:** Draft.

**Role:** The sunroof / moonroof controller. Drives the tilt and slide motors and reports position.

**Buses:** K. **Chassis coverage:** All chassis with a sunroof.

## Address

`0x08`. *Sources:* Wilhelm `README.md:117`, Wilhelm `address.md:15`, bimmerz `devices.ts:22` — agreed. BlueBus does not declare an SHD constant.

## Messages

| Cmd | Name | Direction | Brief | Source |
|---|---|---|---|---|
| `0x7C` | Sunroof status | SHD → `0xBF` | Exists; payload TBD in Wilhelm. The GM separately reports a coarse "sunroof open" bit in `0x7A`. | W `shd/7c.md` (`README.md:298`) |
| `0x7D` | Sunroof control | GM `0x00` → SHD (or `0xBF`) | Two bytes: byte 1 `0x00`; byte 2 bit 4 unlocked (clear = locked), bit 5 comfort operation active, bit 6 comfort direction (`1` close). The direction bit is kept when no operation runs, so `0x40` / `0x50` are not a third action. | W `shd/7d.md` (`README.md:299`) |

```
00 05 08 7D 00 00 70    # locked, comfort inactive
00 05 08 7D 00 30 40    # unlocked, comfort opening
00 05 08 7D 00 70 00    # unlocked, comfort closing
00 05 BF 7D 00 60 A7    # locked, comfort closing (broadcast variant)
```

The sunroof output jobs driven by diagnostics are on [gm](gm.md): the E46's stand-alone SHD in [Sunroof and mirrors](gm.md#sunroof-and-mirrors-e46-other-modules), and the E38/E39 sunroof behind the GM in [ZKE3 output jobs](gm.md#zke3-output-jobs-e38-e39-e52-e53).

## Open questions / TBC

- **`0x7C` payload.** Wilhelm has a page with parameters TBD.
- **Position telemetry.** Whether the SHD reports continuous position or only discrete states is undocumented.

## Sources

### Wilhelm-docs
- `README.md:117, 298–299` — device-table entry and command index.
- `shd/7c.md`, `shd/7d.md` — sunroof status and control (new at upstream `7fa1b69`).
- `address.md:15` — older device-table entry.

### bimmerz
- `packages/bus/src/devices.ts:22` — address.
