# Changelog

All notable changes to **xbusx** are documented here. Format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); this project
follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html)
loosely — minor version bumps may carry small breaking changes
until 1.0.

## Unreleased

Reconciled with Wilhelm-docs upstream `7fa1b69` (2026-10-30, 51 commits after the previously cited `526f4d4`).

### Changed (breaking)

- `ike/sensors`: byte 2 bit 1 is `vehicleDriving` (was `driverDoorOpen`).
- `ike/redundant-data`, `ike/replicate-data`: bytes 7–8 are one `siiTripCounter`; `tbcRaw`, `fuelLitres`, `oilRaw` replaced by `siiTripCounter` and `lastOilServiceKm` (100 km units).
- `ike/temperature`: coolant is signed with the `0x7F` escape and extension byte (range −128..255).
- `rls/light-sensor`: `intensity` replaced by `brightnessLevel` (1 = darkest … 5 = brightest; the old reading was reversed); `LIGHT_INTENSITY_STEPS` replaced by `LIGHT_BRIGHTNESS_LEVELS`.
- `gm/doors`: rear door / window fields renamed to driver-side / passenger-side; `bootReleaseTriggered` is now `interiorRearLidRelease`.
- `gm/visual-indicators`: fields are `crashState`, `warningLights`, `lowBeams`, `highBeams`, `dwaAlarmActive` (was `hazards`, `turnSignals`, …, `unknown`).
- `bmbt/buttons` soft buttons (`0x47`): two data bytes (control + button), as on the wire; the parser still accepts the one-byte form.
- `ews/key-status`: `buildKeyStatusRequest` sends the `00 00 80` payload by default.

### Added

- New fields: IKI sensor byte 6 (oil level, BFD, CAN invalid), fuel-cap bit; OBC `limitWarning`; telephone status `phoneMenu`, `screenLocked`, `adapterInstalled`, `noNetwork`; radio `0x46` `ngUi`; CDC `cdError`, `ID3` request and the extended MP3 status; radio `0x4E` navigation form; BMBT brightness `value`; GM remote-key ID and battery bit; EWS status bits.
- `ONL` (`0x67`) address and stub device.
- Docs: Wilhelm citations moved to the renamed paths (`rad/`, `tel/`, `common/`) and current line numbers; new device content for ONL, TCU, IHKA, FMBT, CID, RDC, MRS, EHC, EWS, SHD, DSP, SES; video-module page from a firmware disassembly.

## 0.1.0 — 2026-05-24

Initial public release. The protocol library, devices, transports,
CLI, and browser app are all in place and end-to-end usable against
real hardware.

### Added

#### Protocol & devices

- **`@emdzej/ikbus-protocol`** — frame parsing, addressing tables,
  checksums for the BMW I-Bus and K-Bus serial protocols.
- **`@emdzej/ikbus-commands`** — per-command codecs covering the
  message catalogue used by the IKE, lights, radio, doors, and
  steering-wheel-button devices on E31 / E38 / E39 / E46 / E52 /
  E53 / E83 / E85 / E86 / E87.
- **`@emdzej/ikbus-devices`** — device twins with reactive state
  and reflective controls (declare a `Control` once, get a typed
  invoke + UI binding for free).
- **`@emdzej/dbus-protocol`** + **`@emdzej/dbus-commands`** +
  **`@emdzej/dbus-devices`** — same shape for the BMW D-bus
  (diagnostic protocol, KWP-style framing).
- **`@emdzej/ibusx-core`** — shared `IKBus` / `Vehicle` / `Device`
  classes, the event emitter, the sender abstraction.

#### Transports

- **`@emdzej/transport-serial`** — Node serial transport for the
  CLI.
- **`@emdzej/transport-web-serial`** — browser Web Serial transport
  for the web app.

#### Apps

- **`@emdzej/ibusx-cli`** — `ibusx list / identify / log /
  invoke` against a USB-serial bus tap. Configurable log level +
  destination via `XBUSX_LOG_LEVEL` / `XBUSX_LOG_DESTINATION` /
  `XBUSX_LOG_FORMAT` / `XBUSX_LOG_CATEGORIES`.
- **`@emdzej/ibusx-web`** — browser dashboard:
  - Connect screen picks I/K-bus vs D-bus + the right baud rate.
  - Device list shows everything that's announced itself on the
    bus with reactive state.
  - State pane + command bar let you invoke any declared control.
  - Event log streams the raw frame traffic.
  - Light + dark theme with an OS-following "system" default,
    persisted to `localStorage`.
  - Settings dialog with Theme + Developer (logging) tabs.
  - Top-bar version pill linking to the release tag + GitHub icon
    linking to the repo.

#### Tooling

- **`@emdzej/bimmerz-logger`** integration across all packages
  (peer-dep pattern for libraries, regular dep for apps —
  preserves singleton semantics). Hierarchical `XBUSX.*`
  categories — `XBUSX.ikbus` / `XBUSX.dbus` / `XBUSX.transport` /
  `XBUSX.web` / `XBUSX.cli`.
- GitHub Actions CI (Biome lint + tests + build + typecheck on
  every push and PR) and a manual `workflow_dispatch` deploy to
  GitHub Pages (`xbusx.bimmerz.app`).

### Documentation

- **`docs/`** — the citation-aware protocol reference, synthesising
  BlueBus, wilhelm-docs, and bimmerz into a single markdown source
  of truth. Covers framing, addressing, devices, message catalogues,
  and choreography on the I/K bus.
- **`README.md`** — project overview, layout, scope, quick start.
- **`ARCHITECTURE.md`** — design intent + extension points.
