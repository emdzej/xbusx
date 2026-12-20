# CID (0x46) — Central Information Display

**Status:** Draft.

**Role:** The flip-up LCD screen in the centre dash on E83 (X3) and E85 (Z4). A smaller display than the BMBT / GT — used on chassis without a navigation computer but with a central info display.

**Buses:** K. **Chassis coverage:** E83, E85.

## Address

`0x46`. *Sources:* BlueBus `ibus.h:22`, Wilhelm `README.md:129`, Wilhelm `address.md:42`, bimmerz `devices.ts:32` — agreed.

Wilhelm `README.md` marks bus as `I`, `address.md` marks `K`. **Resolution: K** — E83 and E85 are K-only chassis (per [`../overview.md`](../overview.md)) and so a CID on these chassis must be on K.

## Messages

| Cmd | Name | Direction | Brief | Source |
|---|---|---|---|---|
| `0xD5` | CID display status | CID → `0xFF` (local broadcast) | Two bytes: type `0x01` (position), state `0x00` open / `0x01` closed; broadcast after the flip-up display has moved. `46 05 FF D5 01 00 68` = open. | W `cid/d5.md` |

The CID likely also consumes radio / OBC display writes (`0x23`, `0x24`) similar to the MID; not documented.

## How the MK4 navigation (GT, V32) handles it

From a static trace of the stock V32 navigation software (navx-firmware, 2026-12-20). Not yet seen on a car.

- The GT takes the CID's `0x02` (announce), `0x06` and `0xD5` with the same handlers it uses for the BMBT (`0xF0`), whether the frame is broadcast or sent to `0x3B`. To the GT, a CID is a kind of board monitor.
- `0xD5` type `0x01`, state `0x00` (open), **the first time** in a session: the GT takes both the CID and the BMBT off its list of devices it is waiting to hear from.
- `0xD5` type `0x01`, each open or close after that: the GT keeps an open/closed flag in its board-monitor data and signals the processes that subscribe to it, with one signal for "opened" and another for "closed".
- What that does (seen in the MK4 emulator on the stock software, at the MENU): **"closed" puts the navigation's screen into its monitor-off state**. The picture isn't changed and nothing is sent at the close; the display goes dark by itself. **The next MENU press sends `3B → F0 4F 10` twice** (monitor on), as the GT does after its own Monitor off. **"Open" sends nothing.**
- The GT sends nothing to the CID in reply, and no monitor control (`0x4F`) on open. It pings the CID (`3B → 46 01`) when its UI starts and at each ignition step up.
- The BMBT (`0xF0`) has no position message the GT knows about. Only `0x47`'s first byte (the over-temperature state) reaches it.

## Cross-cutting subsystems

- Probably receives the same display-write traffic the MID receives on its chassis. See [`mid.md`](mid.md#messages-where-mid-is-dst).

## Open questions / TBC

- **Per-command coverage.** Wilhelm documents only `0xD5`.
- **Multicast subscription.** Does the CID listen on the `0xE7` displays multicast?
- **Folding board monitors.** Whether a folding board monitor (not a CID) reports its position at all, and whether a real CID needs the `4F 10` after opening (seen only in the emulator so far).

## Sources

### BlueBus
- `firmware/application/lib/ibus.h:22` — address.

### Wilhelm-docs
- `README.md:129` — device-table entry.
- `address.md:42` — older device-table entry.
- `cid/d5.md` — display status (new at upstream `7fa1b69`).

### navx-firmware
- static trace of the stock V32 navigation's bus receiver (`docs/modules/ibus.md` there, private): the `0xD5` handling above.

### bimmerz
- `packages/bus/src/devices.ts:32` — address.
