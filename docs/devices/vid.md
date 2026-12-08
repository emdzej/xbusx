# VID / VM (0xED) — Video Module

**Status:** Draft.

**Role:** The video module — TV tuner, teletext decoder and video-source switch for the on-board monitor. It switches the monitor between its own picture (TV, AV input, reversing camera) and the GT's picture, draws its own on-screen menus, asks the radio for the TV sound, and identifies itself for source-selection coordination with the BMBT and GT.

**Buses:** I.

**Chassis coverage:** E38, E39, E53 (with TV option). Optional.

**Variants:** MK1 VM and "MK3" VM listed in Wilhelm `common/02.md:142` as `0x00` — no variant signature byte distinguishes them at announce. The module behind the firmware-derived sections below is part number 8 691 122 1, hardware 05, software 11 (week 43 / 2001); see [Firmware source](#firmware-source).

---

## Address

`0xED`. *Sources:* BlueBus `ibus.h:42` (`IBUS_DEVICE_VM`), Wilhelm `README.md:173`, bimmerz `devices.ts:57` (`VID`) — agreed on address. Wilhelm and bimmerz use the name **VID** / "Video Module"; BlueBus uses **VM** ("Video Module"). Same device.

Wilhelm `README.md:173` marks the bus as `I`; Wilhelm `address.md:81` marks it `K`. Resolution: **I** (video module is part of the I-bus nav / entertainment stack on E38/E39).

#### Video-source select (`0x4F`) destination — `0xED` or `0xBB`

| Source | Claim | Cite |
|---|---|---|
| Wilhelm | GT sends the video-source select to "TV / VID `0xbb`" (`3B 05 BB 4F 01 00` = TV); its device table names `0xBB` "TV (in Video Module)" | `vid/4f.md:3–13`, `README.md:161` |
| Wilhelm `address.md`, BlueBus, bimmerz | `0xBB` is the Japanese navigation computer | `address.md:69`, `ibus.h:34`, `devices.ts:48` |
| VM firmware | Receive filter accepts DST `0xBB` from any sender, alongside `0xED`; in its no-GT mode the VM itself sends `3B 05 BB 4F 12 00` | fw `0x02B6A6`, `0x0355C8` |

**Resolution:** The VM also listens on `0xBB`; the GT's source-select frames reach it there.
**Why:** The firmware and Wilhelm's current device table agree. NAJ owning `0xBB` on Japanese cars is not contradicted — the address is shared by role. See [the device-table note](README.md#0xbb--naj-bluebus-bimmerz-wilhelm-address-vs-tv-wilhelm-readme).

---

## Announce / Pong

```
ED 04 FF 02 01 15
```

> *Source:* Wilhelm `common/02.md:72, 142`.

`0xFF` destination (LOC / bus-local broadcast). Pong response (per Wilhelm `common/02.md:74–75`):

```
ED 04 3B 02 00 D0
```

(VM replies to BMBT's ping with announce-bit clear.)

The firmware answers any `0x01` ping addressed to `0xED` with `ED 04 <sender> 02 00`, built from a RAM template `ED 04 FF 02 00`. *Source:* fw `0x0246B0`.

---

## Receive filter

The VM keeps a frame only if its **DST** byte matches (the SRC byte is only checked for a few destinations). *Source:* fw `0x02B62E` (`ibus_rx_byte`, index 3 = DST).

| DST | Accepted from |
|---|---|
| `0xED` VID, `0xFF`, `0xBF`, `0xE7`, `0x7F` NAV, `0xBB`, `0x3B` GT | any sender |
| `0x80` IKE | TEL `0xC8` only |
| `0xC8` TEL | MFL `0x50` only |
| `0x68` RAD | BMBT `0xF0`; any sender when coding bit `0xBD47.0` is set |
| `0xF0` BMBT | RAD `0x68`, `0x1C` |

So the VM overhears RAD ↔ BMBT tape traffic and other devices' `0x4F` monitor frames, but drops diagnostic replies addressed to `0x3F` (relevant for anyone adding PDC `0xA0` handling).

`0x1C` is not in the device table of any cited source. From the firmware, it is a device that sends `0x4F` monitor control to the BMBT, whose byte 2 (encoding / aspect) the VM repeats for video source 9 (`0x844B`, fw `0x023B4A`, `0x023FE0`). **TBC:** what device this is.

---

## Messages where VID is `SRC`

| Cmd | Name | Typical `DST` | Brief | Sources |
|---|---|---|---|---|
| `0x02` | Announce / Pong | broadcast / sender | Module presence at power-up; pong to pings. | W `common/02.md:72–75, 142` · fw `0x0246B0` |
| `0x06` | Service-mode reply (ident) | requester (GT `0x3B`) | `ED 13 <src> 06` + 16 ident bytes, in reply to `0x05 00`. | W `vid/06.md` · fw `0x026D1E` |
| `0x10` | Ignition status request | IKE `0x80` | `ED 03 80 10`, sent while the VM does not yet know the ignition state. | fw `0x0241F6`, `0x0246F8` |
| `0x12` | Sensors request | IKE `0x80` | `ED 03 80 12`, at power-up if the coding asks for the sensor lock. | fw `0x0242A0` |
| `0x41` | OBC data request | IKE `0x80` | `ED 05 80 41 01 01` (time), `ED 05 80 41 1B 02` — for the clock shown in the TV picture. | fw `0x0218F8`, `0x0219C0` |
| `0x4E` | Radio source | RAD `0x68` | **Sent as `0x3B`** in the VM's no-GT mode: `3B 05 68 4E 01 00` asks the radio for TV sound. | fw `0x01ED04`, `0x0264F0` · W `rad/4e.md:36–37` |
| `0x4F` | Monitor control | BMBT `0xF0` | Power, video source, encoding, aspect. Also sent as `0x3B` to BMBT and to `0xBB` in no-GT mode. | W `bmbt/4f.md` · fw `0x023EE0`, `0x02CD78` |

---

## Messages where VID is `DST` (or overhears)

All of these are handled by the module's command table (flash `0x10084`). Names follow Wilhelm; the firmware's use of the data was read from its handlers. *Source:* fw handler addresses as listed.

| Cmd | Name | Typical `SRC` → `DST` | What the VM does with it | Sources |
|---|---|---|---|---|
| `0x01` | Ping | any → `0xED` | Pong (above). | fw `0x0246B0` |
| `0x02` | Announce | RAD `0x68`, BMBT `0xF0` | BMBT announce: stores the monitor type from byte 1 bits 5–4 (4:3 / 16:9) and **reboots** when it changed. Both: re-sends the last `0x4F` after the sender restarted. | W `common/02.md:46–49` · fw `0x0246F8` |
| `0x05` | Service-mode request | GT `0x3B` → `0xED` | Byte 1 `0x00`: ident reply `0x06`. No SRC or DST check. | W `gt/05.md:22, 42` · fw `0x026D1E` |
| `0x11` | Ignition status | IKE `0x80` | Drives the power state (off / KL-R / KL-15). First power-up sends `0x4F` to the BMBT and requests IKE data; ignition off saves settings. | W `ike/11.md` · fw `0x0242A0` |
| `0x13` | Sensors | IKE `0x80` → `0xBF` | Picture lock: video allowed when handbrake on (byte 1 bit 0), or engine not running (byte 2 bit 0), or gear = Park (`0xB` in byte 2 high nibble). Only if coded. | W `ike/13.md:35, 133` · fw `0x024266` |
| `0x15` | Language & region | IKE `0x80` → `0xBF` | Byte 1 low nibble → OSD language (DE, EN, FR, IT, ES; JP / CA / Golf fall back to EN). High nibble → a "E46-type cluster" coding flag; a change reboots the VM. | W `ike/15.md:115, 123–125` · fw `0x021BFA`, table `0x11698` |
| `0x18` | Speed / RPM | IKE `0x80` → `0xBF` | Byte 1 (speed) non-zero = moving; blocks the picture unless "TV while moving" is coded. RPM not read. | fw `0x0241F6` |
| `0x23`, `0x24` | Display text / OBC text | IKE `0x80` | Property 1 (time) and 2 (date) are copied into the clock shown in the TV picture. | fw `0x021AB8` |
| `0x2A` | OBC status | IKE `0x80` → `0xE7` | Aux heating (byte 2 bit 5) / aux ventilation (byte 2 bit 3) indicator in the OSD. | W `ike/2a.md:29, 31` · fw `0x021CC6` |
| `0x47` | BMBT soft buttons | BMBT `0xF0` | Only byte 1 bit 1 is read: **monitor over-temperature**. On set the VM hands the monitor back to the GT picture; on clear it resets its audio state to radio. INFO / SELECT (byte 2) not read. Detail below. | W `bmbt/47.md:34–37` · NavCoder `ibus.bas:10743, 10761` · fw `0x0355C8` |
| `0x48` | BMBT buttons | BMBT `0xF0` | Dial press (`0x05`) press / hold / release → OSD menu events; "Clock" button (`0x07`) toggles the clock in the picture. Ignored in some camera and over-temperature states. | W `bmbt/48.md:54, 57` · fw `0x0219C0` |
| `0x49` | Navigation dial | BMBT `0xF0` | Steps and direction to the OSD menu (steps above 2 doubled). | fw `0x021946` |
| `0x4A` | Tape / LED control | RAD `0x68` → BMBT (overheard) | `00` / `FF` radio LED off / on → "radio on" flag; `40`, `41`, `48` tape state; `5D` / `5E` / `5F` Dolby B / C / off. | W `bmbt/4a.md:14–15, 45` · fw `0x024034` |
| `0x4B` | Tape status | BMBT → RAD (overheard) | `05` no tape; `06 81/82/84` Dolby off / C / B; `06 30` transport neutral. Same state as `0x4A`. | W `bmbt/4b.md:28, 47` · fw `0x0240C8` |
| `0x4E` | Radio source | GT `0x3B`, NAV `0x7F` → RAD (overheard) | Tracks which source the radio was asked for: `0` radio, `1` TV, `4` navigation announcement (byte 1 bits 2–0). Drives the VM's own audio switch the same way. | W `rad/4e.md:36–37, 55` · fw `0x023C10` |
| `0x4F` | Video-source select | GT `0x3B` → `0xBB` / `0xED` | Byte 1 low nibble selects the picture: `1` TV, `2` GT, `4`, `8`, `9` (not in Wilhelm). SRC `0x1C` → BMBT: byte 2 is remembered (above). | W `vid/4f.md:32–34` · fw `0x023B4A`, `0x023C5E` |
| `0x5B` | Cluster indicators | LCM `0xD0` → `0xBF` | Byte 1 bit 0 (parking lights) selects the night colour scheme of the OSD. SRC must be `0xD0`. | W `lcm/5b.md:41` · fw `0x024890` |
| any other | — | IKE `0x80` | Falls into the `0x23` / `0x24` text handler, which ignores it unless byte 1 is `1` or `2`. | fw table `0x10084` |

---

## Per-message detail

### `0x4F` — Monitor control (VM-driven)

**Direction:** VM `0xED` → BMBT `0xF0`.

**Example frame:**

```
ED 05 F0 4F 11 12 54
# byte 1 = 0x11 → power ON (0x10) + TV source (0x01)
# byte 2 = 0x12 → PAL (0x02) + 16:9 (0x10)
# (Wilhelm's comment says NTSC; its own key gives 0x02 = PAL)
```

> *Source:* Wilhelm `bmbt/4f.md`.

When the BMBT or GT switches to a non-VM source, the VM stops emitting `0x4F` and the GT takes over driving the monitor.

The firmware builds the frame from two 16-entry tables indexed by the picture state (fw `0x023EE0`, flash `0x12C00` / `0x12C10`):

```
byte 2: 01 01 02 02 02 02 01 01 02 02 01 02 01 02 02 01
byte 1: 12 12 12 12 11 11 11 11 11 18 18 14 14 11 11 11
```

Bit 4 of byte 1 (power) is forced to the VM's power state. On a 16:9 monitor bit 4 (16:9) or bits 5–4 (zoom) of byte 2 come from the user's aspect setting. Fixed frames in flash: `ED 05 F0 4F 12 01`, `12 02`, `12 11` (GT picture, NTSC 4:3 / PAL 4:3 / NTSC 16:9) and `11 01` / `11 02` (camera picture).

### `0x06` — Service-mode reply (ident)

**Direction:** VM `0xED` → requester. Request `3B 04 ED 05 00` (W `gt/05.md:22`).

| Offset (after CMD) | Bytes | Field | Bench module |
|---|---|---|---|
| 0 | 4 | BMW part number (BCD) | `86 91 12 21` |
| 4 | 1 | HW level | `05` |
| 5 | 1 | Coding index | `02` |
| 6 | 1 | Diagnosis index | `02` |
| 7 | 1 | Bus index | `11` |
| 8 | 2 | Date (week, year) | `43 01` |
| 10 | 1 | Supplier | `09` |
| 11 | 1 | SW level | `11` |
| 12 | 4 | zero | |

Layout per W `vid/06.md:20–28`; field values read from the module on the bench (2026-12-08). The firmware sends LEN `0x13` with 16 data bytes (fw `0x024BB8`).

### `0x4E` — Radio source (VM as sender)

In its no-GT mode (coding bit `0xBD47.1` clear) the VM itself asks the radio for the sound, **using the GT's address**:

```
3B 05 68 4E 01 00 19    # TV sound
3B 05 68 4E 00 00 18    # back to radio
```

> *Sources:* fw `0x01ED04` (sender), RAM templates initialised from flash `0x37004` / `0x37010`, canned frame at flash `0x12CD3` used by the VM's output test; frame meaning per W `rad/4e.md:36–37`.

With a GT present (bit set) the VM only overhears the GT's `0x4E`. In both modes, the VM's own audio switch (a TEA6420 matrix) follows the same 0 / 1 / 4 state.

### `0x47` — Monitor over-temperature

Wilhelm documents byte 1 bits 1–0 as an over-temperature status used by the BMBT. NavCoder's decoder names them: bit 0 `Video_Module_Over_Temperature`, bit 1 `LCD_Over_Temperature`. The VM reacts to bit 1 only:

- **set**, no-GT mode: switch the picture to the GT (`3B 05 BB 4F 12 00` and `3B 05 F0 4F 12 01`, both sent as SRC `0x3B`).
- **set**, GT mode: block `0x48` / `0x49` handling, leave the TV screen, and pass `ED 04 3B 47 02` to the GT over the VM's companion link (not the I-Bus).
- **cleared**, no-GT mode: audio state back to radio, which sends `3B 05 68 4E 00 00`.
- **cleared**, GT mode: pass `ED 04 3B 47 00` and `80 04 FF 11 00` over the companion link, then `ED 03 80 10` (ignition request) on the I-Bus.

The handler acts only on a change of the bit.

> *Sources:* W `bmbt/47.md:34–37` · NavCoder `ibus.bas:10743, 10761` · fw `0x0355C8`.

---

## Bit fields and enums

The VM uses the **video-source enum** shared with BMBT (`ibus.h:108–110`):

| Constant | Value | Meaning |
|---|---|---|
| `IBUS_VIDEO_SOURCE_NAV_GT` | `0` | NAV / GT graphics. |
| `IBUS_VIDEO_SOURCE_TV` | `1` | TV tuner. |
| `IBUS_VIDEO_SOURCE_VM_GT` | `2` | VM-routed GT graphics (for picture-in-picture or rear). |

> *Source:* BlueBus `ibus.h:108–110`.

The `0x4F` byte format (power / source in byte 1; encoding / aspect in byte 2) is documented on [`bmbt.md`](bmbt.md#0x4f--monitor-control).

---

## Diagnostics (`SRC 0x3F`)

The VM answers diagnostic jobs framed as I-Bus messages (`3F LEN ED <job> … XOR`, replies `ED LEN 3F A0 …`), with **no authentication**. The diagnostic protocol is out of scope for this reference; the points that matter for bus tools:

- Job `0x00` returns the same ident block as `0x06` (`ED 0F 3F A0` + 12 bytes).
- Job `0x06` mode 2 reads any address `0`–`0x7FFFF`, 20 bytes per request, address big-endian in three bytes. A full 256 KB flash read over the I-Bus with the stock firmware running matched a bench dump byte for byte (2026-12-08).
- Job `0x11` enters a RAM-resident flash loader that speaks the same framing (read, write, erase, checksum).

> *Source:* fw `0x024B4A` (dispatcher), job table at flash `0x12C6C`.

---

## Cross-cutting subsystems

- *subsystems/radio-gt-arbitration (planned)* — the VM participates by setting the BMBT's video source when it claims the screen for TV, and by asking the radio for TV sound with `0x4E`.
- BMBT monitor control (see [`bmbt.md`](bmbt.md#0x4f--monitor-control)) — VM and GT are both legitimate sources of `0x4F`.
- [ignition-state](../subsystems/ignition-state.md) — VM follows `0x11` and requests it with `0x10`.

---

## Variants and chassis differences

The firmware has a coded mode byte (`0xBD47`) that changes its bus behaviour:

| Bit | Effect on the bus |
|---|---|
| 0 | Accept every frame to RAD `0x68`; navigation-style shutdown at ignition off. |
| 1 | "GT present": overhear `0x4E` / take `0x4F` source select from the GT. Clear = the VM sends `0x4E` and `0x4F` itself, as SRC `0x3B`. |
| 3 | Monitor is not 4:3 (learned from the BMBT announce). |
| 4 | E46-type cluster (learned from `0x15`). |

> *Source:* fw `0x0242A0`, `0x0246F8`, `0x021BFA`, `0x02B62E`. Names are interpretations of the code, not BMW's.

---

## Open questions / TBC

- **Device `0x1C`.** Sends `0x4F` to the BMBT; not in any cited device table.
- **Video sources `4`, `8`, `9`** in the `0x4F` source nibble — handled by the firmware (4 = external picture without the TV menu; 8 and 9 = GT-picture variants), not documented in Wilhelm.
- **`0x4D` Video Module State** (W `vid/4d.md:13–18`, `ED 05 3B 4D 00 00`): this firmware has no `0x4D` sender — another VM generation, or another firmware version.
- **MK1 vs MK3 VM differences.** Wilhelm lists both at `0x00` signature — they presumably differ in supported encodings or aspect modes, but the protocol-level difference is not documented.
- **TV tuner channel-list protocol.** Whether the VM exposes the channel list to the GT (analogous to the NG-Radio `0xD4`) is unknown; this firmware has no such message — channels are handled in its own OSD.
- None of the firmware-derived behaviour has been checked against a capture from a car.

---

## Sources

### BlueBus
- `firmware/application/lib/ibus.h:42` — address (`IBUS_DEVICE_VM`).
- `firmware/application/lib/ibus.h:107–110` — video-source enum.
- `firmware/application/handler/handler_ibus.c` — `HandlerIBusVMIdentResp` (variant ident — minimal).

### Wilhelm-docs
- `common/02.md:72–75, 142` — announce frame and pong choreography example.
- `bmbt/4f.md` — VM-driven monitor-control example frame.
- `README.md:173` — device-table entry.
- `gt/05.md`, `bmbt/47.md`, `bmbt/48.md`, `bmbt/4a.md`, `bmbt/4b.md`, `ike/11.md`, `ike/13.md`, `ike/15.md`, `ike/2a.md`, `lcm/5b.md` — the messages the VM consumes.
- `vid/4f.md`, `vid/06.md`, `vid/4d.md`, `rad/4e.md` — the VM's own messages and the radio-source command. Line numbers are at Wilhelm `7fa1b69`.

### bimmerz
- `packages/bus/src/devices.ts:57` — address (`VID`).

### Other

#### Firmware source

Disassembly of the video module's C165 firmware (part 8 691 122 1, SW 11), published with its notes at [emdzej/tv-module-research](https://github.com/emdzej/tv-module-research) (handler write-ups in `analysis/handlers/ibus_commands.md`); 256 KB flash image with sha256 `55c0b0c8da18527979f88ae0cf8f2ba5e416c5c4c12a878dbeb47ff3182cfb67`, read three times (twice over the boot loader, once over the I-Bus) with identical results. Cited as `fw 0x<address>` (code or flash address in that image). Single source, one firmware version; treat it like BlueBus for what *this* module does, not as a general VM reference.

#### NavCoder

`NavCoderDecomp/ibus.bas:10743, 10761` — decoder strings for the `0x47` control bits. `NavCoderDecomp/TV.frm:1855, 1859` — sample TV-module replies to the ident and coding reads, consistent with the ident layout above.
