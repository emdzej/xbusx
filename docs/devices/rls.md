# RLS (0xE8) — Rain / Light Sensor

**Status:** Draft.

**Role:** A windshield-mounted dual sensor that measures ambient light and rain droplets, then reports recommended headlight and wiper state to the LCM and GM. On chassis with auto headlights and rain-sensing wipers, the RLS is the input that triggers them.

**Buses:** K.

**Chassis coverage:** E46 and later chassis with the auto-light / rain-sensor option.

**Variants:** None known.

---

## Address

`0xE8`. *Sources:* Wilhelm `README.md:171`, Wilhelm `address.md:79`, bimmerz `devices.ts:56` — agreed. BlueBus does not declare an `IBUS_DEVICE_RLS` constant.

---

## Messages where RLS is `SRC`

| Cmd | Name | Typical `DST` | Brief | Sources |
|---|---|---|---|---|
| `0x58` | Wiper interval data | GM `0x00` | Bytes 1–2: little-endian interval count in 100 ms steps (`0x0000` treated as `0x0001`; `0x7FFF` = no interval yet, during initialisation). A third byte may follow; the GM ignores it. | W `rls/58.md` |
| `0x59` | Rain / driving-light status | LCM `0xD0` | Brightness level, sensor fault, automatic-light request + reason (twilight / darkness / rain / tunnel / garage). | W `rls/59.md` |

| `0x75` | Wiper status request | GM `0x00` | `E8 03 00 75 9E`; the GM answers with `0x77`. | W `gm/75.md` |

The wiper exchange with the GM is `0x75` (request), `0x77` (GM wiper status) and `0x58` (RLS interval).

**Rain on the bus** is `0x58`: the GM wipes on the interval it carries, so an `0x58` with a real interval (not the `0x7FFF` initialisation sentinel) is the RLS saying it's wet. The RLS learns the stalk position (off / INT / stage 1 / stage 2) and the sensitivity band from the GM's `0x77`. `0x59`'s `RAIN` reason bit is only the reason for an automatic-light request to the LCM. Whether the RLS sends `0x58` with the stalk off, or with the ignition off, is not documented.

On the diagnosis side the RLS (DS2 address `0xE8`, RLS_DS2.prg, job `STATUS_LESEN`, request `E8 04 1B F7`) reports only raw sensor values: polarity, the optical path current, the gain range and the wipe trigger points. There is no "raining" flag. Don't send its initialisation job (`AIC_INIT`).

---

## Messages where RLS is `DST`

| Cmd | Name | Typical `SRC` | Brief | Sources |
|---|---|---|---|---|
| `0x56` | Rain / driving-light status request | LCM `0xD0` | `D0 03 E8 56 6D`; RLS answers with `0x59`. | W `rls/56.md` |
| `0x77` | Wiper status | GM `0x00` | GM wiper-stalk / potentiometer state, sent back to the RLS. See [gm](gm.md). | W `gm/77.md` |

---

## Bit fields and enums

### `0x59` — Rain / driving-light status (2 bytes)

**Byte 1:**

| Mask | Field | Meaning |
|---|---|---|
| `0b0111_0000` | BRIGHTNESS_LEVEL | Ambient light level (see below). |
| `0b0000_0010` | SENSOR_FAULT | `1` = RLS sensor fault / failsafe; `0` = sensor OK. |
| `0b0000_0001` | LIGHT_STATE | Automatic-light request: `1` = parking + low beam on, `0` = off. |

**Brightness levels:**

| Value | Meaning |
|---|---|
| `0x10` | Darkest |
| `0x20` | Dark |
| `0x30` | Medium |
| `0x40` | Bright |
| `0x50` | Brightest |

Thresholds are coding / calibration dependent.

**Byte 2 — Reason mask `0b0001_1111`:** the LCM accepts it but does not use it for the light decision.

| Mask | Reason |
|---|---|
| `0x01` | TWILIGHT |
| `0x02` | DARKNESS |
| `0x04` | RAIN |
| `0x08` | TUNNEL |
| `0x10` | GARAGE |

#### `0x59` brightness scale — direction

| Source | Claim | Cite |
|---|---|---|
| Wilhelm (before `7fa1b69`) | `INTENSITY` levels `0x10`–`0x60`; xbusx read `0x10` as brightest | old `rls/59.md` |
| Wilhelm (current) | `BRIGHTNESS_LEVEL`: `0x10` darkest … `0x50` brightest; no `0x60` | `rls/59.md:31, 39–47` |

**Resolution:** `0x10` = darkest, `0x50` = brightest.
**Why:** The current page names every level and adds the LCM's use of the frame; the examples fit it (`30 00` / `50 00` lights off, `31 02` lights on in darkness, `rls/59.md:23`). No other source covers `0x59`.

> *Source:* Wilhelm `rls/59.md:27–70`.

---

## Per-message detail

### `0x59` — Light sensor status

**Direction:** RLS → LCM `0xD0`.

**Frame:**

```
E8 05 D0 59 <byte1> <byte2> <xor>
```

**Example frames:**

```
E8 05 D0 59 50 00 34       # brightest, lights off
E8 05 D0 59 31 02 57       # medium, lights on, reason = darkness
E8 05 D0 59 11 01 74       # darkest, lights on, reason = twilight
E8 05 D0 59 51 08 3D       # brightest, lights on, reason = tunnel
```

> *Source:* Wilhelm `rls/59.md:15–23`.

---

## Cross-cutting subsystems

- The RLS feeds the **LCM** (light control) directly via `0x59`. The LCM then drives lamp actuation based on the recommendation.
- Wilfully **driver override** at the headlight switch can override the RLS recommendation; the protocol-level mechanism is not documented.

---

## Open questions / TBC

- **Wiper exchange on a car.** `0x58`, `0x75`, `0x77` are now documented (Wilhelm `rls/58.md`, `gm/75.md`, `gm/77.md`) from GM firmware, not captures.
- **Wiper-control commands.** The RLS is the rain-sensing input but it doesn't drive the wiper motor directly — there must be a separate channel (probably K-bus to the body module) for wiper activation. Out of scope for the surveyed sources.

---

## Sources

### Wilhelm-docs
- `rls/59.md` — light-sensor status response.
- `README.md:171, 279, 292, 294` — device-table entry and command-index hooks.
- `address.md:79` — older device-table entry.

### bimmerz
- `packages/bus/src/devices.ts:56` — address.

### EDIABAS PRG
- `EDIABAS/Ecu/RLS_DS2.prg` — diagnosis status read (traced 2026-12-17).

### BlueBus
- No RLS-specific constants.
