import { DEVICE_ADDRESSES, type DeviceAddress, type IKBusMessage } from '@emdzej/ikbus-protocol'
import { CommandPayloadError } from '../errors.js'
import { assertCommand, assertPayloadLength, makeMessage } from '../internal.js'

export const CMD_IKE_REDUNDANT_DATA_REQUEST = 0x53
export const CMD_IKE_REDUNDANT_DATA = 0x54

/**
 * `0x53` Redundant Data Request — IKE asks the LCM for its mirrored
 * VIN/mileage/SII data.  Sent at ignition (KL-15).  No arguments.
 *
 * Source: Wilhelm `ike/53.md`.  Direction IKE (`0x80`) → LCM (`0xD0`).
 * Wire: `80 03 D0 53 00`.
 */
export function buildIKERedundantDataRequest(args: {
  source?: DeviceAddress
  destination?: DeviceAddress
}): IKBusMessage {
  return makeMessage(
    args.source ?? DEVICE_ADDRESSES.IKE,
    args.destination ?? DEVICE_ADDRESSES.LCM,
    [CMD_IKE_REDUNDANT_DATA_REQUEST],
  )
}

// ---------------------------------------------------------------------------

/**
 * `0x54` Redundant Data — LCM's reply with its mirrored cluster
 * service-data: VIN, mileage, SII trip counter, last oil service and the
 * time-inspection counter.  13-byte data payload after the command byte.
 *
 * Source: Wilhelm `ike/54.md:3–96` (at `7fa1b69`).  Direction LCM (`0xD0`)
 * → IKE (`0x80`).
 *
 * Wire example: `D0 10 80 54 41 42 12 34 50 09 86 40 46 00 00 04 03 EF`
 * decodes to VIN "AB12345", 243 800 km, SII trip counter `0x4046`, last
 * oil service 0 km, 1027 days.
 *
 * Bytes 7–8 are one big-endian 16-bit SII trip counter.  Earlier Wilhelm
 * revisions split them into an unknown byte and a "consumed fuel" byte;
 * the current page says they must not be split (`ike/54.md:19`).
 */
export interface IKERedundantData {
  /** 7-character VIN: 2 ASCII letters + 5 packed-BCD digits. */
  vin: string
  /** Mileage in km, in 100 km increments (decoded). */
  mileageKm: number
  /** SII trip counter, opaque big-endian 16-bit value. */
  siiTripCounter: number
  /** Last oil service at, in km (100 km increments). */
  lastOilServiceKm: number
  /** Time-inspection counter in days. */
  timeDays: number
}

function decodeVin(bytes: Uint8Array): string {
  // bytes 0,1 = ASCII letters; bytes 2,3 = 2 packed BCD digits each; byte 4 = 1 BCD digit + 4-bit pad
  const a = String.fromCharCode(bytes[0]!)
  const b = String.fromCharCode(bytes[1]!)
  const d12 = `${(bytes[2]! >> 4) & 0x0f}${bytes[2]! & 0x0f}`
  const d34 = `${(bytes[3]! >> 4) & 0x0f}${bytes[3]! & 0x0f}`
  const d5 = `${(bytes[4]! >> 4) & 0x0f}`
  return a + b + d12 + d34 + d5
}

function encodeVin(vin: string): Uint8Array {
  if (vin.length !== 7) {
    throw new CommandPayloadError(`VIN must be exactly 7 characters (got ${vin.length})`)
  }
  const cA = vin.charCodeAt(0)
  const cB = vin.charCodeAt(1)
  if (cA > 0xff || cB > 0xff) {
    throw new CommandPayloadError('VIN prefix must be Latin-1')
  }
  const digits = vin.slice(2)
  for (const ch of digits) {
    if (ch < '0' || ch > '9') {
      throw new CommandPayloadError(`VIN suffix must be 5 decimal digits (got ${digits})`)
    }
  }
  const d1 = Number.parseInt(digits[0]!, 10)
  const d2 = Number.parseInt(digits[1]!, 10)
  const d3 = Number.parseInt(digits[2]!, 10)
  const d4 = Number.parseInt(digits[3]!, 10)
  const d5 = Number.parseInt(digits[4]!, 10)
  return new Uint8Array([cA, cB, (d1 << 4) | d2, (d3 << 4) | d4, (d5 << 4) | 0])
}

export function parseIKERedundantData(message: IKBusMessage): IKERedundantData {
  assertCommand(message, CMD_IKE_REDUNDANT_DATA)
  // 1 cmd + 5 VIN + 2 mileage + 2 SII trip + 2 oil + 2 time = 14 bytes
  assertPayloadLength(message, 14)
  const vinBytes = message.payload.slice(1, 6)
  const p = message.payload
  return {
    vin: decodeVin(vinBytes),
    mileageKm: ((p[6]! << 8) | p[7]!) * 100,
    siiTripCounter: (p[8]! << 8) | p[9]!,
    lastOilServiceKm: ((p[10]! << 8) | p[11]!) * 100,
    timeDays: (p[12]! << 8) | p[13]!,
  }
}

export interface BuildIKERedundantDataArgs {
  source?: DeviceAddress
  destination?: DeviceAddress
  vin: string
  mileageKm: number
  siiTripCounter: number
  lastOilServiceKm: number
  timeDays: number
}

function word(name: string, value: number): number {
  if (!Number.isInteger(value) || value < 0 || value > 0xffff) {
    throw new CommandPayloadError(`${name} ${value} out of 16-bit range`)
  }
  return value
}

export function buildIKERedundantData(args: BuildIKERedundantDataArgs): IKBusMessage {
  const vinBytes = encodeVin(args.vin)
  const mileage = word('mileageKm / 100', Math.round(args.mileageKm / 100))
  const sii = word('siiTripCounter', args.siiTripCounter)
  const oil = word('lastOilServiceKm / 100', Math.round(args.lastOilServiceKm / 100))
  const time = word('timeDays', args.timeDays)
  return makeMessage(
    args.source ?? DEVICE_ADDRESSES.LCM,
    args.destination ?? DEVICE_ADDRESSES.IKE,
    [
      CMD_IKE_REDUNDANT_DATA,
      ...vinBytes,
      (mileage >> 8) & 0xff,
      mileage & 0xff,
      (sii >> 8) & 0xff,
      sii & 0xff,
      (oil >> 8) & 0xff,
      oil & 0xff,
      (time >> 8) & 0xff,
      time & 0xff,
    ],
  )
}
