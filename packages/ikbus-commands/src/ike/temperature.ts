import { DEVICE_ADDRESSES, type DeviceAddress, type IKBusMessage } from '@emdzej/ikbus-protocol'
import { assertCommand, assertMinPayloadLength, makeMessage } from '../internal.js'

export const CMD_TEMPERATURE = 0x19
export const CMD_TEMPERATURE_REQUEST = 0x1d

export interface Temperature {
  /** Ambient temperature in °C (signed byte; range −128..127). */
  ambientC: number
  /** Coolant temperature in °C.  Signed byte with `0x7F` as an escape: when the
   *  coolant byte is `0x7F` the third byte extends it to 127..254 °C (bit 7 set =
   *  255).  Range −128..255.  Wilhelm `ike/19.md:28–50`. */
  coolantC: number
}

/** Decode a one-byte two's-complement temperature reading. */
function decodeSignedByte(byte: number): number {
  return byte >= 0x80 ? byte - 0x100 : byte
}

/** Encode a signed temperature back to a one-byte two's-complement value. */
function encodeSignedByte(value: number): number {
  const clamped = Math.max(-128, Math.min(127, Math.round(value)))
  return clamped < 0 ? clamped + 0x100 : clamped
}

/** Decode coolant from the primary byte and its extension byte. */
function decodeCoolant(byte: number, extension: number): number {
  if (byte !== 0x7f) return decodeSignedByte(byte)
  return (extension & 0x80) !== 0 ? 0xff : 0x7f + extension
}

/** Encode coolant as `[primary, extension]`. */
function encodeCoolant(value: number): [number, number] {
  const c = Math.max(-128, Math.min(255, Math.round(value)))
  if (c < 0x7f) return [encodeSignedByte(c), 0x00]
  if (c >= 0xff) return [0x7f, 0x80]
  return [0x7f, c - 0x7f]
}

/** Parse a `0x19` temperature broadcast.  Ambient and coolant are signed; coolant
 *  uses the `0x7F` escape with the extension byte. */
export function parseTemperature(message: IKBusMessage): Temperature {
  assertCommand(message, CMD_TEMPERATURE)
  // Frame is `19 <ambient> <coolant> 00` — 4 bytes including the command.
  // We accept any payload of ≥3 bytes and ignore trailing.
  assertMinPayloadLength(message, 3)
  return {
    ambientC: decodeSignedByte(message.payload[1]!),
    coolantC: decodeCoolant(message.payload[2]!, message.payload[3] ?? 0x00),
  }
}

export interface BuildTemperatureArgs {
  source?: DeviceAddress
  destination?: DeviceAddress
  ambientC: number
  coolantC: number
}

/** Build a `0x19` temperature broadcast. */
export function buildTemperature(args: BuildTemperatureArgs): IKBusMessage {
  const ambient = encodeSignedByte(args.ambientC)
  const [coolant, extension] = encodeCoolant(args.coolantC)
  return makeMessage(
    args.source ?? DEVICE_ADDRESSES.IKE,
    args.destination ?? DEVICE_ADDRESSES.GLO,
    [CMD_TEMPERATURE, ambient, coolant, extension],
  )
}

export interface BuildTemperatureRequestArgs {
  source: DeviceAddress
  destination?: DeviceAddress
}

/** Build a `0x1D` request asking the IKE to broadcast temperature. */
export function buildTemperatureRequest(args: BuildTemperatureRequestArgs): IKBusMessage {
  return makeMessage(args.source, args.destination ?? DEVICE_ADDRESSES.IKE, [
    CMD_TEMPERATURE_REQUEST,
  ])
}
