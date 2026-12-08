import { DEVICE_ADDRESSES, type DeviceAddress, type IKBusMessage } from '@emdzej/ikbus-protocol'
import { CommandPayloadError } from '../errors.js'
import { assertCommand, assertPayloadLength, makeMessage } from '../internal.js'

export const CMD_IKE_REPLICATE_DATA = 0x55

/**
 * `0x55` Replicate Data — the cluster pushes the eight non-VIN redundant-data
 * bytes to the LCM whenever any interval changes.  Same structure as bytes
 * 5–12 of the LCM's `0x54` reply (Wilhelm `ike/55.md:3–26`, at `7fa1b69`).
 *
 * Byte indices into `payload[1..8]`:
 *
 *   0..1  Mileage                  uint16 big-endian, × 100 = km
 *   2..3  SII trip counter         uint16 big-endian, opaque
 *   4..5  Last oil service at      uint16 big-endian, × 100 = km
 *   6..7  Time-inspection counter  uint16 big-endian = days
 *
 * Earlier Wilhelm revisions read bytes 2 and 3 as a "TBC" byte and a fuel
 * byte (× 10 L); the current page treats them as one counter.
 */
export interface IKEReplicateData {
  mileageKm: number
  siiTripCounter: number
  lastOilServiceKm: number
  timeDays: number
}

export function parseIKEReplicateData(message: IKBusMessage): IKEReplicateData {
  assertCommand(message, CMD_IKE_REPLICATE_DATA)
  assertPayloadLength(message, 9)
  const p = message.payload
  return {
    mileageKm: ((p[1]! << 8) | p[2]!) * 100,
    siiTripCounter: (p[3]! << 8) | p[4]!,
    lastOilServiceKm: ((p[5]! << 8) | p[6]!) * 100,
    timeDays: (p[7]! << 8) | p[8]!,
  }
}

export interface BuildIKEReplicateDataArgs {
  source?: DeviceAddress
  destination?: DeviceAddress
  mileageKm: number
  siiTripCounter: number
  lastOilServiceKm: number
  timeDays: number
}

function word(name: string, value: number): number {
  if (!Number.isInteger(value) || value < 0 || value > 0xffff) {
    throw new CommandPayloadError(`${name} ${value} out of range 0..65535`)
  }
  return value
}

/**
 * Build a `0x55` Replicate-Data frame from IKE → LCM.  Mileage and oil service
 * round to the nearest 100 km.
 */
export function buildIKEReplicateData(args: BuildIKEReplicateDataArgs): IKBusMessage {
  const mileage = word('Mileage word', Math.round(args.mileageKm / 100))
  const sii = word('SII trip counter', args.siiTripCounter)
  const oil = word('Oil-service word', Math.round(args.lastOilServiceKm / 100))
  const time = word('Time-days word', args.timeDays)
  return makeMessage(
    args.source ?? DEVICE_ADDRESSES.IKE,
    args.destination ?? DEVICE_ADDRESSES.LCM,
    [
      CMD_IKE_REPLICATE_DATA,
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
