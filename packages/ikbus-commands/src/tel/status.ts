import { DEVICE_ADDRESSES, type DeviceAddress, type IKBusMessage } from '@emdzej/ikbus-protocol'
import { assertCommand, assertPayloadLength, makeMessage } from '../internal.js'

export const CMD_TEL_STATUS = 0x2c

/**
 * Telephone status bitfield.  `HANDSFREE`, `ESTABLISHING_CALL`, `POWER` and
 * `ON_CALL` per BlueBus `ibus.h:486-489`; the other four per Wilhelm
 * `tel/2c.md:17–26` (at `7fa1b69`), which BlueBus does not define.  The byte is
 * a combination of independent flags.
 */
export const TEL_STATUS_BITS = {
  HANDSFREE: 0x01,
  PHONE_MENU: 0x02,
  ESTABLISHING_CALL: 0x04,
  SCREEN_LOCKED: 0x08,
  POWER: 0x10,
  ON_CALL: 0x20,
  ADAPTER_STATE: 0x40,
  NO_NETWORK: 0x80,
} as const

export interface TelStatus {
  /** Audio routed to speakers, not handset. */
  handsfree: boolean
  /** Incoming or outgoing call ringing. */
  establishingCall: boolean
  /** Telephone module powered. */
  power: boolean
  /** Active call. */
  onCall: boolean
  /** Telephone menu active on the BMBT or MID. */
  phoneMenu: boolean
  /** Telephone screen locked. */
  screenLocked: boolean
  /** Older systems: telephone adapter installed. */
  adapterInstalled: boolean
  /** No network. */
  noNetwork: boolean
  rawByte: number
}

/** Parse a `0x2C` telephone-status frame (TEL → displays multicast). */
export function parseTelStatus(message: IKBusMessage): TelStatus {
  assertCommand(message, CMD_TEL_STATUS)
  assertPayloadLength(message, 2)
  const byte = message.payload[1]!
  return {
    handsfree: (byte & TEL_STATUS_BITS.HANDSFREE) !== 0,
    establishingCall: (byte & TEL_STATUS_BITS.ESTABLISHING_CALL) !== 0,
    power: (byte & TEL_STATUS_BITS.POWER) !== 0,
    onCall: (byte & TEL_STATUS_BITS.ON_CALL) !== 0,
    phoneMenu: (byte & TEL_STATUS_BITS.PHONE_MENU) !== 0,
    screenLocked: (byte & TEL_STATUS_BITS.SCREEN_LOCKED) !== 0,
    adapterInstalled: (byte & TEL_STATUS_BITS.ADAPTER_STATE) !== 0,
    noNetwork: (byte & TEL_STATUS_BITS.NO_NETWORK) !== 0,
    rawByte: byte,
  }
}

export interface BuildTelStatusArgs {
  source?: DeviceAddress
  destination?: DeviceAddress
  handsfree?: boolean
  establishingCall?: boolean
  power?: boolean
  onCall?: boolean
  phoneMenu?: boolean
  screenLocked?: boolean
  adapterInstalled?: boolean
  noNetwork?: boolean
}

/** Build a `0x2C` telephone-status frame.  Defaults source to TEL, dest to ANZV. */
export function buildTelStatus(args: BuildTelStatusArgs): IKBusMessage {
  const byte =
    (args.handsfree ? TEL_STATUS_BITS.HANDSFREE : 0) |
    (args.establishingCall ? TEL_STATUS_BITS.ESTABLISHING_CALL : 0) |
    (args.power ? TEL_STATUS_BITS.POWER : 0) |
    (args.onCall ? TEL_STATUS_BITS.ON_CALL : 0) |
    (args.phoneMenu ? TEL_STATUS_BITS.PHONE_MENU : 0) |
    (args.screenLocked ? TEL_STATUS_BITS.SCREEN_LOCKED : 0) |
    (args.adapterInstalled ? TEL_STATUS_BITS.ADAPTER_STATE : 0) |
    (args.noNetwork ? TEL_STATUS_BITS.NO_NETWORK : 0)
  return makeMessage(
    args.source ?? DEVICE_ADDRESSES.TEL,
    args.destination ?? DEVICE_ADDRESSES.ANZV,
    [CMD_TEL_STATUS, byte],
  )
}
