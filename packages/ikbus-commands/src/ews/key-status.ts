import { DEVICE_ADDRESSES, type DeviceAddress, type IKBusMessage } from '@emdzej/ikbus-protocol'
import { assertCommand, assertMinPayloadLength, makeMessage } from '../internal.js'

export const CMD_EWS_KEY_REQUEST = 0x73
export const CMD_EWS_KEY_STATUS = 0x74

/**
 * EWS immobiliser status (`0x74`, EWS → global broadcast).  Per Wilhelm
 * `ews/74.md` (at `7fa1b69`): byte 1 bit 0 = immobilisation deactivated, bit 2
 * = valid key detected; byte 2 = EWS transponder key number (`0xFF` = none;
 * independent of the GM's remote-key ID in `0x72`).
 */
export interface KeyStatus {
  /** Raw status bytes after the command byte. */
  rawBytes: Uint8Array
  /** Byte 1 bit 0. */
  immobilisationDeactivated: boolean
  /** Byte 1 bit 2. */
  validKeyDetected: boolean
  /** Byte 2; `undefined` when absent or `0xFF` (no key number reported). */
  keyNumber: number | undefined
}

/** Parse a `0x74` key-status frame from EWS. */
export function parseKeyStatus(message: IKBusMessage): KeyStatus {
  assertCommand(message, CMD_EWS_KEY_STATUS)
  assertMinPayloadLength(message, 1)
  const raw = message.payload.slice(1)
  const b1 = raw[0] ?? 0
  const b2 = raw[1]
  return {
    rawBytes: raw,
    immobilisationDeactivated: (b1 & 0x01) !== 0,
    validKeyDetected: (b1 & 0x04) !== 0,
    keyNumber: b2 === undefined || b2 === 0xff ? undefined : b2,
  }
}

export interface BuildKeyStatusArgs {
  source?: DeviceAddress
  destination?: DeviceAddress
  rawBytes?: ReadonlyArray<number> | Uint8Array
}

/** Build a `0x74` key-status frame. */
export function buildKeyStatus(args: BuildKeyStatusArgs = {}): IKBusMessage {
  const bytes = args.rawBytes ?? []
  return makeMessage(
    args.source ?? DEVICE_ADDRESSES.EWS,
    args.destination ?? DEVICE_ADDRESSES.GLO,
    [CMD_EWS_KEY_STATUS, ...Array.from(bytes)],
  )
}

export interface BuildKeyStatusRequestArgs {
  source: DeviceAddress
  destination?: DeviceAddress
  /** Request payload.  Defaults to `00 00 80`, the fixed payload the GM and LCM /
   *  CCM send (Wilhelm `ews/73.md`; byte meanings unknown).  Pass `[]` for the
   *  bare form this codec emitted before. */
  payload?: ReadonlyArray<number>
}

/** Build a `0x73` immobiliser-status request frame. */
export function buildKeyStatusRequest(args: BuildKeyStatusRequestArgs): IKBusMessage {
  const payload = args.payload ?? [0x00, 0x00, 0x80]
  return makeMessage(args.source, args.destination ?? DEVICE_ADDRESSES.EWS, [
    CMD_EWS_KEY_REQUEST,
    ...payload.map((b) => b & 0xff),
  ])
}
