# EWS (0x44) — Drive-Away Protection (Immobiliser)

**Status:** Draft.

**Role:** The vehicle immobiliser — Elektronische Wegfahrsperre. Authenticates the ignition key (rolling code) and either enables or blocks the engine ECU. The EWS is the security gatekeeper between the key transponder and the engine.

**Buses:** K.

**Chassis coverage:** All chassis. The EWS has gone through several generations (EWS I / II / III); the protocol-level surface here is what's visible on the K-bus.

**Variants:** None at the bus protocol layer.

---

## Address

`0x44`. *Sources:* BlueBus `ibus.h:21`, Wilhelm `README.md:127`, Wilhelm `address.md:40`, bimmerz `devices.ts:31` — agreed.

---

## Messages where EWS is `SRC`

| Cmd | Name | Typical `DST` | Brief | Sources |
|---|---|---|---|---|
| `0x74` | Immobiliser status | `0xBF` (global broadcast) | Byte 1: bit 0 immobilisation deactivated, bit 2 valid key detected. Byte 2: EWS transponder key number (`0x00`–`0x04` seen, `0xFF` = none; separate from the remote-key ID in `0x72`). The LCM uses it to detect a key in the ignition. | BB `ibus.h:148` (`IBUS_CMD_EWS_IMMOBILISER_STATUS`) · W `ews/74.md` |

Wilhelm names the pair "Immobiliser Status Request" / "Immobiliser Status" (`README.md:290–291`, `ews/73.md`, `ews/74.md`).

---

## Messages where EWS is `DST`

| Cmd | Name | Typical `SRC` | Brief | Sources |
|---|---|---|---|---|
| `0x73` | Immobiliser status request | GM `0x00`, CCM / LCM `0x30` | Fixed payload `00 00 80` (byte meanings unknown). `00 06 44 73 00 00 80 B1`. | W `ews/73.md` |

---

## Per-message detail

### `0x74` — Immobiliser status

```
44 05 BF 74 00 FF 75    # no key detected
44 05 BF 74 01 03 88    # immobilisation deactivated, key 3
44 05 BF 74 04 01 8F    # valid key detected, key 1
44 05 BF 74 05 01 8E    # valid key + deactivated, key 1
```

> *Source:* Wilhelm `ews/74.md` (single source; BlueBus declares the command but does not parse the payload).

---

## Cross-cutting subsystems

- The **GM** consumes EWS state to decide whether to allow remote-key entry actions. See [`gm.md`](gm.md).
- The **IKE odometer broadcast** (`0x17`) is *consumed* by the EWS — Wilhelm `ike/17.md:47–49` notes: *"Increases the mileage in EWS and inserted key."* The EWS stores a copy of the odometer for forensic / anti-tamper purposes, and writes it back to the key's transponder.

---

## Open questions / TBC

- **`0x74` payload semantics.** What are the bytes? Key inserted, position, authentication result, faults?
- **Rolling-code exchange.** Almost certainly happens on a faster / private channel between EWS and the engine ECU, not on the I/K-bus. Out of scope here.
- **Wilhelm coverage.** No `ews/` directory.

---

## Sources

### BlueBus
- `firmware/application/lib/ibus.h:21` — address.
- `firmware/application/lib/ibus.h:148` — `IBUS_CMD_EWS_IMMOBILISER_STATUS 0x74`.

### Wilhelm-docs
- `README.md:127, 290–291` — device-table entry and command-index references.
- `address.md:40` — older device-table entry.

### bimmerz
- `packages/bus/src/devices.ts:31` — address.
