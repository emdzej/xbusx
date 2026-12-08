# NAV (0x7F) — Navigation Computer (Europe)

**Status:** Stub.

**Role:** The European-spec navigation computer — the brain behind the GT's display. Holds the route, computes turn-by-turn, sources GPS time and coordinates, and drives the GT's render.

**Buses:** K/I. **Chassis coverage:** E38, E39, E53 High — chassis equipped with navigation.

**Variants:** MK1 / MK2 / MK3 / MK4 generations match the corresponding GT generations — see [`gt.md`](gt.md#variants).

---

## Address

`0x7F`. *Sources:* BlueBus `ibus.h:31` (`IBUS_DEVICE_NAVE`), Wilhelm `README.md:148`, Wilhelm `address.md:60`, bimmerz `devices.ts:43` (`NAVE`) — agreed.

(The Japanese-spec variant is at `0xBB` — see [`naj.md`](naj.md).)

---

## Announce / Pong

Wilhelm `common/02.md:92–97` lists two variant signatures for `0x7F`:

| Variant | Signature | Frame |
|---|---|---|
| Nav MK4? | `0x40` | `7F 04 BF 02 41 87` |
| Nav MK4? + BMW Assist | `0xC0` | `7F 04 BF 02 C1 07` |

The BMW Assist variant configures the telephone (TCU) and may affect MRS / impact-notification behaviour.

> *Source:* Wilhelm `common/02.md:92–100`.

---

## Messages where NAV is `SRC`

| Cmd | Name | Typical `DST` | Brief | Sources |
|---|---|---|---|---|
| `0x1F` | GPS time | IKE `0x80` | UTC, 24-hour, packed BCD, broadcast at the top of each minute. | W `nav/1f.md` |
| `0xA2` | Telematics coordinates | TEL `0xC8` | GPS lat / lon / altitude. 18-byte fixed payload. | W `tel/a2.md` · BB `ibus.h:592` |
| `0xA4` | Telematics location | TEL `0xC8` | Address string (street / city). 31-byte fixed payload. | W `tel/a4.md` · BB `ibus.h:593` |
| `0xAB` | GTF remote-control status | GTF `0x43` | One enumerated byte: `0x00` / `0x01` session entered outside / inside the GTF navigation views, `0x10` / `0x11` control context inactive / active, `0x20` latched view state released, `0x21` main menu. | W `nav/ab.md:3, 30–35` |
| `0xAF` | SES navigation status | SES `0xB0` | Reply to SES `AA 07 00`: `0x04` / `0x01`. | W `ses/af.md:3, 24–29` |

---

## Messages where NAV is `DST`

| Cmd | Name | Typical `SRC` | Brief | Sources |
|---|---|---|---|---|
| `0xAA` | Navigation control | GTF `0x43`, SES `0xB0` | From the GTF: any non-empty payload focuses the navigation applet (`43 04 7F AA 00 92`). From the SES: views, voice guidance, map scale, POI search — see [ses](ses.md#0xaa--ses-navigation-control). | W `nav/aa.md:3–15`, `ses/aa.md` · BB `ibus.h:544` (`IBUS_SES_CMD_NAV_CTRL`) |

---

## Per-message detail

See [`gt.md`](gt.md#0x1f--gps-time-received-from-nav) for `0x1F`, [`gt.md`](gt.md#0xa2--telematics-coordinates-forwarded) for `0xA2`, and [`gt.md`](gt.md#0xa4--telematics-location-forwarded) for `0xA4` — those are the GT-side documentation of the same frames the NAV originates.

## Cross-cutting subsystems

- *subsystems/radio-gt-arbitration (planned)* — NAV's GT drives the display; it's not the radio's arbitration counterparty, but the GT (`0x3B`) it powers is.
- *subsystems/telephone-ui (planned)* — telematics flow originates here.

## Open questions / TBC

- **Route guidance audio cue protocol.** How does NAV ask the radio / DSP to attenuate music for a voice cue?

## Sources

### BlueBus
- `firmware/application/lib/ibus.h:31` — address.
- `firmware/application/lib/ibus.h:591–593` — `IBUS_TCU_SINGLE_LINE_UI_MAX_LEN`, `IBUS_TELEMATICS_COORDS_LEN 18`, `IBUS_TELEMATICS_LOCATION_LEN 31`.
- `firmware/application/lib/ibus.h:544–548` — SES → NAV `0xAA` constants.

### Wilhelm-docs
- `common/02.md:92–100` — variant announce frames.
- `nav/1f.md`, `nav/aa.md` (GTF navigation control), `nav/ab.md` (GTF remote-control status) — per-command pages.
- `tel/a2.md`, `tel/a4.md` — telematics coordinates / location (moved from `nav/` at upstream `7fa1b69`).
- `ses/aa.md`, `ses/af.md` — SES navigation control and status.
- `README.md:148` — device-table entry.

### bimmerz
- `packages/bus/src/devices.ts:43` — address (`NAVE`).
