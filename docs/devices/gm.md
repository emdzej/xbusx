# GM (0x00) — General Module / Body Electronics (ZKE)

**Status:** Draft.

**Role:** The body-electronics control unit. Handles central locking, window and sunroof control, anti-theft (DWA) integration, remote key entry, comfort lighting (hazards/turn signals/beams), and exposes door / lid / window / sunroof state to the rest of the bus. BMW's internal name is **ZKE** ("Zentrale Karosserie-Elektronik"). The GM is the single most-cited body module across the address space.

**Buses:** K.

**Chassis coverage:** All. Address `0x00` is universal across BMW chassis that use the I/K-bus.

**Variants:** Many. The GM has gone through **ZKE3** (with sub-variants GM1, GM4, GM5, GM6), **ZKE4**, **ZKE5** (with sub-variant ZKE5_S12), and **ZKEBC1** generations. Variant affects on-the-wire door-lock command semantics — see [Variants](#variants-1) below.

---

## Address

`0x00`. *Sources:* BlueBus `ibus.h:14`, Wilhelm `README.md:116`, bimmerz `devices.ts:21` — agreed.

---

## Announce / Pong

```
00 04 BF 02 01 B8
```

The GM announces with the plain `0x02 0x01` pattern (no variant signature byte). Variant detection has to come from elsewhere — typically from observing which door-lock command set the GM responds to, or by querying the GM diagnostically.

> *Source:* Wilhelm `common/02.md:133`.

---

## Variants

| Constant | Value | Generation | Notes / chassis association |
|---|---|---|---|
| `IBUS_GM_ZKE3_GM1` | 1 | ZKE III gen 1 | Baseline 4-door (E39 Touring 6/97 reference). Uses 4-byte job requests. |
| `IBUS_GM_ZKE3_GM4` | 2 | ZKE III | E31 / E38 platforms. Distinct lock/unlock job codes from GM1. |
| `IBUS_GM_ZKE3_GM5` | 3 | ZKE III | E46 / E53 (touring). Supports split lock-high / lock-low. |
| `IBUS_GM_ZKE3_GM6` | 4 | ZKE III | E46 / E53 sedan variant. Lock-all only (no split). |
| `IBUS_GM_ZKE4` | 5 | ZKE IV | Reserved in BlueBus; no protocol documentation found in any source. |
| `IBUS_GM_ZKE5` | 6 | ZKE V | E46 / E8X. **3-byte** diagnostic-job requests. Unified lock/unlock semantics. |
| `IBUS_GM_ZKE5_S12` | 7 | ZKE V | S12 sub-variant. BlueBus sends it the ZKE5 jobs. |
| `IBUS_GM_ZKEBC1` | 8 | ZKE BC1 | Highly integrated post-CAN variant. No I/K-bus protocol coverage. |
| `IBUS_GM_ZKEBC1RD` | 9 | ZKE BC1 | Retrofit/diagnostic variant. Undocumented. |
| `IBUS_GM_IDENT_ERR` | 10 | — | Variant detection failed (BlueBus sentinel). |

> *Source:* BlueBus `cf63e71` `ibus.h:598–607`. The protocol-relevant split for our purposes is **ZKE3** (uses 4-byte job requests with sub-module byte) vs **ZKE5** (uses 3-byte job requests). The full choreography is in [subsystems/door-locks-zke3-vs-zke5](../subsystems/door-locks-zke3-vs-zke5.md).

### Detecting the variant

BlueBus reads the variant from the GM's diagnostic identity reply: `IBUS_CMD_DIA_DIAG_RESPONSE 0xA0` from the GM to `DIA 0x3F`, length `0x0F`, with the diagnostic index in `pkt[10]`.

| Index (`pkt[10]`) | Variant |
|---|---|
| below `0x20` | ZKE4 |
| `0x20` `0x21` `0x22` | ZKE3_GM1 |
| `0x25` | ZKE3_GM5 |
| `0x40` `0x41` `0x42` `0x50` `0x51` `0x52` | ZKE5 |
| `0x45` `0x46` `0x55` `0x56` | ZKE5_S12 |
| `0x80` `0x81` | ZKE3_GM4 |
| `0x85` | ZKE3_GM6 |
| `0xA0` | ZKEBC1 |
| `0xA3` | ZKEBC1RD |

> *Source:* BlueBus `cf63e71` `ibus.c:239–290`.

bimmerz uses a coarser split: it branches purely on vehicle type (E46/Z4 vs E38/E39/E53) at `gm/builders.ts:191–227`, which approximates ZKE3 ≈ E38/E39/E53 and ZKE5 ≈ E46/Z4 — but the approximation is imperfect (an E53 with a ZKE3-GM5 has different commands from an E38 with a ZKE3-GM1).

---

## Messages where GM is `SRC`

| Cmd | Name | Typical `DST` | Brief | Sources |
|---|---|---|---|---|
| `0x72` | Remote key buttons & status | broadcast | One byte: button (bits 7–4: `0x10` lock, `0x20` unlock, `0x40` boot), remote-key identification (bits 3–1, key 1 = `0x02`), key battery low (bit 0). Also the reply to `0x71`. | BB `ibus.h:151` (`IBUS_CMD_GM_REMOTE_KEY_ENTRY`) · W `gm/72.md` |
| `0x76` | Visual indicators | `BF` (broadcast) | 1-byte bitfield: warning lights / low beams / high beams flashing, crash state, DWA optical alarm; the LCM drives the lamps. | W `gm/76.md` |
| `0x77` | Wiper status | RLS `0xE8` | Wiper stalk (bits 1–0), intermittent-potentiometer band (bits 3–2), potentiometer out of range (bit 4), wash / intensive-wash sequence (bits 5, 6). Reply to `0x75`. | W `gm/77.md` |
| `0x78` | Memory | `BF` (broadcast) | Key-memory / seat-memory coordination; one byte (`0x00`, `0x01`, `0x02`, `0x04`, `0x0A` seen), meaning TBC. Seat memory `0x72` uses the same command (`72 05 BF 78 05 00 B5` = save position 1). | W `gm/78.md` |
| `0x7D` | Sunroof control | SHD `0x08` or `BF` | Byte 2: bit 4 unlocked, bit 5 comfort operation active, bit 6 comfort direction close. Carries central-locking / comfort-open-close state to the sunroof. | W `shd/7d.md` |
| `0x7A` | Door / lid status | `BF` (broadcast) | 2-byte bitfield: per-door open state, central-locking state, interior lamp, rear-lid release, windows, sunroof, front / rear lid, interior rear-lid release button. | W `gm/7a.md` · BB `ibus.h:150` (`IBUS_CMD_GM_DOORS_FLAPS_STATUS_RESP`) |

---

## Messages where GM is `DST`

GM is the destination for **diagnostic-job requests** that exercise its lock / unlock / window functions. These are encoded as `IBUS_CMD_DIA_JOB_REQUEST 0x0C` frames with the command-set selected by the GM variant (ZKE3 vs ZKE5).

### ZKE3 job codes (4-byte payload: `0C 00 <job> 01`)

| Job | Constant | Action | Applies to |
|---|---|---|---|
| `0x0B` | `IBUS_CMD_ZKE3_GM1_JOB_CENTRAL_LOCK` | Press centre-lock button | GM1, GM4 |
| `0x14` | `IBUS_CMD_ZKE3_GM5_JOB_CENTRAL_LOCK` | Press centre-lock button | GM5, GM6 |
| `0x40` | `IBUS_CMD_ZKE3_GM5_JOB_LOCK_HIGH` | Lock front doors only | GM5, GM6 |
| `0x41` | `IBUS_CMD_ZKE3_GM5_JOB_LOCK_LOW` | Lock rear doors only | GM5, GM6 |
| `0x42` | `IBUS_CMD_ZKE3_GM5_JOB_UNLOCK_HIGH` | Unlock front doors | GM5, GM6 |
| `0x43` | `IBUS_CMD_ZKE3_GM5_JOB_UNLOCK_LOW` | Unlock rear doors | GM5, GM6 |
| `0x88` | `IBUS_CMD_ZKE3_GM1_JOB_LOCK_ALL` | Lock all doors and trunk | GM1, GM4 |
| `0x90` | `IBUS_CMD_ZKE3_GM5_JOB_LOCK_ALL` | Lock all doors and trunk | GM5, GM6 |

> *Source:* BlueBus `cf63e71` `ibus.h:154–161`.

**Unlock on ZKE3:** BlueBus has no unlock-all job for ZKE3. `IBusCommandGMDoorUnlockAll` sends the variant's **CENTRAL_LOCK** job (`0x0B` for GM1–GM4, `0x14` for GM5/GM6): a press of the centre-lock button, which toggles. `0x42`/`0x43` are separate high/low unlocks, used for ZKE3 GM5/GM6. *Source:* BlueBus `cf63e71` `ibus.c:2191–2228`.

### ZKE5 job codes (3-byte payload: `0C <job> 01`)

| Job | Constant | Action |
|---|---|---|
| `0x03` | `IBUS_CMD_ZKE5_JOB_CENTRAL_LOCK` | Press centre-lock button |
| `0x06` | `IBUS_CMD_ZKE5_JOB_UNLOCK_TRUNK` | Unlock trunk only |
| `0x37` | `IBUS_CMD_ZKE5_JOB_UNLOCK_LOW` | Unlock rear doors |
| `0x45` | `IBUS_CMD_ZKE5_JOB_UNLOCK_ALL` | Unlock all doors and trunk |
| `0x47` | `IBUS_CMD_ZKE5_JOB_LOCK_DRIVER` | Lock the driver's door |
| `0x4F` | `IBUS_CMD_ZKE5_JOB_LOCK_ALL` | Lock all doors and trunk |

> *Source:* BlueBus `cf63e71` `ibus.h:163–168`; ZKE5 and ZKE5_S12 alike (`ibus.c:2248–2285`).

#### `IBUS_CMD_ZKE5_JOB_LOCK_ALL` — value disagreement

| Source | Claim | Cite |
|---|---|---|
| BlueBus | `0x4F` | `ibus.h:164` |
| bimmerz | `0x34` (in `ZKE5_LOCK_ALL` enum) | `gm/types.ts:10` |
| Wilhelm | Not documented in `gm/` directory. | — |

**Resolution:** **`0x4F`**. BlueBus's current code (`cf63e71`) still sends it, in production firmware on real E46s. The bimmerz `0x34` has no other source and is treated as an error; bimmerz should change to `0x4F`.
**Why:** BlueBus is the reference we trust for sends ([sources](../sources-and-provenance.md)). A capture can't settle it anyway: the fob and the key make the GM lock itself, so no `0C` job appears on the bus.

### ZKE5 output jobs: windows (E46)

The ZKE5 lock jobs above are one case of a general rule. A job is `0C <output> <on>`, where `<output>` numbers one of the GM's digital outputs and `<on>` is `01` (on) or `00` (off). The GM drives that output until it gets the `00`. The window motors are outputs too:

| Job | Output |
|---|---|
| `0x52` | Driver's window down |
| `0x53` | Driver's window up |
| `0x54` | Passenger's window down |
| `0x55` | Passenger's window up |
| `0x41` | Rear left window down |
| `0x42` | Rear left window up |
| `0x44` | Rear right window down |
| `0x43` | Rear right window up |

On the I-Bus: `3F 05 00 0C 53 01 64` (driver's window up). The I-Bus App sends these window frames byte for byte; ZKE5_S12 numbers them the same.

**How it was found:** the GM's diagnostic description (ZKE5.prg, job `STEUERN_DIGITAL`) was run in [ediabasx](https://github.com/emdzej/ediabasx) against a recording interface, and the telegrams it built were read off. The same run gives BlueBus's lock jobs byte for byte: `0x4F`, `0x45`, `0x47`, `0x03` and `0x37` (`00 06 0C <job> <on>` as a DS2 telegram; on the I-Bus, `3F 05 00 0C <job> <on>` as BlueBus sends it).
**Not confirmed on a car:** whether the windows' anti-trap protection is active while the motor is driven this way, and whether the GM stops the motor by itself if the `00` never comes. A sender must stop the motor itself, and should check on a bench before anything ships.

### ZKE5 output jobs: comfort close candidates (E46, ZKE5_S12)

The later E46 GM (ZKE5_S12) has outputs the plain ZKE5 lacks:

| Job | Output | Status |
|---|---|---|
| `0x83` | Comfort close active | Candidate for a whole-car comfort close; may be a status flag only. Unverified. |
| `0x82` | Comfort open active | As above. |

The I-Bus App defines both frames (`3F 05 00 0C 83 01 B4`) but never sends them. Plain ZKE5 has no `0x83`.

> *Source:* `EDIABAS/Ecu/ZKE5_S12.prg` job `STEUERN_DIGITAL` (traced 2026-12-17); I-Bus App 2.2.1.4.

### Sunroof and mirrors (E46, other modules)

The same job rule applies to the sunroof module (SHD, `0x08`) and the mirror-memory modules (`0x9B` driver's side, `0x51` passenger's side), found the same way (SHD46.prg, SHD46_2.prg, SPM46FT.prg, SPM46BT.prg):

| Module | Job | What |
|---|---|---|
| SHD `0x08` | `0C 02 <on>` | Close switch held (the module's own close logic runs). I-Bus App: `3F 05 08 0C 02 01 3D` |
| SHD `0x08` | `0C 0B <on>` | Close relay, raw motor output |
| SHD `0x08` | `0C 1B <on>` | Slide closed (as a tap of the switch) |
| SHD `0x08` | `0C 1D <on>` | Slide open (tap) |
| SHD `0x08` | `0C 19 <on>` | Tilt up (tap) |
| mirror `0x9B` / `0x51` | `0C 06 00` | Fold in (see the direction conflict below) |
| mirror `0x9B` / `0x51` | `0C 05 00` | Fold out |
| mirror `0x9B` / `0x51` | `0C 10 00` | Comfort close trigger; probably folds the mirror. Unverified. |

On the mirror modules the last byte is a key number, normally `00`, not an on/off flag. As I-Bus frames: `3F 05 9B 0C 06 00 AB`, `3F 05 51 0C 06 00 61`.

Cars with LIN mirrors on a ZKE5_S12 fold them through the GM instead (job `STEUERN_LIN_ASP`):

| Job | What |
|---|---|
| `0xC5` / `0xC4` | Driver's mirror fold in / out |
| `0xCD` / `0xCC` | Passenger's mirror fold in / out |

Don't send the SHD's initialisation job (SHD46_2 `STEUERN_AUTO_INIT_EIN`): it initialises the sunroof.

> *Source:* `EDIABAS/Ecu/SHD46.prg`, `SHD46_2.prg`, `SPM46FT.prg`, `SPM46BT.prg`, `ZKE5_S12.prg` (traced 2026-12-17); I-Bus App 2.2.1.4 for the SHD switch frame.

### ZKE3 output jobs (E38, E39, E52, E53)

ZKE3 puts a 4-byte payload after the command: `0C <pbus> <output> <on>`. `<pbus>` picks the module on the GM's private P-Bus, because on these cars the front doors, sunroof and switch block are separate modules behind the GM:

| `<pbus>` | Module |
|---|---|
| `0x00` | GM itself |
| `0x01` | FT, driver's door module |
| `0x02` | BT, passenger's door module |
| `0x03` | SHD, sunroof (ZKE3_SD1 / SD2) |
| `0x04` | SB, switch block |

`<output>` is `(byte − 1) × 8 + bit` from the module's bit table, so the same function has different numbers on different module variants. The BlueBus lock jobs above are this form with `<pbus> = 00` (`0C 00 <job> 01`), and the trace reproduces them byte for byte.

DS2 form: `00 07 0C <pbus> <output> <on> <xor>`. I-Bus form from the diagnosis tester: `3F 06 00 0C <pbus> <output> <on> <xor>`.

**Rear windows** (in the GM, `<pbus> 00`):

| Variant | Relay up, left / right | Switch up, left / right |
|---|---|---|
| GM1, GM4 | `0x44` / `0x46` | `0x01` / `0x04` |
| GM5, GM6 | `0x3B` / `0x39` | `0x1A` / `0x1D` |

**Front windows** (door modules, `<pbus> 01` driver, `02` passenger):

| Variant | Relay up, FT / BT | Switch up, FT / BT |
|---|---|---|
| FT1/FT3, BT1/BT3 | `01 32` / `02 32` | `01 05` / `02 05` |
| FT4, BT4 | `01 30` / `02 30` | `01 19` / `02 21` |

FT4/BT4 also carry the rear-window switches: `01 1C` (rear left), `02 24` (rear right). The switch block (ZKE3_SB1, `<pbus> 04`) has its own: `04 01` driver, `04 09` passenger, `04 04` rear left, `04 0C` rear right.

The I-Bus App closes ZKE3 front windows with the FT4/BT4 switch inputs: `3F 06 00 0C 01 19 01 2C`, `3F 06 00 0C 02 21 01 17`. They agree with the trace.

**Sunroof** (`<pbus> 03`):

| Variant | Close switch | Close relay |
|---|---|---|
| ZKE3_SD1 (E39 before 03/98; E38 likely) | `03 06` | `03 16` |
| ZKE3_SD2 (E39 from 03/98) | `03 02` | — |

I-Bus App: `3F 06 00 0C 03 06 01 31` (SD1), `3F 06 00 0C 03 02 01 35` (SD2). Which sunroof variant the E38 and E53 carry is not established.

**Mirror fold** (door modules):

| Variant | Fold in | Fold out |
|---|---|---|
| FT1/FT3 (BT the same with `02`) | `01 31` | `01 30` |
| FT4 | `01 39` | `01 3A` |
| BT4 | `02 39` | `02 3A` |

#### Mirror fold direction

| Source | Claim | Cite |
|---|---|---|
| ZKE3_FT4 | `0x39` fold in, `0x3A` fold out | `ZKE3_FT4.prg` table `BITS_FT` |
| ZKE3_BT4 | `0x39` fold **out**, `0x3A` fold **in** (same bits, labels swapped) | `ZKE3_BT4.prg` table `BITS_BT` |
| I-Bus App | One routine sends ZKE3 "fold in" together with SPM `05` ("fold out"); the other the reverse | I-Bus App 2.2.1.4 |

**Resolution:** use the labels in the tables above, and check the direction on each car before relying on it.
**Why:** the BT4 table contradicts the FT4 table for the same bits, and the I-Bus App pairs ZKE3 fold in with SPM fold out, so either the app or the SPM labels are swapped. No capture settles it.

**Comfort close:** ZKE3 has no single job. `STEUERN_SIMULTAN_GM3` drives up to five outputs at once, and the GM sends no reply to it; its frame was not traced.

> *Source:* `EDIABAS/Ecu/ZKE3_GM1.prg`, `ZKE3_GM5.prg`, `ZKE3_FT1.prg`, `ZKE3_FT4.prg`, `ZKE3_BT4.prg`, `ZKE3_SB1.prg`, `ZKE3_SD1.prg`, `ZKE3_SD2.prg` (traced 2026-12-17); I-Bus App 2.2.1.4. Variant per chassis from `NCSEXPER/DATEN/<chassis>/<chassis>SGET.000` and `d_zke_gm.grp`.

### Output jobs: rules for a sender

- **Identify the variant first.** GM (from its `A0` identity reply, [above](#detecting-the-variant)), door modules and sunroof all change the numbers.
- **Unsecured car only.** Every ZKE SGBD says to drive outputs only when the car is not locked or alarm-armed. Whether the GM accepts these jobs on a locked car is unknown.
- **Prefer the switch inputs over the relays.** A switch input imitates the button, so the module's own logic runs; a relay output drives the motor directly and probably bypasses anti-trap. No source documents anti-trap under diagnostic control.
- **Send the `00`.** A job has no duration. The I-Bus App repeats window frames every 300 ms for 3 s and mirror frames four times at 400 ms, which suggests the module drops an output that isn't refreshed; that is inferred from the app, not documented. `<on> = 00` switches the output off.
- None of these output jobs has been seen on a car's bus yet.

### Other DST messages

| Cmd | Name | Typical `SRC` | Brief | Sources |
|---|---|---|---|---|
| `0x71` | Remote key status request | any (e.g. IHKA `0x5B`) | No data; GM answers with `0x72` to `0xBF`. IHKA uses it to pick the key's Car/Key Memory settings. `5B 03 00 71 29`. | W `gm/71.md` |
| `0x75` | Wiper status request | RLS `0xE8` | `E8 03 00 75 9E`; GM answers with `0x77`. | W `gm/75.md` |
| `0x58` | RLS wiper interval data | RLS `0xE8` | Interval count, see [rls](rls.md). | W `rls/58.md` |
| `0x79` | Door / lid status request | CCM `0x30`, IKE `0x80`, BMBT `0xF0` | Asks GM to re-broadcast `0x7A`. | W `gm/79.md` |

---

## Bit fields and enums

### `0x7A` — Door / lid status (2 bytes)

**Byte 1:**

| Bit / mask | Name | Notes |
|---|---|---|
| `0x01` | Driver front door open | |
| `0x02` | Passenger front door open | |
| `0x04` | Driver-side rear door open | Side-relative, the same on LHD and RHD cars. |
| `0x08` | Passenger-side rear door open | |
| `0x10` | Central locking — bit A | See central-locking encoding below. |
| `0x20` | Central locking — bit B | |
| `0x40` | Interior lamp on | |
| `0x80` | Rear-lid release | Short-lived, set in one frame while the luggage compartment is opened. |

**Central-locking encoding (bits 4–5 of byte 1, mask `0x30`):**

| Value | Meaning |
|---|---|
| `0x10` | Unlocked |
| `0x20` | Single-locked |
| `0x30` | Double-locked (arrested) |

BlueBus treats anything other than `0x10` as locked, and reads the doors from the low nibble (`DB1 & 0x0F`). *Source:* BlueBus `cf63e71` `handler_ibus.c:759–777`.

**Byte 2:**

| Bit / mask | Name |
|---|---|
| `0x01` | Driver front window open |
| `0x02` | Passenger front window open |
| `0x04` | Driver-side rear window open |
| `0x08` | Passenger-side rear window open |
| `0x10` | Sunroof open |
| `0x20` | Rear lid (luggage compartment) open |
| `0x40` | Front lid (bonnet) open |
| `0x80` | Interior rear-lid release button (GM input `TOEHKI`) |

> *Source:* Wilhelm `gm/7a.md:27–119`.

#### `0x7A` rear doors and bit 7 — earlier reading

| Source | Claim | Cite |
|---|---|---|
| Wilhelm (before `7fa1b69`) | `0x04` rear-RH, `0x08` rear-LH; byte 1 bit 7 unused; byte 2 bit 7 "boot release" | old `gm/7a.md` |
| Wilhelm (current) | `0x04` / `0x08` driver-side / passenger-side rear; byte 1 bit 7 = short rear-lid release; byte 2 bit 7 = interior release button | `gm/7a.md:30–51, 69–80, 113–119` |

**Resolution:** the current reading.
**Why:** It names the GM input behind byte 2 bit 7 and shows a release sequence (`90 20` then `10 20`, `gm/7a.md:77–78`). BlueBus reads only the low nibble and the lock bits, so it does not contradict either.

### `0x76` — Visual indicators (1 byte)

| Mask | Name | Meaning |
|---|---|---|
| `0x41` | `CRASH_STATE` | Bits 0 and 6 together: the GM's processed crash state. Not two independent flags. |
| `0x02` | `WARNING_LIGHTS` | Flash the exterior turn-signal lamps together (lock acknowledgement, DWA). Not the cluster indicators. |
| `0x04` | `LOW_BEAMS` | Flash low beams (DWA optical alarm). |
| `0x08` | `HIGH_BEAMS` | Flash high beams (DWA optical alarm). |
| `0x80` | `DWA_ALARM_ACTIVE` | DWA optical alarm running; the lamp bits added follow GM coding. |
| `0x00` | — | Stop the indication (when no crash or alarm state is active). |

> *Source:* Wilhelm `gm/76.md:17–70`.

#### `0x76` bits 0 and 7 — earlier reading

| Source | Claim | Cite |
|---|---|---|
| Wilhelm (before `7fa1b69`) | `0x01` hazards, `0x02` turn signals, `0x80` unknown (maybe acoustic) | old `gm/76.md` |
| Wilhelm (current) | `0x01` only with `0x40` as the crash state; `0x02` warning lights (exterior turn lamps); `0x80` DWA alarm active | `gm/76.md:28–66` |

**Resolution:** the current reading.
**Why:** The new page ties each bit to GM coding switches and a DWA / crash use case; no other source covers `0x76`.

### `0x72` — Remote key buttons & status (1 byte)

| Mask | Field | Values |
|---|---|---|
| `0xF0` | Button | `0x00` none, `0x10` lock, `0x20` unlock, `0x40` boot |
| `0x0E` | Remote-key identification | shifted left by one: key 1 = `0x02`, key 3 = `0x06`; independent of the EWS key number in `0x74` |
| `0x01` | Key battery low | |

BlueBus decodes the button as `(DB1 >> 4) & 0x0F` with `IBUS_GM_REMOTE_KEY_LOCK 0x01` and `IBUS_GM_REMOTE_KEY_UNLOCK 0x02` (`ibus.h:152–153`) — agreed with Wilhelm `gm/72.md` (lock `0x10`, unlock `0x20`).

---

## Per-message detail

### `0x7A` — Door / lid status response

**Direction:** GM → `BF` (broadcast).

**Frame:**

```
00 05 BF 7A <byte1> <byte2> <xor>
```

**Example frames:**

```
00 05 BF 7A 51 1F 8E   # driver front door, all windows and sunroof open, interior light on, unlocked
00 05 BF 7A 54 00 94   # driver-side rear door open, interior light on
00 05 BF 7A 53 40 D3   # both front doors and bonnet open
00 05 BF 7A 90 20 70   # rear-lid release + rear lid open, unlocked
00 05 BF 7A 10 20 F0   # rear lid open, unlocked
```

> *Source:* Wilhelm `gm/7a.md:18–23`. (Earlier revisions of this page had wrong comments on these frames.)

### `0x79` — Door / lid status request

**Direction:** any → GM.

```
<src> 03 00 79 <xor>
```

Example: `30 03 00 79 4A` (CCM `0x30` querying GM).

> *Source:* Wilhelm `gm/79.md:11–15`.

### `0x76` — Visual indicators

**Direction:** GM → `0xBF` (broadcast); the LCM performs the lamp output.

```
00 04 BF 76 <bitfield> <xor>
```

Examples:

```
00 04 BF 76 02 CF      # warning lights (e.g. lock acknowledgement)
00 04 BF 76 00 CD      # stop
00 04 BF 76 82 4F      # DWA optical alarm with warning lights
```

> *Source:* Wilhelm `gm/76.md:17–22, 74–79`.

### `0x72` — Remote key buttons & status

**Direction:** GM → `0xBF` (consumed by LCM, IHKA, EWS, BlueBus, etc.). Also the reply to `0x71`.

```
00 04 BF 72 10 D9    # lock
00 04 BF 72 12 DB    # lock, remote key 1
00 04 BF 72 13 DA    # lock, remote key 1, key battery low
00 04 BF 72 22 EB    # unlock, remote key 1
00 04 BF 72 42 8B    # boot, remote key 1
```

> *Source:* Wilhelm `gm/72.md:3–60`.

---

## Cross-cutting subsystems

- *subsystems/door-locks-zke3-vs-zke5 (planned)* — The full ZKE3 vs ZKE5 split with BlueBus's vehicle-type branching is documented there.
- *subsystems/ignition-state (planned)* — The GM reacts to ignition transitions, in particular to KL-30 transitions where comfort-unlock behaviour is triggered.
- The **LCM** consumes `0x72` (remote key entry) to trigger welcome-home / follow-me-home lights — see [`lcm.md`](lcm.md).
- The **EWS** consumes GM's central-locking state to arm / disarm the engine immobiliser — see *[ews](ews.md) (planned)*.

---

## Open questions / TBC

- **`0x7A` bitfield layout across ZKE variants.** Wilhelm's reference frame is from a ZKE3-GM1 E39 (6/97). BlueBus's handler treats the byte layout identically across variants (`handler_ibus.c:742–749`) without validating the variant — that may be fine, or it may be silently mis-decoding ZKE5 traffic. Capture and verify on an E46.
- **Window, sunroof and mirror jobs on a car.** The E46 jobs above come from the modules' diagnostic descriptions, not from traffic. BlueBus has none, and Wilhelm has status only. Open: anti-trap while driven by job, the motor's behaviour on a lost `00`, and ZKE3's window outputs.
- **`0x78` values** — the meaning of the GM's memory bytes is TBC in Wilhelm.
- **ZKE4 / ZKEBC1 / ZKEBC1RD command sets** — BlueBus reserves the variant constants but no source documents the on-the-wire commands. Likely post-CAN-transition modules.
- **`0x72` action values** — only `0x01` (lock) and `0x02` (unlock) are named. Trunk release, panic, comfort open, comfort close are all known fob actions; their `0x72` byte values are undocumented in any surveyed source.

---

## Sources

### BlueBus
All at commit `cf63e71` (2026-11-08), github.com/tedsalmon/BlueBus.
- `firmware/application/lib/ibus.h:14` — address constant.
- `firmware/application/lib/ibus.h:150–168` — GM and ZKE3/ZKE5 command and job constants.
- `firmware/application/lib/ibus.h:598–607` — variant enum.
- `firmware/application/lib/ibus.c:239–290` — the variant from the GM's `A0` identity reply.
- `firmware/application/lib/ibus.c:2022–2316` — `IBusCommandGMDoor*` encoder functions.
- `firmware/application/handler/handler_ibus.c:759–797` — `HandlerIBusGMDoorsFlapsStatusResponse`: lock state, doors, home-lights wiring.

### Wilhelm-docs
- `gm/76.md` — visual-indicators bitfield, examples.
- `gm/79.md` — door / lid status request.
- `gm/7a.md` — door / lid status response, including ZKE3-GM1 reference frames and central-locking semantics.
- `common/02.md:133` — announce frame.
- `README.md:116` — device-table entry.

### EDIABAS PRG and the I-Bus App
- `EDIABAS/Ecu/ZKE5.prg`, `ZKE5_S12.prg`, `ZKE3_GM1.prg`, `ZKE3_GM5.prg`, `ZKE3_FT1.prg`, `ZKE3_FT4.prg`, `ZKE3_BT4.prg`, `ZKE3_SB1.prg`, `ZKE3_SD1.prg`, `ZKE3_SD2.prg`, `SHD46.prg`, `SHD46_2.prg`, `SPM46FT.prg`, `SPM46BT.prg` — output jobs (traced 2026-12-17: each job run in PROBE's EDIABAS with a recording interface).
- I-Bus App 2.2.1.4 — window, sunroof and mirror frames ([sources](../sources-and-provenance.md#i-bus-app)).

### bimmerz
- `packages/bus/src/devices.ts:21` — address.
- `packages/commands/src/devices/gm/types.ts` — ZKE5 lock-command enum (note value conflict for `LOCK_ALL`).
- `packages/commands/src/devices/gm/builders.ts:191–227` — vehicle-type-aware lock / unlock builders.
