import { DEVICE_ADDRESSES, type DeviceAddress, type IKBusMessage } from '@emdzej/ikbus-protocol'
import { assertCommand, assertMinPayloadLength, makeMessage } from '../internal.js'

export const CMD_REMOTE_KEY = 0x72

/**
 * `0x72` remote key buttons & status (GM → global broadcast), one byte:
 *
 *   bits 7–4  button  — `0x1` lock, `0x2` unlock, `0x4` boot, `0x0` none
 *   bits 3–1  remote-key identification (key 1 = `0x02` in the byte)
 *   bit  0    remote-key battery low
 *
 * Wilhelm `gm/72.md` (at `7fa1b69`); BlueBus `ibus.h:152–153` agrees on lock /
 * unlock in the upper nibble.
 */
export type RemoteKeyAction = 'LOCK' | 'UNLOCK' | 'BOOT' | 'NONE' | 'UNKNOWN'

export const REMOTE_KEY_VALUES = {
  NONE: 0x00,
  LOCK: 0x01,
  UNLOCK: 0x02,
  BOOT: 0x04,
} as const

export interface RemoteKeyEvent {
  action: RemoteKeyAction
  /** Upper nibble of DB1 — the raw button code on the wire. */
  rawNibble: number
  /** Remote-key identification, bits 3–1 shifted down (key 1 = 1, key 3 = 3; 0 = none). */
  keyId: number
  /** Bit 0: the remote key reports a low battery. */
  keyBatteryLow: boolean
}

const ACTION_BY_NIBBLE = new Map<number, RemoteKeyAction>(
  Object.entries(REMOTE_KEY_VALUES).map(([k, v]) => [v, k as RemoteKeyAction]),
)

/** Parse a `0x72` remote-key broadcast. */
export function parseRemoteKey(message: IKBusMessage): RemoteKeyEvent {
  assertCommand(message, CMD_REMOTE_KEY)
  assertMinPayloadLength(message, 2)
  const byte = message.payload[1]!
  const rawNibble = (byte >> 4) & 0x0f
  return {
    action: ACTION_BY_NIBBLE.get(rawNibble) ?? 'UNKNOWN',
    rawNibble,
    keyId: (byte >> 1) & 0x07,
    keyBatteryLow: (byte & 0x01) !== 0,
  }
}

export interface BuildRemoteKeyArgs {
  source?: DeviceAddress
  destination?: DeviceAddress
  action: RemoteKeyAction
  /** Remote-key identification 0..7. */
  keyId?: number
  keyBatteryLow?: boolean
}

/** Build a `0x72` remote-key frame.  `UNKNOWN` emits button `0x0`. */
export function buildRemoteKey(args: BuildRemoteKeyArgs): IKBusMessage {
  const nibble = args.action === 'UNKNOWN' ? 0x00 : REMOTE_KEY_VALUES[args.action]
  const byte = (nibble << 4) | (((args.keyId ?? 0) & 0x07) << 1) | (args.keyBatteryLow ? 0x01 : 0)
  return makeMessage(args.source ?? DEVICE_ADDRESSES.GM, args.destination ?? DEVICE_ADDRESSES.GLO, [
    CMD_REMOTE_KEY,
    byte,
  ])
}
