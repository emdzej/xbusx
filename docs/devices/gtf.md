# GTF (0x43) — Rear Graphics Stage

**Status:** Stub.

**Role:** A second graphics terminal for rear-seat entertainment — the rear-screen counterpart to the GT (`0x3B`). Renders nav / video / DVD on a screen mounted behind the front headrests.

**Buses:** I. **Chassis coverage:** E38 with the rear-entertainment package.

## Address

`0x43`. *Sources:* BlueBus `ibus.h:20`, Wilhelm `README.md:126`, bimmerz `devices.ts:27` — agreed. Wilhelm `address.md` does not list `0x43`.

## Messages

No per-command documentation specific to the GTF in surveyed sources. The GTF likely mirrors the GT's command surface on a parallel address.

**GTF → NAV `0xAA`** (GTF navigation control): at least one data byte, value ignored; focuses the navigation applet for the rear graphics stage (`43 04 7F AA 00 92`). **NAV → GTF `0xAB`** reports the GTF navigation session and control-context state (`0x00`, `0x01`, `0x10`, `0x11`, `0x20`, `0x21`). *Source:* Wilhelm `nav/aa.md:3–15`, `nav/ab.md:3–35`. See [`nav.md`](nav.md).

## Cross-cutting subsystems

- Rear-screen analogue of the GT — participates in radio↔GT arbitration and OBC display on its own screen.

## Open questions / TBC

- **Differences from GT.** Beyond the reduced `0xAA`, what else differs between the two? Are write commands directed at `0x43` instead of `0x3B`, or are they broadcast?
- **Audio routing.** Does the rear-seat passenger get separate audio (different from the front)? If so, where is the routing protocol?

## Sources

### BlueBus
- `firmware/application/lib/ibus.h:20` — address (`IBUS_DEVICE_GTF`).

### Wilhelm-docs
- `README.md:126` — device-table entry.
- `nav/aa.md`, `nav/ab.md` — GTF navigation control and GTF remote-control status.

### bimmerz
- `packages/bus/src/devices.ts:27` — address.
