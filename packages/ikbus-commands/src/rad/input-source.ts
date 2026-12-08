import { DEVICE_ADDRESSES, type DeviceAddress, type IKBusMessage } from '@emdzej/ikbus-protocol'
import { CommandPayloadError } from '../errors.js'
import { assertCommand, assertPayloadLength, makeMessage } from '../internal.js'

export const CMD_RAD_INPUT_SOURCE = 0x4e

/**
 * `0x4E` Radio Input Source / Navigation Volume.
 *
 * Source: Wilhelm `rad/4e.md:14–116` (at `7fa1b69`).  Two data bytes; byte 1
 * depends on the sender:
 *
 * - GT (`0x3B`) → Radio: bit 0 selects radio (`0`) or TV (`1`).
 * - Navigation (`0x7F`) → Radio: bits 2–0 = `0b100` (navigation source), bit 3
 *   = sign, bits 7–4 = navigation-volume magnitude; byte 2 bit 7 mutes the
 *   background audio.
 * - Radio → GT: bits 2–0 = `0b110`, then the same sign / magnitude: the current
 *   navigation volume.
 *
 * Before `7fa1b69` Wilhelm documented only the GT form; this codec read only
 * bit 0.
 */
export const RAD_INPUT_SOURCE = {
  RADIO: 0x00,
  TV: 0x01,
  NAVIGATION: 0x04,
  /** Radio → GT navigation-volume report. */
  NAVIGATION_VOLUME_REPORT: 0x06,
} as const

export interface RADInputSource {
  /** Byte 1 bits 2–0 (`0` radio, `1` TV, `4` navigation, `6` volume report). */
  source: number
  /** Signed navigation volume (sign bit 3, magnitude bits 7–4) for sources 4 and 6. */
  navigationVolume?: number
  /** Byte 2 bit 7 (navigation form): mute the background audio. */
  muteBackground: boolean
  /** Byte 2 raw. */
  reserved: number
}

export function parseRADInputSource(message: IKBusMessage): RADInputSource {
  assertCommand(message, CMD_RAD_INPUT_SOURCE)
  assertPayloadLength(message, 3)
  const b1 = message.payload[1]!
  const b2 = message.payload[2]!
  const source = b1 & 0x07
  const result: RADInputSource = {
    source,
    muteBackground: (b2 & 0x80) !== 0,
    reserved: b2,
  }
  if (
    source === RAD_INPUT_SOURCE.NAVIGATION ||
    source === RAD_INPUT_SOURCE.NAVIGATION_VOLUME_REPORT
  ) {
    const magnitude = (b1 >> 4) & 0x0f
    result.navigationVolume = (b1 & 0x08) !== 0 ? magnitude : -magnitude
  }
  return result
}

export interface BuildRADInputSourceArgs {
  source?: DeviceAddress
  destination?: DeviceAddress
  /** `0` radio, `1` TV, `4` navigation, `6` navigation-volume report. */
  inputSource: number
  /** Signed navigation volume −15..15; used with `inputSource` 4 or 6. */
  navigationVolume?: number
  /** Navigation form: mute the background audio (byte 2 bit 7). */
  muteBackground?: boolean
  /** Raw byte 2; overrides `muteBackground` when given. */
  reserved?: number
}

export function buildRADInputSource(args: BuildRADInputSourceArgs): IKBusMessage {
  const valid: readonly number[] = Object.values(RAD_INPUT_SOURCE)
  if (!valid.includes(args.inputSource)) {
    throw new CommandPayloadError(`inputSource ${args.inputSource} is not 0, 1, 4 or 6`)
  }
  let b1 = args.inputSource
  if (
    args.inputSource === RAD_INPUT_SOURCE.NAVIGATION ||
    args.inputSource === RAD_INPUT_SOURCE.NAVIGATION_VOLUME_REPORT
  ) {
    const volume = Math.round(args.navigationVolume ?? 0)
    if (volume < -15 || volume > 15) {
      throw new CommandPayloadError(`navigationVolume ${volume} out of range −15..15`)
    }
    b1 |= (Math.abs(volume) << 4) | (volume >= 0 ? 0x08 : 0)
  }
  const reserved = args.reserved ?? (args.muteBackground ? 0x80 : 0x00)
  const defaultSource =
    args.inputSource === RAD_INPUT_SOURCE.NAVIGATION ? DEVICE_ADDRESSES.NAV : DEVICE_ADDRESSES.GT
  return makeMessage(args.source ?? defaultSource, args.destination ?? DEVICE_ADDRESSES.RAD, [
    CMD_RAD_INPUT_SOURCE,
    b1 & 0xff,
    reserved & 0xff,
  ])
}
