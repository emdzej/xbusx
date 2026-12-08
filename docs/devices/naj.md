# NAJ (0xBB) — Navigation Computer (Japan)

**Status:** Stub.

**Role:** Japanese-market navigation computer — equivalent to the European NAV at `0x7F`, but with JP-spec mapping, charset, and possibly cellular bands.

**Buses:** K/I. **Chassis coverage:** JP-spec.

## Address

`0xBB`. *Sources:* BlueBus `ibus.h:34` (`IBUS_DEVICE_JNAV`), Wilhelm `address.md:69`, bimmerz `devices.ts:48` (`NAVJ`) — agreed on address; name varies.

Wilhelm `README.md:161` now lists `0xBB` as **TV (in Video Module)**, and the video module does use this address for its source-select traffic. The address is shared by role; see [the device-table note](README.md#0xbb--naj-bluebus-bimmerz-wilhelm-address-vs-tv-wilhelm-readme) and [vid](vid.md).

## Messages

No per-command documentation specific to NAJ. Likely mirrors the NAV command surface — see [`nav.md`](nav.md).

## Sources

### BlueBus
- `firmware/application/lib/ibus.h:34` — address (`IBUS_DEVICE_JNAV`).

### Wilhelm-docs
- `README.md:161` — device-table entry (now TV, in the Video Module).
- `address.md:69` — older device-table entry.

### bimmerz
- `packages/bus/src/devices.ts:48` — address (`NAVJ`).
